import { cleanReply, failedResponse, type AssistantResult } from "./assistant-response";
import { respostaCurta } from "./conversa-direta";
import { removerConselhos, respostaComConselho } from "./conselhos-escola";
import type { WebSource } from "./search";

export type MensagemGateway = { role: "user" | "assistant"; content: string };

/** Limite seguro enviado ao modelo por mensagem; acima disso o texto é truncado, não rejeitado. */
export const LIMITE_CARACTERES_MENSAGEM = 4000;
/** Mensagens antigas do histórico são resumidas por truncamento: só o contexto importa. */
export const LIMITE_CARACTERES_HISTORICO = 700;
export const MENSAGENS_HISTORICO = 6;
export const TIMEOUT_GATEWAY_MS = 35000;
/** A resposta exibida/falada tem no máximo ~700 caracteres; 450 tokens sobram sem cortar. */
export const MAX_TOKENS_RESPOSTA = 450;
/**
 * Modelo padrão: GPT-6 Luna, o chat mais barato do gateway Lovable segundo a
 * documentação oficial ("least expensive chat model, for simple or
 * high-volume tasks"), suficiente para respostas escolares curtas. O Astra
 * anterior é premium. Pode ser trocado sem novo deploy pela variável de
 * ambiente QUITERIO_AI_MODEL no servidor.
 */
export const MODELO_PADRAO = "openai/gpt-6-luna";

const CODIGOS_CONHECIDOS = new Set([
  "configuration_error",
  "request_rejected",
  "authentication_error",
  "permission_denied",
  "payment_required",
  "rate_limited",
  "operation_failed",
  "network_error",
  "timeout",
  "cancelled",
  "invalid_response",
  "unknown",
]);

/**
 * Prepara o histórico para o modelo: remove os conselhos anexados às respostas
 * anteriores (para o modelo não ecoá-los) e trunca mensagens longas em vez de
 * deixar a validação rejeitar a pergunta inteira.
 */
export function normalizarMensagens(messages: MensagemGateway[]): {
  messages: MensagemGateway[];
  truncada: boolean;
} {
  let truncada = false;
  const recentes = messages.slice(-MENSAGENS_HISTORICO);
  const normalizadas = recentes.map((m, i) => {
    const semConselho = m.role === "assistant" ? removerConselhos(m.content) : m.content;
    // Só a última pergunta vai inteira; o histórico antigo vai truncado.
    const limite =
      i === recentes.length - 1 ? LIMITE_CARACTERES_MENSAGEM : LIMITE_CARACTERES_HISTORICO;
    if (semConselho.length <= limite) return { role: m.role, content: semConselho };
    if (i === recentes.length - 1) truncada = true;
    return { role: m.role, content: `${semConselho.slice(0, limite)}…` };
  });
  return { messages: normalizadas, truncada };
}

export interface TextoGateway {
  text: string;
  refusal?: string | undefined;
  /** Tipos de item/conteúdo encontrados, para log sem dados sensíveis. */
  formatos: string[];
}

/** Extrai o texto de formatos variados de resposta do gateway (Responses e chat). */
export function extrairTextoGateway(res: unknown): TextoGateway {
  const formatos: string[] = [];
  let text = "";
  let refusal: string | undefined;
  if (typeof res !== "object" || res === null) return { text, formatos };

  const r = res as {
    output_text?: unknown;
    output?: unknown;
    choices?: unknown;
  };
  if (typeof r.output_text === "string" && r.output_text.trim()) {
    formatos.push("output_text");
    text += r.output_text;
  }
  if (Array.isArray(r.output)) {
    for (const item of r.output) {
      if (typeof item !== "object" || item === null) continue;
      const it = item as { type?: unknown; content?: unknown; text?: unknown };
      if (typeof it.type === "string") formatos.push(it.type);
      const content = Array.isArray(it.content) ? it.content : [];
      for (const part of content) {
        if (typeof part !== "object" || part === null) continue;
        const p = part as { type?: unknown; text?: unknown; refusal?: unknown };
        if (typeof p.type === "string") formatos.push(p.type);
        if ((p.type === "output_text" || p.type === "text") && typeof p.text === "string")
          text += p.text;
        if (p.type === "refusal" && typeof p.refusal === "string") refusal = p.refusal;
      }
      if (typeof it.text === "string" && it.type !== "reasoning") text += it.text;
    }
  }
  if (!text.trim() && Array.isArray(r.choices)) {
    formatos.push("choices");
    const first = r.choices[0] as { message?: unknown; delta?: unknown } | undefined;
    const message = (first?.message ?? first?.delta) as
      { content?: unknown; refusal?: unknown } | undefined;
    if (typeof message?.content === "string") text += message.content;
    if (typeof message?.refusal === "string") refusal = message.refusal;
    if (Array.isArray(message?.content)) {
      for (const part of message.content) {
        const p = part as { type?: unknown; text?: unknown; refusal?: unknown };
        if (typeof p?.text === "string") text += p.text;
      }
    }
  }
  return { text: text.trim(), refusal, formatos: [...new Set(formatos)] };
}

/** Classifica o erro do gateway num código estável, sem expor detalhes ao aluno. */
export function classificarErroGateway(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const e = error as {
      code?: unknown;
      name?: unknown;
      httpStatus?: unknown;
      status?: unknown;
      statusCode?: unknown;
    };
    if (typeof e.code === "string" && CODIGOS_CONHECIDOS.has(e.code)) return e.code;
    if (e.name === "AbortError" || e.name === "TimeoutError") return "timeout";
    const status = [e.httpStatus, e.status, e.statusCode].find((s) => typeof s === "number") as
      number | undefined;
    if (status === 402) return "payment_required";
    if (status === 401) return "authentication_error";
    if (status === 403) return "permission_denied";
    if (status === 429) return "rate_limited";
    if (status === 408 || status === 504) return "timeout";
    if (status === 400 || status === 422) return "request_rejected";
    if (status !== undefined && status >= 500) return "operation_failed";
    if (e.name === "TypeError") return "network_error";
  }
  return "unknown";
}

export type GerarResposta = (
  payload: {
    model: string;
    instructions: string;
    input: MensagemGateway[];
    max_output_tokens: number;
  },
  options: { signal: AbortSignal; maxRetries: number },
) => Promise<unknown>;

/** Chama o gateway com timeout rígido: mesmo se ele ignorar o sinal, a interface é liberada. */
export async function chamarGateway(
  gerar: GerarResposta,
  payload: Parameters<GerarResposta>[0],
  timeoutMs = TIMEOUT_GATEWAY_MS,
): Promise<unknown> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expirou = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      const erro = new Error("Tempo limite da resposta de IA excedido.");
      erro.name = "TimeoutError";
      reject(erro);
    }, timeoutMs);
  });
  try {
    return await Promise.race([
      gerar(payload, { signal: controller.signal, maxRetries: 1 }),
      expirou,
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface OpcoesRespostaGateway {
  gerar: GerarResposta;
  messages: MensagemGateway[];
  instructions: string;
  sources?: WebSource[];
  respostaAnterior?: string;
  /** Resposta local temática (biblioteca/Missão/conhecimento local) ou undefined. */
  fallbackLocal: () => Promise<string | undefined>;
  timeoutMs?: number;
  /** Modelo do gateway; padrão MODELO_PADRAO (o mais barato). */
  modelo?: string | undefined;
}

/**
 * Orquestra a resposta: sucesso vira resposta finalizada; erro do gateway só
 * usa o fallback local quando ele realmente responde ao tema — caso contrário
 * devolve um erro honesto e classificado, nunca disfarçado de sucesso.
 */
export async function responderViaGateway(opcoes: OpcoesRespostaGateway): Promise<AssistantResult> {
  const { messages, truncada } = normalizarMensagens(opcoes.messages);
  const finalizar = (reply: string) => {
    const comConselho = respostaComConselho(
      respostaCurta(cleanReply(reply)),
      opcoes.respostaAnterior ?? "",
    );
    return truncada ? `Li o começo da sua mensagem longa. ${comConselho}` : comConselho;
  };

  const tentarFallback = async (codigo: string): Promise<AssistantResult> => {
    try {
      const local = (await opcoes.fallbackLocal())?.trim();
      if (local) return { status: "ok", reply: finalizar(local), sources: opcoes.sources ?? [] };
    } catch (error) {
      console.error(
        "[Quitério] Falha no fallback local temático.",
        error instanceof Error ? error.name : "erro",
      );
    }
    return failedResponse(codigo);
  };

  try {
    const res = await chamarGateway(
      opcoes.gerar,
      {
        model: opcoes.modelo?.trim() || MODELO_PADRAO,
        instructions: opcoes.instructions,
        input: messages,
        max_output_tokens: MAX_TOKENS_RESPOSTA,
      },
      opcoes.timeoutMs,
    );
    const { text, refusal, formatos } = extrairTextoGateway(res);
    if (text) return { status: "ok", reply: finalizar(text), sources: opcoes.sources ?? [] };
    const codigo = refusal ? "refusal" : "invalid_response";
    console.warn(
      `[Quitério] Gateway sem texto aproveitável (código ${codigo}; formatos: ${formatos.join(",") || "nenhum"}).`,
    );
    return tentarFallback(codigo);
  } catch (error) {
    const codigo = classificarErroGateway(error);
    const nome = error instanceof Error ? error.name : "erro";
    console.error(`[Quitério] Falha no gateway de IA (código ${codigo}; ${nome}).`);
    return tentarFallback(codigo);
  }
}

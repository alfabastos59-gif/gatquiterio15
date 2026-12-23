import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { cleanReply, type AssistantResult } from "./assistant-response";
import { respostaConversaDireta, respostaCurta } from "./conversa-direta";
import { assistantSearchPlan, webContext, type WebResearch } from "./search";
import { respostaComConselho } from "./conselhos-escola";
import {
  criarGerarGemini,
  criarLimitadorUso,
  responderViaGateway,
  selecionarProvedor,
  type GerarResposta,
} from "./quiterio-gateway";

// Protege a cota gratuita: no máximo 12 chamadas de IA por minuto nesta
// instância do servidor (o teto gratuito do Gemini é por minuto e por dia).
const limitadorCotaGratuita = criarLimitadorUso(12, 60_000);
import {
  classificarTema,
  montarInstrucoes,
  podeResponderLocalSemIA,
  type ContextosPrompt,
} from "./prompt-quiterio";

const Input = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(20000) })).min(1).max(20),
});

export const conversarComQuiterio = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }): Promise<AssistantResult> => {
    const ultima = data.messages[data.messages.length - 1]?.content ?? "";
    const anterior = [...data.messages].reverse().find((message) => message.role === "assistant")?.content ?? "";
    const social = respostaConversaDireta(ultima);
    // Saudação/despedida não leva conselho escolar.
    if (social) {
      return { status: "ok", reply: respostaComConselho(social, anterior, { incluirConselho: false }), sources: [] };
    }

    // Economia: tema da casa com resposta local curada não chama a IA (custo zero).
    if (podeResponderLocalSemIA(data.messages)) {
      const { respostaLocalTematica } = await import("./resposta-local");
      const local = respostaLocalTematica(data.messages)?.trim();
      if (local) {
        return {
          status: "ok",
          reply: respostaComConselho(respostaCurta(cleanReply(local)), anterior),
          sources: [],
        };
      }
    }

    // Pesquisa web só para pedido explícito ou fato atual (assistantSearchPlan),
    // nunca para conhecimento geral estável nem tema local.
    let research: WebResearch | null = null;
    const plano = assistantSearchPlan(data.messages);
    if (plano.needed) {
      try {
        const { researchWeb } = await import("./web-search.server");
        research = await researchWeb(plano.query, AbortSignal.timeout(18000));
      } catch (error) {
        console.error("[Quitério] Pesquisa indisponível", error);
        research = { sources: [], notice: "Pesquisa indisponível.", checkedAt: new Date().toISOString(), status: "error" };
      }
    }

    // Prompt enxuto: cada bloco de conhecimento só entra se o tema pedir.
    const tema = classificarTema(data.messages);
    const contextos: ContextosPrompt = { pesquisa: webContext(research) || undefined };
    if (tema.biblioteca) {
      const { contextoBiblioteca } = await import("./biblioteca");
      contextos.acervo = contextoBiblioteca(ultima);
    }
    if (tema.missao) {
      const { contextoMissaoQuiterio } = await import("./missao-quiterio");
      contextos.missao = contextoMissaoQuiterio();
    }
    if (tema.maria) {
      const { contextoMariaQuiteria } = await import("./maria-quiteria");
      contextos.maria = contextoMariaQuiteria();
    }
    if (tema.projeto) {
      const { contextoSobreProjeto } = await import("./sobre-projeto");
      contextos.projeto = contextoSobreProjeto();
    }

    // Chave própria gratuita (GEMINI_API_KEY nos segredos do servidor) tem
    // prioridade; sem ela, o gateway Lovable continua como reserva.
    const provedor = selecionarProvedor({
      GEMINI_API_KEY: process.env["GEMINI_API_KEY"],
      QUITERIO_AI_MODEL: process.env["QUITERIO_AI_MODEL"],
    });
    const gerar: GerarResposta =
      provedor.tipo === "gemini"
        ? criarGerarGemini(provedor.chave)
        : ((await import("@lovable.dev/ai-gateway")).generateResponse as unknown as GerarResposta);
    return responderViaGateway({
      gerar,
      messages: data.messages,
      instructions: montarInstrucoes(tema, contextos),
      sources: research?.sources ?? [],
      respostaAnterior: anterior,
      modelo: provedor.modelo,
      antesDeChamar:
        provedor.tipo === "gemini"
          ? () => (limitadorCotaGratuita.tentar() ? undefined : "rate_limited")
          : undefined,
      fallbackLocal: async () => {
        const { respostaLocalTematica } = await import("./resposta-local");
        return respostaLocalTematica(data.messages);
      },
    });
  });

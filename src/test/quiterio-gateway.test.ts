import { describe, expect, it, vi } from "vitest";
import {
  classificarErroGateway,
  extrairTextoGateway,
  normalizarMensagens,
  responderViaGateway,
  type GerarResposta,
} from "@/lib/quiterio-gateway";
import { CONSELHOS_ESCOLA, respostaComConselho } from "@/lib/conselhos-escola";
import { respostaConversaDireta } from "@/lib/conversa-direta";

const pergunta = [{ role: "user" as const, content: "Qual é a capital da França?" }];
const semFallback = async () => undefined;

function gerarMock(impl: GerarResposta) {
  return vi.fn(impl) as unknown as GerarResposta & ReturnType<typeof vi.fn>;
}

describe("resposta via gateway (mocks, sem API real)", () => {
  it("sucesso: extrai output_text, limita tokens e passa sinal de timeout", async () => {
    const gerar = gerarMock(async () => ({
      output: [
        {
          type: "message",
          content: [{ type: "output_text", text: "A capital da França é Paris." }],
        },
      ],
    }));
    const result = await responderViaGateway({
      gerar,
      messages: pergunta,
      instructions: "instruções",
      fallbackLocal: semFallback,
    });
    expect(result.status).toBe("ok");
    if (result.status === "ok") expect(result.reply).toContain("Paris");
    const [payload, options] = gerar.mock.calls[0]!;
    expect(payload.max_output_tokens).toBeGreaterThan(0);
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  it("erro de crédito: devolve erro honesto, sem disfarçar de sucesso", async () => {
    const gerar = gerarMock(async () => {
      throw Object.assign(new Error("sem créditos"), { code: "payment_required", httpStatus: 402 });
    });
    const result = await responderViaGateway({
      gerar,
      messages: pergunta,
      instructions: "",
      fallbackLocal: semFallback,
    });
    expect(result).toMatchObject({ status: "error", code: "payment_required" });
    if (result.status === "error") expect(result.reply).toContain("sem créditos");
  });

  it("erro de chave/autenticação é classificado", async () => {
    const gerar = gerarMock(async () => {
      throw Object.assign(new Error("unauthorized"), { httpStatus: 401 });
    });
    const result = await responderViaGateway({
      gerar,
      messages: pergunta,
      instructions: "",
      fallbackLocal: semFallback,
    });
    expect(result).toMatchObject({ status: "error", code: "authentication_error" });
  });

  it("timeout: gateway travado não prende a interface", async () => {
    const gerar = gerarMock(() => new Promise(() => {}));
    const result = await responderViaGateway({
      gerar,
      messages: pergunta,
      instructions: "",
      fallbackLocal: semFallback,
      timeoutMs: 20,
    });
    expect(result).toMatchObject({ status: "error", code: "timeout" });
  });

  it("resposta vazia vira erro classificado, não frase genérica de sucesso", async () => {
    const gerar = gerarMock(async () => ({ output: [{ type: "reasoning", content: [] }] }));
    const result = await responderViaGateway({
      gerar,
      messages: pergunta,
      instructions: "",
      fallbackLocal: semFallback,
    });
    expect(result).toMatchObject({ status: "error", code: "invalid_response" });
  });

  it("recusa do modelo é reconhecida", async () => {
    const gerar = gerarMock(async () => ({
      output: [
        { type: "message", content: [{ type: "refusal", refusal: "Não posso ajudar com isso." }] },
      ],
    }));
    const result = await responderViaGateway({
      gerar,
      messages: pergunta,
      instructions: "",
      fallbackLocal: semFallback,
    });
    expect(result).toMatchObject({ status: "error", code: "refusal" });
  });

  it("fallback local temático responde quando o gateway falha", async () => {
    const gerar = gerarMock(async () => {
      throw Object.assign(new Error("rede"), { code: "network_error" });
    });
    const result = await responderViaGateway({
      gerar,
      messages: [{ role: "user", content: "Como funciona o empréstimo?" }],
      instructions: "",
      fallbackLocal: async () => "Você pode pegar até 2 livros por 14 dias corridos.",
    });
    expect(result.status).toBe("ok");
    if (result.status === "ok") expect(result.reply).toContain("14 dias");
  });

  it("mensagem longa é truncada com aviso, sem quebrar", async () => {
    const gerar = gerarMock(async () => ({ output_text: "Entendi sua pergunta longa." }));
    const result = await responderViaGateway({
      gerar,
      messages: [{ role: "user", content: "pergunta ".repeat(1000) }],
      instructions: "",
      fallbackLocal: semFallback,
    });
    expect(result.status).toBe("ok");
    if (result.status === "ok") expect(result.reply).toContain("mensagem longa");
    const [payload] = gerar.mock.calls[0]!;
    expect(payload.input[0]!.content.length).toBeLessThanOrEqual(4001);
  });

  it("histórico enviado ao modelo não leva os conselhos anexados", () => {
    const { messages } = normalizarMensagens([
      { role: "assistant", content: `O prazo é de 14 dias. ${CONSELHOS_ESCOLA[0]}` },
      { role: "user", content: "E quantos livros?" },
    ]);
    expect(messages[0]!.content).toBe("O prazo é de 14 dias.");
  });

  it("saudação não ganha conselho escolar", () => {
    const social = respostaConversaDireta("Oi, tudo bem?") ?? "";
    const reply = respostaComConselho(social, "", { incluirConselho: false });
    expect(reply).not.toContain("Conselho:");
    expect(respostaComConselho("O prazo é de 14 dias.")).toContain("Conselho:");
  });

  it("extrai formatos alternativos e classifica status HTTP", () => {
    expect(extrairTextoGateway({ choices: [{ message: { content: "Olá!" } }] }).text).toBe("Olá!");
    expect(extrairTextoGateway({ output_text: "Direto." }).text).toBe("Direto.");
    expect(classificarErroGateway(Object.assign(new Error("x"), { status: 429 }))).toBe(
      "rate_limited",
    );
    expect(classificarErroGateway(Object.assign(new Error("x"), { status: 503 }))).toBe(
      "operation_failed",
    );
  });
});

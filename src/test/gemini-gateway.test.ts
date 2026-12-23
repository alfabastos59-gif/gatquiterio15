import { describe, expect, it, vi } from "vitest";
import {
  criarGerarGemini,
  criarLimitadorUso,
  ENDPOINT_GEMINI,
  MODELO_GEMINI_PADRAO,
  MODELO_PADRAO,
  responderViaGateway,
  selecionarProvedor,
} from "@/lib/quiterio-gateway";

const pergunta = [{ role: "user" as const, content: "Quem foi o Barão de Itararé?" }];
const semFallback = async () => undefined;

function fetchMock(status: number, corpo: unknown) {
  return vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => corpo,
  })) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

describe("chave própria gratuita (Gemini) com mocks, sem API real", () => {
  it("com GEMINI_API_KEY usa o Gemini; sem ela, mantém o gateway Lovable", () => {
    expect(selecionarProvedor({ GEMINI_API_KEY: "chave-de-teste" })).toEqual({
      tipo: "gemini",
      chave: "chave-de-teste",
      modelo: MODELO_GEMINI_PADRAO,
    });
    expect(selecionarProvedor({})).toEqual({ tipo: "lovable", modelo: MODELO_PADRAO });
    expect(selecionarProvedor({ GEMINI_API_KEY: "  " }).tipo).toBe("lovable");
    // Modelo trocável sem novo deploy, nos dois provedores.
    expect(
      selecionarProvedor({ GEMINI_API_KEY: "k", QUITERIO_AI_MODEL: "gemini-outro" }).modelo,
    ).toBe("gemini-outro");
    expect(selecionarProvedor({ QUITERIO_AI_MODEL: "openai/outro" }).modelo).toBe("openai/outro");
  });

  it("sucesso: chama o endpoint compatível com a chave só no cabeçalho", async () => {
    const fetchImpl = fetchMock(200, {
      choices: [{ message: { content: "Foi um jornalista e humorista brasileiro." } }],
    });
    const result = await responderViaGateway({
      gerar: criarGerarGemini("chave-de-teste", fetchImpl),
      messages: pergunta,
      instructions: "Você é o Quitério.",
      fallbackLocal: semFallback,
      modelo: MODELO_GEMINI_PADRAO,
    });
    expect(result.status).toBe("ok");
    if (result.status === "ok") expect(result.reply).toContain("humorista");
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe(ENDPOINT_GEMINI);
    expect(init.headers.Authorization).toBe("Bearer chave-de-teste");
    const corpo = JSON.parse(init.body as string);
    expect(corpo.model).toBe(MODELO_GEMINI_PADRAO);
    expect(corpo.max_tokens).toBe(450);
    expect(corpo.messages[0]).toEqual({ role: "system", content: "Você é o Quitério." });
    expect(init.body).not.toContain("chave-de-teste");
  });

  it("cota gratuita estourada (429) vira mensagem honesta de limite atingido", async () => {
    const fetchImpl = fetchMock(429, { error: { status: "RESOURCE_EXHAUSTED" } });
    const result = await responderViaGateway({
      gerar: criarGerarGemini("chave-de-teste", fetchImpl),
      messages: pergunta,
      instructions: "",
      fallbackLocal: semFallback,
      modelo: MODELO_GEMINI_PADRAO,
    });
    expect(result).toMatchObject({ status: "error", code: "quota_exceeded" });
    if (result.status === "error") {
      expect(result.reply).toContain("limite gratuito");
      expect(result.reply).toContain("Missão Quitério");
    }
  });

  it("chave inválida (401) é classificada como erro de acesso, sem expor a chave", async () => {
    const fetchImpl = fetchMock(401, { error: { message: "API key not valid" } });
    const result = await responderViaGateway({
      gerar: criarGerarGemini("chave-errada", fetchImpl),
      messages: pergunta,
      instructions: "",
      fallbackLocal: semFallback,
      modelo: MODELO_GEMINI_PADRAO,
    });
    expect(result).toMatchObject({ status: "error", code: "authentication_error" });
    if (result.status === "error") expect(result.reply).not.toContain("chave-errada");
  });

  it("limitador de uso protege a cota: bloqueia acima do teto por minuto", async () => {
    const limitador = criarLimitadorUso(2, 60_000);
    expect(limitador.tentar(1_000)).toBe(true);
    expect(limitador.tentar(2_000)).toBe(true);
    expect(limitador.tentar(3_000)).toBe(false);
    expect(limitador.tentar(62_000)).toBe(true);

    // Bloqueado, nem chama o provedor; cai no fallback/erro honesto.
    const gerar = vi.fn(async () => ({ output_text: "não deveria chamar" }));
    const result = await responderViaGateway({
      gerar: gerar as never,
      messages: pergunta,
      instructions: "",
      fallbackLocal: semFallback,
      antesDeChamar: () => "rate_limited",
    });
    expect(gerar).not.toHaveBeenCalled();
    expect(result).toMatchObject({ status: "error", code: "rate_limited" });
  });
});

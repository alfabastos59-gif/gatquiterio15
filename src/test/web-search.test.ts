import { describe, expect, it, vi, afterEach } from "vitest";
import { assistantSearchPlan, webFallback } from "../lib/search";
import { awesomeSource, currencyCode, frankfurterSource } from "../lib/currency";
import { parseDuckDuckGo, researchWeb } from "../lib/web-search.server";

afterEach(() => vi.unstubAllGlobals());
describe("Pesquisa ampliada do Quitério", () => {
  it("só pesquisa pedidos externos ou fatos atuais", () => {
    expect(assistantSearchPlan([{ role: "user", content: "Explique a fotossíntese" }]).needed).toBe(false);
    expect(assistantSearchPlan([{ role: "user", content: "Pesquise sobre fotossíntese" }]).needed).toBe(true);
    expect(assistantSearchPlan([{ role: "user", content: "Qual a cotação do dólar hoje?" }]).needed).toBe(true);
    expect(assistantSearchPlan([{ role: "user", content: "Notícias de hoje" }]).needed).toBe(true);
  });
  it("não pesquisa saudações com o nome reconhecido errado", () => {
    for (const content of ["Quitério", "Boa noite Quitéria", "Olá, Quitério!", "Tudo bem?", "Quem é você?"]) {
      expect(assistantSearchPlan([{ role: "user", content }]).needed).toBe(false);
    }
  });
  it("não lê artigos brutos quando a IA falha", () => {
    const result = webFallback({ status: "found", notice: "", checkedAt: "2026-12-06", sources: [
      { title: "Restaurante Quitéria", url: "https://example.org", snippet: "Linguine do Mar, polvo, caviar", provider: "Exa" },
    ] });
    expect(result).not.toContain("Linguine");
    expect(result).not.toContain("caviar");
    expect(result.length).toBeLessThan(200);
  });
  it("preserva conhecimento local da escola e Maria Quitéria", () => {
    for (const content of ["Quem criou o aplicativo?", "Quem foi Maria Quitéria?", "Como funciona o empréstimo?", "Missão Quitério", "Me indica um livro"]) {
      expect(assistantSearchPlan([{ role: "user", content }]).needed).toBe(false);
    }
  });
  it("mantém o assunto local nas continuações", () => {
    expect(assistantSearchPlan([{ role: "user", content: "Quem foi Maria Quitéria?" }, { role: "user", content: "Onde ela nasceu?" }]).needed).toBe(false);
  });
  it("reconhece dólar, euro e bitcoin sem confundir notícias", () => {
    expect(currencyCode("Qual a cotação do dólar?")).toBe("USD");
    expect(currencyCode("Quanto custa o euro?")).toBe("EUR");
    expect(currencyCode("Preço do bitcoin")).toBe("BTC");
    expect(currencyCode("Notícias do dólar hoje")).toBeNull();
  });
  it("valida valores e data das cotações", () => {
    expect(awesomeSource({ USDBRL: { code: "USD", codein: "BRL", bid: "5.25", ask: "5.26", timestamp: "1700000000" } }, "USD")?.snippet).toContain("5,2500");
    expect(awesomeSource({ USDBRL: { bid: -1 } }, "USD")).toBeNull();
    expect(frankfurterSource({ base: "EUR", date: "2026-12-04", rates: { BRL: 6 } }, "EUR")?.snippet).toContain("2026-12-04");
  });
  it("descarta links inseguros e extrai resultados HTML", () => {
    const result = parseDuckDuckGo('<div class="result"><a class="result__a" href="javascript:alert(1)">Ruim</a></div><div class="result"><a class="result__a" href="https://example.org/article">Ciência</a><span class="result__snippet">Fato confirmado</span></div>');
    expect(result).toHaveLength(1);
    expect(result[0]?.url).toBe("https://example.org/article");
  });
  it("avisa quando os provedores falham, sem inventar dados", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const research = await researchWeb("notícias hoje", new AbortController().signal);
    expect(research.sources).toEqual([]);
    expect(research.status).toBe("error");
    expect(webFallback(research)).toContain("Não consegui confirmar");
  });
});
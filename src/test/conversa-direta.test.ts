import { describe, expect, it } from "vitest";
import { respostaConversaDireta, respostaCurta } from "../lib/conversa-direta";

describe("conversa direta com o avatar", () => {
  it("aceita saudação com nome opcional e erro do reconhecimento", () => {
    for (const text of ["Boa noite Quitério", "Boa noite Quitéria", "Quitério, olá!", "Tudo bem?"]) {
      expect(respostaConversaDireta(text)).toBeDefined();
    }
  });
  it("recebe chamada pelo nome sem transformar em pesquisa", () => {
    expect(respostaConversaDireta("Quitério")).toBeDefined();
    expect(respostaConversaDireta("")).toBeUndefined();
  });
  it("não oculta perguntas nem confunde a personagem histórica", () => {
    expect(respostaConversaDireta("Quitério, como funciona o empréstimo?")).toBeUndefined();
    expect(respostaConversaDireta("Quem foi Maria Quitéria?")).toBeUndefined();
  });
  it("limita a fala gerada a três frases", () => {
    expect(respostaCurta("Um. Dois. Três. Quatro.")).toBe("Um. Dois. Três.");
  });
  it("limita a fala gerada a 450 caracteres", () => {
    expect(respostaCurta("palavra ".repeat(100)).length).toBeLessThanOrEqual(450);
  });
});
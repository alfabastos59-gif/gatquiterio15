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
  it("limita a fala gerada a quatro frases, cortando em fronteira de frase", () => {
    expect(respostaCurta("Um. Dois. Três. Quatro. Cinco.")).toBe("Um. Dois. Três. Quatro.");
  });
  it("limita a fala gerada a 700 caracteres sem cortar no meio do raciocínio", () => {
    const longa = `${"Uma frase completa e bem explicada para o aluno. ".repeat(30)}`;
    const curta = respostaCurta(longa);
    expect(curta.length).toBeLessThanOrEqual(700);
    expect(curta.endsWith(".")).toBe(true);
    expect(respostaCurta("palavra ".repeat(200)).length).toBeLessThanOrEqual(700);
  });
});
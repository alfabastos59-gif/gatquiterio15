import { describe, expect, it } from "vitest";
import { CONSELHOS_ESCOLA, respostaComConselho } from "@/lib/conselhos-escola";
import { respostaLocalQuiterio } from "@/lib/resposta-local";
import { respostaConversaDireta } from "@/lib/conversa-direta";

describe("conselho ao aluno em cada resposta", () => {
  it("preserva a informação e acrescenta um único conselho", () => {
    const resposta = respostaComConselho("Você pode pegar até 2 livros.");
    expect(resposta).toBe(`Você pode pegar até 2 livros. ${CONSELHOS_ESCOLA[0]}`);
  });

  it("alterna os quatro temas informados e volta ao primeiro", () => {
    let anterior = "";
    for (const conselho of [...CONSELHOS_ESCOLA, CONSELHOS_ESCOLA[0]]) {
      anterior = respostaComConselho("O prazo é de 14 dias.", anterior);
      expect(anterior.endsWith(conselho)).toBe(true);
      expect(anterior.match(/Conselho:/g)).toHaveLength(1);
    }
  });

  it("não inclui conselho em saudação, mas inclui na resposta local de reserva", () => {
    const social = respostaConversaDireta("Boa noite Quitério") ?? "";
    const local = respostaLocalQuiterio([{ role: "user", content: "Como funciona o empréstimo?" }]);
    expect(respostaComConselho(social, "", { incluirConselho: false })).not.toContain("Conselho:");
    expect(respostaComConselho(local)).toContain("14 dias corridos");
    expect(respostaComConselho(local)).toContain(CONSELHOS_ESCOLA[0]);
  });

  it("não acumula conselhos ao preparar novamente uma resposta", () => {
    const primeira = respostaComConselho("O livro está disponível.");
    expect(respostaComConselho(primeira, primeira)).toBe(`O livro está disponível. ${CONSELHOS_ESCOLA[1]}`);
  });

  it("limita a informação longa sem cortar o conselho final", () => {
    const resposta = respostaComConselho("Uma explicação longa com muitas palavras ".repeat(30));
    expect(resposta.length).toBeLessThanOrEqual(700 + 1 + CONSELHOS_ESCOLA[0].length);
    expect(resposta.endsWith(CONSELHOS_ESCOLA[0])).toBe(true);
  });
});
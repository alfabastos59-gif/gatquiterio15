import { describe, expect, it } from "vitest";
import { respostaLocalQuiterio } from "@/lib/resposta-local";

describe("resposta local do Quitério", () => {
  it("não desvia perguntas gerais para sugestões de livros", () => {
    const reply = respostaLocalQuiterio([{ role: "user", content: "Explique a fotossíntese" }]);
    expect(reply).not.toMatch(/recomendo|acervo|Separei/);
    expect(reply).toContain("com segurança");
  });
  it("recomenda livros de aventura do acervo sem cair em erro", () => {
    const r = respostaLocalQuiterio([{ role: "user", content: "Me indica um livro de aventura" }]);
    expect(r).not.toContain("novelo");
    expect(r).toMatch(/disponível|emprestado/);
  });

  it("recomenda ficção disponível quando pedido", () => {
    const r = respostaLocalQuiterio([{ role: "user", content: "Tem ficção disponível?" }]);
    expect(r).toContain("disponível");
  });

  it("responde as regras oficiais de empréstimo", () => {
    const r = respostaLocalQuiterio([{ role: "user", content: "Como funciona o empréstimo?" }]);
    expect(r).toContain("até 2 livros");
    expect(r).toContain("14 dias corridos");
    expect(r).toContain("7 dias");
  });

  it("explica participação na Missão Quitério sem pedir o código", () => {
    const r = respostaLocalQuiterio([{ role: "user", content: "Como participar da Missão Quitério?" }]);
    expect(r).toContain("código individual de aluno");
    expect(r).toContain("sem compartilhar");
    expect(r).toContain("5 livros");
  });

  it("explica bônus e corrida da Missão Quitério", () => {
    const bonus = respostaLocalQuiterio([{ role: "user", content: "Como ganho bônus na Missão?" }]);
    expect(bonus).toContain("Desafio Surpresa não dá bônus");
    expect(bonus).toContain("melhora sua nota");

    const corrida = respostaLocalQuiterio([{ role: "user", content: "Quais são as fases da corrida?" }]);
    expect(corrida).toContain("Fazenda, Milharal, Sertão, Floresta, Cidade à noite");
    expect(corrida).toContain("Puff");
    expect(corrida).toContain("+50");
  });

  it("explica controles em pergunta de continuação sobre a Missão", () => {
    const r = respostaLocalQuiterio([
      { role: "user", content: "Como funciona a Missão Quitério?" },
      { role: "assistant", content: "Para participar da Missão Quitério, faça login com seu código." },
      { role: "user", content: "Quais são os controles no celular?" },
    ]);
    expect(r).toContain("W, A, S, D");
    expect(r).toContain("botões de toque");
  });
});
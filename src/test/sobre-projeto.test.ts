import { describe, expect, it } from "vitest";
import { contextoSobreProjeto, SOBRE_PROJETO } from "@/lib/sobre-projeto";
import { respostaLocalQuiterio } from "@/lib/resposta-local";

const perguntar = (content: string) => respostaLocalQuiterio([{ role: "user", content }]);

describe("conhecimento institucional do aplicativo", () => {
  it("informa o endereço do colégio fornecido pelo responsável", () => {
    expect(SOBRE_PROJETO.endereco).toBe("Estrada de São José s/n - Distrito de Maria Quitéria");
    expect(perguntar("Onde fica o Colégio Estadual do Campo Maria Quitéria?")).toContain("Estrada de São José s/n - Distrito de Maria Quitéria");
    expect(perguntar("Qual é o endereço da escola?")).toContain("Estrada de São José s/n - Distrito de Maria Quitéria");
    expect(contextoSobreProjeto()).toContain("Estrada de São José s/n - Distrito de Maria Quitéria");
  });
  it("responde localização em continuação sem confundir com a biografia", () => {
    const resposta = respostaLocalQuiterio([
      { role: "user", content: "Quem desenvolveu o aplicativo?" },
      { role: "assistant", content: perguntar("Quem desenvolveu o aplicativo?") },
      { role: "user", content: "Onde fica?" },
    ]);
    expect(resposta).toContain("Estrada de São José s/n - Distrito de Maria Quitéria");
    expect(perguntar("Onde nasceu Maria Quitéria?")).toContain("Itapororocas");
  });
  it("atribui o desenvolvimento aos alunos informados", () => {
    expect(SOBRE_PROJETO.autores).toBe("alunos do Educa Mais Bahia");
    const resposta = perguntar("Quem desenvolveu o aplicativo?");
    expect(resposta).toContain("desenvolvido em 2026 pelos alunos do Educa Mais Bahia no Colégio Estadual do Campo Maria Quitéria de tempo integral");
    expect(resposta).not.toContain("Info CECMQ - TI");
    expect(contextoSobreProjeto()).not.toContain("Info CECMQ - TI");
  });
  it("informa o ano de 2026 inclusive na continuação", () => {
    const resposta = respostaLocalQuiterio([
      { role: "user", content: "Quem criou o aplicativo?" },
      { role: "assistant", content: perguntar("Quem criou o aplicativo?") },
      { role: "user", content: "Em que ano?" },
    ]);
    expect(resposta).toContain("2026");
  });
  it("identifica a escola de tempo integral", () => {
    expect(perguntar("Para qual escola foi desenvolvido o aplicativo?")).toContain("Colégio Estadual do Campo Maria Quitéria de tempo integral");
  });
  it("explica os objetivos educacionais e de organização", () => {
    const resposta = perguntar("Por que um software para a biblioteca?");
    expect(resposta).toContain("evitar perdas");
    expect(resposta).toContain("aproximar os alunos da leitura");
  });
  it("informa as operações do sistema sem confundi-las com o assistente", () => {
    const resposta = perguntar("Como funciona o sistema da biblioteca?");
    for (const funcionalidade of SOBRE_PROJETO.funcionalidades) expect(resposta).toContain(funcionalidade);
    expect(resposta).toContain("não executo essas operações");
    expect(resposta).toContain("acessível de qualquer dispositivo");
  });
  it("compartilha os fatos institucionais com o contexto da IA", () => {
    const contexto = contextoSobreProjeto();
    expect(contexto).toContain("2026");
    expect(contexto).toContain(SOBRE_PROJETO.autores);
    expect(contexto).toContain(SOBRE_PROJETO.visao);
    expect(contexto).toContain(SOBRE_PROJETO.impacto);
  });
  it("preserva perguntas históricas e regras de empréstimo", () => {
    expect(perguntar("Quem foi Maria Quitéria?")).toContain("Guerra da Independência");
    expect(perguntar("Como funciona o empréstimo?")).not.toContain("Educa Mais Bahia");
  });
});
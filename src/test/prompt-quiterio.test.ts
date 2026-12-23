import { describe, expect, it, vi } from "vitest";
import {
  classificarTema,
  montarInstrucoes,
  podeResponderLocalSemIA,
} from "@/lib/prompt-quiterio";
import {
  MAX_TOKENS_RESPOSTA,
  MODELO_PADRAO,
  normalizarMensagens,
  responderViaGateway,
  type GerarResposta,
} from "@/lib/quiterio-gateway";
import { contextoBiblioteca } from "@/lib/biblioteca";
import { contextoMissaoQuiterio } from "@/lib/missao-quiterio";
import { contextoMariaQuiteria } from "@/lib/maria-quiteria";
import { contextoSobreProjeto } from "@/lib/sobre-projeto";
import { respostaLocalTematica } from "@/lib/resposta-local";

const user = (content: string) => ({ role: "user" as const, content });
const assistant = (content: string) => ({ role: "assistant" as const, content });

const contextos = {
  missao: contextoMissaoQuiterio(),
  maria: contextoMariaQuiteria(),
  projeto: contextoSobreProjeto(),
  acervo: contextoBiblioteca("livro de aventura"),
};

describe("prompt enxuto por tema (economia de créditos)", () => {
  it("pergunta geral não carrega acervo, Missão, biografia nem projeto", () => {
    const msgs = [user("Quem foi Barão de Itararé?")];
    const tema = classificarTema(msgs);
    expect(tema).toEqual({ missao: false, maria: false, projeto: false, biblioteca: false });
    const instrucoes = montarInstrucoes(tema, contextos);
    expect(instrucoes).not.toContain("CONTEXTO DO ACERVO");
    expect(instrucoes).not.toContain("MISSÃO QUITÉRIO");
    expect(instrucoes).not.toContain("MARIA QUITÉRIA\nNome");
    expect(instrucoes).not.toContain("ORIGEM E PROPÓSITO");
    expect(instrucoes.length).toBeLessThan(900);
  });

  it("pergunta de biblioteca carrega só o acervo", () => {
    const msgs = [user("Tem livro de aventura disponível?")];
    const tema = classificarTema(msgs);
    expect(tema.biblioteca).toBe(true);
    const instrucoes = montarInstrucoes(tema, contextos);
    expect(instrucoes).toContain("CONTEXTO DO ACERVO");
    expect(instrucoes).not.toContain("REGRAS OFICIAIS DA MISSÃO");
    expect(instrucoes).not.toContain("CONHECIMENTO HISTÓRICO");
  });

  it("pergunta da Missão carrega só as regras da Missão", () => {
    const tema = classificarTema([user("Como ganho bônus na Missão Quitério?")]);
    expect(tema.missao).toBe(true);
    const instrucoes = montarInstrucoes(tema, contextos);
    expect(instrucoes).toContain("REGRAS OFICIAIS DA MISSÃO");
    expect(instrucoes).not.toContain("CONTEXTO DO ACERVO");
  });

  it("continuação herda o tema (Maria Quitéria)", () => {
    const msgs = [
      user("Quem foi Maria Quitéria?"),
      assistant("Maria Quitéria foi uma heroína da Independência."),
      user("E onde ela nasceu?"),
    ];
    expect(classificarTema(msgs).maria).toBe(true);
  });

  it("prompt geral é pelo menos 8x menor que o prompt completo antigo", () => {
    const completo = montarInstrucoes(
      { missao: true, maria: true, projeto: true, biblioteca: true },
      contextos,
    );
    const geral = montarInstrucoes(classificarTema([user("O que é fotossíntese?")]), contextos);
    expect(geral.length * 8).toBeLessThan(completo.length);
  });
});

describe("resposta local sem IA nos temas da casa", () => {
  it("Missão, Maria Quitéria, projeto e empréstimo respondem local", () => {
    expect(podeResponderLocalSemIA([user("Como ganho bônus na Missão?")])).toBe(true);
    expect(podeResponderLocalSemIA([user("Onde Maria Quitéria nasceu?")])).toBe(true);
    expect(podeResponderLocalSemIA([user("Quem criou o aplicativo?")])).toBe(true);
    expect(podeResponderLocalSemIA([user("Qual o prazo de empréstimo de um livro?")])).toBe(true);
    expect(podeResponderLocalSemIA([user("Me recomenda um livro de aventura")])).toBe(true);
  });

  it("pergunta geral e explicação completa vão para a IA", () => {
    expect(podeResponderLocalSemIA([user("Quem foi Barão de Itararé?")])).toBe(false);
    expect(podeResponderLocalSemIA([user("Conte a biografia completa de Maria Quitéria")])).toBe(false);
    expect(podeResponderLocalSemIA([user("Explique tudo sobre a Missão Quitério")])).toBe(false);
  });

  it("a resposta local temática existe para os temas da casa (gateway nem é chamado)", () => {
    // O servidor só chama o gateway se isto vier vazio; aqui provamos que vem cheio.
    for (const pergunta of [
      "Como ganho bônus na Missão?",
      "Onde Maria Quitéria nasceu?",
      "Quem criou o aplicativo?",
      "Qual o prazo de empréstimo de um livro?",
    ]) {
      expect(respostaLocalTematica([user(pergunta)])).toBeTruthy();
    }
  });
});

describe("histórico, saída e modelo econômicos", () => {
  it("histórico enviado tem no máximo 6 mensagens, antigas truncadas", () => {
    const msgs = Array.from({ length: 12 }, (_, i) =>
      i % 2 === 0 ? user("x".repeat(2000)) : assistant("y".repeat(2000)),
    );
    msgs.push(user("pergunta final"));
    const { messages } = normalizarMensagens(msgs);
    expect(messages).toHaveLength(6);
    expect(messages.at(-1)?.content).toBe("pergunta final");
    for (const m of messages.slice(0, -1)) expect(m.content.length).toBeLessThanOrEqual(701);
  });

  it("modelo padrão é o Luna barato e a saída é limitada", async () => {
    expect(MODELO_PADRAO).toBe("openai/gpt-6-luna");
    expect(MAX_TOKENS_RESPOSTA).toBeLessThanOrEqual(450);
    const gerar = vi.fn(async () => ({ output_text: "Paris é a capital da França." }));
    await responderViaGateway({
      gerar: gerar as unknown as GerarResposta,
      messages: [user("Qual é a capital da França?")],
      instructions: "persona",
      fallbackLocal: async () => undefined,
    });
    const [payload] = gerar.mock.calls[0] as unknown as [
      { model: string; max_output_tokens: number },
    ];
    expect(payload.model).toBe("openai/gpt-6-luna");
    expect(payload.max_output_tokens).toBe(MAX_TOKENS_RESPOSTA);
  });

  it("modelo pode ser trocado por configuração sem mudar o padrão", async () => {
    const gerar = vi.fn(async () => ({ output_text: "ok" }));
    await responderViaGateway({
      gerar: gerar as unknown as GerarResposta,
      messages: [user("oi?")],
      instructions: "",
      modelo: "openai/gpt-6-astra",
      fallbackLocal: async () => undefined,
    });
    const [payload] = gerar.mock.calls[0] as unknown as [{ model: string }];
    expect(payload.model).toBe("openai/gpt-6-astra");
  });
});

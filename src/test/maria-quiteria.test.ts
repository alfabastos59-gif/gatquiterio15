import { describe, expect, it } from "vitest";
import { MARIA_QUITERIA, contextoMariaQuiteria } from "@/lib/maria-quiteria";
import { respostaLocalQuiterio } from "@/lib/resposta-local";

const perguntar = (content: string) => respostaLocalQuiterio([{ role: "user", content }]);

describe("conhecimento histórico de Maria Quitéria", () => {
  it("reconhece a primeira mulher a assentar praça e seu nome alternativo", () => {
    const resposta = perguntar("Quem foi Maria Quitéria?");
    expect(resposta).toContain("Maria Quitéria de Jesus Medeiros");
    expect(resposta).toContain("primeira mulher a assentar praça");
    expect(resposta).toContain("Guerra da Independência do Brasil");
  });
  it("informa o local de nascimento fornecido", () => {
    expect(perguntar("Onde nasceu Maria Quitéria?")).toContain("São José de Itapororocas");
    expect(MARIA_QUITERIA.nascimento.local).toContain("Feira de Santana, Bahia");
  });
  it("informa a data e o local de falecimento fornecidos", () => {
    expect(perguntar("Quando morreu Maria Quitéria?")).toContain("21 de agosto de 1853, em Salvador, Bahia");
  });
  it("mantém o tema histórico nas perguntas de continuação", () => {
    const resposta = respostaLocalQuiterio([
      { role: "user", content: "Quem foi Maria Quitéria?" },
      { role: "assistant", content: perguntar("Quem foi Maria Quitéria?") },
      { role: "user", content: "Onde ela nasceu?" },
    ]);
    expect(resposta).toContain("27 de julho de 1792");
    expect(resposta).toContain("São José de Itapororocas");
  });
  it("usa a condecoração documentada pelo Arquivo Nacional", () => {
    const resposta = perguntar("Qual condecoração Maria Quitéria recebeu?");
    expect(resposta).toContain("20 de agosto de 1823");
    expect(resposta).toContain("Dom Pedro I");
    expect(resposta).toContain("Ordem Imperial do Cruzeiro");
  });
  it("não confunde o nome histórico com as regras da Missão", () => {
    expect(perguntar("Maria Quitéria lutou em quais batalhas?")).toContain("Rio Paraguaçu");
    expect(perguntar("Quais são as fases da Missão Quitério?")).toContain("Fazenda, Milharal");
  });
  it("não inventa a causa da morte", () => {
    expect(perguntar("Como Maria Quitéria morreu?")).toContain("Não tenho a causa de sua morte confirmada");
  });
  it("inclui os mesmos fatos estruturados no contexto da IA", () => {
    expect(contextoMariaQuiteria()).toContain(MARIA_QUITERIA.falecimento.data);
    expect(contextoMariaQuiteria()).toContain(MARIA_QUITERIA.identidade);
    expect(contextoMariaQuiteria()).toContain(MARIA_QUITERIA.fontes[1]);
  });
});
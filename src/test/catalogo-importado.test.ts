import { describe, expect, it } from "vitest";
import catalogo from "@/data/biblioteca.json";
import { buscarAutores, buscarLivros, CATALOGO_ATUALIZADO_EM, contextoBiblioteca } from "@/lib/biblioteca";

describe("acervo público importado da biblioteca", () => {
  it("consulta Fernando e Isaura com título e autor corrigidos", () => {
    const livro = buscarLivros("Fernando e Isaura")[0];
    expect(livro?.titulo).toBe("A história do amor de Fernando e Isaura");
    expect(livro?.autor).toBe("Ariano Suassuna");
    expect(contextoBiblioteca("Fernando e Isaura")).toContain("Ariano Suassuna");
  });

  it("preserva os 172 livros do backup", () => {
    expect(catalogo.livros).toHaveLength(172);
    expect(new Set(catalogo.livros.map((livro) => livro.id)).size).toBe(172);
  });

  it("publica apenas campos permitidos, sem registros pessoais", () => {
    expect(Object.keys(catalogo).sort()).toEqual(["autores", "gerado_em", "instituicao", "livros"]);
    for (const livro of catalogo.livros) {
      expect(Object.keys(livro).sort()).toEqual([
        "ano", "autor", "categoria", "descricao", "disponivel", "id",
        "quantidade", "quantidade_disponivel", "titulo",
      ]);
    }
    for (const autor of catalogo.autores) {
      expect(Object.keys(autor).sort()).toEqual(["categoria", "frases", "nome", "papel", "periodo"]);
    }
  });

  it("consulta o título e a quantidade disponível do backup", () => {
    const livro = buscarLivros("50 Crônicas Escolhidas")[0];
    expect(livro?.titulo).toBe("50 Crônicas Escolhidas");
    expect(livro?.autor).toBe("Rubem Braga");
    expect(livro?.quantidade_disponivel).toBe(1);
  });

  it("preserva a indisponibilidade registrada no backup", () => {
    const livro = buscarLivros("Análise Linguística nos gêneros textuais")[0];
    expect(livro?.titulo).toBe("Análise Linguística nos gêneros textuais");
    expect(livro?.quantidade_disponivel).toBe(0);
  });

  it("mantém os autores públicos ativos e suas frases", () => {
    const autor = buscarAutores("Manoel de Barros").find((item) => item.nome === "Manoel de Barros");
    expect(catalogo.autores).toHaveLength(521);
    expect(autor?.frases).toContain("Tudo que eu não invento é falso.");
  });

  it("preserva a data real do backup para a resposta não alegar dados ao vivo", () => {
    expect(CATALOGO_ATUALIZADO_EM).toBe("2026-11-08T23:49:01.222Z");
    expect(contextoBiblioteca("50 Crônicas Escolhidas")).toContain(CATALOGO_ATUALIZADO_EM);
  });
});
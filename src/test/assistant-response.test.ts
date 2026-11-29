import { describe, expect, it } from "vitest";
import { cleanReply, failedResponse } from "@/lib/assistant-response";

describe("assistant response recovery", () => {
  it("removes adjacent duplicated sentences", () => {
    expect(cleanReply("O prazo é 14 dias. O prazo é 14 dias. Você pode renovar."))
      .toBe("O prazo é 14 dias. Você pode renovar.");
  });
  it("removes a repeated whole answer", () => {
    expect(cleanReply("São dois livros. O prazo é 14 dias. São dois livros. O prazo é 14 dias."))
      .toBe("São dois livros. O prazo é 14 dias.");
  });
  it("keeps an honest unknown answer successful, not a service error", () => {
    expect(cleanReply("Não tenho essa informação. Você pode perguntar à equipe da biblioteca."))
      .toBe("Não tenho essa informação. Você pode perguntar à equipe da biblioteca.");
    expect(failedResponse("timeout").status).toBe("error");
  });
});
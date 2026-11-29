import { describe, expect, it } from "vitest";
import { VoiceInputGuard, canUseBrowserFallback } from "@/lib/voice-guard";
import { ECHO_COOLDOWN_MS } from "@/lib/voice-wake";

describe("voice feedback protection", () => {
  it("blocks recognition during a response and its entire cooldown", () => {
    const gate = new VoiceInputGuard();
    gate.startTurn();
    expect(gate.canListen(1000)).toBe(false);
    gate.endTurn(5000);
    expect(gate.canListen(5000 + ECHO_COOLDOWN_MS - 1)).toBe(false);
    expect(gate.canListen(5000 + ECHO_COOLDOWN_MS)).toBe(true);
  });
  it("rejects own speech including a wake word and partial recent sentences", () => {
    const gate = new VoiceInputGuard();
    gate.markSpoken("Eu sou o Quitério. Cada leitor pode pegar até dois livros ao mesmo tempo.", 1000);
    expect(gate.acceptQuestion("Quitério, cada leitor pode pegar até dois livros", 3000)).toBe(false);
    expect(gate.isEcho("Eu sou o Quitério", 3000)).toBe(true);
    expect(gate.acceptQuestion("Quitério, e como posso renovar?", 3000)).toBe(true);
  });
  it("extends echo memory to the end of a long speech", () => {
    const gate = new VoiceInputGuard();
    gate.startTurn();
    gate.markSpoken("Quitério recomenda um livro de aventura", 1000);
    gate.endTurn(60000);
    expect(gate.isEcho("Quitério recomenda um livro de aventura", 62000)).toBe(true);
    expect(gate.isEcho("Quitério recomenda um livro de aventura", 75000)).toBe(false);
  });
  it("rejects duplicate recognition results but allows a later intentional repeat", () => {
    const gate = new VoiceInputGuard();
    expect(gate.acceptQuestion("Tem aventura?", 1000)).toBe(true);
    expect(gate.acceptQuestion("Tem aventura?", 1100)).toBe(false);
    expect(gate.acceptQuestion("Tem aventura?", 5000)).toBe(true);
  });
  it("uses browser speech only before a Fish clip has started", () => {
    expect(canUseBrowserFallback(false, false, false)).toBe(true);
    expect(canUseBrowserFallback(false, false, true)).toBe(false);
    expect(canUseBrowserFallback(true, false, false)).toBe(false);
    expect(canUseBrowserFallback(false, true, false)).toBe(false);
  });
});
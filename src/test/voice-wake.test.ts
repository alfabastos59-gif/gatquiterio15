import { describe, expect, it } from "vitest";
import { ECHO_COOLDOWN_MS, voiceQuestion } from "@/lib/voice-wake";

describe("Direct microphone questions", () => {
  it("accepts questions without saying Quitério", () => {
    expect(voiceQuestion("Tem aventura?")).toBe("Tem aventura?");
  });
  it("accepts consecutive direct questions without a wake word", () => {
    expect(voiceQuestion("Como funciona o empréstimo?")).toBe("Como funciona o empréstimo?");
    expect(voiceQuestion("E quantos livros posso pegar?")).toBe("E quantos livros posso pegar?");
  });
  it("keeps addressing Quitério optional", () => {
    expect(voiceQuestion("Quitério, tem aventura?")).toBe("tem aventura?");
  });
  it("does not submit empty speech or the name alone", () => {
    expect(voiceQuestion("  ")).toBeNull();
    expect(voiceQuestion("Quitério")).toBeNull();
  });
  it("preserves the name when it belongs to the question", () => {
    expect(voiceQuestion("Como funciona a Missão Quitério?")).toBe("Como funciona a Missão Quitério?");
  });
  it("allows half a second for speaker echo to settle", () => {
    expect(ECHO_COOLDOWN_MS).toBe(500);
  });
});

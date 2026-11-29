import { describe, expect, it } from "vitest";
import { expressionForSpeech, expressionPose, pointerAttention } from "@/components/quiterio/avatar-expression";

describe("avatar attention and speech gestures", () => {
  it("keeps pointer attention bounded, and returns to frontal attention at the center", () => {
    expect(pointerAttention(5000, -5000, 200, 200, 800, 600)).toEqual({ x: 1, y: -1 });
    expect(pointerAttention(200, 200, 200, 200, 800, 600)).toEqual({ x: 0, y: 0 });
  });
  it("chooses gentle gestures before upbeat cues for an apology", () => {
    expect(expressionForSpeech("Sinto muito! Não consegui encontrar esse livro.")).toBe("gentle");
    expect(expressionForSpeech("Que aventura! Vamos ler.")).toBe("friendly");
    expect(expressionForSpeech("Você prefere ficção?")).toBe("curious");
    expect(expressionForSpeech("O empréstimo está disponível.")).toBe("neutral");
  });
  it("nods with real speech energy, not during a silent pause", () => {
    const silent = expressionPose("speaking", "friendly", 300, 0, { x: 0, y: 0 });
    const voiced = expressionPose("speaking", "friendly", 300, 1, { x: 0, y: 0 });
    expect(silent.y).toBe(0);
    expect(voiced.y).toBeGreaterThan(4);
    expect(expressionPose("listening", "neutral", 300, 0, { x: 0, y: 0 }).tilt).toBeGreaterThan(0);
  });
  it("disables attention and head gestures with reduced motion", () => {
    expect(expressionPose("speaking", "friendly", 300, 1, { x: 1, y: 1 }, true)).toEqual({ x: 0, y: 0, tilt: 0 });
  });
});
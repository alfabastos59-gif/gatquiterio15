import { afterEach, describe, expect, it, vi } from "vitest";
import { VoiceTurn } from "@/lib/voice-turn";

afterEach(() => vi.useRealTimers());

describe("Microphone turn capture", () => {
  it("sends a direct interim question after a 1.2 second pause", () => {
    vi.useFakeTimers();
    const submit = vi.fn();
    new VoiceTurn(submit).update("Tem aventura?", false);
    vi.advanceTimersByTime(1199);
    expect(submit).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(submit).toHaveBeenCalledExactlyOnceWith("Tem aventura?");
  });
  it("waits while recognized words are changing", () => {
    vi.useFakeTimers();
    const submit = vi.fn();
    const turn = new VoiceTurn(submit);
    turn.update("Como funciona", false);
    vi.advanceTimersByTime(1000);
    turn.update("Como funciona o empréstimo?", false);
    vi.advanceTimersByTime(1199);
    expect(submit).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(submit).toHaveBeenCalledExactlyOnceWith("Como funciona o empréstimo?");
  });
  it("does not delay unchanged interim results forever", () => {
    vi.useFakeTimers();
    const submit = vi.fn();
    const turn = new VoiceTurn(submit);
    turn.update("Tem ficção?", false);
    vi.advanceTimersByTime(1000);
    turn.update("Tem ficção?", false);
    vi.advanceTimersByTime(200);
    expect(submit).toHaveBeenCalledExactlyOnceWith("Tem ficção?");
  });
  it("sends final results once without waiting for the pause", () => {
    vi.useFakeTimers();
    const submit = vi.fn();
    const turn = new VoiceTurn(submit);
    turn.update("Quero um livro", false);
    turn.update("Quero um livro de aventura", true);
    turn.finish();
    vi.runAllTimers();
    expect(submit).toHaveBeenCalledExactlyOnceWith("Quero um livro de aventura");
  });
  it("retains interim words when the recognition session ends", () => {
    const submit = vi.fn();
    const turn = new VoiceTurn(submit);
    turn.update("Quantos livros posso pegar?", false);
    turn.finish();
    expect(submit).toHaveBeenCalledExactlyOnceWith("Quantos livros posso pegar?");
  });
  it("discards speech when muted, hidden, aborted for a response, or failed", () => {
    vi.useFakeTimers();
    const submit = vi.fn();
    const turn = new VoiceTurn(submit);
    turn.update("Pergunta incompleta", false);
    turn.cancel();
    turn.finish();
    vi.runAllTimers();
    expect(submit).not.toHaveBeenCalled();
  });
  it("never sends empty recognition", () => {
    const submit = vi.fn();
    const turn = new VoiceTurn(submit);
    turn.update(" ", true);
    expect(submit).not.toHaveBeenCalled();
  });
});
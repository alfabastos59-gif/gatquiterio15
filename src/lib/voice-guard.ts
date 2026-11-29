import { ECHO_COOLDOWN_MS } from "./voice-wake";

export const ECHO_MEMORY_MS = 15000;
export const DUPLICATE_WINDOW_MS = 4000;

function normalized(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/\b(quiterio|kiterio|quiteria)\b/g, " ")
    .replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

/** One guard per conversation; timers and visibility changes share the same deadline. */
export class VoiceInputGuard {
  private blockedUntil = 0;
  private inTurn = false;
  private spoken: { text: string; until: number }[] = [];
  private lastQuestion: { text: string; at: number } | null = null;

  startTurn() { this.inTurn = true; }
  endTurn(now: number) {
    this.inTurn = false;
    this.blockedUntil = now + ECHO_COOLDOWN_MS;
    this.spoken = this.spoken.map((s) => ({ ...s, until: now + ECHO_MEMORY_MS }));
  }
  canListen(now: number) { return !this.inTurn && now >= this.blockedUntil; }
  waitMs(now: number) { return Math.max(0, this.blockedUntil - now); }
  markSpoken(text: string, now: number) {
    this.spoken = [...this.spoken.filter((s) => s.until > now), { text: normalized(text), until: now + ECHO_MEMORY_MS }].slice(-3);
  }
  isEcho(text: string, now: number) {
    const candidate = normalized(text);
    const words = candidate.split(" ").filter(Boolean);
    return this.spoken.some((s) => {
      if (now >= s.until || !candidate) return false;
      if (candidate === s.text) return true;
      if (words.length < 3) return false;
      if (` ${s.text} `.includes(` ${candidate} `)) return true;
      if (words.length < 5) return false;
      const said = new Set(s.text.split(" "));
      return words.filter((w) => said.has(w)).length / words.length >= 0.85;
    });
  }
  acceptQuestion(text: string, now: number) {
    const candidate = normalized(text);
    if (!candidate || !this.canListen(now) || this.isEcho(text, now)) return false;
    if (this.lastQuestion?.text === candidate && now - this.lastQuestion.at < DUPLICATE_WINDOW_MS) return false;
    this.lastQuestion = { text: candidate, at: now };
    return true;
  }
}

/** A failed clip must not replay a whole reply after it has already started speaking. */
export function canUseBrowserFallback(aborted: boolean, muted: boolean, playbackStarted: boolean) {
  return !aborted && !muted && !playbackStarted;
}
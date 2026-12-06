export const SPEECH_PAUSE_MS = 1200;

/** Retain interim recognition until a final result, session end, or transcript pause. */
export class VoiceTurn {
  private text = "";
  private timer: ReturnType<typeof setTimeout> | null = null;
  private closed = false;

  constructor(private readonly submit: (text: string) => void) {}

  update(text: string, final: boolean) {
    if (this.closed) return;
    const next = text.trim();
    const changed = next !== this.text;
    this.text = next;
    if (final) { this.finish(); return; }
    if (!changed) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = next ? setTimeout(() => this.finish(), SPEECH_PAUSE_MS) : null;
  }

  finish() {
    if (this.closed) return;
    const text = this.text;
    this.cancel();
    if (text) this.submit(text);
  }

  cancel() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.text = "";
    this.closed = true;
  }
}
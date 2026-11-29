export type AvatarExpression = "friendly" | "curious" | "gentle" | "neutral";
export type AvatarActivity = "standby" | "listening" | "processing" | "speaking";

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Conservative, local cues: never change the answer or delay voice playback. */
export function expressionForSpeech(text: string): AvatarExpression {
  const normalized = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/\b(desculp|sinto muito|infelizmente|nao se preocupe|nao consegui)/.test(normalized)) return "gentle";
  if (text.includes("?")) return "curious";
  if (text.includes("!") || /\b(oi|ola|otimo|legal|aventura|vamos|parabens|adorei)\b/.test(normalized)) return "friendly";
  return "neutral";
}

export function pointerAttention(x: number, y: number, centerX: number, centerY: number, width: number, height: number) {
  return {
    x: clamp((x - centerX) / Math.max(1, width / 2), -1, 1),
    y: clamp((y - centerY) / Math.max(1, height / 2), -1, 1),
  };
}

export function expressionPose(
  state: AvatarActivity,
  expression: AvatarExpression,
  timeMs: number,
  voiceEnergy: number,
  attention: { x: number; y: number },
  reducedMotion = false,
) {
  if (reducedMotion) return { x: 0, y: 0, tilt: 0 };
  const energy = clamp(voiceEnergy, 0, 1);
  const speaking = state === "speaking";
  const cadence = Math.sin(timeMs / 310);
  const tilt = state === "listening" ? 0.025
    : state === "processing" ? -0.025
    : speaking && expression === "curious" ? 0.03
    : speaking && expression === "gentle" ? -0.02 : 0;
  return {
    x: attention.x * 6,
    y: attention.y * 3 + (speaking ? cadence * energy * (expression === "friendly" ? 5 : 3) : Math.sin(timeMs / 1800) * 0.7),
    tilt: tilt + attention.x * 0.018 + (speaking ? Math.sin(timeMs / 650) * energy * 0.015 : 0),
  };
}
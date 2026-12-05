export const ECHO_COOLDOWN_MS = 500;

/** Accept direct questions; addressing Quitério at the start remains optional. */
export function voiceQuestion(text: string) {
  const question = text.trim().replace(/^(?:quitério|quiterio|kiterio|quiteria)\b[\s,.!?]*/i, "").trim();
  return question || null;
}

/** Browser-safe social intent: addressing the avatar is not a web-search request. */
export function respostaConversaDireta(text: string): string | undefined {
  const normalized = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const name = "(?:quiterio|quiteria|kytterio)";
  const question = normalized.replace(new RegExp(`^${name}\\b\\s*`), "")
    .replace(new RegExp(`\\s*\\b${name}$`), "").trim();
  if (!question && normalized) return "Oi! Estou aqui. Pode fazer sua pergunta.";
  if (/^(oi|ola|bom dia|boa tarde|boa noite)( (tudo bem|como vai|como voce esta))?$/.test(question)) {
    return "Olá! Eu sou o Quitério, o gatinho da biblioteca. Como posso ajudar você?";
  }
  if (/^(tudo bem|como vai|como voce esta)$/.test(question)) return "Estou bem e feliz em conversar com você! Qual é sua pergunta?";
  if (/^(quem e voce|qual (e )?(o )?seu nome)$/.test(question)) return "Eu sou o Quitério, o gatinho da biblioteca. Como posso ajudar você?";
  if (/^(obrigado|obrigada|muito obrigado|muito obrigada)$/.test(question)) return "De nada! Estou aqui quando precisar.";
  if (/^(tchau|ate logo|boa noite e ate amanha)$/.test(question)) return "Até logo! Foi bom conversar com você.";
  return undefined;
}

/**
 * Bound generated speech for voice playback. Prefer cutting at a sentence
 * boundary so the answer never stops mid-thought; only a single very long
 * sentence is shortened, at a clause/word boundary.
 */
export function respostaCurta(text: string, maxSentences = 4, maxChars = 700): string {
  const sentences = (text.trim().match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [])
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const kept: string[] = [];
  for (const sentence of sentences.slice(0, maxSentences)) {
    const candidate = [...kept, sentence].join(" ");
    if (candidate.length > maxChars && kept.length > 0) break;
    kept.push(sentence);
    if (candidate.length > maxChars) break;
  }
  const reply = kept.join(" ");
  if (reply.length <= maxChars) return reply;
  const slice = reply.slice(0, maxChars - 1);
  const clause = Math.max(slice.lastIndexOf(", "), slice.lastIndexOf("; "), slice.lastIndexOf(" — "));
  const end = clause > maxChars / 2 ? clause : slice.lastIndexOf(" ");
  return `${slice.slice(0, end > 0 ? end : maxChars - 1).replace(/[,:;.!?]+$/, "")}…`;
}
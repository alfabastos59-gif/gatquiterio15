import type { WebSource } from "./search";

export type AssistantResult =
  | { status: "ok"; reply: string; sources?: WebSource[] }
  | { status: "error"; reply: string; code: string };

/** Drop consecutive duplicate sentences without removing intentional words within a sentence. */
export function cleanReply(text: string) {
  const sentences = text.trim().match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [];
  const kept: string[] = [];
  for (const sentence of sentences) {
    const value = sentence.trim();
    if (value && value.toLocaleLowerCase("pt-BR") !== kept.at(-1)?.toLocaleLowerCase("pt-BR")) kept.push(value);
  }
  // Providers may repeat an entire multi-sentence answer as well.
  if (kept.length > 1 && kept.length % 2 === 0) {
    const half = kept.length / 2;
    if (kept.slice(0, half).join(" ") === kept.slice(half).join(" ")) return kept.slice(0, half).join(" ");
  }
  return kept.join(" ");
}

export function failedResponse(code: string): AssistantResult {
  const reply = code === "quota_exceeded"
    ? "O limite gratuito de respostas foi atingido por agora. Tente mais tarde — perguntas da biblioteca e da Missão Quitério continuam funcionando."
    : code === "rate_limited"
      ? "O serviço de respostas está ocupado. Aguarde um pouco antes de tentar novamente."
      : code === "payment_required"
        ? "O serviço de respostas está sem créditos. A equipe responsável precisa verificar isso."
        : ["configuration_error", "authentication_error", "permission_denied"].includes(code)
        ? "O serviço de respostas está indisponível. A equipe responsável precisa verificar o acesso."
        : code === "timeout" || code === "cancelled"
          ? "A resposta demorou demais e eu parei de esperar. Sua pergunta foi mantida: toque em tentar novamente."
          : code === "refusal"
            ? "Não posso responder a essa pergunta desse jeito. Tente reformular de outra forma."
            : code === "request_rejected"
              ? "Não consegui entender essa pergunta. Tente escrever de um jeito mais simples ou mais curto."
              : "Não consegui acessar o serviço de respostas agora. Sua pergunta foi mantida para você tentar novamente.";
  return { status: "error", reply, code };
}
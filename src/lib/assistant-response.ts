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
  const reply = code === "rate_limited"
    ? "O serviço de respostas está ocupado. Aguarde um pouco antes de tentar novamente."
    : code === "payment_required"
      ? "O serviço de respostas está sem créditos. A equipe responsável precisa verificar isso."
      : ["configuration_error", "authentication_error", "permission_denied"].includes(code)
        ? "O serviço de respostas está indisponível. A equipe responsável precisa verificar o acesso."
        : "Não consegui acessar o serviço de respostas agora. Sua pergunta foi mantida para você tentar novamente.";
  return { status: "error", reply, code };
}
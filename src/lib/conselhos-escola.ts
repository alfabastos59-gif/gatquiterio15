import { cleanReply } from "./assistant-response";
import { respostaCurta } from "./conversa-direta";

/** One brief school-care reminder per answer, independent of the AI provider. */
export const CONSELHOS_ESCOLA = [
  "Conselho: jogue papéis e embalagens nas lixeiras e separe os recicláveis quando houver coleta seletiva.",
  "Conselho: mantenha mochila, cadernos e garrafa em ordem, sem papéis no chão nem restos de lanche nas mesas.",
  "Conselho: não rabisque carteiras, paredes ou portas e avise a equipe se derramar líquido ou quebrar algo.",
  "Conselho: cuide da higiene dos banheiros e mantenha pátios, refeitório e corredores livres de sujeira.",
] as const;

/** Remove conselhos já anexados (ex.: do histórico enviado ao modelo, para não ecoarem). */
export function removerConselhos(text: string): string {
  return CONSELHOS_ESCOLA.reduce((reply, item) => reply.replaceAll(item, ""), text).replace(/\s+/g, " ").trim();
}

export function respostaComConselho(
  text: string,
  respostaAnterior = "",
  opcoes: { incluirConselho?: boolean } = {},
): string {
  const anterior = CONSELHOS_ESCOLA.findIndex((conselho) => respostaAnterior.includes(conselho));
  const conselho = CONSELHOS_ESCOLA[(anterior + 1) % CONSELHOS_ESCOLA.length] ?? CONSELHOS_ESCOLA[0];
  // Reapplying the finalizer must not accumulate reminders or truncate the new one.
  const resposta = respostaCurta(cleanReply(removerConselhos(text)));
  const pontuada = resposta && !/[.!?…]$/.test(resposta) ? `${resposta}.` : resposta;
  // Saudações e respostas sociais não levam conselho escolar.
  if (opcoes.incluirConselho === false) return pontuada;
  return `${pontuada} ${conselho}`.trim();
}
import { amostraDisponivel, buscarAutores, buscarLivros, norm, REGRAS_EMPRESTIMO } from "./biblioteca";
import { MISSAO_QUITERIO } from "./missao-quiterio";
import { respostaMariaQuiteria } from "./maria-quiteria";
import { respostaSobreProjeto } from "./sobre-projeto";
import { respostaConversaDireta } from "./conversa-direta";

export type MensagemConversa = { role: "user" | "assistant"; content: string };

const TERMOS_MISSAO = [
  "missao",
  "desafio",
  "surpresa",
  "bonus",
  "corrida",
  "fase",
  "fases",
  "trator",
  "tratores",
  "miado sonico",
  "puff",
  "resgat",
  "jogar com o quiterio",
  "testar fase",
  "codigo de aluno",
  "codigo",
  "login",
  "estrela",
  "coracao",
  "coracoes",
  "patada",
  "wasd",
  "setas",
  "shift",
  "espaco",
  "camera",
  "controles",
  "controle",
  "treinar",
];

function ehSobreMissao(textoNorm: string, anteriorAssistenteNorm: string) {
  if (TERMOS_MISSAO.some((t) => textoNorm.includes(t))) return true;
  const contextoMissao = ["missao quiterio", "corrida 3d", "desafio surpresa", "testar fases"].some((t) =>
    anteriorAssistenteNorm.includes(t),
  );
  if (!contextoMissao) return false;
  return ["continuar", "continua", "proximo", "proxima", "como joga", "celular", "tecla", "pular", "correr", "pausar"].some((t) =>
    textoNorm.includes(t),
  );
}

function responderMissao(q: string) {
  const m = MISSAO_QUITERIO;
  if (/(controle|tecla|andar|correr|pular|patada|miar|pausar|camera|celular|toque|girar|wasd|shift|espaco|esc)/.test(q)) {
    return `Na corrida, use ${m.controles.mover.join(", ")} para andar, ${m.controles.correr[0]} para correr, ${m.controles.pular[0]} para pular e ${m.controles.patada.join(" ou ")} para dar patada. A tecla ${m.controles.miadoSonico[0]} solta o miado sônico na fase ${m.corrida.faseMiadoSonico}, ${m.controles.miar[0]} mia, ${m.controles.pausar[0]} pausa e ${m.controles.camera} gira a câmera. No celular aparecem botões de toque, e vale girar a tela.`;
  }
  if (/(trein|testar fase)/.test(q)) {
    return "Em Testar fases, você pode jogar qualquer fase da corrida para treinar. Esse modo não grava progresso e não gasta seus bônus.";
  }
  if (/(fase 4|trator|miado sonico|fase 5|puff|resgat)/.test(q)) {
    return `Na fase ${m.corrida.faseTratores}, fique de olho nos tratores e use o miado sônico na tecla ${m.controles.miadoSonico[0]}. Já na fase ${m.corrida.faseResgate}, sua missão é resgatar a ${m.corrida.resgate.personagem} na ${m.corrida.resgate.local}.`;
  }
  if (/(bonus|melhor)/.test(q)) {
    return `Somente os desafios de livros dão bônus, e apenas quando você melhora sua nota; o Desafio Surpresa não dá bônus. Cada bônus vale ${m.bonus.corridasPorBonus} corrida em Jogar com o Quitério.`;
  }
  if (/(corrida|fase|jogar com o quiterio|recompensa|50|continu)/.test(q)) {
    return `A corrida 3D tem ${m.corrida.coracoes} corações e ${m.corrida.fases.length} fases: ${m.corrida.fases.join(", ")}. Na fase ${m.corrida.faseTratores} há tratores para enfrentar com o miado sônico, e na fase ${m.corrida.faseResgate} você resgata a ${m.corrida.resgate.personagem} na ${m.corrida.resgate.local}. Concluir uma fase gasta ${m.corrida.conclusao.bonusConsumidos} bônus, libera a próxima e dá +${m.corrida.conclusao.recompensa}.`;
  }
  if (/(desafio|surpresa|pergunta|corac|estrela)/.test(q)) {
    return `Cada livro seu na biblioteca vira um cartão de desafio, até ${m.desafios.maxLivros} livros, com ${m.desafios.perguntasLivro} perguntas cada. Também existe o Desafio Surpresa com ${m.desafios.perguntasSurpresa} perguntas, inclusive para quem não tem livros. Você joga com ${m.desafios.coracoes} corações e pode ganhar de ${m.desafios.estrelasMin} a ${m.desafios.estrelasMax} estrelas.`;
  }
  return `Para participar da Missão Quitério, faça login lá com seu código individual de aluno, sem compartilhar esse código aqui, e seu progresso fica salvo por aluno. Na biblioteca, até ${m.desafios.maxLivros} livros viram desafios de ${m.desafios.perguntasLivro} perguntas, e há o Desafio Surpresa de ${m.desafios.perguntasSurpresa} perguntas. Quer que eu explique os bônus e a corrida 3D?`;
}

function formatarLivro(l: { titulo: string; autor: string | null; quantidade_disponivel: number | null }) {
  const disp = (l.quantidade_disponivel ?? 0) > 0 ? "está disponível" : "está emprestado no momento";
  return `${l.titulo}, de ${l.autor || "autor não informado"}, que ${disp}`;
}

/**
 * Resposta local apenas quando o tema é conhecimento da casa (biblioteca,
 * Missão Quitério, Maria Quitéria, projeto). Para pergunta geral devolve
 * undefined, para o chamador mostrar o erro real em vez de disfarçá-lo.
 */
export function respostaLocalTematica(messages: MensagemConversa[]): string | undefined {
  const reply = respostaLocalQuiterio(messages);
  return reply.startsWith("Não consegui responder a essa pergunta com segurança") ? undefined : reply;
}

export function respostaLocalQuiterio(messages: MensagemConversa[]): string {
  const ultima = messages[messages.length - 1]?.content ?? "";
  const q = norm(ultima);
  const social = respostaConversaDireta(ultima);
  if (social) return social;
  const anteriorAssistente = norm(
    [...messages]
      .slice(0, -1)
      .reverse()
      .find((m) => m.role === "assistant")?.content ?? "",
  );

  const projeto = respostaSobreProjeto(q, anteriorAssistente);
  if (projeto) return projeto;
  const historia = respostaMariaQuiteria(q, anteriorAssistente);
  if (historia) return historia;
  if (ehSobreMissao(q, anteriorAssistente)) return responderMissao(q);

  if (/(emprest|devolv|devoluc|prazo|renov|multa|atras|quantos livros)/.test(q)) {
    return REGRAS_EMPRESTIMO;
  }

  if (!/\b(livro\w*|acervo|biblioteca|autor\w*|aventura|ficcao|classico\w*|romance\w*|literatura)\b/.test(q)) {
    return "Não consegui responder a essa pergunta com segurança agora. Pode reformular?";
  }

  const querDisponivel = q.includes("disponivel") || q.includes("disponiveis");
  const encontrados = buscarLivros(ultima, 6);
  const selecionados = (querDisponivel ? encontrados.filter((l) => (l.quantidade_disponivel ?? 0) > 0) : encontrados).slice(0, 2);
  if (selecionados.length === 1) {
    return `Eu recomendo ${formatarLivro(selecionados[0]!)}. Se quiser, posso sugerir outro título parecido do nosso acervo.`;
  }
  if (selecionados.length >= 2) {
    return `Separei duas dicas do acervo: ${formatarLivro(selecionados[0]!)}, e ${formatarLivro(selecionados[1]!)}. Qual deles chama mais sua atenção?`;
  }

  const autores = buscarAutores(ultima);
  if (autores.length > 0) {
    const a = autores[0]!;
    return `Temos registro de ${a.nome}${a.periodo ? `, de ${a.periodo}` : ""}. Quer que eu procure um livro parecido disponível na estante?`;
  }

  const sugestoes = amostraDisponivel(2);
  if (sugestoes.length >= 2) {
    return `Não encontrei exatamente isso no acervo, mas posso sugerir ${formatarLivro(sugestoes[0]!)}, ou ${formatarLivro(sugestoes[1]!)}. Também posso explicar as regras de empréstimo ou da Missão Quitério.`;
  }
  return "Posso indicar livros de aventura, ficção ou clássicos da biblioteca, além de explicar o empréstimo e a Missão Quitério. O que você prefere saber?";
}
/** Shared historical knowledge; dates and claims are backed by the sources below. */
export const MARIA_QUITERIA = {
  nome: "Maria Quitéria de Jesus",
  nomeAlternativo: "Maria Quitéria de Jesus Medeiros",
  nascimento: { data: "27 de julho de 1792", local: "São José de Itapororocas, na região de Feira de Santana, Bahia" },
  falecimento: { data: "21 de agosto de 1853", local: "Salvador, Bahia" },
  identidade: "Foi uma militar brasileira e heroína da Guerra da Independência do Brasil, reconhecida como a primeira mulher a assentar praça em uma unidade militar do país.",
  infancia: "Cresceu na zona rural da Bahia, perdeu a mãe ainda criança e ajudou a cuidar da casa e dos irmãos. Não recebeu educação escolar formal, mas aprendeu a montar e a manejar armas.",
  alistamento: "Em 1822, seu pai não permitiu que ela se alistasse. Maria Quitéria saiu de casa, usou roupas e corte de cabelo masculinos e entrou nas tropas com o nome Soldado Medeiros.",
  batalhao: "Integrou o Batalhão dos Voluntários do Príncipe, conhecido como Batalhão dos Periquitos pelas golas e punhos verdes do uniforme. Quando foi descoberta, o major Silva e Castro permitiu que continuasse, reconhecendo suas qualidades militares.",
  combates: "Lutou contra as tropas portuguesas resistentes à Independência na Bahia, destacando-se em combates na foz do Rio Paraguaçu, na Pituba e em Itapuã.",
  independencia: "A declaração de Independência em 7 de setembro de 1822 não encerrou os combates na Bahia. A saída das tropas portuguesas de Salvador em 2 de julho de 1823 marcou a consolidação da Independência na Bahia, luta da qual Maria Quitéria participou.",
  condecoracao: { data: "20 de agosto de 1823", autor: "Dom Pedro I", ordem: "Ordem Imperial do Cruzeiro", local: "Rio de Janeiro" },
  familia: "Depois da guerra, voltou à Bahia com uma carta de Dom Pedro I pedindo que seu pai a perdoasse. Casou-se com o lavrador Gabriel Pereira de Brito e teve uma filha; mais tarde, mudou-se para Salvador.",
  legado: "É lembrada pela coragem e pelo pioneirismo da participação feminina nas forças militares brasileiras. Uma estátua em sua homenagem foi inaugurada em 21 de agosto de 1953, na Praça da Soledade, em Salvador.",
  fontes: [
    "https://fgm.salvador.ba.gov.br/wp-content/uploads/2023/06/MARIA-QUITERIA-DE-JESUS-MEDEIROS.pdf",
    "https://www.gov.br/arquivonacional/pt-br/sites_eventos/sites-tematicos-1/brasil-oitocentista/documentos/maria-quiteria-recebe-a-insignia-de-cavaleiro-da-ordem-imperial-do-cruzeiro",
    "https://www.bbc.com/portuguese/brasil-59953275",
  ],
} as const;

export function contextoMariaQuiteria() {
  const m = MARIA_QUITERIA;
  return `CONHECIMENTO HISTÓRICO: MARIA QUITÉRIA
Nome: ${m.nome}; também conhecida como ${m.nomeAlternativo}.
${m.identidade}
Nascimento: ${m.nascimento.data}, em ${m.nascimento.local}.
Falecimento: ${m.falecimento.data}, em ${m.falecimento.local}.
${m.infancia}
${m.alistamento}
${m.batalhao}
${m.combates}
${m.independencia}
Em ${m.condecoracao.data}, ${m.condecoracao.autor} concedeu-lhe a insígnia de cavaleiro da ${m.condecoracao.ordem}, no ${m.condecoracao.local}.
${m.familia}
${m.legado}
Fontes para consulta, somente quando solicitadas: ${m.fontes.join("; ")}
Não confunda Maria Quitéria, a personagem histórica, com o gatinho Quitério ou a Missão Quitério. Não invente detalhes da vida, falas, causas da morte ou acontecimentos que não constem nesta base. Se faltar uma informação, diga que não tem esse detalhe confirmado. O nome do colégio é uma homenagem, mas não há dados confirmados aqui sobre sua fundação ou história.`;
}

/** Inputs are already accent-normalized by the local responder. */
export function respostaMariaQuiteria(q: string, anterior: string): string | null {
  const explicita = /\bmaria quiteria\b|\bsoldado medeiros\b/.test(q);
  const continuacao = /\bmaria quiteria\b/.test(anterior)
    && /\b(ela|dela|sua|seu|nasceu|morreu|faleceu|condecoracao|batalhao|continue|continuar|mais|infancia)\b/.test(q)
    && !/\b(missao|livro|emprestimo|quiterio|codigo)\b/.test(q);
  if (!explicita && !continuacao) return null;
  const m = MARIA_QUITERIA;
  if (/\b(escola|colegio)\b/.test(q) && /\b(fundacao|fundou|fundado|historia|quando)\b/.test(q)) {
    return "O colégio leva o nome de Maria Quitéria, heroína da Independência, mas não tenho informações confirmadas sobre a fundação ou a história da escola.";
  }
  if (/\b(fonte|fontes|referencia|referencias)\b/.test(q)) return `A biografia de Maria Quitéria pode ser consultada na Fundação Gregório de Mattos, da Prefeitura de Salvador, e no Arquivo Nacional. Fontes: ${m.fontes.slice(0, 2).join("; ")}`;
  if (/causa.*(morte|morreu)|como.*morreu/.test(q)) return `Maria Quitéria faleceu em ${m.falecimento.data}, em ${m.falecimento.local}. Não tenho a causa de sua morte confirmada nesta base histórica.`;
  if (/morreu|faleceu|falecimento|morte/.test(q)) return `Maria Quitéria faleceu em ${m.falecimento.data}, em ${m.falecimento.local}.`;
  if (/nasceu|nascimento/.test(q)) return `Maria Quitéria nasceu em ${m.nascimento.data}, em ${m.nascimento.local}.`;
  if (/condecor|homenag|premio|ordem|dom pedro/.test(q)) return `Em ${m.condecoracao.data}, Maria Quitéria recebeu de ${m.condecoracao.autor} a insígnia de cavaleiro da ${m.condecoracao.ordem}, no ${m.condecoracao.local}. ${m.legado}`;
  if (/infancia|crianca|educacao|estudou/.test(q)) return `Maria Quitéria cresceu na zona rural da Bahia. ${m.infancia}`;
  if (/marido|casou|familia|filh/.test(q)) return `Após a guerra, Maria Quitéria voltou à Bahia. ${m.familia}`;
  if (/batalhao|periquito|descobert/.test(q)) return `Maria Quitéria integrou as tropas da Independência. ${m.batalhao}`;
  if (/alist|medeiros|vestiu|disfarc|entrou/.test(q)) return `Maria Quitéria enfrentou as restrições impostas às mulheres de sua época. ${m.alistamento}`;
  if (/combate|lutou|batalha/.test(q)) return `Maria Quitéria participou das lutas pela Independência. ${m.combates}`;
  if (/independencia|2 de julho|dois de julho/.test(q)) return `Maria Quitéria foi uma heroína da Independência. ${m.independencia}`;
  if (/legado|importan|heroina|pioneir/.test(q)) return `Maria Quitéria é reconhecida como a primeira mulher a assentar praça em uma unidade militar brasileira. ${m.legado}`;
  if (continuacao && !/continue|continuar|mais/.test(q)) return "Sobre Maria Quitéria, não tenho esse detalhe confirmado na minha base histórica. Posso contar sobre seu alistamento, seus combates ou sua condecoração.";
  return `${m.nome}, também conhecida como ${m.nomeAlternativo}, nasceu em ${m.nascimento.local}. ${m.identidade} Alistou-se em 1822 como Soldado Medeiros e faleceu em ${m.falecimento.data}, em Salvador.`;
}
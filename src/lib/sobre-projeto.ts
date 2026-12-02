import { norm } from "./biblioteca";

/** Informações institucionais fornecidas pelo responsável pelo projeto. */
export const SOBRE_PROJETO = {
  autores: "alunos do Educa Mais Bahia (Info CECMQ - TI)",
  ano: 2026,
  escola: "Colégio Estadual do Campo Maria Quitéria de tempo integral",
  endereco: "Estrada de São José s/n - Distrito de Maria Quitéria",
  visao: "Tecnologia desenvolvida por quem vive a educação. No Educa Mais Bahia, nossos alunos transformam conhecimento em inovação, criando aplicativos que simplificam a rotina escolar, fortalecem a organização e promovem experiências mais humanas. Cada aplicativo desenvolvido representa aprendizado, criatividade e o compromisso de usar a tecnologia para gerar impacto positivo na educação.",
  biblioteca: "A biblioteca é o coração de toda escola: estudantes descobrem novos mundos, professores encontram apoio para suas aulas e a comunidade constrói o hábito da leitura. Sem organização, o acervo pode ficar esquecido ou sofrer extravios.",
  funcionalidades: ["cadastrar livros", "controlar empréstimos e devoluções", "identificar títulos disponíveis", "gerar relatórios para a gestão escolar"],
  impacto: "Economizar tempo, evitar perdas, valorizar o acervo, dar transparência ao trabalho da biblioteca e aproximar os alunos da leitura por meio de uma ferramenta moderna, acessível de qualquer dispositivo.",
} as const;

export function contextoSobreProjeto() {
  const p = SOBRE_PROJETO;
  return `ORIGEM E PROPÓSITO DO APLICATIVO DA BIBLIOTECA (informados pelo responsável):
Desenvolvido pelos ${p.autores} em ${p.ano}, para o ${p.escola}.
Localização do Colégio Estadual do Campo Maria Quitéria: ${p.endereco}. Não invente cidade, CEP, coordenadas ou orientações de trajeto.
${p.visao}
${p.biblioteca}
O sistema permite ${p.funcionalidades.join(", ")}.
Objetivos: ${p.impacto}
Estas funcionalidades são do sistema da biblioteca, não poderes deste assistente: não afirme executar cadastros, consultar dados privados ou gerar relatórios nesta conversa. Não invente nomes individuais de criadores ou outros detalhes do programa.`;
}

export function respostaSobreProjeto(pergunta: string, anterior = ""): string | undefined {
  const q = norm(pergunta);
  const contexto = norm(anterior);
  const pedeLocalizacao = /(localiza|endereco|onde.*(fica|situad|localiz)|como.*cheg)/.test(q);
  const mencionaEscola = /(colegio|escola|cecmq)/.test(q);
  const contextoEscola = /(colegio estadual do campo maria quiteria|aplicativo da biblioteca|educa mais bahia)/.test(contexto);
  if (pedeLocalizacao && (mencionaEscola || contextoEscola)) {
    return `O Colégio Estadual do Campo Maria Quitéria fica na ${SOBRE_PROJETO.endereco}.`;
  }
  const explicita = /(educa mais|info cecmq|quem.*(criou|cria|desenvolv|fez|autor|aplicativo|sistema|software)|(?:criou|criado|criador|desenvolv|autoria).*(aplicativo|sistema|software)|(?:aplicativo|sistema|software).*(biblioteca|escola|criad|desenvolv|serve|objetivo|funciona)|(?:por que|porque|importancia|proposito|objetivo).*(software|sistema|aplicativo))/.test(q);
  const continuacao = contexto.includes("educa mais bahia") && /^(e |quando|em que ano|qual ano|por que|porque|para que|qual.*objetivo|como.*ajuda|o que.*faz|conte mais|continue|e a escola|qual escola|para qual)/.test(q);
  if (!explicita && !continuacao) return undefined;
  const p = SOBRE_PROJETO;
  if (/(quando|ano)/.test(q)) return `O aplicativo da biblioteca foi desenvolvido em ${p.ano} pelos ${p.autores}, para o ${p.escola}.`;
  if (/(qual escola|para qual|qual colegio)/.test(q)) return `O aplicativo foi desenvolvido pelos ${p.autores} para o ${p.escola}. Ele valoriza o acervo e aproxima os estudantes da leitura.`;
  if (/(por que|porque|para que|importancia|proposito|objetivo|ajuda|beneficio)/.test(q)) return `O projeto dos ${p.autores} ajuda a organizar a biblioteca, economizar tempo e evitar perdas de livros. Para o ${p.escola}, significa valorizar o acervo, dar transparência ao trabalho e aproximar os alunos da leitura. É tecnologia desenvolvida por quem vive a educação.`;
  if (/(funciona|funcionalidade|o que.*faz|permite|serve)/.test(q)) return `O sistema da biblioteca desenvolvido pelos ${p.autores} permite ${p.funcionalidades.join(", ")}. A ferramenta é moderna e acessível de qualquer dispositivo. Aqui na conversa, eu explico o sistema, mas não executo essas operações nem acesso dados privados.`;
  if (/(o que e.*educa|sobre.*educa|conte mais|continue)/.test(q)) return `No Educa Mais Bahia, os alunos transformam conhecimento em inovação, criando aplicativos que simplificam a rotina escolar e promovem experiências mais humanas. O aplicativo da biblioteca foi desenvolvido pelos ${p.autores} em ${p.ano}. Ele representa aprendizado, criatividade e compromisso com impacto positivo na educação.`;
  return `O aplicativo da biblioteca foi desenvolvido pelos ${p.autores} em ${p.ano}, para o ${p.escola}. É tecnologia desenvolvida por quem vive a educação, unindo aprendizado e criatividade para organizar a biblioteca e incentivar a leitura.`;
}
# Chave própria gratuita no Agente Quitério (Google Gemini)

O Quitério pode responder usando uma chave gratuita do Google Gemini, sem
gastar os créditos de IA do Lovable. Se a chave não estiver cadastrada, ele
continua usando o gateway do Lovable, como antes — nada quebra.

## Passo a passo

1. **Crie a chave gratuita** no Google AI Studio:
   https://aistudio.google.com/apikey
   Entre com sua conta Google, clique em criar chave de API (Create API key)
   e copie a chave. Não envie essa chave em chat, e-mail ou código.
2. **Cadastre a chave como segredo no Lovable**: abra o projeto do Agente
   Quitério no Lovable, vá em **Settings → Secrets** (configurações →
   segredos) e adicione um segredo com o nome exato:

   `GEMINI_API_KEY`

   Cole a chave como valor e salve. Se o Lovable pedir para publicar/
   republicar o app para o segredo valer, confirme.
3. **Teste**: abra o app publicado e pergunte algo geral, por exemplo
   "Quem foi o Barão de Itararé?". Se responder, a chave própria está
   funcionando. Perguntas da biblioteca e da Missão Quitério já respondiam
   de graça pelo conhecimento local e continuam iguais.

## Limites gratuitos (confirmados em 23/12/2026)

- Modelo usado: `gemini-3.5-flash-lite`, gratuito na camada Free do Gemini
  (entrada e saída sem custo), segundo a página oficial de preços do Google.
- A cota gratuita é por projeto e o Google mostra os números exatos da sua
  conta em https://aistudio.google.com/rate-limit — em dezembro de 2026,
  projetos gratuitos mostravam cerca de **500 perguntas por dia** e
  **15 por minuto** nesse modelo. Os limites podem mudar sem aviso.
- O app ainda tem um freio próprio de 12 chamadas por minuto para não
  drenar a cota de uma vez.
- Se a cota do dia acabar, o Quitério avisa honestamente que o limite
  gratuito foi atingido e pede para tentar mais tarde; biblioteca e Missão
  continuam respondendo. A cota diária renova à meia-noite no horário do
  Pacífico (EUA), ou seja, de madrugada no Brasil.
- Sem cartão cadastrado no Google, estourar a cota só recusa a pergunta —
  não gera cobrança.

## Avisos importantes

- Na camada gratuita, o Google pode usar as perguntas e respostas para
  melhorar os produtos dele. Por isso, oriente os alunos a **não escrever
  dados pessoais** (nome completo, endereço, telefone) nas perguntas gerais.
  Temas da biblioteca e da Missão não são enviados ao Google.
- Para trocar o modelo sem mexer no código, cadastre outro segredo
  `QUITERIO_AI_MODEL` com o nome do modelo desejado. Sem esse segredo, o
  padrão é `gemini-3.5-flash-lite` (com chave) ou o modelo barato do
  Lovable (sem chave).
- Para voltar ao Lovable, basta apagar o segredo `GEMINI_API_KEY`.

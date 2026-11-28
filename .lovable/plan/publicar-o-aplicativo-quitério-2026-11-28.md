# Publicar o aplicativo Quitério

Hoje este projeto está vazio (só a página inicial padrão). O seu aplicativo está no arquivo enviado (pasta "quiterio": avatar falante com voz e respostas de IA). Para publicar, primeiro ele precisa entrar no projeto.

## Passos

1. Copiar o conteúdo da pasta "quiterio" do arquivo para o projeto, substituindo a página padrão (sem pastas .git nem node_modules).
2. Instalar as dependências do aplicativo.
3. Conferir que o aplicativo abre na pré-visualização: avatar aparece, conversa responde e a voz funciona.
4. Corrigir qualquer erro que aparecer.
5. Verificar a segurança antes de publicar.
6. Publicar e informar o endereço do site.

## Detalhes técnicos

- Origem: projeto TanStack Start já no formato Lovable; mantém as versões TanStack fixadas no package.json atual.
- Arquivos de mídia já são ponteiros de assets (.asset.json) e funcionam sem reenvio.
- Usa o Lovable AI Gateway (`src/lib/quiterio.functions.ts`) e uma rota de voz (`src/routes/api/tts.ts`); verificar se a rota de voz precisa de alguma chave secreta e, se sim, pedi-la pelo formulário seguro.
- Rodar os testes existentes em `src/test` com workers limitados.
- Publicar com preview_ui--publish após security--get_scan_results.

# Prumo • Plataforma de estudos

Versão 0.2 com React, TypeScript e IndexedDB. A demonstração usa dados fictícios. O modo local armazena o progresso no navegador. Use o backup antes de mudar de dispositivo.

## Desenvolvimento

Use Node 22, `npm ci` e `npm run build`. Para a prévia local use `npm run preview`. Rode `npx playwright install chromium` e `npm test` após as duas compilações.

## Publicação

O site estático fica em docs, na branch main. Para atualizar, copie os arquivos gerados em dist para docs após validar o conteúdo público. Não publique o HTML privado, documentos de estudo, backups ou senhas.

## Supabase opcional

O arquivo schema.sql cria a tabela com isolamento por usuário em um projeto novo. Somente após validar as políticas de acesso em ambiente de teste, configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY no processo de build. Nunca use chaves secretas no cliente. A sincronização é manual.

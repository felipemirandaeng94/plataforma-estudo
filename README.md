# Prumo

Aplicação pessoal de planejamento de estudos com armazenamento local, sincronização pelo Supabase e publicação pelo GitHub Pages.

## Estrutura

- `src/` reúne as telas, o plano inicial, as regras de estudo, o armazenamento e a configuração pública do Supabase.
- `scripts/build.mjs` compila a aplicação e gera os arquivos do site.
- `docs/` contém a publicação gerada para o GitHub Pages. Edite as fontes em `src/` e gere novamente.
- `supabase/` documenta a estrutura do banco. Em uma instalação nova, a ordem é `schema.sql` e `inbox.sql`. A conta e o bloqueio de cadastros são administrados separadamente no projeto existente.
- `tests/prumo.cjs` verifica o fluxo de estudos e simula as respostas do Supabase.

## Desenvolvimento

Use Node.js 22 ou superior. Na raiz, execute `npm ci`, depois `npm run build`. Para testar, execute também `npm run preview`, `npx playwright install chromium` e `npm test`. A variável CHROME aceita o caminho de um Chromium instalado.

A prévia local em `preview/` usa armazenamento separado e pode incluir materiais privados. Não publique essa pasta, credenciais, links de ativação nem backups. A configuração em `src/public-config.json` contém somente a URL do projeto e a chave publicável.

## Publicação

O GitHub Pages serve `main/docs`. Inclua a saída de `npm run build` no mesmo commit das alterações. O navegador busca o HTML atualizado ao abrir o site e recorre à cópia local quando estiver offline.

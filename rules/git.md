# Git, commits e PR

## Branches

- Uma branch por funcionalidade, saindo da `main` sincronizada (`git fetch origin && git switch main && git merge --ff-only origin/main`).
- Prefixos: `feat/` (funcionalidade), `fix/` (correção), `docs/` (documentação), `refactor/`, `test/`.
- Nome curto em kebab-case, ex.: `feat/maestria-armas`, `fix/salvaguarda-morte`, `docs/agents-md`.
- Nunca commitar direto na `main` nem fazer push direto nela. O merge do PR é feito pelo usuário.
- Somente o proprietário do projeto decide sobre recursos do projeto (código, dados e catálogos); nada de recurso novo entra sem PR aprovado por ele.

## Commits

- Mensagens em pt-BR, no imperativo e com prefixo de área quando ajudar: `PDF:`, `UI:`, `regras:`, `testes:`, `docs:`.
- Um commit por alteração coerente; não misture refatoração grande com funcionalidade nova no mesmo commit.
- Antes de commitar: `git status --short` limpo do que não deve entrar; sem artefatos temporários (PDFs de teste, JSONs, logs) no repositório.
- O repositório não tem `user.name`/`user.email` próprios; os commits já feitos usam autor local. Use `git -c user.name=... -c user.email=...` ou a configuração global, sem alterar arquivos de configuração do projeto.

## Pull request

- Envie a branch com `git push -u origin <branch>`.
- Todo PR segue `.github/pull_request_template.md`: preencha todas as seções e marque apenas o que foi realmente verificado.
- Abra o PR com `gh pr create --base main --head <branch> --title "..." --body "<corpo no formato do template>"`; para corpos longos, grave o texto em `/tmp/opencode/pr-body.md` e use `--body-file`.
- Título curto em pt-BR, com prefixo de área quando ajudar; `Closes #N` em "Issues relacionadas" se houver issue.
- Depois do PR aberto, mantenha a `main` local sincronizada com `origin/main`.

## O que não fazer

- Não fazer merge, squash ou fechamento de PR sem pedido explícito.
- Não fazer `push --force` nem reescrever histórico de branches já enviadas.
- Não apagar branches remotas.
- Não commitar segredos, dados pessoais de terceiros ou arquivos grandes; a única dependência versionada é `vendor/pdf-lib.min.js`.

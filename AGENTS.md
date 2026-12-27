# AGENTS.md

Sinopse das regras deste projeto. Os detalhes vivem em `rules/` e são lidos sob demanda, quando o tema aparecer.

## Projeto

Ficha de personagem de D&D 5e (revisão 2024) editável: HTML, CSS e JavaScript puros, sem build, com visual de pergaminho e interface em pt-BR, com catálogos locais de magias, armas e itens do SRD 2024 (Open5e) e catálogo JSON de classes/subclasses do PHB 2024 (`js/data/classes/`). Tem 8 abas (Identidade, Atributos, Perícias, Magias, Ataques, Características, Inventário, Anotações), cálculos automáticos, autosave em `localStorage` (`ficha-dnd-5e:v1`, schema 1), export/import JSON e exportação em PDF AcroForm editável (completo ou só a aba ativa). Uso em `README.md`.

## Invariantes

Nunca quebrar sem pedido explícito do usuário:

- HTML/CSS/JS puros: sem build, bundler, framework ou npm em runtime.
- O app roda em módulos ES nativos (`import`/`export`), servidos por HTTP; abrir `index.html` via `file://` não é suportado pelo navegador.
- Um único ponto de entrada de módulo: `<script type="module" src="js/app.js">`; o resto do grafo vem por `import`.
- `vendor/pdf-lib.min.js` (1.17.1, MIT) continua script clássico, acessado pelo global `PDFLib`.
- `package.json` existe só para os testes Node (`"type": "module"`, sem dependências).
- Somente o proprietário do projeto decide sobre recursos do projeto (código, dados e catálogos); mudanças entram por branch + PR aprovada por ele.
- Classes e subclasses vivem em JSON (`js/data/classes/`), validadas por `js/classes-contract.js`; adicionar classe/subclasse não deve exigir mudança de JavaScript. O contrato campo a campo está em `rules/contratos.md`.
- Interface, PDF, README, commits e PRs em pt-BR.
- O estado guarda apenas entradas; calculados são derivados (exceções: `combat.pvMaxManual`, `combat.ac`, `spells.cdManual`, `combat.iniciativaExtra`).
- No PDF, todo campo é AcroForm editável, com nome único e estável.
- Créditos ao criador (Iago da Silva Cândido) permanecem na interface, no PDF e no README.

## Confirmar antes de fazer

- Adicionar qualquer dependência vendorizada.
- Mudar o schema ou a estrutura do `localStorage`.
- Alterar regras 2024 de cálculo.
- Redesenhar o tema visual.
- Apagar arquivos ou exports públicos dos módulos.

## Comandos

- `node --test tests/*.test.mjs` — testes (57 casos).
- `node scripts/gerar-magias-srd.mjs` — regenera `js/data/magias-srd-2024.js` a partir da API Open5e (não roda no app).
- `node scripts/gerar-armas-srd.mjs` — regenera `js/data/armas-srd-2024.js` a partir da API Open5e (não roda no app).
- `node scripts/gerar-itens-srd.mjs` — regenera `js/data/itens-srd-2024.js` e `js/data/itens-magicos-srd-2024.js` a partir da API Open5e (não roda no app).
- `node --check <arquivo>` — checagem de sintaxe.
- `python3 -m http.server 8000` na raiz — servidor local para conferir a interface em `http://localhost:8000` (módulos ES exigem HTTP).
- CI: `.github/workflows/tests.yml` roda `node --test tests/*.test.mjs` em push para `main` e em todo PR.

## Verificação antes de concluir

1. `node --test tests/*.test.mjs` passando, com teste novo ou ajustado para toda mudança de regra, cálculo, estado ou PDF.
2. Interface conferida no browser (servidor local), sem erros de console.
3. Se a mudança tocar em `js/pdf/` ou em campos do PDF: gerar o PDF e conferir com `pdfinfo`/`pdftoppm` e reabrindo os campos com pdf-lib.

## Git e PR

- Uma branch por funcionalidade (`feat/`, `fix/`, `docs/`, `refactor/`, `test/`), saindo da `main` sincronizada.
- Commits pequenos em pt-BR, um por alteração.
- Push da branch e PR para `main` via `gh`; o agente não faz merge nem push direto na `main`.

## Módulos (ler sob demanda)

| Tema | Arquivo |
| --- | --- |
| Arquitetura, estado, regras e PDF | `rules/arquitetura.md` |
| Contratos dos dados em JSON (classes) | `rules/contratos.md` |
| Código, UI e visual | `rules/codigo.md` |
| Testes e verificação | `rules/testes.md` |
| Git, commits e PR | `rules/git.md` |

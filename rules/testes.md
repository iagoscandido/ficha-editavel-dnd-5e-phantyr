# Testes e verificação

## Testes automatizados

- Ferramenta: `node --test tests/*.test.mjs`, usando `node:test` e `node:assert/strict`. Sem dependências novas.
- Os testes importam os módulos direto (`import { calc } from '../js/calc.js'`); `package.json` com `"type": "module"` faz o Node tratar os `.js` do app como módulos ES. Sem `vm` nem globais.
- `tests/spells-catalog.test.mjs` cobre integridade do snapshot (339 magias, nomes únicos, metadados CC-BY), `byName`, `byLevel`, `search`, formatação de componentes/rótulos e conversões métricas (`metricRange`, `metricArea`, `annotateDistances`).
- `tests/weapons-catalog.test.mjs` cobre o snapshot (38 armas), `byName`, `search`, `attackDefaults` (propriedades com detalhes e maestria separada), `rangeText` com metros, `weaponClass` e rótulos.
- `tests/items-catalog.test.mjs` cobre 203 + 760 itens únicos, metadados, `byName`, `search`, notas (custo em gp/sp/pc, raridade, sintonização), peso, fatos de arma/armadura e rótulos.
- `tests/classes-catalog.test.mjs` cobre o contrato de `rules/contratos.md` (slug, `label`, `hitDie` ∈ 6/8/10/12, 2 salvaguardas distintas, coerência `caster`×`spellAbility`, subclasses únicas), o pacote real (12 classes, 48 subclasses), chave duplicada entre pacotes, catálogo vazio e o store.
- `tests/classes-loader.test.mjs` cobre o loader com `fetch` simulado: manifesto + pacotes, pacote ausente (vira erro no catálogo), manifesto ausente (rejeita), classe inválida descartada e raiz padrão.
- `tests/helpers/catalog.mjs` lê o manifesto e os pacotes do disco e injeta o catálogo real no store (os testes de cálculo dependem dele).
- `tests/text.test.mjs` cobre o `normalize` de `js/text.js` (acentos, caixa, pontas, valores ausentes e espaços internos preservados).
- Cobertura atual: modificadores, bônus de proficiência, 18 perícias, salvaguardas, espaços (pleno, parcial, pacto), iniciativa, Percepção Passiva, CA, PV, carga, normalização/merge do estado, serialização/importação, catálogos de magias, armas e itens e o catálogo JSON de classes/subclasses.
- Toda mudança em regra, cálculo, normalização, serialização ou PDF precisa de teste novo ou ajustado. Cubra casos de borda (vazio, `null`, texto, nível fora de 1–20, valores negativos).
- Para PDF, teste o que for puro importando o módulo (por exemplo, `slugify` de `js/pdf/export.js`); a conferência visual fica na verificação manual abaixo.

## Verificação da interface

1. `node --test tests/*.test.mjs` deve passar por completo.
2. `node --check` nos arquivos alterados.
3. Suba um servidor local (`python3 -m http.server 8000` na raiz) e abra `http://localhost:8000`; módulos ES não carregam via `file://`. Confira erros de console e, quando mexer em layout, tire screenshot.
4. O `localStorage` do browser integrado é separado do Chrome headless; para testar a partir de ficha vazia, limpe a chave `ficha-dnd-5e:v1`.
5. Valide o fluxo afetado: preencher campos, recarregar (persistência), exportar/importar JSON e nova ficha, conforme o caso.

## Verificação do PDF

Quando a mudança tocar em `js/pdf/` ou em campos do PDF, gere os PDFs e confira:

- Método reproduzível já usado no projeto: Chrome headless com `--remote-debugging-port`, apontando para o servidor local (`http://127.0.0.1:8000/index.html`), controlando a aba por CDP (Node com `WebSocket` nativo), `Page.setDownloadBehavior` apontando para `/tmp/opencode/downloads`, clicando em `#btn-pdf` e em `[data-pdf-scope="full"]` ou `[data-pdf-scope="current"]`.
- Casos a gerar: ficha vazia, ficha preenchida e PDF por aba (`scope: "current"` com cada `tab-<chave>`).
- `pdfinfo arquivo.pdf`: A4, número de páginas, metadados (Author/Keywords com o criador) e `Form: AcroForm`.
- `pdftoppm -r 70 -png arquivo.pdf prefixo` e inspecione as páginas (sobreposição, corte, campos vazios, alinhamento, rodapé).
- Reabra o PDF com o `vendor/pdf-lib.min.js` no Node: conte `PDFTextField`/`PDFCheckBox`, verifique nomes únicos, valores preenchidos, ausência de campos somente-leitura e os links `/Link` do rodapé (GitHub e LinkedIn em todas as páginas).
- Confira que os nomes de campo não colidem entre abas e que `sections.buildTab` cobre as 8 abas.

## Ferramentas disponíveis no ambiente

- `node` (com `node:test`), `google-chrome`, `firefox`, `pdftoppm`, `pdfinfo`, `gs`.
- `qpdf`, `pdftk` e bibliotecas Python de PDF não estão instalados.
- CI: `.github/workflows/tests.yml` roda `node --test tests/*.test.mjs` em push para `main` e em todo PR (Node 22).
- Artefatos temporários (perfis do Chrome, downloads, screenshots, scripts de teste) ficam em `/tmp/opencode`, nunca no repositório.

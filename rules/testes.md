# Testes e verificação

## Testes automatizados

- Ferramenta: `node --test tests/`, usando `node:test` e `node:assert/strict`. Sem dependências novas.
- `tests/calc.test.mjs` carrega `js/rules.js`, `js/calc.js` e `js/state.js` com `vm.runInThisContext` (por isso as IIFEs usam `globalThis`). Se testar um arquivo novo, inclua-o nessa lista.
- `tests/spells-catalog.test.mjs` carrega `js/units.js`, `js/data/magias-srd-2024.js` e `js/spells-catalog.js`; cobre integridade do snapshot (339 magias, nomes únicos, metadados CC-BY), `byName`, `byLevel`, `search`, formatação de componentes/rótulos e conversões métricas (`metricRange`, `metricArea`, `annotateDistances`).
- `tests/weapons-catalog.test.mjs` carrega `js/units.js`, `js/data/armas-srd-2024.js` e `js/weapons-catalog.js`; cobre o snapshot (38 armas), `byName`, `search`, `attackDefaults` (propriedades com detalhes e maestria separada), `rangeText` com metros, `weaponClass` e rótulos.
- `tests/items-catalog.test.mjs` carrega `js/units.js`, os dois snapshots de itens e `js/items-catalog.js`; cobre 203 + 760 itens únicos, metadados, `byName`, `search`, notas (custo em gp/sp/pc, raridade, sintonização), peso, fatos de arma/armadura e rótulos.
- `tests/subclasses.test.mjs` carrega `js/data/subclasses-phb-2024.js` e `js/subclasses.js`; cobre 12 classes × 4 subclasses (48 nomes únicos), amostras por classe, classe desconhecida, cópia defensiva, `has`/`normalize` e o valor reservado de "Outra".
- Cobertura atual: modificadores, bônus de proficiência, 18 perícias, salvaguardas, espaços (pleno, parcial, pacto), iniciativa, Percepção Passiva, CA, PV, carga, normalização/merge do estado, serialização/importação, catálogos de magias, armas e itens e subclasses do PHB 2024 por classe.
- Toda mudança em regra, cálculo, normalização, serialização ou PDF precisa de teste novo ou ajustado. Cubra casos de borda (vazio, `null`, texto, nível fora de 1–20, valores negativos).
- Para PDF, teste o que for puro (por exemplo, `slugify`, `sanitize`, `wrapText`) carregando os scripts via `vm`; a conferência visual fica na verificação manual abaixo.

## Verificação da interface

1. `node --test tests/` deve passar por completo.
2. `node --check` nos arquivos alterados.
3. Abra `index.html` no browser integrado (`tools.browser.tabs.open({ path: "index.html" })`), confira erros de console e, quando mexer em layout, tire screenshot.
4. O `localStorage` do browser integrado é separado do Chrome headless; para testar a partir de ficha vazia, limpe a chave `ficha-dnd-5e:v1`.
5. Valide o fluxo afetado: preencher campos, recarregar (persistência), exportar/importar JSON e nova ficha, conforme o caso.

## Verificação do PDF

Quando a mudança tocar em `js/pdf/` ou em campos do PDF, gere os PDFs e confira:

- Método reproduzível já usado no projeto: Chrome headless com `--remote-debugging-port` e `--allow-file-access-from-files`, controlando a aba por CDP (Node com `WebSocket` nativo), `Page.setDownloadBehavior` apontando para `/tmp/opencode/downloads`, clicando em `#btn-pdf` e em `[data-pdf-scope="full"]` ou `[data-pdf-scope="current"]`.
- Casos a gerar: ficha vazia, ficha preenchida e PDF por aba (`scope: "current"` com cada `tab-<chave>`).
- `pdfinfo arquivo.pdf`: A4, número de páginas, metadados (Author/Keywords com o criador) e `Form: AcroForm`.
- `pdftoppm -r 70 -png arquivo.pdf prefixo` e inspecione as páginas (sobreposição, corte, campos vazios, alinhamento, rodapé).
- Reabra o PDF com o `vendor/pdf-lib.min.js` no Node: conte `PDFTextField`/`PDFCheckBox`, verifique nomes únicos, valores preenchidos, ausência de campos somente-leitura e os links `/Link` do rodapé (GitHub e LinkedIn em todas as páginas).
- Confira que os nomes de campo não colidem entre abas e que `sections.buildTab` cobre as 8 abas.

## Ferramentas disponíveis no ambiente

- `node` (com `node:test`), `google-chrome`, `firefox`, `pdftoppm`, `pdfinfo`, `gs`.
- `qpdf`, `pdftk` e bibliotecas Python de PDF não estão instalados.
- Artefatos temporários (perfis do Chrome, downloads, screenshots, scripts de teste) ficam em `/tmp/opencode`, nunca no repositório.

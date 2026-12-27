# Arquitetura

## Mapa de arquivos

```text
index.html            marcação das abas e botões; carrega vendor/pdf-lib.min.js (clássico, global
                      PDFLib) e um único <script type="module" src="js/app.js">; o resto do grafo
                      de módulos é resolvido pelo navegador por import/export
css/tokens.css        cores, fontes e espaçamentos (tema pergaminho)
css/base.css          reset, tipografia e campos
css/layout.css        abas, cards, grades, tabelas, listas, rodapé, responsivo
js/rules.js           tabelas das regras 2024
js/calc.js            cálculos puros
js/state.js           estado padrão, normalização, localStorage e JSON
js/units.js           conversões puras de distância (pés/milhas → metros/quilômetros)
js/data/magias-srd-2024.js  snapshot gerado das 339 magias do SRD 2024 (módulo ES, não JSON)
js/spells-catalog.js  busca/consulta pura no catálogo (byName, byLevel, search, components, metricRange, metricArea)
js/data/armas-srd-2024.js   snapshot gerado das 38 armas do SRD 2024 (módulo ES, não JSON)
js/weapons-catalog.js busca/consulta pura no catálogo de armas (byName, search, attackDefaults, rangeText, summary)
js/data/itens-srd-2024.js   snapshot gerado dos 203 itens comuns do SRD 2024 (módulo ES, não JSON)
js/data/itens-magicos-srd-2024.js snapshot gerado dos 760 itens mágicos do SRD 2024 (módulo ES, não JSON)
js/items-catalog.js   busca/consulta pura do catálogo de itens (byName, search, notes, facts, costText, weightText)
js/data/classes/manifest.json  lista dos pacotes de classes (id + arquivo)
js/data/classes/srd-2024.json    as 12 classes com mecânica e as 48 subclasses do PHB 2024 (JSON, dado puro)
js/classes-contract.js contrato de uma classe: validateClassEntry (puro)
js/classes-catalog.js  validateClassPack + createCatalog (puros)
js/classes-loader.js   loadClassesCatalog(root): fetch do manifesto e dos pacotes
js/classes-store.js    catálogo em uso (setCatalog/getCatalog + consultas)
js/ui.js              renderização das listas/selects/abas e atualização dos valores derivados
js/app.js             eventos, formulário, presets de classe e fluxo da interface
js/pdf/draw.js        constantes A4, paleta, sanitização WinAnsi e quebra de texto
js/pdf/compose.js     compositor de blocos com paginação automática
js/pdf/sections.js    blocos de cada aba (campos, tabelas, textareas, círculos de magia)
js/pdf/export.js      criação do documento, fontes, metadados, rodapé, links e download
scripts/gerar-magias-srd.mjs  baixa o SRD 2024 da API Open5e e regenera o snapshot (Node, fora do runtime)
scripts/gerar-armas-srd.mjs   baixa as armas do SRD 2024 da API Open5e e regenera o snapshot
scripts/gerar-itens-srd.mjs   baixa itens e itens mágicos do SRD 2024 e regenera os dois snapshots
tests/calc.test.mjs   testes de regras, cálculo e estado (node:test)
tests/spells-catalog.test.mjs  testes do snapshot e da busca de magias
tests/weapons-catalog.test.mjs testes do snapshot e da busca de armas
tests/items-catalog.test.mjs  testes dos snapshots de itens, notas e fatos do painel
tests/classes-catalog.test.mjs testes do contrato, do pacote real e das consultas
tests/classes-loader.test.mjs   testes do loader com fetch simulado
tests/helpers/catalog.mjs       lê manifesto/pacotes do disco e injeta no store
vendor/               pdf-lib 1.17.1
package.json        só para os testes Node ("type": "module", sem dependências)
```

Todos os arquivos do app são módulos ES: importam o que precisam e exportam a API pública.

```js
import * as rules from './rules.js';

export const calc = {
  // API pública
};
```

Não há `window.Ficha` nem IIFE. Os mesmos arquivos são importados direto nos testes Node (`package.json` com `"type": "module"`), sem `vm`.

`vendor/pdf-lib.min.js` é a única exceção: script clássico que expõe o global `PDFLib`, lido por `js/pdf/draw.js` e `js/pdf/export.js` via `globalThis.PDFLib`.

## Estado (`js/state.js`)

- Chave `ficha-dnd-5e:v1`, `SCHEMA_VERSION = 1`, um personagem por navegador.
- API: `createDefaultState`, `normalize`, `mergeWithDefaults`, `loadFromStorage`, `saveToStorage`, `clearStorage`, `serialize`, `parseImported`.
- Entradas: `identity`, `abilities`, `saves.prof`, `combat` (inclui `morte`, `dadosVidaGastos`, `exaustao`, `inspiracao`, `condicoes`), `skills` (0 = sem proficiência, 1 = proficiente, 2 = especialização), `spells` (`habilidade`, `cdManual`, `truques[]`, `circulos[1..9] {max, gastos, lista[]}`), `attacks[]`, `features[]`, `personality`, `inventory[]`, `coins`, `notes`.
- Overrides editáveis que sobrepõem o cálculo quando não vazios: `combat.pvMaxManual`, `combat.ac`, `spells.cdManual`; `combat.iniciativaExtra` soma na iniciativa.
- `normalize`/`mergeWithDefaults` preenchem campos ausentes e coagem tipos; use-os ao importar JSON ou ler dados antigos.
- Salvar no `localStorage` é efeito colateral do `app.js`; funções de cálculo não tocam em storage nem em DOM.

## Regras 2024 (`js/rules.js` e `js/calc.js`)

- `rules`: `ABILITIES`, `ABILITY_LABELS`, `PROFICIENCY_BY_LEVEL`, `SKILLS` (18 perícias), `FULL_CASTER_SLOTS`, `PACT_MAGIC_BY_LEVEL`, `SIZES`, `ALIGNMENTS`, `COINS_PER_POUND` (50). Classes não ficam mais aqui.

## Catálogo de classes (`js/data/classes/` e `js/classes-*.js`)

- Fluxo: `app.init()` chama `loadClassesCatalog()` (fetch de `manifest.json` e dos pacotes), valida cada pacote e injeta o resultado no store com `setCatalog()`; `calc`, `ui` e `pdf/sections` só consultam `classes.byKey/forClass/...`.
- Contrato de classe (`js/classes-contract.js`): `key` slug minúsculo único; `label` não vazio; `hitDie` ∈ {6, 8, 10, 12}; `saves` com exatamente 2 atributos distintos de `for,des,con,int,sab,car`; `spellAbility` nulo ou atributo válido; `caster` ∈ `null|'full'|'half'|'pact'` coerente com `spellAbility` (os dois nulos ou os dois preenchidos); `subclasses` lista de textos não vazios e sem repetição.
- Pacote: `{ id, meta: { source, ... }, classes: [...] }`. Entrada inválida é descartada e o motivo vai em `errors`; em `key` duplicada vence a primeira e a seguinte vira erro. Falha de um pacote não derruba o app (o manifesto ausente sim, e vira toast de erro).
- Adicionar classe ou subclasse: editar o JSON do pacote (ou criar um pacote novo e listá-lo no `manifest.json`). Não se edita JavaScript para isso; o teste de contrato em `tests/classes-catalog.test.mjs` cobre o formato.
- O app precisa de HTTP para o `fetch` do catálogo (já é requisito dos módulos ES).
- `calc`: `toNumber`, `clamp`, `formatModifier`, `abilityModifier`, `proficiencyBonus`, `halfCasterLevel`, `spellSlotsFor`, `pactMagicFor`, `savingThrowBonus`, `skillBonus`, `initiative`, `passivePerception`, `suggestedArmorClass`, `armorClass`, `averageHitPoints`, `maxHitPoints`, `spellcasting`, `carryingCapacity`, `currentWeight`.
- Trocar a classe no app aplica o preset (salvaguardas, atributo de conjuração, espaços zerados e recalculados). Trocar o nível recalcula os espaços preservando os gastos.
- Subclasse e mecânica de classe vêm do catálogo JSON (`js/data/classes/`), consultado por `classes` (`js/classes-store.js`). `ui.renderSubclass` monta o select fechado `#f-subclasse` com as subclasses da classe + `Outra (texto livre)` (`#f-subclasse-outra`, com `data-path="identity.subclasse"`); sem classe o select fica desabilitado. `app.handleSubclassSelect` grava o nome no estado e mostra/esconde o texto livre. Valor fora da lista da classe (homebrew, ficha antiga ou troca de classe) cai em `Outra` preservando o texto; o estado continua sendo `identity.subclasse` string. Características seguem texto livre. Magias continuam sendo só nomes no estado; o catálogo local do SRD 2024 (`spellsCatalog`) oferece sugestões por círculo e um painel de detalhes em inglês, sem alterar o schema. O snapshot de `js/data/magias-srd-2024.js` é gerado por `scripts/gerar-magias-srd.mjs` a partir da API Open5e (CC-BY 4.0) e vira módulo ES com `export const`, importado por `js/spells-catalog.js` (não há `fetch` em runtime).
- Ataques usam o mesmo padrão: `weaponsCatalog` lê `js/data/armas-srd-2024.js` (gerado por `scripts/gerar-armas-srd.mjs`) e preenche `dano`, `tipo`, `propriedades` e `maestria` quando o nome bate com uma arma; o `bonus` fica manual. Texto livre apenas oculta o painel, sem apagar campos. `ui.renderWeaponDetail`/`ui.syncAttackFields` cuidam da exibição e `app.applyWeaponDefaults` do preenchimento.
- Inventário segue o mesmo padrão: `itemsCatalog` junta `js/data/itens-srd-2024.js` (203 comuns) e `js/data/itens-magicos-srd-2024.js` (760 mágicos), ambos gerados por `scripts/gerar-itens-srd.mjs`. Quando `inventory[i].nome` bate com um item, `app.applyItemDefaults` preenche `peso` (unitário) e `notas` (resumo: categoria, raridade, sintonização, custo; custo fracionário em sp/pc); `qtd` fica manual. `ui.renderItemDetail` monta o painel com `itemsCatalog.facts` (inclui dano/propriedades de arma e CA/tipo de armadura). Listas usam `<datalist>` fora do container (`weapon-options`, `item-options`).
- Conversões métricas ficam em `units` (`js/units.js`) (5 pés = 1,5 m; 1 milha = 1,5 km; vírgula decimal): `metricFor`, `metricRange`/`annotateDistances` (`30 feet)` vira `30 feet / 9 m)`), `metricRangePair` (`150/600 feet (45/180 m)`) e `metricArea` (`Sphere · 20 feet (6 m)`). `spellsCatalog` e `weaponsCatalog` delegam para `units`. A descrição longa das magias em inglês não é alterada.

## Fluxo da interface

- `app.js` usa delegação de eventos (`input`/`change`/`click`) e grava no estado pelo caminho `data-path`, `data-list`/`data-field` ou `data-spell-lines`.
- Depois de mudar o estado: `ui.refreshDerived(state)` atualiza os `[data-output]` e os checkboxes ligados ao estado (proficiências e afins).
- `ui.fillForm(state)` redesenha os campos a partir do estado (após importar, nova ficha ou preset de classe).
- Abas ativas: `ui.TAB_KEYS`; `ui.getActiveTab()` retorna a chave da aba atual (`identidade`, `atributos`, `pericias`, `magias`, `ataques`, `caracteristicas`, `inventario`, `anotacoes`).

## PDF (`js/pdf/`)

Pipeline: `sections` monta blocos → `compose` pagina → `export` cria o documento e desenha o contexto.

- `draw`: `PAGE_WIDTH`/`PAGE_HEIGHT` (A4), `colors()` (ink, inkSoft, inkFaint, accent, accentDark, gold, line, lineSoft, paper, headFill, rowAlt, fieldBg, white, danger, ok), `sanitize`, `textWidth`, `wrapText`. Todo texto desenhado ou colocado em campo passa por `sanitize` (WinAnsi).
- `compose.compose(ctx, blocks)`: margens esquerda/direita 30, topo 46, base 40; cada bloco tem `{ height(width, ctx), draw(ctx, page, x, top, width), newPage?, gap? }`; abre página nova quando o bloco não cabe, e `newPage: true` força quebra se a página já tiver conteúdo.
- `sections.buildTab(state, tabKey)` e `sections.buildFull(state)` retornam blocos; `buildFull` coloca `newPage` no primeiro bloco de cada aba (cada aba começa em página nova).
- `export.exportPdf(state, { scope, activeTab })` é assíncrono, gera o PDF e dispara o download; retorna o nome do arquivo. `ctx` expõe `addPage`, `drawFooters`, `font`, `text`, `box`, `line`, `textField`, `checkbox`.
- Fontes: Times (corpo), Helvetica (rótulos). Em `textField`, sempre `addToPage` antes de `setFontSize`/`setText`, porque a entrada `/DA` precisa existir.
- Nomes de campo usam pontos e prefixo por seção (`identidade.*`, `atributos.<attr>.*`, `pericias.<skill>.*`, `magias.circuloN.*`, `magias.truque.nN`, `ataques.linhaN.*`, `caracteristicas.descricao.N`, `inventario.linhaN.*`, `moedas.*`, `anotacoes.*`, `combate.*`). Garanta que cada nome apareça uma única vez no documento.
- Rodapé em todas as páginas: crédito ao criador com links clicáveis (`/Link` + URI), regras e "Página X de Y". `export.CREATOR` guarda nome, GitHub, LinkedIn e e-mail.
- Para incluir uma nova seção no PDF: criar o builder em `sections.js`, registrá-lo em `BUILDERS` e cobrir com a verificação de PDF (o grafo de módulos é resolvido por `import`; não há lista de scripts em `index.html`).

## Ao adicionar um campo ou aba

1. `js/rules.js`/`js/calc.js` se houver regra ou cálculo novo, com teste; classe/subclasse nova entra no JSON do catálogo.
2. `js/state.js` para o valor padrão; `js/ui.js` para exibir/atualizar.
3. `index.html` com `data-path` (ou `data-list`/`data-field`) e rótulo `<label>`.
4. `js/pdf/sections.js` para o campo correspondente no PDF, com nome que não colida.

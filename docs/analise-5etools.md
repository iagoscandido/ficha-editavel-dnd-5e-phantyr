# Análise — 5etools v2.42.1 (código-fonte)

Documento interno de referência sobre a cópia em `references/5etools-v2.42.1/`. Análise feita em 27/12/2026 a partir da estrutura de diretórios, `README.md`, `LICENSE.md`, `RELEASE_NOTES.md` e contagem dos arquivos em `data/`.

## Identificação

- **O que é**: distribuição/código-fonte completo do site [5e.tools](https://5e.tools), mantido por TheGiddyLimit e contribuidores e publicado sob MIT.
- **Versão**: v2.42.1 (`RELEASE_NOTES.md`).
- **Tamanho**: ~160 MB no total; `data/` tem ~119 MB e `js/` ~6,2 MB; 547 arquivos JSON em `data/`.
- **Licença**: o **código** é MIT (Copyright (c) 2017 TheGiddyLimit and contributors). Os **dados de jogo** em `data/` são majoritariamente material da Wizards of the Coast (SRD + livros oficiais) e não herdam a licença MIT; não podem ser copiados para o projeto sem checar a licença de cada fonte.

## Estrutura

- **Páginas HTML na raiz**: `5etools.html`, `classes.html`, `bestiary.html`, `spells.html`, `items.html`, `races.html`, `feats.html`, `backgrounds.html`, `adventures.html`, `books.html`, `bastions.html`, `crcalculator.html`, `converter.html`, `charcreationoptions.html`, `conditionsdiseases.html`, `cultsboons.html`, `blocklist.html` etc.
- **`js/`**: código do aplicativo (renderização das páginas, filtros, busca, importação de homebrew).
- **`data/`**: base de dados JSON, com `bestiary/`, `class/`, `spells/`, `book/`, `adventure/`, `items.json`, `races.json`, `feats.json`, `backgrounds.json`, `conditionsdiseases.json`, `loot.json`, `names.json` e `generated/`.
- **`search/`**, **`css/`**, **`scss/`**, **`fonts/`**, **`icon/`**, **`audio/`**, **`bestiary/`** (tokens/imagens), **`spells/`**, **`items/`**: recursos visuais e de busca.
- **`homebrew/`**, **`prerelease/`**, **`node/`**, **`test/`**, `Dockerfile`, `package.json`: apoio a homebrew, testes e ferramentas Node (não é necessário para rodar o app, que é estático).

## Volume de dados (contagem própria)

| Conteúdo | Quantidade |
| --- | --- |
| Arquivos JSON em `data/` | 547 |
| Monstros | 4.703 (218 arquivos de bestiário) |
| Magias | 1.206, sendo 391 do XPHB (2024) |
| Itens | 2.608 |
| Talentos | 317 |
| Antecedentes | 175 |
| Raças/espécies | 177 |
| Classes | 55 registros, incluindo PHB 2014 e XPHB 2024 no mesmo arquivo (ex.: `Barbarian PHB` e `Barbarian XPHB`) |

- Os arquivos seguem o padrão de fontes: `spells-xphb.json` (2024), `spells-phb.json` (2014), `bestiary-xmm.json` (2024), `bestiary-mpmm.json` etc. O campo `source` de cada registro indica o livro.
- Há bestiários, magias, classes, livros e aventuras de muitos suplementos oficiais e de parceiros; `data/book` tem ~25 MB e `data/adventure` ~50 MB.
- Um registro de magia, por exemplo, traz `name`, `source`, `level` e demais campos estruturados; monstros trazem o bloco de estatística completo em JSON.

## Relação com Phantyr

- **Nenhuma**: busca por "phantyr"/"xamã" em `data/` não encontra conteúdo do cenário. A base é o D&D oficial/SRD (2014 e 2024); não há Xamã, Zongari, braceletes, combo ou manufatura de Phantyr.

## Potencial para o projeto

- **Consulta**: validar tabelas e listas 2024 — bônus de proficiência, espaços de magia por classe/nível, magias do XPHB, blocos de monstro, itens, talentos e antecedentes.
- **Modelagem**: referência de como estruturar dados de 5e em JSON caso o app um dia ganhe catálogo de magias, itens ou uma calculadora de manufatura/coleta.
- **Limites**:
  - Não usar como dependência de runtime nem incorporar o código; o projeto é HTML/CSS/JS puro com única dependência `vendor/pdf-lib.min.js`.
  - Não copiar os textos/estatísticas de `data/` para o repositório: o MIT cobre o código, não o conteúdo da WotC. Se algum dia for necessário, usar apenas o SRD 5.2.1 (CC-BY-4.0) ou dados próprios.
  - Se for aproveitado algum trecho de código, manter o aviso de copyright MIT.

## Lacunas desta análise

- Não foram abertos os testes, o `package.json` nem as ferramentas em `node/`; a contagem de classes inclui registros de 2014 e 2024 misturados e pode variar conforme o critério. As contagens de monstros, magias, itens, talentos, antecedentes e raças vieram de leitura direta dos JSONs e podem ter pequena variação por registros duplicados/reimpressos.

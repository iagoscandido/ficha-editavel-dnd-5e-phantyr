# Contratos de dados

Especificação dos dados que o app carrega em runtime. Cada linha lista o campo, o tipo aceito, um exemplo e a mensagem que o validador grava em `errors` quando a regra é violada.

Fontes no código: `js/classes-contract.js` (classe), `js/classes-catalog.js` (pacote e catálogo), `js/classes-loader.js` (fetch). Testes: `tests/classes-catalog.test.mjs` e `tests/classes-loader.test.mjs`.

## Manifesto (`js/data/classes/manifest.json`)

O manifesto só é lido; seu formato **não** é validado em runtime. Um manifesto malformado derruba o carregamento e vira toast de erro na interface.

| Campo | Tipo | Aceito | Exemplo | Observação |
| --- | --- | --- | --- | --- |
| `version` | número | inteiro | `1` | informativo; não validado |
| `packs` | lista | array de objetos | ver abaixo | ausente ou vazio ⇒ catálogo vazio, sem erro |
| `packs[].id` | texto | slug minúsculo | `"srd-2024"` | usado como prefixo nas mensagens de erro |
| `packs[].file` | texto | nome de arquivo na mesma pasta | `"srd-2024.json"` | caminho montado como `<raiz>/<file>` |
| `packs[].meta` | objeto | livre | `{ "source": "...", "license": "..." }` | não validado; fica no catálogo (não é exposto pelo store) |

## Pacote (`js/data/classes/*.json`)

| Campo | Tipo | Aceito | Exemplo | Erro quando violado |
| --- | --- | --- | --- | --- |
| (pacote) | objeto | objeto simples | `{ ... }` | `pacote não é um objeto` |
| `id` | texto | slug minúsculo (`[a-z0-9]+(-[a-z0-9]+)*`) | `"srd-2024"` | `id do pacote "<valor>" não é um slug minúsculo` |
| `meta` | objeto | objeto simples | `{ "source": "Player's Handbook (2024)" }` | `pacote <id>: meta ausente` |
| `classes` | lista | array de objetos | ver abaixo | `pacote <id>: classes não é uma lista` |

As mensagens abaixo são as do validador de pacote; no carregamento elas ganham o prefixo `pacote <id>: `.

Regras do catálogo: entrada inválida é descartada (as demais seguem); `key` repetida **dentro** do pacote vira `classe duplicada ("<key>")`; a mesma `key` em **pacotes diferentes** mantém a primeira e grava `classe "<key>" já veio de outro pacote; entrada ignorada`.

## Classe (`classes[]` do pacote)

| Campo | Tipo | Aceito | Exemplo | Erro quando violado |
| --- | --- | --- | --- | --- |
| (entrada) | objeto | objeto simples | `{ ... }` | `entrada não é um objeto` |
| `key` | texto | slug minúsculo, único no catálogo | `"barbaro"` | `key "<valor>" não é um slug minúsculo` |
| `label` | texto | não vazio (aparece na interface) | `"Bárbaro"` | `<key>: label ausente ou vazio` |
| `hitDie` | número | `6`, `8`, `10` ou `12` | `12` | `<key>: hitDie <valor> fora de 6/8/10/12` |
| `saves` | lista | exatamente 2 atributos distintos de `for, des, con, int, sab, car` | `["for", "con"]` | `<key>: saves precisa de exatamente 2 atributos` / `<key>: saves com atributo inválido` / `<key>: saves duplicados (<atributo>)` |
| `spellAbility` | texto ou `null` | `null` ou um dos 6 atributos | `"int"` | `<key>: spellAbility "<valor>" é inválido` |
| `caster` | texto ou `null` | `null`, `"full"`, `"half"` ou `"pact"` | `"half"` | `<key>: caster "<valor>" é inválido` |
| (`caster` × `spellAbility`) | — | os dois `null` ou os dois preenchidos | `"half"` + `"car"` | `<key>: caster "<valor>" não bate com spellAbility "<valor>"` |
| `subclasses` | lista | textos não vazios e sem repetição | `["Ancient", "Hero"]` | `<key>: subclasses não é uma lista` / `<key>: subclass <índice> vazia ou não é texto` / `<key>: subclass duplicada ("<nome>")` |

Campos extras na entrada são ignorados (não viram erro e não são copiados para o catálogo).

## Atributos válidos

`for` (Força), `des` (Destreza), `con` (Constituição), `int` (Inteligência), `sab` (Sabedoria), `car` (Carisma) — a mesma chave de `js/rules.js` (`ABILITIES`).

## Falhas de carregamento

| Cenário | Comportamento |
| --- | --- |
| `manifest.json` ausente ou com HTTP ≠ 200 | `loadClassesCatalog()` rejeita; o app mostra o toast "Catálogo de classes não carregou: ..." e segue com catálogo vazio (select de classe vazio, subclasse desabilitada) |
| Pacote listado ausente ou ilegível | não derruba o load; vira `pacote <id> não carregou: <motivo>` em `errors` |
| Pacote com classe inválida | classe descartada; motivo em `errors` com prefixo `pacote <id>: ` |
| Catálogo vazio | app funciona; nenhuma classe é sugerida |

## Exemplo mínimo de pacote

```json
{
  "id": "exemplo",
  "meta": { "source": "Fonte dos dados" },
  "classes": [
    {
      "key": "artifice",
      "label": "Artífice",
      "hitDie": 8,
      "saves": ["con", "int"],
      "spellAbility": "int",
      "caster": "full",
      "subclasses": ["Armorer", "Artillerist"]
    }
  ]
}
```

Para usar: salve o arquivo em `js/data/classes/` e acrescente `{ "id": "exemplo", "file": "exemplo.json" }` em `packs` do `manifest.json`. Nenhum JavaScript muda.

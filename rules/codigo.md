# Código, UI e visual

## Estilo do JavaScript

- Módulos ES (`import`/`export`) com `var` e `function`, no estilo do arquivo que está editando; não há IIFE nem global `Ficha`.
- O cálculo puro mora em `js/rules.js`/`js/calc.js` e não acessa DOM, storage nem `app.js`. Efeitos (DOM, localStorage, download) ficam em `ui.js`/`app.js`/`export.js`.
- Prefira retorno antecipado (`early return`) a blocos aninhados; funções curtas com um propósito.
- Não engula exceções: se precisar capturar, trate, registre ou avise o usuário com mensagem útil (`ui.showToast(..., 'error')`).
- Normalize dados externos na borda (`state.normalize`/`mergeWithDefaults`, `calc.toNumber`, `calc.clamp`); não confie em entradas do usuário nem em JSON importado.
- Evite estado global mutável além do objeto `state` do `app.js`; módulos exportam funções/constantes puras.

## Interface

- Tudo em pt-BR: rótulos, mensagens, toasts, título e textos de erro. Nomes de domínio no código também em português; termos técnicos consagrados (PDF, AcroForm, JSON) em inglês. Exceção: os textos, nomes, categorias e raridades vindos do SRD 2024 nos catálogos (magias, armas e itens) ficam no inglês original, com o crédito CC-BY visível; rótulos e resumos da ficha ficam em pt-BR. As subclasses do PHB 2024 também aparecem pelo nome original em inglês (ex.: `Path of the Berserker`, `Evoker`).
- Sem emojis na interface, no código ou em mensagens.
- Formulários usam `data-path` para caminhos no estado; listas dinâmicas usam `data-list`/`data-field` e magias usam `data-spell-lines`; campos numéricos levam `data-number`.
- Valores derivados são exibidos em elementos `[data-output]`; não os grave no estado.
- Novos botões/controles precisam de `id` ou `data-*` claro, `aria-label` quando o texto não for óbvio e funcionar por teclado.
- Toda mensagem de erro de ação do usuário usa `ui.showToast(mensagem, 'error')`.

## Visual

- Tema pergaminho claro: use as variáveis de `css/tokens.css` (`--ink`, `--ink-soft`, `--accent`, `--line`, `--paper`, `--field`, fontes e espaçamentos). Não escreva cores, fontes ou tamanhos mágicos direto no CSS se houver token equivalente.
- Classes utilitárias e componentes existentes (`field`, `card`, `tabs`, `dynamic-row`, `circle-card`, `skills-row`, `app-footer`, `toast` etc.) devem ser reaproveitados antes de criar novos componentes.
- Layout responsivo: valide em largura desktop e estreita (o CSS já tem breakpoints em `layout.css`); evite largura fixa que gere rolagem horizontal.
- Acessibilidade: mantenha `label for`, `aria-selected` nas abas, foco visível e contraste do texto sobre o pergaminho.
- Não trocar o tema, as fontes ou a paleta sem confirmação (ver invariantes no `AGENTS.md`).

## Limites

- Não adicionar framework, pré-processador ou biblioteca de UI; a única dependência é `vendor/pdf-lib.min.js` (script clássico, global `PDFLib`).
- Não criar build, bundler nem framework; mantenha módulos ES nativos. Ao mover um módulo, atualize os `import` que o usam, os testes e o README.
- Não remover os créditos ao criador.

# Ficha de Personagem · D&D 5e (2024)

Ficha editável em HTML, CSS e JavaScript puros, com visual de pergaminho, salvamento automático no navegador e exportação para PDF editável (AcroForm).

Criado por **Iago da Silva Cândido** — [GitHub](https://github.com/iagoscandido) · [LinkedIn](https://www.linkedin.com/in/iago-da-silva-candido/) · [iago.scandido3@gmail.com](mailto:iago.scandido3@gmail.com).

## Como usar

O app usa módulos ES nativos, então precisa ser servido por HTTP (um servidor de arquivos estáticos resolve; sem build e sem npm em runtime):

```sh
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`. Em hospedagem estática (ex.: Vercel) basta publicar a pasta do projeto. Abrir `index.html` direto do disco (`file://`) não funciona, porque navegadores bloqueiam `import` entre arquivos locais.

- As 8 abas cobrem Identidade, Atributos, Perícias, Magias, Ataques, Características, Inventário e Anotações.
- Cálculos derivados (modificadores, proficiência, salvaguardas, perícias, iniciativa, Percepção Passiva, CD/ataque de magia, PV e carga) são atualizados a cada digitação; os campos calculados que também podem ser sobrescritos (CA, PV máximos, CD de magia) têm valor automático quando deixados em branco.
- Escolher a classe aplica o preset 2024 (salvaguardas, dado de vida, atributo de conjuração e espaços de magia). Trocar o nível recalcula os espaços preservando os gastos. Bruxo usa Magia de Pacto; conjuradores parciais arredondam para cima.
- O campo Subclasse é uma lista fechada com as 4 subclasses do PHB 2024 da classe escolhida, mais a opção "Outra (texto livre)" para homebrew ou subclasses antigas. Ao trocar de classe, uma subclasse que não pertença à nova classe é preservada em "Outra" com o texto digitado (sem apagar dados).
- Os dados ficam um único personagem no `localStorage` do navegador (`ficha-dnd-5e:v1`, schema 1). **Exportar JSON** gera um backup e **Importar JSON** restaura a ficha. **Nova ficha** limpa os dados após confirmação.
- Na aba Magias, cada campo sugere as magias do SRD 2024 daquele círculo (catálogo local, funciona offline) e mostra os detalhes da magia escolhida; digitar um nome livre continua funcionando. O estado guarda só o nome.
- Na aba Ataques, o campo "Ataque" sugere as 38 armas do SRD 2024; ao escolher uma arma pelo nome, dano, tipo, propriedades e maestria são preenchidos automaticamente e o painel mostra os detalhes e as descrições das propriedades. O bônus de ataque continua manual.
- Na aba Inventário, o campo "Item" sugere os 963 itens do SRD 2024 (comuns e mágicos); ao escolher um item pelo nome, o peso unitário e notas curtas (categoria, raridade, sintonização e custo) são preenchidos automaticamente, a quantidade continua manual e o painel mostra os detalhes e a descrição. Texto livre continua funcionando.

## Catálogos do SRD 2024 (Open5e)

Os arquivos em `js/data/` são snapshots locais do System Reference Document 5.2 (D&D 2024), obtidos da API [Open5e](https://open5e.com) v2 (`document__key__in=srd-2024`) e distribuídos sob CC-BY 4.0. O conteúdo (textos e nomes) fica no idioma original, em inglês; os rótulos da ficha ficam em pt-BR.

- `js/data/magias-srd-2024.js`: 339 magias. No painel de detalhes, o alcance e a área aparecem em pés com a conversão entre parênteses (ex.: `150 feet (45 m)`, `Sphere · 20 feet (6 m)`), e as distâncias do texto de escalonamento recebem a mesma anotação.
- `js/data/armas-srd-2024.js`: 38 armas, com dano, tipo, alcance, propriedades e maestria. O alcance aparece em metros (ex.: `150/600 feet (45/180 m)`).
- `js/data/itens-srd-2024.js` (203 itens comuns, com peso e custo) e `js/data/itens-magicos-srd-2024.js` (760 itens mágicos, com raridade, sintonização e resumo de arma/armadura): o painel mostra categoria, raridade, sintonização, custo, peso, dano/CA quando houver e a descrição; o custo fracionário aparece em sp/pc (ex.: `5 sp`, `1 pc`).

Classes e subclasses ficam em JSON em `js/data/classes/`: o `manifest.json` lista os pacotes e cada pacote traz as classes com mecânica (dado de vida, salvaguardas, conjuração) e os nomes das subclasses. Os nomes das 48 subclasses do Player's Handbook (2024) são uma lista manual (sem descrições nem características) e não fazem parte do SRD 5.2.

Para adicionar classe ou subclasse, edite o JSON do pacote (ou crie um pacote novo e o registre no `manifest.json`) — não é preciso tocar em JavaScript. O validador em `js/classes-contract.js` descarta entrada inválida e registra o motivo no catálogo (`errors`, usado pelos testes e pela verificação); a interface só avisa quando o manifesto não carrega; as regras do contrato (tabela campo a campo e mensagens do validador) estão em `rules/contratos.md`.

A conversão fica em `js/units.js` e usa a aproximação de D&D: 5 pés = 1,5 m e 1 milha = 1,5 km, com vírgula decimal.

Para regenerar os snapshots (Node 18+, sem dependências):

```sh
node scripts/gerar-magias-srd.mjs
node scripts/gerar-armas-srd.mjs
node scripts/gerar-itens-srd.mjs
```

Os arquivos gerados são módulos ES (`export const SRD_...`) importados pelos catálogos; não há `fetch` em runtime.

## PDF editável

O botão **Baixar PDF** oferece:

- **PDF completo (todas as abas)** — cada aba começa em uma página nova, com paginação automática quando o conteúdo não cabe.
- **PDF somente desta aba** — exporta a aba ativa.

Todos os valores (inclusive os calculados) são campos de formulário editáveis no PDF, com caixas de seleção para proficiências, especializações e demais marcações. Observações:

- Alterações feitas no PDF não recalculam os outros campos.
- Campos multilinha usam fonte padrão do PDF; quebras de linha manuais aparecem corretamente, mas o texto longo é quebrado automaticamente pelo leitor de PDF ao editar.
- A sanitização converte caracteres fora do WinAnsi (ex.: emojis) para `?`, pois as fontes padrão do PDF não os suportam.

## Regras implementadas (2024)

Tabelas em `js/rules.js`: 6 atributos, 18 perícias, bônus de proficiência por nível (1–20), espaços de magia de conjurador pleno, conjurador parcial e Magia de Pacto, 50 moedas por libra, tamanhos e alinhamentos. Salvaguardas e dado de vida por classe vêm do catálogo JSON (`js/data/classes/`).

Cálculos em `js/calc.js` com testes em `tests/calc.test.mjs`:

```sh
node --test tests/
```

## Estrutura

```text
index.html            marcação das abas e botões
css/                  tokens (pergaminho), base e layout responsivo
js/rules.js           dados das regras 2024
js/calc.js            cálculos puros
js/state.js           estado padrão, normalização, localStorage e JSON
js/units.js           conversões de pés/milhas para metros/quilômetros
js/text.js             normalize compartilhado pelos catálogos
js/data/magias-srd-2024.js  snapshot das magias do SRD 2024 (gerado)
js/spells-catalog.js  busca e formatação do catálogo de magias
js/data/armas-srd-2024.js   snapshot das armas do SRD 2024 (gerado)
js/weapons-catalog.js busca e formatação do catálogo de armas
js/data/itens-srd-2024.js   snapshot dos itens comuns do SRD 2024 (gerado)
js/data/itens-magicos-srd-2024.js snapshot dos itens mágicos do SRD 2024 (gerado)
js/items-catalog.js   busca, notas e formatação do catálogo de itens
js/data/classes/manifest.json lista dos pacotes de classes
js/data/classes/srd-2024.json  as 12 classes (mecânica) e as 48 subclasses do PHB 2024
js/classes-contract.js contrato de validação de uma classe
js/classes-catalog.js  valida pacote e monta o catálogo consultável
js/classes-loader.js   baixa o manifesto e os pacotes por HTTP
js/classes-store.js    catálogo em uso pela aplicação (all, byKey, forClass, CUSTOM_VALUE)
js/ui.js              fachada da camada de DOM (fillForm + API do app)
js/dom.js             helpers de DOM e de caminho no estado
js/format.js          formatações simples (libras, ordinal)
js/ui-cells.js        montadores de células e opções
js/ui-identity.js     selects, perícias e subclasse
js/ui-attacks.js      linhas e painel de armas
js/ui-inventory.js    linhas e painel de itens
js/ui-lists.js        listas dinâmicas
js/ui-spells.js       círculos e linhas de magia
js/ui-spell-detail.js painel de detalhes de magia
js/ui-derived.js      valores derivados
js/ui-sync.js         sincronização de campos e espaços
js/ui-tabs.js         abas, toast e status
js/app.js             eventos, formulário e fluxo da interface
js/pdf/draw.js        paleta, fontes, sanitização WinAnsi e quebra de texto
js/pdf/compose.js     fluxo de blocos com paginação automática
js/pdf/sections.js    blocos de cada aba (campos, tabelas, caixas)
js/pdf/export.js      criação do PDF com pdf-lib, cabeçalho/rodapé e download
vendor/pdf-lib.min.js pdf-lib 1.17.1 (MIT)
scripts/gerar-magias-srd.mjs  gera o snapshot de magias a partir da API Open5e
scripts/gerar-armas-srd.mjs   gera o snapshot de armas a partir da API Open5e
scripts/gerar-itens-srd.mjs   gera os snapshots de itens e itens mágicos a partir da API Open5e
tests/                testes de regras, cálculo, estado e catálogos
package.json          só para os testes Node (`"type": "module"`, sem dependências)
AGENTS.md             sinopse das regras para agentes de IA
rules/                detalhes sob demanda para agentes (arquitetura, contratos, código, testes, git)
.github/pull_request_template.md  template de descrição de PR
```

`index.html` carrega `vendor/pdf-lib.min.js` como script clássico (global `PDFLib`) e, depois, um único `<script type="module" src="js/app.js">`; o resto do grafo de módulos é resolvido pelo navegador por `import`/`export`. Os testes Node importam os mesmos arquivos direto, sem `vm`.

## Para agentes de IA

Leia `AGENTS.md` antes de alterar o projeto; os detalhes por tema ficam em `rules/` e são lidos quando o assunto aparece.

Somente o proprietário do projeto decide sobre os recursos do projeto (código, dados e catálogos): qualquer mudança entra por branch e PR aprovados por ele.

## Créditos

- Criador do projeto: Iago da Silva Cândido ([GitHub](https://github.com/iagoscandido) · [LinkedIn](https://www.linkedin.com/in/iago-da-silva-candido/) · [iago.scandido3@gmail.com](mailto:iago.scandido3@gmail.com)).
- Regras e catálogos (magias, armas e itens): System Reference Document 5.2 (D&D 5e 2024), © Wizards of the Coast, Creative Commons Attribution 4.0. Catálogos obtidos via [Open5e](https://open5e.com).
- Nomes das subclasses: Player's Handbook (2024), © Wizards of the Coast; o projeto guarda apenas a lista de nomes por classe, sem descrições ou características.
- Geração de PDF: [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1, licença MIT.
- D&D e Dungeons & Dragons são marcas da Wizards of the Coast; este projeto é uma ferramenta não oficial de fã.

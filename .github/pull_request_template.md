## Resumo
<!-- O que mudou e por quê, em 1–3 tópicos. -->

## Tipo de mudança
- [ ] `feat` — nova funcionalidade
- [ ] `fix` — correção de bug
- [ ] `docs` — documentação
- [ ] `refactor` — refatoração sem mudança de comportamento
- [ ] `test` — testes
- [ ] `chore` — manutenção e infraestrutura

## O que foi verificado
<!-- Marque apenas o que foi realmente conferido e conte como. -->
- [ ] `node --test tests/` passando (com teste novo ou ajustado quando aplicável)
- [ ] Interface conferida no browser (servidor local), sem erros de console
- [ ] PDF gerado e conferido com `pdfinfo`/`pdftoppm` e reabertura dos campos com pdf-lib — quando toca em `js/pdf/` ou em campos do PDF
- [ ] Fluxo afetado testado manualmente (preencher, recarregar, exportar/importar JSON, nova ficha etc.)

## Checklist de invariantes
- [ ] Sem build, bundler, framework ou dependência nova fora de `vendor/pdf-lib.min.js`
- [ ] Módulos ES nativos com entrada única (`js/app.js`), servidos por HTTP (sem `file://`)
- [ ] O estado guarda só entradas; calculados continuam derivados (salvo os overrides conhecidos)
- [ ] Campos do PDF continuam AcroForm editáveis, com nomes únicos e estáveis
- [ ] Interface, PDF e textos em pt-BR, sem emojis
- [ ] Créditos ao criador mantidos na interface, no PDF e no README

## Issues relacionadas
<!-- Ex.: Closes #12 -->

## Observações e screenshots (opcional)
<!-- Antes/depois, decisões de projeto, limitações conhecidas. -->

/*
 * Blocos de PDF por aba da ficha. Cada bloco sabe medir sua altura e se desenhar
 * (textos estáticos + campos AcroForm) em uma área de largura e topo dados.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});
  var pdf = (Ficha.pdf = Ficha.pdf || {});
  var draw = pdf.draw;
  var rules = Ficha.rules;
  var calc = Ficha.calc;

  var GAP_X = 8;
  var FIELD_HEIGHT = 18;
  var ROW_HEIGHT = 33;
  var TABLE_ROW_HEIGHT = 16;
  var TABLE_HEADER_HEIGHT = 15;
  var LINE_ROW_HEIGHT = 15;

  function ordinal(circle) {
    return circle + 'º';
  }

  function identityLine(state) {
    var level = calc.clamp(Math.round(calc.toNumber(state.identity.nivel, 1)), 1, 20);
    var cls = rules.CLASS_BY_KEY[state.identity.classe];
    var parts = [String(state.identity.nome || '').trim() || 'Sem nome'];
    parts.push((cls ? cls.label : 'Sem classe') + ' nível ' + level);
    if (String(state.identity.especie || '').trim()) parts.push(state.identity.especie.trim());
    return parts.join(' · ');
  }

  function chunk(items, size) {
    var chunks = [];
    for (var index = 0; index < items.length; index += size) {
      chunks.push(items.slice(index, index + size));
    }
    return chunks;
  }

  // ---------------------------------------------------------------------------
  // Blocos básicos
  // ---------------------------------------------------------------------------

  function heading(text, options) {
    var opts = options || {};
    return {
      newPage: Boolean(opts.newPage),
      gap: 6,
      height: function () {
        return 23;
      },
      draw: function (ctx, page, x, top, width) {
        ctx.text(page, text, x, top - 14, { font: 'bold', size: 15.5, color: 'accentDark' });
        ctx.line(page, x, top - 19, x + width, top - 19, { color: 'line', width: 0.9 });
        ctx.line(page, x, top - 21.2, x + width, top - 21.2, { color: 'line', width: 0.3 });
      }
    };
  }

  function subheading(text, options) {
    var opts = options || {};
    return {
      newPage: Boolean(opts.newPage),
      gap: 5,
      height: function () {
        return 15;
      },
      draw: function (ctx, page, x, top) {
        ctx.text(page, text, x, top - 10.5, { font: 'bold', size: 11.5, color: 'accent' });
      }
    };
  }

  function note(text, options) {
    var opts = options || {};
    var size = 7.6;
    var lineHeight = 9.6;
    return {
      newPage: Boolean(opts.newPage),
      gap: opts.gap === undefined ? 5 : opts.gap,
      height: function (width, ctx) {
        return draw.wrapText(text, ctx.font('labelRegular'), size, width).length * lineHeight + 1;
      },
      draw: function (ctx, page, x, top, width) {
        var font = ctx.font('labelRegular');
        draw.wrapText(text, font, size, width).forEach(function (line, index) {
          ctx.text(page, line, x, top - 7.5 - index * lineHeight, { font: 'labelRegular', size: size, color: 'inkFaint' });
        });
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Grade de campos rotulados
  // ---------------------------------------------------------------------------

  function drawFieldCell(ctx, page, cell, x, top, width) {
    ctx.text(page, String(cell.label || '').toUpperCase(), x + 1, top - 7, { font: 'label', size: 6.3, color: 'inkSoft' });
    var boxTop = top - 11;
    var y = boxTop - FIELD_HEIGHT;

    if (cell.check) {
      ctx.checkbox(page, cell.check.name, cell.check.checked, x + 2, y + 3, 12);
      return;
    }
    if (cell.static) {
      var color = cell.strong ? 'accentDark' : 'ink';
      ctx.text(page, cell.value === '' || cell.value === null || cell.value === undefined ? '—' : String(cell.value), x + 2, y + 5, {
        font: 'bold',
        size: cell.strong ? 12 : 10.5,
        color: color
      });
      return;
    }
    ctx.textField(page, cell.name, cell.value, x, y, width, FIELD_HEIGHT, {
      size: cell.size || 10,
      align: cell.align || 'left',
      background: 'fieldBg'
    });
  }

  function fieldsGrid(rows, options) {
    var opts = options || {};
    return {
      newPage: Boolean(opts.newPage),
      gap: opts.gap === undefined ? 6 : opts.gap,
      height: function () {
        return rows.length * ROW_HEIGHT;
      },
      draw: function (ctx, page, x, top, width) {
        rows.forEach(function (cells, rowIndex) {
          var rowTop = top - rowIndex * ROW_HEIGHT;
          var totalWeight = cells.reduce(function (total, cell) {
            return total + (cell && cell.span ? cell.span : 1);
          }, 0);
          var available = width - GAP_X * (cells.length - 1);
          var cursorX = x;

          cells.forEach(function (cell) {
            var weight = cell && cell.span ? cell.span : 1;
            var cellWidth = available * weight / totalWeight;
            if (cell) drawFieldCell(ctx, page, cell, cursorX, rowTop, cellWidth);
            cursorX += cellWidth + GAP_X;
          });
        });
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Áreas de texto multilinha (1 ou mais colunas)
  // ---------------------------------------------------------------------------

  function textAreas(specs, columns, options) {
    var opts = options || {};
    var columnCount = columns || 1;
    var LABEL_HEIGHT = 10;
    var ROW_GAP = 6;
    var SIZE = 9;
    var LINE_HEIGHT = 11;

    function rowsOfSpecs() {
      var rows = [];
      for (var index = 0; index < specs.length; index += columnCount) {
        rows.push(specs.slice(index, index + columnCount));
      }
      return rows;
    }

    function layoutRow(row, width, ctx) {
      var totalWeight = row.reduce(function (total, spec) {
        return total + (spec.weight || 1);
      }, 0);
      var available = width - GAP_X * (row.length - 1);
      return row.map(function (spec) {
        var cellWidth = available * (spec.weight || 1) / totalWeight;
        var wrapped = draw.wrapText(spec.value, ctx.font('body'), SIZE, cellWidth - 10).length;
        var lines = Math.max(spec.minLines || 2, wrapped);
        return { spec: spec, width: cellWidth, boxHeight: lines * LINE_HEIGHT + 8 };
      });
    }

    return {
      newPage: Boolean(opts.newPage),
      gap: opts.gap === undefined ? 6 : opts.gap,
      height: function (width, ctx) {
        var rows = rowsOfSpecs();
        var total = 0;
        rows.forEach(function (row, index) {
          var cells = layoutRow(row, width, ctx);
          var tallest = Math.max.apply(null, cells.map(function (cell) {
            return cell.boxHeight;
          }));
          total += LABEL_HEIGHT + tallest + (index < rows.length - 1 ? ROW_GAP : 0);
        });
        return total;
      },
      draw: function (ctx, page, x, top, width) {
        var cursorTop = top;
        rowsOfSpecs().forEach(function (row) {
          var cells = layoutRow(row, width, ctx);
          var tallest = Math.max.apply(null, cells.map(function (cell) {
            return cell.boxHeight;
          }));
          var cursorX = x;
          cells.forEach(function (cell) {
            ctx.text(page, String(cell.spec.label || '').toUpperCase(), cursorX + 1, cursorTop - 7, { font: 'label', size: 6.3, color: 'inkSoft' });
            var y = cursorTop - LABEL_HEIGHT - cell.boxHeight;
            ctx.textField(page, cell.spec.name, cell.spec.value, cursorX, y, cell.width, cell.boxHeight, {
              size: SIZE,
              multiline: true,
              background: 'fieldBg'
            });
            cursorX += cell.width + GAP_X;
          });
          cursorTop -= LABEL_HEIGHT + tallest + ROW_GAP;
        });
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Tabela genérica de uma linha (campos, textos estáticos e checkboxes)
  // ---------------------------------------------------------------------------

  function tableBlock(config) {
    var columns = config.columns;
    var rows = config.rows.slice();
    while (rows.length < (config.minRows || 0)) rows.push([]);
    var rowHeight = config.rowHeight || TABLE_ROW_HEIGHT;
    var fontSize = config.size || 8.6;
    var startIndex = config.startIndex || 0;

    function columnWidths(width) {
      var totalWeight = columns.reduce(function (total, column) {
        return total + column.weight;
      }, 0);
      var available = width - GAP_X * (columns.length - 1);
      return columns.map(function (column) {
        return available * column.weight / totalWeight;
      });
    }

    function rowKey(globalIndex) {
      if (config.rowKeys && config.rowKeys[globalIndex] !== undefined) return config.rowKeys[globalIndex];
      return 'linha' + (globalIndex + 1);
    }

    return {
      newPage: Boolean(config.newPage),
      gap: config.gap === undefined ? 6 : config.gap,
      height: function () {
        return TABLE_HEADER_HEIGHT + rows.length * rowHeight;
      },
      draw: function (ctx, page, x, top, width) {
        var widths = columnWidths(width);
        var headerY = top - TABLE_HEADER_HEIGHT;

        ctx.box(page, x, headerY, width, TABLE_HEADER_HEIGHT, { fill: 'headFill', border: 'line', borderWidth: 0.5 });
        var headerX = x;
        columns.forEach(function (column, index) {
          var label = String(column.label || '').toUpperCase();
          if (column.kind === 'check') {
            ctx.text(page, label, headerX, headerY + 4.8, { font: 'label', size: 6.4, color: 'ink', align: 'center', width: widths[index] });
          } else {
            ctx.text(page, label, headerX + 4, headerY + 4.8, { font: 'label', size: 6.4, color: 'ink' });
          }
          headerX += widths[index] + GAP_X;
        });

        rows.forEach(function (row, rowIndex) {
          var globalIndex = startIndex + rowIndex;
          var rowTop = headerY - rowIndex * rowHeight;
          var rowBottom = rowTop - rowHeight;

          if (rowIndex % 2 === 1) ctx.box(page, x, rowBottom, width, rowHeight, { fill: 'rowAlt' });
          ctx.line(page, x, rowBottom, x + width, rowBottom, { color: 'lineSoft', width: 0.4 });

          var cellX = x;
          columns.forEach(function (column, columnIndex) {
            var cellWidth = widths[columnIndex];
            var value = row[columnIndex] === undefined ? '' : row[columnIndex];
            var fieldName = config.namePrefix + '.' + rowKey(globalIndex) + '.' + column.key;

            if (column.kind === 'check') {
              ctx.checkbox(page, fieldName, Boolean(value), cellX + cellWidth / 2 - 5, rowBottom + (rowHeight - 11) / 2, 11);
            } else if (column.kind === 'static') {
              var baseline = rowBottom + (rowHeight - fontSize) / 2 + 1.2;
              if (column.align === 'center') {
                ctx.text(page, String(value), cellX, baseline, { font: column.font || 'body', size: fontSize, color: 'ink', align: 'center', width: cellWidth });
              } else {
                ctx.text(page, String(value), cellX + 4, baseline, { font: column.font || 'body', size: fontSize, color: 'ink' });
              }
            } else {
              ctx.textField(page, fieldName, value, cellX, rowBottom, cellWidth, rowHeight, {
                size: fontSize,
                align: column.align || 'left',
                borderless: true,
                background: rowIndex % 2 === 1 ? 'rowAlt' : 'white'
              });
            }
            cellX += cellWidth + GAP_X;
          });
        });
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Lista de linhas de texto (truques)
  // ---------------------------------------------------------------------------

  function lineListBlock(config) {
    var lines = config.lines.slice();
    while (lines.length < (config.minRows || 0)) lines.push('');
    var rowHeight = LINE_ROW_HEIGHT;
    var startIndex = config.startIndex || 0;

    return {
      newPage: Boolean(config.newPage),
      gap: config.gap === undefined ? 3 : config.gap,
      height: function () {
        return lines.length * rowHeight;
      },
      draw: function (ctx, page, x, top, width) {
        lines.forEach(function (value, index) {
          var rowTop = top - index * rowHeight;
          var rowBottom = rowTop - rowHeight;
          var number = startIndex + index + 1;
          ctx.text(page, number + '.', x + 18, rowBottom + 4.8, { font: 'labelRegular', size: 7.5, color: 'inkFaint', align: 'right', width: 12 });
          ctx.textField(page, config.namePrefix + '.n' + (startIndex + index + 1), value, x + 24, rowBottom + 1.2, width - 24, rowHeight - 2.4, {
            size: 9.5,
            borderless: true,
            background: 'white'
          });
          ctx.line(page, x + 24, rowBottom, x + width, rowBottom, { color: 'lineSoft', width: 0.4 });
        });
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Círculo de magia: cabeçalho com espaços + linhas de magia
  // ---------------------------------------------------------------------------

  function spellCircleBlock(config) {
    var circle = config.circle;
    var lines = config.lines;
    var rowHeight = LINE_ROW_HEIGHT;
    var headerHeight = config.showHeader ? 19 : 0;
    var startIndex = config.startIndex || 0;

    return {
      newPage: Boolean(config.newPage),
      gap: config.gap === undefined ? 4 : config.gap,
      height: function () {
        return headerHeight + lines.length * rowHeight;
      },
      draw: function (ctx, page, x, top, width) {
        if (config.showHeader) {
          var headerBottom = top - headerHeight;
          ctx.box(page, x, headerBottom, width, headerHeight, { fill: 'headFill' });
          ctx.line(page, x, headerBottom, x + width, headerBottom, { color: 'line', width: 0.4 });

          var title = ordinal(circle) + ' Círculo' + (config.continuation ? ' (continuação)' : '');
          ctx.text(page, title, x + 4, headerBottom + 6.2, { font: 'bold', size: 10.5, color: 'accentDark' });

          var boxWidth = 30;
          var boxHeight = 13;
          var boxY = headerBottom + 3;
          var maxX = x + width - boxWidth - 2;
          var maxLabelX = maxX - 3 - 24;
          var slashX = maxLabelX - 15;
          var usedX = slashX - 3 - boxWidth;
          var usedLabelX = usedX - 3 - 36;

          ctx.text(page, 'GASTOS', usedLabelX, boxY + 4, { font: 'label', size: 6.2, color: 'inkSoft', align: 'right', width: 36 });
          ctx.textField(page, 'magias.circulo' + circle + '.gastos', String(config.used), usedX, boxY, boxWidth, boxHeight, { size: 9, align: 'center' });
          ctx.text(page, '/', slashX + 2, boxY + 3.8, { font: 'label', size: 8.5, color: 'inkSoft' });
          ctx.text(page, 'MÁX.', maxLabelX, boxY + 4, { font: 'label', size: 6.2, color: 'inkSoft', align: 'right', width: 24 });
          ctx.textField(page, 'magias.circulo' + circle + '.max', String(config.max), maxX, boxY, boxWidth, boxHeight, { size: 9, align: 'center' });
        }

        var rowTop = top - headerHeight;
        lines.forEach(function (value, index) {
          var rowBottom = rowTop - (index + 1) * rowHeight;
          var number = startIndex + index + 1;
          ctx.text(page, number + '.', x + 18, rowBottom + 4.8, { font: 'labelRegular', size: 7.5, color: 'inkFaint', align: 'right', width: 12 });
          ctx.textField(page, 'magias.circulo' + circle + '.magia' + number, value, x + 24, rowBottom + 1.2, width - 24, rowHeight - 2.4, {
            size: 9.5,
            borderless: true,
            background: 'white'
          });
          ctx.line(page, x + 24, rowBottom, x + width, rowBottom, { color: 'lineSoft', width: 0.4 });
        });
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Salvaguardas contra morte
  // ---------------------------------------------------------------------------

  function deathSavesBlock(state) {
    return {
      gap: 6,
      height: function () {
        return 32;
      },
      draw: function (ctx, page, x, top) {
        ctx.text(page, 'SALVAGUARDAS CONTRA MORTE', x + 1, top - 7, { font: 'label', size: 6.3, color: 'inkSoft' });
        var cursorX = x;
        var boxY = top - 26;

        ctx.text(page, 'Sucessos', cursorX, boxY + 3, { font: 'labelRegular', size: 9, color: 'ink' });
        cursorX += 50;
        for (var success = 0; success < 3; success += 1) {
          ctx.text(page, String(success + 1), cursorX, boxY + 3, { font: 'label', size: 7.5, color: 'inkSoft' });
          ctx.checkbox(page, 'combate.morte.sucesso' + (success + 1), success < calc.toNumber(state.combat.morte.sucessos, 0), cursorX + 7, boxY - 1, 12);
          cursorX += 27;
        }

        cursorX += 18;
        ctx.text(page, 'Falhas', cursorX, boxY + 3, { font: 'labelRegular', size: 9, color: 'ink' });
        cursorX += 44;
        for (var failure = 0; failure < 3; failure += 1) {
          ctx.text(page, String(failure + 1), cursorX, boxY + 3, { font: 'label', size: 7.5, color: 'inkSoft' });
          ctx.checkbox(page, 'combate.morte.falha' + (failure + 1), failure < calc.toNumber(state.combat.morte.falhas, 0), cursorX + 7, boxY - 1, 12);
          cursorX += 27;
        }
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Características e talentos (descrição multilinha)
  // ---------------------------------------------------------------------------

  function featuresBlock(features, options) {
    var opts = options || {};
    var startIndex = opts.startIndex || 0;
    var fontSize = 8.6;
    var lineHeight = 10.5;
    var rowGap = 4;
    var leftWidth = 214;
    var nameHeight = 17;

    function layout(width, ctx) {
      var widthDesc = width - leftWidth - GAP_X;
      return features.map(function (feature) {
        var lines = Math.max(2, draw.wrapText(feature.descricao, ctx.font('body'), fontSize, widthDesc - 10).length);
        return {
          feature: feature,
          widthDesc: widthDesc,
          height: Math.max(34, lines * lineHeight + 9)
        };
      });
    }

    return {
      newPage: Boolean(opts.newPage),
      gap: opts.gap === undefined ? 4 : opts.gap,
      height: function (width, ctx) {
        return TABLE_HEADER_HEIGHT + layout(width, ctx).reduce(function (total, item) {
          return total + item.height + rowGap;
        }, 0) - rowGap;
      },
      draw: function (ctx, page, x, top, width) {
        var headerY = top - TABLE_HEADER_HEIGHT;
        ctx.box(page, x, headerY, width, TABLE_HEADER_HEIGHT, { fill: 'headFill', border: 'line', borderWidth: 0.5 });
        ctx.text(page, 'NOME E ORIGEM', x + 4, headerY + 4.8, { font: 'label', size: 6.4, color: 'ink' });
        ctx.text(page, 'DESCRIÇÃO', x + leftWidth + GAP_X + 4, headerY + 4.8, { font: 'label', size: 6.4, color: 'ink' });

        var rowTop = headerY;
        layout(width, ctx).forEach(function (item, index) {
          var globalIndex = startIndex + index + 1;
          var rowBottom = rowTop - item.height;
          var background = index % 2 === 1 ? 'rowAlt' : 'white';

          if (index % 2 === 1) ctx.box(page, x, rowBottom, width, item.height, { fill: 'rowAlt' });
          ctx.line(page, x, rowBottom, x + width, rowBottom, { color: 'line', width: 0.35 });

          // Coluna esquerda: nome em cima, origem embaixo; coluna direita: descrição ocupa a linha inteira.
          ctx.textField(page, 'caracteristicas.nome.' + globalIndex, item.feature.nome, x, rowTop - nameHeight, leftWidth, nameHeight, {
            size: 9,
            borderless: true,
            background: background
          });
          ctx.textField(page, 'caracteristicas.origem.' + globalIndex, item.feature.origem, x, rowBottom, leftWidth, item.height - nameHeight, {
            size: 7.8,
            borderless: true,
            background: background
          });
          ctx.textField(page, 'caracteristicas.descricao.' + globalIndex, item.feature.descricao, x + leftWidth + GAP_X, rowBottom, item.widthDesc, item.height, {
            size: fontSize,
            multiline: true,
            borderless: true,
            background: background
          });

          rowTop = rowBottom - rowGap;
        });
      }
    };
  }

  // ---------------------------------------------------------------------------
  // Construtores por aba
  // ---------------------------------------------------------------------------

  function buildIdentidade(state) {
    var identity = state.identity;
    var cls = rules.CLASS_BY_KEY[identity.classe];
    var spell = calc.spellcasting(state);
    var level = calc.clamp(Math.round(calc.toNumber(identity.nivel, 1)), 1, 20);

    return [
      heading('Identidade'),
      fieldsGrid([
        [
          { label: 'Nome do personagem', name: 'identidade.nome', value: identity.nome, span: 2 },
          { label: 'Classe', name: 'identidade.classe', value: cls ? cls.label : '' },
          { label: 'Nível', name: 'identidade.nivel', value: String(level), align: 'center' }
        ],
        [
          { label: 'Subclasse', name: 'identidade.subclasse', value: identity.subclasse },
          { label: 'Espécie', name: 'identidade.especie', value: identity.especie },
          { label: 'Linhagem / Legado', name: 'identidade.linhagem', value: identity.linhagem },
          { label: 'Antecedente', name: 'identidade.antecedente', value: identity.antecedente }
        ],
        [
          { label: 'Alinhamento', name: 'identidade.alinhamento', value: identity.alinhamento },
          { label: 'Tamanho', name: 'identidade.tamanho', value: identity.tamanho },
          { label: 'Deslocamento', name: 'identidade.deslocamento', value: identity.deslocamento },
          { label: 'Experiência (XP)', name: 'identidade.xp', value: identity.xp }
        ]
      ]),
      subheading('Resumo'),
      fieldsGrid([[
        { label: 'Proficiência', name: 'resumo.proficiencia', value: calc.formatModifier(calc.proficiencyBonus(identity.nivel)), align: 'center' },
        { label: 'Iniciativa', name: 'resumo.iniciativa', value: calc.formatModifier(calc.initiative(state)), align: 'center' },
        { label: 'Percepção passiva', name: 'resumo.percepcao-passiva', value: String(calc.passivePerception(state)), align: 'center' },
        { label: 'CD de magia', name: 'resumo.cd-magia', value: spell ? String(spell.dc) : '—', align: 'center' },
        { label: 'Ataque de magia', name: 'resumo.ataque-magia', value: spell ? calc.formatModifier(spell.attack) : '—', align: 'center' }
      ]]),
      note('Os valores calculados já saem preenchidos e continuam editáveis neste PDF. Alterações feitas no PDF não recalculam os demais campos.')
    ];
  }

  function buildAtributos(state) {
    var abilityRows = rules.ABILITIES.map(function (ability) {
      return [
        ability.label,
        String(calc.toNumber(state.abilities[ability.key], 10)),
        calc.formatModifier(calc.abilityModifier(state.abilities[ability.key])),
        calc.formatModifier(calc.savingThrowBonus(state, ability.key)),
        Boolean(state.saves.prof[ability.key])
      ];
    });
    var abilityKeys = rules.ABILITIES.map(function (ability) {
      return ability.key;
    });

    var cls = rules.CLASS_BY_KEY[state.identity.classe];
    var level = calc.clamp(Math.round(calc.toNumber(state.identity.nivel, 1)), 1, 20);
    var hitPoints = calc.maxHitPoints(state);
    var autoHitPoints = calc.averageHitPoints(state);
    var suggestedAc = calc.suggestedArmorClass(state);

    return [
      heading('Atributos e salvaguardas'),
      tableBlock({
        namePrefix: 'atributos',
        rowKeys: abilityKeys,
        columns: [
          { label: 'Atributo', weight: 1.3, kind: 'static', key: 'nome', font: 'bold' },
          { label: 'Valor', weight: 0.7, kind: 'field', key: 'valor', align: 'center' },
          { label: 'Modificador', weight: 0.9, kind: 'field', key: 'mod', align: 'center' },
          { label: 'Salvaguarda', weight: 0.9, kind: 'field', key: 'save', align: 'center' },
          { label: 'Proficiência', weight: 0.8, kind: 'check', key: 'prof' }
        ],
        rows: abilityRows
      }),
      heading('Combate e pontos de vida'),
      fieldsGrid([
        [
          { label: 'Classe de Armadura', name: 'combate.ca', value: String(calc.armorClass(state)), align: 'center' },
          { label: 'PV atuais', name: 'combate.pv-atuais', value: String(calc.toNumber(state.combat.pvAtual, hitPoints)), align: 'center' },
          { label: 'PV máximos', name: 'combate.pv-maximos', value: String(hitPoints), align: 'center' },
          { label: 'PV temporários', name: 'combate.pv-temporarios', value: String(calc.toNumber(state.combat.pvTemp, 0)), align: 'center' }
        ],
        [
          { label: 'Iniciativa', name: 'combate.iniciativa', value: calc.formatModifier(calc.initiative(state)), align: 'center' },
          {
            label: 'Dados de vida',
            name: 'combate.dados-de-vida',
            value: (cls ? 'd' + cls.hitDie : 'd—') + ' · ' + (level - calc.clamp(calc.toNumber(state.combat.dadosVidaGastos, 0), 0, level)) + '/' + level,
            align: 'center'
          },
          { label: 'Exaustão', name: 'combate.exaustao', value: String(calc.clamp(calc.toNumber(state.combat.exaustao, 0), 0, 6)), align: 'center' },
          { label: 'Inspiração heroica', check: { name: 'combate.inspiracao', checked: Boolean(state.combat.inspiracao) } }
        ]
      ]),
      deathSavesBlock(state),
      textAreas([{ label: 'Condições e efeitos ativos', name: 'combate.condicoes', value: state.combat.condicoes, minLines: 3 }]),
      note('CA sugerida (10 + DES): ' + suggestedAc + '. PV máximos pela média da classe: ' + (autoHitPoints === null ? '—' : autoHitPoints) + '.')
    ];
  }

  function buildPericias(state) {
    var rows = rules.SKILLS.map(function (skill) {
      var tier = calc.toNumber(state.skills[skill.key], 0);
      return [
        skill.label,
        rules.ABILITY_LABELS[skill.ability].slice(0, 3).toUpperCase(),
        tier >= 1,
        tier >= 2,
        calc.formatModifier(calc.skillBonus(state, skill.key))
      ];
    });

    var trained = 0;
    var experts = 0;
    rules.SKILLS.forEach(function (skill) {
      var tier = calc.toNumber(state.skills[skill.key], 0);
      if (tier >= 1) trained += 1;
      if (tier >= 2) experts += 1;
    });

    return [
      heading('Perícias'),
      tableBlock({
        namePrefix: 'pericias',
        rowKeys: rules.SKILLS.map(function (skill) {
          return skill.key;
        }),
        columns: [
          { label: 'Perícia', weight: 1.7, kind: 'static', key: 'nome', font: 'bold' },
          { label: 'Atributo', weight: 0.55, kind: 'static', key: 'atributo', align: 'center' },
          { label: 'Proficiência', weight: 0.75, kind: 'check', key: 'prof' },
          { label: 'Especialização', weight: 0.8, kind: 'check', key: 'esp' },
          { label: 'Bônus', weight: 0.55, kind: 'field', key: 'bonus', align: 'center' }
        ],
        rows: rows
      }),
      fieldsGrid([[
        { label: 'Percepção passiva', name: 'pericias.resumo.percepcao-passiva', value: String(calc.passivePerception(state)), align: 'center' },
        { label: 'Perícias treinadas', name: 'pericias.resumo.treinadas', value: String(trained), align: 'center' },
        { label: 'Especializações', name: 'pericias.resumo.especializacoes', value: String(experts), align: 'center' }
      ]]),
      note('Proficiência soma o bônus de proficiência; especialização dobra esse bônus e exige proficiência. Marque ou desmarque as caixas neste PDF conforme precisar.')
    ];
  }

  function buildMagias(state) {
    var blocks = [];
    var identity = state.identity;
    var spell = calc.spellcasting(state);
    var cls = rules.CLASS_BY_KEY[identity.classe];
    var level = calc.clamp(Math.round(calc.toNumber(identity.nivel, 1)), 1, 20);
    var totalSlots = 0;
    var activeCircles = [];

    [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (circle) {
      var slot = state.spells.circulos[circle];
      totalSlots += calc.toNumber(slot.max, 0);
      if (calc.toNumber(slot.max, 0) > 0 || slot.lista.some(function (line) { return String(line || '').trim() !== ''; })) {
        activeCircles.push(circle);
      }
    });

    var spellAbility = spell ? rules.ABILITIES.filter(function (ability) {
      return ability.key === spell.ability;
    })[0] : null;
    var abilityLabel = spellAbility ? rules.ABILITY_LABELS[spellAbility.key] + ' (' + spellAbility.short + ')' : '';

    blocks.push(heading('Conjuração'));
    blocks.push(fieldsGrid([[
      { label: 'Habilidade de conjuração', name: 'magias.habilidade', value: abilityLabel },
      { label: 'CD para evitar magias', name: 'magias.cd', value: spell ? String(spell.dc) : '—', align: 'center' },
      { label: 'Bônus de ataque de magia', name: 'magias.ataque', value: spell ? calc.formatModifier(spell.attack) : '—', align: 'center' },
      { label: 'Total de espaços', name: 'magias.espacos-total', value: String(totalSlots), align: 'center' }
    ]]));

    if (cls && cls.caster === 'pact') {
      var pact = calc.pactMagicFor(level);
      blocks.push(note('Magia de Pacto (Bruxo): ' + pact.count + ' espaço(s) de ' + ordinal(pact.level) + ' círculo.'));
    }

    blocks.push(subheading('Truques'));
    var truques = state.spells.truques;
    var truqueLines = range(Math.max(truques.length, 3)).map(function (index) {
      return truques[index] || '';
    });
    chunk(truqueLines, 14).forEach(function (part, chunkIndex) {
      blocks.push(lineListBlock({
        namePrefix: 'magias.truque',
        lines: part,
        startIndex: chunkIndex * 14,
        gap: 3
      }));
    });

    blocks.push(subheading('Espaços e magias por círculo'));

    if (activeCircles.length === 0) {
      blocks.push(note('Nenhum espaço de magia preenchido. Os três primeiros círculos aparecem abaixo para preenchimento manual neste PDF.'));
      [1, 2, 3].forEach(function (circle) {
        blocks.push(spellCircleBlock({
          circle: circle,
          lines: state.spells.circulos[circle].lista.length > 0 ? state.spells.circulos[circle].lista : ['', ''],
          startIndex: 0,
          used: state.spells.circulos[circle].gastos,
          max: state.spells.circulos[circle].max,
          showHeader: true
        }));
      });
      return blocks;
    }

    activeCircles.forEach(function (circle) {
      var slot = state.spells.circulos[circle];
      var maxSlots = calc.toNumber(slot.max, 0);
      var rowCount = Math.max(slot.lista.length, maxSlots, 1);
      var lines = [];
      for (var index = 0; index < rowCount; index += 1) lines.push(slot.lista[index] || '');

      chunk(lines, 10).forEach(function (part, partIndex) {
        blocks.push(spellCircleBlock({
          circle: circle,
          lines: part,
          startIndex: partIndex * 10,
          used: slot.gastos,
          max: slot.max,
          showHeader: true,
          continuation: partIndex > 0
        }));
      });
    });

    return blocks;
  }

  function range(count) {
    var values = [];
    for (var index = 0; index < count; index += 1) values.push(index);
    return values;
  }

  function buildAtaques(state) {
    var rows = state.attacks.map(function (attack) {
      return [attack.nome, attack.bonus, attack.dano, attack.tipo, attack.propriedades, attack.maestria];
    });

    var blocks = [heading('Ataques e maestria de armas')];
    var rowsToRender = Math.max(rows.length, 5);
    var padded = [];
    for (var index = 0; index < rowsToRender; index += 1) padded.push(rows[index] || []);

    chunk(padded, 18).forEach(function (part, partIndex) {
      blocks.push(tableBlock({
        namePrefix: 'ataques',
        columns: [
          { label: 'Ataque', weight: 1.4, kind: 'field', key: 'nome' },
          { label: 'Bônus', weight: 0.6, kind: 'field', key: 'bonus', align: 'center' },
          { label: 'Dano', weight: 0.9, kind: 'field', key: 'dano' },
          { label: 'Tipo', weight: 0.75, kind: 'field', key: 'tipo' },
          { label: 'Propriedades', weight: 1.25, kind: 'field', key: 'propriedades' },
          { label: 'Maestria', weight: 0.9, kind: 'field', key: 'maestria' }
        ],
        rows: part,
        startIndex: partIndex * 18
      }));
    });

    blocks.push(note('Maestria de armas 2024: Cleave, Graze, Nick, Push, Sap, Slow, Topple, Vex. Bônus de ataque e dano são texto livre.'));
    return blocks;
  }

  function buildCaracteristicas(state) {
    var blocks = [
      heading('Personalidade'),
      textAreas([
        { label: 'Traços de personalidade', name: 'caracteristicas.tracos', value: state.personality.tracos, minLines: 3 },
        { label: 'Ideais', name: 'caracteristicas.ideais', value: state.personality.ideais, minLines: 3 },
        { label: 'Vínculos', name: 'caracteristicas.vinculos', value: state.personality.vinculos, minLines: 3 },
        { label: 'Defeitos', name: 'caracteristicas.defeitos', value: state.personality.defeitos, minLines: 3 }
      ], 2),
      subheading('Características e talentos')
    ];

    var features = state.features.slice();
    if (features.length === 0) {
      features = [blankFeature(), blankFeature(), blankFeature()];
    }
    chunk(features, 8).forEach(function (part, partIndex) {
      blocks.push(featuresBlock(part, { startIndex: partIndex * 8 }));
    });
    return blocks;
  }

  function blankFeature() {
    return { nome: '', origem: '', descricao: '' };
  }

  function buildInventario(state) {
    var rows = state.inventory.map(function (item) {
      return [item.nome, String(calc.toNumber(item.qtd, 0)), String(calc.toNumber(item.peso, 0)), item.notas];
    });
    var rowsToRender = Math.max(rows.length, 10);
    var padded = [];
    for (var index = 0; index < rowsToRender; index += 1) padded.push(rows[index] || []);

    var blocks = [heading('Equipamento')];
    chunk(padded, 22).forEach(function (part, partIndex) {
      blocks.push(tableBlock({
        namePrefix: 'inventario',
        columns: [
          { label: 'Item', weight: 1.7, kind: 'field', key: 'nome' },
          { label: 'Qtd.', weight: 0.45, kind: 'field', key: 'qtd', align: 'center' },
          { label: 'Peso unit. (lb)', weight: 0.75, kind: 'field', key: 'peso', align: 'center' },
          { label: 'Notas', weight: 1.4, kind: 'field', key: 'notas' }
        ],
        rows: part,
        startIndex: partIndex * 22
      }));
    });

    var weight = calc.currentWeight(state);
    var capacity = calc.carryingCapacity(state);
    blocks.push(fieldsGrid([[
      { label: 'Peso atual', name: 'inventario.resumo.peso-atual', value: formatPounds(weight), align: 'center' },
      { label: 'Capacidade de carga', name: 'inventario.resumo.capacidade', value: formatPounds(capacity), align: 'center' },
      { label: 'Situação', name: 'inventario.resumo.situacao', value: weight > capacity ? 'Acima da capacidade' : 'Dentro do limite', align: 'center' }
    ]]));

    blocks.push(subheading('Moedas'));
    blocks.push(fieldsGrid([[
      { label: 'PC · cobre', name: 'moedas.pc', value: String(calc.toNumber(state.coins.pc, 0)), align: 'center' },
      { label: 'PP · prata', name: 'moedas.pp', value: String(calc.toNumber(state.coins.pp, 0)), align: 'center' },
      { label: 'PE · electro', name: 'moedas.pe', value: String(calc.toNumber(state.coins.pe, 0)), align: 'center' },
      { label: 'PO · ouro', name: 'moedas.po', value: String(calc.toNumber(state.coins.po, 0)), align: 'center' },
      { label: 'PL · platina', name: 'moedas.pl', value: String(calc.toNumber(state.coins.pl, 0)), align: 'center' }
    ]]));
    blocks.push(note('50 moedas equivalem a 1 lb e entram no peso atual. Capacidade de carga = Força × 15 lb.'));
    return blocks;
  }

  function formatPounds(value) {
    return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(value) + ' lb';
  }

  function buildAnotacoes(state) {
    return [
      heading('Aparência, história e notas'),
      textAreas([
        { label: 'Aparência', name: 'anotacoes.aparencia', value: state.notes.aparencia, minLines: 5 },
        { label: 'História', name: 'anotacoes.historia', value: state.notes.historia, minLines: 8 },
        { label: 'Aliados e organizações', name: 'anotacoes.aliados', value: state.notes.aliados, minLines: 5 },
        { label: 'Anotações gerais', name: 'anotacoes.anotacoes', value: state.notes.anotacoes, minLines: 7 }
      ])
    ];
  }

  var BUILDERS = {
    identidade: buildIdentidade,
    atributos: buildAtributos,
    pericias: buildPericias,
    magias: buildMagias,
    ataques: buildAtaques,
    caracteristicas: buildCaracteristicas,
    inventario: buildInventario,
    anotacoes: buildAnotacoes
  };

  var TAB_TITLES = {
    identidade: 'Identidade',
    atributos: 'Atributos',
    pericias: 'Perícias',
    magias: 'Magias',
    ataques: 'Ataques',
    caracteristicas: 'Características',
    inventario: 'Inventário',
    anotacoes: 'Anotações'
  };

  function buildTab(state, tabKey) {
    var builder = BUILDERS[tabKey];
    if (!builder) throw new Error('Aba desconhecida para o PDF: ' + tabKey);
    var blocks = builder(state);
    return blocks;
  }

  function buildFull(state) {
    var blocks = [];
    Object.keys(BUILDERS).forEach(function (tabKey, index) {
      var tabBlocks = BUILDERS[tabKey](state);
      if (tabBlocks.length > 0) {
        tabBlocks[0].newPage = index > 0;
        blocks = blocks.concat(tabBlocks);
      }
    });
    return blocks;
  }

  pdf.sections = {
    TAB_KEYS: Object.keys(BUILDERS),
    TAB_TITLES: TAB_TITLES,
    buildTab: buildTab,
    buildFull: buildFull,
    identityLine: identityLine
  };
})(typeof window !== 'undefined' ? window : globalThis);

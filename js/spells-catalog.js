/*
 * Catálogo local de magias do SRD 5.2 (D&D 2024). Consulta o snapshot em js/data/magias-srd-2024.js.
 * Funções puras: não tocam no DOM nem no estado.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});
  var SPELLS = Array.isArray(Ficha.SRD_SPELLS) ? Ficha.SRD_SPELLS : [];
  var META = Ficha.SRD_SPELLS_META || null;

  function normalize(text) {
    return String(text === null || text === undefined ? '' : text)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function formatLevel(level) {
    return Number(level) === 0 ? 'Truque' : ordinal(Number(level)) + ' círculo';
  }

  function ordinal(number) {
    return number + 'º';
  }

  function byName(name) {
    var target = normalize(name);
    if (!target) return null;
    for (var index = 0; index < SPELLS.length; index += 1) {
      if (normalize(SPELLS[index].name) === target) return SPELLS[index];
    }
    return null;
  }

  function byLevel(level) {
    var wanted = Number(level);
    return SPELLS.filter(function (spell) {
      return spell.level === wanted;
    });
  }

  // Busca por nome (padrão) ou descrição; filtros opcionais por nível, escola e classe.
  function search(term, filters) {
    var options = filters || {};
    var target = normalize(term);
    return SPELLS.filter(function (spell) {
      if (options.level !== undefined && options.level !== null && spell.level !== Number(options.level)) return false;
      if (options.school && normalize(spell.school) !== normalize(options.school)) return false;
      if (options.className && !(spell.classes || []).some(function (name) { return normalize(name) === normalize(options.className); })) return false;
      if (!target) return true;
      if (normalize(spell.name).indexOf(target) !== -1) return true;
      return options.includeDescription === true && normalize(spell.desc).indexOf(target) !== -1;
    });
  }

  function components(spell) {
    var parts = [];
    if (spell.verbal) parts.push('V');
    if (spell.somatic) parts.push('S');
    if (spell.material) {
      var material = 'M';
      if (spell.materialSpecified) {
        material += ' (' + spell.materialSpecified + (spell.materialCost ? '; ' + spell.materialCost : '') + (spell.materialConsumed ? '; consumido' : '') + ')';
      }
      parts.push(material);
    }
    return parts.join(', ');
  }

  // Aproximações de D&D: 5 pés = 1,5 m (1 pé = 0,3 m) e 1 milha = 1,5 km.
  function formatNumber(value) {
    var rounded = Math.round(value * 10) / 10;
    return String(rounded).replace('.', ',');
  }

  function metricFor(quantity, unit) {
    var number = Number(String(quantity).replace(',', '.'));
    if (!isFinite(number)) return '';
    var normalized = String(unit || '').toLowerCase();
    if (normalized === 'mile' || normalized === 'miles') {
      return formatNumber(Math.round(number * 15) / 10) + ' km';
    }
    return formatNumber(Math.round(number * 3) / 10) + ' m';
  }

  // Anexa a conversão após cada distância em pés/milhas; "30 feet)" vira "30 feet / 9 m)".
  function annotateDistances(text) {
    return String(text === null || text === undefined ? '' : text).replace(
      /(\d+(?:[.,]\d+)?)([\s-])(feet|foot|miles?)\b/gi,
      function (match, quantity, separator, unit, offset, whole) {
        var metric = metricFor(quantity, unit);
        if (!metric) return match;
        var rest = whole.slice(offset + match.length);
        return rest.charAt(0) === ')' ? match + ' / ' + metric : match + ' (' + metric + ')';
      }
    );
  }

  function metricRange(rangeText) {
    return annotateDistances(rangeText);
  }

  function metricArea(spell) {
    if (!spell || !spell.shapeType || spell.shapeSize === null || spell.shapeSize === undefined) return '';
    var shape = spell.shapeType.charAt(0).toUpperCase() + spell.shapeType.slice(1);
    var unit = spell.shapeSizeUnit || 'feet';
    return shape + ' · ' + spell.shapeSize + ' ' + unit + ' (' + metricFor(spell.shapeSize, unit) + ')';
  }

  function optionLabel(spell) {
    var details = [formatLevel(spell.level)];
    if (spell.school) details.push(spell.school);
    if (spell.classes && spell.classes.length) details.push(spell.classes.join(', '));
    return spell.name + ' — ' + details.join(' · ');
  }

  Ficha.spellsCatalog = {
    meta: META,
    all: function () { return SPELLS.slice(); },
    count: function () { return SPELLS.length; },
    normalize: normalize,
    byName: byName,
    byLevel: byLevel,
    search: search,
    components: components,
    formatLevel: formatLevel,
    metricRange: metricRange,
    metricArea: metricArea,
    annotateDistances: annotateDistances,
    optionLabel: optionLabel
  };
})(typeof window !== 'undefined' ? window : globalThis);

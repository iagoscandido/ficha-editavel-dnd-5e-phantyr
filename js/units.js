/*
 * Conversões de distância do SRD para exibição em metros/quilômetros.
 * Aproximações de D&D: 5 pés = 1,5 m (1 pé = 0,3 m) e 1 milha = 1,5 km.
 * Funções puras: não tocam no DOM nem no estado.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});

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

  function metricRangePair(range, longRange, unit) {
    var shortValue = Number(range);
    var longValue = Number(longRange);
    var label = unit || 'feet';
    if (!isFinite(shortValue) || shortValue <= 0) return '';
    var metricShort = metricFor(shortValue, label);
    if (isFinite(longValue) && longValue > 0 && longValue !== shortValue) {
      var metricLong = metricFor(longValue, label);
      var shortParts = metricShort.split(' ');
      var longParts = metricLong.split(' ');
      if (shortParts[1] === longParts[1]) {
        return shortValue + '/' + longValue + ' ' + label + ' (' + shortParts[0] + '/' + longParts[0] + ' ' + shortParts[1] + ')';
      }
      return shortValue + '/' + longValue + ' ' + label + ' (' + metricShort + '/' + metricLong + ')';
    }
    return shortValue + ' ' + label + ' (' + metricShort + ')';
  }

  function metricArea(shapeType, shapeSize, shapeSizeUnit) {
    if (!shapeType || shapeSize === null || shapeSize === undefined) return '';
    var shape = shapeType.charAt(0).toUpperCase() + shapeType.slice(1);
    var unit = shapeSizeUnit || 'feet';
    return shape + ' · ' + shapeSize + ' ' + unit + ' (' + metricFor(shapeSize, unit) + ')';
  }

  Ficha.units = {
    formatNumber: formatNumber,
    metricFor: metricFor,
    annotateDistances: annotateDistances,
    metricRange: metricRange,
    metricRangePair: metricRangePair,
    metricArea: metricArea
  };
})(typeof window !== 'undefined' ? window : globalThis);

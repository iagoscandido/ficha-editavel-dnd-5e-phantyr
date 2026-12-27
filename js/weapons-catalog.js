/*
 * Catálogo local de armas do SRD 5.2 (D&D 2024). Consulta o snapshot em js/data/armas-srd-2024.js.
 * Funções puras: não tocam no DOM nem no estado.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});
  var WEAPONS = Array.isArray(Ficha.SRD_WEAPONS) ? Ficha.SRD_WEAPONS : [];
  var META = Ficha.SRD_WEAPONS_META || null;

  function normalize(text) {
    return String(text === null || text === undefined ? '' : text)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function byName(name) {
    var target = normalize(name);
    if (!target) return null;
    for (var index = 0; index < WEAPONS.length; index += 1) {
      if (normalize(WEAPONS[index].name) === target) return WEAPONS[index];
    }
    return null;
  }

  function search(term) {
    var target = normalize(term);
    if (!target) return WEAPONS.slice();
    return WEAPONS.filter(function (weapon) {
      return normalize(weapon.name).indexOf(target) !== -1;
    });
  }

  function isMastery(property) {
    return normalize(property.type) === 'mastery';
  }

  function propertyLabel(property) {
    return property.detail ? property.name + ' (' + property.detail + ')' : property.name;
  }

  function attackDefaults(weapon) {
    var properties = weapon.properties || [];
    return {
      nome: weapon.name,
      dano: weapon.damageDice || '',
      tipo: weapon.damageType || '',
      propriedades: properties.filter(function (property) {
        return !isMastery(property);
      }).map(propertyLabel).join(', '),
      maestria: properties.filter(isMastery).map(function (property) {
        return property.name;
      }).join(', ')
    };
  }

  function weaponClass(weapon) {
    if (weapon.isImprovised) return 'Improvised';
    return weapon.isSimple ? 'Simple' : 'Martial';
  }

  function rangeText(weapon) {
    if (!Ficha.units) return '';
    return Ficha.units.metricRangePair(weapon.range, weapon.longRange, weapon.distanceUnit);
  }

  function summary(weapon) {
    var parts = [weaponClass(weapon), (weapon.damageDice + ' ' + weapon.damageType).trim()];
    var mastery = (weapon.properties || []).filter(isMastery).map(function (property) { return property.name; }).join(', ');
    if (mastery) parts.push(mastery);
    return parts.join(' · ');
  }

  function optionLabel(weapon) {
    return weapon.name + ' — ' + summary(weapon);
  }

  Ficha.weaponsCatalog = {
    meta: META,
    all: function () { return WEAPONS.slice(); },
    count: function () { return WEAPONS.length; },
    normalize: normalize,
    byName: byName,
    search: search,
    isMastery: isMastery,
    propertyLabel: propertyLabel,
    attackDefaults: attackDefaults,
    weaponClass: weaponClass,
    rangeText: rangeText,
    summary: summary,
    optionLabel: optionLabel
  };
})(typeof window !== 'undefined' ? window : globalThis);

/*
 * Catálogo local de itens do SRD 5.2 (D&D 2024): itens comuns e itens mágicos.
 * Consulta os snapshots em js/data/itens-srd-2024.js e js/data/itens-magicos-srd-2024.js.
 * Funções puras: não tocam no DOM nem no estado.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});
  var ITEMS = Array.isArray(Ficha.SRD_ITEMS) ? Ficha.SRD_ITEMS : [];
  var MAGIC_ITEMS = Array.isArray(Ficha.SRD_MAGIC_ITEMS) ? Ficha.SRD_MAGIC_ITEMS : [];
  var ALL = ITEMS.concat(MAGIC_ITEMS).sort(function (a, b) {
    return a.name.localeCompare(b.name, 'en');
  });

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
    for (var index = 0; index < ALL.length; index += 1) {
      if (normalize(ALL[index].name) === target) return ALL[index];
    }
    return null;
  }

  function search(term) {
    var target = normalize(term);
    if (!target) return ALL.slice();
    return ALL.filter(function (item) {
      return normalize(item.name).indexOf(target) !== -1;
    });
  }

  function formatNumber(value) {
    if (Ficha.units && Ficha.units.formatNumber) return Ficha.units.formatNumber(value);
    var rounded = Math.round(Number(value) * 10) / 10;
    return String(rounded).replace('.', ',');
  }

  // Custo em po; frações viram sp (décimos) ou pc (centésimos).
  function costText(item) {
    var gp = item && item.costGp !== null && item.costGp !== undefined ? Number(item.costGp) : 0;
    if (!isFinite(gp) || gp <= 0) return '';
    if (gp >= 1) return formatNumber(gp) + ' gp';
    if (gp >= 0.1) return formatNumber(gp * 10) + ' sp';
    return Math.round(gp * 100) + ' pc';
  }

  function weightText(item) {
    var weight = item && item.weight !== null && item.weight !== undefined ? Number(item.weight) : 0;
    if (!isFinite(weight) || weight <= 0) return '';
    return formatNumber(weight) + ' ' + (item.weightUnit || 'lb');
  }

  function attunementText(item) {
    if (!item || !item.requiresAttunement) return '';
    return item.attunementDetail ? 'Sim — ' + item.attunementDetail : 'Sim';
  }

  function summary(item) {
    var parts = [];
    if (item.category) parts.push(item.category);
    if (item.rarity) parts.push(item.rarity);
    if (item.requiresAttunement) parts.push('requer sintonização');
    var cost = costText(item);
    if (cost) parts.push(cost);
    return parts.join(' · ');
  }

  function notes(item) {
    return summary(item);
  }

  function optionLabel(item) {
    var text = summary(item);
    return text ? item.name + ' — ' + text : item.name;
  }

  function capitalize(text) {
    var value = String(text || '');
    return value ? value.charAt(0).toUpperCase() + value.slice(1) : '';
  }

  function facts(item) {
    var list = [];
    if (item.category) list.push(['Categoria', item.category]);
    if (item.rarity) list.push(['Raridade', item.rarity]);
    if (item.kind === 'magic') list.push(['Sintonização', attunementText(item) || 'Não']);
    var cost = costText(item);
    if (cost) list.push(['Custo', cost]);
    var weight = weightText(item);
    if (weight) list.push(['Peso', weight]);

    if (item.weapon) {
      var damage = [item.weapon.damageDice, item.weapon.damageType].filter(Boolean).join(' ');
      if (damage) list.push(['Dano', damage]);
      var properties = (item.weapon.properties || []).map(function (property) { return property.label || property.name; }).filter(Boolean);
      if (properties.length) list.push(['Propriedades', properties.join(', ')]);
    }

    if (item.armor) {
      if (item.armor.category) list.push(['Tipo de armadura', capitalize(item.armor.category)]);
      if (item.armor.acDisplay) list.push(['CA', item.armor.acDisplay]);
      if (item.armor.strengthRequired) list.push(['Força exigida', String(item.armor.strengthRequired)]);
      if (item.armor.stealthDisadvantage) list.push(['Furtividade', 'desvantagem']);
    }

    return list;
  }

  Ficha.itemsCatalog = {
    meta: {
      items: Ficha.SRD_ITEMS_META || null,
      magicItems: Ficha.SRD_MAGIC_ITEMS_META || null
    },
    all: function () { return ALL.slice(); },
    count: function () { return ALL.length; },
    normalize: normalize,
    byName: byName,
    search: search,
    costText: costText,
    weightText: weightText,
    attunementText: attunementText,
    summary: summary,
    notes: notes,
    optionLabel: optionLabel,
    facts: facts
  };
})(typeof window !== 'undefined' ? window : globalThis);

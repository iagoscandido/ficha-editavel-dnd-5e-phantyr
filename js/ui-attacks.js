/*
 * Linhas de ataque, datalist e painel de detalhes de armas.
 */
import { weaponsCatalog } from './weapons-catalog.js';
import { query, escapeHtml } from './dom.js';
import { fieldCell, textCell, removeButton } from './ui-cells.js';

function renderAttackRow(attack, index) {
  var position = index + 1;
  var nameInput = textCell('attacks', index, 'nome', attack.nome, 'Nome do ataque ' + position, '', 'list="weapon-options"');
  return (
    '<div class="attack-entry" data-attack-entry="' + index + '">' +
      '<div class="dynamic-row dynamic-row--attack">' +
        fieldCell('Ataque', nameInput) +
        fieldCell('Bônus', textCell('attacks', index, 'bonus', attack.bonus, 'Bônus de ataque ' + position, 'input--number')) +
        fieldCell('Dano', textCell('attacks', index, 'dano', attack.dano, 'Dano ' + position)) +
        fieldCell('Tipo', textCell('attacks', index, 'tipo', attack.tipo, 'Tipo de dano ' + position)) +
        fieldCell('Propriedades', textCell('attacks', index, 'propriedades', attack.propriedades, 'Propriedades ' + position)) +
        fieldCell('Maestria', textCell('attacks', index, 'maestria', attack.maestria, 'Maestria ' + position)) +
        removeButton('attacks', index, 'ataque ' + position) +
      '</div>' +
      '<div class="weapon-detail" data-weapon-detail hidden></div>' +
    '</div>'
  );
}

function weaponDatalist() {
  var catalog = weaponsCatalog;
  var options = catalog ? catalog.all().map(function (weapon) {
    return '<option value="' + escapeHtml(weapon.name) + '" label="' + escapeHtml(catalog.optionLabel(weapon)) + '"></option>';
  }).join('') : '';
  return '<datalist id="weapon-options" data-weapon-options="true">' + options + '</datalist>';
}

function renderWeaponDetail(index, name) {
  var catalog = weaponsCatalog;
  var entry = query('[data-attack-entry="' + index + '"]');
  if (!entry) return;
  var panel = query('[data-weapon-detail]', entry);
  if (!panel) return;
  var weapon = catalog ? catalog.byName(name) : null;
  if (!weapon) {
    panel.hidden = true;
    panel.innerHTML = '';
    return;
  }

  var defaults = catalog.attackDefaults(weapon);
  var facts = [];
  if (weapon.damageDice || weapon.damageType) facts.push(['Dano', [weapon.damageDice, weapon.damageType].filter(Boolean).join(' ')]);
  var range = catalog.rangeText(weapon);
  if (range) facts.push(['Alcance', range]);
  if (defaults.propriedades) facts.push(['Propriedades', defaults.propriedades]);
  if (defaults.maestria) facts.push(['Maestria', defaults.maestria]);
  facts.push(['Classe', catalog.weaponClass(weapon)]);

  var factsHtml = facts.map(function (fact) {
    return '<div class="spell-detail__fact"><dt>' + escapeHtml(fact[0]) + '</dt><dd>' + escapeHtml(fact[1]) + '</dd></div>';
  }).join('');

  var propertiesHtml = (weapon.properties || []).map(function (property) {
    var title = catalog.propertyLabel(property) + (catalog.isMastery(property) ? ' — Maestria' : '');
    return '<li class="weapon-detail__prop"><span class="weapon-detail__prop-name">' + escapeHtml(title) + '</span>' +
      (property.desc ? ' ' + escapeHtml(property.desc) : '') + '</li>';
  }).join('');

  panel.innerHTML =
    '<p class="spell-detail__meta">' + escapeHtml(catalog.summary(weapon)) + '</p>' +
    '<dl class="spell-detail__facts">' + factsHtml + '</dl>' +
    (propertiesHtml ? '<ul class="weapon-detail__props">' + propertiesHtml + '</ul>' : '') +
    '<p class="spell-detail__source">Texto original do SRD 2024, em inglês. Distâncias em metros pela aproximação de D&D: 5 pés = 1,5 m e 1 milha = 1,5 km.</p>';
  panel.hidden = false;
}

function syncAttackFields(index, attack) {
  ['nome', 'dano', 'tipo', 'propriedades', 'maestria'].forEach(function (field) {
    var input = query('input[data-list="attacks"][data-index="' + index + '"][data-field="' + field + '"]');
    if (input) input.value = attack[field] === null || attack[field] === undefined ? '' : attack[field];
  });
}

export {
  renderAttackRow,
  weaponDatalist,
  renderWeaponDetail,
  syncAttackFields
};

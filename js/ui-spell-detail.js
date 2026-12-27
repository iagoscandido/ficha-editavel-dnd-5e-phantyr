/*
 * Painel de detalhes de uma magia escolhida (aba Magias).
 */
import { spellsCatalog } from './spells-catalog.js';
import { query, escapeHtml } from './dom.js';

function renderSpellDetail(listName, index, value) {
  var catalog = spellsCatalog;
  var entry = query('[data-spell-entry="' + listName + '-' + index + '"]');
  if (!entry) return;
  var panel = query('[data-spell-detail]', entry);
  if (!panel) return;
  var spell = catalog ? catalog.byName(value) : null;
  if (!spell) {
    panel.hidden = true;
    panel.innerHTML = '';
    return;
  }

  var meta = [catalog.formatLevel(spell.level), spell.school].concat(spell.classes || []).filter(Boolean);
  var facts = [];
  if (spell.castingTime) facts.push(['Tempo de conjuração', spell.castingTime]);
  if (spell.rangeText) facts.push(['Alcance', catalog.metricRange(spell.rangeText)]);
  var area = catalog.metricArea(spell);
  if (area) facts.push(['Área', area]);
  if (spell.duration) facts.push(['Duração', spell.duration + (spell.concentration ? ' (concentração)' : '') + (spell.ritual ? ' · ritual' : '')]);
  var components = catalog.components(spell);
  if (components) facts.push(['Componentes', components]);
  var effect = [];
  if (spell.attackRoll) effect.push('ataque');
  if (spell.savingThrow) effect.push('salvaguarda de ' + spell.savingThrow);
  if (spell.damageRoll) effect.push(spell.damageRoll + (spell.damageTypes && spell.damageTypes.length ? ' (' + spell.damageTypes.join(', ') + ')' : ''));
  if (effect.length) facts.push(['Efeito', effect.join(' · ')]);

  var factsHtml = facts.map(function (fact) {
    return '<div class="spell-detail__fact"><dt>' + escapeHtml(fact[0]) + '</dt><dd>' + escapeHtml(fact[1]) + '</dd></div>';
  }).join('');

  panel.innerHTML =
    '<p class="spell-detail__meta">' + escapeHtml(meta.join(' · ')) + '</p>' +
    '<dl class="spell-detail__facts">' + factsHtml + '</dl>' +
    '<p class="spell-detail__desc">' + escapeHtml(spell.desc) + '</p>' +
    (spell.higherLevel ? '<p class="spell-detail__higher"><strong>Em círculos superiores:</strong> ' + escapeHtml(catalog.annotateDistances(spell.higherLevel)) + '</p>' : '') +
    '<p class="spell-detail__source">Texto original do SRD 2024, em inglês. Distâncias em metros pela aproximação de D&D: 5 pés = 1,5 m e 1 milha = 1,5 km.</p>';
  panel.hidden = false;
}

export {
  renderSpellDetail
};

/*
 * Círculos de magia: linhas, datalist por círculo e painel de detalhes.
 */
import { calc } from './calc.js';
import { spellsCatalog } from './spells-catalog.js';
import { query, escapeHtml } from './dom.js';
import { ordinal } from './format.js';
import { renderSpellDetail } from './ui-spell-detail.js';

var CIRCLES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function spellLine(listName, index, value) {
  return (
    '<div class="spell-entry" data-spell-entry="' + listName + '-' + index + '">' +
      '<div class="dynamic-row dynamic-row--spell">' +
        '<span class="row-index">' + (index + 1) + '.</span>' +
        '<input class="input input--small input--plain" type="text" data-list="' + listName + '" data-index="' + index + '"' +
        ' list="spell-options-' + listName + '" value="' + escapeHtml(value) + '" aria-label="Magia ' + (index + 1) + '" autocomplete="off">' +
        '<button type="button" class="btn btn--small btn--ghost row-remove" data-remove-list="' + listName + '" data-index="' + index + '" aria-label="Remover magia ' + (index + 1) + '">✕</button>' +
      '</div>' +
      '<div class="spell-detail" data-spell-detail hidden></div>' +
    '</div>'
  );
}

function spellDatalist(listName) {
  var catalog = spellsCatalog;
  var level = listName === 'truques' ? 0 : calc.toNumber(listName.split('-')[1], 0);
  var spells = catalog ? catalog.byLevel(level) : [];
  var options = spells.map(function (spell) {
    return '<option value="' + escapeHtml(spell.name) + '" label="' + escapeHtml(catalog.optionLabel(spell)) + '"></option>';
  }).join('');
  return '<datalist id="spell-options-' + listName + '" data-spell-options="' + listName + '">' + options + '</datalist>';
}


function renderSpellLines(state, listName) {
  var lines = listName === 'truques' ? state.spells.truques : state.spells.circulos[listName.split('-')[1]].lista;
  var container = query('[data-spell-lines="' + listName + '"]');
  if (!container) return;
  container.innerHTML = (lines || []).map(function (value, index) {
    return spellLine(listName, index, value);
  }).join('');
  var oldList = query('[data-spell-options="' + listName + '"]');
  if (oldList) oldList.parentNode.removeChild(oldList);
  container.insertAdjacentHTML('afterend', spellDatalist(listName));
  (lines || []).forEach(function (value, index) {
    renderSpellDetail(listName, index, value);
  });
}

function renderSpellCircles() {
  query('#spell-circles').innerHTML = CIRCLES.map(function (circle) {
    return (
      '<div class="circle-card">' +
        '<div class="circle-card__head">' +
          '<h3 class="circle-card__title">' + ordinal(circle) + ' Círculo</h3>' +
          '<div class="circle-card__slots">' +
            '<label>Gastos <input class="input" type="number" min="0" data-circle-used="' + circle + '" aria-label="Espaços gastos de ' + ordinal(circle) + ' círculo"></label>' +
            '<span>/</span>' +
            '<label>Máx. <input class="input" type="number" min="0" data-circle-max="' + circle + '" aria-label="Espaços máximos de ' + ordinal(circle) + ' círculo"></label>' +
          '</div>' +
        '</div>' +
        '<div class="circle-card__body">' +
          '<div class="dynamic-list" data-spell-lines="circle-' + circle + '"></div>' +
          '<div class="list-actions"><button type="button" class="btn btn--small" data-add-spell="circle-' + circle + '">+ Adicionar magia</button></div>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

export {
  CIRCLES,
  renderSpellLines,
  renderSpellCircles
};

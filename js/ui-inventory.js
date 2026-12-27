/*
 * Linhas de inventário, datalist e painel de detalhes de itens.
 */
import { itemsCatalog } from './items-catalog.js';
import { query, escapeHtml } from './dom.js';
import { fieldCell, textCell, numberCell, removeButton } from './ui-cells.js';

function itemDatalist() {
  var catalog = itemsCatalog;
  var options = catalog ? catalog.all().map(function (item) {
    return '<option value="' + escapeHtml(item.name) + '" label="' + escapeHtml(catalog.optionLabel(item)) + '"></option>';
  }).join('') : '';
  return '<datalist id="item-options" data-item-options="true">' + options + '</datalist>';
}

function renderItemDetail(index, name) {
  var catalog = itemsCatalog;
  var entry = query('[data-item-entry="' + index + '"]');
  if (!entry) return;
  var panel = query('[data-item-detail]', entry);
  if (!panel) return;
  var item = catalog ? catalog.byName(name) : null;
  if (!item) {
    panel.hidden = true;
    panel.innerHTML = '';
    return;
  }

  var factsHtml = catalog.facts(item).map(function (fact) {
    return '<div class="spell-detail__fact"><dt>' + escapeHtml(fact[0]) + '</dt><dd>' + escapeHtml(fact[1]) + '</dd></div>';
  }).join('');
  var summary = catalog.summary(item);

  panel.innerHTML =
    (summary ? '<p class="spell-detail__meta">' + escapeHtml(summary) + '</p>' : '') +
    (factsHtml ? '<dl class="spell-detail__facts">' + factsHtml + '</dl>' : '') +
    (item.desc ? '<p class="spell-detail__desc">' + escapeHtml(item.desc) + '</p>' : '') +
    '<p class="spell-detail__source">Texto original do SRD 2024, em inglês.</p>';
  panel.hidden = false;
}

function syncItemFields(index, item) {
  ['nome', 'peso', 'notas'].forEach(function (field) {
    var input = query('[data-list="inventory"][data-index="' + index + '"][data-field="' + field + '"]');
    if (input) input.value = item[field] === null || item[field] === undefined ? '' : item[field];
  });
}

function renderInventoryRow(item, index) {
  var position = index + 1;
  var nameInput = textCell('inventory', index, 'nome', item.nome, 'Nome do item ' + position, '', 'list="item-options"');
  return (
    '<div class="item-entry" data-item-entry="' + index + '">' +
      '<div class="dynamic-row dynamic-row--inventory">' +
        fieldCell('Item', nameInput) +
        fieldCell('Qtd.', numberCell('inventory', index, 'qtd', item.qtd, 'Quantidade do item ' + position, { min: 0, step: 1, plain: true })) +
        fieldCell('Peso (lb)', numberCell('inventory', index, 'peso', item.peso, 'Peso unitário do item ' + position, { min: 0, step: 'any', plain: true })) +
        fieldCell('Notas', textCell('inventory', index, 'notas', item.notas, 'Notas do item ' + position)) +
        removeButton('inventory', index, 'item ' + position) +
      '</div>' +
      '<div class="item-detail" data-item-detail hidden></div>' +
    '</div>'
  );
}

export {
  renderInventoryRow,
  itemDatalist,
  renderItemDetail,
  syncItemFields
};

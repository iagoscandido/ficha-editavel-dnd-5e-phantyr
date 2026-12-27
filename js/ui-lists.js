/*
 * Listas dinâmicas (ataques, características e inventário).
 */
import { query, escapeHtml } from './dom.js';
import { fieldCell, textCell, removeButton } from './ui-cells.js';
import { renderAttackRow, weaponDatalist, renderWeaponDetail } from './ui-attacks.js';
import { renderInventoryRow, itemDatalist, renderItemDetail } from './ui-inventory.js';

function renderFeatureRow(feature, index) {
  var position = index + 1;
  return (
    '<div class="dynamic-row dynamic-row--feature">' +
      fieldCell('Nome', textCell('features', index, 'nome', feature.nome, 'Nome da característica ' + position)) +
      fieldCell('Origem', textCell('features', index, 'origem', feature.origem, 'Origem da característica ' + position)) +
      fieldCell('Descrição', '<textarea class="textarea" rows="2" data-list="features" data-index="' + index + '" data-field="descricao" aria-label="Descrição da característica ' + position + '">' + escapeHtml(feature.descricao) + '</textarea>') +
      removeButton('features', index, 'característica ' + position) +
    '</div>'
  );
}

function renderList(state, listName) {
  var config = {
    attacks: { container: '#attacks-list', render: renderAttackRow, empty: 'Nenhum ataque cadastrado. Use “Adicionar ataque”.' },
    features: { container: '#features-list', render: renderFeatureRow, empty: 'Nenhuma característica ou talento cadastrado.' },
    inventory: { container: '#inventory-list', render: renderInventoryRow, empty: 'Inventário vazio. Use “Adicionar item”.' }
  }[listName];

  var container = query(config.container);
  var catalogs = {
    attacks: { attribute: '[data-weapon-options]', datalist: weaponDatalist, detail: renderWeaponDetail },
    inventory: { attribute: '[data-item-options]', datalist: itemDatalist, detail: renderItemDetail }
  };
  var catalog = catalogs[listName];
  if (catalog) {
    var oldDatalist = query(catalog.attribute);
    if (oldDatalist) oldDatalist.parentNode.removeChild(oldDatalist);
  }
  var items = state[listName] || [];
  if (items.length === 0) {
    container.innerHTML = '<p class="empty-state">' + config.empty + '</p>';
    return;
  }
  container.innerHTML = items.map(config.render).join('');
  if (catalog) {
    container.insertAdjacentHTML('afterend', catalog.datalist());
    items.forEach(function (row, index) {
      catalog.detail(index, row.nome);
    });
  }
}

export {
  renderFeatureRow,
  renderList
};

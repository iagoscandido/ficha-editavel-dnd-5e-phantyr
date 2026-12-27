/*
 * Fachada da camada de DOM: junta os módulos de renderização (selects, listas,
 * magias, derivados, abas) e expõe a API usada pelo app.js. O preenchimento do
 * formulário (fillForm) vive aqui por orquestrar todos os renderizadores.
 */
import { queryAll, getPath, setPath } from './dom.js';
import { populateSelects, renderSkills, renderSubclass } from './ui-identity.js';
import { renderWeaponDetail, syncAttackFields } from './ui-attacks.js';
import { renderItemDetail, syncItemFields } from './ui-inventory.js';
import { renderList } from './ui-lists.js';
import { CIRCLES, renderSpellCircles, renderSpellLines } from './ui-spells.js';
import { renderSpellDetail } from './ui-spell-detail.js';
import { refreshDerived, syncDeathSaves, syncSkills, syncSpellSlots } from './ui-sync.js';
import { TAB_KEYS, activateTab, getActiveTab, initTabs, setSaveStatus, showToast } from './ui-tabs.js';

function fillForm(state) {
  queryAll('[data-path]').forEach(function (element) {
    var value = getPath(state, element.dataset.path);
    if (element.type === 'checkbox') {
      element.checked = Boolean(value);
    } else {
      element.value = value === null || value === undefined ? '' : value;
    }
  });

  renderSubclass(state);
  renderSkills();
  syncSkills(state);
  renderList(state, 'attacks');
  renderList(state, 'features');
  renderList(state, 'inventory');
  renderSpellCircles();
  renderSpellLines(state, 'truques');
  CIRCLES.forEach(function (circle) {
    renderSpellLines(state, 'circle-' + circle);
  });
  syncSpellSlots(state);
  syncDeathSaves(state);
  refreshDerived(state);
}

export const ui = {
  TAB_KEYS: TAB_KEYS,
  CIRCLES: CIRCLES,
  populateSelects: populateSelects,
  renderSubclass: renderSubclass,
  renderSkills: renderSkills,
  renderList: renderList,
  renderWeaponDetail: renderWeaponDetail,
  syncAttackFields: syncAttackFields,
  renderItemDetail: renderItemDetail,
  syncItemFields: syncItemFields,
  renderSpellLines: renderSpellLines,
  renderSpellDetail: renderSpellDetail,
  renderSpellCircles: renderSpellCircles,
  fillForm: fillForm,
  refreshDerived: refreshDerived,
  getPath: getPath,
  setPath: setPath,
  activateTab: activateTab,
  getActiveTab: getActiveTab,
  initTabs: initTabs,
  showToast: showToast,
  setSaveStatus: setSaveStatus
};

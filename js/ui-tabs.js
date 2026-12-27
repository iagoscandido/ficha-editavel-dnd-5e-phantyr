/*
 * Abas, toast e status de salvamento.
 */
import { query, queryAll } from './dom.js';

var TAB_KEYS = ['identidade', 'atributos', 'pericias', 'magias', 'ataques', 'caracteristicas', 'inventario', 'anotacoes'];
var toastTimer = null;

function activateTab(tabKey) {
  TAB_KEYS.forEach(function (key) {
    var tab = query('#tab-' + key);
    var panel = query('#panel-' + key);
    var isActive = key === tabKey;
    tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
    tab.tabIndex = isActive ? 0 : -1;
    panel.hidden = !isActive;
  });
}

function getActiveTab() {
  var selected = query('.tab[aria-selected="true"]');
  return selected ? selected.id.replace('tab-', '') : TAB_KEYS[0];
}

function initTabs() {
  var tabs = queryAll('.tab');
  tabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () {
      activateTab(tab.id.replace('tab-', ''));
    });
    tab.addEventListener('keydown', function (event) {
      var nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') nextIndex = 0;
      if (event.key === 'End') nextIndex = tabs.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      tabs[nextIndex].focus();
      activateTab(tabs[nextIndex].id.replace('tab-', ''));
    });
  });
}

function showToast(message, kind) {
  var toast = query('#toast');
  toast.textContent = message;
  toast.dataset.kind = kind || 'info';
  toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.hidden = true;
  }, 3600);
}

function setSaveStatus(text, status) {
  var element = query('#save-status');
  element.textContent = text;
  element.dataset.state = status;
}

export {
  TAB_KEYS,
  activateTab,
  getActiveTab,
  initTabs,
  showToast,
  setSaveStatus
};

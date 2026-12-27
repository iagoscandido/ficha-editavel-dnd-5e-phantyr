/*
 * Helpers de DOM e de caminho no estado, compartilhados pela camada de UI.
 * Funções puras de seleção/escrita; não gravam estado.
 */

function query(selector, scope) {
  return (scope || document).querySelector(selector);
}

function queryAll(selector, scope) {
  return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
}

function escapeHtml(value) {
  return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (character) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
  });
}

function getPath(object, path) {
  return path.split('.').reduce(function (current, key) {
    return current === null || current === undefined ? undefined : current[key];
  }, object);
}

function setPath(object, path, value) {
  var keys = path.split('.');
  var last = keys.pop();
  var target = keys.reduce(function (current, key) {
    return current[key];
  }, object);
  target[last] = value;
}

function setText(element, text) {
  if (element.textContent === text) return;
  element.textContent = text;
}

function setControlValue(element, value) {
  if (!element) return;
  if (document.activeElement === element) return;
  var next = value === null || value === undefined ? '' : String(value);
  if (element.value !== next) element.value = next;
}

export {
  query,
  queryAll,
  escapeHtml,
  getPath,
  setPath,
  setText,
  setControlValue
};

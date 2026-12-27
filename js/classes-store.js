/*
 * Catálogo de classes em uso pela aplicação.
 * O app carrega o catálogo (fetch do manifesto) e o injeta aqui antes de desenhar a
 * interface; cálculo, UI e PDF só consultam. Antes do load o catálogo fica vazio.
 */
import { createCatalog } from './classes-catalog.js';

var current = createCatalog([]);

export function setCatalog(catalog) {
  current = catalog || createCatalog([]);
  return current;
}

export function getCatalog() {
  return current;
}

export const classes = {
  CUSTOM_VALUE: current.CUSTOM_VALUE,
  get meta() { return current.meta; },
  get errors() { return current.errors; },
  all: function () { return current.all(); },
  classes: function () { return current.classes(); },
  byKey: function (key) { return current.byKey(key); },
  hasClass: function (key) { return current.hasClass(key); },
  forClass: function (classKey) { return current.forClass(classKey); },
  hasSubclass: function (classKey, name) { return current.hasSubclass(classKey, name); },
  normalize: function (text) { return current.normalize(text); }
};

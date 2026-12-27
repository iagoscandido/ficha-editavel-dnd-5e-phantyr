/*
 * Consulta pura das subclasses do PHB 2024 organizadas por classe da ficha.
 * Lê o mapa de js/data/subclasses-phb-2024.js; não toca no DOM nem no estado.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});
  var BY_CLASS = Ficha.SUBCLASSES_PHB_2024 || {};

  function normalize(text) {
    return String(text === null || text === undefined ? '' : text)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function forClass(classKey) {
    var list = BY_CLASS[classKey];
    return Array.isArray(list) ? list.slice() : [];
  }

  function has(classKey, name) {
    var target = normalize(name);
    if (!target) return false;
    return forClass(classKey).some(function (subclass) {
      return normalize(subclass) === target;
    });
  }

  function classes() {
    return Object.keys(BY_CLASS);
  }

  Ficha.subclasses = {
    meta: Ficha.SUBCLASSES_PHB_2024_META || null,
    CUSTOM_VALUE: '__outra__',
    normalize: normalize,
    forClass: forClass,
    has: has,
    classes: classes
  };
})(typeof window !== 'undefined' ? window : globalThis);

/*
 * Validação e montagem do catálogo de classes a partir de pacotes JSON.
 * Funções puras: o fetch mora em js/classes-loader.js.
 * Entradas inválidas são descartadas com erro descritivo em `errors`; em chave
 * duplicada vence a primeira entrada.
 */
import { validateClassEntry, isSlug } from './classes-contract.js';

function validatePackMeta(pack, errors) {
  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) {
    errors.push('pacote não é um objeto');
    return false;
  }
  if (!isSlug(pack.id)) errors.push('id do pacote "' + String(pack.id) + '" não é um slug minúsculo');
  if (!pack.meta || typeof pack.meta !== 'object') errors.push('pacote ' + String(pack.id) + ': meta ausente');
  if (!Array.isArray(pack.classes)) errors.push('pacote ' + String(pack.id) + ': classes não é uma lista');
  return true;
}

// Valida um pacote: devolve as classes válidas e a lista de problemas encontrados.
export function validateClassPack(pack) {
  var errors = [];
  var classes = [];
  if (!validatePackMeta(pack, errors)) {
    return { id: (pack && pack.id) || '', meta: null, classes: classes, errors: errors };
  }

  var taken = [];
  (pack.classes || []).forEach(function (entry) {
    var result = validateClassEntry(entry);
    if (result.error) {
      errors.push(result.error);
      return;
    }
    if (taken.indexOf(result.cls.key) !== -1) {
      errors.push('classe duplicada ("' + result.cls.key + '")');
      return;
    }
    taken.push(result.cls.key);
    classes.push(result.cls);
  });

  return { id: pack.id, meta: pack.meta, classes: classes, errors: errors };
}

function normalize(text) {
  return String(text === null || text === undefined ? '' : text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

// Junta pacotes validados num catálogo consultável.
export function createCatalog(packs) {
  var byKey = {};
  var classes = [];
  var errors = [];
  var metas = [];

  packs.forEach(function (pack) {
    errors = errors.concat(pack.errors || []);
    metas.push({ id: pack.id, meta: pack.meta || null });
    (pack.classes || []).forEach(function (cls) {
      if (byKey[cls.key]) {
        errors.push('classe "' + cls.key + '" já veio de outro pacote; entrada ignorada');
        return;
      }
      byKey[cls.key] = cls;
      classes.push(cls);
    });
  });

  function forClass(classKey) {
    var cls = byKey[classKey];
    return cls ? cls.subclasses.slice() : [];
  }

  function hasSubclass(classKey, name) {
    var target = normalize(name);
    if (!target) return false;
    return forClass(classKey).some(function (subclass) {
      return normalize(subclass) === target;
    });
  }

  return {
    CUSTOM_VALUE: '__outra__',
    meta: metas,
    errors: errors,
    all: function () { return classes.slice(); },
    classes: function () { return classes.map(function (cls) { return cls.key; }); },
    byKey: function (key) { return byKey[key] || null; },
    hasClass: function (key) { return Boolean(byKey[key]); },
    forClass: forClass,
    hasSubclass: hasSubclass,
    normalize: normalize
  };
}

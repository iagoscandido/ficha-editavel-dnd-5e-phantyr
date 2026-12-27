/*
 * Contrato de uma classe no pacote JSON (js/data/classes/*.json).
 * Funções puras: não fazem fetch, não tocam no DOM nem no estado.
 */

var ABILITY_KEYS = ['for', 'des', 'con', 'int', 'sab', 'car'];
var HIT_DIES = [6, 8, 10, 12];
var CASTERS = ['full', 'half', 'pact'];

function isAbilityKey(value) {
  return ABILITY_KEYS.indexOf(value) !== -1;
}

function isSlug(value) {
  return typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// Valida as subclasses: lista de textos não vazios e sem repetição.
function validateSubclasses(key, subclasses) {
  if (!Array.isArray(subclasses)) return 'subclasses não é uma lista';
  var seen = [];
  for (var index = 0; index < subclasses.length; index++) {
    var name = subclasses[index];
    if (!isText(name)) return 'subclass ' + index + ' vazia ou não é texto';
    if (seen.indexOf(name) !== -1) return 'subclass duplicada ("' + name + '")';
    seen.push(name);
  }
  return null;
}

// Valida campos mecânicos (dado de vida, salvaguardas e conjuração).
function validateMechanics(entry) {
  if (!isText(entry.label)) return 'label ausente ou vazio';
  if (HIT_DIES.indexOf(entry.hitDie) === -1) return 'hitDie ' + String(entry.hitDie) + ' fora de 6/8/10/12';

  var saves = entry.saves;
  if (!Array.isArray(saves) || saves.length !== 2) return 'saves precisa de exatamente 2 atributos';
  if (!saves.every(isAbilityKey)) return 'saves com atributo inválido';
  if (saves[0] === saves[1]) return 'saves duplicados (' + saves[0] + ')';

  var spellAbility = entry.spellAbility;
  if (spellAbility !== null && !isAbilityKey(spellAbility)) return 'spellAbility "' + String(spellAbility) + '" é inválido';
  var caster = entry.caster;
  if (caster !== null && CASTERS.indexOf(caster) === -1) return 'caster "' + String(caster) + '" é inválido';
  if ((caster === null) !== (spellAbility === null)) {
    return 'caster "' + String(caster) + '" não bate com spellAbility "' + String(spellAbility) + '"';
  }
  return null;
}

// Valida uma classe do pacote; devolve a classe pronta ou o motivo da rejeição.
export function validateClassEntry(entry) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return { error: 'entrada não é um objeto' };
  }
  if (!isSlug(entry.key)) {
    return { error: 'key "' + String(entry.key) + '" não é um slug minúsculo' };
  }
  var problem = validateMechanics(entry) || validateSubclasses(entry.key, entry.subclasses);
  if (problem) return { error: entry.key + ': ' + problem };

  return {
    cls: {
      key: entry.key,
      label: entry.label.trim(),
      hitDie: entry.hitDie,
      saves: entry.saves.slice(),
      spellAbility: entry.spellAbility,
      caster: entry.caster,
      subclasses: entry.subclasses.slice()
    }
  };
}

export { ABILITY_KEYS, HIT_DIES, CASTERS, isSlug, isText };

/*
 * Cálculos derivados da ficha. Funções puras, sem DOM.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});
  var rules = Ficha.rules;

  function toNumber(value, fallback) {
    if (value === '' || value === null || value === undefined) return fallback;
    var parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function abilityModifier(score) {
    return Math.floor((toNumber(score, 10) - 10) / 2);
  }

  function formatModifier(value) {
    return value >= 0 ? '+' + value : String(value);
  }

  function proficiencyBonus(level) {
    var safeLevel = clamp(Math.round(toNumber(level, 1)), 1, 20);
    return rules.PROFICIENCY_BY_LEVEL[safeLevel - 1];
  }

  function classOf(state) {
    return rules.CLASS_BY_KEY[state.identity.classe] || null;
  }

  function halfCasterLevel(level) {
    return clamp(Math.ceil(clamp(level, 1, 20) / 2), 1, 10);
  }

  // Retorna 9 posições (círculos 1..9). Bruxo usa o círculo da Magia de Pacto.
  function spellSlotsFor(classKey, level) {
    var slots = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    var cls = rules.CLASS_BY_KEY[classKey];
    var safeLevel = clamp(Math.round(toNumber(level, 1)), 1, 20);

    if (!cls || !cls.caster) return slots;

    if (cls.caster === 'full') {
      rules.FULL_CASTER_SLOTS[safeLevel - 1].forEach(function (count, index) {
        slots[index] = count;
      });
    } else if (cls.caster === 'half') {
      rules.FULL_CASTER_SLOTS[halfCasterLevel(safeLevel) - 1].forEach(function (count, index) {
        slots[index] = count;
      });
    } else if (cls.caster === 'pact') {
      var pact = rules.PACT_MAGIC_BY_LEVEL[safeLevel - 1];
      slots[pact[1] - 1] = pact[0];
    }

    return slots;
  }

  function pactMagicFor(level) {
    var pact = rules.PACT_MAGIC_BY_LEVEL[clamp(Math.round(toNumber(level, 1)), 1, 20) - 1];
    return { count: pact[0], level: pact[1] };
  }

  function savingThrowBonus(state, abilityKey) {
    var bonus = abilityModifier(state.abilities[abilityKey]);
    return state.saves.prof[abilityKey] ? bonus + proficiencyBonus(state.identity.nivel) : bonus;
  }

  function skillBonus(state, skillKey) {
    var skill = rules.SKILLS.find(function (candidate) {
      return candidate.key === skillKey;
    });
    if (!skill) return 0;

    var tier = toNumber(state.skills[skillKey], 0);
    return abilityModifier(state.abilities[skill.ability]) + tier * proficiencyBonus(state.identity.nivel);
  }

  function initiative(state) {
    return abilityModifier(state.abilities.des) + toNumber(state.combat.iniciativaExtra, 0);
  }

  function passivePerception(state) {
    return 10 + skillBonus(state, 'percepcao');
  }

  function suggestedArmorClass(state) {
    return 10 + abilityModifier(state.abilities.des);
  }

  function armorClass(state) {
    var manual = state.combat.ac;
    if (manual === '' || manual === null || manual === undefined) return suggestedArmorClass(state);
    return toNumber(manual, suggestedArmorClass(state));
  }

  // PV médio: máximo no nível 1 e média do dado + CON nos níveis seguintes (mínimo 1 por nível).
  function averageHitPoints(state) {
    var cls = classOf(state);
    if (!cls) return null;

    var level = clamp(Math.round(toNumber(state.identity.nivel, 1)), 1, 20);
    var conMod = abilityModifier(state.abilities.con);
    var firstLevel = cls.hitDie + conMod;
    var perLevel = Math.floor(cls.hitDie / 2) + 1 + conMod;
    return firstLevel + Math.max(0, level - 1) * Math.max(1, perLevel);
  }

  function maxHitPoints(state) {
    var manual = state.combat.pvMaxManual;
    if (manual !== '' && manual !== null && manual !== undefined) return toNumber(manual, 0);
    var average = averageHitPoints(state);
    return average === null ? 0 : Math.max(1, average);
  }

  function spellcasting(state) {
    var abilityKey = state.spells.habilidade;
    if (!abilityKey) return null;

    var mod = abilityModifier(state.abilities[abilityKey]);
    var prof = proficiencyBonus(state.identity.nivel);
    var dc = state.spells.cdManual !== '' && state.spells.cdManual !== null && state.spells.cdManual !== undefined
      ? toNumber(state.spells.cdManual, 8 + prof + mod)
      : 8 + prof + mod;
    return { ability: abilityKey, modifier: mod, dc: dc, attack: prof + mod };
  }

  function carryingCapacity(state) {
    return toNumber(state.abilities.for, 10) * 15;
  }

  function currentWeight(state) {
    var items = (state.inventory || []).reduce(function (total, item) {
      return total + toNumber(item.qtd, 0) * toNumber(item.peso, 0);
    }, 0);
    var coins = Object.keys(state.coins || {}).reduce(function (total, key) {
      return total + toNumber(state.coins[key], 0);
    }, 0);
    return items + coins / rules.COINS_PER_POUND;
  }

  function totalSpellSlots(state) {
    return [1, 2, 3, 4, 5, 6, 7, 8, 9].reduce(function (total, circle) {
      return total + toNumber(state.spells.circulos[circle].max, 0);
    }, 0);
  }

  Ficha.calc = {
    toNumber: toNumber,
    clamp: clamp,
    formatModifier: formatModifier,
    abilityModifier: abilityModifier,
    proficiencyBonus: proficiencyBonus,
    halfCasterLevel: halfCasterLevel,
    spellSlotsFor: spellSlotsFor,
    pactMagicFor: pactMagicFor,
    savingThrowBonus: savingThrowBonus,
    skillBonus: skillBonus,
    initiative: initiative,
    passivePerception: passivePerception,
    suggestedArmorClass: suggestedArmorClass,
    armorClass: armorClass,
    averageHitPoints: averageHitPoints,
    maxHitPoints: maxHitPoints,
    spellcasting: spellcasting,
    carryingCapacity: carryingCapacity,
    currentWeight: currentWeight,
    totalSpellSlots: totalSpellSlots
  };
})(typeof window !== 'undefined' ? window : globalThis);

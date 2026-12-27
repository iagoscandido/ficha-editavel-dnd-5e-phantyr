/*
 * Sincroniza campos, checkboxes e espaços a partir do estado.
 */
import { calc } from './calc.js';
import { query, queryAll, getPath, setText, setControlValue } from './dom.js';
import * as rules from './rules.js';
import { CIRCLES } from './ui-spells.js';
import { derivedOutputs } from './ui-derived.js';

function syncSkills(state) {
  rules.SKILLS.forEach(function (skill) {
    var tier = calc.toNumber(state.skills[skill.key], 0);
    var profBox = query('[data-skill-prof="' + skill.key + '"]');
    var expertiseBox = query('[data-skill-expertise="' + skill.key + '"]');
    profBox.checked = tier >= 1;
    expertiseBox.checked = tier >= 2;
    expertiseBox.disabled = tier < 1;
  });
}

function syncSpellSlots(state) {
  CIRCLES.forEach(function (circle) {
    var slot = state.spells.circulos[circle];
    var maxInput = query('[data-circle-max="' + circle + '"]');
    var usedInput = query('[data-circle-used="' + circle + '"]');
    if (document.activeElement !== maxInput) maxInput.value = slot.max;
    if (document.activeElement !== usedInput) usedInput.value = slot.gastos;
    usedInput.classList.toggle('input--calc', slot.gastos === 0);
  });
}

function syncDeathSaves(state) {
  ['sucessos', 'falhas'].forEach(function (kind) {
    var total = calc.toNumber(state.combat.morte[kind], 0);
    queryAll('[data-death="' + kind + '"]').forEach(function (box) {
      box.checked = calc.toNumber(box.dataset.index, 0) < total;
    });
  });
}

function syncPathCheckboxes(state) {
  queryAll('[data-path]').forEach(function (element) {
    if (element.type === 'checkbox') element.checked = Boolean(getPath(state, element.dataset.path));
  });
}

function refreshDerived(state) {
  var values = derivedOutputs(state);
  queryAll('[data-output]').forEach(function (element) {
    var key = element.dataset.output;
    if (Object.prototype.hasOwnProperty.call(values, key)) setText(element, values[key]);
  });

  syncPathCheckboxes(state);

  var maxHp = calc.maxHitPoints(state);
  setControlValue(query('#f-pv-max'), maxHp);
  var hpCurrentInput = query('#f-pv-atual');
  if (hpCurrentInput) hpCurrentInput.placeholder = String(maxHp);
  var acInput = query('#f-ac');
  if (acInput) acInput.placeholder = String(calc.suggestedArmorClass(state));

  syncSkills(state);
  syncSpellSlots(state);
  syncDeathSaves(state);
}

export {
  syncSkills,
  syncSpellSlots,
  syncDeathSaves,
  syncPathCheckboxes,
  refreshDerived
};

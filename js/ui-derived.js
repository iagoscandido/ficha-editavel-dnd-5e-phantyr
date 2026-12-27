/*
 * Valores derivados exibidos nos [data-output].
 */
import * as rules from './rules.js';
import { calc } from './calc.js';
import { classes } from './classes-store.js';
import { formatPounds, ordinal } from './format.js';

function derivedOutputs(state) {
  var values = {};
  var identity = state.identity;
  var cls = classes.byKey(identity.classe);
  var level = calc.clamp(Math.round(calc.toNumber(identity.nivel, 1)), 1, 20);
  var spellcasting = calc.spellcasting(state);
  var prof = calc.proficiencyBonus(identity.nivel);

  var name = String(identity.nome || '').trim();
  values['summary-name'] = name || 'Sem nome';
  var metaParts = [];
  metaParts.push((cls ? cls.label : 'Sem classe') + ' · Nível ' + level);
  if (String(identity.especie || '').trim()) metaParts.push(identity.especie.trim());
  if (String(identity.antecedente || '').trim()) metaParts.push(identity.antecedente.trim());
  values['summary-meta'] = metaParts.join(' · ');

  values.proficiency = calc.formatModifier(prof);
  values.initiative = calc.formatModifier(calc.initiative(state));
  values['passive-perception'] = String(calc.passivePerception(state));
  values['spell-dc'] = spellcasting ? String(spellcasting.dc) : '—';
  values['spell-attack'] = spellcasting ? calc.formatModifier(spellcasting.attack) : '—';

  rules.ABILITIES.forEach(function (ability) {
    values['mod-' + ability.key] = calc.formatModifier(calc.abilityModifier(state.abilities[ability.key]));
    values['save-' + ability.key] = calc.formatModifier(calc.savingThrowBonus(state, ability.key));
  });

  var trained = 0;
  var experts = 0;
  rules.SKILLS.forEach(function (skill) {
    var tier = calc.toNumber(state.skills[skill.key], 0);
    if (tier >= 1) trained += 1;
    if (tier >= 2) experts += 1;
    values['skill-' + skill.key] = calc.formatModifier(calc.skillBonus(state, skill.key));
  });
  values['trained-skills'] = String(trained);
  values['expert-skills'] = String(experts);

  var hv = state.combat;
  var suggestedAc = calc.suggestedArmorClass(state);
  var manualAc = hv.ac !== '' && hv.ac !== null && hv.ac !== undefined;
  values['ac-hint'] = manualAc ? 'Manual: ' + calc.armorClass(state) + ' · 10 + DES seria ' + suggestedAc : 'Sugestão (10 + DES): ' + suggestedAc;

  var maxHp = calc.maxHitPoints(state);
  var current = calc.toNumber(hv.pvAtual, 0);
  values['hp-current-hint'] = hv.pvAtual === '' || hv.pvAtual === null || hv.pvAtual === undefined
    ? 'Máximo: ' + maxHp
    : 'Máximo: ' + maxHp + (current > maxHp ? ' · acima do máximo' : '');
  var manualHp = hv.pvMaxManual !== '' && hv.pvMaxManual !== null && hv.pvMaxManual !== undefined;
  var average = calc.averageHitPoints(state);
  values['hp-max-hint'] = manualHp
    ? 'Manual · média seria ' + (average === null ? '—' : average)
    : (average === null ? 'Escolha uma classe para calcular' : 'Automático (média da classe): ' + average);

  var totalDice = level;
  var spentDice = calc.clamp(calc.toNumber(hv.dadosVidaGastos, 0), 0, totalDice);
  values['hit-dice'] = (cls ? 'd' + cls.hitDie : 'd—') + ' · ' + (totalDice - spentDice) + '/' + totalDice;
  values['hit-dice-hint'] = cls ? 'Total igual ao nível; gastos: ' + spentDice : 'Escolha uma classe para ver o dado de vida';

  var exhaustion = calc.clamp(calc.toNumber(hv.exaustao, 0), 0, 6);
  values['exhaustion-hint'] = exhaustion === 0 ? 'Sem penalidades' : 'Nível de exaustão ' + exhaustion;
  values['inspiration-hint'] = hv.inspiracao ? 'Ativa' : 'Não ativa';

  var weight = calc.currentWeight(state);
  var capacity = calc.carryingCapacity(state);
  values['weight-current'] = formatPounds(weight);
  values['weight-capacity'] = formatPounds(capacity);
  values['weight-status'] = weight > capacity ? 'Acima da capacidade' : 'Dentro do limite';

  values['pact-hint'] = cls && cls.caster === 'pact'
    ? 'Magia de Pacto: ' + calc.pactMagicFor(level).count + ' espaço(s) de ' + ordinal(calc.pactMagicFor(level).level) + ' círculo — preencha no círculo correspondente.'
    : 'A habilidade vem da classe; troque se for multiclasse. A CD manual vazia usa 8 + proficiência + modificador.';

  return values;
}

export {
  derivedOutputs
};

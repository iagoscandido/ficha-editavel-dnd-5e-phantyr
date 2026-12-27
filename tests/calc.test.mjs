import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');

for (const file of ['js/rules.js', 'js/calc.js', 'js/state.js']) {
  const code = readFileSync(join(rootDir, file), 'utf8');
  vm.runInThisContext(code, { filename: file });
}

const { rules, calc, state: stateModule } = globalThis.Ficha;

function makeState(patch = {}) {
  const state = stateModule.createDefaultState();
  return stateModule.mergeWithDefaults(state, patch);
}

test('modificador de atributo', () => {
  assert.equal(calc.abilityModifier(1), -5);
  assert.equal(calc.abilityModifier(9), -1);
  assert.equal(calc.abilityModifier(10), 0);
  assert.equal(calc.abilityModifier(11), 0);
  assert.equal(calc.abilityModifier(15), 2);
  assert.equal(calc.abilityModifier(18), 4);
  assert.equal(calc.abilityModifier(30), 10);
});

test('bônus de proficiência por nível', () => {
  const expected = { 1: 2, 4: 2, 5: 3, 8: 3, 9: 4, 12: 4, 13: 5, 16: 5, 17: 6, 20: 6 };
  for (const [level, bonus] of Object.entries(expected)) {
    assert.equal(calc.proficiencyBonus(Number(level)), bonus, `nível ${level}`);
  }
  assert.equal(calc.proficiencyBonus(0), 2);
  assert.equal(calc.proficiencyBonus(99), 6);
});

test('18 perícias da revisão 2024 com atributos corretos', () => {
  assert.equal(rules.SKILLS.length, 18);
  const abilityOf = Object.fromEntries(rules.SKILLS.map((skill) => [skill.label, skill.ability]));
  assert.deepEqual(abilityOf, {
    Acrobacia: 'des',
    'Adestrar Animais': 'sab',
    Arcanismo: 'int',
    Atletismo: 'for',
    Atuação: 'car',
    Enganação: 'car',
    Furtividade: 'des',
    História: 'int',
    Intimidação: 'car',
    Intuição: 'sab',
    Investigação: 'int',
    Medicina: 'sab',
    Natureza: 'int',
    Percepção: 'sab',
    Persuasão: 'car',
    Prestidigitação: 'des',
    Religião: 'int',
    Sobrevivência: 'sab'
  });
});

test('12 classes com salvaguardas, dado de vida e conjuração', () => {
  assert.equal(rules.CLASSES.length, 12);
  const expected = {
    barbaro: { hitDie: 12, saves: 'for,con', ability: null, caster: null },
    bardo: { hitDie: 8, saves: 'des,car', ability: 'car', caster: 'full' },
    bruxo: { hitDie: 8, saves: 'sab,car', ability: 'car', caster: 'pact' },
    clerigo: { hitDie: 8, saves: 'sab,car', ability: 'sab', caster: 'full' },
    druida: { hitDie: 8, saves: 'int,sab', ability: 'sab', caster: 'full' },
    feiticeiro: { hitDie: 6, saves: 'con,car', ability: 'car', caster: 'full' },
    guerreiro: { hitDie: 10, saves: 'for,con', ability: null, caster: null },
    ladino: { hitDie: 8, saves: 'des,int', ability: null, caster: null },
    mago: { hitDie: 6, saves: 'int,sab', ability: 'int', caster: 'full' },
    monge: { hitDie: 8, saves: 'for,des', ability: null, caster: null },
    paladino: { hitDie: 10, saves: 'sab,car', ability: 'car', caster: 'half' },
    patrulheiro: { hitDie: 10, saves: 'for,des', ability: 'sab', caster: 'half' }
  };
  for (const cls of rules.CLASSES) {
    const want = expected[cls.key];
    assert.ok(want, `classe desconhecida: ${cls.key}`);
    assert.equal(cls.hitDie, want.hitDie, cls.key);
    assert.equal(cls.saves.join(','), want.saves, cls.key);
    assert.equal(cls.spellAbility, want.ability, cls.key);
    assert.equal(cls.caster, want.caster, cls.key);
  }
});

test('espaços de conjurador pleno em níveis-chave', () => {
  assert.deepEqual(calc.spellSlotsFor('mago', 1), [2, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(calc.spellSlotsFor('mago', 5), [4, 3, 2, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(calc.spellSlotsFor('clerigo', 9), [4, 3, 3, 3, 1, 0, 0, 0, 0]);
  assert.deepEqual(calc.spellSlotsFor('feiticeiro', 20), [4, 3, 3, 3, 3, 2, 2, 1, 1]);
  assert.equal(calc.spellSlotsFor('mago', 20).reduce((a, b) => a + b, 0), 22);
});

test('espaços de meio-conjurador arredondam para cima', () => {
  assert.deepEqual(calc.spellSlotsFor('paladino', 1), [2, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(calc.spellSlotsFor('patrulheiro', 2), [2, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(calc.spellSlotsFor('paladino', 5), [4, 2, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(calc.spellSlotsFor('patrulheiro', 9), [4, 3, 2, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(calc.spellSlotsFor('paladino', 20), [4, 3, 3, 3, 2, 0, 0, 0, 0]);
});

test('magia de pacto do bruxo', () => {
  assert.deepEqual(calc.pactMagicFor(1), { count: 1, level: 1 });
  assert.deepEqual(calc.pactMagicFor(2), { count: 2, level: 1 });
  assert.deepEqual(calc.pactMagicFor(5), { count: 2, level: 3 });
  assert.deepEqual(calc.pactMagicFor(10), { count: 2, level: 5 });
  assert.deepEqual(calc.pactMagicFor(11), { count: 3, level: 5 });
  assert.deepEqual(calc.pactMagicFor(17), { count: 4, level: 5 });
  assert.deepEqual(calc.spellSlotsFor('bruxo', 5), [0, 0, 2, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(calc.spellSlotsFor('bruxo', 11), [0, 0, 0, 0, 3, 0, 0, 0, 0]);
});

test('classes sem conjuração não têm espaços', () => {
  for (const cls of ['barbaro', 'guerreiro', 'ladino', 'monge']) {
    assert.deepEqual(calc.spellSlotsFor(cls, 20), [0, 0, 0, 0, 0, 0, 0, 0, 0], cls);
  }
});

test('salvaguardas e perícias somam proficiência e especialização', () => {
  const state = makeState({
    identity: { nivel: 5 },
    abilities: { for: 16, des: 14, con: 12, int: 10, sab: 13, car: 8 },
    saves: { prof: { for: true, des: false, con: true } },
    skills: { atletismo: 1, acrobacia: 2, percepcao: 1, furtividade: 0 }
  });
  assert.equal(calc.savingThrowBonus(state, 'for'), 6); // +3 FOR + 3 prof
  assert.equal(calc.savingThrowBonus(state, 'des'), 2);
  assert.equal(calc.savingThrowBonus(state, 'con'), 1 + 3);
  assert.equal(calc.skillBonus(state, 'atletismo'), 6);
  assert.equal(calc.skillBonus(state, 'acrobacia'), 2 + 6);
  assert.equal(calc.skillBonus(state, 'percepcao'), 1 + 3);
  assert.equal(calc.skillBonus(state, 'furtividade'), 2);
  assert.equal(calc.passivePerception(state), 14);
});

test('iniciativa, CA e PV médios', () => {
  const state = makeState({
    identity: { classe: 'guerreiro', nivel: 5 },
    abilities: { for: 16, des: 14, con: 14 },
    combat: { iniciativaExtra: 1 }
  });
  assert.equal(calc.initiative(state), 3);
  assert.equal(calc.armorClass(state), 12);
  assert.equal(calc.suggestedArmorClass(state), 12);
  // nível 1: 10 + 2 = 12; níveis 2-5: (6 + 2) * 4 = 32
  assert.equal(calc.maxHitPoints(state), 44);
  assert.equal(calc.maxHitPoints(makeState({ identity: { classe: 'mago', nivel: 1 }, abilities: { con: 8 } })), 5);
  assert.equal(calc.maxHitPoints(makeState({ identity: { classe: 'mago', nivel: 1 }, abilities: { con: 1 } })), 1);
  assert.equal(calc.maxHitPoints(makeState({ combat: { pvMaxManual: 77 } })), 77);
  assert.equal(calc.armorClass(makeState({ combat: { ac: 15 } })), 15);
});

test('CD e ataque de magia', () => {
  const state = makeState({
    identity: { nivel: 5 },
    abilities: { int: 16 },
    spells: { habilidade: 'int' }
  });
  assert.deepEqual(calc.spellcasting(state), { ability: 'int', modifier: 3, dc: 14, attack: 6 });
  assert.equal(calc.spellcasting(makeState({})), null);
  assert.equal(calc.spellcasting(makeState({ abilities: { int: 16 }, spells: { habilidade: 'int', cdManual: 18 } })).dc, 18);
});

test('carga e peso atual com moedas', () => {
  const state = makeState({
    abilities: { for: 10 },
    inventory: [
      { nome: 'Espada longa', qtd: 1, peso: 3 },
      { nome: 'Poção', qtd: 3, peso: 0.5 }
    ],
    coins: { po: 100, pc: 50 }
  });
  assert.equal(calc.carryingCapacity(state), 150);
  assert.equal(calc.currentWeight(state), 4.5 + 3); // 150 moedas / 50 = 3 lb
});

test('estado padrão e normalização', () => {
  const defaults = stateModule.createDefaultState();
  assert.equal(defaults.schemaVersion, 1);
  assert.equal(Object.keys(defaults.skills).length, 18);
  assert.equal(Object.keys(defaults.spells.circulos).length, 9);
  const merged = stateModule.normalize({ identity: { nome: 'Aria' }, skills: { atletismo: 2 } });
  assert.equal(merged.identity.nome, 'Aria');
  assert.equal(merged.identity.nivel, 1);
  assert.equal(merged.skills.atletismo, 2);
  assert.equal(merged.skills.acrobacia, 0);
  assert.throws(() => stateModule.normalize({ schemaVersion: 99 }), /mais nova/);
  assert.throws(() => stateModule.normalize([]), /não contém/);
  assert.throws(() => stateModule.parseImported('{oops'), /JSON válido/);
});

test('persistência em storage isolado', () => {
  const memory = new Map();
  const storage = {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key)
  };
  const state = makeState({ identity: { nome: 'Thorin' } });
  stateModule.saveToStorage(state, storage);
  assert.equal(stateModule.loadFromStorage(storage).identity.nome, 'Thorin');

  memory.set(stateModule.STORAGE_KEY, '{corrompido');
  assert.throws(() => stateModule.loadFromStorage(storage), /Não foi possível ler/);
  assert.equal(memory.has(stateModule.STORAGE_KEY), false);
});

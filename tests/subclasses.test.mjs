import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');

for (const file of ['js/data/subclasses-phb-2024.js', 'js/subclasses.js']) {
  const code = readFileSync(join(rootDir, file), 'utf8');
  vm.runInThisContext(code, { filename: file });
}

const { subclasses, SUBCLASSES_PHB_2024, SUBCLASSES_PHB_2024_META } = globalThis.Ficha;

test('lista do PHB 2024 cobre as 12 classes com 4 subclasses cada e nomes únicos', () => {
  assert.deepEqual(subclasses.classes().sort(), [
    'barbaro', 'bardo', 'bruxo', 'clerigo', 'druida', 'feiticeiro',
    'guerreiro', 'ladino', 'mago', 'monge', 'paladino', 'patrulheiro'
  ]);
  const all = [];
  for (const key of subclasses.classes()) {
    const list = subclasses.forClass(key);
    assert.equal(list.length, 4, `4 subclasses para ${key}`);
    assert.equal(new Set(list).size, 4, `subclasses únicas para ${key}`);
    all.push(...list);
  }
  assert.equal(all.length, 48);
  assert.equal(new Set(all).size, 48);
  assert.equal(SUBCLASSES_PHB_2024_META.source, "Player's Handbook (2024)");
  assert.match(SUBCLASSES_PHB_2024_META.note, /SRD 5\.2/);
});

test('cada classe devolve as subclasses certas do PHB 2024', () => {
  assert.deepEqual(subclasses.forClass('barbaro'), [
    'Path of the Berserker', 'Path of the Wild Heart', 'Path of the World Tree', 'Path of the Zealot'
  ]);
  assert.deepEqual(subclasses.forClass('mago'), ['Abjurer', 'Diviner', 'Evoker', 'Illusionist']);
  assert.deepEqual(subclasses.forClass('bruxo'), [
    'Archfey Patron', 'Celestial Patron', 'Fiend Patron', 'Great Old One Patron'
  ]);
  assert.deepEqual(subclasses.forClass('patrulheiro'), ['Beast Master', 'Fey Wanderer', 'Gloom Stalker', 'Hunter']);
  assert.deepEqual(subclasses.forClass('ladino'), ['Arcane Trickster', 'Assassin', 'Soulknife', 'Thief']);
});

test('forClass devolve cópia e tolera classe desconhecida ou vazia', () => {
  const list = subclasses.forClass('bardo');
  list.push('Inventada');
  assert.equal(subclasses.forClass('bardo').length, 4);
  assert.deepEqual(subclasses.forClass('classe-inexistente'), []);
  assert.deepEqual(subclasses.forClass(''), []);
  assert.deepEqual(subclasses.forClass(null), []);
});

test('has encontra a subclasse ignorando caixa, acentos e espaços', () => {
  assert.equal(subclasses.has('mago', 'Evoker'), true);
  assert.equal(subclasses.has('mago', '  evoker '), true);
  assert.equal(subclasses.has('barbaro', 'path of the berserker'), true);
  assert.equal(subclasses.has('mago', 'Path of the Berserker'), false);
  assert.equal(subclasses.has('mago', ''), false);
  assert.equal(subclasses.has('mago', null), false);
  assert.equal(subclasses.has('', 'Evoker'), false);
});

test('normalize e valor reservado da opção Outra ficam disponíveis', () => {
  assert.equal(subclasses.normalize('  Oath of Ancients '), 'oath of ancients');
  assert.equal(subclasses.CUSTOM_VALUE, '__outra__');
  assert.equal(SUBCLASSES_PHB_2024.mago.length, 4);
});

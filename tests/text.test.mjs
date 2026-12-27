import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from '../js/text.js';

test('normalize remove acentos, caixa e espaços das pontas', () => {
  assert.equal(normalize('  Bárbaro '), 'barbaro');
  assert.equal(normalize('Path of the World Tree'), 'path of the world tree');
  assert.equal(normalize('CLÉRIGO'), 'clerigo');
  assert.equal(normalize('Escola de Abjuração'), 'escola de abjuracao');
});

test('normalize tolera valores ausentes e não textuais', () => {
  assert.equal(normalize(''), '');
  assert.equal(normalize(null), '');
  assert.equal(normalize(undefined), '');
  assert.equal(normalize(0), '0');
  assert.equal(normalize('   '), '');
});

test('normalize iguala variações de caixa e acento para comparação', () => {
  assert.equal(normalize('Fire Bolt'), normalize('FIRE BOLT'));
  assert.equal(normalize('Cloak of Elvenkind'), normalize('  cloak of elvenkind '));
  assert.equal(normalize('Bárbaro'), normalize('BARBARO'));
  assert.notEqual(normalize('cloak  of elvenkind'), normalize('cloak of elvenkind'), 'espaços internos não são colapsados');
});

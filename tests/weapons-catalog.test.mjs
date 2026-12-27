import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');

for (const file of ['js/units.js', 'js/data/armas-srd-2024.js', 'js/weapons-catalog.js']) {
  const code = readFileSync(join(rootDir, file), 'utf8');
  vm.runInThisContext(code, { filename: file });
}

const { weaponsCatalog, units, SRD_WEAPONS_META } = globalThis.Ficha;

test('snapshot do SRD 2024 carrega armas únicas com metadados CC-BY', () => {
  const weapons = weaponsCatalog.all();
  assert.equal(weaponsCatalog.count(), weapons.length);
  assert.ok(weapons.length >= 30, 'esperado pelo menos 30 armas do SRD 2024');
  assert.equal(SRD_WEAPONS_META.sourceKey, 'srd-2024');
  assert.equal(SRD_WEAPONS_META.license, 'CC-BY 4.0');
  assert.equal(SRD_WEAPONS_META.weaponCount, weapons.length);
  assert.equal(new Set(weapons.map((weapon) => weapon.name)).size, weapons.length);
});

test('todas as armas têm nome, dano e tipo válidos', () => {
  for (const weapon of weaponsCatalog.all()) {
    assert.ok(weapon.name, 'nome presente');
    assert.ok(weapon.damageDice, `dado de ${weapon.name}`);
    assert.ok(weapon.damageType, `tipo de dano de ${weapon.name}`);
    assert.ok(Array.isArray(weapon.properties), `propriedades de ${weapon.name}`);
    assert.equal(typeof weapon.isSimple, 'boolean');
  }
});

test('byName ignora caixa e acentos e devolve null para armas fora do catálogo', () => {
  assert.equal(weaponsCatalog.byName('longsword').name, 'Longsword');
  assert.equal(weaponsCatalog.byName('  LONGSWORD ').name, 'Longsword');
  assert.equal(weaponsCatalog.byName('Espada caseira'), null);
  assert.equal(weaponsCatalog.byName(''), null);
  assert.equal(weaponsCatalog.byName(null), null);
});

test('search filtra por trecho do nome', () => {
  const found = weaponsCatalog.search('sword');
  assert.ok(found.some((weapon) => weapon.name === 'Longsword'));
  assert.ok(found.some((weapon) => weapon.name === 'Shortsword'));
  assert.ok(found.every((weapon) => /sword/i.test(weapon.name)));
  assert.equal(weaponsCatalog.search('').length, weaponsCatalog.count());
});

test('attackDefaults preenche dano, tipo, propriedades com detalhes e maestria', () => {
  const longsword = weaponsCatalog.byName('Longsword');
  assert.deepEqual(weaponsCatalog.attackDefaults(longsword), {
    nome: 'Longsword',
    dano: '1d8',
    tipo: 'Slashing',
    propriedades: 'Versatile (1d10)',
    maestria: 'Sap'
  });

  const longbow = weaponsCatalog.byName('Longbow');
  assert.deepEqual(weaponsCatalog.attackDefaults(longbow), {
    nome: 'Longbow',
    dano: '1d8',
    tipo: 'Piercing',
    propriedades: 'Ammunition (Range 150/600; Arrow), Heavy, Two-Handed',
    maestria: 'Slow'
  });

  const dagger = weaponsCatalog.byName('Dagger');
  assert.deepEqual(weaponsCatalog.attackDefaults(dagger), {
    nome: 'Dagger',
    dano: '1d4',
    tipo: 'Piercing',
    propriedades: 'Finesse, Light, Thrown (Range 20/60)',
    maestria: 'Nick'
  });

  const greatsword = weaponsCatalog.byName('Greatsword');
  assert.deepEqual(weaponsCatalog.attackDefaults(greatsword), {
    nome: 'Greatsword',
    dano: '2d6',
    tipo: 'Slashing',
    propriedades: 'Heavy, Two-Handed',
    maestria: 'Graze'
  });
});

test('attackDefaults lida com arma sem propriedades', () => {
  assert.deepEqual(weaponsCatalog.attackDefaults({ name: 'Teste', damageDice: '1d4', damageType: 'Bludgeoning' }), {
    nome: 'Teste',
    dano: '1d4',
    tipo: 'Bludgeoning',
    propriedades: '',
    maestria: ''
  });
});

test('alcance da arma sai em pés com metros entre parênteses', () => {
  assert.equal(weaponsCatalog.rangeText(weaponsCatalog.byName('Longbow')), '150/600 feet (45/180 m)');
  assert.equal(weaponsCatalog.rangeText(weaponsCatalog.byName('Dagger')), '20/60 feet (6/18 m)');
  assert.equal(weaponsCatalog.rangeText(weaponsCatalog.byName('Javelin')), '30/120 feet (9/36 m)');
  assert.equal(weaponsCatalog.rangeText(weaponsCatalog.byName('Longsword')), '');
  assert.equal(units.metricRangePair(0, 0, 'feet'), '');
  assert.equal(units.metricRangePair(null, null, 'feet'), '');
});

test('classe, resumo e rótulo de opção são legíveis', () => {
  const longsword = weaponsCatalog.byName('Longsword');
  const longbow = weaponsCatalog.byName('Longbow');
  assert.equal(weaponsCatalog.weaponClass(longsword), 'Martial');
  assert.equal(weaponsCatalog.weaponClass(longbow), 'Martial');
  assert.equal(weaponsCatalog.weaponClass(weaponsCatalog.byName('Club')), 'Simple');
  assert.equal(weaponsCatalog.weaponClass({ isImprovised: true, isSimple: true }), 'Improvised');
  assert.equal(weaponsCatalog.summary(longsword), 'Martial · 1d8 Slashing · Sap');
  assert.equal(weaponsCatalog.optionLabel(longbow), 'Longbow — Martial · 1d8 Piercing · Slow');
});

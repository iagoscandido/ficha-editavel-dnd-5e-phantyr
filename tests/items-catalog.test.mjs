import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');

for (const file of [
  'js/units.js',
  'js/data/itens-srd-2024.js',
  'js/data/itens-magicos-srd-2024.js',
  'js/items-catalog.js'
]) {
  const code = readFileSync(join(rootDir, file), 'utf8');
  vm.runInThisContext(code, { filename: file });
}

const { itemsCatalog, SRD_ITEMS, SRD_MAGIC_ITEMS, SRD_ITEMS_META, SRD_MAGIC_ITEMS_META } = globalThis.Ficha;

test('snapshots do SRD 2024 carregam com metadados e nomes únicos', () => {
  assert.equal(SRD_ITEMS.length, 203);
  assert.equal(SRD_MAGIC_ITEMS.length, 760);
  assert.equal(itemsCatalog.count(), 963);
  assert.equal(itemsCatalog.all().length, 963);
  assert.equal(new Set(itemsCatalog.all().map((item) => item.name)).size, 963);

  for (const meta of [SRD_ITEMS_META, SRD_MAGIC_ITEMS_META]) {
    assert.equal(meta.sourceKey, 'srd-2024');
    assert.equal(meta.license, 'CC-BY 4.0');
    assert.equal(meta.publisher, 'Wizards of the Coast');
  }
  assert.equal(SRD_ITEMS_META.itemCount, 203);
  assert.equal(SRD_MAGIC_ITEMS_META.itemCount, 760);
  assert.equal(itemsCatalog.meta.items, SRD_ITEMS_META);
  assert.equal(itemsCatalog.meta.magicItems, SRD_MAGIC_ITEMS_META);
});

test('todos os itens têm campos essenciais válidos', () => {
  for (const item of itemsCatalog.all()) {
    assert.ok(item.name, 'nome presente');
    assert.ok(item.kind === 'item' || item.kind === 'magic', `tipo de ${item.name}`);
    assert.ok(item.category, `categoria de ${item.name}`);
    assert.ok(item.desc, `descrição de ${item.name}`);
    assert.equal(typeof item.weight, 'number');
    assert.equal(typeof item.requiresAttunement, 'boolean');
  }
});

test('byName ignora caixa e acentos e devolve null para itens fora do catálogo', () => {
  assert.equal(itemsCatalog.byName('longsword').name, 'Longsword');
  assert.equal(itemsCatalog.byName('  POTION OF HEALING ').name, 'Potion of Healing');
  assert.equal(itemsCatalog.byName('Espada caseira'), null);
  assert.equal(itemsCatalog.byName(''), null);
  assert.equal(itemsCatalog.byName(null), null);
});

test('search filtra por trecho do nome nos dois snapshots', () => {
  const found = itemsCatalog.search('potion');
  assert.ok(found.some((item) => item.name === 'Potion of Healing' && item.kind === 'item'));
  assert.ok(found.some((item) => item.name === 'Potion of Climbing' && item.kind === 'magic'));
  assert.ok(found.every((item) => /potion/i.test(item.name)));
  assert.equal(itemsCatalog.search('').length, 963);
});

test('notas de itens comuns trazem categoria e custo, com frações em sp ou pc', () => {
  assert.match(itemsCatalog.notes(itemsCatalog.byName('Rations')), /^Adventuring Gear · 5 sp$/);
  assert.match(itemsCatalog.notes(itemsCatalog.byName('Torch')), /^Weapon · 1 pc$/);
  assert.equal(itemsCatalog.notes(itemsCatalog.byName('Potion of Healing')), 'Potion · 50 gp');
  assert.equal(itemsCatalog.notes(itemsCatalog.byName('Longsword')), 'Weapon · 15 gp');
  assert.equal(itemsCatalog.costText({ costGp: 1.5 }), '1,5 gp');
  assert.equal(itemsCatalog.costText({ costGp: 0.05 }), '5 pc');
  assert.equal(itemsCatalog.costText({ costGp: 0 }), '');
  assert.equal(itemsCatalog.costText({ costGp: null }), '');
});

test('notas de itens mágicos trazem raridade e sintonização', () => {
  const cloak = itemsCatalog.byName('Cloak of Elvenkind');
  assert.equal(itemsCatalog.notes(cloak), 'Wondrous Item · Uncommon · requer sintonização');

  const potion = itemsCatalog.byName('Potion of Climbing');
  assert.equal(itemsCatalog.notes(potion), 'Potion · Common');
  assert.equal(itemsCatalog.notes(itemsCatalog.byName('Adamantine Armor (Breastplate)')), 'Armor · Uncommon');

  const dwarf = itemsCatalog.byName('Dwarven Thrower');
  assert.equal(itemsCatalog.attunementText(dwarf), 'Sim — Requires Attunement by a Dwarf or a Creature Attuned to a Belt of Dwarvenkind');
  assert.equal(itemsCatalog.attunementText(potion), '');
});

test('peso unitário aparece só quando positivo', () => {
  assert.equal(itemsCatalog.weightText(itemsCatalog.byName('Longsword')), '3 lb');
  assert.equal(itemsCatalog.weightText(itemsCatalog.byName('Potion of Healing')), '0,5 lb');
  assert.equal(itemsCatalog.weightText(itemsCatalog.byName('Dancing Longsword')), '');
  assert.equal(itemsCatalog.weightText(null), '');
});

test('fatos do painel incluem dano de arma e CA de armadura', () => {
  const longsword = itemsCatalog.facts(itemsCatalog.byName('Longsword'));
  assert.deepEqual(longsword.slice(0, 4), [
    ['Categoria', 'Weapon'],
    ['Custo', '15 gp'],
    ['Peso', '3 lb'],
    ['Dano', '1d8 Slashing']
  ]);
  assert.deepEqual(longsword[4], ['Propriedades', 'Sap, Versatile (1d10)']);

  const armor = itemsCatalog.facts(itemsCatalog.byName('Adamantine Armor (Breastplate)'));
  assert.ok(armor.some((fact) => fact[0] === 'Sintonização' && fact[1] === 'Não'));
  assert.ok(armor.some((fact) => fact[0] === 'Tipo de armadura' && fact[1] === 'Medium'));
  assert.ok(armor.some((fact) => fact[0] === 'CA' && fact[1] === '14 + Dex modifier (max 2)'));
  assert.ok(armor.some((fact) => fact[0] === 'Peso' && fact[1] === '20 lb'));
});

test('rótulo de opção combina nome e resumo', () => {
  assert.equal(itemsCatalog.optionLabel(itemsCatalog.byName('Rations')), 'Rations — Adventuring Gear · 5 sp');
  assert.equal(itemsCatalog.optionLabel(itemsCatalog.byName('Potion of Climbing')), 'Potion of Climbing — Potion · Common');
  assert.equal(itemsCatalog.optionLabel({ name: 'Item sem resumo' }), 'Item sem resumo');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');

for (const file of ['js/data/magias-srd-2024.js', 'js/spells-catalog.js']) {
  const code = readFileSync(join(rootDir, file), 'utf8');
  vm.runInThisContext(code, { filename: file });
}

const { spellsCatalog, SRD_SPELLS_META } = globalThis.Ficha;

test('snapshot do SRD 2024 carrega com metadados e nomes únicos', () => {
  const spells = spellsCatalog.all();
  assert.equal(spellsCatalog.count(), spells.length);
  assert.ok(spells.length >= 300, 'esperado pelo menos 300 magias do SRD 2024');
  assert.equal(SRD_SPELLS_META.sourceKey, 'srd-2024');
  assert.equal(SRD_SPELLS_META.license, 'CC-BY 4.0');
  assert.equal(SRD_SPELLS_META.spellCount, spells.length);
  assert.equal(new Set(spells.map((spell) => spell.key)).size, spells.length);
  assert.equal(new Set(spells.map((spell) => spell.name)).size, spells.length);
});

test('todas as magias têm campos essenciais válidos', () => {
  for (const spell of spellsCatalog.all()) {
    assert.ok(spell.name, 'nome presente');
    assert.ok(Number.isInteger(spell.level) && spell.level >= 0 && spell.level <= 9, `nível de ${spell.name}`);
    assert.ok(spell.school, `escola de ${spell.name}`);
    assert.ok(Array.isArray(spell.classes), `classes de ${spell.name}`);
    assert.ok(spell.desc, `descrição de ${spell.name}`);
    assert.equal(typeof spell.concentration, 'boolean');
    assert.equal(typeof spell.ritual, 'boolean');
  }
});

test('busca por nome ignora caixa e acentos e devolve null para texto livre', () => {
  assert.equal(spellsCatalog.byName('fireball').name, 'Fireball');
  assert.equal(spellsCatalog.byName('FIREBALL').name, 'Fireball');
  assert.equal(spellsCatalog.byName('  acid arrow ').name, 'Acid Arrow');
  assert.equal(spellsCatalog.byName('Minha magia caseira'), null);
  assert.equal(spellsCatalog.byName(''), null);
  assert.equal(spellsCatalog.byName(null), null);
});

test('byLevel filtra pelo círculo, incluindo truques no nível 0', () => {
  const truques = spellsCatalog.byLevel(0);
  assert.ok(truques.length > 0);
  assert.ok(truques.every((spell) => spell.level === 0));
  assert.ok(truques.some((spell) => spell.name === 'Fire Bolt'));

  const terceiro = spellsCatalog.byLevel(3);
  assert.ok(terceiro.every((spell) => spell.level === 3));
  assert.ok(terceiro.some((spell) => spell.name === 'Fireball'));
});

test('search combina termo, nível, escola e classe', () => {
  const porNome = spellsCatalog.search('fire');
  assert.ok(porNome.some((spell) => spell.name === 'Fireball'));

  const porEscola = spellsCatalog.search('', { level: 3, school: 'Evocation' });
  assert.ok(porEscola.length > 0);
  assert.ok(porEscola.every((spell) => spell.level === 3 && spell.school === 'Evocation'));

  const porClasse = spellsCatalog.search('fireball', { className: 'wizard' });
  assert.ok(porClasse.some((spell) => spell.name === 'Fireball'));
  assert.ok(porClasse.every((spell) => spell.classes.includes('Wizard')));
  assert.equal(spellsCatalog.search('fireball', { className: 'Cleric' }).length, 0);

  const naDescricao = spellsCatalog.search('bright streak', { includeDescription: true });
  assert.ok(naDescricao.some((spell) => spell.name === 'Fireball'));
});

test('componentes e rótulo de opção são formatados para exibição', () => {
  const fireball = spellsCatalog.byName('Fireball');
  const components = spellsCatalog.components(fireball);
  assert.match(components, /^V, S, M \(/);

  const shield = spellsCatalog.byName('Shield');
  assert.equal(spellsCatalog.components(shield), 'V, S');

  assert.equal(spellsCatalog.formatLevel(0), 'Truque');
  assert.equal(spellsCatalog.formatLevel(3), '3º círculo');
  const label = spellsCatalog.optionLabel(fireball);
  assert.match(label, /^Fireball — 3º círculo · Evocation · /);
});

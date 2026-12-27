import test from 'node:test';
import assert from 'node:assert/strict';
import { validateClassPack, createCatalog } from '../js/classes-catalog.js';
import { validateClassEntry } from '../js/classes-contract.js';
import { classes, setCatalog } from '../js/classes-store.js';
import { loadRealCatalog, readJson, manifestPacks } from './helpers/catalog.mjs';

function pack(classes) {
  return { id: 'teste', meta: { source: 'Teste' }, classes };
}

function classe(patch) {
  return Object.assign({
    key: 'barbaro',
    label: 'Bárbaro',
    hitDie: 12,
    saves: ['for', 'con'],
    spellAbility: null,
    caster: null,
    subclasses: ['Path of the Berserker']
  }, patch);
}

test('manifesto lista os pacotes existentes', () => {
  const packs = manifestPacks();
  assert.ok(packs.length >= 1);
  for (const entry of packs) {
    assert.match(entry.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(entry.file.endsWith('.json'));
    const json = readJson(entry.file);
    assert.equal(json.id, entry.id);
    assert.ok(json.meta && json.meta.source, 'meta com fonte');
  }
});

test('pacote do SRD 2024 carrega 12 classes e 48 subclasses sem erro', () => {
  const catalog = loadRealCatalog();
  assert.deepEqual(catalog.errors, []);
  assert.equal(catalog.classes().length, 12);
  const total = catalog.all().reduce((sum, cls) => sum + cls.subclasses.length, 0);
  assert.equal(total, 48);
  assert.deepEqual(catalog.classes(), [
    'barbaro', 'bardo', 'bruxo', 'clerigo', 'druida', 'feiticeiro',
    'guerreiro', 'ladino', 'mago', 'monge', 'paladino', 'patrulheiro'
  ]);
});

test('catálogo real expõe mecânica de cada classe', () => {
  const catalog = loadRealCatalog();
  const barbaro = catalog.byKey('barbaro');
  assert.equal(barbaro.label, 'Bárbaro');
  assert.equal(barbaro.hitDie, 12);
  assert.deepEqual(barbaro.saves, ['for', 'con']);
  assert.equal(barbaro.spellAbility, null);
  assert.equal(barbaro.caster, null);

  const bruxo = catalog.byKey('bruxo');
  assert.equal(bruxo.caster, 'pact');
  assert.equal(bruxo.spellAbility, 'car');

  const paladino = catalog.byKey('paladino');
  assert.equal(paladino.caster, 'half');

  assert.equal(catalog.byKey('inexistente'), null);
  assert.equal(catalog.hasClass('mago'), true);
  assert.equal(catalog.hasClass('artificie'), false);
});

test('consulta de subclasses por classe, com acento e caixa ignorados', () => {
  const catalog = loadRealCatalog();
  const list = catalog.forClass('guerreiro');
  assert.equal(list.length, 4);
  assert.deepEqual(catalog.forClass('classe-que-nao-existe'), []);
  assert.deepEqual(catalog.forClass('mago'), ['Abjurer', 'Diviner', 'Evoker', 'Illusionist']);
  assert.equal(catalog.hasSubclass('mago', 'abjurer'), true);
  assert.equal(catalog.hasSubclass('mago', '  ABJURER '), true);
  assert.equal(catalog.hasSubclass('mago', 'Escola de Abjuração'), false);
  assert.equal(catalog.hasSubclass('mago', ''), false);
  assert.equal(catalog.hasSubclass('guerreiro', 'Campeão'), false);
  assert.notEqual(catalog.forClass('mago'), catalog.forClass('mago'), 'cópia defensiva');
});

test('validateClassEntry rejeita entradas inválidas com motivo', () => {
  const cases = [
    [null, 'não é um objeto'],
    [[], 'não é um objeto'],
    [classe({ key: 'Bárbaro' }), 'slug'],
    [classe({ key: '' }), 'slug'],
    [classe({ label: '  ' }), 'label'],
    [classe({ hitDie: 7 }), 'hitDie'],
    [classe({ hitDie: '12' }), 'hitDie'],
    [classe({ saves: ['for'] }), '2 atributos'],
    [classe({ saves: ['for', 'for'] }), 'duplicados'],
    [classe({ saves: ['for', 'força'] }), 'atributo inválido'],
    [classe({ saves: 'for,con' }), '2 atributos'],
    [classe({ spellAbility: 'for' }), 'não bate'],
    [classe({ caster: 'full' }), 'não bate'],
    [classe({ caster: 'terço' }), 'inválido'],
    [classe({ subclasses: 'lista' }), 'não é uma lista'],
    [classe({ subclasses: ['A', 'A'] }), 'duplicada'],
    [classe({ subclasses: [''] }), 'vazia'],
    [classe({ subclasses: [null] }), 'não é texto']
  ];
  for (const [entry, fragmento] of cases) {
    const result = validateClassEntry(entry);
    assert.ok(result.error, 'erro para ' + JSON.stringify(entry));
    assert.ok(result.error.includes(fragmento), 'esperado "' + fragmento + '" em "' + result.error + '"');
  }
  const ok = validateClassEntry(classe({}));
  assert.equal(ok.cls.key, 'barbaro');
  assert.deepEqual(ok.cls.subclasses, ['Path of the Berserker']);
});

test('validateClassPack descarta inválidas, mantém válidas e reporta erros', () => {
  const result = validateClassPack(pack([
    classe({}),
    classe({ key: 'bardo', label: 'Bardo', hitDie: 8, saves: ['des', 'car'], spellAbility: 'car', caster: 'full' }),
    classe({ key: 'clerigo', hitDie: 3 }),
    classe({ key: 'mago', label: 'Mago', hitDie: 6, saves: ['int', 'sab'], spellAbility: 'int', caster: 'full', subclasses: null })
  ]));
  assert.deepEqual(result.classes.map((cls) => cls.key), ['barbaro', 'bardo']);
  assert.equal(result.errors.length, 2);
  assert.ok(result.errors[0].includes('hitDie'));
  assert.ok(result.errors[1].includes('subclasses'));
  assert.equal(result.id, 'teste');
});

test('validateClassPack exige id slug, meta e lista de classes', () => {
  const semMeta = validateClassPack({ id: 'teste', classes: [] });
  assert.ok(semMeta.errors.some((e) => e.includes('meta')));
  const idRuim = validateClassPack({ id: 'Teste!', meta: {}, classes: [] });
  assert.ok(idRuim.errors.some((e) => e.includes('slug')));
  const semLista = validateClassPack({ id: 'teste', meta: {} });
  assert.ok(semLista.errors.some((e) => e.includes('classes não é uma lista')));
  assert.deepEqual(validateClassPack(null).errors, ['pacote não é um objeto']);
  assert.deepEqual(validateClassPack([]).errors, ['pacote não é um objeto']);
});

test('chave duplicada: vence a primeira e o resto vira erro', () => {
  const primeiro = validateClassPack(pack([classe({})]));
  const segundo = validateClassPack(pack([classe({ label: 'Bárbaro 2' })]));
  const catalog = createCatalog([primeiro, segundo]);
  assert.equal(catalog.byKey('barbaro').label, 'Bárbaro');
  assert.equal(catalog.classes().length, 1);
  assert.ok(catalog.errors.some((e) => e.includes('já veio de outro pacote')));
});

test('catálogo vazio não quebra as consultas', () => {
  const catalog = createCatalog([]);
  assert.deepEqual(catalog.all(), []);
  assert.deepEqual(catalog.classes(), []);
  assert.deepEqual(catalog.forClass('mago'), []);
  assert.equal(catalog.byKey('mago'), null);
  assert.equal(catalog.hasClass('mago'), false);
  assert.equal(catalog.hasSubclass('mago', 'Mago'), false);
  assert.equal(catalog.CUSTOM_VALUE, '__outra__');
  assert.equal(catalog.normalize('  Bárbaro '), 'barbaro');
});

test('store recebe o catálogo carregado e devolve consultas', () => {
  const anterior = classes.byKey('mago');
  setCatalog(createCatalog([]));
  assert.equal(classes.byKey('mago'), null);
  assert.deepEqual(classes.all(), []);
  setCatalog(createCatalog([validateClassPack(pack([classe({})]))]));
  assert.equal(classes.byKey('barbaro').label, 'Bárbaro');
  assert.equal(classes.forClass('barbaro').length, 1);
  setCatalog(createCatalog([validateClassPack(loadRealPack())]));
  assert.notEqual(classes.byKey('mago'), null);
  assert.notEqual(classes.byKey('mago'), anterior);
});

function loadRealPack() {
  return readJson('srd-2024.json');
}

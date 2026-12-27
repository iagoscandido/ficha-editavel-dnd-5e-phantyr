import test from 'node:test';
import assert from 'node:assert/strict';
import { loadClassesCatalog } from '../js/classes-loader.js';
import { readJson, manifestPacks } from './helpers/catalog.mjs';

function stubFetch(tabela) {
  const chamadas = [];
  globalThis.fetch = async (url) => {
    chamadas.push(url);
    const entrada = tabela[url];
    if (!entrada) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => entrada };
  };
  return chamadas;
}

const ROOT = 'js/data/classes/';

test.afterEach(() => {
  delete globalThis.fetch;
});

test('baixa o manifesto e os pacotes listados', async () => {
  const manifest = readJson('manifest.json');
  const tabela = { [ROOT + 'manifest.json']: manifest };
  for (const entry of manifest.packs) tabela[ROOT + entry.file] = readJson(entry.file);
  const chamadas = stubFetch(tabela);

  const catalog = await loadClassesCatalog(ROOT);
  assert.equal(catalog.classes().length, 12);
  assert.deepEqual(catalog.errors, []);
  assert.equal(chamadas.length, 1 + manifest.packs.length);
  assert.ok(chamadas.includes(ROOT + 'manifest.json'));
});

test('pacote ausente vira erro no catálogo em vez de derrubar o load', async () => {
  const manifest = readJson('manifest.json');
  const chamadas = stubFetch({ [ROOT + 'manifest.json']: manifest });

  const catalog = await loadClassesCatalog(ROOT);
  assert.equal(catalog.classes().length, 0);
  assert.equal(catalog.errors.length, manifest.packs.length);
  assert.ok(catalog.errors[0].includes('não carregou'));
  assert.equal(chamadas.length, 1 + manifest.packs.length, 'manifesto + cada pacote listado');
});

test('manifesto ausente derruba o load com mensagem clara', async () => {
  stubFetch({});
  await assert.rejects(() => loadClassesCatalog(ROOT), /manifesto|HTTP 404/);
});

test('classe inválida no pacote é descartada e reportada', async () => {
  const manifest = readJson('manifest.json');
  const pacote = readJson('srd-2024.json');
  pacote.classes[0].hitDie = 7;
  stubFetch({
    [ROOT + 'manifest.json']: manifest,
    [ROOT + 'srd-2024.json']: pacote
  });

  const catalog = await loadClassesCatalog(ROOT);
  assert.equal(catalog.classes().length, 11);
  assert.equal(catalog.byKey('barbaro'), null);
  assert.ok(catalog.errors.some((e) => e.includes('hitDie')));
});

test('carrega com a raiz padrão quando nenhuma é informada', async () => {
  const manifest = readJson('manifest.json');
  const tabela = { [ROOT + 'manifest.json']: manifest };
  for (const entry of manifest.packs) tabela[ROOT + entry.file] = readJson(entry.file);
  const chamadas = stubFetch(tabela);

  const catalog = await loadClassesCatalog();
  assert.equal(catalog.classes().length, 12);
  assert.ok(chamadas[0].startsWith(ROOT));
});

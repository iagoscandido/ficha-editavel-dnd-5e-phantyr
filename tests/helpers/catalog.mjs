import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { validateClassPack, createCatalog } from '../../js/classes-catalog.js';
import { setCatalog } from '../../js/classes-store.js';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dataDir = join(rootDir, 'js', 'data', 'classes');

export function readJson(relativePath) {
  return JSON.parse(readFileSync(join(dataDir, relativePath), 'utf8'));
}

export function manifestPacks() {
  return readJson('manifest.json').packs || [];
}

// Carrega o catálogo real (manifesto + pacotes) no store usado pelo app.
export function loadRealCatalog() {
  const packs = manifestPacks().map((entry) => {
    const validated = validateClassPack(readJson(entry.file));
    validated.errors = validated.errors.map((message) => 'pacote ' + entry.id + ': ' + message);
    return validated;
  });
  const catalog = createCatalog(packs);
  setCatalog(catalog);
  return catalog;
}

/*
 * Carregamento do catálogo de classes por HTTP: baixa o manifesto
 * (js/data/classes/manifest.json) e os pacotes listados nele.
 * Pacote ausente ou ilegível não derruba o app: vira entrada em `errors`.
 */
import { validateClassPack, createCatalog } from './classes-catalog.js';

const DEFAULT_ROOT = 'js/data/classes/';

async function fetchJson(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' em ' + url);
  return response.json();
}

// Baixa o manifesto e os pacotes; devolve o catálogo pronto para uso.
export async function loadClassesCatalog(root) {
  const base = root || DEFAULT_ROOT;
  const manifest = await fetchJson(base + 'manifest.json');
  const packs = [];

  for (const entry of manifest.packs || []) {
    try {
      const pack = await fetchJson(base + entry.file);
      const validated = validateClassPack(pack);
      validated.errors = validated.errors.map(function (message) {
        return 'pacote ' + entry.id + ': ' + message;
      });
      packs.push(validated);
    } catch (error) {
      packs.push({
        id: entry.id,
        meta: entry.meta || null,
        classes: [],
        errors: ['pacote ' + entry.id + ' não carregou: ' + error.message]
      });
    }
  }

  return createCatalog(packs);
}

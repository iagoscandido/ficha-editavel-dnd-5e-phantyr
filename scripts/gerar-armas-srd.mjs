/*
 * Gera js/data/armas-srd-2024.js com as armas do SRD 5.2 (D&D 2024) a partir da API Open5e v2.
 * Uso: node scripts/gerar-armas-srd.mjs
 * Não roda em runtime no app; o snapshot gerado é versionado no repositório.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const outputFile = join(rootDir, 'js/data/armas-srd-2024.js');
const apiBase = 'https://api.open5e.com/v2/weapons/';
const query = new URLSearchParams({
  document__key__in: 'srd-2024',
  limit: '100',
  ordering: 'name'
});

function slimProperty(entry) {
  const property = entry.property || {};
  return {
    name: property.name || '',
    type: property.type || '',
    desc: property.desc || '',
    detail: entry.detail || ''
  };
}

function slimWeapon(weapon) {
  return {
    key: weapon.key,
    name: weapon.name,
    damageDice: weapon.damage_dice || '',
    damageType: weapon.damage_type ? weapon.damage_type.name : '',
    range: weapon.range === null || weapon.range === undefined ? 0 : weapon.range,
    longRange: weapon.long_range === null || weapon.long_range === undefined ? 0 : weapon.long_range,
    distanceUnit: weapon.distance_unit || 'feet',
    isSimple: Boolean(weapon.is_simple),
    isImprovised: Boolean(weapon.is_improvised),
    properties: (weapon.properties || []).map(slimProperty)
  };
}

async function fetchAllWeapons() {
  const weapons = [];
  let url = apiBase + '?' + query.toString();
  let documentMeta = null;

  while (url) {
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    if (!response.ok) {
      throw new Error('Falha ao consultar a Open5e: HTTP ' + response.status + ' em ' + url);
    }
    const page = await response.json();
    for (const weapon of page.results || []) {
      weapons.push(slimWeapon(weapon));
      if (!documentMeta && weapon.document) {
        documentMeta = {
          key: weapon.document.key,
          name: weapon.document.name,
          publisher: weapon.document.publisher ? weapon.document.publisher.name : '',
          permalink: weapon.document.permalink || ''
        };
      }
    }
    url = page.next;
  }

  weapons.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return { weapons, documentMeta };
}

function buildFile(weapons, documentMeta) {
  const digest = createHash('sha256').update(JSON.stringify(weapons)).digest('hex').slice(0, 12);
  const meta = {
    source: documentMeta ? documentMeta.name : 'System Reference Document 5.2',
    sourceKey: documentMeta ? documentMeta.key : 'srd-2024',
    publisher: documentMeta ? documentMeta.publisher : 'Wizards of the Coast',
    license: 'CC-BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    sourceUrl: documentMeta && documentMeta.permalink ? documentMeta.permalink : 'https://dnd.wizards.com/resources/systems-reference-document',
    api: 'https://api.open5e.com/v2/weapons/',
    via: 'Open5e (https://open5e.com)',
    weaponCount: weapons.length,
    generatedAt: new Date().toISOString().slice(0, 10),
    digest
  };
  const lines = [
    '/*',
    ' * Snapshot do catálogo de armas — ' + meta.source + ' (' + meta.sourceKey + ').',
    ' * Textos e dados: © ' + meta.publisher + ', licenciados em ' + meta.license + ' (' + meta.licenseUrl + ').',
    ' * Fonte: ' + meta.sourceUrl,
    ' * Obtido via API ' + meta.api + ' — ' + meta.via + '.',
    ' * Gerado por scripts/gerar-armas-srd.mjs em ' + meta.generatedAt + ' (resumo ' + meta.digest + '). Não edite manualmente.',
    ' * Formato: script clássico IIFE para funcionar via file://, sem fetch.',
    ' */',
    '(function (root) {',
    "  'use strict';",
    '  var Ficha = (root.Ficha = root.Ficha || {});',
    '  Ficha.SRD_WEAPONS_META = ' + JSON.stringify(meta) + ';',
    '  Ficha.SRD_WEAPONS = [',
    weapons.map((weapon) => '    ' + JSON.stringify(weapon)).join(',\n'),
    '  ];',
    "})(typeof window !== 'undefined' ? window : globalThis);",
    ''
  ];
  return lines.join('\n');
}

const { weapons, documentMeta } = await fetchAllWeapons();
if (weapons.length === 0) {
  throw new Error('Nenhuma arma retornada pela Open5e.');
}
if (new Set(weapons.map((weapon) => weapon.name)).size !== weapons.length) {
  throw new Error('Há nomes de arma duplicados no snapshot.');
}
mkdirSync(dirname(outputFile), { recursive: true });
writeFileSync(outputFile, buildFile(weapons, documentMeta), 'utf8');
console.log('Gerado ' + outputFile + ' com ' + weapons.length + ' armas.');

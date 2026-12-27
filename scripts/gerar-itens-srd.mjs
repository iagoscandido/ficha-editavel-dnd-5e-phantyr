/*
 * Gera js/data/itens-srd-2024.js e js/data/itens-magicos-srd-2024.js com os itens do SRD 5.2 (D&D 2024)
 * a partir da API Open5e v2.
 * Uso: node scripts/gerar-itens-srd.mjs
 * Não roda em runtime no app; os snapshots gerados são versionados no repositório.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = join(rootDir, 'js/data');
const apiBase = 'https://api.open5e.com/v2/';

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function slimWeapon(weapon) {
  if (!weapon) return null;
  return {
    name: weapon.name || '',
    damageDice: weapon.damage_dice || '',
    damageType: weapon.damage_type ? weapon.damage_type.name || '' : '',
    properties: (weapon.properties || []).map((entry) => {
      const property = entry.property || {};
      return {
        name: property.name || '',
        type: property.type || '',
        label: (property.name || '') + (entry.detail ? ' (' + entry.detail + ')' : '')
      };
    })
  };
}

function slimArmor(armor) {
  if (!armor) return null;
  return {
    name: armor.name || '',
    category: armor.category || '',
    acDisplay: armor.ac_display || '',
    strengthRequired: armor.strength_score_required === null || armor.strength_score_required === undefined
      ? null
      : armor.strength_score_required,
    stealthDisadvantage: Boolean(armor.grants_stealth_disadvantage)
  };
}

function slimItem(entry, kind) {
  return {
    key: entry.key,
    name: entry.name,
    kind,
    category: entry.category ? entry.category.name || '' : '',
    rarity: entry.rarity ? entry.rarity.name || '' : '',
    weight: toNumber(entry.weight),
    weightUnit: entry.weight_unit || 'lb',
    costGp: entry.cost === null || entry.cost === undefined ? null : toNumber(entry.cost),
    requiresAttunement: Boolean(entry.requires_attunement),
    attunementDetail: entry.attunement_detail || '',
    desc: entry.desc || '',
    weapon: slimWeapon(entry.weapon),
    armor: slimArmor(entry.armor)
  };
}

async function fetchAll(endpoint) {
  const query = new URLSearchParams({
    document__key__in: 'srd-2024',
    limit: '100',
    ordering: 'name'
  });
  const entries = [];
  let url = apiBase + endpoint + '/?' + query.toString();
  let documentMeta = null;

  while (url) {
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    if (!response.ok) {
      throw new Error('Falha ao consultar a Open5e: HTTP ' + response.status + ' em ' + url);
    }
    const page = await response.json();
    for (const entry of page.results || []) {
      entries.push(entry);
      if (!documentMeta && entry.document) {
        documentMeta = {
          key: entry.document.key,
          name: entry.document.name,
          publisher: entry.document.publisher ? entry.document.publisher.name : '',
          permalink: entry.document.permalink || ''
        };
      }
    }
    url = page.next;
  }

  entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return { entries, documentMeta };
}

function buildFile({ items, documentMeta, endpoint, constantName, label }) {
  const digest = createHash('sha256').update(JSON.stringify(items)).digest('hex').slice(0, 12);
  const meta = {
    source: documentMeta ? documentMeta.name : 'System Reference Document 5.2',
    sourceKey: documentMeta ? documentMeta.key : 'srd-2024',
    publisher: documentMeta ? documentMeta.publisher : 'Wizards of the Coast',
    license: 'CC-BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    sourceUrl: documentMeta && documentMeta.permalink ? documentMeta.permalink : 'https://dnd.wizards.com/resources/systems-reference-document',
    api: apiBase + endpoint + '/',
    via: 'Open5e (https://open5e.com)',
    itemCount: items.length,
    generatedAt: new Date().toISOString().slice(0, 10),
    digest
  };
  const lines = [
    '/*',
    ' * Snapshot do catálogo de ' + label + ' — ' + meta.source + ' (' + meta.sourceKey + ').',
    ' * Textos e dados: © ' + meta.publisher + ', licenciados em ' + meta.license + ' (' + meta.licenseUrl + ').',
    ' * Fonte: ' + meta.sourceUrl,
    ' * Obtido via API ' + meta.api + ' — ' + meta.via + '.',
    ' * Gerado por scripts/gerar-itens-srd.mjs em ' + meta.generatedAt + ' (resumo ' + meta.digest + '). Não edite manualmente.',
    ' * Formato: script clássico IIFE para funcionar via file://, sem fetch.',
    ' */',
    '(function (root) {',
    "  'use strict';",
    '  var Ficha = (root.Ficha = root.Ficha || {});',
    '  Ficha.' + constantName + '_META = ' + JSON.stringify(meta) + ';',
    '  Ficha.' + constantName + ' = [',
    items.map((item) => '    ' + JSON.stringify(item)).join(',\n'),
    '  ];',
    "})(typeof window !== 'undefined' ? window : globalThis);",
    ''
  ];
  return lines.join('\n');
}

function validate(items, label) {
  if (items.length === 0) throw new Error('Nenhum item retornado para ' + label + '.');
  if (new Set(items.map((item) => item.name)).size !== items.length) {
    throw new Error('Há nomes duplicados em ' + label + '.');
  }
}

const common = await fetchAll('items');
const magic = await fetchAll('magicitems');

const items = common.entries.map((entry) => slimItem(entry, 'item'));
const magicItems = magic.entries.map((entry) => slimItem(entry, 'magic'));
validate(items, 'itens');
validate(magicItems, 'itens mágicos');
validate(items.concat(magicItems), 'catálogo completo');

mkdirSync(dataDir, { recursive: true });
const itemsFile = join(dataDir, 'itens-srd-2024.js');
const magicFile = join(dataDir, 'itens-magicos-srd-2024.js');
writeFileSync(itemsFile, buildFile({
  items,
  documentMeta: common.documentMeta,
  endpoint: 'items',
  constantName: 'SRD_ITEMS',
  label: 'itens'
}), 'utf8');
writeFileSync(magicFile, buildFile({
  items: magicItems,
  documentMeta: magic.documentMeta,
  endpoint: 'magicitems',
  constantName: 'SRD_MAGIC_ITEMS',
  label: 'itens mágicos'
}), 'utf8');
console.log('Gerado ' + itemsFile + ' com ' + items.length + ' itens.');
console.log('Gerado ' + magicFile + ' com ' + magicItems.length + ' itens mágicos.');

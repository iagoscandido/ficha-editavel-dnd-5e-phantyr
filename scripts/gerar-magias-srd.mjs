/*
 * Gera js/data/magias-srd-2024.js com as magias do SRD 5.2 (D&D 2024) a partir da API Open5e v2.
 * Uso: node scripts/gerar-magias-srd.mjs
 * Não roda em runtime no app; o snapshot gerado é versionado no repositório.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const outputFile = join(rootDir, 'js/data/magias-srd-2024.js');
const apiBase = 'https://api.open5e.com/v2/spells/';
const query = new URLSearchParams({
  document__key__in: 'srd-2024',
  limit: '100',
  ordering: 'level,name'
});

function slimSpell(spell) {
  return {
    key: spell.key,
    name: spell.name,
    level: spell.level,
    school: spell.school ? spell.school.name : '',
    classes: (spell.classes || []).map((item) => item.name),
    castingTime: spell.casting_time || '',
    rangeText: spell.range_text || '',
    duration: spell.duration || '',
    concentration: Boolean(spell.concentration),
    ritual: Boolean(spell.ritual),
    verbal: Boolean(spell.verbal),
    somatic: Boolean(spell.somatic),
    material: Boolean(spell.material),
    materialSpecified: spell.material_specified || '',
    materialCost: spell.material_cost || '',
    materialConsumed: Boolean(spell.material_consumed),
    targetType: spell.target_type || '',
    targetCount: spell.target_count === null || spell.target_count === undefined ? null : spell.target_count,
    savingThrow: spell.saving_throw_ability || '',
    attackRoll: Boolean(spell.attack_roll),
    damageRoll: spell.damage_roll || '',
    damageTypes: spell.damage_types || [],
    shapeType: spell.shape_type || '',
    shapeSize: spell.shape_size === null || spell.shape_size === undefined ? null : spell.shape_size,
    shapeSizeUnit: spell.shape_size_unit || '',
    desc: spell.desc || '',
    higherLevel: spell.higher_level || '',
    castingOptions: (spell.casting_options || []).map((option) => ({
      type: option.type,
      damageRoll: option.damage_roll || '',
      targetCount: option.target_count === null || option.target_count === undefined ? null : option.target_count,
      duration: option.duration || '',
      range: option.range === null || option.range === undefined ? null : option.range,
      concentration: option.concentration === null || option.concentration === undefined ? null : option.concentration,
      shapeSize: option.shape_size === null || option.shape_size === undefined ? null : option.shape_size,
      desc: option.desc || ''
    }))
  };
}

async function fetchAllSpells() {
  const spells = [];
  let url = apiBase + '?' + query.toString();
  let documentMeta = null;

  while (url) {
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    if (!response.ok) {
      throw new Error('Falha ao consultar a Open5e: HTTP ' + response.status + ' em ' + url);
    }
    const page = await response.json();
    for (const spell of page.results || []) {
      spells.push(slimSpell(spell));
      if (!documentMeta && spell.document) {
        documentMeta = {
          key: spell.document.key,
          name: spell.document.name,
          displayName: spell.document.display_name || spell.document.name,
          publisher: spell.document.publisher ? spell.document.publisher.name : '',
          permalink: spell.document.permalink || ''
        };
      }
    }
    url = page.next;
  }

  spells.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'en'));
  return { spells, documentMeta };
}

function buildFile(spells, documentMeta) {
  const digest = createHash('sha256').update(JSON.stringify(spells)).digest('hex').slice(0, 12);
  const meta = {
    source: documentMeta ? documentMeta.name : 'System Reference Document 5.2',
    sourceKey: documentMeta ? documentMeta.key : 'srd-2024',
    publisher: documentMeta ? documentMeta.publisher : 'Wizards of the Coast',
    license: 'CC-BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    sourceUrl: documentMeta && documentMeta.permalink ? documentMeta.permalink : 'https://dnd.wizards.com/resources/systems-reference-document',
    api: 'https://api.open5e.com/v2/spells/',
    via: 'Open5e (https://open5e.com)',
    spellCount: spells.length,
    generatedAt: new Date().toISOString().slice(0, 10),
    digest
  };
  const lines = [
    '/*',
    ' * Snapshot do catálogo de magias — ' + meta.source + ' (' + meta.sourceKey + ').',
    ' * Textos e dados: © ' + meta.publisher + ', licenciados em ' + meta.license + ' (' + meta.licenseUrl + ').',
    ' * Fonte: ' + meta.sourceUrl,
    ' * Obtido via API ' + meta.api + ' — ' + meta.via + '.',
    ' * Gerado por scripts/gerar-magias-srd.mjs em ' + meta.generatedAt + ' (resumo ' + meta.digest + '). Não edite manualmente.',
    ' * Formato: script clássico IIFE para funcionar via file://, sem fetch.',
    ' */',
    '(function (root) {',
    "  'use strict';",
    '  var Ficha = (root.Ficha = root.Ficha || {});',
    '  Ficha.SRD_SPELLS_META = ' + JSON.stringify(meta) + ';',
    '  Ficha.SRD_SPELLS = [',
    spells.map((spell) => '    ' + JSON.stringify(spell)).join(',\n'),
    '  ];',
    "})(typeof window !== 'undefined' ? window : globalThis);",
    ''
  ];
  return lines.join('\n');
}

const { spells, documentMeta } = await fetchAllSpells();
if (spells.length === 0) {
  throw new Error('Nenhuma magia retornada pela Open5e.');
}
const uniqueNames = new Set(spells.map((spell) => spell.name));
if (uniqueNames.size !== spells.length) {
  throw new Error('Há nomes de magia duplicados no snapshot.');
}
mkdirSync(dirname(outputFile), { recursive: true });
writeFileSync(outputFile, buildFile(spells, documentMeta), 'utf8');
console.log('Gerado ' + outputFile + ' com ' + spells.length + ' magias.');

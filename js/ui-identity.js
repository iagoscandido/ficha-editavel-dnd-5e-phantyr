/*
 * Selects estáticos, perícias e subclasse da Identidade.
 */
import * as rules from './rules.js';
import { classes } from './classes-store.js';
import { query, queryAll, escapeHtml } from './dom.js';
import { optionList } from './ui-cells.js';

function populateSelects() {
  var classOptions = classes.all().map(function (cls) {
    return { value: cls.key, label: cls.label };
  });
  var abilities = rules.ABILITIES.map(function (ability) {
    return { value: ability.key, label: ability.label + ' (' + ability.short + ')' };
  });
  var sizes = rules.SIZES.map(function (size) {
    return { value: size, label: size };
  });
  var alignments = rules.ALIGNMENTS.map(function (alignment) {
    return { value: alignment, label: alignment };
  });

  var sources = {
    classes: optionList(classOptions, '— Nenhuma —'),
    abilities: optionList(abilities, '— Nenhuma —'),
    sizes: optionList(sizes, ''),
    alignments: optionList(alignments, '—')
  };

  queryAll('select[data-options]').forEach(function (select) {
    select.innerHTML = sources[select.dataset.options] || '';
  });
}

function renderSkills() {
  var container = query('#skills-list');
  container.innerHTML = rules.SKILLS.map(function (skill) {
    return (
      '<div class="skills-row">' +
        '<span class="skills-row__name">' + escapeHtml(skill.label) + '</span>' +
        '<span class="skills-row__ability">' + rules.ABILITY_LABELS[skill.ability].slice(0, 3).toUpperCase() + '</span>' +
        '<span class="skills-row__check"><input type="checkbox" class="checkbox" data-skill-prof="' + skill.key + '" aria-label="Proficiência em ' + escapeHtml(skill.label) + '"></span>' +
        '<span class="skills-row__check"><input type="checkbox" class="checkbox" data-skill-expertise="' + skill.key + '" aria-label="Especialização em ' + escapeHtml(skill.label) + '"></span>' +
        '<span class="skills-row__bonus" data-output="skill-' + skill.key + '">+0</span>' +
      '</div>'
    );
  }).join('');
}


function renderSubclass(state) {
  var select = query('[data-subclass-select]');
  var custom = query('#f-subclasse-outra');
  if (!select || !custom) return;
  var catalog = classes;
  var customValue = catalog.CUSTOM_VALUE;
  var classKey = state.identity.classe || '';
  var value = state.identity.subclasse || '';

  if (!classKey) {
    select.innerHTML = '<option value="">Escolha a classe primeiro</option>';
    select.disabled = true;
    select.value = '';
    custom.hidden = !value;
    custom.value = value;
    return;
  }

  var options = catalog ? catalog.forClass(classKey) : [];
  var html = '<option value="">— Selecione —</option>';
  options.forEach(function (name) {
    html += '<option value="' + escapeHtml(name) + '">' + escapeHtml(name) + '</option>';
  });
  html += '<option value="' + customValue + '">Outra (texto livre)</option>';
  select.innerHTML = html;
  select.disabled = false;

  var isCatalog = options.indexOf(value) !== -1;
  var isCustom = Boolean(value) && !isCatalog;
  select.value = isCustom ? customValue : (isCatalog ? value : '');
  custom.hidden = !isCustom;
  custom.value = isCustom ? value : '';
}

export {
  populateSelects,
  renderSkills,
  renderSubclass
};

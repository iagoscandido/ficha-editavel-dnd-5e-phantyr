/*
 * Camada de DOM: preenche campos, desenha listas dinâmicas, perícias e círculos de magia,
 * atualiza valores derivados e controla abas e avisos. Não grava estado.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});
  var rules = Ficha.rules;
  var calc = Ficha.calc;

  var TAB_KEYS = ['identidade', 'atributos', 'pericias', 'magias', 'ataques', 'caracteristicas', 'inventario', 'anotacoes'];
  var CIRCLES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  var toastTimer = null;

  function query(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function queryAll(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }

  function getPath(object, path) {
    return path.split('.').reduce(function (current, key) {
      return current === null || current === undefined ? undefined : current[key];
    }, object);
  }

  function setPath(object, path, value) {
    var keys = path.split('.');
    var last = keys.pop();
    var target = keys.reduce(function (current, key) {
      return current[key];
    }, object);
    target[last] = value;
  }

  function formatPounds(value) {
    return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(value) + ' lb';
  }

  function ordinal(circle) {
    return circle + 'º';
  }

  // ---------------------------------------------------------------------------
  // Selects estáticos
  // ---------------------------------------------------------------------------

  function optionList(items, placeholder) {
    var html = placeholder ? '<option value="">' + escapeHtml(placeholder) + '</option>' : '';
    items.forEach(function (item) {
      html += '<option value="' + escapeHtml(item.value) + '">' + escapeHtml(item.label) + '</option>';
    });
    return html;
  }

  function populateSelects() {
    var classes = rules.CLASSES.map(function (cls) {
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
      classes: optionList(classes, '— Nenhuma —'),
      abilities: optionList(abilities, '— Nenhuma —'),
      sizes: optionList(sizes, ''),
      alignments: optionList(alignments, '—')
    };

    queryAll('select[data-options]').forEach(function (select) {
      select.innerHTML = sources[select.dataset.options] || '';
    });
  }

  // ---------------------------------------------------------------------------
  // Perícias
  // ---------------------------------------------------------------------------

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

  function syncSkills(state) {
    rules.SKILLS.forEach(function (skill) {
      var tier = calc.toNumber(state.skills[skill.key], 0);
      var profBox = query('[data-skill-prof="' + skill.key + '"]');
      var expertiseBox = query('[data-skill-expertise="' + skill.key + '"]');
      profBox.checked = tier >= 1;
      expertiseBox.checked = tier >= 2;
      expertiseBox.disabled = tier < 1;
    });
  }

  // ---------------------------------------------------------------------------
  // Listas dinâmicas
  // ---------------------------------------------------------------------------

  function fieldCell(label, control) {
    return '<div class="field"><span class="field-label">' + escapeHtml(label) + '</span>' + control + '</div>';
  }

  function removeButton(list, index, label) {
    return '<button type="button" class="btn btn--small btn--ghost row-remove" data-remove-list="' + list + '" data-index="' + index + '" aria-label="Remover ' + escapeHtml(label) + '">✕</button>';
  }

  function textCell(list, index, field, value, label, extraClass, extraAttrs) {
    return (
      '<input class="input input--small' + (extraClass ? ' ' + extraClass : '') + '" type="text"' +
      ' data-list="' + list + '" data-index="' + index + '" data-field="' + field + '"' +
      ' value="' + escapeHtml(value) + '" aria-label="' + escapeHtml(label) + '"' + (extraAttrs ? ' ' + extraAttrs : '') + ' autocomplete="off">'
    );
  }

  function numberCell(list, index, field, value, label, options) {
    var min = options && options.min !== undefined ? ' min="' + options.min + '"' : '';
    var step = options && options.step ? ' step="' + options.step + '"' : '';
    return (
      '<input class="input input--small input--number' + (options && options.plain ? ' input--plain' : '') + '" type="number"' + min + step +
      ' data-list="' + list + '" data-index="' + index + '" data-field="' + field + '" data-number' +
      ' value="' + escapeHtml(value) + '" aria-label="' + escapeHtml(label) + '">'
    );
  }

  function renderAttackRow(attack, index) {
    var position = index + 1;
    var nameInput = textCell('attacks', index, 'nome', attack.nome, 'Nome do ataque ' + position, '', 'list="weapon-options"');
    return (
      '<div class="attack-entry" data-attack-entry="' + index + '">' +
        '<div class="dynamic-row dynamic-row--attack">' +
          fieldCell('Ataque', nameInput) +
          fieldCell('Bônus', textCell('attacks', index, 'bonus', attack.bonus, 'Bônus de ataque ' + position, 'input--number')) +
          fieldCell('Dano', textCell('attacks', index, 'dano', attack.dano, 'Dano ' + position)) +
          fieldCell('Tipo', textCell('attacks', index, 'tipo', attack.tipo, 'Tipo de dano ' + position)) +
          fieldCell('Propriedades', textCell('attacks', index, 'propriedades', attack.propriedades, 'Propriedades ' + position)) +
          fieldCell('Maestria', textCell('attacks', index, 'maestria', attack.maestria, 'Maestria ' + position)) +
          removeButton('attacks', index, 'ataque ' + position) +
        '</div>' +
        '<div class="weapon-detail" data-weapon-detail hidden></div>' +
      '</div>'
    );
  }

  function weaponDatalist() {
    var catalog = Ficha.weaponsCatalog;
    var options = catalog ? catalog.all().map(function (weapon) {
      return '<option value="' + escapeHtml(weapon.name) + '" label="' + escapeHtml(catalog.optionLabel(weapon)) + '"></option>';
    }).join('') : '';
    return '<datalist id="weapon-options" data-weapon-options="true">' + options + '</datalist>';
  }

  function renderWeaponDetail(index, name) {
    var catalog = Ficha.weaponsCatalog;
    var entry = query('[data-attack-entry="' + index + '"]');
    if (!entry) return;
    var panel = query('[data-weapon-detail]', entry);
    if (!panel) return;
    var weapon = catalog ? catalog.byName(name) : null;
    if (!weapon) {
      panel.hidden = true;
      panel.innerHTML = '';
      return;
    }

    var defaults = catalog.attackDefaults(weapon);
    var facts = [];
    if (weapon.damageDice || weapon.damageType) facts.push(['Dano', [weapon.damageDice, weapon.damageType].filter(Boolean).join(' ')]);
    var range = catalog.rangeText(weapon);
    if (range) facts.push(['Alcance', range]);
    if (defaults.propriedades) facts.push(['Propriedades', defaults.propriedades]);
    if (defaults.maestria) facts.push(['Maestria', defaults.maestria]);
    facts.push(['Classe', catalog.weaponClass(weapon)]);

    var factsHtml = facts.map(function (fact) {
      return '<div class="spell-detail__fact"><dt>' + escapeHtml(fact[0]) + '</dt><dd>' + escapeHtml(fact[1]) + '</dd></div>';
    }).join('');

    var propertiesHtml = (weapon.properties || []).map(function (property) {
      var title = catalog.propertyLabel(property) + (catalog.isMastery(property) ? ' — Maestria' : '');
      return '<li class="weapon-detail__prop"><span class="weapon-detail__prop-name">' + escapeHtml(title) + '</span>' +
        (property.desc ? ' ' + escapeHtml(property.desc) : '') + '</li>';
    }).join('');

    panel.innerHTML =
      '<p class="spell-detail__meta">' + escapeHtml(catalog.summary(weapon)) + '</p>' +
      '<dl class="spell-detail__facts">' + factsHtml + '</dl>' +
      (propertiesHtml ? '<ul class="weapon-detail__props">' + propertiesHtml + '</ul>' : '') +
      '<p class="spell-detail__source">Texto original do SRD 2024, em inglês. Distâncias em metros pela aproximação de D&D: 5 pés = 1,5 m e 1 milha = 1,5 km.</p>';
    panel.hidden = false;
  }

  function syncAttackFields(index, attack) {
    ['nome', 'dano', 'tipo', 'propriedades', 'maestria'].forEach(function (field) {
      var input = query('input[data-list="attacks"][data-index="' + index + '"][data-field="' + field + '"]');
      if (input) input.value = attack[field] === null || attack[field] === undefined ? '' : attack[field];
    });
  }

  function itemDatalist() {
    var catalog = Ficha.itemsCatalog;
    var options = catalog ? catalog.all().map(function (item) {
      return '<option value="' + escapeHtml(item.name) + '" label="' + escapeHtml(catalog.optionLabel(item)) + '"></option>';
    }).join('') : '';
    return '<datalist id="item-options" data-item-options="true">' + options + '</datalist>';
  }

  function renderItemDetail(index, name) {
    var catalog = Ficha.itemsCatalog;
    var entry = query('[data-item-entry="' + index + '"]');
    if (!entry) return;
    var panel = query('[data-item-detail]', entry);
    if (!panel) return;
    var item = catalog ? catalog.byName(name) : null;
    if (!item) {
      panel.hidden = true;
      panel.innerHTML = '';
      return;
    }

    var factsHtml = catalog.facts(item).map(function (fact) {
      return '<div class="spell-detail__fact"><dt>' + escapeHtml(fact[0]) + '</dt><dd>' + escapeHtml(fact[1]) + '</dd></div>';
    }).join('');
    var summary = catalog.summary(item);

    panel.innerHTML =
      (summary ? '<p class="spell-detail__meta">' + escapeHtml(summary) + '</p>' : '') +
      (factsHtml ? '<dl class="spell-detail__facts">' + factsHtml + '</dl>' : '') +
      (item.desc ? '<p class="spell-detail__desc">' + escapeHtml(item.desc) + '</p>' : '') +
      '<p class="spell-detail__source">Texto original do SRD 2024, em inglês.</p>';
    panel.hidden = false;
  }

  function syncItemFields(index, item) {
    ['nome', 'peso', 'notas'].forEach(function (field) {
      var input = query('[data-list="inventory"][data-index="' + index + '"][data-field="' + field + '"]');
      if (input) input.value = item[field] === null || item[field] === undefined ? '' : item[field];
    });
  }

  function renderFeatureRow(feature, index) {
    var position = index + 1;
    return (
      '<div class="dynamic-row dynamic-row--feature">' +
        fieldCell('Nome', textCell('features', index, 'nome', feature.nome, 'Nome da característica ' + position)) +
        fieldCell('Origem', textCell('features', index, 'origem', feature.origem, 'Origem da característica ' + position)) +
        fieldCell('Descrição', '<textarea class="textarea" rows="2" data-list="features" data-index="' + index + '" data-field="descricao" aria-label="Descrição da característica ' + position + '">' + escapeHtml(feature.descricao) + '</textarea>') +
        removeButton('features', index, 'característica ' + position) +
      '</div>'
    );
  }

  function renderInventoryRow(item, index) {
    var position = index + 1;
    var nameInput = textCell('inventory', index, 'nome', item.nome, 'Nome do item ' + position, '', 'list="item-options"');
    return (
      '<div class="item-entry" data-item-entry="' + index + '">' +
        '<div class="dynamic-row dynamic-row--inventory">' +
          fieldCell('Item', nameInput) +
          fieldCell('Qtd.', numberCell('inventory', index, 'qtd', item.qtd, 'Quantidade do item ' + position, { min: 0, step: 1, plain: true })) +
          fieldCell('Peso (lb)', numberCell('inventory', index, 'peso', item.peso, 'Peso unitário do item ' + position, { min: 0, step: 'any', plain: true })) +
          fieldCell('Notas', textCell('inventory', index, 'notas', item.notas, 'Notas do item ' + position)) +
          removeButton('inventory', index, 'item ' + position) +
        '</div>' +
        '<div class="item-detail" data-item-detail hidden></div>' +
      '</div>'
    );
  }

  function renderList(state, listName) {
    var config = {
      attacks: { container: '#attacks-list', render: renderAttackRow, empty: 'Nenhum ataque cadastrado. Use “Adicionar ataque”.' },
      features: { container: '#features-list', render: renderFeatureRow, empty: 'Nenhuma característica ou talento cadastrado.' },
      inventory: { container: '#inventory-list', render: renderInventoryRow, empty: 'Inventário vazio. Use “Adicionar item”.' }
    }[listName];

    var container = query(config.container);
    var catalogs = {
      attacks: { attribute: '[data-weapon-options]', datalist: weaponDatalist, detail: renderWeaponDetail },
      inventory: { attribute: '[data-item-options]', datalist: itemDatalist, detail: renderItemDetail }
    };
    var catalog = catalogs[listName];
    if (catalog) {
      var oldDatalist = query(catalog.attribute);
      if (oldDatalist) oldDatalist.parentNode.removeChild(oldDatalist);
    }
    var items = state[listName] || [];
    if (items.length === 0) {
      container.innerHTML = '<p class="empty-state">' + config.empty + '</p>';
      return;
    }
    container.innerHTML = items.map(config.render).join('');
    if (catalog) {
      container.insertAdjacentHTML('afterend', catalog.datalist());
      items.forEach(function (row, index) {
        catalog.detail(index, row.nome);
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Magias
  // ---------------------------------------------------------------------------

  function spellLine(listName, index, value) {
    return (
      '<div class="spell-entry" data-spell-entry="' + listName + '-' + index + '">' +
        '<div class="dynamic-row dynamic-row--spell">' +
          '<span class="row-index">' + (index + 1) + '.</span>' +
          '<input class="input input--small input--plain" type="text" data-list="' + listName + '" data-index="' + index + '"' +
          ' list="spell-options-' + listName + '" value="' + escapeHtml(value) + '" aria-label="Magia ' + (index + 1) + '" autocomplete="off">' +
          '<button type="button" class="btn btn--small btn--ghost row-remove" data-remove-list="' + listName + '" data-index="' + index + '" aria-label="Remover magia ' + (index + 1) + '">✕</button>' +
        '</div>' +
        '<div class="spell-detail" data-spell-detail hidden></div>' +
      '</div>'
    );
  }

  function spellDatalist(listName) {
    var catalog = Ficha.spellsCatalog;
    var level = listName === 'truques' ? 0 : calc.toNumber(listName.split('-')[1], 0);
    var spells = catalog ? catalog.byLevel(level) : [];
    var options = spells.map(function (spell) {
      return '<option value="' + escapeHtml(spell.name) + '" label="' + escapeHtml(catalog.optionLabel(spell)) + '"></option>';
    }).join('');
    return '<datalist id="spell-options-' + listName + '" data-spell-options="' + listName + '">' + options + '</datalist>';
  }

  function renderSpellDetail(listName, index, value) {
    var catalog = Ficha.spellsCatalog;
    var entry = query('[data-spell-entry="' + listName + '-' + index + '"]');
    if (!entry) return;
    var panel = query('[data-spell-detail]', entry);
    if (!panel) return;
    var spell = catalog ? catalog.byName(value) : null;
    if (!spell) {
      panel.hidden = true;
      panel.innerHTML = '';
      return;
    }

    var meta = [catalog.formatLevel(spell.level), spell.school].concat(spell.classes || []).filter(Boolean);
    var facts = [];
    if (spell.castingTime) facts.push(['Tempo de conjuração', spell.castingTime]);
    if (spell.rangeText) facts.push(['Alcance', catalog.metricRange(spell.rangeText)]);
    var area = catalog.metricArea(spell);
    if (area) facts.push(['Área', area]);
    if (spell.duration) facts.push(['Duração', spell.duration + (spell.concentration ? ' (concentração)' : '') + (spell.ritual ? ' · ritual' : '')]);
    var components = catalog.components(spell);
    if (components) facts.push(['Componentes', components]);
    var effect = [];
    if (spell.attackRoll) effect.push('ataque');
    if (spell.savingThrow) effect.push('salvaguarda de ' + spell.savingThrow);
    if (spell.damageRoll) effect.push(spell.damageRoll + (spell.damageTypes && spell.damageTypes.length ? ' (' + spell.damageTypes.join(', ') + ')' : ''));
    if (effect.length) facts.push(['Efeito', effect.join(' · ')]);

    var factsHtml = facts.map(function (fact) {
      return '<div class="spell-detail__fact"><dt>' + escapeHtml(fact[0]) + '</dt><dd>' + escapeHtml(fact[1]) + '</dd></div>';
    }).join('');

    panel.innerHTML =
      '<p class="spell-detail__meta">' + escapeHtml(meta.join(' · ')) + '</p>' +
      '<dl class="spell-detail__facts">' + factsHtml + '</dl>' +
      '<p class="spell-detail__desc">' + escapeHtml(spell.desc) + '</p>' +
      (spell.higherLevel ? '<p class="spell-detail__higher"><strong>Em círculos superiores:</strong> ' + escapeHtml(catalog.annotateDistances(spell.higherLevel)) + '</p>' : '') +
      '<p class="spell-detail__source">Texto original do SRD 2024, em inglês. Distâncias em metros pela aproximação de D&D: 5 pés = 1,5 m e 1 milha = 1,5 km.</p>';
    panel.hidden = false;
  }

  function renderSpellLines(state, listName) {
    var lines = listName === 'truques' ? state.spells.truques : state.spells.circulos[listName.split('-')[1]].lista;
    var container = query('[data-spell-lines="' + listName + '"]');
    if (!container) return;
    container.innerHTML = (lines || []).map(function (value, index) {
      return spellLine(listName, index, value);
    }).join('');
    var oldList = query('[data-spell-options="' + listName + '"]');
    if (oldList) oldList.parentNode.removeChild(oldList);
    container.insertAdjacentHTML('afterend', spellDatalist(listName));
    (lines || []).forEach(function (value, index) {
      renderSpellDetail(listName, index, value);
    });
  }

  function renderSpellCircles() {
    query('#spell-circles').innerHTML = CIRCLES.map(function (circle) {
      return (
        '<div class="circle-card">' +
          '<div class="circle-card__head">' +
            '<h3 class="circle-card__title">' + ordinal(circle) + ' Círculo</h3>' +
            '<div class="circle-card__slots">' +
              '<label>Gastos <input class="input" type="number" min="0" data-circle-used="' + circle + '" aria-label="Espaços gastos de ' + ordinal(circle) + ' círculo"></label>' +
              '<span>/</span>' +
              '<label>Máx. <input class="input" type="number" min="0" data-circle-max="' + circle + '" aria-label="Espaços máximos de ' + ordinal(circle) + ' círculo"></label>' +
            '</div>' +
          '</div>' +
          '<div class="circle-card__body">' +
            '<div class="dynamic-list" data-spell-lines="circle-' + circle + '"></div>' +
            '<div class="list-actions"><button type="button" class="btn btn--small" data-add-spell="circle-' + circle + '">+ Adicionar magia</button></div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  // ---------------------------------------------------------------------------
  // Preenchimento e sincronização
  // ---------------------------------------------------------------------------

  function renderSubclass(state) {
    var select = query('[data-subclass-select]');
    var custom = query('#f-subclasse-outra');
    if (!select || !custom) return;
    var catalog = Ficha.subclasses;
    var customValue = catalog ? catalog.CUSTOM_VALUE : '__outra__';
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

  function fillForm(state) {
    queryAll('[data-path]').forEach(function (element) {
      var value = getPath(state, element.dataset.path);
      if (element.type === 'checkbox') {
        element.checked = Boolean(value);
      } else {
        element.value = value === null || value === undefined ? '' : value;
      }
    });

    renderSubclass(state);
    renderSkills();
    syncSkills(state);
    renderList(state, 'attacks');
    renderList(state, 'features');
    renderList(state, 'inventory');
    renderSpellCircles();
    renderSpellLines(state, 'truques');
    CIRCLES.forEach(function (circle) {
      renderSpellLines(state, 'circle-' + circle);
    });
    syncSpellSlots(state);
    syncDeathSaves(state);
    refreshDerived(state);
  }

  function syncSpellSlots(state) {
    CIRCLES.forEach(function (circle) {
      var slot = state.spells.circulos[circle];
      var maxInput = query('[data-circle-max="' + circle + '"]');
      var usedInput = query('[data-circle-used="' + circle + '"]');
      if (document.activeElement !== maxInput) maxInput.value = slot.max;
      if (document.activeElement !== usedInput) usedInput.value = slot.gastos;
      usedInput.classList.toggle('input--calc', slot.gastos === 0);
    });
  }

  function syncDeathSaves(state) {
    ['sucessos', 'falhas'].forEach(function (kind) {
      var total = calc.toNumber(state.combat.morte[kind], 0);
      queryAll('[data-death="' + kind + '"]').forEach(function (box) {
        box.checked = calc.toNumber(box.dataset.index, 0) < total;
      });
    });
  }

  function setText(element, text) {
    if (element.textContent === text) return;
    element.textContent = text;
  }

  function setControlValue(element, value) {
    if (!element) return;
    if (document.activeElement === element) return;
    var next = value === null || value === undefined ? '' : String(value);
    if (element.value !== next) element.value = next;
  }

  function derivedOutputs(state) {
    var values = {};
    var identity = state.identity;
    var cls = rules.CLASS_BY_KEY[identity.classe];
    var level = calc.clamp(Math.round(calc.toNumber(identity.nivel, 1)), 1, 20);
    var spellcasting = calc.spellcasting(state);
    var prof = calc.proficiencyBonus(identity.nivel);

    var name = String(identity.nome || '').trim();
    values['summary-name'] = name || 'Sem nome';
    var metaParts = [];
    metaParts.push((cls ? cls.label : 'Sem classe') + ' · Nível ' + level);
    if (String(identity.especie || '').trim()) metaParts.push(identity.especie.trim());
    if (String(identity.antecedente || '').trim()) metaParts.push(identity.antecedente.trim());
    values['summary-meta'] = metaParts.join(' · ');

    values.proficiency = calc.formatModifier(prof);
    values.initiative = calc.formatModifier(calc.initiative(state));
    values['passive-perception'] = String(calc.passivePerception(state));
    values['spell-dc'] = spellcasting ? String(spellcasting.dc) : '—';
    values['spell-attack'] = spellcasting ? calc.formatModifier(spellcasting.attack) : '—';

    rules.ABILITIES.forEach(function (ability) {
      values['mod-' + ability.key] = calc.formatModifier(calc.abilityModifier(state.abilities[ability.key]));
      values['save-' + ability.key] = calc.formatModifier(calc.savingThrowBonus(state, ability.key));
    });

    var trained = 0;
    var experts = 0;
    rules.SKILLS.forEach(function (skill) {
      var tier = calc.toNumber(state.skills[skill.key], 0);
      if (tier >= 1) trained += 1;
      if (tier >= 2) experts += 1;
      values['skill-' + skill.key] = calc.formatModifier(calc.skillBonus(state, skill.key));
    });
    values['trained-skills'] = String(trained);
    values['expert-skills'] = String(experts);

    var hv = state.combat;
    var suggestedAc = calc.suggestedArmorClass(state);
    var manualAc = hv.ac !== '' && hv.ac !== null && hv.ac !== undefined;
    values['ac-hint'] = manualAc ? 'Manual: ' + calc.armorClass(state) + ' · 10 + DES seria ' + suggestedAc : 'Sugestão (10 + DES): ' + suggestedAc;

    var maxHp = calc.maxHitPoints(state);
    var current = calc.toNumber(hv.pvAtual, 0);
    values['hp-current-hint'] = hv.pvAtual === '' || hv.pvAtual === null || hv.pvAtual === undefined
      ? 'Máximo: ' + maxHp
      : 'Máximo: ' + maxHp + (current > maxHp ? ' · acima do máximo' : '');
    var manualHp = hv.pvMaxManual !== '' && hv.pvMaxManual !== null && hv.pvMaxManual !== undefined;
    var average = calc.averageHitPoints(state);
    values['hp-max-hint'] = manualHp
      ? 'Manual · média seria ' + (average === null ? '—' : average)
      : (average === null ? 'Escolha uma classe para calcular' : 'Automático (média da classe): ' + average);

    var totalDice = level;
    var spentDice = calc.clamp(calc.toNumber(hv.dadosVidaGastos, 0), 0, totalDice);
    values['hit-dice'] = (cls ? 'd' + cls.hitDie : 'd—') + ' · ' + (totalDice - spentDice) + '/' + totalDice;
    values['hit-dice-hint'] = cls ? 'Total igual ao nível; gastos: ' + spentDice : 'Escolha uma classe para ver o dado de vida';

    var exhaustion = calc.clamp(calc.toNumber(hv.exaustao, 0), 0, 6);
    values['exhaustion-hint'] = exhaustion === 0 ? 'Sem penalidades' : 'Nível de exaustão ' + exhaustion;
    values['inspiration-hint'] = hv.inspiracao ? 'Ativa' : 'Não ativa';

    var weight = calc.currentWeight(state);
    var capacity = calc.carryingCapacity(state);
    values['weight-current'] = formatPounds(weight);
    values['weight-capacity'] = formatPounds(capacity);
    values['weight-status'] = weight > capacity ? 'Acima da capacidade' : 'Dentro do limite';

    values['pact-hint'] = cls && cls.caster === 'pact'
      ? 'Magia de Pacto: ' + calc.pactMagicFor(level).count + ' espaço(s) de ' + ordinal(calc.pactMagicFor(level).level) + ' círculo — preencha no círculo correspondente.'
      : 'A habilidade vem da classe; troque se for multiclasse. A CD manual vazia usa 8 + proficiência + modificador.';

    return values;
  }

  function syncPathCheckboxes(state) {
    queryAll('[data-path]').forEach(function (element) {
      if (element.type === 'checkbox') element.checked = Boolean(getPath(state, element.dataset.path));
    });
  }

  function refreshDerived(state) {
    var values = derivedOutputs(state);
    queryAll('[data-output]').forEach(function (element) {
      var key = element.dataset.output;
      if (Object.prototype.hasOwnProperty.call(values, key)) setText(element, values[key]);
    });

    syncPathCheckboxes(state);

    var maxHp = calc.maxHitPoints(state);
    setControlValue(query('#f-pv-max'), maxHp);
    var hpCurrentInput = query('#f-pv-atual');
    if (hpCurrentInput) hpCurrentInput.placeholder = String(maxHp);
    var acInput = query('#f-ac');
    if (acInput) acInput.placeholder = String(calc.suggestedArmorClass(state));

    syncSkills(state);
    syncSpellSlots(state);
    syncDeathSaves(state);
  }

  // ---------------------------------------------------------------------------
  // Abas, avisos e status
  // ---------------------------------------------------------------------------

  function activateTab(tabKey) {
    TAB_KEYS.forEach(function (key) {
      var tab = query('#tab-' + key);
      var panel = query('#panel-' + key);
      var isActive = key === tabKey;
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
      tab.tabIndex = isActive ? 0 : -1;
      panel.hidden = !isActive;
    });
  }

  function getActiveTab() {
    var selected = query('.tab[aria-selected="true"]');
    return selected ? selected.id.replace('tab-', '') : TAB_KEYS[0];
  }

  function initTabs() {
    var tabs = queryAll('.tab');
    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activateTab(tab.id.replace('tab-', ''));
      });
      tab.addEventListener('keydown', function (event) {
        var nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex === null) return;
        event.preventDefault();
        tabs[nextIndex].focus();
        activateTab(tabs[nextIndex].id.replace('tab-', ''));
      });
    });
  }

  function showToast(message, kind) {
    var toast = query('#toast');
    toast.textContent = message;
    toast.dataset.kind = kind || 'info';
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.hidden = true;
    }, 3600);
  }

  function setSaveStatus(text, status) {
    var element = query('#save-status');
    element.textContent = text;
    element.dataset.state = status;
  }

  Ficha.ui = {
    TAB_KEYS: TAB_KEYS,
    CIRCLES: CIRCLES,
    populateSelects: populateSelects,
    renderSubclass: renderSubclass,
    renderSkills: renderSkills,
    renderList: renderList,
    renderWeaponDetail: renderWeaponDetail,
    syncAttackFields: syncAttackFields,
    renderItemDetail: renderItemDetail,
    syncItemFields: syncItemFields,
    renderSpellLines: renderSpellLines,
    renderSpellDetail: renderSpellDetail,
    renderSpellCircles: renderSpellCircles,
    fillForm: fillForm,
    refreshDerived: refreshDerived,
    getPath: getPath,
    setPath: setPath,
    activateTab: activateTab,
    getActiveTab: getActiveTab,
    initTabs: initTabs,
    showToast: showToast,
    setSaveStatus: setSaveStatus
  };
})(typeof window !== 'undefined' ? window : globalThis);

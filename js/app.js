/*
 * Orquestração da aplicação: estado, eventos, persistência, importação/exportação e PDF.
 */
(function (root) {
  'use strict';

  var Ficha = root.Ficha;
  var rules = Ficha.rules;
  var calc = Ficha.calc;
  var stateModule = Ficha.state;
  var ui = Ficha.ui;

  var SAVE_DELAY_MS = 300;
  var state = null;
  var saveTimer = null;

  function query(selector) {
    return document.querySelector(selector);
  }

  // ---------------------------------------------------------------------------
  // Persistência
  // ---------------------------------------------------------------------------

  function saveNow() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      stateModule.saveToStorage(state);
      ui.setSaveStatus('Tudo salvo', 'saved');
    } catch (error) {
      ui.setSaveStatus('Não foi possível salvar neste navegador', 'dirty');
    }
  }

  function scheduleSave() {
    ui.setSaveStatus('Salvando…', 'dirty');
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, SAVE_DELAY_MS);
  }

  function commit() {
    ui.refreshDerived(state);
    scheduleSave();
  }

  // ---------------------------------------------------------------------------
  // Presets de classe
  // ---------------------------------------------------------------------------

  function applySlotsFromClass(resetUsed) {
    var maxSlots = calc.spellSlotsFor(state.identity.classe, state.identity.nivel);
    ui.CIRCLES.forEach(function (circle) {
      var slot = state.spells.circulos[circle];
      slot.max = maxSlots[circle - 1];
      if (resetUsed) {
        slot.gastos = 0;
      } else {
        slot.gastos = calc.clamp(calc.toNumber(slot.gastos, 0), 0, slot.max);
      }
    });
  }

  function applyClassPreset() {
    var cls = rules.CLASS_BY_KEY[state.identity.classe] || null;
    Object.keys(state.saves.prof).forEach(function (ability) {
      state.saves.prof[ability] = false;
    });
    if (cls) {
      cls.saves.forEach(function (ability) {
        state.saves.prof[ability] = true;
      });
    }
    state.spells.habilidade = cls && cls.spellAbility ? cls.spellAbility : '';
    applySlotsFromClass(true);
    query('#f-spell-ability').value = state.spells.habilidade;
  }

  // ---------------------------------------------------------------------------
  // Leitura dos campos
  // ---------------------------------------------------------------------------

  function readControlValue(element) {
    if (element.type === 'checkbox') return element.checked;
    if (element.hasAttribute('data-number')) {
      return element.value === '' ? '' : calc.toNumber(element.value, 0);
    }
    return element.value;
  }

  function handlePathField(element) {
    var path = element.dataset.path;
    var value = readControlValue(element);
    ui.setPath(state, path, value);

    if (path === 'identity.classe') {
      applyClassPreset();
      ui.fillForm(state);
    } else if (path === 'identity.nivel') {
      applySlotsFromClass(false);
      ui.refreshDerived(state);
    }
  }

  function handleSubclassSelect(element) {
    var custom = query('#f-subclasse-outra');
    var catalog = Ficha.subclasses;
    if (!custom || !catalog) return;
    if (element.value === catalog.CUSTOM_VALUE) {
      state.identity.subclasse = '';
      custom.value = '';
      custom.hidden = false;
      custom.focus();
      return;
    }
    state.identity.subclasse = element.value;
    custom.value = '';
    custom.hidden = true;
  }

  function handleSpellLine(listName, index, value) {
    if (listName === 'truques') {
      state.spells.truques[index] = value;
      return;
    }
    var circle = listName.split('-')[1];
    state.spells.circulos[circle].lista[index] = value;
  }

  function applyWeaponDefaults(index, name) {
    var catalog = Ficha.weaponsCatalog;
    var weapon = catalog ? catalog.byName(name) : null;
    if (!weapon) {
      ui.renderWeaponDetail(index, name);
      return;
    }
    var defaults = catalog.attackDefaults(weapon);
    var attack = state.attacks[index];
    attack.nome = defaults.nome;
    attack.dano = defaults.dano;
    attack.tipo = defaults.tipo;
    attack.propriedades = defaults.propriedades;
    attack.maestria = defaults.maestria;
    ui.syncAttackFields(index, attack);
    ui.renderWeaponDetail(index, attack.nome);
  }

  function applyItemDefaults(index, name) {
    var catalog = Ficha.itemsCatalog;
    var catalogItem = catalog ? catalog.byName(name) : null;
    if (!catalogItem) {
      ui.renderItemDetail(index, name);
      return;
    }
    var item = state.inventory[index];
    item.nome = catalogItem.name;
    item.peso = catalogItem.weight || 0;
    item.notas = catalog.notes(catalogItem);
    ui.syncItemFields(index, item);
    ui.renderItemDetail(index, item.nome);
  }

  function handleListField(element) {
    var listName = element.dataset.list;
    var index = calc.toNumber(element.dataset.index, 0);
    var field = element.dataset.field;

    if (!field) {
      handleSpellLine(listName, index, element.value);
      ui.renderSpellDetail(listName, index, element.value);
      return;
    }
    var value = element.hasAttribute('data-number') ? calc.toNumber(element.value, 0) : element.value;
    state[listName][index][field] = value;
    if (listName === 'attacks' && field === 'nome') {
      applyWeaponDefaults(index, value);
    } else if (listName === 'inventory' && field === 'nome') {
      applyItemDefaults(index, value);
    }
  }

  function handleSkillCheck(element, isExpertise) {
    var key = isExpertise ? element.dataset.skillExpertise : element.dataset.skillProf;
    var current = calc.toNumber(state.skills[key], 0);
    if (isExpertise) {
      state.skills[key] = element.checked ? 2 : 1;
    } else {
      state.skills[key] = element.checked ? Math.max(current, 1) : 0;
    }
  }

  // Retorna true quando o evento alterou o estado e precisa de commit.
  function handleInput(event) {
    var target = event.target;
    var data = target.dataset;
    if (!data) return;

    if (data.path) {
      handlePathField(target);
    } else if (data.subclassSelect !== undefined) {
      handleSubclassSelect(target);
    } else if (data.list) {
      handleListField(target);
    } else if (data.circleMax) {
      state.spells.circulos[data.circleMax].max = calc.toNumber(target.value, 0);
    } else if (data.circleUsed) {
      state.spells.circulos[data.circleUsed].gastos = calc.toNumber(target.value, 0);
    } else if (data.skillProf !== undefined) {
      handleSkillCheck(target, false);
    } else if (data.skillExpertise !== undefined) {
      handleSkillCheck(target, true);
    } else if (data.death) {
      var total = target.checked ? calc.toNumber(data.index, 0) + 1 : calc.toNumber(data.index, 0);
      state.combat.morte[data.death] = total;
    } else {
      return;
    }

    commit();
  }

  // Ao sair do campo, valores numéricos são limitados à faixa min/max do HTML.
  function handleChange(event) {
    var target = event.target;
    if (!target.matches('input[data-number]')) return;

    var min = target.min === '' ? null : Number(target.min);
    var max = target.max === '' ? null : Number(target.max);
    var isOptional = target.dataset.path === 'combat.pvMaxManual' || target.dataset.path === 'combat.ac' || target.dataset.path === 'spells.cdManual';

    var original = target.value;
    if (target.value === '' && min !== null && !isOptional) {
      target.value = min;
    }
    if (target.value !== '') {
      var value = calc.toNumber(target.value, min === null ? 0 : min);
      if (min !== null) value = Math.max(min, value);
      if (max !== null) value = Math.min(max, value);
      target.value = value;
    }
    // O texto exibido mudou fora do evento input: reaplica no estado pelo caminho normal.
    if (target.value !== original) {
      target.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  // ---------------------------------------------------------------------------
  // Ações de listas e botões
  // ---------------------------------------------------------------------------

  function focusFirstInput(containerSelector) {
    var container = query(containerSelector);
    if (!container) return;
    var lastRow = container.lastElementChild;
    var input = lastRow ? lastRow.querySelector('input, textarea') : null;
    if (input) input.focus();
  }

  function addRow(listName, row, containerSelector) {
    state[listName].push(row);
    ui.renderList(state, listName);
    commit();
    focusFirstInput(containerSelector);
  }

  var LIST_DEFAULTS = {
    attacks: { nome: '', bonus: '', dano: '', tipo: '', propriedades: '', maestria: '' },
    features: { nome: '', origem: '', descricao: '' },
    inventory: { nome: '', qtd: 1, peso: 0, notas: '' }
  };

  function removeListRow(listName, index) {
    if (listName === 'truques') {
      state.spells.truques.splice(index, 1);
      ui.renderSpellLines(state, 'truques');
      return;
    }
    if (listName.indexOf('circle-') === 0) {
      var circle = listName.split('-')[1];
      state.spells.circulos[circle].lista.splice(index, 1);
      ui.renderSpellLines(state, listName);
      return;
    }
    state[listName].splice(index, 1);
    ui.renderList(state, listName);
  }

  function handleClick(event) {
    var target = event.target.closest ? event.target.closest('button') : null;
    if (!target) return;
    var data = target.dataset;

    if (data.removeList) {
      removeListRow(data.removeList, calc.toNumber(data.index, 0));
      commit();
      return;
    }

    if (data.addSpell) {
      var listName = data.addSpell;
      if (listName === 'truques') {
        state.spells.truques.push('');
      } else {
        state.spells.circulos[listName.split('-')[1]].lista.push('');
      }
      ui.renderSpellLines(state, listName);
      commit();
      focusFirstInput('[data-spell-lines="' + listName + '"]');
      return;
    }

    if (target.id === 'add-attack') return addRow('attacks', Object.assign({}, LIST_DEFAULTS.attacks), '#attacks-list');
    if (target.id === 'add-feature') return addRow('features', Object.assign({}, LIST_DEFAULTS.features), '#features-list');
    if (target.id === 'add-inventory') return addRow('inventory', Object.assign({}, LIST_DEFAULTS.inventory), '#inventory-list');
  }

  function bindDirectActions() {
    query('#add-truque').addEventListener('click', function () {
      state.spells.truques.push('');
      ui.renderSpellLines(state, 'truques');
      commit();
      focusFirstInput('[data-spell-lines="truques"]');
    });

    query('#btn-ac-suggest').addEventListener('click', function () {
      state.combat.ac = calc.suggestedArmorClass(state);
      query('#f-ac').value = state.combat.ac;
      commit();
    });

    query('#btn-hp-average').addEventListener('click', function () {
      state.combat.pvMaxManual = '';
      commit();
      ui.setSaveStatus('Tudo salvo', 'saved');
    });

    query('#btn-recalc-slots').addEventListener('click', function () {
      applySlotsFromClass(true);
      commit();
      ui.showToast('Espaços de magia recalculados pela classe e nível atuais.');
    });
  }

  // ---------------------------------------------------------------------------
  // PDF
  // ---------------------------------------------------------------------------

  function closePdfMenu() {
    query('#pdf-menu').hidden = true;
    query('#btn-pdf').setAttribute('aria-expanded', 'false');
  }

  function togglePdfMenu() {
    var menu = query('#pdf-menu');
    var willOpen = menu.hidden;
    menu.hidden = !willOpen;
    query('#btn-pdf').setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  }

  function exportPdf(scope) {
    if (!Ficha.pdf || typeof Ficha.pdf.exportPdf !== 'function') {
      ui.showToast('Gerador de PDF indisponível. Verifique se vendor/pdf-lib.min.js foi carregado.', 'error');
      return;
    }
    var button = query('#btn-pdf');
    button.disabled = true;
    ui.showToast('Gerando PDF…');
    Ficha.pdf.exportPdf(state, { scope: scope, activeTab: ui.getActiveTab() })
      .then(function (fileName) {
        ui.showToast('PDF gerado: ' + fileName);
      })
      .catch(function (error) {
        console.error(error);
        ui.showToast('Falha ao gerar o PDF: ' + error.message, 'error');
      })
      .then(function () {
        button.disabled = false;
      });
  }

  function bindPdfMenu() {
    var button = query('#btn-pdf');
    var menu = query('#pdf-menu');

    button.addEventListener('click', function (event) {
      event.stopPropagation();
      togglePdfMenu();
    });

    menu.addEventListener('click', function (event) {
      var option = event.target.closest('[data-pdf-scope]');
      if (!option) return;
      closePdfMenu();
      exportPdf(option.dataset.pdfScope);
    });

    document.addEventListener('click', function (event) {
      if (!menu.hidden && !event.target.closest('.dropdown')) closePdfMenu();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !menu.hidden) {
        closePdfMenu();
        button.focus();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Exportar / importar JSON e nova ficha
  // ---------------------------------------------------------------------------

  function exportJson() {
    var blob = new Blob([stateModule.serialize(state)], { type: 'application/json' });
    var date = new Date().toISOString().slice(0, 10);
    var fileName = 'ficha-' + Ficha.pdf.slugify(state.identity.nome) + '-' + date + '.json';
    Ficha.pdf.downloadBlob(blob, fileName);
    ui.showToast('JSON exportado: ' + fileName);
  }

  function replaceState(nextState) {
    state = nextState;
    ui.fillForm(state);
    saveNow();
  }

  function importJson(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var imported = stateModule.parseImported(String(reader.result));
        replaceState(imported);
        ui.showToast('Ficha importada com sucesso.');
      } catch (error) {
        ui.showToast(error.message, 'error');
      }
    };
    reader.onerror = function () {
      ui.showToast('Não foi possível ler o arquivo selecionado.', 'error');
    };
    reader.readAsText(file);
  }

  function createNewSheet() {
    var confirmed = root.confirm('Criar uma nova ficha apaga os dados atuais deste navegador. Deseja continuar?');
    if (!confirmed) return;
    try {
      stateModule.clearStorage();
    } catch (error) {
      // Sem acesso ao storage: a nova ficha ainda pode ser usada na sessão.
    }
    replaceState(stateModule.createDefaultState());
    ui.activateTab('identidade');
    ui.showToast('Nova ficha criada.');
  }

  function bindDataActions() {
    query('#btn-export').addEventListener('click', exportJson);
    query('#btn-new').addEventListener('click', createNewSheet);
    query('#import-file').addEventListener('change', function (event) {
      var file = event.target.files && event.target.files[0];
      if (file) importJson(file);
      event.target.value = '';
    });
  }

  // ---------------------------------------------------------------------------
  // Inicialização
  // ---------------------------------------------------------------------------

  function init() {
    ui.populateSelects();
    ui.initTabs();

    state = stateModule.createDefaultState();
    try {
      var stored = stateModule.loadFromStorage();
      if (stored) state = stored;
    } catch (error) {
      ui.showToast(error.message, 'error');
    }

    ui.fillForm(state);
    document.addEventListener('input', handleInput);
    document.addEventListener('change', handleChange);
    document.addEventListener('click', handleClick);
    bindDirectActions();
    bindPdfMenu();
    bindDataActions();
    root.addEventListener('beforeunload', function () {
      if (saveTimer) saveNow();
    });
    ui.setSaveStatus('Tudo salvo', 'saved');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);

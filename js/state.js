/*
 * Estado da ficha: defaults, persistência em localStorage e JSON.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});
  var rules = Ficha.rules;

  var SCHEMA_VERSION = 1;
  var STORAGE_KEY = 'ficha-dnd-5e:v1';

  function createSlots() {
    var circles = {};
    var emptyCircle = function () {
      return { max: 0, gastos: 0, lista: [] };
    };
    for (var circle = 1; circle <= 9; circle += 1) circles[circle] = emptyCircle();
    return circles;
  }

  function countSkills() {
    var skills = {};
    rules.SKILLS.forEach(function (skill) {
      skills[skill.key] = 0;
    });
    return skills;
  }

  function createDefaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      identity: {
        nome: '',
        classe: '',
        subclasse: '',
        nivel: 1,
        especie: '',
        linhagem: '',
        antecedente: '',
        alinhamento: '',
        xp: '',
        tamanho: 'Médio',
        deslocamento: '9 m'
      },
      abilities: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 },
      saves: { prof: { for: false, des: false, con: false, int: false, sab: false, car: false } },
      combat: {
        pvAtual: '',
        pvMaxManual: '',
        pvTemp: 0,
        ac: '',
        iniciativaExtra: 0,
        dadosVidaGastos: 0,
        inspiracao: false,
        morte: { sucessos: 0, falhas: 0 },
        exaustao: 0,
        condicoes: ''
      },
      skills: countSkills(),
      spells: {
        habilidade: '',
        cdManual: '',
        truques: [],
        circulos: createSlots()
      },
      attacks: [],
      features: [],
      personality: { tracos: '', ideais: '', vinculos: '', defeitos: '' },
      inventory: [],
      coins: { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 },
      notes: { aparencia: '', historia: '', aliados: '', anotacoes: '' }
    };
  }

  function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  // Arrays são substituídos inteiros; objetos são mesclados para preservar chaves novas de defaults.
  function mergeWithDefaults(defaults, incoming) {
    if (!isPlainObject(incoming)) return defaults;

    var merged = {};
    Object.keys(defaults).forEach(function (key) {
      var fallback = defaults[key];
      var value = incoming[key];
      if (value === undefined) {
        merged[key] = fallback;
      } else if (Array.isArray(fallback)) {
        merged[key] = Array.isArray(value) ? value : fallback;
      } else if (isPlainObject(fallback)) {
        merged[key] = mergeWithDefaults(fallback, value);
      } else {
        merged[key] = value;
      }
    });
    return merged;
  }

  function normalize(rawState) {
    if (!isPlainObject(rawState)) {
      throw new Error('O arquivo não contém um estado de ficha válido.');
    }
    if (rawState.schemaVersion !== undefined && rawState.schemaVersion > SCHEMA_VERSION) {
      throw new Error('Este arquivo foi criado por uma versão mais nova da ficha (schema ' + rawState.schemaVersion + ').');
    }
    var state = mergeWithDefaults(createDefaultState(), rawState);
    state.schemaVersion = SCHEMA_VERSION;
    return state;
  }

  function loadFromStorage(storage) {
    var target = storage || root.localStorage;
    if (!target) return null;

    var raw = target.getItem(STORAGE_KEY);
    if (!raw) return null;

    try {
      return normalize(JSON.parse(raw));
    } catch (error) {
      // Dados corrompidos não podem derrubar a aplicação: descarta e informa.
      target.removeItem(STORAGE_KEY);
      throw new Error('Não foi possível ler a ficha salva: ' + error.message);
    }
  }

  function saveToStorage(state, storage) {
    var target = storage || root.localStorage;
    if (!target) return;
    target.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function clearStorage(storage) {
    var target = storage || root.localStorage;
    if (target) target.removeItem(STORAGE_KEY);
  }

  function serialize(state) {
    return JSON.stringify(state, null, 2);
  }

  function parseImported(text) {
    var parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new Error('O arquivo selecionado não é um JSON válido.');
    }
    return normalize(parsed);
  }

  Ficha.state = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    STORAGE_KEY: STORAGE_KEY,
    createDefaultState: createDefaultState,
    normalize: normalize,
    mergeWithDefaults: mergeWithDefaults,
    loadFromStorage: loadFromStorage,
    saveToStorage: saveToStorage,
    clearStorage: clearStorage,
    serialize: serialize,
    parseImported: parseImported
  };
})(typeof window !== 'undefined' ? window : globalThis);

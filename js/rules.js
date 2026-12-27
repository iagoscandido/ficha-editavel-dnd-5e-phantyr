/*
 * Tabelas de regras do D&D 5e 2024 (SRD 5.2).
 * Script clássico: funciona em file:// e pode ser carregado em Node via vm.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});

  var ABILITIES = [
    { key: 'for', label: 'Força', short: 'FOR' },
    { key: 'des', label: 'Destreza', short: 'DES' },
    { key: 'con', label: 'Constituição', short: 'CON' },
    { key: 'int', label: 'Inteligência', short: 'INT' },
    { key: 'sab', label: 'Sabedoria', short: 'SAB' },
    { key: 'car', label: 'Carisma', short: 'CAR' }
  ];

  var ABILITY_LABELS = {
    for: 'Força',
    des: 'Destreza',
    con: 'Constituição',
    int: 'Inteligência',
    sab: 'Sabedoria',
    car: 'Carisma'
  };

  // Bônus de proficiência por nível (índice 0 = nível 1).
  var PROFICIENCY_BY_LEVEL = [2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6];

  // As 18 perícias da revisão 2024, com o atributo associado.
  var SKILLS = [
    { key: 'acrobacia', label: 'Acrobacia', ability: 'des' },
    { key: 'adestrar-animais', label: 'Adestrar Animais', ability: 'sab' },
    { key: 'arcanismo', label: 'Arcanismo', ability: 'int' },
    { key: 'atletismo', label: 'Atletismo', ability: 'for' },
    { key: 'atuacao', label: 'Atuação', ability: 'car' },
    { key: 'enganacao', label: 'Enganação', ability: 'car' },
    { key: 'furtividade', label: 'Furtividade', ability: 'des' },
    { key: 'historia', label: 'História', ability: 'int' },
    { key: 'intimidacao', label: 'Intimidação', ability: 'car' },
    { key: 'intuicao', label: 'Intuição', ability: 'sab' },
    { key: 'investigacao', label: 'Investigação', ability: 'int' },
    { key: 'medicina', label: 'Medicina', ability: 'sab' },
    { key: 'natureza', label: 'Natureza', ability: 'int' },
    { key: 'percepcao', label: 'Percepção', ability: 'sab' },
    { key: 'persuasao', label: 'Persuasão', ability: 'car' },
    { key: 'prestidigitacao', label: 'Prestidigitação', ability: 'des' },
    { key: 'religiao', label: 'Religião', ability: 'int' },
    { key: 'sobrevivencia', label: 'Sobrevivência', ability: 'sab' }
  ];

  var SKILL_LABELS = {};
  SKILLS.forEach(function (skill) {
    SKILL_LABELS[skill.key] = skill.label;
  });

  // Espaços de conjurador pleno (Bardo, Clérigo, Druida, Feiticeiro, Mago).
  var FULL_CASTER_SLOTS = [
    [2],
    [3],
    [4, 2],
    [4, 3],
    [4, 3, 2],
    [4, 3, 3],
    [4, 3, 3, 1],
    [4, 3, 3, 2],
    [4, 3, 3, 3, 1],
    [4, 3, 3, 3, 2],
    [4, 3, 3, 3, 2, 1],
    [4, 3, 3, 3, 2, 1],
    [4, 3, 3, 3, 2, 1, 1],
    [4, 3, 3, 3, 2, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1, 1],
    [4, 3, 3, 3, 3, 1, 1, 1, 1],
    [4, 3, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 3, 2, 2, 1, 1]
  ];

  // Magia de Pacto do Bruxo 2024: [quantidade, círculo] por nível.
  var PACT_MAGIC_BY_LEVEL = [
    [1, 1],
    [2, 1],
    [2, 2],
    [2, 2],
    [2, 3],
    [2, 3],
    [2, 4],
    [2, 4],
    [2, 5],
    [2, 5],
    [3, 5],
    [3, 5],
    [3, 5],
    [3, 5],
    [3, 5],
    [3, 5],
    [4, 5],
    [4, 5],
    [4, 5],
    [4, 5]
  ];

  // As 12 classes do PHB 2024. `caster` é null, 'full', 'half' ou 'pact'.
  var CLASSES = [
    {
      key: 'barbaro',
      label: 'Bárbaro',
      hitDie: 12,
      saves: ['for', 'con'],
      spellAbility: null,
      caster: null
    },
    {
      key: 'bardo',
      label: 'Bardo',
      hitDie: 8,
      saves: ['des', 'car'],
      spellAbility: 'car',
      caster: 'full'
    },
    {
      key: 'bruxo',
      label: 'Bruxo',
      hitDie: 8,
      saves: ['sab', 'car'],
      spellAbility: 'car',
      caster: 'pact'
    },
    {
      key: 'clerigo',
      label: 'Clérigo',
      hitDie: 8,
      saves: ['sab', 'car'],
      spellAbility: 'sab',
      caster: 'full'
    },
    {
      key: 'druida',
      label: 'Druida',
      hitDie: 8,
      saves: ['int', 'sab'],
      spellAbility: 'sab',
      caster: 'full'
    },
    {
      key: 'feiticeiro',
      label: 'Feiticeiro',
      hitDie: 6,
      saves: ['con', 'car'],
      spellAbility: 'car',
      caster: 'full'
    },
    {
      key: 'guerreiro',
      label: 'Guerreiro',
      hitDie: 10,
      saves: ['for', 'con'],
      spellAbility: null,
      caster: null
    },
    {
      key: 'ladino',
      label: 'Ladino',
      hitDie: 8,
      saves: ['des', 'int'],
      spellAbility: null,
      caster: null
    },
    {
      key: 'mago',
      label: 'Mago',
      hitDie: 6,
      saves: ['int', 'sab'],
      spellAbility: 'int',
      caster: 'full'
    },
    {
      key: 'monge',
      label: 'Monge',
      hitDie: 8,
      saves: ['for', 'des'],
      spellAbility: null,
      caster: null
    },
    {
      key: 'paladino',
      label: 'Paladino',
      hitDie: 10,
      saves: ['sab', 'car'],
      spellAbility: 'car',
      caster: 'half'
    },
    {
      key: 'patrulheiro',
      label: 'Patrulheiro',
      hitDie: 10,
      saves: ['for', 'des'],
      spellAbility: 'sab',
      caster: 'half'
    }
  ];

  var CLASS_BY_KEY = {};
  CLASSES.forEach(function (cls) {
    CLASS_BY_KEY[cls.key] = cls;
  });

  var SIZES = ['Minúsculo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Imenso'];

  var ALIGNMENTS = [
    'Leal e Bom',
    'Neutro e Bom',
    'Caótico e Bom',
    'Leal e Neutro',
    'Neutro',
    'Caótico e Neutro',
    'Leal e Mau',
    'Neutro e Mau',
    'Caótico e Mau',
    'Sem alinhamento'
  ];

  // 50 moedas equivalem a 1 libra (PHB 2024).
  var COINS_PER_POUND = 50;

  Ficha.rules = {
    ABILITIES: ABILITIES,
    ABILITY_LABELS: ABILITY_LABELS,
    PROFICIENCY_BY_LEVEL: PROFICIENCY_BY_LEVEL,
    SKILLS: SKILLS,
    SKILL_LABELS: SKILL_LABELS,
    FULL_CASTER_SLOTS: FULL_CASTER_SLOTS,
    PACT_MAGIC_BY_LEVEL: PACT_MAGIC_BY_LEVEL,
    CLASSES: CLASSES,
    CLASS_BY_KEY: CLASS_BY_KEY,
    SIZES: SIZES,
    ALIGNMENTS: ALIGNMENTS,
    COINS_PER_POUND: COINS_PER_POUND
  };
})(typeof window !== 'undefined' ? window : globalThis);

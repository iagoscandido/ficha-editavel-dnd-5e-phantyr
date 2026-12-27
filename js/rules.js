/*
 * Tabelas de regras do D&D 5e 2024 (SRD 5.2).
 * Módulo ES: exporta as tabelas usadas por cálculo, estado, UI e PDF.
 * Classes e subclasses ficam no catálogo JSON (js/data/classes/) lido por js/classes-store.js.
 */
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

export {
ABILITIES,
ABILITY_LABELS,
PROFICIENCY_BY_LEVEL,
SKILLS,
SKILL_LABELS,
FULL_CASTER_SLOTS,
PACT_MAGIC_BY_LEVEL,
SIZES,
ALIGNMENTS,
COINS_PER_POUND
};

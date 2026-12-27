/*
 * Lista manual de nomes de subclasses do Player's Handbook (2024), organizada pelas classes da ficha.
 * Referência: dados do PHB 2024 (XPHB) consultados na cópia local do 5etools v2.42.1 (references/).
 * Contém apenas nomes e a relação com a classe; nenhuma descrição, característica ou texto de regra foi copiado.
 * Formato: script clássico IIFE para funcionar via file://, sem fetch.
 */
(function (root) {
  'use strict';

  var Ficha = (root.Ficha = root.Ficha || {});

  Ficha.SUBCLASSES_PHB_2024_META = {
    source: "Player's Handbook (2024)",
    scope: 'Lista manual de nomes de subclasses por classe',
    note: 'Sem descrições ou características; não faz parte do SRD 5.2 (CC-BY) usado nos demais catálogos.'
  };

  Ficha.SUBCLASSES_PHB_2024 = {
    barbaro: [
      'Path of the Berserker',
      'Path of the Wild Heart',
      'Path of the World Tree',
      'Path of the Zealot'
    ],
    bardo: [
      'College of Dance',
      'College of Glamour',
      'College of Lore',
      'College of Valor'
    ],
    bruxo: [
      'Archfey Patron',
      'Celestial Patron',
      'Fiend Patron',
      'Great Old One Patron'
    ],
    clerigo: [
      'Life Domain',
      'Light Domain',
      'Trickery Domain',
      'War Domain'
    ],
    druida: [
      'Circle of the Land',
      'Circle of the Moon',
      'Circle of the Sea',
      'Circle of the Stars'
    ],
    feiticeiro: [
      'Aberrant Sorcery',
      'Clockwork Sorcery',
      'Draconic Sorcery',
      'Wild Magic Sorcery'
    ],
    guerreiro: [
      'Battle Master',
      'Champion',
      'Eldritch Knight',
      'Psi Warrior'
    ],
    ladino: [
      'Arcane Trickster',
      'Assassin',
      'Soulknife',
      'Thief'
    ],
    mago: [
      'Abjurer',
      'Diviner',
      'Evoker',
      'Illusionist'
    ],
    monge: [
      'Warrior of Mercy',
      'Warrior of Shadow',
      'Warrior of the Elements',
      'Warrior of the Open Hand'
    ],
    paladino: [
      'Oath of Devotion',
      'Oath of Glory',
      'Oath of Ancients',
      'Oath of Vengeance'
    ],
    patrulheiro: [
      'Beast Master',
      'Fey Wanderer',
      'Gloom Stalker',
      'Hunter'
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);

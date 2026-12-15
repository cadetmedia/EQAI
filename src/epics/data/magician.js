// Magician Epic 1.0 — Orb of Mastery. Source: eqlwiki "Magician Epic Quest" (CC BY-SA 4.0).
module.exports = {
  id: 'magician',
  className: 'Magician',
  name: 'Magician Epic Quest',
  weapons: ['Orb of Mastery'],
  reward: ['Orb of Mastery'],
  giver: 'Rykas',
  startZone: 'Lake Rathetear',
  level: '46+',
  wiki: 'Magician_Epic_Quest',
  notes: [
    'Build the Power of the Orb from three sets of words and powers, then earn the four Elements and hand them to the Master of Elements in the Plane of Sky.',
    'You also receive the spell Manifest Elements.',
  ],
  stages: [
    {
      id: 'beginning',
      name: 'The Beginning (optional)',
      opt: true,
      steps: [
        { t: 'Find Rykas and receive a Token of Mastery', k: 'talk', npc: 'Rykas', zone: 'Lake Rathetear', get: ['Token of Mastery'], opt: true },
        { t: 'Give the Token of Mastery to Jahsohn Aksot', k: 'give', npc: 'Jahsohn Aksot', zone: 'West Commonlands', loc: '62, 3639', give: ['Token of Mastery'], opt: true },
      ],
    },
    {
      id: 'magikot',
      name: "Words of Magi'kot",
      steps: [
        { t: 'Kill an enraged dread wolf and loot Torn Page of Magi`kot pg. 1', k: 'kill', mob: 'an enraged dread wolf', zone: 'Kithicor Forest', get: ['Torn Page of Magi`kot pg. 1'] },
        { t: 'Kill tentacle terrors in the estate and loot Torn Page of Magi`kot pg. 2', k: 'kill', mob: 'a tentacle terror', zone: 'Estate of Unrest', get: ['Torn Page of Magi`kot pg. 2'] },
        { t: 'Kill a bloodthirsty ghoul and loot Torn Page of Magi`kot pg. 3', k: 'kill', mob: 'a bloodthirsty ghoul', zone: 'Lower Guk', get: ['Torn Page of Magi`kot pg. 3'] },
        { t: 'Give the three pages to Jahsohn Aksot', k: 'give', npc: 'Jahsohn Aksot', zone: 'West Commonlands', give: ['Torn Page of Magi`kot pg. 1', 'Torn Page of Magi`kot pg. 2', 'Torn Page of Magi`kot pg. 3'], get: ['Words of Magi`kot'] },
      ],
    },
    {
      id: 'elementspower',
      name: 'Power of the Elements',
      steps: [
        { t: 'Kill a gypsy dancer and loot the Power of Wind', k: 'kill', mob: 'a gypsy dancer', zone: 'Castle Mistmoore', get: ['Power of Wind'] },
        { t: 'Kill a Lava elemental or Blazing Elemental and loot the Power of Fire', k: 'kill', mob: ['Lava elemental', 'Blazing Elemental'], zone: "Solusek's Eye", get: ['Power of Fire'] },
        { t: 'Kill a famished, hungered, gorged or enraged ravener and loot the Power of Water', k: 'kill', mob: ['famished ravener', 'Hungered Ravener', 'Gorged Ravener', 'an enraged ravener'], zone: 'Kaesora', get: ['Power of Water'], note: 'Seen dropping from an enraged ravener on 2026-12-08, after the Rulers of Kunark launch.' },
        { t: 'Kill a fairy guard and loot the Power of Earth', k: 'kill', mob: ['A Fairy Guard', 'a faerie guard'], zone: 'Lesser Faydark', get: ['Power of Earth'] },
        { t: 'Give the four powers to Walnan', k: 'give', npc: 'Walnan', zone: 'Butcherblock Mountains', give: ['Power of Wind', 'Power of Fire', 'Power of Water', 'Power of Earth'], get: ['Power of the Elements'], note: 'Can be multi-quested.' },
      ],
    },
    {
      id: 'masterywords',
      name: 'Words of Mastery',
      steps: [
        { t: 'Kill Magicians and Goblin Magicians in Najena (or alligators in Cazic Thule) until you have all four Torn Pages of Mastery', k: 'kill', mob: ['A Magician', 'A Goblin Magician', 'an alligator'], zone: 'Najena / Cazic Thule', get: ['Torn Page of Mastery Earth', 'Torn Page of Mastery Fire', 'Torn Page of Mastery Water', 'Torn Page of Mastery Wind'] },
        { t: 'Give the four torn pages to Akksstaff', k: 'give', npc: 'Akksstaff', zone: 'Najena', give: ['Torn Page of Mastery Earth', 'Torn Page of Mastery Fire', 'Torn Page of Mastery Water', 'Torn Page of Mastery Wind'], get: ['Words of Mastery'] },
      ],
    },
    {
      id: 'orbpower',
      name: 'Power of the Orb',
      steps: [
        { t: 'Give Rykas the Words of Magi`kot, the Power of the Elements and the Words of Mastery', k: 'give', npc: 'Rykas', zone: 'Lake Rathetear', give: ['Words of Magi`kot', 'Power of the Elements', 'Words of Mastery'], get: ['Power of the Orb'] },
      ],
    },
    {
      id: 'fire',
      name: 'Element of Fire',
      steps: [
        { t: "Kill Neh'Ashiir and loot the Torch of the Elements", k: 'kill', mob: ["Neh'Ashiir", 'Neh`Ashiir'], zone: 'City of Mist', get: ['Torch of the Elements'] },
        { t: 'Kill Gylton, Phurzikon or Nezekezena until one drops Burning Embers', k: 'kill', mob: ['Gylton', 'Phurzikon', 'Nezekezena'], zone: 'Burning Woods', get: ['Burning Embers'], note: 'Phurzikon and Nezekezena share a spawn and are the easiest to camp.' },
        { t: 'Kill Undertow and loot the Blazing Wand', k: 'kill', mob: 'Undertow', zone: 'Kedge Keep', get: ['Blazing Wand'] },
        { t: 'Give Jennus Lyklobar the Power of the Orb, Torch of the Elements, Burning Embers and Blazing Wand', k: 'give', npc: 'Jennus Lyklobar', zone: 'Skyfire Mountains', give: ['Power of the Orb', 'Torch of the Elements', 'Burning Embers', 'Blazing Wand'], get: ['Element of Fire'] },
      ],
    },
    {
      id: 'earth',
      name: 'Element of Earth',
      steps: [
        { t: 'Kill Magi P`Tasa and loot the Staff of Elemental Mastery: Earth', k: 'kill', mob: 'Magi P`Tasa', zone: 'Plane of Hate', get: ['Staff of Elemental Mastery: Earth'] },
        { t: 'Kill Slixin Klex and loot the Dirt of Underfoot', k: 'kill', mob: 'Slixin Klex', zone: 'Burning Woods', get: ['Dirt of Underfoot'] },
        { t: 'Do the quest for the Shovel of Ponz', k: 'other', get: ['Shovel of Ponz'] },
        { t: 'Do the quest for the Broom of Trilon', k: 'other', get: ['Broom of Trilon'] },
        { t: 'Bring the staff, dirt, shovel and broom to Tiblner Milnik', k: 'give', npc: 'Tiblner Milnik', zone: 'The Overthere', give: ['Staff of Elemental Mastery: Earth', 'Dirt of Underfoot', 'Shovel of Ponz', 'Broom of Trilon'], get: ['Element of Earth'] },
      ],
    },
    {
      id: 'water',
      name: 'Element of Water',
      steps: [
        { t: 'Kill Phinigel Autropos and loot the Staff of Elemental Mastery: Water', k: 'kill', mob: 'Phinigel Autropos', zone: 'Kedge Keep', get: ['Staff of Elemental Mastery: Water'] },
        { t: 'Kill Captain Rottgrime and loot the Tears of Erollisi', k: 'kill', mob: 'Captain Rottgrime', zone: "Karnor's Castle", get: ['Tears of Erollisi'] },
        { t: 'Kill Tarbul Earthstrider and loot the Rain of Karana', k: 'kill', mob: 'Tarbul Earthstrider', zone: 'East Karana', get: ['Rain of Karana'] },
        { t: 'Take the three items to Jinalis Andir', k: 'give', npc: 'Jinalis Andir', zone: "Dagnor's Cauldron", give: ['Staff of Elemental Mastery: Water', 'Tears of Erollisi', 'Rain of Karana'], get: ['Element of Water'] },
      ],
    },
    {
      id: 'wind',
      name: 'Element of Wind',
      steps: [
        { t: 'Kill mobs on the 7th island and loot the Crown of Elemental Mastery', k: 'kill', mob: 'island 7 mobs', zone: 'Plane of Sky (island 7)', get: ['Crown of Elemental Mastery'] },
        { t: 'Kill mobs in The Hole and loot the Elemental Binder', k: 'kill', mob: 'Hole mobs', zone: 'The Hole', get: ['Elemental Binder'] },
        { t: 'Get a Pegasus Feather Cloak from Quillmane (South Karana) or the Keeper of Souls (Plane of Sky)', k: 'kill', mob: ['Quillmane', 'Keeper of Souls'], zone: 'South Karana / Plane of Sky', get: ['Pegasus Feather Cloak'] },
        { t: 'Give the three items to Kihun Solstin', k: 'give', npc: 'Kihun Solstin', zone: 'Plane of Sky', give: ['Crown of Elemental Mastery', 'Elemental Binder', 'Pegasus Feather Cloak'], get: ['Element of Wind'] },
      ],
    },
    {
      id: 'final',
      name: 'Orb of Mastery',
      steps: [
        { t: 'Give the four Elements to the Master of Elements', k: 'give', npc: 'Master of Elements', zone: 'Plane of Sky', give: ['Element of Fire', 'Element of Earth', 'Element of Water', 'Element of Wind'], get: ['Orb of Mastery'], note: 'If he is not up, hail Kihun Solstin and say "I want to see the master."' },
      ],
    },
  ],
};

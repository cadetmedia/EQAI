// Shaman Epic 1.0 — Spear of Fate. Source: eqlwiki "Shaman Epic Quest" (CC BY-SA 4.0).
module.exports = {
  id: 'shaman',
  className: 'Shaman',
  name: 'Shaman Epic Quest',
  weapons: ['Spear of Fate'],
  reward: ['Spear of Fate'],
  giver: 'a lesser spirit',
  startZone: 'Various',
  level: '46+',
  wiki: 'Shaman_Epic_Quest',
  notes: [
    'Faction with the True Spirit runs this quest. The final Iksar Scale turn-in needs MAX ally ("Your faction with True Spirit can not get any better"), or the scale is eaten.',
    'Doing every step gives max ally on its own; receiving the Spear then costs 2000 faction.',
    'With faction already maxed you can skip most of the quest: you only need a Child\'s Tear for Lord Rak`Ashiir (and Black Dire for the boots).',
    'You also earn the Shield of Falsehood and Black Fur Boots on the way.',
  ],
  stages: [
    {
      id: 'gems',
      name: 'The Lesser Spirit and the Drunken Shaman',
      steps: [
        { t: 'Kill a trigger mob (Rathe Mountains, Ocean of Tears, Butcherblock or Field of Bone) to spawn a lesser spirit, then talk to it (do not kill it)', k: 'talk', npc: 'a lesser spirit', zone: 'Rathe Mountains / Ocean of Tears / Butcherblock / Field of Bone', say: 'Hail, a lesser spirit → Yes → He threatened my life → Who are you? → I wish to know more', get: ['Tiny Gem'], warn: 'On Legends a wrong answer (for example "dislike") ends the talk and you need a new spirit.' },
        { t: 'Give the Tiny Gem to Bondl Felligan; he leads you to the Jade Tiger and spawns Greater Spirits', k: 'give', npc: 'Bondl Felligan', zone: 'North Freeport', give: ['Tiny Gem'] },
        { t: 'Talk to the Greater Spirit for your god until you get an Opaque Gem', k: 'talk', npc: 'Greater Spirit', zone: 'North Freeport', get: ['Opaque Gem'] },
      ],
    },
    {
      id: 'patience',
      name: 'Test of Patience',
      steps: [
        { t: "Do the Test of Patience in Erud's Crossing and receive a small gem from a Greater Spirit", k: 'other', zone: "Erud's Crossing" },
        { t: 'Turn the gem in to a wandering spirit', k: 'give', npc: 'a wandering spirit', zone: 'West Karana' },
      ],
    },
    {
      id: 'falsehood',
      name: 'Shield of Falsehood',
      steps: [
        { t: 'Kill Glaron the Wicked and loot Envy and Woe', k: 'kill', mob: 'Glaron the Wicked', zone: 'Rathe Mountains', get: ['Envy', 'Woe'] },
        { t: "Kill Tabien the Goodly and loot Marr's Promise", k: 'kill', mob: 'Tabien the Goodly', zone: 'Rathe Mountains', get: ["Marr's Promise"] },
        { t: "Take Envy, Woe and Marr's Promise to the wandering spirit (usually between Qeynos Hills and the bandit camp)", k: 'give', npc: 'a wandering spirit', zone: 'West Karana', give: ['Envy', 'Woe', "Marr's Promise"], get: ['Shield of Falsehood'], note: 'You also get a gem back.' },
      ],
    },
    {
      id: 'boots',
      name: 'Black Fur Boots',
      steps: [
        { t: 'Take the gem to the Spirit Sentinel', k: 'give', npc: 'Spirit Sentinel', zone: 'Emerald Jungle' },
        { t: 'Kill Black Dire and loot the Black Dire Pelt', k: 'kill', mob: 'Black Dire', zone: 'Castle Mistmoore', get: ['Black Dire Pelt'] },
        { t: 'Turn the pelt in to the Spirit Sentinel', k: 'give', npc: 'Spirit Sentinel', zone: 'Emerald Jungle', give: ['Black Dire Pelt'], get: ['Black Fur Boots'], note: 'You need faction for this one. You also get a 6-slot booklet.' },
      ],
    },
    {
      id: 'reports',
      name: 'The City of Mist Reports',
      steps: [
        { t: 'Collect the 6 reports from the City of Mist for the booklet', k: 'loot', zone: 'City of Mist' },
        { t: 'Combine the booklet and turn it in to the Spirit Sentinel', k: 'give', npc: 'Spirit Sentinel', zone: 'Emerald Jungle', note: 'Needs KINDLY or better.' },
      ],
    },
    {
      id: 'ghiosk',
      name: 'The Three Books of Lord Ghiosk',
      steps: [
        { t: 'Kill Lord Ghiosk and loot the 3 books', k: 'kill', mob: 'Lord Ghiosk', zone: 'City of Mist', get: ['Historic Article', "Head Housekeeper's Log", 'Crusades of the High Scale'] },
        { t: 'Turn the books in to the spirit in the lake', k: 'give', npc: 'Spirit Sentinel', zone: 'Emerald Jungle', give: ['Historic Article', "Head Housekeeper's Log", 'Crusades of the High Scale'] },
      ],
    },
    {
      id: 'icon',
      name: 'Icon of the High Scale',
      steps: [
        { t: 'Pick up the Icon of the High Scale (ground spawn in the temple)', k: 'ground', zone: 'City of Mist', get: ['Icon of the High Scale'] },
        { t: 'Give the Icon to High Scale Kirn, then kill him and loot his ring', k: 'give', npc: 'High Scale Kirn', zone: 'The Hole', give: ['Icon of the High Scale'] },
        { t: "Give the ring to Neh`Ashiir, then kill her and loot her diary", k: 'give', npc: ['Neh`Ashiir', "Neh'Ashiir"], zone: 'City of Mist' },
        { t: 'Turn the diary in to the Spirit Sentinel in the pond', k: 'give', npc: 'Spirit Sentinel', zone: 'Emerald Jungle', note: 'On Legends this gives +1000 faction toward maximum.' },
      ],
    },
    {
      id: 'spear',
      name: 'Spear of Fate',
      steps: [
        { t: "Kill the Fear golems (Dread, Fright, Terror) until an Iksar Broodling spawns; kill it and loot the Child's Tear", k: 'kill', mob: ['Iksar Broodling', 'Dread', 'Fright', 'Terror'], zone: 'Plane of Fear', get: ["Child's Tear"] },
        { t: "Give the Child's Tear to Lord Rak`Ashiir, kill him and loot the Iksar Scale", k: 'give', npc: ['Lord Rak`Ashiir', "Lord Rak'Ashiir"], zone: 'City of Mist', give: ["Child's Tear"], warn: 'You need ALLY faction for this turn-in, just not max ally.' },
        { t: 'Kill Lord Rak`Ashiir and loot the Iksar Scale', k: 'kill', mob: ['Lord Rak`Ashiir', "Lord Rak'Ashiir"], zone: 'City of Mist', get: ['Iksar Scale'] },
        { t: 'Take the Iksar Scale to the Spirit Sentinel wolf IN THE POND', k: 'give', npc: 'Spirit Sentinel', zone: 'Emerald Jungle', give: ['Iksar Scale'], get: ['Spear of Fate'], warn: 'You need MAX ally, not just ally, or the scale is eaten.' },
      ],
    },
  ],
};

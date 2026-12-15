// Shadow Knight Epic 1.0 — Innoruuk's Curse. Source: eqlwiki "Shadow Knight Epic Quest" (CC BY-SA 4.0).
const INDIFF = 'Make 100% certain the NPC cons indifferent before you click trade (hide, invis, or IVU for undead), or the items are eaten.';
module.exports = {
  id: 'shadowknight',
  className: 'Shadow Knight',
  name: 'Shadow Knight Epic Quest',
  weapons: ["Innoruuk's Curse"],
  reward: ["Innoruuk's Curse"],
  giver: 'Kurron Ni',
  startZone: 'The Overthere',
  level: '46+',
  wiki: 'Shadow_Knight_Epic_Quest',
  notes: [
    INDIFF,
    'The Letter to Duriek and The Dusty Tome sections are not required.',
    'You need an Enchanter to make the Enchanted Platinum Bar.',
  ],
  stages: [
    {
      id: 'letter',
      name: 'The Letter to Duriek (optional)',
      opt: true,
      steps: [
        { t: 'Hail Kurron Ni in the Overthere outpost', k: 'talk', npc: 'Kurron Ni', zone: 'The Overthere', opt: true },
        { t: 'Give Kurron Ni the Darkforge Breastplate, Greaves, Helm and 900 platinum', k: 'give', npc: 'Kurron Ni', zone: 'The Overthere', give: ['Darkforge Breastplate', 'Darkforge Greaves', 'Darkforge Helm'], opt: true, note: 'The armor comes from the Darkforge Armor quests.' },
        { t: 'Kill Kurron Ni and loot the Letter to Duriek', k: 'kill', mob: 'Kurron Ni', zone: 'The Overthere', get: ['Letter to Duriek'], opt: true },
      ],
    },
    {
      id: 'tome',
      name: 'The Dusty Tome (optional)',
      opt: true,
      steps: [
        { t: 'Give the Letter to Duriek to Duriek Bloodpool', k: 'give', npc: 'Duriek Bloodpool', zone: 'Paineel', give: ['Letter to Duriek'], opt: true },
        { t: 'Give Smaka 1000 platinum for a Cough Elixir', k: 'give', npc: 'Smaka', zone: 'Neriak Foreign Quarter', get: ['Cough Elixir'], opt: true },
        { t: 'Give the Cough Elixir to Duriek Bloodpool', k: 'give', npc: 'Duriek Bloodpool', zone: 'Paineel', give: ['Cough Elixir'], opt: true },
        { t: 'Kill a ratman guard and loot a Dusty Tome', k: 'kill', mob: 'a ratman guard', zone: 'The Hole', get: ['Dusty Tome'], opt: true },
        { t: 'Give the Dusty Tome to Duriek Bloodpool', k: 'give', npc: 'Duriek Bloodpool', zone: 'Paineel', give: ['Dusty Tome'], opt: true },
      ],
    },
    {
      id: 'ghoulbane',
      name: 'The Corrupted Ghoulbane',
      steps: [
        { t: 'Kill the froglok shin lord in the ruins and loot Ghoulbane', k: 'kill', mob: 'The froglok shin lord', zone: 'Upper Guk', get: ['Ghoulbane'] },
        { t: 'Loot the Soul Leech, Dark Sword of Blood (now from the Fear golems Fright, Dread and Terror)', k: 'kill', mob: ['Fright', 'Dread', 'Terror', 'Cazic-Thule'], zone: 'Plane of Fear', get: ['Soul Leech, Dark Sword of Blood'] },
        { t: 'Kill monsters for the Blade of Abrogation', k: 'kill', mob: 'Plane of Sky mobs', zone: 'Plane of Sky', get: ['Blade of Abrogation'] },
        { t: 'Kill Rharzar for a Drake Spine', k: 'kill', mob: 'Rharzar', zone: 'Rathe Mountains', get: ['Drake Spine'] },
        { t: 'Kill ashenbone drakes for a Decrepit Hide', k: 'kill', mob: 'an ashenbone drake', zone: 'Plane of Hate', get: ['Decrepit Hide'] },
        { t: 'Buy a Platinum Bar and have an Enchanter make an Enchanted Platinum Bar', k: 'buy', get: ['Enchanted Platinum Bar'] },
        { t: 'Give the Drake Spine, Decrepit Hide and Enchanted Platinum Bar to Teydar in the evil guild area', k: 'give', npc: 'Teydar', zone: 'Qeynos Aqueducts', give: ['Drake Spine', 'Decrepit Hide', 'Enchanted Platinum Bar'], get: ['Decrepit Sheath'], warn: INDIFF },
        { t: 'Give Ghoulbane, the Soul Leech, the Blade of Abrogation and the Decrepit Sheath to Duriek Bloodpool', k: 'give', npc: 'Duriek Bloodpool', zone: 'Paineel', give: ['Ghoulbane', 'Soul Leech, Dark Sword of Blood', 'Blade of Abrogation', 'Decrepit Sheath'], get: ['Corrupted Ghoulbane'], warn: INDIFF },
      ],
    },
    {
      id: 'shroud',
      name: 'The Dark Shroud',
      steps: [
        { t: 'Hail Lhranc', k: 'talk', npc: 'Lhranc', zone: 'City of Mist', opt: true },
        { t: 'Hail Marl Kastane and say "I have the will of innoruuk", then "What prophecy?"', k: 'talk', npc: 'Marl Kastane', zone: 'Kerra Isle', say: 'I have the will of innoruuk / What prophecy?', get: ['Seal of Kastane'], opt: true },
        { t: 'Give Gerot Kastane the Seal of Kastane', k: 'give', npc: 'Gerot Kastane', zone: 'Paineel', give: ['Seal of Kastane'], get: ['Note to Marl'], opt: true },
        { t: 'Give the Note to Marl to Marl Kastane', k: 'give', npc: 'Marl Kastane', zone: 'Kerra Isle', give: ['Note to Marl'], opt: true },
        { t: 'Hail Knarthenne Skurl and say "what heart of an innocent?"', k: 'talk', npc: 'Knarthenne Skurl', zone: 'Toxxulia Forest', say: 'what heart of an innocent?', get: ['Soulcase'] },
        { t: 'Get a Cell Key from a mimic (looks like a chest) in the city bank', k: 'kill', mob: 'a mimic', zone: 'The Hole', get: ['Cell Key'] },
        { t: 'Give the Cell Key to Caradon', k: 'give', npc: 'Caradon', zone: 'The Hole', give: ['Cell Key'], warn: 'You must be indifferent. Use Hide.' },
        { t: 'Kill Kyrenna (not Caradon, if you can avoid it) and loot the Blood of Kyrenna and Heart of Kyrenna', k: 'kill', mob: 'Kyrenna', zone: 'The Hole', get: ['Blood of Kyrenna', 'Heart of Kyrenna'] },
        { t: 'Give the Blood of Kyrenna to Marl Kastane', k: 'give', npc: 'Marl Kastane', zone: 'Kerra Isle', give: ['Blood of Kyrenna'], get: ['Dark Shroud'], warn: 'Do not feign death for this turn-in. Be hidden and indifferent.' },
      ],
    },
    {
      id: 'coin',
      name: "Lhranc's Coin",
      steps: [
        { t: 'Give the Dark Shroud to the Ghost of Glohnor', k: 'give', npc: 'Ghost of Glohnor', zone: 'The Hole', give: ['Dark Shroud'], warn: 'Make sure you con indifferent with IVU.' },
        { t: 'Kill the Mummy of Glohnor and loot the Head of Glohnor and Glohnor Wrappings', k: 'kill', mob: 'Mummy of Glohnor', zone: 'The Hole', get: ['Head of Glohnor', 'Glohnor Wrappings'] },
        { t: 'Give the Head of Glohnor to Gerot Kastane', k: 'give', npc: 'Gerot Kastane', zone: 'Paineel', give: ['Head of Glohnor'], get: ['Head of the Valiant'], warn: 'Con indifferent with hide.' },
        { t: 'Give the Glohnor Wrappings to Marl Kastane', k: 'give', npc: 'Marl Kastane', zone: 'Kerra Isle', give: ['Glohnor Wrappings'], get: ['Will of Innoruuk'], warn: 'Con indifferent with hide.' },
        { t: 'Combine the Heart of Kyrenna in the Soulcase', k: 'combine', get: ['Heart of the Innocent'] },
        { t: 'Give Lhranc the Corrupted Ghoulbane, Heart of the Innocent, Head of the Valiant and Will of Innoruuk; he respawns with the sword: fight him', k: 'give', npc: 'Lhranc', zone: 'City of Mist', give: ['Corrupted Ghoulbane', 'Heart of the Innocent', 'Head of the Valiant', 'Will of Innoruuk'], get: ["Lhranc's Token"], warn: 'Have someone cast IVU on you before you trade. If you wipe, Lhranc does not despawn.' },
        { t: "When Lhranc dies, a special Marl Kastane spawns just outside his building. Give him Lhranc's Token", k: 'give', npc: 'Marl Kastane', zone: 'City of Mist', give: ["Lhranc's Token"], get: ["Innoruuk's Curse"], warn: "Don't miss him." },
      ],
    },
  ],
};

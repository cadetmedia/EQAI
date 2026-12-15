// Wizard Epic 1.0 — Staff of the Four. Source: eqlwiki "Wizard Epic Quest" (post-revamp checklist, CC BY-SA 4.0).
module.exports = {
  id: 'wizard',
  className: 'Wizard',
  name: 'Wizard Epic Quest',
  weapons: ['Staff of the Four'],
  reward: ['Staff of the Four'],
  giver: 'Solomen',
  startZone: 'Temple of Solusek Ro',
  level: '46+',
  wiki: 'Wizard_Epic_Quest',
  notes: [
    'With an Ornate Velium Pendant you can skip straight to the Golem Sprocket, but then you MUST use the pendant on every turn-in NPC after that, or your turn-ins are eaten.',
    'Evil wizards and Dark Elves: Dargon is in Halas. Use wolf form (the shaman guildmasters are not KOS to it), harmony the NPCs around Dargon, or have someone pull him to the zone line. Bind at the zone line.',
  ],
  stages: [
    {
      id: 'sprocket',
      name: 'Golem Sprocket',
      steps: [
        { t: 'Talk to Solomen and receive a note', k: 'talk', npc: 'Solomen', zone: 'Temple of Solusek Ro', note: 'Optional if you use an Ornate Velium Pendant.' },
        { t: 'Hail Camin at the Vasty Deep Inn, hand him the note and 1000 platinum', k: 'give', npc: 'Camin', zone: 'Erudin', note: 'Optional if you use an Ornate Velium Pendant.' },
        { t: "Buy the potion Ro's Breath from Dargon, outside the shaman guild (900-1100pp)", k: 'buy', npc: 'Dargon', zone: 'Halas', get: ["Ro's Breath"] },
        { t: "Take Ro's Breath to Camin; you get the potion back with a charge missing", k: 'give', npc: 'Camin', zone: 'Erudin', give: ["Ro's Breath"] },
        { t: 'Hand the used potion to Dargon, who turns into Arantir Karondor; hail him and receive a ring', k: 'give', npc: ['Dargon', 'Arantir Karondor'], zone: 'Halas', give: ["Ro's Breath"], note: 'More than one wizard can hail Arantir once he is triggered and each gets a ring.' },
        { t: 'Hand Challice the ring in the basement of the Paladin guild; receive another ring', k: 'give', npc: 'Challice', zone: 'Felwithe' },
        { t: 'Hand the ring to Dargon / Arantir Karondor and ask about the other wizards', k: 'give', npc: ['Dargon', 'Arantir Karondor'], zone: 'Halas', say: 'Who is the gnome?', get: ['Note from Arantir'], note: 'Saying "Who is the gnome?" skips to the end of the conversation.' },
        { t: 'Hand Kandin Firepot the Note from Arantir and say "what oil?"', k: 'give', npc: 'Kandin Firepot', zone: 'Butcherblock Mountains', say: 'what oil?', give: ['Note from Arantir'], get: ['Golem Sprocket'] },
      ],
    },
    {
      id: 'staves',
      name: 'The Two Staves',
      steps: [
        { t: 'Kill Phinigel Autropos and loot the Blue Crystal Staff', k: 'kill', mob: 'Phinigel Autropos', zone: 'Kedge Keep', get: ['Blue Crystal Staff'] },
        { t: 'Kill Venril Sathir and loot the Gnarled Staff', k: 'kill', mob: 'Venril Sathir', zone: "Karnor's Castle", get: ['Gnarled Staff'] },
      ],
    },
    {
      id: 'gabstik',
      name: 'Staff of Gabstik',
      steps: [
        { t: 'Give the Golem Sprocket to a broken golem; an enraged golem spawns', k: 'give', npc: 'a broken golem', zone: 'Plane of Fear', give: ['Golem Sprocket'] },
        { t: 'Kill the enraged golem and loot the Green Oil', k: 'kill', mob: 'an enraged golem', zone: 'Plane of Fear', get: ['Green Oil'] },
        { t: 'Give the Green Oil to Kandin Firepot', k: 'give', npc: 'Kandin Firepot', zone: 'Butcherblock Mountains', give: ['Green Oil'], get: ['Staff of Gabstik', 'Note to Arantir'] },
      ],
    },
    {
      id: 'final',
      name: 'Staff of the Four',
      steps: [
        { t: 'Give the Note to Arantir to Dargon to spawn Arantir Karondor, then hail him', k: 'give', npc: 'Dargon', zone: 'Halas', give: ['Note to Arantir'] },
        { t: 'Give Arantir Karondor the Blue Crystal Staff, Gnarled Staff and Staff of Gabstik; receive a bag', k: 'give', npc: 'Arantir Karondor', zone: 'Halas', give: ['Blue Crystal Staff', 'Gnarled Staff', 'Staff of Gabstik'] },
        { t: 'Give the bag to Solomen', k: 'give', npc: 'Solomen', zone: 'Temple of Solusek Ro', get: ['Staff of the Four'] },
      ],
    },
  ],
};

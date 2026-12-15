// Rogue Epic 1.0 — Ragebringer. Source: eqlwiki "Rogue Epic Quest" (CC BY-SA 4.0).
module.exports = {
  id: 'rogue',
  className: 'Rogue',
  name: 'Rogue Epic Quest',
  weapons: ['Ragebringer'],
  reward: ['Ragebringer'],
  giver: 'Malka Rale',
  startZone: 'Qeynos Aqueducts',
  level: '46+',
  wiki: 'Rogue_Epic_Quest',
  notes: [
    'The Cazic Quill and Jagged Diamond Dagger can drop from General V`ghera and Renux Herkanor. If they do not, quest for them from Vilnius the Small.',
  ],
  stages: [
    {
      id: 'pouch',
      name: "Stanos' Pouch",
      opt: true,
      steps: [
        { t: 'Find Malka Rale (spawns 10 PM game time) and tell her "I can help"', k: 'talk', npc: 'Malka Rale', zone: 'Qeynos Aqueducts', loc: '380, -210', say: 'I can help', get: ["Stanos' Pouch"], note: 'The wiki marks this step optional on Legends. Classic needed level 50, or help from a 50+ rogue.', opt: true },
      ],
    },
    {
      id: 'parchment',
      name: 'Pickpocketing and Travel',
      steps: [
        { t: 'Pickpocket the Stained Parchment Top from Founy Jestands', k: 'other', npc: 'Founy Jestands', zone: 'North Kaladim', get: ['Stained Parchment Top'] },
        { t: 'Pickpocket the Stained Parchment Bottom from Tani N`Mar', k: 'other', npc: 'Tani N`Mar', zone: 'Neriak Third Gate', get: ['Stained Parchment Bottom'] },
        { t: 'Hand Anson Mcbale the pouch and say "I need to see Stanos" to spawn Stanos Herkanor', k: 'give', npc: 'Anson Mcbale', zone: 'Highpass Hold', say: 'I need to see Stanos', give: ["Stanos' Pouch"] },
        { t: 'Give both parchment pieces to Stanos Herkanor', k: 'give', npc: 'Stanos Herkanor', zone: 'Highpass Hold', give: ['Stained Parchment Top', 'Stained Parchment Bottom'], get: ['Combined Parchment'] },
        { t: 'Give the Combined Parchment, 100 platinum and 2 unstacked Bottles of Milk to Eldreth', k: 'give', npc: 'Eldreth', zone: 'Lake Rathetear', give: ['Combined Parchment', '2x Bottle of Milk'], get: ['Scribbled Parchment'] },
        { t: 'Take the Scribbled Parchment to Yendar Starpyre', k: 'give', npc: 'Yendar Starpyre', zone: 'Steamfont Mountains', give: ['Scribbled Parchment'], get: ['Tattered Parchment'] },
      ],
    },
    {
      id: 'souls',
      name: 'Book of Souls',
      steps: [
        { t: 'Pick up the Book of Souls (10 hour ground spawn)', k: 'ground', zone: 'Plane of Hate', loc: '-60, 325, 56', get: ['Book of Souls'] },
      ],
    },
    {
      id: 'renux',
      name: 'Renux Herkanor',
      steps: [
        { t: 'Give Yendar Starpyre the Tattered Parchment and Book of Souls to spawn Renux', k: 'give', npc: 'Yendar Starpyre', zone: 'Steamfont Mountains', give: ['Tattered Parchment', 'Book of Souls'] },
        { t: 'Kill Renux Herkanor and loot the Translated Parchment (and the Jagged Diamond Dagger, if it drops)', k: 'kill', mob: 'Renux Herkanor', zone: 'Steamfont Mountains', get: ['Translated Parchment'] },
      ],
    },
    {
      id: 'vghera',
      name: 'General V`ghera',
      steps: [
        { t: 'Return the Translated Parchment to Stanos Herkanor', k: 'give', npc: 'Stanos Herkanor', zone: 'Highpass Hold', give: ['Translated Parchment'], get: ['Sealed Box'] },
        { t: 'Hand the Sealed Box to any of the dark elves to spawn General V`ghera', k: 'give', npc: 'dark elf', zone: 'Kithicor Forest', give: ['Sealed Box'], warn: 'Do not use hide or invisibility while turning in the box, but DO sneak. Make sure the mob cons indifferent before you trade, or you may lose your progress.' },
        { t: "Kill General V`ghera and loot the General's Pouch (and the Cazic Quill, if it drops)", k: 'kill', mob: 'General V`ghera', zone: 'Kithicor Forest', get: ["General's Pouch"] },
      ],
    },
    {
      id: 'quill',
      name: 'Cazic Quill (if it did not drop)',
      steps: [
        { t: 'Get the Robe of the Kedge from Phinigel Autropos (Kedge Keep), or rarely Coercer Q`ioul (Kithicor)', k: 'kill', mob: ['Phinigel Autropos', 'Coercer Q`ioul'], zone: 'Kedge Keep', get: ['Robe of the Kedge'], opt: true },
        { t: 'Get the Robe of the Ishva from The Ishva Mal (Splitpaw), or rarely Coercer Q`ioul', k: 'kill', mob: ['The Ishva Mal', 'Coercer Q`ioul'], zone: 'Splitpaw', get: ['Robe of the Ishva'], opt: true },
        { t: 'Get the Shining Metallic Robes from the ghoul arch magus (Lower Guk) or Yendar Starpyre', k: 'kill', mob: ['the ghoul arch magus', 'Yendar Starpyre'], zone: 'Lower Guk', get: ['Shining Metallic Robes'], opt: true },
        { t: 'Get the Robe of the Oracle from the Oracle of K`Arnon', k: 'kill', mob: 'Oracle of K`Arnon', zone: 'Ocean of Tears', get: ['Robe of the Oracle'], opt: true },
        { t: 'Turn all four robes in to Vilnius the Small', k: 'give', npc: 'Vilnius the Small', zone: 'West Karana', give: ['Robe of the Kedge', 'Robe of the Ishva', 'Shining Metallic Robes', 'Robe of the Oracle'], get: ['Cazic Quill'], opt: true },
      ],
    },
    {
      id: 'dagger',
      name: 'Jagged Diamond Dagger (if it did not drop)',
      steps: [
        { t: 'Get Fleshripper from the Solusek kobold king', k: 'kill', mob: 'Solusek kobold king', zone: "Nagafen's Lair", get: ['Fleshripper'], opt: true },
        { t: 'Get Painbringer from a Kobold champion', k: 'kill', mob: 'Kobold champion', zone: "Nagafen's Lair", get: ['Painbringer'], opt: true },
        { t: 'Get the Mithril Two-Handed Sword from the froglok king (live side)', k: 'kill', mob: 'The froglok king', zone: 'Lower Guk', get: ['Mithril Two-Handed Sword'], opt: true },
        { t: 'Get the Gigantic Zweihander from Karg Icebear', k: 'kill', mob: 'Karg Icebear', zone: 'Everfrost Peaks', get: ['Gigantic Zweihander'], opt: true },
        { t: 'Turn all four blades in to Vilnius the Small', k: 'give', npc: 'Vilnius the Small', zone: 'West Karana', give: ['Fleshripper', 'Painbringer', 'Mithril Two-Handed Sword', 'Gigantic Zweihander'], get: ['Jagged Diamond Dagger'], opt: true },
      ],
    },
    {
      id: 'final',
      name: 'Ragebringer',
      steps: [
        { t: 'Have the Cazic Quill (dropped or quested)', k: 'other', get: ['Cazic Quill'] },
        { t: 'Have the Jagged Diamond Dagger (dropped or quested)', k: 'other', get: ['Jagged Diamond Dagger'] },
        { t: "Turn in the General's Pouch, Jagged Diamond Dagger and Cazic Quill to Stanos Herkanor", k: 'give', npc: 'Stanos Herkanor', zone: 'Highpass Hold', give: ["General's Pouch", 'Jagged Diamond Dagger', 'Cazic Quill'], get: ['Ragebringer'] },
      ],
    },
  ],
};

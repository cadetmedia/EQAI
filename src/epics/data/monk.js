// Monk Epic 1.0 — Celestial Fists. Source: eqlwiki "Monk Epic Quest" (CC BY-SA 4.0).
// The book Lheao hands over is also called "Celestial Fists", so the final reward is detected from the
// last trade (Book of Celestial Fists + Demon Fangs to Kaiaren), not from holding an item of that name.
module.exports = {
  id: 'monk',
  className: 'Monk',
  name: 'Monk Epic Quest',
  weapons: ['Celestial Fists'],
  reward: [],
  giver: 'Tomekeeper Danl',
  startZone: 'Erudin',
  level: '46+',
  wiki: 'Monk_Epic_Quest',
  notes: [
    'Robe of the Lost Circle → Robe of the Whistling Fists → the Celestial Fists book, then four fists (fire, air, earth, water) and the two Kaiarens.',
    'Turning your final pieces in to MAD Kaiaren instead of SANE Kaiaren loses them.',
  ],
  stages: [
    {
      id: 'lostcircle',
      name: 'Robe of the Lost Circle',
      steps: [
        { t: 'Kill Brother Zephyl or Brother Qwinn and loot the Robe of the Lost Circle (or do the sub-quest below)', k: 'kill', mob: ['Brother Zephyl', 'Brother Qwinn'], zone: 'Rathe Mountains / South Karana', get: ['Robe of the Lost Circle'] },
        { t: 'Sub-quest: get the Purple Headband (via quests)', k: 'other', get: ['Purple Headband'], opt: true },
        { t: 'Sub-quest: get the Red Sash of Order (via quests)', k: 'other', get: ['Red Sash of Order'], opt: true },
        { t: "Sub-quest: kill Targin the Rock in the King's room and loot the Code of Zan Fi", k: 'kill', mob: 'Targin the Rock', zone: "Nagafen's Lair", get: ['Code of Zan Fi'], opt: true },
        { t: 'Sub-quest: kill Raster of Guk and loot The Idol', k: 'kill', mob: 'Raster of Guk', zone: 'Lower Guk', get: ['The Idol'], opt: true },
        { t: 'Sub-quest: give the Purple Headband and Code of Zan Fi to Brother Qwinn', k: 'give', npc: 'Brother Qwinn', zone: 'South Karana', give: ['Purple Headband', 'Code of Zan Fi'], get: ['Needle of the Void'], opt: true },
        { t: 'Sub-quest: give the Red Sash of Order and The Idol to Brother Zephyl', k: 'give', npc: 'Brother Zephyl', zone: 'Rathe Mountains', give: ['Red Sash of Order', 'The Idol'], get: ['Rare Robe Pattern'], opt: true, warn: 'You cannot multi-quest the idol and sash.' },
        { t: 'Sub-quest: combine a Shadow Wolf Pelt, Silk Swatch and Spell: Gather Shadows in a sewing kit (Tailoring 36)', k: 'combine', get: ['Shadow Silk'], opt: true },
        { t: "Sub-quest: combine the Shadow Silk, Needle of the Void, Rare Robe Pattern and Song: Jonthan's Whistling Warsong in a sewing kit", k: 'combine', get: ['Robe of the Lost Circle'], opt: true },
      ],
    },
    {
      id: 'whistling',
      name: 'Robe of the Whistling Fists',
      steps: [
        { t: 'Kill an iksar betrayer and loot A Metal Pipe (Fi)', k: 'kill', mob: 'an iksar betrayer', zone: 'Chardok', get: ['A Metal Pipe|Metal Pipe'] },
        { t: 'Kill a drolvarg pawbuster and loot A Metal Pipe (Zan)', k: 'kill', mob: 'a drolvarg pawbuster', zone: "Karnor's Castle", get: ['A Metal Pipe|Metal Pipe'] },
        { t: 'Give both pipes and the Robe of the Lost Circle to Brother Balatin (on a pyramid in the wizard spires)', k: 'give', npc: 'Brother Balatin', zone: 'Dreadlands', loc: '981, 9057, 1102', give: ['2x A Metal Pipe|Metal Pipe', 'Robe of the Lost Circle'], get: ['Robe of the Whistling Fists'], warn: 'He must not be aggro on you. Charm and sneak work; pacify does not.' },
      ],
    },
    {
      id: 'book',
      name: 'The Celestial Fists Book',
      steps: [
        { t: 'Get an Immortals book from any named mob in Skyfire', k: 'kill', mob: 'any named', zone: 'Skyfire Mountains', get: ['Immortals'] },
        { t: 'Give the Immortals book to Tomekeeper Danl in the library', k: 'give', npc: 'Tomekeeper Danl', zone: 'Erudin', give: ['Immortals'], get: ["Danl's Reference"], warn: 'Do not turn in while feigned. Danl will eat it.' },
        { t: "Give Danl's Reference and the Robe of the Whistling Fists to Lheao in the hidden cove", k: 'give', npc: 'Lheao', zone: 'Timorous Deep', give: ["Danl's Reference", 'Robe of the Whistling Fists'], get: ['Celestial Fists'], note: 'Save this until close to the end so you can keep wearing your robe.' },
      ],
    },
    {
      id: 'fire',
      name: 'Fist of Fire',
      steps: [
        { t: 'Find a fire sprite and say "I challenge Eejag" to spawn Eejag', k: 'spawn', npc: 'a fire sprite', zone: 'Lavastorm Mountains', say: 'I challenge Eejag' },
        { t: 'Kill Eejag and loot the Charred Scale', k: 'kill', mob: 'Eejag', zone: 'Lavastorm Mountains', get: ['Charred Scale'] },
      ],
    },
    {
      id: 'air',
      name: 'Fist of Air',
      steps: [
        { t: "Hand the Charred Scale to a presence on Dojorn's Island (island 1.5) to spawn Gwan", k: 'give', npc: 'a presence', zone: 'Plane of Sky', give: ['Charred Scale'] },
        { t: 'Kill Gwan and loot the Breath of Gwan', k: 'kill', mob: 'Gwan', zone: 'Plane of Sky', get: ['Breath of Gwan'] },
      ],
    },
    {
      id: 'earth',
      name: 'Fist of Earth',
      steps: [
        { t: 'Hand the Breath of Gwan to a sleeping ogre to spawn Trunt', k: 'give', npc: 'a sleeping ogre', zone: 'Mines of Nurga', give: ['Breath of Gwan'], warn: 'The ogre must con indifferent. Sneak up from behind to turn in.' },
        { t: "Kill Trunt and loot Trunt's Head", k: 'kill', mob: 'Trunt', zone: 'Mines of Nurga', get: ["Trunt's Head"] },
      ],
    },
    {
      id: 'water',
      name: 'Fist of Water',
      steps: [
        { t: "Optional: find the dark elf Deep in the underwater caverns and show her Trunt's Head (she gives it back and despawns)", k: 'give', npc: 'Deep', zone: 'Lake Rathetear', opt: true },
        { t: "Give Trunt's Head to the monk Astral Projection", k: 'give', npc: 'Astral Projection', zone: 'The Overthere', give: ["Trunt's Head"], get: ['Eye of Kaiaren'] },
        { t: 'Give the Eye of Kaiaren to the Astral Projection on the platform; Vorash and Deep spawn', k: 'give', npc: 'Astral Projection', zone: 'Lake of Ill Omen', give: ['Eye of Kaiaren'] },
        { t: 'Kill Vorash, then Xenevorash when he spawns, and loot the Demon Fangs', k: 'kill', mob: ['Xenevorash', 'Vorash'], zone: 'Lake of Ill Omen', get: ['Demon Fangs'] },
      ],
    },
    {
      id: 'kaiaren',
      name: 'The Two Kaiarens',
      steps: [
        { t: 'Give the Celestial Fists book to MAD Kaiaren at the ruins near Sebilis; he hands it back and attacks (kill him or feign off)', k: 'give', npc: 'Kaiaren', zone: "Trakanon's Teeth", give: ['Celestial Fists'], warn: 'Have the Demon Fangs in hand first. Sane Kaiaren despawns within 30 minutes, and if you lose the book you cannot spawn him again.' },
        { t: 'Find SANE Kaiaren in the empty hut by the lake and hand him the book', k: 'give', npc: 'Kaiaren', zone: "Trakanon's Teeth", loc: '305, 2470', give: ['Celestial Fists'], get: ['Book of Celestial Fists'] },
      ],
    },
    {
      id: 'final',
      name: 'Celestial Fists',
      steps: [
        { t: 'Give the Book of Celestial Fists and the Demon Fangs to SANE Kaiaren', k: 'give', npc: 'Kaiaren', zone: "Trakanon's Teeth", loc: '305, 2470', give: ['Book of Celestial Fists', 'Demon Fangs'], warn: 'SANE Kaiaren only. Mad Kaiaren eats the items.' },
      ],
    },
  ],
};

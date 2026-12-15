// Warrior Epic 1.0 — Jagged Blade of War. Source: eqlwiki "Warrior Epic Quest" (CC BY-SA 4.0).
module.exports = {
  id: 'warrior',
  className: 'Warrior',
  name: 'Warrior Epic Quest',
  weapons: ['Jagged Blade of War', 'Blade of Strategy + Blade of Tactics'],
  reward: ['Jagged Blade of War', 'Blade of Strategy', 'Blade of Tactics'],
  giver: 'Kargek Redblade / Wenden Blackhammer',
  startZone: 'East Freeport',
  level: '46+',
  wiki: 'Warrior_Epic_Quest',
  notes: [
    'Two hilts, two blades and the Red Scabbard, combined into the Jagged Blade of War.',
    'Combine the Jagged Blade of War in the Red Scabbard to split it into the Blade of Strategy and Blade of Tactics; combine those two in the scabbard to get the Jagged Blade back.',
    'You need a Diamond, a Jacinth and a Black Sapphire: buy or farm them.',
  ],
  stages: [
    {
      id: 'jeweled',
      name: 'Jeweled Dragon Head Hilt',
      steps: [
        { t: 'Hail Kargek Redblade and Wenden Blackhammer', k: 'talk', npc: ['Kargek Redblade', 'Wenden Blackhammer'], zone: 'East Freeport', opt: true },
        { t: 'Retrieve the Unjeweled Dragon Head Hilt from the bottom of the lake', k: 'ground', zone: 'Lake Rathetear', get: ['Unjeweled Dragon Head Hilt'] },
        { t: 'Get a Diamond, a Jacinth and a Black Sapphire', k: 'buy', get: ['Diamond', 'Jacinth', 'Black Sapphire'] },
        { t: 'Give the Unjeweled Dragon Head Hilt, Diamond, Jacinth and Black Sapphire to Wenden Blackhammer', k: 'give', npc: 'Wenden Blackhammer', zone: 'East Freeport', give: ['Unjeweled Dragon Head Hilt', 'Diamond', 'Jacinth', 'Black Sapphire'], get: ['Jeweled Dragon Head Hilt'] },
      ],
    },
    {
      id: 'finely',
      name: 'Finely Crafted Dragon Head Hilt',
      steps: [
        { t: 'Retrieve the Severely Damaged Dragon Head Hilt from the chessboard', k: 'ground', zone: 'Timorous Deep', get: ['Severely Damaged Dragon Head Hilt'] },
        { t: 'Kill a mountain giant patriarch and loot a Giant Sized Monocle', k: 'kill', mob: 'A mountain giant patriarch', zone: 'Dreadlands', get: ['Giant Sized Monocle'] },
        { t: 'Give the Giant Sized Monocle to Mentrax Mountainbone', k: 'give', npc: 'Mentrax Mountainbone', zone: 'Frontier Mountains', give: ['Giant Sized Monocle'], get: ['Rejesiam Ore'] },
        { t: 'Kill Fright, Dread or Terror and loot a Ball of Everliving Golem', k: 'kill', mob: ['Fright', 'Dread', 'Terror'], zone: 'Plane of Fear', get: ['Ball of Everliving Golem'] },
        { t: 'Give the Severely Damaged Dragon Head Hilt, Rejesiam Ore and Ball of Everliving Golem to Wenden Blackhammer', k: 'give', npc: 'Wenden Blackhammer', zone: 'East Freeport', give: ['Severely Damaged Dragon Head Hilt', 'Rejesiam Ore', 'Ball of Everliving Golem'], get: ['Finely Crafted Dragon Head Hilt'], note: 'Can be multi-quested.' },
      ],
    },
    {
      id: 'blades',
      name: 'The Blades',
      steps: [
        { t: 'Kill Denken Strongpick and loot the Ancient Sword Blade (always drops)', k: 'kill', mob: 'Denken Strongpick', zone: 'Ocean of Tears', get: ['Ancient Sword Blade'], note: 'The other way (Block of Permafrost, Keg of Vox Tail Ale and two Rebreathers handed to Denken) is slow and expensive.' },
        { t: 'Kill Queen Velazul Di`zok and loot the Ancient Blade', k: 'kill', mob: ['Queen Velazul Di`zok', "Queen Velazul Di'zok"], zone: 'Chardok', get: ['Ancient Blade'] },
      ],
    },
    {
      id: 'scabbard',
      name: 'The Red Scabbard',
      steps: [
        { t: 'Hail Kargek Redblade and say "what favor"', k: 'talk', npc: 'Kargek Redblade', zone: 'East Freeport', say: 'what favor', get: ['Wax Sealed Note'] },
        { t: 'Give the Wax Sealed Note to Oknoggin Stonesmacker', k: 'give', npc: 'Oknoggin Stonesmacker', zone: 'Feerrott', loc: '800, 1140', give: ['Wax Sealed Note'], get: ['Tiny Lute'] },
        { t: 'Give the Tiny Lute to Kargek Redblade', k: 'give', npc: 'Kargek Redblade', zone: 'East Freeport', give: ['Tiny Lute'], get: ["Redblade's Legacy"] },
        { t: "Give Redblade's Legacy to Tenal Redblade", k: 'give', npc: 'Tenal Redblade', zone: 'East Karana', give: ["Redblade's Legacy"], get: ['Totem of the Freezing War'] },
        { t: 'Kill goblin wizards and loot a Heart of Frost', k: 'kill', mob: 'a goblin wizard', zone: 'Permafrost', get: ['Heart of Frost'] },
        { t: 'Give the Totem of the Freezing War and Heart of Frost to Tenal Redblade', k: 'give', npc: 'Tenal Redblade', zone: 'East Karana', give: ['Totem of the Freezing War', 'Heart of Frost'], get: ['Totem of Fiery War'] },
        { t: 'Kill a red dragon and loot Red Dragon Scales', k: 'kill', mob: ['Lord Nagafen', 'Ragefire', 'Nortlav the Scalekeeper', 'Talendor'], zone: "Nagafen's Lair / The Hole / Skyfire Mountains", get: ['Red Dragon Scales'], note: "Lord Nagafen or Ragefire (Nagafen's Lair), Nortlav the Scalekeeper (The Hole) or Talendor (Skyfire)." },
        { t: 'Kill a green dragon and loot Green Dragon Scales', k: 'kill', mob: ['Severilous', 'Hoshkar'], zone: "Emerald Jungle / Veeshan's Peak", get: ['Green Dragon Scales'] },
        { t: 'Give the Totem of Fiery War, Red Dragon Scales and Green Dragon Scales to Tenal Redblade', k: 'give', npc: 'Tenal Redblade', zone: 'East Karana', give: ['Totem of Fiery War', 'Red Dragon Scales', 'Green Dragon Scales'], get: ['Mark of the Sword'] },
        { t: 'Kill Maestro and loot the Hand of the Maestro', k: 'kill', mob: 'Maestro', zone: 'Plane of Hate', get: ['Hand of the Maestro'] },
        { t: 'Give the Mark of the Sword and Hand of the Maestro to Tenal Redblade', k: 'give', npc: 'Tenal Redblade', zone: 'East Karana', give: ['Mark of the Sword', 'Hand of the Maestro'], get: ['Tenal`s Note to Kargek'] },
        { t: 'Kill the Spiroc Lord and loot the Spiroc Wingblade', k: 'kill', mob: 'Spiroc Lord', zone: 'Plane of Sky', get: ['Spiroc Wingblade'] },
        { t: 'Give Tenal`s Note to Kargek and the Spiroc Wingblade to Kargek Redblade', k: 'give', npc: 'Kargek Redblade', zone: 'East Freeport', give: ['Tenal`s Note to Kargek', 'Spiroc Wingblade'], get: ['Red Scabbard'] },
      ],
    },
    {
      id: 'final',
      name: 'Jagged Blade of War',
      steps: [
        { t: 'Combine both hilts and both blades in the Red Scabbard', k: 'combine', get: ['Jagged Blade of War|Blade of Strategy|Blade of Tactics'] },
      ],
    },
  ],
};

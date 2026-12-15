// Beastlord Epic 1.0 — Claws of the Savage Spirit. Source: eqlwiki "Beastlord Epic Quest" (CC BY-SA 4.0).
// The only epic page written for the EverQuest Legends version of the quest.
module.exports = {
  id: 'beastlord',
  className: 'Beastlord',
  name: 'Beastlord Epic Quest',
  weapons: ['Claw of the Savage Spirit (x2)'],
  reward: ['Claw of the Savage Spirit'],
  giver: 'Elder Animist Dumu',
  startZone: 'Field of Bone',
  level: '46+',
  wiki: 'Beastlord_Epic_Quest',
  notes: [
    'This checklist follows the EverQuest Legends version of the quest (the wiki page was rewritten for Legends).',
    'Complete the stages in order. Keep every seal, claw and container until the final turn-in.',
    'Elder Animist Dumu is on the small island north of the Field of Bone (3303, 2057, -155).',
  ],
  stages: [
    {
      id: 'start',
      name: 'Start the Quest',
      steps: [
        { t: "Kill the Skeletal Warlord and loot his quest drop (Ancient War Commendation)", k: 'kill', mob: 'Skeletal Warlord', zone: "Karnor's Castle", get: ['Ancient War Commendation'] },
        { t: 'Hail Elder Animist Dumu, say "what beast", and give him the Ancient War Commendation', k: 'give', npc: 'Elder Animist Dumu', zone: 'Field of Bone', loc: '3303, 2057, -155', say: 'what beast', give: ['Ancient War Commendation'], get: ['Official Seal of the Khati Sha'], note: 'You also receive a Carved Wooden Chest.' },
      ],
    },
    {
      id: 'spirits',
      name: 'The Six Spirit Encounters',
      steps: [
        { t: 'Give Scout Vyrak (west side) the seal, kill the spirit just south of him and loot the Totem of Gorilla', k: 'kill', npc: 'Scout Vyrak', mob: 'spirit', zone: 'Emerald Jungle', loc: 'Vyrak 248, 4204, 32 · spirit -568, 4053, -53', get: ['Totem of Gorilla|Totem of the Gorilla'] },
        { t: 'Hand Scout Vyrak the Totem of Gorilla', k: 'give', npc: 'Scout Vyrak', zone: 'Emerald Jungle', give: ['Totem of Gorilla|Totem of the Gorilla'], get: ['Wrapped Gorilla Totem'] },
        { t: 'Give Scout Saoirse (just inside the zone) the seal, then kill The Icebound Spirit in the ice giant fortress (near the raid Voidling)', k: 'kill', npc: 'Scout Saoirse', mob: 'The Icebound Spirit', zone: 'Permafrost', loc: 'Saoirse -231, -26, 4', get: ['Totem of the Ice Bear'] },
        { t: 'Return the Totem of the Ice Bear to Scout Saoirse', k: 'give', npc: 'Scout Saoirse', zone: 'Permafrost', give: ['Totem of the Ice Bear'], get: ['Wrapped Ice Bear Totem'], note: 'She also hands the Official Seal of the Khati Sha back. If she will not take the totem, zone out and back in.' },
        { t: 'Give Scout Noglak (east side) the seal, kill the spirit north of him and loot the Totem of the Spider', k: 'kill', npc: 'Scout Noglak', mob: 'spirit', zone: 'Feerrott', loc: 'Noglak 367, -2439, -37 · spirit 1104, -2828, -10', get: ['Totem of the Spider'] },
        { t: 'Hand Scout Noglak the Totem of the Spider', k: 'give', npc: 'Scout Noglak', zone: 'Feerrott', give: ['Totem of the Spider'], get: ['Wrapped Spider Totem'] },
        { t: 'Give Scout Rauntiq (east side) the seal, kill the spirit to his south and loot the Totem of the Wolf', k: 'kill', npc: 'Scout Rauntiq', mob: 'spirit', zone: 'Lesser Faydark', loc: 'Rauntiq 192, -1894, -50 · spirit -267, -1649, 4', get: ['Totem of the Wolf'] },
        { t: 'Hand Scout Rauntiq the Totem of the Wolf', k: 'give', npc: 'Scout Rauntiq', zone: 'Lesser Faydark', give: ['Totem of the Wolf'], get: ['Wrapped Wolf Totem'] },
        { t: 'Give Scout Skogsra (northeast corner) the seal, then levitate up the waterfall and kill the spirit on top, and loot its totem', k: 'kill', npc: 'Scout Skogsra', mob: 'spirit', zone: 'Stonebrunt Mountains', loc: 'Skogsra 3642, -3532, 1308', warn: 'You need levitation for this one. Have a Bat Wing before you hand the seal in.' },
        { t: 'Hand Scout Skogsra the totem you looted', k: 'give', npc: 'Scout Skogsra', zone: 'Stonebrunt Mountains', get: ['Wrapped Watcher Totem'] },
        { t: "Give Scout ODyer (by the Tomar's Terrorfields zone line) the seal, kill the spirit northeast of him and loot its totem", k: 'kill', npc: ['Scout ODyer', "Scout O'Dyer"], mob: 'spirit', zone: 'Swamp of No Hope', loc: 'ODyer -3654, 2324, 40 · spirit -2900, 2187, -11', note: 'Bring 150+ magic resist: its Death Roll hurts.' },
        { t: 'Hand Scout ODyer the totem you looted', k: 'give', npc: ['Scout ODyer', "Scout O'Dyer"], zone: 'Swamp of No Hope', get: ['Wrapped Alligator Totem'] },
        { t: 'Combine the six wrapped totems / seals and give the result to Elder Animist Dumu', k: 'give', npc: 'Elder Animist Dumu', zone: 'Field of Bone', loc: '3303, 2057, -155', note: 'Combine them in the Carved Wooden Chest first, then hand Dumu the combined chest.' },
      ],
    },
    {
      id: 'images',
      name: 'Timorous Deep: The Six Images',
      steps: [
        { t: 'Give Scout Sihmoj (on one of the two small islands in the southwest) the combined spirit seals; receive a six-slot quest bag', k: 'give', npc: 'Scout Sihmoj', zone: 'Timorous Deep', loc: '-8974, 2978, 259' },
        { t: 'Kill all six images that spawn in the nearby building and loot their quest items', k: 'kill', mob: 'image', zone: 'Timorous Deep' },
        { t: 'Put the six items in the quest bag, combine it, and return the bag to Scout Sihmoj', k: 'give', npc: 'Scout Sihmoj', zone: 'Timorous Deep' },
        { t: 'Give the completed quest bag to Elder Animist Dumu; receive a note', k: 'give', npc: 'Elder Animist Dumu', zone: 'Field of Bone', loc: '3303, 2057, -155' },
      ],
    },
    {
      id: 'box',
      name: 'The Collection Box',
      steps: [
        { t: 'Give Librarian Zimor (by the Shadow Knight guild temple) the note from Dumu; receive a receipt', k: 'give', npc: 'Librarian Zimor', zone: 'Cabilis', loc: '973, 298' },
        { t: 'Give Weapons Master Paqas (near the Greater Faydark zone line) the receipt; receive the quest collection box', k: 'give', npc: 'Weapons Master Paqas', zone: 'Butcherblock Mountains', loc: '-1153, -1946', note: 'Keep this box: the next combines need it.' },
      ],
    },
    {
      id: 'components',
      name: 'The Four Armory Components',
      steps: [
        { t: 'Kill Spectral Champions and Spectral Commanders until you have two Gems of the Void', k: 'kill', mob: ['Spectral Champion', 'Spectral Commander'], zone: "Trakanon's Teeth", get: ['2x Gem of the Void'] },
        { t: 'Kill Myconids and loot a Chunk of Dense Fungal Padding', k: 'kill', mob: ['Myconid', 'a myconid'], zone: 'Old Sebilis', get: ['Chunk of Dense Fungal Padding'] },
        { t: 'Kill the Mighty Golem and loot a Skyiron Shard', k: 'kill', mob: 'Mighty Golem', zone: 'City of Mist', get: ['Skyiron Shard'] },
      ],
    },
    {
      id: 'claws',
      name: 'The Bane Claws',
      steps: [
        { t: 'Put 2 Gems of the Void, the Chunk of Dense Fungal Padding and the Skyiron Shard in the collection box and combine', k: 'combine', zone: 'Butcherblock Mountains', warn: 'Do not hand the four items to Paqas loose. Combine them in the box first.' },
        { t: 'Give the combined box to Weapons Master Paqas', k: 'give', npc: 'Weapons Master Paqas', zone: 'Butcherblock Mountains', loc: '-1153, -1946', get: ['2x Jagged Claw of Rending'] },
      ],
    },
    {
      id: 'sealofwar',
      name: 'The Khati Sha Seal of War',
      steps: [
        { t: 'Give Elder Animist Dumu both Jagged Claws of Rending; he returns them with the Khati Sha Seal of War and the final quest box', k: 'give', npc: 'Elder Animist Dumu', zone: 'Field of Bone', loc: '3303, 2057, -155', give: ['2x Jagged Claw of Rending'], get: ['Khati Sha Seal of War'] },
      ],
    },
    {
      id: 'draz',
      name: 'Draz Nurakk',
      steps: [
        { t: 'Give Scout Zydox (toward the east end of the zone) the Khati Sha Seal of War to spawn Draz Nurakk', k: 'give', npc: 'Scout Zydox', zone: 'Kaesora', give: ['Khati Sha Seal of War'] },
        { t: "Kill Draz Nurakk using the two Jagged Claws of Rending, and loot Draz Nurakk's Head", k: 'kill', mob: 'Draz Nurakk', zone: 'Kaesora', get: ["Draz Nurakk's Head"], warn: 'Draz Nurakk is immune to ordinary melee. The claws are the bane weapons.' },
      ],
    },
    {
      id: 'final',
      name: 'Claws of the Savage Spirit',
      steps: [
        { t: "Combine Draz Nurakk's Head, the Khati Sha Seal of War and both Jagged Claws of Rending in the final quest box", k: 'combine' },
        { t: 'Give the combined box to Elder Animist Dumu', k: 'give', npc: 'Elder Animist Dumu', zone: 'Field of Bone', loc: '3303, 2057, -155', get: ['Claw of the Savage Spirit'] },
      ],
    },
  ],
};

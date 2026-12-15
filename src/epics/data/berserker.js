// Berserker Epic 1.0 — Kerasian Axe of Ire. Source: eqlwiki "Berserker Epic Quest" (CC BY-SA 4.0).
module.exports = {
  id: 'berserker',
  className: 'Berserker',
  name: 'Berserker Epic Quest',
  weapons: ['Kerasian Axe of Ire'],
  reward: ['Kerasian Axe of Ire'],
  giver: 'Keras McArik',
  startZone: 'Lake of Ill Omen',
  level: '46+',
  wiki: 'Berserker_Epic_Quest',
  notes: [
    'Keras McArik is at -110, -3400, 235 in the Lake of Ill Omen. Every trial starts and ends with him, and each one trades a medal for the next.',
  ],
  stages: [
    {
      id: 'stride',
      name: 'A Great Stride',
      steps: [
        { t: 'Hail Keras McArik and follow his dialogue', k: 'talk', npc: 'Keras McArik', zone: 'Lake of Ill Omen', loc: '-110, -3400, 235', say: 'I wish to master the fires. / I wish to take this great stride.', get: ['Throwing Axe of the Spirit', 'Medal of Blood'] },
      ],
    },
    {
      id: 'blood',
      name: 'Trial of Blood',
      steps: [
        { t: 'Give Lingering Axefall the Throwing Axe of the Spirit (he does not answer hails)', k: 'give', npc: 'Lingering Axefall', zone: 'Lake of Ill Omen', loc: '65, 2490, 210', give: ['Throwing Axe of the Spirit'], get: ['Bore Axe of the Spirit|Bore Axes of the Spirit'], note: 'Ask him "What were you sent to defeat?" and the Impervious Bloodbeast spawns to the north (635, 2455, 260).' },
        { t: 'Kill the Impervious Bloodbeast with the Bore Axes and loot a Bloodbeast Tooth', k: 'kill', mob: 'Impervious Bloodbeast', zone: 'Lake of Ill Omen', loc: '635, 2455, 260', get: ['Bloodbeast Tooth'], note: 'Stay out of melee and throw the axes. Hail Lingering Axefall for three more when you run out.' },
        { t: 'Give Keras McArik the Bloodbeast Tooth and the Medal of Blood', k: 'give', npc: 'Keras McArik', zone: 'Lake of Ill Omen', give: ['Bloodbeast Tooth', 'Medal of Blood'], get: ['Medal of Mirages'], note: 'He also gives you three McArik-Crafted Bandages.' },
      ],
    },
    {
      id: 'mirages',
      name: 'Trial of the Mirages',
      steps: [
        { t: 'Tell Keras McArik you are ready for the challenge', k: 'talk', npc: 'Keras McArik', zone: 'Lake of Ill Omen', say: 'I am ready for this challenge.', get: ['Sealed Note for Mardic'] },
        { t: 'Give Mardic Crimsonsteel the Sealed Note for Mardic (you are ported to a sealed room)', k: 'give', npc: 'Mardic Crimsonsteel', zone: 'Field of Bone', loc: '2115, 3625, -145', give: ['Sealed Note for Mardic'] },
        { t: "Kill the Berserker's Image alone and loot the Axe of Lost Souls, then say \"Return\"", k: 'kill', mob: "Berserker's Image", lvl: 46, zone: 'Field of Bone', say: 'Return', get: ['Axe of Lost Souls'], warn: 'Solo only. Anyone helping you fails the trial.' },
        { t: 'Hail Mardic Crimsonsteel to receive the Image Essence', k: 'talk', npc: 'Mardic Crimsonsteel', zone: 'Field of Bone', get: ['Image Essence'] },
        { t: 'Give Keras McArik the Image Essence and the Medal of Mirages', k: 'give', npc: 'Keras McArik', zone: 'Lake of Ill Omen', give: ['Image Essence', 'Medal of Mirages'], get: ['Medal of Strategy'] },
      ],
    },
    {
      id: 'strategy',
      name: 'Trial of Strategy',
      steps: [
        { t: 'Tell Keras McArik you will strategize in battle', k: 'talk', npc: 'Keras McArik', zone: 'Lake of Ill Omen', say: 'I will strategize in battle.', get: ['Note for Treanik'] },
        { t: 'Give Treanik Ireblade the Note for Treanik and follow her dialogue', k: 'give', npc: 'Treanik Ireblade', zone: "Dagnor's Cauldron", loc: '-1585, 210, 180', say: 'How what beast fights? / What sense of strategy?', give: ['Note for Treanik'] },
        { t: "Kill Praklion of the Cauldron and loot Treanik's Tarnished Axe", k: 'kill', mob: 'Praklion of the Cauldron', zone: "Dagnor's Cauldron", loc: '-525, -1400', get: ["Treanik's Tarnished Axe"], note: 'Underwater; bring breathing and some friends.' },
        { t: "Give Treanik Ireblade Treanik's Tarnished Axe", k: 'give', npc: 'Treanik Ireblade', zone: "Dagnor's Cauldron", give: ["Treanik's Tarnished Axe"], get: ['Bone Trinket|A Bone Trinket'] },
        { t: 'Give Keras McArik the Bone Trinket and the Medal of Strategy', k: 'give', npc: 'Keras McArik', zone: 'Lake of Ill Omen', give: ['Bone Trinket|A Bone Trinket', 'Medal of Strategy'], get: ['Medal of Fervid Rage'] },
      ],
    },
    {
      id: 'fervid',
      name: 'Trial of Fervid Rage',
      steps: [
        { t: 'Follow Keras McArik\'s dialogue for the next trial', k: 'talk', npc: 'Keras McArik', zone: 'Lake of Ill Omen', say: 'I am ready. / Never control the rage? / Face one? / Enraged essence?', opt: true },
        { t: 'Kill scarelings until an Enraged Imp spawns, kill it to spawn the Ireblind Imp, then kill that and loot the Burning Essence of Rage', k: 'kill', mob: 'Ireblind Imp', zone: 'Plane of Fear', get: ['Burning Essence of Rage'], warn: 'The Ireblind Imp has near zone-wide aggro and a nasty AE mez.' },
        { t: 'Give Keras McArik the Burning Essence of Rage and the Medal of Fervid Rage', k: 'give', npc: 'Keras McArik', zone: 'Lake of Ill Omen', give: ['Burning Essence of Rage', 'Medal of Fervid Rage'], get: ['Medal of Hunting'] },
      ],
    },
    {
      id: 'hunting',
      name: 'Trial of Hunting',
      steps: [
        { t: 'Ask Keras McArik what you must do', k: 'talk', npc: 'Keras McArik', zone: 'Lake of Ill Omen', say: 'What must I do?', get: ['McArik Reagent Satchel|McArik Reagent Bag'] },
        { t: 'Kill the Disease-Ridden Gorilla (placeholder "a tottering ape" near -1525, -90) and loot a Decaying Liver', k: 'kill', mob: 'Disease-Ridden Gorilla', zone: 'Emerald Jungle', loc: '-1525, -90', get: ['Decaying Liver'] },
        { t: 'Kill the Gnashing Kobold (placeholder "a kobold") and loot a Gnashing Kobold Paw', k: 'kill', mob: 'Gnashing Kobold', zone: 'Stonebrunt Mountains', loc: '1885, 2340', get: ['Gnashing Kobold Paw'] },
        { t: 'Kill the Reeking Skunk and loot a Scent Gland', k: 'kill', mob: 'Reeking Skunk', zone: 'Toxxulia Forest', get: ['Scent Gland'] },
        { t: 'Make or buy a Gate Potion', k: 'combine', get: ['Gate Potion'], note: 'Alchemy.' },
        { t: 'Combine the Decaying Liver, Gnashing Kobold Paw, Scent Gland and Gate Potion in the reagent satchel', k: 'combine', get: ['Bag of Image Essence Dust'] },
        { t: 'Give Keras McArik the Bag of Image Essence Dust and the Medal of Hunting', k: 'give', npc: 'Keras McArik', zone: 'Lake of Ill Omen', give: ['Bag of Image Essence Dust', 'Medal of Hunting'], get: ['Medal of Mastery'] },
      ],
    },
    {
      id: 'mastery',
      name: 'Trial of Mastery',
      steps: [
        { t: 'Ask Keras McArik about the next challenge', k: 'talk', npc: 'Keras McArik', zone: 'Lake of Ill Omen', say: 'What next challenge? / What next test?', opt: true },
        { t: 'Give Lurking Hopeful 1000 platinum (she spawns about 11 PM to 7 AM game time, north of where the river splits)', k: 'give', npc: 'Lurking Hopeful', zone: 'Warsliks Woods', loc: '175, 630', give: ['1000 Platinum'] },
        { t: 'Target the Raving Goblinmaster and say "I am a berserker and I am ready", then clear four waves (60 seconds each), moving north each time', k: 'spawn', npc: 'Raving Goblinmaster', zone: 'Warsliks Woods', say: 'I am a berserker and I am ready.' },
        { t: "Hail the Raving Goblinmaster for the final fight, kill him and loot the Maniac's Garbled Tome", k: 'kill', mob: 'Raving Goblinmaster', zone: 'Warsliks Woods', get: ["Maniac's Garbled Tome|A Maniac's Garbled Tome"] },
      ],
    },
    {
      id: 'final',
      name: 'Kerasian Axe of Ire',
      steps: [
        { t: "Give Keras McArik the Maniac's Garbled Tome and the Medal of Mastery", k: 'give', npc: 'Keras McArik', zone: 'Lake of Ill Omen', give: ["Maniac's Garbled Tome|A Maniac's Garbled Tome", 'Medal of Mastery'], get: ['Kerasian Axe of Ire'] },
      ],
    },
  ],
};

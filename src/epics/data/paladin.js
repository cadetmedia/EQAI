// Paladin Epic 1.0 — Fiery Defender. Source: eqlwiki "Paladin Epic Quest" (CC BY-SA 4.0).
module.exports = {
  id: 'paladin',
  className: 'Paladin',
  name: 'Paladin Epic Quest',
  weapons: ['Fiery Defender'],
  reward: ['Fiery Defender'],
  giver: 'Irak Altil',
  startZone: 'Plane of Fear',
  level: '46+',
  wiki: 'Paladin_Epic_Quest',
  notes: [
    'Needs the Fiery Avenger first (which needs SoulFire and Ghoulbane).',
    'Purify three tainted darksteel pieces, trade them for the Mark of Atonement, and give it with the Fiery Avenger to Irak Altil, a wandering skeleton in the Plane of Fear.',
  ],
  stages: [
    {
      id: 'avenger',
      name: 'The Fiery Avenger',
      steps: [
        { t: 'Complete the Fiery Avenger quest (it includes SoulFire and camping or questing Ghoulbane)', k: 'other', get: ['Fiery Avenger'] },
      ],
    },
    {
      id: 'breastplate',
      name: 'Gleaming Crested Breastplate',
      steps: [
        { t: 'Kill a thought destroyer and loot the Tainted Darksteel Breastplate', k: 'kill', mob: 'thought destroyer', zone: 'Plane of Hate', get: ['Tainted Darksteel Breastplate'] },
        { t: 'Tell Jark "I will get your dinner"; Nella Stonebraids spawns in the temple area', k: 'talk', npc: 'Jark', zone: 'North Kaladim', say: 'I will get your dinner' },
        { t: 'Ask Nella Stonebraids "Do you have Jark\'s Dinner?"', k: 'talk', npc: 'Nella Stonebraids', zone: 'North Kaladim', loc: '675, 115', say: "Do you have Jark's Dinner?", get: ['Cold Plate of Beef and Bread'] },
        { t: 'Give the Cold Plate of Beef and Bread to Jark', k: 'give', npc: 'Jark', zone: 'North Kaladim', give: ['Cold Plate of Beef and Bread'], get: ['Pure Crystal'] },
        { t: 'Give the Tainted Darksteel Breastplate and Pure Crystal to Reklon Gnallen in the Quellious temple', k: 'give', npc: 'Reklon Gnallen', zone: 'Erudin', give: ['Tainted Darksteel Breastplate', 'Pure Crystal'], get: ['Gleaming Crested Breastplate'] },
      ],
    },
    {
      id: 'sword',
      name: 'Gleaming Crested Sword',
      steps: [
        { t: 'Kill the Keeper of the Tombs and loot the Tainted Darksteel Sword', k: 'kill', mob: 'Keeper of the Tombs', zone: 'The Hole', get: ['Tainted Darksteel Sword'] },
        { t: 'Tell a peasant woman "I will take it to him."', k: 'talk', npc: 'a peasant woman', zone: 'West Freeport', loc: '-190, -725', say: 'I will take it to him.', get: ['Bucket of Water'] },
        { t: 'Give the Bucket of Water to Joshua in the back of the bakery', k: 'give', npc: 'Joshua', zone: 'West Freeport', loc: '-245, -710', give: ['Bucket of Water'], get: ['Bucket of Pure Water'] },
        { t: 'Give the Tainted Darksteel Sword and Bucket of Pure Water to Reklon Gnallen', k: 'give', npc: 'Reklon Gnallen', zone: 'Erudin', give: ['Tainted Darksteel Sword', 'Bucket of Pure Water'], get: ['Gleaming Crested Sword'] },
      ],
    },
    {
      id: 'shield',
      name: 'Gleaming Crested Shield',
      steps: [
        { t: 'Say "I am a Paladin" to Kirak Vil to make him aggro, kill him and loot the Tainted Darksteel Shield', k: 'kill', mob: 'Kirak Vil', lvl: 56, zone: 'Nektulos Forest', say: 'I am a Paladin', get: ['Tainted Darksteel Shield'] },
        { t: 'Give the Tainted Darksteel Shield to Elia the Pure', k: 'give', npc: 'Elia the Pure', zone: 'Felwithe', give: ['Tainted Darksteel Shield'], get: ['Gleaming Crested Shield'] },
      ],
    },
    {
      id: 'mark',
      name: 'Mark of Atonement',
      steps: [
        { t: 'Give the Gleaming Crested Shield, Breastplate and Sword to Reklon Gnallen', k: 'give', npc: 'Reklon Gnallen', zone: 'Erudin', give: ['Gleaming Crested Shield', 'Gleaming Crested Breastplate', 'Gleaming Crested Sword'], get: ['Mark of Atonement'] },
      ],
    },
    {
      id: 'final',
      name: 'Fiery Defender',
      steps: [
        { t: 'Give the Mark of Atonement and the Fiery Avenger to Irak Altil, a wandering skeleton', k: 'give', npc: 'Irak Altil', zone: 'Plane of Fear', give: ['Mark of Atonement', 'Fiery Avenger'], get: ['Fiery Defender'] },
      ],
    },
  ],
};

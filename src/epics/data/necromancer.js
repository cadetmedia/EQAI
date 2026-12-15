// Necromancer Epic 1.0 — Scythe of the Shadowed Soul. Source: eqlwiki "Necromancer Epic Quest" (CC BY-SA 4.0).
module.exports = {
  id: 'necromancer',
  className: 'Necromancer',
  name: 'Necromancer Epic Quest',
  weapons: ['Scythe of the Shadowed Soul'],
  reward: ['Scythe of the Shadowed Soul'],
  giver: 'Venenzi Oberzendi',
  startZone: 'Nektulos Forest',
  level: '46+',
  wiki: 'Necromancer_Epic_Quest',
  notes: [
    'Earn four symbols from Kazen Fecae and Emkel Kabae (Lake Rathetear), then build Gkzzallk in a Box.',
    'You also pick up a Twisted Bone Earring and Apprentice Ring along the way.',
  ],
  stages: [
    {
      id: 'apprentice',
      name: 'Symbol of the Apprentice',
      steps: [
        { t: 'Hail Venenzi Oberzendi', k: 'talk', npc: 'Venenzi Oberzendi', zone: 'Nektulos Forest', opt: true },
        { t: 'Hail Kazen Fecae', k: 'talk', npc: 'Kazen Fecae', zone: 'Lake Rathetear', opt: true },
        { t: 'Kill Sir Edwin Motte and loot his head', k: 'kill', mob: 'Sir Edwin Motte' },
        { t: 'Give the head to Kazen Fecae', k: 'give', npc: 'Kazen Fecae', zone: 'Lake Rathetear', get: ['Symbol of the Apprentice'] },
      ],
    },
    {
      id: 'serpent',
      name: 'Symbol of the Serpent',
      steps: [
        { t: 'Give the Symbol of the Apprentice to Venenzi Oberzendi', k: 'give', npc: 'Venenzi Oberzendi', zone: 'Nektulos Forest', give: ['Symbol of the Apprentice'], get: ['Twisted Symbol of the Apprentice'] },
        { t: 'Kill Najena and loot the Flowing Black Robe', k: 'kill', mob: 'Najena', zone: 'Najena', get: ['Flowing Black Robe'] },
        { t: 'Give the Flowing Black Robe to Venenzi Oberzendi', k: 'give', npc: 'Venenzi Oberzendi', zone: 'Nektulos Forest', give: ['Flowing Black Robe'], get: ['Rolling Stone Moss'] },
        { t: 'Give the Rolling Stone Moss and Twisted Symbol of the Apprentice to Emkel Kabae', k: 'give', npc: 'Emkel Kabae', zone: 'Lake Rathetear', give: ['Rolling Stone Moss', 'Twisted Symbol of the Apprentice'], get: ['Symbol of the Serpent'] },
      ],
    },
    {
      id: 'testing',
      name: 'Symbol of Testing',
      steps: [
        { t: 'Hail Ssessthrass and give him the Symbol of the Serpent', k: 'give', npc: 'Ssessthrass', zone: 'Swamp of No Hope', give: ['Symbol of the Serpent'], get: ['Scaled Symbol of the Serpent'] },
        { t: 'Kill Grand Herbalist Mak`ha or a Royal Sarnak Herbalist and loot the Manisi Herb', k: 'kill', mob: ['Grand Herbalist Mak`ha', 'Royal Sarnak Herbalist'], zone: 'Chardok', get: ['Manisi Herb'] },
        { t: 'Give the Manisi Herb and Scaled Symbol of the Serpent to Ssessthrass', k: 'give', npc: 'Ssessthrass', zone: 'Swamp of No Hope', give: ['Manisi Herb', 'Scaled Symbol of the Serpent'], get: ['Refined Manisi Herb|Refined Mainsi Herb'] },
        { t: 'Give the Refined Manisi Herb to Emkel Kabae', k: 'give', npc: 'Emkel Kabae', zone: 'Lake Rathetear', give: ['Refined Manisi Herb|Refined Mainsi Herb'], get: ['Symbol of Testing'] },
      ],
    },
    {
      id: 'insanity',
      name: 'Symbol of Insanity',
      steps: [
        { t: 'Give the Symbol of Testing to Kazen Fecae', k: 'give', npc: 'Kazen Fecae', zone: 'Lake Rathetear', give: ['Symbol of Testing'] },
        { t: 'In the small inlet east of Emkel, kill a bone golem', k: 'kill', mob: 'a bone golem', zone: 'Lake Rathetear' },
        { t: 'Kill a failed apprentice', k: 'kill', mob: 'a failed apprentice', zone: 'Lake Rathetear' },
        { t: 'Kill A tortured soul and loot the Symbol of Insanity', k: 'kill', mob: 'A tortured soul', zone: 'Lake Rathetear', get: ['Symbol of Insanity'] },
      ],
    },
    {
      id: 'gkzzallk',
      name: 'Gkzzallk in a Box',
      steps: [
        { t: 'Give the Symbol of Insanity to Drendico Metalbones and receive the Journal', k: 'give', npc: 'Drendico Metalbones', zone: 'Timorous Deep', give: ['Symbol of Insanity'] },
        { t: 'Kill the Keeper of Souls and loot the Black Silk Cape', k: 'kill', mob: 'Keeper of Souls', zone: 'Plane of Sky', get: ['Black Silk Cape'] },
        { t: 'Collect a Wind Rune Neza from Plane of Sky kills', k: 'loot', zone: 'Plane of Sky', get: ['Wind Rune Neza'] },
        { t: 'Turn the Black Silk Cape and one Wind Rune Neza in to Drakis Bloodcaster (Necromancer Test of Power)', k: 'give', npc: 'Drakis Bloodcaster', zone: 'Plane of Sky', give: ['Black Silk Cape', 'Wind Rune Neza'], get: ['Cloak of Spiroc Feathers'] },
        { t: 'Kill the Plane of Hate mini-bosses for the Eye of Innoruuk', k: 'kill', mob: 'Plane of Hate mini-bosses', zone: 'Plane of Hate', get: ['Eye of Innoruuk'] },
        { t: 'Kill Cazic Thule or the Plane of Fear golems for the Slime Blood of Cazic Thule', k: 'kill', mob: ['Cazic Thule', 'Fright', 'Dread', 'Terror'], zone: 'Plane of Fear', get: ['Slime Blood of Cazic Thule'] },
        { t: 'Give the Cloak of Spiroc Feathers, Eye of Innoruuk, Slime Blood of Cazic Thule and the Journal to Drendico Metalbones', k: 'give', npc: 'Drendico Metalbones', zone: 'Timorous Deep', give: ['Cloak of Spiroc Feathers', 'Eye of Innoruuk', 'Slime Blood of Cazic Thule'], get: ['Prepared Regents Box|Prepared Reagents Box|Prepared Reagent Box'] },
        { t: 'Give the Prepared Reagents Box to Kazen Fecae', k: 'give', npc: 'Kazen Fecae', zone: 'Lake Rathetear', give: ['Prepared Regents Box|Prepared Reagents Box|Prepared Reagent Box'], get: ['Tome of Instruction'] },
        { t: 'Give the Tome of Instruction to Gkzzallk', k: 'give', npc: 'Gkzzallk', zone: 'Plane of Sky', give: ['Tome of Instruction'], get: ['Gkzzallk in a Box'], warn: "This despawns the island 1 boss. Do not do it on someone else's (or your own guild's) Sky slot without talking to their officers first." },
      ],
    },
    {
      id: 'final',
      name: 'Scythe of the Shadowed Soul',
      steps: [
        { t: 'Give Gkzzallk in a Box to Kazen Fecae', k: 'give', npc: 'Kazen Fecae', zone: 'Lake Rathetear', give: ['Gkzzallk in a Box'], get: ['Scythe of the Shadowed Soul'] },
      ],
    },
  ],
};

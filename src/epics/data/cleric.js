// Cleric Epic 1.0 — Water Sprinkler of Nem Ankh. Source: eqlwiki "Cleric Epic Quest" (CC BY-SA 4.0).
module.exports = {
  id: 'cleric',
  className: 'Cleric',
  name: 'Cleric Epic Quest',
  weapons: ['Water Sprinkler of Nem Ankh'],
  reward: ['Water Sprinkler of Nem Ankh'],
  giver: 'Shmendrik Lavawalker',
  startZone: 'Lake Rathetear',
  level: '46+',
  wiki: 'Cleric_Epic_Quest',
  notes: [
    'Three orbs (Frozen Water, Clear Water, Vapor), then Jhassad Oceanson in Timorous Deep.',
    'On Legends, Natasha Whitewater is always up in Timorous Deep, but the order of turn-ins still matters.',
    'A Legends player reported Natasha rejecting the Signet Ring until the Plasmatic Priest Robe, then the Sceptre and Singed Scroll, had gone to Omat. Do the orbs in the order below.',
  ],
  stages: [
    {
      id: 'frozen',
      name: 'Orb of Frozen Water',
      steps: [
        { t: "Kill Lord Bergurgle and loot Lord Bergurgle's Crown", k: 'kill', mob: 'Lord Bergurgle', zone: 'Lake Rathetear', get: ["Lord Bergurgle's Crown"] },
        { t: "Give Lord Bergurgle's Crown to Shmendrik Lavawalker; Natasha Whitewater spawns nearby", k: 'give', npc: 'Shmendrik Lavawalker', zone: 'Lake Rathetear', give: ["Lord Bergurgle's Crown"], get: ['Oil of Fennin Ro'], warn: 'Natasha Whitewater despawns 5 minutes after spawning in Lake Rathetear unless engaged.' },
        { t: 'Kill Shmendrik Lavawalker to spawn A Spirit of Flame, kill it and loot the Damaged Goblin Crown', k: 'kill', mob: ['A Spirit of Flame', 'Shmendrik Lavawalker'], zone: 'Lake Rathetear', get: ['Damaged Goblin Crown'], warn: 'Do not let Natasha Whitewater get the last hit, or the corpse disappears.' },
        { t: 'Give the Damaged Goblin Crown to Natasha Whitewater', k: 'give', npc: 'Natasha Whitewater', zone: 'Lake Rathetear', give: ['Damaged Goblin Crown'], get: ['Ornate Sea Shell'] },
        { t: 'Give the Ornate Sea Shell to Omat Vastsea', k: 'give', npc: 'Omat Vastsea', zone: 'Timorous Deep', give: ['Ornate Sea Shell'], get: ['Coral Statue of Tarew'] },
        { t: 'Give the Coral Statue of Tarew to a Seeker; it becomes A Plasmatic Priest', k: 'give', npc: ['A Seeker', 'a seeker'], zone: 'Temple of Solusek Ro', give: ['Coral Statue of Tarew'] },
        { t: 'Kill A Plasmatic Priest and loot the Blood Soaked Plasmatic Priest Robe', k: 'kill', mob: 'A Plasmatic Priest', zone: 'Temple of Solusek Ro', get: ['Blood Soaked Plasmatic Priest Robe'] },
        { t: 'Give the Blood Soaked Plasmatic Priest Robe to Omat Vastsea', k: 'give', npc: 'Omat Vastsea', zone: 'Timorous Deep', give: ['Blood Soaked Plasmatic Priest Robe'], get: ['Orb of Frozen Water'], note: 'Have the Signet Ring (next stage) in hand first: the next turn-in may be time sensitive.' },
      ],
    },
    {
      id: 'clear',
      name: 'Orb of Clear Water',
      steps: [
        { t: "Kill Lord Gimblox and loot Lord Gimblox's Signet Ring", k: 'kill', mob: 'Lord Gimblox', zone: "Solusek's Eye", get: ["Lord Gimblox's Signet Ring"] },
        { t: "Give Lord Gimblox's Signet Ring to Natasha Whitewater", k: 'give', npc: 'Natasha Whitewater', zone: 'Timorous Deep', give: ["Lord Gimblox's Signet Ring"], get: ['Ornate Sea Shell'], note: 'Must be done after the robe turn-in, possibly right after it.' },
        { t: 'Give the new Ornate Sea Shell to Naxot Deepwater (this spawns Ixiblat Fer)', k: 'give', npc: 'Naxot Deepwater', zone: 'Burning Woods', give: ['Ornate Sea Shell'], get: ['Message to Natasha'] },
        { t: 'Kill Ixiblat Fer and loot the Sceptre of Ixiblat Fer', k: 'kill', mob: 'Ixiblat Fer', zone: 'Burning Woods', get: ['Sceptre of Ixiblat Fer'] },
        { t: 'Kill Overking Bathezid and loot the Singed Scroll', k: 'kill', mob: 'Overking Bathezid', zone: 'Chardok', get: ['Singed Scroll'] },
        { t: 'Give the Sceptre of Ixiblat Fer and the Singed Scroll to Omat Vastsea', k: 'give', npc: 'Omat Vastsea', zone: 'Timorous Deep', give: ['Sceptre of Ixiblat Fer', 'Singed Scroll'], get: ['Orb of Clear Water'] },
      ],
    },
    {
      id: 'vapor',
      name: 'Orb of Vapor',
      steps: [
        { t: 'Give the Message to Natasha to Natasha Whitewater', k: 'give', npc: 'Natasha Whitewater', zone: 'Timorous Deep', give: ['Message to Natasha'], get: ['Shimmering Pearl'] },
        { t: 'Give the Shimmering Pearl to Zordak Ragefire; he leaves a Swirling Pearl and Zordak\'s Box of Bindings', k: 'give', npc: 'Zordak Ragefire', zone: "Nagafen's Lair", loc: '-1370, -331', give: ['Shimmering Pearl'], get: ['Swirling Pearl', "Zordak's Box of Bindings"] },
        { t: 'Kill mobs in Skyfire Mountains for 4 Pearlescent Fragments', k: 'kill', mob: 'Skyfire mobs', zone: 'Skyfire Mountains', get: ['4x Pearlescent Fragment'] },
        { t: "Combine the 4 fragments in Zordak's Box of Bindings", k: 'combine', get: ['Assembled Pearlescent Shard'] },
        { t: 'Give the Assembled Pearlescent Shard to Warder Cecilia (northeast Skyfire); this spawns Zordak Ragefire', k: 'give', npc: 'Warder Cecilia', zone: 'Skyfire Mountains', loc: '3033, -3230', give: ['Assembled Pearlescent Shard'], get: ['Pearlescent Seal'] },
        { t: 'Kill Zordak Ragefire, then Zordakalicus Ragefire, and loot the Impure Heart of Zordak Ragefire', k: 'kill', mob: ['Zordakalicus Ragefire', 'Zordak Ragefire'], zone: 'Skyfire Mountains', get: ['Impure Heart of Zordak Ragefire'] },
        { t: 'Combine the Swirling Pearl and Pearlescent Seal inside the Impure Heart', k: 'combine', get: ['Heart of Zordak Ragefire'] },
        { t: 'Give the Heart of Zordak Ragefire to Omat Vastsea', k: 'give', npc: 'Omat Vastsea', zone: 'Timorous Deep', give: ['Heart of Zordak Ragefire'], get: ['Orb of Vapor'], warn: 'This spawns Jhassad for the final turn-in. Do not do it until you have the other two orbs.' },
      ],
    },
    {
      id: 'final',
      name: 'Water Sprinkler of Nem Ankh',
      steps: [
        { t: 'Give all three orbs to Jhassad Oceanson (this spawns the Avatar of Water in the lake)', k: 'give', npc: 'Jhassad Oceanson', zone: 'Timorous Deep', give: ['Orb of Frozen Water', 'Orb of Clear Water', 'Orb of Vapor'], get: ['Orb of the Triumvirate'] },
        { t: 'Give the Orb of the Triumvirate to the Avatar of Water', k: 'give', npc: 'Avatar of Water', zone: 'Timorous Deep', give: ['Orb of the Triumvirate'], get: ['Water Sprinkler of Nem Ankh'] },
      ],
    },
  ],
};

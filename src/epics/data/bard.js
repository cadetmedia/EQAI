// Bard Epic 1.0 — Singing Short Sword. Source: eqlwiki "Bard Epic Quest" (CC BY-SA 4.0).
module.exports = {
  id: 'bard',
  className: 'Bard',
  name: 'Bard Epic Quest',
  weapons: ['Singing Short Sword'],
  reward: ['Singing Short Sword'],
  giver: 'Baldric Slezaf',
  startZone: 'Dreadlands',
  level: '46+',
  wiki: 'Bard_Epic_Quest',
  notes: [
    'Collect three symphony pages and build the Mystical Lute, then hand all four to Baldric Slezaf in the Dreadlands.',
    'The Undead Dragongut Strings come from Trakanon, a raid kill.',
  ],
  stages: [
    {
      id: 'page24top',
      name: "Maestro's Symphony Page 24 Top",
      steps: [
        { t: 'Talk to Konia Swiftfoot (guard tower #4) and enter the relay race', k: 'talk', npc: 'Konia Swiftfoot', zone: 'West Karana', say: 'I would like to participate. / I am ready.', get: ['Torch of Misty'] },
        { t: 'Give the Torch of Misty to Fajio Knejo', k: 'give', npc: 'Fajio Knejo', zone: 'Misty Thicket', give: ['Torch of Misty'], get: ['Torch of Ro'] },
        { t: 'Give the Torch of Ro to Andad Filla', k: 'give', npc: 'Andad Filla', zone: 'South Ro', give: ['Torch of Ro'], get: ['Torch of Rathe'] },
        { t: 'Give the Torch of Rathe to Misty Tekcihta', k: 'give', npc: 'Misty Tekcihta', zone: 'Lake Rathetear', give: ['Torch of Rathe'], get: ['Proof of Speed'] },
        { t: 'Give the Proof of Speed ring to Konia Swiftfoot', k: 'give', npc: 'Konia Swiftfoot', zone: 'West Karana', give: ['Proof of Speed'], get: ["Maestro's Symphony Page 24 Top"] },
      ],
    },
    {
      id: 'page24bottom',
      name: "Maestro's Symphony Page 24 Bottom",
      steps: [
        { t: 'Ask Baenar Swiftsong about the doll', k: 'talk', npc: 'Baenar Swiftsong', zone: 'South Karana', say: 'what doll', get: ['Solusek Mining Company Invoice'] },
        { t: 'Take the invoice to Marfen Binkdirple', k: 'give', npc: 'Marfen Binkdirple', zone: "Solusek's Eye", give: ['Solusek Mining Company Invoice'], get: ['Mechanical Doll'] },
        { t: 'Give the Mechanical Doll to Serra', k: 'give', npc: 'Serra', zone: 'Estate of Unrest', give: ['Mechanical Doll'], get: ['Note for Baenar'] },
        { t: 'Give the Note for Baenar to Baenar Swiftsong', k: 'give', npc: 'Baenar Swiftsong', zone: 'South Karana', give: ['Note for Baenar'], get: ['Note to Maligar'] },
        { t: 'Give the Note to Maligar to Maligar', k: 'give', npc: 'Maligar', zone: 'West Karana', give: ['Note to Maligar'] },
        { t: "Kill Maligar's Enraged Doppleganger and loot his head", k: 'kill', mob: "Maligar's Enraged Doppleganger", lvl: 45, zone: 'West Karana', get: ["Maligar's Head"] },
        { t: "Give Maligar's Head to Baenar Swiftsong", k: 'give', npc: 'Baenar Swiftsong', zone: 'South Karana', give: ["Maligar's Head"], get: ["Mahlin's Mystical Bongos"] },
        { t: "Give Mahlin's Mystical Bongos to Konia Swiftfoot (guard tower #4)", k: 'give', npc: 'Konia Swiftfoot', zone: 'West Karana', give: ["Mahlin's Mystical Bongos"], get: ["Maestro's Symphony Page 24 Bottom"] },
      ],
    },
    {
      id: 'page25',
      name: "Maestro's Symphony Page 25",
      steps: [
        { t: 'Kill Blackwing and loot an Onyx Drake Gut', k: 'kill', mob: 'Blackwing', lvl: 36, zone: 'Rathe Mountains', get: ['Onyx Drake Gut'] },
        { t: 'Kill Nezekezena or Phurzikon and loot a Red Wurm Gut', k: 'kill', mob: ['Nezekezena', 'Phurzikon'], lvl: '47-51', zone: 'Burning Woods', get: ['Red Wurm Gut'] },
        { t: 'Kill Eldrig the Old and loot a Chromodrac Gut', k: 'kill', mob: 'Eldrig the Old', lvl: 51, zone: 'Skyfire Mountains', get: ['Chromodrac Gut'] },
        { t: 'Give all three guts to Kelkim Menkia', k: 'give', npc: 'Kelkim Menkia', zone: 'South Karana', give: ['Onyx Drake Gut', 'Red Wurm Gut', 'Chromodrac Gut'], get: ["Maestro's Symphony Page 25"] },
      ],
    },
    {
      id: 'lutehead',
      name: 'Mystical Lute Head',
      steps: [
        { t: 'Kill Phinigel Autropos and loot the Kedge Backbone', k: 'kill', mob: 'Phinigel Autropos', lvl: 53, zone: 'Kedge Keep', get: ['Kedge Backbone'] },
        { t: 'Kill an Amygdalan warrior and loot an Amygdalan Tendril', k: 'kill', mob: 'an Amygdalan warrior', lvl: 48, zone: 'Plane of Fear', get: ['Amygdalan Tendril'] },
        { t: 'Kill the Drolvarg Warlord and loot a Petrified Werewolf Skull', k: 'kill', mob: 'Drolvarg Warlord', lvl: 52, zone: "Karnor's Castle", get: ['Petrified Werewolf Skull'] },
        { t: 'Kill Quag Maelstrom and loot the Alluring Horn', k: 'kill', mob: 'Quag Maelstrom', lvl: 45, zone: 'Ocean of Tears', get: ['Alluring Horn'] },
        { t: 'Give the Alluring Horn to Vedico Windwhisper', k: 'give', npc: 'Vedico Windwhisper', zone: 'Butcherblock Mountains', give: ['Alluring Horn'], get: ['Note to Forpar Fizfla'] },
        { t: 'Give the Note to Forpar Fizfla to Forpar Fizfla', k: 'give', npc: 'Forpar Fizfla', zone: 'Steamfont Mountains', give: ['Note to Forpar Fizfla'], get: ["Forpar's Note to Himself"] },
        { t: "Give Forpar's Note to Himself, the Kedge Backbone, Amygdalan Tendril and Petrified Werewolf Skull to Forpar", k: 'give', npc: 'Forpar Fizfla', zone: 'Steamfont Mountains', give: ["Forpar's Note to Himself", 'Kedge Backbone', 'Amygdalan Tendril', 'Petrified Werewolf Skull'], get: ['Mystical Lute Head'] },
      ],
    },
    {
      id: 'lutebody',
      name: 'Mystical Lute Body',
      steps: [
        { t: 'Kill a red dragon and loot Red Dragon Scales', k: 'kill', mob: ['Lord Nagafen', 'Zordakalicus Ragefire', 'Talendor', 'Nortlav the Scalekeeper'], zone: "Nagafen's Lair / Skyfire Mountains / The Hole", get: ['Red Dragon Scales'], note: 'Lord Nagafen, Zordakalicus Ragefire, Talendor or Nortlav the Scalekeeper.' },
        { t: 'Kill a white dragon and loot White Dragon Scales', k: 'kill', mob: ['Lady Vox', 'Gorenaire'], zone: 'Permafrost / Dreadlands', get: ['White Dragon Scales'], note: 'Lady Vox or Gorenaire.' },
        { t: 'Smith (or buy) one Metal Bits', k: 'combine', get: ['Metal Bits'], note: 'Smithing.' },
        { t: 'Give the Metal Bits and both dragon scales to Forpar Fizfla', k: 'give', npc: 'Forpar Fizfla', zone: 'Steamfont Mountains', give: ['Metal Bits', 'Red Dragon Scales', 'White Dragon Scales'], get: ['Mystical Lute Body'] },
      ],
    },
    {
      id: 'strings',
      name: 'Undead Dragongut Strings',
      steps: [
        { t: 'Kill Trakanon in a raid instance and loot the Undead Dragongut Strings', k: 'kill', mob: 'Trakanon', zone: "Trakanon's Teeth / Sebilis", get: ['Undead Dragongut Strings'], note: 'Raid kill.' },
      ],
    },
    {
      id: 'lute',
      name: 'Mystical Lute',
      steps: [
        { t: 'Give the Mystical Lute Head, Mystical Lute Body and Undead Dragongut Strings to Forpar Fizfla', k: 'give', npc: 'Forpar Fizfla', zone: 'Steamfont Mountains', give: ['Mystical Lute Head', 'Mystical Lute Body', 'Undead Dragongut Strings'], get: ['Mystical Lute'] },
      ],
    },
    {
      id: 'final',
      name: 'Singing Short Sword',
      steps: [
        { t: 'Give the three symphony pages and the Mystical Lute to Baldric Slezaf', k: 'give', npc: 'Baldric Slezaf', zone: 'Dreadlands', give: ["Maestro's Symphony Page 24 Top", "Maestro's Symphony Page 24 Bottom", "Maestro's Symphony Page 25", 'Mystical Lute'], get: ['Singing Short Sword'] },
      ],
    },
  ],
};

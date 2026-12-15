// All 16 EverQuest Legends class epics (1.0), in class order. See README.md for the shape.
const EPICS = [
  require('./bard'),
  require('./beastlord'),
  require('./berserker'),
  require('./cleric'),
  require('./druid'),
  require('./enchanter'),
  require('./magician'),
  require('./monk'),
  require('./necromancer'),
  require('./paladin'),
  require('./ranger'),
  require('./rogue'),
  require('./shadowknight'),
  require('./shaman'),
  require('./warrior'),
  require('./wizard'),
];

const SOURCE = {
  name: 'EverQuest Legends Wiki',
  url: 'https://eqlwiki.com/',
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  retrieved: '2026-12-15',
  note: 'Steps adapted from the class epic pages. Most are the classic walkthrough; only the Beastlord page is written for Legends. Verify in game.',
};

module.exports = { EPICS, SOURCE };

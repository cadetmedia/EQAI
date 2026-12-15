// Settings store in Electron's userData dir, written atomically so a crash mid-write can't
// corrupt the file.
const { app } = require('electron');
const fs = require('fs');
const path = require('path');

const FILE = path.join(app.getPath('userData'), 'settings.json');

const DEFAULTS = {
  windowBounds: null,
  epicsBounds: null, // last size/position of the Epic Quests window
  // EQ log folder (requires /log on in-game). '' = try to auto-discover.
  eqLogDir: '',
  updateFeedUrl: 'https://github.com/cadetmedia/EQAI/releases/latest/download/latest.json',
};

// Settings the removed AI chat used to keep (API keys, provider, sources...). They are dropped
// from the file the first time it loads, so no old key stays on disk.
const RETIRED = [
  'provider', 'captureHotkey', 'claude', 'openai', 'gemini', 'useWiki',
  'trustedSources', 'closeSources', 'personaPrompt',
];

function atomicWrite(file, data) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tmp, data, 'utf8');
  fs.renameSync(tmp, file);
}

function pick(raw) {
  const out = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS)) if (raw && raw[k] !== undefined) out[k] = raw[k];
  return out;
}

function loadSettings() {
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch {
    return { ...DEFAULTS };
  }
  const clean = pick(raw);
  if (raw && RETIRED.some((k) => k in raw)) {
    try { atomicWrite(FILE, JSON.stringify(clean, null, 2)); } catch { /* try again next load */ }
  }
  return clean;
}

function saveSettings(next) {
  const merged = pick({ ...loadSettings(), ...next });
  atomicWrite(FILE, JSON.stringify(merged, null, 2));
  return merged;
}

module.exports = { loadSettings, saveSettings };

// Tests for the epic tracker: the walkthrough data is well formed, log lines parse, and the
// resolver marks steps done the way a player would expect.   Run: npm test
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const E = require('../src/epics/engine');
const { EPICS } = require('../src/epics/data');

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed++; } catch (err) { failures.push(`${name}\n    ${err.message}`); }
}
async function testAsync(name, fn) {
  try { await fn(); passed++; } catch (err) { failures.push(`${name}\n    ${err.message}`); }
}

const KINDS = new Set(['talk', 'give', 'kill', 'loot', 'forage', 'combine', 'buy', 'ground', 'spawn', 'other']);
const STEP_KEYS = new Set(['t', 'k', 'npc', 'mob', 'lvl', 'zone', 'loc', 'say', 'give', 'get', 'opt', 'warn', 'note']);
const INDEX = E.buildIndex(EPICS);
const T = (s) => `[Sat Aug 01 21:${s} 2026]`;

function feed(lines, ev = E.emptyEvidence()) {
  for (const l of lines) E.applyEvent(E.parseLine(l), ev, INDEX);
  return ev;
}
const epic = (id) => EPICS.find((e) => e.id === id);
const stepStatus = (r, key) => r.steps.find((s) => s.key === key);

// --- data ----------------------------------------------------------------------
test('there are 16 epics with unique ids', () => {
  assert.strictEqual(EPICS.length, 16);
  assert.strictEqual(new Set(EPICS.map((e) => e.id)).size, 16);
});

for (const e of EPICS) {
  test(`${e.id}: header fields`, () => {
    for (const f of ['id', 'className', 'name', 'giver', 'startZone']) assert.ok(e[f], `missing ${f}`);
    assert.ok(Array.isArray(e.weapons) && e.weapons.length, 'weapons');
    assert.ok(Array.isArray(e.reward), 'reward must be a list');
    assert.ok(Array.isArray(e.stages) && e.stages.length, 'stages');
  });
  test(`${e.id}: stages and steps are well formed`, () => {
    const ids = new Set();
    e.stages.forEach((st) => {
      assert.ok(st.id && !ids.has(st.id), `duplicate or missing stage id ${st.id}`);
      ids.add(st.id);
      assert.ok(st.name, `stage ${st.id} has no name`);
      assert.ok(st.steps.length, `stage ${st.id} has no steps`);
      st.steps.forEach((s, i) => {
        const where = `${st.id}/${i}`;
        assert.ok(s.t && typeof s.t === 'string', `${where} has no text`);
        assert.ok(KINDS.has(s.k), `${where} has unknown kind ${s.k}`);
        for (const k of Object.keys(s)) assert.ok(STEP_KEYS.has(k), `${where} has unknown key ${k}`);
        if (s.k === 'give') assert.ok(s.npc, `${where} is a hand-in without an npc`);
        if (s.k === 'kill') assert.ok(s.mob, `${where} is a kill without a mob`);
        for (const f of ['give', 'get']) if (s[f] !== undefined) assert.ok(Array.isArray(s[f]), `${where}.${f} must be a list`);
      });
    });
  });
  test(`${e.id}: has required steps and resolves on empty evidence`, () => {
    const r = E.resolveEpic(e, E.emptyEvidence());
    assert.ok(r.progress.total > 0);
    assert.strictEqual(r.progress.done, 0);
    assert.ok(r.next, 'a fresh epic must have a first step');
    assert.strictEqual(r.complete, false);
  });
}

// --- names ---------------------------------------------------------------------
test('norm strips articles, +N and backticks', () => {
  assert.strictEqual(E.norm('A Sphinx Claw +1'), 'sphinx claw');
  assert.strictEqual(E.norm('Innoruuk`s Curse'), "innoruuk's curse");
  assert.strictEqual(E.norm('The Hole'), 'hole');
});
test('parseSpec reads counts and alternatives', () => {
  assert.deepStrictEqual(E.parseSpec('2x Bone Chips'), { count: 2, keys: ['bone chips'], label: 'Bone Chips' });
  assert.deepStrictEqual(E.parseSpec('Quill|Dagger').keys, ['quill', 'dagger']);
});
test('nameMatches does not let a short name match inside a longer one', () => {
  assert.ok(E.nameMatches('Fajio Knejo', ['Fajio Knejo']));
  assert.ok(!E.nameMatches('a lesser spirit', ['spirit']));
});

// --- log lines -----------------------------------------------------------------
test('parses loot, currency loot, hand-outs, forage, combine, trades and kills', () => {
  assert.deepStrictEqual(
    pick(E.parseLine(`${T('00:01')} --You have looted 2 Bone Chips from a skeleton's corpse.--`)),
    { type: 'acquire', via: 'loot', item: 'Bone Chips', count: 2 });
  assert.strictEqual(E.parseLine(`${T('00:02')} You looted a Wind Rune Neza from a blade storm's corpse and stored it in your currency`).via, 'loot');
  assert.strictEqual(E.parseLine(`${T('00:02')} You looted a Rusty Dagger from a rat's corpse and sold it for 2 copper`), null);
  assert.strictEqual(E.parseLine(`${T('00:03')} You have been given: Encoded Missive`).item, 'Encoded Missive');
  assert.strictEqual(E.parseLine(`${T('00:04')} You have scrounged up a Rat Meat.`).item, 'Rat Meat');
  assert.strictEqual(E.parseLine(`${T('00:05')} You have fashioned the items together to create something new: Silver Jasper Ring.`).item, 'Silver Jasper Ring');
  assert.deepStrictEqual(pick(E.parseLine(`${T('00:06')} You offered 1 Dark Reaver +4 to Lord Grimrot.`)), { type: 'offer', item: 'Dark Reaver +4', count: 1, npc: 'Lord Grimrot' });
  assert.strictEqual(E.parseLine(`${T('00:07')} You complete the trade with Lord Grimrot.`).npc, 'Lord Grimrot');
  assert.strictEqual(E.parseLine(`${T('00:08')} You have slain Lord Nagafen!`).mob, 'Lord Nagafen');
  assert.strictEqual(E.parseLine(`${T('00:09')} Lord Nagafen has been slain by Malkil!`).mob, 'Lord Nagafen');
  assert.strictEqual(E.parseLine(`${T('00:10')} You say, 'hail'`), null);
});
function pick(ev) {
  const o = { ...ev };
  delete o.ts; delete o.from;
  return o;
}

test('only epic-relevant items are kept', () => {
  const ev = feed([`${T('01:00')} --You have looted a Rusty Broadsword from a skeleton's corpse.--`]);
  assert.deepStrictEqual(ev.acquired, {});
});
test('a cancelled trade, or one with another NPC, is not recorded', () => {
  const ev = feed([
    `${T('02:00')} You offered 1 Torch of Misty to Fajio Knejo.`,
    `${T('02:01')} You cancelled the trade.`,
    `${T('02:02')} You complete the trade with Fajio Knejo.`,
  ]);
  assert.strictEqual(ev.trades.length, 0);
});

// --- resolving -----------------------------------------------------------------
test('a hand-in is done by the trade, and implies the step that got the item', () => {
  const ev = feed([
    `${T('03:00')} You offered 1 Torch of Misty to Fajio Knejo.`,
    `${T('03:01')} You complete the trade with Fajio Knejo.`,
  ]);
  const r = E.resolveEpic(epic('bard'), ev);
  const give = epic('bard').stages[0].steps.findIndex((s) => s.k === 'give' && s.npc === 'Fajio Knejo');
  const s = stepStatus(r, `bard/${epic('bard').stages[0].id}/${give}`);
  assert.strictEqual(s.status, 'done');
  assert.strictEqual(s.how, 'auto');
  assert.ok(r.next, 'there is a next step');
  assert.ok(r.progress.done >= 1);
});

test('a loot completes a kill step, by the item it drops', () => {
  const ev = feed([`${T('04:00')} --You have looted an Onyx Drake Gut from Blackwing's corpse.--`]);
  const r = E.resolveEpic(epic('bard'), ev);
  const hit = r.steps.find((s) => s.status === 'done');
  assert.ok(hit && /Blackwing|Onyx/.test(JSON.stringify(hit)), 'the Blackwing step is done');
});

test('a manual tick wins, an untick overrides the log', () => {
  const e = epic('wizard');
  const key = `wizard/${e.stages[0].id}/0`;
  assert.strictEqual(stepStatus(E.resolveEpic(e, E.emptyEvidence(), { [key]: true }), key).status, 'done');
  const st = e.stages[0].steps.find((s) => s.get && s.get.length);
  const i = e.stages[0].steps.indexOf(st);
  const ev = E.emptyEvidence();
  ev.inventory[E.parseSpec(st.get[0]).keys[0]] = 1;
  const k2 = `wizard/${e.stages[0].id}/${i}`;
  assert.strictEqual(stepStatus(E.resolveEpic(e, ev), k2).status, 'done');
  assert.strictEqual(stepStatus(E.resolveEpic(e, ev, { [k2]: false }), k2).status, 'todo');
});

test('finishing the last step of a section finishes the whole section', () => {
  const e = epic('paladin');
  const st = e.stages[0];
  const last = st.steps.length - 1;
  const r = E.resolveEpic(e, E.emptyEvidence(), { [`paladin/${st.id}/${last}`]: true });
  const sr = r.stages.find((s) => s.id === st.id);
  assert.ok(sr.done, 'section done');
  assert.ok(r.next && r.next.stageId !== st.id, 'the next step is in a later section');
});

test('holding the epic weapon completes the epic', () => {
  const e = epic('rogue');
  const ev = E.emptyEvidence();
  ev.inventory[E.norm(e.reward[0])] = 1;
  const r = E.resolveEpic(e, ev);
  assert.ok(r.complete);
  assert.strictEqual(r.next, null);
  assert.strictEqual(r.progress.pct, 100);
});

test('an item needed twice needs two pickups (Cleric shells)', () => {
  const e = epic('cleric');
  const gets = [];
  e.stages.forEach((st) => st.steps.forEach((s, i) => (s.get || []).forEach((g) => gets.push({ key: `cleric/${st.id}/${i}`, g }))));
  const counts = {};
  for (const x of gets) counts[E.parseSpec(x.g).keys[0]] = (counts[E.parseSpec(x.g).keys[0]] || 0) + 1;
  const twice = Object.keys(counts).find((k) => counts[k] > 1);
  assert.ok(twice, 'the cleric data repeats an item');
  const steps = gets.filter((x) => E.parseSpec(x.g).keys[0] === twice);
  const ev = E.emptyEvidence();
  ev.acquired[twice] = { n: 1, first: 1, last: 1, via: 'loot' };
  const r = E.resolveEpic(e, ev);
  assert.strictEqual(stepStatus(r, steps[0].key).status, 'done');
  assert.notStrictEqual(stepStatus(r, steps[1].key).how, 'auto');
});

test('inventory export parses tab-separated rows across bags and the bank', () => {
  const inv = E.parseInventory([
    'Location\tName\tID\tCount\tSlots',
    'General1\tBackpack\t17005\t1\t8',
    'General1-Slot1\tBone Chips\t13073\t5\t0',
    'Bank3-Slot2\tBone Chips\t13073\t3\t0',
    'General2\tEmpty\t0\t0\t0',
  ].join('\r\n'));
  assert.strictEqual(inv['bone chips'], 8);
  assert.ok(!('empty' in inv));
});

// --- tracker: history scan, live update, notifications ------------------------------
async function trackerTests() {
  await testAsync('tracker reads history silently, then announces live steps with the next one', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'eqai-epics-'));
    const logs = path.join(root, 'Logs');
    fs.mkdirSync(logs);
    const log = path.join(logs, 'eqlog_Malkil_legends.txt');
    fs.writeFileSync(log, [
      `${T('05:00')} You offered 1 Torch of Misty to Fajio Knejo.`,
      `${T('05:01')} You complete the trade with Fajio Knejo.`,
      `${T('05:02')} You have been given: Torch of Ro`,
      '',
    ].join('\n'));
    delete require.cache[require.resolve('../src/epics/tracker')];
    const tracker = require('../src/epics/tracker');
    const seen = [];
    await tracker.start({ storeDir: path.join(root, 'store'), logDir: logs, onState: () => {}, onProgress: (p) => seen.push(p) });
    assert.strictEqual(seen.length, 0, 'history must not pop notifications');
    const st = tracker.getState();
    assert.strictEqual(st.active.character, 'Malkil');
    assert.deepStrictEqual(st.active.tracked, ['bard'], 'a trade with an epic NPC tracks that epic');

    fs.appendFileSync(log, `${T('06:00')} --You have looted an Onyx Drake Gut from Blackwing's corpse.--\n`);
    tracker.onFileChanged(log);
    await new Promise((r) => setTimeout(r, 100));
    assert.strictEqual(seen.length, 1, 'one live notification');
    assert.strictEqual(seen[0].epicId, 'bard');
    assert.ok(seen[0].done.some((d) => /Blackwing/.test(d.t)));
    assert.ok(seen[0].next && seen[0].next.t && seen[0].next.zone, 'the card says what to do next and where');

    // a partial line is not read until it is finished
    fs.appendFileSync(log, `${T('07:00')} You have been given: Tor`);
    tracker.onFileChanged(log);
    await new Promise((r) => setTimeout(r, 50));
    fs.appendFileSync(log, 'ch of Rathe\n');
    tracker.onFileChanged(log);
    await new Promise((r) => setTimeout(r, 50));
    const r = tracker.getState().epics.bard;
    assert.ok(r.steps.some((s) => s.gets.some((g) => g.label === 'Torch of Rathe' && g.have)), 'the split line was read whole');
    tracker.stop();
    assert.ok(fs.existsSync(path.join(root, 'store', 'malkil_legends.json')), 'state is saved');
  });
}

trackerTests().then(() => {
  if (failures.length) {
    console.error(`${failures.length} failed, ${passed} passed\n`);
    for (const f of failures) console.error(`✗ ${f}\n`);
    process.exit(1);
  }
  console.log(`✓ ${passed} epic tracker tests passed`);
});

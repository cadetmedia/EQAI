# EQAI — EverQuest Legends Epic Tracker

A resizable, always-on-top Windows overlay for **EverQuest Legends** that tracks your
**class epic** (all 16 of the 1.0 epics). It reads your EQ log to tick steps off as you
do them, and always shows what to do next: where, who to see, what to bring.

> EverQuest Legends is the Daybreak / Game Jawn reimagining of classic EverQuest
> (launched July 28, 2026). EQAI is built specifically for it.

## ⬇ Download (Windows)

### **[Get the latest release →](https://github.com/cadetmedia/EQAI/releases/latest)**

- **`EQAI-portable-*.exe`** — just double-click, no install. Easiest to share.
- **`EQAI-Setup-*.exe`** — installer with Start-menu / desktop shortcuts and
  **silent auto-updates**.

On first launch Windows SmartScreen will warn (the app is unsigned) → click
**More info → Run anyway**. Then type `/log on` in game; EQAI finds the Logs folder by
itself, or set it in **⚙ Settings**.

## What it does

- ⚔ **Epic quest tracker**: all 16 class epics (1.0), step by step. It reads your log
  (loot, NPC hand-outs, trades, kills) and your `/outputfile inventory` export to tick
  steps off by itself, and shows the mobs you still need and the items you still lack.
- 🧭 **Always shows the next step**: the overlay keeps each tracked epic's next step in
  view, with the zone, the NPC or mob, what to bring and what you get. When you finish a
  step, a card says so and what comes next.
- 📜 **Log file only**: no injection, no memory reads. The green strip shows your zone
  and character from the same log.
- ⬆ **Auto-updates**: checks on every launch; the installer updates silently.
- 🎮 Styled like the EverQuest Companion overlays (DPS meter, Sky quests): resizable,
  always-on-top, lockable click-through; runs over borderless-windowed EQ.

## Screenshots

| Overlay | Settings |
|---|---|
| <img src="docs/screenshots/overlay.png" alt="EQAI overlay: a Bard step-done card above one row per tracked epic, with its next step and item chips" width="300"> | <img src="docs/screenshots/settings.png" alt="EQAI settings: log folder and update server" width="380"> |

## Epic quests

![Epic Quests window: the next step, notes and the walkthrough with steps ticked from the log](docs/screenshots/epics.png)

Open it with **⚔** in the overlay's title bar. Every epic has its own page:

- **Next step**: what to do, the zone, the NPC or mob, what to bring (✓ once you have it)
  and what you get, plus anything to say and any warnings.
- **Walkthrough**: every section and step. Steps tick themselves when your log shows them
  (a trade with the right NPC, the item looted or handed to you, the mob slain). You can
  tick or untick any step by hand, and that always wins.
- **Items needed** and **Mob targets**: what's still missing, and the named mobs that drop
  it, grouped by zone.

Star (☆) an epic to **track** it. The overlay shows each tracked epic's next step, and a card
pops up when you finish a step or a section.

How it knows:

- The first time, it reads your whole log history quietly (no pop-ups for old progress),
  then follows new lines live. Progress is saved per character.
- Type `/outputfile inventory` in game now and then. The tracker picks up the
  `<Name>_<server>-Inventory.txt` file next to your Logs folder, so items you already
  hold count too, even ones looted before you turned `/log` on. The footer button loads
  one by hand.
- An epic is tracked by itself when you hand something to one of its NPCs.

The walkthroughs are adapted from the [EverQuest Legends Wiki](https://eqlwiki.com/) class
epic pages ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). Most pages are
the classic walkthrough, so check in game. The data lives in `src/epics/data/`, one file per
class; see its README to fix a step. Run `npm test` after editing it.

---

## For developers

### Run from source

```bash
git clone https://github.com/cadetmedia/EQAI.git
cd EQAI
npm install
npm start
```

### Tests

```bash
npm test
```

Checks the epic data (every step well formed) and the tracker: log parsing, step
completion, the history scan and live updates.

## Build a Windows installer (.exe)

```bash
npm run dist
```

The installer is written to `dist/`.

## Using it with EverQuest

- **Set EQ to Windowed or Borderless Windowed mode.** Overlays cannot draw over
  *exclusive* fullscreen — this is the same constraint every overlay app has.
- Turn on logging with `/log on`, and type `/outputfile inventory` now and then.
- Drag the header row to move the panel; drag the corner grip to resize. The footer's
  **bg** slider sets how see-through it is, and **A− / A+** the text size.
- The 📌 button **locks** the panel: clicks pass through to the game and the header
  buttons and footer hide. Hover the header to bring back 🔓 and unlock it, or press
  `Ctrl+Shift+X` from anywhere.

## Notes & design

- **Safe by design:** EQAI only reads the log and inventory files the game writes. It
  never reads game memory or injects into the client. Keep it that way.
- **Progress is stored locally** in Electron's `userData/epics/`, one file per character.
- **Upgrading from the AI chat versions:** the chat was removed. Any saved API keys and
  provider settings are deleted from `userData/settings.json` the first time this
  version starts.

## Versioning & updates

EQAI shows its version in the title bar and in Settings, and checks for a newer
release **every time it launches** (plus a manual **Check for updates** button in
Settings).

**Release naming** (semver under the hood → friendly label shown to users):

| package.json `version` | Shown as   |
|------------------------|------------|
| `1.0.0-alpha.0`        | Alpha 1.0  |
| `1.0.0-alpha.1`        | Alpha 1.1  |
| `1.0.0-beta.0`         | Beta 1.0   |
| `1.0.0`                | 1.0        |
| `1.1.0`                | 1.1        |

To cut a release: bump `version` in `package.json`, run `npm run dist`, publish the
new `.exe`, and update your `latest.json` (see `latest.json.example`) so existing
installs detect it. The update check compares versions with full semver precedence
(alpha < beta < final), so a user on Alpha 1.0 is correctly offered Beta 1.0 or 1.0.

**Cutting a release (automated):** this repo has a GitHub Actions workflow
(`.github/workflows/release.yml`) that builds the Windows packages on a real
Windows runner and publishes a GitHub Release. To release:

1. Bump `version` in `package.json` (e.g. `1.0.0-alpha.1`).
2. Commit and push to `main`:
   ```bash
   git commit -am "Alpha 1.1"
   git push origin main
   ```
3. The workflow builds `EQAI Setup …exe` + `EQAI-portable-…exe`, generates
   `latest.json`, creates the `v1.0.0-alpha.1` tag, and attaches all three to a new
   GitHub Release. (Pushes that don't change the version are ignored — the release
   for that version already exists.)

Installed copies then see the update on next launch (the feed URL below resolves to
the newest release's `latest.json`). Releases are **not** marked as GitHub
"prerelease" even for alpha/beta, so the stable `releases/latest` URL keeps working.

**Silent updates (installer):** the installer is a per-user **one-click** build, so
the app updates itself the clean way — it downloads the new version in the
background and, when you click **Restart & install**, swaps itself and relaunches
with **no setup wizard, no UAC prompt, and no need to tab out of the game**. (The
portable `.exe` can't self-replace, so it shows a Download link instead.)

**Update feed:** `updateFeedUrl` in Settings points at a small JSON file you host
(e.g. a GitHub raw `latest.json`). When its `version` is newer than the installed
one, EQAI shows an "Update available" banner with a **Download** button that opens
the `url`. (This opens the download page in the browser — it does not silently
install, which also means it works for the portable build.)

## Possible next steps

- Check the 15 classic walkthroughs against Legends in game and fix any steps that changed
- Spawn timers for the epic's named mobs, from kill times in the log
- A shared-group view so a helper can see which pieces a friend still needs
- Code signing to remove the first-download SmartScreen warning

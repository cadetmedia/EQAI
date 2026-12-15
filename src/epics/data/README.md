# Epic quest data

One file per class epic. Each exports one epic:

```js
module.exports = {
  id: 'bard',                    // stable id: progress is saved against it
  className: 'Bard',
  name: 'Bard Epic Quest',
  weapons: ['Singing Short Sword'],
  reward: ['Singing Short Sword'], // holding any of these = epic done
  giver: 'Baldric Slezaf',
  startZone: 'Dreadlands',
  level: '46+',
  wiki: 'Bard_Epic_Quest',       // eqlwiki.com page title
  notes: ['...'],                // shown at the top of the epic
  stages: [
    {
      id: 'page24top',           // stable id: progress is saved against it
      name: "Maestro's Symphony Page 24 Top",
      opt: false,                // true = the whole stage can be skipped
      steps: [ /* see below */ ],
    },
  ],
};
```

A step:

| key    | meaning |
|--------|---------|
| `t`    | what to do, in plain words (required) |
| `k`    | kind: `talk` `give` `kill` `loot` `forage` `combine` `buy` `ground` `spawn` `other` |
| `npc`  | who to talk to / hand in to (string or list of names that count) |
| `mob`  | what to kill (string or list) |
| `lvl`  | mob level, when the wiki gives one |
| `zone` | where |
| `loc`  | `/loc` coordinates as text, e.g. `-1370, -331` |
| `say`  | the phrase to say |
| `give` | items handed over. `A|B` = either name counts. `2x Item` = a count |
| `get`  | items received or looted (same syntax) |
| `opt`  | optional step |
| `warn` | a warning shown in red |
| `note` | extra info |

Step progress is saved as `epicId/stageId/stepIndex`, so **append** steps to a stage, or
add a new stage, rather than reordering existing ones, or saved check marks move.

Source: the EverQuest Legends Wiki (eqlwiki.com) class epic pages, text under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Most pages are the classic
walkthrough; only the Beastlord page is written for Legends. Treat steps as unverified in game.

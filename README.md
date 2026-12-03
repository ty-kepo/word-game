# Word Reactor

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ty-kepo/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ty-kepo/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Chain words. Obey the flux. Don't let the reactor cool.**

Word Reactor is a word-chain game with a twist: every word you play must
start with the last letter of the word before it *and* obey the flux rule
hanging over that step — "contains a double letter", "no letter E",
"7 letters or more", "letters in alphabetical order". The rule changes
after every accepted word, the clock shrinks as your chain grows, and three
missed deadlines cool the reactor for good.

## How it plays

- Type a word and press **Enter** (or click **SUBMIT**). Five chips under
  the box check your word live: right starting letter, long enough, obeys
  the flux rule, in the dictionary, not used yet — so you always see
  exactly what to fix.
- Longer words, harder rules and fast answers score more. A streak of
  accepted words builds a combo multiplier up to ×2.0.
- Stuck? **HINT** reveals a legal word for −30 points. The reactor only
  ever draws a rule that at least two dictionary words can satisfy, so a
  run is never unfair.
- The dictionary holds about 2,700 common English words, written for this
  game. Everything runs offline in the browser: no install, no network.

## Run it

Serve the `game/` folder with any static server and open `index.html`:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand the entry in (copies `game/` + `screenshots/` to the output directory
and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the three screens (title/how-to-play, play, game over)
- `game/src/words.js` — the dictionary and its lookups
- `game/src/rules.js` — the flux-rule catalogue and fair rule drawing
- `game/src/game.js` — chain state, scoring, timer, verdicts (DOM-free)
- `game/src/ui.js` — rendering: HUD, flux banner, chain tiles, chips
- `game/src/input.js` — keyboard and mouse wiring
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files)
- `game/src/shots.js` — deterministic screenshot scenes that play real games
- `main.ts` — the hand-in program
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged

Bounty: [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

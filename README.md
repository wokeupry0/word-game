# Wordfall

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wokeupry0/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wokeupry0/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Wordfall** is a small, complete, original word game: letters rain into a
pit, and you spell them away before any column reaches the top line. A
browser game that runs offline from static files — no install, no network,
no build step.

## The twist

It is Boggle played against gravity. The board is not fixed: new letters
rain in every few seconds, the columns you clear collapse, and the pit keeps
filling while you think. Every word you bank buys you space; every word you
miss costs you a letter. So the wordplay is a race — do you spend ten
seconds hunting a 7-letter word for the big bonus, or bank two quick
3-letter words to keep the pit low? Chaining words without a miss raises a
combo multiplier (×2, ×3, ×4), golden ★ letters double a word, and every 5
banked words the rain falls faster.

## Rules

- Letters rain into an 8-column pit. A column that reaches the red top line
  ends the game.
- Link touching tiles — including diagonally, in any order — to spell a
  real word of 3 or more letters.
- Press **Enter** (or click the word bar) to bank it: the tiles pop, the
  letters above fall, and you score the letters' values plus a length
  bonus, times your combo, doubled if the word used a ★ golden letter.
- A word that is not in the dictionary is a miss: your combo resets and an
  extra letter rains in at once.
- Every 5 banked words you level up and the rain falls faster.
- The live word bar tells you, letter by letter, whether your selection is
  a real word (green), the start of one (amber), or a dead end (red).

## Controls

- **Mouse:** click tiles to pick them in order, or drag a path through
  them. Click a picked tile to trim back to it. Click the word bar or press
  Enter to bank the word.
- **Keyboard:** just type the letters — the game finds a touching tile
  with each letter. **Enter** banks the word, **Backspace** undoes the last
  tile, **Esc** clears the selection, **P** pauses, **Space** starts /
  restarts.
- The game pauses itself if you switch away from the tab.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.
The game keeps no network connections: every script, word and pixel is a
file under `game/`.

## Files

- `game/index.html` — the page; `game/src/main.js` boots the loop.
- `game/src/world.js` — the rules: rain, gravity, selection, scoring.
- `game/src/words.js` — the dictionary (~1,000 common words) and letter values.
- `game/src/render.js` — the canvas painter and the four screens.
- `game/src/input.js` — mouse and keyboard.
- `game/src/shots.js` — the autopilot that stages the screenshots.
- `game/src/config.js`, `game/src/random.js` — tuning and seeded randomness.
- `screenshots/` — the title screen, a round in progress, and game over.
- `main.ts` — the make.fun hand-in program; `vendor/makefun-game.ts` is
  the house dossier library, unchanged.

## License

MIT — see `LICENSE`.

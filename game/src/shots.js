// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
//
// The autopilot hunts for a real word on the board — a depth-first walk over
// touching tiles, pruned by the dictionary — banks it, and keeps going. The
// end scene never banks a word, so the rain fills the pit on its own.
import { COLS, ROWS } from './config.js';
import { isPrefix, isWord } from './words.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 35;
const END_LIMIT_SECONDS = 900;
const SAMPLE = 1 / 60;

/** Find a word on the board: a path of touching tiles spelling a dictionary word. */
export function findWordPath(world) {
  const { state } = world;
  const seen = new Set();
  const path = [];
  let found = null;

  function walk(col, row, word) {
    if (found) return;
    if (word.length >= 3 && isWord(word)) {
      found = [...path];
      return;
    }
    if (word.length >= 8 || !isPrefix(word)) return;
    for (let dc = -1; dc <= 1; dc += 1) {
      for (let dr = -1; dr <= 1; dr += 1) {
        if (dc === 0 && dr === 0) continue;
        const nc = col + dc;
        const nr = row + dr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        const key = `${nc},${nr}`;
        const tile = world.tileAt(nc, nr);
        if (!tile || seen.has(key)) continue;
        seen.add(key);
        path.push({ col: nc, row: nr });
        walk(nc, nr, word + tile.letter.toLowerCase());
        path.pop();
        seen.delete(key);
        if (found) return;
      }
    }
  }

  for (let col = 0; col < COLS && !found; col += 1) {
    for (let row = 0; row < ROWS && !found; row += 1) {
      const tile = world.tileAt(col, row);
      if (!tile) continue;
      seen.clear();
      seen.add(`${col},${row}`);
      path.length = 0;
      path.push({ col, row });
      walk(col, row, tile.letter.toLowerCase());
    }
  }
  return found;
}

function playWord(world) {
  const path = findWordPath(world);
  if (!path) return false;
  for (const { col, row } of path) world.select(col, row);
  world.submit();
  return true;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / SAMPLE; index += 1) world.step(SAMPLE, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const play = name === 'play';
  let sinceWord = 0;
  for (let index = 0; index < limit / SAMPLE; index += 1) {
    const events = world.step(SAMPLE, false);
    if (events & EVENT_OVER) break;
    sinceWord += SAMPLE;
    if (play && sinceWord >= 2.0) {
      sinceWord = 0;
      playWord(world);
    }
  }
  if (play && !world.state.over) {
    // Leave the pit looking played, not emptied: top it back up, then stage
    // a word mid-selection so the frame shows the word bar and the path.
    let guard = 0;
    while (world.state.grid.flat().length < 34 && guard < 200) {
      world.step(0.5, false);
      guard += 1;
      if (world.state.over) break;
    }
    const path = findWordPath(world);
    if (path) for (const { col, row } of path) world.select(col, row);
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}

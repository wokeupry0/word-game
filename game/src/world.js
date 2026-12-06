// The world: an 8-wide pit that letters rain into, and the word you build
// out of it. No drawing here, no input here — just the rules, so the
// screenshot autopilot and a real player play the same game.
//
// A tile is { letter, value, golden }. Columns grow upward from the bottom;
// column height ROWS means the pit topped out and the game ends.
import {
  COLS, ROWS, MIN_WORD, DROP_BASE, DROP_MIN, DROP_STEP,
  WORDS_PER_LEVEL, MISS_PENALTY_DROPS, GOLDEN_CHANCE, COMBO_MAX,
} from './config.js';
import { drawLetter, isPrefix, isWord, letterValue } from './words.js';

export const EVENT_BANKED = 1;
export const EVENT_MISS = 2;
export const EVENT_OVER = 4;
export const EVENT_LEVEL = 8;

function makeTile(random) {
  const letter = drawLetter(random);
  return { letter, value: letterValue(letter), golden: random.next() < GOLDEN_CHANCE };
}

export function createWorld(random) {
  const state = {
    grid: [], // grid[col] = array of tiles, bottom first
    selected: [], // [{col, row}] in the order picked, row counted from the bottom
    score: 0,
    combo: 0,
    level: 1,
    wordsBanked: 0,
    wordsFound: [],
    bestWord: '',
    bestWordScore: 0,
    misses: 0,
    drops: 0,
    dropTimer: 0,
    dropInterval: DROP_BASE,
    message: '',
    messageKind: '',
    messageTime: 0,
    over: false,
    time: 0,
  };
  for (let c = 0; c < COLS; c += 1) state.grid.push([]);

  function columnHeight(col) {
    return state.grid[col].length;
  }

  function dropOne() {
    // Rain into the lowest column (ties break at random) so the pit fills
    // evenly instead of burying one side.
    let best = -1;
    let bestHeight = Infinity;
    for (let c = 0; c < COLS; c += 1) {
      const h = columnHeight(c) + random.next() * 0.5;
      if (h < bestHeight) {
        bestHeight = h;
        best = c;
      }
    }
    state.grid[best].push(makeTile(random));
    state.drops += 1;
    if (columnHeight(best) >= ROWS) {
      state.over = true;
      return true;
    }
    return false;
  }

  function tileAt(col, row) {
    const column = state.grid[col];
    return row < column.length ? column[row] : null;
  }

  function selectedWord() {
    return state.selected.map(({ col, row }) => tileAt(col, row).letter).join('').toLowerCase();
  }

  // Live feedback on the word being built: 'word' (bankable), 'prefix'
  // (could still become one), or 'dead' (no word starts this way).
  function selectionStatus() {
    if (state.selected.length === 0) return 'empty';
    const word = selectedWord();
    if (word.length >= MIN_WORD && isWord(word)) return 'word';
    return isPrefix(word) ? 'prefix' : 'dead';
  }

  function setMessage(text, kind) {
    state.message = text;
    state.messageKind = kind;
    state.messageTime = 1.6;
  }

  function reset() {
    for (let c = 0; c < COLS; c += 1) state.grid[c] = [];
    state.selected = [];
    state.score = 0;
    state.combo = 0;
    state.level = 1;
    state.wordsBanked = 0;
    state.wordsFound = [];
    state.bestWord = '';
    state.bestWordScore = 0;
    state.misses = 0;
    state.drops = 0;
    state.dropTimer = 0;
    state.dropInterval = DROP_BASE;
    state.message = '';
    state.messageKind = '';
    state.messageTime = 0;
    state.over = false;
    state.time = 0;
    // A half-full pit to start from, so the first word is findable at once.
    for (let i = 0; i < 26; i += 1) dropOne();
    state.over = false;
  }

  // Try to add a tile to the selection: it must be free, and adjacent
  // (including diagonally) to the last tile picked. Tapping the last tile
  // again unpicks it; tapping any earlier tile trims back to it.
  function select(col, row) {
    if (state.over) return false;
    const tile = tileAt(col, row);
    if (!tile) return false;
    const at = state.selected.findIndex((s) => s.col === col && s.row === row);
    if (at >= 0) {
      state.selected = state.selected.slice(0, at);
      return true;
    }
    if (state.selected.length > 0) {
      const last = state.selected[state.selected.length - 1];
      if (Math.abs(last.col - col) > 1 || Math.abs(last.row - row) > 1) return false;
    }
    if (state.selected.length >= 8) return false;
    state.selected.push({ col, row });
    return true;
  }

  function clearSelection() {
    state.selected = [];
  }

  // Bank the selected word. Returns an event mask.
  function submit() {
    if (state.over || state.selected.length < MIN_WORD) return 0;
    const word = selectedWord();
    if (!isWord(word)) {
      state.misses += 1;
      state.combo = 0;
      setMessage(`"${word.toUpperCase()}" is not a word — combo lost`, 'bad');
      state.selected = [];
      let topped = false;
      for (let i = 0; i < MISS_PENALTY_DROPS; i += 1) topped = dropOne() || topped;
      if (topped) state.over = true;
      return topped ? EVENT_MISS | EVENT_OVER : EVENT_MISS;
    }
    let points = 0;
    let golden = false;
    for (const { col, row } of state.selected) {
      const tile = tileAt(col, row);
      points += tile.value;
      if (tile.golden) golden = true;
    }
    const lengthBonus = word.length >= 6 ? 3 : word.length >= 5 ? 2 : word.length >= 4 ? 1 : 0;
    state.combo = Math.min(state.combo + 1, COMBO_MAX);
    points = (points + lengthBonus) * state.combo;
    if (golden) points *= 2;
    state.score += points;
    state.wordsBanked += 1;
    state.wordsFound.push(word.toUpperCase());
    if (points > state.bestWordScore) {
      state.bestWordScore = points;
      state.bestWord = word.toUpperCase();
    }
    const comboText = state.combo > 1 ? ` ×${state.combo} combo` : '';
    const goldenText = golden ? ' ★ golden!' : '';
    setMessage(`+${points}  ${word.toUpperCase()}${comboText}${goldenText}`, 'good');
    // Clear the used tiles, highest row first so the columns compact down.
    const byColumn = new Map();
    for (const { col, row } of state.selected) {
      if (!byColumn.has(col)) byColumn.set(col, []);
      byColumn.get(col).push(row);
    }
    for (const [col, rows] of byColumn) {
      rows.sort((a, b) => b - a);
      for (const row of rows) state.grid[col].splice(row, 1);
    }
    state.selected = [];
    let events = EVENT_BANKED;
    const newLevel = Math.floor(state.wordsBanked / WORDS_PER_LEVEL) + 1;
    if (newLevel > state.level) {
      state.level = newLevel;
      state.dropInterval = Math.max(DROP_MIN, DROP_BASE - DROP_STEP * (state.level - 1));
      setMessage(`Level ${state.level} — the rain falls faster!`, 'good');
      events |= EVENT_LEVEL;
    }
    return events;
  }

  // Advance the rain. `paused` freezes the drops while the player reads.
  function step(dt, paused) {
    state.time += dt;
    if (state.messageTime > 0) state.messageTime -= dt;
    if (state.over || paused) return 0;
    state.dropTimer += dt;
    let events = 0;
    while (state.dropTimer >= state.dropInterval) {
      state.dropTimer -= state.dropInterval;
      if (dropOne()) {
        state.over = true;
        events |= EVENT_OVER;
        break;
      }
    }
    return events;
  }

  return {
    state,
    reset,
    select,
    clearSelection,
    submit,
    step,
    tileAt,
    columnHeight,
    selectedWord,
    selectionStatus,
  };
}

// Tuning for Wordfall: one small, complete word game. Every number here is a
// design choice a player can feel: how fast letters rain, how much a word
// pays, how quickly the pit fills.
export const COLS = 8;
export const ROWS = 9;
export const MIN_WORD = 3;
export const MAX_WORD = 8;

// A letter rains into the pit every DROP_BASE seconds at level 1; each level
// (every 5 banked words) the rain falls faster, down to DROP_MIN.
export const DROP_BASE = 3.4;
export const DROP_MIN = 1.4;
export const DROP_STEP = 0.28;
export const WORDS_PER_LEVEL = 5;

// A miss costs a combo and drops one extra letter at once.
export const MISS_PENALTY_DROPS = 1;
// A golden letter doubles the word it is used in.
export const GOLDEN_CHANCE = 0.08;
// Consecutive banked words raise the multiplier: 1, 2, 3, 4, capped.
export const COMBO_MAX = 4;

export const BEST_KEY = 'wordfall-best-v1';

// Letter scores, Scrabble-style: common letters pay 1, rare ones pay more.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// How often each letter rains, roughly English frequency, trimmed so the
// board stays spellable: vowels and common consonants dominate.
export const LETTER_WEIGHTS = {
  A: 9, B: 2, C: 3, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 5,
  M: 3, N: 7, O: 8, P: 2, Q: 1, R: 6, S: 7, T: 9, U: 3, V: 1, W: 2, X: 1,
  Y: 2, Z: 1,
};

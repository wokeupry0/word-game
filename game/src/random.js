// A small seeded random source, so ?seed=N replays the same rain and the
// screenshot scenes are the same every run.
export function createRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  }
  function intBelow(n) {
    return Math.floor(next() * n);
  }
  function pick(array) {
    return array[intBelow(array.length)];
  }
  return { next, intBelow, pick };
}

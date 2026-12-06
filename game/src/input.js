// Input: mouse (click tiles, drag a path) and keyboard (type the letters of
// a word, Enter to bank it, Backspace to undo, Esc to clear, P to pause).
import { COLS, ROWS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_CLEAR = 8;
export const ACTION_BACKSPACE = 16;

// `geometry` maps a canvas point to a board cell; the renderer owns it.
export function createInput(canvas, geometry) {
  let actions = 0;
  let dragging = false;

  function cellAt(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    return geometry(x, y);
  }

  function pick(event) {
    const cell = cellAt(event);
    if (!cell) return;
    if (cell.col < 0 || cell.col >= COLS || cell.row < 0 || cell.row >= ROWS) return;
    return cell;
  }

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    actions |= ACTION_CONFIRM;
    const cell = pick(event);
    if (cell) window.__wordfallPick?.(cell.col, cell.row);
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const cell = pick(event);
    if (cell) window.__wordfallPick?.(cell.col, cell.row);
  });
  window.addEventListener('pointerup', () => {
    dragging = false;
  });

  // Typing a letter picks the nearest free tile with that letter next to the
  // word so far, so the whole game is playable from the keyboard alone.
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Enter') {
      actions |= ACTION_SUBMIT;
      event.preventDefault();
    } else if (key === 'Escape') {
      actions |= ACTION_CLEAR;
    } else if (key === 'Backspace') {
      actions |= ACTION_BACKSPACE;
      event.preventDefault();
    } else if (key === ' ' || key.toLowerCase() === 'p') {
      actions |= key === ' ' ? ACTION_CONFIRM : ACTION_PAUSE;
      event.preventDefault();
    } else if (/^[a-zA-Z]$/.test(key)) {
      window.__wordfallType?.(key.toLowerCase());
      event.preventDefault();
    }
  });

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { takeActions };
}

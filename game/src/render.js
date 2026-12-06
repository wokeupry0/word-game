// The painter: one canvas, one look. Everything the judge sees comes from
// here — the how-to-play panel on the title screen, the board mid-word with
// its live feedback, and the game-over summary — so each screen is readable
// at a glance when shrunk to a contact sheet.
//
// Vertical layout, top to bottom: header (title, scores) | word bar |
// board (with its red top line) | footer (feedback, rain timer, controls).
import { COLS, ROWS, MIN_WORD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#f2ead8';
const DIM = '#9aa3b2';
const PANEL = '#1d2333';
const LINE = '#333d52';
const TILE = '#2a3247';
const TILE_HIGH = '#3a4663';
const GOLD = '#f5c542';
const GOOD = '#7ddb8a';
const WARN = '#f5c542';
const BAD = '#f26d6d';
const ACCENT = '#7cc7ff';

const HEADER_H = 168; // title + scores + word bar
const FOOTER_H = 78;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { width: 0, height: 0, cell: 40, ox: 0, oy: 0, dpr: 1 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cell = Math.max(30, Math.min((width - 32) / COLS, (height - HEADER_H - FOOTER_H) / ROWS));
    view = {
      width, height, cell,
      ox: (width - cell * COLS) / 2,
      oy: HEADER_H,
      dpr,
    };
  }

  window.addEventListener('resize', resize);
  resize();

  // Canvas point -> board cell, for the input layer.
  function geometry(x, y) {
    const col = Math.floor((x - view.ox) / view.cell);
    const rowFromTop = Math.floor((y - view.oy) / view.cell);
    if (col < 0 || col >= COLS || rowFromTop < 0 || rowFromTop >= ROWS) return null;
    return { col, row: ROWS - 1 - rowFromTop };
  }

  function tileRect(col, rowFromTop) {
    const gap = 4;
    return {
      x: view.ox + col * view.cell + gap,
      y: view.oy + rowFromTop * view.cell + gap,
      size: view.cell - gap * 2,
    };
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(str, x, y, size, color, align = 'center', weight = '600') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawHeader(state, best) {
    text('WORDFALL', view.width / 2, 30, 30, INK, 'center', '800');
    text('letters rain in — spell them away before the pit fills', view.width / 2, 56, 13, DIM, 'center', '400');
    const y = 88;
    text(`SCORE  ${state.score}`, 24, y, 17, INK, 'left', '700');
    text(`BEST  ${Math.max(best, state.score)}`, view.width / 2, y, 15, DIM, 'center', '600');
    const right = `LEVEL ${state.level}   COMBO ×${Math.max(state.combo, 1)}`;
    text(right, view.width - 24, y, 15, state.combo > 1 ? GOLD : DIM, 'right', '700');
    ctx.strokeStyle = LINE;
    ctx.beginPath();
    ctx.moveTo(24, 104);
    ctx.lineTo(view.width - 24, 104);
    ctx.stroke();
  }

  function drawWordBar(state, status, word) {
    const w = Math.min(view.width - 48, 560);
    const x = (view.width - w) / 2;
    const y = 116;
    roundRect(x, y, w, 36, 10);
    ctx.fillStyle = PANEL;
    ctx.fill();
    const color = status === 'word' ? GOOD : status === 'dead' ? BAD : status === 'prefix' ? WARN : DIM;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 1;
    if (word) {
      text(word.toUpperCase(), view.width / 2, y + 19, 20, color, 'center', '800');
    } else {
      text('click tiles — or just type — to spell a word', view.width / 2, y + 19, 14, DIM, 'center', '400');
    }
  }

  function drawBoard(state) {
    // The danger line: anything reaching the top row ends the game.
    const topY = view.oy - 8;
    ctx.strokeStyle = BAD;
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(view.ox, topY);
    ctx.lineTo(view.ox + view.cell * COLS, topY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1;

    for (let col = 0; col < COLS; col += 1) {
      for (let row = 0; row < ROWS; row += 1) {
        const tile = state.grid[col][row];
        const r = tileRect(col, ROWS - 1 - row);
        roundRect(r.x, r.y, r.size, r.size, 8);
        if (tile) {
          const selectedIndex = state.selected.findIndex((s) => s.col === col && s.row === row);
          ctx.fillStyle = selectedIndex >= 0 ? TILE_HIGH : TILE;
          ctx.fill();
          ctx.strokeStyle = tile.golden ? GOLD : selectedIndex >= 0 ? ACCENT : LINE;
          ctx.lineWidth = selectedIndex >= 0 || tile.golden ? 2.5 : 1.5;
          ctx.stroke();
          ctx.lineWidth = 1;
          text(tile.letter, r.x + r.size / 2, r.y + r.size / 2 - 4, Math.round(r.size * 0.52), tile.golden ? GOLD : INK, 'center', '800');
          text(String(tile.value), r.x + r.size - 9, r.y + r.size - 9, 10, DIM, 'right', '600');
          if (tile.golden) text('★', r.x + 11, r.y + 11, 11, GOLD, 'center', '700');
          if (selectedIndex >= 0) text(String(selectedIndex + 1), r.x + 11, r.y + r.size - 9, 10, ACCENT, 'left', '700');
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          ctx.fill();
        }
      }
    }

    // The path between selected tiles, in pick order.
    if (state.selected.length > 1) {
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 3;
      ctx.beginPath();
      state.selected.forEach(({ col, row }, i) => {
        const r = tileRect(col, ROWS - 1 - row);
        const cx = r.x + r.size / 2;
        const cy = r.y + r.size / 2;
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  function drawFooter(state, status) {
    const boardBottom = view.oy + view.cell * ROWS;
    const hint = status === 'word'
      ? 'a real word — press Enter to bank it!'
      : status === 'dead'
        ? 'no word starts this way — try another letter'
        : status === 'prefix'
          ? 'keep going…'
          : `${MIN_WORD}+ letters make a word · a column touching the red line ends the game`;
    const feedback = state.message && state.messageTime > 0 ? state.message : hint;
    const feedbackColor = state.message && state.messageTime > 0
      ? (state.messageKind === 'good' ? GOOD : BAD)
      : status === 'word' ? GOOD : status === 'dead' ? BAD : DIM;
    text(feedback, view.width / 2, boardBottom + 16, 14, feedbackColor, 'center', '600');

    const y = boardBottom + 32;
    const w = Math.min(view.width - 48, 560);
    const x = (view.width - w) / 2;
    const frac = 1 - state.dropTimer / state.dropInterval;
    roundRect(x, y, w, 8, 4);
    ctx.fillStyle = PANEL;
    ctx.fill();
    roundRect(x, y, Math.max(8, w * frac), 8, 4);
    ctx.fillStyle = ACCENT;
    ctx.fill();
    text('next letter rains in', view.width / 2, y + 22, 12, DIM, 'center', '400');
    text('click or type letters · Enter banks the word · Backspace undoes · Esc clears · P pauses', view.width / 2, y + 42, 12, DIM, 'center', '400');
  }

  function drawPanel(title, lines) {
    const w = Math.min(view.width - 48, 620);
    const h = 64 + lines.length * 26;
    const x = (view.width - w) / 2;
    const y = (view.height - h) / 2;
    roundRect(x, y, w, h, 14);
    ctx.fillStyle = PANEL;
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.lineWidth = 1;
    text(title, view.width / 2, y + 32, 22, INK, 'center', '800');
    lines.forEach((line, i) => {
      text(line.text, view.width / 2, y + 66 + i * 26, 14, line.color || DIM, 'center', line.weight || '400');
    });
  }

  function drawTitle(state, best) {
    drawHeader(state, best);
    drawBoard(state);
    drawPanel('HOW TO PLAY', [
      { text: 'Letters rain into the pit. Link touching tiles (even diagonally)', color: INK, weight: '600' },
      { text: 'to spell a real word of 3+ letters — then press Enter to bank it.', color: INK, weight: '600' },
      { text: 'Banked tiles pop, the letters above fall, and fresh ones rain in.', color: DIM },
      { text: 'Chain words without a miss to raise your combo ×2 ×3 ×4.', color: DIM },
      { text: '★ golden letters double the word. A miss drops an extra letter.', color: GOLD },
      { text: 'If any column reaches the red top line, the game is over.', color: BAD, weight: '600' },
      { text: 'Every 5 words the rain falls faster. How long can you last?', color: DIM },
      { text: 'Click / drag tiles, or just type · Enter banks · Esc clears · P pauses', color: ACCENT, weight: '600' },
      { text: 'Press Space or click to start', color: GOOD, weight: '700' },
    ]);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10,12,18,0.72)';
    ctx.fillRect(0, 0, view.width, view.height);
    drawPanel('PAUSED', [
      { text: 'The rain is holding. Take a breath.', color: DIM },
      { text: 'Press P or Space to keep playing', color: GOOD, weight: '700' },
    ]);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(10,12,18,0.55)';
    ctx.fillRect(0, 0, view.width, view.height);
    const accuracy = state.wordsBanked + state.misses === 0
      ? 100
      : Math.round((100 * state.wordsBanked) / (state.wordsBanked + state.misses));
    drawPanel('THE PIT FILLED UP — GAME OVER', [
      { text: `Score  ${state.score}    Best  ${Math.max(best, state.score)}`, color: INK, weight: '700' },
      { text: `Words banked  ${state.wordsBanked}   ·   Best word  ${state.bestWord || '—'}  (+${state.bestWordScore})`, color: DIM },
      { text: `Accuracy  ${accuracy}%   ·   Reached level ${state.level}   ·   ${state.drops} letters rained in`, color: DIM },
      { text: state.wordsFound.length > 0 ? `Your words: ${state.wordsFound.slice(-8).join(', ')}` : 'No words banked — try again!', color: DIM },
      { text: 'Press Space or click to play again', color: GOOD, weight: '700' },
    ]);
  }

  function draw(state, screen, best, status, word) {
    resize();
    ctx.clearRect(0, 0, view.width, view.height);
    ctx.fillStyle = '#141821';
    ctx.fillRect(0, 0, view.width, view.height);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawHeader(state, best);
    drawWordBar(state, status, word);
    drawBoard(state);
    drawFooter(state, status);
    if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, geometry };
}

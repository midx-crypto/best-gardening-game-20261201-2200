// input.js — one clear job: mouse and keyboard, and the one source of truth
// for every clickable rectangle (plots, toolbar, sidebar, pond). render.js
// draws these same rectangles, so hover and clicks always agree.

import { CROPS, CROP_ORDER, GAME, LAYOUT } from './config.js';

export function plotRect(col, row) {
  const g = LAYOUT.garden;
  return {
    x: g.x + col * (g.plotW + g.gapX),
    y: g.y + row * (g.plotH + g.gapY),
    w: g.plotW,
    h: g.plotH,
  };
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < GAME.rows; row++) {
    for (let col = 0; col < GAME.cols; col++) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { col, row, rect: r };
    }
  }
  return null;
}

// Toolbar: Hoe, Water, Harvest, then one button per seed, then End Day.
export function toolbarButtons(world) {
  const y = LAYOUT.toolbar.y;
  const h = LAYOUT.toolbar.h - 8;
  const buttons = [];
  let x = 208;
  const tools = [
    { id: 'hoe', label: 'Hoe', icon: '⛏', key: '1' },
    { id: 'water', label: 'Water', icon: '💧', key: '2' },
    { id: 'harvest', label: 'Harvest', icon: '🧺', key: '3' },
  ];
  for (const t of tools) {
    buttons.push({ ...t, x, y, w: 92, h, kind: 'tool' });
    x += 100;
  }
  x += 12;
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    buttons.push({
      id: `seed:${id}`, label: crop.name, icon: '🌱', key: String(4 + i),
      count: world.seeds[id], cost: crop.seedCost, x, y, w: 96, h, kind: 'seed',
    });
    x += 104;
  });
  buttons.push({ id: 'endDay', label: 'End Day', icon: '🌙', key: 'N', x: 1150, y, w: 118, h, kind: 'action' });
  return buttons;
}

// Sidebar seed rows: each has a small "+" buy button on its right edge.
export function seedRows(world) {
  const rows = [];
  let y = 126;
  for (const id of CROP_ORDER) {
    rows.push({ id, x: 16, y, w: 182, h: 50, buy: { x: 164, y: y + 11, w: 28, h: 28 } });
    y += 54;
  }
  return rows;
}

export function pointInRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function createInput(canvas, world, hooks) {
  const mouse = { x: 0, y: 0, inside: false };
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function toGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    scale = rect.width / GAME.width;
    offsetX = rect.left;
    offsetY = rect.top;
    return { x: (clientX - offsetX) / scale, y: (clientY - offsetY) / scale };
  }

  function hitToolbar(x, y) {
    for (const b of toolbarButtons(world)) {
      if (pointInRect(x, y, b)) return b;
    }
    return null;
  }

  function hitSeedBuy(x, y) {
    for (const r of seedRows(world)) {
      if (pointInRect(x, y, r.buy)) return r.id;
    }
    return null;
  }

  function hitSeedRow(x, y) {
    for (const r of seedRows(world)) {
      if (pointInRect(x, y, r)) return r.id;
    }
    return null;
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
    world.mouse = mouse;
  });

  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });

  canvas.addEventListener('click', (e) => {
    const p = toGame(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    hooks.onClick(p.x, p.y, { toolbar: hitToolbar(p.x, p.y), seedBuy: hitSeedBuy(p.x, p.y), seedRow: hitSeedRow(p.x, p.y), plot: plotAtPoint(p.x, p.y) });
  });

  window.addEventListener('keydown', (e) => {
    hooks.onKey(e.key.toLowerCase());
  });

  return { mouse };
}

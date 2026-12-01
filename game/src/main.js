// main.js — one clear job: run the game. The loop, the wiring between
// input, world rules, sound and rendering, and the screenshot staging hook.
// All game rules live in world.js, all drawing in render.js.

import { CROP_ORDER, CROPS, GAME, LAYOUT } from './config.js';
import { applyTool, basketValue, buySeed, endDay, isMature, newWorld, plotAt, refillCan } from './world.js';
import { createInput, plotAtPoint, plotRect, pointInRect, toolbarButtons } from './input.js';
import { addFloat, render, spawnDrops, spawnSparkle } from './render.js';
import { ensureAudio, setMuted, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = newWorld(20261201);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || '1');
if (shotName) {
  stageShot(world, shotName, shotSeed);
}

let lastTime = performance.now();
let toastTimer = 0;

function toast(textStr, secs = 2.5) {
  world.toasts.push({ text: textStr, life: secs, maxLife: secs });
  if (world.toasts.length > 3) world.toasts.shift();
}

function handleEvents(events, plot) {
  for (const ev of events) {
    if (ev.type === 'till') { sfx('till'); addFloat(world, plot.x + 64, plot.y + 30, 'tilled!', '#ffe9c4'); }
    else if (ev.type === 'plant') {
      sfx('plant');
      addFloat(world, plot.x + 64, plot.y + 30, CROPS[ev.crop].name + ' planted', '#c3fae8');
    } else if (ev.type === 'water') {
      sfx('water');
      spawnDrops(world, plot);
    } else if (ev.type === 'harvest') {
      sfx('harvest');
      spawnSparkle(world, plot);
      addFloat(world, plot.x + 64, plot.y + 30, '+' + CROPS[ev.crop].name, '#ffd43b');
      toast(`${CROPS[ev.crop].name} picked — sells at End Day. Basket value $${basketValue(world)}.`);
    } else if (ev.type === 'clear') { sfx('till'); addFloat(world, plot.x + 64, plot.y + 30, 'cleared', '#ffe9c4'); }
    else if (ev.type === 'empty-can') { sfx('error'); toast('The can is empty — click the pond (or press R) to refill.'); }
    else if (ev.type === 'no-seed') { sfx('error'); toast(`No ${CROPS[ev.crop].name} seeds left — buy more with the + button.`); }
  }
}

function onClick(x, y, hit) {
  ensureAudio();
  if (world.helpOpen) { world.helpOpen = false; return; }

  // Title screen: the start button.
  if (world.screen === 'title') {
    if (pointInRect(x, y, { x: 520, y: 420, w: 240, h: 56 })) {
      world.screen = 'play';
      sfx('day');
      toast('Welcome to Sunpatch Garden! Hoe a plot, then plant a seed.');
    }
    return;
  }
  // Day-end summary: the continue button.
  if (world.screen === 'dayEnd') {
    if (pointInRect(x, y, { x: 520, y: 500, w: 240, h: 56 })) {
      world.screen = 'play';
      world.daySummary = null;
      sfx('click');
    }
    return;
  }
  // Finale: play again.
  if (world.screen === 'finale') {
    if (pointInRect(x, y, { x: 520, y: 470, w: 240, h: 56 })) {
      const fresh = newWorld(20261201 + world.day);
      Object.assign(world, fresh, { screen: 'play' });
      sfx('day');
    }
    return;
  }

  // Playing: toolbar first.
  if (hit.toolbar) {
    const b = hit.toolbar;
    if (b.kind === 'action' && b.id === 'endDay') {
      const summary = endDay(world);
      sfx('day');
      if (summary.earned > 0) sfx('coin');
      return;
    }
    if (b.kind === 'tool' || b.kind === 'seed') {
      if (b.kind === 'seed' && world.seeds[b.id.slice(5)] <= 0) {
        sfx('error');
        toast(`No ${CROPS[b.id.slice(5)].name} seeds left — buy more with the + button.`);
        return;
      }
      world.tool = b.id;
      sfx('click');
      return;
    }
  }
  // Sidebar buy buttons and seed rows.
  if (hit.seedBuy) {
    if (buySeed(world, hit.seedBuy)) {
      sfx('coin');
      toast(`Bought 1 ${CROPS[hit.seedBuy].name} seed for $${CROPS[hit.seedBuy].seedCost}.`);
    } else {
      sfx('error');
      toast(`Not enough coins for a ${CROPS[hit.seedBuy].name} seed ($${CROPS[hit.seedBuy].seedCost}).`);
    }
    return;
  }
  if (hit.seedRow) {
    if (world.seeds[hit.seedRow] > 0) {
      world.tool = `seed:${hit.seedRow}`;
      sfx('click');
    } else {
      sfx('error');
      toast(`No ${CROPS[hit.seedRow].name} seeds left — buy more with the + button.`);
    }
    return;
  }
  // Pond refills the can.
  if (pointInRect(x, y, LAYOUT.pond)) {
    if (refillCan(world)) {
      sfx('water');
      toast('Can refilled at the pond. 💧');
    } else {
      toast('The can is already full.');
    }
    return;
  }
  // A garden plot.
  if (hit.plot) {
    const plot = plotAt(world, hit.plot.col, hit.plot.row);
    const events = [];
    const rect = plotRect(hit.plot.col, hit.plot.row);
    const ok = applyTool(world, plot, events);
    if (!ok && events.length === 0) {
      if (world.tool === 'harvest' && plot.crop && !isMature(plot)) {
        toast(`${CROPS[plot.crop].name} is not ready yet — it needs ${CROPS[plot.crop].days - plot.growth} more day(s) of water.`);
      } else if (world.tool === 'water' && plot.tilled && plot.moisture >= 2) {
        toast('This soil is already soaked.');
      } else if (world.tool.startsWith('seed:') && plot.tilled && plot.crop) {
        toast('Something already grows here.');
      } else if (world.tool.startsWith('seed:') && !plot.tilled) {
        toast('Hoe the grass first, then plant.');
      } else if (world.tool === 'hoe' && plot.tilled && !plot.crop) {
        toast('Already tilled — plant a seed here.');
      }
      sfx('error');
    }
    handleEvents(events, rect);
  }
}

function onKey(key) {
  ensureAudio();
  if (key === 'h') { world.helpOpen = !world.helpOpen; return; }
  if (key === 'm') { world.muted = !world.muted; setMuted(world.muted); return; }
  if (world.screen === 'title' && (key === 'enter' || key === ' ')) {
    world.screen = 'play';
    sfx('day');
    return;
  }
  if (world.screen === 'dayEnd' && (key === 'enter' || key === ' ')) {
    world.screen = 'play';
    world.daySummary = null;
    return;
  }
  if (world.screen !== 'play') return;
  if (key === '1') world.tool = 'hoe';
  else if (key === '2') world.tool = 'water';
  else if (key === '3') world.tool = 'harvest';
  else if (key >= '4' && key <= '8') {
    const id = CROP_ORDER[Number(key) - 4];
    if (id && world.seeds[id] > 0) world.tool = `seed:${id}`;
    else if (id) toast(`No ${CROPS[id].name} seeds left — buy more with the + button.`);
  } else if (key === 'n') {
    const summary = endDay(world);
    sfx('day');
    if (summary.earned > 0) sfx('coin');
  } else if (key === 'r') {
    if (refillCan(world)) { sfx('water'); toast('Can refilled at the pond. 💧'); }
  }
  if (['1', '2', '3', '4', '5', '6', '7', '8'].includes(key)) sfx('click');
}

createInput(canvas, world, { onClick, onKey });

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  toastTimer += dt;
  for (const t of world.toasts) t.life -= dt;
  world.toasts = world.toasts.filter((t) => t.life > 0);
  // Keep the hovered plot fresh for the highlight and the cursor.
  if (world.mouse) {
    world.mouse.plot = world.mouse.inside ? plotAtPoint(world.mouse.x, world.mouse.y) : null;
  }
  render(ctx, world, now, dt);
  if (shotName && !window.__shotReady) {
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

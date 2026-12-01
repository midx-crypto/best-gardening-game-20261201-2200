// render.js — one clear job: everything the player sees, drawn on one canvas.
// Header with the season calendar, sidebar inventories, the beds, the pond,
// the toolbar, particles, the custom cursor (watering can in hand), and the
// title / day-end / finale overlays.

import { CROPS, CROP_ORDER, FESTIVALS, GAME, LAYOUT, WEATHER, festivalOn, priceFor } from './config.js';
import { basketCount, basketValue, cropStage, isMature } from './world.js';
import { plotRect, seedRows, toolbarButtons } from './input.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = '#fff8e7') {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#b08954';
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One plant, drawn procedurally so every crop is recognisable at every stage.
export function drawPlant(ctx, cropId, stage, cx, cy, s, time) {
  const crop = CROPS[cropId];
  const sway = Math.sin(time / 900 + cx) * 0.06;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sway);
  ctx.scale(s, s);
  if (stage === 0) {
    ctx.fillStyle = '#5b3a1e';
    for (const [dx, dy] of [[-8, -2], [0, 3], [8, -3]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -6);
    ctx.stroke();
    leaf(ctx, 0, -6, 14, -0.6, crop.leaf);
    leaf(ctx, 0, -6, 14, 0.6, crop.leaf);
  } else if (stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -8);
    ctx.stroke();
    leaf(ctx, 0, -8, 18, -0.8, crop.leaf);
    leaf(ctx, 0, -8, 18, 0.8, crop.leaf);
    leaf(ctx, 0, -2, 16, -0.4, crop.leaf);
    leaf(ctx, 0, -2, 16, 0.4, crop.leaf);
  } else if (stage === 3) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, -10);
    ctx.stroke();
    for (const a of [-1.1, -0.5, 0.1, 0.7, 1.2]) leaf(ctx, 0, -8, 20, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(-8, -12, 3.5, 0, Math.PI * 2);
    ctx.arc(8, -14, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawMature(ctx, crop, time);
  }
  ctx.restore();
}

function drawMature(ctx, crop, time) {
  if (crop.id === 'radish') {
    for (const a of [-0.9, -0.3, 0.3, 0.9]) leaf(ctx, 0, -14, 22, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-10, 4], [0, 8], [10, 4]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruitAlt;
    for (const [dx, dy] of [[-10, 4], [0, 8], [10, 4]]) {
      ctx.beginPath();
      ctx.arc(dx, dy + 3, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'carrot') {
    for (const a of [-1.0, -0.4, 0.2, 0.8]) leaf(ctx, 0, -16, 24, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(-9, -2);
    ctx.lineTo(9, -2);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = crop.fruitAlt;
    ctx.fillRect(-6, 0, 12, 2);
    ctx.fillRect(-4, 5, 8, 2);
  } else if (crop.id === 'lettuce') {
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy, r] of [[-10, -4, 11], [10, -4, 11], [0, -12, 13], [0, 2, 12]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.leaf;
    for (const a of [-0.7, 0, 0.7]) leaf(ctx, 0, -16, 16, a, crop.leaf);
  } else if (crop.id === 'tomato') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.quadraticCurveTo(-6, -6, 0, -18);
    ctx.stroke();
    for (const a of [-0.9, -0.2, 0.6]) leaf(ctx, 0, -10, 18, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-12, -2], [10, -6], [-2, 6]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(-14, -4, 2, 0, Math.PI * 2);
    ctx.arc(8, -8, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'pumpkin') {
    for (const a of [-1.0, -0.3, 0.4, 1.0]) leaf(ctx, 0, -12, 20, a, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(0, 4, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.fruitAlt;
    ctx.lineWidth = 2;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.ellipse(dx, 4, 4, 12, 0, -0.4, 0.4);
      ctx.stroke();
    }
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(4, -16, 10, -14);
    ctx.stroke();
  }
}

function drawWithered(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = '#8d6e3f';
  ctx.lineWidth = 3;
  for (const [x1, y1, x2, y2] of [[-8, 10, -14, -8], [0, 10, 2, -12], [8, 10, 14, -6]]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlot(ctx, world, col, row, time) {
  const r = plotRect(col, row);
  const plot = world.plots[row * GAME.cols + col];
  const soil = plot.moisture >= 2 ? '#5d3820' : plot.moisture === 1 ? '#7a4a2b' : '#9c6b43';
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fillStyle = plot.tilled ? soil : '#6da34a';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = plot.tilled ? '#4a2c14' : '#4e7a33';
  ctx.stroke();
  if (!plot.tilled) {
    // Untilled grass with a few blades.
    ctx.strokeStyle = '#5c8f3e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = r.x + 16 + i * 22;
      ctx.beginPath();
      ctx.moveTo(bx, r.y + r.h - 12);
      ctx.lineTo(bx + 3, r.y + r.h - 24);
      ctx.stroke();
    }
    return;
  }
  // Tilled furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const fy = r.y + (r.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 8, fy);
    ctx.lineTo(r.x + r.w - 8, fy);
    ctx.stroke();
  }
  if (plot.moisture > 0) {
    ctx.fillStyle = 'rgba(70,130,220,0.25)';
    rr(ctx, r.x + 4, r.y + r.h - 16, r.w - 8, 10, 5);
    ctx.fill();
  }
  if (plot.crop === 'withered') {
    drawWithered(ctx, r.x + r.w / 2, r.y + r.h / 2 + 6, 1.4);
    text(ctx, 'withered — hoe to clear', r.x + r.w / 2, r.y + 16, 11, '#ffd9a8', 'bold', 'center');
    return;
  }
  if (plot.crop) {
    const stage = cropStage(plot);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2 + 14;
    const s = stage === 4 ? 1.5 : 1.15;
    drawPlant(ctx, plot.crop, stage, cx, cy, s, time);
    if (isMature(plot)) {
      text(ctx, '✦ READY ✦', r.x + r.w / 2, r.y + 16, 12, '#ffe066', 'bold', 'center');
      ctx.fillStyle = `rgba(255, 224, 102, ${0.25 + 0.15 * Math.sin(time / 300)})`;
      rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      const crop = CROPS[plot.crop];
      const left = crop.days - plot.growth;
      text(ctx, `${crop.name} · ${left}d left`, r.x + r.w / 2, r.y + 16, 11, '#ffe9c4', 'bold', 'center');
    }
  } else {
    text(ctx, 'tilled — plant a seed', r.x + r.w / 2, r.y + r.h / 2, 12, '#e8c39a', 'bold', 'center');
  }
}

function drawCalendar(ctx, world) {
  const x0 = 978;
  const y0 = 8;
  const cw = 18;
  const ch = 15;
  text(ctx, '📅 Spring · Day ' + world.day + ' / ' + GAME.seasonDays, x0, y0 + 4, 12, '#5b3a1e', 'bold');
  for (let d = 1; d <= GAME.seasonDays; d++) {
    const col = (d - 1) % 14;
    const row = Math.floor((d - 1) / 14);
    const x = x0 + col * (cw + 2);
    const y = y0 + 14 + row * (ch + 3);
    const fest = festivalOn(d);
    ctx.fillStyle = d === world.day ? '#ffb703' : d < world.day ? '#e8dcc3' : fest ? '#ffe8a3' : '#fff8e7';
    rr(ctx, x, y, cw, ch, 3);
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#b08954';
    ctx.stroke();
    text(ctx, String(d), x + cw / 2, y + ch / 2 + 0.5, 9, d < world.day ? '#a08c6a' : '#5b3a1e', 'bold', 'center');
    if (fest) {
      ctx.fillStyle = '#e8590c';
      ctx.beginPath();
      ctx.arc(x + cw - 3, y + 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHeader(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, LAYOUT.headerH);
  g.addColorStop(0, '#fff3d6');
  g.addColorStop(1, '#ffe8b3');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, GAME.width, LAYOUT.headerH);
  ctx.fillStyle = '#b08954';
  ctx.fillRect(0, LAYOUT.headerH - 3, GAME.width, 3);

  text(ctx, '☀ ' + GAME.title, 14, 24, 26, '#4a7c2f');
  text(ctx, GAME.subtitle + ' · earn ' + GAME.goalCoins + ' coins in ' + GAME.seasonDays + ' days', 16, 50, 12, '#7a5a34', 'normal');

  // Coins and goal.
  text(ctx, '🪙 ' + world.coins, 330, 26, 24, '#8a6d00');
  text(ctx, 'earned ' + world.earnedTotal + ' / ' + GAME.goalCoins, 332, 50, 12, '#7a5a34', 'normal');
  const prog = Math.min(1, world.earnedTotal / GAME.goalCoins);
  ctx.fillStyle = '#e8dcc3';
  rr(ctx, 470, 16, 150, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffb703';
  rr(ctx, 470, 16, 150 * prog, 14, 7);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#b08954';
  rr(ctx, 470, 16, 150, 14, 7);
  ctx.stroke();

  // Weather today.
  const w = WEATHER[world.weather];
  text(ctx, w.icon + ' ' + w.name, 650, 26, 20, '#3d6b8e');
  const fest = festivalOn(world.day);
  text(ctx, fest ? '🎉 ' + fest.name + ' today!' : 'No festival today', 652, 50, 12, fest ? '#e8590c' : '#7a5a34', 'bold');

  drawCalendar(ctx, world);
}

function drawSidebar(ctx, world) {
  panel(ctx, 8, 84, LAYOUT.sidebarW, 312);
  text(ctx, '🌱 Seed Pouch', 18, 104, 15, '#4a7c2f');
  text(ctx, 'click a packet to plant · + to buy', 18, 122, 10, '#7a5a34', 'normal');
  for (const r of seedRows(world)) {
    const crop = CROPS[r.id];
    const selected = world.tool === `seed:${r.id}`;
    ctx.fillStyle = selected ? '#ffe8a3' : '#f7ecd2';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeStyle = selected ? '#e8590c' : '#b08954';
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(r.x + 18, r.y + 26, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(r.x + 18, r.y + 12, 3, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, r.x + 34, r.y + 16, 13, '#5b3a1e');
    text(ctx, `×${world.seeds[r.id]} · ${crop.days}d · $${crop.price}`, r.x + 34, r.y + 36, 11, '#7a5a34', 'normal');
    ctx.fillStyle = world.coins >= crop.seedCost ? '#2f9e44' : '#adb5bd';
    rr(ctx, r.buy.x, r.buy.y, r.buy.w, r.buy.h, 6);
    ctx.fill();
    text(ctx, '+', r.buy.x + r.buy.w / 2, r.buy.y + r.buy.h / 2 + 1, 16, '#ffffff', 'bold', 'center');
    text(ctx, '$' + crop.seedCost, r.buy.x + r.buy.w / 2, r.buy.y + r.buy.h + 8, 9, '#7a5a34', 'normal', 'center');
  }

  panel(ctx, 8, 404, LAYOUT.sidebarW, 184);
  text(ctx, '🧺 Harvest Basket', 18, 424, 15, '#4a7c2f');
  text(ctx, 'sold automatically at End Day', 18, 442, 10, '#7a5a34', 'normal');
  let y = 464;
  for (const id of CROP_ORDER) {
    const n = world.basket[id];
    if (n === 0) continue;
    const crop = CROPS[id];
    text(ctx, `${crop.name} ×${n}`, 20, y, 13, '#5b3a1e');
    text(ctx, '$' + n * priceFor(id, world.day), 190, y, 13, '#2f9e44', 'bold', 'right');
    y += 19;
  }
  if (basketCount(world) === 0) text(ctx, 'Nothing yet — harvest!', 20, 468, 12, '#a08c6a', 'normal');
  text(ctx, 'Basket value: $' + basketValue(world), 20, 558, 13, '#5b3a1e');
  text(ctx, '🪱 Compost: ' + world.compost, 20, 578, 12, '#7a5a34', 'normal');
}

function drawRightPanel(ctx, world) {
  // Pond: click to refill the watering can.
  const p = LAYOUT.pond;
  const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
  g.addColorStop(0, '#74c0fc');
  g.addColorStop(1, '#1971c2');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1864ab';
  ctx.stroke();
  text(ctx, '💧 Pond', p.x + p.w / 2, p.y + 30, 16, '#ffffff', 'bold', 'center');
  text(ctx, 'click to refill the can', p.x + p.w / 2, p.y + 52, 11, '#e7f5ff', 'normal', 'center');
  text(ctx, `Can: ${world.canWater}/${GAME.canMax}`, p.x + p.w / 2, p.y + 78, 13, '#ffffff', 'bold', 'center');
  ctx.fillStyle = '#e7f5ff';
  rr(ctx, p.x + 32, p.y + 92, p.w - 64, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd43b';
  rr(ctx, p.x + 32, p.y + 92, (p.w - 64) * (world.canWater / GAME.canMax), 10, 5);
  ctx.fill();

  panel(ctx, 1046, 240, 224, 148);
  text(ctx, '🌦 Forecast', 1058, 260, 15, '#4a7c2f');
  world.forecast.forEach((w, i) => {
    const day = world.day + i;
    if (day > GAME.seasonDays) return;
    const ww = WEATHER[w];
    const fest = festivalOn(day);
    text(ctx, `Day ${day}: ${ww.icon} ${ww.name}${fest ? ' 🎉' : ''}`, 1058, 284 + i * 20, 12, i === 0 ? '#5b3a1e' : '#7a5a34', i === 0 ? 'bold' : 'normal');
  });

  panel(ctx, 1046, 400, 224, 158);
  text(ctx, '🎉 Festivals', 1058, 420, 15, '#4a7c2f');
  let y = 444;
  for (const f of FESTIVALS) {
    text(ctx, `Day ${f.day} · ${f.name}`, 1058, y, 12, '#5b3a1e', 'bold');
    y += 18;
    text(ctx, f.crops.map((c) => CROPS[c].name).join(' + ') + ` pay ×${f.mult}`, 1058, y, 11, '#7a5a34', 'normal');
    y += 24;
  }
  text(ctx, 'Rain waters every bed free.', 1058, y + 4, 11, '#7a5a34', 'normal');
  text(ctx, 'Dry crops wither after 2 nights.', 1058, y + 22, 11, '#7a5a34', 'normal');

  // Selected tool card.
  panel(ctx, 1046, 570, 224, 58);
  text(ctx, '🧤 In hand: ' + toolName(world), 1058, 590, 13, '#5b3a1e');
  wrapText(ctx, toolHint(world), 1058, 606, 200, 11, '#7a5a34');
}

// Wrap a short hint into as many lines as it needs inside maxW pixels.
function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.fillStyle = color;
  ctx.font = `normal ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const words = s.split(' ');
  const lines = [''];
  for (const w of words) {
    const trial = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w;
    if (ctx.measureText(trial).width > maxW && lines[lines.length - 1]) lines.push(w);
    else lines[lines.length - 1] = trial;
  }
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * 14));
}

function toolName(world) {
  if (world.tool === 'hoe') return 'Hoe';
  if (world.tool === 'water') return 'Watering Can';
  if (world.tool === 'harvest') return 'Harvest Basket';
  if (world.tool.startsWith('seed:')) return CROPS[world.tool.slice(5)].name + ' Seeds';
  return world.tool;
}

function toolHint(world) {
  if (world.tool === 'hoe') return 'Click a plot to till it, or clear a withered plant.';
  if (world.tool === 'water') return 'Click a tilled plot to soak its soil. Refill at the pond.';
  if (world.tool === 'harvest') return 'Click a READY crop to pick it into your basket.';
  if (world.tool.startsWith('seed:')) {
    const c = CROPS[world.tool.slice(5)];
    return c.blurb + ' Click a tilled plot to plant.';
  }
  return '';
}

function drawToolbar(ctx, world) {
  const y = LAYOUT.toolbar.y;
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(0, y - 4, GAME.width, LAYOUT.toolbar.h + 8);
  ctx.fillStyle = '#b08954';
  ctx.fillRect(0, y - 4, GAME.width, 3);
  for (const b of toolbarButtons(world)) {
    const active = world.tool === b.id || (b.kind === 'action' ? false : false);
    const isSeed = b.kind === 'seed';
    const selected = isSeed ? world.tool === b.id : world.tool === b.id;
    ctx.fillStyle = selected ? '#ffd43b' : b.id === 'endDay' ? '#ff8787' : '#fff8e7';
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.lineWidth = selected ? 3 : 2;
    ctx.strokeStyle = selected ? '#e8590c' : '#b08954';
    ctx.stroke();
    text(ctx, b.icon, b.x + b.w / 2, b.y + 18, 20, '#5b3a1e', 'bold', 'center');
    text(ctx, b.label, b.x + b.w / 2, b.y + 42, 12, '#5b3a1e', 'bold', 'center');
    if (isSeed) {
      const crop = CROPS[b.id.slice(5)];
      text(ctx, `×${b.count} · $${crop.price} in ${crop.days}d`, b.x + b.w / 2, b.y + 56, 9, '#7a5a34', 'normal', 'center');
    } else if (b.id === 'water') {
      text(ctx, `can ${world.canWater}/${GAME.canMax}`, b.x + b.w / 2, b.y + 56, 9, '#1971c2', 'bold', 'center');
    } else {
      text(ctx, 'key ' + b.key, b.x + b.w / 2, b.y + 56, 9, '#7a5a34', 'normal', 'center');
    }
    if (active && b.id === 'endDay') { /* action button, no active state */ }
  }
}

function drawParticles(ctx, world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt;
    if (p.life <= 0) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floats) {
    f.life -= dt;
    f.y -= 40 * dt;
    if (f.life <= 0) continue;
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    text(ctx, f.text, f.x, f.y, 16, f.color, 'bold', 'center');
  }
  ctx.globalAlpha = 1;
  world.floats = world.floats.filter((f) => f.life > 0);
}

export function spawnDrops(world, rect) {
  for (let i = 0; i < 14; i++) {
    world.particles.push({
      x: rect.x + 10 + Math.random() * (rect.w - 20),
      y: rect.y + 10,
      vx: (Math.random() - 0.5) * 40,
      vy: 120 + Math.random() * 120,
      size: 2.5 + Math.random() * 2,
      color: '#4dabf7',
      life: 0.7,
      maxLife: 0.7,
    });
  }
}

export function spawnSparkle(world, rect) {
  for (let i = 0; i < 10; i++) {
    world.particles.push({
      x: rect.x + rect.w / 2 + (Math.random() - 0.5) * rect.w,
      y: rect.y + rect.h / 2 + (Math.random() - 0.5) * rect.h,
      vx: (Math.random() - 0.5) * 60,
      vy: -40 - Math.random() * 60,
      size: 2 + Math.random() * 2.5,
      color: '#ffd43b',
      life: 0.8,
      maxLife: 0.8,
    });
  }
}

export function addFloat(world, x, y, textStr, color) {
  world.floats.push({ x, y, text: textStr, color, life: 1.4, maxLife: 1.4 });
}

// The watering can the player holds: drawn at the mouse, with droplets.
function drawCursor(ctx, world) {
  const m = world.mouse;
  if (!m || !m.inside) return;
  const x = m.x;
  const y = m.y;
  ctx.save();
  if (world.tool === 'water') {
    ctx.fillStyle = '#1971c2';
    rr(ctx, x - 4, y - 14, 26, 18, 5);
    ctx.fill();
    ctx.strokeStyle = '#1864ab';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 22, y - 8);
    ctx.lineTo(x + 36, y + 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 10);
    ctx.quadraticCurveTo(x - 14, y - 12, x - 12, y - 2);
    ctx.stroke();
    ctx.fillStyle = '#4dabf7';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + 34 + i * 4, y + 8 + i * 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (world.tool === 'hoe') {
    ctx.strokeStyle = '#8d6e3f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 12);
    ctx.lineTo(x + 10, y - 12);
    ctx.stroke();
    ctx.fillStyle = '#adb5bd';
    ctx.beginPath();
    ctx.moveTo(x + 8, y - 14);
    ctx.lineTo(x + 18, y - 4);
    ctx.lineTo(x + 10, y - 2);
    ctx.closePath();
    ctx.fill();
  } else if (world.tool === 'harvest') {
    ctx.fillStyle = '#b08954';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 4);
    ctx.lineTo(x + 14, y - 4);
    ctx.lineTo(x + 10, y + 10);
    ctx.lineTo(x - 10, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8d6e3f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 4, 8, Math.PI, 0);
    ctx.stroke();
  } else if (world.tool.startsWith('seed:')) {
    const crop = CROPS[world.tool.slice(5)];
    ctx.fillStyle = '#fff8e7';
    rr(ctx, x - 12, y - 14, 24, 28, 4);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#b08954';
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x, y + 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(x, y - 6, 2.5, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 16);
    ctx.lineTo(x + 5, y + 11);
    ctx.lineTo(x + 9, y + 19);
    ctx.lineTo(x + 12, y + 17);
    ctx.lineTo(x + 8, y + 10);
    ctx.lineTo(x + 14, y + 10);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawOverlayPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(40, 60, 30, 0.45)';
  ctx.fillRect(0, 0, GAME.width, GAME.height);
  panel(ctx, x, y, w, h, '#fff8e7');
}

function drawTitle(ctx, world, time) {
  drawOverlayPanel(ctx, 290, 110, 700, 500);
  text(ctx, '☀ Sunpatch Garden', 640, 160, 44, '#4a7c2f', 'bold', 'center');
  text(ctx, 'A slow little gardening game', 640, 200, 18, '#7a5a34', 'normal', 'center');
  const lines = [
    '⛏ Hoe a plot, 🌱 plant a seed, 💧 water it, 🧺 harvest when READY.',
    'Crops grow overnight — but only if their soil stayed moist.',
    'Rain waters every bed for free. Dry crops wither after 2 nights.',
    'Sell your basket at End Day. Festivals pay double for some crops.',
    'Goal: earn 300 coins in 28 days of Spring.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 248 + i * 30, 15, '#5b3a1e', 'normal', 'center'));
  ctx.fillStyle = '#2f9e44';
  rr(ctx, 520, 420, 240, 56, 12);
  ctx.fill();
  text(ctx, '▶ Start planting', 640, 449, 20, '#ffffff', 'bold', 'center');
  text(ctx, 'Click the button, or press Enter · H for help any time', 640, 510, 12, '#7a5a34', 'normal', 'center');
  text(ctx, 'Keyboard + mouse · 1 hoe · 2 water · 3 harvest · 4–8 seeds · N end day', 640, 540, 12, '#7a5a34', 'normal', 'center');
  // A few decorative plants under the panel.
  drawPlant(ctx, 'pumpkin', 4, 330, 580, 1.6, time);
  drawPlant(ctx, 'tomato', 4, 950, 580, 1.6, time);
  drawPlant(ctx, 'lettuce', 3, 390, 585, 1.4, time);
}

function drawDayEnd(ctx, world) {
  const s = world.daySummary;
  if (!s) return;
  drawOverlayPanel(ctx, 340, 110, 600, 500);
  text(ctx, `🌙 Night of Day ${s.day}`, 640, 155, 30, '#4a7c2f', 'bold', 'center');
  text(ctx, `Tomorrow: ${WEATHER[s.weather].icon} ${WEATHER[s.weather].name}${s.festival ? ' · 🎉 ' + s.festival + '!' : ''}`, 640, 190, 15, '#7a5a34', 'normal', 'center');
  let y = 230;
  if (s.sold.length === 0) {
    text(ctx, 'Nothing sold — harvest READY crops first!', 640, y, 15, '#5b3a1e', 'normal', 'center');
    y += 34;
  } else {
    text(ctx, 'Sold at the market:', 640, y, 15, '#5b3a1e', 'bold', 'center');
    y += 28;
    for (const item of s.sold) {
      text(ctx, `${CROPS[item.crop].name} ×${item.count} @ $${item.price} = $${item.total}`, 640, y, 15, '#5b3a1e', 'normal', 'center');
      y += 26;
    }
    text(ctx, `Earned: $${s.earned}`, 640, y + 6, 18, '#2f9e44', 'bold', 'center');
    y += 40;
  }
  text(ctx, `${s.grew} crop${s.grew === 1 ? '' : 's'} grew overnight`, 640, y, 15, '#5b3a1e', 'normal', 'center');
  y += 28;
  if (s.withered > 0) text(ctx, `⚠ ${s.withered} crop${s.withered === 1 ? '' : 's'} withered from thirst — hoe to clear`, 640, y, 14, '#e8590c', 'bold', 'center');
  else text(ctx, 'No crops withered. Your soil stayed moist. 🌱', 640, y, 14, '#2f9e44', 'normal', 'center');
  y += 40;
  text(ctx, `Coins: ${s.coins} · earned so far ${world.earnedTotal} / ${GAME.goalCoins}`, 640, y, 15, '#5b3a1e', 'bold', 'center');
  ctx.fillStyle = '#2f9e44';
  rr(ctx, 520, 500, 240, 56, 12);
  ctx.fill();
  text(ctx, `▶ Start Day ${world.day}`, 640, 529, 20, '#ffffff', 'bold', 'center');
}

function drawFinale(ctx, world) {
  const f = world.finale;
  if (!f) return;
  drawOverlayPanel(ctx, 340, 100, 600, 520);
  text(ctx, '🌻 End of Spring', 640, 150, 32, '#4a7c2f', 'bold', 'center');
  text(ctx, '★'.repeat(f.stars) + '☆'.repeat(3 - f.stars), 640, 195, 34, '#ffb703', 'bold', 'center');
  text(ctx, f.goalMet ? 'Goal reached! The garden fed the whole village.' : 'The season ends. The garden will be ready next spring.', 640, 235, 15, '#5b3a1e', 'normal', 'center');
  let y = 285;
  for (const [label, value] of [
    ['Coins earned', '$' + f.earned + ' / goal $' + f.goal],
    ['Seeds planted', String(f.planted)],
    ['Crops harvested', String(f.harvested)],
    ['Coins in pocket', '$' + f.coins],
  ]) {
    text(ctx, label, 480, y, 16, '#7a5a34', 'normal');
    text(ctx, value, 800, y, 16, '#5b3a1e', 'bold', 'right');
    y += 34;
  }
  ctx.fillStyle = '#2f9e44';
  rr(ctx, 520, 470, 240, 56, 12);
  ctx.fill();
  text(ctx, '↻ Play again', 640, 499, 20, '#ffffff', 'bold', 'center');
  text(ctx, 'Your garden, your pace. Thanks for playing Sunpatch Garden.', 640, 560, 12, '#7a5a34', 'normal', 'center');
}

function drawHelp(ctx) {
  drawOverlayPanel(ctx, 390, 150, 500, 420);
  text(ctx, 'How to play', 640, 190, 26, '#4a7c2f', 'bold', 'center');
  const lines = [
    '1 Hoe — till a grass plot, or clear a withered plant.',
    '4–8 Seeds — click a packet, then a tilled plot to plant.',
    '2 Water — soak the soil so crops grow overnight.',
    '3 Harvest — pick READY crops into your basket.',
    'N End Day — crops grow, rain may fall, basket sells.',
    'Pond — click it (or press R) to refill the watering can.',
    'Festivals — Day 7 Sprout Festival, Day 21 Harvest Fair.',
    'Tomatoes are thirsty: they need soaked soil every night.',
    'Withered crops: 2 dry nights in a row. Hoe them away.',
    '',
    'Press H to close this help.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 232 + i * 26, 14, '#5b3a1e', 'normal', 'center'));
}

function drawToasts(ctx, world) {
  world.toasts.forEach((t, i) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life));
    panel(ctx, 440, 84 + i * 34, 400, 28, '#fff3d6');
    text(ctx, t.text, 640, 99 + i * 34, 13, '#5b3a1e', 'bold', 'center');
  });
  ctx.globalAlpha = 1;
}

export function render(ctx, world, time, dt) {
  // Lawn.
  const g = ctx.createLinearGradient(0, 0, 0, GAME.height);
  g.addColorStop(0, '#a5d67a');
  g.addColorStop(1, '#7fb85c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, GAME.width, GAME.height);

  drawHeader(ctx, world);
  drawSidebar(ctx, world);
  drawRightPanel(ctx, world);

  // Garden frame.
  panel(ctx, LAYOUT.garden.x - 10, LAYOUT.garden.y - 10, 6 * (LAYOUT.garden.plotW + LAYOUT.garden.gapX) - LAYOUT.garden.gapX + 20, 4 * (LAYOUT.garden.plotH + LAYOUT.garden.gapY) - LAYOUT.garden.gapY + 20, '#c98f4e');
  for (let row = 0; row < GAME.rows; row++) {
    for (let col = 0; col < GAME.cols; col++) drawPlot(ctx, world, col, row, time);
  }

  // Hover highlight on the plot under the mouse.
  if (world.screen === 'play' && world.mouse && world.mouse.inside) {
    const hit = world.mouse.plot;
    if (hit) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      rr(ctx, hit.rect.x - 2, hit.rect.y - 2, hit.rect.w + 4, hit.rect.h + 4, 11);
      ctx.stroke();
    }
  }

  drawToolbar(ctx, world);
  drawParticles(ctx, world, dt);
  drawToasts(ctx, world);

  if (world.screen === 'title') drawTitle(ctx, world, time);
  else if (world.screen === 'dayEnd') drawDayEnd(ctx, world);
  else if (world.screen === 'finale') drawFinale(ctx, world);
  if (world.helpOpen) drawHelp(ctx);

  if (world.screen === 'play') drawCursor(ctx, world);
}

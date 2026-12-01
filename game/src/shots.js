// shots.js — one clear job: stage deterministic demo gardens for the
// entry's screenshots. Each shot is a real render of the game's own code:
// the same state a player could reach by playing, set up at once so the
// screenshot shows the garden at its best. No edited or borrowed images.

import { CROPS } from './config.js';
import { mulberry32 } from './random.js';

// Fill plots from a compact map: each entry is [cropId, growthDays] or
// ['withered'] or null. Plots are filled row by row, left to right.
function fillPlots(world, map, rng) {
  for (let i = 0; i < world.plots.length; i++) {
    const p = world.plots[i];
    const spec = map[i];
    p.tilled = true;
    p.moisture = rng() < 0.6 ? 2 : 1;
    if (!spec) {
      p.crop = null;
      p.growth = 0;
      continue;
    }
    if (spec[0] === 'withered') {
      p.crop = 'withered';
      p.growth = 0;
      continue;
    }
    p.crop = spec[0];
    p.growth = spec[1];
    p.dryNights = 0;
  }
}

const LUSH = [
  ['radish', 2], ['radish', 2], ['carrot', 3], ['lettuce', 2], ['tomato', 4], ['pumpkin', 5],
  ['carrot', 1], ['lettuce', 3], ['tomato', 5], ['tomato', 3], ['pumpkin', 7], ['pumpkin', 6],
  ['radish', 0], ['carrot', 2], ['lettuce', 1], ['tomato', 2], ['pumpkin', 3], ['lettuce', 3],
  ['tomato', 5], ['pumpkin', 7], ['radish', 2], ['carrot', 3], ['lettuce', 0], ['pumpkin', 4],
];

const EARLY = [
  ['radish', 0], ['radish', 1], ['carrot', 0], null, null, null,
  ['lettuce', 1], ['carrot', 1], null, null, null, null,
  null, null, null, null, null, null,
  null, null, null, null, null, null,
];

const HARVEST = [
  ['pumpkin', 7], ['pumpkin', 7], ['tomato', 5], ['tomato', 5], ['lettuce', 3], ['radish', 2],
  ['tomato', 5], ['pumpkin', 7], ['pumpkin', 6], ['lettuce', 3], ['carrot', 3], ['radish', 2],
  ['lettuce', 3], ['tomato', 4], ['pumpkin', 7], ['carrot', 3], ['radish', 1], ['tomato', 5],
  ['carrot', 3], ['lettuce', 2], ['pumpkin', 5], ['tomato', 5], ['radish', 2], ['lettuce', 3],
];

export const SHOTS = {
  garden: {
    day: 12, coins: 148, earned: 132, weather: 'sunny',
    seeds: { radish: 3, carrot: 2, lettuce: 4, tomato: 1, pumpkin: 2 },
    basket: { radish: 2, carrot: 1, lettuce: 0, tomato: 3, pumpkin: 0 },
    tool: 'water', mousePlot: { col: 4, row: 1 },
  },
  planting: {
    day: 2, coins: 34, earned: 6, weather: 'sunny',
    seeds: { radish: 4, carrot: 3, lettuce: 2, tomato: 2, pumpkin: 1 },
    basket: { radish: 0, carrot: 0, lettuce: 0, tomato: 0, pumpkin: 0 },
    tool: 'seed:radish', mousePlot: { col: 3, row: 0 },
  },
  harvest: {
    day: 19, coins: 261, earned: 248, weather: 'cloudy',
    seeds: { radish: 1, carrot: 2, lettuce: 1, tomato: 0, pumpkin: 1 },
    basket: { radish: 3, carrot: 2, lettuce: 2, tomato: 4, pumpkin: 2 },
    tool: 'harvest', mousePlot: { col: 1, row: 0 },
  },
  finale: {
    day: 28, coins: 312, earned: 305, weather: 'sunny',
    seeds: { radish: 0, carrot: 1, lettuce: 0, tomato: 0, pumpkin: 0 },
    basket: { radish: 0, carrot: 0, lettuce: 0, tomato: 0, pumpkin: 0 },
    tool: 'water', mousePlot: { col: 2, row: 2 },
  },
};

export function stageShot(world, name, seed = 1) {
  const shot = SHOTS[name];
  if (!shot) return false;
  const rng = mulberry32(seed * 1000 + name.length * 77);
  world.screen = name === 'finale' ? 'dayEnd' : 'play';
  world.day = shot.day;
  world.coins = shot.coins;
  world.earnedTotal = shot.earned;
  world.weather = shot.weather;
  world.seeds = { ...shot.seeds };
  world.basket = { ...shot.basket };
  world.tool = shot.tool;
  world.canWater = name === 'garden' ? 7 : 10;
  const map = name === 'garden' ? LUSH : name === 'planting' ? EARLY : HARVEST;
  fillPlots(world, map, rng);
  if (name === 'finale') {
    world.daySummary = {
      day: 27, sold: [
        { crop: 'pumpkin', count: 2, price: 80, total: 160 },
        { crop: 'tomato', count: 3, price: 22, total: 66 },
      ],
      earned: 226, grew: 9, withered: 0, weather: 'sunny',
      festival: 'Harvest Fair', coins: shot.coins,
    };
    world.day = 28;
  }
  // Put the virtual mouse over a plot so the tool in hand shows in frame.
  const mp = shot.mousePlot;
  const gx = 208 + mp.col * (128 + 10);
  const gy = 84 + mp.row * (116 + 10);
  world.mouse = { x: gx + 64, y: gy + 58, inside: true, virtual: true };
  world.shot = name;
  return true;
}

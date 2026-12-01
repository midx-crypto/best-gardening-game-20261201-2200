// world.js — one clear job: the garden's state and its rules.
// Planting, watering, growth overnight, withering, harvest, sales, festivals.
// No drawing and no input handling here.

import { CROPS, CROP_ORDER, FESTIVALS, GAME, STARTER_SEEDS, festivalOn, priceFor } from './config.js';
import { mulberry32, rollWeather } from './random.js';

export function emptyPlot() {
  return { tilled: false, crop: null, growth: 0, moisture: 0, dryNights: 0, composted: false };
}

export function newWorld(seed = 20261201) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < GAME.cols * GAME.rows; i++) plots.push(emptyPlot());
  const forecast = [];
  for (let i = 0; i < 5; i++) forecast.push(rollWeather(rng));
  return {
    seed,
    screen: 'title', // title | play | dayEnd | finale
    day: 1,
    coins: GAME.startCoins,
    earnedTotal: 0,
    seeds: { ...STARTER_SEEDS },
    basket: { radish: 0, carrot: 0, lettuce: 0, tomato: 0, pumpkin: 0 },
    compost: 0,
    plots,
    tool: 'hoe',
    canWater: GAME.canMax,
    weather: forecast[0],
    forecast,
    rngState: seed,
    particles: [],
    floats: [],
    toasts: [],
    daySummary: null,
    finale: null,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0 },
    night: 0, // 0..1 fade used by the overnight transition
    helpOpen: false,
    muted: false,
  };
}

export function plotAt(world, col, row) {
  if (col < 0 || col >= GAME.cols || row < 0 || row >= GAME.rows) return null;
  return world.plots[row * GAME.cols + col];
}

// Stage 0 seed, 1 sprout, 2 young, 3 bushy, 4 mature. Withered is -1.
export function cropStage(plot) {
  if (!plot.crop) return -1;
  if (plot.crop === 'withered') return -1;
  const crop = CROPS[plot.crop];
  if (plot.growth >= crop.days) return 4;
  return Math.min(3, Math.floor((plot.growth / crop.days) * 4));
}

export function isMature(plot) {
  return plot.crop && plot.crop !== 'withered' && plot.growth >= CROPS[plot.crop].days;
}

export function canPlant(world, cropId) {
  return (world.seeds[cropId] || 0) > 0;
}

export function applyTool(world, plot, events) {
  if (!plot) return false;
  const tool = world.tool;
  if (tool === 'hoe') {
    if (plot.crop === 'withered') {
      Object.assign(plot, emptyPlot(), { tilled: true });
      events.push({ type: 'clear' });
      return true;
    }
    if (!plot.tilled) {
      plot.tilled = true;
      events.push({ type: 'till' });
      return true;
    }
    return false;
  }
  if (tool === 'water') {
    if (!plot.tilled || plot.crop === 'withered') return false;
    if (world.canWater <= 0) {
      events.push({ type: 'empty-can' });
      return false;
    }
    if (plot.moisture >= 2) return false;
    plot.moisture = 2;
    world.canWater -= 1;
    world.stats.watered += 1;
    events.push({ type: 'water', plot });
    return true;
  }
  if (tool === 'harvest') {
    if (!isMature(plot)) return false;
    const id = plot.crop;
    world.basket[id] += 1;
    world.compost += 1;
    world.stats.harvested += 1;
    const wasComposted = plot.composted;
    Object.assign(plot, emptyPlot(), { tilled: true, moisture: 1 });
    if (wasComposted) world.basket[id] += 0; // compost already paid at planting
    events.push({ type: 'harvest', crop: id });
    return true;
  }
  if (tool.startsWith('seed:')) {
    const id = tool.slice(5);
    if (!plot.tilled || plot.crop) return false;
    if (!canPlant(world, id)) {
      events.push({ type: 'no-seed', crop: id });
      return false;
    }
    world.seeds[id] -= 1;
    plot.crop = id;
    plot.growth = 0;
    plot.dryNights = 0;
    if (plot.moisture === 0) plot.moisture = 1;
    world.stats.planted += 1;
    events.push({ type: 'plant', crop: id });
    return true;
  }
  return false;
}

export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.coins < crop.seedCost) return false;
  world.coins -= crop.seedCost;
  world.seeds[cropId] += 1;
  return true;
}

export function refillCan(world) {
  if (world.canWater >= GAME.canMax) return false;
  world.canWater = GAME.canMax;
  return true;
}

export function basketValue(world) {
  let total = 0;
  for (const id of CROP_ORDER) total += world.basket[id] * priceFor(id, world.day);
  return total;
}

export function basketCount(world) {
  return CROP_ORDER.reduce((n, id) => n + world.basket[id], 0);
}

// One night passes: crops grow if their soil stayed moist, dry soil withers
// thirsty crops, rain soaks every bed, then the basket is sold at the
// market (festival prices on festival days).
export function endDay(world) {
  const rng = mulberry32(world.rngState + world.day * 7919);
  world.rngState += 1;
  const grew = [];
  const withered = [];
  for (const plot of world.plots) {
    if (!plot.crop || plot.crop === 'withered') continue;
    const crop = CROPS[plot.crop];
    const wetEnough = plot.moisture >= crop.waterNeed;
    if (wetEnough) {
      plot.growth += 1;
      grew.push(plot.crop);
    } else {
      plot.dryNights += 1;
      if (plot.dryNights >= 2) {
        plot.crop = 'withered';
        plot.growth = 0;
        withered.push(plot.crop);
      }
    }
    plot.moisture = Math.max(0, plot.moisture - 1);
  }
  // Tomorrow's weather: rain soaks every tilled bed before the day starts.
  const nextWeather = rollWeather(rng);
  world.forecast.shift();
  world.forecast.push(rollWeather(rng));
  world.weather = nextWeather;
  if (nextWeather === 'rain') {
    for (const plot of world.plots) if (plot.tilled) plot.moisture = 2;
  }

  // Sell the basket at today's market.
  const sold = [];
  let earned = 0;
  for (const id of CROP_ORDER) {
    const n = world.basket[id];
    if (n > 0) {
      const price = priceFor(id, world.day);
      sold.push({ crop: id, count: n, price, total: n * price });
      earned += n * price;
      world.basket[id] = 0;
    }
  }
  world.coins += earned;
  world.earnedTotal += earned;
  world.stats.sold += sold.reduce((n, s) => n + s.count, 0);

  const fest = festivalOn(world.day);
  world.daySummary = {
    day: world.day,
    sold,
    earned,
    grew: grew.length,
    withered: withered.length,
    weather: nextWeather,
    festival: fest ? fest.name : null,
    coins: world.coins,
  };

  if (world.day >= GAME.seasonDays) {
    const goalMet = world.earnedTotal >= GAME.goalCoins;
    world.finale = {
      earned: world.earnedTotal,
      goal: GAME.goalCoins,
      goalMet,
      planted: world.stats.planted,
      harvested: world.stats.harvested,
      coins: world.coins,
      stars: goalMet ? 3 : world.earnedTotal >= GAME.goalCoins * 0.6 ? 2 : world.earnedTotal >= GAME.goalCoins * 0.3 ? 1 : 0,
    };
    world.screen = 'finale';
  } else {
    world.day += 1;
    world.screen = 'dayEnd';
  }
  return world.daySummary;
}

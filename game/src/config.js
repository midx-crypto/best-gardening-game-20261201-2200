// config.js — every tuning number for Sunpatch Garden lives here.
// One clear job: the game's data (crops, season, prices, layout). No logic.

export const GAME = {
  title: 'Sunpatch Garden',
  subtitle: 'a slow little gardening game',
  width: 1280,
  height: 720,
  seasonName: 'Spring',
  seasonDays: 28,
  goalCoins: 300,
  startCoins: 40,
  canMax: 10,
  cols: 6,
  rows: 4,
};

// Crops pay off on different schedules: fast cheap radish vs slow rich pumpkin.
// days = nights of watering needed to mature. waterNeed = moisture the crop
// wants each night (1 = moist soil, 2 = well soaked). festival = the crop
// whose price doubles on Harvest Fair day.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', days: 2, seedCost: 2, price: 6,
    waterNeed: 1, leaf: '#3fae5a', fruit: '#e14b5a', fruitAlt: '#ffffff',
    blurb: 'Fast and cheap. Ready in 2 days.',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', days: 3, seedCost: 3, price: 9,
    waterNeed: 1, leaf: '#57b368', fruit: '#f08a24', fruitAlt: '#d96f16',
    blurb: 'Steady. Ready in 3 days.',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', days: 3, seedCost: 4, price: 12,
    waterNeed: 1, leaf: '#7cc24a', fruit: '#a8d94e', fruitAlt: '#8cc63f',
    blurb: 'Leafy. Loves the Sprout Festival.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', days: 5, seedCost: 6, price: 22,
    waterNeed: 2, leaf: '#2f9e44', fruit: '#e03131', fruitAlt: '#f76707',
    blurb: 'Thirsty: needs soaked soil every night.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', days: 7, seedCost: 10, price: 40,
    waterNeed: 1, leaf: '#2b8a3e', fruit: '#f76707', fruitAlt: '#e8590c',
    blurb: 'Slow and rich. Worth the wait.',
  },
};

export const CROP_ORDER = ['radish', 'carrot', 'lettuce', 'tomato', 'pumpkin'];

// Festivals are the season's real choices: plant lettuce and tomato before
// day 7, pumpkins and radishes before day 21, and the market pays more.
export const FESTIVALS = [
  { day: 7, name: 'Sprout Festival', crops: ['lettuce', 'tomato'], mult: 1.5 },
  { day: 21, name: 'Harvest Fair', crops: ['pumpkin', 'radish'], mult: 2 },
];

export const WEATHER = {
  sunny: { name: 'Sunny', icon: '☀', soilDry: 1, growthBonus: 0 },
  cloudy: { name: 'Cloudy', icon: '☁', soilDry: 1, growthBonus: 0 },
  rain: { name: 'Rainy', icon: '🌧', soilDry: 0, growthBonus: 0 },
};

// Layout of the 1280x720 canvas. Beds are the hero: big, centred, tidy.
export const LAYOUT = {
  headerH: 70,
  sidebarW: 198,
  rightW: 238,
  garden: { x: 208, y: 84, plotW: 128, plotH: 116, gapX: 10, gapY: 10 },
  toolbar: { y: 636, h: 72 },
  pond: { x: 1046, y: 96, w: 224, h: 128 },
};

export const STARTER_SEEDS = { radish: 4, carrot: 3, lettuce: 2, tomato: 2, pumpkin: 1 };

export function festivalOn(day) {
  return FESTIVALS.find((f) => f.day === day) || null;
}

export function priceFor(cropId, day) {
  const crop = CROPS[cropId];
  let price = crop.price;
  const fest = festivalOn(day);
  if (fest && fest.crops.includes(cropId)) price = Math.round(price * fest.mult);
  return price;
}

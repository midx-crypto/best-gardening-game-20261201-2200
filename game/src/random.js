// random.js — one clear job: a small seeded random generator so demo
// screenshots and weather forecasts are reproducible from a seed.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function rollWeather(rng) {
  const r = rng();
  if (r < 0.55) return 'sunny';
  if (r < 0.85) return 'cloudy';
  return 'rain';
}

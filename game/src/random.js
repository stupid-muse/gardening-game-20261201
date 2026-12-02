// Sunnypatch — a seeded pseudo-random generator (mulberry32). One seed
// always grows the same garden, which is what lets the screenshot scenes
// and the play-test replay a fixed season frame by frame.

export function seededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomChoice(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

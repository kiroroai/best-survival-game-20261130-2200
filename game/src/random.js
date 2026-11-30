// Seeded random numbers. The world, the loot and the wolves all come from
// one seed, so the same seed always builds the same hollow: screenshots are
// reproducible and the game never depends on Math.random.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic pick: the same index always returns the same element.
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Deterministic flicker: a smooth pseudo-random wobble driven by the clock,
// never by Math.random, so a frozen scene renders the same flame twice.
export function flicker(t, speed, depth) {
  return 1 + depth * Math.sin(t * speed) * Math.sin(t * speed * 0.37 + 1.7);
}

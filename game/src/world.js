// Emberfall Hollow: the world. One seeded pass lays out terrain, water,
// trees, rocks, berry bushes, fiber tufts and fallen logs, then marks the
// shelter clearing at the south meadow where a campfire belongs.
import { CONFIG } from './config.js';
import { mulberry32, pick } from './random.js';

const GRASS_SHADES = ['#5d7a3a', '#59763a', '#5f7d3d', '#567134'];
const DIRT_SHADES = ['#7d6240', '#79603d', '#816647'];

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const W = CONFIG.worldTilesX * CONFIG.tile;
  const H = CONFIG.worldTilesY * CONFIG.tile;

  // Ground tiles: mostly pine grass, with dirt patches worn around the
  // clearing and the pond bank.
  const tiles = [];
  for (let y = 0; y < CONFIG.worldTilesY; y++) {
    const row = [];
    for (let x = 0; x < CONFIG.worldTilesX; x++) {
      const cx = (x - 20) / 20;
      const cy = (y - 15) / 15;
      const clearing = cx * cx + cy * cy < 0.16;
      const shade = clearing
        ? pick(rng, DIRT_SHADES)
        : pick(rng, GRASS_SHADES);
      row.push({ shade, blade: rng() });
    }
    tiles.push(row);
  }

  // The pond: an ellipse in the north-east corner, shallow at its edge.
  const pond = { x: W * 0.78, y: H * 0.2, rx: 190, ry: 110 };

  const farFromPond = (x, y) => {
    const dx = (x - pond.x) / pond.rx;
    const dy = (y - pond.y) / pond.ry;
    return dx * dx + dy * dy > 1.35;
  };
  const farFromCenter = (x, y) => {
    const dx = x - W / 2;
    const dy = y - H * 0.62;
    return Math.hypot(dx, dy) > 130;
  };

  const scatter = (count, minX, maxX, minY, maxY) => {
    const spots = [];
    let guard = 0;
    while (spots.length < count && guard < count * 40) {
      guard++;
      const x = minX + rng() * (maxX - minX);
      const y = minY + rng() * (maxY - minY);
      if (!farFromPond(x, y) || !farFromCenter(x, y)) continue;
      if (spots.some((s) => Math.hypot(s.x - x, s.y - y) < 70)) continue;
      spots.push({ x, y, s: 0.85 + rng() * 0.35, v: rng() });
    }
    return spots;
  };

  const pines = scatter(CONFIG.counts.pine, 60, W - 60, 60, H - 60).map(
    (p) => ({ ...p, kind: 'pine', amount: 3 }),
  );
  const rocks = scatter(CONFIG.counts.rock, 60, W - 60, 60, H - 60).map(
    (p) => ({ ...p, kind: 'rock', amount: 3 }),
  );
  const bushes = scatter(CONFIG.counts.bush, 60, W - 60, 60, H - 60).map(
    (p) => ({ ...p, kind: 'bush', amount: 3 }),
  );
  const fibers = scatter(CONFIG.counts.fiber, 60, W - 60, 60, H - 60).map(
    (p) => ({ ...p, kind: 'fiber', amount: 2 }),
  );
  const logs = scatter(CONFIG.counts.log, 60, W - 60, 60, H - 60).map(
    (p) => ({ ...p, kind: 'log', amount: 2 }),
  );

  const resources = [...pines, ...rocks, ...bushes, ...fibers, ...logs];

  return {
    width: W,
    height: H,
    tiles,
    pond,
    resources,
    // The shelter clearing: flat dirt south of center, where the stone ring
    // waits for a campfire.
    shelterSite: { x: W / 2, y: H * 0.62 },
    playerStart: { x: W / 2 - 40, y: H * 0.62 - 90 },
  };
}

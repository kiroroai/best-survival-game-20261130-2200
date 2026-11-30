// Emberfall Hollow: screenshot scenes. Each preset sets the same state the
// real game produces (time, player, inventory, structures, wolves) so the
// capture is a genuine render of the game, not a mock. The game loop keeps
// running in shot mode, but the clock is frozen, so the frame is stable.
import { CONFIG } from './config.js';

function nearestResource(game, kind) {
  let best = null;
  let bestD = Infinity;
  for (const r of game.world.resources) {
    if (r.kind !== kind || r.amount <= 0) continue;
    const d = Math.hypot(r.x - game.player.x, r.y - game.player.y);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

function placePlayerNear(game, resource) {
  game.player.x = resource.x - 46;
  game.player.y = resource.y + 30;
}

export function applyShot(game, n) {
  const inv = game.inventory;
  const p = game.player;
  game.shotMode = true;

  if (n === 1) {
    // Day gathering: late morning, axe in hand, a pine half cut.
    game.day = 1;
    game.dayTime = 0.28;
    p.hasAxe = true;
    inv.wood = 4;
    inv.stone = 2;
    inv.berry = 3;
    inv.fiber = 1;
    const pine = nearestResource(game, 'pine');
    placePlayerNear(game, pine);
    game.gather = { target: pine, progress: 0.55, seconds: CONFIG.gatherSecondsWithAxe };
    game.objective = 'Gather wood for the night';
    game.banner = null;
  } else if (n === 2) {
    // Crafting at the campfire: afternoon, fire built, recipes affordable.
    game.day = 1;
    game.dayTime = 0.47;
    p.hasAxe = true;
    inv.wood = 8;
    inv.stone = 5;
    inv.berry = 6;
    inv.fiber = 4;
    game.campfire = { x: game.world.shelterSite.x, y: game.world.shelterSite.y };
    p.x = game.campfire.x - 70;
    p.y = game.campfire.y + 40;
    game.craftOpen = true;
    game.objective = 'Craft a torch before dark';
    game.banner = null;
    game.log.push('Campfire built: wolves keep their distance');
  } else if (n === 3) {
    // Night threat: wolves close in, torch lit, campfire glowing.
    game.day = 1;
    game.dayTime = 0.82;
    p.hasAxe = true;
    p.hasTorch = true;
    p.health = 82;
    p.hunger = 64;
    inv.wood = 5;
    inv.stone = 3;
    inv.berry = 2;
    inv.fiber = 2;
    game.campfire = { x: game.world.shelterSite.x, y: game.world.shelterSite.y };
    p.x = game.campfire.x - 60;
    p.y = game.campfire.y + 30;
    game.wolves = [
      { x: p.x - 118, y: p.y - 62, health: 2, seed: 1.3, faceLeft: false, biteAt: 0 },
      { x: p.x + 128, y: p.y - 34, health: 2, seed: 2.1, faceLeft: true, biteAt: 0 },
      { x: p.x + 72, y: p.y + 108, health: 2, seed: 3.7, faceLeft: true, biteAt: 0 },
    ];
    game.objective = 'Survive the night';
    game.banner = 'Wolves close in: stay near the fire';
    game.log.push('Night falls: something moves in the pines');
  } else {
    // Dawn overview: day 2, shelter standing, fire still warm.
    game.day = 2;
    game.dayTime = 0.06;
    p.hasAxe = true;
    p.hasTorch = true;
    inv.wood = 6;
    inv.stone = 4;
    inv.berry = 5;
    inv.fiber = 3;
    game.campfire = { x: game.world.shelterSite.x, y: game.world.shelterSite.y };
    game.shelter = { x: game.world.shelterSite.x + 90, y: game.world.shelterSite.y + 60 };
    p.x = game.shelter.x - 60;
    p.y = game.shelter.y + 50;
    game.objective = 'Survive 3 days';
    game.banner = 'Day 2: the shelter held through the night';
    game.log.push('Dawn: the hollow is quiet again');
  }
  game.camera.x = Math.max(
    0,
    Math.min(game.world.width - game.viewW, p.x - game.viewW / 2),
  );
  game.camera.y = Math.max(
    0,
    Math.min(game.world.height - game.viewH, p.y - game.viewH / 2),
  );
}

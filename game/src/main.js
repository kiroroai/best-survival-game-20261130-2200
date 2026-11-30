// Emberfall Hollow: the game itself. State, loop, gathering, crafting,
// wolves, hunger and the day-night rhythm. Every number on screen is live
// state; nothing is staged for the camera.
import { CONFIG, phaseName, isNight } from './config.js';
import { buildWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const input = createInput(canvas);

const $ = (id) => document.getElementById(id);
const hud = {
  day: $('hud-day'),
  clock: $('hud-clock'),
  clockFill: $('clock-fill'),
  healthFill: $('health-fill'),
  healthNum: $('health-num'),
  hungerFill: $('hunger-fill'),
  hungerNum: $('hunger-num'),
  warmth: $('hud-warmth'),
  invWood: $('inv-wood'),
  invStone: $('inv-stone'),
  invBerry: $('inv-berry'),
  invFiber: $('inv-fiber'),
  invStew: $('inv-stew'),
  objective: $('objective-list'),
  log: $('event-log'),
  hint: $('hint'),
  banner: $('banner'),
  overlay: $('overlay'),
  overlayTitle: $('overlay-title'),
  overlayText: $('overlay-text'),
  overlayButton: $('overlay-button'),
  craftPanel: $('craft-panel'),
};

const game = {
  world: buildWorld(CONFIG.seed),
  player: {
    x: 0,
    y: 0,
    health: 100,
    hunger: 100,
    hasAxe: false,
    hasTorch: false,
    moving: false,
  },
  inventory: { wood: 0, stone: 0, berry: 0, fiber: 0, stew: 0 },
  day: 1,
  dayTime: 0.1,
  wolves: [],
  campfire: null,
  shelter: null,
  gather: null,
  swing: null,
  log: ['Mara reaches the hollow at dawn.'],
  objective: 'Gather wood for the night',
  banner: null,
  craftOpen: false,
  shotMode: false,
  over: false,
  won: false,
  nightSpawned: false,
  camera: { x: 0, y: 0 },
  viewW: 1280,
  viewH: 720,
};

game.player.x = game.world.playerStart.x;
game.player.y = game.world.playerStart.y;

function logLine(text) {
  game.log.push(text);
  if (game.log.length > 3) game.log.shift();
}

function nearestResource() {
  let best = null;
  let bestD = Infinity;
  for (const r of game.world.resources) {
    if (r.amount <= 0) continue;
    const d = Math.hypot(r.x - game.player.x, r.y - game.player.y);
    if (d < CONFIG.interactRange && d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

const YIELD = {
  pine: { wood: 2, text: 'wood' },
  rock: { stone: 2, text: 'stone' },
  bush: { berry: 2, text: 'berries' },
  fiber: { fiber: 2, text: 'fiber' },
  log: { wood: 3, text: 'wood' },
};

function startGather(target) {
  const seconds = target.kind === 'pine' && game.player.hasAxe
    ? CONFIG.gatherSecondsWithAxe
    : CONFIG.gatherSeconds;
  game.gather = { target, progress: 0, seconds };
}

function finishGather() {
  const target = game.gather.target;
  const y = YIELD[target.kind];
  for (const [key, amount] of Object.entries(y)) {
    if (key === 'text') continue;
    game.inventory[key] += amount;
  }
  target.amount -= 1;
  logLine(`Gathered ${y.berry ? y.berry : y.wood || y.stone || y.fiber} ${y.text}`);
  if (target.amount <= 0 && target.kind !== 'pine' && target.kind !== 'bush') {
    game.world.resources = game.world.resources.filter((r) => r !== target);
  }
  game.gather = null;
}

function canAfford(recipe) {
  return Object.entries(recipe).every(
    ([key, cost]) => game.inventory[key] >= cost,
  );
}

function spend(recipe) {
  for (const [key, cost] of Object.entries(recipe)) game.inventory[key] -= cost;
}

function craft(kind) {
  if (game.over) return;
  const recipe = CONFIG.recipes[kind];
  if (!canAfford(recipe)) {
    logLine('Not enough gathered for that.');
    return;
  }
  if (kind === 'campfire' && game.campfire) {
    logLine('A campfire already burns here.');
    return;
  }
  if (kind === 'shelter' && game.shelter) {
    logLine('A shelter already stands here.');
    return;
  }
  spend(recipe);
  if (kind === 'axe') {
    game.player.hasAxe = true;
    logLine('Crafted an axe: pines fall twice as fast.');
  } else if (kind === 'torch') {
    game.player.hasTorch = true;
    logLine('Crafted a torch: the dark pulls back.');
  } else if (kind === 'campfire') {
    game.campfire = { x: game.player.x + 30, y: game.player.y + 20 };
    logLine('Campfire built: wolves keep their distance.');
  } else if (kind === 'shelter') {
    game.shelter = { x: game.player.x + 50, y: game.player.y + 30 };
    logLine('Shelter built: a roof against the night.');
  } else if (kind === 'stew') {
    game.inventory.stew += 1;
    logLine('Cooked a berry stew.');
  }
}

function eatBerry() {
  if (game.inventory.berry <= 0) return;
  game.inventory.berry -= 1;
  game.player.hunger = Math.min(100, game.player.hunger + CONFIG.berryHunger);
  logLine('Ate a berry.');
}

function eatStew() {
  if (game.inventory.stew <= 0) return;
  game.inventory.stew -= 1;
  game.player.hunger = Math.min(100, game.player.hunger + CONFIG.stewHunger);
  game.player.health = Math.min(100, game.player.health + CONFIG.stewHeal);
  logLine('Ate a stew: warm and filling.');
}

function spawnWolves() {
  const count = 2 + game.day;
  const W = game.world.width;
  const H = game.world.height;
  for (let i = 0; i < count; i++) {
    const edge = i % 4;
    const x = edge === 0 ? 40 : edge === 1 ? W - 40 : 60 + ((i * 397) % (W - 120));
    const y = edge === 2 ? 40 : edge === 3 ? H - 40 : 60 + ((i * 251) % (H - 120));
    game.wolves.push({ x, y, health: CONFIG.wolfHealth, seed: i * 1.7 + 0.4, faceLeft: x > game.player.x, biteAt: 0 });
  }
  logLine('Night falls: something moves in the pines.');
  game.banner = 'Wolves close in: stay near the fire';
}

function swingAxe() {
  if (!game.player.hasAxe || game.swing) return;
  const click = input.mouse;
  const wx = click.x + game.camera.x;
  const wy = click.y + game.camera.y;
  const angle = Math.atan2(wy - game.player.y, wx - game.player.x);
  game.swing = { angle, age: 0 };
  for (const w of game.wolves) {
    const d = Math.hypot(w.x - game.player.x, w.y - game.player.y);
    if (d < CONFIG.axeRange) {
      w.health -= CONFIG.axeDamage;
      const push = 26;
      w.x += ((w.x - game.player.x) / (d || 1)) * push;
      w.y += ((w.y - game.player.y) / (d || 1)) * push;
      logLine('The axe lands: a wolf yelps and backs off.');
    }
  }
  game.wolves = game.wolves.filter((w) => w.health > 0);
}

function updateWolves(dt, t) {
  for (const w of game.wolves) {
    const dx = game.player.x - w.x;
    const dy = game.player.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    w.faceLeft = dx < 0;
    const nearFire = game.campfire
      && Math.hypot(w.x - game.campfire.x, w.y - game.campfire.y) < CONFIG.campfireSafeRadius;
    const nearTorch = game.player.hasTorch && d < 46;
    if (nearFire || nearTorch) {
      // Wolves circle the firelight instead of charging through it.
      const cx = game.campfire ? game.campfire.x : game.player.x;
      const cy = game.campfire ? game.campfire.y : game.player.y;
      const ang = Math.atan2(w.y - cy, w.x - cx) + dt * 0.35;
      const rad = game.campfire ? CONFIG.campfireSafeRadius + 12 : 52;
      w.x = cx + Math.cos(ang) * rad;
      w.y = cy + Math.sin(ang) * rad;
      continue;
    }
    w.x += (dx / d) * CONFIG.wolfSpeed * dt;
    w.y += (dy / d) * CONFIG.wolfSpeed * dt;
    if (d < 30 && t - w.biteAt > CONFIG.wolfBiteCooldown) {
      w.biteAt = t;
      game.player.health -= CONFIG.wolfBiteDamage;
      logLine('A wolf bites: health falls.');
    }
  }
}

function objectives() {
  const list = [];
  const done = (text) => ({ text, done: true });
  const todo = (text) => ({ text, done: false });
  list.push(game.inventory.wood >= 6 ? done('Gather 6 wood') : todo(`Gather wood (${game.inventory.wood}/6)`));
  list.push(game.player.hasAxe ? done('Craft an axe') : todo('Craft an axe'));
  list.push(game.campfire ? done('Build a campfire') : todo('Build a campfire'));
  list.push(game.shelter ? done('Build a shelter') : todo('Build a shelter'));
  list.push(game.day >= 2 ? done('Survive night 1') : todo('Survive the night'));
  list.push(game.day >= CONFIG.daysToWin ? done('Survive 3 days') : todo(`Survive 3 days (day ${game.day})`));
  return list;
}

function update(dt, t) {
  if (game.over || game.shotMode) return;
  const p = game.player;

  // Movement, blocked by the pond and the world edge.
  input.updateMove();
  p.moving = input.moveX !== 0 || input.moveY !== 0;
  const nx = p.x + input.moveX * CONFIG.playerSpeed * dt;
  const ny = p.y + input.moveY * CONFIG.playerSpeed * dt;
  const pond = game.world.pond;
  const inPond = ((nx - pond.x) / pond.rx) ** 2 + ((ny - pond.y) / pond.ry) ** 2 < 1;
  if (!inPond) {
    p.x = Math.max(20, Math.min(game.world.width - 20, nx));
    p.y = Math.max(20, Math.min(game.world.height - 20, ny));
  }

  // Gathering: E or a click on a nearby resource.
  const target = nearestResource();
  const click = input.consumeClick();
  if (click) {
    const wx = click.x + game.camera.x;
    const wy = click.y + game.camera.y;
    const hit = game.world.resources.find(
      (r) => r.amount > 0 && Math.hypot(r.x - wx, r.y - wy) < 44,
    );
    if (hit && Math.hypot(hit.x - p.x, hit.y - p.y) < CONFIG.interactRange) {
      startGather(hit);
    } else if (p.hasAxe) {
      swingAxe();
    }
  }
  if (input.consumePressed('e') && target) startGather(target);
  if (game.gather) {
    game.gather.progress += dt / game.gather.seconds;
    if (game.gather.progress >= 1) finishGather();
    if (p.moving) game.gather = null;
  }

  // Crafting and eating.
  if (input.consumePressed('1')) craft('axe');
  if (input.consumePressed('2')) craft('torch');
  if (input.consumePressed('3')) craft('campfire');
  if (input.consumePressed('4')) craft('shelter');
  if (input.consumePressed('5')) craft('stew');
  if (input.consumePressed('f')) eatBerry();
  if (input.consumePressed('g')) eatStew();
  if (input.consumePressed(' ')) swingAxe();
  if (input.consumePressed('c')) {
    game.craftOpen = !game.craftOpen;
    hud.craftPanel.classList.toggle('open', game.craftOpen);
  }

  // The clock: day advances, night spawns wolves once.
  game.dayTime += dt / CONFIG.daySeconds;
  if (game.dayTime >= 1) {
    game.dayTime = 0;
    game.day += 1;
    game.nightSpawned = false;
    game.wolves = [];
    game.banner = null;
    if (game.day > CONFIG.daysToWin) {
      endGame(true);
      return;
    }
    logLine(`Day ${game.day} dawns over the hollow.`);
  }
  if (isNight(game.dayTime) && !game.nightSpawned) {
    game.nightSpawned = true;
    spawnWolves();
  }
  if (!isNight(game.dayTime)) game.banner = null;

  // Hunger always falls; an empty belly costs health.
  p.hunger = Math.max(0, p.hunger - CONFIG.hungerPerSecond * dt);
  if (p.hunger <= 0) p.health -= 1.4 * dt;

  // Cold at night away from fire; warmth beside it.
  const nearFire = game.campfire
    && Math.hypot(p.x - game.campfire.x, p.y - game.campfire.y) < CONFIG.campfireSafeRadius;
  const inShelter = game.shelter
    && Math.hypot(p.x - game.shelter.x, p.y - game.shelter.y) < 70;
  if (isNight(game.dayTime) && !nearFire && !p.hasTorch) {
    p.health -= CONFIG.coldDamagePerSecond * dt;
  }
  if (nearFire || inShelter) {
    p.health = Math.min(100, p.health + CONFIG.fireRegenPerSecond * dt);
  }

  updateWolves(dt, t);
  if (game.swing) {
    game.swing.age += dt;
    if (game.swing.age > CONFIG.axeSwingSeconds) game.swing = null;
  }

  if (p.health <= 0) {
    p.health = 0;
    endGame(false);
  }

  // Camera follows the player, clamped to the world.
  game.camera.x = Math.max(0, Math.min(game.world.width - game.viewW, p.x - game.viewW / 2));
  game.camera.y = Math.max(0, Math.min(game.world.height - game.viewH, p.y - game.viewH / 2));

  input.endFrame();
}

function endGame(won) {
  game.over = true;
  game.won = won;
  hud.overlayTitle.textContent = won ? 'The hollow is yours' : 'The hollow keeps you';
  hud.overlayText.textContent = won
    ? `Mara survived ${CONFIG.daysToWin} days: fire built, shelter standing, wolves turned away.`
    : 'Hunger or teeth ended the run. The hollow waits for another try.';
  hud.overlayButton.textContent = 'Play again (R)';
  hud.overlay.classList.remove('hidden');
}

function restart() {
  window.location.reload();
}

function updateHud() {
  const p = game.player;
  hud.day.textContent = `Day ${Math.min(game.day, CONFIG.daysToWin)} of ${CONFIG.daysToWin}`;
  // The clock runs 06:00 to 06:00: dayTime 0 is dawn, 0.5 is noon.
  const minutes = Math.floor((6 + game.dayTime * 24) * 60) % 1440;
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  hud.clock.textContent = `${phaseName(game.dayTime)} ${hh}:${mm}`;
  hud.clockFill.style.width = `${Math.round(game.dayTime * 100)}%`;
  hud.healthFill.style.width = `${Math.round(p.health)}%`;
  hud.healthNum.textContent = `${Math.round(p.health)}`;
  hud.hungerFill.style.width = `${Math.round(p.hunger)}%`;
  hud.hungerNum.textContent = `${Math.round(p.hunger)}`;
  const nearFire = game.campfire
    && Math.hypot(p.x - game.campfire.x, p.y - game.campfire.y) < CONFIG.campfireSafeRadius;
  hud.warmth.textContent = isNight(game.dayTime)
    ? nearFire ? 'Warm by the fire' : p.hasTorch ? 'Torch lit' : 'Cold: find fire'
    : 'Warm daylight';
  hud.invWood.textContent = game.inventory.wood;
  hud.invStone.textContent = game.inventory.stone;
  hud.invBerry.textContent = game.inventory.berry;
  hud.invFiber.textContent = game.inventory.fiber;
  hud.invStew.textContent = game.inventory.stew;
  hud.objective.innerHTML = objectives()
    .map((o) => `<li class="${o.done ? 'done' : ''}">${o.done ? 'Done: ' : ''}${o.text}</li>`)
    .join('');
  hud.log.innerHTML = game.log.map((line) => `<li>${line}</li>`).join('');
  const target = nearestResource();
  hud.hint.textContent = game.over
    ? 'Press R to play again'
    : game.gather
      ? 'Gathering...'
      : target
        ? `Press E to gather ${target.kind}`
        : 'WASD to move. E gathers. C opens crafting.';
  hud.banner.textContent = game.banner || '';
  hud.banner.classList.toggle('hidden', !game.banner);
  for (const kind of ['axe', 'torch', 'campfire', 'shelter', 'stew']) {
    const btn = document.querySelector(`[data-craft="${kind}"]`);
    if (!btn) continue;
    const owned = (kind === 'axe' && p.hasAxe) || (kind === 'torch' && p.hasTorch)
      || (kind === 'campfire' && !!game.campfire) || (kind === 'shelter' && !!game.shelter);
    btn.disabled = owned || !canAfford(CONFIG.recipes[kind]);
    btn.classList.toggle('owned', owned);
  }
}

function resize() {
  game.viewW = window.innerWidth;
  game.viewH = window.innerHeight;
  renderer.resize(game.viewW, game.viewH);
}

window.addEventListener('resize', resize);
resize();

for (const btn of document.querySelectorAll('[data-craft]')) {
  btn.addEventListener('click', () => craft(btn.dataset.craft));
}
$('eat-berry').addEventListener('click', eatBerry);
$('eat-stew').addEventListener('click', eatStew);
hud.overlayButton.addEventListener('click', restart);
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'r' && game.over) restart();
});

// Screenshot scenes: ?shot=1..4 freezes the clock on a real game state.
const shot = Number(new URLSearchParams(window.location.search).get('shot'));
if (shot >= 1 && shot <= 4) {
  applyShot(game, shot);
  game.craftOpen = game.craftOpen || shot === 2;
  hud.craftPanel.classList.toggle('open', game.craftOpen);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt, now / 1000);
  renderer.render(game, now / 1000);
  updateHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Emberfall Hollow: tuning constants. One place holds every number the
// game balances on, so a balance change never hides inside render code.
export const CONFIG = {
  tile: 40,
  worldTilesX: 40,
  worldTilesY: 30,
  seed: 20261130,
  // One game day lasts 240 real seconds: long enough to gather and build,
  // short enough that night always arrives while the player is mid-plan.
  daySeconds: 240,
  daysToWin: 3,
  playerSpeed: 170,
  playerRadius: 14,
  gatherSeconds: 0.9,
  gatherSecondsWithAxe: 0.45,
  interactRange: 64,
  wolfSpeed: 118,
  wolfBiteDamage: 8,
  wolfBiteCooldown: 1.0,
  axeDamage: 1,
  axeRange: 66,
  axeSwingSeconds: 0.45,
  wolfHealth: 2,
  campfireSafeRadius: 140,
  torchLightRadius: 170,
  campfireLightRadius: 220,
  baseLightRadius: 90,
  hungerPerSecond: 100 / 240,
  coldDamagePerSecond: 1.6,
  fireRegenPerSecond: 1.2,
  berryHunger: 18,
  stewHunger: 45,
  stewHeal: 10,
  // Crafting costs. Each recipe spends one resource to save another: wood
  // for safety, berries for health, fiber for shelter.
  recipes: {
    axe: { wood: 2, stone: 1 },
    torch: { wood: 1, fiber: 1 },
    campfire: { wood: 3, stone: 2 },
    shelter: { wood: 6, fiber: 4 },
    stew: { berry: 3, wood: 1 },
  },
  counts: {
    pine: 40,
    rock: 14,
    bush: 16,
    fiber: 12,
    log: 6,
  },
};

// Phase boundaries inside one day, as fractions of the day.
export const PHASES = {
  dayEnd: 0.55,
  duskEnd: 0.7,
  nightEnd: 0.95,
};

export function phaseName(t) {
  if (t < 0.08) return 'Dawn';
  if (t < PHASES.dayEnd) return 'Day';
  if (t < PHASES.duskEnd) return 'Dusk';
  if (t < PHASES.nightEnd) return 'Night';
  return 'Dawn';
}

export function isNight(t) {
  return t >= PHASES.duskEnd && t < PHASES.nightEnd;
}

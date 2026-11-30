// Emberfall Hollow: rendering. One canvas, flat woodcut shapes, a single
// ember-orange accent reserved for fire light. Night is a darkness layer
// with light cut out around the player, the torch and the campfire, so the
// light is a mechanic the eye can read, not decoration.
import { CONFIG, isNight } from './config.js';
import { flicker } from './random.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dark = document.createElement('canvas');
  const darkCtx = dark.getContext('2d');

  function resize(w, h) {
    canvas.width = w;
    canvas.height = h;
    dark.width = w;
    dark.height = h;
  }

  function drawGround(world, cam, t) {
    const { tile } = CONFIG;
    const x0 = Math.max(0, Math.floor(cam.x / tile));
    const y0 = Math.max(0, Math.floor(cam.y / tile));
    const x1 = Math.min(CONFIG.worldTilesX - 1, Math.ceil((cam.x + canvas.width) / tile));
    const y1 = Math.min(CONFIG.worldTilesY - 1, Math.ceil((cam.y + canvas.height) / tile));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const cell = world.tiles[y][x];
        ctx.fillStyle = cell.shade;
        ctx.fillRect(x * tile - cam.x, y * tile - cam.y, tile + 1, tile + 1);
        // A few grass blades per tile, seeded at world build, so the ground
        // has texture without a repeating pattern.
        if (cell.blade > 0.6) {
          ctx.strokeStyle = 'rgba(30, 46, 20, 0.5)';
          ctx.lineWidth = 1;
          const bx = x * tile + 8 + cell.blade * 22 - cam.x;
          const by = y * tile + 10 + (cell.blade * 53 % 20) - cam.y;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + 2, by - 7);
          ctx.moveTo(bx + 6, by + 2);
          ctx.lineTo(bx + 8, by - 5);
          ctx.stroke();
        }
      }
    }
    // The pond, with a slow shimmer driven by the clock.
    const p = world.pond;
    ctx.fillStyle = '#3f6d7a';
    ctx.beginPath();
    ctx.ellipse(p.x - cam.x, p.y - cam.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(214, 236, 240, ${0.25 + 0.12 * Math.sin(t * 0.8)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x - cam.x, p.y - cam.y, p.rx * 0.7, p.ry * 0.55, 0, 0.3, 2.4);
    ctx.stroke();
  }

  function drawPine(r, cam) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    const s = r.s;
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(x - 4 * s, y - 6 * s, 8 * s, 14 * s);
    ctx.fillStyle = '#2f5230';
    triangle(x, y - 8 * s, 26 * s, 26 * s);
    ctx.fillStyle = '#3a6338';
    triangle(x, y - 24 * s, 21 * s, 22 * s);
    ctx.fillStyle = '#467a41';
    triangle(x, y - 38 * s, 15 * s, 18 * s);
  }

  function triangle(cx, topY, w, h) {
    ctx.beginPath();
    ctx.moveTo(cx, topY - h / 2);
    ctx.lineTo(cx - w / 2, topY + h / 2);
    ctx.lineTo(cx + w / 2, topY + h / 2);
    ctx.closePath();
    ctx.fill();
  }

  function drawRock(r, cam) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    ctx.fillStyle = '#7d7a72';
    ctx.beginPath();
    ctx.moveTo(x - 16 * r.s, y + 6 * r.s);
    ctx.lineTo(x - 10 * r.s, y - 10 * r.s);
    ctx.lineTo(x + 8 * r.s, y - 12 * r.s);
    ctx.lineTo(x + 16 * r.s, y + 4 * r.s);
    ctx.lineTo(x + 6 * r.s, y + 10 * r.s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9a968c';
    ctx.beginPath();
    ctx.moveTo(x - 10 * r.s, y - 10 * r.s);
    ctx.lineTo(x + 8 * r.s, y - 12 * r.s);
    ctx.lineTo(x + 2 * r.s, y - 2 * r.s);
    ctx.closePath();
    ctx.fill();
  }

  function drawBush(r, cam, t) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    ctx.fillStyle = '#33502c';
    ctx.beginPath();
    ctx.arc(x - 8 * r.s, y, 11 * r.s, 0, Math.PI * 2);
    ctx.arc(x + 8 * r.s, y, 11 * r.s, 0, Math.PI * 2);
    ctx.arc(x, y - 8 * r.s, 12 * r.s, 0, Math.PI * 2);
    ctx.fill();
    // Berries only while the bush still holds any.
    if (r.amount > 0) {
      ctx.fillStyle = '#c23b4e';
      for (let i = 0; i < 5; i++) {
        const bx = x - 12 * r.s + ((i * 7 + r.v * 40) % 24) * r.s;
        const by = y - 8 * r.s + ((i * 11) % 14) * r.s;
        ctx.beginPath();
        ctx.arc(bx, by, 2.6 * r.s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawFiber(r, cam) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 5 * r.s, y + 6 * r.s);
      ctx.quadraticCurveTo(x + i * 7 * r.s, y - 8 * r.s, x + i * 9 * r.s, y - 14 * r.s);
      ctx.stroke();
    }
  }

  function drawLog(r, cam) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath();
    ctx.ellipse(x, y, 22 * r.s, 9 * r.s, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9804f';
    ctx.beginPath();
    ctx.ellipse(x - 18 * r.s, y - 3 * r.s, 5 * r.s, 6 * r.s, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawStump(r, cam) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    ctx.fillStyle = '#7a5a35';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a06a';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawResource(r, cam, t) {
    if (r.kind === 'pine' && r.amount <= 0) return drawStump(r, cam);
    if (r.kind === 'pine') return drawPine(r, cam);
    if (r.kind === 'rock') return drawRock(r, cam);
    if (r.kind === 'bush') return drawBush(r, cam, t);
    if (r.kind === 'fiber') return drawFiber(r, cam);
    if (r.kind === 'log') return drawLog(r, cam);
  }

  function drawCampfire(fire, cam, t) {
    const x = fire.x - cam.x;
    const y = fire.y - cam.y;
    // Stone ring.
    ctx.fillStyle = '#8b8680';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Flame: two layered shapes, flicker driven by the clock.
    const f = flicker(t, 6, 0.18);
    ctx.fillStyle = '#e86a1c';
    ctx.beginPath();
    ctx.moveTo(x, y - 26 * f);
    ctx.quadraticCurveTo(x + 12, y - 6, x, y + 2);
    ctx.quadraticCurveTo(x - 12, y - 6, x, y - 26 * f);
    ctx.fill();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.moveTo(x, y - 16 * f);
    ctx.quadraticCurveTo(x + 7, y - 2, x, y + 2);
    ctx.quadraticCurveTo(x - 7, y - 2, x, y - 16 * f);
    ctx.fill();
  }

  function drawShelter(s, cam) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    // A-frame log shelter: crossed poles, hide roof, firewood stacked beside.
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 16);
    ctx.lineTo(x, y - 30);
    ctx.lineTo(x + 34, y + 16);
    ctx.stroke();
    ctx.fillStyle = '#8a5a30';
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 16);
    ctx.lineTo(x, y - 30);
    ctx.lineTo(x + 34, y + 16);
    ctx.lineTo(x + 26, y + 16);
    ctx.lineTo(x, y - 18);
    ctx.lineTo(x - 26, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a2f18';
    ctx.beginPath();
    ctx.moveTo(x - 20, y + 16);
    ctx.lineTo(x, y - 12);
    ctx.lineTo(x + 20, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b4a2a';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(x + 40, y + 4 + i * 7, 22, 5);
    }
  }

  function drawPlayer(p, cam, t) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    const bob = Math.sin(t * 9) * (p.moving ? 1.5 : 0);
    // Shadow grounds the figure on the terrain.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y + 13, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Red cloak, the one figure the eye finds first in any screenshot.
    ctx.fillStyle = '#a83232';
    ctx.beginPath();
    ctx.moveTo(x, y - 20 + bob);
    ctx.quadraticCurveTo(x + 13, y - 6, x + 11, y + 12);
    ctx.lineTo(x - 11, y + 12);
    ctx.quadraticCurveTo(x - 13, y - 6, x, y - 20 + bob);
    ctx.fill();
    // Hood and face.
    ctx.fillStyle = '#8c2b2b';
    ctx.beginPath();
    ctx.arc(x, y - 16 + bob, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c39a';
    ctx.beginPath();
    ctx.arc(x, y - 14 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
    // Axe in hand once crafted: handle with a wedge head at its tip.
    if (p.hasAxe) {
      ctx.strokeStyle = '#7a5a35';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 10, y - 2 + bob);
      ctx.lineTo(x + 17, y - 13 + bob);
      ctx.stroke();
      ctx.fillStyle = '#b9bec4';
      ctx.beginPath();
      ctx.moveTo(x + 17, y - 16 + bob);
      ctx.lineTo(x + 23, y - 11 + bob);
      ctx.lineTo(x + 17, y - 8 + bob);
      ctx.closePath();
      ctx.fill();
    }
    if (p.hasTorch) {
      ctx.fillStyle = '#e86a1c';
      ctx.beginPath();
      ctx.arc(x - 16, y - 12 + bob, 4 * flicker(t, 7, 0.2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWolf(w, cam, t) {
    const x = w.x - cam.x;
    const y = w.y - cam.y;
    const run = Math.sin(t * 12 + w.seed) * 2;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c6066';
    ctx.beginPath();
    ctx.ellipse(x, y + run * 0.4, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head toward the player, ears up, tail back.
    const dir = w.faceLeft ? -1 : 1;
    ctx.beginPath();
    ctx.arc(x + dir * 16, y - 4 + run * 0.4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + dir * 12, y - 10);
    ctx.lineTo(x + dir * 10, y - 18);
    ctx.lineTo(x + dir * 17, y - 11);
    ctx.closePath();
    ctx.fill();
    // Eyes read at night: the threat stays visible in the dark.
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.arc(x + dir * 19, y - 5 + run * 0.4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawNight(game, cam, t) {
    const time = game.dayTime;
    let alpha = 0;
    if (time >= 0.55 && time < 0.7) alpha = (time - 0.55) / 0.15 * 0.55;
    else if (time >= 0.7 && time < 0.95) alpha = 0.55 + 0.28 * Math.sin((time - 0.7) / 0.25 * Math.PI);
    else if (time >= 0.95) alpha = 0.55 * (1 - (time - 0.95) / 0.05);
    if (alpha <= 0.01) return;
    darkCtx.clearRect(0, 0, dark.width, dark.height);
    darkCtx.fillStyle = `rgba(10, 16, 44, ${alpha})`;
    darkCtx.fillRect(0, 0, dark.width, dark.height);
    // Cut light pools out of the dark: player, torch, campfire, moon.
    darkCtx.globalCompositeOperation = 'destination-out';
    const pool = (x, y, r) => {
      const g = darkCtx.createRadialGradient(x, y, r * 0.15, x, y, r);
      g.addColorStop(0, 'rgba(0, 0, 0, 1)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      darkCtx.fillStyle = g;
      darkCtx.beginPath();
      darkCtx.arc(x, y, r, 0, Math.PI * 2);
      darkCtx.fill();
    };
    const pr = game.player.hasTorch ? CONFIG.torchLightRadius : CONFIG.baseLightRadius;
    pool(game.player.x - cam.x, game.player.y - cam.y, pr);
    if (game.campfire) {
      pool(game.campfire.x - cam.x, game.campfire.y - cam.y, CONFIG.campfireLightRadius * flicker(t, 3, 0.06));
    }
    darkCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(dark, 0, 0);
  }

  function drawGatherRing(game, cam, t) {
    const g = game.gather;
    if (!g) return;
    const x = g.target.x - cam.x;
    const y = g.target.y - 34 - cam.y;
    ctx.strokeStyle = '#f7c948';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.progress);
    ctx.stroke();
  }

  function drawSwing(game, cam) {
    const s = game.swing;
    if (!s || s.age > CONFIG.axeSwingSeconds) return;
    const p = game.player;
    const a = s.angle;
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    ctx.strokeStyle = 'rgba(247, 201, 72, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 44, a - 0.7, a + 0.7);
    ctx.stroke();
  }

  function render(game, t) {
    const cam = game.camera;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGround(game.world, cam, t);
    // Shelter site stone ring, drawn before structures so the fire sits in it.
    const site = game.world.shelterSite;
    ctx.fillStyle = '#8b8680';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(site.x + Math.cos(a) * 26 - cam.x, site.y + Math.sin(a) * 15 - cam.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Depth order: sort drawables by their y so nearer things overlap far ones.
    const items = [];
    for (const r of game.world.resources) items.push({ y: r.y, draw: () => drawResource(r, cam, t) });
    if (game.shelter) items.push({ y: game.shelter.y, draw: () => drawShelter(game.shelter, cam) });
    if (game.campfire) items.push({ y: game.campfire.y, draw: () => drawCampfire(game.campfire, cam, t) });
    for (const w of game.wolves) items.push({ y: w.y, draw: () => drawWolf(w, cam, t) });
    items.push({ y: game.player.y, draw: () => drawPlayer(game.player, cam, t) });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();
    drawGatherRing(game, cam, t);
    drawSwing(game, cam);
    drawNight(game, cam, t);
    void isNight;
  }

  return { render, resize };
}

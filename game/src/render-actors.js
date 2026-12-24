// Renders the hero traveler, horse cart, sailboat, villagers with speech bubbles, mild hazards,
// waypoint flags, speed lines, and spark/dust particles.

import { HAZARDS, VILLAGERS } from './world-data.js';

export const HERO_SCALE = 1.42;
export const CART_SCALE = 1.38;
export const BOAT_SCALE = 1.38;
export const VILLAGER_SCALE = 1.36;

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawHero(ctx, player, timeSec, seated = false) {
  const { x, y, facingX, walkCycle, isMoving, hurtTimer } = player;
  if (hurtTimer > 0 && Math.floor(timeSec * 16) % 2 === 0) return;

  const dir = facingX >= 0 ? 1 : -1;
  const swing = isMoving && !seated ? Math.sin(walkCycle * 10) * 6 : 0;
  const bob = isMoving && !seated ? Math.abs(Math.cos(walkCycle * 10)) * 3 : Math.sin(timeSec * 2.5) * 1;

  ctx.save();
  ctx.translate(x, y - bob);
  if (!seated) ctx.scale(HERO_SCALE, HERO_SCALE);

  if (!seated) {
    // Ground shadow
    ctx.fillStyle = 'rgba(15, 25, 15, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 6 + bob, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Walking legs
    ctx.strokeStyle = '#3b2c20';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, -8);
    ctx.lineTo(-5 - swing, 4);
    ctx.moveTo(5, -8);
    ctx.lineTo(5 + swing, 4);
    ctx.stroke();
  }

  // Traveler cloak (rich emerald-teal with warm amber hem trim)
  ctx.fillStyle = '#188977';
  ctx.strokeStyle = '#0e3c35';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(-10, -28);
  ctx.lineTo(10, -28);
  ctx.lineTo(14, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#ffd24a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12.5, -8.5);
  ctx.lineTo(12.5, -8.5);
  ctx.stroke();

  // Warm scarf with trailing tail
  ctx.fillStyle = '#f05434';
  ctx.fillRect(-10, -30, 20, 6);
  ctx.beginPath();
  ctx.moveTo(-dir * 8, -28);
  ctx.lineTo(-dir * 16, -22);
  ctx.lineTo(-dir * 12, -18);
  ctx.lineTo(-dir * 5, -25);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = '#ffdbb5';
  ctx.beginPath();
  ctx.arc(0, -35, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#734a2e';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#2d1e14';
  ctx.beginPath();
  ctx.arc(dir * 3.5 - 2, -35, 1.5, 0, Math.PI * 2);
  ctx.arc(dir * 3.5 + 3, -35, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Wide traveler hat with bold golden feather
  ctx.fillStyle = '#9c4f2b';
  ctx.beginPath();
  ctx.ellipse(0, -42, 16.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4e2715';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b96036';
  ctx.beginPath();
  ctx.moveTo(-9, -42);
  ctx.lineTo(-5, -54);
  ctx.lineTo(6, -54);
  ctx.lineTo(9, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Golden feather
  ctx.strokeStyle = '#ffe047';
  ctx.lineWidth = 3.1;
  ctx.beginPath();
  ctx.moveTo(-5, -49);
  ctx.quadraticCurveTo(-15, -59, -18, -51);
  ctx.stroke();

  // Lantern in hand!
  const lx = dir * 15;
  const ly = -16 + (seated ? 0 : swing * 0.35);
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 28);
  glow.addColorStop(0, 'rgba(255, 236, 130, 0.85)');
  glow.addColorStop(0.5, 'rgba(255, 210, 75, 0.35)');
  glow.addColorStop(1, 'rgba(255, 200, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3c3026';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(dir * 9, -24);
  ctx.lineTo(lx, ly - 5);
  ctx.stroke();
  ctx.fillStyle = '#ffdf5e';
  ctx.fillRect(lx - 4, ly - 5, 8, 10);
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(lx - 4, ly - 5, 8, 10);

  ctx.restore();
}

export function drawHorseCart(ctx, cart, player, hasRider, timeSec) {
  const { x, y, angle, wheelPhase, speed } = cart;
  const dir = Math.cos(angle) >= 0 ? 1 : -1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(CART_SCALE, CART_SCALE);

  // Speed lines behind cart when galloping
  if (hasRider && speed > 160) {
    const moveDirX = -Math.cos(angle);
    const moveDirY = -Math.sin(angle);
    ctx.strokeStyle = 'rgba(255, 250, 210, 0.78)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const ox = moveDirX * (38 + Math.abs(i) * 14) - moveDirY * i * 11;
      const oy = moveDirY * (38 + Math.abs(i) * 14) + moveDirX * i * 11 - 12;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + moveDirX * 34, oy + moveDirY * 34);
      ctx.stroke();
    }
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 25, 15, 0.25)';
  ctx.beginPath();
  ctx.ellipse(dir * 6, 8, 44, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Horse positioned slightly ahead of the wagon in facing direction
  const hx = dir * 28;
  const hy = -4;
  const trot = speed > 15 ? Math.sin(wheelPhase * 1.4) * 5 : 0;

  // Horse legs
  ctx.strokeStyle = '#6f3c1e';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx - 8, hy);
  ctx.lineTo(hx - 8 - trot, hy + 13);
  ctx.moveTo(hx + 8, hy);
  ctx.lineTo(hx + 8 + trot, hy + 13);
  ctx.stroke();

  // Harness shafts
  ctx.strokeStyle = '#6a4526';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-dir * 4, -8);
  ctx.lineTo(hx, hy - 5);
  ctx.stroke();

  // Horse body & neck/head
  ctx.fillStyle = '#9c5228';
  ctx.beginPath();
  ctx.ellipse(hx, hy - 8, 16, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c2f14';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Head
  ctx.fillStyle = '#9c5228';
  ctx.beginPath();
  ctx.ellipse(hx + dir * 13, hy - 18, 8, 5.5, dir * -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Mane & tail
  ctx.fillStyle = '#402211';
  ctx.beginPath();
  ctx.ellipse(hx - dir * 16, hy - 7, 5, 3, dir * 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Wooden Cart Bed
  const cx = -dir * 12;
  ctx.fillStyle = '#b97b3e';
  drawRoundedRect(ctx, cx - 22, -26, 44, 24, 5);
  ctx.fill();
  ctx.strokeStyle = '#5e3919';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Seat plank + hero when riding
  ctx.fillStyle = '#8b5523';
  ctx.fillRect(cx - 16, -24, 32, 6);
  if (hasRider) {
    ctx.save();
    ctx.translate(cx, -8);
    drawHero(ctx, { ...player, x: 0, y: 0 }, timeSec, true);
    ctx.restore();
  }

  // Spoked Wheels
  for (const wx of [cx - 13, cx + 13]) {
    ctx.fillStyle = '#6f421d';
    ctx.beginPath();
    ctx.arc(wx, 1, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3e230d';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#dfb06d';
    ctx.lineWidth = 1.6;
    for (let s = 0; s < 4; s++) {
      const a = wheelPhase + (s * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * 8, 1 - Math.sin(a) * 8);
      ctx.lineTo(wx + Math.cos(a) * 8, 1 + Math.sin(a) * 8);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawSailboat(ctx, boat, player, hasRider, timeSec) {
  const { x, y, angle, speed } = boat;
  const dir = Math.cos(angle) >= 0 ? 1 : -1;
  const bob = Math.sin(timeSec * 2.6) * 2.5;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(BOAT_SCALE, BOAT_SCALE);

  // Water wake ripples
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.5;
  if (speed > 20) {
    const bx = -Math.cos(angle) * 26;
    const by = -Math.sin(angle) * 26;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - Math.cos(angle - 0.45) * 24, by - Math.sin(angle - 0.45) * 24);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - Math.cos(angle + 0.45) * 24, by - Math.sin(angle + 0.45) * 24);
    ctx.stroke();
  }

  // Boat hull
  ctx.fillStyle = '#a86734';
  ctx.beginPath();
  ctx.moveTo(-28, -4);
  ctx.quadraticCurveTo(0, 14, 28, -4);
  ctx.lineTo(22, -12);
  ctx.lineTo(-22, -12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a3316';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  if (hasRider) {
    ctx.save();
    ctx.translate(-dir * 8, 6);
    drawHero(ctx, { ...player, x: 0, y: 0 }, timeSec, true);
    ctx.restore();
  }

  // Mast & bright white sail
  ctx.fillStyle = '#5f3b1e';
  ctx.fillRect(-2, -60, 4, 52);
  ctx.fillStyle = '#fffdf5';
  ctx.beginPath();
  ctx.moveTo(2, -57);
  ctx.lineTo(dir * 26, -18);
  ctx.lineTo(2, -18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c8bca6';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Pennant
  ctx.fillStyle = '#e84838';
  ctx.beginPath();
  ctx.moveTo(0, -60);
  ctx.lineTo(dir * 12, -56);
  ctx.lineTo(0, -52);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawVillager(ctx, v, timeSec) {
  const bob = Math.sin(timeSec * 2.2 + v.x) * 1.5;
  ctx.save();
  ctx.translate(v.x, v.y - bob);
  ctx.scale(VILLAGER_SCALE, VILLAGER_SCALE);

  // Shadow
  ctx.fillStyle = 'rgba(15, 25, 15, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 5 + bob, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = v.coatColor;
  drawRoundedRect(ctx, -11, -24, 22, 22, 6);
  ctx.fill();
  ctx.strokeStyle = '#2d2318';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Head
  ctx.fillStyle = '#ffe0bd';
  ctx.beginPath();
  ctx.arc(0, -32, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hat
  ctx.fillStyle = v.hatColor;
  ctx.beginPath();
  ctx.ellipse(0, -38, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-7, -45, 14, 8);

  ctx.restore();
}

export function drawHazards(ctx, cam, timeSec) {
  for (const h of HAZARDS) {
    const hx = h.homeX + Math.cos(timeSec * h.speed + h.phase) * h.radius;
    const hy = h.homeY + Math.sin(timeSec * h.speed * 1.2 + h.phase) * (h.radius * 0.65);
    if (hx < cam.left - 40 || hx > cam.right + 40 || hy < cam.top - 40 || hy > cam.bottom + 40) continue;

    if (h.kind === 'bee') {
      ctx.fillStyle = 'rgba(20, 30, 15, 0.2)';
      ctx.beginPath();
      ctx.ellipse(hx, hy + 14, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd538';
      ctx.beginPath();
      ctx.ellipse(hx, hy - 6, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2d2212';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Stripes + wings
      ctx.fillStyle = '#2d2212';
      ctx.fillRect(hx - 2, hy - 12, 3, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      const flap = Math.sin(timeSec * 28) * 3;
      ctx.beginPath();
      ctx.ellipse(hx - 3, hy - 13 + flap, 5, 3, -0.4, 0, Math.PI * 2);
      ctx.ellipse(hx + 3, hy - 13 + flap, 5, 3, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(20, 25, 35, 0.24)';
      ctx.beginPath();
      ctx.ellipse(hx, hy + 8, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7e8997';
      ctx.beginPath();
      ctx.arc(hx, hy - 3, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4c5561';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

export function drawWaypointAndParticles(ctx, waypoint, particles, timeSec) {
  if (waypoint) {
    const bob = Math.sin(timeSec * 6) * 3;
    ctx.fillStyle = 'rgba(255, 220, 70, 0.35)';
    ctx.beginPath();
    ctx.ellipse(waypoint.x, waypoint.y, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6f4219';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(waypoint.x, waypoint.y);
    ctx.lineTo(waypoint.x, waypoint.y - 32);
    ctx.stroke();
    ctx.fillStyle = '#ff6b42';
    ctx.beginPath();
    ctx.moveTo(waypoint.x, waypoint.y - 32);
    ctx.lineTo(waypoint.x + 18, waypoint.y - 25 + bob * 0.3);
    ctx.lineTo(waypoint.x, waypoint.y - 18);
    ctx.closePath();
    ctx.fill();
  }

  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (p.kind === 'dust' ? 1.2 - alpha * 0.4 : 1), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function collectActorRenderables(state, timeSec) {
  const list = [];

  for (const v of VILLAGERS) {
    list.push({ y: v.y, draw: (ctx) => drawVillager(ctx, v, timeSec) });
  }

  list.push({
    y: state.cart.y,
    draw: (ctx) => drawHorseCart(ctx, state.cart, state.player, state.player.mode === 'cart', timeSec),
  });

  list.push({
    y: state.boat.y,
    draw: (ctx) => drawSailboat(ctx, state.boat, state.player, state.player.mode === 'boat', timeSec),
  });

  if (state.player.mode === 'walk') {
    list.push({
      y: state.player.y,
      draw: (ctx) => drawHero(ctx, state.player, timeSec, false),
    });
  }

  return list;
}

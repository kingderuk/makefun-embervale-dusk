// Renders the hero traveler, horse cart, sailboat, villagers with speech bubbles, mild hazards,
// waypoint flags, speed lines, and spark/dust particles.

import { HAZARDS, VILLAGERS } from './world-data.js';
import { getVillagerQuestMarker } from './systems.js';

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

  // Visible golden arc swing when swinging lantern/staff (Space / F)
  if ((player.swingTimer || 0) > 0) {
    const t = 1 - player.swingTimer / 0.28;
    const sdir = player.swingDir || dir;
    const baseAngle = sdir > 0 ? 0 : Math.PI;
    const r = 46;
    ctx.save();
    ctx.globalAlpha = Math.max(0.15, 1 - t * 0.75);
    ctx.strokeStyle = '#ffe564';
    ctx.lineWidth = 9 - t * 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -18, r, baseAngle - 1.05 + t * 0.35, baseAngle + 1.05 + t * 0.35);
    ctx.stroke();
    ctx.strokeStyle = '#fff9cc';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -18, r + 3, baseAngle - 0.85 + t * 0.35, baseAngle + 0.85 + t * 0.35);
    ctx.stroke();
    ctx.restore();
  }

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

export function drawVillager(ctx, v, timeSec, questMarker = null) {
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

  // Quest indicator (! or ?)
  if (questMarker) {
    const qBob = Math.sin(timeSec * 5) * 2.5;
    ctx.fillStyle = questMarker === '?' ? '#27ae60' : '#f59e0b';
    ctx.strokeStyle = '#3b2208';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -56 + qBob, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(questMarker, 0, -55.5 + qBob);
  }

  ctx.restore();
}

export function drawWolf(ctx, w, timeSec) {
  const dir = w.facingX >= 0 ? 1 : -1;
  const run = w.state === 'chase' || w.state === 'flee';
  const stride = Math.sin(timeSec * (run ? 16 : 6) + w.phase) * (run ? 6 : 2.5);
  const bob = Math.abs(Math.cos(timeSec * (run ? 16 : 6) + w.phase)) * (run ? 3 : 1);

  ctx.save();
  ctx.translate(w.x, w.y - bob);
  if (w.hitFlash > 0) ctx.globalAlpha = 0.65;

  // Shadow
  ctx.fillStyle = 'rgba(15, 20, 15, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 6 + bob, 19, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(dir, 1);

  // Legs
  ctx.strokeStyle = '#474f59';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.lineTo(-10 - stride, 6);
  ctx.moveTo(10, -4);
  ctx.lineTo(10 + stride, 6);
  ctx.stroke();

  // Tail
  ctx.strokeStyle = '#5a6470';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-16, -12);
  ctx.quadraticCurveTo(-26, w.state === 'flee' ? -4 : -20, -24, w.state === 'flee' ? 2 : -15);
  ctx.stroke();

  // Body
  ctx.fillStyle = w.hitFlash > 0 ? '#ffd0b8' : '#65707d';
  ctx.strokeStyle = '#2d333b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -11, 18, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ruff & Head
  ctx.fillStyle = '#7e8a98';
  ctx.beginPath();
  ctx.arc(14, -17, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Snout
  ctx.fillStyle = '#65707d';
  ctx.beginPath();
  ctx.ellipse(23, -15, 6.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ears
  ctx.fillStyle = '#535d68';
  ctx.beginPath();
  ctx.moveTo(9, -24);
  ctx.lineTo(12, -33);
  ctx.lineTo(16, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eye (amber glow)
  ctx.fillStyle = w.state === 'chase' ? '#ffcf38' : '#1e242b';
  ctx.beginPath();
  ctx.arc(17, -18, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Status badge (! when chasing, HP pips when damaged)
  if (w.state === 'chase') {
    ctx.fillStyle = '#ef4444';
    ctx.font = '900 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', w.x, w.y - 38);
  }
  if (w.hp < w.maxHp && w.state !== 'flee') {
    for (let i = 0; i < w.maxHp; i++) {
      ctx.fillStyle = i < w.hp ? '#ef4444' : 'rgba(40,40,40,0.4)';
      ctx.fillRect(w.x - 12 + i * 9, w.y - 33, 7, 4);
    }
  }
}

export function drawSheep(ctx, s, timeSec, isLost = false) {
  const dir = s.facingX >= 0 ? 1 : -1;
  const graze = Math.sin(timeSec * 2.4 + s.phase) * 1.4;
  ctx.save();
  ctx.translate(s.x, s.y);

  ctx.fillStyle = 'rgba(15, 25, 15, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 14, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(dir, 1);

  // Legs
  ctx.strokeStyle = '#3d332a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-7, -3);
  ctx.lineTo(-7, 5);
  ctx.moveTo(7, -3);
  ctx.lineTo(7, 5);
  ctx.stroke();

  // Fluffy wool puffs
  ctx.fillStyle = isLost ? '#fff9e6' : '#f7f4eb';
  ctx.strokeStyle = '#9e9585';
  ctx.lineWidth = 1.6;
  for (const [ox, oy, r] of [[-6, -10, 8], [3, -11, 8.5], [8, -8, 7], [-2, -7, 7.5]]) {
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(1, -9, 13, 9, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Red ribbon for Lost Lamb
  if (isLost) {
    ctx.fillStyle = '#e84838';
    ctx.fillRect(8, -14, 4, 8);
  }

  // Head
  ctx.fillStyle = '#4a3d32';
  ctx.beginPath();
  ctx.ellipse(14, -10 + graze, 6, 5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(16, -11 + graze, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawAmbientWildlife(ctx, state, cam, timeSec) {
  // Butterflies
  for (const b of state.butterflies) {
    if (b.x < cam.left - 30 || b.x > cam.right + 30 || b.y < cam.top - 30 || b.y > cam.bottom + 30) continue;
    const flap = Math.abs(Math.sin(timeSec * 12 + b.phase));
    ctx.save();
    ctx.translate(b.x, b.y - 12 + Math.sin(timeSec * 4 + b.phase) * 3);
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.ellipse(-3 * flap, 0, 4.2 * (0.35 + flap * 0.65), 3.2, -0.3, 0, Math.PI * 2);
    ctx.ellipse(3 * flap, 0, 4.2 * (0.35 + flap * 0.65), 3.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Jumping fish in Gull Bay & Ember River
  for (const f of state.fish) {
    if (f.x < cam.left - 40 || f.x > cam.right + 40 || f.y < cam.top - 40 || f.y > cam.bottom + 40) continue;
    if (f.timer <= 0 && f.timer > -0.75) {
      const t = -f.timer / 0.75; // 0..1
      const arc = Math.sin(t * Math.PI);
      const fx = f.x + (t - 0.5) * 26;
      const fy = f.y - arc * 22;
      // Water splash ring
      ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - t) * 0.65})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + 2, 6 + t * 14, 3 + t * 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Fish body
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate((0.5 - t) * -1.2);
      ctx.fillStyle = '#9be2ff';
      ctx.strokeStyle = '#256080';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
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
    const marker = getVillagerQuestMarker(state, v.id);
    list.push({ y: v.y, draw: (ctx) => drawVillager(ctx, v, timeSec, marker) });
  }

  for (const s of state.sheep || []) {
    list.push({ y: s.y, draw: (ctx) => drawSheep(ctx, s, timeSec, false) });
  }

  if (state.lostSheep && !state.lostSheep.returned) {
    list.push({
      y: state.lostSheep.y,
      draw: (ctx) => drawSheep(ctx, state.lostSheep, timeSec, true),
    });
  }

  for (const w of state.wolves || []) {
    if (w.state === 'flee' && w.fleeTimer < 14) continue;
    list.push({ y: w.y, draw: (ctx) => drawWolf(ctx, w, timeSec) });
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

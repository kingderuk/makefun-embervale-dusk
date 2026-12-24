// Quest chain progression, Sun Coin collection, landmark discovery, villager interaction,
// crisp high-contrast HUD, minimap, full-screen parchment World Map, start & victory overlays.

import {
  BEACONS,
  BUILDINGS,
  COINS,
  DOCKS,
  LANDMARKS,
  ROAD_PATHS,
  STONE_BRIDGE,
  VILLAGERS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  buildGoldenRoute,
  coastlineX,
  createRng,
  distanceToRoad,
  riverCenterX,
} from './world-data.js';
import { spawnParticles, toggleVehicle } from './player-and-vehicles.js';

const MAP_PINE_SPOTS = (() => {
  const rng = createRng(4109);
  const pts = [];
  for (let i = 0; i < 120 && pts.length < 34; i++) {
    const x = 180 + rng() * 740;
    const y = 1790 + rng() * 640;
    if (distanceToRoad(x, y) < 55) continue;
    if (Math.hypot(x - 560, y - 2060) < 95) continue;
    pts.push({ x, y, s: 0.8 + rng() * 0.45 });
  }
  return pts;
})();

const MAP_SUNFLOWER_SPOTS = (() => {
  const rng = createRng(6217);
  const pts = [];
  for (let i = 0; i < 140 && pts.length < 36; i++) {
    const x = 1690 + rng() * 860;
    const y = 1525 + rng() * 690;
    if (distanceToRoad(x, y) < 52) continue;
    if (Math.hypot(x - 2220, y - 1775) < 95) continue;
    if (Math.hypot((x - 2140) / 650, (y - 1210) / 320) <= 1) continue;
    pts.push({ x, y });
  }
  return pts;
})();

const MAP_MOUNTAIN_PEAKS = [
  [210, 420, 1.0], [430, 560, 0.9], [650, 380, 1.1], [860, 620, 0.95],
  [1040, 310, 1.15], [1480, 340, 1.1], [1660, 610, 0.95], [1890, 360, 1.15],
  [2120, 580, 0.95], [2340, 320, 1.05], [2540, 560, 0.9], [360, 220, 1.05],
  [790, 210, 1.0], [1560, 680, 0.85], [2020, 210, 1.0],
];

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

export function getNextBeacon(state) {
  return BEACONS.find((b) => !state.litBeacons.has(b.id)) || null;
}

export function updateQuestsAndPickups(state, dt, sound) {
  const { player } = state;

  if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  if (state.talkTimer > 0) {
    state.talkTimer = Math.max(0, state.talkTimer - dt);
    if (state.talkTimer === 0) state.activeVillagerId = null;
  }

  // Sun Coins
  for (const coin of COINS) {
    if (state.collectedCoins.has(coin.id)) continue;
    if (Math.hypot(player.x - coin.x, player.y - coin.y) < 36) {
      state.collectedCoins.add(coin.id);
      state.score += 50;
      sound.playCoin();
      spawnParticles(state, coin.x, coin.y - 10, 14, '#ffe14d', 110, 0.55, 4.5, 'spark');
      state.setBanner(`Sun Coin! ${state.collectedCoins.size}/${COINS.length}`, 1.7);
    }
  }

  // Landmark discovery
  for (const lm of LANDMARKS) {
    if (state.discovered.has(lm.id)) continue;
    if (Math.hypot(player.x - lm.x, player.y - lm.y) < lm.radius) {
      state.discovered.add(lm.id);
      state.score += 100;
      sound.playDiscover();
      state.setBanner(`Discovered: ${lm.name}!`, 2.6);
    }
  }

  state.nextBeacon = getNextBeacon(state);
}

export function handleInteract(state, sound) {
  const { player } = state;

  // 1. Light nearby unlit beacon
  for (const bc of BEACONS) {
    if (state.litBeacons.has(bc.id)) continue;
    if (Math.hypot(player.x - bc.x, player.y - bc.y) < 82) {
      state.litBeacons.add(bc.id);
      state.score += 250;
      if (player.health < player.maxHealth) player.health++;
      spawnParticles(state, bc.x, bc.y - 42, 34, '#ffdf4d', 165, 0.95, 5.5, 'spark');
      spawnParticles(state, bc.x, bc.y - 42, 18, '#ff7b29', 120, 0.8, 4.5, 'spark');
      const count = state.litBeacons.size;
      state.nextBeacon = getNextBeacon(state);
      if (count >= BEACONS.length) {
        sound.playVictoryFanfare();
        state.won = true;
        state.score += Math.max(0, Math.round(500 - state.elapsedSec));
        state.setBanner('ALL 5 BEACONS LIT!', 4.0);
      } else {
        sound.playBeaconFanfare();
        state.setBanner(`BEACON LIT! ${count}/${BEACONS.length}`, 3.2);
      }
      return true;
    }
  }

  // 2. Talk to nearby villager
  for (const v of VILLAGERS) {
    if (Math.hypot(player.x - v.x, player.y - v.y) < 78) {
      state.activeVillagerId = v.id;
      state.talkTimer = 4.5;
      sound.playTalk();
      return true;
    }
  }

  // 3. Ride/dismount cart or sailboat
  return toggleVehicle(state, sound);
}

function getNearbyActionPrompt(state) {
  const { player, cart, boat } = state;
  for (const bc of BEACONS) {
    if (!state.litBeacons.has(bc.id) && Math.hypot(player.x - bc.x, player.y - bc.y) < 82) {
      return `Press [E] to Light ${bc.name}`;
    }
  }
  for (const v of VILLAGERS) {
    if (Math.hypot(player.x - v.x, player.y - v.y) < 78) {
      return `Press [E] to Talk to ${v.name}`;
    }
  }
  if (player.mode === 'cart') return 'Press [E] to Dismount Cart';
  if (player.mode === 'boat') return 'Press [E] near Shore to Land';
  if (Math.hypot(player.x - cart.x, player.y - cart.y) < 82) return 'Press [E] to Ride Horse Cart';
  if (Math.hypot(player.x - boat.x, player.y - boat.y) < 95) return 'Press [E] to Sail Boat';
  return null;
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function drawHeart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-11, -1, -11, -10, 0, -4);
  ctx.bezierCurveTo(11, -10, 11, -1, 0, 7);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ef4444' : 'rgba(90, 60, 40, 0.25)';
  ctx.fill();
  ctx.strokeStyle = '#631d1d';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

export function renderHud(ctx, state, cam, viewW, viewH, sound, timeSec) {
  const W = 1280;
  const H = 720;
  state.uiButtons = [];

  // 1. Top-Left Quest & Status Card
  ctx.save();
  ctx.fillStyle = 'rgba(255, 249, 234, 0.94)';
  drawRoundedRect(ctx, 18, 16, 368, 116, 14);
  ctx.fill();
  ctx.strokeStyle = '#b98133';
  ctx.lineWidth = 3;
  ctx.stroke();

  const litCount = state.litBeacons.size;
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#3d2610';
  ctx.textAlign = 'left';
  ctx.fillText(`Light the 5 Lantern Beacons  ${litCount}/5`, 34, 44);

  const next = state.nextBeacon;
  ctx.font = '700 15px system-ui, -apple-system, sans-serif';
  if (next) {
    const meters = Math.max(1, Math.round(Math.hypot(next.x - state.player.x, next.y - state.player.y) * 0.4));
    const lm = LANDMARKS.find((l) => l.id === next.landmarkId);
    ctx.fillStyle = '#9a530f';
    ctx.fillText(`Next: ${lm ? lm.name : next.name} (${meters}m)`, 34, 69);
  } else {
    ctx.fillStyle = '#247a3e';
    ctx.fillText('All beacons shining bright!', 34, 69);
  }

  // Hearts + Stamina bar
  for (let i = 0; i < state.player.maxHealth; i++) {
    drawHeart(ctx, 44 + i * 25, 102, i < state.player.health);
  }
  ctx.fillStyle = '#5c4630';
  ctx.font = '700 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('RUN', 180, 107);
  ctx.fillStyle = 'rgba(70, 50, 30, 0.2)';
  drawRoundedRect(ctx, 218, 93, 148, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#34b89a';
  drawRoundedRect(ctx, 218, 93, Math.max(6, (state.player.stamina / 100) * 148), 16, 8);
  ctx.fill();

  // 2. Top-Right Score, Collectibles & Action Buttons
  ctx.fillStyle = 'rgba(255, 249, 234, 0.94)';
  drawRoundedRect(ctx, W - 365, 16, 347, 84, 14);
  ctx.fill();
  ctx.strokeStyle = '#b98133';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = '800 16px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#3d2610';
  ctx.fillText(`Coins ${state.collectedCoins.size}/${COINS.length}`, W - 348, 43);
  ctx.fillText(`Landmarks ${state.discovered.size}/${LANDMARKS.length}`, W - 242, 43);
  ctx.fillStyle = '#8b4e14';
  ctx.fillText(`${formatTime(state.elapsedSec)}`, W - 92, 43);

  // MAP [M] Button
  const mapBtn = { id: 'map', x: W - 348, y: 56, w: 152, h: 34 };
  ctx.fillStyle = '#e59a28';
  drawRoundedRect(ctx, mapBtn.x, mapBtn.y, mapBtn.w, mapBtn.h, 9);
  ctx.fill();
  ctx.strokeStyle = '#7c480b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fffdf7';
  ctx.textAlign = 'center';
  ctx.font = '800 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('MAP [M]', mapBtn.x + mapBtn.w * 0.5, mapBtn.y + 22);
  state.uiButtons.push(mapBtn);

  // MUTE [N] Button
  const muteBtn = { id: 'mute', x: W - 184, y: 56, w: 150, h: 34 };
  ctx.fillStyle = sound.muted ? '#887b6b' : '#3a8b78';
  drawRoundedRect(ctx, muteBtn.x, muteBtn.y, muteBtn.w, muteBtn.h, 9);
  ctx.fill();
  ctx.strokeStyle = '#2d3a34';
  ctx.stroke();
  ctx.fillStyle = '#fffdf7';
  ctx.fillText(sound.muted ? 'MUTED [N]' : 'SOUND [N]', muteBtn.x + muteBtn.w * 0.5, muteBtn.y + 22);
  state.uiButtons.push(muteBtn);

  // 3. Top-Center Banner or Cover Title Ribbon
  if (state.bannerTimer > 0 && state.bannerText) {
    ctx.font = '900 26px system-ui, -apple-system, sans-serif';
    const bw = Math.max(320, ctx.measureText(state.bannerText).width + 64);
    ctx.fillStyle = 'rgba(255, 244, 206, 0.96)';
    drawRoundedRect(ctx, (W - bw) * 0.5, 22, bw, 58, 16);
    ctx.fill();
    ctx.strokeStyle = '#d97a16';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fillStyle = '#6d2e08';
    ctx.textAlign = 'center';
    ctx.fillText(state.bannerText, W * 0.5, 59);
  } else if (state.showTitleBanner) {
    const title = 'EMBERVALE — The Lantern Road';
    ctx.font = '900 22px system-ui, -apple-system, sans-serif';
    const bw = ctx.measureText(title).width + 52;
    ctx.fillStyle = 'rgba(255, 249, 232, 0.93)';
    drawRoundedRect(ctx, (W - bw) * 0.5, 16, bw, 46, 14);
    ctx.fill();
    ctx.strokeStyle = '#c47b27';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#4a290c';
    ctx.textAlign = 'center';
    ctx.fillText(title, W * 0.5, 46);
  }

  // 4. Screen-edge Compass Arrow toward next unlit beacon when off-screen
  if (next && !state.mapOpen) {
    const onScreen =
      next.x >= cam.left + 30 &&
      next.x <= cam.right - 30 &&
      next.y >= cam.top + 30 &&
      next.y <= cam.bottom - 30;
    if (!onScreen) {
      const ang = Math.atan2(next.y - state.player.y, next.x - state.player.x);
      const cx = W * 0.5 + Math.cos(ang) * 530;
      const cy = H * 0.5 + Math.sin(ang) * 285;
      const ax = Math.max(60, Math.min(W - 60, cx));
      const ay = Math.max(145, Math.min(H - 65, cy));
      const meters = Math.max(1, Math.round(Math.hypot(next.x - state.player.x, next.y - state.player.y) * 0.4));

      ctx.save();
      ctx.translate(ax, ay);
      ctx.fillStyle = 'rgba(255, 242, 185, 0.95)';
      drawRoundedRect(ctx, -46, -24, 92, 48, 12);
      ctx.fill();
      ctx.strokeStyle = '#d97a16';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.save();
      ctx.translate(-22, 0);
      ctx.rotate(ang);
      ctx.fillStyle = '#e05a1b';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-7, -8);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-7, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#4a290c';
      ctx.font = '800 15px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${meters}m`, -4, 5);
      ctx.restore();
    }
  }

  // 5. Bottom-Left Action Prompt, Road Bonus & Controls Pill
  let bottomY = H - 20;
  ctx.textAlign = 'left';
  ctx.font = '700 15px system-ui, -apple-system, sans-serif';
  const controlsText = 'WASD/Arrows Move • Shift Sprint • E Interact • M Map';
  const cw = ctx.measureText(controlsText).width + 28;
  ctx.fillStyle = 'rgba(255, 249, 234, 0.9)';
  drawRoundedRect(ctx, 18, bottomY - 34, cw, 34, 10);
  ctx.fill();
  ctx.strokeStyle = '#b98133';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3d2610';
  ctx.fillText(controlsText, 32, bottomY - 12);
  bottomY -= 44;

  if (state.player.onRoad) {
    const roadMsg = 'On the Lantern Road (+Speed)';
    const rw = ctx.measureText(roadMsg).width + 28;
    ctx.fillStyle = 'rgba(255, 232, 138, 0.95)';
    drawRoundedRect(ctx, 18, bottomY - 32, rw, 32, 10);
    ctx.fill();
    ctx.strokeStyle = '#d48217';
    ctx.stroke();
    ctx.fillStyle = '#5a3106';
    ctx.fillText(roadMsg, 32, bottomY - 11);
    bottomY -= 42;
  }

  const prompt = getNearbyActionPrompt(state);
  if (prompt) {
    ctx.font = '800 16px system-ui, -apple-system, sans-serif';
    const pw = ctx.measureText(prompt).width + 32;
    ctx.fillStyle = '#2d7d6b';
    drawRoundedRect(ctx, 18, bottomY - 36, pw, 36, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(prompt, 34, bottomY - 13);
  }

  // 6. Bottom-Right Minimap
  renderMinimap(ctx, state, W - 226, H - 172, 208, 152, timeSec);
  ctx.restore();
}

function traceOrganicOval(ctx, cx, cy, rx, ry, lobes, phase, steps = 48) {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wobble = 1 + lobes * Math.sin(a * 3 + phase) + lobes * 0.55 * Math.cos(a * 5 - phase * 0.7);
    const x = cx + Math.cos(a) * rx * wobble;
    const y = cy + Math.sin(a) * ry * wobble;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function traceMapWaterBodies(ctx, mx, my, sx, sy, expandWorld) {
  // 1. Sinuous Ember River
  ctx.beginPath();
  const rSteps = 32;
  for (let i = 0; i <= rSteps; i++) {
    const wy = 640 + (i / rSteps) * (WORLD_HEIGHT - 640);
    const wx = riverCenterX(wy) - (38 + expandWorld);
    if (i === 0) ctx.moveTo(mx + wx * sx, my + wy * sy);
    else ctx.lineTo(mx + wx * sx, my + wy * sy);
  }
  for (let i = rSteps; i >= 0; i--) {
    const wy = 640 + (i / rSteps) * (WORLD_HEIGHT - 640);
    const wx = riverCenterX(wy) + (38 + expandWorld);
    ctx.lineTo(mx + wx * sx, my + wy * sy);
  }
  ctx.closePath();
  ctx.fill();

  // 2. Organic Gull Bay / Ember Lake
  traceOrganicOval(
    ctx,
    mx + 2140 * sx,
    my + 1210 * sy,
    (620 + expandWorld) * sx,
    (285 + expandWorld) * sy,
    0.055,
    0.5,
    52,
  );
  ctx.fill();

  // 3. Irregular Eastern Sea coastline
  ctx.beginPath();
  ctx.moveTo(mx + (WORLD_WIDTH + 60) * sx, my - 20 * sy);
  ctx.lineTo(mx + (WORLD_WIDTH + 60) * sx, my + (WORLD_HEIGHT + 20) * sy);
  for (let wy = WORLD_HEIGHT + 40; wy >= -40; wy -= 45) {
    const wx = coastlineX(wy) - expandWorld;
    ctx.lineTo(mx + wx * sx, my + wy * sy);
  }
  ctx.closePath();
  ctx.fill();
}

function drawMapMountainIcon(ctx, x, y, size) {
  const h = size * 0.95;
  ctx.fillStyle = '#8594a6';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.68, y);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + size * 0.1, y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#627184';
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + size * 0.68, y);
  ctx.lineTo(x + size * 0.1, y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#485463';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.68, y);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + size * 0.68, y);
  ctx.stroke();

  // Snow cap
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x - size * 0.28, y - h * 0.56);
  ctx.lineTo(x - size * 0.08, y - h * 0.62);
  ctx.lineTo(x + size * 0.06, y - h * 0.53);
  ctx.lineTo(x + size * 0.27, y - h * 0.58);
  ctx.closePath();
  ctx.fill();
}

function renderWorldTerrainMiniature(ctx, mx, my, mw, mh, detailed = false) {
  const sx = mw / WORLD_WIDTH;
  const sy = mh / WORLD_HEIGHT;
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, mw, mh);
  ctx.clip();

  // Meadow base
  ctx.fillStyle = '#86cb60';
  ctx.fillRect(mx, my, mw, mh);

  // Pinewood SW organic forest patch
  ctx.fillStyle = '#56a149';
  traceOrganicOval(ctx, mx + 540 * sx, my + 2080 * sy, 560 * sx, 420 * sy, 0.08, 1.1, 36);
  ctx.fill();

  // Sunflower SE pasture
  ctx.fillStyle = '#d7cd55';
  traceOrganicOval(ctx, mx + 2160 * sx, my + 1830 * sy, 600 * sx, 390 * sy, 0.06, 2.2, 36);
  ctx.fill();
  ctx.fillStyle = '#e7da66';
  ctx.beginPath();
  ctx.ellipse(mx + 2210 * sx, my + 1800 * sy, 390 * sx, 220 * sy, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Northern alpine stone & snowcap (curved ridge lines)
  ctx.fillStyle = '#a3b1bf';
  ctx.beginPath();
  ctx.moveTo(mx, my);
  ctx.lineTo(mx + mw, my);
  ctx.lineTo(mx + mw, my + 880 * sy);
  ctx.quadraticCurveTo(mx + 2200 * sx, my + 820 * sy, mx + 1460 * sx, my + 910 * sy);
  ctx.quadraticCurveTo(mx + 750 * sx, my + 830 * sy, mx, my + 900 * sy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#eef5fc';
  ctx.beginPath();
  ctx.moveTo(mx, my);
  ctx.lineTo(mx + mw, my);
  ctx.lineTo(mx + mw, my + 660 * sy);
  ctx.quadraticCurveTo(mx + 2200 * sx, my + 610 * sy, mx + 1260 * sx, my + 720 * sy);
  ctx.quadraticCurveTo(mx + 600 * sx, my + 630 * sy, mx, my + 690 * sy);
  ctx.closePath();
  ctx.fill();

  // Beach sand strip around river, Gull Bay, and irregular coastline
  ctx.fillStyle = '#f2da92';
  traceMapWaterBodies(ctx, mx, my, sx, sy, detailed ? 50 : 66);
  ctx.fillStyle = '#e0be68';
  traceMapWaterBodies(ctx, mx, my, sx, sy, detailed ? 20 : 28);

  // Sparkling blue water gradient
  const waterGrad = ctx.createLinearGradient(mx + 1450 * sx, my + 700 * sy, mx + mw, my + mh);
  waterGrad.addColorStop(0, '#3db7ec');
  waterGrad.addColorStop(0.55, '#269bd6');
  waterGrad.addColorStop(1, '#1c80b9');
  ctx.fillStyle = waterGrad;
  traceMapWaterBodies(ctx, mx, my, sx, sy, 0);

  // Treasure Island with sandy shore ring
  ctx.fillStyle = '#f2da92';
  traceOrganicOval(ctx, mx + 2220 * sx, my + 1210 * sy, 152 * sx, 120 * sy, 0.08, 0.4, 28);
  ctx.fill();
  ctx.fillStyle = '#78ca57';
  traceOrganicOval(ctx, mx + 2220 * sx, my + 1210 * sy, 108 * sx, 82 * sy, 0.08, 0.4, 28);
  ctx.fill();

  // Lighthouse Headland with sandy shore ring
  ctx.fillStyle = '#f2da92';
  ctx.beginPath();
  ctx.ellipse(mx + 2940 * sx, my + 1810 * sy, 348 * sx, 168 * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#82cc58';
  ctx.beginPath();
  ctx.ellipse(mx + 2940 * sx, my + 1810 * sy, 312 * sx, 134 * sy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Roads (verge + sunlit track)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#b78b4d';
  ctx.lineWidth = Math.max(3.6, 62 * sx);
  for (const path of ROAD_PATHS) {
    ctx.beginPath();
    path.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(mx + px * sx, my + py * sy) : ctx.lineTo(mx + px * sx, my + py * sy)));
    ctx.stroke();
  }
  ctx.strokeStyle = '#ebd093';
  ctx.lineWidth = Math.max(2.2, 42 * sx);
  for (const path of ROAD_PATHS) {
    ctx.beginPath();
    path.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(mx + px * sx, my + py * sy) : ctx.lineTo(mx + px * sx, my + py * sy)));
    ctx.stroke();
  }

  // Stone bridge & wooden docks
  ctx.fillStyle = '#d3cec2';
  ctx.strokeStyle = '#7b7468';
  ctx.lineWidth = 1;
  ctx.fillRect(mx + (STONE_BRIDGE.x - 56) * sx, my + (STONE_BRIDGE.y - 34) * sy, 112 * sx, 68 * sy);
  ctx.strokeRect(mx + (STONE_BRIDGE.x - 56) * sx, my + (STONE_BRIDGE.y - 34) * sy, 112 * sx, 68 * sy);

  for (const d of DOCKS) {
    ctx.fillStyle = '#a86f38';
    ctx.fillRect(mx + (d.x - d.w * 0.5) * sx, my + (d.y - d.h * 0.5) * sy, d.w * sx, d.h * sy);
  }

  // Biome foliage & mountain textures (rich on Full Map, subtle dots on Minimap)
  if (detailed) {
    for (const [px, py, sc] of MAP_MOUNTAIN_PEAKS) {
      drawMapMountainIcon(ctx, mx + px * sx, my + py * sy, 16 * sc);
    }

    // Pine tree icons in Pinewood
    for (const pt of MAP_PINE_SPOTS) {
      const tx = mx + pt.x * sx;
      const ty = my + pt.y * sy;
      const r = 4.5 * pt.s;
      ctx.fillStyle = '#246a37';
      ctx.beginPath();
      ctx.moveTo(tx - r, ty + r * 0.6);
      ctx.lineTo(tx, ty - r * 1.4);
      ctx.lineTo(tx + r, ty + r * 0.6);
      ctx.closePath();
      ctx.fill();
    }

    // Sunflower dots in Sunflower Fields
    for (const sf of MAP_SUNFLOWER_SPOTS) {
      const fx = mx + sf.x * sx;
      const fy = my + sf.y * sy;
      ctx.fillStyle = '#ffd228';
      ctx.beginPath();
      ctx.arc(fx, fy, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#693d12';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Village house icons at Lantern Village
    for (const b of BUILDINGS) {
      const bx = mx + b.x * sx;
      const by = my + b.y * sy;
      if (b.kind === 'cottage') {
        ctx.fillStyle = b.wall;
        ctx.fillRect(bx - 5.5, by - 3, 11, 7.5);
        ctx.strokeStyle = '#5e442c';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx - 5.5, by - 3, 11, 7.5);
        ctx.fillStyle = b.roof;
        ctx.beginPath();
        ctx.moveTo(bx - 7.5, by - 3);
        ctx.lineTo(bx, by - 9.5);
        ctx.lineTo(bx + 7.5, by - 3);
        ctx.closePath();
        ctx.fill();
      } else if (b.kind === 'windmill') {
        ctx.fillStyle = b.wall;
        ctx.fillRect(bx - 5, by - 6, 10, 12);
        ctx.fillStyle = b.roof;
        ctx.beginPath();
        ctx.moveTo(bx - 6.5, by - 6);
        ctx.lineTo(bx, by - 13);
        ctx.lineTo(bx + 6.5, by - 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff5dc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx - 9, by - 13);
        ctx.lineTo(bx + 9, by + 3);
        ctx.moveTo(bx + 9, by - 13);
        ctx.lineTo(bx - 9, by + 3);
        ctx.stroke();
      } else if (b.kind === 'castle') {
        ctx.fillStyle = '#cfd6de';
        ctx.fillRect(bx - 13, by - 6, 26, 13);
        ctx.strokeStyle = '#4f5d6b';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx - 13, by - 6, 26, 13);
        // Side turrets
        for (const tx of [bx - 11, bx + 11]) {
          ctx.fillStyle = '#dce3eb';
          ctx.fillRect(tx - 4, by - 12, 8, 16);
          ctx.fillStyle = b.roof;
          ctx.beginPath();
          ctx.moveTo(tx - 5, by - 12);
          ctx.lineTo(tx, by - 20);
          ctx.lineTo(tx + 5, by - 12);
          ctx.closePath();
          ctx.fill();
        }
        // Central tower + flag
        ctx.fillStyle = b.roof;
        ctx.beginPath();
        ctx.moveTo(bx - 6, by - 10);
        ctx.lineTo(bx, by - 21);
        ctx.lineTo(bx + 6, by - 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e84838';
        ctx.fillRect(bx, by - 25, 6, 3.5);
      } else if (b.kind === 'lighthouse') {
        ctx.fillStyle = 'rgba(255, 232, 120, 0.5)';
        ctx.beginPath();
        ctx.arc(bx, by - 14, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8f4ea';
        ctx.fillRect(bx - 4, by - 13, 8, 17);
        ctx.fillStyle = '#e04838';
        ctx.fillRect(bx - 4, by - 9, 8, 4);
        ctx.fillRect(bx - 4, by - 1, 8, 4);
        ctx.beginPath();
        ctx.moveTo(bx - 5.5, by - 13);
        ctx.lineTo(bx, by - 20);
        ctx.lineTo(bx + 5.5, by - 13);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Tiny sailboat icon moored off Gull Harbor
    const sbx = mx + 2835 * sx;
    const sby = my + 1475 * sy;
    ctx.fillStyle = '#9c5b2b';
    ctx.beginPath();
    ctx.moveTo(sbx - 7, sby);
    ctx.lineTo(sbx + 7, sby);
    ctx.lineTo(sbx + 4, sby + 4);
    ctx.lineTo(sbx - 4, sby + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fffdf5';
    ctx.beginPath();
    ctx.moveTo(sbx, sby - 10);
    ctx.lineTo(sbx + 6, sby - 1);
    ctx.lineTo(sbx, sby - 1);
    ctx.closePath();
    ctx.fill();
  } else {
    // Minimap subtle biome dots for Pinewood, Sunflower, and Northern Peaks
    ctx.fillStyle = '#2d7d43';
    for (let i = 0; i < MAP_PINE_SPOTS.length; i += 3) {
      const pt = MAP_PINE_SPOTS[i];
      ctx.beginPath();
      ctx.arc(mx + pt.x * sx, my + pt.y * sy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd228';
    for (let i = 0; i < MAP_SUNFLOWER_SPOTS.length; i += 3) {
      const sf = MAP_SUNFLOWER_SPOTS[i];
      ctx.beginPath();
      ctx.arc(mx + sf.x * sx, my + sf.y * sy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#738294';
    for (let i = 0; i < MAP_MOUNTAIN_PEAKS.length; i += 2) {
      const [px, py] = MAP_MOUNTAIN_PEAKS[i];
      const tx = mx + px * sx;
      const ty = my + py * sy;
      ctx.beginPath();
      ctx.moveTo(tx - 4, ty);
      ctx.lineTo(tx, ty - 5.5);
      ctx.lineTo(tx + 4, ty);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

function renderMinimap(ctx, state, mx, my, mw, mh, timeSec) {
  ctx.save();
  ctx.fillStyle = '#f5e7c4';
  drawRoundedRect(ctx, mx - 5, my - 5, mw + 10, mh + 10, 14);
  ctx.fill();
  ctx.strokeStyle = '#8d5d28';
  ctx.lineWidth = 3;
  ctx.stroke();

  renderWorldTerrainMiniature(ctx, mx, my, mw, mh);

  const sx = mw / WORLD_WIDTH;
  const sy = mh / WORLD_HEIGHT;

  // Landmark dots
  for (const lm of LANDMARKS) {
    ctx.fillStyle = state.discovered.has(lm.id) ? '#ffffff' : '#d8c298';
    ctx.strokeStyle = '#5e3c1b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mx + lm.x * sx, my + lm.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Next beacon pulsing gold star
  if (state.nextBeacon) {
    const bx = mx + state.nextBeacon.x * sx;
    const by = my + state.nextBeacon.y * sy;
    const pulse = 5 + Math.sin(timeSec * 6) * 1.8;
    ctx.fillStyle = '#ffcb28';
    ctx.strokeStyle = '#783b05';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Player dot
  const px = mx + state.player.x * sx;
  const py = my + state.player.y * sy;
  ctx.fillStyle = '#e83e2b';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawStar(ctx, cx, cy, outerR, innerR, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI * 0.5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function renderFullWorldMap(ctx, state, timeSec) {
  const W = 1280;
  const H = 720;
  ctx.save();
  ctx.fillStyle = 'rgba(32, 24, 14, 0.58)';
  ctx.fillRect(0, 0, W, H);

  // Outer parchment sheet
  const sheetX = 88;
  const sheetY = 34;
  const sheetW = W - 176;
  const sheetH = H - 68;

  ctx.fillStyle = '#f6e7c2';
  drawRoundedRect(ctx, sheetX, sheetY, sheetW, sheetH, 20);
  ctx.fill();
  ctx.strokeStyle = '#8e5a24';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#d3a86a';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, sheetX + 10, sheetY + 10, sheetW - 20, sheetH - 20, 14);
  ctx.stroke();

  // Map Title
  ctx.font = '900 24px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#4a2a0b';
  ctx.textAlign = 'center';
  ctx.fillText('ATLAS OF EMBERVALE — The Lantern Road', W * 0.5, sheetY + 42);

  // Map canvas area (aspect-preserving 3600:2600 inside parchment)
  const mapH = 515;
  const mapW = Math.round(mapH * (WORLD_WIDTH / WORLD_HEIGHT)); // ~713 -> let's make wider:
  const mw = 740;
  const mh = Math.round(mw * (WORLD_HEIGHT / WORLD_WIDTH)); // 534
  const mx = sheetX + 42;
  const my = sheetY + 64;

  // Parchment-tinted terrain rendering with full cartographic icons
  renderWorldTerrainMiniature(ctx, mx, my, mw, mh, true);
  ctx.strokeStyle = '#7d5020';
  ctx.lineWidth = 3;
  ctx.strokeRect(mx, my, mw, mh);

  const sx = mw / WORLD_WIDTH;
  const sy = mh / WORLD_HEIGHT;

  // Golden dotted route line to next beacon
  if (state.nextBeacon) {
    const pts = buildGoldenRoute(state.player.x, state.player.y, state.nextBeacon.x, state.nextBeacon.y);
    ctx.lineCap = 'round';
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = '#7a4208';
    ctx.lineWidth = 6;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(mx + x * sx, my + y * sy) : ctx.lineTo(mx + x * sx, my + y * sy)));
    ctx.stroke();
    ctx.strokeStyle = '#ffe55c';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(mx + x * sx, my + y * sy) : ctx.lineTo(mx + x * sx, my + y * sy)));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Landmarks + readable big names
  ctx.textAlign = 'center';
  for (const lm of LANDMARKS) {
    const lx = mx + lm.x * sx;
    const ly = my + lm.y * sy;
    const disc = state.discovered.has(lm.id);
    const beaconLit = lm.beaconId && state.litBeacons.has(lm.beaconId);

    ctx.fillStyle = beaconLit ? '#ffcf38' : disc ? '#ffffff' : '#d8ccb4';
    ctx.strokeStyle = '#4f2c0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(lx, ly, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Label pill (clamped inside map frame, clear of icons)
    ctx.font = '800 15px system-ui, -apple-system, sans-serif';
    const tw = ctx.measureText(lm.name).width + 16;
    const offY =
      lm.id === 'lighthouse' || lm.id === 'village'
        ? 25
        : lm.id === 'castle' || lm.id === 'windmill'
          ? -28
          : -24;
    const pillCx = Math.max(mx + tw * 0.5 + 6, Math.min(mx + mw - tw * 0.5 - 6, lx));
    ctx.fillStyle = 'rgba(255, 250, 236, 0.96)';
    drawRoundedRect(ctx, pillCx - tw * 0.5, ly + offY - 11, tw, 22, 8);
    ctx.fill();
    ctx.strokeStyle = disc ? '#c97b18' : '#8c7252';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#3b240c';
    ctx.fillText(lm.name, pillCx, ly + offY + 5);
  }

  // Next beacon golden star
  if (state.nextBeacon) {
    const bx = mx + state.nextBeacon.x * sx;
    const by = my + state.nextBeacon.y * sy;
    ctx.fillStyle = '#ffd52e';
    ctx.strokeStyle = '#8e3800';
    ctx.lineWidth = 2.2;
    drawStar(ctx, bx, by, 14 + Math.sin(timeSec * 5) * 1.5, 6.5, 5);
    ctx.fill();
    ctx.stroke();
  }

  // Player directional arrow
  const px = mx + state.player.x * sx;
  const py = my + state.player.y * sy;
  ctx.save();
  ctx.translate(px, py);
  ctx.fillStyle = '#e63b2b';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(10, 9);
  ctx.lineTo(0, 4);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Right side Legend & Progress Panel inside parchment
  const rx = mx + mw + 28;
  const ry = my;
  const rw = sheetX + sheetW - rx - 32;
  ctx.fillStyle = 'rgba(255, 250, 236, 0.85)';
  drawRoundedRect(ctx, rx, ry, rw, mh, 14);
  ctx.fill();
  ctx.strokeStyle = '#b9894b';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#4a2a0b';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('JOURNAL', rx + 18, ry + 34);

  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Beacons Lit: ${state.litBeacons.size} / 5`, rx + 18, ry + 70);
  ctx.fillText(`Discovered: ${state.discovered.size} / ${LANDMARKS.length}`, rx + 18, ry + 98);
  ctx.fillText(`Sun Coins: ${state.collectedCoins.size} / ${COINS.length}`, rx + 18, ry + 126);

  ctx.font = '800 17px system-ui, -apple-system, sans-serif';
  ctx.fillText('LEGEND', rx + 18, ry + 174);

  // Legend rows
  const legendItems = [
    { label: 'You (Traveler)', color: '#e63b2b', shape: 'arrow' },
    { label: 'Next Beacon', color: '#ffd52e', shape: 'star' },
    { label: 'Lit / Discovered', color: '#ffffff', shape: 'dot' },
    { label: 'Undiscovered', color: '#d8ccb4', shape: 'dot' },
  ];
  legendItems.forEach((item, idx) => {
    const iy = ry + 208 + idx * 34;
    ctx.fillStyle = item.color;
    ctx.strokeStyle = '#5a3510';
    ctx.lineWidth = 2;
    if (item.shape === 'star') {
      drawStar(ctx, rx + 28, iy - 5, 9, 4.5, 5);
      ctx.fill();
      ctx.stroke();
    } else if (item.shape === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(rx + 28, iy - 13);
      ctx.lineTo(rx + 36, iy + 3);
      ctx.lineTo(rx + 20, iy + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(rx + 28, iy - 5, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#3b240c';
    ctx.font = '600 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(item.label, rx + 48, iy);
  });

  // Compass rose
  const crx = rx + rw * 0.5;
  const cry = ry + 402;
  ctx.strokeStyle = '#8e5a24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(crx, cry, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#6d3e14';
  ctx.font = '800 15px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', crx, cry - 32);
  ctx.fillText('S', crx, cry + 44);
  ctx.fillText('W', crx - 38, cry + 5);
  ctx.fillText('E', crx + 38, cry + 5);

  // Close Button
  const closeBtn = { id: 'close-map', x: rx + 18, y: ry + mh - 56, w: rw - 36, h: 40 };
  ctx.fillStyle = '#d97a16';
  drawRoundedRect(ctx, closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#6b3806';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('CLOSE MAP [M]', closeBtn.x + closeBtn.w * 0.5, closeBtn.y + 26);
  state.uiButtons.push(closeBtn);

  ctx.restore();
}

export function renderStartOverlay(ctx, state) {
  const W = 1280;
  const H = 720;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 248, 226, 0.22)';
  ctx.fillRect(0, 0, W, H);

  const cw = 660;
  const ch = 410;
  const cx = (W - cw) * 0.5;
  const cy = (H - ch) * 0.5;

  ctx.fillStyle = 'rgba(255, 250, 236, 0.94)';
  drawRoundedRect(ctx, cx, cy, cw, ch, 24);
  ctx.fill();
  ctx.strokeStyle = '#c47b27';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#b44816';
  ctx.font = '900 46px system-ui, -apple-system, sans-serif';
  ctx.fillText('EMBERVALE', W * 0.5, cy + 72);

  ctx.fillStyle = '#5c3712';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('The Lantern Road', W * 0.5, cy + 106);

  ctx.fillStyle = '#3d2914';
  ctx.font = '600 17px system-ui, -apple-system, sans-serif';
  ctx.fillText('Explore a sunlit open world, ride the horse cart & sailboat,', W * 0.5, cy + 148);
  ctx.fillText('and light all 5 Lantern Beacons across the kingdom!', W * 0.5, cy + 174);

  // Controls box
  ctx.fillStyle = 'rgba(235, 214, 168, 0.45)';
  drawRoundedRect(ctx, cx + 48, cy + 198, cw - 96, 114, 14);
  ctx.fill();
  ctx.fillStyle = '#3d2610';
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('WASD / Arrows — Walk   •   Shift — Sprint   •   Click — Waypoint', W * 0.5, cy + 232);
  ctx.fillText('E — Light Beacon / Ride Cart / Sail Boat / Talk', W * 0.5, cy + 262);
  ctx.fillText('M — Parchment World Map   •   N — Mute Audio', W * 0.5, cy + 292);

  const btn = { id: 'start', x: W * 0.5 - 175, y: cy + 334, w: 350, h: 52 };
  ctx.fillStyle = '#e06b1b';
  drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#7c3405';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Click or Press Enter to Explore', W * 0.5, btn.y + 33);
  state.uiButtons.push(btn);

  ctx.restore();
}

export function renderVictoryOverlay(ctx, state) {
  const W = 1280;
  const H = 720;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 232, 165, 0.35)';
  ctx.fillRect(0, 0, W, H);

  const cw = 590;
  const ch = 365;
  const cx = (W - cw) * 0.5;
  const cy = (H - ch) * 0.5;

  ctx.fillStyle = 'rgba(255, 250, 236, 0.96)';
  drawRoundedRect(ctx, cx, cy, cw, ch, 24);
  ctx.fill();
  ctx.strokeStyle = '#d97a16';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#c44b12';
  ctx.font = '900 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('EMBERVALE SHINES AGAIN!', W * 0.5, cy + 68);

  ctx.fillStyle = '#3d2610';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('All 5 Lantern Beacons blaze across the valley!', W * 0.5, cy + 104);

  ctx.fillStyle = 'rgba(238, 218, 174, 0.45)';
  drawRoundedRect(ctx, cx + 60, cy + 128, cw - 120, 140, 14);
  ctx.fill();

  ctx.fillStyle = '#3d2610';
  ctx.font = '800 19px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Time: ${formatTime(state.elapsedSec)}`, W * 0.5, cy + 164);
  ctx.fillText(`Sun Coins: ${state.collectedCoins.size} / ${COINS.length}`, W * 0.5, cy + 196);
  ctx.fillText(`Landmarks Discovered: ${state.discovered.size} / ${LANDMARKS.length}`, W * 0.5, cy + 228);
  ctx.fillStyle = '#b45309';
  ctx.fillText(`Total Score: ${state.score}`, W * 0.5, cy + 258);

  const btn = { id: 'restart', x: W * 0.5 - 140, y: cy + 288, w: 280, h: 52 };
  ctx.fillStyle = '#2d8a68';
  drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#144d38';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Play Again', W * 0.5, btn.y + 33);
  state.uiButtons.push(btn);

  ctx.restore();
}

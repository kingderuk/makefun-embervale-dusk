// Quest chain progression, Sun Coin collection, landmark discovery, villager interaction,
// crisp high-contrast HUD, minimap, full-screen parchment World Map, start & victory overlays.

import {
  BEACONS,
  BUILDINGS,
  COINS,
  DOCKS,
  LANDMARKS,
  ROAD_PATHS,
  SECRETS,
  SIDE_QUESTS,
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
import {
  advanceDialog,
  formatClock,
  getActiveSideQuestLine,
  getDayPhase,
  getNearbyExtraPrompt,
  getVillagerQuestMarker,
  openVillagerDialog,
  tryWorldInteract,
} from './systems.js';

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
  if (state.dialog) {
    return advanceDialog(state, sound);
  }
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

  // 2. Talk to nearby villager (opens dialog box + quest chain)
  for (const v of VILLAGERS) {
    if (Math.hypot(player.x - v.x, player.y - v.y) < 78) {
      openVillagerDialog(state, v, sound);
      return true;
    }
  }

  // 3. Secrets, Lost Lamb, Village Well, Berry Bushes
  if (tryWorldInteract(state, sound)) return true;

  // 4. Ride/dismount cart or sailboat
  return toggleVehicle(state, sound);
}

function getNearbyActionPrompt(state) {
  if (state.dialog) return null;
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
  const extra = getNearbyExtraPrompt(state);
  if (extra) return extra;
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

function drawSkyIcon(ctx, x, y, isNight, isRaining) {
  ctx.save();
  ctx.translate(x, y);
  if (isRaining) {
    // Cloud + rain drops
    ctx.fillStyle = '#7ea2c4';
    ctx.beginPath();
    ctx.arc(-4, 0, 5.5, 0, Math.PI * 2);
    ctx.arc(3, -1, 6.5, 0, Math.PI * 2);
    ctx.arc(8, 1, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3, 7);
    ctx.lineTo(-5, 11);
    ctx.moveTo(3, 7);
    ctx.lineTo(1, 11);
    ctx.stroke();
  } else if (isNight) {
    // Crescent moon
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 249, 234, 0.96)';
    ctx.beginPath();
    ctx.arc(3.5, -2, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Sun with rays
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8.5, Math.sin(a) * 8.5);
      ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function renderHud(ctx, state, cam, viewW, viewH, sound, timeSec) {
  const W = 1280;
  const H = 720;
  state.uiButtons = [];
  const dayPhase = getDayPhase(state.dayProgress || 0.4);
  const isRaining = state.weather && state.weather.intensity > 0.25;

  // 1. Top-Left Objective & Status Card
  ctx.save();
  ctx.fillStyle = 'rgba(255, 249, 234, 0.94)';
  drawRoundedRect(ctx, 18, 16, 392, 134, 14);
  ctx.fill();
  ctx.strokeStyle = '#b98133';
  ctx.lineWidth = 3;
  ctx.stroke();

  const litCount = state.litBeacons.size;
  ctx.font = '800 17px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#3d2610';
  ctx.textAlign = 'left';
  ctx.fillText(`Main: Light 5 Lantern Beacons  ${litCount}/5`, 34, 42);

  const next = state.nextBeacon;
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  if (next) {
    const meters = Math.max(1, Math.round(Math.hypot(next.x - state.player.x, next.y - state.player.y) * 0.4));
    const lm = LANDMARKS.find((l) => l.id === next.landmarkId);
    ctx.fillStyle = '#9a530f';
    ctx.fillText(`Next: ${lm ? lm.name : next.name} (${meters}m)`, 34, 65);
  } else {
    ctx.fillStyle = '#247a3e';
    ctx.fillText('All beacons shining bright!', 34, 65);
  }

  // Active Side Quest line
  ctx.fillStyle = '#245d54';
  ctx.font = '700 13.5px system-ui, -apple-system, sans-serif';
  ctx.fillText(getActiveSideQuestLine(state), 34, 87, 362);

  // Hearts + Stamina bar
  for (let i = 0; i < state.player.maxHealth; i++) {
    drawHeart(ctx, 42 + i * 22, 120, i < state.player.health);
  }
  ctx.fillStyle = '#5c4630';
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  ctx.fillText('RUN', 188, 124);
  ctx.fillStyle = 'rgba(70, 50, 30, 0.2)';
  drawRoundedRect(ctx, 224, 111, 166, 15, 7);
  ctx.fill();
  ctx.fillStyle = '#34b89a';
  drawRoundedRect(ctx, 224, 111, Math.max(6, (state.player.stamina / 100) * 166), 15, 7);
  ctx.fill();

  // 2. Top-Right Clock, Weather, Collectibles & Action Buttons
  ctx.fillStyle = 'rgba(255, 249, 234, 0.94)';
  drawRoundedRect(ctx, W - 408, 16, 390, 90, 14);
  ctx.fill();
  ctx.strokeStyle = '#b98133';
  ctx.lineWidth = 3;
  ctx.stroke();

  drawSkyIcon(ctx, W - 384, 38, dayPhase.isNight, isRaining);
  ctx.font = '800 14.5px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#5c3712';
  ctx.fillText(`${formatClock(state.dayProgress || 0.4)} ${dayPhase.phaseName}`, W - 364, 43);

  ctx.fillStyle = '#3d2610';
  ctx.fillText(`Coins ${state.collectedCoins.size}/${COINS.length}`, W - 245, 43);
  ctx.fillText(`POIs ${state.discovered.size}/${LANDMARKS.length}`, W - 142, 43);

  // MAP [M], QUESTS [J], SOUND [N] buttons
  const mapBtn = { id: 'map', x: W - 392, y: 60, w: 112, h: 33 };
  ctx.fillStyle = '#e59a28';
  drawRoundedRect(ctx, mapBtn.x, mapBtn.y, mapBtn.w, mapBtn.h, 9);
  ctx.fill();
  ctx.strokeStyle = '#7c480b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fffdf7';
  ctx.textAlign = 'center';
  ctx.font = '800 13.5px system-ui, -apple-system, sans-serif';
  ctx.fillText('MAP [M]', mapBtn.x + mapBtn.w * 0.5, mapBtn.y + 21);
  state.uiButtons.push(mapBtn);

  const questBtn = { id: 'journal', x: W - 271, y: 60, w: 122, h: 33 };
  ctx.fillStyle = '#5279a8';
  drawRoundedRect(ctx, questBtn.x, questBtn.y, questBtn.w, questBtn.h, 9);
  ctx.fill();
  ctx.strokeStyle = '#253d5c';
  ctx.stroke();
  ctx.fillStyle = '#fffdf7';
  ctx.fillText('QUESTS [J]', questBtn.x + questBtn.w * 0.5, questBtn.y + 21);
  state.uiButtons.push(questBtn);

  const muteBtn = { id: 'mute', x: W - 140, y: 60, w: 108, h: 33 };
  ctx.fillStyle = sound.muted ? '#887b6b' : '#3a8b78';
  drawRoundedRect(ctx, muteBtn.x, muteBtn.y, muteBtn.w, muteBtn.h, 9);
  ctx.fill();
  ctx.strokeStyle = '#2d3a34';
  ctx.stroke();
  ctx.fillStyle = '#fffdf7';
  ctx.fillText(sound.muted ? 'MUTED [N]' : 'SOUND [N]', muteBtn.x + muteBtn.w * 0.5, muteBtn.y + 21);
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

  // 5. Bottom-Left Action Prompt, Road Bonus & Fading Controls Hint
  let bottomY = H - 20;
  ctx.textAlign = 'left';
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  const hintAlpha = state.dialog ? 0 : state.elapsedSec <= 16 ? 1 : Math.max(0, 1 - (state.elapsedSec - 16) / 6);
  if (hintAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = hintAlpha;
    const controlsText = 'WASD Move • Shift Sprint • Space/F Swing • E Interact • T Time • R Rain • J Quests • M Map';
    const cw = ctx.measureText(controlsText).width + 26;
    ctx.fillStyle = 'rgba(255, 249, 234, 0.9)';
    drawRoundedRect(ctx, 18, bottomY - 34, cw, 34, 10);
    ctx.fill();
    ctx.strokeStyle = '#b98133';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#3d2610';
    ctx.fillText(controlsText, 31, bottomY - 12);
    ctx.restore();
    bottomY -= 44;
  }

  if (state.player.onRoad && !state.dialog) {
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

  // 7. NPC Dialog Box (if open)
  if (state.dialog) {
    renderDialogBox(ctx, state);
  }
  ctx.restore();
}

function wrapTextLines(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function renderDialogBox(ctx, state) {
  const d = state.dialog;
  const W = 1280;
  const bx = 220;
  const by = 526;
  const bw = 790;
  const bh = 166;

  ctx.save();
  ctx.fillStyle = 'rgba(255, 249, 232, 0.97)';
  drawRoundedRect(ctx, bx, by, bw, bh, 18);
  ctx.fill();
  ctx.strokeStyle = '#b97828';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Left portrait card
  const px = bx + 20;
  const py = by + 20;
  const ps = 126;
  ctx.fillStyle = '#ecd7ac';
  drawRoundedRect(ctx, px, py, ps, ps, 14);
  ctx.fill();
  ctx.strokeStyle = '#9c682b';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Villager portrait illustration
  ctx.save();
  ctx.translate(px + ps * 0.5, py + ps * 0.72);
  ctx.fillStyle = d.coatColor;
  drawRoundedRect(ctx, -28, -20, 56, 46, 12);
  ctx.fill();
  ctx.strokeStyle = '#2d2318';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffe0bd';
  ctx.beginPath();
  ctx.arc(0, -34, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2d1e14';
  ctx.beginPath();
  ctx.arc(-6, -35, 2.5, 0, Math.PI * 2);
  ctx.arc(6, -35, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.hatColor;
  ctx.beginPath();
  ctx.ellipse(0, -49, 29, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-15, -65, 30, 17);
  ctx.restore();

  // Nameplate & Role
  const tx = px + ps + 22;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8b3e0d';
  ctx.font = '900 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(d.name, tx, by + 40);
  const nameW = ctx.measureText(d.name).width;
  ctx.fillStyle = '#735739';
  ctx.font = '700 13.5px system-ui, -apple-system, sans-serif';
  ctx.fillText(d.role || 'Villager', tx + nameW + 14, by + 40);

  // Typewriter wrapped text
  const full = d.pages[d.pageIndex] || '';
  const visible = full.slice(0, Math.floor(d.shownChars));
  ctx.font = '600 16.5px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#332211';
  const lines = wrapTextLines(ctx, visible, bw - ps - 68);
  lines.slice(0, 4).forEach((ln, idx) => {
    ctx.fillText(ln, tx, by + 72 + idx * 24);
  });

  // Page & advance hint
  ctx.font = '800 13.5px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#b45309';
  ctx.textAlign = 'right';
  const isLast = d.pageIndex >= d.pages.length - 1;
  ctx.fillText(
    `(${d.pageIndex + 1}/${d.pages.length})  Press [E] or Click to ${isLast ? 'Close' : 'Continue'}`,
    bx + bw - 22,
    by + bh - 18,
  );
  ctx.restore();

  state.uiButtons.push({ id: 'dialog-next', x: bx, y: by, w: bw, h: bh });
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

    // New POI icons on Parchment Map: Standing Stones, Silverveil Falls, Watchtower, Crystal Grotto
    const stx = mx + 290 * sx;
    const sty = my + 1520 * sy;
    ctx.fillStyle = '#6c7a82';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.fillRect(stx + Math.cos(a) * 8 - 1.5, sty + Math.sin(a) * 5 - 4, 3, 6);
    }

    const wfx = mx + 1460 * sx;
    const wfy = my + 880 * sy;
    ctx.fillStyle = '#9be8ff';
    ctx.fillRect(wfx - 5, wfy - 9, 10, 12);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(wfx, wfy + 4, 7, Math.PI, 0);
    ctx.stroke();

    const wtx = mx + 1740 * sx;
    const wty = my + 945 * sy;
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(wtx - 4, wty - 10, 8, 12);
    ctx.fillStyle = '#e06d2b';
    ctx.fillRect(wtx + 2, wty - 13, 5, 3);

    const grx = mx + 780 * sx;
    const gry = my + 825 * sy;
    ctx.fillStyle = '#2c3446';
    ctx.beginPath();
    ctx.arc(grx, gry, 7, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#7befff';
    ctx.fillRect(grx - 7, gry - 4, 3, 5);
    ctx.fillStyle = '#c48aff';
    ctx.fillRect(grx + 4, gry - 4, 3, 5);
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

  // Wolf danger dots on minimap
  for (const w of state.wolves || []) {
    if (w.state === 'flee') continue;
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(mx + w.x * sx, my + w.y * sy, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Villager quest markers (! / ?) on minimap
  for (const v of VILLAGERS) {
    const qm = getVillagerQuestMarker(state, v.id);
    if (!qm) continue;
    const vx = mx + v.x * sx;
    const vy = my + v.y * sy;
    ctx.fillStyle = qm === '?' ? '#16a34a' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(vx, vy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(qm, vx, vy + 0.5);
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

  // Wolf danger markers & Villager quest markers on Parchment Map
  for (const w of state.wolves || []) {
    if (w.state === 'flee') continue;
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(mx + w.x * sx, my + w.y * sy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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
    ctx.font = '800 13.5px system-ui, -apple-system, sans-serif';
    const tw = ctx.measureText(lm.name).width + 14;
    const offY =
      lm.id === 'lighthouse' || lm.id === 'village' || lm.id === 'watchtower'
        ? 24
        : lm.id === 'castle' || lm.id === 'windmill' || lm.id === 'grotto'
          ? -25
          : -22;
    const pillCx = Math.max(mx + tw * 0.5 + 6, Math.min(mx + mw - tw * 0.5 - 6, lx));
    ctx.fillStyle = 'rgba(255, 250, 236, 0.96)';
    drawRoundedRect(ctx, pillCx - tw * 0.5, ly + offY - 10, tw, 20, 7);
    ctx.fill();
    ctx.strokeStyle = disc ? '#c97b18' : '#8c7252';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#3b240c';
    ctx.fillText(lm.name, pillCx, ly + offY + 4.5);
  }

  // Villager ! / ? quest badges
  for (const v of VILLAGERS) {
    const qm = getVillagerQuestMarker(state, v.id);
    if (!qm) continue;
    const vx = mx + v.x * sx;
    const vy = my + v.y * sy - 14;
    ctx.fillStyle = qm === '?' ? '#16a34a' : '#f59e0b';
    ctx.strokeStyle = '#3b2208';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(vx, vy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px system-ui, -apple-system, sans-serif';
    ctx.fillText(qm, vx, vy + 4);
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
  ctx.fillText('ATLAS STATS', rx + 18, ry + 32);

  const sideDone = SIDE_QUESTS.filter((sq) => state.quests && state.quests[sq.id] === 'done').length;
  ctx.font = '700 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Beacons Lit: ${state.litBeacons.size} / 5`, rx + 18, ry + 64);
  ctx.fillText(`Side Quests: ${sideDone} / ${SIDE_QUESTS.length}`, rx + 18, ry + 89);
  ctx.fillText(`Landmarks: ${state.discovered.size} / ${LANDMARKS.length}`, rx + 18, ry + 114);
  ctx.fillText(`Sun Coins: ${state.collectedCoins.size} / ${COINS.length}`, rx + 18, ry + 139);
  ctx.fillText(`Secrets: ${(state.foundSecrets && state.foundSecrets.size) || 0} / ${SECRETS.length}`, rx + 18, ry + 164);

  ctx.font = '800 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('LEGEND', rx + 18, ry + 202);

  // Legend rows
  const legendItems = [
    { label: 'You (Traveler)', color: '#e63b2b', shape: 'arrow' },
    { label: 'Next Beacon', color: '#ffd52e', shape: 'star' },
    { label: 'Quest (! / ?)', color: '#f59e0b', shape: 'dot' },
    { label: 'Wolf Territory', color: '#dc2626', shape: 'dot' },
    { label: 'Discovered POI', color: '#ffffff', shape: 'dot' },
  ];
  legendItems.forEach((item, idx) => {
    const iy = ry + 232 + idx * 29;
    ctx.fillStyle = item.color;
    ctx.strokeStyle = '#5a3510';
    ctx.lineWidth = 2;
    if (item.shape === 'star') {
      drawStar(ctx, rx + 28, iy - 5, 8.5, 4.2, 5);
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
      ctx.arc(rx + 28, iy - 5, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#3b240c';
    ctx.font = '600 14.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(item.label, rx + 46, iy);
  });

  // Compass rose
  const crx = rx + rw * 0.5;
  const cry = ry + 420;
  ctx.strokeStyle = '#8e5a24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(crx, cry, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#6d3e14';
  ctx.font = '800 14px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', crx, cry - 28);
  ctx.fillText('S', crx, cry + 38);
  ctx.fillText('W', crx - 34, cry + 5);
  ctx.fillText('E', crx + 34, cry + 5);

  // Close Button
  const closeBtn = { id: 'close-map', x: rx + 18, y: ry + mh - 52, w: rw - 36, h: 38 };
  ctx.fillStyle = '#d97a16';
  drawRoundedRect(ctx, closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#6b3806';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('CLOSE MAP [M]', closeBtn.x + closeBtn.w * 0.5, closeBtn.y + 24);
  state.uiButtons.push(closeBtn);

  ctx.restore();
}

export function renderQuestJournal(ctx, state) {
  const W = 1280;
  const H = 720;
  state.uiButtons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(26, 20, 14, 0.62)';
  ctx.fillRect(0, 0, W, H);

  const jx = 180;
  const jy = 56;
  const jw = W - 360;
  const jh = H - 112;

  ctx.fillStyle = '#f8ebd0';
  drawRoundedRect(ctx, jx, jy, jw, jh, 20);
  ctx.fill();
  ctx.strokeStyle = '#8e5a24';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#4a2a0b';
  ctx.font = '900 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('ADVENTURER\'S QUEST JOURNAL', W * 0.5, jy + 46);

  // Main Quest Box
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 252, 240, 0.9)';
  drawRoundedRect(ctx, jx + 32, jy + 68, jw - 64, 96, 14);
  ctx.fill();
  ctx.strokeStyle = '#d48217';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#b44816';
  ctx.font = '900 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`MAIN QUEST: The Lantern Road (${state.litBeacons.size}/5 Beacons)`, jx + 50, jy + 98);
  ctx.fillStyle = '#3d2610';
  ctx.font = '600 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('Follow the golden route dots and light all 5 valley beacons with [E].', jx + 50, jy + 122);
  let bx = jx + 50;
  for (const bc of BEACONS) {
    const lit = state.litBeacons.has(bc.id);
    ctx.fillStyle = lit ? '#27ae60' : '#d8c5a0';
    drawRoundedRect(ctx, bx, jy + 132, 152, 22, 6);
    ctx.fill();
    ctx.fillStyle = lit ? '#ffffff' : '#4a351e';
    ctx.font = '700 12.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${lit ? '✓ ' : ''}${bc.name.replace(' Beacon', '')}`, bx + 10, jy + 147);
    bx += 162;
  }

  // Side Quests
  ctx.fillStyle = '#4a2a0b';
  ctx.font = '900 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('SIDE QUESTS', jx + 34, jy + 194);

  SIDE_QUESTS.forEach((sq, i) => {
    const qy = jy + 208 + i * 94;
    const status = (state.quests && state.quests[sq.id]) || 'not_started';
    ctx.fillStyle = 'rgba(255, 252, 240, 0.9)';
    drawRoundedRect(ctx, jx + 32, qy, jw - 64, 82, 12);
    ctx.fill();
    ctx.strokeStyle = status === 'done' ? '#27ae60' : status === 'active' ? '#e59a28' : '#b89f78';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#3d2610';
    ctx.font = '800 16.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(sq.title, jx + 50, qy + 27);

    const badgeText = status === 'done' ? 'COMPLETED' : status === 'active' ? 'IN PROGRESS' : 'AVAILABLE';
    const badgeCol = status === 'done' ? '#27ae60' : status === 'active' ? '#d97a16' : '#7b6850';
    ctx.fillStyle = badgeCol;
    drawRoundedRect(ctx, jx + jw - 178, qy + 12, 128, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(badgeText, jx + jw - 114, qy + 28);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#4f3820';
    ctx.font = '600 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(sq.desc, jx + 50, qy + 50);

    let prog = `Reward: ${sq.rewardText}`;
    if (sq.id === 'sunpetals' && status === 'active') {
      prog = `Progress: ${Math.min(5, state.collectedSunpetals.size)}/5 Sunpetals   •   ${prog}`;
    } else if (sq.id === 'wolves_lamb' && status === 'active') {
      const lambTxt = state.lostSheep.returned ? 'Returned' : state.lostSheep.following ? 'Following' : 'Missing';
      prog = `Wolves: ${Math.min(3, state.wolvesDriven)}/3 • Lamb: ${lambTxt}   •   ${prog}`;
    }
    ctx.fillStyle = '#8b4e14';
    ctx.font = '700 13.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(prog, jx + 50, qy + 70);
  });

  // Bottom Stats & Close Button
  const secFound = (state.foundSecrets && state.foundSecrets.size) || 0;
  ctx.fillStyle = '#4a2a0b';
  ctx.font = '800 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `Landmarks: ${state.discovered.size}/${LANDMARKS.length}   •   Sun Coins: ${state.collectedCoins.size}/${COINS.length}   •   Secrets: ${secFound}/${SECRETS.length}`,
    jx + 34,
    jy + jh - 32,
  );

  const closeBtn = { id: 'close-journal', x: jx + jw - 200, y: jy + jh - 56, w: 168, h: 38 };
  ctx.fillStyle = '#d97a16';
  drawRoundedRect(ctx, closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#6b3806';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '800 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('CLOSE [J]', closeBtn.x + closeBtn.w * 0.5, closeBtn.y + 24);
  state.uiButtons.push(closeBtn);
  ctx.restore();
}

export function renderStartOverlay(ctx, state) {
  const W = 1280;
  const H = 720;
  state.uiButtons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(22, 18, 36, 0.24)';
  ctx.fillRect(0, 0, W, H);

  const cw = 720;
  const ch = 436;
  const cx = (W - cw) * 0.5;
  const cy = (H - ch) * 0.5;

  ctx.fillStyle = 'rgba(255, 249, 234, 0.93)';
  drawRoundedRect(ctx, cx, cy, cw, ch, 24);
  ctx.fill();
  ctx.strokeStyle = '#d48224';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#b44816';
  ctx.font = '900 48px system-ui, -apple-system, sans-serif';
  ctx.fillText('EMBERVALE', W * 0.5, cy + 68);

  ctx.fillStyle = '#5c3712';
  ctx.font = '800 21px system-ui, -apple-system, sans-serif';
  ctx.fillText('The Lantern Road — Expanded Dusk Edition', W * 0.5, cy + 102);

  // Feature highlights pill
  ctx.fillStyle = 'rgba(228, 179, 99, 0.24)';
  drawRoundedRect(ctx, cx + 40, cy + 120, cw - 80, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#6b3609';
  ctx.font = '800 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('Day-Night Cycle • Passing Rain • 3 Side Quests • Wolves & Wildlife', W * 0.5, cy + 144);
  ctx.fillStyle = '#4a351e';
  ctx.font = '700 14.5px system-ui, -apple-system, sans-serif';
  ctx.fillText('12 Landmarks • 4 Hidden Secrets • Horse Cart & Sailboat • Lantern Combat', W * 0.5, cy + 166);

  // Controls box
  ctx.fillStyle = 'rgba(235, 214, 168, 0.45)';
  drawRoundedRect(ctx, cx + 40, cy + 190, cw - 80, 142, 14);
  ctx.fill();
  ctx.fillStyle = '#3d2610';
  ctx.font = '700 15.5px system-ui, -apple-system, sans-serif';
  ctx.fillText('WASD / Arrows — Walk   •   Shift — Sprint   •   Click — Waypoint', W * 0.5, cy + 222);
  ctx.fillText('Space / F — Swing Lantern Staff   •   E — Light / Talk / Ride / Sail / Heal', W * 0.5, cy + 252);
  ctx.fillText('J / Tab — Quest Journal   •   M — Parchment Map', W * 0.5, cy + 282);
  ctx.fillText('T — Advance Time of Day   •   R — Toggle Rain   •   N — Mute Audio', W * 0.5, cy + 312);

  const btn = { id: 'start', x: W * 0.5 - 180, y: cy + 354, w: 360, h: 54 };
  ctx.fillStyle = '#e06b1b';
  drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#7c3405';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Click or Press Enter to Explore', W * 0.5, btn.y + 34);
  state.uiButtons.push(btn);

  ctx.restore();
}

export function renderVictoryOverlay(ctx, state) {
  const W = 1280;
  const H = 720;
  state.uiButtons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(255, 232, 165, 0.35)';
  ctx.fillRect(0, 0, W, H);

  const cw = 640;
  const ch = 415;
  const cx = (W - cw) * 0.5;
  const cy = (H - ch) * 0.5;

  ctx.fillStyle = 'rgba(255, 250, 236, 0.96)';
  drawRoundedRect(ctx, cx, cy, cw, ch, 24);
  ctx.fill();
  ctx.strokeStyle = '#d97a16';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  const sideDone = SIDE_QUESTS.filter((sq) => state.quests && state.quests[sq.id] === 'done').length;
  const secFound = (state.foundSecrets && state.foundSecrets.size) || 0;
  const totalItems = BEACONS.length + SIDE_QUESTS.length + COINS.length + LANDMARKS.length + SECRETS.length;
  const gotItems = state.litBeacons.size + sideDone + state.collectedCoins.size + state.discovered.size + secFound;
  const pct = Math.min(100, Math.round((gotItems / totalItems) * 100));

  ctx.textAlign = 'center';
  ctx.fillStyle = '#c44b12';
  ctx.font = '900 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('EMBERVALE SHINES AGAIN!', W * 0.5, cy + 62);

  ctx.fillStyle = '#3d2610';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`All 5 Lantern Beacons lit!  •  Completion: ${pct}%`, W * 0.5, cy + 96);

  ctx.fillStyle = 'rgba(238, 218, 174, 0.45)';
  drawRoundedRect(ctx, cx + 52, cy + 116, cw - 104, 198, 14);
  ctx.fill();

  ctx.fillStyle = '#3d2610';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Time: ${formatTime(state.elapsedSec)}`, W * 0.5, cy + 148);
  ctx.fillText(`Side Quests Completed: ${sideDone} / ${SIDE_QUESTS.length}`, W * 0.5, cy + 178);
  ctx.fillText(`Sun Coins: ${state.collectedCoins.size} / ${COINS.length}`, W * 0.5, cy + 208);
  ctx.fillText(`Landmarks Discovered: ${state.discovered.size} / ${LANDMARKS.length}`, W * 0.5, cy + 238);
  ctx.fillText(`Secrets Uncovered: ${secFound} / ${SECRETS.length}`, W * 0.5, cy + 268);
  ctx.fillStyle = '#b45309';
  ctx.fillText(`Total Score: ${state.score}`, W * 0.5, cy + 298);

  const contBtn = { id: 'continue', x: W * 0.5 - 255, y: cy + 334, w: 245, h: 52 };
  ctx.fillStyle = '#e06b1b';
  drawRoundedRect(ctx, contBtn.x, contBtn.y, contBtn.w, contBtn.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#7c3405';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('Continue Free-Roam', contBtn.x + contBtn.w * 0.5, contBtn.y + 33);
  state.uiButtons.push(contBtn);

  const btn = { id: 'restart', x: W * 0.5 + 15, y: cy + 334, w: 240, h: 52 };
  ctx.fillStyle = '#2d8a68';
  drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#144d38';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Play Again', btn.x + btn.w * 0.5, btn.y + 33);
  state.uiButtons.push(btn);

  ctx.restore();
}

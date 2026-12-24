// Boot, game loop, deterministic shot presets, camera tracking, and keyboard/pointer input.

import { SoundEngine } from './audio.js';
import {
  BEACONS,
  COINS,
  LANDMARKS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  buildGoldenRoute,
  createBirds,
  createClouds,
  isWalkableLand,
} from './world-data.js';
import {
  collectWorldRenderables,
  renderAtmosphereOverlay,
  renderCloudsAndBirds,
  renderGoldenRoute,
  renderRoadsAndBridges,
  renderTerrainAndWater,
  renderTopLabels,
} from './render-world.js';
import {
  collectActorRenderables,
  drawHazards,
  drawWaypointAndParticles,
} from './render-actors.js';
import { spawnParticles, updatePlayerAndVehicles } from './player-and-vehicles.js';
import {
  getNextBeacon,
  handleInteract,
  renderFullWorldMap,
  renderHud,
  renderStartOverlay,
  renderVictoryOverlay,
  updateQuestsAndPickups,
} from './quests-and-hud.js';

const LOGICAL_W = 1280;
const LOGICAL_H = 720;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const sound = new SoundEngine();

const input = {
  up: false,
  down: false,
  left: false,
  right: false,
  sprint: false,
};

function createInitialState(shotMode) {
  const state = {
    started: false,
    won: false,
    mapOpen: false,
    frozen: false,
    warmSunset: false,
    showTitleBanner: false,
    elapsedSec: 0,
    timeSec: 1.5,
    score: 0,
    litBeacons: new Set(),
    collectedCoins: new Set(),
    discovered: new Set(['village']),
    nextBeacon: BEACONS[0],
    activeVillagerId: null,
    talkTimer: 0,
    bannerText: '',
    bannerTimer: 0,
    setBanner(text, duration = 2.4) {
      this.bannerText = text;
      this.bannerTimer = duration;
      if (statusEl) statusEl.textContent = text;
    },
    player: {
      x: 880,
      y: 1525,
      facingX: 1,
      walkCycle: 0,
      isMoving: false,
      mode: 'walk',
      stamina: 100,
      health: 5,
      maxHealth: 5,
      hurtTimer: 0,
      onRoad: true,
      waypoint: null,
    },
    cart: {
      x: 795,
      y: 1505,
      angle: 0,
      wheelPhase: 0,
      speed: 0,
    },
    boat: {
      x: 2845,
      y: 1485,
      angle: 0.2,
      speed: 0,
    },
    camera: {
      x: 920,
      y: 1430,
      zoom: 0.9,
    },
    clouds: createClouds(),
    birds: createBirds(),
    particles: [],
    uiButtons: [],
  };

  if (shotMode === 'cover') {
    state.started = true;
    state.frozen = true;
    state.showTitleBanner = true;
    state.timeSec = 2.4;
    state.elapsedSec = 42;
    state.litBeacons = new Set(['windmill']);
    state.discovered = new Set(['village', 'windmill']);
    state.collectedCoins = new Set([1, 2, 3]);
    state.score = 450;
    state.nextBeacon = BEACONS[1];
    state.player.x = 890;
    state.player.y = 1500;
    state.cart.x = 785;
    state.cart.y = 1508;
    state.camera.x = 925;
    state.camera.y = 1218;
    state.camera.zoom = 0.80;
  } else if (shotMode === 'map') {
    state.started = true;
    state.mapOpen = true;
    state.frozen = true;
    state.timeSec = 2.8;
    state.elapsedSec = 78;
    state.litBeacons = new Set(['windmill', 'castle']);
    state.discovered = new Set(['village', 'windmill', 'castle']);
    state.collectedCoins = new Set([1, 2, 3, 4]);
    state.score = 900;
    state.nextBeacon = BEACONS[2];
    state.player.x = 1420;
    state.player.y = 1480;
    state.camera.x = 1420;
    state.camera.y = 1480;
  } else if (shotMode === 'ride') {
    state.started = true;
    state.frozen = true;
    state.timeSec = 3.1;
    state.elapsedSec = 135;
    state.litBeacons = new Set(['windmill', 'castle', 'pinewood']);
    state.discovered = new Set(['village', 'windmill', 'castle', 'pinewood', 'sunflower']);
    state.collectedCoins = new Set([1, 2, 3, 4, 5, 6, 7]);
    state.score = 1600;
    state.nextBeacon = BEACONS[3];
    state.player.mode = 'cart';
    state.cart.x = 2360;
    state.cart.y = 1800;
    state.cart.angle = 0.04;
    state.cart.speed = 415;
    state.cart.wheelPhase = 1.1;
    state.player.x = state.cart.x;
    state.player.y = state.cart.y;
    state.player.onRoad = true;
    state.camera.x = 2585;
    state.camera.y = 1785;
    state.camera.zoom = 0.9;
    // Deterministic dust puffs behind the galloping cart
    const dustOffsets = [
      [-42, 6, 11], [-58, 2, 13], [-76, 8, 15], [-95, 0, 12], [-115, 7, 10],
    ];
    for (const [dx, dy, sz] of dustOffsets) {
      state.particles.push({
        x: state.cart.x + dx,
        y: state.cart.y + dy,
        vx: -25,
        vy: -5,
        life: 0.45,
        maxLife: 0.6,
        size: sz,
        color: '#f2dfb0',
        kind: 'dust',
      });
    }
  } else if (shotMode === 'beacon') {
    state.started = true;
    state.frozen = true;
    state.warmSunset = true;
    state.timeSec = 4.2;
    state.elapsedSec = 194;
    state.litBeacons = new Set(['windmill', 'castle', 'pinewood', 'lighthouse']);
    state.discovered = new Set(['village', 'windmill', 'castle', 'pinewood', 'sunflower', 'harbor', 'lighthouse']);
    state.collectedCoins = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 11]);
    state.score = 2250;
    state.nextBeacon = BEACONS[4];
    state.player.mode = 'walk';
    state.player.x = 2975;
    state.player.y = 1835;
    state.player.facingX = 1;
    state.cart.x = 2860;
    state.cart.y = 1815;
    state.camera.x = 2910;
    state.camera.y = 1655;
    state.camera.zoom = 0.9;
    state.bannerText = 'BEACON LIT! 4/5';
    state.bannerTimer = 3.0;
    // Deterministic celebratory spark burst around Lighthouse Beacon
    const bx = 3030;
    const by = 1783;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const dist = 18 + (i % 4) * 18;
      state.particles.push({
        x: bx + Math.cos(a) * dist,
        y: by + Math.sin(a) * dist - (i % 3) * 10,
        vx: 0,
        vy: 0,
        life: 0.85,
        maxLife: 1.0,
        size: 4 + (i % 3) * 1.8,
        color: i % 2 === 0 ? '#ffe45e' : '#ff8c2b',
        kind: 'spark',
      });
    }
  }

  return state;
}

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
let state = createInitialState(shotMode);

function resetGame() {
  state = createInitialState(null);
  state.started = true;
  state.setBanner('Follow the Golden Route to Windmill Hill!', 3.2);
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(LOGICAL_W * dpr);
  canvas.height = Math.round(LOGICAL_H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function canvasCoordsFromEvent(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * LOGICAL_W,
    y: ((ev.clientY - rect.top) / rect.height) * LOGICAL_H,
  };
}

function startExploration() {
  if (state.started) return;
  sound.unlock();
  state.started = true;
  state.setBanner('Light all 5 Lantern Beacons across Embervale!', 3.4);
  sound.playDiscover();
}

window.addEventListener('keydown', (ev) => {
  sound.unlock();
  const k = ev.key.toLowerCase();
  if (k === 'w' || k === 'arrowup') input.up = true;
  else if (k === 's' || k === 'arrowdown') input.down = true;
  else if (k === 'a' || k === 'arrowleft') input.left = true;
  else if (k === 'd' || k === 'arrowright') input.right = true;
  else if (k === 'shift') input.sprint = true;
  else if (k === 'enter' || k === ' ') {
    if (!state.started) {
      ev.preventDefault();
      startExploration();
    } else if (state.won) {
      ev.preventDefault();
      resetGame();
    }
  } else if (k === 'e') {
    if (state.started && !state.mapOpen && !state.won) {
      handleInteract(state, sound);
    }
  } else if (k === 'm') {
    if (state.started && !state.won) {
      state.mapOpen = !state.mapOpen;
    }
  } else if (k === 'escape') {
    if (state.mapOpen) state.mapOpen = false;
  } else if (k === 'n') {
    const muted = sound.toggleMute();
    state.setBanner(muted ? 'Audio Muted' : 'Audio Enabled', 1.4);
  }
});

window.addEventListener('keyup', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'w' || k === 'arrowup') input.up = false;
  else if (k === 's' || k === 'arrowdown') input.down = false;
  else if (k === 'a' || k === 'arrowleft') input.left = false;
  else if (k === 'd' || k === 'arrowright') input.right = false;
  else if (k === 'shift') input.sprint = false;
});

canvas.addEventListener('pointerdown', (ev) => {
  sound.unlock();
  const pt = canvasCoordsFromEvent(ev);

  // Check HUD / overlay buttons first
  for (const btn of state.uiButtons) {
    if (pt.x >= btn.x && pt.x <= btn.x + btn.w && pt.y >= btn.y && pt.y <= btn.y + btn.h) {
      if (btn.id === 'start') {
        startExploration();
      } else if (btn.id === 'restart') {
        resetGame();
      } else if (btn.id === 'map') {
        state.mapOpen = !state.mapOpen;
      } else if (btn.id === 'close-map') {
        state.mapOpen = false;
      } else if (btn.id === 'mute') {
        const muted = sound.toggleMute();
        state.setBanner(muted ? 'Audio Muted' : 'Audio Enabled', 1.4);
      }
      return;
    }
  }

  if (!state.started) {
    startExploration();
    return;
  }
  if (state.mapOpen || state.won || state.frozen) return;

  // Click-to-move waypoint in world coordinates
  const zoom = state.camera.zoom;
  const worldX = state.camera.x + (pt.x - LOGICAL_W * 0.5) / zoom;
  const worldY = state.camera.y + (pt.y - LOGICAL_H * 0.5) / zoom;
  if (state.player.mode === 'boat' || isWalkableLand(worldX, worldY)) {
    state.player.waypoint = { x: worldX, y: worldY };
    spawnParticles(state, worldX, worldY, 6, '#ffe57f', 45, 0.4, 3.5, 'spark');
  }
});

function updateAmbient(dt) {
  for (const c of state.clouds) {
    c.x += c.speed * dt;
    if (c.x > WORLD_WIDTH + 180) c.x = -180;
  }
  for (const b of state.birds) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -80) b.x = WORLD_WIDTH + 80;
    if (b.x > WORLD_WIDTH + 80) b.x = -80;
    if (b.y < 140 || b.y > WORLD_HEIGHT - 140) b.vy *= -1;
  }
}

function updateCamera(dt) {
  const targetX = state.player.x;
  const targetY = state.player.y;
  const lerp = 1 - Math.exp(-6.5 * dt);
  state.camera.x += (targetX - state.camera.x) * lerp;
  state.camera.y += (targetY - state.camera.y) * lerp;

  const halfW = (LOGICAL_W * 0.5) / state.camera.zoom;
  const halfH = (LOGICAL_H * 0.5) / state.camera.zoom;
  state.camera.x = Math.max(halfW, Math.min(WORLD_WIDTH - halfW, state.camera.x));
  state.camera.y = Math.max(halfH, Math.min(WORLD_HEIGHT - halfH, state.camera.y));
}

function renderFrame() {
  const zoom = state.camera.zoom;
  const viewW = LOGICAL_W / zoom;
  const viewH = LOGICAL_H / zoom;
  const cam = {
    x: state.camera.x,
    y: state.camera.y,
    left: state.camera.x - viewW * 0.5,
    right: state.camera.x + viewW * 0.5,
    top: state.camera.y - viewH * 0.5,
    bottom: state.camera.y + viewH * 0.5,
  };

  ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

  ctx.save();
  ctx.translate(LOGICAL_W * 0.5, LOGICAL_H * 0.5);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.camera.x, -state.camera.y);

  renderTerrainAndWater(ctx, cam, viewW, viewH, state.timeSec);
  renderRoadsAndBridges(ctx);

  // Golden route path toward next beacon
  if (state.nextBeacon) {
    const route = buildGoldenRoute(state.player.x, state.player.y, state.nextBeacon.x, state.nextBeacon.y);
    renderGoldenRoute(ctx, route, state.timeSec);
  }

  // Y-sorted buildings, scenery, beacons, coins, actors, hero & vehicles
  const worldItems = collectWorldRenderables(state, cam, state.timeSec);
  const actorItems = collectActorRenderables(state, state.timeSec);
  const allItems = worldItems.concat(actorItems);
  allItems.sort((a, b) => a.y - b.y);
  for (const item of allItems) item.draw(ctx);

  drawHazards(ctx, cam, state.timeSec);
  drawWaypointAndParticles(ctx, state.player.waypoint, state.particles, state.timeSec);
  renderCloudsAndBirds(ctx, state.clouds, state.birds, cam, state.timeSec);

  ctx.restore();

  renderAtmosphereOverlay(ctx, LOGICAL_W, LOGICAL_H, state.warmSunset);
  if (state.started && !state.mapOpen) {
    renderTopLabels(ctx, LOGICAL_W, LOGICAL_H, cam, zoom, state);
  }

  if (!state.started) {
    renderStartOverlay(ctx, state);
  } else if (state.mapOpen) {
    renderFullWorldMap(ctx, state, state.timeSec);
  } else {
    renderHud(ctx, state, cam, viewW, viewH, sound, state.timeSec);
    if (state.won) renderVictoryOverlay(ctx, state);
  }
}

let lastTime = performance.now();
function loop(now) {
  const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (!state.frozen) {
    state.timeSec += rawDt;
    updateAmbient(rawDt);

    if (state.started && !state.mapOpen && !state.won) {
      state.elapsedSec += rawDt;
      updatePlayerAndVehicles(state, input, rawDt, state.timeSec, sound);
      updateQuestsAndPickups(state, rawDt, sound);
      updateCamera(rawDt);
      sound.maybeBirdsong(now);
    }
  }

  renderFrame();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

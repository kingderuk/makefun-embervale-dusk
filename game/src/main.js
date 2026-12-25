// Boot, game loop, deterministic shot presets, camera tracking, and keyboard/pointer input.

import { SoundEngine } from './audio.js';
import {
  BEACONS,
  VILLAGERS,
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
  renderFirefliesAndRainSplashes,
  renderGoldenRoute,
  renderRoadsAndBridges,
  renderTerrainAndWater,
  renderTopLabels,
} from './render-world.js';
import {
  collectActorRenderables,
  drawAmbientWildlife,
  drawHazards,
  drawWaypointAndParticles,
} from './render-actors.js';
import { spawnParticles, updatePlayerAndVehicles } from './player-and-vehicles.js';
import {
  handleInteract,
  renderFullWorldMap,
  renderHud,
  renderQuestJournal,
  renderStartOverlay,
  renderVictoryOverlay,
  updateQuestsAndPickups,
} from './quests-and-hud.js';
import {
  DAY_CYCLE_SEC,
  advanceDialog,
  advanceTimeOfDay,
  createSystemsState,
  getDayPhase,
  openVillagerDialog,
  swingLantern,
  toggleRain,
  updateWeather,
  updateWolvesAndWildlife,
} from './systems.js';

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
  const sys = createSystemsState();
  const state = {
    started: false,
    won: false,
    freeRoam: false,
    mapOpen: false,
    frozen: false,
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
      swingTimer: 0,
      swingCooldown: 0,
      swingDir: 1,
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
    ...sys,
  };

  if (shotMode === 'cover') {
    // Dusk valley backdrop behind upgraded title card
    state.started = false;
    state.frozen = true;
    state.dayProgress = 0.78; // 18:43 Dusk
    state.timeSec = 2.4;
    state.litBeacons = new Set(['windmill']);
    state.discovered = new Set(['village', 'windmill']);
    state.player.x = 890;
    state.player.y = 1500;
    state.cart.x = 785;
    state.cart.y = 1508;
    state.camera.x = 885;
    state.camera.y = 1365;
    state.camera.zoom = 0.85;
  } else if (shotMode === 'night') {
    // Nighttime Lantern Village with glowing lanterns, windows, fireflies & quest tracker
    state.started = true;
    state.frozen = true;
    state.dayProgress = 0.93; // 22:20 Night
    state.timeSec = 4.2;
    state.elapsedSec = 68;
    state.litBeacons = new Set(['windmill']);
    state.discovered = new Set(['village', 'windmill', 'stones']);
    state.collectedCoins = new Set([1, 2, 3]);
    state.quests.parcel = 'active';
    state.score = 450;
    state.nextBeacon = BEACONS[1];
    state.player.x = 875;
    state.player.y = 1492;
    state.player.facingX = 1;
    state.cart.x = 785;
    state.cart.y = 1510;
    state.camera.x = 870;
    state.camera.y = 1435;
    state.camera.zoom = 0.92;
  } else if (shotMode === 'quest') {
    // Daytime villager dialog open + objective card + wolves & sheep visible
    state.started = true;
    state.frozen = true;
    state.dayProgress = 0.48; // 11:30 Day
    state.timeSec = 3.1;
    state.elapsedSec = 95;
    state.litBeacons = new Set(['windmill']);
    state.discovered = new Set(['village', 'windmill', 'stones']);
    state.collectedCoins = new Set([1, 2]);
    state.quests.parcel = 'done';
    state.quests.wolves_lamb = 'active';
    state.wolvesDriven = 1;
    state.score = 620;
    state.nextBeacon = BEACONS[1];
    state.player.x = 505;
    state.player.y = 1295;
    state.player.facingX = -1;
    state.camera.x = 560;
    state.camera.y = 1410;
    state.camera.zoom = 0.85;
    // Stage wolves & lost lamb cleanly in upper/right frame above dialog box
    state.wolves[0].x = 765;
    state.wolves[0].y = 1465;
    state.wolves[0].facingX = -1;
    state.wolves[0].state = 'chase';
    state.wolves[1].x = 845;
    state.wolves[1].y = 1515;
    state.wolves[1].facingX = -1;
    state.lostSheep.x = 650;
    state.lostSheep.y = 1405;
    state.butterflies[0].x = 605;
    state.butterflies[0].y = 1350;
    state.butterflies[1].x = 700;
    state.butterflies[1].y = 1335;
    const pip = VILLAGERS.find((v) => v.id === 'pip');
    if (pip) {
      openVillagerDialog(state, pip, null);
      if (state.dialog) state.dialog.shownChars = 999;
    }
  } else if (shotMode === 'map') {
    // Parchment world map showing all 12 POIs, quest badges, and wolf markers
    state.started = true;
    state.mapOpen = true;
    state.frozen = true;
    state.dayProgress = 0.50;
    state.timeSec = 2.8;
    state.elapsedSec = 112;
    state.litBeacons = new Set(['windmill', 'castle']);
    state.discovered = new Set(['village', 'windmill', 'castle', 'stones', 'waterfall', 'watchtower']);
    state.collectedCoins = new Set([1, 2, 3, 4, 7]);
    state.quests.parcel = 'done';
    state.quests.sunpetals = 'active';
    state.collectedSunpetals = new Set(['sp1', 'sp2', 'sp3']);
    state.quests.wolves_lamb = 'active';
    state.wolvesDriven = 2;
    state.foundSecrets = new Set(['stones_moonstone']);
    state.score = 1350;
    state.nextBeacon = BEACONS[2];
    state.player.x = 1420;
    state.player.y = 1480;
    state.camera.x = 1420;
    state.camera.y = 1480;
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
  state.frozen = false;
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
  else if (k === 'enter') {
    if (!state.started) {
      ev.preventDefault();
      startExploration();
    } else if (state.won) {
      ev.preventDefault();
      resetGame();
    } else if (state.dialog) {
      advanceDialog(state, sound);
    }
  } else if (k === ' ') {
    ev.preventDefault();
    if (!state.started) {
      startExploration();
    } else if (state.won) {
      resetGame();
    } else if (state.dialog) {
      advanceDialog(state, sound);
    } else if (!state.mapOpen && !state.journalOpen) {
      swingLantern(state, sound);
    }
  } else if (k === 'f') {
    if (state.started && !state.won && !state.mapOpen && !state.journalOpen && !state.dialog) {
      swingLantern(state, sound);
    }
  } else if (k === 'e') {
    if (state.started && !state.mapOpen && !state.journalOpen && !state.won) {
      handleInteract(state, sound);
    }
  } else if (k === 't') {
    if (state.started && !state.won) {
      advanceTimeOfDay(state);
    }
  } else if (k === 'r') {
    if (state.started && !state.won) {
      toggleRain(state, sound);
    }
  } else if (k === 'j' || k === 'tab') {
    ev.preventDefault();
    if (state.started && !state.won) {
      state.journalOpen = !state.journalOpen;
      if (state.journalOpen) state.mapOpen = false;
    }
  } else if (k === 'm') {
    if (state.started && !state.won) {
      state.mapOpen = !state.mapOpen;
      if (state.mapOpen) state.journalOpen = false;
    }
  } else if (k === 'escape') {
    if (state.dialog) state.dialog = null;
    else if (state.journalOpen) state.journalOpen = false;
    else if (state.mapOpen) state.mapOpen = false;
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
      } else if (btn.id === 'continue') {
        state.won = false;
        state.freeRoam = true;
        state.setBanner('Free-Roam Mode — Explore all of Embervale!', 2.6);
      } else if (btn.id === 'map') {
        state.mapOpen = !state.mapOpen;
        if (state.mapOpen) state.journalOpen = false;
      } else if (btn.id === 'close-map') {
        state.mapOpen = false;
      } else if (btn.id === 'journal') {
        state.journalOpen = !state.journalOpen;
        if (state.journalOpen) state.mapOpen = false;
      } else if (btn.id === 'close-journal') {
        state.journalOpen = false;
      } else if (btn.id === 'dialog-next') {
        advanceDialog(state, sound);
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
  if (state.dialog) {
    advanceDialog(state, sound);
    return;
  }
  if (state.mapOpen || state.journalOpen || state.won || state.frozen) return;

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
  const dayPhase = getDayPhase(state.dayProgress);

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

  // Y-sorted buildings, POIs, scenery, beacons, coins, actors, hero & vehicles
  const worldItems = collectWorldRenderables(state, cam, state.timeSec, dayPhase);
  const actorItems = collectActorRenderables(state, state.timeSec);
  const allItems = worldItems.concat(actorItems);
  allItems.sort((a, b) => a.y - b.y);
  for (const item of allItems) item.draw(ctx);

  drawAmbientWildlife(ctx, state, cam, state.timeSec);
  drawHazards(ctx, cam, state.timeSec);
  renderFirefliesAndRainSplashes(ctx, state, cam, state.timeSec, dayPhase);
  drawWaypointAndParticles(ctx, state.player.waypoint, state.particles, state.timeSec);
  renderCloudsAndBirds(ctx, state.clouds, state.birds, cam, state.timeSec, state.weather.intensity);

  ctx.restore();

  renderAtmosphereOverlay(ctx, LOGICAL_W, LOGICAL_H, dayPhase, state, cam, zoom, state.timeSec);
  if (state.started && !state.mapOpen && !state.journalOpen) {
    renderTopLabels(ctx, LOGICAL_W, LOGICAL_H, cam, zoom, state);
  }

  if (!state.started) {
    renderStartOverlay(ctx, state);
  } else if (state.mapOpen) {
    renderFullWorldMap(ctx, state, state.timeSec);
  } else if (state.journalOpen) {
    renderQuestJournal(ctx, state);
  } else {
    renderHud(ctx, state, cam, viewW, viewH, sound, state.timeSec);
    if (state.won) renderVictoryOverlay(ctx, state);
  }
}

let lastTime = performance.now();
let reportedErr = false;
function loop(now) {
  const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  try {
    if (!state.frozen) {
      state.timeSec += rawDt;
      updateAmbient(rawDt);

      if (state.started && !state.mapOpen && !state.journalOpen && !state.won) {
        state.elapsedSec += rawDt;
        state.dayProgress = (state.dayProgress + rawDt / DAY_CYCLE_SEC) % 1;

        const viewW = LOGICAL_W / state.camera.zoom;
        const viewH = LOGICAL_H / state.camera.zoom;
        const cam = {
          left: state.camera.x - viewW * 0.5,
          right: state.camera.x + viewW * 0.5,
          top: state.camera.y - viewH * 0.5,
          bottom: state.camera.y + viewH * 0.5,
        };
        updateWeather(state, rawDt, cam, sound);

        if (!state.dialog) {
          updatePlayerAndVehicles(state, input, rawDt, state.timeSec, sound);
          updateQuestsAndPickups(state, rawDt, sound);
        }
        updateWolvesAndWildlife(state, rawDt, state.timeSec, sound);
        updateCamera(rawDt);
        sound.maybeBirdsong(now);
      }
    }

    renderFrame();
  } catch (err) {
    if (!reportedErr) {
      reportedErr = true;
      console.error('Game loop guard caught error:', err);
    }
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

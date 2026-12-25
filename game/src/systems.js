// Day-night cycle, passing rain weather, wildlife (wolves, sheep, butterflies, fish, fireflies),
// lantern/staff light combat, NPC dialog boxes, side quests, well/berry healing, and secrets.

import {
  BERRY_BUSHES,
  LANDMARKS,
  SECRETS,
  SIDE_QUESTS,
  SUNPETALS,
  VILLAGE_WELL,
  VILLAGERS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  createButterflies,
  createFireflies,
  createFish,
  createSheep,
  createWolves,
  isWalkableLand,
} from './world-data.js';
import { spawnParticles } from './player-and-vehicles.js';

export const DAY_CYCLE_SEC = 240;

export function createSystemsState() {
  const drops = [];
  for (let i = 0; i < 85; i++) {
    drops.push({
      x: (i * 151) % 1280,
      y: (i * 239) % 720,
      len: 12 + (i % 4) * 4,
      speed: 520 + (i % 5) * 45,
    });
  }
  const splashes = [];
  for (let i = 0; i < 24; i++) {
    splashes.push({ x: 0, y: 0, r: 0, maxR: 12, life: 0, maxLife: 0.45 });
  }

  return {
    dayProgress: 0.40, // Starts at 09:36 AM (bright morning)
    weather: {
      raining: false,
      intensity: 0,
      timer: 55,
      drops,
      splashes,
    },
    wolves: createWolves(),
    sheep: createSheep(),
    lostSheep: {
      x: 565,
      y: 1790,
      facingX: 1,
      following: false,
      returned: false,
      phase: 0.8,
    },
    butterflies: createButterflies(),
    fish: createFish(),
    fireflies: createFireflies(),
    collectedSunpetals: new Set(),
    foundSecrets: new Set(),
    pickedBerries: new Map(), // id -> cooldownSec
    dialog: null,
    journalOpen: false,
    quests: {
      parcel: 'not_started', // not_started | active | done
      sunpetals: 'not_started', // not_started | active | done
      wolves_lamb: 'not_started', // not_started | active | done
    },
    wolvesDriven: 0,
    lanternUpgraded: false,
    swiftBoots: false,
  };
}

export function getDayPhase(dayProgress) {
  const p = ((dayProgress % 1) + 1) % 1;
  const hour = p * 24;

  // Dawn: 5..7.5, Day: 7.5..17, Dusk: 17..19.5, Night: 19.5..24 & 0..5
  let phaseName = 'Day';
  let darkness = 0;
  let glowAlpha = 0;
  let starAlpha = 0;
  let tint = [255, 255, 255];

  if (hour >= 5 && hour < 7.5) {
    const t = (hour - 5) / 2.5;
    phaseName = 'Dawn';
    darkness = (1 - t) * 0.36;
    glowAlpha = (1 - t) * 0.72;
    starAlpha = Math.max(0, (0.45 - t) * 1.4);
    tint = [255, 195, 155];
  } else if (hour >= 7.5 && hour < 17) {
    phaseName = 'Day';
    darkness = 0;
    glowAlpha = 0.08;
    starAlpha = 0;
    tint = [255, 248, 232];
  } else if (hour >= 17 && hour < 19.5) {
    const t = (hour - 17) / 2.5;
    phaseName = 'Dusk';
    darkness = t * 0.34;
    glowAlpha = 0.25 + t * 0.65;
    starAlpha = Math.max(0, (t - 0.55) * 1.5);
    tint = [255, 152, 92];
  } else {
    phaseName = 'Night';
    // Keep night crisp, cobalt-indigo and clearly readable (max 0.46 darkness)
    darkness = 0.44;
    glowAlpha = 1.0;
    starAlpha = 0.88;
    tint = [24, 38, 86];
  }

  return {
    hour,
    phaseName,
    darkness,
    glowAlpha,
    starAlpha,
    tint,
    isNight: phaseName === 'Night',
    isDusk: phaseName === 'Dusk',
  };
}

export function formatClock(dayProgress) {
  const totalMin = Math.floor((((dayProgress % 1) + 1) % 1) * 24 * 60);
  const hh = Math.floor(totalMin / 60) % 24;
  const mm = Math.floor((totalMin % 60) / 5) * 5;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function advanceTimeOfDay(state) {
  const phases = [
    { p: 0.26, label: 'Dawn (06:15)' },
    { p: 0.48, label: 'Midday (11:30)' },
    { p: 0.77, label: 'Dusk (18:30)' },
    { p: 0.94, label: 'Night (22:30)' },
  ];
  const cur = ((state.dayProgress % 1) + 1) % 1;
  let next = phases.find((ph) => ph.p > cur + 0.04) || phases[0];
  state.dayProgress = next.p;
  state.setBanner(`Time: ${next.label}`, 1.8);
}

export function toggleRain(state, sound) {
  const w = state.weather;
  w.raining = !w.raining;
  w.timer = w.raining ? 28 : 55;
  if (w.raining && w.intensity < 0.35) w.intensity = 0.35;
  if (sound) sound.setRainVolume(w.raining ? 1 : 0);
  state.setBanner(w.raining ? 'Gentle Rain Shower' : 'Skies Clearing', 1.8);
}

export function updateWeather(state, dt, cam, sound) {
  const w = state.weather;
  w.timer -= dt;
  if (w.timer <= 0) {
    w.raining = !w.raining;
    w.timer = w.raining ? 20 + Math.random() * 8 : 48 + Math.random() * 18;
  }

  const target = w.raining ? 1 : 0;
  w.intensity += (target - w.intensity) * Math.min(1, dt * 1.8);
  if (sound) sound.setRainVolume(w.intensity);

  if (w.intensity > 0.03) {
    for (const d of w.drops) {
      d.x -= 135 * dt;
      d.y += d.speed * dt;
      if (d.y > 730) {
        d.y = -20;
        d.x = (d.x + 190 + Math.random() * 1280) % 1340;
      }
      if (d.x < -40) d.x += 1320;
    }

    for (const sp of w.splashes) {
      if (sp.life > 0) {
        sp.life -= dt;
        sp.r = sp.maxR * (1 - sp.life / sp.maxLife);
      } else if (Math.random() < w.intensity * 0.35) {
        sp.x = cam.left + Math.random() * (cam.right - cam.left);
        sp.y = cam.top + Math.random() * (cam.bottom - cam.top);
        sp.r = 1;
        sp.maxR = 9 + Math.random() * 7;
        sp.maxLife = 0.38;
        sp.life = 0.38;
      }
    }
  }
}

export function swingLantern(state, sound) {
  const { player } = state;
  if (!state.started || state.won || state.mapOpen || state.journalOpen || state.dialog) return false;
  if (player.mode === 'boat') return false;
  if ((player.swingCooldown || 0) > 0) return false;

  player.swingTimer = 0.28;
  player.swingCooldown = 0.38;
  player.swingDir = player.facingX >= 0 ? 1 : -1;
  if (sound) sound.playSwing();

  const reach = state.lanternUpgraded ? 98 : 80;
  const hitX = player.x + player.swingDir * 36;
  const hitY = player.y - 8;

  spawnParticles(state, hitX, hitY, 6, '#ffe56b', 95, 0.32, 3.8, 'spark');

  for (const w of state.wolves) {
    if (w.state === 'flee') continue;
    const dist = Math.hypot(w.x - hitX, w.y - hitY);
    if (dist <= reach) {
      w.hp = Math.max(0, w.hp - 1);
      w.hitFlash = 0.28;
      const kx = w.x - player.x;
      const ky = w.y - player.y;
      const kLen = Math.hypot(kx, ky) || 1;
      const nx = w.x + (kx / kLen) * 34;
      const ny = w.y + (ky / kLen) * 34;
      if (isWalkableLand(nx, ny)) {
        w.x = nx;
        w.y = ny;
      }
      spawnParticles(state, w.x, w.y - 12, 10, '#ffd452', 120, 0.45, 4.2, 'spark');

      if (w.hp <= 1) {
        w.state = 'flee';
        w.fleeTimer = 18;
        if (!w.countedDriven) {
          w.countedDriven = true;
          state.wolvesDriven++;
          state.score += 40;
          if (state.quests.wolves_lamb === 'active') {
            state.setBanner(`Wolf driven off! (${Math.min(3, state.wolvesDriven)}/3)`, 2.0);
          } else {
            state.setBanner('Wolf frightened off!', 1.6);
          }
        }
        if (sound) sound.playWolfFlee();
      } else {
        if (sound) sound.playHurt();
      }
    }
  }
  return true;
}

export function updateWolvesAndWildlife(state, dt, timeSec, sound) {
  const { player } = state;
  if ((player.swingTimer || 0) > 0) player.swingTimer = Math.max(0, player.swingTimer - dt);
  if ((player.swingCooldown || 0) > 0) player.swingCooldown = Math.max(0, player.swingCooldown - dt);

  // Berry bush regrowth
  for (const [id, rem] of state.pickedBerries.entries()) {
    if (rem - dt <= 0) state.pickedBerries.delete(id);
    else state.pickedBerries.set(id, rem - dt);
  }

  // Sunpetals auto-collect on walk near
  for (const sp of SUNPETALS) {
    if (state.collectedSunpetals.has(sp.id)) continue;
    if (Math.hypot(player.x - sp.x, player.y - sp.y) < 38) {
      state.collectedSunpetals.add(sp.id);
      state.score += 25;
      if (sound) sound.playPickup();
      spawnParticles(state, sp.x, sp.y - 8, 10, '#ffbf3f', 95, 0.5, 4, 'spark');
      const count = Math.min(5, state.collectedSunpetals.size);
      state.setBanner(`Sunpetal gathered! (${count}/5)`, 1.9);
    }
  }

  // Wolves AI
  for (const w of state.wolves) {
    if (w.hitFlash > 0) w.hitFlash = Math.max(0, w.hitFlash - dt);

    if (w.state === 'flee') {
      w.fleeTimer -= dt;
      const dx = w.x - player.x;
      const dy = w.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      const speed = 205;
      if (d < 360) {
        const nx = w.x + (dx / d) * speed * dt;
        const ny = w.y + (dy / d) * speed * dt;
        w.facingX = dx >= 0 ? 1 : -1;
        if (isWalkableLand(nx, ny)) {
          w.x = nx;
          w.y = ny;
        }
      }
      if (w.fleeTimer <= 0) {
        w.state = 'patrol';
        w.hp = w.maxHp;
        w.x = w.homeX;
        w.y = w.homeY;
      }
      continue;
    }

    const distToPlayer = Math.hypot(player.x - w.x, player.y - w.y);
    const distFromHome = Math.hypot(w.x - w.homeX, w.y - w.homeY);

    if (player.mode !== 'boat' && distToPlayer < 210 && distFromHome < 320) {
      w.state = 'chase';
      const dx = player.x - w.x;
      const dy = player.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      const speed = player.mode === 'cart' ? 120 : 128;
      w.facingX = dx >= 0 ? 1 : -1;
      const nx = w.x + (dx / d) * speed * dt;
      const ny = w.y + (dy / d) * speed * dt;
      if (isWalkableLand(nx, ny)) {
        w.x = nx;
        w.y = ny;
      }
      if (d < 28 && player.hurtTimer <= 0) {
        player.health = Math.max(0, player.health - 1);
        player.hurtTimer = 1.6;
        if (sound) sound.playHurt();
        spawnParticles(state, player.x, player.y - 14, 9, '#ff6b52', 100, 0.45, 4, 'spark');
        // Knockback hero slightly away
        const kx = (player.x - w.x) / d;
        const ky = (player.y - w.y) / d;
        const px = player.x + kx * 26;
        const py = player.y + ky * 26;
        if (isWalkableLand(px, py)) {
          player.x = px;
          player.y = py;
        }
        if (player.health === 0) {
          player.health = player.maxHealth;
          player.mode = 'walk';
          player.x = 860;
          player.y = 1515;
          player.waypoint = null;
          state.setBanner('Restored safely at Lantern Village!', 2.8);
        } else {
          state.setBanner('Wolf nip! Press Space or F to swing!', 2.0);
        }
      }
    } else {
      w.state = 'patrol';
      const tx = w.homeX + Math.cos(timeSec * 0.55 + w.phase) * 52;
      const ty = w.homeY + Math.sin(timeSec * 0.45 + w.phase) * 38;
      const dx = tx - w.x;
      const dy = ty - w.y;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        w.facingX = dx >= 0 ? 1 : -1;
        const nx = w.x + (dx / d) * 48 * dt;
        const ny = w.y + (dy / d) * 48 * dt;
        if (isWalkableLand(nx, ny)) {
          w.x = nx;
          w.y = ny;
        }
      }
    }
  }

  // Grazing sheep gentle wander
  for (const s of state.sheep) {
    const tx = s.homeX + Math.cos(timeSec * 0.35 + s.phase) * 26;
    const ty = s.homeY + Math.sin(timeSec * 0.28 + s.phase) * 18;
    const dx = tx - s.x;
    const dy = ty - s.y;
    if (Math.hypot(dx, dy) > 2) {
      s.facingX = dx >= 0 ? 1 : -1;
      s.x += dx * dt * 0.9;
      s.y += dy * dt * 0.9;
    }
  }

  // Lost Lamb following hero back to Miller Pip
  const lamb = state.lostSheep;
  if (lamb.following && !lamb.returned) {
    const dx = player.x - 28 * (player.facingX || 1) - lamb.x;
    const dy = player.y + 12 - lamb.y;
    const d = Math.hypot(dx, dy);
    if (d > 24) {
      lamb.facingX = dx >= 0 ? 1 : -1;
      const speed = Math.min(240, Math.max(120, d * 2.4));
      lamb.x += (dx / d) * speed * dt;
      lamb.y += (dy / d) * speed * dt;
    }
    const pip = VILLAGERS.find((v) => v.id === 'pip');
    if (pip && Math.hypot(lamb.x - pip.x, lamb.y - pip.y) < 120) {
      lamb.following = false;
      lamb.returned = true;
      lamb.x = pip.x + 48;
      lamb.y = pip.y + 18;
      if (sound) sound.playHeal();
      spawnParticles(state, lamb.x, lamb.y - 12, 14, '#fff199', 90, 0.7, 4.5, 'spark');
      state.setBanner('Lost Lamb safely returned to Miller Pip!', 2.8);
    }
  }

  // Butterflies flutter over flowers
  for (const b of state.butterflies) {
    b.x = b.homeX + Math.cos(timeSec * 1.4 + b.phase) * b.radius;
    b.y = b.homeY + Math.sin(timeSec * 2.1 + b.phase * 1.3) * (b.radius * 0.65);
  }

  // Jumping fish in bay/river
  for (const f of state.fish) {
    f.timer -= dt;
    if (f.timer < -0.75) {
      f.timer = 2.4 + ((f.phase * 1.7) % 2.6);
    }
  }

  // Dialog typewriter advance
  if (state.dialog) {
    const d = state.dialog;
    const fullText = d.pages[d.pageIndex] || '';
    d.shownChars = Math.min(fullText.length, d.shownChars + dt * 78);
  }
}

export function getVillagerQuestMarker(state, villagerId) {
  const q = state.quests;
  if (villagerId === 'bram') {
    if (q.parcel === 'not_started') return '!';
    return null;
  }
  if (villagerId === 'mae') {
    if (q.parcel === 'active') return '?';
    if (q.sunpetals === 'not_started') return '!';
    if (q.sunpetals === 'active' && state.collectedSunpetals.size >= 5) return '?';
    return null;
  }
  if (villagerId === 'pip') {
    if (q.wolves_lamb === 'not_started') return '!';
    if (q.wolves_lamb === 'active' && state.wolvesDriven >= 3 && state.lostSheep.returned) return '?';
    return null;
  }
  return null;
}

export function openVillagerDialog(state, v, sound) {
  const q = state.quests;
  let pages = [v.line];
  let onDone = null;

  if (v.id === 'bram') {
    if (q.parcel === 'not_started') {
      pages = v.dialog.offer;
      onDone = () => {
        q.parcel = 'active';
        state.setBanner('New Quest: Parcel for Gull Harbor!', 2.6);
      };
    } else if (q.parcel === 'active') {
      pages = v.dialog.active;
    } else {
      pages = v.dialog.done;
    }
  } else if (v.id === 'mae') {
    if (q.parcel === 'active') {
      pages = [...v.dialog.parcelDeliver];
      onDone = () => {
        q.parcel = 'done';
        state.swiftBoots = true;
        state.score += 150;
        if (sound) sound.playQuestComplete();
        state.setBanner('Quest Complete! Swift Boots (+Walk Speed)!', 3.0);
        if (q.sunpetals === 'not_started') {
          q.sunpetals = 'active';
        }
      };
      if (q.sunpetals === 'not_started') {
        pages.push(...v.dialog.offer);
      }
    } else if (q.sunpetals === 'not_started') {
      pages = v.dialog.offer;
      onDone = () => {
        q.sunpetals = 'active';
        state.setBanner('New Quest: Sunpetals for Lanterns (0/5)!', 2.6);
      };
    } else if (q.sunpetals === 'active') {
      if (state.collectedSunpetals.size >= 5) {
        pages = v.dialog.ready;
        onDone = () => {
          q.sunpetals = 'done';
          state.lanternUpgraded = true;
          state.score += 250;
          if (sound) sound.playQuestComplete();
          spawnParticles(state, state.player.x, state.player.y - 18, 22, '#ffe055', 140, 0.8, 4.5, 'spark');
          state.setBanner('Quest Complete! Bright Lantern Upgrade!', 3.2);
        };
      } else {
        pages = v.dialog.active;
      }
    } else {
      pages = v.dialog.done;
    }
  } else if (v.id === 'pip') {
    if (q.wolves_lamb === 'not_started') {
      pages = v.dialog.offer;
      onDone = () => {
        q.wolves_lamb = 'active';
        state.setBanner('New Quest: Wolves & the Lost Lamb!', 2.6);
      };
    } else if (q.wolves_lamb === 'active') {
      if (state.wolvesDriven >= 3 && state.lostSheep.returned) {
        pages = v.dialog.ready;
        onDone = () => {
          q.wolves_lamb = 'done';
          state.player.maxHealth = 6;
          state.player.health = 6;
          state.score += 300;
          if (sound) sound.playQuestComplete();
          spawnParticles(state, state.player.x, state.player.y - 18, 22, '#ff7b8a', 140, 0.8, 4.5, 'spark');
          state.setBanner('Quest Complete! +1 Max Heart!', 3.2);
        };
      } else {
        pages = v.dialog.active;
      }
    } else {
      pages = v.dialog.done;
    }
  }

  state.dialog = {
    villagerId: v.id,
    name: v.name,
    role: v.role,
    hatColor: v.hatColor,
    coatColor: v.coatColor,
    pages,
    pageIndex: 0,
    shownChars: 0,
    onDone,
  };
  if (sound) sound.playTalk();
}

export function advanceDialog(state, sound) {
  const d = state.dialog;
  if (!d) return false;
  const full = d.pages[d.pageIndex] || '';
  if (d.shownChars < full.length - 1) {
    d.shownChars = full.length;
    return true;
  }
  if (d.pageIndex < d.pages.length - 1) {
    d.pageIndex++;
    d.shownChars = 0;
    if (sound) sound.playTalk();
    return true;
  }
  const cb = d.onDone;
  state.dialog = null;
  if (cb) cb();
  return true;
}

export function tryWorldInteract(state, sound) {
  const { player } = state;

  // 1. Secret chests / relics
  for (const sc of SECRETS) {
    if (state.foundSecrets.has(sc.id)) continue;
    if (Math.hypot(player.x - sc.x, player.y - sc.y) < 76) {
      state.foundSecrets.add(sc.id);
      state.score += sc.rewardScore;
      player.health = player.maxHealth;
      if (sound) sound.playCoin();
      spawnParticles(state, sc.x, sc.y - 14, 24, '#ffe155', 145, 0.85, 5, 'spark');
      state.setBanner(`Secret Found: ${sc.name}! (+${sc.rewardScore})`, 3.0);
      return true;
    }
  }

  // 2. Lost Lamb rescue
  const lamb = state.lostSheep;
  if (!lamb.returned && !lamb.following && Math.hypot(player.x - lamb.x, player.y - lamb.y) < 76) {
    lamb.following = true;
    if (state.quests.wolves_lamb === 'not_started') state.quests.wolves_lamb = 'active';
    if (sound) sound.playPickup();
    spawnParticles(state, lamb.x, lamb.y - 10, 12, '#fff5a6', 85, 0.55, 4, 'spark');
    state.setBanner('Lost Lamb is following you! Lead it to Miller Pip!', 2.8);
    return true;
  }

  // 3. Village Well (Full Heal)
  if (Math.hypot(player.x - VILLAGE_WELL.x, player.y - VILLAGE_WELL.y) < VILLAGE_WELL.radius + 18) {
    player.health = player.maxHealth;
    if (sound) sound.playHeal();
    spawnParticles(state, VILLAGE_WELL.x, VILLAGE_WELL.y - 18, 14, '#7cdbff', 95, 0.65, 4, 'spark');
    state.setBanner('Cool well water — Hearts restored!', 2.0);
    return true;
  }

  // 4. Berry Bushes (+2 Hearts)
  for (const b of BERRY_BUSHES) {
    if (state.pickedBerries.has(b.id)) continue;
    if (Math.hypot(player.x - b.x, player.y - b.y) < 62) {
      state.pickedBerries.set(b.id, 28);
      player.health = Math.min(player.maxHealth, player.health + 2);
      if (sound) sound.playHeal();
      spawnParticles(state, b.x, b.y - 10, 10, '#ff5c7a', 85, 0.5, 4, 'spark');
      state.setBanner('Sweet Valley Berries! +2 Hearts', 1.9);
      return true;
    }
  }

  return false;
}

export function getActiveSideQuestLine(state) {
  const q = state.quests;
  if (q.wolves_lamb === 'active') {
    const w = Math.min(3, state.wolvesDriven);
    const l = state.lostSheep.returned ? 'Returned' : state.lostSheep.following ? 'Following' : 'Find';
    return `Side: Wolves ${w}/3 • Lamb: ${l}`;
  }
  if (q.sunpetals === 'active') {
    const c = Math.min(5, state.collectedSunpetals.size);
    return c >= 5 ? 'Side: Return Sunpetals to Sailor Mae' : `Side: Sunpetals ${c}/5 (Sunflower Fields)`;
  }
  if (q.parcel === 'active') {
    return 'Side: Deliver Parcel to Sailor Mae (Harbor)';
  }
  const doneCount = SIDE_QUESTS.filter((sq) => q[sq.id] === 'done').length;
  if (doneCount === SIDE_QUESTS.length) return 'All 3 Side Quests Complete!';
  return 'Talk to Villagers [E] for Side Quests • [J] Journal';
}

export function getNearbyExtraPrompt(state) {
  const { player } = state;
  for (const sc of SECRETS) {
    if (!state.foundSecrets.has(sc.id) && Math.hypot(player.x - sc.x, player.y - sc.y) < 76) {
      return `Press [E] to Inspect ${sc.name}`;
    }
  }
  if (!state.lostSheep.returned && !state.lostSheep.following && Math.hypot(player.x - state.lostSheep.x, player.y - state.lostSheep.y) < 76) {
    return 'Press [E] to Lead Lost Lamb';
  }
  if (player.health < player.maxHealth && Math.hypot(player.x - VILLAGE_WELL.x, player.y - VILLAGE_WELL.y) < VILLAGE_WELL.radius + 18) {
    return 'Press [E] to Drink from Village Well';
  }
  for (const b of BERRY_BUSHES) {
    if (!state.pickedBerries.has(b.id) && Math.hypot(player.x - b.x, player.y - b.y) < 62) {
      return 'Press [E] to Eat Berries (+2 Hearts)';
    }
  }
  return null;
}

// Handles player walking, sprinting, click-to-move waypoints, forgiving sliding collisions,
// horse cart riding, sailboat sailing, road speed bonuses, and gentle hazard checks.

import {
  HAZARDS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  isOnRoad,
  isWalkableLand,
  isWater,
} from './world-data.js';

export function spawnParticles(state, x, y, count, color, speed = 90, life = 0.7, size = 4, kind = 'spark') {
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= 140) state.particles.shift();
    const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
    const sp = speed * (0.45 + Math.random() * 0.85);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - (kind === 'spark' ? 28 : 8),
      life,
      maxLife: life,
      size: size * (0.75 + Math.random() * 0.6),
      color,
      kind,
    });
  }
}

function tryMoveEntity(x, y, dx, dy, canWalkFn) {
  if (canWalkFn(x + dx, y + dy)) return { x: x + dx, y: y + dy, moved: true };
  if (canWalkFn(x + dx, y)) return { x: x + dx, y, moved: true };
  if (canWalkFn(x, y + dy)) return { x, y: y + dy, moved: true };
  // Forgiving corner nudge so player never snags on curved terrain edges
  for (const [nx, ny] of [[0, -6], [0, 6], [-6, 0], [6, 0]]) {
    if (canWalkFn(x + dx + nx, y + dy + ny)) {
      return { x: x + dx * 0.5 + nx * 0.35, y: y + dy * 0.5 + ny * 0.35, moved: true };
    }
  }
  return { x, y, moved: false };
}

export function findNearestDrySpot(cx, cy, minR = 32, maxR = 105) {
  for (let r = minR; r <= maxR; r += 12) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const tx = cx + Math.cos(a) * r;
      const ty = cy + Math.sin(a) * r;
      if (isWalkableLand(tx, ty)) return { x: tx, y: ty };
    }
  }
  return null;
}

export function toggleVehicle(state, sound) {
  const { player, cart, boat } = state;
  if (player.mode === 'cart') {
    const spot = findNearestDrySpot(cart.x, cart.y, 34, 75);
    if (!spot) {
      state.setBanner('Move to clear ground to dismount', 2.0);
      return true;
    }
    player.mode = 'walk';
    player.x = spot.x;
    player.y = spot.y;
    cart.speed = 0;
    sound.playMount(false);
    return true;
  }

  if (player.mode === 'boat') {
    const spot = findNearestDrySpot(boat.x, boat.y, 36, 115);
    if (!spot) {
      state.setBanner('Sail near a dock or shore to disembark', 2.2);
      return true;
    }
    player.mode = 'walk';
    player.x = spot.x;
    player.y = spot.y;
    boat.speed = 0;
    sound.playMount(true);
    return true;
  }

  // Walking: check cart first, then boat
  if (Math.hypot(player.x - cart.x, player.y - cart.y) <= 82) {
    player.mode = 'cart';
    player.x = cart.x;
    player.y = cart.y;
    player.waypoint = null;
    sound.playMount(false);
    state.setBanner('Riding Horse Cart — Press E to dismount', 2.3);
    return true;
  }

  if (Math.hypot(player.x - boat.x, player.y - boat.y) <= 95) {
    player.mode = 'boat';
    player.x = boat.x;
    player.y = boat.y;
    player.waypoint = null;
    sound.playMount(true);
    state.setBanner('Sailing Gull Bay — Press E near shore to land', 2.5);
    return true;
  }

  return false;
}

export function updatePlayerAndVehicles(state, input, dt, timeSec, sound) {
  const { player, cart, boat } = state;
  if (player.hurtTimer > 0) player.hurtTimer = Math.max(0, player.hurtTimer - dt);

  // Input direction from keyboard or click waypoint
  let ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);

  if (ix !== 0 || iy !== 0) {
    player.waypoint = null;
  } else if (player.waypoint) {
    const dx = player.waypoint.x - player.x;
    const dy = player.waypoint.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 14) {
      player.waypoint = null;
    } else {
      ix = dx / d;
      iy = dy / d;
    }
  }

  const len = Math.hypot(ix, iy);
  if (len > 0) {
    ix /= len;
    iy /= len;
    player.facingX = ix === 0 ? player.facingX : ix;
    player.isMoving = true;
  } else {
    player.isMoving = false;
  }

  // Sprinting & Stamina
  const wantsSprint = input.sprint && player.isMoving && player.mode === 'walk' && player.stamina > 2;
  if (wantsSprint) {
    player.stamina = Math.max(0, player.stamina - 28 * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + 20 * dt);
  }

  player.onRoad = player.mode !== 'boat' && isOnRoad(player.x, player.y);

  if (player.mode === 'walk') {
    let speed = wantsSprint ? 265 : 185;
    if (state.swiftBoots) speed *= 1.16;
    if (player.onRoad) speed *= 1.3;
    if (player.isMoving) {
      const res = tryMoveEntity(player.x, player.y, ix * speed * dt, iy * speed * dt, isWalkableLand);
      player.x = res.x;
      player.y = res.y;
      player.walkCycle += dt * (wantsSprint ? 1.55 : 1.05);
      if (res.moved) sound.playStep('walk', performance.now());
    }
  } else if (player.mode === 'cart') {
    let speed = 335;
    if (player.onRoad) speed *= 1.25;
    if (player.isMoving) {
      const res = tryMoveEntity(cart.x, cart.y, ix * speed * dt, iy * speed * dt, isWalkableLand);
      cart.x = res.x;
      cart.y = res.y;
      cart.angle = Math.atan2(iy, ix);
      cart.speed = res.moved ? speed : 0;
      cart.wheelPhase += dt * 11;
      player.x = cart.x;
      player.y = cart.y;
      if (res.moved) {
        sound.playStep('cart', performance.now());
        if (Math.random() < 0.45) {
          spawnParticles(
            state,
            cart.x - Math.cos(cart.angle) * 28,
            cart.y + 4,
            1,
            player.onRoad ? '#ead09b' : '#b7c985',
            26,
            0.55,
            6.5,
            'dust',
          );
        }
      }
    } else {
      cart.speed = 0;
    }
  } else if (player.mode === 'boat') {
    const canSail = (bx, by) =>
      bx > 1420 && bx < WORLD_WIDTH - 45 && by > 650 && by < WORLD_HEIGHT - 45 && isWater(bx, by);
    const speed = 265;
    if (player.isMoving) {
      const res = tryMoveEntity(boat.x, boat.y, ix * speed * dt, iy * speed * dt, canSail);
      boat.x = res.x;
      boat.y = res.y;
      boat.angle = Math.atan2(iy, ix);
      boat.speed = res.moved ? speed : 0;
      player.x = boat.x;
      player.y = boat.y;
      if (res.moved) sound.playStep('boat', performance.now());
    } else {
      boat.speed = 0;
    }
  }

  // Clamp cleanly inside world
  player.x = Math.max(50, Math.min(WORLD_WIDTH - 50, player.x));
  player.y = Math.max(50, Math.min(WORLD_HEIGHT - 50, player.y));

  // Gentle hazards (only when on foot or cart, never fatal)
  if (player.mode !== 'boat' && player.hurtTimer <= 0) {
    for (const h of HAZARDS) {
      const hx = h.homeX + Math.cos(timeSec * h.speed + h.phase) * h.radius;
      const hy = h.homeY + Math.sin(timeSec * h.speed * 1.2 + h.phase) * (h.radius * 0.65);
      if (Math.hypot(player.x - hx, player.y - hy) < 26) {
        player.health = Math.max(0, player.health - 1);
        player.hurtTimer = 1.7;
        sound.playHurt();
        spawnParticles(state, player.x, player.y - 16, 8, '#ff7b54', 90, 0.45, 4, 'spark');
        if (player.health === 0) {
          player.health = player.maxHealth;
          player.mode = 'walk';
          player.x = 860;
          player.y = 1515;
          player.waypoint = null;
          state.setBanner('Restored safely at Lantern Village!', 2.8);
        } else {
          state.setBanner(h.kind === 'bee' ? 'Ouch! Buzzing Forest Bee!' : 'Ouch! Falling Mountain Pebble!', 1.8);
        }
        break;
      }
    }
  }

  // Gentle health recovery inside Lantern Village
  if (player.health < player.maxHealth && Math.hypot(player.x - 860, player.y - 1490) < 160) {
    player.healAccum = (player.healAccum || 0) + dt;
    if (player.healAccum > 1.8) {
      player.healAccum = 0;
      player.health++;
      sound.playHeal();
    }
  }

  // Update active particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
}

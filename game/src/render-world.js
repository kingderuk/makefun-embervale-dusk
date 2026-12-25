// Renders the bright 2.5D open world: terrain biomes, water & waves, roads, stone bridge, docks,
// Y-sorted buildings, trees, sunflowers, mountains, beacons, coins, clouds, birds, and atmospheric lighting.

import {
  BEACONS,
  BERRY_BUSHES,
  BUILDINGS,
  COINS,
  DOCKS,
  LANDMARKS,
  ROAD_PATHS,
  SCENERY_PROPS,
  SECRETS,
  STONE_BRIDGE,
  SUNPETALS,
  VILLAGE_WELL,
  VILLAGERS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  coastlineX,
  createRng,
  riverCenterX,
} from './world-data.js';

const NIGHT_STARS = (() => {
  const rng = createRng(9123);
  const stars = [];
  for (let i = 0; i < 65; i++) {
    stars.push({
      x: rng() * 1280,
      y: rng() * 210,
      r: 0.9 + rng() * 1.5,
      phase: rng() * Math.PI * 2,
    });
  }
  return stars;
})();

// Precompute decorative ground speckles once so terrain feels rich and deterministic.
const GROUND_SPECKLES = (() => {
  const rng = createRng(7741);
  const list = [];
  for (let i = 0; i < 950; i++) {
    list.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      r: 2 + rng() * 4,
      kind: rng(),
    });
  }
  return list;
})();

const WATER_GLINTS = (() => {
  const rng = createRng(5532);
  const list = [];
  for (let i = 0; i < 190; i++) {
    list.push({
      x: 1420 + rng() * (WORLD_WIDTH - 1440),
      y: 650 + rng() * (WORLD_HEIGHT - 700),
      phase: rng() * Math.PI * 2,
      len: 10 + rng() * 16,
    });
  }
  return list;
})();

function drawRoundedRectPath(ctx, x, y, w, h, r) {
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

export function renderTerrainAndWater(ctx, cam, viewW, viewH, timeSec) {
  // Base meadow green
  ctx.fillStyle = '#73c654';
  ctx.fillRect(cam.left - 40, cam.top - 40, viewW + 80, viewH + 80);

  // Biome terrain blobs (cheerful, high-contrast painted feel)
  // 1. Pinewood Forest mossy meadow (SW)
  ctx.fillStyle = '#5ab049';
  ctx.beginPath();
  ctx.ellipse(540, 2080, 560, 420, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // 2. Sunflower Fields warm golden-green pasture (E-SE)
  ctx.fillStyle = '#b9d152';
  ctx.beginPath();
  ctx.ellipse(2160, 1830, 620, 410, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d7cb55';
  ctx.beginPath();
  ctx.ellipse(2220, 1800, 420, 240, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // 3. Northern alpine stone & snow plateau
  ctx.fillStyle = '#9aa8b8';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(WORLD_WIDTH, 0);
  ctx.lineTo(WORLD_WIDTH, 880);
  ctx.quadraticCurveTo(2200, 820, 1460, 910);
  ctx.quadraticCurveTo(750, 830, 0, 900);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#edf5fc';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(WORLD_WIDTH, 0);
  ctx.lineTo(WORLD_WIDTH, 660);
  ctx.quadraticCurveTo(2200, 610, 1260, 720);
  ctx.quadraticCurveTo(600, 630, 0, 690);
  ctx.closePath();
  ctx.fill();

  // Windmill Hill grassy terrace & Ember Castle plateau
  ctx.fillStyle = '#8ad45b';
  ctx.beginPath();
  ctx.ellipse(445, 1190, 210, 155, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5fa843';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#82ca64';
  ctx.beginPath();
  ctx.ellipse(1140, 1080, 215, 150, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6d7b8c';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Ground speckles inside view
  for (const sp of GROUND_SPECKLES) {
    if (sp.x < cam.left - 20 || sp.x > cam.right + 20 || sp.y < cam.top - 20 || sp.y > cam.bottom + 20) continue;
    ctx.fillStyle = sp.kind < 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(35,95,28,0.12)';
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Water sand border first, then water body on top so shore sand wraps seamlessly!
  const drawWaterMask = (expand) => {
    // Ember River
    ctx.beginPath();
    const steps = 38;
    for (let i = 0; i <= steps; i++) {
      const y = 640 + (i / steps) * (WORLD_HEIGHT - 640);
      const rx = riverCenterX(y) - (38 + expand);
      if (i === 0) ctx.moveTo(rx, y);
      else ctx.lineTo(rx, y);
    }
    for (let i = steps; i >= 0; i--) {
      const y = 640 + (i / steps) * (WORLD_HEIGHT - 640);
      const rx = riverCenterX(y) + (38 + expand);
      ctx.lineTo(rx, y);
    }
    ctx.closePath();
    ctx.fill();

    // Gull Bay / Ember Lake
    ctx.beginPath();
    ctx.ellipse(2140, 1210, 620 + expand, 285 + expand, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eastern Sea
    ctx.beginPath();
    ctx.moveTo(WORLD_WIDTH + 100, -100);
    ctx.lineTo(WORLD_WIDTH + 100, WORLD_HEIGHT + 100);
    for (let y = WORLD_HEIGHT + 60; y >= -60; y -= 40) {
      const cx = coastlineX(y) - expand;
      ctx.lineTo(cx, y);
    }
    ctx.closePath();
    ctx.fill();
  };

  // Warm sandy shoreline
  ctx.fillStyle = '#f2d991';
  drawWaterMask(36);
  ctx.fillStyle = '#e4c271';
  drawWaterMask(14);

  // Sparkling water fill
  const waterGrad = ctx.createLinearGradient(1500, 900, 3400, 2200);
  waterGrad.addColorStop(0, '#3ab7eb');
  waterGrad.addColorStop(0.55, '#259ad6');
  waterGrad.addColorStop(1, '#1a7eb8');
  ctx.fillStyle = waterGrad;
  drawWaterMask(0);

  // Re-paint dry land islands over water (Treasure Island & Lighthouse Headland)
  // Treasure Island sandy rim + green center
  ctx.fillStyle = '#f2d991';
  ctx.beginPath();
  ctx.ellipse(2220, 1210, 134, 108, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#79cb59';
  ctx.beginPath();
  ctx.ellipse(2220, 1210, 100, 76, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lighthouse Point headland
  ctx.fillStyle = '#f2d991';
  ctx.beginPath();
  ctx.ellipse(2940, 1810, 336, 158, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#80cc59';
  ctx.beginPath();
  ctx.ellipse(2940, 1810, 308, 132, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated water wave glints & shoreline foam
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const g of WATER_GLINTS) {
    if (g.x < cam.left - 30 || g.x > cam.right + 30 || g.y < cam.top - 30 || g.y > cam.bottom + 30) continue;
    const pulse = 0.45 + 0.55 * Math.sin(timeSec * 2.4 + g.phase);
    ctx.globalAlpha = pulse * 0.65;
    const sway = Math.sin(timeSec * 1.5 + g.phase) * 5;
    ctx.beginPath();
    ctx.moveTo(g.x + sway, g.y);
    ctx.quadraticCurveTo(g.x + g.len * 0.5 + sway, g.y - 3, g.x + g.len + sway, g.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function renderRoadsAndBridges(ctx) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer warm road verge
  ctx.strokeStyle = '#b98f55';
  ctx.lineWidth = 64;
  for (const path of ROAD_PATHS) {
    ctx.beginPath();
    path.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }

  // Main golden-tan Lantern Road dirt track
  ctx.strokeStyle = '#e6c689';
  ctx.lineWidth = 50;
  for (const path of ROAD_PATHS) {
    ctx.beginPath();
    path.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }

  // Subtle sunlit center tread
  ctx.strokeStyle = '#f2d9a4';
  ctx.lineWidth = 22;
  for (const path of ROAD_PATHS) {
    ctx.beginPath();
    path.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }

  // Stone Bridge over Ember River
  const bx = STONE_BRIDGE.x - STONE_BRIDGE.width * 0.5;
  const by = STONE_BRIDGE.y - STONE_BRIDGE.height * 0.5;
  // Shadow on water
  ctx.fillStyle = 'rgba(15, 45, 70, 0.28)';
  ctx.fillRect(bx + 6, by + 12, STONE_BRIDGE.width, STONE_BRIDGE.height);
  // Bridge stone deck
  ctx.fillStyle = '#d3cec2';
  drawRoundedRectPath(ctx, bx, by, STONE_BRIDGE.width, STONE_BRIDGE.height, 8);
  ctx.fill();
  ctx.strokeStyle = '#8b8579';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Cobble planks
  ctx.strokeStyle = 'rgba(120,115,105,0.4)';
  ctx.lineWidth = 2;
  for (let px = bx + 16; px < bx + STONE_BRIDGE.width - 8; px += 18) {
    ctx.beginPath();
    ctx.moveTo(px, by + 10);
    ctx.lineTo(px, by + STONE_BRIDGE.height - 10);
    ctx.stroke();
  }
  // Stone parapets
  ctx.fillStyle = '#a8a296';
  ctx.fillRect(bx - 4, by - 6, STONE_BRIDGE.width + 8, 12);
  ctx.fillRect(bx - 4, by + STONE_BRIDGE.height - 6, STONE_BRIDGE.width + 8, 12);

  // Wooden Docks
  for (const d of DOCKS) {
    const dx = d.x - d.w * 0.5;
    const dy = d.y - d.h * 0.5;
    ctx.fillStyle = 'rgba(15, 45, 70, 0.26)';
    ctx.fillRect(dx + 4, dy + 8, d.w, d.h);
    ctx.fillStyle = '#b9824a';
    drawRoundedRectPath(ctx, dx, dy, d.w, d.h, 5);
    ctx.fill();
    ctx.strokeStyle = '#7b5128';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Planks + posts
    ctx.strokeStyle = 'rgba(95,60,28,0.45)';
    for (let px = dx + 12; px < dx + d.w - 6; px += 14) {
      ctx.beginPath();
      ctx.moveTo(px, dy + 2);
      ctx.lineTo(px, dy + d.h - 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#6f4821';
    for (const px of [dx + 8, dx + d.w - 8]) {
      ctx.beginPath();
      ctx.arc(px, dy + 4, 5, 0, Math.PI * 2);
      ctx.arc(px, dy + d.h - 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function renderGoldenRoute(ctx, routePoints, timeSec) {
  if (!routePoints || routePoints.length < 2) return;
  ctx.save();
  // Sample points along polyline every ~40px with bright sunlit beacons
  let totalStep = 0;
  for (let i = 0; i < routePoints.length - 1; i++) {
    const [ax, ay] = routePoints[i];
    const [bx, by] = routePoints[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const count = Math.max(1, Math.floor(len / 40));
    for (let s = 1; s < count; s++) {
      const t = s / count;
      const px = ax + (bx - ax) * t;
      const py = ay + (by - ay) * t;
      const pulse = 0.72 + 0.28 * Math.sin(timeSec * 4 - totalStep * 0.6);
      // Warm outer halo
      ctx.fillStyle = `rgba(255, 204, 38, ${0.58 * pulse})`;
      ctx.beginPath();
      ctx.arc(px, py, 13.5, 0, Math.PI * 2);
      ctx.fill();
      // Crisp bright gold orb
      ctx.fillStyle = `rgba(255, 232, 82, ${0.96 * pulse})`;
      ctx.strokeStyle = `rgba(194, 118, 10, ${0.75 * pulse})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(px, py, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Sunlit core glint
      ctx.fillStyle = `rgba(255, 253, 218, ${0.98 * pulse})`;
      ctx.beginPath();
      ctx.arc(px, py, 3.4, 0, Math.PI * 2);
      ctx.fill();
      totalStep++;
    }
  }
  ctx.restore();
}

function drawCottage(ctx, b, timeSec) {
  const { x, y, w, h, roof, wall, chimney } = b;
  const left = x - w * 0.5;
  const top = y - h * 0.5;
  // Drop shadow
  ctx.fillStyle = 'rgba(20, 35, 20, 0.22)';
  drawRoundedRectPath(ctx, left + 8, top + 10, w, h, 8);
  ctx.fill();

  // Walls (tall pseudo-3D facade)
  ctx.fillStyle = wall;
  ctx.fillRect(left, top + 8, w, h - 8);
  ctx.strokeStyle = '#6f553b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(left, top + 8, w, h - 8);

  // Wooden door & warm glowing windows
  ctx.fillStyle = '#7e4e2a';
  drawRoundedRectPath(ctx, x - 10, y + h * 0.5 - 24, 20, 24, 4);
  ctx.fill();
  ctx.fillStyle = '#ffe57f';
  ctx.fillRect(left + 12, y - 4, 16, 16);
  ctx.fillRect(left + w - 28, y - 4, 16, 16);
  ctx.strokeStyle = '#6f553b';
  ctx.strokeRect(left + 12, y - 4, 16, 16);
  ctx.strokeRect(left + w - 28, y - 4, 16, 16);

  // Pitched colorful roof
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(left - 10, top + 14);
  ctx.lineTo(x, top - 28);
  ctx.lineTo(left + w + 10, top + 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a3022';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Roof ridge highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.35, top + 4);
  ctx.lineTo(x, top - 22);
  ctx.stroke();

  // Chimney + gentle smoke puffs
  if (chimney) {
    const cx = left + w - 24;
    const cy = top - 20;
    ctx.fillStyle = '#8b5748';
    ctx.fillRect(cx, cy, 14, 22);
    ctx.strokeStyle = '#4a3022';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, 14, 22);
    for (let i = 0; i < 3; i++) {
      const cycle = (timeSec * 0.45 + i * 0.33) % 1;
      const sx = cx + 7 + Math.sin(timeSec * 1.4 + i) * 6 + cycle * 12;
      const sy = cy - 6 - cycle * 32;
      const r = 5 + cycle * 7;
      ctx.fillStyle = `rgba(255, 255, 255, ${(1 - cycle) * 0.52})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWindmill(ctx, b, timeSec) {
  const { x, y, roof, wall } = b;
  // Ground shadow
  ctx.fillStyle = 'rgba(20, 35, 20, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x + 10, y + 32, 46, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tapered tower
  ctx.fillStyle = wall;
  ctx.beginPath();
  ctx.moveTo(x - 32, y + 32);
  ctx.lineTo(x - 21, y - 48);
  ctx.lineTo(x + 21, y - 48);
  ctx.lineTo(x + 32, y + 32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6f5a44';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Door & window
  ctx.fillStyle = '#7e4e2a';
  drawRoundedRectPath(ctx, x - 10, y + 8, 20, 24, 4);
  ctx.fill();
  ctx.fillStyle = '#ffe57f';
  ctx.beginPath();
  ctx.arc(x, y - 16, 8, 0, Math.PI * 2);
  ctx.fill();

  // Conical red roof
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 28, y - 46);
  ctx.lineTo(x, y - 82);
  ctx.lineTo(x + 28, y - 46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4f2920';
  ctx.stroke();

  // Rotating 4 lattice sails
  ctx.save();
  ctx.translate(x, y - 44);
  ctx.rotate(timeSec * 0.85);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI * 0.5);
    ctx.fillStyle = '#6e4726';
    ctx.fillRect(-3, -64, 6, 64);
    ctx.fillStyle = '#fff5dc';
    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 2;
    ctx.fillRect(3, -60, 17, 44);
    ctx.strokeRect(3, -60, 17, 44);
  }
  ctx.fillStyle = '#d99b26';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCastle(ctx, b, timeSec) {
  const { x, y, w, h, roof, wall } = b;
  const left = x - w * 0.5;
  const top = y - h * 0.5;
  // Ground shadow
  ctx.fillStyle = 'rgba(20, 30, 40, 0.26)';
  drawRoundedRectPath(ctx, left + 10, top + 12, w, h, 10);
  ctx.fill();

  // Main keep wall
  ctx.fillStyle = wall;
  ctx.fillRect(left + 14, top + 8, w - 28, h - 8);
  ctx.strokeStyle = '#5c6a7a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(left + 14, top + 8, w - 28, h - 8);

  // Battlements along top wall
  for (let bx = left + 18; bx < left + w - 24; bx += 22) {
    ctx.fillStyle = '#dce2e8';
    ctx.fillRect(bx, top - 2, 13, 12);
    ctx.strokeRect(bx, top - 2, 13, 12);
  }

  // Grand arched gatehouse
  ctx.fillStyle = '#533b2a';
  drawRoundedRectPath(ctx, x - 20, y + h * 0.5 - 38, 40, 38, 18);
  ctx.fill();
  ctx.strokeStyle = '#8b96a3';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Central keep tower + roof
  ctx.fillStyle = '#dde3ea';
  ctx.fillRect(x - 32, top - 44, 64, 52);
  ctx.strokeStyle = '#5c6a7a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x - 32, top - 44, 64, 52);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 38, top - 44);
  ctx.lineTo(x, top - 88);
  ctx.lineTo(x + 38, top - 44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 4 corner turrets with conical roofs & fluttering pennants
  const turrets = [
    [left + 14, top + 10],
    [left + w - 14, top + 10],
    [left + 14, top + h - 8],
    [left + w - 14, top + h - 8],
  ];
  for (const [tx, ty] of turrets) {
    ctx.fillStyle = '#dfe5ec';
    ctx.fillRect(tx - 16, ty - 38, 32, 46);
    ctx.strokeStyle = '#5c6a7a';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(tx - 16, ty - 38, 32, 46);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(tx - 20, ty - 38);
    ctx.lineTo(tx, ty - 66);
    ctx.lineTo(tx + 20, ty - 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Flag
    const wave = Math.sin(timeSec * 4 + tx) * 3;
    ctx.fillStyle = '#e84838';
    ctx.beginPath();
    ctx.moveTo(tx, ty - 78);
    ctx.lineTo(tx + 18, ty - 73 + wave);
    ctx.lineTo(tx, ty - 67);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLighthouse(ctx, b, timeSec) {
  const { x, y } = b;
  // Ground shadow
  ctx.fillStyle = 'rgba(20, 35, 35, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 14, y + 26, 44, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rotating golden light beam
  ctx.save();
  ctx.translate(x, y - 92);
  const beamAngle = timeSec * 0.6;
  ctx.rotate(beamAngle);
  const beamGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, 260);
  beamGrad.addColorStop(0, 'rgba(255, 240, 150, 0.55)');
  beamGrad.addColorStop(1, 'rgba(255, 230, 120, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 260, -0.26, 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Striped tapered lighthouse tower
  const bands = 5;
  for (let i = 0; i < bands; i++) {
    const t0 = i / bands;
    const t1 = (i + 1) / bands;
    const y0 = y + 26 - t0 * 112;
    const y1 = y + 26 - t1 * 112;
    const w0 = 28 - t0 * 12;
    const w1 = 28 - t1 * 12;
    ctx.fillStyle = i % 2 === 0 ? '#f8f4ea' : '#e04838';
    ctx.beginPath();
    ctx.moveTo(x - w0, y0);
    ctx.lineTo(x - w1, y1);
    ctx.lineTo(x + w1, y1);
    ctx.lineTo(x + w0, y0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a3b2e';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Gallery deck + glowing lantern room + red cap
  ctx.fillStyle = '#334455';
  ctx.fillRect(x - 21, y - 89, 42, 7);
  ctx.fillStyle = '#ffec85';
  ctx.fillRect(x - 14, y - 107, 28, 18);
  ctx.strokeStyle = '#334455';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 14, y - 107, 28, 18);
  ctx.fillStyle = '#d94436';
  ctx.beginPath();
  ctx.moveTo(x - 19, y - 107);
  ctx.lineTo(x, y - 126);
  ctx.lineTo(x + 19, y - 107);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawMountainPeak(ctx, p) {
  const { x, y, size, snow } = p;
  const h = size * 1.05;
  // Shadow
  ctx.fillStyle = 'rgba(30, 42, 58, 0.22)';
  ctx.beginPath();
  ctx.ellipse(x + 14, y + 6, size * 0.72, size * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Left sunlit stone face
  ctx.fillStyle = '#8b99ab';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.72, y);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + size * 0.12, y);
  ctx.closePath();
  ctx.fill();

  // Right shaded stone face
  ctx.fillStyle = '#6c7a8d';
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + size * 0.72, y);
  ctx.lineTo(x + size * 0.12, y);
  ctx.closePath();
  ctx.fill();

  if (snow) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x - size * 0.29, y - h * 0.56);
    ctx.lineTo(x - size * 0.1, y - h * 0.62);
    ctx.lineTo(x + size * 0.04, y - h * 0.52);
    ctx.lineTo(x + size * 0.28, y - h * 0.58);
    ctx.closePath();
    ctx.fill();
  }
}

function drawProp(ctx, p, timeSec) {
  const { kind, x, y } = p;
  if (kind === 'peak') {
    drawMountainPeak(ctx, p);
    return;
  }
  if (kind === 'pine') {
    const s = p.scale;
    ctx.fillStyle = 'rgba(20, 45, 20, 0.2)';
    ctx.beginPath();
    ctx.ellipse(x + 5, y + 3, 22 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6e4729';
    ctx.fillRect(x - 4 * s, y - 14 * s, 8 * s, 16 * s);
    const layers = [
      { dy: -12, w: 26, h: 30, col: '#2b7d42' },
      { dy: -28, w: 22, h: 28, col: '#34924c' },
      { dy: -44, w: 16, h: 25, col: '#40a858' },
    ];
    for (const l of layers) {
      ctx.fillStyle = l.col;
      ctx.beginPath();
      ctx.moveTo(x - l.w * s, y + l.dy * s);
      ctx.lineTo(x, y + (l.dy - l.h) * s);
      ctx.lineTo(x + l.w * s, y + l.dy * s);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  if (kind === 'oak') {
    const s = p.scale;
    ctx.fillStyle = 'rgba(20, 45, 20, 0.2)';
    ctx.beginPath();
    ctx.ellipse(x + 6, y + 3, 26 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#734a2b';
    ctx.fillRect(x - 5 * s, y - 20 * s, 10 * s, 22 * s);
    ctx.fillStyle = p.tint > 0.5 ? '#3ca045' : '#4ab14e';
    ctx.beginPath();
    ctx.arc(x, y - 34 * s, 23 * s, 0, Math.PI * 2);
    ctx.arc(x - 14 * s, y - 25 * s, 16 * s, 0, Math.PI * 2);
    ctx.arc(x + 14 * s, y - 25 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,210,0.22)';
    ctx.beginPath();
    ctx.arc(x - 6 * s, y - 40 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (kind === 'palm') {
    const s = p.scale;
    ctx.fillStyle = 'rgba(20, 45, 20, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x + 6, y + 3, 20 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 6 * s, y - 24 * s, x + 2 * s, y - 44 * s);
    ctx.stroke();
    ctx.fillStyle = '#43a84a';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.ellipse(
        x + 2 * s + Math.cos(a) * 14 * s,
        y - 44 * s + Math.sin(a) * 8 * s,
        15 * s,
        5 * s,
        a,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    return;
  }
  if (kind === 'sunflower') {
    const s = p.scale;
    const sway = Math.sin(timeSec * 2.2 + p.phase) * 3;
    ctx.strokeStyle = '#428733';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sway, y - 22 * s);
    ctx.stroke();
    const hx = x + sway;
    const hy = y - 23 * s;
    ctx.fillStyle = '#ffd52e';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(hx + Math.cos(a) * 7 * s, hy + Math.sin(a) * 7 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5c3818';
    ctx.beginPath();
    ctx.arc(hx, hy, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (kind === 'wheat') {
    const s = p.scale;
    const sway = Math.sin(timeSec * 2.5 + p.phase) * 3.5;
    ctx.strokeStyle = '#e7b93c';
    ctx.lineWidth = 2.6 * s;
    for (const dx of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y);
      ctx.lineTo(x + dx + sway, y - 16 * s);
      ctx.stroke();
    }
    return;
  }
  if (kind === 'flowers') {
    const s = p.scale;
    ctx.fillStyle = p.color;
    for (const [dx, dy] of [[-5, -2], [4, -4], [0, 3]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, 3.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (kind === 'rock') {
    const s = p.scale;
    ctx.fillStyle = 'rgba(20,30,30,0.2)';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 3, 18 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b95a2';
    ctx.beginPath();
    ctx.ellipse(x, y - 4 * s, 16 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9b3c0';
    ctx.beginPath();
    ctx.ellipse(x - 4 * s, y - 7 * s, 8 * s, 5 * s, -0.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (kind === 'fence') {
    ctx.fillStyle = '#a86f3b';
    ctx.fillRect(x - 18, y - 10, 36, 5);
    ctx.fillRect(x - 18, y - 2, 36, 5);
    ctx.fillStyle = '#875529';
    ctx.fillRect(x - 17, y - 16, 6, 20);
    ctx.fillRect(x + 11, y - 16, 6, 20);
    return;
  }
  if (kind === 'hay') {
    ctx.fillStyle = 'rgba(20,30,20,0.2)';
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 4, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e7bd42';
    drawRoundedRectPath(ctx, x - 15, y - 15, 30, 20, 7);
    ctx.fill();
    ctx.strokeStyle = '#b48723';
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }
  if (kind === 'crate') {
    ctx.fillStyle = '#b87c42';
    ctx.fillRect(x - 12, y - 18, 24, 20);
    ctx.strokeStyle = '#6c431c';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 12, y - 18, 24, 20);
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 18);
    ctx.lineTo(x + 12, y + 2);
    ctx.stroke();
    return;
  }
  if (kind === 'signpost') {
    // Ground shadow
    ctx.fillStyle = 'rgba(20, 35, 20, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 4, 18, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden post
    ctx.fillStyle = '#7c4b23';
    ctx.strokeStyle = '#3f240e';
    ctx.lineWidth = 2.2;
    drawRoundedRectPath(ctx, x - 4.5, y - 54, 9, 56, 3);
    ctx.fill();
    ctx.stroke();

    // Upper directional board: Castle (angled slightly up-right)
    ctx.save();
    ctx.translate(x, y - 40);
    ctx.rotate(-0.1);
    ctx.fillStyle = '#f4dda9';
    ctx.beginPath();
    ctx.moveTo(-24, -9);
    ctx.lineTo(30, -9);
    ctx.lineTo(41, 0);
    ctx.lineTo(30, 9);
    ctx.lineTo(-24, 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a3415';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#3b210b';
    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Castle', 5, 0.5);
    ctx.restore();

    // Lower directional board: Harbor (pointing east/right)
    ctx.save();
    ctx.translate(x, y - 20);
    ctx.fillStyle = '#ecd093';
    ctx.beginPath();
    ctx.moveTo(-24, -9);
    ctx.lineTo(31, -9);
    ctx.lineTo(42, 0);
    ctx.lineTo(31, 9);
    ctx.lineTo(-24, 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a3415';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#3b210b';
    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Harbor', 5, 0.5);
    ctx.restore();
  }
}

function drawBeacon(ctx, beacon, isLit, isNextTarget, timeSec) {
  const { x, y } = beacon;
  // Ground shadow
  ctx.fillStyle = 'rgba(20, 25, 25, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 6, 26, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm radiating glow
  const glowR = isLit ? 92 + Math.sin(timeSec * 4) * 8 : isNextTarget ? 65 + Math.sin(timeSec * 5) * 10 : 40;
  const grad = ctx.createRadialGradient(x, y - 34, 4, x, y - 34, glowR);
  if (isLit) {
    grad.addColorStop(0, 'rgba(255, 245, 160, 0.85)');
    grad.addColorStop(0.5, 'rgba(255, 175, 45, 0.42)');
    grad.addColorStop(1, 'rgba(255, 150, 20, 0)');
  } else {
    grad.addColorStop(0, 'rgba(255, 220, 110, 0.55)');
    grad.addColorStop(1, 'rgba(255, 200, 80, 0)');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y - 34, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Stone pedestal
  ctx.fillStyle = '#9aa4b0';
  drawRoundedRectPath(ctx, x - 18, y - 14, 36, 18, 4);
  ctx.fill();
  ctx.strokeStyle = '#58626e';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Iron pillar & lantern cage
  ctx.fillStyle = '#404a54';
  ctx.fillRect(x - 6, y - 40, 12, 28);
  ctx.fillStyle = isLit ? '#ffd84d' : '#f4c76b';
  drawRoundedRectPath(ctx, x - 13, y - 58, 26, 22, 5);
  ctx.fill();
  ctx.strokeStyle = '#2d353d';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Roof cap
  ctx.fillStyle = '#333c45';
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 57);
  ctx.lineTo(x, y - 73);
  ctx.lineTo(x + 18, y - 57);
  ctx.closePath();
  ctx.fill();

  // Blazing flame when lit!
  if (isLit) {
    const flicker = Math.sin(timeSec * 12) * 3;
    ctx.fillStyle = '#ff6d1f';
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 42);
    ctx.quadraticCurveTo(x, y - 72 - flicker, x + 10, y - 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff59d';
    ctx.beginPath();
    ctx.arc(x, y - 48, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCoin(ctx, coin, timeSec) {
  const bob = Math.sin(timeSec * 4 + coin.id) * 4;
  const spinW = 6 + Math.abs(Math.cos(timeSec * 3.5 + coin.id)) * 7;
  ctx.fillStyle = 'rgba(20, 30, 10, 0.2)';
  ctx.beginPath();
  ctx.ellipse(coin.x, coin.y + 8, 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Halo
  ctx.fillStyle = 'rgba(255, 224, 70, 0.35)';
  ctx.beginPath();
  ctx.arc(coin.x, coin.y - 10 + bob, 16, 0, Math.PI * 2);
  ctx.fill();

  // Gold coin body
  ctx.fillStyle = '#ffd028';
  ctx.strokeStyle = '#b36b00';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(coin.x, coin.y - 10 + bob, spinW, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Shine
  ctx.fillStyle = '#fff8b8';
  ctx.beginPath();
  ctx.arc(coin.x - spinW * 0.25, coin.y - 14 + bob, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawStandingStones(ctx, x, y, timeSec, glowAlpha) {
  ctx.fillStyle = 'rgba(40, 75, 45, 0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y, 74, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const sx = x + Math.cos(a) * 62;
    const sy = y + Math.sin(a) * 40;
    const h = 36 + (i % 2) * 10;
    ctx.fillStyle = 'rgba(20, 30, 25, 0.24)';
    ctx.beginPath();
    ctx.ellipse(sx + 4, sy + 4, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7e8a93';
    ctx.strokeStyle = '#475159';
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, sx - 10, sy - h, 20, h + 4, 6);
    ctx.fill();
    ctx.stroke();

    // Glowing rune mark on stone
    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 3 + i);
    ctx.fillStyle = `rgba(110, 235, 255, ${(0.35 + glowAlpha * 0.65) * pulse})`;
    ctx.beginPath();
    ctx.arc(sx, sy - h * 0.55, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWaterfall(ctx, x, y, timeSec, isDay) {
  // Cliff ledge behind falls
  ctx.fillStyle = '#6f7c8a';
  drawRoundedRectPath(ctx, x - 72, y - 105, 144, 64, 14);
  ctx.fill();
  ctx.fillStyle = '#8b99ab';
  drawRoundedRectPath(ctx, x - 64, y - 105, 128, 34, 10);
  ctx.fill();

  // Plunge pool foam
  const foamPulse = Math.sin(timeSec * 5) * 3;
  ctx.fillStyle = 'rgba(215, 246, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 54 + foamPulse, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cascading water streams
  const grad = ctx.createLinearGradient(x, y - 78, x, y + 12);
  grad.addColorStop(0, '#72d4ff');
  grad.addColorStop(0.5, '#bcefff');
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(x - 32, y - 78, 64, 88);

  // Animated vertical streak highlights
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    const sy = ((timeSec * 80 + i * 19) % 72);
    ctx.beginPath();
    ctx.moveTo(x + i * 11, y - 74 + sy);
    ctx.lineTo(x + i * 11, y - 58 + sy);
    ctx.stroke();
  }

  // Mist puffs
  for (let i = -1; i <= 1; i++) {
    const mx = x + i * 24 + Math.sin(timeSec * 2 + i) * 5;
    const my = y + 8 + Math.cos(timeSec * 2.5 + i) * 3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(mx, my, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shimmering rainbow in the mist during daytime
  if (isDay) {
    const colors = ['rgba(255,95,95,0.45)', 'rgba(255,190,65,0.45)', 'rgba(255,240,85,0.45)', 'rgba(95,220,130,0.45)', 'rgba(90,185,255,0.45)'];
    colors.forEach((col, idx) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(x + 6, y + 4, 46 - idx * 3.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    });
  }
}

function drawWatchtower(ctx, x, y, timeSec) {
  ctx.fillStyle = 'rgba(20, 30, 25, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 8, y + 12, 42, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crumbling stone tower
  ctx.fillStyle = '#9aa3ad';
  ctx.strokeStyle = '#535c66';
  ctx.lineWidth = 2.4;
  drawRoundedRectPath(ctx, x - 26, y - 66, 52, 78, 6);
  ctx.fill();
  ctx.stroke();

  // Broken battlements & ivy
  ctx.fillStyle = '#b4bcc6';
  ctx.fillRect(x - 28, y - 74, 16, 12);
  ctx.fillRect(x + 12, y - 70, 16, 8);
  ctx.fillStyle = '#479c4c';
  ctx.beginPath();
  ctx.arc(x - 16, y - 24, 10, 0, Math.PI * 2);
  ctx.arc(x - 8, y - 14, 8, 0, Math.PI * 2);
  ctx.arc(x + 14, y - 42, 9, 0, Math.PI * 2);
  ctx.fill();

  // Banner
  const wave = Math.sin(timeSec * 3.8) * 3;
  ctx.strokeStyle = '#5e4326';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 68);
  ctx.lineTo(x + 18, y - 96);
  ctx.stroke();
  ctx.fillStyle = '#e06d2b';
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 96);
  ctx.lineTo(x + 40, y - 90 + wave);
  ctx.lineTo(x + 18, y - 84);
  ctx.closePath();
  ctx.fill();
}

function drawCrystalGrotto(ctx, x, y, timeSec) {
  // Rocky hill mound
  ctx.fillStyle = '#6c7785';
  ctx.beginPath();
  ctx.ellipse(x, y - 16, 62, 42, 0, Math.PI, 0);
  ctx.lineTo(x + 62, y + 6);
  ctx.lineTo(x - 62, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#444c57';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Dark cavern arch
  ctx.fillStyle = '#1f2533';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 28, 28, 0, Math.PI, 0);
  ctx.lineTo(x + 28, y + 6);
  ctx.lineTo(x - 28, y + 6);
  ctx.closePath();
  ctx.fill();

  // Glowing cyan & amethyst crystals framing entrance
  const pulse = 0.75 + 0.25 * Math.sin(timeSec * 3.5);
  const crystals = [
    [-34, 2, -0.35, 18, '#5ef2ff'],
    [-26, 6, -0.15, 13, '#b87cff'],
    [32, 3, 0.35, 19, '#5ef2ff'],
    [24, 6, 0.15, 14, '#b87cff'],
  ];
  for (const [dx, dy, ang, h, col] of crystals) {
    ctx.save();
    ctx.translate(x + dx, y + dy);
    ctx.rotate(ang);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = col;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(0, -h);
    ctx.lineTo(5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawVillageWell(ctx, w) {
  const { x, y } = w;
  ctx.fillStyle = 'rgba(20, 30, 20, 0.22)';
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 8, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stone base
  ctx.fillStyle = '#9aa5b1';
  ctx.strokeStyle = '#58626e';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, x - 18, y - 10, 36, 18, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#48b2e8';
  ctx.beginPath();
  ctx.ellipse(x, y - 10, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Timber posts & roof
  ctx.fillStyle = '#6f4825';
  ctx.fillRect(x - 15, y - 34, 4, 24);
  ctx.fillRect(x + 11, y - 34, 4, 24);
  ctx.fillStyle = '#b94c38';
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 32);
  ctx.lineTo(x, y - 48);
  ctx.lineTo(x + 22, y - 32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawBerryBush(ctx, b, picked) {
  const { x, y } = b;
  ctx.fillStyle = 'rgba(20, 35, 20, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 4, 17, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#368a44';
  ctx.beginPath();
  ctx.arc(x - 7, y - 5, 10, 0, Math.PI * 2);
  ctx.arc(x + 7, y - 5, 10, 0, Math.PI * 2);
  ctx.arc(x, y - 11, 11, 0, Math.PI * 2);
  ctx.fill();

  if (!picked) {
    ctx.fillStyle = '#ff4d6d';
    for (const [dx, dy] of [[-6, -7], [5, -9], [0, -3], [-2, -13], [8, -3]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSunpetal(ctx, sp, timeSec) {
  const { x, y } = sp;
  const bob = Math.sin(timeSec * 3.5 + x) * 2.5;
  ctx.fillStyle = 'rgba(255, 200, 60, 0.32)';
  ctx.beginPath();
  ctx.arc(x, y - 10 + bob, 17, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3e8c33';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + 4);
  ctx.lineTo(x, y - 10 + bob);
  ctx.stroke();

  ctx.fillStyle = '#ff9f1c';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + timeSec * 0.6;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 6.5, y - 12 + bob + Math.sin(a) * 6.5, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff394';
  ctx.beginPath();
  ctx.arc(x, y - 12 + bob, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawSecret(ctx, sc, found, timeSec) {
  const { x, y, kind } = sc;
  if (kind === 'chest') {
    ctx.fillStyle = 'rgba(20, 25, 20, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y + 5, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = found ? '#8e6239' : '#b87635';
    ctx.strokeStyle = '#4a2b10';
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, x - 13, y - 14, 26, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd538';
    ctx.fillRect(x - 13, y - 7, 26, 3.5);
    ctx.fillRect(x - 3, y - 10, 6, 7);
    if (!found) {
      const shimmer = 0.5 + 0.5 * Math.sin(timeSec * 5);
      ctx.fillStyle = `rgba(255, 235, 110, ${shimmer * 0.55})`;
      ctx.beginPath();
      ctx.arc(x, y - 8, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 4);
    ctx.fillStyle = kind === 'relic' ? `rgba(170, 225, 255, ${0.45 * pulse})` : `rgba(195, 130, 255, ${0.45 * pulse})`;
    ctx.beginPath();
    ctx.arc(x, y - 8, 16, 0, Math.PI * 2);
    ctx.fill();
    if (!found) {
      ctx.fillStyle = kind === 'relic' ? '#9be8ff' : '#d28eff';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y - 18);
      ctx.lineTo(x + 8, y - 8);
      ctx.lineTo(x, y + 2);
      ctx.lineTo(x - 8, y - 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
}

export function collectWorldRenderables(state, cam, timeSec, dayPhase = { glowAlpha: 0, isNight: false, isDusk: false }) {
  const items = [];
  const pad = 260;

  for (const b of BUILDINGS) {
    if (b.x < cam.left - pad || b.x > cam.right + pad || b.y < cam.top - pad || b.y > cam.bottom + pad) continue;
    items.push({
      y: b.y + b.h * 0.45,
      draw: (ctx) => {
        if (b.kind === 'cottage') drawCottage(ctx, b, timeSec);
        else if (b.kind === 'windmill') drawWindmill(ctx, b, timeSec);
        else if (b.kind === 'castle') drawCastle(ctx, b, timeSec);
        else if (b.kind === 'lighthouse') drawLighthouse(ctx, b, timeSec);
      },
    });
  }

  for (const p of SCENERY_PROPS) {
    if (p.x < cam.left - pad || p.x > cam.right + pad || p.y < cam.top - pad || p.y > cam.bottom + pad) continue;
    items.push({ y: p.y, draw: (ctx) => drawProp(ctx, p, timeSec) });
  }

  // New POIs
  items.push({ y: 1520, draw: (ctx) => drawStandingStones(ctx, 290, 1520, timeSec, dayPhase.glowAlpha || 0) });
  items.push({ y: 895, draw: (ctx) => drawWaterfall(ctx, 1460, 880, timeSec, !dayPhase.isNight) });
  items.push({ y: 955, draw: (ctx) => drawWatchtower(ctx, 1740, 945, timeSec) });
  items.push({ y: 830, draw: (ctx) => drawCrystalGrotto(ctx, 780, 825, timeSec) });
  items.push({ y: VILLAGE_WELL.y, draw: (ctx) => drawVillageWell(ctx, VILLAGE_WELL) });

  for (const b of BERRY_BUSHES) {
    if (b.x < cam.left - 80 || b.x > cam.right + 80 || b.y < cam.top - 80 || b.y > cam.bottom + 80) continue;
    const picked = state.pickedBerries && state.pickedBerries.has(b.id);
    items.push({ y: b.y, draw: (ctx) => drawBerryBush(ctx, b, picked) });
  }

  for (const sp of SUNPETALS) {
    if (state.collectedSunpetals && state.collectedSunpetals.has(sp.id)) continue;
    if (sp.x < cam.left - 80 || sp.x > cam.right + 80 || sp.y < cam.top - 80 || sp.y > cam.bottom + 80) continue;
    items.push({ y: sp.y, draw: (ctx) => drawSunpetal(ctx, sp, timeSec) });
  }

  for (const sc of SECRETS) {
    if (sc.x < cam.left - 80 || sc.x > cam.right + 80 || sc.y < cam.top - 80 || sc.y > cam.bottom + 80) continue;
    const found = state.foundSecrets && state.foundSecrets.has(sc.id);
    items.push({ y: sc.y + 4, draw: (ctx) => drawSecret(ctx, sc, found, timeSec) });
  }

  for (const bc of BEACONS) {
    if (bc.x < cam.left - pad || bc.x > cam.right + pad || bc.y < cam.top - pad || bc.y > cam.bottom + pad) continue;
    const isLit = state.litBeacons.has(bc.id);
    const isNext = state.nextBeacon && state.nextBeacon.id === bc.id;
    items.push({ y: bc.y, draw: (ctx) => drawBeacon(ctx, bc, isLit, isNext, timeSec) });
  }

  for (const coin of COINS) {
    if (state.collectedCoins.has(coin.id)) continue;
    if (coin.x < cam.left - 80 || coin.x > cam.right + 80 || coin.y < cam.top - 80 || coin.y > cam.bottom + 80) continue;
    items.push({ y: coin.y, draw: (ctx) => drawCoin(ctx, coin, timeSec) });
  }

  return items;
}

export function renderCloudsAndBirds(ctx, clouds, birds, cam, timeSec, rainIntensity = 0) {
  // Drifting birds
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const bird of birds) {
    if (bird.x < cam.left - 60 || bird.x > cam.right + 60 || bird.y < cam.top - 60 || bird.y > cam.bottom + 60) continue;
    const flap = Math.sin(timeSec * 8 + bird.phase) * 5;
    ctx.strokeStyle = bird.isGull ? '#ffffff' : '#2c3d4d';
    ctx.beginPath();
    ctx.moveTo(bird.x - 9, bird.y + flap);
    ctx.quadraticCurveTo(bird.x - 4, bird.y - 4, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + 4, bird.y - 4, bird.x + 9, bird.y + flap);
    ctx.stroke();
  }

  // Soft high clouds & clear soft shadows on the ground
  const shadowAlpha = 0.11 + rainIntensity * 0.05;
  const cloudAlpha = 0.44 + rainIntensity * 0.22;
  const cloudTint = rainIntensity > 0.3 ? '210, 222, 236' : '255, 255, 255';
  for (const c of clouds) {
    if (c.x < cam.left - 220 || c.x > cam.right + 220 || c.y < cam.top - 220 || c.y > cam.bottom + 220) continue;
    const s = c.scale;
    ctx.fillStyle = `rgba(18, 34, 52, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(c.x + 30, c.y + 68, 72 * s, 28 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${cloudTint}, ${cloudAlpha})`;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 34 * s, 0, Math.PI * 2);
    ctx.arc(c.x - 32 * s, c.y + 8 * s, 24 * s, 0, Math.PI * 2);
    ctx.arc(c.x + 34 * s, c.y + 8 * s, 26 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderFirefliesAndRainSplashes(ctx, state, cam, timeSec, dayPhase) {
  // Fireflies gather at Whispering Stones & village at dusk/night
  const ffAlpha = Math.max(0, dayPhase.glowAlpha - 0.15);
  if (ffAlpha > 0.05 && state.fireflies) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of state.fireflies) {
      const fx = f.homeX + Math.sin(timeSec * f.speed + f.phase) * 18;
      const fy = f.homeY + Math.cos(timeSec * (f.speed * 1.3) + f.phase) * 14;
      if (fx < cam.left - 30 || fx > cam.right + 30 || fy < cam.top - 30 || fy > cam.bottom + 30) continue;
      const blink = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 2.8 + f.phase));
      const r = f.atStones ? 13 : 10;
      const grad = ctx.createRadialGradient(fx, fy, 1, fx, fy, r);
      grad.addColorStop(0, `rgba(220, 255, 130, ${0.85 * ffAlpha * blink})`);
      grad.addColorStop(1, 'rgba(180, 255, 90, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Soft rain splash rings on ground/water
  const w = state.weather;
  if (w && w.intensity > 0.03) {
    ctx.save();
    ctx.strokeStyle = `rgba(225, 245, 255, ${0.42 * w.intensity})`;
    ctx.lineWidth = 1.6;
    for (const sp of w.splashes) {
      if (sp.life <= 0) continue;
      ctx.globalAlpha = (sp.life / sp.maxLife) * 0.7;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sp.r, sp.r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function getLandmarkWorldLabelPos(lm) {
  if (lm.id === 'castle') return { x: lm.x, y: lm.y - 214 };
  if (lm.id === 'lighthouse') return { x: lm.x, y: lm.y - 160 };
  if (lm.id === 'windmill') return { x: lm.x - 25, y: lm.y - 165 };
  if (lm.id === 'village') return { x: lm.x - 20, y: lm.y - 252 };
  if (lm.id === 'harbor') return { x: 2725, y: 1525 };
  return { x: lm.x, y: lm.y - 78 };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function renderTopLabels(ctx, screenW, screenH, cam, zoom, state) {
  const toScreenX = (wx) => screenW * 0.5 + (wx - cam.x) * zoom;
  const toScreenY = (wy) => screenH * 0.5 + (wy - cam.y) * zoom;

  const hudBoxes = [
    { x: 14, y: 12, w: 378, h: 124 }, // Top-left status card
    { x: screenW - 370, y: 12, w: 356, h: 92 }, // Top-right score & buttons
    { x: screenW - 234, y: screenH - 180, w: 222, h: 170 }, // Bottom-right minimap
    { x: 14, y: screenH - 64, w: 460, h: 52 }, // Bottom-left controls pill
  ];
  if ((state.bannerTimer > 0 && state.bannerText) || state.showTitleBanner) {
    hudBoxes.push({ x: screenW * 0.5 - 230, y: 12, w: 460, h: 72 });
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const placed = [];
  const labelSpecs = [];

  for (const lm of LANDMARKS) {
    if (lm.x < cam.left + 20 || lm.x > cam.right - 20 || lm.y < cam.top + 10 || lm.y > cam.bottom - 20) continue;
    const pos = getLandmarkWorldLabelPos(lm);
    const discovered = state.discovered.has(lm.id);
    labelSpecs.push({
      kind: 'landmark',
      text: lm.name,
      font: '800 15px system-ui, -apple-system, sans-serif',
      sx: toScreenX(pos.x),
      sy: toScreenY(pos.y),
      fallbackSy: null,
      ph: 28,
      padX: 24,
      radius: 14,
      bg: discovered ? '#fff8e6' : '#f7f1e3',
      border: discovered ? '#d48a1c' : '#8c7252',
      borderW: 2.2,
      textColor: '#3b2816',
    });
  }

  for (const v of VILLAGERS) {
    if (v.x < cam.left + 20 || v.x > cam.right - 20 || v.y < cam.top + 10 || v.y > cam.bottom - 20) continue;
    labelSpecs.push({
      kind: 'villager',
      text: v.name,
      font: '700 13px system-ui, -apple-system, sans-serif',
      sx: toScreenX(v.x),
      sy: toScreenY(v.y - 80),
      fallbackSy: toScreenY(v.y + 22),
      ph: 24,
      padX: 18,
      radius: 12,
      bg: '#fff9eb',
      border: '#9c6b32',
      borderW: 1.8,
      textColor: '#3c2a17',
    });
  }

  for (const item of labelSpecs) {
    ctx.font = item.font;
    const pw = Math.ceil(ctx.measureText(item.text).width + item.padX);
    const ph = item.ph;

    let sx = Math.max(12 + pw * 0.5, Math.min(screenW - 12 - pw * 0.5, item.sx));
    let sy = item.sy;
    if (sy - ph * 0.5 < 12 && item.fallbackSy !== null) {
      sy = item.fallbackSy;
    }
    sy = Math.max(12 + ph * 0.5, Math.min(screenH - 12 - ph * 0.5, sy));

    // Nudge clear of HUD panels
    for (let pass = 0; pass < 3; pass++) {
      const box = { x: sx - pw * 0.5, y: sy - ph * 0.5, w: pw, h: ph };
      for (const hud of hudBoxes) {
        if (rectsOverlap(box, hud)) {
          if (hud.y < screenH * 0.5) {
            sy = hud.y + hud.h + ph * 0.5 + 8;
          } else {
            sy = hud.y - ph * 0.5 - 8;
          }
          box.y = sy - ph * 0.5;
        }
      }
      // Nudge clear of previously placed labels
      for (const prev of placed) {
        if (rectsOverlap(box, prev)) {
          sy = prev.y + prev.h + ph * 0.5 + 6;
          if (sy + ph * 0.5 > screenH - 12) {
            sy = prev.y - ph * 0.5 - 6;
          }
          box.y = sy - ph * 0.5;
        }
      }
      sy = Math.max(12 + ph * 0.5, Math.min(screenH - 12 - ph * 0.5, sy));
    }

    const finalRect = { x: sx - pw * 0.5, y: sy - ph * 0.5, w: pw, h: ph };
    placed.push(finalRect);

    ctx.fillStyle = item.bg;
    drawRoundedRectPath(ctx, finalRect.x, finalRect.y, pw, ph, item.radius);
    ctx.fill();
    ctx.strokeStyle = item.border;
    ctx.lineWidth = item.borderW;
    ctx.stroke();

    ctx.fillStyle = item.textColor;
    ctx.fillText(item.text, sx, sy + 0.5);
  }

  // Active villager speech bubble only if dialog box is not open
  if (!state.dialog && state.activeVillagerId && state.talkTimer > 0) {
    const v = VILLAGERS.find((item) => item.id === state.activeVillagerId);
    if (v) {
      ctx.font = '600 14px system-ui, -apple-system, sans-serif';
      const bw = Math.min(310, ctx.measureText(v.line).width + 28);
      const bh = 42;
      let sx = toScreenX(v.x);
      let sy = toScreenY(v.y - 118);
      sx = Math.max(14 + bw * 0.5, Math.min(screenW - 14 - bw * 0.5, sx));
      sy = Math.max(14 + bh * 0.5, Math.min(screenH - 14 - bh * 0.5, sy));
      ctx.fillStyle = '#fffcf0';
      drawRoundedRectPath(ctx, sx - bw * 0.5, sy - bh * 0.5, bw, bh, 12);
      ctx.fill();
      ctx.strokeStyle = '#c47b27';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#332211';
      ctx.fillText(v.line, sx, sy + 0.5, bw - 18);
    }
  }

  ctx.restore();
}

export function renderAtmosphereOverlay(ctx, width, height, dayPhase, state, cam, zoom, timeSec) {
  const rain = state.weather ? state.weather.intensity : 0;

  // 1. Day/Night + Rain color grading (night remains rich indigo & readable, never murky)
  if (dayPhase.darkness > 0.01) {
    const [r, g, b] = dayPhase.tint;
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${dayPhase.darkness.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }
  if (rain > 0.02) {
    ctx.fillStyle = `rgba(38, 56, 86, ${(rain * 0.16).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Top sky atmospheric wash & twinkling night stars
  const topSky = ctx.createLinearGradient(0, 0, 0, 145);
  if (dayPhase.isNight) {
    topSky.addColorStop(0, 'rgba(12, 22, 60, 0.55)');
  } else if (dayPhase.isDusk || dayPhase.phaseName === 'Dawn') {
    topSky.addColorStop(0, 'rgba(255, 166, 92, 0.36)');
  } else {
    topSky.addColorStop(0, rain > 0.3 ? 'rgba(128, 155, 185, 0.28)' : 'rgba(175, 228, 255, 0.22)');
  }
  topSky.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topSky;
  ctx.fillRect(0, 0, width, 145);

  if (dayPhase.starAlpha > 0.05 && rain < 0.7) {
    ctx.save();
    for (const st of NIGHT_STARS) {
      const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 2.5 + st.phase);
      ctx.fillStyle = `rgba(240, 248, 255, ${dayPhase.starAlpha * twinkle * (1 - rain * 0.6) * (1 - st.y / 240)})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Warm additive-feel radial glows at dusk/night for hero lantern, beacons, cottages, lighthouse & grotto
  const ga = dayPhase.glowAlpha;
  if (ga > 0.08) {
    const toSX = (wx) => width * 0.5 + (wx - cam.x) * zoom;
    const toSY = (wy) => height * 0.5 + (wy - cam.y) * zoom;
    const drawLightPool = (wx, wy, rad, innerCol, midCol) => {
      const sx = toSX(wx);
      const sy = toSY(wy);
      const sr = rad * zoom;
      if (sx < -sr || sx > width + sr || sy < -sr || sy > height + sr) return;
      const g = ctx.createRadialGradient(sx, sy, sr * 0.05, sx, sy, sr);
      g.addColorStop(0, innerCol);
      g.addColorStop(0.45, midCol);
      g.addColorStop(1, 'rgba(255, 190, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    };

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Hero lantern warm glow
    const heroR = state.lanternUpgraded ? 235 : 155;
    drawLightPool(
      state.player.x,
      state.player.y - 18,
      heroR,
      `rgba(255, 224, 125, ${0.42 * ga})`,
      `rgba(255, 175, 65, ${0.2 * ga})`,
    );

    // Cottage & windmill glowing windows
    for (const b of BUILDINGS) {
      if (b.kind === 'cottage') {
        drawLightPool(b.x, b.y + 8, 120, `rgba(255, 212, 110, ${0.38 * ga})`, `rgba(255, 165, 60, ${0.15 * ga})`);
      } else if (b.kind === 'windmill') {
        drawLightPool(b.x, b.y - 12, 110, `rgba(255, 215, 120, ${0.34 * ga})`, `rgba(255, 170, 65, ${0.14 * ga})`);
      } else if (b.kind === 'lighthouse') {
        drawLightPool(b.x, b.y - 96, 210, `rgba(255, 236, 145, ${0.46 * ga})`, `rgba(255, 200, 90, ${0.18 * ga})`);
      }
    }

    // Lit Lantern Beacons blaze brightly at dusk & night
    for (const bc of BEACONS) {
      if (state.litBeacons.has(bc.id)) {
        drawLightPool(bc.x, bc.y - 38, 220, `rgba(255, 228, 120, ${0.52 * ga})`, `rgba(255, 155, 45, ${0.22 * ga})`);
      }
    }

    // Whispering Stones & Crystal Grotto magical glow
    drawLightPool(290, 1520, 145, `rgba(115, 235, 255, ${0.26 * ga})`, `rgba(120, 210, 255, ${0.1 * ga})`);
    drawLightPool(780, 830, 130, `rgba(165, 140, 255, ${0.3 * ga})`, `rgba(95, 225, 255, ${0.12 * ga})`);

    ctx.restore();
  }

  // 4. Passing Rain streaks overlay (screen space)
  if (rain > 0.03 && state.weather) {
    ctx.save();
    ctx.strokeStyle = `rgba(218, 236, 255, ${(0.42 * rain).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const d of state.weather.drops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.25, d.y + d.len);
    }
    ctx.stroke();
    ctx.restore();
  }
}

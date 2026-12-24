// Deterministic open-world terrain, roads, landmarks, beacons, buildings, props, and entities.

export const WORLD_WIDTH = 3600;
export const WORLD_HEIGHT = 2600;

export function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const STONE_BRIDGE = {
  x: 1460,
  y: 1480,
  width: 140,
  height: 76,
};

// Polylines for the Lantern Road connecting every landmark cleanly over dry land & the stone bridge.
export const ROAD_PATHS = [
  // Central village to Windmill Hill
  [
    [860, 1500],
    [745, 1470],
    [615, 1335],
    [505, 1225],
  ],
  // Village north to Ember Castle & Snowcap Peaks (skirts east side of castle keep)
  [
    [860, 1500],
    [965, 1365],
    [1085, 1235],
    [1140, 1170],
    [1268, 1135],
    [1288, 960],
    [1205, 810],
    [1260, 650],
    [1260, 515],
  ],
  // Village southwest to Pinewood Forest
  [
    [860, 1500],
    [760, 1680],
    [660, 1860],
    [560, 2060],
  ],
  // Village east across Stone Bridge through Sunflower Fields to Lighthouse Point
  [
    [860, 1500],
    [1140, 1505],
    [1360, 1485],
    [1460, 1480],
    [1640, 1540],
    [1920, 1690],
    [2240, 1785],
    [2620, 1810],
    [3030, 1825],
  ],
  // Spur north from Sunflower Road to Gull Harbor pier
  [
    [2580, 1805],
    [2600, 1620],
    [2635, 1455],
  ],
];

export const LANDMARKS = [
  {
    id: 'village',
    name: 'Lantern Village',
    subtitle: 'Heart of Embervale',
    x: 860,
    y: 1490,
    radius: 230,
    beaconId: null,
    icon: 'village',
  },
  {
    id: 'windmill',
    name: 'Windmill Hill',
    subtitle: 'Breezy Terrace',
    x: 455,
    y: 1190,
    radius: 170,
    beaconId: 'windmill',
    icon: 'windmill',
  },
  {
    id: 'castle',
    name: 'Ember Castle',
    subtitle: 'Old Crown Keep',
    x: 1140,
    y: 1090,
    radius: 195,
    beaconId: 'castle',
    icon: 'castle',
  },
  {
    id: 'pinewood',
    name: 'Pinewood Forest',
    subtitle: 'Mossy Woodland',
    x: 560,
    y: 2060,
    radius: 240,
    beaconId: 'pinewood',
    icon: 'pine',
  },
  {
    id: 'sunflower',
    name: 'Sunflower Fields',
    subtitle: 'Golden Farmlands',
    x: 2220,
    y: 1775,
    radius: 280,
    beaconId: null,
    icon: 'sunflower',
  },
  {
    id: 'harbor',
    name: 'Gull Harbor',
    subtitle: 'Bay Pier & Boats',
    x: 2700,
    y: 1445,
    radius: 175,
    beaconId: null,
    icon: 'anchor',
  },
  {
    id: 'lighthouse',
    name: 'Lighthouse Point',
    subtitle: 'Sunlit Headland',
    x: 3080,
    y: 1800,
    radius: 185,
    beaconId: 'lighthouse',
    icon: 'lighthouse',
  },
  {
    id: 'snowcap',
    name: 'Snowcap Peaks',
    subtitle: 'Alpine Summit',
    x: 1260,
    y: 515,
    radius: 220,
    beaconId: 'snowcap',
    icon: 'peak',
  },
];

export const BEACONS = [
  { id: 'windmill', name: 'Windmill Beacon', landmarkId: 'windmill', x: 505, y: 1225 },
  { id: 'castle', name: 'Castle Beacon', landmarkId: 'castle', x: 1140, y: 1170 },
  { id: 'pinewood', name: 'Pinewood Beacon', landmarkId: 'pinewood', x: 560, y: 2060 },
  { id: 'lighthouse', name: 'Lighthouse Beacon', landmarkId: 'lighthouse', x: 3030, y: 1825 },
  { id: 'snowcap', name: 'Snowcap Beacon', landmarkId: 'snowcap', x: 1260, y: 505 },
];

export const COINS = [
  { id: 1, x: 640, y: 1360 },
  { id: 2, x: 390, y: 1255 },
  { id: 3, x: 1020, y: 1160 },
  { id: 4, x: 1460, y: 1475 },
  { id: 5, x: 430, y: 1960 },
  { id: 6, x: 740, y: 2150 },
  { id: 7, x: 1860, y: 1685 },
  { id: 8, x: 2350, y: 1835 },
  { id: 9, x: 2770, y: 1450 },
  { id: 10, x: 2220, y: 1210 }, // Treasure Island in Gull Bay!
  { id: 11, x: 3175, y: 1835 },
  { id: 12, x: 1360, y: 590 },
];

export const VILLAGERS = [
  {
    id: 'bram',
    name: 'Mayor Bram',
    x: 940,
    y: 1465,
    hatColor: '#c94c38',
    coatColor: '#3a7866',
    line: 'Press E near the horse cart to ride fast along the Lantern Road!',
  },
  {
    id: 'pip',
    name: 'Miller Pip',
    x: 470,
    y: 1270,
    hatColor: '#d99b26',
    coatColor: '#6f8f4e',
    line: 'The breeze turns my sails, and beacons guide travelers home!',
  },
  {
    id: 'mae',
    name: 'Sailor Mae',
    x: 2710,
    y: 1452,
    hatColor: '#2d6ea3',
    coatColor: '#e2a33a',
    line: 'Hop in my sailboat (E) to reach Treasure Island out in Gull Bay!',
  },
];

export const BUILDINGS = [
  // Lantern Village cottages (placed away from road centerline)
  { kind: 'cottage', x: 675, y: 1405, w: 96, h: 72, roof: '#d6513e', wall: '#f6ead4', chimney: true },
  { kind: 'cottage', x: 805, y: 1335, w: 104, h: 74, roof: '#3c859e', wall: '#f5ebd8', chimney: true },
  { kind: 'cottage', x: 1020, y: 1410, w: 98, h: 72, roof: '#d98f2b', wall: '#f7ecda', chimney: true },
  { kind: 'cottage', x: 650, y: 1585, w: 96, h: 70, roof: '#4c9460', wall: '#f5ebd8', chimney: false },
  { kind: 'cottage', x: 1035, y: 1590, w: 102, h: 74, roof: '#cf5e48', wall: '#f7ecda', chimney: true },
  // Windmill Hill
  { kind: 'windmill', x: 405, y: 1145, w: 84, h: 84, roof: '#c44b3b', wall: '#efe2cb' },
  // Ember Castle
  { kind: 'castle', x: 1140, y: 1040, w: 210, h: 115, roof: '#3b6fa0', wall: '#cfd6de' },
  // Gull Harbor cottage & Lighthouse Point
  { kind: 'cottage', x: 2545, y: 1385, w: 92, h: 68, roof: '#2f7da1', wall: '#f5ebd8', chimney: true },
  { kind: 'lighthouse', x: 3155, y: 1745, w: 72, h: 72, roof: '#d94436', wall: '#f7f4ec' },
];

export const DOCKS = [
  { x: 2725, y: 1455, w: 165, h: 42 }, // Gull Harbor main pier
  { x: 1640, y: 1335, w: 105, h: 34 }, // West Lake pier
];

export const HAZARDS = [
  // Gentle bees in Pinewood Forest
  { kind: 'bee', homeX: 455, homeY: 2010, radius: 58, speed: 1.5, phase: 0.4 },
  { kind: 'bee', homeX: 665, homeY: 2125, radius: 55, speed: 1.7, phase: 2.1 },
  // Gentle rolling/falling pebbles near Snowcap pass
  { kind: 'pebble', homeX: 1175, homeY: 755, radius: 48, speed: 1.9, phase: 1.1 },
  { kind: 'pebble', homeX: 1325, homeY: 625, radius: 48, speed: 2.1, phase: 3.4 },
];

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function distanceToRoad(x, y) {
  let best = Infinity;
  for (const path of ROAD_PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, ay] = path[i];
      const [bx, by] = path[i + 1];
      const d = distToSegment(x, y, ax, ay, bx, by);
      if (d < best) best = d;
    }
  }
  return best;
}

export function isOnRoad(x, y) {
  return distanceToRoad(x, y) <= 34;
}

export function isOnBridge(x, y) {
  return (
    Math.abs(x - STONE_BRIDGE.x) <= STONE_BRIDGE.width * 0.5 &&
    Math.abs(y - STONE_BRIDGE.y) <= STONE_BRIDGE.height * 0.52
  );
}

export function isOnDock(x, y) {
  for (const d of DOCKS) {
    if (Math.abs(x - d.x) <= d.w * 0.55 && Math.abs(y - d.y) <= d.h * 0.65) return true;
  }
  return false;
}

export function riverCenterX(y) {
  return 1460 + Math.sin(y * 0.004) * 32;
}

export function coastlineX(y) {
  return 2735 + Math.sin(y * 0.0038) * 75 - Math.cos(y * 0.009) * 38 + Math.sin(y * 0.017) * 20;
}

function isInsideTreasureIsland(x, y) {
  const dx = (x - 2220) / 118;
  const dy = (y - 1210) / 92;
  return dx * dx + dy * dy <= 1;
}

function isInsideLighthouseHeadland(x, y) {
  // Extends from (2640, 1810) out to (3250, 1810)
  const dx = (x - 2940) / 315;
  const dy = (y - 1810) / 138;
  return dx * dx + dy * dy <= 1;
}

function isRawWater(x, y) {
  if (isInsideTreasureIsland(x, y)) return false;
  if (isInsideLighthouseHeadland(x, y)) return false;

  // Ember River flowing north-to-south
  if (y >= 640) {
    const rx = riverCenterX(y);
    if (Math.abs(x - rx) <= 38) return true;
  }

  // Gull Bay / Ember Lake
  const bayDx = (x - 2140) / 620;
  const bayDy = (y - 1210) / 285;
  if (bayDx * bayDx + bayDy * bayDy <= 1) return true;

  // Eastern Sea
  if (x >= coastlineX(y)) return true;

  return false;
}

export function isWater(x, y) {
  if (isOnBridge(x, y) || isOnDock(x, y)) return false;
  return isRawWater(x, y);
}

export function isMountain(x, y) {
  // Northern Snowcap mountain wall with a pass carved around the castle-to-summit road
  if (y > 955) return false;
  // Pass corridor around road up to Snowcap Peaks
  if (distanceToRoad(x, y) < 88) return false;
  // Summit plateau around Snowcap Beacon
  if (Math.hypot(x - 1260, y - 515) < 175) return false;

  // Mountain foothills dipping down to y ~ 930 for scenic backdrop in cover shot
  const ridgeY =
    780 +
    Math.sin(x * 0.0052) * 115 +
    Math.cos(x * 0.011) * 55;
  return y < ridgeY - 120;
}

export function terrainAt(x, y) {
  if (isWater(x, y)) return 'water';
  // Sandy beach ring around water
  if (
    !isOnBridge(x, y) &&
    (isRawWater(x + 36, y) ||
      isRawWater(x - 36, y) ||
      isRawWater(x, y + 36) ||
      isRawWater(x, y - 36))
  ) {
    return 'sand';
  }
  if (y < 690) return 'snow';
  if (isMountain(x, y) || y < 920) return 'mountain';
  if (x > 1640 && y > 1470 && y < 2280 && !isInsideLighthouseHeadland(x - 210, y)) return 'sunflower';
  if (x < 980 && y > 1760) return 'forest';
  return 'meadow';
}

export function isWalkableLand(x, y) {
  if (x < 45 || x > WORLD_WIDTH - 45 || y < 45 || y > WORLD_HEIGHT - 45) return false;
  if (isWater(x, y)) return false;
  if (isMountain(x, y)) return false;
  for (const b of BUILDINGS) {
    const hw = b.w * 0.46;
    const hh = b.h * 0.42;
    if (Math.abs(x - b.x) < hw && Math.abs(y - b.y) < hh) return false;
  }
  return true;
}

// Generate deterministic static scenery (trees, pines, sunflowers, wheat, rocks, flowers, fences)
function buildStaticScenery() {
  const rng = createRng(20261224);
  const props = [];
  const nearBuildingOrRoad = (x, y, roadPad = 56, bPad = 76) => {
    if (distanceToRoad(x, y) < roadPad) return true;
    for (const b of BUILDINGS) {
      if (Math.abs(x - b.x) < b.w * 0.5 + bPad && Math.abs(y - b.y) < b.h * 0.5 + bPad) return true;
    }
    for (const lm of LANDMARKS) {
      if (Math.hypot(x - lm.x, y - lm.y) < 70) return true;
    }
    for (const bc of BEACONS) {
      if (Math.hypot(x - bc.x, y - bc.y) < 62) return true;
    }
    return false;
  };

  // Mountain rocky peaks along the northern ridge & foothills (visual pseudo-3D mountain spires!)
  const peakSpots = [
    [220, 740, 130], [450, 790, 115], [640, 860, 105], [840, 810, 120],
    [1020, 740, 125], [1460, 845, 110], [1680, 780, 130], [1940, 720, 140],
    [2240, 740, 125], [2540, 760, 115], [320, 520, 145], [660, 520, 150],
    [980, 480, 145], [1560, 490, 150], [1880, 470, 140], [2280, 460, 145],
    [1100, 320, 160], [1420, 310, 155],
  ];
  for (const [px, py, size] of peakSpots) {
    props.push({ kind: 'peak', x: px, y: py, size, snow: py < 900 });
  }

  // Pinewood Forest dense pines + meadow scattered oaks
  for (let i = 0; i < 290; i++) {
    const x = 100 + rng() * (WORLD_WIDTH - 240);
    const y = 620 + rng() * (WORLD_HEIGHT - 720);
    if (isWater(x, y) || isMountain(x, y)) continue;
    if (nearBuildingOrRoad(x, y, 64, 82)) continue;
    const t = terrainAt(x, y);
    if (t === 'sand') {
      if (rng() < 0.25) props.push({ kind: 'palm', x, y, scale: 0.85 + rng() * 0.35 });
      continue;
    }
    if (t === 'sunflower') {
      // Keep sunflower fields airy so the road and sunflowers shine
      if (rng() < 0.14) props.push({ kind: 'oak', x, y, scale: 0.85 + rng() * 0.3, tint: rng() });
      continue;
    }
    if (t === 'forest' || y < 1050) {
      props.push({ kind: 'pine', x, y, scale: 0.82 + rng() * 0.45 });
    } else if (t === 'meadow') {
      props.push({ kind: rng() < 0.35 ? 'pine' : 'oak', x, y, scale: 0.8 + rng() * 0.38, tint: rng() });
    }
  }

  // Golden Wheat patches & Sunflowers in Sunflower Fields
  for (let i = 0; i < 230; i++) {
    const x = 1660 + rng() * 980;
    const y = 1490 + rng() * 740;
    if (isWater(x, y) || distanceToRoad(x, y) < 46) continue;
    if (Math.hypot(x - 2595, y - 1385) < 110) continue;
    const kind = rng() < 0.56 ? 'sunflower' : 'wheat';
    props.push({ kind, x, y, scale: 0.85 + rng() * 0.4, phase: rng() * Math.PI * 2 });
  }

  // Wildflower clusters in meadow & village
  for (let i = 0; i < 260; i++) {
    const x = 140 + rng() * 1450;
    const y = 960 + rng() * 1480;
    if (isWater(x, y) || isMountain(x, y) || distanceToRoad(x, y) < 38) continue;
    if (nearBuildingOrRoad(x, y, 40, 56)) continue;
    const colors = ['#ff6b7a', '#ffd147', '#6ec6ff', '#ffffff', '#ff9f43'];
    props.push({
      kind: 'flowers',
      x,
      y,
      color: colors[Math.floor(rng() * colors.length)],
      scale: 0.8 + rng() * 0.5,
    });
  }

  // Rocks & boulders
  for (let i = 0; i < 95; i++) {
    const x = 120 + rng() * (WORLD_WIDTH - 240);
    const y = 460 + rng() * (WORLD_HEIGHT - 560);
    if (isWater(x, y) || nearBuildingOrRoad(x, y, 60, 74)) continue;
    props.push({ kind: 'rock', x, y, scale: 0.75 + rng() * 0.55 });
  }

  // Wooden fence segments along Lantern Village & Sunflower Fields road edges
  const fenceAnchors = [
    [710, 1475], [750, 1475], [965, 1525], [1005, 1525],
    [735, 1555], [890, 1565], [930, 1565],
    [1860, 1735], [1900, 1755], [2160, 1835], [2200, 1840],
    [2440, 1850], [2480, 1850], [2020, 1690], [2060, 1705],
  ];
  for (const [fx, fy] of fenceAnchors) {
    props.push({ kind: 'fence', x: fx, y: fy });
  }

  // Foreground village signpost pointing toward Ember Castle & Gull Harbor
  props.push({ kind: 'signpost', x: 965, y: 1558 });

  // Curated foreground wildflowers around Lantern Village crossroads
  const villageFlowers = [
    [742, 1576, '#ff6b7a'],
    [775, 1545, '#ffd147'],
    [868, 1582, '#ffffff'],
    [912, 1584, '#ff6b7a'],
    [946, 1576, '#6ec6ff'],
    [995, 1566, '#ffd147'],
    [758, 1456, '#ff9f43'],
    [840, 1445, '#ff6b7a'],
    [986, 1468, '#ffd147'],
  ];
  for (const [vx, vy, color] of villageFlowers) {
    props.push({ kind: 'flowers', x: vx, y: vy, color, scale: 1.05 });
  }

  // Hay bales near Windmill Hill & Sunflower Fields
  for (const [hx, hy] of [[495, 1135], [535, 1150], [2030, 1645], [2065, 1665]]) {
    props.push({ kind: 'hay', x: hx, y: hy });
  }

  // Harbor crates & barrels near Gull Harbor
  for (const [cx, cy] of [[2665, 1435], [2695, 1478], [2648, 1468]]) {
    props.push({ kind: 'crate', x: cx, y: cy });
  }

  return props;
}

export const SCENERY_PROPS = buildStaticScenery();

export function createClouds() {
  const rng = createRng(9911);
  const clouds = [];
  for (let i = 0; i < 18; i++) {
    clouds.push({
      x: rng() * WORLD_WIDTH,
      y: 160 + rng() * (WORLD_HEIGHT - 320),
      scale: 0.8 + rng() * 0.75,
      speed: 10 + rng() * 14,
    });
  }
  return clouds;
}

export function createBirds() {
  const rng = createRng(4412);
  const birds = [];
  for (let i = 0; i < 14; i++) {
    birds.push({
      x: 200 + rng() * (WORLD_WIDTH - 400),
      y: 350 + rng() * (WORLD_HEIGHT - 700),
      vx: (rng() < 0.5 ? -1 : 1) * (35 + rng() * 25),
      vy: (rng() - 0.5) * 14,
      phase: rng() * Math.PI * 2,
      isGull: i >= 9,
    });
  }
  return birds;
}

// Compute a clean path of golden route dots from start (x1,y1) to target (x2,y2)
export function buildGoldenRoute(x1, y1, x2, y2) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  if (dist < 420) {
    return [
      [x1, y1],
      [x2, y2],
    ];
  }
  // Curve gently through a scenic midpoint (or Lantern Village hub if crossing regions)
  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5;
  // If crossing across the river, route via Stone Bridge!
  const crossesRiver = (x1 < 1420 && x2 > 1540) || (x2 < 1420 && x1 > 1540);
  if (crossesRiver) {
    return [
      [x1, y1],
      [STONE_BRIDGE.x, STONE_BRIDGE.y],
      [x2, y2],
    ];
  }
  return [
    [x1, y1],
    [midX, midY - 40],
    [x2, y2],
  ];
}

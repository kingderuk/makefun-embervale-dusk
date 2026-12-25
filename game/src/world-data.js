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
  {
    id: 'stones',
    name: 'Whispering Stones',
    subtitle: 'Ancient Rune Circle',
    x: 290,
    y: 1520,
    radius: 160,
    beaconId: null,
    icon: 'stones',
  },
  {
    id: 'waterfall',
    name: 'Silverveil Falls',
    subtitle: 'Rainbow Cascade',
    x: 1460,
    y: 880,
    radius: 195,
    beaconId: null,
    icon: 'waterfall',
  },
  {
    id: 'watchtower',
    name: 'Old Watchtower',
    subtitle: 'Ivy Bay Overlook',
    x: 1740,
    y: 945,
    radius: 165,
    beaconId: null,
    icon: 'watchtower',
  },
  {
    id: 'grotto',
    name: 'Crystal Grotto',
    subtitle: 'Glowing Cavern',
    x: 780,
    y: 825,
    radius: 170,
    beaconId: null,
    icon: 'grotto',
  },
];

export const VILLAGE_WELL = { x: 860, y: 1425, radius: 58 };

export const BERRY_BUSHES = [
  { id: 'b1', x: 605, y: 1475 },
  { id: 'b2', x: 430, y: 1365 },
  { id: 'b3', x: 685, y: 1845 },
  { id: 'b4', x: 1355, y: 985 },
  { id: 'b5', x: 1995, y: 1645 },
  { id: 'b6', x: 2520, y: 1560 },
  { id: 'b7', x: 1185, y: 695 },
];

export const SUNPETALS = [
  { id: 'sp1', x: 1880, y: 1775 },
  { id: 'sp2', x: 2040, y: 1860 },
  { id: 'sp3', x: 2150, y: 1665 },
  { id: 'sp4', x: 2290, y: 1710 },
  { id: 'sp5', x: 2420, y: 1885 },
  { id: 'sp6', x: 2510, y: 1730 },
  { id: 'sp7', x: 2110, y: 1940 },
];

export const SECRETS = [
  { id: 'waterfall_chest', name: 'Hidden Falls Chest', x: 1392, y: 892, kind: 'chest', rewardScore: 200 },
  { id: 'island_chest', name: 'Island Sunken Chest', x: 2255, y: 1195, kind: 'chest', rewardScore: 200 },
  { id: 'stones_moonstone', name: 'Moonstone Relic', x: 290, y: 1520, kind: 'relic', rewardScore: 150 },
  { id: 'grotto_crystal', name: 'Luminous Geode', x: 780, y: 848, kind: 'crystal', rewardScore: 150 },
];

export const SIDE_QUESTS = [
  {
    id: 'parcel',
    giverId: 'bram',
    title: 'Parcel for Gull Harbor',
    desc: 'Deliver Mayor Bram\'s sealed supply parcel to Sailor Mae at Gull Harbor.',
    rewardText: '+150 pts & Swift Boots',
  },
  {
    id: 'sunpetals',
    giverId: 'mae',
    title: 'Sunpetals for Lanterns',
    desc: 'Gather 5 glowing Sunpetals in the Sunflower Fields and return to Sailor Mae.',
    rewardText: '+250 pts & Bright Lantern Upgrade',
  },
  {
    id: 'wolves_lamb',
    giverId: 'pip',
    title: 'Wolves & the Lost Lamb',
    desc: 'Drive off 3 Pinewood wolves (Space/F) & lead Pip\'s Lost Lamb back to Windmill Hill.',
    rewardText: '+300 pts & +1 Max Heart',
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
    role: 'Village Mayor',
    x: 940,
    y: 1465,
    hatColor: '#c94c38',
    coatColor: '#3a7866',
    line: 'Press E near the horse cart to ride fast along the Lantern Road!',
    dialog: {
      offer: [
        'Welcome, traveler! The valley\'s 5 Lantern Beacons have gone dark, and folks are worried.',
        'Could you also carry this sealed Supply Parcel east across the bridge to Sailor Mae at Gull Harbor? You\'ll earn Swift Boots!',
      ],
      active: [
        'Sailor Mae is waiting at Gull Harbor pier, east across the Stone Bridge. Safe travels!',
      ],
      done: [
        'Word reached me that Gull Harbor received the parcel! Take my horse cart whenever you need speed.',
      ],
    },
  },
  {
    id: 'pip',
    name: 'Miller Pip',
    role: 'Windmill Keeper',
    x: 470,
    y: 1270,
    hatColor: '#d99b26',
    coatColor: '#6f8f4e',
    line: 'The breeze turns my sails, and beacons guide travelers home!',
    dialog: {
      offer: [
        'Oh, thank goodness you\'re here! Bold wolves crept up from Pinewood Forest and scared my little spotted lamb!',
        'Swing your lantern-staff (Space or F) to chase off 3 wolves, then press E by my Lost Lamb near Pinewood to lead it home!',
      ],
      active: [
        'The wolves prowl the northern edge of Pinewood Forest south of here. Drive off 3 and bring my Lost Lamb safely back!',
      ],
      ready: [
        'My little lamb is safe and sound, and the wolves have fled back to the deep woods! Bless your brave heart!',
      ],
      done: [
        'Look at the flock grazing happily again! Rest by the village well or snack on berries whenever your hearts run low.',
      ],
    },
  },
  {
    id: 'mae',
    name: 'Sailor Mae',
    role: 'Harbor Keeper',
    x: 2710,
    y: 1452,
    hatColor: '#2d6ea3',
    coatColor: '#e2a33a',
    line: 'Hop in my sailboat (E) to reach Treasure Island out in Gull Bay!',
    dialog: {
      parcelDeliver: [
        'Ahoy! Mayor Bram\'s Supply Parcel! Just what the harbor needed — here, lace on these Swift Boots for the road!',
      ],
      offer: [
        'Say, with night falling fast across Gull Bay, our harbor lanterns are running low on golden oil.',
        'Gather 5 glowing Sunpetals in the Sunflower Fields just south of here and bring them back — I\'ll upgrade your lantern!',
      ],
      active: [
        'Sunpetals shimmer bright gold among the Sunflower Fields south of the harbor road. Five will do nicely!',
      ],
      ready: [
        'Five radiant Sunpetals! Let me pour their golden oil into your lantern — it\'ll shine twice as far in the dark!',
      ],
      done: [
        'Your upgraded lantern gleams like a lighthouse! Hop in my sailboat (E) anytime to visit Treasure Island.',
      ],
    },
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
  if (Math.hypot(x - VILLAGE_WELL.x, y - VILLAGE_WELL.y) < 24) return false;
  if (Math.hypot(x - 1740, y - 945) < 30) return false; // Old Watchtower ruin base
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
  // 4 small flocks of 3 birds + 5 coastal gulls
  const flockCenters = [
    [680, 1280, 38, 6],
    [1380, 1460, -40, 8],
    [2060, 1660, 36, -6],
    [980, 1920, 42, -5],
  ];
  for (const [fx, fy, vx, vy] of flockCenters) {
    for (let j = 0; j < 3; j++) {
      birds.push({
        x: fx + (j === 0 ? 0 : j === 1 ? -18 : -20),
        y: fy + (j === 0 ? 0 : j === 1 ? -12 : 12),
        vx,
        vy,
        phase: rng() * Math.PI * 2,
        isGull: false,
      });
    }
  }
  for (let i = 0; i < 6; i++) {
    birds.push({
      x: 2050 + rng() * 1100,
      y: 980 + rng() * 750,
      vx: (rng() < 0.5 ? -1 : 1) * (34 + rng() * 22),
      vy: (rng() - 0.5) * 14,
      phase: rng() * Math.PI * 2,
      isGull: true,
    });
  }
  return birds;
}

export function createWolves() {
  const spots = [
    [455, 1875],
    [665, 1910],
    [540, 2005],
    [390, 2120],
    [710, 2145],
  ];
  return spots.map(([x, y], i) => ({
    id: `w${i}`,
    homeX: x,
    homeY: y,
    x,
    y,
    vx: 0,
    vy: 0,
    facingX: i % 2 === 0 ? 1 : -1,
    hp: 3,
    maxHp: 3,
    state: 'patrol', // patrol | chase | flee
    fleeTimer: 0,
    hitFlash: 0,
    phase: i * 1.4,
    countedDriven: false,
  }));
}

export function createSheep() {
  const spots = [
    [535, 1295],
    [415, 1320],
    [755, 1525],
    [995, 1520],
  ];
  return spots.map(([x, y], i) => ({
    id: `s${i}`,
    homeX: x,
    homeY: y,
    x,
    y,
    facingX: i % 2 === 0 ? 1 : -1,
    phase: i * 1.7,
    isLost: false,
  }));
}

export function createButterflies() {
  const rng = createRng(8821);
  const colors = ['#ff9f43', '#54a0ff', '#ffe047', '#ff6b81'];
  const list = [];
  for (let i = 0; i < 16; i++) {
    const inFields = i < 10;
    const x = inFields ? 1820 + rng() * 720 : 660 + rng() * 400;
    const y = inFields ? 1620 + rng() * 380 : 1380 + rng() * 240;
    list.push({
      homeX: x,
      homeY: y,
      x,
      y,
      color: colors[i % colors.length],
      phase: rng() * Math.PI * 2,
      radius: 26 + rng() * 22,
    });
  }
  return list;
}

export function createFish() {
  return [
    { x: 1960, y: 1180, timer: 1.2, phase: 0.4 },
    { x: 2420, y: 1260, timer: 2.8, phase: 1.7 },
    { x: 2890, y: 1580, timer: 0.6, phase: 2.9 },
    { x: 1460, y: 1320, timer: 3.4, phase: 4.1 },
  ];
}

export function createFireflies() {
  const rng = createRng(3319);
  const list = [];
  // 14 around Whispering Stones, 10 around Lantern Village / Castle meadow
  for (let i = 0; i < 24; i++) {
    const atStones = i < 14;
    const cx = atStones ? 290 : 860;
    const cy = atStones ? 1520 : 1490;
    const rad = atStones ? 110 : 280;
    const a = rng() * Math.PI * 2;
    const r = 20 + rng() * rad;
    list.push({
      homeX: cx + Math.cos(a) * r,
      homeY: cy + Math.sin(a) * r,
      phase: rng() * Math.PI * 2,
      speed: 0.7 + rng() * 0.9,
      atStones,
    });
  }
  return list;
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

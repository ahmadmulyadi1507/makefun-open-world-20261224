// world.js — the static geography of Kasemen Vale: landmarks, roads,
// buildings, trees, water, collectibles and the people who live here.
// Everything is generated from a fixed seed so the vale is the same
// for every courier, every run, with no network and no assets.

export const WORLD_W = 3600;
export const WORLD_H = 2600;

// Deterministic little RNG (mulberry32) so scatter is stable.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const LANDMARKS = [
  { id: "lighthouse", name: "Menara Pesisir", sub: "the lighthouse", x: 590, y: 430, icon: "tower", color: "#e8e3d5" },
  { id: "harbor", name: "Pelabuhan Karang", sub: "coral harbour", x: 640, y: 1010, icon: "anchor", color: "#7fb3c8" },
  { id: "market", name: "Pasar Ikan", sub: "fish market", x: 1120, y: 900, icon: "stall", color: "#e8a13c" },
  { id: "village", name: "Kampung Nelayan", sub: "fishing village", x: 980, y: 1920, icon: "house", color: "#d97b5f" },
  { id: "mangrove", name: "Hutan Mangrove", sub: "mangrove forest", x: 620, y: 2320, icon: "tree", color: "#3e7d4e" },
  { id: "bridge", name: "Jembatan Sungai", sub: "river bridge", x: 1760, y: 1560, icon: "bridge", color: "#b08954" },
  { id: "hill", name: "Bukit Senja", sub: "sunset hill", x: 3020, y: 540, icon: "hill", color: "#c97b4a" },
  { id: "salt", name: "Tambak Garam", sub: "salt ponds", x: 2780, y: 2080, icon: "pond", color: "#dfe9e4" },
];

export function landmark(id) {
  return LANDMARKS.find((l) => l.id === id);
}

// Roads are polylines; the route finder and the map both read these.
export const ROADS = [
  // coastal road, lighthouse to mangrove
  [[700, 300], [720, 620], [700, 1010], [760, 1350], [820, 1700], [860, 2050], [760, 2380]],
  // harbour to market to bridge to salt ponds (the great east road)
  [[700, 1010], [1120, 940], [1500, 1080], [1760, 1400], [1760, 1720], [2150, 1900], [2780, 2030]],
  // market up to sunset hill
  [[1120, 940], [1650, 760], [2250, 640], [3020, 580]],
  // village lane
  [[820, 1700], [980, 1920], [1400, 1980], [2150, 1900]],
  // hill down to salt ponds
  [[3020, 580], [3050, 1200], [2900, 1700], [2780, 2030]],
  // market down to the bridge north bank
  [[1120, 940], [1400, 1250], [1760, 1400]],
];

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function distToRoads(x, y) {
  let best = Infinity;
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const d = distToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

// The shoreline curves; west of it is sea.
export function shoreX(y) {
  return 400 + Math.sin(y * 0.0016) * 70 + Math.sin(y * 0.004 + 1.7) * 26;
}

// The river runs west to the sea around y = 1560.
export function riverCenterY(x) {
  return 1560 + Math.sin(x * 0.0011 + 0.6) * 46;
}

export const BRIDGE = { x0: 1690, x1: 1830, y0: 1380, y1: 1740 };
// Harbour piers you may walk on, out over the water.
export const PIERS = [
  { x: 380, y: 950, w: 300, h: 44 },
  { x: 400, y: 1060, w: 260, h: 40 },
  { x: 470, y: 380, w: 170, h: 36 },
];

export function onPier(x, y) {
  return PIERS.some((p) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
}

export function isWater(x, y) {
  if (onPier(x, y)) return false;
  if (x < shoreX(y)) return true;
  const onBridge = x >= BRIDGE.x0 && x <= BRIDGE.x1 && y >= BRIDGE.y0 && y <= BRIDGE.y1;
  if (!onBridge && Math.abs(y - riverCenterY(x)) < 62 && x > shoreX(y)) return true;
  return false;
}

export function isBeach(x, y) {
  const s = shoreX(y);
  return x >= s && x < s + 130;
}

// Buildings: {x,y,w,h,roof,wall,label?} with x,y at the centre.
function cluster(rng, cx, cy, n, spread, roofs, walls) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const r = 60 + rng() * spread;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r * 0.72;
    if (isWater(x, y) || distToRoads(x, y) < 78) continue;
    out.push({
      x, y,
      w: 74 + rng() * 66,
      h: 58 + rng() * 48,
      roof: roofs[(rng() * roofs.length) | 0],
      wall: walls[(rng() * walls.length) | 0],
      seed: rng(),
    });
  }
  return out;
}

export function buildBuildings() {
  const rng = makeRng(20261224);
  const roofs = ["#b3543e", "#a34a38", "#c06a44", "#8f5a3c", "#7d6a4f"];
  const walls = ["#f2e4c8", "#ecd9b8", "#f6ecd6", "#e6d3ae", "#efe0c2"];
  const list = [];
  list.push(...cluster(rng, 1120, 900, 16, 260, roofs, walls)); // market town
  list.push(...cluster(rng, 980, 1920, 15, 250, roofs, walls)); // village
  list.push(...cluster(rng, 760, 1010, 8, 170, roofs, walls)); // harbour sheds
  list.push(...cluster(rng, 3020, 640, 7, 210, roofs, walls)); // hill hamlet
  list.push(...cluster(rng, 2620, 1900, 6, 180, roofs, walls)); // salt workers
  list.push(...cluster(rng, 2050, 980, 6, 200, roofs, walls)); // east farms
  list.push(...cluster(rng, 1500, 2150, 6, 210, roofs, walls)); // south farms
  // Named quest buildings, placed by hand so doors face the road.
  list.push({ x: 1040, y: 820, w: 150, h: 104, roof: "#c2512f", wall: "#f8ecd2", seed: 0.31, label: "Pasar Ikan" });
  list.push({ x: 760, y: 900, w: 132, h: 92, roof: "#4f7d8c", wall: "#eef0e2", seed: 0.62, label: "Gudang Pelabuhan" });
  list.push({ x: 900, y: 1840, w: 128, h: 92, roof: "#a34a38", wall: "#f6ecd6", seed: 0.47, label: "Rumah Pak Lurah" });
  list.push({ x: 2920, y: 470, w: 118, h: 84, roof: "#8f5a3c", wall: "#f2e4c8", seed: 0.83, label: "Pos Bukit Senja" });
  return list;
}

export function buildTrees(buildings) {
  const rng = makeRng(99173);
  const trees = [];
  let guard = 0;
  while (trees.length < 340 && guard++ < 6000) {
    const x = 120 + rng() * (WORLD_W - 240);
    const y = 120 + rng() * (WORLD_H - 240);
    if (isWater(x, y) || isBeach(x, y)) continue;
    if (distToRoads(x, y) < 56) continue;
    if (buildings.some((b) => Math.abs(b.x - x) < b.w / 2 + 34 && Math.abs(b.y - y) < b.h / 2 + 34)) continue;
    const mangrove = x < 900 && y > 2050;
    const palm = x < shoreX(y) + 300;
    trees.push({
      x, y,
      r: 20 + rng() * 18,
      kind: mangrove ? "mangrove" : palm ? "palm" : "tree",
      seed: rng(),
    });
  }
  return trees;
}

export function buildCollectibles() {
  const rng = makeRng(4242);
  const shells = [];
  for (let i = 0; i < 26; i++) {
    const y = 240 + rng() * (WORLD_H - 480);
    shells.push({ x: shoreX(y) + 26 + rng() * 84, y, taken: false, seed: rng() });
  }
  const coins = [];
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const [ax, ay] = road[i];
      const [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.floor(len / 230);
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        coins.push({
          x: ax + (bx - ax) * t + (rng() - 0.5) * 60,
          y: ay + (by - ay) * t + (rng() - 0.5) * 60,
          taken: false,
          seed: rng(),
        });
      }
    }
  }
  return { shells, coins };
}

export const MOTORBIKES = [
  { x: 1010, y: 990, angle: 0.4, color: "#c2512f" },   // by the market
  { x: 730, y: 1120, angle: -1.2, color: "#2f6f8f" },  // harbour
  { x: 930, y: 1990, angle: 2.6, color: "#3e7d4e" },   // village
  { x: 2960, y: 660, angle: 1.9, color: "#8c5aa8" },   // sunset hill
  { x: 2700, y: 1960, angle: -0.5, color: "#d9a441" }, // salt ponds
];

// Named people. Quest givers stand still; villagers wander.
export const PEOPLE = [
  { id: "sari", name: "Sari", role: "fish-market keeper", x: 1040, y: 905, home: [1040, 905], shirt: "#e8a13c", skin: "#b97a52", quest: true },
  { id: "bimo", name: "Bimo", role: "harbour master", x: 700, y: 990, home: [700, 990], shirt: "#2f6f8f", skin: "#8a5a3b", quest: true },
  { id: "rahma", name: "Rahma", role: "village elder", x: 900, y: 1925, home: [900, 1925], shirt: "#a34a6b", skin: "#a06a45", quest: true },
  { id: "darto", name: "Darto", role: "lighthouse keeper", x: 660, y: 470, home: [660, 470], shirt: "#e8e3d5", skin: "#7a4e30", quest: true },
  { id: "wulan", name: "Wulan", role: "salt farmer", x: 2700, y: 2020, home: [2700, 2020], shirt: "#dfe9e4", skin: "#b97a52" },
  { id: "joko", name: "Joko", role: "boat builder", x: 600, y: 1150, home: [600, 1150], shirt: "#5b7d4f", skin: "#8a5a3b" },
  { id: "ani", name: "Ani", role: "hill tea seller", x: 2980, y: 600, home: [2980, 600], shirt: "#c97b4a", skin: "#c08a5e" },
  { id: "petrus", name: "Petrus", role: "bridge toll keeper", x: 1830, y: 1470, home: [1830, 1470], shirt: "#7d6a4f", skin: "#6e452a" },
  { id: "maya", name: "Maya", role: "mangrove guide", x: 700, y: 2280, home: [700, 2280], shirt: "#3e7d4e", skin: "#a06a45" },
  { id: "fajar", name: "Fajar", role: "net mender", x: 1080, y: 1860, home: [1080, 1860], shirt: "#4f6f9f", skin: "#8a5a3b" },
  { id: "sinta", name: "Sinta", role: "spice seller", x: 1210, y: 960, home: [1210, 960], shirt: "#b3543e", skin: "#c08a5e" },
  { id: "rudi", name: "Rudi", role: "farm hand", x: 2050, y: 1060, home: [2050, 1060], shirt: "#8c8c4f", skin: "#7a4e30" },
  { id: "lina", name: "Lina", role: "shell collector", x: 560, y: 1500, home: [560, 1500], shirt: "#e8c8d8", skin: "#b97a52" },
  { id: "agus", name: "Agus", role: "road sweeper", x: 1600, y: 820, home: [1600, 820], shirt: "#6b6b8c", skin: "#8a5a3b" },
];

export const SMALL_TALK = {
  wulan: ["The salt pans shine white when the sun leans low.", "Take the east road, courier. It is longer, but kinder."],
  joko: ["A good boat, like a good route, is mostly patience.", "Mind the pier planks. They sing when they are loose."],
  ani: ["Tea tastes better up here. The hill does half the work.", "On a clear evening you can see the lighthouse blink."],
  petrus: ["No toll today. The river already collects enough.", "Cross slow and look both ways along the water."],
  maya: ["The mangroves hold the shore together, root by root.", "Crabs write small poems in the mud at low tide."],
  fajar: ["Every knot in this net is a day the sea let us keep.", "Rahma has been coughing. Someone should bring her medicine."],
  sinta: ["Chillies, turmeric, and news — I sell all three.", "Sari at the big stall always has a parcel waiting."],
  rudi: ["Coins turn up along the roads. Travellers drop more than dust.", "The hill road is steep, but the view pays you back."],
  lina: ["Shells hide where the sand is still wet.", "Five good shells make a necklace. Sari pays fair for them."],
  agus: ["I sweep the road so your wheels can sing.", "Follow the dashed line on your map. It knows the way."],
};

// Grass / field patches, drawn as soft ellipses under everything.
export function buildPatches() {
  const rng = makeRng(777);
  const patches = [];
  for (let i = 0; i < 130; i++) {
    const x = 300 + rng() * (WORLD_W - 500);
    const y = 140 + rng() * (WORLD_H - 280);
    if (isWater(x, y)) continue;
    patches.push({
      x, y,
      rx: 90 + rng() * 220,
      ry: 50 + rng() * 120,
      tone: rng(),
    });
  }
  return patches;
}

// Route for the map/minimap: straight guide line bent through the
// nearest road joints, good enough to read as "the way there".
export function routePoints(fromX, fromY, toX, toY) {
  const joints = [];
  for (const road of ROADS) for (const p of road) joints.push(p);
  const nearest = (x, y) => {
    let best = joints[0];
    let bd = Infinity;
    for (const j of joints) {
      const d = Math.hypot(j[0] - x, j[1] - y);
      if (d < bd) { bd = d; best = j; }
    }
    return best;
  };
  const a = nearest(fromX, fromY);
  const b = nearest(toX, toY);
  // Dijkstra over road joints so the dashed line follows real roads.
  const key = (p) => p[0] + "," + p[1];
  const nodes = new Map();
  const addNode = (p) => {
    const k = key(p);
    if (!nodes.has(k)) nodes.set(k, { p, edges: [] });
    return nodes.get(k);
  };
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const n1 = addNode(road[i]);
      const n2 = addNode(road[i + 1]);
      const w = Math.hypot(road[i][0] - road[i + 1][0], road[i][1] - road[i + 1][1]);
      n1.edges.push({ to: n2, w });
      n2.edges.push({ to: n1, w });
    }
  }
  const start = addNode(a);
  const goal = addNode(b);
  const dist = new Map([[start, 0]]);
  const prev = new Map();
  const open = new Set(nodes.values());
  while (open.size) {
    let cur = null;
    let cd = Infinity;
    for (const n of open) {
      const d = dist.get(n) ?? Infinity;
      if (d < cd) { cd = d; cur = n; }
    }
    if (!cur || cur === goal) break;
    open.delete(cur);
    for (const e of cur.edges) {
      const nd = cd + e.w;
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, cur);
      }
    }
  }
  const path = [];
  let cur = goal;
  while (cur) {
    path.unshift(cur.p);
    if (cur === start) break;
    cur = prev.get(cur);
  }
  return [[fromX, fromY], ...path, [toX, toY]];
}

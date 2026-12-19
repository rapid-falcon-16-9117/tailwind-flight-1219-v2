// TAILWIND world atlas: six coastal routes, their numbered rings, gust
// zones, named landmarks and medals. Everything is derived from compact
// route recipes so the whole atlas stays readable at a glance.

export const ROUTE_RECIPES = [
  { id: "harbour", name: "Harbour Run", region: "Gullwater Bay", hue: 199,
    sky: ["#7ec8ee", "#dff4ff"], sea: "#1b7fa8", land: "#58a05c", sand: "#ecd9a0",
    curve: 0.9, climb: 26, wind: 6, gustPush: 14,
    landmarks: ["Lantern Point Light", "Brineworks Chimney", "Old Ferry Pier", "Cormorant Rock"],
    kinds: ["lighthouse", "chimney", "pier", "rock"] },
  { id: "dunes", name: "Dune Shepherd", region: "Amber Strand", hue: 36,
    sky: ["#f6c177", "#fdeeda"], sea: "#2a9d8f", land: "#d9a75a", sand: "#f4e2b0",
    curve: 1.3, climb: 18, wind: 9, gustPush: 18,
    landmarks: ["Singing Dune", "Salt Pan Mirrors", "Wreck of the Petrel", "Kite Hill"],
    kinds: ["dune", "saltpan", "wreck", "hill"] },
  { id: "fjord", name: "Fjord Thread", region: "Northmere Sound", hue: 174,
    sky: ["#8fd0d8", "#e6f7f2"], sea: "#14666e", land: "#3e7d5a", sand: "#cfd8c2",
    curve: 1.7, climb: 44, wind: 8, gustPush: 20,
    landmarks: ["Veil Falls", "Stone Troll Arch", "Pinewatch Tower", "Mirror Inlet"],
    kinds: ["falls", "arch", "tower", "inlet"] },
  { id: "volcano", name: "Ember Coast", region: "Cinder Isles", hue: 14,
    sky: ["#e8a07a", "#fde8d8"], sea: "#27667a", land: "#6b5847", sand: "#3c3430",
    curve: 1.1, climb: 38, wind: 11, gustPush: 24,
    landmarks: ["Ashfall Cone", "Obsidian Steps", "Sulphur Springs", "Basalt Organ"],
    kinds: ["volcano", "steps", "springs", "basalt"] },
  { id: "marsh", name: "Marsh Lanterns", region: "Reedmere Flats", hue: 96,
    sky: ["#a8d8a8", "#f2f7dc"], sea: "#4d908e", land: "#6fae5e", sand: "#e3d9a8",
    curve: 2.0, climb: 12, wind: 5, gustPush: 12,
    landmarks: ["Heron Roost", "Sunken Bell Chapel", "Reed Maze Gate", "Firefly Causeway"],
    kinds: ["roost", "chapel", "maze", "causeway"] },
  { id: "glacier", name: "Glacier Post", region: "Whiteharbour Reach", hue: 212,
    sky: ["#a9cdf2", "#eef7ff"], sea: "#2b6f9e", land: "#dfeaf2", sand: "#ffffff",
    curve: 1.5, climb: 52, wind: 13, gustPush: 27,
    landmarks: ["Calving Wall", "Aurora Mast", "Iceberg Cathedral", "Postmaster's Hut"],
    kinds: ["icewall", "mast", "berg", "hut"] },
];

export const GATES_PER_ROUTE = 12;
export const GATE_SPACING = 240;      // metres between numbered rings
export const RING_RADIUS = 17;        // metres, generous but honest
export const RUNWAY_Z = GATES_PER_ROUTE * GATE_SPACING + 420;

// Small deterministic hash so a calendar day always deals the same wind.
export function hashText(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

// The daily wind seed: one direction and strength per UTC day, shown on the
// atlas screen so every pilot flies the same sky.
export function dailyWind(date = new Date()) {
  const stamp = date.toISOString().slice(0, 10);
  const roll = hashText("tailwind-" + stamp);
  const roll2 = hashText("gust-" + stamp);
  return {
    stamp,
    fromDeg: Math.round(roll * 360),
    knots: 4 + Math.round(roll2 * 14),
    label: `Daily wind ${String(Math.round(roll * 360)).padStart(3, "0")}° at ${4 + Math.round(roll2 * 14)} kt`,
  };
}

// Expand one recipe into a flyable route: 12 numbered rings that wander
// left/right and climb, 2 gust zones between rings, 4 named landmarks.
export function buildRoute(recipe, index) {
  const gates = [];
  for (let i = 0; i < GATES_PER_ROUTE; i++) {
    const t = i / (GATES_PER_ROUTE - 1);
    gates.push({
      n: i + 1,
      z: (i + 1) * GATE_SPACING,
      x: Math.round(Math.sin(t * Math.PI * 2 + index) * 68 * recipe.curve),
      y: Math.round(95 + Math.sin(t * Math.PI * 1.6 + index * 0.7) * recipe.climb + t * 30),
      r: RING_RADIUS - Math.min(4, Math.floor(index / 2)),
    });
  }
  const gusts = [0, 1].map((k) => {
    const gate = gates[3 + k * 5];
    return {
      name: k === 0 ? "Headland Gust" : "Valley Squeeze",
      z0: gate.z - 150, z1: gate.z + 190,
      push: (k === 0 ? 1 : -1) * recipe.gustPush,
      lift: k === 0 ? 5 : -7,
    };
  });
  const landmarks = recipe.landmarks.map((name, i) => ({
    name, kind: recipe.kinds[i],
    z: 300 + i * 760 + index * 40,
    x: (i % 2 === 0 ? -1 : 1) * (150 + i * 26),
  }));
  return { ...recipe, index, gates, gusts, landmarks, length: RUNWAY_Z };
}

export const ROUTES = ROUTE_RECIPES.map(buildRoute);

export const TOTALS = {
  routes: ROUTES.length,
  gates: ROUTES.reduce((sum, r) => sum + r.gates.length, 0),
  gusts: ROUTES.reduce((sum, r) => sum + r.gusts.length, 0),
  landmarks: ROUTES.reduce((sum, r) => sum + r.landmarks.length, 0),
  medals: ROUTES.length * 3,
};

// Three medals per route, eighteen in the case: a clean line through every
// ring, riding the gust instead of fighting it, and a feather landing.
export function medalBook(route) {
  return [
    { id: route.id + "-line", name: "Clean Line", hint: `All ${GATES_PER_ROUTE} rings on ${route.name}` },
    { id: route.id + "-rider", name: "Gust Rider", hint: "Cross both gust zones without leaving the line" },
    { id: route.id + "-feather", name: "Feather Touch", hint: "Land grade A or better" },
  ];
}

export const ALL_MEDALS = ROUTES.flatMap(medalBook);

// Landing grades, best to worst, with the words the debrief uses.
export const GRADES = [
  { grade: "S", word: "Postcard landing", colour: "#ffd94d" },
  { grade: "A", word: "Feather touch", colour: "#7ee08a" },
  { grade: "B", word: "Firm but fair", colour: "#8fd0ff" },
  { grade: "C", word: "Bounced arrival", colour: "#ffb35c" },
  { grade: "D", word: "Any landing you walk from", colour: "#ff7a6b" },
];

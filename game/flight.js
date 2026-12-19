// TAILWIND flight model: a forgiving arcade aeroplane whose one honest
// opponent is the wind. Throttle sets speed, bank slides the line sideways,
// pitch trades speed for height, and gust zones shove the whole aircraft.

import { GRADES, RUNWAY_Z } from "./world.js";

export const LIMITS = {
  minSpeed: 34, maxSpeed: 118,        // knots-ish, shown on the HUD
  ceiling: 340, floor: 6,
  corridor: 260,                      // metres either side of the route line
  fuelSeconds: 150,
};

export function newFlight(route, wind) {
  return {
    route, wind,
    x: 0, y: 110, z: 0,
    speed: 72, throttle: 0.55,
    bank: 0, pitch: 0,               // -1..1 pilot inputs, smoothed
    vx: 0, vy: 0,
    heading: 90,
    nextGate: 0, gatesHit: 0, gatesMissed: 0,
    gustNow: null, gustClean: true,
    fuel: 100, hull: 100,
    time: 0, state: "flying",        // flying | landed | ditched
    grade: null, message: "Thread ring 1 — the wind picks your line",
    messageAt: 0,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// One physics step. `input` is {bank, pitch, throttle} each in -1..1
// (throttle is a nudge). Returns events the shell turns into sound/flashes.
export function stepFlight(f, input, dt) {
  const events = [];
  if (f.state !== "flying") return events;
  f.time += dt;

  f.bank += (clamp(input.bank, -1, 1) - f.bank) * Math.min(1, dt * 5);
  f.pitch += (clamp(input.pitch, -1, 1) - f.pitch) * Math.min(1, dt * 4);
  f.throttle = clamp(f.throttle + input.throttle * dt * 0.55, 0, 1);

  // Speed chases throttle; climbing bleeds it, diving feeds it.
  const target = LIMITS.minSpeed + f.throttle * (LIMITS.maxSpeed - LIMITS.minSpeed);
  f.speed += (target - f.speed) * dt * 0.7 - f.pitch * dt * 9;
  f.speed = clamp(f.speed, LIMITS.minSpeed - 6, LIMITS.maxSpeed + 14);

  // The daily wind is a steady side-drift; gust zones are the shove.
  const windSide = Math.sin((f.wind.fromDeg - 90) * Math.PI / 180) * f.wind.knots * 0.35;
  let push = windSide, lift = 0;
  f.gustNow = null;
  for (const gust of f.route.gusts) {
    if (f.z >= gust.z0 && f.z <= gust.z1) {
      const swell = Math.sin((f.z - gust.z0) / (gust.z1 - gust.z0) * Math.PI);
      push += gust.push * swell;
      lift += gust.lift * swell;
      f.gustNow = gust;
    }
  }

  const forward = f.speed * 1.55;                       // metres per second
  f.vx = f.bank * 46 + push;
  f.vy = f.pitch * 30 + lift - Math.max(0, 44 - f.speed) * 0.35;
  f.x = clamp(f.x + f.vx * dt, -LIMITS.corridor, LIMITS.corridor);
  f.y = clamp(f.y + f.vy * dt, LIMITS.floor, LIMITS.ceiling);
  f.z += forward * dt;
  f.heading = (90 + f.bank * 38 + push * 0.6 + 360) % 360;

  f.fuel = Math.max(0, f.fuel - dt * (100 / LIMITS.fuelSeconds) * (0.55 + f.throttle));
  if (f.fuel === 0) { f.throttle = Math.max(0, f.throttle - dt * 0.2); }

  // Ring check: crossing the ring plane decides hit or miss, once.
  const gate = f.route.gates[f.nextGate];
  if (gate && f.z >= gate.z) {
    const dx = f.x - gate.x, dy = f.y - gate.y;
    if (Math.hypot(dx, dy) <= gate.r) {
      f.gatesHit++; events.push({ type: "gate", n: gate.n });
      f.message = `Ring ${gate.n} clean — ${f.gatesHit} of ${f.route.gates.length}`;
    } else {
      f.gatesMissed++; events.push({ type: "miss", n: gate.n });
      f.message = `Ring ${gate.n} missed — the wind had opinions`;
      if (f.gustNow) f.gustClean = false;
    }
    f.messageAt = f.time;
    f.nextGate++;
  }

  // Arrival: past the last ring the strip is ahead; touch down gently.
  if (f.z >= RUNWAY_Z - 260 && f.y <= 14) {
    finishLanding(f, events);
  } else if (f.z >= RUNWAY_Z + 240) {
    f.state = "ditched";
    f.grade = GRADES[4];
    f.message = "Overshot the strip — the mail gets wet today";
    events.push({ type: "ditched" });
  } else if (f.y <= LIMITS.floor + 0.5 && f.z < RUNWAY_Z - 700) {
    f.hull -= dt * 26;
    if (f.hull <= 0) {
      f.state = "ditched"; f.grade = GRADES[4];
      f.message = "Ditched short of the strip";
      events.push({ type: "ditched" });
    }
  }
  return events;
}

// Grade the touchdown on centreline, sink rate and speed: S is a postcard.
export function finishLanding(f, events = []) {
  const centre = Math.abs(f.x);
  const sink = Math.max(0, -f.vy);
  const score = 100 - centre * 0.9 - sink * 4.2 - Math.max(0, f.speed - 62) * 0.8
    + f.gatesHit * 1.6 - f.gatesMissed * 2.5;
  const band = score >= 92 ? 0 : score >= 78 ? 1 : score >= 60 ? 2 : score >= 42 ? 3 : 4;
  f.grade = GRADES[band];
  f.state = "landed";
  f.message = `${f.grade.word} — grade ${f.grade.grade}`;
  events.push({ type: "landed", grade: f.grade.grade, score: Math.round(score) });
  return f.grade;
}

// Medals earned by a finished flight, by id.
export function earnedMedals(f) {
  const won = [];
  if (f.gatesHit === f.route.gates.length) won.push(f.route.id + "-line");
  if (f.gustClean && f.gatesMissed === 0) won.push(f.route.id + "-rider");
  if (f.grade && (f.grade.grade === "S" || f.grade.grade === "A")) won.push(f.route.id + "-feather");
  return won;
}

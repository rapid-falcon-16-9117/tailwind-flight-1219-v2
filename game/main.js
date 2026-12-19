// TAILWIND shell: screens (atlas → flight → debrief), keyboard and mouse
// input, the animation loop, and staged scenes the maker uses to take the
// game's screenshots (?scene=cover|gust|landing|atlas).

import { ROUTES, dailyWind, GRADES, ALL_MEDALS } from "./world.js";
import { newFlight, stepFlight, earnedMedals } from "./flight.js";
import { drawSky, drawGround, drawLandmark, drawRings, drawRunway, drawGustStreaks, drawPlane } from "./render.js";
import { drawHud, drawAtlas, drawDebrief } from "./hud.js";
import { startAudio, audioFrame, ringChime, missBuzz, landingFanfare } from "./audio.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const wind = dailyWind();
let W = 1280, H = 720;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = Math.floor(1280 * scale) + "px";
  canvas.style.height = Math.floor(720 * scale) + "px";
}
window.addEventListener("resize", fitCanvas); fitCanvas();

const owned = new Set(JSON.parse(localStorage.getItem("tailwind-medals") || "[]"));
let screen = "atlas";               // atlas | flying | debrief
let selected = 0;
let flight = null;
let paused = false;
const keys = new Set();
let mouse = null;

function launch(routeIndex) {
  selected = routeIndex;
  flight = newFlight(ROUTES[routeIndex], wind);
  screen = "flying"; paused = false;
  startAudio();
}

window.addEventListener("keydown", (e) => {
  keys.add(e.key.toLowerCase());
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault();
  if (screen === "atlas") {
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= 6) selected = n - 1;
    if (e.key === "Enter") launch(selected);
  } else if (screen === "flying") {
    if (e.key.toLowerCase() === "p") paused = !paused;
    if (e.key.toLowerCase() === "r") launch(selected);
    if (e.key === "Escape") screen = "atlas";
  } else if (screen === "debrief") {
    if (e.key === "Enter") launch(selected);
    if (e.key === "Escape") screen = "atlas";
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  mouse = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
});
canvas.addEventListener("click", (e) => {
  startAudio();
  if (screen !== "atlas") return;
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * 1280, y = (e.clientY - r.top) / r.height * 720;
  ROUTES.forEach((_, i) => {
    const cx = 44 + (i % 3) * 404, cy = 182 + Math.floor(i / 3) * 200;
    if (x >= cx && x <= cx + 380 && y >= cy && y <= cy + 184) launch(i);
  });
});

function readInput() {
  let bank = (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0);
  let pitch = (keys.has("arrowup") || keys.has("w") ? 1 : 0) - (keys.has("arrowdown") || keys.has("s") ? 1 : 0);
  if (bank === 0 && mouse) bank = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.6));
  if (pitch === 0 && mouse) pitch = Math.max(-1, Math.min(1, (0.52 - mouse.y) * 2.4));
  const throttle = (keys.has("shift") ? 1 : 0) - (keys.has("control") ? 1 : 0);
  return { bank, pitch, throttle };
}

function paintFlight(f, t, opts = {}) {
  drawSky(ctx, W, H, f.route, t);
  drawGround(ctx, W, H, f);
  for (const mark of [...f.route.landmarks].sort((a, b) => b.z - a.z)) drawLandmark(ctx, W, H, f, mark);
  drawRunway(ctx, W, H, f);
  drawRings(ctx, W, H, f);
  drawGustStreaks(ctx, W, H, f, t);
  drawPlane(ctx, W, H, f, t);
  drawHud(ctx, W, H, f, opts);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (screen === "atlas") {
    drawAtlas(ctx, W, H, ROUTES, wind, selected, owned);
  } else if (flight) {
    if (screen === "flying" && !paused) {
      const events = stepFlight(flight, readInput(), dt);
      for (const ev of events) {
        if (ev.type === "gate") ringChime(ev.n);
        if (ev.type === "miss") missBuzz();
        if (ev.type === "landed" || ev.type === "ditched") {
          landingFanfare(flight.grade.grade);
          earnedMedals(flight).forEach((id) => owned.add(id));
          localStorage.setItem("tailwind-medals", JSON.stringify([...owned]));
          screen = "debrief";
        }
      }
      audioFrame(flight.throttle, flight.speed, !!flight.gustNow);
    }
    paintFlight(flight, t, { controls: screen === "flying", gradeBadge: screen === "debrief" });
    if (paused) {
      ctx.fillStyle = "rgba(9,34,48,0.55)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#fff"; ctx.font = "900 54px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("PAUSED — P to resume", W / 2, H / 2);
    }
    if (screen === "debrief") {
      const names = earnedMedals(flight).map((id) => ALL_MEDALS.find((m) => m.id === id)?.name).filter(Boolean);
      drawDebrief(ctx, W, H, flight, names);
    }
  }
  requestAnimationFrame(frame);
}

// --- Staged scenes for screenshots: fixed state, fixed clock, real code ---
function stagedFlight(routeIndex, setup) {
  const f = newFlight(ROUTES[routeIndex], wind);
  setup(f);
  f.heading = (90 + f.bank * 38 + 360) % 360;
  return f;
}

const scene = new URLSearchParams(location.search).get("scene");
if (scene === "cover") {
  flight = stagedFlight(0, (f) => {
    const gate = f.route.gates[3];
    f.z = gate.z - 215; f.x = gate.x - 8; f.y = gate.y + 4;
    f.nextGate = 3; f.gatesHit = 3; f.speed = 88; f.throttle = 0.72;
    f.bank = 0.24; f.pitch = 0.12; f.fuel = 78; f.time = 41;
    f.grade = GRADES[1];
    f.message = "Ring 4 ahead — ride the push, don't fight it";
  });
  paintFlight(flight, 7.3, { alwaysMessage: true, gradeBadge: true, controls: true });
} else if (scene === "gust") {
  flight = stagedFlight(3, (f) => {
    const gust = f.route.gusts[0];
    f.z = f.route.gates[3].z - 230;
    const gate = f.route.gates[3];
    f.x = gate.x - 44; f.y = gate.y - 6;
    f.nextGate = 3; f.gatesHit = 3; f.speed = 94; f.throttle = 0.8;
    f.bank = -0.62; f.pitch = -0.08; f.fuel = 64; f.time = 58;
    f.gustNow = gust;
    f.message = "Headland Gust shoving you off the line — bank into it";
  });
  paintFlight(flight, 3.7, { alwaysMessage: true, controls: true });
} else if (scene === "landing") {
  flight = stagedFlight(2, (f) => {
    f.z = f.route.length - 430; f.x = 9; f.y = 24;
    f.nextGate = 12; f.gatesHit = 11; f.gatesMissed = 1;
    f.speed = 58; f.throttle = 0.3; f.bank = 0.1; f.pitch = -0.16;
    f.fuel = 31; f.time = 96; f.grade = GRADES[0];
    f.message = "Mail strip ahead — gentle hands, grade S is watching";
  });
  paintFlight(flight, 11.1, { alwaysMessage: true, gradeBadge: true, controls: true });
} else if (scene === "atlas") {
  drawAtlas(ctx, W, H, ROUTES, wind, 0,
    new Set(["harbour-line", "harbour-feather", "dunes-rider", "fjord-line"]));
} else {
  requestAnimationFrame(frame);
}

// TAILWIND instruments: altitude, speed and heading dials, the wind arrow
// that shows the gust bending your line, a route-map inset, and the atlas
// and debrief screens that frame each sortie.

import { roundRect } from "./render.js";
import { ALL_MEDALS, TOTALS, medalBook } from "./world.js";

const INK = "#0d2b3a", PAPER = "rgba(250,246,232,0.94)";

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(9,34,48,0.78)";
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}

function dial(ctx, cx, cy, r, label, value, unit, frac, colour) {
  ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 8;
    ctx.strokeStyle = "rgba(13,43,58,0.55)"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82);
    ctx.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94);
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 4.5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needle) * r * 0.78, cy + Math.sin(needle) * r * 0.78); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
  ctx.textAlign = "center";
  ctx.font = "800 21px system-ui, sans-serif"; ctx.fillText(value, cx, cy + r * 0.52);
  ctx.font = "700 10.5px system-ui, sans-serif"; ctx.fillStyle = "rgba(13,43,58,0.7)";
  ctx.fillText(`${label} ${unit}`, cx, cy + r * 0.78);
}

// The wind arrow: a bold arrow leaning the way the air is pushing, with a
// dashed "your line" bending away from the dotted intended line.
export function drawWindArrow(ctx, x, y, f) {
  panel(ctx, x, y, 218, 118);
  ctx.fillStyle = "#fff"; ctx.textAlign = "left";
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText(f.gustNow ? `GUST — ${f.gustNow.name}` : "WIND", x + 14, y + 24);
  const push = f.gustNow ? f.gustNow.push : Math.sin((f.wind.fromDeg - 90) * Math.PI / 180) * f.wind.knots;
  const dir = Math.sign(push) || 1, strength = Math.min(1, Math.abs(push) / 27);
  const ax = x + 109, ay = y + 66;
  ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 2.4; ctx.setLineDash([2, 6]);
  ctx.beginPath(); ctx.moveTo(ax, ay + 34); ctx.lineTo(ax, ay - 34); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = "#ffb35c"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(ax, ay + 34);
  ctx.quadraticCurveTo(ax + dir * 14 * strength, ay, ax + dir * (34 + 40 * strength), ay - 34);
  ctx.stroke();
  ctx.strokeStyle = "#7ee0ff"; ctx.lineWidth = 6; ctx.lineCap = "round";
  const tailX = ax - dir * (26 + 44 * strength);
  ctx.beginPath(); ctx.moveTo(tailX, ay + 8); ctx.lineTo(ax + dir * 30 * strength, ay + 8); ctx.stroke();
  ctx.fillStyle = "#7ee0ff";
  ctx.beginPath();
  const tipX = ax + dir * (30 * strength + 16);
  ctx.moveTo(tipX, ay + 8); ctx.lineTo(tipX - dir * 16, ay - 3); ctx.lineTo(tipX - dir * 16, ay + 19);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.font = "600 12px system-ui, sans-serif";
  ctx.fillText(`${String(f.wind.fromDeg).padStart(3,"0")}° at ${f.wind.knots} kt · push ${Math.abs(Math.round(push))} kt ${dir > 0 ? "→" : "←"}`, x + 14, y + 106);
}

// Route-map inset: the whole line top-down, rings as dots, plane as a dart,
// gust zones shaded, landmarks named in miniature.
export function drawRouteMap(ctx, x, y, w, h, f) {
  panel(ctx, x, y, w, h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "left";
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText(`${f.route.name} — ${f.route.region}`, x + 14, y + 24);
  const mapY = y + 40, mapH = h - 58;
  const px = (z) => x + 16 + (z / f.route.length) * (w - 32);
  const py = (gx) => mapY + mapH / 2 - (gx / 300) * (mapH / 2);
  ctx.fillStyle = "rgba(126,224,255,0.22)";
  for (const gust of f.route.gusts) ctx.fillRect(px(gust.z0), mapY, px(gust.z1) - px(gust.z0), mapH);
  ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2.2;
  ctx.beginPath();
  f.route.gates.forEach((g, i) => { i ? ctx.lineTo(px(g.z), py(g.x)) : ctx.moveTo(px(g.z), py(g.x)); });
  ctx.stroke();
  f.route.gates.forEach((g, i) => {
    ctx.fillStyle = i < f.nextGate ? "#7ee08a" : i === f.nextGate ? "#ff7a1a" : "#ffd94d";
    ctx.beginPath(); ctx.arc(px(g.z), py(g.x), i === f.nextGate ? 6 : 4.2, 0, 7); ctx.fill();
    ctx.fillStyle = "#0d2b3a"; ctx.font = "800 8.5px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(String(g.n), px(g.z), py(g.x) + 3);
  });
  ctx.fillStyle = "#fff"; ctx.font = "600 10px system-ui, sans-serif"; ctx.textAlign = "left";
  for (const mark of f.route.landmarks) { const lx = Math.min(px(mark.z) - 8, x + w - ctx.measureText("◆ " + mark.name).width - 10); ctx.fillText("◆ " + mark.name, Math.max(x + 8, lx), py(mark.x) - 8); }
  // The plane dart.
  ctx.save(); ctx.translate(px(f.z), py(f.x)); ctx.rotate(f.bank * 0.7);
  ctx.fillStyle = "#ff7a1a";
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-8, -6); ctx.lineTo(-4, 0); ctx.lineTo(-8, 6);
  ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.font = "600 11.5px system-ui, sans-serif";
  ctx.fillText("shaded = gust zones · ◆ landmarks", x + 14, y + h - 10);
}

export function drawHud(ctx, w, h, f, opts = {}) {
  // Title ribbon.
  panel(ctx, 18, 16, 404, 66);
  ctx.fillStyle = "#ffd94d"; ctx.textAlign = "left";
  ctx.font = "900 30px system-ui, sans-serif";
  ctx.fillText("TAILWIND", 34, 52);
  ctx.fillStyle = "rgba(255,255,255,0.92)"; ctx.font = "600 14.5px system-ui, sans-serif";
  ctx.fillText("the wind picks your line", 208, 52);
  ctx.font = "600 12.5px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText(`${f.route.name} · ring ${Math.min(f.nextGate + 1, 12)} of 12 · ${f.gatesHit} clean`, 34, 73);

  drawWindArrow(ctx, w - 236, 16, f);
  drawRouteMap(ctx, w - 356, h - 196, 338, 178, f);

  // Three lit instruments, lower left.
  panel(ctx, 18, h - 150, 300, 132);
  dial(ctx, 74, h - 92, 46, "ALT", String(Math.round(f.y * 10)), "ft", f.y / 340, "#12707e");
  dial(ctx, 168, h - 92, 46, "SPEED", String(Math.round(f.speed)), "kt", f.speed / 130, "#e4572e");
  dial(ctx, 262, h - 92, 46, "HDG", String(Math.round(f.heading)).padStart(3, "0") + "°", "", f.heading / 360, "#7a4fa3");

  // Fuel and hull bars above the dials.
  for (const [label, value, colour, yy] of [["FUEL", f.fuel, "#ffd94d", h - 176], ["HULL", f.hull, "#7ee08a", h - 196]]) {
    ctx.fillStyle = "rgba(9,34,48,0.78)"; roundRect(ctx, 18, yy, 300, 17, 8); ctx.fill();
    ctx.fillStyle = colour; roundRect(ctx, 21, yy + 3, 294 * Math.max(0, value) / 100, 11, 5); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "800 10.5px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`${label} ${Math.round(value)}%`, 26, yy + 13);
  }

  // Centre message ribbon.
  if (f.message && (opts.alwaysMessage || f.time - f.messageAt < 4)) {
    ctx.font = "700 19px system-ui, sans-serif";
    const tw = ctx.measureText(f.message).width;
    panel(ctx, w / 2 - tw / 2 - 18, 96, tw + 36, 40);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    ctx.fillText(f.message, w / 2, 122);
  }
  if (opts.gradeBadge && f.grade) drawGradeBadge(ctx, w - 128, 196, f.grade);
  if (opts.controls) {
    ctx.fillStyle = "rgba(9,34,48,0.72)"; roundRect(ctx, w / 2 - 330, h - 44, 660, 32, 10); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "600 14px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("← → bank · ↑ ↓ pitch · Shift/Ctrl throttle · mouse steers · P pause · R restart", w / 2, h - 23);
  }
}

export function drawGradeBadge(ctx, cx, cy, grade) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.12);
  ctx.fillStyle = grade.colour; ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = "center";
  ctx.font = "900 52px system-ui, sans-serif"; ctx.fillText(grade.grade, 0, 12);
  ctx.font = "800 11px system-ui, sans-serif"; ctx.fillText("LANDING", 0, 32);
  ctx.restore();
}

// Atlas screen: all six routes, the day's wind, and the medal case.
export function drawAtlas(ctx, w, h, routes, wind, selected, owned) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#0e3a52"); g.addColorStop(1, "#12707e");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffd94d"; ctx.textAlign = "left";
  ctx.font = "900 54px system-ui, sans-serif";
  ctx.fillText("TAILWIND", 44, 74);
  ctx.fillStyle = "#fff"; ctx.font = "600 20px system-ui, sans-serif";
  ctx.fillText("the wind picks your line — you pick the route", 46, 106);
  ctx.font = "600 16px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText(`${TOTALS.routes} routes · ${TOTALS.gates} numbered rings · ${TOTALS.gusts} gust zones · ${TOTALS.landmarks} named landmarks · ${TOTALS.medals} medals`, 46, 134);
  ctx.fillStyle = "#7ee0ff";
  ctx.fillText(`☀ ${wind.stamp} · ${wind.label} — same sky for every pilot today`, 46, 160);

  routes.forEach((route, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 44 + col * 404, y = 182 + row * 200, cw = 380, ch = 184;
    ctx.fillStyle = i === selected ? "rgba(255,217,77,0.96)" : "rgba(250,246,232,0.94)";
    roundRect(ctx, x, y, cw, ch, 16); ctx.fill();
    ctx.fillStyle = INK; ctx.textAlign = "left";
    ctx.font = "900 25px system-ui, sans-serif";
    ctx.fillText(`${i + 1}. ${route.name}`, x + 20, y + 38);
    ctx.font = "600 15px system-ui, sans-serif"; ctx.fillStyle = "rgba(13,43,58,0.75)";
    ctx.fillText(`${route.region} · wind ${route.wind} kt · gusts ±${route.gustPush} kt`, x + 20, y + 62);
    // Mini route line with ring dots.
    ctx.strokeStyle = "#12707e"; ctx.lineWidth = 3; ctx.beginPath();
    route.gates.forEach((gate, gi) => {
      const gx = x + 24 + gi * 29, gy = y + 104 - gate.x * 0.16;
      gi ? ctx.lineTo(gx, gy) : ctx.moveTo(gx, gy);
    });
    ctx.stroke();
    route.gates.forEach((gate, gi) => {
      ctx.fillStyle = "#ff7a1a"; ctx.beginPath();
      ctx.arc(x + 24 + gi * 29, y + 104 - gate.x * 0.16, 5, 0, 7); ctx.fill();
    });
    ctx.fillStyle = "rgba(13,43,58,0.85)"; ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillText("◆ " + route.landmarks.slice(0, 2).map((m) => m.name).join("  ◆ "), x + 20, y + 130);
    ctx.fillText("◆ " + route.landmarks.slice(2).map((m) => m.name).join("  ◆ "), x + 20, y + 149);
    const medals = medalBook(route).map((m) => (owned.has(m.id) ? "★" : "☆") + " " + m.name).join("   ");
    ctx.font = "700 13.5px system-ui, sans-serif"; ctx.fillStyle = "#8a6a1f";
    ctx.fillText(medals, x + 20, y + 170);
  });
  ctx.fillStyle = "#fff"; ctx.font = "700 17px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(`Medal case ${owned.size} of ${ALL_MEDALS.length} · press 1–6 or click a route, Enter to fly · landings graded S–D`, w / 2, h - 26);
}

// Debrief panel over the landed scene.
export function drawDebrief(ctx, w, h, f, wonNames) {
  panel(ctx, w / 2 - 300, h / 2 - 190, 600, 380);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffd94d";
  ctx.font = "900 40px system-ui, sans-serif";
  ctx.fillText(f.grade.word, w / 2, h / 2 - 118);
  drawGradeBadge(ctx, w / 2, h / 2 - 34, f.grade);
  ctx.fillStyle = "#fff"; ctx.font = "600 19px system-ui, sans-serif";
  ctx.fillText(`${f.route.name} · rings ${f.gatesHit} of 12 clean · ${f.gatesMissed} missed`, w / 2, h / 2 + 52);
  ctx.fillText(`time ${f.time.toFixed(1)}s · fuel left ${Math.round(f.fuel)}% · hull ${Math.round(f.hull)}%`, w / 2, h / 2 + 84);
  ctx.fillStyle = "#7ee0ff";
  ctx.fillText(wonNames.length ? "Medals: " + wonNames.join(" · ") : "No medals this sortie — the wind keeps them", w / 2, h / 2 + 122);
  ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.font = "600 16px system-ui, sans-serif";
  ctx.fillText("Enter: fly again · Esc: route atlas", w / 2, h / 2 + 160);
}

// TAILWIND renderer: a chase view painted in flat poster colours — coast on
// one side, sea on the other, numbered rings hanging over the route line,
// and the little mail plane big in frame so the wind's shove reads clearly.

const FOCAL = 640;

export function project(f, w, h, x, y, z) {
  const dz = Math.max(8, z - f.z);
  const s = FOCAL / dz;
  return {
    x: w / 2 + (x - f.x) * s,
    y: h * 0.46 - (y - f.y) * s,
    s, dz,
  };
}

function seeded(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

export function drawSky(ctx, w, h, route, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  g.addColorStop(0, route.sky[0]); g.addColorStop(1, route.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Sun with a soft halo, upper right.
  const sunX = w * 0.8, sunY = h * 0.16;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  halo.addColorStop(0, "rgba(255,244,190,0.95)"); halo.addColorStop(1, "rgba(255,244,190,0)");
  ctx.fillStyle = halo; ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  // Poster clouds drifting with the daily wind.
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  for (let i = 0; i < 9; i++) {
    const cx = ((seeded(i) * 1.3 + t * 0.004 * (1 + i % 3)) % 1.25 - 0.12) * w;
    const cy = h * (0.07 + seeded(i + 40) * 0.26);
    const r = 22 + seeded(i + 80) * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.9, r * 0.55, 0, 0, 7);
    ctx.ellipse(cx + r * 0.8, cy + r * 0.18, r * 1.2, r * 0.45, 0, 0, 7);
    ctx.fill();
  }
  // Far headlands, two parallax ridges.
  for (const [base, amp, colour] of [[0.47, 46, "rgba(70,110,120,0.45)"], [0.5, 30, "rgba(52,96,84,0.6)"]]) {
    ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(0, h * base);
    for (let x = 0; x <= w; x += 32) {
      ctx.lineTo(x, h * base - Math.abs(Math.sin(x * 0.004 + base * 40)) * amp - seeded(x) * 8);
    }
    ctx.lineTo(w, h * 0.56); ctx.lineTo(0, h * 0.56); ctx.closePath(); ctx.fill();
  }
}

// Ground plane in perspective strips: sea left, sand seam, land right, with
// field patches and moving distance lines so speed is visible.
export function drawGround(ctx, w, h, f) {
  const route = f.route, horizon = h * 0.5;
  for (let i = 26; i >= 0; i--) {
    const z0 = f.z + i * 90, z1 = z0 + 92;
    const a = project(f, w, h, 0, 0, z0), b = project(f, w, h, 0, 0, z1);
    const yTop = Math.max(horizon, b.y), yBot = Math.min(h, a.y);
    if (yBot <= horizon) continue;
    const coastTop = project(f, w, h, -190 + Math.sin(z1 * 0.0016) * 90, 0, z1).x;
    const coastBot = project(f, w, h, -190 + Math.sin(z0 * 0.0016) * 90, 0, z0).x;
    ctx.fillStyle = route.sea;
    ctx.beginPath(); ctx.moveTo(0, yTop); ctx.lineTo(coastTop, yTop);
    ctx.lineTo(coastBot, yBot); ctx.lineTo(0, yBot); ctx.closePath(); ctx.fill();
    ctx.fillStyle = i % 2 ? route.land : shade(route.land, -14);
    ctx.beginPath(); ctx.moveTo(coastTop, yTop); ctx.lineTo(w, yTop);
    ctx.lineTo(w, yBot); ctx.lineTo(coastBot, yBot); ctx.closePath(); ctx.fill();
    // Sand seam along the waterline.
    ctx.strokeStyle = route.sand; ctx.lineWidth = Math.max(1, a.s * 7);
    ctx.beginPath(); ctx.moveTo(coastTop, yTop); ctx.lineTo(coastBot, yBot); ctx.stroke();
    // Field patches on the land side.
    if (i % 3 === 0) {
      const px = project(f, w, h, 130 + seeded(i * 7 + Math.floor(z0 / 270)) * 260, 0, z0 + 40);
      ctx.fillStyle = "rgba(255,240,170,0.22)";
      ctx.fillRect(px.x, yTop, Math.min(150, 90 * a.s), Math.max(2, yBot - yTop));
    }
    // Whitecaps.
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1.4;
    for (let k = 0; k < 3; k++) {
      const wx = seeded(i * 13 + k) * Math.max(40, coastBot - 60);
      const wy = yTop + seeded(i * 29 + k) * Math.max(2, yBot - yTop);
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 16 + a.s * 22, wy); ctx.stroke();
    }
  }
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amt));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

// One named landmark, drawn as a bold silhouette with a name plate when it
// is close enough to read — the route's postcards.
export function drawLandmark(ctx, w, h, f, mark) {
  const p = project(f, w, h, mark.x, 0, mark.z);
  if (p.dz > 1500 || p.x < -160 || p.x > w + 160) return;
  const u = Math.max(0.25, Math.min(15, p.s * 26));
  ctx.save(); ctx.translate(p.x, p.y);
  const ink = "#23404d";
  ctx.fillStyle = ink; ctx.strokeStyle = ink;
  switch (mark.kind) {
    case "lighthouse": case "tower": case "mast": {
      ctx.fillRect(-0.32 * u, -3.4 * u, 0.64 * u, 3.4 * u);
      ctx.fillStyle = "#e4572e"; ctx.fillRect(-0.32 * u, -2.6 * u, 0.64 * u, 0.55 * u);
      ctx.fillRect(-0.32 * u, -1.4 * u, 0.64 * u, 0.55 * u);
      ctx.fillStyle = "#ffd94d"; ctx.beginPath(); ctx.arc(0, -3.65 * u, 0.34 * u, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,217,77,0.35)";
      ctx.beginPath(); ctx.moveTo(0, -3.65 * u); ctx.lineTo(3.4 * u, -4.3 * u); ctx.lineTo(3.4 * u, -3 * u); ctx.closePath(); ctx.fill();
      break;
    }
    case "volcano": case "dune": case "hill": case "icewall": case "berg": {
      ctx.beginPath(); ctx.moveTo(-2.6 * u, 0); ctx.lineTo(-0.5 * u, -2.5 * u);
      ctx.lineTo(0.5 * u, -2.5 * u); ctx.lineTo(2.6 * u, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = mark.kind === "volcano" ? "#ff7a3c" : "#ffffff";
      ctx.beginPath(); ctx.moveTo(-0.5 * u, -2.5 * u); ctx.lineTo(0.5 * u, -2.5 * u);
      ctx.lineTo(0.28 * u, -1.95 * u); ctx.lineTo(-0.28 * u, -1.95 * u); ctx.closePath(); ctx.fill();
      break;
    }
    case "falls": case "arch": case "basalt": case "steps": {
      ctx.fillRect(-1.7 * u, -2.9 * u, 0.7 * u, 2.9 * u);
      ctx.fillRect(1.0 * u, -2.9 * u, 0.7 * u, 2.9 * u);
      ctx.fillRect(-1.7 * u, -3.1 * u, 3.4 * u, 0.5 * u);
      ctx.fillStyle = "rgba(190,235,255,0.85)";
      ctx.fillRect(-0.35 * u, -2.6 * u, 0.7 * u, 2.6 * u);
      break;
    }
    case "wreck": case "pier": case "causeway": case "inlet": {
      ctx.fillRect(-2.2 * u, -0.5 * u, 4.4 * u, 0.42 * u);
      for (let i = -2; i <= 2; i++) ctx.fillRect(i * u - 0.09 * u, -0.1 * u, 0.18 * u, 0.7 * u);
      ctx.beginPath(); ctx.moveTo(0.4 * u, -0.5 * u); ctx.lineTo(0.4 * u, -2.6 * u);
      ctx.lineTo(1.7 * u, -0.6 * u); ctx.closePath();
      ctx.fillStyle = "#f4ead2"; ctx.fill();
      break;
    }
    default: { // chapel, hut, roost, maze, saltpan, springs, chimney, rock
      ctx.fillRect(-1.1 * u, -1.5 * u, 2.2 * u, 1.5 * u);
      ctx.beginPath(); ctx.moveTo(-1.35 * u, -1.5 * u); ctx.lineTo(0, -2.6 * u);
      ctx.lineTo(1.35 * u, -1.5 * u); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd94d"; ctx.fillRect(-0.24 * u, -1.05 * u, 0.48 * u, 0.62 * u);
    }
  }
  ctx.restore();
  if (p.dz < 950) {
    ctx.font = `600 ${Math.max(11, Math.min(17, p.s * 15))}px system-ui, sans-serif`;
    const label = mark.name;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = "rgba(10,32,44,0.72)";
    roundRect(ctx, p.x - tw / 2 - 8, p.y - u * 4.35 - 12, tw + 16, 24, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    ctx.fillText(label, p.x, p.y - u * 4.35 + 5);
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// Numbered rings ahead, far to near; the next ring burns orange, cleared
// rings are gone, the rest wait in pale gold.
export function drawRings(ctx, w, h, f) {
  const gates = [...f.route.gates].reverse();
  for (const gate of gates) {
    if (gate.n <= f.nextGate || gate.z < f.z - 30 || gate.z - f.z > 1900) continue;
    const p = project(f, w, h, gate.x, gate.y, gate.z);
    const r = gate.r * p.s;
    const isNext = gate.n === f.nextGate + 1;
    ctx.lineWidth = Math.max(2, p.s * 2.6);
    ctx.strokeStyle = isNext ? "#ff7a1a" : "rgba(255,214,110,0.85)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.94, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = Math.max(1, p.s * 0.9);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.9, r * 0.85, 0, 0, 7); ctx.stroke();
    if (r > 15) {
      ctx.fillStyle = isNext ? "#ff7a1a" : "#8a6a1f";
      ctx.beginPath(); ctx.arc(p.x, p.y - r, Math.max(11, r * 0.3), 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.font = `800 ${Math.max(13, r * 0.36)}px system-ui, sans-serif`;
      ctx.fillText(String(gate.n), p.x, p.y - r + Math.max(5, r * 0.13));
    }
    if (isNext) { // dotted guide from the nose to the ring centre
      ctx.strokeStyle = "rgba(255,122,26,0.55)"; ctx.lineWidth = 2.4;
      ctx.setLineDash([3, 9]);
      ctx.beginPath(); ctx.moveTo(w / 2, h * 0.66); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

// The landing strip, appearing once the last ring is behind you.
export function drawRunway(ctx, w, h, f) {
  const z0 = f.route.length - 260, z1 = f.route.length + 240;
  if (z1 < f.z) return;
  const near = project(f, w, h, 0, 0, Math.max(z0, f.z + 40));
  const far = project(f, w, h, 0, 0, z1);
  const halfNear = 26 * near.s, halfFar = 26 * far.s;
  ctx.fillStyle = "#3d4750";
  ctx.beginPath();
  ctx.moveTo(near.x - halfNear, near.y); ctx.lineTo(far.x - halfFar, far.y);
  ctx.lineTo(far.x + halfFar, far.y); ctx.lineTo(near.x + halfNear, near.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(1.5, near.s * 1.6);
  ctx.setLineDash([14, 12]);
  ctx.beginPath(); ctx.moveTo(near.x, near.y); ctx.lineTo(far.x, far.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#ffd94d";
  ctx.font = "800 15px system-ui, sans-serif"; ctx.textAlign = "center";
  if (z1 - f.z < 1100 && far.y > h * 0.42) ctx.fillText("MAIL STRIP — land gentle, grade S–D", far.x, far.y - 14);
}

// Gust streaks: white ribbons streaming sideways through a gust zone, so
// the shove is visible before it is felt.
export function drawGustStreaks(ctx, w, h, f, t) {
  if (!f.gustNow) return;
  const dir = Math.sign(f.gustNow.push) || 1;
  ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const lane = seeded(i * 3 + 5);
    const speed = 0.55 + seeded(i) * 0.7;
    const prog = (lane + t * speed * 0.24) % 1;
    const x = dir > 0 ? prog * (w + 240) - 120 : w + 120 - prog * (w + 240);
    const y = h * (0.18 + seeded(i + 60) * 0.55);
    ctx.lineWidth = 2 + seeded(i + 9) * 3;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dir * 60, y - 9, x + dir * 128, y + 4); ctx.stroke();
  }
}

// The mail plane, chase view: cream fuselage, teal wings, orange stripe,
// spinning prop disc, banking with the pilot's input.
export function drawPlane(ctx, w, h, f, t) {
  const cx = w / 2, cy = h * 0.7 - f.pitch * 26;
  const bank = f.bank * 0.5;
  // Shadow on the ground far below.
  ctx.fillStyle = "rgba(10,40,50,0.28)";
  ctx.beginPath();
  ctx.ellipse(cx + f.x * 0.12, h * 0.94, 120 - f.y * 0.14, 15, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(bank);
  const u = Math.min(w, h) / 415;
  // Tailplane and fin.
  ctx.fillStyle = "#12707e";
  ctx.beginPath(); ctx.moveTo(-8 * u, 34 * u); ctx.lineTo(-58 * u, 58 * u);
  ctx.lineTo(-50 * u, 68 * u); ctx.lineTo(-4 * u, 52 * u); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(8 * u, 34 * u); ctx.lineTo(58 * u, 58 * u);
  ctx.lineTo(50 * u, 68 * u); ctx.lineTo(4 * u, 52 * u); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff7a1a";
  ctx.beginPath(); ctx.moveTo(0, 26 * u); ctx.lineTo(0, -26 * u);
  ctx.lineTo(17 * u, 30 * u); ctx.closePath(); ctx.fill();
  // Main wings with cream tips.
  ctx.fillStyle = "#1593a3";
  ctx.beginPath(); ctx.moveTo(-16 * u, -2 * u); ctx.lineTo(-172 * u, 16 * u);
  ctx.lineTo(-166 * u, 34 * u); ctx.lineTo(-14 * u, 24 * u); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(16 * u, -2 * u); ctx.lineTo(172 * u, 16 * u);
  ctx.lineTo(166 * u, 34 * u); ctx.lineTo(14 * u, 24 * u); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff4dc";
  ctx.beginPath(); ctx.moveTo(-172 * u, 16 * u); ctx.lineTo(-140 * u, 12 * u);
  ctx.lineTo(-138 * u, 30 * u); ctx.lineTo(-166 * u, 34 * u); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(172 * u, 16 * u); ctx.lineTo(140 * u, 12 * u);
  ctx.lineTo(138 * u, 30 * u); ctx.lineTo(166 * u, 34 * u); ctx.closePath(); ctx.fill();
  // Fuselage.
  const body = ctx.createLinearGradient(0, -70 * u, 0, 70 * u);
  body.addColorStop(0, "#fff8e8"); body.addColorStop(1, "#e8d9b8");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 4 * u, 34 * u, 54 * u, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#ff7a1a"; ctx.fillRect(-33 * u, 22 * u, 66 * u, 9 * u);
  // Canopy with a pilot silhouette.
  ctx.fillStyle = "#bfe6f2";
  ctx.beginPath(); ctx.ellipse(0, -8 * u, 17 * u, 27 * u, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#274b5c";
  ctx.beginPath(); ctx.arc(0, -2 * u, 8.5 * u, 0, 7); ctx.fill();
  ctx.fillStyle = "#e4572e"; ctx.fillRect(-9 * u, -13 * u, 18 * u, 6 * u);
  // Nose and prop disc.
  ctx.fillStyle = "#12707e";
  ctx.beginPath(); ctx.ellipse(0, -48 * u, 21 * u, 14 * u, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(40,60,70,0.4)"; ctx.lineWidth = 5 * u;
  ctx.beginPath(); ctx.ellipse(0, -56 * u, 44 * u, 9 * u, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = "rgba(40,60,70,0.75)"; ctx.lineWidth = 4 * u;
  const blade = t * 42;
  ctx.beginPath();
  ctx.moveTo(Math.cos(blade) * -42 * u, -56 * u + Math.sin(blade) * 8 * u);
  ctx.lineTo(Math.cos(blade) * 42 * u, -56 * u - Math.sin(blade) * 8 * u);
  ctx.stroke();
  // Mail satchel mark on the flank.
  ctx.fillStyle = "#12707e"; ctx.font = `800 ${17 * u}px system-ui, sans-serif`;
  ctx.textAlign = "center"; ctx.fillText("✉", 0, 50 * u);
  ctx.restore();
}

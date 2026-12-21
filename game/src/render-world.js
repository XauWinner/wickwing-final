// Pseudo-3D chase-view world on plain canvas 2D: dusk sky, moonlit sea,
// readable layered islands, glowing lamp-rings and a lit runway ahead.
// Everything is projected from the aircraft's position each frame.

import { seededRandom } from './config.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const CENTRE_X = VIEW_W / 2;

const STARS = (() => {
  const rand = seededRandom(4242);
  return Array.from({ length: 170 }, () => ({
    x: rand() * VIEW_W,
    y: rand() * 300,
    r: 0.6 + rand() * 1.5,
    twinkle: rand() * Math.PI * 2,
  }));
})();

const CLOUDS = (() => {
  const rand = seededRandom(777);
  return Array.from({ length: 15 }, () => ({
    x: rand() * 1600 - 160,
    y: 38 + rand() * 172,
    w: 115 + rand() * 215,
    layer: 0.25 + rand() * 0.75,
    seed: rand() * 100,
  }));
})();

// Project a world point (lateral metres, altitude feet, metres ahead) to screen.
export function makeProjector(flight) {
  const horizonY = 306 + flight.pitch * 124;
  const project = (wx, wy, wz) => {
    const scale = 880 / (wz + 140);
    return {
      x: CENTRE_X + (wx - flight.x) * scale,
      y: horizonY + (flight.alt - wy) * scale * 0.42,
      scale,
    };
  };
  project.__dist = flight.dist;
  return { horizonY, project };
}

export function drawWorld(ctx, flight, time) {
  const { horizonY, project } = makeProjector(flight);
  drawSky(ctx, flight, horizonY, time);
  // The world tilts against the bank so a turn feels like a turn.
  ctx.save();
  ctx.translate(CENTRE_X, horizonY);
  ctx.rotate(-flight.bank * 0.5);
  ctx.translate(-CENTRE_X, -horizonY);
  drawSea(ctx, flight, horizonY, project, time);
  const drawables = [];
  for (const island of flight.route.islands) {
    const wz = island.dist - flight.dist;
    if (wz > -260 && wz < 4300) drawables.push({ wz, draw: () => drawIsland(ctx, island, project, time) });
  }
  for (const ring of flight.rings) {
    const wz = ring.dist - flight.dist;
    if (wz > -40 && wz < 2700) drawables.push({ wz, draw: () => drawRing(ctx, ring, project, time) });
  }
  const runwayWz = flight.route.length - flight.dist;
  if (runwayWz < 3000) {
    drawables.push({ wz: runwayWz + 260, draw: () => drawRunway(ctx, flight, project, time) });
  }
  drawables.sort((a, b) => b.wz - a.wz);
  for (const item of drawables) item.draw();
  ctx.restore();
}

function drawSky(ctx, flight, horizonY, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 60);
  sky.addColorStop(0, '#141b3d');
  sky.addColorStop(0.45, '#3a2c5c');
  sky.addColorStop(0.78, '#9c4a52');
  sky.addColorStop(1, '#e8845a');
  ctx.fillStyle = sky;
  ctx.fillRect(-80, -80, VIEW_W + 160, horizonY + 140);

  for (const star of STARS) {
    const alpha = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.8 + star.twinkle));
    ctx.fillStyle = `rgba(255,244,214,${alpha * (1 - star.y / 340)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Thin layered parallax wisps, warm underneath from the set sun. Each
  // cloud is three translucent strata so the sky and moon stay readable
  // through it instead of one opaque blob swallowing the frame.
  for (const cloud of CLOUDS) {
    const drift = (cloud.x - flight.dist * 0.012 * cloud.layer - flight.heading * 1.4 * cloud.layer) % 1700;
    const cx = drift < -260 ? drift + 1700 : drift;
    const cy = cloud.y + flight.pitch * 46 * cloud.layer;
    const w = cloud.w;
    ctx.fillStyle = 'rgba(56,42,84,0.32)';
    blob(ctx, cx, cy, w, w * 0.082, cloud.seed);
    ctx.fillStyle = 'rgba(104,70,104,0.20)';
    blob(ctx, cx - w * 0.06, cy - w * 0.02, w * 0.8, w * 0.058, cloud.seed + 7);
    ctx.fillStyle = 'rgba(238,150,96,0.17)';
    blob(ctx, cx + w * 0.03, cy + w * 0.034, w * 0.88, w * 0.036, cloud.seed + 3);
  }

  // Moon with a soft halo, upper right.
  const moonX = 912 - flight.heading * 0.22;
  const moonY = 104 + flight.pitch * 30;
  const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 130);
  halo.addColorStop(0, 'rgba(255,238,196,0.55)');
  halo.addColorStop(1, 'rgba(255,238,196,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 140, moonY - 140, 280, 280);
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 33, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,192,150,0.5)';
  for (const [dx, dy, r] of [[-10, -6, 7], [12, 9, 5], [4, -15, 4]]) {
    ctx.beginPath();
    ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function blob(ctx, cx, cy, w, h, seed) {
  const rand = seededRandom(Math.floor(seed * 1000));
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const bx = cx - w / 2 + (w / 4) * i + (rand() - 0.5) * 18;
    const by = cy + (rand() - 0.5) * h * 0.7;
    const br = w * (0.16 + rand() * 0.1);
    ctx.moveTo(bx + br, by);
    ctx.ellipse(bx, by, br, h * (0.75 + rand() * 0.5), 0, 0, Math.PI * 2);
  }
  ctx.fill();
}

function drawSea(ctx, flight, horizonY, project, time) {
  const sea = ctx.createLinearGradient(0, horizonY, 0, VIEW_H + 120);
  sea.addColorStop(0, '#7a4a56');
  sea.addColorStop(0.12, '#33566e');
  sea.addColorStop(0.45, '#173d57');
  sea.addColorStop(1, '#0a2438');
  ctx.fillStyle = sea;
  ctx.fillRect(-320, horizonY, VIEW_W + 640, VIEW_H - horizonY + 240);

  // Perspective swell lines scrolling under the aircraft.
  ctx.lineWidth = 1.4;
  for (let k = 0; k < 16; k++) {
    const wz = 55 * Math.pow(1.34, k) + (flight.dist % 55);
    const y = project(0, 0, wz).y;
    if (y > VIEW_H + 60) continue;
    ctx.strokeStyle = `rgba(168,216,234,${0.20 - k * 0.009})`;
    ctx.beginPath();
    ctx.moveTo(-320, y);
    ctx.lineTo(VIEW_W + 320, y);
    ctx.stroke();
  }
  // Converging lanes give the lateral drift something to read against.
  ctx.lineWidth = 1;
  for (let lane = -7; lane <= 7; lane++) {
    const wx = lane * 240 - (flight.x % 240);
    const near = project(wx + flight.x, 0, 30);
    const far = project(wx + flight.x, 0, 3800);
    ctx.strokeStyle = 'rgba(150,200,224,0.10)';
    ctx.beginPath();
    ctx.moveTo(near.x, near.y);
    ctx.lineTo(far.x, far.y);
    ctx.stroke();
  }

  // Moon glitter path on the water.
  const glitterX = 884 - flight.x * 0.06;
  const rand = seededRandom(99);
  for (let row = 0; row < 42; row++) {
    const y = horizonY + 8 + row * row * 0.34;
    if (y > VIEW_H) break;
    const spread = 14 + row * 3.4;
    const flicker = 0.25 + 0.55 * Math.abs(Math.sin(time * 2.1 + row * 1.7));
    ctx.fillStyle = `rgba(255,226,170,${flicker * 0.5})`;
    const dashW = 8 + rand() * spread * 0.7;
    ctx.fillRect(glitterX - dashW / 2 + (rand() - 0.5) * spread, y, dashW, 2.2);
  }
}

function drawIsland(ctx, island, project, time) {
  const wz = island.dist; // caller already filtered; project uses relative below
  const base = project(island.x, 0, wz - currentDist(project));
  const r = island.radius * base.scale;
  if (r < 3 || base.x < -r - 80 || base.x > VIEW_W + r + 80) return;
  const h = Math.max(4, island.height * base.scale * 0.42);
  const rand = seededRandom(island.seed);

  // Shallows, sand rim, then the green dome with a cliff face in shadow.
  ctx.fillStyle = 'rgba(64,160,168,0.35)';
  ellipse(ctx, base.x, base.y, r * 1.18, r * 0.20);
  ctx.fillStyle = '#dcb877';
  ellipse(ctx, base.x, base.y, r, r * 0.155);
  const dome = ctx.createLinearGradient(base.x - r, base.y - h, base.x + r, base.y);
  dome.addColorStop(0, '#4d8a4e');
  dome.addColorStop(0.55, '#2f6b3e');
  dome.addColorStop(1, '#1d4a30');
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.moveTo(base.x - r * 0.88, base.y);
  ctx.bezierCurveTo(base.x - r * 0.7, base.y - h * 1.05, base.x - r * 0.2, base.y - h * 1.18,
    base.x + r * 0.12, base.y - h);
  ctx.bezierCurveTo(base.x + r * 0.55, base.y - h * 0.82, base.x + r * 0.82, base.y - h * 0.4,
    base.x + r * 0.88, base.y);
  ctx.closePath();
  ctx.fill();
  // Sunlit ridge line.
  ctx.strokeStyle = 'rgba(255,196,120,0.55)';
  ctx.lineWidth = Math.max(1, r * 0.02);
  ctx.beginPath();
  ctx.moveTo(base.x - r * 0.86, base.y - h * 0.06);
  ctx.bezierCurveTo(base.x - r * 0.66, base.y - h * 1.02, base.x - r * 0.2, base.y - h * 1.14,
    base.x + r * 0.1, base.y - h * 0.98);
  ctx.stroke();

  if (r > 26) drawTrees(ctx, base, r, h, island, rand);
  if (r > 44) drawHouses(ctx, base, r, h, island, rand);
  if (island.lighthouse && r > 30) drawLighthouse(ctx, base, r, h, time);
}

// The projector closes over the flight; recover dist from a probe point.
function currentDist(project) {
  return project.__dist || 0;
}

function drawTrees(ctx, base, r, h, island, rand) {
  const count = Math.min(island.trees, Math.floor(r / 9));
  for (let i = 0; i < count; i++) {
    const tx = base.x + (rand() - 0.5) * r * 1.35;
    const lift = h * (0.25 + rand() * 0.55) * (1 - Math.abs(tx - base.x) / (r * 1.1));
    const ty = base.y - Math.max(2, lift);
    const th = Math.max(5, r * (0.10 + rand() * 0.08));
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(tx - th * 0.05, ty - th * 0.3, th * 0.1, th * 0.3);
    ctx.fillStyle = rand() < 0.5 ? '#1e5636' : '#2a6b42';
    ctx.beginPath();
    ctx.moveTo(tx, ty - th);
    ctx.lineTo(tx - th * 0.34, ty - th * 0.25);
    ctx.lineTo(tx + th * 0.34, ty - th * 0.25);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHouses(ctx, base, r, h, island, rand) {
  for (let i = 0; i < island.houses; i++) {
    const hx = base.x + (rand() - 0.5) * r * 1.25;
    const hy = base.y - h * (0.10 + rand() * 0.3);
    const hw = Math.max(7, r * 0.11);
    const hh = hw * 0.72;
    ctx.fillStyle = '#e8dcc4';
    ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
    ctx.fillStyle = '#8a3b2c';
    ctx.beginPath();
    ctx.moveTo(hx - hw * 0.62, hy - hh);
    ctx.lineTo(hx, hy - hh * 1.55);
    ctx.lineTo(hx + hw * 0.62, hy - hh);
    ctx.closePath();
    ctx.fill();
    // Lit windows: somebody is home, watching the lamps.
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(hx - hw * 0.28, hy - hh * 0.62, hw * 0.2, hh * 0.3);
    ctx.fillRect(hx + hw * 0.1, hy - hh * 0.62, hw * 0.2, hh * 0.3);
  }
}

function drawLighthouse(ctx, base, r, h, time) {
  const lx = base.x + r * 0.34;
  const ly = base.y - h * 0.72;
  const towerH = Math.max(16, r * 0.42);
  const towerW = towerH * 0.24;
  for (let band = 0; band < 4; band++) {
    ctx.fillStyle = band % 2 ? '#c9402e' : '#f0e8da';
    const y0 = ly - towerH + (towerH / 4) * band;
    const w0 = towerW * (0.78 + band * 0.09);
    ctx.fillRect(lx - w0 / 2, y0, w0, towerH / 4 + 1);
  }
  const lampY = ly - towerH - towerW * 0.4;
  const glow = ctx.createRadialGradient(lx, lampY, 1, lx, lampY, towerW * 3.4);
  glow.addColorStop(0, 'rgba(255,230,160,0.9)');
  glow.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - towerW * 3.4, lampY - towerW * 3.4, towerW * 6.8, towerW * 6.8);
  // Rotating beam.
  const angle = time * 0.9 + base.x * 0.01;
  ctx.fillStyle = 'rgba(255,236,180,0.16)';
  ctx.beginPath();
  ctx.moveTo(lx, lampY);
  ctx.lineTo(lx + Math.cos(angle) * r * 1.7, lampY + Math.sin(angle) * r * 0.5 - r * 0.12);
  ctx.lineTo(lx + Math.cos(angle) * r * 1.7, lampY + Math.sin(angle) * r * 0.5 + r * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(lx, lampY, Math.max(2, towerW * 0.34), 0, Math.PI * 2);
  ctx.fill();
}

function drawRing(ctx, ring, project, time) {
  const centre = project(ring.x, ring.alt, ring.dist - currentDist(project));
  const rad = ring.radius * centre.scale;
  if (rad < 4) return;
  const colour = ring.lit ? '#7fe08a' : ring.missed ? '#8a8f9a' : '#ffb84d';
  const pulse = ring.lit || ring.missed ? 1 : 0.85 + 0.15 * Math.sin(time * 3.2);

  ctx.fillStyle = ring.lit ? 'rgba(127,224,138,0.10)' : 'rgba(255,184,77,0.07)';
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, rad, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.shadowColor = colour;
  ctx.shadowBlur = Math.min(26, rad * 0.35) * pulse;
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2.4, rad * 0.085);
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, rad, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Twelve lamp bulbs around the hoop.
  const bulbs = 12;
  for (let i = 0; i < bulbs; i++) {
    const a = (i / bulbs) * Math.PI * 2 + time * 0.25;
    const bx = centre.x + Math.cos(a) * rad;
    const by = centre.y + Math.sin(a) * rad;
    ctx.fillStyle = ring.missed ? '#6d727c' : '#fff0bc';
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(1.6, rad * 0.055), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRunway(ctx, flight, project, time) {
  const thresholdWz = flight.route.length - flight.dist;
  const farWz = thresholdWz + 560;
  // The strip starts AT the threshold: no asphalt apron reaching toward the
  // camera, so the lit perspective trapezoid ahead stays readable instead of
  // ballooning under the fuselage. Clamped only for the rollout past it.
  const nearWz = Math.max(thresholdWz, -70);
  const halfWidth = 47;

  // Home island the strip sits on, layered like the archipelago: shallows,
  // a shadowed cliff band, sand rim, then two greens and a sunlit ridge.
  const isle = project(0, 0, thresholdWz + 280);
  const isleR = 382 * isle.scale;
  ctx.fillStyle = 'rgba(64,160,168,0.34)';
  ellipse(ctx, isle.x, isle.y + isleR * 0.03, isleR * 1.18, isleR * 0.15);
  ctx.fillStyle = '#5d4030';
  ellipse(ctx, isle.x, isle.y + isleR * 0.045, isleR * 1.03, isleR * 0.132);
  ctx.fillStyle = '#8a5f3d';
  ellipse(ctx, isle.x, isle.y + isleR * 0.02, isleR * 1.0, isleR * 0.122);
  ctx.fillStyle = '#e3c07e';
  ellipse(ctx, isle.x, isle.y - isleR * 0.004, isleR * 0.98, isleR * 0.112);
  const isleGreen = ctx.createLinearGradient(isle.x - isleR, isle.y, isle.x + isleR, isle.y);
  isleGreen.addColorStop(0, '#47854c');
  isleGreen.addColorStop(0.55, '#2f6b3e');
  isleGreen.addColorStop(1, '#1d4a30');
  ctx.fillStyle = isleGreen;
  ellipse(ctx, isle.x, isle.y - isleR * 0.03, isleR * 0.92, isleR * 0.096);
  // Low hills either side of the strip so the island has a skyline, not
  // just a flat disc, with sunlit crests like the archipelago domes.
  for (const side of [-1, 1]) {
    const hx = isle.x + side * isleR * 0.58;
    const hy = isle.y - isleR * 0.045;
    ctx.fillStyle = side < 0 ? '#3c7a46' : '#2a5f38';
    ctx.beginPath();
    ctx.moveTo(hx - isleR * 0.34, hy + isleR * 0.03);
    ctx.bezierCurveTo(hx - isleR * 0.2, hy - isleR * 0.15, hx + isleR * 0.08, hy - isleR * 0.175,
      hx + isleR * 0.2, hy - isleR * 0.095);
    ctx.bezierCurveTo(hx + isleR * 0.3, hy - isleR * 0.03, hx + isleR * 0.34, hy + isleR * 0.015,
      hx + isleR * 0.34, hy + isleR * 0.03);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,120,0.5)';
    ctx.lineWidth = Math.max(1, isleR * 0.007);
    ctx.beginPath();
    ctx.moveTo(hx - isleR * 0.32, hy + isleR * 0.01);
    ctx.bezierCurveTo(hx - isleR * 0.18, hy - isleR * 0.145, hx + isleR * 0.08, hy - isleR * 0.17,
      hx + isleR * 0.19, hy - isleR * 0.093);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,196,120,0.55)';
  ctx.lineWidth = Math.max(1, isleR * 0.008);
  ctx.beginPath();
  ctx.ellipse(isle.x, isle.y - isleR * 0.03, isleR * 0.92, isleR * 0.096, 0, Math.PI * 1.04, Math.PI * 1.96);
  ctx.stroke();
  // Village lights, lit houses and tree clumps either side of the strip.
  const isleRand = seededRandom(20261220);
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? -1 : 1;
    const dx = side * isleR * (0.26 + isleRand() * 0.6);
    const dy = (isleRand() - 0.5) * isleR * 0.085 - isleR * 0.02;
    if (i % 4 === 0 && isleR > 90) {
      const hw = Math.max(6, isleR * 0.028);
      ctx.fillStyle = '#e8dcc4';
      ctx.fillRect(isle.x + dx - hw / 2, isle.y + dy - hw * 0.7, hw, hw * 0.7);
      ctx.fillStyle = '#8a3b2c';
      ctx.beginPath();
      ctx.moveTo(isle.x + dx - hw * 0.62, isle.y + dy - hw * 0.7);
      ctx.lineTo(isle.x + dx, isle.y + dy - hw * 1.25);
      ctx.lineTo(isle.x + dx + hw * 0.62, isle.y + dy - hw * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd97a';
      ctx.fillRect(isle.x + dx - hw * 0.16, isle.y + dy - hw * 0.48, hw * 0.32, hw * 0.3);
    } else if (i % 3 === 0) {
      ctx.fillStyle = '#ffd97a';
      ctx.fillRect(isle.x + dx, isle.y + dy, Math.max(2, isleR * 0.014), Math.max(2, isleR * 0.014));
    } else {
      ctx.fillStyle = 'rgba(24,74,44,0.9)';
      ctx.beginPath();
      ctx.arc(isle.x + dx, isle.y + dy, Math.max(2.4, isleR * 0.016), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const farL = project(-halfWidth, 0, farWz);
  const farR = project(halfWidth, 0, farWz);
  const nearL = project(-halfWidth, 0, nearWz);
  const nearR = project(halfWidth, 0, nearWz);

  const asphalt = ctx.createLinearGradient(0, farL.y, 0, nearL.y);
  asphalt.addColorStop(0, '#4b515d');
  asphalt.addColorStop(1, '#2b3038');
  ctx.fillStyle = asphalt;
  ctx.beginPath();
  ctx.moveTo(farL.x, farL.y);
  ctx.lineTo(farR.x, farR.y);
  ctx.lineTo(nearR.x, nearR.y);
  ctx.lineTo(nearL.x, nearL.y);
  ctx.closePath();
  ctx.fill();

  // Bright edge stripes converging to the far end sell the perspective.
  ctx.strokeStyle = 'rgba(245,240,220,0.88)';
  ctx.lineWidth = Math.max(1.6, 3.2 * nearL.scale);
  ctx.beginPath();
  ctx.moveTo(nearL.x, nearL.y);
  ctx.lineTo(farL.x, farL.y);
  ctx.moveTo(nearR.x, nearR.y);
  ctx.lineTo(farR.x, farR.y);
  ctx.stroke();

  // Centreline dashes rushing toward the pilot.
  ctx.fillStyle = 'rgba(250,245,226,0.95)';
  for (let d = 185; d < 545; d += 48) {
    const a = project(0, 0, thresholdWz + d);
    const b = project(0, 0, thresholdWz + d + 24);
    const w = Math.min(11, Math.max(1.2, 2.3 * a.scale));
    ctx.beginPath();
    ctx.moveTo(a.x - w, a.y);
    ctx.lineTo(a.x + w, a.y);
    ctx.lineTo(b.x + w * 0.7, b.y);
    ctx.lineTo(b.x - w * 0.7, b.y);
    ctx.closePath();
    ctx.fill();
  }

  // Threshold bars painted flat on the asphalt as perspective quads, then
  // the runway number BEYOND them, squashed so it reads from the approach.
  ctx.fillStyle = '#f7f2de';
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const wx = i * 12.5;
    const a = project(wx - 3.2, 0, thresholdWz + 7);
    const b = project(wx + 3.2, 0, thresholdWz + 7);
    const c = project(wx + 3.2, 0, thresholdWz + 42);
    const d = project(wx - 3.2, 0, thresholdWz + 42);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
  }
  const num = project(0, 0, thresholdWz + 118);
  if (num.scale > 0.38) {
    ctx.save();
    ctx.translate(num.x, num.y);
    ctx.scale(1, 0.46);
    ctx.fillStyle = 'rgba(247,242,222,0.96)';
    ctx.font = `800 ${Math.round(37 * num.scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('09', 0, 0);
    ctx.restore();
  }

  // Edge lights: green at the threshold, amber along, red at the far end,
  // plus a green threshold row and red far-end row across the strip.
  for (let d = 0; d <= 560; d += 38) {
    const p = project(0, 0, thresholdWz + d);
    const w = halfWidth * p.scale;
    const colour = d === 0 ? '#63e68a' : d >= 520 ? '#ff5a4d' : '#ffc46b';
    for (const side of [-1, 1]) {
      const lx = p.x + side * (w + 5 * p.scale);
      ctx.save();
      ctx.shadowColor = colour;
      ctx.shadowBlur = 15;
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(lx, p.y, Math.max(2.1, 3.4 * p.scale), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  for (const [d, colour] of [[0, '#63e68a'], [560, '#ff5a4d']]) {
    const p = project(0, 0, thresholdWz + d);
    const w = halfWidth * p.scale;
    ctx.save();
    ctx.shadowColor = colour;
    ctx.shadowBlur = 13;
    ctx.fillStyle = colour;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(p.x + i * w * 0.27, p.y, Math.max(1.9, 3 * p.scale), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // PAPI glidepath lights beside the threshold: two white, two red.
  for (let i = 0; i < 4; i++) {
    const p = project(-halfWidth - 16 - i * 11, 0, thresholdWz + 14);
    ctx.save();
    ctx.shadowColor = i < 2 ? '#fff3d0' : '#ff5a4d';
    ctx.shadowBlur = 12;
    ctx.fillStyle = i < 2 ? '#fff3d0' : '#ff5a4d';
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(2, 3.1 * p.scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Approach light bars over the water, strobes flashing in sequence
  // toward the threshold.
  for (let i = 1; i <= 4; i++) {
    const wz = thresholdWz - i * 62;
    if (wz < 140) break;
    const barL = project(-11, 0, wz);
    const barR = project(11, 0, wz);
    ctx.strokeStyle = 'rgba(255,246,220,0.45)';
    ctx.lineWidth = Math.max(1.3, 2.2 * barL.scale);
    ctx.beginPath();
    ctx.moveTo(barL.x, barL.y);
    ctx.lineTo(barR.x, barR.y);
    ctx.stroke();
    const p = project(0, 0, wz);
    const phase = (time * 2.4 - i * 0.35) % 1;
    if (phase < 0.3) {
      ctx.save();
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 13;
      ctx.fillStyle = 'rgba(255,255,255,0.97)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.min(6, Math.max(2.2, 3 * p.scale)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}

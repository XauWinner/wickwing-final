// Instruments a pilot actually flies by, sized to survive a thumbnail:
// ALT / SPD / HDG numerals, compass strip, flame gauge, lamp pips,
// attitude ball, wind and contract readouts, and the title banner.

import { FORMULA, LAMPS_PER_ROUTE, MECHANIC } from './config.js';
import { flameCapacity, nextRing, worstPart } from './physics.js';
import { makeProjector } from './render-world.js';

const PANEL = 'rgba(10,16,28,0.72)';
const EDGE = 'rgba(255,196,120,0.55)';
const INK = '#f7ead0';
const AMBER = '#ffb84d';
const CYAN = '#8fe3f2';

export function panel(ctx, x, y, w, h, radius = 14) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

function label(ctx, text, x, y, colour = AMBER) {
  ctx.fillStyle = colour;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(text, x, y);
}

function bigNumber(ctx, text, x, y, colour = INK) {
  ctx.fillStyle = colour;
  ctx.font = '800 40px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, game, time) {
  const flight = game.flight;
  drawFlightData(ctx, flight);
  drawCompass(ctx, flight);
  drawFlameAndLamps(ctx, flight, time);
  drawAttitude(ctx, flight);
  drawWindContract(ctx, flight);
  if (game.bannerT <= 0) drawNextRingMarker(ctx, flight, time);
  if (game.messageT > 0 && game.message) drawMessage(ctx, game.message);
  if (game.bannerT > 0) drawBanner(ctx, Math.min(1, game.bannerT));
}

function drawFlightData(ctx, flight) {
  panel(ctx, 22, 22, 252, 176);
  label(ctx, 'ALT ft', 40, 52);
  bigNumber(ctx, String(Math.max(0, Math.round(flight.alt))).padStart(4, '0'), 118, 58);
  label(ctx, 'SPD kt', 40, 104);
  const stall = flight.speed < 58;
  bigNumber(ctx, String(Math.round(flight.speed)).padStart(3, '0'), 118, 110, stall ? '#ff7a5c' : INK);
  label(ctx, 'HDG °', 40, 156);
  bigNumber(ctx, String(Math.round(flight.heading) % 360).padStart(3, '0'), 118, 162, CYAN);
  // Throttle lever readout under the numerals.
  label(ctx, 'THR', 40, 188, CYAN);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(88, 176, 160, 12);
  ctx.fillStyle = flight.engineLit ? AMBER : '#ff5a4d';
  ctx.fillRect(88, 176, 160 * flight.throttle, 12);
}

function drawCompass(ctx, flight) {
  const cx = 640;
  const y = 22;
  panel(ctx, cx - 210, y, 420, 52);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - 210, y, 420, 52, 14);
  ctx.clip();
  const points = [[0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'], [225, 'SW'], [270, 'W'], [315, 'NW']];
  ctx.textAlign = 'center';
  for (let deg = -90; deg <= 90; deg += 15) {
    const heading = ((Math.round(flight.heading / 15) * 15 + deg) % 360 + 360) % 360;
    const x = cx + (deg - (flight.heading % 15)) * 4.4;
    const named = points.find(([d]) => d === heading);
    if (named && Math.abs(x - cx) < 182) {
      ctx.fillStyle = named[1] === 'E' ? AMBER : INK;
      ctx.font = '800 24px system-ui, sans-serif';
      ctx.fillText(named[1], x, y + 36);
    } else {
      ctx.fillStyle = 'rgba(247,234,208,0.55)';
      ctx.fillRect(x - 1, y + 30, 2, 12);
    }
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(cx - 9, y + 2);
  ctx.lineTo(cx + 9, y + 2);
  ctx.lineTo(cx, y + 16);
  ctx.closePath();
  ctx.fill();
}

function drawFlameAndLamps(ctx, flight, time) {
  const x = 1280 - 22 - 292;
  panel(ctx, x, 22, 292, 176);
  const pct = Math.round((flight.flame / flameCapacity(flight)) * 100);
  label(ctx, 'FLAME', x + 18, 52, AMBER);
  bigNumber(ctx, `${pct}%`, x + 108, 58, pct < 22 ? '#ff7a5c' : INK);
  // Gauge bar with a flame glyph that grows when diving feeds it.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + 18, 70, 256, 20);
  const grad = ctx.createLinearGradient(x + 18, 0, x + 274, 0);
  grad.addColorStop(0, '#ff6a2a');
  grad.addColorStop(0.6, '#ffb84d');
  grad.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 18, 70, 256 * (flight.flame / flameCapacity(flight)), 20);
  const feeding = flight.pitch < -0.06;
  ctx.fillStyle = feeding ? '#ffe9a8' : 'rgba(247,234,208,0.6)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(feeding ? '▲ dive feeding the flame' : flight.pitch > 0.06 ? '▼ climb spending flame' : '— flame holding', x + 18, 116);

  label(ctx, 'LAMPS', x + 18, 146, AMBER);
  ctx.fillStyle = INK;
  ctx.font = '800 30px ui-monospace, Menlo, monospace';
  ctx.fillText(`${flight.lamps}/${LAMPS_PER_ROUTE}`, x + 92, 150);
  for (let i = 0; i < LAMPS_PER_ROUTE; i++) {
    const ring = flight.rings[i];
    const px = x + 178 + i * 13.5;
    ctx.fillStyle = ring.lit ? '#7fe08a' : ring.missed ? '#5c626c' : 'rgba(255,184,77,0.35)';
    ctx.beginPath();
    ctx.arc(px, 140, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!flight.engineLit) {
    ctx.fillStyle = Math.sin(time * 6) > 0 ? '#ff5a4d' : '#ffb0a0';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText('FLAME OUT — DIVE!', x + 18, 182);
  } else if (flight.damage > 4) {
    const worst = worstPart(flight);
    label(ctx, `SCORCHED ${worst.name.toUpperCase()} ${Math.round(flight.parts[worst.id])}%`,
      x + 18, 182, flight.damage > 55 ? '#ff7a5c' : AMBER);
  } else if (flight.featsEarned.length > 0) {
    label(ctx, `FEATS ${flight.featsEarned.length}/12 this flight`, x + 18, 182, '#7fe08a');
  }
}

function drawAttitude(ctx, flight) {
  const cx = 104;
  const cy = 720 - 96;
  const r = 66;
  panel(ctx, 22, 720 - 196, 164, 174);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 8, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-flight.bank * 0.9);
  const pitchOffset = flight.pitch * 34;
  ctx.fillStyle = '#4a6f9e';
  ctx.fillRect(-r, -r + pitchOffset, r * 2, r - pitchOffset);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-r, pitchOffset, r * 2, r);
  ctx.strokeStyle = '#f7ead0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r, pitchOffset);
  ctx.lineTo(r, pitchOffset);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(247,234,208,0.7)';
  ctx.lineWidth = 2;
  for (const step of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-26, pitchOffset + step * 26);
    ctx.lineTo(26, pitchOffset + step * 26);
    ctx.stroke();
  }
  ctx.restore();
  // Fixed aircraft symbol.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 44, cy);
  ctx.lineTo(cx - 14, cy);
  ctx.lineTo(cx - 14, cy + 10);
  ctx.moveTo(cx + 44, cy);
  ctx.lineTo(cx + 14, cy);
  ctx.lineTo(cx + 14, cy + 10);
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, 'ATTITUDE', 40, 720 - 170, CYAN);
}

function drawWindContract(ctx, flight) {
  const x = 1280 - 22 - 292;
  const y = 720 - 196;
  panel(ctx, x, y, 292, 174);
  label(ctx, 'WIND', x + 18, y + 34, CYAN);
  ctx.fillStyle = INK;
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(flight.wind.name, x + 92, y + 36);
  // Drift arrow: length and direction are the push on the aircraft.
  const drift = flight.wind.drift + Math.sin(flight.time * 0.7) * flight.wind.drift * 0.35;
  const arrowY = y + 62;
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 40, arrowY);
  ctx.lineTo(x + 40 + drift * 3.4, arrowY);
  ctx.stroke();
  if (Math.abs(drift) > 2) {
    const dir = Math.sign(drift);
    ctx.fillStyle = CYAN;
    ctx.beginPath();
    ctx.moveTo(x + 40 + drift * 3.4 + dir * 12, arrowY);
    ctx.lineTo(x + 40 + drift * 3.4, arrowY - 8);
    ctx.lineTo(x + 40 + drift * 3.4, arrowY + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(247,234,208,0.75)';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(flight.wind.note, x + 18, y + 92);
  label(ctx, 'CONTRACT', x + 18, y + 122, AMBER);
  ctx.fillStyle = INK;
  ctx.font = '800 20px system-ui, sans-serif';
  if (ctx.measureText(flight.contract.name).width > 158) ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(flight.contract.name, x + 118, y + 124);
  ctx.fillStyle = 'rgba(247,234,208,0.8)';
  ctx.font = '600 15px system-ui, sans-serif';
  const goal = flight.contract.id === 'lamps'
    ? `lamps ${flight.lamps}/${LAMPS_PER_ROUTE} · then land`
    : flight.contract.id === 'timed'
      ? `par ${flight.route.parSeconds}s · flown ${Math.round(flight.time)}s`
      : `damage ${Math.round(flight.damage)}% · keep under 30%`;
  ctx.fillText(goal, x + 18, y + 152);
}

function drawNextRingMarker(ctx, flight, time) {
  const ring = nextRing(flight);
  const { project } = makeProjector(flight);
  let target;
  let caption;
  if (ring) {
    target = project(ring.x, ring.alt, ring.dist - flight.dist);
    caption = `LAMP ${flight.lamps + 1} · ${Math.max(0, Math.round(ring.dist - flight.dist))} m`;
  } else {
    target = project(0, 120, flight.route.length - flight.dist);
    caption = `RUNWAY · ${Math.max(0, Math.round(flight.route.length - flight.dist))} m`;
  }
  const mx = Math.max(70, Math.min(1210, target.x));
  const my = Math.max(188, Math.min(560, target.y - 86));
  const bob = Math.sin(time * 3.4) * 4;
  ctx.save();
  ctx.translate(mx, my + bob);
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.lineTo(-11, -4);
  ctx.lineTo(11, -4);
  ctx.closePath();
  ctx.fill();
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,16,28,0.75)';
  const w = ctx.measureText(caption).width + 22;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -34, w, 26, 8);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillText(caption, 0, -16);
  ctx.restore();
}

function drawMessage(ctx, message) {
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(message).width + 48;
  panel(ctx, 640 - w / 2, 92, w, 48, 24);
  ctx.fillStyle = INK;
  ctx.fillText(message, 640, 125);
}

// Opening banner over the live flight: name, mechanic and the one formula.
export function drawBanner(ctx, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  panel(ctx, 640 - 430, 104, 860, 112, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText('W I C K W I N G', 640, 158);
  ctx.fillStyle = INK;
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText(MECHANIC, 640, 186);
  ctx.fillStyle = AMBER;
  ctx.font = '800 17px ui-monospace, Menlo, monospace';
  ctx.fillText(`${FORMULA} · 12 feats`, 640, 208);
  ctx.restore();
}

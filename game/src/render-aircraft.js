// The aircraft itself: a big built machine in a dramatic rear-quarter chase
// view — nose driving toward the lamp-ring, near wing large in the foreground,
// far wing foreshortened, exhaust flame trailing behind the tail. The whole
// airframe pitches with the flight: nose down and flame roaring in a dive,
// nose up and flame shrinking to a candle in a climb. Side profile lives in
// the hangar below.

export function drawAircraftChase(ctx, flight, time) {
  const airframe = flight.airframe;
  // Offset low-left of centre so the ring and horizon stay readable ahead of
  // the nose; the camera sits behind and below the tail, never overhead.
  const cx = 565 + flight.bank * 74;
  const bob = Math.sin(time * 2.3) * 3;
  const shakeX = flight.shake > 0 ? (Math.random() - 0.5) * flight.shake * 9 : 0;
  const shakeY = flight.shake > 0 ? (Math.random() - 0.5) * flight.shake * 7 : 0;
  const cy = 458 - flight.pitch * 30 + bob + shakeY;

  ctx.save();
  ctx.translate(cx + shakeX, cy);
  // Pitch rotates the nose: dive (pitch<0) points it down toward the sea and
  // the next ring, climb (pitch>0) lifts it into the sky. Bank rolls the
  // whole airframe against the tilted world.
  ctx.rotate(-0.16 - flight.pitch * 0.46 + flight.bank * 0.34);
  const span = airframe.span;

  drawSpeedLines(ctx, flight, time);
  drawFarWing(ctx, airframe, span, time);
  drawTail(ctx, airframe);
  drawExhaustFlame(ctx, flight, time);
  drawFuselage(ctx, airframe);
  drawNearWing(ctx, airframe, span, time);
  drawCanopy(ctx, airframe, time);
  drawPropeller(ctx, flight, time);
  drawGear(ctx, airframe);
  ctx.restore();
}

function drawSpeedLines(ctx, flight, time) {
  // Wingtip vortices and slipstream streaks: motion you can see in a still.
  const feeding = Math.max(0, -flight.pitch);
  const energy = 0.25 + feeding * 0.75 + Math.max(0, flight.speed - 120) / 160;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const lane = -120 + i * 38;
    const drift = (time * (240 + i * 37)) % 190;
    const x = -150 - drift;
    const len = (46 + i * 9) * energy;
    ctx.strokeStyle = `rgba(220,238,250,${0.10 + 0.16 * energy})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, lane + 52);
    ctx.lineTo(x - len, lane + 52 + len * 0.22);
    ctx.stroke();
  }
  // Vortex curl off the near wingtip.
  ctx.strokeStyle = `rgba(255,220,170,${0.28 * energy})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-238, 158, 17 + feeding * 9, time * 6, time * 6 + 4.2);
  ctx.stroke();
  ctx.restore();
}

function drawExhaustFlame(ctx, flight, time) {
  // The visible tell of the mechanic, trailing behind the tail toward the
  // camera: dive and the flame roars long, climb and it shrinks to a candle.
  const feeding = Math.max(0, -flight.pitch);
  const spending = Math.max(0, flight.pitch);
  const strength = flight.engineLit
    ? 0.34 + feeding * 1.2 + flight.throttle * 0.34 - spending * 0.32
    : 0.06 + feeding * 0.5;
  const flicker = 1 + Math.sin(time * 41) * 0.13 + Math.sin(time * 67) * 0.07;
  const length = Math.min(245, Math.max(22, 190 * strength)) * flicker;
  const width = 16 + 20 * strength;
  const tailX = -178;
  const tailY = 40;
  // Glow first so the flame lights the tail and near wing.
  const glow = ctx.createRadialGradient(tailX, tailY, 4, tailX, tailY, 60 + length * 0.55);
  glow.addColorStop(0, `rgba(255,170,70,${0.42 * strength})`);
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(tailX - length - 70, tailY - 130, length + 150, 260);
  const layers = [
    ['rgba(255,106,42,0.88)', 1],
    ['rgba(255,176,66,0.94)', 0.68],
    ['rgba(255,240,190,0.98)', 0.38],
  ];
  for (const [colour, k] of layers) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY - width * k);
    ctx.bezierCurveTo(
      tailX - length * k * 0.45, tailY - width * k * 0.75 + length * k * 0.10,
      tailX - length * k * 0.82, tailY + length * k * 0.20,
      tailX - length * k, tailY + length * k * 0.34,
    );
    ctx.bezierCurveTo(
      tailX - length * k * 0.7, tailY + width * k * 0.55 + length * k * 0.12,
      tailX - length * k * 0.3, tailY + width * k,
      tailX, tailY + width * k,
    );
    ctx.closePath();
    ctx.fill();
  }
  if (!flight.engineLit) {
    ctx.fillStyle = 'rgba(190,196,208,0.35)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(tailX - 26 - i * 30, tailY + 8 + i * 10 + Math.sin(time * 3 + i * 2) * 7, 7 + i * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFarWing(ctx, airframe, span, time) {
  // Far wing: smaller, higher, foreshortened behind the fuselage.
  const reach = 205 * span;
  const grad = ctx.createLinearGradient(0, -170, 0, 10);
  grad.addColorStop(0, lighten(airframe.wing, 30));
  grad.addColorStop(1, shade(airframe.wing, 26));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-6, -18);
  ctx.lineTo(reach * 0.52, -158);
  ctx.quadraticCurveTo(reach * 0.62, -166, reach * 0.60, -128);
  ctx.lineTo(52, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,24,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = airframe.trim;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(reach * 0.40, -122);
  ctx.lineTo(reach * 0.47, -88);
  ctx.stroke();
  drawNavLight(ctx, reach * 0.56, -146, '#4dff88', time, 0.5);
}

function drawNearWing(ctx, airframe, span, time) {
  // Near wing: the big foreground diagonal that sells the chase camera.
  const reach = 300 * span;
  const grad = ctx.createLinearGradient(0, -10, 0, 190);
  grad.addColorStop(0, lighten(airframe.wing, 22));
  grad.addColorStop(0.55, airframe.wing);
  grad.addColorStop(1, shade(airframe.wing, 42));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(38, -6);
  ctx.lineTo(-reach * 0.82, 128);
  ctx.quadraticCurveTo(-reach * 0.88, 146, -reach * 0.74, 158);
  ctx.lineTo(-24, 62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,24,0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Trim stripe, aileron hinge and roundel, all in perspective.
  ctx.strokeStyle = airframe.trim;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-reach * 0.62, 96);
  ctx.lineTo(-reach * 0.50, 128);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,16,24,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(8, 38);
  ctx.lineTo(-reach * 0.66, 132);
  ctx.stroke();
  ctx.save();
  ctx.translate(-reach * 0.42, 82);
  ctx.rotate(0.52);
  ctx.scale(1, 0.62);
  ctx.fillStyle = airframe.trim;
  ctx.beginPath(); ctx.arc(0, 0, 23, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f3e9d2';
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawNavLight(ctx, -reach * 0.80, 140, '#ff4d4d', time, 0);
}

function drawNavLight(ctx, x, y, colour, time, phase) {
  ctx.save();
  ctx.shadowColor = colour;
  ctx.shadowBlur = 22;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if ((time * 1.1 + phase) % 1 < 0.06) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTail(ctx, airframe) {
  // Fin rising behind the canopy line, tailplane kicked toward the camera.
  const finGrad = ctx.createLinearGradient(0, -110, 0, 50);
  finGrad.addColorStop(0, lighten(airframe.body, 20));
  finGrad.addColorStop(1, shade(airframe.body, 34));
  ctx.fillStyle = finGrad;
  ctx.beginPath();
  ctx.moveTo(-188, 34);
  ctx.lineTo(-166, -86);
  ctx.quadraticCurveTo(-152, -104, -136, -88);
  ctx.lineTo(-104, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,12,20,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = airframe.trim;
  ctx.save();
  ctx.translate(-156, -64);
  ctx.rotate(0.18);
  ctx.fillRect(-16, -8, 34, 15);
  ctx.restore();
  ctx.save();
  ctx.translate(-148, -28);
  ctx.rotate(1.32);
  ctx.fillStyle = '#f7ead0';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WW-09', 0, 5);
  ctx.restore();
  const grad = ctx.createLinearGradient(0, 10, 0, 110);
  grad.addColorStop(0, lighten(airframe.wing, 12));
  grad.addColorStop(1, shade(airframe.wing, 42));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-150, 22);
  ctx.lineTo(-238, 74);
  ctx.quadraticCurveTo(-246, 88, -228, 92);
  ctx.lineTo(-128, 58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,24,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawFuselage(ctx, airframe) {
  // Tapered body along the diagonal axis: fat tail toward the camera,
  // nose narrowing away toward the ring.
  const grad = ctx.createLinearGradient(0, -70, 0, 80);
  grad.addColorStop(0, lighten(airframe.body, 36));
  grad.addColorStop(0.45, airframe.body);
  grad.addColorStop(1, shade(airframe.body, 52));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-196, 18);
  ctx.bezierCurveTo(-120, -30, -20, -52, 78, -48);
  ctx.bezierCurveTo(150, -44, 196, -30, 208, -14);
  ctx.bezierCurveTo(196, 8, 130, 30, 40, 44);
  ctx.bezierCurveTo(-60, 60, -160, 52, -196, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,12,20,0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Cheatline and panel seams following the axis.
  ctx.strokeStyle = airframe.trim;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-182, 30);
  ctx.quadraticCurveTo(0, 48, 188, -4);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(16,12,20,0.26)';
  ctx.lineWidth = 1.6;
  for (const x of [-110, -28, 58, 128]) {
    ctx.beginPath();
    ctx.moveTo(x, -34 + Math.abs(x) * 0.06);
    ctx.quadraticCurveTo(x + 8, 2, x, 42 - Math.abs(x) * 0.05);
    ctx.stroke();
  }
  // Exhaust stack on the near flank, tail lamp at the very tail.
  ctx.fillStyle = '#2c2c30';
  ctx.beginPath();
  ctx.ellipse(-128, 44, 17, 8, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.shadowColor = '#fff3c4';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#fff8dc';
  ctx.beginPath();
  ctx.arc(-194, 24, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCanopy(ctx, airframe, time) {
  // Lit glasshouse in three-quarter view: pilot against the instrument glow.
  const grad = ctx.createLinearGradient(0, -104, 0, -26);
  grad.addColorStop(0, '#c4e9f4');
  grad.addColorStop(0.5, '#5d93ad');
  grad.addColorStop(1, '#ffb84d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-34, -38);
  ctx.bezierCurveTo(-22, -84, 28, -104, 72, -92);
  ctx.bezierCurveTo(108, -82, 126, -58, 128, -38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = shade(airframe.body, 28);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(24,20,30,0.9)';
  ctx.beginPath();
  ctx.arc(42, -66, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(42, -40, 22, 11, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b04b';
  ctx.beginPath();
  ctx.arc(42, -72, 14.5, Math.PI * 1.02, Math.PI * 1.98);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, -88);
  ctx.quadraticCurveTo(16, -98, 48, -94);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,26,36,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(70, -92); ctx.lineTo(76, -38);
  ctx.moveTo(8, -98); ctx.lineTo(12, -38);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#7fe08a' : '#ffb84d';
    ctx.globalAlpha = 0.55 + 0.4 * Math.abs(Math.sin(time * 2 + i * 1.8));
    ctx.beginPath();
    ctx.arc(88 + i * 8, -44, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPropeller(ctx, flight, time) {
  // Blur disc edge-on at the nose, blades ghosting through it.
  const hubX = 214;
  const hubY = -16;
  const spin = flight.engineLit ? 26 + flight.throttle * 30 : 4;
  ctx.save();
  ctx.translate(hubX, hubY);
  ctx.rotate(0.22);
  ctx.fillStyle = 'rgba(230,238,246,0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,246,252,0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 96, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let blade = 0; blade < 3; blade++) {
    const a = time * spin + blade * (Math.PI * 2 / 3);
    const bx = Math.sin(a) * 15;
    const by = Math.cos(a) * 92;
    ctx.strokeStyle = 'rgba(38,34,40,0.55)';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = '#ffb84d';
    ctx.beginPath();
    ctx.moveTo(bx * 0.86, by * 0.86);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a3f47';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9d4de';
  ctx.beginPath();
  ctx.arc(4, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGear(ctx, airframe) {
  for (const [gx, gy, s] of [[-88, 52, 0.85], [64, 40, 1]]) {
    ctx.strokeStyle = '#22262d';
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 8 * s, gy + 44 * s);
    ctx.stroke();
    ctx.fillStyle = shade(airframe.body, 16);
    ctx.beginPath();
    ctx.ellipse(gx - 6 * s, gy + 34 * s, 12 * s, 22 * s, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#17191d';
    ctx.beginPath();
    ctx.ellipse(gx - 9 * s, gy + 56 * s, 13 * s, 16 * s, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a939e';
    ctx.beginPath();
    ctx.arc(gx - 9 * s, gy + 56 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Side profile for the hangar: nose right, idle flame, name on the flank.
export function drawAircraftSide(ctx, airframe, cx, cy, scale, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Idle exhaust flame at the tailpipe.
  const flicker = 1 + Math.sin(time * 31) * 0.18;
  ctx.fillStyle = 'rgba(255,140,52,0.9)';
  ctx.beginPath();
  ctx.moveTo(-196, 6);
  ctx.quadraticCurveTo(-196 - 44 * flicker, 0, -196 - 58 * flicker, 10);
  ctx.quadraticCurveTo(-196 - 30 * flicker, 16, -196, 16);
  ctx.closePath();
  ctx.fill();
  // Tail fin and tailplane.
  ctx.fillStyle = airframe.body;
  ctx.beginPath();
  ctx.moveTo(-198, -4);
  ctx.lineTo(-176, -78);
  ctx.quadraticCurveTo(-158, -86, -150, -70);
  ctx.lineTo(-138, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = airframe.trim;
  ctx.fillRect(-182, -66, 30, 13);
  ctx.fillStyle = shade(airframe.wing, 12);
  ctx.beginPath();
  ctx.moveTo(-206, 12);
  ctx.lineTo(-146, 4);
  ctx.lineTo(-138, 20);
  ctx.lineTo(-196, 26);
  ctx.closePath();
  ctx.fill();
  // Fuselage.
  const grad = ctx.createLinearGradient(0, -52, 0, 44);
  grad.addColorStop(0, lighten(airframe.body, 34));
  grad.addColorStop(0.55, airframe.body);
  grad.addColorStop(1, shade(airframe.body, 48));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-202, 2);
  ctx.bezierCurveTo(-120, -34, -30, -44, 62, -40);
  ctx.bezierCurveTo(150, -36, 204, -16, 214, 4);
  ctx.bezierCurveTo(204, 30, 140, 44, 40, 46);
  ctx.bezierCurveTo(-80, 48, -170, 30, -202, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,12,20,0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = airframe.trim;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-188, 20);
  ctx.quadraticCurveTo(0, 36, 196, 14);
  ctx.stroke();
  // Main wing, seen edge-on with its roundel.
  const wingGrad = ctx.createLinearGradient(0, 8, 0, 66);
  wingGrad.addColorStop(0, lighten(airframe.wing, 18));
  wingGrad.addColorStop(1, shade(airframe.wing, 38));
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-26, 14);
  ctx.lineTo(58, 8);
  ctx.lineTo(88, 62);
  ctx.quadraticCurveTo(40, 76, -2, 62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,12,20,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = airframe.trim;
  ctx.beginPath(); ctx.arc(34, 38, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f3e9d2';
  ctx.beginPath(); ctx.arc(34, 38, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.arc(34, 38, 4.5, 0, Math.PI * 2); ctx.fill();
  // Canopy glasshouse with pilot.
  const glass = ctx.createLinearGradient(0, -84, 0, -30);
  glass.addColorStop(0, '#c4e9f4');
  glass.addColorStop(0.6, '#5d93ad');
  glass.addColorStop(1, '#ffb84d');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-58, -34);
  ctx.bezierCurveTo(-44, -78, 6, -92, 44, -80);
  ctx.bezierCurveTo(78, -70, 92, -50, 96, -34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = shade(airframe.body, 26);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(24,20,30,0.9)';
  ctx.beginPath(); ctx.arc(18, -62, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b04b';
  ctx.beginPath(); ctx.arc(18, -68, 13.5, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.strokeStyle = 'rgba(20,26,36,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(44, -82); ctx.lineTo(48, -34);
  ctx.moveTo(-16, -88); ctx.lineTo(-12, -34);
  ctx.stroke();
  // Name on the flank.
  ctx.fillStyle = '#f7ead0';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(airframe.name.toUpperCase(), -104, 2);
  // Propeller blur at the nose.
  ctx.fillStyle = 'rgba(230,238,246,0.18)';
  ctx.beginPath();
  ctx.ellipse(222, 2, 17, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let blade = 0; blade < 3; blade++) {
    const a = time * 9 + blade * (Math.PI * 2 / 3);
    ctx.strokeStyle = 'rgba(38,34,40,0.6)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(222, 2);
    ctx.lineTo(222 + Math.sin(a) * 12, 2 + Math.cos(a) * 92);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a3f47';
  ctx.beginPath();
  ctx.ellipse(218, 2, 16, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Fixed gear.
  for (const gx of [-120, 66]) {
    ctx.strokeStyle = '#22262d';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(gx, 40);
    ctx.lineTo(gx + 4, 92);
    ctx.stroke();
    ctx.fillStyle = '#17191d';
    ctx.beginPath();
    ctx.arc(gx + 4, 104, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a939e';
    ctx.beginPath();
    ctx.arc(gx + 4, 104, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Tiny colour helpers so each airframe paint shades consistently.
export function shade(hex, amount) {
  return shiftColour(hex, -amount);
}
export function lighten(hex, amount) {
  return shiftColour(hex, amount);
}
function shiftColour(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp255 = (v) => Math.max(0, Math.min(255, v));
  const r = clamp255((n >> 16) + amount);
  const g = clamp255(((n >> 8) & 0xff) + amount);
  const b = clamp255((n & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
}

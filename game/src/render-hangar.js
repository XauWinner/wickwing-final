// Hangar, title and debrief screens: the aircraft on the floor under warm
// lamps, contract and upgrade cards, airframe chips, route and wind
// selectors. Every clickable region registers a zone for the input layer.

import { AIRFRAMES, CONTRACTS, FEATS, FORMULA, MECHANIC, ROUTES, UPGRADES, UPGRADE_MAX_LEVEL, WINDS } from './config.js';
import { drawAircraftSide } from './render-aircraft.js';
import { panel } from './render-hud.js';

const INK = '#f7ead0';
const AMBER = '#ffb84d';
const CYAN = '#8fe3f2';

function zone(game, x, y, w, h, action) {
  game.zones.push({ x, y, w, h, action });
}

function text(ctx, value, x, y, font, colour = INK, align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

export function drawHangar(ctx, game, time) {
  game.zones = [];
  drawHangarInterior(ctx, time);
  const airframe = AIRFRAMES[game.sel.airframe];

  text(ctx, 'WICKWING HANGAR', 36, 56, '900 40px system-ui, sans-serif', '#ffe9a8');
  const save = game.save;
  text(ctx, `${save.flights} flights · ${save.landings} landings · ${save.lampsLit} lamps lit · ${save.contractsDone} contracts · ${(save.feats || []).length}/${FEATS.length} feats · best ${save.bestScore}`,
    38, 84, '600 16px system-ui, sans-serif', 'rgba(247,234,208,0.8)');
  drawCoinPill(ctx, 1280 - 36, 30, save.coins);

  // The aircraft herself, idling on the floor.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(408, 508, 300, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  drawAircraftSide(ctx, airframe, 408, 372, 1.02, time);
  drawStatBars(ctx, airframe, save);

  drawScorchStrip(ctx, game);
  drawContractCards(ctx, game);
  drawUpgradeRows(ctx, game);
  drawBottomBar(ctx, game);
}

function drawHangarInterior(ctx, time) {
  const wall = ctx.createLinearGradient(0, 0, 0, 720);
  wall.addColorStop(0, '#2a2136');
  wall.addColorStop(0.62, '#3d2c33');
  wall.addColorStop(1, '#241a20');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 1280, 720);

  // Open door onto the dusk: sky, sea and island silhouettes behind the plane.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(70, 520);
  ctx.lineTo(70, 240);
  ctx.quadraticCurveTo(70, 110, 410, 104);
  ctx.quadraticCurveTo(750, 110, 750, 240);
  ctx.lineTo(750, 520);
  ctx.closePath();
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 100, 0, 520);
  sky.addColorStop(0, '#2c2a5c');
  sky.addColorStop(0.55, '#9c4a52');
  sky.addColorStop(0.78, '#e8845a');
  sky.addColorStop(0.8, '#33566e');
  sky.addColorStop(1, '#173d57');
  ctx.fillStyle = sky;
  ctx.fillRect(60, 96, 700, 434);
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath();
  ctx.arc(648, 196, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(29,42,58,0.9)';
  for (const [ix, iw, ih] of [[150, 210, 52], [430, 300, 68], [660, 170, 44]]) {
    ctx.beginPath();
    ctx.ellipse(ix, 452, iw / 2, ih / 2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,217,122,0.9)';
  for (let i = 0; i < 14; i++) {
    ctx.fillRect(120 + i * 44 + (i % 3) * 9, 428 - (i % 4) * 7, 4, 5);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,196,120,0.5)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(70, 520);
  ctx.lineTo(70, 240);
  ctx.quadraticCurveTo(70, 110, 410, 104);
  ctx.quadraticCurveTo(750, 110, 750, 240);
  ctx.lineTo(750, 520);
  ctx.stroke();

  // Arch ribs and hanging lamps.
  ctx.strokeStyle = 'rgba(16,12,22,0.65)';
  ctx.lineWidth = 13;
  for (const inset of [26, 92, 158]) {
    ctx.beginPath();
    ctx.moveTo(inset, 720);
    ctx.lineTo(inset, 300);
    ctx.quadraticCurveTo(inset, 40, 640, 34);
    ctx.quadraticCurveTo(1280 - inset, 40, 1280 - inset, 300);
    ctx.lineTo(1280 - inset, 720);
    ctx.stroke();
  }
  for (const lx of [210, 640]) {
    ctx.strokeStyle = '#17121e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 40);
    ctx.lineTo(lx, 92);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx, 106, 2, lx, 106, 92);
    glow.addColorStop(0, 'rgba(255,214,140,0.75)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 96, 10, 192, 192);
    ctx.fillStyle = '#2c2c30';
    ctx.beginPath();
    ctx.moveTo(lx - 24, 104);
    ctx.lineTo(lx + 24, 104);
    ctx.lineTo(lx + 11, 84);
    ctx.lineTo(lx - 11, 84);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(lx, 108, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Floor planks running to the door, warm pool of light under the plane.
  const floor = ctx.createLinearGradient(0, 520, 0, 720);
  floor.addColorStop(0, '#4a3428');
  floor.addColorStop(1, '#2c1e18');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 520, 1280, 200);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 46, 520);
    ctx.lineTo(640 + i * 150, 720);
    ctx.stroke();
  }
  const pool = ctx.createRadialGradient(408, 520, 30, 408, 520, 380);
  pool.addColorStop(0, 'rgba(255,196,120,0.20)');
  pool.addColorStop(1, 'rgba(255,196,120,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 430, 820, 200);
  void time;
}

function drawCoinPill(ctx, rightX, y, coins) {
  panel(ctx, rightX - 196, y, 196, 50, 25);
  ctx.fillStyle = '#ffcf5c';
  ctx.beginPath();
  ctx.arc(rightX - 164, y + 25, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8862b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(rightX - 164, y + 25, 10, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, `${coins} coins`, rightX - 138, y + 34, '800 24px system-ui, sans-serif', '#ffe9a8');
}

function drawStatBars(ctx, airframe, save) {
  panel(ctx, 70, 528, 676, 58, 12);
  const stats = [
    ['SPEED', airframe.maxSpeed / 230, `${airframe.maxSpeed} kt`],
    ['AGILITY', airframe.agility / 1.45, airframe.agility.toFixed(2)],
    ['FLAME', (airframe.flameCap + save.upgrades.tank * 20) / 190, `${airframe.flameCap + save.upgrades.tank * 20}`],
  ];
  stats.forEach(([name, frac, value], i) => {
    const x = 92 + i * 224;
    text(ctx, name, x, 552, '700 13px system-ui, sans-serif', AMBER);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, 560, 150, 11);
    ctx.fillStyle = i === 2 ? '#ff9a3d' : CYAN;
    ctx.fillRect(x, 560, 150 * Math.min(1, frac), 11);
    text(ctx, value, x + 158, 571, '700 14px ui-monospace, monospace', INK);
  });
}

function drawScorchStrip(ctx, game) {
  const scorch = game.save.scorch || {};
  const total = Object.values(scorch).reduce((sum, value) => sum + value, 0);
  panel(ctx, 70, 484, 676, 38, 12);
  const label = total > 0
    ? `SCORCH STAYS — wick ${Math.round(scorch.wick || 0)} · wing ${Math.round(scorch.wing || 0)} · tank ${Math.round(scorch.tank || 0)} · prop ${Math.round(scorch.prop || 0)}`
    : 'SCORCH — none. She flies clean.';
  text(ctx, label, 88, 508, '800 15px system-ui, sans-serif', total > 0 ? '#ff9a7a' : '#7fe08a');
  if (total > 0) {
    const cost = Math.round(total) * 4;
    ctx.fillStyle = game.save.coins >= 4 ? '#b8862b' : 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.roundRect(610, 491, 122, 24, 8); ctx.fill();
    text(ctx, `REPAIR ${cost}c · X`, 671, 508, '800 13px system-ui, sans-serif', '#fff6dd', 'center');
    zone(game, 610, 491, 122, 24, 'repair');
  }
}

function drawContractCards(ctx, game) {
  const x = 832;
  text(ctx, 'CONTRACTS — pick tonight\'s goal', x, 116, '800 17px system-ui, sans-serif', AMBER);
  CONTRACTS.forEach((contract, i) => {
    const y = 128 + i * 82;
    const selected = game.sel.contract === i;
    panel(ctx, x, y, 412, 72, 12);
    if (selected) {
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.roundRect(x, y, 412, 72, 12);
      ctx.stroke();
    }
    // Contract icon: lamp, clock or storm bolt.
    ctx.save();
    ctx.translate(x + 36, y + 36);
    if (contract.id === 'lamps') {
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff0bc';
      for (let b = 0; b < 8; b++) {
        const a = b / 8 * Math.PI * 2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 17, Math.sin(a) * 17, 3.4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (contract.id === 'timed') {
      ctx.strokeStyle = CYAN;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -12); ctx.moveTo(0, 0); ctx.lineTo(9, 4); ctx.stroke();
    } else {
      ctx.fillStyle = '#ffd95c';
      ctx.beginPath();
      ctx.moveTo(4, -20); ctx.lineTo(-11, 4); ctx.lineTo(-1, 4); ctx.lineTo(-6, 20);
      ctx.lineTo(12, -4); ctx.lineTo(1, -4);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    text(ctx, contract.name, x + 68, y + 30, '800 21px system-ui, sans-serif', selected ? '#ffe9a8' : INK);
    text(ctx, contract.goal, x + 68, y + 54, '600 14.5px system-ui, sans-serif', 'rgba(247,234,208,0.82)');
    text(ctx, `${contract.reward}c`, x + 396, y + 32, '800 19px system-ui, sans-serif', '#ffcf5c', 'right');
    zone(game, x, y, 412, 72, `contract:${i}`);
  });
}

function drawUpgradeRows(ctx, game) {
  const x = 832;
  text(ctx, 'UPGRADES — kept between flights', x, 396, '800 17px system-ui, sans-serif', AMBER);
  UPGRADES.forEach((upgrade, i) => {
    const y = 408 + i * 62;
    const level = game.save.upgrades[upgrade.id];
    const maxed = level >= UPGRADE_MAX_LEVEL;
    const cost = Math.round(upgrade.baseCost * Math.pow(1.55, level));
    const affordable = !maxed && game.save.coins >= cost;
    panel(ctx, x, y, 412, 54, 12);
    text(ctx, upgrade.name, x + 16, y + 24, '800 18px system-ui, sans-serif', INK);
    text(ctx, upgrade.note, x + 16, y + 44, '600 13.5px system-ui, sans-serif', 'rgba(247,234,208,0.78)');
    for (let pip = 0; pip < UPGRADE_MAX_LEVEL; pip++) {
      ctx.fillStyle = pip < level ? AMBER : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(x + 252 + pip * 17, y + 27, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Buy button.
    const bx = x + 344;
    ctx.fillStyle = maxed ? 'rgba(255,255,255,0.12)' : affordable ? '#b8862b' : 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.roundRect(bx, y + 9, 58, 36, 9);
    ctx.fill();
    text(ctx, maxed ? 'MAX' : `${cost}c`, bx + 29, y + 33, '800 16px system-ui, sans-serif',
      affordable ? '#fff6dd' : 'rgba(247,234,208,0.55)', 'center');
    zone(game, bx, y + 9, 58, 36, `upgrade:${upgrade.id}`);
  });
}

function drawBottomBar(ctx, game) {
  // Six airframe chips.
  AIRFRAMES.forEach((airframe, i) => {
    const x = 22 + i * 126;
    const y = 600;
    const selected = game.sel.airframe === i;
    panel(ctx, x, y, 118, 98, 12);
    if (selected) {
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.roundRect(x, y, 118, 98, 12);
      ctx.stroke();
    }
    // Mini wing silhouette in the airframe's paint.
    ctx.fillStyle = airframe.wing;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 40);
    ctx.lineTo(x + 52, y + 22);
    ctx.lineTo(x + 66, y + 22);
    ctx.lineTo(x + 104, y + 40);
    ctx.lineTo(x + 96, y + 50);
    ctx.lineTo(x + 22, y + 50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = airframe.body;
    ctx.beginPath();
    ctx.ellipse(x + 59, y + 40, 10, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    const words = airframe.name.split(' ');
    text(ctx, words[0], x + 59, y + 70, '800 15px system-ui, sans-serif', selected ? '#ffe9a8' : INK, 'center');
    text(ctx, words.slice(1).join(' '), x + 59, y + 88, '700 13px system-ui, sans-serif', 'rgba(247,234,208,0.75)', 'center');
    zone(game, x, y, 118, 98, `airframe:${i}`);
  });

  // Route and wind selectors.
  const route = ROUTES[game.sel.route];
  const wind = WINDS[game.sel.wind];
  selectorRow(ctx, game, 790, 600, 'ROUTE', `${route.name} · ${route.parSeconds}s par`, 'route');
  selectorRow(ctx, game, 790, 652, 'WIND', wind.name, 'wind');

  // Launch.
  const lx = 1052;
  const ly = 600;
  const grad = ctx.createLinearGradient(0, ly, 0, ly + 98);
  grad.addColorStop(0, '#ffb84d');
  grad.addColorStop(1, '#e07a2e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(lx, ly, 206, 98, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  text(ctx, 'LAUNCH', lx + 103, ly + 46, '900 34px system-ui, sans-serif', '#33190a', 'center');
  text(ctx, 'into the dusk ▸', lx + 103, ly + 74, '800 16px system-ui, sans-serif', '#5a2c10', 'center');
  zone(game, lx, ly, 206, 98, 'launch');
}

function selectorRow(ctx, game, x, y, name, value, kind) {
  panel(ctx, x, y, 248, 46, 11);
  text(ctx, name, x + 12, y + 19, '700 11.5px system-ui, sans-serif', AMBER);
  text(ctx, value, x + 12, y + 38, '700 14.5px system-ui, sans-serif', INK);
  for (const [dx, dir, glyph] of [[196, -1, '‹'], [224, 1, '›']]) {
    ctx.fillStyle = 'rgba(255,184,77,0.2)';
    ctx.beginPath();
    ctx.arc(x + dx + 9, y + 23, 12, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, glyph, x + dx + 9, y + 30, '800 20px system-ui, sans-serif', '#ffe9a8', 'center');
    zone(game, x + dx - 3, y + 8, 26, 30, `${kind}:${dir}`);
  }
}

export function drawTitle(ctx, game, time) {
  game.zones = [];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 18;
  text(ctx, 'WICKWING', 640, 128, '900 96px system-ui, sans-serif', '#ffe9a8', 'center');
  ctx.shadowBlur = 10;
  text(ctx, MECHANIC, 640, 168, '700 25px system-ui, sans-serif', INK, 'center');
  text(ctx, FORMULA, 640, 202, '800 21px ui-monospace, monospace', AMBER, 'center');
  ctx.restore();

  const route = ROUTES[game.sel.route];
  const airframe = AIRFRAMES[game.sel.airframe];
  const wind = WINDS[game.sel.wind];
  panel(ctx, 640 - 330, 556, 660, 44, 22);
  text(ctx, `${airframe.name} · ${route.name} · ${wind.name} · ${CONTRACTS[game.sel.contract].name}`,
    640, 585, '700 19px system-ui, sans-serif', INK, 'center');

  titleButton(ctx, game, 640 - 252, 616, 240, 62, 'FLY ▸', 'launch', true);
  titleButton(ctx, game, 640 + 12, 616, 240, 62, 'HANGAR', 'hangar', false);
  text(ctx, 'Arrows pitch & bank · W/S throttle · dive feeds the flame, climb spends it · M mute · Esc hangar',
    640, 706, '600 16px system-ui, sans-serif', 'rgba(247,234,208,0.85)', 'center');
  void time;
}

function titleButton(ctx, game, x, y, w, h, labelText, action, primary) {
  if (primary) {
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, '#ffb84d');
    grad.addColorStop(1, '#e07a2e');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = 'rgba(10,16,28,0.78)';
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, labelText, x + w / 2, y + 41, '900 27px system-ui, sans-serif', primary ? '#33190a' : '#ffe9a8', 'center');
  zone(game, x, y, w, h, action);
}

export function drawDebrief(ctx, game) {
  game.zones = [];
  const result = game.flight.result;
  ctx.fillStyle = 'rgba(6,10,20,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 640 - 320, 104, 640, 446, 22);
  text(ctx, result.headline.toUpperCase(), 640, 166, '900 44px system-ui, sans-serif', '#ffe9a8', 'center');
  const lines = [
    result.landed ? `Touchdown ${result.touchdown.score}/100 — ${result.touchdown.label}` : 'The sea keeps the wreck; the lamps keep the score.',
    `Lamps lit ${result.lamps}/8 · scorch damage ${result.damage}% · time ${Math.round(result.time)}s`,
    result.contractDone ? `Contract complete: ${game.flight.contract.name}` : `Contract missed: ${game.flight.contract.name}`,
    `Lamp coins ${result.lampCoins} · contract ${result.contractCoins} · landing ${result.landingCoins} · feats ${result.featCoins} (${result.feats.length}/12)`,
    result.story,
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 214 + i * 38, '700 21px system-ui, sans-serif', INK, 'center');
  });
  text(ctx, `+${result.totalCoins} coins · score ${result.score}`, 640, 424, '900 34px system-ui, sans-serif', '#ffcf5c', 'center');
  titleButton(ctx, game, 640 - 252, 462, 240, 62, 'HANGAR', 'hangar', true);
  titleButton(ctx, game, 640 + 12, 462, 240, 62, 'FLY AGAIN ▸', 'launch', false);
}

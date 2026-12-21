// WICKWING main loop: title over a living dusk, hangar, flight, debrief.
// Dive to feed your flame, climb to spend it — altitude is fuel.
// 48 routes x 6 airframes x 6 winds = 1,728 flights, 8 lamp-rings each,
// 3 contracts, 15 upgrade levels, 12 feats, 4 scorch parts.

import { AIRFRAMES, CONTRACTS, ROUTES, UPGRADES, UPGRADE_MAX_LEVEL, WINDS } from './config.js';
import { createFlight, stepFlight } from './physics.js';
import { drawWorld } from './render-world.js';
import { drawAircraftChase } from './render-aircraft.js';
import { drawHud } from './render-hud.js';
import { drawDebrief, drawHangar, drawTitle } from './render-hangar.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { loadSave, storeSave } from './save.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const audio = createAudio();

const game = {
  mode: 'title', // title | hangar | flying | debrief
  save: loadSave(),
  sel: { route: 3, airframe: 2, wind: 1, contract: 0 },
  flight: null,
  zones: [],
  message: '',
  messageT: 0,
  bannerT: 0,
  paused: false,
  muted: false,
  settled: false,
};

function selectedWind() {
  // The Storm Run contract always flies the gale, whatever the selector says.
  if (CONTRACTS[game.sel.contract].id === 'storm') return WINDS[2];
  return WINDS[game.sel.wind];
}

function makeFlight() {
  const flight = createFlight(
    ROUTES[game.sel.route],
    AIRFRAMES[game.sel.airframe],
    selectedWind(),
    CONTRACTS[game.sel.contract],
    game.save.upgrades,
    game.save.scorch,
  );
  flight.flame = flight.flameCap * 0.82;
  return flight;
}

function makeDemoFlight() {
  const flight = makeFlight();
  flight.dist = 1150;
  flight.alt = 980;
  flight.speed = 168;
  flight.pitch = -0.38;
  flight.bank = 0.34;
  flight.throttle = 0.72;
  flight.flame = flight.flameCap * 0.88;
  return flight;
}

function showMessage(text) {
  game.message = text;
  game.messageT = 3.4;
  statusLine.textContent = text;
}

function startFlight() {
  audio.unlock();
  game.flight = makeFlight();
  game.mode = 'flying';
  game.paused = false;
  game.settled = false;
  game.bannerT = 5;
  showMessage(`${game.flight.route.name} — ${game.flight.contract.goal}`);
}

function settleFlight(result) {
  if (game.settled) return;
  game.settled = true;
  const save = game.save;
  save.coins += result.totalCoins;
  save.flights += 1;
  if (result.landed) save.landings += 1;
  save.lampsLit += result.lamps;
  if (result.contractDone) save.contractsDone += 1;
  save.bestScore = Math.max(save.bestScore, result.score);
  save.feats = [...new Set([...(save.feats || []), ...result.feats])];
  // Scars are permanent until repaired: tonight's scorch boards tomorrow.
  save.scorch = Object.fromEntries(Object.entries(result.parts).map(
    ([part, value]) => [part, Math.min(18, Math.round(value))],
  ));
  storeSave(save);
  audio.setEngine(0, 0, false);
  if (result.landed) audio.touchdown();
  game.mode = 'debrief';
}

const flightEvents = {
  message: showMessage,
  lamp: () => audio.lampChime(),
  thud: () => audio.thud(),
  relight: () => audio.relight(),
  finish: settleFlight,
};

function buyUpgrade(id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  const level = game.save.upgrades[id];
  if (!upgrade || level >= UPGRADE_MAX_LEVEL) return;
  const cost = Math.round(upgrade.baseCost * Math.pow(1.55, level));
  if (game.save.coins < cost) {
    showMessage(`Need ${cost} coins for ${upgrade.name}`);
    return;
  }
  game.save.coins -= cost;
  game.save.upgrades[id] = level + 1;
  storeSave(game.save);
  audio.unlock();
  audio.lampChime();
}

function repairScorch() {
  const parts = game.save.scorch || {};
  const total = Object.values(parts).reduce((sum, value) => sum + value, 0);
  if (total <= 0) { showMessage('No scorch to repair — she is clean'); return; }
  let budget = Math.floor(game.save.coins / 4); // 4 coins per scorch point
  if (budget <= 0) { showMessage('Repair needs 4 coins per scorch point'); return; }
  let repaired = 0;
  for (const part of Object.keys(parts).sort((a, b) => parts[b] - parts[a])) {
    const fix = Math.min(parts[part], budget);
    parts[part] -= fix; budget -= fix; repaired += fix;
    if (budget <= 0) break;
  }
  game.save.coins -= repaired * 4;
  game.save.scorch = parts;
  storeSave(game.save);
  audio.unlock(); audio.lampChime();
  showMessage(repaired >= total
    ? `Scorch repaired — she flies clean for ${repaired * 4} coins`
    : `Repaired ${repaired} scorch points; the rest stays until you can pay`);
}

function doAction(action) {
  audio.unlock();
  const [kind, value] = action.split(':');
  if (kind === 'launch') startFlight();
  else if (kind === 'hangar') { game.mode = 'hangar'; audio.setEngine(0, 0, false); }
  else if (kind === 'airframe') game.sel.airframe = Number(value);
  else if (kind === 'contract') game.sel.contract = Number(value);
  else if (kind === 'route') game.sel.route = (game.sel.route + Number(value) + ROUTES.length) % ROUTES.length;
  else if (kind === 'wind') game.sel.wind = (game.sel.wind + Number(value) + WINDS.length) % WINDS.length;
  else if (kind === 'upgrade') buyUpgrade(value);
  else if (kind === 'repair') repairScorch();
}

function onKey(key) {
  if (key === 'm') { game.muted = !game.muted; return; }
  if (game.mode === 'title') {
    if (key === 'enter' || key === ' ') doAction('launch');
    else if (key === 'h') doAction('hangar');
  } else if (game.mode === 'hangar') {
    if (key === 'enter') doAction('launch');
    else if (key === 'escape') { game.mode = 'title'; game.flight = makeDemoFlight(); }
    else if (key >= '1' && key <= '6') game.sel.airframe = Number(key) - 1;
    else if (key === 'r') doAction('route:1');
    else if (key === 'f') doAction('wind:1');
    else if (key === 'c') game.sel.contract = (game.sel.contract + 1) % CONTRACTS.length;
    else if (key === 'u') buyUpgrade('wick');
    else if (key === 'i') buyUpgrade('wing');
    else if (key === 'o') buyUpgrade('tank');
    else if (key === 'x') repairScorch();
  } else if (game.mode === 'flying') {
    if (key === 'escape') doAction('hangar');
    else if (key === 'p') game.paused = !game.paused;
  } else if (game.mode === 'debrief') {
    if (key === 'enter' || key === 'escape') doAction('hangar');
    else if (key === 'f') doAction('launch');
  }
}

const input = createInput(canvas, onKey, (x, y) => {
  audio.unlock();
  const hit = game.zones.find((z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
  if (hit) doAction(hit.action);
});

game.flight = makeDemoFlight();

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt, now / 1000);
  drawFrame(now / 1000);
  requestAnimationFrame(frame);
}

function update(dt, time) {
  game.messageT = Math.max(0, game.messageT - dt);
  game.bannerT = Math.max(0, game.bannerT - dt);
  if (game.mode === 'title') {
    // Living backdrop: the demo aircraft cruises the dusk on its own.
    const demo = game.flight;
    demo.dist += dt * 46;
    if (demo.dist > demo.route.length - 900) demo.dist = 700;
    demo.bank = Math.sin(time * 0.35) * 0.38;
    demo.pitch = -0.3 + Math.sin(time * 0.5) * 0.16;
    demo.heading = 90 + Math.sin(time * 0.35) * 14;
    audio.setEngine(0, 0, false);
  } else if (game.mode === 'flying' && !game.paused) {
    stepFlight(game.flight, input.intentions(), dt, flightEvents);
    const flight = game.flight;
    audio.setEngine(flight.throttle, flight.speed, flight.engineLit && !game.muted);
  }
}

function drawFrame(time) {
  if (game.mode === 'hangar') {
    drawHangar(ctx, game, time);
    if (game.messageT > 0) {
      ctx.fillStyle = 'rgba(10,16,28,0.85)';
      ctx.beginPath();
      ctx.roundRect(640 - 260, 14, 520, 40, 20);
      ctx.fill();
      ctx.fillStyle = '#f7ead0';
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(game.message, 640, 41);
    }
    return;
  }
  drawWorld(ctx, game.flight, time);
  drawAircraftChase(ctx, game.flight, time);
  if (game.mode === 'title') drawTitle(ctx, game, time);
  else if (game.mode === 'flying') {
    drawHud(ctx, game, time);
    if (game.paused) {
      ctx.fillStyle = 'rgba(6,10,20,0.5)';
      ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = '900 52px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED — P to resume', 640, 370);
    }
  } else if (game.mode === 'debrief') {
    drawHud(ctx, game, time);
    drawDebrief(ctx, game);
  }
}

requestAnimationFrame(frame);

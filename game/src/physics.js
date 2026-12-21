// Flight model: the flame economy is the game. Diving feeds the flame,
// climbing and throttle spend it, wind pushes the aircraft off its line,
// low speed stalls, terrain bites, and the runway grades the touchdown.

import { FEATS, LAMPS_PER_ROUTE, SCORCH_PARTS } from './config.js';

const KT_TO_MS = 0.514444;
const STALL_SPEED_KT = 58;

export function createFlight(route, airframe, wind, contract, upgrades, carriedScorch = {}) {
  // Last flight's scars board with her: capped per part so she can always
  // fly home, but heavy enough that repair is a real hangar decision.
  const parts = Object.fromEntries(SCORCH_PARTS.map((part) => [
    part.id, Math.max(0, Math.min(18, Number(carriedScorch[part.id]) || 0)),
  ]));
  return {
    route,
    airframe,
    wind,
    contract,
    upgrades,
    // Rings are copied per flight so the catalogue route stays pristine.
    rings: route.rings.map((ring) => ({ ...ring, lit: false, missed: false })),
    dist: 0,            // metres flown along the route
    x: 0,               // lateral offset from the route line, metres
    alt: 900,           // feet
    speed: 128,         // knots
    pitch: 0,           // -1 full dive .. +1 full climb
    bank: 0,            // -1 .. +1
    heading: 90,        // degrees, routes run east into the dusk
    throttle: 0.55,
    flame: 0,           // set from capacity below
    flameCap: airframe.flameCap + upgrades.tank * 20,
    engineLit: true,
    damage: Math.min(100, parts.wick + parts.wing + parts.tank + parts.prop),
    parts,              // scorch per part, inherited until repaired
    inheritedScorch: { ...parts },
    featsEarned: [],    // feat ids earned this flight
    relights: 0,
    maxSpeedSeen: 128,
    maxAltSeen: 900,
    lamps: 0,
    coinsEarned: 0,
    time: 0,
    shake: 0,
    terrainCooldown: 0,
    finished: false,
    result: null,
  };
}

export function flameCapacity(flight) {
  // A scorched tank leaks capacity: the gauge itself shrinks.
  return Math.max(40, flight.flameCap - flight.parts.tank * 0.55);
}

export function worstPart(flight) {
  let worst = SCORCH_PARTS[0];
  for (const part of SCORCH_PARTS) {
    if (flight.parts[part.id] > flight.parts[worst.id]) worst = part;
  }
  return worst;
}

// Damage lands on a named part and immediately changes the flame economy:
// scorched wick feeds less, wing goes heavy, tank leaks, prop sags.
function scorch(flight, partId, amount, events, cause) {
  flight.parts[partId] = Math.min(60, flight.parts[partId] + amount);
  flight.damage = Math.min(100,
    flight.parts.wick + flight.parts.wing + flight.parts.tank + flight.parts.prop);
  const part = SCORCH_PARTS.find((s) => s.id === partId);
  events.message(`${cause} — ${part.name} scorched: ${part.effect}`);
}

function awardFeat(flight, featId, events) {
  if (flight.featsEarned.includes(featId)) return;
  flight.featsEarned.push(featId);
  const feat = FEATS.find((f) => f.id === featId);
  events.message(`Feat earned: ${feat.name} — ${feat.goal}`);
}

// input: { pitch, bank, throttleDelta } each -1..1. events: callbacks for
// message(text), lamp(), thud(), relight(), finish(result).
export function stepFlight(flight, input, dt, events) {
  if (flight.finished) return;
  const agility = flight.airframe.agility * (1 + flight.upgrades.wing * 0.12)
    * (1 - flight.parts.wing / 260); // scorched wing: heavy hands
  flight.time += dt;
  flight.terrainCooldown = Math.max(0, flight.terrainCooldown - dt);
  flight.shake = Math.max(0, flight.shake - dt * 2.2);

  // --- controls ease toward the pilot's hands, never snap -----------------
  flight.pitch += clamp(input.pitch - flight.pitch, -dt * 1.7 * agility, dt * 1.7 * agility);
  flight.bank += clamp(input.bank - flight.bank, -dt * 2.1 * agility, dt * 2.1 * agility);
  flight.throttle = clamp(flight.throttle + input.throttleDelta * dt * 0.55, 0, 1);

  // --- flame economy: altitude is fuel ------------------------------------
  const wickFeed = (1 + flight.upgrades.wick * 0.18) * (1 - flight.parts.wick / 210);
  if (flight.pitch < -0.06) {
    // Dive: rushing air feeds the wick, faster when already fast.
    flight.flame += -flight.pitch * 11.5 * wickFeed * (flight.speed / 125) * dt;
  } else if (flight.pitch > 0.06) {
    // Climb: the flame pays for every foot.
    flight.flame -= flight.pitch * 11.5 * flight.wind.burn * dt;
  }
  if (flight.engineLit) {
    flight.flame -= flight.throttle * 2.1 * flight.wind.burn * dt;
  }
  if (flight.wind.lift) {
    // Ember Updraft: rising air stokes the wick even in level flight.
    flight.flame += 1.6 * dt;
    flight.alt += 16 * dt;
  }
  flight.flame = clamp(flight.flame, 0, flameCapacity(flight));

  if (flight.engineLit && flight.flame <= 0) {
    flight.engineLit = false;
    events.message('Flame out — dive to relight the wick');
  } else if (!flight.engineLit && flight.flame > 9) {
    flight.engineLit = true;
    flight.relights += 1;
    awardFeat(flight, 'relit', events);
    events.relight();
    events.message('Wick relit — flame is back');
  }

  // --- speed, altitude, ground track --------------------------------------
  const thrust = flight.engineLit ? flight.throttle * 15 * (1 - flight.parts.prop / 230) : 0;
  const gravityTrade = -flight.pitch * 24; // dive gains speed, climb sheds it
  const drag = (flight.speed - 112) * 0.075;
  flight.speed = clamp(flight.speed + (thrust + gravityTrade - drag) * dt, 34,
    flight.airframe.maxSpeed - flight.parts.prop * 0.45);
  flight.maxSpeedSeen = Math.max(flight.maxSpeedSeen, flight.speed);
  flight.maxAltSeen = Math.max(flight.maxAltSeen, flight.alt);
  if (flight.pitch < -0.4 && flight.speed >= 190) awardFeat(flight, 'deep-dive', events);
  if (flight.alt >= 2400) awardFeat(flight, 'high-wick', events);
  flight.alt += flight.pitch * flight.speed * 1.55 * dt;
  flight.alt = Math.min(flight.alt, 3200);

  const groundSpeed = Math.max(18, flight.speed * KT_TO_MS - flight.wind.head * KT_TO_MS);
  flight.dist += groundSpeed * dt;
  const gust = Math.sin(flight.time * (flight.wind.gust ? 2.3 : 0.7)) * flight.wind.drift
    * (flight.wind.gust ? 0.85 : 0.35); // Ash Squall tears sideways
  flight.x += (Math.sin(flight.bank * 0.9) * flight.speed * 0.62 + flight.wind.drift + gust) * dt;
  flight.x = clamp(flight.x, -980, 980);
  flight.heading = (flight.heading + flight.bank * 15 * dt + 360) % 360;

  // --- stall and terrain: decisions have teeth -----------------------------
  if (flight.speed < STALL_SPEED_KT) {
    flight.shake = Math.min(1, flight.shake + dt * 2);
    flight.alt -= (STALL_SPEED_KT - flight.speed) * 2.4 * dt;
    flight.parts.wick = Math.min(60, flight.parts.wick + dt * 2.2);
    flight.damage = Math.min(100,
      flight.parts.wick + flight.parts.wing + flight.parts.tank + flight.parts.prop);
    if (Math.random() < dt * 0.7) events.message('Stall — nose down, trade height for speed');
  }
  for (const island of flight.route.islands) {
    const along = Math.abs(island.dist - flight.dist);
    if (along < island.radius * 0.72 && Math.abs(island.x - flight.x) < island.radius * 0.72
        && flight.alt < island.height && flight.terrainCooldown === 0) {
      const hitPart = flight.lamps % 2 === 0 ? 'wing' : 'prop';
      flight.alt = island.height + 90;
      flight.speed = Math.max(70, flight.speed - 26);
      flight.shake = 1;
      flight.terrainCooldown = 1.6;
      events.thud();
      scorch(flight, hitPart, 14, events, 'Clipped the island');
      if (flight.parts.tank === 0 && flight.damage >= 28) {
        scorch(flight, 'tank', 8, events, 'Tank seam split');
      }
    }
  }

  // --- lamp-rings ----------------------------------------------------------
  for (const ring of flight.rings) {
    if (ring.lit || ring.missed) continue;
    if (flight.dist >= ring.dist) {
      const centred = Math.abs(flight.x - ring.x) < 60 && Math.abs(flight.alt - ring.alt) < 215;
      if (centred) {
        ring.lit = true;
        flight.lamps += 1;
        flight.coinsEarned += 25;
        flight.flame = clamp(flight.flame + 6, 0, flameCapacity(flight));
        awardFeat(flight, 'first-light', events);
        if (flight.lamps >= LAMPS_PER_ROUTE) awardFeat(flight, 'full-string', events);
        events.lamp();
        events.message(`Lamp ${flight.lamps} of ${LAMPS_PER_ROUTE} lit — +25 coins, flame fed`);
      } else {
        ring.missed = true;
        events.message('Ring missed — it stays dark behind you');
      }
    }
  }

  // --- endings -------------------------------------------------------------
  if (flight.alt <= 0) {
    finishFlight(flight, events, false, 'Ditched in the dusk sea');
    return;
  }
  if (flight.damage >= 100) {
    finishFlight(flight, events, false, 'Airframe gave up');
    return;
  }
  if (flight.dist >= flight.route.length) {
    finishFlight(flight, events, true, 'Touchdown');
  }
}

function finishFlight(flight, events, landed, headline) {
  flight.finished = true;
  const touchdown = landed ? gradeTouchdown(flight) : { score: 0, label: 'no landing' };
  const contractDone = landed && checkContract(flight);
  if (landed) {
    const flamePct = flight.flame / flameCapacity(flight);
    if (touchdown.score >= 85) awardFeat(flight, 'greased', events);
    if (flamePct > 0.5) awardFeat(flight, 'flame-keeper', events);
    if (flamePct < 0.15) awardFeat(flight, 'on-fumes', events);
    if (flight.damage === 0) awardFeat(flight, 'untouched', events);
    if (contractDone) awardFeat(flight, 'contract-hand', events);
    if (contractDone && flight.contract.id === 'storm') awardFeat(flight, 'storm-survivor', events);
    if (contractDone && flight.contract.id === 'timed') awardFeat(flight, 'par-beater', events);
  }
  const featCoins = flight.featsEarned.length * 40;
  const lampCoins = flight.coinsEarned;
  const contractCoins = contractDone ? flight.contract.reward : 0;
  const landingCoins = landed ? Math.round(touchdown.score * 1.6) : 0;
  const totalCoins = lampCoins + contractCoins + landingCoins + featCoins;
  flight.result = {
    landed,
    headline,
    touchdown,
    contractDone,
    lampCoins,
    contractCoins,
    landingCoins,
    featCoins,
    feats: [...flight.featsEarned],
    parts: { ...flight.parts },
    story: storyLine(flight, landed),
    totalCoins,
    lamps: flight.lamps,
    damage: Math.round(flight.damage),
    time: flight.time,
    score: Math.round(touchdown.score * 10 + flight.lamps * 140 + (contractDone ? 500 : 0)
      + flight.featsEarned.length * 60 - flight.damage * 4),
  };
  events.finish(flight.result);
}

// One emergent story line from this flight's real state: lamps, relights
// and the worst scar she carries into the next flight until repaired.
function storyLine(flight, landed) {
  const worst = worstPart(flight);
  const scar = flight.parts[worst.id] > 0
    ? `her ${worst.name.toLowerCase()} still scorched`
    : 'not a scorch on her';
  const relight = flight.relights > 0
    ? `, flame relit ${flight.relights} time${flight.relights > 1 ? 's' : ''} by diving`
    : '';
  return landed
    ? `She brought ${flight.lamps} lamp${flight.lamps === 1 ? '' : 's'} home, ${scar}${relight}.`
    : `The dusk kept her after ${flight.lamps} lamp${flight.lamps === 1 ? '' : 's'}, ${scar}${relight}.`;
}

export function gradeTouchdown(flight) {
  // Ideal: low over the threshold, gentle speed, on the centreline.
  const altPenalty = Math.abs(flight.alt - 140) / 9;
  const speedPenalty = Math.abs(flight.speed - 92) / 1.6;
  const linePenalty = Math.abs(flight.x) / 7;
  const score = clamp(100 - altPenalty - speedPenalty - linePenalty, 4, 100);
  const label = score >= 85 ? 'greased it' : score >= 65 ? 'firm and honest'
    : score >= 45 ? 'bounced twice' : 'arrived, technically';
  return { score: Math.round(score), label };
}

function checkContract(flight) {
  if (flight.contract.id === 'lamps') return flight.lamps >= LAMPS_PER_ROUTE;
  if (flight.contract.id === 'timed') return flight.time <= flight.route.parSeconds;
  if (flight.contract.id === 'storm') return flight.damage < 30;
  return false;
}

export function nextRing(flight) {
  return flight.rings.find((ring) => !ring.lit && !ring.missed) || null;
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

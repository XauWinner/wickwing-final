// WICKWING catalogue: every countable thing in the game is generated here, once.
// You are the lamp-keeper: light all 8 lamp-rings over the dusk villages,
// relight a dead flame by diving, then bring her home to the lit runway.
// One formula is used in the HUD banner, the README and this file:
//   48 routes x 6 airframes x 6 winds = 1,728 flights, 8 lamp-rings each,
//   3 contracts, 15 upgrade levels, 12 feats, 4 scorch parts.

export const ROUTE_COUNT = 48;
export const AIRFRAME_COUNT = 6;
export const WIND_COUNT = 6;
export const LAMPS_PER_ROUTE = 8;
export const TOTAL_FLIGHTS = ROUTE_COUNT * AIRFRAME_COUNT * WIND_COUNT; // 1,728
export const FORMULA = '48 routes × 6 airframes × 6 winds = 1,728 flights · 8 lamp-rings each';
export const MECHANIC = 'Dive to feed your flame, climb to spend it — altitude is fuel.';

// Deterministic seeded random so every route layout is stable between visits.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Six airframes: different speed, agility and flame capacity, different paint.
export const AIRFRAMES = [
  { name: 'Ember Moth',   maxSpeed: 168, agility: 1.25, flameCap: 90,  body: '#c94f30', wing: '#e8b04b', trim: '#5a2418', span: 0.92 },
  { name: 'Cinder Lark',  maxSpeed: 186, agility: 1.10, flameCap: 100, body: '#2e6f8e', wing: '#d9e6ec', trim: '#17384a', span: 1.00 },
  { name: 'Wick Runner',  maxSpeed: 204, agility: 0.95, flameCap: 110, body: '#b8862b', wing: '#3c3f4a', trim: '#6e4f14', span: 1.04 },
  { name: 'Dusk Heron',   maxSpeed: 178, agility: 1.18, flameCap: 125, body: '#4a5d8f', wing: '#cfd8f2', trim: '#26325c', span: 1.12 },
  { name: 'Coal Albatross', maxSpeed: 196, agility: 0.82, flameCap: 150, body: '#37424a', wing: '#e3d9c8', trim: '#141a1e', span: 1.22 },
  { name: 'Solar Vane',   maxSpeed: 222, agility: 1.02, flameCap: 95,  body: '#d8d3c3', wing: '#c9402e', trim: '#7a2a1e', span: 0.98 },
];

// Six winds: drift, headwind, flame-burn, thermal lift and gust all differ.
export const WINDS = [
  { name: 'Calm Dusk',      drift: 0,   head: 0,   burn: 1.00, note: 'still air, honest flame' },
  { name: 'Crosswind',      drift: 26,  head: 4,   burn: 1.05, note: 'steady push off the line' },
  { name: 'Headwind Gale',  drift: 10,  head: 34,  burn: 1.30, note: 'slow ground, hungry flame' },
  { name: 'Thermal Tail',   drift: -14, head: -26, burn: 0.88, note: 'fast ground, kind flame' },
  { name: 'Ember Updraft',  drift: -6,  head: 8,   burn: 0.95, lift: 1, note: 'rising air feeds the wick' },
  { name: 'Ash Squall',     drift: -34, head: 18,  burn: 1.18, gust: 1, note: 'gusts tear at the flame' },
];

// Three contracts: different goals on the same sky.
export const CONTRACTS = [
  { id: 'lamps',  name: 'Light the Lamps', goal: 'Thread all 8 lamp-rings, then land', reward: 220 },
  { id: 'timed',  name: 'Timed Delivery',  goal: 'Beat the route par time to the runway', reward: 190 },
  { id: 'storm',  name: 'Storm Run',       goal: 'Fly the gale, land with damage under 30%', reward: 300 },
];

// Hangar carry-over upgrades, bought with coins, kept between flights.
export const UPGRADES = [
  { id: 'wick', name: 'Longer Wick', note: '+18% flame fed per dive', baseCost: 120 },
  { id: 'wing', name: 'Broader Wing', note: '+12% turn and pitch authority', baseCost: 140 },
  { id: 'tank', name: 'Deeper Tank', note: '+20 flame capacity', baseCost: 160 },
];
export const UPGRADE_MAX_LEVEL = 5;

// Four scorch parts: damage lands on a part, each scorched part changes
// how the flame economy itself flies, and the scar stays on the airframe
// between flights until the hangar repairs it with coins.
export const SCORCH_PARTS = [
  { id: 'wick', name: 'Wick', effect: 'dives feed less flame' },
  { id: 'wing', name: 'Wing', effect: 'turn and pitch go heavy' },
  { id: 'tank', name: 'Tank', effect: 'flame capacity leaks away' },
  { id: 'prop', name: 'Prop', effect: 'thrust and top speed sag' },
];

// Twelve feats, earned in flight, kept in the save, paid once each.
export const FEATS = [
  { id: 'first-light', name: 'First Light', goal: 'Light a lamp-ring' },
  { id: 'full-string', name: 'Full String', goal: 'Light all 8 lamp-rings' },
  { id: 'greased', name: 'Greased It', goal: 'Touchdown graded 85+' },
  { id: 'relit', name: 'Relit', goal: 'Dive a dead flame back to life' },
  { id: 'flame-keeper', name: 'Flame Keeper', goal: 'Land with flame over 50%' },
  { id: 'on-fumes', name: 'On Fumes', goal: 'Land with flame under 15%' },
  { id: 'storm-survivor', name: 'Storm Survivor', goal: 'Finish the Storm Run contract' },
  { id: 'par-beater', name: 'Par Beater', goal: 'Finish Timed Delivery under par' },
  { id: 'untouched', name: 'Untouched', goal: 'Land with no scorch damage' },
  { id: 'deep-dive', name: 'Deep Dive', goal: 'Dive past 190 kt feeding flame' },
  { id: 'high-wick', name: 'High Wick', goal: 'Climb past 2,400 ft' },
  { id: 'contract-hand', name: 'Contract Hand', goal: 'Finish any contract' },
];

const ROUTE_HEADS = ['Amber', 'Brine', 'Cinder', 'Dusk', 'Ember', 'Flint', 'Gloam', 'Harbor',
  'Ivory', 'Juniper', 'Kindle', 'Lantern', 'Mica', 'North', 'Ochre', 'Pyre'];
const ROUTE_TAILS = ['Reach', 'Channel', 'Crossing'];

// 48 routes: 16 heads x 3 tails, each with its own seed, length, islands and rings.
export function buildRoutes() {
  const routes = [];
  for (let head = 0; head < ROUTE_HEADS.length; head++) {
    for (let tail = 0; tail < ROUTE_TAILS.length; tail++) {
      const index = head * ROUTE_TAILS.length + tail;
      const seed = 7919 * (index + 1) + 104729;
      const rand = seededRandom(seed);
      const length = 5200 + Math.floor(rand() * 2600); // metres to the runway threshold
      routes.push({
        index,
        name: `${ROUTE_HEADS[head]} ${ROUTE_TAILS[tail]}`,
        seed,
        length,
        parSeconds: Math.round(length / 62),
        islands: buildIslands(rand, length),
        rings: buildRings(rand, length),
      });
    }
  }
  return routes;
}

function buildIslands(rand, length) {
  const islands = [];
  const count = 14 + Math.floor(rand() * 6);
  for (let i = 0; i < count; i++) {
    const side = rand() < 0.5 ? -1 : 1;
    islands.push({
      dist: 350 + (length - 700) * (i + rand() * 0.8) / count,
      x: side * (150 + rand() * 620),
      radius: 95 + rand() * 190,
      height: 70 + rand() * 190,
      lighthouse: rand() < 0.3,
      houses: 2 + Math.floor(rand() * 5),
      trees: 5 + Math.floor(rand() * 8),
      seed: Math.floor(rand() * 1e9),
    });
  }
  return islands;
}

function buildRings(rand, length) {
  const rings = [];
  for (let i = 0; i < LAMPS_PER_ROUTE; i++) {
    rings.push({
      dist: length * (0.10 + 0.82 * i / (LAMPS_PER_ROUTE - 1)) + (rand() - 0.5) * 160,
      x: (rand() - 0.5) * 420,
      alt: 520 + rand() * 780,
      radius: 34,
      lit: false,
      missed: false,
    });
  }
  return rings;
}

export const ROUTES = buildRoutes();

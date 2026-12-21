// Persistent pilot record: coins, hangar upgrades, career totals and scorch
// damage survive between visits through localStorage. Scorch is permanent
// until repaired in the hangar; everything degrades gracefully offline.

const SAVE_KEY = 'wickwing-save-v1';

export function defaultSave() {
  return {
    coins: 260,
    upgrades: { wick: 0, wing: 0, tank: 0 },
    flights: 0,
    landings: 0,
    lampsLit: 0,
    contractsDone: 0,
    bestScore: 0,
    feats: [],
    scorch: { wick: 0, wing: 0, tank: 0, prop: 0 },
  };
}

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    const base = defaultSave();
    return {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      feats: Array.isArray(parsed.feats) ? parsed.feats : [],
      scorch: Object.fromEntries(Object.entries(base.scorch).map(([part]) => [
        part,
        Math.max(0, Math.min(18, Number(parsed.scorch?.[part]) || 0)),
      ])),
    };
  } catch {
    return defaultSave();
  }
}

export function storeSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Private mode or a full store: the flight still counts, it just is not kept.
  }
}

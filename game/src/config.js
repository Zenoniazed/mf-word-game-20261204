export const GAME_CONFIG = {
  totalTurns: 7,
  rackSize: 9,
  maxSwaps: 2,
  minGraftLength: 2,
  maxGraftLength: 3,
  minWordLength: 4,
  maxWordLength: 9,
  sandwichMultiplier: 2,
  longWordBonusAt: 6,
  longWordBonusPts: 15,
  threeLetterGraftBonus: 12,
  goalBonusPts: 35,
};

export const LETTER_POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 3, H: 3, I: 1,
  J: 6, K: 4, L: 2, M: 3, N: 2, O: 1, P: 3, Q: 7, R: 2,
  S: 1, T: 2, U: 2, V: 4, W: 4, X: 6, Y: 4, Z: 7,
};

export const PRESS_GOALS = [
  { id: 'sandwich', label: 'Land a Sandwich Fuse (wrap both sides)', bonus: 35 },
  { id: 'longWord', label: 'Stamp a 6+ letter word', bonus: 35 },
  { id: 'brassTile', label: 'Score with a Blue 2x Brass Tile', bonus: 35 },
];

export const RANK_TIERS = [
  { min: 520, title: 'GRAND TYPESETTER', note: 'Master of the Sandwich Fuse!' },
  { min: 360, title: 'MASTER PRINTER', note: 'Crisp grafts and bold chains.' },
  { min: 220, title: 'JOURNEYMAN PRESS', note: 'Solid chain craft from start to finish.' },
  { min: 0, title: 'INK APPRENTICE', note: 'Wrap both sides of gold grafts to multiply score!' },
];

export const PRESET_SEEDS = [
  { id: 'edition-1', label: 'Edition #1', seed: 20261204 },
  { id: 'edition-2', label: 'Edition #2', seed: 48291731 },
  { id: 'edition-3', label: 'Edition #3', seed: 91736205 },
];

export function createRng(seedValue) {
  let state = (seedValue >>> 0) || 1;
  return function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function getRankForScore(score) {
  for (const tier of RANK_TIERS) {
    if (score >= tier.min) return tier;
  }
  return RANK_TIERS[RANK_TIERS.length - 1];
}

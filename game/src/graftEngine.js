import { GAME_CONFIG, LETTER_POINTS, PRESS_GOALS, createRng, getRankForScore } from './config.js';
import { findBestHint, findWordsContainingGraft, isValidWord, pickSeedWord } from './lexicon.js';

const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSSSTTTTTTUUUUVVWWXYYZ';

let nextTileUid = 1;

function makeTile(letter, kind = 'normal') {
  return {
    id: `tile-${nextTileUid++}`,
    letter,
    kind, // 'normal' | 'brass' (2x letter) | 'wild' (any letter)
    points: kind === 'wild' ? 4 : (LETTER_POINTS[letter] || 2),
  };
}

function drawBagLetter(rng) {
  return LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)];
}

export function generateSolvableRack(anchorWord, usedWords, rng, bonusWild = false) {
  // Gather candidate targets across valid 2- and 3-letter slices of anchorWord
  // so every turn guarantees multiple natural words including at least one Sandwich Fuse.
  const sandwichTargets = [];
  const otherTargets = [];

  for (let start = 0; start <= anchorWord.length - 2; start++) {
    const g2 = anchorWord.slice(start, start + 2);
    for (const m of findWordsContainingGraft(g2, usedWords)) {
      if (m.word.length <= 7 && (m.prefix.length + m.suffix.length) <= 5) {
        if (m.isSandwich) sandwichTargets.push(m);
        else otherTargets.push(m);
      }
    }
  }

  const requiredLetters = [];
  if (sandwichTargets.length > 0) {
    const pick = sandwichTargets[Math.floor(rng() * sandwichTargets.length)];
    for (const ch of pick.prefix + pick.suffix) requiredLetters.push(ch);
  }
  if (otherTargets.length > 0) {
    const pick2 = otherTargets[Math.floor(rng() * otherTargets.length)];
    for (const ch of pick2.prefix + pick2.suffix) {
      if (requiredLetters.length < GAME_CONFIG.rackSize - 2) requiredLetters.push(ch);
    }
  }

  const letters = [];
  for (const ch of requiredLetters) {
    if (letters.length < GAME_CONFIG.rackSize - (bonusWild ? 1 : 0)) {
      letters.push(ch);
    }
  }
  while (letters.length < GAME_CONFIG.rackSize - (bonusWild ? 1 : 0)) {
    letters.push(drawBagLetter(rng));
  }

  // Deterministic Fisher-Yates shuffle
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }

  // Assign one Blue Brass 2x tile on a medium/high-value letter
  let brassIdx = letters.findIndex((ch) => (LETTER_POINTS[ch] || 2) >= 3);
  if (brassIdx === -1) brassIdx = 0;

  const rack = letters.map((ch, idx) => makeTile(ch, idx === brassIdx ? 'brass' : 'normal'));
  if (bonusWild) {
    rack.push(makeTile('*', 'wild'));
  }
  return rack;
}

export function createRunState(seedValue, seedLabel = 'Custom Run') {
  const rng = createRng(seedValue);
  const seedWord = pickSeedWord(rng);
  const usedWords = new Set([seedWord]);
  const rack = generateSolvableRack(seedWord, usedWords, rng, false);

  const defaultStart = Math.max(0, Math.min(seedWord.length - 2, 1));
  return {
    screen: 'play',
    seed: seedValue,
    seedLabel,
    rng,
    turn: 1,
    totalTurns: GAME_CONFIG.totalTurns,
    score: 0,
    fuseStreak: 0,
    swapsLeft: GAME_CONFIG.maxSwaps,
    anchorWord: seedWord,
    graftStart: defaultStart,
    graftLen: 2,
    insertSide: 'left', // 'left' | 'right'
    leftTiles: [], // { tileId, letter, kind, points }
    rightTiles: [],
    rack,
    usedWords,
    history: [
      {
        turn: 0,
        word: seedWord,
        graft: '',
        graftStart: -1,
        graftLen: 0,
        points: 0,
        isSandwich: false,
        isSeed: true,
      },
    ],
    completedGoals: new Set(),
    pendingWildTileId: null,
    banner: null,
    feedback: null,
    hint: null,
    showRulesModal: false,
    sparkSeed: 0,
  };
}

export function getActiveGraft(state) {
  return state.anchorWord.slice(state.graftStart, state.graftStart + state.graftLen);
}

export function selectGraftSlice(state, start, len = state.graftLen) {
  const clampedLen = Math.max(
    GAME_CONFIG.minGraftLength,
    Math.min(GAME_CONFIG.maxGraftLength, Math.min(len, state.anchorWord.length - 1)),
  );
  const maxStart = Math.max(0, state.anchorWord.length - clampedLen);
  const clampedStart = Math.max(0, Math.min(maxStart, start));
  state.graftStart = clampedStart;
  state.graftLen = clampedLen;
  state.hint = null;
  state.feedback = null;
  state.banner = null;
}

export function shiftGraftSlice(state, delta) {
  const maxStart = Math.max(0, state.anchorWord.length - state.graftLen);
  const next = state.graftStart + delta;
  if (next < 0) {
    state.graftStart = maxStart;
  } else if (next > maxStart) {
    state.graftStart = 0;
  } else {
    state.graftStart = next;
  }
  state.hint = null;
  state.feedback = null;
  state.banner = null;
}

export function toggleGraftLength(state, targetLen) {
  const desired = targetLen ?? (state.graftLen === 2 ? 3 : 2);
  selectGraftSlice(state, state.graftStart, desired);
}

export function setInsertSide(state, side) {
  state.insertSide = side === 'right' ? 'right' : 'left';
}

export function isTileUsedInCompose(state, tileId) {
  return (
    state.leftTiles.some((t) => t.tileId === tileId) ||
    state.rightTiles.some((t) => t.tileId === tileId)
  );
}

export function placeRackTile(state, tileId, chosenWildLetter = null) {
  const tile = state.rack.find((t) => t.id === tileId);
  if (!tile || isTileUsedInCompose(state, tileId)) return false;

  if (tile.kind === 'wild' && !chosenWildLetter) {
    state.pendingWildTileId = tile.id;
    return true;
  }

  const placed = {
    tileId: tile.id,
    letter: tile.kind === 'wild' ? chosenWildLetter.toUpperCase() : tile.letter,
    kind: tile.kind,
    points: tile.points,
  };

  if (state.insertSide === 'left') {
    state.leftTiles.push(placed);
  } else {
    state.rightTiles.push(placed);
  }
  state.pendingWildTileId = null;
  state.feedback = null;
  state.banner = null;
  return true;
}

export function placeLetterByChar(state, rawChar) {
  const ch = rawChar.toUpperCase();
  if (!/^[A-Z]$/.test(ch)) return false;

  // Prefer exact normal/brass match, then fallback to wild tile.
  const exact = state.rack.find((t) => t.kind !== 'wild' && t.letter === ch && !isTileUsedInCompose(state, t.id));
  if (exact) {
    return placeRackTile(state, exact.id);
  }
  const wild = state.rack.find((t) => t.kind === 'wild' && !isTileUsedInCompose(state, t.id));
  if (wild) {
    return placeRackTile(state, wild.id, ch);
  }
  state.feedback = { kind: 'error', text: `No "${ch}" tile available on your rack.` };
  return false;
}

export function removeComposedTile(state, side, index) {
  const bucket = side === 'left' ? state.leftTiles : state.rightTiles;
  if (index >= 0 && index < bucket.length) {
    bucket.splice(index, 1);
    state.feedback = null;
    return true;
  }
  return false;
}

export function popLastComposedTile(state) {
  const active = state.insertSide === 'left' ? state.leftTiles : state.rightTiles;
  const other = state.insertSide === 'left' ? state.rightTiles : state.leftTiles;
  if (active.length > 0) {
    active.pop();
    state.feedback = null;
    return true;
  }
  if (other.length > 0) {
    other.pop();
    state.feedback = null;
    return true;
  }
  return false;
}

export function clearCompose(state) {
  state.leftTiles = [];
  state.rightTiles = [];
  state.pendingWildTileId = null;
  state.feedback = null;
}

export function evaluateCandidate(state) {
  const graft = getActiveGraft(state);
  const leftStr = state.leftTiles.map((t) => t.letter).join('');
  const rightStr = state.rightTiles.map((t) => t.letter).join('');
  const word = leftStr + graft + rightStr;
  const addedCount = state.leftTiles.length + state.rightTiles.length;
  const isSandwich = state.leftTiles.length > 0 && state.rightTiles.length > 0;
  const usedBrass = [...state.leftTiles, ...state.rightTiles].some((t) => t.kind === 'brass');

  if (addedCount === 0) {
    return { valid: false, word, reason: 'Add rack tiles before or after the gold graft.' };
  }
  if (word.length < GAME_CONFIG.minWordLength) {
    return { valid: false, word, reason: `Words need at least ${GAME_CONFIG.minWordLength} letters.` };
  }
  if (word === state.anchorWord) {
    return { valid: false, word, reason: 'Must forge a new word, not repeat the anchor.' };
  }
  if (state.usedWords.has(word)) {
    return { valid: false, word, reason: `"${word}" was already stamped in this run.` };
  }
  if (!isValidWord(word)) {
    return { valid: false, word, reason: `"${word}" is not in the WordGraft press lexicon.` };
  }

  // Score calculation
  let basePts = 0;
  for (const ch of graft) basePts += (LETTER_POINTS[ch] || 1) + 1;
  for (const t of [...state.leftTiles, ...state.rightTiles]) {
    basePts += t.kind === 'brass' ? t.points * 2 : t.points;
  }

  let bonusPts = 0;
  if (state.graftLen === 3) bonusPts += GAME_CONFIG.threeLetterGraftBonus;
  if (word.length >= GAME_CONFIG.longWordBonusAt) bonusPts += GAME_CONFIG.longWordBonusPts;

  const nextStreak = isSandwich ? state.fuseStreak + 1 : 0;
  const multiplier = isSandwich ? Math.min(4, GAME_CONFIG.sandwichMultiplier + state.fuseStreak) : 1;
  const wordScore = (basePts + bonusPts) * multiplier;

  // Check newly completed goals
  const newGoals = [];
  if (isSandwich && !state.completedGoals.has('sandwich')) newGoals.push('sandwich');
  if (word.length >= GAME_CONFIG.longWordBonusAt && !state.completedGoals.has('longWord')) newGoals.push('longWord');
  if (usedBrass && !state.completedGoals.has('brassTile')) newGoals.push('brassTile');
  const goalBonus = newGoals.length * GAME_CONFIG.goalBonusPts;

  return {
    valid: true,
    word,
    graft,
    graftPosInNewWord: leftStr.length,
    graftLen: graft.length,
    isSandwich,
    usedBrass,
    multiplier,
    nextStreak,
    basePts,
    bonusPts,
    goalBonus,
    newGoals,
    totalPoints: wordScore + goalBonus,
  };
}

export function commitWord(state) {
  const result = evaluateCandidate(state);
  if (!result.valid) {
    state.feedback = { kind: 'error', text: result.reason };
    return { ok: false, result };
  }

  state.score += result.totalPoints;
  state.fuseStreak = result.nextStreak;
  state.usedWords.add(result.word);
  for (const g of result.newGoals) state.completedGoals.add(g);

  state.history.push({
    turn: state.turn,
    word: result.word,
    graft: result.graft,
    graftStart: result.graftPosInNewWord,
    graftLen: result.graftLen,
    points: result.totalPoints,
    multiplier: result.multiplier,
    isSandwich: result.isSandwich,
    usedBrass: result.usedBrass,
    isSeed: false,
  });

  if (result.isSandwich) {
    state.sparkSeed += 1;
    state.banner = {
      kind: 'fuse',
      text: `SANDWICH FUSE x${result.multiplier}! +${result.totalPoints} PTS · RED WILD STAMP EARNED`,
    };
  } else {
    state.banner = {
      kind: 'stamp',
      text: `STAMPED ${result.word} · +${result.totalPoints} PTS`,
    };
  }

  state.leftTiles = [];
  state.rightTiles = [];
  state.pendingWildTileId = null;
  state.hint = null;
  state.feedback = null;

  if (state.turn >= state.totalTurns) {
    state.anchorWord = result.word;
    state.screen = 'end';
    return { ok: true, result, finished: true };
  }

  state.turn += 1;
  state.anchorWord = result.word;
  state.graftLen = 2;
  state.graftStart = Math.max(0, Math.min(result.word.length - 2, 1));
  state.insertSide = 'left';
  state.rack = generateSolvableRack(state.anchorWord, state.usedWords, state.rng, result.isSandwich);
  return { ok: true, result, finished: false };
}

export function reinkRack(state) {
  if (state.swapsLeft <= 0) {
    state.feedback = { kind: 'error', text: 'No Ink Swaps remaining this run.' };
    return false;
  }
  state.swapsLeft -= 1;
  clearCompose(state);
  const hasWild = state.rack.some((t) => t.kind === 'wild');
  state.rack = generateSolvableRack(state.anchorWord, state.usedWords, state.rng, hasWild);
  state.hint = null;
  state.feedback = { kind: 'info', text: `Rack re-inked! (${state.swapsLeft} swaps left)` };
  return true;
}

export function requestHint(state) {
  const best = findBestHint(state.anchorWord, state.rack, state.usedWords);
  if (!best) {
    state.feedback = { kind: 'error', text: 'No direct graft found — try Re-Ink Rack!' };
    return null;
  }
  selectGraftSlice(state, best.graftStart, best.graftLen);
  state.hint = best;
  const sideTip = best.isSandwich
    ? `Wrap "${best.prefix}" on left & "${best.suffix}" on right for SANDWICH FUSE!`
    : best.prefix
      ? `Try placing "${best.prefix}" before [${best.graft}].`
      : `Try placing "${best.suffix}" after [${best.graft}].`;
  state.feedback = { kind: 'info', text: `Hint: Slice [${best.graft}] — ${sideTip}` };
  return best;
}

export function computeFinalSummary(state) {
  const stamped = state.history.filter((h) => !h.isSeed);
  const fuseCount = stamped.filter((h) => h.isSandwich).length;
  let bestWord = stamped[0] || { word: state.anchorWord, points: 0 };
  let longestWord = stamped[0]?.word || state.anchorWord;

  for (const item of stamped) {
    if (item.points > bestWord.points) bestWord = item;
    if (item.word.length > longestWord.length) longestWord = item.word;
  }

  return {
    score: state.score,
    rank: getRankForScore(state.score),
    wordsStamped: stamped.length,
    fuseCount,
    bestWord,
    longestWord,
    goalsDone: state.completedGoals.size,
    goalsTotal: PRESS_GOALS.length,
    history: state.history,
  };
}

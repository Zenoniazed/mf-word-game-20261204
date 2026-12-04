import { createAudioEngine } from './audio.js';
import { PRESET_SEEDS } from './config.js';
import {
  clearCompose,
  commitWord,
  createRunState,
  placeLetterByChar,
  placeRackTile,
  popLastComposedTile,
  reinkRack,
  removeComposedTile,
  requestHint,
  selectGraftSlice,
  setInsertSide,
  shiftGraftSlice,
  toggleGraftLength,
} from './graftEngine.js';
import { bindInputHandlers } from './input.js';
import { renderApp } from './renderer.js';

const STORAGE_KEY = 'wordgraft_best_score_v1';

function loadBestScore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? Math.max(0, Number(raw) || 0) : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Ignore storage restriction in sandboxed environments.
  }
}

export function bootWordGraft() {
  const rootEl = document.getElementById('app');
  if (!rootEl) return;

  const audio = createAudioEngine();
  const uiState = {
    selectedSeedId: PRESET_SEEDS[0].id,
    bestScore: loadBestScore(),
  };

  let state = { screen: 'title' };
  let bannerTimer = null;

  function scheduleBannerClear() {
    if (bannerTimer) clearTimeout(bannerTimer);
    if (state && state.banner) {
      bannerTimer = setTimeout(() => {
        if (state && state.banner) {
          state.banner = null;
          redraw();
        }
      }, 3600);
    }
  }

  function redraw() {
    renderApp(rootEl, state, uiState, audio.isMuted());
  }

  function startRunWithSeed(seed, label) {
    if (bannerTimer) clearTimeout(bannerTimer);
    state = createRunState(seed, label);
    audio.playSliceShift();
    redraw();
  }

  const actions = {
    getScreen: () => (state ? state.screen : 'title'),
    isModalOpen: () => Boolean(state && (state.showRulesModal || state.pendingWildTileId)),
    isWildPickerOpen: () => Boolean(state && state.pendingWildTileId),
    closeModals: () => {
      if (!state) return;
      state.showRulesModal = false;
      state.pendingWildTileId = null;
      redraw();
    },
    selectSeed: (seedId) => {
      uiState.selectedSeedId = seedId;
      audio.playTileClick();
      redraw();
    },
    startSelectedRun: () => {
      const preset = PRESET_SEEDS.find((s) => s.id === uiState.selectedSeedId) || PRESET_SEEDS[0];
      startRunWithSeed(preset.seed, preset.label);
    },
    startRandomRun: () => {
      const randSeed = Math.floor(100000 + Math.random() * 899999);
      startRunWithSeed(randSeed, `Press #${randSeed % 1000}`);
    },
    replaySeed: () => {
      if (state && state.seed) {
        startRunWithSeed(state.seed, state.seedLabel);
      }
    },
    goToTitle: () => {
      if (bannerTimer) clearTimeout(bannerTimer);
      state = { screen: 'title' };
      redraw();
    },
    sliceAt: (idx) => {
      if (state.screen !== 'play') return;
      selectGraftSlice(state, idx, state.graftLen);
      audio.playSliceShift();
      redraw();
    },
    shiftSlice: (delta) => {
      if (state.screen !== 'play') return;
      shiftGraftSlice(state, delta);
      audio.playSliceShift();
      redraw();
    },
    setGraftLen: (len) => {
      if (state.screen !== 'play') return;
      toggleGraftLength(state, len);
      audio.playSliceShift();
      redraw();
    },
    setSide: (side) => {
      if (state.screen !== 'play') return;
      setInsertSide(state, side);
      audio.playTileClick();
      redraw();
    },
    flipSide: () => {
      if (state.screen !== 'play') return;
      setInsertSide(state, state.insertSide === 'left' ? 'right' : 'left');
      audio.playTileClick();
      redraw();
    },
    clickRackTile: (tileId) => {
      if (state.screen !== 'play') return;
      if (placeRackTile(state, tileId)) {
        audio.playTileClick();
      }
      redraw();
    },
    typeLetter: (ch) => {
      if (state.screen !== 'play') return;
      if (placeLetterByChar(state, ch)) {
        audio.playTileClick();
      } else {
        audio.playError();
      }
      redraw();
    },
    pickWildLetter: (letter) => {
      if (state.screen !== 'play' || !state.pendingWildTileId) return;
      placeRackTile(state, state.pendingWildTileId, letter);
      audio.playTileClick();
      redraw();
    },
    cancelWild: () => {
      if (state.screen !== 'play') return;
      state.pendingWildTileId = null;
      redraw();
    },
    removeTile: (side, index) => {
      if (state.screen !== 'play') return;
      if (removeComposedTile(state, side, index)) {
        audio.playTileClick();
      }
      redraw();
    },
    popTile: () => {
      if (state.screen !== 'play') return;
      if (popLastComposedTile(state)) {
        audio.playTileClick();
      }
      redraw();
    },
    clearCompose: () => {
      if (state.screen !== 'play') return;
      clearCompose(state);
      audio.playTileClick();
      redraw();
    },
    commit: () => {
      if (state.screen !== 'play') return;
      const outcome = commitWord(state);
      if (!outcome.ok) {
        audio.playError();
        redraw();
        return;
      }
      if (outcome.finished) {
        if (state.score > uiState.bestScore) {
          uiState.bestScore = state.score;
          saveBestScore(state.score);
        }
        audio.playVictory();
      } else if (outcome.result.isSandwich) {
        audio.playSandwichFuse();
        scheduleBannerClear();
      } else {
        audio.playStampWord();
        scheduleBannerClear();
      }
      redraw();
    },
    reink: () => {
      if (state.screen !== 'play') return;
      if (reinkRack(state)) {
        audio.playSliceShift();
      } else {
        audio.playError();
      }
      redraw();
    },
    hint: () => {
      if (state.screen !== 'play') return;
      const found = requestHint(state);
      if (found) audio.playSliceShift();
      else audio.playError();
      redraw();
    },
    setRulesModal: (open) => {
      if (state.screen !== 'play') return;
      state.showRulesModal = Boolean(open);
      redraw();
    },
    toggleMute: () => {
      audio.toggleMute();
      redraw();
    },
  };

  bindInputHandlers(rootEl, actions);
  redraw();
}

bootWordGraft();

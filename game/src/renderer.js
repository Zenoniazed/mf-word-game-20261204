import { PRESET_SEEDS, PRESS_GOALS } from './config.js';
import { computeFinalSummary, evaluateCandidate, getActiveGraft, isTileUsedInCompose } from './graftEngine.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMiniWordTiles(word, graftStart, graftLen) {
  let html = '<div class="chain-tiles">';
  for (let i = 0; i < word.length; i++) {
    const isGraft = graftStart >= 0 && i >= graftStart && i < graftStart + graftLen;
    html += `<span class="chain-tile${isGraft ? ' graft' : ''}">${escapeHtml(word[i])}</span>`;
  }
  html += '</div>';
  return html;
}

export function renderTitleScreen(uiState) {
  const bestBadge = uiState.bestScore > 0
    ? `<span class="pill pill-sage">Best Run: ${uiState.bestScore} PTS</span>`
    : '<span class="pill pill-cobalt">7-Turn Chain Puzzle</span>';

  const seedButtons = PRESET_SEEDS.map((item) => {
    const active = uiState.selectedSeedId === item.id;
    return `<button class="btn btn-sm${active ? ' btn-gold' : ''}" data-action="select-seed" data-seed-id="${item.id}">${escapeHtml(item.label)}</button>`;
  }).join('');

  return `
    <div class="title-layout">
      <section class="card hero-panel">
        <div>
          <div class="brand-kicker">
            <span class="pill pill-vermilion">Original Wordplay</span>
            ${bestBadge}
          </div>
          <h1 class="hero-title">WORD<span>GRAFT</span></h1>
          <p class="hero-tagline">Slice a golden graft from your last word. Splice rack tiles around it to forge a 7-word lineage.</p>

          <div class="demo-showcase">
            <div class="demo-label">
              <span>THE WORDPLAY TWIST · SANDWICH FUSE</span>
              <span>2x–4x SCORE + RED WILD STAMP</span>
            </div>
            <div class="demo-row">
              <div class="demo-word" aria-label="Anchor word STAR with graft AR">
                <span class="mini-tile">S</span>
                <span class="mini-tile">T</span>
                <span class="mini-tile graft">A</span>
                <span class="mini-tile graft">R</span>
              </div>
              <span class="demo-arrow">&rarr;</span>
              <div class="demo-word" aria-label="New word SPARK wrapping graft AR">
                <span class="mini-tile wrap">S</span>
                <span class="mini-tile wrap">P</span>
                <span class="mini-tile graft">A</span>
                <span class="mini-tile graft">R</span>
                <span class="mini-tile wrap">K</span>
              </div>
            </div>
            <p class="demo-caption">Slice <strong>[AR]</strong> from STAR, then wrap tiles on <strong>BOTH sides</strong> to trigger a <strong>SANDWICH FUSE</strong>!</p>
          </div>

          <div class="tile-legend">
            <div class="legend-item">
              <span class="legend-tile gold">AR</span>
              <div class="legend-text">
                <strong>Gold Graft</strong>
                <span>Carry 2–3 letters</span>
              </div>
            </div>
            <div class="legend-item">
              <span class="legend-tile brass">2x</span>
              <div class="legend-text">
                <strong>Brass Tile</strong>
                <span>Doubles tile pts</span>
              </div>
            </div>
            <div class="legend-item">
              <span class="legend-tile wild">&#9733;</span>
              <div class="legend-text">
                <strong>Red Wild</strong>
                <span>Earned on Fuse</span>
              </div>
            </div>
          </div>
        </div>

        <div class="hero-cta-block">
          <div class="hero-actions">
            <button class="btn btn-primary" data-action="start-run">PLAY PRESS RUN &nbsp;[Enter]</button>
            <button class="btn btn-gold" data-action="start-random">RANDOM EDITION</button>
          </div>
          <div class="seed-picker">
            <span>Presets:</span>
            ${seedButtons}
          </div>
        </div>
      </section>

      <aside class="card rules-panel">
        <div class="panel-heading">
          <span>How to Play</span>
          <span class="pill pill-gold">Easy to Learn · Deep Chain</span>
        </div>

        <div class="rule-steps">
          <div class="rule-item">
            <div class="rule-num">1</div>
            <div>
              <h3>SLICE A GOLD GRAFT (2–3 LETTERS)</h3>
              <p>Click letters on the Anchor Word (or press <strong>&larr;/&rarr;</strong>) to select 2 or 3 consecutive letters you will carry forward.</p>
            </div>
          </div>

          <div class="rule-item">
            <div class="rule-num">2</div>
            <div>
              <h3>SPLICE FROM YOUR 9-TILE RACK</h3>
              <p>Place rack tiles before and/or after your gold slice to stamp a new 4–9 letter English word. Blue <strong>2x</strong> Brass tiles double their letter value.</p>
            </div>
          </div>

          <div class="rule-item twist">
            <div class="rule-num">&#9733;</div>
            <div>
              <h3>THE TWIST: SANDWICH FUSE STREAK</h3>
              <p>Wrap rack tiles on <strong>BOTH sides</strong> of your gold graft to trigger a <strong>2x / 3x / 4x Fuse Streak</strong> and earn a <strong>Red Wild Stamp</strong> for next turn!</p>
            </div>
          </div>
        </div>

        <div class="controls-box">
          <div class="controls-title">Keyboard &amp; Mouse Controls</div>
          <div class="controls-grid">
            <div><kbd>A-Z</kbd> Place rack tile</div>
            <div><kbd>&larr;</kbd><kbd>&rarr;</kbd> Slide gold graft</div>
            <div><kbd>Tab</kbd> Switch Left / Right</div>
            <div><kbd>2</kbd>/<kbd>3</kbd> Graft size (2 or 3)</div>
            <div><kbd>Enter</kbd> Stamp valid word</div>
            <div><kbd>Bksp</kbd> Remove last tile</div>
            <div><kbd>/</kbd> Graft hint &nbsp;<kbd>-</kbd> Re-Ink</div>
            <div><strong>Mouse:</strong> Click any tile or side</div>
          </div>
        </div>
      </aside>
    </div>
  `;
}

export function renderPressBed(state, evaluation) {
  const graft = getActiveGraft(state);
  const canUseThree = state.anchorWord.length >= 4;

  const anchorHtml = state.anchorWord
    .split('')
    .map((ch, idx) => {
      const isSliced = idx >= state.graftStart && idx < state.graftStart + state.graftLen;
      return `<button class="anchor-tile${isSliced ? ' sliced' : ''}" data-action="slice-at" data-index="${idx}" title="Slice starting here">${escapeHtml(ch)}</button>`;
    })
    .join('');

  const leftTilesHtml = state.leftTiles.length > 0
    ? state.leftTiles.map((t, idx) => `
        <button class="word-tile from-rack ${t.kind}" data-action="remove-tile" data-side="left" data-index="${idx}" title="Click to return to rack">
          ${t.kind === 'brass' ? '<span class="tile-badge">2x</span>' : t.kind === 'wild' ? '<span class="tile-badge">&#9733;</span>' : ''}
          ${escapeHtml(t.letter)}
          <span class="tile-pts">${t.points}</span>
        </button>`).join('')
    : '<span class="side-placeholder">+ LEFT<br>[Tab]</span>';

  const rightTilesHtml = state.rightTiles.length > 0
    ? state.rightTiles.map((t, idx) => `
        <button class="word-tile from-rack ${t.kind}" data-action="remove-tile" data-side="right" data-index="${idx}" title="Click to return to rack">
          ${t.kind === 'brass' ? '<span class="tile-badge">2x</span>' : t.kind === 'wild' ? '<span class="tile-badge">&#9733;</span>' : ''}
          ${escapeHtml(t.letter)}
          <span class="tile-pts">${t.points}</span>
        </button>`).join('')
    : '<span class="side-placeholder">+ RIGHT<br>[Tab]</span>';

  const graftTilesHtml = graft
    .split('')
    .map((ch) => `<div class="word-tile locked-graft">${escapeHtml(ch)}</div>`)
    .join('');

  let statusClass = '';
  let statusText = 'Add tiles left or right of the gold graft to compose a word.';
  if (evaluation.valid) {
    if (evaluation.isSandwich) {
      statusClass = 'fuse';
      statusText = `&#9733; ${evaluation.word} · +${evaluation.totalPoints} PTS · SANDWICH FUSE x${evaluation.multiplier}!`;
    } else {
      statusClass = 'valid';
      statusText = `&#10003; ${evaluation.word} · +${evaluation.totalPoints} PTS (Wrap both sides for Fuse x${state.fuseStreak + 2}!)`;
    }
  } else if (state.feedback) {
    statusClass = state.feedback.kind === 'error' ? 'error' : 'fuse';
    statusText = escapeHtml(state.feedback.text);
  } else if (state.leftTiles.length + state.rightTiles.length > 0) {
    statusClass = 'error';
    statusText = escapeHtml(evaluation.reason);
  }

  return `
    <div class="stage-header">
      <span class="stage-step">1. Slice 2–3 Gold Letters From Anchor Word</span>
      <div class="slice-controls">
        <button class="btn btn-sm" data-action="shift-left" title="Shift graft left (&larr;)">&larr; Shift</button>
        <button class="btn btn-sm${state.graftLen === 2 ? ' btn-gold' : ''}" data-action="set-len" data-len="2">2-Letter</button>
        <button class="btn btn-sm${state.graftLen === 3 ? ' btn-gold' : ''}" data-action="set-len" data-len="3" ${canUseThree ? '' : 'disabled'}>3-Letter (+12)</button>
        <button class="btn btn-sm" data-action="shift-right" title="Shift graft right (&rarr;)">Shift &rarr;</button>
      </div>
    </div>

    <div class="anchor-section">
      <div class="anchor-row">${anchorHtml}</div>
    </div>

    <div class="graft-connector">
      ${state.banner
        ? `<div class="fuse-banner${state.banner.kind === 'stamp' ? ' stamp-only' : ''}">${state.banner.kind === 'fuse' ? '&#9733; ' : '&#10003; '}${escapeHtml(state.banner.text)}</div>`
        : `<span>&darr; LIVE GOLD GRAFT: <strong>[${escapeHtml(graft)}]</strong> &mdash; Wrap BOTH sides for <strong>SANDWICH FUSE</strong> &darr;</span>`}
    </div>

    <div class="compose-bed${evaluation.valid && evaluation.isSandwich ? ' fuse-ready' : ''}">
      <div class="compose-slots">
        <div class="side-zone${state.insertSide === 'left' ? ' active' : ''}" data-action="set-side" data-side="left" title="Place next tiles on LEFT">
          ${leftTilesHtml}
        </div>
        <div class="graft-lock-group" title="Locked gold graft from previous word">
          ${graftTilesHtml}
        </div>
        <div class="side-zone${state.insertSide === 'right' ? ' active' : ''}" data-action="set-side" data-side="right" title="Place next tiles on RIGHT">
          ${rightTilesHtml}
        </div>
      </div>

      <div class="compose-status">
        <div class="status-badge ${statusClass}">${statusText}</div>
        <div class="side-toggle-hint">Active Side: <strong>${state.insertSide.toUpperCase()}</strong> &middot; Press <kbd>Tab</kbd> to flip</div>
      </div>
    </div>
  `;
}

export function renderRack(state, evaluation) {
  const tilesHtml = state.rack.map((tile) => {
    const used = isTileUsedInCompose(state, tile.id);
    const label = tile.kind === 'wild' ? '&#9733;' : escapeHtml(tile.letter);
    const badge = tile.kind === 'brass'
      ? '<span class="tile-badge">2x</span>'
      : tile.kind === 'wild'
        ? '<span class="tile-badge">WILD</span>'
        : '';
    return `
      <button class="rack-tile ${tile.kind}" data-action="rack-tile" data-tile-id="${tile.id}" ${used ? 'disabled' : ''}>
        ${badge}
        ${label}
        <span class="tile-pts">${tile.points}</span>
      </button>
    `;
  }).join('');

  const stampBtnClass = evaluation.valid
    ? (evaluation.isSandwich ? 'btn btn-gold' : 'btn btn-sage')
    : 'btn btn-primary';
  const stampLabel = evaluation.valid
    ? (evaluation.isSandwich ? `FUSE STAMP +${evaluation.totalPoints} [Enter]` : `STAMP +${evaluation.totalPoints} [Enter]`)
    : 'STAMP WORD [Enter]';

  return `
    <div class="rack-area">
      <div class="rack-row">${tilesHtml}</div>
      <div class="action-bar">
        <div class="action-group">
          <button class="btn btn-sm" data-action="clear-compose">Clear [Space]</button>
          <button class="btn btn-sm" data-action="hint">Hint [/]</button>
          <button class="btn btn-sm" data-action="reink" ${state.swapsLeft <= 0 ? 'disabled' : ''}>Re-Ink Rack (${state.swapsLeft}) [-]</button>
        </div>
        <button class="${stampBtnClass}" data-action="commit" ${evaluation.valid ? '' : 'disabled'}>${stampLabel}</button>
      </div>
    </div>
  `;
}

export function renderLineageSidebar(state) {
  const recent = state.history.slice(-6).reverse();
  const lineageHtml = recent.map((item) => {
    let wordMarkup = escapeHtml(item.word);
    if (!item.isSeed && item.graftStart >= 0) {
      const pre = escapeHtml(item.word.slice(0, item.graftStart));
      const mid = escapeHtml(item.word.slice(item.graftStart, item.graftStart + item.graftLen));
      const suf = escapeHtml(item.word.slice(item.graftStart + item.graftLen));
      wordMarkup = `${pre}<span class="lineage-graft">${mid}</span>${suf}`;
    }
    const rightTag = item.isSeed
      ? '<span class="pill pill-cobalt">SEED</span>'
      : `<span class="lineage-pts">${item.isSandwich ? `&#9733;x${item.multiplier} ` : ''}+${item.points}</span>`;
    return `
      <div class="lineage-row${item.isSandwich ? ' fuse-row' : ''}">
        <span class="lineage-word">${wordMarkup}</span>
        ${rightTag}
      </div>
    `;
  }).join('');

  const goalsHtml = PRESS_GOALS.map((goal) => {
    const done = state.completedGoals.has(goal.id);
    return `
      <div class="goal-item${done ? ' done' : ''}">
        <span>${done ? '&#10003;' : '&#9675;'} ${escapeHtml(goal.label)}</span>
        <strong>+${goal.bonus}</strong>
      </div>
    `;
  }).join('');

  return `
    <aside class="sidebar">
      <div class="card side-card">
        <div class="side-card-title">
          <span>Press Lineage</span>
          <span>${state.history.length - 1}/${state.totalTurns} Stamped</span>
        </div>
        <div class="lineage-list">${lineageHtml}</div>
      </div>

      <div class="card side-card">
        <div class="side-card-title">
          <span>Press Orders</span>
          <span>${state.completedGoals.size}/${PRESS_GOALS.length}</span>
        </div>
        <div class="goal-list">${goalsHtml}</div>
      </div>

      <div class="card side-card">
        <div class="side-card-title"><span>Quick Controls</span></div>
        <div class="mini-controls">
          <kbd>A-Z</kbd> Type tile &middot; <kbd>&larr;</kbd><kbd>&rarr;</kbd> Slice<br>
          <kbd>Tab</kbd> Flip Left/Right &middot; <kbd>Enter</kbd> Stamp<br>
          <kbd>Bksp</kbd> Undo &middot; <kbd>/</kbd> Hint &middot; <kbd>-</kbd> Re-Ink
        </div>
      </div>
    </aside>
  `;
}

export function renderRulesModal() {
  return `
    <div class="modal-backdrop" data-action="close-modal">
      <div class="card modal-card" data-stop-prop="true">
        <div class="panel-heading">
          <span>WordGraft Rules &amp; Twist</span>
          <button class="btn btn-sm" data-action="close-modal">Close [Esc]</button>
        </div>
        <div class="rule-steps">
          <div class="rule-item">
            <div class="rule-num">1</div>
            <div>
              <h3>SLICE THE ANCHOR</h3>
              <p>Pick 2 or 3 consecutive gold letters from the current Anchor Word. A 3-letter slice adds <strong>+12 bonus points</strong>.</p>
            </div>
          </div>
          <div class="rule-item">
            <div class="rule-num">2</div>
            <div>
              <h3>SPLICE NEW TILES</h3>
              <p>Add tiles from your 9-tile rack before and/or after the gold slice to spell a new 4–9 letter English word.</p>
            </div>
          </div>
          <div class="rule-item twist">
            <div class="rule-num">&#9733;</div>
            <div>
              <h3>SANDWICH FUSE TWIST</h3>
              <p>Wrap rack tiles on <strong>BOTH sides</strong> of your gold graft to multiply your word score (<strong>2x, 3x, 4x</strong> on streaks) and earn a <strong>Red Wild Stamp</strong> for next turn!</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderWildPickerModal() {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const grid = letters
    .map((ch) => `<button class="wild-btn" data-action="pick-wild" data-letter="${ch}">${ch}</button>`)
    .join('');
  return `
    <div class="modal-backdrop" data-action="cancel-wild">
      <div class="card modal-card" data-stop-prop="true">
        <div class="panel-heading">
          <span>Stamp Red Wild Tile As&hellip;</span>
          <button class="btn btn-sm" data-action="cancel-wild">Cancel</button>
        </div>
        <div class="wild-picker">${grid}</div>
      </div>
    </div>
  `;
}

export function renderPlayScreen(state, audioMuted) {
  const evaluation = evaluateCandidate(state);
  const streakMultiplier = state.fuseStreak > 0 ? `x${Math.min(4, state.fuseStreak + 1)}` : 'x1';
  const stageFlash = state.banner && state.banner.kind === 'fuse' ? ' fuse-flash' : '';

  return `
    <header class="card top-hud">
      <div class="hud-brand">
        <span class="hud-logo">WORD<span>GRAFT</span></span>
        <span class="pill pill-cobalt">${escapeHtml(state.seedLabel)}</span>
      </div>

      <div class="hud-stats">
        <div class="stat-chip">
          <span class="stat-label">Turn</span>
          <span class="stat-value">${state.turn}/${state.totalTurns}</span>
        </div>
        <div class="stat-chip">
          <span class="stat-label">Score</span>
          <span class="stat-value">${state.score}</span>
        </div>
        <div class="stat-chip${state.fuseStreak > 0 ? ' highlight' : ''}">
          <span class="stat-label">Fuse Streak</span>
          <span class="stat-value">${streakMultiplier}</span>
        </div>
      </div>

      <div class="hud-tools">
        <button class="btn btn-sm" data-action="open-rules">? Rules</button>
        <button class="btn btn-sm" data-action="toggle-mute">${audioMuted ? 'Sound: Off' : 'Sound: On'}</button>
        <button class="btn btn-sm" data-action="back-title">Title</button>
      </div>
    </header>

    <div class="play-grid">
      <main class="card press-stage${stageFlash}">
        <div class="spark-layer" id="spark-layer"></div>
        ${renderPressBed(state, evaluation)}
        ${renderRack(state, evaluation)}
      </main>
      ${renderLineageSidebar(state)}
    </div>

    ${state.showRulesModal ? renderRulesModal() : ''}
    ${state.pendingWildTileId ? renderWildPickerModal() : ''}
  `;
}

export function renderEndScreen(state, uiState) {
  const summary = computeFinalSummary(state);
  const isNewBest = summary.score >= uiState.bestScore && summary.score > 0;

  const chainHtml = summary.history.map((item) => {
    const badge = item.isSeed
      ? '<span class="pill pill-cobalt">SEED WORD</span>'
      : `
        <div class="chain-meta">
          ${item.isSandwich ? `<span class="pill pill-gold">FUSE x${item.multiplier}</span>` : ''}
          <span class="lineage-pts">+${item.points} PTS</span>
        </div>
      `;
    return `
      <div class="chain-entry${item.isSandwich ? ' fuse' : ''}">
        ${renderMiniWordTiles(item.word, item.graftStart, item.graftLen)}
        ${badge}
      </div>
    `;
  }).join('');

  return `
    <div class="end-layout">
      <section class="card end-summary">
        <div>
          <div class="brand-kicker">
            <span class="pill pill-sage">Press Run Complete</span>
            ${isNewBest ? '<span class="pill pill-gold">New High Score!</span>' : ''}
          </div>
          <div class="rank-stamp">${escapeHtml(summary.rank.title)}</div>
          <div class="end-score-big">${summary.score} <span style="font-size:26px;color:var(--ink-muted)">PTS</span></div>
          <p class="hero-tagline" style="margin-bottom:12px">${escapeHtml(summary.rank.note)}</p>

          <div class="end-metrics">
            <div class="metric-box">
              <div class="label">Best Word</div>
              <div class="val">${escapeHtml(summary.bestWord.word)} (+${summary.bestWord.points})</div>
            </div>
            <div class="metric-box">
              <div class="label">Sandwich Fuses</div>
              <div class="val">${summary.fuseCount} / ${summary.wordsStamped}</div>
            </div>
            <div class="metric-box">
              <div class="label">Longest Word</div>
              <div class="val">${escapeHtml(summary.longestWord)} (${summary.longestWord.length})</div>
            </div>
            <div class="metric-box">
              <div class="label">Press Orders</div>
              <div class="val">${summary.goalsDone} / ${summary.goalsTotal}</div>
            </div>
          </div>

          <div class="end-orders-card">
            <div class="side-card-title"><span>Press Orders Completed</span><span>+${summary.goalsDone * 35} Bonus</span></div>
            <div class="goal-list">
              ${PRESS_GOALS.map((goal) => {
                const done = state.completedGoals.has(goal.id);
                return `<div class="goal-item${done ? ' done' : ''}"><span>${done ? '&#10003;' : '&#9675;'} ${escapeHtml(goal.label)}</span><strong>+${goal.bonus}</strong></div>`;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="hero-actions">
          <button class="btn btn-primary" data-action="start-random">NEW EDITION [Enter]</button>
          <button class="btn btn-gold" data-action="replay-seed">REPLAY SEED</button>
          <button class="btn" data-action="back-title">TITLE</button>
        </div>
      </section>

      <section class="card end-chain-panel">
        <div class="panel-heading">
          <span>7-Word Press Lineage</span>
          <span class="pill pill-cobalt">${escapeHtml(state.seedLabel)}</span>
        </div>
        <div class="chain-showcase">${chainHtml}</div>
      </section>
    </div>
  `;
}

export function spawnInkSparks(container) {
  if (!container) return;
  const colors = ['#f4b73f', '#cf452d', '#1f5a9e', '#1c7c57', '#ffdf85'];
  for (let i = 0; i < 24; i++) {
    const dot = document.createElement('span');
    dot.className = 'spark-dot';
    const angle = (Math.PI * 2 * i) / 24;
    const dist = 90 + (i % 4) * 45;
    dot.style.left = '50%';
    dot.style.top = '48%';
    dot.style.background = colors[i % colors.length];
    dot.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
    dot.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist)}px`);
    container.appendChild(dot);
  }
}

export function renderApp(rootEl, state, uiState, audioMuted) {
  if (!state || state.screen === 'title') {
    rootEl.innerHTML = renderTitleScreen(uiState);
    return;
  }
  if (state.screen === 'end') {
    rootEl.innerHTML = renderEndScreen(state, uiState);
    return;
  }
  rootEl.innerHTML = renderPlayScreen(state, audioMuted);
  if (state.banner && state.banner.kind === 'fuse') {
    spawnInkSparks(rootEl.querySelector('#spark-layer'));
  }
}

// Unified keyboard and pointer input controller for WordGraft.

export function bindInputHandlers(rootEl, actions) {
  function handleClick(event) {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    if (event.target.closest('[data-stop-prop]') && target.classList.contains('modal-backdrop')) {
      return;
    }

    const action = target.dataset.action;
    switch (action) {
      case 'select-seed':
        actions.selectSeed(target.dataset.seedId);
        break;
      case 'start-run':
        actions.startSelectedRun();
        break;
      case 'start-random':
        actions.startRandomRun();
        break;
      case 'replay-seed':
        actions.replaySeed();
        break;
      case 'back-title':
        actions.goToTitle();
        break;
      case 'slice-at':
        actions.sliceAt(Number(target.dataset.index));
        break;
      case 'shift-left':
        actions.shiftSlice(-1);
        break;
      case 'shift-right':
        actions.shiftSlice(1);
        break;
      case 'set-len':
        actions.setGraftLen(Number(target.dataset.len));
        break;
      case 'set-side':
        actions.setSide(target.dataset.side);
        break;
      case 'rack-tile':
        actions.clickRackTile(target.dataset.tileId);
        break;
      case 'remove-tile':
        actions.removeTile(target.dataset.side, Number(target.dataset.index));
        break;
      case 'clear-compose':
        actions.clearCompose();
        break;
      case 'commit':
        actions.commit();
        break;
      case 'reink':
        actions.reink();
        break;
      case 'hint':
        actions.hint();
        break;
      case 'open-rules':
        actions.setRulesModal(true);
        break;
      case 'close-modal':
        actions.setRulesModal(false);
        break;
      case 'toggle-mute':
        actions.toggleMute();
        break;
      case 'pick-wild':
        actions.pickWildLetter(target.dataset.letter);
        break;
      case 'cancel-wild':
        actions.cancelWild();
        break;
      default:
        break;
    }
  }

  function handleKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key;

    if (actions.isModalOpen()) {
      if (key === 'Escape') {
        event.preventDefault();
        actions.closeModals();
      } else if (actions.isWildPickerOpen() && /^[a-zA-Z]$/.test(key)) {
        event.preventDefault();
        actions.pickWildLetter(key.toUpperCase());
      }
      return;
    }

    const screen = actions.getScreen();
    if (screen === 'title') {
      if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        actions.startSelectedRun();
      }
      return;
    }

    if (screen === 'end') {
      if (key === 'Enter') {
        event.preventDefault();
        actions.startRandomRun();
      }
      return;
    }

    if (key === 'ArrowLeft') {
      event.preventDefault();
      actions.shiftSlice(-1);
    } else if (key === 'ArrowRight') {
      event.preventDefault();
      actions.shiftSlice(1);
    } else if (key === 'Tab') {
      event.preventDefault();
      actions.flipSide();
    } else if (key === 'Enter') {
      event.preventDefault();
      actions.commit();
    } else if (key === 'Backspace') {
      event.preventDefault();
      actions.popTile();
    } else if (key === ' ') {
      event.preventDefault();
      actions.clearCompose();
    } else if (key === '2' || key === '3') {
      event.preventDefault();
      actions.setGraftLen(Number(key));
    } else if (key === '?') {
      event.preventDefault();
      actions.setRulesModal(true);
    } else if (key === '/') {
      event.preventDefault();
      actions.hint();
    } else if (key === '-') {
      event.preventDefault();
      actions.reink();
    } else if (/^[a-zA-Z]$/.test(key)) {
      event.preventDefault();
      actions.typeLetter(key.toUpperCase());
    }
  }

  rootEl.addEventListener('click', handleClick);
  window.addEventListener('keydown', handleKeyDown);
}

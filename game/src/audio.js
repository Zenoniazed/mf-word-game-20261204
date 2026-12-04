// Zero-asset procedural Web Audio API synthesizer for tactile letterpress sounds.

export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          ctx = new AudioCtx();
        } catch {
          ctx = null;
        }
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'triangle', gainPeak = 0.14, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      return muted;
    },
    playTileClick: () => {
      playTone(420, 0.06, 'triangle', 0.12);
      playTone(620, 0.04, 'sine', 0.06, 0.015);
    },
    playSliceShift: () => {
      playTone(540, 0.05, 'sine', 0.09);
    },
    playStampWord: () => {
      playTone(180, 0.11, 'square', 0.09);
      playTone(392, 0.14, 'triangle', 0.12, 0.04);
      playTone(523.25, 0.18, 'triangle', 0.13, 0.09);
    },
    playSandwichFuse: () => {
      playTone(392, 0.12, 'triangle', 0.14, 0.0);
      playTone(523.25, 0.14, 'triangle', 0.15, 0.07);
      playTone(659.25, 0.16, 'triangle', 0.15, 0.14);
      playTone(783.99, 0.28, 'sine', 0.17, 0.21);
    },
    playError: () => {
      playTone(190, 0.14, 'sawtooth', 0.09);
      playTone(150, 0.16, 'sawtooth', 0.08, 0.07);
    },
    playVictory: () => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => playTone(n, 0.24, 'triangle', 0.14, idx * 0.09));
    },
  };
}

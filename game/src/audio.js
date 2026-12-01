// Sunnypatch — every sound is synthesized with WebAudio, so the game ships
// no audio files and makes no network request. All of it is guarded: if the
// browser has no audio, the game simply plays silent.

export function createAudio() {
  let ctx = null;
  let musicTimer = null;
  let muted = false;
  let step = 0;

  function ensure() {
    if (ctx !== null) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (ac === null) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Silence is always an acceptable fallback.
    }
  }

  // A soft pentatonic music-box loop, one note every half second.
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  function startMusic() {
    if (musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      step += 1;
      const note = SCALE[(step * 2 + (step % 3)) % SCALE.length];
      tone(note, 0.9, 'sine', 0.035);
      if (step % 4 === 0) tone(note / 2, 1.2, 'triangle', 0.02);
    }, 500);
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac !== null && ac.state === 'suspended') ac.resume().catch(() => {});
      startMusic();
    },
    setMuted(m) {
      muted = m;
    },
    get muted() {
      return muted;
    },
    click() { tone(660, 0.07, 'triangle', 0.06); },
    plant() { tone(300, 0.16, 'sine', 0.12, 0, 170); tone(520, 0.1, 'sine', 0.05, 0.05); },
    water() { tone(900, 0.28, 'sine', 0.06, 0, 320); tone(700, 0.2, 'sine', 0.04, 0.08, 380); },
    harvest() { tone(523.25, 0.12, 'triangle', 0.1); tone(659.25, 0.12, 'triangle', 0.1, 0.09); tone(783.99, 0.2, 'triangle', 0.1, 0.18); },
    coin() { tone(988, 0.1, 'sine', 0.07); tone(1319, 0.16, 'sine', 0.07, 0.07); },
    error() { tone(160, 0.18, 'square', 0.05, 0, 120); },
    shoo() { tone(1200, 0.08, 'sine', 0.05, 0, 500); },
    dayEnd() { tone(392, 0.25, 'triangle', 0.08); tone(523.25, 0.25, 'triangle', 0.08, 0.2); tone(659.25, 0.4, 'triangle', 0.08, 0.4); },
    gameOver() {
      tone(523.25, 0.3, 'triangle', 0.09); tone(659.25, 0.3, 'triangle', 0.09, 0.25);
      tone(783.99, 0.3, 'triangle', 0.09, 0.5); tone(1046.5, 0.6, 'triangle', 0.1, 0.75);
    },
  };
}

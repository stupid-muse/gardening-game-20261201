// Sunnypatch — sound without files: every effect is a small WebAudio
// recipe, so the game ships no audio assets and asks the network for
// nothing. If the browser cannot make sound, the garden just stays quiet.

export function createSoundKit() {
  let context = null;
  let musicTimer = null;
  let silenced = false;
  let bar = 0;

  function audioContext() {
    if (context !== null) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function blip(freq, seconds, shape, volume, delay, glideTo) {
    if (silenced) return;
    const ac = audioContext();
    if (ac === null) return;
    try {
      const start = ac.currentTime + (delay ?? 0);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = shape;
      osc.frequency.setValueAtTime(freq, start);
      if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, start + seconds);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(start);
      osc.stop(start + seconds + 0.05);
    } catch {
      // A failed note is never worth breaking the game over.
    }
  }

  // A gentle music-box loop over a pentatonic ladder, one note a beat.
  const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  function keepMusicGoing() {
    if (musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (silenced) return;
      bar += 1;
      const note = LADDER[(bar * 2 + (bar % 3)) % LADDER.length];
      blip(note, 0.9, 'sine', 0.035);
      if (bar % 4 === 0) blip(note / 2, 1.2, 'triangle', 0.02);
    }, 500);
  }

  return {
    wake() {
      const ac = audioContext();
      if (ac !== null && ac.state === 'suspended') ac.resume().catch(() => {});
      keepMusicGoing();
    },
    setSilenced(flag) {
      silenced = flag;
    },
    isSilenced() {
      return silenced;
    },
    tap() { blip(660, 0.07, 'triangle', 0.06); },
    sow() { blip(300, 0.16, 'sine', 0.12, 0, 170); blip(520, 0.1, 'sine', 0.05, 0.05); },
    pour() { blip(900, 0.28, 'sine', 0.06, 0, 320); blip(700, 0.2, 'sine', 0.04, 0.08, 380); },
    gather() {
      blip(523.25, 0.12, 'triangle', 0.1);
      blip(659.25, 0.12, 'triangle', 0.1, 0.09);
      blip(783.99, 0.2, 'triangle', 0.1, 0.18);
    },
    coins() { blip(988, 0.1, 'sine', 0.07); blip(1319, 0.16, 'sine', 0.07, 0.07); },
    nope() { blip(160, 0.18, 'square', 0.05, 0, 120); },
    brush() { blip(1200, 0.08, 'sine', 0.05, 0, 500); },
    sleep() {
      blip(392, 0.25, 'triangle', 0.08);
      blip(523.25, 0.25, 'triangle', 0.08, 0.2);
      blip(659.25, 0.4, 'triangle', 0.08, 0.4);
    },
    fanfare() {
      blip(523.25, 0.3, 'triangle', 0.09);
      blip(659.25, 0.3, 'triangle', 0.09, 0.25);
      blip(783.99, 0.3, 'triangle', 0.09, 0.5);
      blip(1046.5, 0.6, 'triangle', 0.1, 0.75);
    },
  };
}

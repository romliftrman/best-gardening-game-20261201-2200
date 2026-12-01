// Tiny WebAudio synth: no audio files, every sound is an oscillator blip.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    plant() { tone(520, 0.12, 'triangle', 0.1, 760); },
    water() { tone(900, 0.18, 'sine', 0.07, 420); },
    harvest() { tone(660, 0.1, 'triangle', 0.12); setTimeout(() => tone(880, 0.14, 'triangle', 0.12), 90); },
    coin() { tone(1180, 0.09, 'square', 0.05, 1560); },
    weed() { tone(300, 0.1, 'sawtooth', 0.05, 180); },
    slug() { tone(220, 0.12, 'sawtooth', 0.07, 110); },
    crow() { tone(1400, 0.08, 'square', 0.05, 900); },
    quest() { tone(523, 0.12, 'triangle', 0.12); setTimeout(() => tone(784, 0.2, 'triangle', 0.12), 110); },
    error() { tone(160, 0.15, 'square', 0.06, 120); },
    day() { tone(392, 0.15, 'sine', 0.08, 523); },
  };
}

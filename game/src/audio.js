// Small WebAudio voice: engine hum tied to throttle and speed, a two-note
// chime for a lit lamp, a soft thud for damage. Created on first interaction
// so browsers never block it; every failure is silent.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let engineFilter = null;

  function ensureStarted() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;
      ctx = new AudioCtor();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function setEngine(throttle, speedKt, running) {
    if (!ctx || !engineOsc) return;
    const t = ctx.currentTime;
    const pitch = 52 + throttle * 58 + speedKt * 0.22;
    engineOsc.frequency.setTargetAtTime(pitch, t, 0.08);
    engineFilter.frequency.setTargetAtTime(320 + throttle * 620, t, 0.1);
    engineGain.gain.setTargetAtTime(running ? 0.028 + throttle * 0.03 : 0, t, 0.12);
  }

  function tone(freq, startOffset, duration, gainValue, type = 'sine') {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + startOffset;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  return {
    unlock: ensureStarted,
    setEngine,
    lampChime() { tone(880, 0, 0.35, 0.06); tone(1318, 0.09, 0.45, 0.05); },
    thud() { tone(74, 0, 0.28, 0.12, 'triangle'); },
    relight() { tone(392, 0, 0.2, 0.05); tone(587, 0.1, 0.3, 0.05); },
    touchdown() { tone(523, 0, 0.3, 0.06); tone(659, 0.12, 0.3, 0.06); tone(784, 0.24, 0.5, 0.06); },
  };
}

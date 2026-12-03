// Optional WebAudio sound: an engine hum whose pitch follows speed, a
// countdown beep and a lap chime. Off until the player enables it (M key or
// the speaker button), so the game is silent by default and never surprises.
export function createAudio() {
  let ctx = null;
  let osc = null;
  let gain = null;
  let enabled = false;
  function ensure() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 60;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    gain = ctx.createGain();
    gain.gain.value = 0;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
  }
  return {
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      if (enabled) {
        ensure();
        if (ctx && ctx.state === 'suspended') ctx.resume();
      } else if (gain) {
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      }
      return enabled;
    },
    engine(speed01) {
      if (!enabled || !ctx || !gain) return;
      const t = ctx.currentTime;
      osc.frequency.setTargetAtTime(55 + speed01 * 165, t, 0.06);
      gain.gain.setTargetAtTime(0.02 + speed01 * 0.05, t, 0.08);
    },
    beep(final) {
      if (!enabled) return;
      ensure();
      if (!ctx) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = final ? 880 : 440;
      g.gain.setValueAtTime(0.12, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (final ? 0.5 : 0.18));
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.55);
    },
  };
}

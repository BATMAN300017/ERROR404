/**
 * audio.js — Ambient sound management
 * Sound is OFF by default. The user toggles it via the HUD button.
 * Uses Web Audio API to synthesise:
 *   - Ocean wind & deep wave rumbling
 *   - Procedural radio static & carrier waves (Floor 4)
 *   - Subtle stone echoes and discovery resonance
 */

const LighthouseAudio = (() => {
  let ctx = null;
  let masterGain = null;
  let running = false;

  // Radio static components
  let staticNode = null;
  let staticGain = null;
  let carrierOsc = null;
  let carrierGain = null;

  /** Bootstrap AudioContext on first user gesture */
  function _init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, ctx.currentTime);
    masterGain.connect(ctx.destination);
    _buildAmbience();
    _buildRadioEngine();
  }

  /** Procedural ocean ambience: layered filtered noise */
  function _buildAmbience() {
    _makeWindLayer(0.015, 300, 2000, 0.08, 7);
    _makeWindLayer(0.025, 60, 400, 0.15, 4.2);
    _makeWindLayer(0.008, 20, 90, 0.05, 11);
  }

  function _makeWindLayer(gainAmt, freqLow, freqHigh, lfoDepth, lfoRate) {
    const bufSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = (freqLow + freqHigh) / 2;
    bandpass.Q.value = 0.5;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 1 / lfoRate;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = lfoDepth;
    lfo.connect(lfoGain);
    lfoGain.connect(bandpass.gain);
    lfo.start();

    const layerGain = ctx.createGain();
    layerGain.gain.value = gainAmt;

    src.connect(bandpass);
    bandpass.connect(layerGain);
    layerGain.connect(masterGain);
    src.start();
  }

  /** Procedural radio tuner sound for Floor 4 */
  function _buildRadioEngine() {
    const bufSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    staticNode = ctx.createBufferSource();
    staticNode.buffer = buffer;
    staticNode.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1200;
    bandpass.Q.value = 1.2;

    staticGain = ctx.createGain();
    staticGain.gain.setValueAtTime(0, ctx.currentTime);

    staticNode.connect(bandpass);
    bandpass.connect(staticGain);
    staticGain.connect(masterGain);
    staticNode.start();

    // Carrier drift whistle
    carrierOsc = ctx.createOscillator();
    carrierOsc.type = 'sine';
    carrierOsc.frequency.setValueAtTime(440, ctx.currentTime);
    carrierGain = ctx.createGain();
    carrierGain.gain.setValueAtTime(0, ctx.currentTime);

    carrierOsc.connect(carrierGain);
    carrierGain.connect(masterGain);
    carrierOsc.start();
  }

  function setRadioStatic(intensity, frequencyDeviation) {
    if (!ctx || !staticGain || !carrierGain) return;
    const now = ctx.currentTime;
    const clampedInt = Math.max(0, Math.min(1, intensity));
    staticGain.gain.setTargetAtTime(clampedInt * 0.08, now, 0.05);

    if (frequencyDeviation !== undefined) {
      // Whistle tone shifts when close to station
      const whistleGain = Math.max(0, 0.015 - Math.abs(frequencyDeviation) * 0.05);
      const toneFreq = 600 + Math.abs(frequencyDeviation) * 800;
      carrierOsc.frequency.setTargetAtTime(toneFreq, now, 0.05);
      carrierGain.gain.setTargetAtTime(whistleGain, now, 0.05);
    } else {
      carrierGain.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  function silenceRadio() {
    if (!ctx || !staticGain) return;
    const now = ctx.currentTime;
    staticGain.gain.setTargetAtTime(0, now, 0.1);
    carrierGain.gain.setTargetAtTime(0, now, 0.1);
  }

  function playDiscoveryChime() {
    if (!ctx || !running) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.3); // A5

    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 1.2);
  }

  function playStep() {
    if (!ctx || !running) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.1);

    g.gain.setValueAtTime(0.03, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  function transitionToVoid() {
    if (!ctx || !running) return;
    const now = ctx.currentTime;
    // Fade out radio static if any
    silenceRadio();

    // Create an ethereal, low melancholic drone for the void
    const droneOsc = ctx.createOscillator();
    const droneGain = ctx.createGain();
    droneOsc.type = 'sine';
    droneOsc.frequency.setValueAtTime(65.41, now); // C2 low fundamental
    droneGain.gain.setValueAtTime(0, now);
    droneGain.gain.linearRampToValueAtTime(0.045, now + 4);

    droneOsc.connect(droneGain);
    droneGain.connect(masterGain);
    droneOsc.start(now);
  }

  function enable() {
    _init();
    if (ctx.state === 'suspended') ctx.resume();
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setValueAtTime(masterGain.gain.value, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
    running = true;
  }

  function disable() {
    if (!ctx || !masterGain) return;
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setValueAtTime(masterGain.gain.value, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
    running = false;
  }

  function toggle() {
    running ? disable() : enable();
    return !running;
  }

  function isRunning() { return running; }

  return {
    enable,
    disable,
    toggle,
    isRunning,
    setRadioStatic,
    silenceRadio,
    playDiscoveryChime,
    playStep,
    transitionToVoid,
  };
})();

window.LighthouseAudio = LighthouseAudio;

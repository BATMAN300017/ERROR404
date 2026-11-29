/**
 * audio.js — Ambient sound management
 * Sound is OFF by default. The user toggles it via the HUD button.
 * Uses the Web Audio API to synthesise ocean wind + waves so no
 * external audio file is required.
 */

const LighthouseAudio = (() => {
  let ctx = null;
  let masterGain = null;
  let nodes = [];
  let running = false;

  /** Bootstrap AudioContext on first user gesture */
  function _init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, ctx.currentTime);
    masterGain.connect(ctx.destination);
    _buildAmbience();
  }

  /** Procedural ocean ambience: layered filtered noise */
  function _buildAmbience() {
    // Wind layer — high noise, slow LFO
    _makeWindLayer(0.015, 300, 2000, 0.08, 7);
    // Wave layer — lower noise, deeper, rhythmic LFO
    _makeWindLayer(0.025, 60, 400, 0.15, 4.2);
    // Deep rumble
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

    nodes.push({ src, bandpass, layerGain, lfo });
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
    return !running; // returns new state
  }

  function isRunning() { return running; }

  return { enable, disable, toggle, isRunning };
})();

window.LighthouseAudio = LighthouseAudio;

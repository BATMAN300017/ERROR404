/**
 * horror-audio.js — Atmospheric 3D Horror Procedural Sound Engine
 *
 * Built entirely with Web Audio API. Requires zero external audio downloads.
 * Generates dynamic wind, ocean waves, distant thunder, creaking wood,
 * radio tuning static, eerie horror drones, and void stingers.
 */

class HorrorAudioEngine {
  constructor() {
    this.ctx = null;
    this.isMuted = true;
    this.initialized = false;

    // Audio nodes
    this.masterGain = null;
    this.droneGain = null;
    this.windGain = null;
    this.oceanGain = null;
    this.radioGain = null;
    this.activeOscillators = [];
  }

  init() {
    if (this.initialized) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Master gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.setupDrone();
      this.setupWind();
      this.setupOcean();
      this.setupRadio();

      this.initialized = true;
    } catch (e) {
      console.warn('[HorrorAudio] AudioContext init failed:', e);
    }
  }

  setupDrone() {
    if (!this.ctx) return;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.25, this.ctx.currentTime);

    // Filter for ominous dark drone
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(140, this.ctx.currentTime);

    // Two detuned low oscillators creating eerie acoustic beating
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(48, this.ctx.currentTime); // Low F#

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(51.5, this.ctx.currentTime); // Dissonant beating

    // Sub-bass root
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(32, this.ctx.currentTime);

    osc1.connect(filter);
    osc2.connect(filter);
    sub.connect(filter);

    filter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    osc1.start();
    osc2.start();
    sub.start();
    this.activeOscillators.push(osc1, osc2, sub);
  }

  setupWind() {
    if (!this.ctx) return;
    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(350, this.ctx.currentTime);
    bandpass.Q.setValueAtTime(3.0, this.ctx.currentTime);

    // LFO to slowly sweep wind frequency
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.15, this.ctx.currentTime);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(200, this.ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(bandpass.frequency);
    lfo.start();

    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0.3, this.ctx.currentTime);

    whiteNoise.connect(bandpass);
    bandpass.connect(this.windGain);
    this.windGain.connect(this.masterGain);

    whiteNoise.start();
  }

  setupOcean() {
    if (!this.ctx) return;
    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    // Pink noise generation
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      output[i] = (b0 + b1 + b2) * 0.15;
    }

    const oceanNoise = this.ctx.createBufferSource();
    oceanNoise.buffer = noiseBuffer;
    oceanNoise.loop = true;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(180, this.ctx.currentTime);

    // Ocean surge LFO
    const swellLfo = this.ctx.createOscillator();
    swellLfo.frequency.setValueAtTime(0.12, this.ctx.currentTime); // 8 second wave cycle
    const swellGain = this.ctx.createGain();
    swellGain.gain.setValueAtTime(0.2, this.ctx.currentTime);

    this.oceanGain = this.ctx.createGain();
    this.oceanGain.gain.setValueAtTime(0.25, this.ctx.currentTime);

    swellLfo.connect(swellGain);
    swellGain.connect(this.oceanGain.gain);
    swellLfo.start();

    oceanNoise.connect(lowpass);
    lowpass.connect(this.oceanGain);
    this.oceanGain.connect(this.masterGain);

    oceanNoise.start();
  }

  setupRadio() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const radioNoise = this.ctx.createBufferSource();
    radioNoise.buffer = noiseBuffer;
    radioNoise.loop = true;

    const radioFilter = this.ctx.createBiquadFilter();
    radioFilter.type = 'bandpass';
    radioFilter.frequency.setValueAtTime(2400, this.ctx.currentTime);
    radioFilter.Q.setValueAtTime(6.0, this.ctx.currentTime);

    this.radioGain = this.ctx.createGain();
    this.radioGain.gain.setValueAtTime(0.0, this.ctx.currentTime); // Off until Floor 4

    radioNoise.connect(radioFilter);
    radioFilter.connect(this.radioGain);
    this.radioGain.connect(this.masterGain);

    radioNoise.start();
  }

  toggleSound() {
    if (!this.initialized) {
      this.init();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isMuted = !this.isMuted;
    const target = this.isMuted ? 0 : 0.8;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
    }
    return !this.isMuted;
  }

  setAct(act) {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Transition soundscape based on cinematic act
    switch (act) {
      case 1: // Ocean Approach
        this.oceanGain?.gain.setTargetAtTime(0.4, now, 1.0);
        this.windGain?.gain.setTargetAtTime(0.35, now, 1.0);
        this.radioGain?.gain.setTargetAtTime(0.0, now, 0.5);
        break;
      case 2: // Shore & Door
        this.oceanGain?.gain.setTargetAtTime(0.45, now, 0.8);
        this.windGain?.gain.setTargetAtTime(0.25, now, 0.8);
        break;
      case 3: // Floor 1: Entrance
        this.oceanGain?.gain.setTargetAtTime(0.12, now, 1.5);
        this.windGain?.gain.setTargetAtTime(0.15, now, 1.5);
        this.droneGain?.gain.setTargetAtTime(0.35, now, 1.5);
        break;
      case 4: // Floor 2: Spiral Stairs
        this.oceanGain?.gain.setTargetAtTime(0.08, now, 2.0);
        this.windGain?.gain.setTargetAtTime(0.18, now, 1.0);
        this.droneGain?.gain.setTargetAtTime(0.45, now, 1.5);
        break;
      case 5: // Floor 3: Windows
        this.oceanGain?.gain.setTargetAtTime(0.15, now, 1.5);
        this.droneGain?.gain.setTargetAtTime(0.4, now, 1.0);
        break;
      case 6: // Floor 4: Signal Room
        this.radioGain?.gain.setTargetAtTime(0.28, now, 0.6);
        this.droneGain?.gain.setTargetAtTime(0.3, now, 1.0);
        break;
      case 7: // Floor 5: Lantern Room
        this.radioGain?.gain.setTargetAtTime(0.08, now, 1.0);
        this.windGain?.gain.setTargetAtTime(0.45, now, 1.0);
        this.oceanGain?.gain.setTargetAtTime(0.25, now, 1.0);
        break;
      case 8: // The Void
        this.oceanGain?.gain.setTargetAtTime(0.0, now, 0.5);
        this.windGain?.gain.setTargetAtTime(0.02, now, 1.5);
        this.radioGain?.gain.setTargetAtTime(0.0, now, 0.5);
        this.droneGain?.gain.setTargetAtTime(0.5, now, 2.0);
        this.triggerVoidStinger();
        break;
    }
  }

  triggerDoorCreak() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 1.2);
    osc.frequency.exponentialRampToValueAtTime(55, now + 2.5);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, now);
    filter.Q.setValueAtTime(8.0, now);

    gain.gain.setValueAtTime(0.0, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.8);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 2.8);
  }

  triggerVoidStinger() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Sub-bass heavy impact
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(90, now);
    subOsc.frequency.exponentialRampToValueAtTime(22, now + 3.0);

    subGain.gain.setValueAtTime(0.7, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 3.5);

    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(now);
    subOsc.stop(now + 3.5);

    // Eerie descending overtone
    const eerieOsc = this.ctx.createOscillator();
    const eerieGain = this.ctx.createGain();
    eerieOsc.type = 'triangle';
    eerieOsc.frequency.setValueAtTime(880, now);
    eerieOsc.frequency.exponentialRampToValueAtTime(110, now + 4.0);

    eerieGain.gain.setValueAtTime(0.18, now);
    eerieGain.gain.exponentialRampToValueAtTime(0.001, now + 4.2);

    eerieOsc.connect(eerieGain);
    eerieGain.connect(this.masterGain);
    eerieOsc.start(now);
    eerieOsc.stop(now + 4.2);
  }

  triggerThunder() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 2.5;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.8));
    }

    const thunder = this.ctx.createBufferSource();
    thunder.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(90, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 2.5);

    thunder.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    thunder.start(now);
  }
}

window.HorrorAudio = new HorrorAudioEngine();

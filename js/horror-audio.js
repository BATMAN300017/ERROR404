/**
 * horror-audio.js — Complete Atmospheric First-Person Horror Audio Engine
 *
 * Implements procedural audio for:
 *  - Heavy injured breathing & gasping
 *  - Coastal storm wind & turbulent ocean waves
 *  - Distant haunting ghost ship horns
 *  - Footsteps on wet rock and echoing wooden stairs (with limping cadence)
 *  - Creature encounter jump scare stinger & unearthly distortion
 *  - Heavy wooden door creaking & structural groans
 *  - Water drops echoing in darkness
 *  - Analog radio static & synthesized voice transmissions (Scenes 10)
 *  - Sub-bass void impact and silence
 */

class HorrorAudioEngine {
  constructor() {
    this.ctx = null;
    this.isMuted = true;
    this.initialized = false;

    // Master bus
    this.masterGain = null;

    // Continuous layers
    this.windGain = null;
    this.oceanGain = null;
    this.droneGain = null;
    this.breathingGain = null;
    this.radioGain = null;

    // State
    this.breathingTimer = null;
    this.currentCadence = 'normal'; // 'heavy', 'injured_run', 'whisper'
  }

  init() {
    if (this.initialized) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.setupWind();
      this.setupOcean();
      this.setupDrone();
      this.setupBreathing();
      this.setupRadio();

      this.initialized = true;
    } catch (e) {
      console.warn('[HorrorAudio] AudioContext init failed:', e);
    }
  }

  setupWind() {
    if (!this.ctx) return;
    const bufferSize = 3 * this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, this.ctx.currentTime);
    filter.Q.setValueAtTime(2.5, this.ctx.currentTime);

    // LFO wind sweep
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.1, this.ctx.currentTime);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(180, this.ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0.3, this.ctx.currentTime);

    noise.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    noise.start();
  }

  setupOcean() {
    if (!this.ctx) return;
    const bufferSize = 3 * this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      data[i] = (b0 + b1 + b2) * 0.18;
    }

    const oceanNoise = this.ctx.createBufferSource();
    oceanNoise.buffer = buffer;
    oceanNoise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, this.ctx.currentTime);

    const swellLfo = this.ctx.createOscillator();
    swellLfo.frequency.setValueAtTime(0.14, this.ctx.currentTime);
    const swellGain = this.ctx.createGain();
    swellGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
    swellLfo.connect(swellGain);

    this.oceanGain = this.ctx.createGain();
    this.oceanGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
    swellGain.connect(this.oceanGain.gain);
    swellLfo.start();

    oceanNoise.connect(filter);
    filter.connect(this.oceanGain);
    this.oceanGain.connect(this.masterGain);
    oceanNoise.start();
  }

  setupDrone() {
    if (!this.ctx) return;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.2, this.ctx.currentTime);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(120, this.ctx.currentTime);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(45, this.ctx.currentTime);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(48.5, this.ctx.currentTime); // Dissonant tritone beating

    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(28, this.ctx.currentTime);

    osc1.connect(filter);
    osc2.connect(filter);
    sub.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    osc1.start();
    osc2.start();
    sub.start();
  }

  setupBreathing() {
    if (!this.ctx) return;
    this.breathingGain = this.ctx.createGain();
    this.breathingGain.gain.setValueAtTime(0.28, this.ctx.currentTime);
    this.breathingGain.connect(this.masterGain);

    this.scheduleBreaths();
  }

  scheduleBreaths() {
    if (!this.ctx) return;
    const cycle = () => {
      if (this.ctx && !this.isMuted) {
        this.playSingleBreath(this.currentCadence);
      }
      const interval = this.currentCadence === 'injured_run' ? 1400 : 3200;
      this.breathingTimer = setTimeout(cycle, interval);
    };
    cycle();
  }

  playSingleBreath(intensity) {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const isExhale = Math.random() > 0.45;
    const duration = intensity === 'injured_run' ? 0.75 : 1.35;

    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * duration), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isExhale ? 420 : 680, now);
    filter.Q.setValueAtTime(2.0, now);

    const gain = this.ctx.createGain();
    const peak = intensity === 'injured_run' ? 0.35 : 0.18;
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(peak, now + duration * 0.4);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.breathingGain);
    src.start(now);
  }

  setupRadio() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, this.ctx.currentTime);
    filter.Q.setValueAtTime(7.0, this.ctx.currentTime);

    this.radioGain = this.ctx.createGain();
    this.radioGain.gain.setValueAtTime(0.0, this.ctx.currentTime);

    src.connect(filter);
    filter.connect(this.radioGain);
    this.radioGain.connect(this.masterGain);
    src.start();
  }

  // ── SOUND FX TRIGGERS ─────────────────────────────────────

  playGhostShipHorn() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(78, now);
    osc1.frequency.exponentialRampToValueAtTime(72, now + 4.5);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(117, now); // Perfect fifth drone
    osc2.frequency.exponentialRampToValueAtTime(108, now + 4.5);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);

    gain.gain.setValueAtTime(0.0, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.8);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 5.0);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 5.0);
    osc2.stop(now + 5.0);
  }

  playCreatureJumpScare() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;

    // High frequency harsh screamer
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(950, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 1.2);

    oscGain.gain.setValueAtTime(0.7, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    // Deep sub drop shockwave
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(120, now);
    sub.frequency.exponentialRampToValueAtTime(25, now + 1.5);

    subGain.gain.setValueAtTime(0.9, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    sub.connect(subGain);
    subGain.connect(this.masterGain);

    osc.start(now);
    sub.start(now);
    osc.stop(now + 1.2);
    sub.stop(now + 1.5);
  }

  playInjuredFootstep(surface = 'gravel') {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const duration = 0.22;
    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * duration), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.04));
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = surface === 'wood' ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(surface === 'wood' ? 450 : 280, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  playDoorCreak() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(62, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 1.4);
    osc.frequency.exponentialRampToValueAtTime(50, now + 2.8);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, now);
    filter.Q.setValueAtTime(8.0, now);

    gain.gain.setValueAtTime(0.0, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 3.0);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 3.0);
  }

  playWaterDrip() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1150, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.12);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playRadioVoiceTransmission(text) {
    if (!this.ctx || this.isMuted) return;
    // Synthesize eerie distorted robotic/radio broadcast
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.pitch = 0.55;
        utter.rate = 0.8;
        utter.volume = 0.9;
        window.speechSynthesis.speak(utter);
      }
    } catch (_) {}
  }

  playVoidStinger() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(20, now + 3.5);

    gain.gain.setValueAtTime(0.85, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 4.0);

    sub.connect(gain);
    gain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 4.0);
  }

  setCadence(cadence) {
    this.currentCadence = cadence;
  }

  toggleSound() {
    if (!this.initialized) this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();

    this.isMuted = !this.isMuted;
    const target = this.isMuted ? 0 : 0.85;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.3);
    }
    return !this.isMuted;
  }
}

window.HorrorAudio = new HorrorAudioEngine();

/**
 * horror-audio.js — Atmospheric First-Person Psychological Horror Audio Engine
 *
 * Synthesizes layered procedural Web Audio:
 *  - Dynamic gale storm wind with slow filter gusts
 *  - Surf & ocean swell noise floor
 *  - Tritone sub-bass horror drone
 *  - Heavy / panicked injured breathing & gasps
 *  - Wet basalt gravel & hollow interior timber limping footsteps
 *  - Distant eerie foghorns
 *  - Creature lunge impact stinger
 *  - Creaking iron-bound oak doorway & echoing water drips
 *  - Analog radio static, carrier lock tone, squelch bursts & speech synthesis
 *  - Mechanical brass clockwork rotation tick & void power-collapse sweep
 */

class HorrorAudioEngine {
  constructor() {
    this.ctx = null;
    this.isMuted = true;
    this.initialized = false;

    this.masterGain = null;
    this.windGain = null;
    this.oceanGain = null;
    this.droneGain = null;
    this.breathingGain = null;
    this.radioGain = null;
    this.cctvHumGain = null;

    this.breathingTimer = null;
    this.currentCadence = 'normal'; // 'normal' | 'injured_run' | 'calm'
    this.inVoid = false;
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
      this.setupRadioBed();
      this.setupCctvHum();

      this.initialized = true;
    } catch (e) {
      console.warn('[HorrorAudio] AudioContext init failed:', e);
    }
  }

  setupWind() {
    if (!this.ctx) return;
    const bufferSize = 4 * this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(290, this.ctx.currentTime);
    filter.Q.setValueAtTime(2.8, this.ctx.currentTime);

    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.085, this.ctx.currentTime);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(195, this.ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0.28, this.ctx.currentTime);

    noise.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    noise.start();
  }

  setupOcean() {
    if (!this.ctx) return;
    const bufferSize = 4 * this.ctx.sampleRate;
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
    filter.frequency.setValueAtTime(230, this.ctx.currentTime);

    const swellLfo = this.ctx.createOscillator();
    swellLfo.frequency.setValueAtTime(0.13, this.ctx.currentTime);
    const swellGain = this.ctx.createGain();
    swellGain.gain.setValueAtTime(0.22, this.ctx.currentTime);
    swellLfo.connect(swellGain);

    this.oceanGain = this.ctx.createGain();
    this.oceanGain.gain.setValueAtTime(0.32, this.ctx.currentTime);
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
    this.droneGain.gain.setValueAtTime(0.18, this.ctx.currentTime);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(115, this.ctx.currentTime);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(44, this.ctx.currentTime);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(47.2, this.ctx.currentTime);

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
    this.breathingGain.gain.setValueAtTime(0.24, this.ctx.currentTime);
    this.breathingGain.connect(this.masterGain);

    const cycle = () => {
      if (this.ctx && !this.isMuted && !this.inVoid) {
        this.playSingleBreath(this.currentCadence);
      }
      const interval = this.currentCadence === 'injured_run' ? 1150 : 2850;
      this.breathingTimer = setTimeout(cycle, interval);
    };
    cycle();
  }

  playSingleBreath(intensity) {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const isExhale = Math.random() > 0.4;
    const duration = intensity === 'injured_run' ? 0.62 : 1.15;

    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * duration), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isExhale ? 410 : 650, now);
    filter.Q.setValueAtTime(2.2, now);

    const gain = this.ctx.createGain();
    const peak = intensity === 'injured_run' ? 0.34 : 0.14;
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(peak, now + duration * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.breathingGain);
    src.start(now);
  }

  setupRadioBed() {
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
    filter.frequency.setValueAtTime(1750, this.ctx.currentTime);
    filter.Q.setValueAtTime(5.5, this.ctx.currentTime);

    this.radioGain = this.ctx.createGain();
    this.radioGain.gain.setValueAtTime(0.0, this.ctx.currentTime);

    src.connect(filter);
    filter.connect(this.radioGain);
    this.radioGain.connect(this.masterGain);
    src.start();
  }

  setupCctvHum() {
    if (!this.ctx) return;
    // 60Hz CRT electrical mains transformer buzz + subtle fluorescent ballast hum
    const hum60 = this.ctx.createOscillator();
    hum60.type = 'sawtooth';
    hum60.frequency.setValueAtTime(60, this.ctx.currentTime);

    const hum120 = this.ctx.createOscillator();
    hum120.type = 'triangle';
    hum120.frequency.setValueAtTime(120, this.ctx.currentTime);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, this.ctx.currentTime);

    this.cctvHumGain = this.ctx.createGain();
    this.cctvHumGain.gain.setValueAtTime(0.0, this.ctx.currentTime);

    hum60.connect(lp);
    hum120.connect(lp);
    lp.connect(this.cctvHumGain);
    this.cctvHumGain.connect(this.masterGain);

    hum60.start();
    hum120.start();
  }

  // ── SCENE & ACTION CUES ──────────────────────────────────

  setEnvironmentMix(mode) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.inVoid = mode === 'void';
    if (mode === 'interior') {
      this.windGain?.gain.setTargetAtTime(0.08, now, 0.8);
      this.oceanGain?.gain.setTargetAtTime(0.10, now, 0.8);
      this.radioGain?.gain.setTargetAtTime(0.0, now, 0.4);
      this.cctvHumGain?.gain.setTargetAtTime(0.0, now, 0.4);
    } else if (mode === 'cctv') {
      this.windGain?.gain.setTargetAtTime(0.05, now, 0.6);
      this.oceanGain?.gain.setTargetAtTime(0.06, now, 0.6);
      this.radioGain?.gain.setTargetAtTime(0.055, now, 0.4);
      this.cctvHumGain?.gain.setTargetAtTime(0.095, now, 0.6);
    } else if (mode === 'signal') {
      this.windGain?.gain.setTargetAtTime(0.05, now, 0.5);
      this.oceanGain?.gain.setTargetAtTime(0.06, now, 0.5);
      this.radioGain?.gain.setTargetAtTime(0.11, now, 0.4);
      this.cctvHumGain?.gain.setTargetAtTime(0.0, now, 0.4);
    } else if (mode === 'void') {
      this.windGain?.gain.setTargetAtTime(0.0, now, 1.2);
      this.oceanGain?.gain.setTargetAtTime(0.0, now, 1.2);
      this.radioGain?.gain.setTargetAtTime(0.0, now, 0.6);
      this.cctvHumGain?.gain.setTargetAtTime(0.0, now, 0.6);
      this.droneGain?.gain.setTargetAtTime(0.06, now, 1.5);
    } else {
      this.windGain?.gain.setTargetAtTime(0.28, now, 0.8);
      this.oceanGain?.gain.setTargetAtTime(0.32, now, 0.8);
      this.radioGain?.gain.setTargetAtTime(0.0, now, 0.4);
      this.cctvHumGain?.gain.setTargetAtTime(0.0, now, 0.4);
      this.droneGain?.gain.setTargetAtTime(0.18, now, 0.8);
    }
  }

  playGhostShipHorn() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(76, now);
    osc1.frequency.exponentialRampToValueAtTime(68, now + 4.8);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(114, now);
    osc2.frequency.exponentialRampToValueAtTime(102, now + 4.8);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);

    gain.gain.setValueAtTime(0.0, now);
    gain.gain.linearRampToValueAtTime(0.26, now + 0.9);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 5.2);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 5.2);
    osc2.stop(now + 5.2);
  }

  playThunderCrack() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const dur = 2.6;
    const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.exp(-i / (this.ctx.sampleRate * 0.65));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(65, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45, now);

    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  playCreatureJumpScare() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 1.3);

    oscGain.gain.setValueAtTime(0.62, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 1.6);

    subGain.gain.setValueAtTime(0.88, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    sub.connect(subGain);
    subGain.connect(this.masterGain);

    osc.start(now);
    sub.start(now);
    osc.stop(now + 1.3);
    sub.stop(now + 1.6);
  }

  playCreatureCatchImpact() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Sudden distorted static shriek + brutal low impact slam fading cleanly into silence
    const scream = this.ctx.createOscillator();
    const screamGain = this.ctx.createGain();
    scream.type = 'sawtooth';
    scream.frequency.setValueAtTime(1180, now);
    scream.frequency.exponentialRampToValueAtTime(68, now + 0.95);
    screamGain.gain.setValueAtTime(0.85, now);
    screamGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

    const impactSub = this.ctx.createOscillator();
    const impactGain = this.ctx.createGain();
    impactSub.type = 'sine';
    impactSub.frequency.setValueAtTime(140, now);
    impactSub.frequency.exponentialRampToValueAtTime(22, now + 1.6);
    impactGain.gain.setValueAtTime(0.95, now);
    impactGain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

    const crunchLen = Math.floor(this.ctx.sampleRate * 0.7);
    const crunchBuf = this.ctx.createBuffer(1, crunchLen, this.ctx.sampleRate);
    const data = crunchBuf.getChannelData(0);
    for (let i = 0; i < crunchLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.18));
    }
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = crunchBuf;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.75, now);

    scream.connect(screamGain);
    screamGain.connect(this.masterGain);
    impactSub.connect(impactGain);
    impactGain.connect(this.masterGain);
    noiseSrc.connect(nGain);
    nGain.connect(this.masterGain);

    scream.start(now);
    impactSub.start(now);
    noiseSrc.start(now);
    scream.stop(now + 1.2);
    impactSub.stop(now + 1.8);

    // Fade environmental audio into eerie silence for 404 Game-Over screen
    this.setEnvironmentMix('void');
  }

  playInjuredFootstep(surface = 'gravel') {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const duration = 0.2;
    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * duration), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.035));
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = surface === 'wood' ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(surface === 'wood' ? 380 : 250, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(surface === 'wood' ? 0.28 : 0.22, now);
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
    osc.frequency.setValueAtTime(58, now);
    osc.frequency.exponentialRampToValueAtTime(118, now + 1.5);
    osc.frequency.exponentialRampToValueAtTime(48, now + 3.0);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, now);
    filter.Q.setValueAtTime(8.5, now);

    gain.gain.setValueAtTime(0.0, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 3.1);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 3.1);
  }

  playWaterDrip() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1220, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.11);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playRadioVoiceTransmission(text, isWhisper = false) {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Radio squelch click + shortwave carrier beep before speech
    const squelchBuf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.14), this.ctx.sampleRate);
    const sData = squelchBuf.getChannelData(0);
    for (let i = 0; i < sData.length; i++) sData[i] = (Math.random() * 2 - 1) * 0.6;
    const sSrc = this.ctx.createBufferSource();
    sSrc.buffer = squelchBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, now);
    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(0.28, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    sSrc.connect(bp);
    bp.connect(sGain);
    sGain.connect(this.masterGain);
    sSrc.start(now);

    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.pitch = isWhisper ? 0.35 : 0.62;
        utter.rate = isWhisper ? 0.68 : 0.84;
        utter.volume = isWhisper ? 0.6 : 0.9;
        window.speechSynthesis.speak(utter);
      }
    } catch (_) {}
  }

  playVoidStinger() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;

    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (_) {}

    const sub = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(105, now);
    sub.frequency.exponentialRampToValueAtTime(19, now + 3.8);

    gain.gain.setValueAtTime(0.85, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 4.2);

    sub.connect(gain);
    gain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 4.2);
  }

  playExitSignalChime() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Relay snap + eerie two-tone phosphor exit tone when MONITOR 09 locks route
    const freqs = [528, 792];
    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.9);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.95);
    });
  }

  playPhysicalKeyClick() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Mechanical switch bottom-out clack + relay latch snap
    const bufLen = Math.floor(this.ctx.sampleRate * 0.065);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.008));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1600, now);
    hp.Q.setValueAtTime(2.4, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45, now);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    src.start(now);

    const tone = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(660, now + 0.03);
    tone.frequency.exponentialRampToValueAtTime(990, now + 0.12);
    tGain.gain.setValueAtTime(0.16, now + 0.03);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    tone.connect(tGain);
    tGain.connect(this.masterGain);
    tone.start(now + 0.03);
    tone.stop(now + 0.26);
  }

  setCadence(cadence) {
    this.currentCadence = cadence;
  }

  setOrientationPaused(paused) {
    if (!this.initialized || !this.ctx || this.isMuted) return;
    try {
      if (paused && this.ctx.state === 'running') {
        this.ctx.suspend();
      } else if (!paused && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (_) {}
  }

  toggleSound() {
    if (!this.initialized) this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();

    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      try {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      } catch (_) {}
    }

    const target = this.isMuted ? 0 : 0.85;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
    return !this.isMuted;
  }
}

window.HorrorAudio = new HorrorAudioEngine();

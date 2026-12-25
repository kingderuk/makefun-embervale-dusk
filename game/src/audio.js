// Synthesized WebAudio sound effects and gentle ambient birdsong (no external audio files).

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;
    this.lastStepAt = 0;
    this.lastBirdAt = 0;
    this.rainGain = null;
    this.rainSource = null;
    this.rainTarget = 0;
  }

  unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    this.unlocked = true;
    this._initRainLoop();
  }

  _initRainLoop() {
    try {
      if (!this.ctx || this.rainSource) return;
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        data[i] = last * 2.8;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.6;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      this.rainSource = src;
      this.rainGain = gain;
      this.setRainVolume(this.rainTarget);
    } catch {
      // Ignore WebAudio rain init failures
    }
  }

  setRainVolume(intensity) {
    this.rainTarget = intensity;
    if (!this.ctx || !this.rainGain) return;
    const target = this.muted ? 0.0001 : Math.max(0.0001, intensity * 0.045);
    this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  toggleMute() {
    this.muted = !this.muted;
    this.setRainVolume(this.rainTarget);
    return this.muted;
  }

  playTone(freq, duration, { type = 'sine', gain = 0.08, slideTo = null, delay = 0 } = {}) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCoin() {
    this.playTone(784, 0.11, { type: 'triangle', gain: 0.1 });
    this.playTone(1046.5, 0.16, { type: 'triangle', gain: 0.1, delay: 0.06 });
    this.playTone(1318.5, 0.22, { type: 'sine', gain: 0.08, delay: 0.11 });
  }

  playBeaconFanfare() {
    const notes = [392, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((f, i) => {
      this.playTone(f, 0.32, { type: 'triangle', gain: 0.1, delay: i * 0.08 });
      this.playTone(f * 0.5, 0.32, { type: 'sine', gain: 0.06, delay: i * 0.08 });
    });
  }

  playVictoryFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    notes.forEach((f, i) => {
      this.playTone(f, 0.45, { type: 'triangle', gain: 0.11, delay: delays[i] });
    });
  }

  playDiscover() {
    this.playTone(523.25, 0.18, { type: 'sine', gain: 0.08 });
    this.playTone(659.25, 0.24, { type: 'sine', gain: 0.08, delay: 0.09 });
  }

  playMount(isBoat = false) {
    if (isBoat) {
      this.playTone(260, 0.18, { type: 'sine', gain: 0.09, slideTo: 420 });
      this.playTone(390, 0.14, { type: 'triangle', gain: 0.06, delay: 0.08 });
    } else {
      this.playTone(220, 0.09, { type: 'square', gain: 0.04, slideTo: 310 });
      this.playTone(330, 0.12, { type: 'triangle', gain: 0.07, delay: 0.06 });
    }
  }

  playTalk() {
    this.playTone(440, 0.08, { type: 'triangle', gain: 0.07, slideTo: 520 });
    this.playTone(580, 0.09, { type: 'triangle', gain: 0.06, delay: 0.06 });
  }

  playHurt() {
    this.playTone(210, 0.18, { type: 'sawtooth', gain: 0.07, slideTo: 95 });
  }

  playHeal() {
    this.playTone(587.33, 0.12, { type: 'sine', gain: 0.07 });
    this.playTone(880, 0.18, { type: 'sine', gain: 0.07, delay: 0.07 });
  }

  playSwing() {
    this.playTone(340, 0.11, { type: 'triangle', gain: 0.06, slideTo: 160 });
  }

  playWolfFlee() {
    this.playTone(460, 0.12, { type: 'triangle', gain: 0.06, slideTo: 290 });
    this.playTone(320, 0.14, { type: 'sine', gain: 0.05, delay: 0.07, slideTo: 190 });
  }

  playQuestComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, 0.24, { type: 'triangle', gain: 0.09, delay: i * 0.07 });
    });
  }

  playPickup() {
    this.playTone(622.25, 0.1, { type: 'sine', gain: 0.07 });
    this.playTone(880, 0.14, { type: 'triangle', gain: 0.07, delay: 0.05 });
  }

  playStep(mode, nowMs) {
    const interval = mode === 'cart' ? 210 : mode === 'boat' ? 460 : 290;
    if (nowMs - this.lastStepAt < interval) return;
    this.lastStepAt = nowMs;
    if (mode === 'cart') {
      this.playTone(145, 0.05, { type: 'triangle', gain: 0.03, slideTo: 95 });
    } else if (mode === 'boat') {
      this.playTone(190, 0.12, { type: 'sine', gain: 0.025, slideTo: 140 });
    } else {
      this.playTone(165, 0.04, { type: 'sine', gain: 0.022, slideTo: 115 });
    }
  }

  maybeBirdsong(nowMs) {
    if (this.muted || !this.ctx || !this.unlocked) return;
    if (nowMs - this.lastBirdAt < 6500) return;
    this.lastBirdAt = nowMs;
    const base = 1350 + (nowMs % 400);
    this.playTone(base, 0.07, { type: 'sine', gain: 0.022, slideTo: base * 1.28 });
    this.playTone(base * 1.22, 0.09, { type: 'sine', gain: 0.02, delay: 0.09, slideTo: base * 1.48 });
  }
}

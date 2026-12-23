export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.25;
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freqStart, freqEnd, duration, type = 'square', gainScale = 1, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    const peak = this.volume * gainScale;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration = 0.2, gainScale = 0.7, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(this.volume * gainScale, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  playPunch(unbreakable = false) {
    if (unbreakable) {
      this._tone(420, 190, 0.08, 'triangle', 0.8);
    } else {
      this._tone(190, 85, 0.075, 'square', 0.7);
    }
  }

  playRaymanPunch() {
    this._tone(520, 210, 0.14, 'sine', 0.9);
    this._tone(780, 320, 0.12, 'triangle', 0.65, 0.02);
  }


  playDragonBreath(style = 'fire') {
    if (style === 'frost') {
      this._noise(0.18, 0.55, 0);
      this._tone(1100, 620, 0.16, 'sine', 0.65, 0.01);
    } else if (style === 'legend') {
      this._noise(0.28, 0.95, 0);
      this._tone(260, 80, 0.26, 'sawtooth', 0.85, 0);
      this._tone(520, 180, 0.22, 'triangle', 0.65, 0.03);
    } else {
      this._noise(0.22, 0.72, 0);
      this._tone(210, 75, 0.20, 'sawtooth', 0.7, 0);
    }
  }


  playNote(pitch = 'C4', instrument = 'piano') {
    const freqs = {
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23,
      G4: 392.00, A4: 440.00, B4: 493.88, C5: 523.25,
    };
    const freq = freqs[pitch] || 261.63;
    if (instrument === '8bit') {
      this._tone(freq, freq, 0.22, 'square', 0.65);
    } else if (instrument === 'bass') {
      this._tone(freq * 0.5, freq * 0.495, 0.30, 'sawtooth', 0.78);
    } else {
      this._tone(freq, freq * 1.002, 0.28, 'triangle', 0.85);
      this._tone(freq * 2, freq * 2, 0.14, 'sine', 0.28);
    }
  }

  playDiceRoll() {
    this._tone(420, 620, 0.06, 'square', 0.55, 0);
    this._tone(520, 740, 0.06, 'square', 0.55, 0.07);
    this._tone(680, 960, 0.10, 'triangle', 0.75, 0.14);
  }

  playLaser() {
    this._tone(1200, 420, 0.09, 'sawtooth', 0.55);
  }

  playBreak() {
    this._tone(240, 70, 0.11, 'sawtooth', 0.85);
    this._tone(160, 55, 0.13, 'square', 0.6, 0.03);
  }

  playPlace() {
    this._tone(280, 420, 0.07, 'triangle', 0.75);
  }

  playJump(isDouble = false) {
    if (isDouble) {
      this._tone(340, 680, 0.11, 'sine', 0.75);
    } else {
      this._tone(220, 460, 0.1, 'square', 0.55);
    }
  }

  playBounce() {
    this._tone(260, 880, 0.16, 'sine', 0.9);
  }

  playPlant() {
    this._tone(320, 520, 0.08, 'sine', 0.7);
  }

  playSplice() {
    this._tone(440, 554, 0.09, 'triangle', 0.85, 0);
    this._tone(554, 659, 0.09, 'triangle', 0.85, 0.07);
    this._tone(659, 880, 0.16, 'sine', 0.95, 0.14);
  }

  playHarvest() {
    this._tone(392, 523, 0.08, 'triangle', 0.8, 0);
    this._tone(523, 784, 0.12, 'triangle', 0.9, 0.06);
  }

  playGemPickup(value = 1) {
    const base = value >= 50 ? 980 : value >= 10 ? 820 : value >= 5 ? 700 : 587;
    this._tone(base, base * 1.35, 0.08, 'sine', 0.75, 0);
    this._tone(base * 1.35, base * 1.65, 0.1, 'triangle', 0.65, 0.045);
  }

  playItemPickup() {
    this._tone(520, 740, 0.065, 'sine', 0.55);
  }

  playBurn() {
    this._tone(220, 65, 0.24, 'sawtooth', 0.95);
    this._tone(140, 45, 0.28, 'square', 0.7, 0.04);
  }

  playLock() {
    this._tone(523, 523, 0.07, 'square', 0.7, 0);
    this._tone(659, 659, 0.07, 'square', 0.7, 0.07);
    this._tone(784, 1046, 0.18, 'triangle', 0.9, 0.14);
  }

  playConvertLock() {
    // Klasik WL -> DL -> BGL parıltı tınısı
    this._tone(587, 880, 0.09, 'sine', 0.85, 0);
    this._tone(880, 1174, 0.1, 'triangle', 0.9, 0.07);
    this._tone(1174, 1760, 0.22, 'sine', 0.95, 0.14);
  }

  playLevelUp() {
    // Altın fanfar
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, i) => {
      this._tone(n, n * 1.02, 0.14, 'triangle', 0.9, i * 0.075);
    });
  }

  playTradeSuccess() {
    this._tone(440, 659, 0.1, 'triangle', 0.85, 0);
    this._tone(659, 880, 0.12, 'triangle', 0.9, 0.08);
    this._tone(880, 1318, 0.2, 'sine', 0.95, 0.16);
  }

  playCheckpoint() {
    this._tone(659, 987, 0.1, 'sine', 0.85, 0);
    this._tone(987, 1318, 0.15, 'triangle', 0.85, 0.07);
  }

  playLightningBan() {
    this._noise(0.42, 1.1, 0);
    this._tone(900, 90, 0.35, 'sawtooth', 0.95, 0.02);
    this._tone(240, 48, 0.45, 'square', 0.85, 0.08);
  }

  playWarp() {
    this._tone(300, 920, 0.22, 'sine', 0.8);
    this._tone(450, 1200, 0.18, 'triangle', 0.5, 0.06);
  }

  playBuy() {
    this._tone(587, 880, 0.08, 'triangle', 0.8, 0);
    this._tone(880, 1174, 0.14, 'sine', 0.85, 0.07);
  }

  playSB() {
    this._tone(523, 523, 0.1, 'sawtooth', 0.65, 0);
    this._tone(659, 659, 0.1, 'sawtooth', 0.65, 0.1);
    this._tone(784, 1046, 0.24, 'triangle', 0.9, 0.2);
  }
}

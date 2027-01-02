export class AudioEngine {
  constructor() {
    this.ctx = null;
    this._muted = false;
    this._volume = 0.25;
    this.last = new Map();
  }

  get muted() { return this._muted; }
  set muted(value) {
    this._muted = Boolean(value);
    this._mix();
  }

  get volume() { return this._volume; }
  set volume(value) {
    if (Number.isFinite(value)) this._volume = Math.min(1, Math.max(0, value));
    this._mix();
  }

  _mix() {
    if (!this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, now, 0.005);
  }

  _ensureCtx() {
    if (this.muted || !this.volume) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    const c = this.ctx;
    if (c.state === 'closed') return null;
    if (c.state === 'suspended') c.resume().catch(() => {});
    if (!this.master) {
      this.bus = c.createDynamicsCompressor();
      this.bus.threshold.value = -10;
      this.bus.knee.value = 9;
      this.bus.ratio.value = 8;
      this.bus.attack.value = 0.003;
      this.bus.release.value = 0.13;
      this.master = c.createGain();
      this.master.gain.value = this.volume;
      this.bus.connect(this.master).connect(c.destination);
      // Tek bir tamponun farklı bölümleri kısa doku sesleri için yeterli.
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    return c;
  }

  _ready(key, interval) {
    const c = this._ensureCtx();
    if (!c || c.currentTime - (this.last.get(key) ?? -Infinity) < interval) return false;
    this.last.set(key, c.currentTime);
    return true;
  }

  _envelope(start, duration, peak, attack) {
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.gain.linearRampToValueAtTime(0, start + duration + 0.003);
    gain.connect(this.bus);
    return gain;
  }

  _tone(from, to, duration, peak, delay = 0, type = 'sine', attack = 0.004) {
    const c = this._ensureCtx();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration * 0.6);
    osc.connect(this._envelope(t, duration, peak, attack));
    osc.start(t);
    osc.stop(t + duration + 0.004);
  }

  _dust(from, to, duration, peak, delay = 0, attack = 0.002) {
    const c = this._ensureCtx();
    if (!c) return;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.72;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + duration);
    src.connect(filter).connect(this._envelope(t, duration, peak, attack));
    src.start(t, Math.random() * (0.99 - duration), duration + 0.004);
  }

  _chime(freq, delay, peak, duration = 0.32) {
    this._tone(freq, freq, duration, peak, delay);
    this._tone(freq * 2.012, freq * 2, duration * 0.39, peak * 0.23, delay, 'sine', 0.002);
  }

  playPunch(unbreakable = false) {
    if (!this._ready('hit', 0.045)) return;
    if (unbreakable) {
      this._dust(3100, 1200, 0.065, 0.47);
      this._chime(684, 0, 0.25, 0.14);
      this._tone(278, 214, 0.1, 0.36);
      return;
    }
    this._tone(188 + Math.random() * 28, 62, 0.155, 0.63, 0, 'triangle');
    this._dust(1480, 270, 0.095, 0.83);
  }

  playRaymanPunch() {
    this._dust(520, 2700, 0.15, 0.53, 0, 0.04);
    this._tone(535, 117, 0.21, 0.42, 0.02, 'triangle');
    this._tone(165, 63, 0.12, 0.49, 0.08);
  }

  playDragonBreath(style = 'fire') {
    if (!this._ready('breath', 0.1)) return;
    if (style === 'frost') {
      this._dust(4000, 980, 0.43, 0.58, 0, 0.045);
      this._chime(1190, 0.035, 0.15);
      this._chime(1587, 0.09, 0.1);
      return;
    }
    const big = style === 'legend';
    this._dust(970, 160, big ? 0.61 : 0.39, 1.2, 0, 0.035);
    this._tone(big ? 128 : 185, 52, 0.38, 0.46, 0, 'triangle', 0.03);
    if (big) this._dust(2300, 460, 0.38, 0.7, 0.08);
  }

  playNote(pitch = 'C4', instrument = 'piano') {
    const f = ({ C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23,
      G4: 392, A4: 440, B4: 493.88, C5: 523.25 })[pitch] || 261.63;
    if (instrument === '8bit') this._tone(f, f, 0.24, 0.24, 0, 'square');
    else if (instrument === 'bass') {
      this._tone(f / 2, f / 2, 0.43, 0.54, 0, 'triangle');
      this._tone(f, f, 0.19, 0.14);
    } else {
      this._chime(f, 0, 0.41, 0.62);
      this._tone(f * 3, f * 3, 0.11, 0.07);
    }
  }

  playDiceRoll() {
    [0, 0.045, 0.11, 0.2, 0.32].forEach((t, i) => {
      this._tone(610 + Math.random() * 300, 370, 0.072, 0.29 - i * 0.025, t, 'triangle');
      this._dust(2800, 900, 0.053, 0.37, t);
    });
  }

  playLaser() {
    this._tone(1530, 176, 0.16, 0.29, 0, 'triangle');
    this._tone(1060, 125, 0.12, 0.16, 0.025);
  }

  playBreak() {
    if (!this._ready('break', 0.16)) return;
    this._tone(174, 65, 0.14, 0.43, 0, 'triangle');
    this._dust(1650, 330, 0.115, 0.74);
  }

  // Hareket olayları oyun döngüsünde çağrılmaya devam eder, ses üretmez.
  playStep() {}
  playLand() {}

  playPlace() {
    if (!this._ready('place', 0.04)) return;
    this._tone(324 + Math.random() * 18, 218, 0.113, 0.42, 0, 'triangle');
    this._tone(161, 126, 0.12, 0.31, 0.016);
    this._dust(2300, 760, 0.055, 0.41);
  }

  playJump(isDouble = false) {
    this._dust(450, 1800, 0.14, 0.35, 0, 0.015);
    this._tone(isDouble ? 388 : 235, isDouble ? 795 : 490, 0.185, 0.35, 0, 'sine', 0.014);
    if (isDouble) this._chime(982, 0.048, 0.13, 0.18);
  }

  playBounce() {
    this._tone(154, 773, 0.255, 0.46, 0, 'triangle', 0.012);
    this._tone(607, 465, 0.155, 0.22, 0.103);
  }

  playPlant() {
    this._dust(1860, 450, 0.145, 0.57);
    this._tone(285, 508, 0.118, 0.28, 0.028);
  }

  playSplice() {
    this._dust(600, 2500, 0.29, 0.34, 0, 0.08);
    this._chime(467, 0, 0.29);
    this._chime(700, 0.083, 0.28);
    this._chime(934, 0.169, 0.25, 0.48);
  }

  playHarvest() {
    this._dust(2600, 680, 0.16, 0.54);
    this._tone(320, 481, 0.12, 0.3);
    this._chime(720, 0.068, 0.23);
  }

  playGemPickup(value = 1) {
    if (!this._ready('gem', 0.055)) return;
    const f = value >= 50 ? 1046 : value >= 10 ? 880 : value >= 5 ? 784 : 659;
    this._chime(f, 0, 0.24, 0.19);
    this._chime(f * 1.5, 0.043, 0.14, 0.23);
  }

  playItemPickup() {
    if (!this._ready('item', 0.055)) return;
    this._tone(468, 719, 0.13, 0.28);
    this._dust(1950, 940, 0.044, 0.22);
  }

  playBurn() {
    if (!this._ready('burn', 0.16)) return;
    this._dust(2840, 460, 0.31, 0.69);
    this._tone(210, 74, 0.27, 0.44, 0.018, 'triangle');
    this._dust(3800, 990, 0.078, 0.36, 0.09);
  }

  playDeath() {
    this._tone(430, 82, 0.42, 0.4, 0, 'triangle');
    this._dust(2600, 420, 0.24, 0.6, 0.2);
  }

  playLock() {
    this._tone(218, 135, 0.13, 0.46, 0, 'triangle');
    this._dust(2500, 610, 0.093, 0.62, 0.05);
    this._chime(741, 0.068, 0.25, 0.24);
  }

  /** Telefon klavyesi: kısa, kuru tık. volume: uzaktaki oyuncunun telefonu daha kısık duyulur. */
  playPhoneTap(volume = 1) {
    if (!this._ready('phone', 0.03)) return;
    const pitch = 0.94 + Math.random() * 0.12;
    this._tone(1480 * pitch, 900 * pitch, 0.028, 0.3 * volume, 0, 'sine', 0.001);
    this._dust(3400, 1900, 0.016, 0.55 * volume, 0, 0.001);
  }

  playPhoneSend() {
    this._dust(700, 2900, 0.15, 0.34, 0, 0.05);
    this._tone(520, 1050, 0.13, 0.14);
  }

  playPhoneMessage() {
    this._chime(988, 0, 0.24, 0.2);
    this._chime(1319, 0.1, 0.24, 0.34);
  }

  playConvertLock() {
    // Klasik WL -> DL -> BGL parıltı tınısı
    this._chime(622, 0, 0.3);
    this._chime(932, 0.064, 0.26);
    this._chime(1244, 0.155, 0.24, 0.51);
  }

  playLevelUp() {
    // Altın fanfar
    if (!this._ready('level', 0.32)) return;
    [392, 587, 740, 988].forEach((f, i) => this._chime(f, i * 0.079, 0.32, i === 3 ? 0.65 : 0.32));
    this._tone(494, 494, 0.55, 0.19, 0.237, 'triangle');
  }

  playTradeSuccess() {
    this._chime(523, 0, 0.29);
    this._chime(784, 0.085, 0.26);
    this._chime(1046, 0.18, 0.21);
  }

  playCheckpoint() {
    this._chime(587, 0, 0.31);
    this._chime(881, 0.11, 0.26, 0.44);
  }

  playLightningBan() {
    this._dust(3900, 310, 0.24, 0.88);
    this._dust(580, 94, 0.76, 1.32, 0.044, 0.022);
    this._tone(118, 38, 0.54, 0.56, 0.05, 'triangle');
  }

  playWarp() {
    this._dust(470, 2450, 0.47, 0.53, 0, 0.14);
    this._tone(248, 983, 0.46, 0.31, 0, 'sine', 0.085);
    this._tone(371, 1478, 0.41, 0.17, 0.064, 'sine', 0.08);
  }

  playBuy() {
    this._chime(740, 0, 0.27, 0.21);
    this._chime(1109, 0.071, 0.23);
  }

  playSB() {
    this._tone(415, 415, 0.21, 0.32, 0, 'triangle');
    this._chime(622, 0.087, 0.27);
    this._chime(830, 0.185, 0.27, 0.45);
  }
}

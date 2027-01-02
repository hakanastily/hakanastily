/**
 * AnimationController.js
 * Tüm karakter & NPC hareket, nefes alma, kanat, pelerin, uzun saç ve 3 aşamalı eşya vuruş
 * animasyonlarını tamamen dt-bağımsız ve çakışmasız yönetir.
 *
 * Durum Önceliği:
 *   fly > climb > swim > jump > fall > walk > emote > idle
 *
 * Bağımsız Üst Gövde 3 Aşamalı Vuruş (swingProgress: 0 -> 1):
 *   1. Wind-Up  (0.00 - 0.16): Hafif geriye alma
 *   2. Strike   (0.16 - 0.52): Tok, hızlı, kavisli vuruş yayı (0.32 anında darbe efekti!)
 *   3. Recovery (0.52 - 1.00): Yumuşakça normal tutuşa dönüş
 */

function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function easeOutCubic(t) {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export class AnimationController {
  constructor() {
    this.state = 'idle';
    this.time = 0;

    // Delta-time senkronize döngü saatleri
    this.breathPhase = Math.random() * Math.PI * 2;
    this.walkPhase = 0;
    this.wingPhase = 0;
    this.capePhase = 0;
    this.hairWavePhase = 0;
    this.swimPhase = 0;
    this.climbPhase = 0;

    // Doğal 3–5 sn göz kırpma
    this.blinkTimer = 2.8 + Math.random() * 2.0;
    this.isBlinking = false;

    // Sohbet: balon durdukça konuşur; typing 1 sohbete, 2 telefona yazıyor (ChatSystem.js typingMode)
    this.talking = false;
    this.typing = 0;
    this.phone = 0; // 0 cepte, 1 elde (Hero.js drawPhone)
    this.tapTime = -1;
    this.taps = 0;

    // Güvenli Squash & Stretch + Tilt (her karede üstel olarak 1.0 / target'a döner)
    this.scaleX = 1.0;
    this.scaleY = 1.0;
    this.tilt = 0;
    this.targetTilt = 0;

    // Bağımsız Üst Gövde 3 Aşamalı Vuruş
    this.swingActive = false;
    this.swingTime = 0;
    this.swingDuration = 0.20;
    this.swingProgress = 0;
    this.swingStyle = 'bare_fist';
    this.swingAimAngle = 0;
    this.swingImpactFired = false;
    this._pendingImpactCallback = null;
  }

  setTyping(mode) {
    this.typing = mode;
  }

  /** Telefonda bir tuşa basıldı. */
  tap() {
    this.tapTime = this.time;
    this.taps++;
  }

  triggerSquashStretch(sx, sy) {
    this.scaleX = Math.max(0.96, Math.min(1.04, sx));
    this.scaleY = Math.max(0.96, Math.min(1.04, sy));
  }

  triggerSwing({ style = 'bare_fist', aimAngle = 0, duration = 0.20, onImpact = null } = {}) {
    this.stretch = null;
    this.swingActive = true;
    this.swingTime = 0;
    this.swingDuration = Math.max(0.12, duration);
    this.swingProgress = 0;
    this.swingStyle = style;
    this.swingAimAngle = Math.max(-0.85, Math.min(0.85, aimAngle));
    this.swingImpactFired = false;
    this._pendingImpactCallback = onImpact;
  }

  /** Fareye uzayan yumruğu başlatır (triggerSwing'den hemen sonra çağrılır). */
  startStretch(x, y) {
    this.stretch = { x, y, start: this.time };
  }

  update(dt, motion) {
    const {
      vx = 0,
      vy = 0,
      onGround = true,
      inWater = false,
      onLadder = false,
      isFlying = false,
      emote = null,
      moveSpeedRef = 215,
    } = motion;

    this.time += dt;
    this.phone = Math.max(0, Math.min(1, this.phone + (this.typing === 2 ? dt / 0.34 : -dt / 0.24)));
    this.breathPhase += dt * 3.0;

    // 1. Kesin Öncelikli Durum Makinesi
    const absVx = Math.abs(vx);
    if (isFlying) {
      this.state = 'fly';
    } else if (onLadder) {
      this.state = 'climb';
    } else if (inWater) {
      this.state = 'swim';
    } else if (!onGround) {
      this.state = vy < 0 ? 'jump' : 'fall';
    } else if (absVx > 10) {
      this.state = 'walk';
    } else if (emote) {
      this.state = 'emote';
    } else {
      this.state = 'idle';
    }

    // 2. Delta-Time Senkronize Döngü Fazları
    const speedRatio = Math.min(2.2, absVx / (moveSpeedRef || 215));
    if (this.state === 'walk') {
      this.walkPhase += dt * (9.0 + speedRatio * 4.5);
    } else if (this.state === 'emote' && emote === 'dance') {
      this.walkPhase += dt * 11.0;
    } else {
      this.walkPhase = 0;
    }

    // Kanat çırpma (havada/Double Jump'ta güçlü 4-adımlı çırpış, yerde yavaş nefes)
    const wingSpeed = !onGround || isFlying ? (vy < -60 ? 20 : 12) : 2.8;
    this.wingPhase += dt * wingSpeed;

    // Pelerin & Uzun Saç hız duyarlı dalgalanma
    const motionEnergy = !onGround || isFlying ? 1.8 : 0.4 + speedRatio * 1.1;
    this.capePhase += dt * (4.2 + motionEnergy * 5.0);
    this.hairWavePhase += dt * (3.5 + motionEnergy * 4.5);

    if (inWater) this.swimPhase += dt * 9.0;
    if (onLadder && Math.abs(vy) > 5) this.climbPhase += dt * 10.0;

    // 3. Doğal Göz Kırpma (3-5 sn)
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.isBlinking = !this.isBlinking;
      this.blinkTimer = this.isBlinking ? 0.12 : 1.2 + Math.random() * 2.3;
    }

    // 4. Güvenli Squash & Stretch + Tilt (her karede üstel olarak 1.0'a döner)
    const spring = 1 - Math.exp(-16 * dt);
    this.scaleX += (1.0 - this.scaleX) * spring;
    this.scaleY += (1.0 - this.scaleY) * spring;
    if (Math.abs(this.scaleX - 1.0) < 0.002) this.scaleX = 1.0;
    if (Math.abs(this.scaleY - 1.0) < 0.002) this.scaleY = 1.0;

    const tiltSpring = 1 - Math.exp(-12 * dt);
    this.tilt += (this.targetTilt - this.tilt) * tiltSpring;
    if (Math.abs(this.tilt - this.targetTilt) < 0.002) this.tilt = this.targetTilt;

    // 5. Bağımsız Üst Gövde 3 Aşamalı Vuruş (0.00-0.16 / 0.16-0.52 [0.32 impact] / 0.52-1.00)
    if (this.swingActive) {
      this.swingTime += dt;
      this.swingProgress = Math.min(1, this.swingTime / this.swingDuration);

      if (!this.swingImpactFired && this.swingProgress >= 0.32) {
        this.swingImpactFired = true;
        if (this._pendingImpactCallback) {
          const cb = this._pendingImpactCallback;
          this._pendingImpactCallback = null;
          cb();
        }
      }

      if (this.swingProgress >= 1) {
        this.swingActive = false;
        this.swingProgress = 0;
        this._pendingImpactCallback = null;
      }
    }
  }

  /**
   * Idle durumunda kafa/gövdede doğal 1px ritmik nefes alma salınımı.
   */
  getIdleBreathOffset() {
    if (this.state !== 'idle') return 0;
    return Math.sin(this.breathPhase) > 0.35 ? -1 : 0;
  }

  getSwingPose() {
    if (!this.swingActive) {
      return { active: false, extendX: 0, offsetY: 0, weaponAngle: 0, impactFlash: false };
    }

    const p = this.swingProgress;
    const aim = this.swingAimAngle;
    const style = this.swingStyle;

    // 1. Wind-Up (0.00-0.16) | 2. Strike (0.16-0.52) | 3. Recovery (0.52-1.00)
    let windFactor = 0;
    let swingArc = 0;

    if (p < 0.16) {
      const t = smoothstep(p / 0.16);
      windFactor = -t;
      swingArc = -t;
    } else if (p < 0.52) {
      const t = easeOutCubic((p - 0.16) / 0.36);
      windFactor = -1 + 2 * t;
      swingArc = -1 + 2.28 * t;
    } else {
      const t = smoothstep((p - 0.52) / 0.48);
      windFactor = 1 - t;
      swingArc = 1.28 * (1 - t);
    }

    const impactFlash = p >= 0.28 && p <= 0.45;

    if (style === 'heavy_axe') {
      const extendX = Math.round(windFactor * 6);
      const offsetY = Math.round((windFactor < 0 ? -4 * -windFactor : 2 * windFactor) + Math.sin(aim) * 5);
      const weaponAngle = aim * 0.65 + swingArc * 1.18;
      return { active: true, extendX, offsetY, weaponAngle, impactFlash };
    }

    if (style === 'slash') {
      const extendX = Math.round(windFactor * 8);
      const offsetY = Math.round(-Math.sin(p * Math.PI) * 3 + Math.sin(aim) * 6);
      const weaponAngle = aim * 0.7 + swingArc * 1.45;
      return { active: true, extendX, offsetY, weaponAngle, impactFlash };
    }

    if (style === 'energy_cast') {
      const thrust = Math.max(-0.35, windFactor);
      const extendX = Math.round(thrust * 9);
      const offsetY = Math.round(Math.sin(aim) * 7 - Math.max(0, windFactor) * 2);
      const weaponAngle = aim * 0.8 + thrust * 0.55;
      return { active: true, extendX, offsetY, weaponAngle, impactFlash };
    }

    const thrust = Math.max(-0.4, windFactor);
    const extendX = Math.round(thrust * 11);
    const offsetY = Math.round(Math.sin(aim) * 8 - Math.max(0, windFactor) * 1.5);
    const weaponAngle = aim * 0.65 + thrust * 0.35;
    return { active: true, extendX, offsetY, weaponAngle, impactFlash };
  }

  getLegFrameIndex() {
    if (this.state === 'walk' || this.state === 'emote') {
      return Math.floor(this.walkPhase) % 4;
    }
    return 0;
  }

  // 4-adımlı akıcı kanat çırpma döngüsü (0 -> 1 -> 2 -> 1)
  getWingFrameIndex(frameCount, onGround) {
    if (frameCount <= 1) return 0;
    if (frameCount === 3) {
      if (!onGround || this.state === 'fly') {
        const step = Math.floor(this.wingPhase) % 4;
        return step === 0 ? 0 : step === 1 ? 1 : step === 2 ? 2 : 1;
      }
      return Math.sin(this.wingPhase) > 0.35 ? 1 : 0;
    }
    return Math.floor(this.wingPhase) % frameCount;
  }

  getCapeFrameIndex(frameCount) {
    if (frameCount <= 1) return 0;
    return Math.floor(this.capePhase) % frameCount;
  }
}

export class ModSystem {
  constructor() {
    this.creativeMode = false;
    this.oneHitBreak = false;
    this.flyNoClip = false;
    this.godMode = false;
    this.infiniteRange = false;
    this.invisible = false;
    this.megaMagnet = false;
    this.speedMult = 1.0;
    this.jumpMult = 1.0;
    this.gravityMult = 1.0;

    // Rozet & İsim özelleştirmesi
    this.customName = 'Mod';
    this.showAtBadge = true;
    this.showDrTitle = false;

    // Canlı Etkinlik durumu ('normal' | 'harvest' | 'gems' | 'carnival' | 'surg')
    this.activeEvent = 'normal';
  }

  resetPowers() {
    this.creativeMode = false;
    this.oneHitBreak = false;
    this.flyNoClip = false;
    this.godMode = false;
    this.infiniteRange = false;
    this.invisible = false;
    this.megaMagnet = false;
    this.speedMult = 1.0;
    this.jumpMult = 1.0;
    this.gravityMult = 1.0;
  }

  getFormattedDisplayName() {
    const clean = (this.customName || 'Mod').trim().slice(0, 16) || 'Mod';
    const prefixAt = this.showAtBadge ? '@' : '';
    const prefixDr = this.showDrTitle ? 'Dr. ' : '';
    return `${prefixDr}${prefixAt}${clean}`;
  }

  serialize() {
    return {
      creativeMode: this.creativeMode,
      oneHitBreak: this.oneHitBreak,
      flyNoClip: this.flyNoClip,
      godMode: this.godMode,
      infiniteRange: this.infiniteRange,
      invisible: this.invisible,
      megaMagnet: this.megaMagnet,
      speedMult: this.speedMult,
      jumpMult: this.jumpMult,
      gravityMult: this.gravityMult,
      customName: this.customName,
      showAtBadge: this.showAtBadge,
      showDrTitle: this.showDrTitle,
      activeEvent: this.activeEvent,
    };
  }

  deserialize(data) {
    if (!data) return;
    this.creativeMode = Boolean(data.creativeMode);
    this.oneHitBreak = Boolean(data.oneHitBreak);
    this.flyNoClip = Boolean(data.flyNoClip);
    this.godMode = Boolean(data.godMode);
    this.infiniteRange = Boolean(data.infiniteRange);
    this.invisible = Boolean(data.invisible);
    this.megaMagnet = Boolean(data.megaMagnet);
    this.speedMult = Number(data.speedMult) || 1.0;
    this.jumpMult = Number(data.jumpMult) || 1.0;
    this.gravityMult = Number(data.gravityMult) || 1.0;
    if (typeof data.customName === 'string' && data.customName.trim()) {
      this.customName = data.customName.trim().slice(0, 16);
    }
    if (typeof data.showAtBadge === 'boolean') this.showAtBadge = data.showAtBadge;
    if (typeof data.showDrTitle === 'boolean') this.showDrTitle = data.showDrTitle;
    if (typeof data.activeEvent === 'string') this.activeEvent = data.activeEvent;
  }
}

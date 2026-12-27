import { cleanLook } from './NameLook.js';

export class ModSystem {
  constructor() {
    this.creativeMode = false;
    this.oneHitBreak = false;
    this.flyNoClip = false;
    this.godMode = false;
    this.infiniteRange = false;
    this.invisible = false;
    this.modMode = false; // açıkken atılamaz, banlanamaz
    this.speedMult = 1.0;
    this.jumpMult = 1.0;
    this.gravityMult = 1.0;

    // Rozet & İsim özelleştirmesi
    this.customName = 'Mod';
    this.showAtBadge = true;
    this.showDrTitle = false;
    this.nameLook = cleanLook(); // isim rengi, efekti ve unvanı

    // Canlı Etkinlik durumu ('normal' | 'harvest' | 'gems' | 'carnival' | 'surg')
    this.activeEvent = 'normal';
  }

  resetPowers() {
    this.modMode = false;
    this.creativeMode = false;
    this.oneHitBreak = false;
    this.flyNoClip = false;
    this.godMode = false;
    this.infiniteRange = false;
    this.invisible = false;
    this.speedMult = 1.0;
    this.jumpMult = 1.0;
    this.gravityMult = 1.0;
  }

  getFormattedDisplayName() {
    const clean = (this.customName || 'Mod').trim().slice(0, 16) || 'Mod';
    return clean;
  }

  serialize() {
    return {
      creativeMode: this.creativeMode,
      oneHitBreak: this.oneHitBreak,
      flyNoClip: this.flyNoClip,
      godMode: this.godMode,
      infiniteRange: this.infiniteRange,
      invisible: this.invisible,
      modMode: this.modMode,
      speedMult: this.speedMult,
      jumpMult: this.jumpMult,
      gravityMult: this.gravityMult,
      customName: this.customName,
      showAtBadge: this.showAtBadge,
      showDrTitle: this.showDrTitle,
      nameLook: this.nameLook,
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
    this.modMode = Boolean(data.modMode);
    this.speedMult = Number(data.speedMult) || 1.0;
    this.jumpMult = Number(data.jumpMult) || 1.0;
    this.gravityMult = Number(data.gravityMult) || 1.0;
    if (typeof data.customName === 'string' && data.customName.trim()) {
      this.customName = data.customName.trim().slice(0, 16);
    }
    if (typeof data.showAtBadge === 'boolean') this.showAtBadge = data.showAtBadge;
    if (typeof data.showDrTitle === 'boolean') this.showDrTitle = data.showDrTitle;
    this.nameLook = cleanLook(data.nameLook);
    if (typeof data.activeEvent === 'string') this.activeEvent = data.activeEvent;
  }
}

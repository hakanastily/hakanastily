export class BuffSystem {
  constructor() {
    // buffId -> { id, name, icon, color, remainingSec, totalSec, speedBonus, jumpBonus, xpBonus, gemBonus, punchPowerBonus, extraRange, fishLuck, harvestLuck, fireBreath, cloverAura, trailColor }
    this.active = new Map();
    this._lastSig = '';
  }

  applyBuff(buffDef) {
    if (!buffDef || !buffDef.id) return;
    this.active.set(buffDef.id, {
      ...buffDef,
      remainingSec: buffDef.duration || 120,
      totalSec: buffDef.duration || 120,
    });
  }

  update(dt) {
    if (this.active.size === 0) return;
    for (const [id, b] of this.active.entries()) {
      b.remainingSec -= dt;
      if (b.remainingSec <= 0) {
        this.active.delete(id);
      }
    }
  }

  getBonus(prop) {
    let total = 0;
    for (const b of this.active.values()) {
      if (b[prop]) total += b[prop];
    }
    return total;
  }

  getMaxBonus(prop, fallback = 1) {
    let best = fallback;
    for (const b of this.active.values()) {
      if (b[prop] && b[prop] > best) best = b[prop];
    }
    return best;
  }

  hasFlag(prop) {
    for (const b of this.active.values()) {
      if (b[prop]) return true;
    }
    return false;
  }

  getTrailColor() {
    for (const b of this.active.values()) {
      if (b.trailColor) return b.trailColor;
    }
    return null;
  }

  renderHUD(containerEl) {
    if (!containerEl) return;
    if (this.active.size === 0) {
      if (this._lastSig !== '') {
        this._lastSig = '';
        containerEl.innerHTML = '';
        containerEl.classList.add('hidden');
      }
      return;
    }

    const parts = [];
    for (const b of this.active.values()) {
      const sec = Math.ceil(b.remainingSec);
      const mins = Math.floor(sec / 60);
      const rem = sec % 60;
      const timeStr = mins > 0 ? `${mins}:${String(rem).padStart(2, '0')}` : `${rem}s`;
      parts.push({ id: b.id, icon: b.icon || '✨', name: b.name, color: b.color || '#4ade80', timeStr });
    }
    const sig = parts.map((p) => `${p.id}:${p.timeStr}`).join('|');
    if (sig === this._lastSig) return;
    this._lastSig = sig;

    containerEl.classList.remove('hidden');
    containerEl.innerHTML = parts
      .map(
        (p) =>
          `<div class="buff-pill" style="border-color:${p.color};" title="${p.name} (${p.timeStr})">` +
          `<span>${p.icon}</span><span class="buff-name">${p.name}</span><b style="color:${p.color};">${p.timeStr}</b></div>`
      )
      .join('');
  }

  serialize() {
    return Array.from(this.active.values()).map((b) => ({ ...b, remainingSec: Math.ceil(b.remainingSec) }));
  }

  deserialize(arr) {
    this.active.clear();
    if (!Array.isArray(arr)) return;
    for (const b of arr) {
      if (b && b.id && b.remainingSec > 0) {
        this.active.set(b.id, { ...b });
      }
    }
    this._lastSig = '';
  }
}

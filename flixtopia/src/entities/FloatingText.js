import { worldKeyIcon } from '../graphics/LockArt.js';

const PICKUP_SEC = 0.14;

export class EffectsManager {
  constructor() {
    this.texts = [];
    this.lasers = [];
    this.rings = [];
    this.lightnings = [];
    this.zeusBolts = [];
    this.slashes = []; // 3 kare sönen renkli kılıç/tırpan/buz kesik izleri
    this.pillars = [];
    this.dragonBreaths = [];
    this.orbs = [];
    this.trades = [];
    this.pickups = [];
  }

  /**
   * Yerden alınan eşya ya da gem: hemen kalkıp oyuncunun gövdesine girer ve girerken küçülür.
   * Aynı anda alınanlar sırayla kalkar, sırası gelmeyen yerinde bekler.
   */
  addPickup(icon, size, x, y, to, onArrive = null) {
    const waiting = this.pickups.filter((p) => p.age < 0).length;
    this.pickups.push({ icon, size, x, y, to, onArrive, age: -0.02 * Math.min(waiting + (this.pickups.length ? 1 : 0), 6) });
  }

  // Her yığın tek simgeyle uçar. Çıkış noktası sabit, varış oyuncuyu izler.
  addTrade(from, to, items, atlas, incoming = false) {
    items.forEach(([id, count], i) => {
      const icon = typeof id === 'string' ? worldKeyIcon(id) : atlas.getIconCanvas(id);
      if (!icon) return;
      this.trades.push({ icon, count, to, incoming,
        x: from.x + from.w / 2, y: from.y + from.h / 2,
        age: -0.16 - i * 0.19 });
    });
  }

  addText(x, y, text, color = '#fef08a', size = 10) {
    if (this.texts.length > 40) this.texts.shift();
    this.texts.push({ x, y, text, color, size, vy: -28, life: 1.1, maxLife: 1.1 });
  }

  addLaser(x1, y1, x2, y2, color = '#ef4444') {
    this.lasers.push({ x1, y1, x2, y2, color, life: 0.14, maxLife: 0.14 });
  }

  addEnergyRing(x, y, color = '#38bdf8', maxR = 26) {
    if (this.rings.length > 24) this.rings.shift();
    this.rings.push({ x, y, r: 4, maxR, color, life: 0.20, maxLife: 0.20 });
  }

  addZeusBolt(x1, y1, x2, y2) {
    const segments = [];
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const bx = x1 + (x2 - x1) * t;
      const by = y1 + (y2 - y1) * t;
      const jitter = i === 0 || i === steps ? 0 : (Math.random() - 0.5) * 14;
      segments.push({ x: bx + jitter, y: by + jitter });
    }
    this.zeusBolts.push({ segments, targetX: x2, targetY: y2, life: 0.20, maxLife: 0.20 });
  }

  /**
   * 3 kare sönen yönlü kılıç / tırpan / buz kesik yayı (slash trail)
   */
  addSlash(x, y, dir, aimAngle = 0, coreColor = '#ffffff', midColor = '#bae6fd', outerColor = '#38bdf8') {
    if (this.slashes.length > 16) this.slashes.shift();
    this.slashes.push({
      x,
      y,
      dir,
      aimAngle,
      coreColor,
      midColor,
      outerColor,
      life: 0.21,
      maxLife: 0.21,
    });
  }

  addLightning(targetX, targetY) {
    const segments = [];
    let cx = targetX + (Math.random() - 0.5) * 40;
    const startY = Math.max(0, targetY - 360);
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ny = startY + (targetY - startY) * t;
      const nx = i === steps ? targetX : cx + (Math.random() - 0.5) * 34;
      segments.push({ x: nx, y: ny });
      cx = nx;
    }
    this.lightnings.push({ segments, targetX, targetY, life: 0.45, maxLife: 0.45 });
  }



  addEnergyOrb(x1, y1, x2, y2, outerColor = '#7c3aed', coreColor = '#e9d5ff') {
    if (this.orbs.length > 16) this.orbs.shift();
    this.orbs.push({ x1, y1, x2, y2, outerColor, coreColor, life: 0.24, maxLife: 0.24 });
  }

  addDragonBreath(x1, y1, x2, y2, colors = ['#dc2626', '#f97316', '#fde047', '#ffffff'], width = 14) {
    if (this.dragonBreaths.length > 14) this.dragonBreaths.shift();
    this.dragonBreaths.push({ x1, y1, x2, y2, colors, width, life: 0.26, maxLife: 0.26 });
  }

  addLevelPillar(x, bottomY) {
    this.pillars.push({ x, bottomY, life: 1.6, maxLife: 1.6 });
  }

  update(dt) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      if ((p.age += dt) < PICKUP_SEC) continue;
      this.pickups.splice(i, 1);
      p.onArrive?.();
    }
    for (let i = this.trades.length - 1; i >= 0; i--) {
      if ((this.trades[i].age += dt) >= 0.85) this.trades.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      this.lasers[i].life -= dt;
      if (this.lasers[i].life <= 0) this.lasers.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const p = 1 - Math.max(0, r.life / r.maxLife);
      r.r = 4 + p * (r.maxR - 4);
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.zeusBolts.length - 1; i >= 0; i--) {
      this.zeusBolts[i].life -= dt;
      if (this.zeusBolts[i].life <= 0) this.zeusBolts.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      this.lightnings[i].life -= dt;
      if (this.lightnings[i].life <= 0) this.lightnings.splice(i, 1);
    }
    for (let i = this.pillars.length - 1; i >= 0; i--) {
      this.pillars[i].life -= dt;
      if (this.pillars[i].life <= 0) this.pillars.splice(i, 1);
    }
    for (let i = this.dragonBreaths.length - 1; i >= 0; i--) {
      this.dragonBreaths[i].life -= dt;
      if (this.dragonBreaths[i].life <= 0) this.dragonBreaths.splice(i, 1);
    }
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      this.orbs[i].life -= dt;
      if (this.orbs[i].life <= 0) this.orbs.splice(i, 1);
    }
  }

  render(ctx, minX = -Infinity, maxX = Infinity, minY = -Infinity, maxY = Infinity) {
    for (const p of this.pillars) {
      if (p.x < minX - 40 || p.x > maxX + 40) continue;
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.fillStyle = `rgba(250, 204, 21, ${(a * 0.32).toFixed(2)})`;
      ctx.fillRect(Math.round(p.x - 18), Math.round(p.bottomY - 260), 36, 260);
      ctx.fillStyle = `rgba(254, 249, 195, ${(a * 0.55).toFixed(2)})`;
      ctx.fillRect(Math.round(p.x - 8), Math.round(p.bottomY - 260), 16, 260);
      ctx.restore();
    }

    for (const r of this.rings) {
      if (r.x < minX - 32 || r.x > maxX + 32 || r.y < minY - 32 || r.y > maxY + 32) continue;
      const a = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(2, r.r - 2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3 kare sönen katmanlı kesik yayı (Katana / Flame Scythe / Ice Blade)
    for (const sl of this.slashes) {
      if (sl.x < minX - 48 || sl.x > maxX + 48 || sl.y < minY - 48 || sl.y > maxY + 48) continue;
      const progress = 1 - Math.max(0, sl.life / sl.maxLife);
      const frame = Math.min(2, Math.floor(progress * 3)); // 0, 1, 2
      const alpha = frame === 0 ? 0.95 : frame === 1 ? 0.65 : 0.32;
      const startAng = -Math.PI * 0.52 + frame * 0.14;
      const endAng = Math.PI * 0.44 + frame * 0.08;
      const rad = 20 + frame * 2;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(Math.round(sl.x), Math.round(sl.y));
      ctx.scale(sl.dir, 1);
      ctx.rotate(sl.aimAngle * 0.65);

      // Dış renk izi
      ctx.strokeStyle = sl.outerColor;
      ctx.lineWidth = 7 - frame * 1.5;
      ctx.beginPath();
      ctx.arc(-4, 0, rad, startAng, endAng);
      ctx.stroke();

      // Orta parlak iz
      ctx.strokeStyle = sl.midColor;
      ctx.lineWidth = 4 - frame;
      ctx.beginPath();
      ctx.arc(-3, 0, rad, startAng + 0.08, endAng - 0.05);
      ctx.stroke();

      // İç beyaz keskin bıçak hattı
      if (frame < 2) {
        ctx.strokeStyle = sl.coreColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-2, 0, rad + 1, startAng + 0.14, endAng - 0.1);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const zb of this.zeusBolts) {
      const a = Math.max(0, zb.life / zb.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      zb.segments.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      zb.segments.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(zb.targetX, zb.targetY, 7 * a + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }


    // Growtopia Ejderha Nefesi (Katmanlı piksel alev/buz/zümrüt/altın/gölge konisi)
    for (const db of this.dragonBreaths) {
      const a = Math.max(0, db.life / db.maxLife);
      const dx = db.x2 - db.x1;
      const dy = db.y2 - db.y1;
      const dist = Math.max(12, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      const cols = db.colors;

      ctx.save();
      ctx.globalAlpha = Math.min(1, a * 1.25);
      ctx.translate(db.x1, db.y1);
      ctx.rotate(ang);

      // 3 katmanlı genişleyen piksel ateş konisi
      const layers = [
        { col: cols[0], wScale: 1.0, lenScale: 1.0 },
        { col: cols[1] || cols[0], wScale: 0.68, lenScale: 0.92 },
        { col: cols[2] || '#ffffff', wScale: 0.36, lenScale: 0.78 },
      ];
      for (const l of layers) {
        ctx.fillStyle = l.col;
        const steps = 6;
        for (let s = 0; s < steps; s++) {
          const t = (s + 0.5) / steps;
          const segX = t * dist * l.lenScale;
          const segW = Math.max(3, Math.round((3 + t * db.width) * l.wScale));
          const segLen = Math.ceil((dist * l.lenScale) / steps) + 2;
          const jitter = Math.round(Math.sin(s * 2.7 + db.life * 45) * (1.8 * t));
          ctx.fillRect(Math.round(segX - segLen / 2), Math.round(-segW / 2 + jitter), segLen, segW);
        }
      }
      // Hedef noktada parlak patlama çekirdeği
      ctx.fillStyle = cols[3] || '#ffffff';
      const coreR = Math.max(4, Math.round(db.width * 0.55 * a));
      ctx.fillRect(Math.round(dist - coreR / 2), Math.round(-coreR / 2), coreR, coreR);
      ctx.restore();
    }


    // Void Rift Staff mor enerji küresi projeksiyonu
    for (const o of this.orbs) {
      const p = 1 - Math.max(0, o.life / o.maxLife);
      const cx = o.x1 + (o.x2 - o.x1) * p;
      const cy = o.y1 + (o.y2 - o.y1) * p;
      const r = 5 + Math.sin(p * Math.PI) * 3;
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, 1 - p * 0.4);
      ctx.strokeStyle = o.outerColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(o.x1 + (o.x2 - o.x1) * Math.max(0, p - 0.25), o.y1 + (o.y2 - o.y1) * Math.max(0, p - 0.25));
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.fillStyle = o.outerColor;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = o.coreColor;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const l of this.lasers) {
      const a = Math.max(0, l.life / l.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
      ctx.restore();
    }

    for (const bolt of this.lightnings) {
      const a = Math.max(0, bolt.life / bolt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
      ctx.beginPath();
      ctx.arc(bolt.targetX, bolt.targetY, 24 * a + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      bolt.segments.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      bolt.segments.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.pickups) {
      const t = Math.max(0, p.age) / PICKUP_SEC;
      const x = Math.round(p.x + (p.to.x + p.to.w / 2 - p.x) * t);
      const y = Math.round(p.y + (p.to.y + p.to.h / 2 - p.y) * t);
      const r = Math.max(1, Math.round((p.size / 2) * (1 - 0.75 * t)));
      ctx.drawImage(p.icon, x - r, y - r, 2 * r, 2 * r);
    }

    for (const f of this.trades) {
      if (f.age <= 0) continue;
      const t = f.age / 0.85;
      const dx = f.to.x + f.to.w / 2 - f.x;
      const dy = f.to.y + f.to.h / 2 - f.y;
      const arc = 4 * t * (1 - t);
      const bend = Math.max(0, 26 - Math.abs(dx) / 2) * (f.incoming ? -1 : 1);
      const x = Math.round(f.x + t * dx + arc * bend);
      const y = Math.round(f.y + t * dy - arc * (f.incoming ? 62 : 34));
      const r = Math.ceil(9 * Math.min(1, t * 7, (1 - t) * 7));
      ctx.drawImage(f.icon, x - r, y - r, 2 * r, 2 * r);
    }

    for (const t of this.texts) {
      if (t.x < minX - 48 || t.x > maxX + 48 || t.y < minY - 32 || t.y > maxY + 32) continue;
      const a = Math.max(0, Math.min(1, t.life / (t.maxLife * 0.7)));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `${t.size + 2}px "Monocraft", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(t.text, Math.round(t.x) + 1, Math.round(t.y) + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.restore();
    }
  }
}

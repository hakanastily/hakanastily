import { TILE_SIZE } from '../core/Constants.js';

const MAX_PARTICLES = 180;
const SEED_TIME = 0.32;
const LETTERS = [...'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ?!'];

export class ParticleSystem {
  constructor() {
    // Sabit bellek havuzu (Object Pool) — her karede GC stresi üretmez
    this.pool = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      kind: 'square',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      swayPhase: 0,
      char: '',
      size: 3,
      color: '#ffffff',
      life: 0,
      maxLife: 1,
      gravity: 0,
    }));
    this.activeCount = 0;
    this._cursor = 0;
    this.seedFlights = new Map();
  }

  clear() {
    this.seedFlights.clear();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.pool[i].active = false;
    }
    this.activeCount = 0;
  }

  _acquire() {
    // Boş slot bul, yoksa en eski slotun üstüne yaz (hard cap: 180)
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const idx = (this._cursor + i) % MAX_PARTICLES;
      if (!this.pool[idx].active) {
        this._cursor = (idx + 1) % MAX_PARTICLES;
        this.pool[idx].active = true;
        this.activeCount++;
        return this.pool[idx];
      }
    }
    const recycled = this.pool[this._cursor];
    this._cursor = (this._cursor + 1) % MAX_PARTICLES;
    recycled.active = true;
    return recycled;
  }

  _emit(kind, x, y, vx, vy, size, color, life, maxLife, gravity, swayPhase = 0) {
    const p = this._acquire();
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.color = color;
    p.life = life;
    p.maxLife = maxLife;
    p.gravity = gravity;
    p.swayPhase = swayPhase;
  }

  spawnBlockDebris(worldX, worldY, colorOrPalette, count = 8) {
    const palette = Array.isArray(colorOrPalette) ? colorOrPalette : [colorOrPalette];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 145;
      const life = 0.35 + Math.random() * 0.30;
      this._emit(
        'square',
        worldX + (Math.random() - 0.5) * 16,
        worldY + (Math.random() - 0.5) * 16,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 85,
        3 + Math.floor(Math.random() * 3),
        palette[i % palette.length],
        life,
        0.65,
        690
      );
    }
  }

  spawnFeathers(worldX, worldY, count = 4) {
    const colors = ['#ffffff', '#f8fafc', '#e0f2fe', '#bae6fd'];
    for (let i = 0; i < count; i++) {
      const life = 0.9 + Math.random() * 0.55;
      this._emit(
        'feather',
        worldX + (Math.random() - 0.5) * 20,
        worldY + (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 48,
        -25 - Math.random() * 25,
        4,
        colors[i % colors.length],
        life,
        1.45,
        48,
        Math.random() * Math.PI * 2
      );
    }
  }

  spawnDevilEmbers(worldX, worldY, count = 5) {
    const colors = ['#dc2626', '#991b1b', '#f97316', '#450a0a'];
    for (let i = 0; i < count; i++) {
      const life = 0.45 + Math.random() * 0.3;
      this._emit(
        'square',
        worldX + (Math.random() - 0.5) * 18,
        worldY + (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 70,
        -20 + Math.random() * 50,
        3,
        colors[i % colors.length],
        life,
        0.75,
        110
      );
    }
  }

  spawnJetpackExhaust(worldX, worldY) {
    const flameColors = ['#ffffff', '#fde047', '#f97316', '#ef4444'];
    for (let i = 0; i < 3; i++) {
      this._emit(
        'square',
        worldX + (i === 0 ? -5 : 5) + (Math.random() - 0.5) * 3,
        worldY,
        (Math.random() - 0.5) * 32,
        90 + Math.random() * 75,
        3,
        flameColors[Math.floor(Math.random() * flameColors.length)],
        0.16 + Math.random() * 0.1,
        0.26,
        60
      );
    }
    this._emit(
      'square',
      worldX + (Math.random() - 0.5) * 10,
      worldY + 4,
      (Math.random() - 0.5) * 24,
      35 + Math.random() * 25,
      4,
      'rgba(241, 245, 249, 0.8)',
      0.35 + Math.random() * 0.2,
      0.55,
      -25
    );
  }

  /** Hasar veren vuruşta dışa dağılan beyaz bulutlar. Blok kırılınca bulut çıkmaz, yalnız parçaları saçılır. */
  spawnPunchPuffs(x, y) {
    const turn = Math.random() * Math.PI * 2;
    for (let i = 0; i < 8; i++) {
      const a = turn + (i * Math.PI) / 4;
      const v = i % 2 ? 62 : 82;
      this._emit('puff', x + Math.cos(a) * 4, y + Math.sin(a) * 4, Math.cos(a) * v, Math.sin(a) * v - 12, i % 2 ? 15 : 12, '#ffffff', 0.3, 0.3, 0);
    }
  }

  /** Sohbete yazarken kafanın üstünden fışkıran harf. Rastgeledir, yazılanı ele vermez. */
  spawnTypeLetter(ch) {
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const life = 0.7 + Math.random() * 0.25;
    this._emit('letter', ch.x + ch.w / 2 + (Math.random() - 0.5) * 8, ch.y + ch.h - 50,
      (Math.random() - 0.5) * 96, -105 - Math.random() * 45, 9 + Math.floor(Math.random() * 3), '#ffffff', life, life, 290);
    this.pool[(this._cursor + MAX_PARTICLES - 1) % MAX_PARTICLES].char = pick(LETTERS);
  }

  spawnPlacePuffs(x, y) {
    const turn = Math.random() * Math.PI;
    for (let i = 0; i < 8; i++) {
      const a = turn + i * Math.PI / 4;
      const dx = Math.cos(a), dy = Math.sin(a);
      const speed = i % 2 ? 62 : 92;
      const life = i % 2 ? 0.32 : 0.24;
      this._emit('puff', x + dx * 5, y + dy * 5, dx * speed, dy * speed - 10, i % 2 ? 18 : 14, '#fff', life, life, 0);
    }
    for (const side of [-1, 1]) this._emit('square', x, y, side * 86, -95, 3, '#806148', 0.28, 0.28, 540);
  }

  spawnPunchSparks(worldX, worldY, unbreakable = false) {
    const color = unbreakable ? '#94a3b8' : '#fef08a';
    const count = unbreakable ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 110;
      this._emit(
        'square',
        worldX,
        worldY,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 35,
        2 + Math.floor(Math.random() * 2),
        color,
        0.16 + Math.random() * 0.12,
        0.28,
        300
      );
    }
  }


  spawnColoredSparks(worldX, worldY, colors, count = 10) {
    const pal = Array.isArray(colors) && colors.length ? colors : ['#f97316', '#fde047'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 140;
      this._emit(
        'square',
        worldX + (Math.random() - 0.5) * 12,
        worldY + (Math.random() - 0.5) * 12,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 60,
        3 + Math.floor(Math.random() * 2),
        pal[i % pal.length],
        0.30 + Math.random() * 0.24,
        0.54,
        110
      );
    }
  }

  spawnFlameSparks(worldX, worldY, count = 8) {
    const colors = ['#f97316', '#fde047', '#ef4444', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 130;
      this._emit(
        'square',
        worldX + (Math.random() - 0.5) * 10,
        worldY + (Math.random() - 0.5) * 10,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 65,
        3 + Math.floor(Math.random() * 2),
        colors[i % colors.length],
        0.28 + Math.random() * 0.22,
        0.5,
        120
      );
    }
  }

  spawnSpliceSparkles(worldX, worldY) {
    const colors = ['#fde047', '#38bdf8', '#4ade80', '#f472b6', '#ffffff'];
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.2;
      const speed = 60 + Math.random() * 110;
      this._emit(
        'square',
        worldX,
        worldY,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 45,
        3 + Math.floor(Math.random() * 2),
        colors[i % colors.length],
        0.45 + Math.random() * 0.35,
        0.8,
        160
      );
    }
  }

  spawnDiamondBurst(worldX, worldY, color = '#38bdf8') {
    const colors = [color, '#e0f2fe', '#ffffff', '#fde047'];
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20;
      const speed = 75 + Math.random() * 120;
      this._emit(
        'square',
        worldX,
        worldY,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 40,
        3 + Math.floor(Math.random() * 3),
        colors[i % colors.length],
        0.55 + Math.random() * 0.35,
        0.9,
        140
      );
    }
  }

  spawnGemSpark(worldX, worldY, color = '#fde047') {
    for (let i = 0; i < 6; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 80;
      this._emit(
        'square',
        worldX,
        worldY,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 40,
        2 + Math.floor(Math.random() * 2),
        color,
        0.25 + Math.random() * 0.2,
        0.45,
        120
      );
    }
  }

  spawnBurn(worldX, worldY) {
    const colors = ['#ff5e1a', '#fde047', '#dc2626', '#475569'];
    for (let i = 0; i < 14; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 130;
      this._emit(
        'square',
        worldX,
        worldY,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 90,
        3 + Math.floor(Math.random() * 3),
        colors[i % colors.length],
        0.35 + Math.random() * 0.3,
        0.65,
        220
      );
    }
  }

  spawnBubbles(worldX, worldY, count = 2) {
    for (let i = 0; i < count; i++) {
      this._emit(
        'bubble',
        worldX + (Math.random() - 0.5) * 14,
        worldY + (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 18,
        -28 - Math.random() * 24,
        3 + Math.floor(Math.random() * 2),
        '#e0f2fe',
        0.7 + Math.random() * 0.5,
        1.2,
        -20,
        Math.random() * Math.PI * 2
      );
    }
  }

  spawnDust(worldX, worldY, count = 5, color = 'rgba(235, 245, 255, 0.85)') {
    for (let i = 0; i < count; i++) {
      this._emit(
        'square',
        worldX + (Math.random() - 0.5) * 12,
        worldY - 2,
        (Math.random() - 0.5) * 65,
        -15 - Math.random() * 35,
        3,
        color,
        0.22 + Math.random() * 0.16,
        0.38,
        60
      );
    }
  }

  launchSeed(player, world, tx, ty, id, spliced) {
    const endX = (tx + 0.5) * TILE_SIZE;
    const cx = player.x + player.w / 2;
    this.seedFlights.set(world.getIndex(tx, ty), {
      id, spliced, age: 0, x: cx + (endX >= cx ? 10 : -10), y: player.y + player.h / 2,
      endX, endY: (ty + 1) * TILE_SIZE - 2,
    });
  }

  renderSeeds(ctx, atlas) {
    for (const f of this.seedFlights.values()) {
      const t = f.age / SEED_TIME;
      const arc = 4 * t * (1 - t);
      const x = Math.round(f.x + (f.endX - f.x) * t);
      const y = Math.round(f.y + (f.endY - f.y) * t - 24 * arc);
      const size = Math.round(20 - 12 * t ** 4);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sign(f.endX - f.x) * Math.floor(t * 8) * Math.PI / 4);
      ctx.drawImage(atlas.getIconCanvas(f.id), -Math.floor(size / 2), -size / 2, size, size);
      ctx.restore();
    }
  }

  update(dt) {
    for (const [idx, f] of this.seedFlights) {
      f.age += dt;
      if (f.age < SEED_TIME) continue;
      this.seedFlights.delete(idx);
      if (f.spliced) this.spawnSpliceSparkles(f.endX, f.endY - 12);
      else this.spawnDust(f.endX, f.endY, 5, '#86efac');
    }
    if (this.activeCount === 0) return;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.activeCount--;
        continue;
      }
      if (p.kind === 'feather') {
        p.swayPhase += dt * 7;
        p.vx = Math.sin(p.swayPhase) * 28;
        p.vy = Math.min(34, p.vy + p.gravity * dt);
      } else if (p.kind === 'bubble') {
        p.swayPhase += dt * 8;
        p.vx = Math.sin(p.swayPhase) * 16;
        p.vy = Math.max(-55, p.vy + p.gravity * dt);
      } else {
        p.vy += p.gravity * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  render(ctx, minX = -Infinity, maxX = Infinity, minY = -Infinity, maxY = Infinity) {
    if (this.activeCount === 0) return;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      // Strict Viewport Culling
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;

      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      const rx = Math.round(p.x);
      const ry = Math.round(p.y);
      if (p.kind === 'puff') {
        const s = Math.max(3, Math.round(p.size * (0.4 + 0.6 * alpha)));
        const h = Math.floor(s / 2);
        ctx.globalAlpha = Math.min(1, alpha * 1.8);
        ctx.fillStyle = '#d4d4d8';
        const cut = s >= 11 ? 3 : s >= 6 ? 2 : 1; // yuvarlak köşe
        ctx.fillRect(rx - h, ry - h + cut, s, s - 2 * cut);
        ctx.fillRect(rx - h + cut, ry - h, s - 2 * cut, s);
        if (cut > 1) ctx.fillRect(rx - h + 1, ry - h + 1, s - 2, s - 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx - h + cut, ry - h + 1, Math.max(1, s - 2 * cut), Math.max(1, s - 3));
        if (cut > 1) ctx.fillRect(rx - h + 1, ry - h + cut, s - 3, s - 2 * cut - 1);
      } else if (p.kind === 'feather') {
        ctx.fillStyle = '#334155';
        ctx.fillRect(rx - 3, ry - 1, 6, 3);
        ctx.fillStyle = p.color;
        ctx.fillRect(rx - 2, ry - 1, 4, 2);
      } else if (p.kind === 'letter') {
        ctx.globalAlpha = Math.min(1, alpha * 2.5); // sonuna kadar okunur, en sonda söner
        ctx.font = `${p.size}px "Monocraft Isim", monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#1b1d21';
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillText(p.char, rx + dx, ry + dy);
        ctx.fillStyle = p.color;
        ctx.fillText(p.char, rx, ry);
        ctx.textAlign = 'left';
      } else if (p.kind === 'bubble') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(rx - 2, ry - 2, 4, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx - 1, ry - 1, 2, 2);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }
}

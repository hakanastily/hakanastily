import { DEFAULT_WEATHER, TILE_SIZE } from '../core/Constants.js';
import {
  ART_PX, STRIP_W, STRIP_H, THEMES, FLYERS, GLYPH_COUNT, mixHex, hazed, noise,
  drawStrip, drawSky, drawOrb, drawCloud, drawOvercast, drawNebula, drawAurora, drawFlyer, drawGlyphs,
} from './WeatherArt.js';

/**
 * Yağmur, kar ve öteki taneler, uzaktan yakına. Bir katmandaki bütün taneler aynı hızda ve aynı yöne gider.
 * vx, vy: saniyede piksel. w, h: tanenin boyu. follow: kameraya uyma payı, 1 dünyayla birlikte kayar.
 * sway: sağa sola salınım. slant: damla düştüğü yöne yatık. shape: [x, y, en, boy] parçaları, yoksa w×h kare.
 * color: tek renk ya da tanelere sırayla dağıtılan liste.
 */
const FALL_SIZE = 480; // katmanın kendini tekrarladığı kare, ekran pikseli
const LEAF = [[3, 0, 6, 3], [0, 3, 6, 3]];
const LEAF_BIG = [[6, 0, 6, 3], [3, 3, 9, 3], [0, 6, 6, 3]];
const HEART = [[0, 0, 3, 3], [6, 0, 3, 3], [0, 3, 9, 3], [3, 6, 3, 3]];
const CLOVER = [[3, 0, 3, 3], [0, 3, 9, 3], [3, 6, 3, 3]];
const BUBBLE = [[3, 0, 6, 3], [0, 3, 3, 6], [9, 3, 3, 6], [3, 9, 6, 3]];
const AUTUMN = ['#d9652d', '#e5a035', '#bb4630', '#cf7d2a'];
const CONFETTI = ['#f43f5e', '#22d3ee', '#facc15', '#c58af5', '#4ade80'];
export const FALL = {
  rain: [
    { n: 34, vx: -90, vy: 540, w: 1, h: 8, follow: 0.4, slant: true, color: 'rgba(186, 230, 253, 0.30)' },
    { n: 26, vx: -115, vy: 690, w: 2, h: 12, follow: 0.7, slant: true, color: 'rgba(186, 230, 253, 0.42)' },
    { n: 16, vx: -140, vy: 840, w: 2, h: 18, follow: 1, slant: true, color: 'rgba(214, 240, 255, 0.55)' },
  ],
  snow: [
    { n: 34, vx: -6, vy: 26, w: 2, h: 2, sway: 4, follow: 0.4, color: 'rgba(255, 255, 255, 0.50)' },
    { n: 24, vx: -9, vy: 38, w: 3, h: 3, sway: 6, follow: 0.7, color: 'rgba(255, 255, 255, 0.72)' },
    { n: 14, vx: -12, vy: 52, w: 4, h: 4, sway: 8, follow: 1, color: 'rgba(255, 255, 255, 0.92)' },
  ],
  leaves: [
    { n: 13, vx: -22, vy: 30, shape: LEAF, sway: 12, follow: 0.5, color: AUTUMN },
    { n: 9, vx: -32, vy: 44, shape: LEAF_BIG, sway: 18, follow: 1, color: AUTUMN },
  ],
  hearts: [
    { n: 12, vx: 4, vy: -24, w: 3, h: 3, sway: 8, follow: 0.5, color: 'rgba(255, 255, 255, 0.75)' },
    { n: 8, vx: 6, vy: -36, shape: HEART, sway: 12, follow: 1, color: ['#e8567f', '#ff9db8', '#ffffff'] },
  ],
  clovers: [
    { n: 12, vx: -6, vy: 20, w: 3, h: 3, sway: 8, follow: 0.5, color: 'rgba(255, 226, 110, 0.85)' },
    { n: 7, vx: -10, vy: 30, shape: CLOVER, sway: 14, follow: 1, color: ['#3da657', '#7bd184'] },
  ],
  sparks: [
    { n: 16, vx: 3, vy: -14, w: 3, h: 3, sway: 10, follow: 0.5, color: 'rgba(200, 150, 255, 0.55)' },
    { n: 9, vx: 5, vy: -22, w: 3, h: 3, sway: 16, follow: 1, color: 'rgba(240, 214, 255, 0.9)' },
  ],
  bubbles: [
    { n: 16, vx: 0, vy: -34, w: 3, h: 3, sway: 5, follow: 0.5, color: 'rgba(206, 240, 252, 0.55)' },
    { n: 8, vx: 0, vy: -52, shape: BUBBLE, sway: 8, follow: 1, color: 'rgba(224, 248, 255, 0.7)' },
  ],
  embers: [
    { n: 18, vx: 10, vy: -34, w: 3, h: 3, sway: 8, follow: 0.5, color: ['#d9522a', '#f08a3a'] },
    { n: 9, vx: 16, vy: -58, w: 3, h: 6, sway: 12, follow: 1, color: ['#ffc04a', '#ff8a3c'] },
  ],
  confetti: [
    { n: 18, vx: -6, vy: 46, w: 3, h: 3, sway: 8, follow: 0.5, color: CONFETTI },
    { n: 13, vx: -10, vy: 70, w: 3, h: 6, sway: 14, follow: 1, color: CONFETTI },
  ],
  warp: [
    { n: 18, vx: -520, vy: 0, w: 24, h: 3, follow: 0.3, color: 'rgba(90, 176, 230, 0.45)' },
    { n: 13, vx: -900, vy: 0, w: 54, h: 3, follow: 0.5, color: 'rgba(140, 220, 250, 0.6)' },
    { n: 7, vx: -1500, vy: 0, w: 105, h: 3, follow: 0.7, color: 'rgba(232, 250, 255, 0.85)' },
  ],
};

/** Tanelerin katman içindeki yeri: üst üste yığılmasın diye altın oranla dağıtılır. */
export const fallSpots = (n, seed) => Array.from({ length: n }, (_, i) => ({
  x: ((i + 0.5) / n) * FALL_SIZE,
  y: (((i + 1) * 0.618034 + seed * 0.37 + ((i * i * 7 + seed) % 11) * 0.013) % 1) * FALL_SIZE,
  phase: (i * 2.4) % (Math.PI * 2),
}));

const wrap = (v, size) => ((v % size) + size) % size;

const HORIZON_DROP = 102; // manzara karaktere göre bu kadar aşağıda durur, ekran pikseli
const MAX_STARS = 80;
const CODE_STEP = 5 * ART_PX; // kod yağmurunda satır ve sütun aralığı

export class ParallaxBg {
  constructor() {
    this.time = 0;
    this.drift = { x: 0, y: 0 }; // kameranın gezdiği yol, ekran pikseli
    this.fallSpots = Object.fromEntries(Object.entries(FALL).map(([fx, layers]) => [fx, layers.map((l, i) => fallSpots(l.n, i))]));
    this.clouds = [
      { x: 120, y: 65, w: 120, h: 32, speed: 12, layer: 0.12 },
      { x: 460, y: 108, w: 155, h: 38, speed: 8, layer: 0.1 },
      { x: 860, y: 54, w: 102, h: 28, speed: 15, layer: 0.14 },
      { x: 1250, y: 122, w: 138, h: 34, speed: 10, layer: 0.11 },
      { x: 1620, y: 76, w: 126, h: 30, speed: 13, layer: 0.13 },
    ];
    // Yıldızların yeri ekranın oranıdır, geniş ekranda da her yere dağılır
    this.stars = Array.from({ length: MAX_STARS }, (_, i) => ({ x: noise(i), y: noise(i + 500) ** 1.3 * 0.72, big: i % 9 === 0, phase: i % 5 }));
  }

  update(dt) {
    this.time += dt;
  }

  render(ctx, camera, viewW, viewH, weather = DEFAULT_WEATHER) {
    const key = THEMES[weather] ? weather : DEFAULT_WEATHER;
    const th = THEMES[key];
    ctx.imageSmoothingEnabled = false;

    // 1. Gökyüzü
    const skyH = Math.ceil(viewH / ART_PX);
    if (this._sky?.key !== key || this._sky.h !== skyH) this._sky = { key, h: skyH, img: drawSky(th.sky, skyH) };
    this._tile(ctx, this._sky.img, 0, 0, viewW);

    // 2. Uzaktakiler
    if (th.nebula) this._drawNebula(ctx, camera, viewW, viewH, th.nebula);
    if (th.stars) this._drawStars(ctx, camera, viewW, viewH, th.stars);
    if (th.aurora) th.aurora.forEach((c, i) => this._tile(ctx, this._sprite(`aurora_${c}`, () => drawAurora(c)), i * 300 + this.time * (6 - i * 11) - camera.x * 0.03, 20 + i * 84, viewW));
    if (th.shooting) this._drawShootingStar(ctx, viewW, viewH);
    if (th.orb) this._drawOrb(ctx, camera, viewW, viewH, th.orb);
    if (th.code) this._drawCode(ctx, viewW, viewH, th.code);
    if (th.rays) this._drawRays(ctx, viewW, viewH, th.rays);

    // 3. Bulutlar
    if (th.overcast) {
      const [main, shadow] = th.overcast;
      this._tile(ctx, this._sprite(`over_${shadow}`, () => drawOvercast(shadow, mixHex(shadow, '#000000', 0.12), 3)), this.time * 5 - camera.x * 0.08, 0, viewW);
      this._tile(ctx, this._sprite(`over_${main}`, () => drawOvercast(main, shadow, 40)), this.time * 9 - camera.x * 0.12, -36, viewW);
    }
    if (th.clouds) {
      const wrapW = Math.max(viewW + 400, 1920);
      for (const c of this.clouds) {
        const img = this._sprite(`cloud_${c.w}_${key}`, () => drawCloud(c.w, c.h, ...th.clouds));
        const x = wrap(c.x + this.time * c.speed - camera.x * c.layer + 400, wrapW) - 400;
        ctx.drawImage(img, Math.round(x), Math.round(c.y - camera.y * 0.04), img.width * ART_PX, img.height * ART_PX);
      }
    }

    // 4. Tepeler, altta ekranın dibine kadar yaklaşan sıralar
    if (th.far) {
      this._drawHills(ctx, camera, viewW, viewH, 0.10, th.far, key);
      if (th.fly && !FLYERS[th.fly].front) this._drawFlyers(ctx, camera, viewW, viewH, th.fly);
      this._drawHills(ctx, camera, viewW, viewH, 0.22, th.mid, key);
      const horizon = this._drawHills(ctx, camera, viewW, viewH, 0.38, th.near, key, true);
      this._drawNearHills(ctx, camera, viewW, viewH, horizon, th, key);
      if (th.fly && FLYERS[th.fly].front) this._drawFlyers(ctx, camera, viewW, viewH, th.fly);
    }

    // 5. Sis ve taneler
    if (th.mist) this._drawMist(ctx, camera, viewW, viewH, th.mist);
    for (const fx of th.fx || []) this._renderFall(ctx, camera, viewW, viewH, fx);
  }

  /** Yağış ve uçuşan taneler. Oyuncuyla sürüklenmez; yakınlaştırma ve ışınlanma onları sıçratmaz. */
  _renderFall(ctx, camera, viewW, viewH, fx) {
    const { drift, time } = this;
    const dx = camera.renderX - (drift.camX ?? camera.renderX);
    const dy = camera.renderY - (drift.camY ?? camera.renderY);
    drift.camX = camera.renderX;
    drift.camY = camera.renderY;
    if (camera.zoom === drift.zoom && Math.hypot(dx, dy) < TILE_SIZE * 3) {
      drift.x += dx * camera.zoom;
      drift.y += dy * camera.zoom;
    }
    drift.zoom = camera.zoom;

    FALL[fx].forEach((l, i) => {
      const ox = l.vx * time - drift.x * l.follow;
      const oy = l.vy * time - drift.y * l.follow;
      const parts = l.shape || (l.slant
        ? [[l.w, 0, l.w, l.h / 2], [0, l.h / 2, l.w, l.h / 2]] // damlanın üst yarısı bir basamak sağda
        : [[0, 0, l.w, l.h]]);
      this.fallSpots[fx][i].forEach((s, n) => {
        ctx.fillStyle = Array.isArray(l.color) ? l.color[n % l.color.length] : l.color;
        const sway = l.sway ? Math.sin(time * 0.9 + s.phase) * l.sway : 0;
        const x0 = Math.round(wrap(s.x + ox + sway, FALL_SIZE)) - FALL_SIZE;
        const y0 = Math.round(wrap(s.y + oy, FALL_SIZE)) - FALL_SIZE;
        for (let y = y0; y < viewH; y += FALL_SIZE) {
          for (let x = x0; x < viewW; x += FALL_SIZE) {
            for (const [px, py, w, h] of parts) ctx.fillRect(x + px, y + py, w, h);
          }
        }
      });
    });
  }

  _drawStars(ctx, camera, viewW, viewH, colors) {
    this.stars.forEach((s, i) => {
      const x = Math.round(wrap(s.x * viewW - camera.x * 0.02, viewW));
      const y = Math.round(s.y * viewH);
      const blink = Math.floor(this.time * 1.4 + s.phase) % 5 === 0; // yumuşak değil, tek kare kısılma
      ctx.globalAlpha = blink ? 0.35 : s.big ? 1 : 0.75;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, ART_PX, ART_PX);
      if (s.big && !blink) {
        ctx.globalAlpha = 0.5;
        ctx.fillRect(x - 3, y, 9, 3);
        ctx.fillRect(x, y - 3, 3, 9);
      }
    });
    ctx.globalAlpha = 1;
  }

  _drawOrb(ctx, camera, viewW, viewH, { kind, x = 0.8, y = 0.17 }) {
    const img = this._sprite(`orb_${kind}`, () => drawOrb(kind));
    const w = img.width * ART_PX, h = img.height * ART_PX;
    let cx = viewW * x - camera.x * 0.03, cy = Math.max(48, viewH * y - camera.y * 0.02);
    if (kind === 'rainbow') {
      cx = viewW * 0.5 - camera.x * 0.05;
      cy = viewH * 0.5 - h * 0.3;
    } else if (kind === 'disco') {
      cx = viewW * x;
      cy = h / 2 - 6;
    }
    ctx.drawImage(img, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h);
  }

  _drawNebula(ctx, camera, viewW, viewH, colors) {
    colors.forEach((c, i) => {
      const img = this._sprite(`nebula_${c}`, () => drawNebula(c, i * 2 + 1));
      const k = ART_PX * 2;
      ctx.drawImage(img, Math.round(viewW * (i ? 0.45 : -0.12) - camera.x * 0.025), Math.round(viewH * (i ? 0.3 : 0.02)), img.width * k, img.height * k);
    });
  }

  _drawShootingStar(ctx, viewW, viewH) {
    const t = (this.time % 7) / 0.9;
    if (t > 1) return;
    for (let n = 0; n < 12; n++) {
      ctx.fillStyle = `rgba(255, 255, 255, ${((1 - n / 12) * (1 - t * 0.5)).toFixed(2)})`;
      ctx.fillRect(Math.round(viewW * (0.75 - t * 0.35)) + n * 6, Math.round(viewH * (0.08 + t * 0.2)) - n * 3, 6, 3);
    }
  }

  /** Su altındaki ışık huzmeleri; kenarları piksel basamaklıdır. */
  _drawRays(ctx, viewW, viewH, color) {
    ctx.fillStyle = color;
    for (let r = 0; r * 260 < viewW + 400; r++) {
      const x0 = r * 260 - 260 + Math.round(Math.sin(this.time * 0.4 + r) * 8) * ART_PX;
      const w = 54 + (r % 3) * 24;
      for (let y = 0; y < viewH * 0.8; y += 12) ctx.fillRect(x0 + y / 2, y, w + Math.floor(y / 48) * 6, 12);
    }
  }

  _drawMist(ctx, camera, viewW, viewH, color) {
    ctx.fillStyle = color;
    for (let b = 0; b < 9; b++) {
      const w = 420 + (b % 3) * 180;
      const span = viewW + w;
      const x = Math.round(wrap(b * 377 + this.time * (7 + (b % 4) * 4) - camera.x * 0.2, span)) - w;
      const y = Math.round(viewH * (0.34 + b * 0.07));
      ctx.fillRect(x, y, w, 12);
      ctx.fillRect(x + 48, y - 9, w - 132, 9);
      ctx.fillRect(x + 90, y + 12, w - 150, 6);
    }
  }

  /** Aşağı akan kod: her sütun kendi hızında, uç harf en parlak. */
  _drawCode(ctx, viewW, viewH, colors) {
    const img = this._sprite('code', () => drawGlyphs(colors));
    const rows = Math.ceil(viewH / CODE_STEP) + 1;
    const step = Math.floor(this.time * 12);
    for (let c = 0; c * CODE_STEP < viewW; c++) {
      for (const k of [0, 1]) { // her sütunda iki akıntı
        const len = 9 + Math.floor(noise(c + k * 77) * 14);
        const span = rows + len + 6;
        const head = (Math.floor(step * (0.45 + noise(c * 3 + k) * 0.6)) + Math.floor(noise(c * 7 + k * 31) * span)) % span;
        for (let n = 0; n < len; n++) {
          const row = head - n;
          if (row < 0 || row >= rows) continue;
          const g = Math.floor(noise(c * 13 + row * 7 + (n === 0 ? step : 0)) * GLYPH_COUNT);
          const shadeRow = n === 0 ? 0 : 1 + Math.floor((n / len) * (colors.length - 1));
          ctx.drawImage(img, g * 4, shadeRow * 5, 3, 4, c * CODE_STEP + 3, row * CODE_STEP, 9, 12);
        }
      }
    }
  }

  /** Yarasa, martı, hayalet, balık ve balonlar. */
  _drawFlyers(ctx, camera, viewW, viewH, kind) {
    const f = FLYERS[kind];
    ctx.globalAlpha = f.alpha || 1;
    for (let i = 0; i < f.n; i++) {
      const frame = Math.floor(this.time * f.fps + i * 0.7) % 2;
      const pal = i % f.pal.length;
      const img = this._sprite(`fly_${kind}_${pal}_${frame}`, () => drawFlyer(kind, pal, frame));
      const span = viewW + 120;
      const x = wrap((i + noise(i + 9) * 0.7) * (span / f.n) + this.time * f.v * (0.75 + noise(i) * 0.5) - camera.x * 0.15, span) - 60;
      const y = viewH * (f.top + noise(i + 40) * f.tall) + Math.sin(this.time * 1.3 + i * 2) * f.bob;
      ctx.drawImage(img, Math.round(x), Math.round(y), img.width * ART_PX, img.height * ART_PX);
    }
    ctx.globalAlpha = 1;
  }

  _sprite(key, build) {
    if (!this._cache) this._cache = new Map();
    if (!this._cache.has(key)) this._cache.set(key, build());
    return this._cache.get(key);
  }

  /** Görseli ekran boyunca yan yana dizer. */
  _tile(ctx, img, x, y, viewW) {
    const w = img.width * ART_PX;
    for (let sx = Math.round(wrap(x, w)) - w; sx < viewW; sx += w) ctx.drawImage(img, sx, y, w, img.height * ART_PX);
  }

  /**
   * Ufuk çizgisi yüzeye bağlıdır; tepeler zeminin arkasından görünür. Yerin altına inildikçe
   * kayma yavaşlayıp durur, manzara ekranda kalır. Döner: ufkun ekrandaki yüksekliği.
   */
  _drawHills(ctx, camera, viewW, viewH, parallax, row, key, big = false) {
    const zoom = camera.zoom || 1;
    let shift = (24 * TILE_SIZE - camera.y) * zoom * (0.35 + parallax * 1.4);
    if (shift < 0) {
      const limit = viewH * (0.01 + parallax * 0.07);
      shift = -limit * (1 - Math.exp(shift / limit));
    }
    const horizon = viewH / 2 + shift + HORIZON_DROP;
    this._drawHillRow(ctx, camera, viewW, viewH, parallax, row, row.color, key, big, horizon - STRIP_H * ART_PX + 36);
    return horizon;
  }

  /** Bir tepe sırası. y: şeridin üstü. */
  _drawHillRow(ctx, camera, viewW, viewH, parallax, row, color, key, big, y) {
    const strip = this._sprite(`hill_${key}_${row.shape}_${color}_${big}`, () => drawStrip(row, color, big));
    y = Math.round(y);
    const h = STRIP_H * ART_PX;
    const span = STRIP_W * ART_PX;
    for (let x = -Math.round(wrap(camera.x * parallax * (camera.zoom || 1), span)); x < viewW; x += span) {
      ctx.drawImage(strip, x, y, span, h);
    }
    if (y + h < viewH) {
      ctx.fillStyle = hazed(row, color);
      ctx.fillRect(0, y + h, viewW, viewH - y - h);
    }
  }

  /** Ufkun altını ekranın dibine kadar yaklaşan tepe sıralarıyla doldurur; zemin olmayan yer boş kalmaz. */
  _drawNearHills(ctx, camera, viewW, viewH, horizon, th, key) {
    const ROW = 183; // sıralar arası, ekran pikseli
    for (let n = 1; n <= 10; n++) {
      const top = horizon - 201 + n * ROW;
      if (top + 54 > viewH) break;
      const odd = n % 2 === 1;
      // deep verilen havada bütün alt sıralar yakın sıranın devamıdır (deniz ve gök yeniden başlamaz)
      const row = odd && !th.deep ? { ...th.near, shape: th.mid.shape } : th.near;
      const color = th.deep
        ? mixHex(th.near.color, th.deep, Math.min(0.9, 0.2 + n * 0.12))
        : mixHex(th.near.color, odd ? th.mid.color : '#0c1c30', odd ? 0.22 : 0.1);
      this._drawHillRow(ctx, camera, viewW, viewH, 0.38 + n * 0.05, row, color, key, true, top);
    }
  }
}

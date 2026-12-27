import { TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT, ITEM_ID, WEATHER } from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
import { createOffscreen } from './PixelMatrix.js';

/**
 * Dirty-Flag Cached 2D Tile Lightmap Motoru
 * - Her frame ışık hesaplamak yerine sadece world.lightDirty === true olduğunda
 *   (blok kırıldığında/koyulduğunda, hava durumu veya dünya değiştiğinde) 100×60 ışık haritasını
 *   tek seferde hesaplar ve 2 küçük offscreen canvas'a (gölge + renkli ışık halesi) yazar.
 * - Render aşamasında sadece kameranın görünür dilimi 2 adet drawImage ile 0.1ms'de basılır.
 */
export class LightingEngine {
  constructor() {
    this.enabled = true;
    this.w = WORLD_WIDTH;
    this.h = WORLD_HEIGHT;
    const total = this.w * this.h;

    this._light = new Float32Array(total);
    this._tintR = new Float32Array(total);
    this._tintG = new Float32Array(total);
    this._tintB = new Float32Array(total);

    // 1 piksel = 1 tile çözünürlüklü offscreen önbellek canvasları
    this._shadowCanvas = createOffscreen(this.w, this.h);
    this._shadowCtx = this._shadowCanvas.getContext('2d');
    this._shadowImg = this._shadowCtx.createImageData(this.w, this.h);

    this._tintCanvas = createOffscreen(this.w, this.h);
    this._tintCtx = this._tintCanvas.getContext('2d');
    this._tintImg = this._tintCtx.createImageData(this.w, this.h);

    this._lastWorldRef = null;
    this._lastWeather = null;
  }

  _recompute(world) {
    const w = world.width;
    const h = world.height;
    const total = w * h;

    this._light.fill(0);
    this._tintR.fill(0);
    this._tintG.fill(0);
    this._tintB.fill(0);

    const AMBIENT_MAP = {
      [WEATHER.SUNNY]: [1.0, 8, 12, 26],
      [WEATHER.BEACH]: [1.0, 8, 16, 28],
      [WEATHER.ST_PATRICK]: [0.96, 6, 22, 16],
      [WEATHER.VALENTINE]: [0.92, 28, 10, 22],
      [WEATHER.AUTUMN]: [0.90, 26, 14, 10],
      [WEATHER.SNOWY]: [0.86, 14, 22, 34],
      [WEATHER.RAINY]: [0.78, 12, 20, 32],
      [WEATHER.SUNSET]: [0.80, 32, 12, 16],
      [WEATHER.UNDERWATER]: [0.70, 4, 24, 38],
      [WEATHER.GHOST]: [0.60, 8, 28, 30],
      [WEATHER.HARVEST_MOON]: [0.62, 22, 12, 32],
      [WEATHER.CITY]: [0.58, 10, 12, 30],
      [WEATHER.VOLCANIC]: [0.64, 34, 8, 8],
      [WEATHER.SPOOKY]: [0.50, 22, 6, 36],
      [WEATHER.PARTY]: [0.54, 24, 6, 34],
      [WEATHER.MIDNIGHT_PURPLE]: [0.48, 18, 6, 34],
      [WEATHER.NIGHT]: [0.48, 6, 10, 30],
      [WEATHER.GALAXY]: [0.46, 10, 6, 28],
      [WEATHER.WARP]: [0.52, 4, 14, 30],
      [WEATHER.MATRIX]: [0.48, 2, 22, 8],
    };
    const [skyLevel, sr, sg, sb] = AMBIENT_MAP[world.sky] || [1.0, 8, 12, 26];

    const fg = world.fg;
    const bg = world.bg;
    const emissives = [];

    // 1. Sütun bazlı güneş ışığı yayılımı (yukarıdan aşağı)
    for (let tx = 0; tx < w; tx++) {
      let sun = skyLevel;
      for (let ty = 0; ty < h; ty++) {
        const idx = ty * w + tx;
        const fgId = fg[idx];
        const bgId = bg[idx];
        const item = fgId !== ITEM_ID.AIR ? getItem(fgId) : null;

        this._light[idx] = sun;
        if (item && !item.transparent) {
          sun = Math.max(0.14, sun - 0.15);
        } else if (bgId !== ITEM_ID.AIR) {
          sun = Math.max(0.22, sun - 0.06);
        }

        if (item && item.lightRadius > 0) {
          emissives.push({
            tx,
            ty,
            radius: item.lightRadius,
            color: item.lightColor || [255, 220, 150],
          });
        }
      }
    }

    // 2. İki geçişli yatay/dikey ışık difüzyonu (mağara girişleri yumuşak aydınlanır)
    for (let pass = 0; pass < 2; pass++) {
      for (let ty = 1; ty < h - 1; ty++) {
        const row = ty * w;
        for (let tx = 1; tx < w - 1; tx++) {
          const i = row + tx;
          const neighborMax = Math.max(
            this._light[i - 1],
            this._light[i + 1],
            this._light[i - w],
            this._light[i + w]
          );
          const fgId = fg[i];
          const decay = fgId !== ITEM_ID.AIR && !getItem(fgId).transparent ? 0.16 : 0.09;
          const cand = neighborMax - decay;
          if (cand > this._light[i]) this._light[i] = cand;
        }
      }
    }

    // 3. Işık kaynakları (Lava, Chandelier, Torch, Display Box, Vending, Neon, Magplant, Gaia, UT)
    for (let e = 0; e < emissives.length; e++) {
      const src = emissives[e];
      const r = src.radius;
      const rSq = r * r;
      const minX = Math.max(0, src.tx - r);
      const maxX = Math.min(w - 1, src.tx + r);
      const minY = Math.max(0, src.ty - r);
      const maxY = Math.min(h - 1, src.ty + r);
      const cr = src.color[0] / 255;
      const cg = src.color[1] / 255;
      const cb = src.color[2] / 255;

      for (let ty = minY; ty <= maxY; ty++) {
        const dy = ty - src.ty;
        const dySq = dy * dy;
        const row = ty * w;
        for (let tx = minX; tx <= maxX; tx++) {
          const dx = tx - src.tx;
          const distSq = dx * dx + dySq;
          if (distSq > rSq) continue;
          const strength = 1 - Math.sqrt(distSq) / (r + 0.5);
          const i = row + tx;
          if (strength > this._light[i]) {
            this._light[i] = Math.min(1, this._light[i] + strength * 0.85);
          }
          // Gündüz açık havada ışık halesi görünmez
          const openSky = fg[i] === ITEM_ID.AIR && bg[i] === ITEM_ID.AIR ? 1 - skyLevel : 1;
          const glow = strength * 0.24 * openSky;
          this._tintR[i] = Math.min(1, this._tintR[i] + cr * glow);
          this._tintG[i] = Math.min(1, this._tintG[i] + cg * glow);
          this._tintB[i] = Math.min(1, this._tintB[i] + cb * glow);
        }
      }
    }

    // 4. ImageData tamponlarına tek geçişte piksel olarak yaz
    const sData = this._shadowImg.data;
    const tData = this._tintImg.data;

    for (let i = 0; i < total; i++) {
      const p4 = i * 4;
      const hasTile = fg[i] !== ITEM_ID.AIR || bg[i] !== ITEM_ID.AIR;
      if (hasTile) {
        const darkAlpha = Math.max(0, Math.min(0.76, (1 - this._light[i]) * 0.86));
        sData[p4] = sr;
        sData[p4 + 1] = sg;
        sData[p4 + 2] = sb;
        sData[p4 + 3] = darkAlpha > 0.03 ? Math.round(darkAlpha * 255) : 0;
      } else {
        sData[p4 + 3] = 0;
      }

      const tr = this._tintR[i];
      const tg = this._tintG[i];
      const tb = this._tintB[i];
      const maxT = Math.max(tr, tg, tb);
      if (maxT > 0.035) {
        tData[p4] = Math.round((tr / maxT) * 255);
        tData[p4 + 1] = Math.round((tg / maxT) * 255);
        tData[p4 + 2] = Math.round((tb / maxT) * 255);
        tData[p4 + 3] = Math.round(Math.min(0.28, maxT) * 255);
      } else {
        tData[p4 + 3] = 0;
      }
    }

    this._shadowCtx.putImageData(this._shadowImg, 0, 0);
    this._tintCtx.putImageData(this._tintImg, 0, 0);

    world.lightDirty = false;
    this._lastWorldRef = world;
    this._lastWeather = world.sky;
  }

  render(ctx, world, startX, endX, startY, endY) {
    if (!this.enabled) return;

    if (
      world.lightDirty ||
      this._lastWorldRef !== world ||
      this._lastWeather !== world.sky
    ) {
      this._recompute(world);
    }

    const sw = endX - startX + 1;
    const sh = endY - startY + 1;
    if (sw <= 0 || sh <= 0) return;

    const dx = startX * TILE_SIZE;
    const dy = startY * TILE_SIZE;
    const dw = sw * TILE_SIZE;
    const dh = sh * TILE_SIZE;

    // Işık haritası 1 px = 1 kare; yumuşatarak büyütünce basamak kalmaz
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this._shadowCanvas, startX, startY, sw, sh, dx, dy, dw, dh);
    ctx.drawImage(this._tintCanvas, startX, startY, sw, sh, dx, dy, dw, dh);
    ctx.imageSmoothingEnabled = false;
  }
}

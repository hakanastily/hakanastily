import { TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT, ITEM_ID, WEATHER } from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
import { createOffscreen } from './PixelMatrix.js';

/** Dünya veya hava değiştiğinde renkli ışık halelerini kare başına bir piksel olarak önbelleğe alır. */
export class LightingEngine {
  constructor() {
    this.enabled = true;
    this.w = WORLD_WIDTH;
    this.h = WORLD_HEIGHT;
    const total = this.w * this.h;

    this._tintR = new Float32Array(total);
    this._tintG = new Float32Array(total);
    this._tintB = new Float32Array(total);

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

    this._tintR.fill(0);
    this._tintG.fill(0);
    this._tintB.fill(0);

    const AMBIENT_MAP = {
      [WEATHER.SUNNY]: 1.0,
      [WEATHER.BEACH]: 1.0,
      [WEATHER.ST_PATRICK]: 0.96,
      [WEATHER.VALENTINE]: 0.92,
      [WEATHER.AUTUMN]: 0.90,
      [WEATHER.SNOWY]: 0.86,
      [WEATHER.RAINY]: 0.78,
      [WEATHER.SUNSET]: 0.80,
      [WEATHER.UNDERWATER]: 0.70,
      [WEATHER.GHOST]: 0.60,
      [WEATHER.HARVEST_MOON]: 0.62,
      [WEATHER.CITY]: 0.58,
      [WEATHER.VOLCANIC]: 0.64,
      [WEATHER.SPOOKY]: 0.50,
      [WEATHER.PARTY]: 0.54,
      [WEATHER.MIDNIGHT_PURPLE]: 0.48,
      [WEATHER.NIGHT]: 0.48,
      [WEATHER.GALAXY]: 0.46,
      [WEATHER.WARP]: 0.52,
      [WEATHER.MATRIX]: 0.48,
    };
    const skyLevel = AMBIENT_MAP[world.sky] ?? 1;

    const fg = world.fg;
    const bg = world.bg;
    const emissives = [];

    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const fgId = fg[ty * w + tx];
        if (fgId === ITEM_ID.AIR) continue;
        const item = getItem(fgId);
        if (item.lightRadius > 0) {
          emissives.push({
            tx,
            ty,
            radius: item.lightRadius,
            color: item.lightColor || [255, 220, 150],
          });
        }
      }
    }

    // Işık kaynakları (Lava, Chandelier, Torch, Display Box, Vending, Neon, Magplant, Gaia, UT)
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
          // Gündüz açık havada ışık halesi görünmez
          const openSky = fg[i] === ITEM_ID.AIR && bg[i] === ITEM_ID.AIR ? 1 - skyLevel : 1;
          const glow = strength * 0.24 * openSky;
          this._tintR[i] = Math.min(1, this._tintR[i] + cr * glow);
          this._tintG[i] = Math.min(1, this._tintG[i] + cg * glow);
          this._tintB[i] = Math.min(1, this._tintB[i] + cb * glow);
        }
      }
    }

    const tData = this._tintImg.data;

    for (let i = 0; i < total; i++) {
      const p4 = i * 4;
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
    ctx.drawImage(this._tintCanvas, startX, startY, sw, sh, dx, dy, dw, dh);
    ctx.imageSmoothingEnabled = false;
  }
}

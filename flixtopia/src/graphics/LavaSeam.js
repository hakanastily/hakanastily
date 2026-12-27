import { ITEM_ID, TILE_SIZE } from '../core/Constants.js';
import { createOffscreen } from './PixelMatrix.js';
import { TERRAIN_PIXELS } from './TerrainPixels.js';

/**
 * LavaSeam.js — lav bloğunun kenar geçişi.
 * Taş ile toprak arasındaki geçiş SeamBlend.js'tedir.
 */
const N = 16;
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // üst, sağ, alt, sol
const DIAGS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const cache = new Map();

const hash = (a, b, c) => {
  let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 23, 668265263) ^ Math.imul(c + 5, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return (h ^ (h >>> 16)) >>> 0;
};

export function drawLavaSeam(ctx, world, id, tx, ty, px, py) {
  const lava = id === ITEM_ID.LAVA;
  if (!lava) return; // taşın lav kenarı SeamBlend.js'te, toprakla aynı derinlikte
  const is = (dx, dy, t) => world.getFG(tx + dx, ty + dy) === t;
  let sides = 0;
  if (lava) SIDES.forEach(([dx, dy], i) => { if (is(dx, dy, ITEM_ID.DIRT)) sides |= 1 << i; });
  let mix = 0; // taş ↔ lav sınırı
  SIDES.forEach(([dx, dy], i) => { if (is(dx, dy, lava ? ITEM_ID.ROCK : ITEM_ID.LAVA)) mix |= 1 << i; });
  let inner = 0; // lavın iç köşeleri
  if (lava) {
    DIAGS.forEach(([dx, dy], i) => {
      if (!is(dx, dy, id) && is(dx, 0, id) && is(0, dy, id)) inner |= 1 << i;
    });
  }
  if (!sides && !inner && !mix) return;

  const variant = (Math.imul(tx + 7, 73) ^ Math.imul(ty + 3, 151)) & 15;
  const key = `${id},${sides},${mix},${inner},${variant}`;
  let tile = cache.get(key);
  if (!tile) {
    tile = edgeTile(sides, mix, inner, variant, lava);
    cache.set(key, tile);
  }
  ctx.drawImage(tile, px, py);
}

function edgeTile(sides, mix, inner, variant, lava) {
  const c = createOffscreen(TILE_SIZE, TILE_SIZE);
  const ctx = c.getContext('2d');
  const s = TILE_SIZE / N;
  const dot = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * s, y * s, s, s);
  };
  const { pal, rows } = TERRAIN_PIXELS.dirt;
  const ox = (variant * 7) % 15;
  const oy = (variant * 5) % 7;
  const soil = (x, y) => pal[rows[oy + y][ox + (variant & 1 ? N - 1 - x : x)]];

  // Düz kenarları toprağa kaynaştır
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dist = [y, N - 1 - x, N - 1 - y, x];
      const near = Math.min(99, ...dist.filter((d, i) => sides & (1 << i)));
      // Kenar boyunca üç kademede toprağa karışır
      if (near < 3) dot(x, y, soil(x, y) + (lava ? ['66', '33', '1a'] : ['bf', '80', '40'])[near]);
      // Taş kenarında lav ışıması
      const other = Math.min(99, ...dist.filter((d, i) => mix & (1 << i)));
      const jag = (x * 7 + y * 3 + variant) % 5 === 0 ? 1 : 0;
      const step = Math.max(0, other - jag);
      // Koyu ton yalnızca kontur yaratıyordu: ışıma sadece taş tarafında, taşın konturunu da örter
      if (!lava && step < 4) dot(x, y, '#f4691a' + ['e6', '8c', '59', '2b'][step]);
    }
  }
  // Dış köşeleri toprakla yuvarla
  DIAGS.forEach(([dx, dy], i) => {
    const a = dy < 0 ? 0 : 2;
    const b = dx < 0 ? 3 : 1;
    const cx = dx < 0 ? 0 : N - 1;
    const cy = dy < 0 ? 0 : N - 1;
    const soft = lava ? sides : sides | mix;
    if (soft & (1 << a) && soft & (1 << b) && sides & ((1 << a) | (1 << b))) {
      // Yuvarlak köşe: dışı toprak, sınırı iki kademe yarı saydam
      const r = lava ? 4 : 6;
      for (let v = 0; v < r; v++) {
        for (let u = 0; u < r; u++) {
          const d = Math.hypot(r - u - 0.5, r - v - 0.5) - r;
          if (d <= -2) continue;
          const x = cx - u * dx;
          const y = cy - v * dy;
          dot(x, y, soil(x, y) + (d > 0 ? '' : d > -1 ? 'a6' : '4d'));
        }
      }
    }
    if (lava && inner & (1 << i)) dot(cx, cy, '#f4691a');
  });
  return c;
}

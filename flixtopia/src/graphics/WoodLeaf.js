import { ITEM_ID } from '../core/Constants.js';
import { compileMatrix, drawMatrixToCtx } from './PixelMatrix.js';
import {
  WOOD_PIXELS, WOOD_PALETTE, WOOD_BG_PALETTE,
  LEAF_PIXELS, LEAF_FILL_PIXELS, LEAF_PALETTE, LEAF_BG_PALETTE,
} from './WoodLeafPixels.js';

const LAST = 31;
const EDGE = 2;   // açık kenardaki tırtık ve koyu konturun kalınlığı
const CORNER = 4; // yuvarlak köşenin genişliği
const SHIFT = 13; // birleşen yanda köşe yerine kenarın düz kısmı bu kadar içeriden alınır

export const isLeaf = (id) => id === ITEM_ID.LEAF_BLOCK || id === ITEM_ID.LEAF_BACKGROUND;

/**
 * Yaprak dokusu; mask birleşen kenarlar (1 üst, 2 sağ, 4 alt, 8 sol).
 * Tek başına duran yaprak kullanıcının çizimidir. Birleşende açık kenarlar o çizimden,
 * içi düz ışıklı dokudan gelir. variant (0–7) iç dokuyu çevirir; tekrar göze çarpmaz.
 */
export function leafPixels(mask = 0, variant = 0) {
  if (!mask) return LEAF_PIXELS;
  const slide = (v, low, high) => ((low && v < CORNER) || (high && v > LAST - CORNER) ? (v + SHIFT) % 32 : v);
  return Array.from({ length: 32 }, (_, y) => Array.from({ length: 32 }, (_, x) => {
    const ex = slide(x, mask & 8, mask & 2);
    const ey = slide(y, mask & 1, mask & 4);
    const onEdge = (!(mask & 1) && y < EDGE) || (!(mask & 4) && y > LAST - EDGE)
      || (!(mask & 8) && x < EDGE) || (!(mask & 2) && x > LAST - EDGE);
    if (onEdge || LEAF_PIXELS[ey][ex] === '.') return LEAF_PIXELS[ey][ex];
    let u = variant & 1 ? LAST - x : x;
    let v = variant & 2 ? LAST - y : y;
    if (variant & 4) [u, v] = [v, u];
    return LEAF_FILL_PIXELS[v][u];
  }).join(''));
}

const tiles = new Map();

export function leafTile(id, mask = 0, variant = 0) {
  const key = (id * 16 + mask) * 8 + variant;
  if (!tiles.has(key)) {
    tiles.set(key, compileMatrix(leafPixels(mask, variant), id === ITEM_ID.LEAF_BACKGROUND ? LEAF_BG_PALETTE : LEAF_PALETTE));
  }
  return tiles.get(key);
}

const logs = new Map();
function logTile(id) {
  if (!logs.has(id)) logs.set(id, compileMatrix(WOOD_PIXELS, id === ITEM_ID.LOG_BACKGROUND ? WOOD_BG_PALETTE : WOOD_PALETTE));
  return logs.get(id);
}

/** Yaprağın bir kenarına komşu dokuyu serer; tırtıkların arasından gökyüzü değil o görünür. */
function underlay(ctx, tile, dx, dy, px, py) {
  const sx = dx > 0 ? 32 - CORNER : 0, sy = dy > 0 ? 32 - CORNER : 0;
  const w = dx ? CORNER : 32, h = dy ? CORNER : 32;
  ctx.drawImage(tile, sx, sy, w, h, px + sx, py + sy, w, h);
}

const variantAt = (tx, ty) => {
  const h = Math.imul(tx + 7, 374761393) ^ Math.imul(ty + 3, 668265263);
  return (Math.imul(h ^ (h >>> 13), 1274126177) >>> 16) & 7;
};

const SIDES = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]];

/** Arka plan yaprağı, yanındaki ön ve arka yapraklarla birleşir. Dünya dışı dolu sayılır. */
export function leafBgMask(world, tx, ty) {
  let mask = 0;
  for (const [dx, dy, bit] of SIDES) {
    const x = tx + dx, y = ty + dy;
    if (!world.inBounds(x, y) || world.getBG(x, y) === ITEM_ID.LEAF_BACKGROUND || world.getFG(x, y) === ITEM_ID.LEAF_BLOCK) mask |= bit;
  }
  return mask;
}

/** Yaprağın bu yanından görünmesi gereken komşu: 'log', 'logBg', 'leafBg' veya null. */
export function leafNeighbor(world, tx, ty, isFg) {
  if (!world.inBounds(tx, ty)) return null;
  const fgLog = world.getFG(tx, ty) === ITEM_ID.LOG_BLOCK;
  const bg = world.getBG(tx, ty);
  if (isFg && fgLog) return 'log';
  if (isFg && bg === ITEM_ID.LEAF_BACKGROUND) return 'leafBg';
  return fgLog || bg === ITEM_ID.LOG_BACKGROUND ? 'logBg' : null;
}

function drawUnder(ctx, world, tx, ty, px, py, isFg) {
  for (const [dx, dy] of SIDES) {
    const near = leafNeighbor(world, tx + dx, ty + dy, isFg);
    if (!near) continue;
    const tile = near === 'leafBg' ? leafTile(ITEM_ID.LEAF_BACKGROUND, 15, variantAt(tx, ty))
      : logTile(near === 'log' ? ITEM_ID.LOG_BLOCK : ITEM_ID.LOG_BACKGROUND);
    underlay(ctx, tile, dx, dy, px, py);
  }
}

export function drawLeafBg(ctx, world, tx, ty, px, py) {
  drawUnder(ctx, world, tx, ty, px, py, false);
  ctx.drawImage(leafTile(ITEM_ID.LEAF_BACKGROUND, leafBgMask(world, tx, ty), variantAt(tx, ty)), px, py);
}

export function drawLeafFg(ctx, world, tx, ty, px, py) {
  drawUnder(ctx, world, tx, ty, px, py, true);
  ctx.drawImage(leafTile(ITEM_ID.LEAF_BLOCK, world.getAutoTileMask(tx, ty), variantAt(tx, ty)), px, py);
}

export function drawLog(ctx, isBg) {
  drawMatrixToCtx(ctx, WOOD_PIXELS, isBg ? WOOD_BG_PALETTE : WOOD_PALETTE, 0, 0, 1);
}

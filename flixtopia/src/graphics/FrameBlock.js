import { ITEM_ID } from '../core/Constants.js';
import { FRAME_BLOCKS, tint } from '../data/ItemDatabase.js';
import { createOffscreen, compileMatrix } from './PixelMatrix.js';
import { BlobTiles } from './BlobTiles.js';

const LAST = 31;

/**
 * Kullanıcının verdiği iç içe çerçeveli blok (32×32), aynı renk komşularla birleşir.
 * o/O dış çizgi, h parlak kenar, f yüzey, s gölge, d iç oyuk, i iç kenar, c orta.
 * mask: birleşen kenarlar (1 üst, 2 sağ, 4 alt, 8 sol).
 * corners: iki yanı birleşen ama çaprazı boş köşeler (1 sol üst, 2 sağ üst, 4 sağ alt, 8 sol alt).
 */
export function framePixels(mask = 0, corners = 0) {
  return Array.from({ length: 32 }, (_, y) => Array.from({ length: 32 }, (_, x) => {
    const top = y, right = LAST - x, bottom = LAST - y, left = x;
    // Her açık kenar: [uzaklık, ışık alıyor mu]
    const edges = [];
    if (!(mask & 1)) edges.push([top, true]);
    if (!(mask & 2)) edges.push([right, false]);
    if (!(mask & 4)) edges.push([bottom, false]);
    if (!(mask & 8)) edges.push([left, true]);
    // İç köşede çerçeve, boş çaprazın çevresinden döner
    const inner = (v, vLit, h, hLit) => {
      const d = Math.max(v, h);
      if (v === d) edges.push([d, vLit, true]);
      if (h === d) edges.push([d, hLit, true]);
    };
    if (corners & 1) inner(top, true, left, true);
    if (corners & 2) inner(top, true, right, false);
    if (corners & 4) inner(bottom, false, right, false);
    if (corners & 8) inner(bottom, false, left, true);

    const ring = Math.min(99, ...edges.map(e => e[0]));
    if (ring > 6) return 'c';
    const near = edges.filter(e => e[0] === ring);
    const lit = near[0][1];
    const mixed = near.some(e => e[1] !== lit);
    const outerCorner = near.length > 1 && !near[0][2];
    if (ring === 0) return outerCorner ? '.' : lit ? 'o' : 'O';
    if (ring === 1) return mixed ? 'f' : lit ? 'h' : 's';
    if (ring === 4) return mixed || outerCorner ? 'f' : lit ? 'd' : 'h';
    if (ring === 5) return 'i';
    if (ring === 6) return mixed ? 'i' : lit ? 'h' : 's';
    return 'f';
  }).join(''));
}

/** Tek başına duran blok; simgelerde de kullanılır. */
export const FRAME_PIXELS = framePixels();

/** Bütün tonlar tek ana renkten türetilir. Beyazda görseldeki tonları verir. */
export function framePalette(base) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(base.slice(i, i + 2), 16));
  const lum = r * 0.3 + g * 0.59 + b * 0.11;
  // Siyahın tonları kullanıcının verdiği örnek görselden alındı.
  if (lum < 30) {
    return { o: '#000000', O: '#000000', d: '#010101', s: '#040404', f: base, i: '#0b0b0b', c: '#212121', h: '#363636' };
  }
  return {
    o: tint(base, 0, 0.65), O: tint(base, 0, 0.59), d: tint(base, 0, 0.61), s: tint(base, 0, 0.455),
    f: base, c: tint(base, 255, 0.1), i: tint(base, 255, 0.22),
    h: tint(base, 255, lum > 200 ? 1 : lum < 60 ? 0.32 : 0.55),
  };
}

export const RAINBOW = ['#e53935', '#f57c1f', '#f6c92b', '#43b649', '#22b8b0', '#2f7de1', '#4a4fd0', '#9b3fc8'];

export const OPAL = ['#f7b4dc', '#d9b8ff', '#a9c4ff', '#a5ecff', '#b2f5d2', '#f6f3b4', '#ffcfae', '#ffb3c6'];

/** draw(renk) ile çizilen 32×32 görselleri soldan sağa 4 piksellik renk şeritleriyle birleştirir. */
export function rainbowSprite(draw, colors = RAINBOW) {
  const out = createOffscreen(32, 32);
  const ctx = out.getContext('2d');
  colors.forEach((color, i) => ctx.drawImage(draw(color), i * 4, 0, 4, 32, i * 4, 0, 4, 32));
  return out;
}

const COLORS = new Map(FRAME_BLOCKS.map(([id, , , color]) => [id, color]));
const tiles = new Map();

export const isFrameBlock = (id) => COLORS.has(id);

export function frameTile(id, mask = 0, corners = 0) {
  const key = (id * 16 + mask) * 16 + corners;
  if (!tiles.has(key)) {
    const rows = framePixels(mask, corners);
    const draw = (color) => compileMatrix(rows, framePalette(color));
    tiles.set(key, id === ITEM_ID.FRAME_RAINBOW ? rainbowSprite(draw) : draw(COLORS.get(id)));
  }
  return tiles.get(key);
}

/** Dünyadaki komşulara göre birleşmiş blok. */
export function frameTileAt(world, id, tx, ty) {
  return frameTile(id, world.getAutoTileMask(tx, ty), BlobTiles.openCorners(world, id, tx, ty));
}

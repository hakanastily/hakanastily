import { ITEM_ID, TILE_SIZE } from '../core/Constants.js';
import { createOffscreen } from './PixelMatrix.js';
import { TERRAIN_PIXELS } from './TerrainPixels.js';
import { BlobTiles } from './BlobTiles.js';
import { drawLavaSeam } from './LavaSeam.js';

/**
 * SeamBlend.js — toprak ile taş arasındaki yumuşak geçiş.
 * Lav bloğunun kendi kenarı LavaSeam.js'tedir.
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

export function drawSeam(ctx, world, id, tx, ty, px, py) {
  if (id === ITEM_ID.ROCK) drawSoil(ctx, world, id, tx, ty, px, py);
  drawLavaSeam(ctx, world, id, tx, ty, px, py);
}

/** Taşın toprakla ve lavla buluştuğu kenarlar: taş hacmini korur, yalnız ince bir sınır yumuşar. */
function drawSoil(ctx, world, id, tx, ty, px, py) {
  let sides = 0;
  SIDES.forEach(([dx, dy], i) => { if (world.getFG(tx + dx, ty + dy) === ITEM_ID.DIRT) sides |= 1 << i; });
  let lava = 0; // lav kenarları da taşa toprakla aynı derinlikte girer
  SIDES.forEach(([dx, dy], i) => { if (world.getFG(tx + dx, ty + dy) === ITEM_ID.LAVA) lava |= 1 << i; });
  if (!sides && !lava) return;
  let open = 0; // taşın konturlu (birleşmeyen) kenarları: geçiş bunların üstünü boyamaz
  SIDES.forEach(([dx, dy], i) => { if (!world.joinsWith(id, tx + dx, ty + dy)) open |= 1 << i; });
  // Basamak: üstte ve yanda toprak, çaprazı boş → köşedeki küçük dolgu ikisini bağlar
  let step = 0; // 1 sağ, 2 sol
  let grass = 0;
  [1, -1].forEach((dx, i) => {
    const side = sides & (dx > 0 ? 2 : 8);
    if (side && sides & 1 && !world.joinsWith(id, tx + dx, ty - 1)) step |= 1 << i;
    // Üstü toprakla kapalı taşa çimen sarkmaz; çimen çıkıntının dibinde biter
    if (!(sides & 1) && BlobTiles.hasGrass(world, tx + dx, ty)) grass |= 1 << i;
  });
  let tufts = 0;
  if (step & 1 && BlobTiles.hasGrass(world, tx + 1, ty)) tufts |= 1;
  if (step & 2 && BlobTiles.hasGrass(world, tx - 1, ty)) tufts |= 2;

  const variant = (Math.imul(tx + 7, 73) ^ Math.imul(ty + 3, 151)) & 15;
  const strip = grass ? ((tx % 6) + 6) % 6 : 0; // çimen şeridi komşudan kesintisiz sürer
  const key = `${sides},${lava},${variant},${open},${step},${tufts},${grass},${strip}`;
  let tile = cache.get(key);
  if (!tile) {
    tile = edgeTile(sides, lava, variant, open, step, tufts, grass, strip);
    cache.set(key, tile);
  }
  ctx.drawImage(tile, px, py);
}

function edgeTile(dirt, lava, variant, open, step, tufts, grass, strip) {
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

  // Taşın üst pahı ve havaya bakan kenar konturu toprakla boyanmaz
  const kept = (x, y) =>
    Boolean((open & 1 && y < 3) || (open & 2 && x > N - 3) || (open & 4 && y > N - 3) || (open & 8 && x < 2));

  const sides = dirt | lava;
  const fill = (side, x, y) => (lava & (1 << side) ? '#f4691a' : soil(x, y));

  // Düz kenarlar iki piksellik yarı saydam komşu rengiyle yumuşar
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dist = [y, N - 1 - x, N - 1 - y, x];
      let side = -1; // en yakın yumuşayan kenar
      dist.forEach((d, i) => { if (sides & (1 << i) && (side < 0 || d < dist[side])) side = i; });
      if (side >= 0 && dist[side] < 2 && !kept(x, y)) dot(x, y, fill(side, x, y) + ['99', '40'][dist[side]]);
    }
  }
  // İki yumuşayan kenarın buluştuğu köşe: yuvarlak dolgu; basamakta biraz daha büyük
  DIAGS.forEach(([dx, dy], i) => {
    const a = dy < 0 ? 0 : 2;
    const b = dx < 0 ? 3 : 1;
    if (!(sides & (1 << a) && sides & (1 << b))) return;
    const big = dy < 0 && step & (dx > 0 ? 1 : 2);
    const r = big ? 5 : 3;
    for (let v = 0; v < N; v++) {
      for (let u = 0; u < N; u++) {
        const d = Math.hypot(u + 0.5, v + 0.5) - r;
        if (d > 1) continue;
        const x = dx < 0 ? u : N - 1 - u;
        const y = dy < 0 ? v : N - 1 - v;
        if (!kept(x, y)) dot(x, y, fill(b, x, y) + (d <= 0 ? (big ? '' : 'b3') : '59'));
      }
    }
  });
  // Basamağın iç köşesine, toprakta olduğu gibi, çimen püskülü kıvrılır
  const tuft = [['#243e14', '#243e14', '#affc46'], ['#affc46', '#86db2f'], ['#86db2f', '#3a7c1c'], ['#86db2f'], ['#3a7c1c']];
  for (const [bit, x, dx] of [[1, N - 1, -1], [2, 0, 1]]) {
    if (tufts & bit) tuft.forEach((row, y) => row.forEach((col, i) => dot(x + i * dx, y, col)));
  }
  // Üstü açık taşa çimen yumuşakça geçer
  const turf = TERRAIN_PIXELS.grassTop;
  ['', 'a6', '4d'].forEach((alpha, d) => {
    for (const [bit, x] of [[1, N - 1 - d], [2, d]]) {
      if (!(grass & bit)) continue;
      turf.rows.forEach((row, y) => {
        const col = turf.pal[row[strip * N + x]];
        if (col) dot(x, y, col + alpha);
      });
    }
  });
  return c;
}

import { TILE_SIZE } from '../core/Constants.js';
import { PixelCanvas } from './PixelMatrix.js';
import { BEDROCK_PIXELS } from './BedrockPixels.js';

/**
 * TerrainArt.js — dünyada doğal oluşan blokların 32×32 el işi piksel çizimleri.
 * Maske bitleri: 1 = üst, 2 = sağ, 4 = alt, 8 = sol komşu dolu.
 */
const S = TILE_SIZE;

function rngOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function edges(mask) {
  return { n: !(mask & 1), e: !(mask & 2), s: !(mask & 4), w: !(mask & 8) };
}

/** Açık kenarlarda köşeleri yuvarlar, konturu ve ışık/gölge şeridini basar. */
function finishEdges(pc, mask, { outline, hi, sh, round = 3 }) {
  const { n, e, s, w } = edges(mask);
  const cut = (cx, cy, sx, sy) => {
    for (let y = 0; y < round; y++) {
      for (let x = 0; x < round - y; x++) {
        if (x + y < round - 1) pc.set(cx + x * sx, cy + y * sy, null);
      }
    }
  };
  if (n && w) cut(0, 0, 1, 1);
  if (n && e) cut(S - 1, 0, -1, 1);
  if (s && w) cut(0, S - 1, 1, -1);
  if (s && e) cut(S - 1, S - 1, -1, -1);

  const solid = (x, y) => {
    if (x < 0) return !w;
    if (x >= S) return !e;
    if (y < 0) return !n;
    if (y >= S) return !s;
    return pc.get(x, y) !== null;
  };
  const line = [];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (pc.get(x, y) === null) continue;
      if (!solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1)) line.push([x, y]);
    }
  }
  const isLine = new Set(line.map(([x, y]) => y * S + x));
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (pc.get(x, y) === null || isLine.has(y * S + x)) continue;
      const on = (px, py) => px >= 0 && px < S && py >= 0 && py < S && isLine.has(py * S + px);
      if (on(x, y - 1) || on(x - 1, y) || on(x, y - 2)) pc.set(x, y, hi);
      else if (on(x, y + 1) || on(x + 1, y) || on(x, y + 2)) pc.set(x, y, sh);
    }
  }
  for (const [x, y] of line) pc.set(x, y, outline);
}

function blit(ctx, ox, pc) {
  ctx.drawImage(pc.toCanvas(1), ox, 0);
}

// ==================== LAV ====================
export function drawLava(ctx, ox, mask, frame = 0) {
  // 16×16 çapraz damarlı desen, 2 kat büyütülür; yan yana karolarda kesintisiz sürer
  const N = 16;
  const pc = new PixelCanvas(S, S);
  const { n, e, s, w } = edges(mask);
  const set = (x, y, c) => pc.rect(x * 2, y * 2, 2, 2, c);
  const wob = [0, 0, 1, 1, 1, 0, 0, -1, -1, -1, 0, 0, 1, 0, -1, 0];
  const bands = ['#ffd23a', '#ffa21f', '#fb7417', '#ee5314', '#d93a12', '#b92a12', '#a82312', '#b92a12', '#c93112', '#d93a12', '#e44613', '#ee5314', '#f56315', '#fb7417', '#fd8a1b', '#ffae26'];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) set(x, y, bands[(x + y + wob[(x - y + 32) % 16] + frame) % 16]);
  }
  for (const [x, y] of [[5, 2], [11, 12]]) set(x, y, '#6e140f');
  for (let i = 0; i < N; i++) {
    if (n) set(i, 1, '#ff9a20');
    if (w) set(1, i, '#ff9a20');
    if (s) set(i, N - 2, '#ee5314');
    if (e) set(N - 2, i, '#ee5314');
  }
  for (let i = 0; i < N; i++) {
    if (n) set(i, 0, '#f4691a');
    if (w) set(0, i, '#f4691a');
    if (s) set(i, N - 1, '#f4691a');
    if (e) set(N - 1, i, '#f4691a');
  }
  // Dış köşeler bir piksel kırık
  if (n && w) set(0, 0, null);
  if (n && e) set(N - 1, 0, null);
  if (s && w) set(0, N - 1, null);
  if (s && e) set(N - 1, N - 1, null);
  blit(ctx, ox, pc);
}

// ==================== TEMEL KAYA ====================
export function drawBedrock(ctx, ox, mask) {
  const pc = new PixelCanvas(S, S);
  const { pal, rows } = BEDROCK_PIXELS;
  rows.forEach((row, y) => Array.from(row).forEach((ch, x) => pc.set(x, y, pal[ch])));
  const { n, e, s, w } = edges(mask);
  // Açık kenarlar: üstte ve solda ışık, altta ve sağda gölge, en dışta 1 piksel kontur
  if (n) pc.rect(0, 1, S, 1, '#ad9cb8');
  if (w) pc.rect(1, 0, 1, S, '#ad9cb8');
  if (s) pc.rect(0, S - 2, S, 1, '#45384b');
  if (e) pc.rect(S - 2, 0, 1, S, '#6e607a');
  const line = '#2c1d32';
  if (n) pc.rect(0, 0, S, 1, line);
  if (w) pc.rect(0, 0, 1, S, line);
  if (s) pc.rect(0, S - 1, S, 1, line);
  if (e) pc.rect(S - 1, 0, 1, S, line);
  if (n && w) pc.set(0, 0, null);
  if (n && e) pc.set(S - 1, 0, null);
  if (s && w) pc.set(0, S - 1, null);
  if (s && e) pc.set(S - 1, S - 1, null);
  blit(ctx, ox, pc);
}

// ==================== ÇATLAKLAR ====================
export function drawCrack(stage) {
  const pc = new PixelCanvas(S, S);
  const paths = [
    [[16, 15, 12, 10], [16, 15, 21, 18], [16, 15, 15, 21]],
    [[12, 10, 12, 5], [12, 10, 6, 11], [21, 18, 26, 16], [15, 21, 18, 26]],
    [[6, 11, 2, 8], [12, 5, 16, 1], [26, 16, 30, 19], [18, 26, 15, 31], [21, 18, 24, 24], [15, 21, 9, 24]],
    [[24, 24, 29, 28], [9, 24, 3, 27], [16, 15, 22, 9], [22, 9, 28, 6], [22, 9, 21, 3], [9, 24, 10, 30]],
  ];
  for (let s = 0; s <= stage; s++) {
    for (const [a, b, c, d] of paths[s]) {
      pc.line(a + 1, b + 1, c + 1, d + 1, 'rgba(255, 236, 200, 0.35)', 1);
      pc.line(a, b, c, d, '#160d10', 1);
      if (s < stage) pc.line(a, b + 1, c, d + 1, '#160d10', 1);
    }
  }
  return pc.toCanvas(1);
}

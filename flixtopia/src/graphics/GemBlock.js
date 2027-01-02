import { ITEM_ID } from '../core/Constants.js';
import { compileMatrix } from './PixelMatrix.js';
import { BlobTiles } from './BlobTiles.js';

/**
 * Kullanıcının seçtiği beş mücevher bloğu (32×32), aynı türden komşularla birleşir.
 * Kaynak taslaklar: taslaklar/mucevher-secim.png, mucevher-05.mjs, mucevher-07.mjs.
 * mask: birleşen kenarlar (1 üst, 2 sağ, 4 alt, 8 sol).
 * corners: iki yanı birleşen ama çaprazı boş köşeler (1 sol üst, 2 sağ üst, 4 sağ alt, 8 sol alt).
 * Pikseller paletin sırasıdır: 0 en koyu, 7 en açık.
 */
const LAST = 31;

/**
 * Pikselin kenarlara göre yeri. t, r, b, l açık kenarlara uzaklık (birleşen kenarda 99),
 * u yatayda, v dikeyde, d her yönde en yakın kenar, lit ışık alan kenar.
 */
function place(x, y, mask, corners) {
  const dist = [y, LAST - x, LAST - y, x];
  const edge = dist.map((value, i) => (mask & (1 << i) ? 99 : value));
  // İç köşede kenar, boş çaprazın çevresinden döner
  for (let i = 0; i < 4; i++) {
    if (!(corners & (1 << i))) continue;
    const before = (i + 3) % 4;
    const side = dist[i] >= dist[before] ? i : before;
    edge[side] = Math.min(edge[side], Math.max(dist[i], dist[before]));
  }
  const [t, r, b, l] = edge;
  const u = Math.min(l, r);
  const v = Math.min(t, b);
  const d = Math.min(u, v);
  return { t, r, b, l, u, v, d, lit: d === t || d === l };
}

function emerald(X, Y, { t, r, b, l, d, lit }) {
  // Dört yüz köşelerde çapraz birleşir: üst en açık, sol, sağ, alt en koyu
  if (d < 4) {
    if (t === d) return 5;
    if (b === d) return d === 0 ? 0 : 1;
    if (l === d) return d === 0 ? 3 : 4;
    return d === 0 ? 1 : 2;
  }
  if (d === 4) return lit ? 1 : 4;
  if (t < 7 || l < 7) return l + t < 18 ? 7 : 5;
  if (b < 7 || r < 7) return 2;
  const s = (X + Y) % 48;
  return s < 22 ? 4 : s < 27 ? 3 : s < 38 ? 2 : 3;
}

function amethyst(X, Y, { t, l, d, lit }) {
  if (d === 0) return lit ? 3 : 0;
  if (d < 4) return t === d ? 6 : l === d ? 4 : 1;
  if (d === 4) return lit ? 2 : 3;
  const s = (Y + Math.floor(X / 3)) % 32;
  if (s < 8) return 3;
  if (s < 11) return 4;
  if (s < 13) return 6;
  if (s < 17) return 5;
  if (s < 20) return 4;
  if (s < 24) return 2;
  return (X + Y) % 48 < 21 ? 3 : 2;
}

function diamond(X, Y, { t, l, d, lit }) {
  const glint = l + t;
  // Sol üst köşedeki yıldız parıltısı
  if ((l === 5 && t < 11) || (t === 5 && l < 11) || (glint < 13 && glint > 7 && Math.abs(l - t) < 4)) return 7;
  if (d === 0) return lit ? 2 : 0;
  if (d < 3) return t === d ? 6 : l === d ? 3 : 1;
  if (d < 5) return lit ? 4 : 2;
  const s = (X + Y * 2) % 72;
  return s < 18 ? 3 : s < 23 ? 6 : s < 27 ? 4 : s < 48 ? 2 : s < 53 ? 3 : 2;
}

function gold(X, Y, { t, r, b, l, u, d, lit }) {
  const s = (X + Y * 2) % 96;
  if (d === 0) return lit ? 2 : 0;
  if (t <= 3 && u >= t) return t === 1 ? 6 : s < 24 ? 5 : 4;
  if (b <= 5 && u >= b) return b === 1 ? 1 : 2;
  if (u < 3) return l < r ? 5 : 2;
  if (t === 4) return 5;
  if (b < 10) return 3;
  return s < 24 ? 4 : s < 30 ? 5 : s < 33 ? 6 : s < 46 ? 4 : s < 68 ? 3 : 4;
}

/** İç içe kesim: dış yüz, koyu halka, iç yüz, parlak çerçeve ve orta. */
function ruby(X, Y, p, mask, corners, x, y) {
  const { ring, side, tie } = rubyEdge(x, y, mask, corners);
  const s = (X + Y) & LAST;
  const lit = side === 't' || side === 'l';
  if (ring === 0) return 0;
  if (ring === 4) return 1;
  if (ring < 4) {
    if (tie) return lit ? (ring === 2 ? 7 : 6) : 3;
    return lit ? (s < 18 ? 5 : 3) : s < 14 || s > 27 ? 1 : 2;
  }
  if (ring < 9) {
    if (tie) return 5;
    return lit ? (s > 11 && s < 24 ? 5 : 3) : s > 6 && s < 22 ? 1 : 2;
  }
  if (ring === 9) return tie && lit ? 7 : lit ? 6 : 5;
  if (!mask && x === 10 && y === 10) return 7;
  return s < 4 || (s >= 11 && s < 15) || s > 26 ? 4 : 3;
}

/** Yakutun en yakın açık kenarı: ring uzaklık, side kenar, tie köşegen üstünde mi. */
function rubyEdge(x, y, mask, corners) {
  const dist = { t: y, r: LAST - x, b: LAST - y, l: x };
  const near = [];
  ['t', 'r', 'b', 'l'].forEach((side, i) => { if (!(mask & (1 << i))) near.push([side, dist[side]]); });
  [['t', 'l'], ['t', 'r'], ['b', 'r'], ['b', 'l']].forEach(([v, h], i) => {
    if (!(corners & (1 << i))) return;
    const d = Math.max(dist[v], dist[h]);
    if (dist[v] === d) near.push([v, d]);
    if (dist[h] === d) near.push([h, d]);
  });
  if (!near.length) return { ring: 99 };
  near.sort((a, b) => a[1] - b[1]);
  return { ring: near[0][1], side: near[0][0], tie: near.length > 1 && near[1][1] === near[0][1] };
}

const palette = (text) => Object.fromEntries(text.split(' ').map((color, i) => [i, `#${color}`]));

/**
 * shift: karenin dünyadaki yerine göre desenin kayması (kare cinsinden). Desen 32 pikselde bir
 * tekrarlanmadığı için gerekir; böylece çizgiler birleşen bloklarda kesintisiz sürer.
 */
export const GEM_ART = new Map([
  [ITEM_ID.GEM_EMERALD, { tone: emerald, shift: (tx, ty) => [(tx + ty) % 3, 0], pal: palette('003720 00542b 008437 00b743 13dc4c 4bfa74 99ffac eaffef') }],
  [ITEM_ID.GEM_AMETHYST, { tone: amethyst, shift: (tx, ty) => [tx % 3, ty % 3], pal: palette('341467 562098 762aca 963eef ae64ff d090ff eac3ff fff2ff') }],
  [ITEM_ID.GEM_DIAMOND, { tone: diamond, shift: (tx, ty) => [(tx + ty * 2) % 9, 0], pal: palette('123f99 116cd0 0caaed 22d4ff 66eaff a0f8ff d6ffff ffffff') }],
  [ITEM_ID.GEM_GOLD, { tone: gold, shift: (tx, ty) => [(tx + ty * 2) % 3, 0], pal: palette('914208 c26a08 e99206 ffb714 ffd441 ffee82 fff9c2 fffff2') }],
  [ITEM_ID.GEM_RUBY, { tone: ruby, shift: () => [0, 0], pal: palette('600d28 8b0d30 b51436 dc1839 f73150 ff6077 ffa0aa ffffff') }],
]);

export const isGemBlock = (id) => GEM_ART.has(id);

export function gemPixels(id, mask = 0, corners = 0, sx = 0, sy = 0) {
  const { tone } = GEM_ART.get(id);
  return Array.from({ length: 32 }, (_, y) => Array.from({ length: 32 }, (_, x) =>
    tone(x + sx * 32, y + sy * 32, place(x, y, mask, corners), mask, corners, x, y)).join(''));
}

const tiles = new Map();

export function gemTile(id, mask = 0, corners = 0, sx = 0, sy = 0) {
  const key = `${id},${mask},${corners},${sx},${sy}`;
  if (!tiles.has(key)) tiles.set(key, compileMatrix(gemPixels(id, mask, corners, sx, sy), GEM_ART.get(id).pal));
  return tiles.get(key);
}

/** Dünyadaki komşulara göre birleşmiş blok. Tek duran blok her yerde simgesiyle aynıdır. */
export function gemTileAt(world, id, tx, ty) {
  const mask = world.getAutoTileMask(tx, ty);
  if (!mask) return gemTile(id);
  return gemTile(id, mask, BlobTiles.openCorners(world, id, tx, ty), ...GEM_ART.get(id).shift(tx, ty));
}

import { ITEM_ID, TILE_SIZE } from '../core/Constants.js';
import { createOffscreen } from './PixelMatrix.js';
import { getItem } from '../data/ItemDatabase.js';
import { TERRAIN_PIXELS } from './TerrainPixels.js';

/**
 * BlobTiles.js — çimenli toprak ve taş karoları.
 * Her karo 16×16 pikselde kurulur ve 2 kat büyütülür: doku + açık kenarlar + dış ve iç köşeler.
 * Doku ve çimen şeridi dünya koordinatından okunduğu için yan yana bloklar tek parça görünür.
 */
const N = 16;
const TOP = 1;
const RIGHT = 2;
const BOTTOM = 4;
const LEFT = 8;
// Köşe bitleri: iki komşusu dolu ama çaprazı boş olan köşeler
const NW = 1;
const NE = 2;
const SE = 4;
const SW = 8;

const EDGE = {
  dirt: { outline: '#49201b', hi: '#dc8a4c', side: '#8f4028', foot: '#70321f', lip: '#d98448' },
  stone: { outline: '#31343e', hi: '#a5a8b3', side: '#5f626d', foot: '#585b65', lip: '#bfc2cc' },
};
const GRASS = { outline: '#243e14', light: '#affc46', main: '#86db2f', dark: '#3a7c1c' };
const SNOW = { outline: '#54789a', light: '#ffffff', main: '#eaf5ff', dark: '#9fc3e0' };

/** Toprağın üst örtüsü: 0 çıplak, 1 çim, 2 kar. */
export const TURF = { BARE: 0, GRASS: 1, SNOW: 2 };
/** Üstü açık toprağın kendiliğinden aldığı örtü. Çime dönmek için TURF.GRASS yaz. */
export const NATURAL_TURF = TURF.SNOW;
export const TURF_TOPS = [null, 'grassTop', 'snowTop']; // TERRAIN_PIXELS adları
const TURF_COLORS = [null, GRASS, SNOW];

/** İç köşeye kıvrılan küçük püskülün satırları. */
export function turfTuft(kind) {
  const c = TURF_COLORS[kind];
  return [[c.outline, c.outline, c.light], [c.light, c.main], [c.main, c.dark], [c.main], [c.dark]];
}


export class BlobTiles {
  constructor() {
    this.cache = new Map();
    this.px = {};
    for (const [name, { pal, rows }] of Object.entries(TERRAIN_PIXELS)) {
      this.px[name] = rows.map((r) => Array.from(r, (ch) => pal[ch] || null));
    }
  }

  static handles(id) {
    return id === ITEM_ID.DIRT || id === ITEM_ID.ROCK;
  }

  /** Üst kenarı görünen toprak: üstünde toprakla kaynaşan (toprak, taş, lav, bedrock) kare yok. */
  static hasTopEdge(world, tx, ty) {
    return ty >= 1 && world.getFG(tx, ty) === ITEM_ID.DIRT && !(world.getAutoTileMask(tx, ty) & TOP);
  }

  /** Çekiç olmasaydı kendiliğinden örtülür müydü (NATURAL_TURF)? Arka plan yalnız ItemDatabase'de blocksGrass: true ise engeller. */
  static growsGrass(world, tx, ty) {
    if (!BlobTiles.hasTopEdge(world, tx, ty) || getItem(world.getBG(tx, ty - 1)).blocksGrass) return false;
    const above = world.getFG(tx, ty - 1);
    return above === ITEM_ID.AIR || Boolean(getItem(above).transparent);
  }

  /** Karedeki örtü (TURF). Çekiçle konan çim ve kar kendiliğinden gelenin önündedir. */
  static turfAt(world, tx, ty) {
    if (!BlobTiles.hasTopEdge(world, tx, ty)) return TURF.BARE;
    const idx = world.getIndex(tx, ty);
    if (world.snowed.has(idx)) return TURF.SNOW;
    if (world.grassed.has(idx)) return TURF.GRASS;
    return !world.hammered.has(idx) && BlobTiles.growsGrass(world, tx, ty) ? NATURAL_TURF : TURF.BARE;
  }

  /** İki komşusu birleşen ama çaprazı boş olan köşeler. */
  static openCorners(world, id, tx, ty) {
    const mask = world.getAutoTileMask(tx, ty);
    const open = (x, y) => !world.joinsWith(id, x, y);
    let corners = 0;
    if ((mask & TOP) && (mask & LEFT) && open(tx - 1, ty - 1)) corners |= NW;
    if ((mask & TOP) && (mask & RIGHT) && open(tx + 1, ty - 1)) corners |= NE;
    if ((mask & BOTTOM) && (mask & RIGHT) && open(tx + 1, ty + 1)) corners |= SE;
    if ((mask & BOTTOM) && (mask & LEFT) && open(tx - 1, ty + 1)) corners |= SW;
    return corners;
  }

  /** Dünyadaki komşulara bakıp doğru birleşimi döndürür. */
  forWorld(world, id, tx, ty) {
    const mask = world.getAutoTileMask(tx, ty);
    const corners = BlobTiles.openCorners(world, id, tx, ty);
    const turf = BlobTiles.turfAt(world, tx, ty);
    let tufts = 0; // komşu örtüler: sol + 3 × sağ
    if (id === ITEM_ID.DIRT && (corners & NW)) tufts += BlobTiles.turfAt(world, tx - 1, ty);
    if (id === ITEM_ID.DIRT && (corners & NE)) tufts += 3 * BlobTiles.turfAt(world, tx + 1, ty);
    return this.get(id, mask, corners, turf, tufts, tx, ty);
  }

  get(id, mask, corners, turf, tufts, tx, ty) {
    const dirt = id === ITEM_ID.DIRT;
    const strip = mask & TOP ? 0 : ((tx % 6) + 6) % 6;
    // Toprak dokusu dağınık, taşın çatlakları ise 2×2 blokluk desende sürer
    const variant = dirt ? (Math.imul(tx + 7, 73) ^ Math.imul(ty + 3, 151)) & 15 : (tx & 1) | ((ty & 1) << 1);
    const key = (((((((((dirt ? 1 : 0) * 16 + mask) * 16 + corners) * 3 + turf) * 9 + tufts) * 8) + strip) * 16) + variant);
    let tile = this.cache.get(key);
    if (!tile) {
      tile = this._compose(dirt, mask, corners, turf, tufts, strip, variant);
      this.cache.set(key, tile);
    }
    return tile;
  }

  _compose(dirt, mask, corners, turf, tufts, strip, variant) {
    const g = Array.from({ length: N }, () => new Array(N).fill(null));
    const e = dirt ? EDGE.dirt : EDGE.stone;
    const src = dirt ? this.px.dirt : this.px.stone;
    const n = !(mask & TOP);
    const r = !(mask & RIGHT);
    const b = !(mask & BOTTOM);
    const l = !(mask & LEFT);

    // 1. Doku
    const ox = dirt ? (variant * 7) % 15 : (variant & 1) * N;
    const oy = dirt ? (variant * 5) % 7 : (variant >> 1) * 15;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) g[y][x] = src[oy + y][ox + (dirt && variant & 1 ? N - 1 - x : x)];
    }

    // 2. Yan ve alt kenarlar: ışık soldan ve üstten gelir
    for (let i = 0; i < N; i++) {
      if (l) {
        g[i][1] = e.hi;
        if (dirt && i % 5 !== 2) g[i][2] = e.hi;
      }
      if (r) {
        g[i][N - 2] = e.side;
        if (dirt && i % 4 !== 1) g[i][N - 3] = '#a9552f';
      }
    }
    if (b) for (let x = l ? 1 : 0; x < (r ? N - 1 : N); x++) g[N - 2][x] = e.foot;

    // 3. Üst kenar: çimen ya da kar, taş pahı ya da çıplak toprak
    if (n && !dirt) {
      this.px.stoneTop.forEach((row, y) => {
        for (let x = 0; x < N; x++) g[y][x] = row[strip * N + x];
      });
    } else if (n && !turf) {
      for (let x = 0; x < N; x++) g[1][x] = e.lip;
    }

    // 4. Kontur
    for (let i = 0; i < N; i++) {
      if (l) g[i][0] = e.outline;
      if (r) g[i][N - 1] = e.outline;
      if (b) g[N - 1][i] = e.outline;
      if (n && !turf) g[0][i] = e.outline;
    }
    if (turf) {
      this.px[TURF_TOPS[turf]].forEach((row, y) => {
        for (let x = 0; x < N; x++) {
          const col = row[strip * N + x];
          if (col) g[y][x] = col;
        }
      });
      for (let y = 1; y < 7; y++) {
        if (l) g[y][0] = TURF_COLORS[turf].outline;
        if (r) g[y][N - 1] = TURF_COLORS[turf].outline;
      }
    }

    // 5. Dış köşeler bir piksel kırık
    if (n && l) g[0][0] = null;
    if (n && r) g[0][N - 1] = null;
    if (b && l) g[N - 1][0] = null;
    if (b && r) g[N - 1][N - 1] = null;
    if (n && l && !turf) g[1][1] = e.lip;

    // 6. İç köşeler: komşu örtü köşeden içeri kıvrılır
    const inner = (bit, x, y, dx, dy, tuft = 0) => {
      if (!(corners & bit)) return;
      if (tuft) {
        turfTuft(tuft).forEach((row, yy) => row.forEach((col, xx) => { g[y + yy][x + xx * dx] = col; }));
      } else {
        g[y][x] = e.outline;
        g[y + dy][x] = dy > 0 ? e.lip : e.foot;
        g[y][x + dx] = dx > 0 ? e.hi : e.side;
      }
    };
    inner(NW, 0, 0, 1, 1, tufts % 3);
    inner(NE, N - 1, 0, -1, 1, Math.floor(tufts / 3));
    inner(SW, 0, N - 1, 1, -1);
    inner(SE, N - 1, N - 1, -1, -1);

    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    const s = TILE_SIZE / N;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (!g[y][x]) continue;
        ctx.fillStyle = g[y][x];
        ctx.fillRect(x * s, y * s, s, s);
      }
    }
    return c;
  }
}

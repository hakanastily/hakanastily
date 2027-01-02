import { WEATHER } from '../core/Constants.js';
import { createOffscreen, PixelCanvas, compileMatrix } from './PixelMatrix.js';
import { TREE_STAGES } from './TreePixels.js';

/**
 * Havaların çizim kaynağı: renkler, tepe şeritleri, gök cisimleri ve uçanlar. Yerleştirme ve hareket ParallaxBg.js içindedir.
 * Her şey güneşli havanın ölçüsündedir: sanatın bir pikseli ekranda 3 pikseldir (ART_PX).
 */
export const ART_PX = 3;
export const STRIP_W = 512; // tepe şeridi yatayda kendini tekrarlar
export const STRIP_H = 110;

/** İki #rrggbb rengin karışımı. */
export function mixHex(a, b, t) {
  const at = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * t).toString(16).padStart(2, '0')).join('');
}

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const m = (sft) => Math.max(0, Math.min(255, Math.round(((n >> sft) & 255) * f)));
  return `rgb(${m(16)},${m(8)},${m(0)})`;
};

/** Her sayı için sabit, dağınık 0..1 değeri. */
export const noise = (n) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * sky: üstten alta üç renk. far, mid, near: uzaktan yakına tepe sıraları (shape: SHAPES, deco: DECO).
 * tree: ağaçların yaprak rengi ya da renkleri, trunk: gövde rengi.
 * orb: gök cismi ve ekrandaki yeri. fx: ParallaxBg.js FALL katmanları. fly: FLYERS. Eksik bırakılan parça çizilmez.
 */
const FAR = { shape: 'peaks' };
const MID = { shape: 'round', deco: ['tree'] };
const NEAR = { shape: 'low', deco: ['bush', 'tree'] };
export const THEMES = {
  [WEATHER.SUNNY]: {
    sky: ['#3f9fe6', '#8fd0f5', '#e4f6f6'], orb: { kind: 'sun' }, clouds: ['#ffffff', '#cfe6f7'],
    far: { ...FAR, color: '#8fbcd8', snow: ['#ffffff', '#cfe2f0'] }, mid: { ...MID, color: '#86c795', tree: '#62b070' }, near: { ...NEAR, color: '#5fae55', tree: '#459a38' },
  },
  [WEATHER.NIGHT]: {
    sky: ['#0b1230', '#1c2b57', '#3f5488'], orb: { kind: 'moon' }, stars: ['#fffce0', '#cfdcff'], clouds: ['#3d4f80', '#2d3c68'],
    far: { ...FAR, color: '#3a5080', snow: ['#a9bce0', '#6f86b8'] }, mid: { ...MID, color: '#2b4a68', tree: '#28506a', trunk: '#33384f' }, near: { ...NEAR, color: '#1f3b4c', tree: '#1f4f55', trunk: '#332f45' },
  },
  [WEATHER.RAINY]: {
    sky: ['#4a5c6e', '#708595', '#9aabb4'], overcast: ['#5f7080', '#4c5b6a'], fx: ['rain'],
    far: { ...FAR, color: '#768c9c' }, mid: { ...MID, color: '#5b7f7c', tree: '#4f7a70', trunk: '#554c4a' }, near: { ...NEAR, color: '#43695a', tree: '#3a6e50', trunk: '#51423a' },
  },
  [WEATHER.SPOOKY]: {
    sky: ['#1a1030', '#7a3f72', '#8a5160'], orb: { kind: 'pumpkin' }, stars: ['#f0abfc'], clouds: ['#4d2f63', '#38214d'], fly: 'bat',
    far: { shape: 'jagged', color: '#4b2f63', deco: ['castle'] }, mid: { shape: 'round', color: '#3b2757', deco: ['bare'], trunk: '#2b1b40' }, near: { shape: 'low', color: '#271a3c', deco: ['grave', 'bare'], trunk: '#6a5078' },
  },
  [WEATHER.SNOWY]: {
    sky: ['#86abc9', '#b4cfe0', '#e8f0f3'], overcast: ['#d3e0e9', '#b5c8d6'], fx: ['snow'], deep: '#a9c0d0',
    far: { ...FAR, color: '#93b0c6', snow: ['#ffffff', '#cbdce8'], snowDeep: 12 }, mid: { ...MID, color: '#c3d7e4', tree: '#7fa9a8', snowy: true }, near: { ...NEAR, color: '#deeaf1', tree: '#5b938a', snowy: true },
  },
  [WEATHER.SUNSET]: {
    sky: ['#54377f', '#f58b66', '#ffc27a'], orb: { kind: 'bigsun', x: 0.66, y: 0.3 }, clouds: ['#ffb99c', '#d9708a'],
    far: { ...FAR, color: '#a8597f', snow: ['#ffcfa8', '#c87890'] }, mid: { ...MID, color: '#8a4a6c', tree: '#a04f63', trunk: '#5b2c4c' }, near: { ...NEAR, color: '#5f3157', tree: '#7d3c58', trunk: '#4a2340' },
  },
  [WEATHER.GALAXY]: {
    sky: ['#070614', '#1b1138', '#402163'], nebula: ['#8a4fd6', '#3f8fd0'], orb: { kind: 'ringed' }, stars: ['#ffffff', '#7fd0f5', '#c9a0f5', '#fde58a'], shooting: true,
    far: { shape: 'craters', color: '#4a3672' }, mid: { shape: 'craters', color: '#35265a', deco: ['crystal'] }, near: { shape: 'craters', color: '#241a42', deco: ['crystal'] },
  },
  [WEATHER.WARP]: {
    sky: ['#040a20', '#0a2250', '#15568a'], nebula: ['#1f6fb0', '#35b6d8'], stars: ['#dff4ff'], fx: ['warp'],
  },
  [WEATHER.MIDNIGHT_PURPLE]: {
    sky: ['#140a2e', '#37195f', '#7a439c'], aurora: ['#b06cf0', '#6f7cf2'], orb: { kind: 'crescent' }, stars: ['#ecdcff'], fx: ['sparks'],
    far: { ...FAR, color: '#57338a', snow: ['#cdb0f0', '#8f6cc0'] }, mid: { ...MID, color: '#47287a', tree: '#6a3aa6', trunk: '#3a2158' }, near: { ...NEAR, color: '#311b56', tree: '#7a3fae', trunk: '#4a2a5e' },
  },
  [WEATHER.AUTUMN]: {
    sky: ['#6ea9cb', '#bcd6cc', '#f7e0b0'], orb: { kind: 'sun' }, clouds: ['#fffaf0', '#ead2b8'], fx: ['leaves'],
    far: { ...FAR, color: '#a8a3a6', snow: ['#fbf4ea', '#d5c8c0'] }, mid: { ...MID, color: '#c9a35c', tree: ['#dd8a45', '#e0a94c', '#cf6a45'] }, near: { ...NEAR, color: '#a07a3c', tree: ['#d9652d', '#e5a035', '#bb4630'] },
  },
  [WEATHER.HARVEST_MOON]: {
    sky: ['#251a42', '#b8624d', '#dd8846'], orb: { kind: 'harvest', x: 0.7, y: 0.27 }, stars: ['#fff0b8'], clouds: ['#7d4758', '#5b3450'],
    far: { ...FAR, color: '#6f4560' }, mid: { ...MID, color: '#6b4350', tree: '#8a4f45', trunk: '#4a2c3c' }, near: { shape: 'dunes', color: '#8f6a2c', deco: ['hay', 'wheat'] }, deep: '#4a3320',
  },
  [WEATHER.VALENTINE]: {
    sky: ['#ee8db3', '#f8b9cf', '#fee9e6'], orb: { kind: 'sun' }, clouds: ['#fffafc', '#fcd0de'], fx: ['hearts'],
    far: { ...FAR, color: '#e3a0bd', snow: ['#fff6f8', '#f3cbd9'] }, mid: { ...MID, color: '#e29ab8', tree: '#ea7fa2', trunk: '#a8647c' }, near: { ...NEAR, color: '#c86f98', tree: ['#e8567f', '#f080a4'], trunk: '#84465f' },
  },
  [WEATHER.ST_PATRICK]: {
    sky: ['#4fa9cc', '#9fdac9', '#eef4c8'], orb: { kind: 'rainbow' }, clouds: ['#ffffff', '#cdecda'], fx: ['clovers'],
    far: { ...FAR, color: '#84bda0', snow: ['#f6fbef', '#c4dfcb'] }, mid: { ...MID, color: '#5fb274', tree: '#3f9c5a' }, near: { ...NEAR, color: '#35904e', deco: ['clover', 'tree'], tree: '#2c8a45' },
  },
  [WEATHER.BEACH]: {
    sky: ['#2f97d8', '#7fcdf0', '#dcf3ee'], orb: { kind: 'sun' }, clouds: ['#ffffff', '#cfe9f8'], fly: 'gull', deep: '#c9a566',
    far: { shape: 'sea', color: '#2c97c6', deco: ['island'] }, mid: { shape: 'sea', color: '#3fb2d4', low: 14 }, near: { shape: 'dunes', color: '#ecd398', deco: ['palm'] },
  },
  [WEATHER.CITY]: {
    sky: ['#14122f', '#74396f', '#a24a7c'], orb: { kind: 'moon' }, stars: ['#e0e7ff'], clouds: ['#553a78', '#3d2b5e'],
    far: { shape: 'city', color: '#4a3a74' }, mid: { shape: 'city', color: '#30285a', low: 14 }, near: { shape: 'city', color: '#1d1a3c', low: 30 },
  },
  [WEATHER.UNDERWATER]: {
    sky: ['#2b93b8', '#14638a', '#0b3f63'], rays: 'rgba(190,240,250,0.09)', fx: ['bubbles'], fly: 'fish', deep: '#3a5f66',
    far: { shape: 'jagged', color: '#1c6d8f' }, mid: { shape: 'round', color: '#15587a', deco: ['kelp'] }, near: { shape: 'dunes', color: '#7f9c86', deco: ['coral', 'kelp'] },
  },
  [WEATHER.MATRIX]: { sky: ['#020a05', '#04140a', '#07261a'], code: ['#d7ffe0', '#4ade80', '#22a552', '#14713a', '#0b4022'] },
  [WEATHER.GHOST]: {
    sky: ['#1b3a46', '#4d8284', '#b2d3c2'], orb: { kind: 'moon' }, stars: ['#d9fff2'], mist: 'rgba(214,240,230,0.16)', fly: 'ghost',
    far: { ...FAR, color: '#6c9a98' }, mid: { shape: 'round', color: '#4f7f7d', deco: ['bare'], trunk: '#3b5a5c' }, near: { shape: 'low', color: '#33595a', deco: ['grave', 'bare'], trunk: '#4a5f5c' },
  },
  [WEATHER.PARTY]: {
    sky: ['#2c1152', '#7f2d88', '#f57f9f'], orb: { kind: 'disco', x: 0.5, y: 0.1 }, fx: ['confetti'], fly: 'balloon',
    far: { ...FAR, color: '#74358f' }, mid: { ...MID, color: '#633088', tree: '#8a3fa8', trunk: '#4a2468', lights: true }, near: { ...NEAR, color: '#472069', tree: '#7a3aa8', trunk: '#4d2a63', lights: true },
  },
  [WEATHER.VOLCANIC]: {
    sky: ['#2a1013', '#742822', '#d9602e'], overcast: ['#4a2a2b', '#351c1f'], fx: ['embers'], deep: '#170b0d',
    far: { shape: 'volcano', color: '#57282b' }, mid: { shape: 'jagged', color: '#3d1d20', deco: ['lava'] }, near: { shape: 'jagged', color: '#271215', low: 32, deco: ['lava'] },
  },
};

/** Uzaklık sisi: her sıra gök rengine bu kadar karışır, manzara oyunun bloklarından geride durur. */
const HAZE = { far: 0.42, mid: 0.36, near: 0.28 };
for (const th of Object.values(THEMES)) {
  for (const [name, t] of Object.entries(HAZE)) if (th[name]) th[name] = { ...th[name], haze: [mixHex(th.sky[1], th.sky[2], 0.3), t] };
}
/** Sıranın zemininin sisli rengi. */
export const hazed = (row, color) => (row.haze ? mixHex(color, ...row.haze) : color);

// Tepe çizgisi: şeridin i. sütununda zeminin başladığı satır. Hepsi 512 sütunda kendini tekrarlar.
const K = (Math.PI * 2) / STRIP_W;
const tri = (i, p, o) => Math.abs((((i + o) % p) / p) * 2 - 1);
const CRATERS = [[40, 13], [118, 8], [186, 16], [262, 9], [338, 14], [410, 7], [470, 11]];
// Uzak dağlar: tepe noktası ve yamacın dikliği
const PEAKS = [
  { x: 60, y: 32, k: 0.85 }, { x: 214, y: 24, k: 0.85 }, { x: 388, y: 29, k: 0.85 },
];
const wrapDist = (a, b) => Math.min(Math.abs(a - b), STRIP_W - Math.abs(a - b));
const SHAPES = {
  peaks: (i) => Math.min(96, ...PEAKS.map((m) => m.y + wrapDist(i, m.x) * m.k)),
  round: (i) => 64 + Math.sin(i * K * 2) * 10 + Math.sin(i * K * 3 + 1) * 5, // dağların karlı tepesi hep üstte kalır
  low: (i) => 90 + Math.sin(i * K * 2 + 2) * 7 + Math.sin(i * K * 5) * 2,
  dunes: (i) => 86 + Math.sin(i * K * 2 + 1) * 8 + Math.sin(i * K * 5) * 3,
  jagged: (i) => 34 + tri(i, 64, 9) * 22 + tri(i, 32, 5) * 9 + tri(i, 128, 50) * 10,
  sea: () => 56,
  craters: (i) => {
    const c = CRATERS.find(([x, r]) => Math.abs(i - x) <= r + 3);
    const base = 60 + Math.sin(i * K * 2) * 6 + Math.sin(i * K * 5 + 2) * 3;
    if (!c) return base;
    const d = Math.abs(i - c[0]);
    return d > c[1] ? base - 2 : base + 1 + Math.sqrt(1 - (d / c[1]) ** 2) * 4;
  },
  volcano: (i) => {
    const d = Math.abs(i - 250);
    const hills = 74 + Math.sin(i * K * 5) * 4 + tri(i, 32, 7) * 4;
    if (d < 15) return 23 + (d < 11 ? 2 : 0);
    return Math.min(hills, 22 + (d - 15) * 0.55 + Math.max(0, d - 15) ** 1.35 * 0.03 + noise(i >> 1) * 1.5);
  },
};

const ellipse = (x, cx, cy, rx, ry) => {
  for (let yy = -ry; yy <= ry; yy++) {
    const hw = Math.round(Math.sqrt(1 - (yy / (ry + 0.5)) ** 2) * rx);
    x.fillRect(cx - hw, cy + yy, hw * 2 + 1, 1);
  }
};

const BULBS = ['#ffd75e', '#ff7d9c', '#6fe3f5', '#8df09a'];

const BUSH = ['.......oooo........', '.....oolllgo.......', '...oollggggsoo.....', '..olggggsggggso....', '.olgggsssggsggso...', '.oggssdssggssdso...', '.osssddsssssddso...'];
// Yapraksız ağaç; harfler oyundaki ağacın gövde harfleri
const BARE_TREE = [
  '..b.......b....b...', '..bb..b..bb...bb...', '...bb.b..bt..bb....', '....bbb..bt.bt..b..', '.....btb.bt.bt.bb..',
  '..b...btbbttbtbb...', '..bb...bthhttbb....', '...bbb..bhhtb......', '.....bbbbhhtb...b..', '.......bthhtb.bbb..',
  '........bhhtbbb....', '........bhhttb.....', '........bhhtb......', '........bhhtb......', '........bhhtb......',
  '........bhhtb......', '.......bhhhttb.....', '......bhhthhttb....',
];

/**
 * Tepelerin üstündeki süsler. x: çizim, px: sütun, by: zemin satırı, h: 0..1 sabit rastgele, big: yakın sıra, row: THEMES sırası.
 * step: aralık, keep: o sütunda çizilsin mi.
 */
const DECO = {
  // Oyundaki ağacın kendisi; uzakta küçük evresi, rengi havaya göre
  tree: { step: 61, keep: (i) => noise(i + 3) > 0.42, draw(x, px, by, h, big, row, color) {
    const list = [].concat(row.tree);
    const leaf = list[Math.floor(h * 97) % list.length];
    const art = TREE_STAGES[big ? (h > 0.35 ? 4 : 3) : (h > 0.5 ? 3 : 2)];
    const at = stamp(x, art, px, by, leafPalette(leaf, row, color, big), h * 50 % 1 > 0.5);
    if (row.lights) for (let n = 0; n < 6; n++) {
      x.fillStyle = BULBS[(n + px) % 4];
      x.fillRect(px - 6 + n * 2 + (n > 2 ? 1 : 0), at + 3 + [3, 5, 6, 6, 5, 3][n], 1, 1);
    }
  } },
  bush: { step: 97, keep: (i) => noise(i + 60) > 0.4, draw(x, px, by, h, big, row, color) {
    const list = [].concat(row.tree);
    stamp(x, BUSH, px, by, leafPalette(list[Math.floor(h * 97) % list.length], row, color, false), h > 0.5);
  } },
  bare: { step: 79, draw(x, px, by, h, big, row, color) {
    stamp(x, big ? BARE_TREE : BARE_TREE.slice(0, 11).concat(BARE_TREE.slice(16)), px, by, leafPalette(color, row, color, big), h > 0.6);
  } },
  grave: { step: 89, draw(x, px, by, h, big, row, c) {
    x.fillStyle = shade(c, 1.75);
    if (h < 0.55) {
      x.fillRect(px - 2, by - 7, 5, 8);
      x.fillRect(px - 1, by - 8, 3, 1);
      x.fillStyle = shade(c, 1.1);
      x.fillRect(px, by - 6, 1, 3);
      x.fillRect(px - 1, by - 5, 3, 1);
    } else {
      x.fillRect(px, by - 9, 2, 10);
      x.fillRect(px - 2, by - 7, 6, 2);
    }
  } },
  castle: { step: 256, draw(x, px, by, h, big, row, c) {
    const y = by - 16;
    x.fillStyle = shade(c, 0.7);
    x.fillRect(px - 14, y, 28, 30);
    for (const [dx, t, w] of [[-18, 12, 7], [11, 15, 7], [-4, 22, 8]]) {
      x.fillRect(px + dx, y - t, w, t + 30);
      for (let r = 0; r < 8; r++) x.fillRect(px + dx - 1 + Math.ceil(r / 2), y - t - r, w + 2 - Math.ceil(r / 2) * 2, 1);
    }
    x.fillStyle = '#f2a34c';
    for (const [dx, dy] of [[-15, -6], [14, -8], [0, -14], [-1, 4], [-8, 6], [7, 6]]) x.fillRect(px + dx, y + dy, 1, 3);
  } },
  crystal: { step: 83, draw(x, px, by, h, big) {
    const c = h > 0.6 ? '#5fb8e8' : '#a06be0';
    const t = (big ? 9 : 6) + Math.floor(h * 4);
    for (const [dx, k] of [[-3, 0.6], [0, 1], [3, 0.5]]) {
      const ht = Math.round(t * k);
      x.fillStyle = shade(c, 0.75);
      x.fillRect(px + dx - 1, by - ht + 1, 3, ht);
      x.fillStyle = c;
      x.fillRect(px + dx - 1, by - ht + 1, 1, ht);
      x.fillRect(px + dx, by - ht, 1, 1);
    }
  } },
  wheat: { step: 5, always: true, draw(x, px, by, h) {
    const t = 4 + Math.floor(h * 4);
    x.fillStyle = h > 0.5 ? '#c9973c' : '#a97a30';
    x.fillRect(px, by - t, 1, t + 1);
    x.fillStyle = '#ecc15c';
    x.fillRect(px, by - t - 1, 1, 2);
  } },
  hay: { step: 83, draw(x, px, by) {
    x.fillStyle = '#a8752b';
    ellipse(x, px, by - 7, 9, 8);
    x.fillStyle = '#d9a542';
    ellipse(x, px - 1, by - 8, 8, 7);
    x.fillStyle = '#a8752b';
    for (const [rx, ry] of [[5, 4], [2, 1]]) for (let a = 0; a < 40; a++) x.fillRect(Math.round(px - 1 + Math.cos(a) * rx), Math.round(by - 8 + Math.sin(a) * ry), 1, 1);
  } },
  clover: { step: 61, draw(x, px, by, h) {
    const t = 3 + Math.floor(h * 6);
    x.fillStyle = '#276b3a';
    x.fillRect(px, by - t, 1, t + 1);
    for (const [dx, dy] of [[-2, 0], [1, 0], [-1, -2], [-1, 1]]) {
      x.fillStyle = dy < 0 ? '#7bd184' : '#4db463';
      x.fillRect(px + dx, by - t + dy, 2, 2);
    }
  } },
  palm: { step: 79, draw(x, px, by, h) {
    const t = 20 + Math.floor(h * 9);
    const s = h > 0.6 ? -1 : 1;
    let tx = px;
    for (let n = 0; n <= t; n++) {
      tx = px + Math.round(s * (n / t) ** 2 * 6);
      x.fillStyle = n % 4 === 0 ? '#7c5230' : '#a87443';
      x.fillRect(tx, by - n + 1, 2, 1);
    }
    const y = by - t;
    for (const d of [-1, 1]) {
      for (let n = 0; n < 11; n++) {
        x.fillStyle = '#2f8f4e';
        x.fillRect(tx + (d > 0 ? 1 : 0) + d * n, y - 2 + Math.round(n * n * 0.07), 1, n > 8 ? 1 : 3);
        x.fillStyle = '#4fbf67';
        x.fillRect(tx + (d > 0 ? 1 : 0) + d * n, y - 2 + Math.round(n * n * 0.07), 1, 1);
        if (n < 8) x.fillRect(tx + (d > 0 ? 1 : 0) + d * n, y - 3 - Math.round(Math.sin(n * 0.5) * 3), 1, 2);
      }
    }
    x.fillStyle = '#6b4426';
    x.fillRect(tx - 1, y + 1, 2, 2);
    x.fillRect(tx + 2, y + 1, 2, 2);
  } },
  island: { step: 170, draw(x, px, by) {
    x.fillStyle = '#5fa98d';
    for (let n = -16; n <= 16; n++) {
      const t = Math.round(Math.sqrt(1 - (n / 17) ** 2) * 6);
      x.fillRect(px + n, by - t, 1, t);
    }
    x.fillStyle = '#e6d49c';
    x.fillRect(px - 20, by - 1, 41, 1);
    x.fillStyle = '#4b8f78';
    x.fillRect(px + 3, by - 15, 1, 11);
    for (const d of [-1, 1]) for (let n = 0; n < 6; n++) x.fillRect(px + 3 + d * n, by - 16 + Math.round(n * n * 0.14), 1, 2);
  } },
  kelp: { step: 71, draw(x, px, by, h, big) {
    const t = (big ? 20 : 14) + Math.floor(h * 14);
    for (const [dx, k] of [[0, 1], [4, 0.65]]) {
      for (let n = 0; n < t * k; n++) {
        const sx = px + dx + Math.round(Math.sin(n * 0.45 + h * 9) * 1.4);
        x.fillStyle = big ? '#2f7d5c' : '#1f6a6c';
        x.fillRect(sx, by - n, 2, 1);
        if (n % 4 === 2) {
          x.fillStyle = big ? '#4aa273' : '#2b8080';
          x.fillRect(sx + (n % 8 === 2 ? 2 : -2), by - n - 1, 2, 2);
        }
      }
    }
  } },
  coral: { step: 73, draw(x, px, by, h) {
    const c = ['#e5697f', '#f0a04b', '#b970d6'][Math.floor(h * 97) % 3];
    for (const [dx, t] of [[-4, 6], [0, 10], [4, 7]]) {
      x.fillStyle = c;
      x.fillRect(px + dx, by - t, 2, t + 1);
      x.fillStyle = mixHex(c, '#ffffff', 0.35);
      x.fillRect(px + dx, by - t, 1, 3);
    }
    x.fillStyle = c;
    x.fillRect(px - 4, by - 2, 10, 2);
  } },
  lava: { step: 89, draw(x, px, by, h) {
    let sx = px;
    for (let n = 2; n < 24 + h * 14; n++) {
      if (n % 5 === 0) sx += noise(px + n) > 0.5 ? 1 : -1;
      x.fillStyle = n % 7 < 2 ? '#ffc04a' : '#ee5f26';
      x.fillRect(sx, by + n, n < 8 ? 1 : 2, 1);
    }
  } },
};

/** Ağaç çizimini yere oturtur. Döner: çizimin üst satırı. */
function stamp(x, art, px, by, pal, flip) {
  const w = art[0].length, top = by - art.length + 1;
  art.forEach((line, r) => {
    for (let n = 0; n < w; n++) {
      const c = pal[line[flip ? w - 1 - n : n]];
      if (!c) continue;
      x.fillStyle = c;
      x.fillRect(px - (w >> 1) + n, top + r, 1, 1);
    }
  });
  return top;
}

/** Oyundaki ağacın harfleri için renkler. Kenar siyah değil yaprağın koyusudur; uzak sıra zeminin rengine yaklaşır. */
function leafPalette(leaf, row, ground, big) {
  const far = (c) => mixHex(c, ground, big ? 0.06 : 0.3);
  const trunk = row.trunk || '#7d5433';
  const pal = {
    o: mixHex(leaf, '#0e1a2a', 0.24), d: mixHex(leaf, '#0e1a2a', 0.18), s: mixHex(leaf, '#0e1a2a', 0.09),
    g: leaf, l: mixHex(leaf, '#fff6b8', 0.18),
    b: mixHex(trunk, '#0e1020', 0.24), t: mixHex(trunk, '#0e1020', 0.16), h: mixHex(trunk, '#ffe3b0', 0.18),
  };
  if (row.snowy) Object.assign(pal, { l: '#ffffff', g: '#eaf3f8' });
  return Object.fromEntries(Object.entries(pal).map(([k, c]) => [k, far(c)]));
}

/** Gökdelen sırası: pencereler sabit, birkaç çatıda anten ve renkli tabela vardır. */
function drawCity(x, row, color) {
  const low = row.low || 0;
  const wall = shade(color, 1.18);
  const lit = low > 20 ? ['#ffd66b', '#6fe3f5', '#ff8fb8'] : [mixHex(color, '#ffd98a', 0.65), mixHex(color, '#8fd8f0', 0.55)];
  x.fillStyle = color;
  x.fillRect(0, 88, STRIP_W, STRIP_H - 88);
  for (let n = 0, at = 0; at < STRIP_W; n++) {
    let w = 15 + Math.floor(noise(n + low) * 14);
    if (STRIP_W - at - w < 15) w = STRIP_W - at;
    const top = 22 + low + Math.floor(noise(n * 3 + low + 7) * 38);
    x.fillStyle = color;
    x.fillRect(at, top, w - 1, STRIP_H - top);
    x.fillStyle = wall;
    x.fillRect(at, top, 1, STRIP_H - top);
    x.fillRect(at, top, w - 1, 1);
    const roof = noise(n * 5 + low);
    if (roof > 0.6) {
      x.fillRect(at + (w >> 1), top - 8, 1, 8);
      x.fillStyle = '#ff5d6c';
      x.fillRect(at + (w >> 1), top - 9, 1, 1);
    } else if (roof > 0.3) {
      x.fillStyle = color;
      x.fillRect(at + 3, top - 4, w - 8, 4);
    }
    for (let wy = top + 4; wy < STRIP_H - 2; wy += 5) {
      for (let wx = at + 3; wx < at + w - 3; wx += 4) {
        const r = noise(wx * 1.7 + wy * 9.3 + low);
        x.fillStyle = r > 0.8 ? lit[Math.floor(r * 50) % lit.length] : shade(color, 0.9);
        x.fillRect(wx, wy, 2, 3);
      }
    }
    at += w;
  }
}

/** Uzak dağın bir sütunu: güneş gören sol yüz açık, sağ yüz koyu, sırt çizgisi zikzak; zirvede kırık kenarlı kar. */
function paintPeak(x, i, t, row, color, lit, dark) {
  const m = PEAKS.reduce((a, b) => (b.y + wrapDist(i, b.x) * b.k < a.y + wrapDist(i, a.x) * a.k ? b : a));
  const dx = ((i - m.x + STRIP_W * 1.5) % STRIP_W) - STRIP_W / 2;
  for (let y = t; y < STRIP_H; y++) {
    const down = y - m.y;
    const ridge = Math.round(tri(down, 14, 0) * 5 - 2 + down * 0.1);
    const sunny = dx < ridge;
    const snow = 15 + (row.snowDeep || 0) + [0, 0, 2, 3, 3, 1, 1, 4, 4, 2][((dx % 10) + 10) % 10];
    x.fillStyle = row.snow && down < snow ? row.snow[sunny ? 0 : 1] : down > 46 ? color : sunny ? lit : dark;
    x.fillRect(i, y, 1, 1);
  }
}

function applyHaze(x, row) {
  if (!row.haze) return;
  x.globalCompositeOperation = 'source-atop';
  x.globalAlpha = row.haze[1];
  x.fillStyle = row.haze[0];
  x.fillRect(0, 0, STRIP_W, STRIP_H);
}

/** Bir tepe sırasının şeridi: 512×110 piksel, üst kısmı saydam. big: yakın sıra. */
export function drawStrip(row, color = row.color, big = false) {
  const c = createOffscreen(STRIP_W, STRIP_H);
  const x = c.getContext('2d');
  if (row.shape === 'city') {
    drawCity(x, row, color);
    applyHaze(x, row);
    return c;
  }
  const top = (i) => Math.round(SHAPES[row.shape](i) + (row.low || 0));
  const lit = shade(color, 1.14);
  const dark = shade(color, 0.88);
  for (let i = 0; i < STRIP_W; i++) {
    const t = top(i);
    x.fillStyle = color;
    x.fillRect(i, t, 1, STRIP_H - t);
    if (row.shape === 'peaks') {
      paintPeak(x, i, t, row, color, lit, dark);
    } else if (row.shape === 'jagged' || row.shape === 'volcano') {
      // Kayanın sağa bakan yüzü koyu
      x.fillStyle = top((i + 2) % STRIP_W) > t ? dark : lit;
      x.fillRect(i, t, 1, 8 + ((i * 5) % 7));
    } else if (row.shape === 'sea') {
      x.fillStyle = lit;
      x.fillRect(i, t, 1, 2);
    } else {
      // Tepenin sırtı hafif aydınlık, iki geniş basamakta ana renge iner
      const w1 = 20 + Math.round(Math.sin(i * K * 3 + 1) * 6), w2 = 7 + Math.round(Math.sin(i * K * 4) * 2);
      for (const [f, h] of [[1.04, w1], [1.08, w2]]) {
        x.fillStyle = shade(color, f);
        x.fillRect(i, t, 1, h);
      }
    }
  }
  if (row.shape === 'sea') {
    for (let n = 0; n < 36; n++) {
      const y = top(0) + 3 + Math.floor(noise(n) ** 1.5 * 44);
      x.fillStyle = noise(n + 300) > 0.4 ? lit : shade(color, 1.3);
      x.fillRect(Math.floor(noise(n + 90) * (STRIP_W - 14)), y, 4 + Math.floor((y - top(0)) / 6) + Math.floor(noise(n + 7) * 4), 1);
    }
  }
  if (row.shape === 'volcano') {
    for (const [dx, len, drift] of [[-7, 34, -0.45], [1, 50, 0.12], [8, 26, 0.5]]) {
      for (let n = 0; n < len; n++) {
        const sx = Math.round(250 + dx + n * drift + Math.sin(n * 0.5 + dx) * 1.2);
        const y = Math.max(top(sx), 24 + n);
        x.fillStyle = n % 9 < 3 ? '#ffc04a' : '#ee5f26';
        x.fillRect(sx, y, n < len * 0.6 ? 2 : 1, 1);
      }
    }
    x.fillStyle = '#ffc04a';
    x.fillRect(240, 24, 21, 1);
  }
  (row.deco || []).forEach((name, n) => {
    const { step, always, keep, draw } = DECO[name];
    for (let i = 4 + n * 17; i < STRIP_W - 8; i += step) {
      const h = ((i * 7919) % 97) / 97;
      if (keep ? !keep(i) : !always && step < 100 && h < 0.27) continue;
      const px = Math.max(12, Math.min(STRIP_W - 13, step > 100 ? i + 60 : i + (((i * 7919) % 97) % 5)));
      draw(x, px, top(px) + (name === 'island' ? 1 : 2), h, big, row, color);
    }
  });
  applyHaze(x, row);
  return c;
}

// ==================== GÖK CİSİMLERİ ====================
function moon(r, glow, edge, body, lit, spots, spot) {
  const s = r * 2 + 26;
  const m = s / 2 - 0.5;
  const pc = new PixelCanvas(s, s);
  pc.ellipse(m, m, r + 11, r + 11, `rgba(${glow}, 0.10)`);
  pc.ellipse(m, m, r + 5, r + 5, `rgba(${glow}, 0.18)`);
  pc.ellipse(m, m, r, r, edge);
  pc.ellipse(m - 1, m - 1, r - 1.5, r - 1.5, body);
  pc.ellipse(m - r * 0.25, m - r * 0.25, r * 0.55, r * 0.55, lit);
  for (const [dx, dy, sr] of spots) pc.ellipse(m + dx * r, m + dy * r, sr * r, sr * r, spot);
  return pc.toCanvas(1);
}
const SPOTS = [[-0.4, -0.15, 0.2], [0.3, -0.45, 0.13], [0.25, 0.3, 0.26], [-0.25, 0.5, 0.13]];

const ORBS = {
  sun() {
    const pc = new PixelCanvas(48, 48);
    pc.ellipse(23.5, 23.5, 23, 23, 'rgba(255, 244, 190, 0.16)');
    pc.ellipse(23.5, 23.5, 17, 17, 'rgba(255, 240, 170, 0.3)');
    pc.ellipse(23.5, 23.5, 11.5, 11.5, '#ffd35c');
    pc.ellipse(22.5, 22.5, 10, 10, '#ffe88f');
    pc.ellipse(20.5, 20.5, 6, 6, '#fff8d6');
    return pc.toCanvas(1);
  },
  bigsun: () => moon(24, '255, 196, 120', '#ff9a56', '#ffbf6b', '#ffdb8e', [], ''),
  moon: () => moon(12, '200, 220, 255', '#b9c6de', '#dde6f4', '#f4f8ff', SPOTS, '#bccae2'),
  pumpkin: () => moon(17, '255, 160, 90', '#d9742f', '#f19a45', '#ffbd6b', SPOTS, '#d98238'),
  harvest: () => moon(30, '255, 206, 110', '#e9a23a', '#f8c04f', '#ffdb80', SPOTS, '#e3a23f'),
  crescent() {
    const pc = new PixelCanvas(56, 56);
    pc.ellipse(27.5, 27.5, 27, 27, 'rgba(214, 170, 255, 0.10)');
    pc.ellipse(27.5, 27.5, 21, 21, 'rgba(214, 170, 255, 0.16)');
    for (let y = 0; y < 56; y++) for (let x = 0; x < 56; x++) {
      const d = Math.hypot(x - 27.5, y - 27.5);
      const cut = Math.hypot(x - 34, y - 24);
      if (d <= 15 && cut > 13) pc.set(x, y, d > 13.2 ? '#cfa9f0' : '#f3e6ff');
    }
    return pc.toCanvas(1);
  },
  ringed() {
    const pc = new PixelCanvas(72, 48);
    const ring = (front) => {
      for (let y = 0; y < 48; y++) for (let x = 0; x < 72; x++) {
        const u = (x - 35.5) * 0.95 + (y - 23.5) * 0.3, v = (y - 23.5) * 0.95 - (x - 35.5) * 0.3;
        const d = Math.hypot(u / 33, v / 8);
        if (d <= 1 && d > 0.68 && (v > 0) === front) pc.set(x, y, d > 0.9 ? '#b98a6b' : d > 0.8 ? '#f0d0a0' : '#d8ab80');
      }
    };
    ring(false);
    for (let y = -17; y <= 17; y++) for (let x = -17; x <= 17; x++) {
      if (Math.hypot(x, y) > 17) continue;
      const band = ['#e98f6c', '#f3b184', '#d97862', '#f3b184', '#e98f6c'][Math.floor((y + 17) / 7)];
      pc.set(35.5 + x, 23.5 + y, Math.hypot(x + 5, y + 5) > 17 ? mixHex(band, '#5a2b56', 0.45) : band);
    }
    ring(true);
    return pc.toCanvas(1);
  },
  rainbow() {
    const pc = new PixelCanvas(190, 95);
    const cols = ['232,80,80', '243,150,66', '248,214,84', '92,196,110', '82,164,232', '158,112,220'];
    for (let y = 0; y < 95; y++) for (let x = 0; x < 190; x++) {
      const n = Math.floor((94 - Math.hypot(x - 94.5, y - 94.5)) / 4);
      if (n >= 0 && n < 6) pc.set(x, y, `rgba(${cols[n]},0.72)`);
    }
    return pc.toCanvas(1);
  },
  disco() {
    const pc = new PixelCanvas(40, 72);
    pc.rect(19, 0, 2, 32, '#8d7fa8');
    const cols = ['#f4f6ff', '#b9c4ea', '#8f95cf', '#f5a9d0', '#8fe3ee'];
    for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) {
      if (Math.hypot(x, y) > 15) continue;
      const gx = Math.floor((x + 15) / 4), gy = Math.floor((y + 15) / 4);
      const line = (x + 15) % 4 === 3 || (y + 15) % 4 === 3;
      const c = cols[Math.floor(noise(gx * 7 + gy * 13) * 5)];
      pc.set(20 + x, 46 + y, line ? '#565083' : Math.hypot(x + 4, y + 4) > 15 ? mixHex(c, '#3c2f66', 0.45) : c);
    }
    return pc.toCanvas(1);
  },
};
export const drawOrb = (kind) => ORBS[kind]();

// ==================== BULUT, SİS, KUTUP IŞIĞI ====================
/** Kabarık bulut; genişlik ve yükseklik ekran pikselidir. Üstü açık, altı gölgeli, tabanı düz. */
export function drawCloud(w, h, main, shadow) {
  const cw = Math.round(w / 2), ch = Math.round(h / 1.3);
  const c = createOffscreen(cw, ch);
  const x = c.getContext('2d');
  const puffs = [[0.13, 0.24], [0.32, 0.42], [0.55, 0.52], [0.75, 0.36], [0.89, 0.2]];
  const inside = (px, py) => puffs.some(([at, r]) => Math.hypot((px - at * cw) / 1.15, py - (ch - 1 - r * ch * 0.75)) <= r * ch);
  for (let y = 0; y < ch; y++) for (let px = 0; px < cw; px++) {
    if (!inside(px, y) || (y === ch - 1 && (px < 3 || px > cw - 4))) continue;
    // Gölge: tabandaki bant ve her kabarığın sağ altı
    x.fillStyle = y > ch - 4 - Math.round(Math.sin(px * 0.35) * 1.4) || (!inside(px + 3, y + 2) && y > ch * 0.35) ? shadow : main;
    x.fillRect(px, y, 1, 1);
  }
  return c;
}

/** Gökyüzü: çizgi gibi görünmeyecek kadar ince renk basamakları. Yükseklik çizim pikselidir; yatayda tekrarlar. */
export function drawSky(colors, h) {
  const c = createOffscreen(64, h);
  const x = c.getContext('2d');
  const BANDS = 48;
  const tone = (n) => {
    const t = Math.min(1, n / (BANDS - 1));
    return t < 0.52 ? mixHex(colors[0], colors[1], t / 0.52) : mixHex(colors[1], colors[2], (t - 0.52) / 0.48);
  };
  for (let n = 0; n < BANDS; n++) {
    const y = Math.round((n * h) / BANDS);
    x.fillStyle = tone(n);
    x.fillRect(0, y, 64, h - y);
  }
  return c;
}

/** Gökyüzünün üstünü kaplayan bulut tavanı: 256×46, yatayda tekrarlar. Altı kabarık, kenarı koyu. */
export function drawOvercast(main, shadow, seed) {
  const bottom = new Array(256).fill(14);
  for (let n = 0; n < 15; n++) {
    const cx = n * 17 + noise(n + seed) * 9, r = 9 + noise(n * 3 + seed) * 9, cy = 15 + noise(n * 5 + seed) * 11;
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const i = ((x % 256) + 256) % 256;
      bottom[i] = Math.max(bottom[i], Math.round(cy + Math.sqrt(Math.max(0, r * r - (x - cx) ** 2)) * 0.6));
    }
  }
  const c = createOffscreen(256, 46);
  const x = c.getContext('2d');
  bottom.forEach((b, i) => {
    x.fillStyle = main;
    x.fillRect(i, 0, 1, b);
    x.fillStyle = shadow;
    x.fillRect(i, b - 3, 1, 3);
  });
  return c;
}

/** Uzay bulutu: 170×80, kenara doğru seyrekleşen kareler. */
export function drawNebula(color, seed) {
  const pc = new PixelCanvas(170, 80);
  for (let y = 0; y < 80; y++) for (let x = 0; x < 170; x++) {
    const wob = Math.sin(x * 0.07 + seed) * 9 + Math.sin(x * 0.17 + seed * 2) * 4;
    const d = Math.hypot((x - 85) / 82, (y - 40 - wob) / 26);
    if (d < 0.5 || (d < 0.8 && (x + y) % 2 === 0) || (d < 1 && x % 2 === 0 && y % 2 === 0)) {
      pc.set(x, y, color + (d < 0.28 ? '59' : '33'));
    }
  }
  return pc.toCanvas(1);
}

/** Kutup ışığı: 256×60, yatayda tekrarlar. Sütunlar yukarı doğru söner. */
export function drawAurora(color) {
  const c = createOffscreen(256, 60);
  const x = c.getContext('2d');
  for (let i = 0; i < 256; i++) {
    const k = (Math.PI * 2 * i) / 256;
    const base = 44 + Math.sin(k * 2) * 7 + Math.sin(k * 5 + 1) * 4;
    const tall = 22 + Math.sin(k * 7) * 6 + noise(i >> 1) * 8;
    x.fillStyle = color;
    for (let n = 0; n < 5; n++) {
      x.globalAlpha = [0.4, 0.3, 0.2, 0.12, 0.06][n];
      x.fillRect(i, Math.round(base - ((n + 1) * tall) / 5), 1, Math.round(base - (n * tall) / 5) - Math.round(base - ((n + 1) * tall) / 5));
    }
  }
  return c;
}

// ==================== UÇANLAR ====================
const FLY_ART = {
  bat: [['a......a', 'aa.aa.aa', 'aaaaaaaa', '..aaaa..', '...aa...'], ['........', '...aa...', '..aaaa..', 'aaaaaaaa', 'a..aa..a']],
  gull: [['aa....aa', '..a..a..', '...bb...'], ['........', 'aaabbaaa', '........']],
  ghost: [
    ['..aaaa..', '.aaaaaa.', 'aacaacaa', 'aacaacaa', 'aaaaaaaa', 'aaaccaaa', 'aaaaaaab', 'aaaaaabb', 'aa.aa.bb', 'a...a..b'],
    ['..aaaa..', '.aaaaaa.', 'aacaacaa', 'aacaacaa', 'aaaaaaaa', 'aaaccaaa', 'aaaaaaab', 'aaaaaabb', '.aa.aab.', '..a..b..'],
  ],
  fish: [['...aaa..b', '.aaaaaabb', 'acaaaaab.', '.bbbbbabb', '...bbb..b'], ['...aaa...', '.aaaaaabb', 'acaaaaabb', '.bbbbbabb', '...bbb...']],
  balloon: [['..aaa..', '.aaaaa.', 'aabaaaa', 'aabaaaa', 'aaaaaaa', '.aaaaa.', '..aaa..', '...a...', '...d...', '..d....', '...d...', '....d..', '...d...']],
};
/** n: ekrandaki sayı, v: saniyede piksel, top ve tall: uçtukları yükseklik (ekranın oranı). front: tepelerin önünde uçar. */
export const FLYERS = {
  bat: { n: 7, v: 62, fps: 7, top: 0.08, tall: 0.34, bob: 10, pal: [{ a: '#120a20' }] },
  gull: { n: 4, v: 34, fps: 2.5, top: 0.1, tall: 0.2, bob: 6, pal: [{ a: '#ffffff', b: '#c5d5e0' }] },
  ghost: { front: true, n: 5, v: 16, fps: 2, top: 0.2, tall: 0.4, bob: 14, alpha: 0.6, pal: [{ a: '#e9fff7', b: '#a9d6c8', c: '#2b5552' }] },
  fish: { front: true, n: 9, v: -26, fps: 3, top: 0.18, tall: 0.6, bob: 6, pal: [{ a: '#f5a24a', b: '#d9702f', c: '#2a1a1a' }, { a: '#f6d35a', b: '#d9a032', c: '#2a1a1a' }, { a: '#7ec8f0', b: '#4a90c8', c: '#14243a' }] },
  balloon: { front: true, n: 7, v: 11, fps: 1, top: 0.12, tall: 0.42, bob: 12, pal: [{ a: '#f0527a', b: '#ffc0d0', d: '#d8c8e8' }, { a: '#3fc4e0', b: '#c8f4ff', d: '#d8c8e8' }, { a: '#f5c443', b: '#fff0b8', d: '#d8c8e8' }, { a: '#63d083', b: '#d0f8d8', d: '#d8c8e8' }] },
};
export const drawFlyer = (kind, pal, frame) => compileMatrix(FLY_ART[kind][frame % FLY_ART[kind].length], FLYERS[kind].pal[pal]);

// ==================== KOD YAĞMURU ====================
const GLYPHS = ['111001010010', '101111101101', '010111010010', '110011110011', '111101101111', '100111001111', '011100111001', '101010101010'];
/** Renk başına bir satır, harf başına 4×5 piksellik kare. */
export function drawGlyphs(colors) {
  const c = createOffscreen(GLYPHS.length * 4, colors.length * 5);
  const x = c.getContext('2d');
  colors.forEach((col, r) => {
    x.fillStyle = col;
    GLYPHS.forEach((g, n) => [...g].forEach((on, i) => { if (on === '1') x.fillRect(n * 4 + (i % 3), r * 5 + Math.floor(i / 3), 1, 1); }));
  });
  return c;
}
export const GLYPH_COUNT = GLYPHS.length;

import { ITEM_ID } from '../core/Constants.js';
import { createOffscreen } from './PixelMatrix.js';

/**
 * Kilit çizimleri (32×32). Her kilit gövde ve kemer olarak iki parça üretilir; kemer koyma
 * ve ayar açma anında kalkıp kapanır. Ucuz üç kilit durağandır, fiyat arttıkça animasyon zenginleşir.
 * Her parçanın LOCK_FRAMES karesi vardır, ilk kare simgedir.
 */
export const LOCK_FRAMES = 32;
export const LOCK_FPS = 8;
// Kemerin kalkma yüksekliği ve sağ bacağın bittiği satır
const OPEN = { lift: 4, leg: 11 }; // herkese açık
const AJAR = { lift: 2, leg: 12 }; // yalnız bakan oyuncuya açık

const SIZE = 32;
const MID = 15.5;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];

function hsl(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

// o dış çizgi, d koyu, m ana, l açık, h parlak
const ramp = (o, d, m, l, h) => ({ o: rgb(o), d: rgb(d), m: rgb(m), l: rgb(l), h: rgb(h) });
const BRONZE = ramp('#3a1608', '#8f431b', '#c26a30', '#e59a5b', '#ffe0b8');
const SILVER = ramp('#20222e', '#5f6377', '#8e93a6', '#bcc1d0', '#f7f9ff');
const GOLD = ramp('#4a2206', '#b86a10', '#eea51f', '#ffd052', '#fff4b8');
const RUBY = ramp('#3a0418', '#96082f', '#df1f45', '#f9647f', '#ffc7d1');
const DIAMOND = ramp('#06324c', '#1580c4', '#2cc0ec', '#83e9fb', '#eeffff');
const AMETHYST = ramp('#250645', '#6417b0', '#9a35e6', '#c878fb', '#f3d9ff');
const OBSIDIAN = ramp('#0a0518', '#1f1238', '#36215c', '#5a3b90', '#a98be0');
const DRAGON = ramp('#3d0a08', '#8c1712', '#cf3022', '#f2604a', '#ffb09a');
const PEARL = ramp('#373a5c', '#a5a9cb', '#d9dcf0', '#f0f2fd', '#ffffff');
const RAINBOW = ['#ee3346', '#ff8c12', '#ffd91c', '#44c73f', '#2390f0', '#8b2fe0'].map(rgb);

// Kullanıcının verdiği 32×32 anahtar. Beş ton kilidin malzemesine göre değişir.
const KEY_PIXELS = [
  '................................',
  '................................',
  '................................',
  '................................',
  '........................ooo.....',
  '.......................ommdo....',
  '......................omldmdo...',
  '.....................ommdmlo....',
  '....................omllldmdo...',
  '...................ommdmmodmdo..',
  '..................omldmdo.odddo.',
  '.................ommlmdmdo.odo..',
  '................omlllmodddo.o...',
  '...............ommlmmo.odo......',
  '..............omlllmo...o.......',
  '.............ommlmmo............',
  '........ooooomlllmo.............',
  '......oolllllmlmmo..............',
  '.....ollhhlhhllmo...............',
  '.....olhlooolhlo................',
  '....omllo...ollmo...............',
  '....omlo.....olmo...............',
  '....omlo.....olmo...............',
  '....omlo.....olmo...............',
  '....omllo...ommmo...............',
  '.....omlmooommdo................',
  '.....ommmmmmmddo................',
  '......oodddddoo.................',
  '........ooooo...................',
  '................................',
  '................................',
  '................................',
];
const KEY_GOLD = ramp('#241810', '#b6761c', '#eeb22c', '#ffe058', '#fff8ac');
const KEY_METALS = new Map([
  [ITEM_ID.RUBY_LOCK, RUBY], [ITEM_ID.DIAMOND_LOCK, DIAMOND], [ITEM_ID.AMETHYST_LOCK, AMETHYST],
  [ITEM_ID.OBSIDIAN_LOCK, OBSIDIAN], [ITEM_ID.DRAGON_LOCK, DRAGON], [ITEM_ID.STAR_LOCK, PEARL],
]);

export function worldKeyIcon(key) {
  const id = typeof key === 'number' ? key : Number(key.split(':')[2]);
  const metal = KEY_METALS.get(id) || KEY_GOLD;
  const icon = createOffscreen(32, 32);
  const ctx = icon.getContext('2d');
  KEY_PIXELS.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const tone = row[x];
      if (tone === '.') continue;
      let color = metal[tone];
      const light = 'odmlh'.indexOf(tone);
      if (id === ITEM_ID.OBSIDIAN_LOCK && light >= 2) {
        color = mix(color, OBSIDIAN.h, .42);
      } else if (id === ITEM_ID.RAINBOW_LOCK) {
        const band = RAINBOW[Math.min(5, Math.floor((x - y + 24) / 8))];
        color = tone === 'o' ? rgb('#33071f') : mix(band, light < 2 ? BLACK : WHITE, [0, .38, 0, .32, .77][light]);
      } else if (id === ITEM_ID.OPAL_LOCK) {
        color = tone === 'o' ? rgb('#2c2462') : hsl((300 + x * 9 + y * 11) % 360, .85, .24 + light * .17);
      } else if ((id === ITEM_ID.DRAGON_LOCK || id === ITEM_ID.RUBY_LOCK) && y < 16) {
        color = GOLD[tone];
      } else if (id === ITEM_ID.STAR_LOCK && y >= 16 && tone !== 'o') {
        color = GOLD[tone];
      }
      ctx.fillStyle = 'rgb(' + color.join(',') + ')';
      ctx.fillRect(x, y, 1, 1);
    }
  });
  return icon;
}

const KEYHOLE_HALF = [2, 3, 3, 3, 2, 2, 2, 3, 3];
const inKeyhole = (x, y, top) => {
  const half = KEYHOLE_HALF[y - top];
  return half !== undefined && Math.abs(x - MID) < half;
};

const SMALL_KEYHOLE_HALF = [1, 2, 2, 1, 1, 2, 2];
const inSmallKeyhole = (x, y) => Math.abs(x - MID) < (SMALL_KEYHOLE_HALF[y - 19] || 0);

/** Köşeleri kırpılmış gövde: kenara uzaklıklar ya da null. */
function boxAt(x, y, left = 2, top = 13, cut = 3) {
  const right = SIZE - 1 - left;
  const l = x - left, r = right - x, t = y - top, b = 31 - y;
  const dx = Math.min(l, r), dy = Math.min(t, b);
  if (dx < 0 || dy < 0 || dx + dy < cut) return null;
  return { l, r, t, b, dx, dy, edge: Math.min(dx, dy, dx + dy - cut) };
}

/** Halka ve iki bacak. Bacaklar gövdenin içine uzanır ki kemer kalkınca kopuk durmasın. */
function shackleTone(x, y) {
  const cy = 9;
  const dx = Math.abs(x - MID);
  const inside = (px, py) => {
    const ax = Math.abs(px - MID);
    if (py > 19) return false;
    if (py >= cy) return ax >= 3.4 && ax <= 8.6;
    const r = Math.hypot(ax, py - cy);
    return r >= 3.4 && r <= 8.7;
  };
  if (!inside(x, y)) return null;
  if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) return 'o';
  const r = y >= cy ? dx : Math.hypot(dx, y - cy);
  const left = x < MID;
  if (y < cy && left && r > 5.6 && x + y >= 13 && x + y <= 16) return 'h';
  if (left) return r > 6.4 ? 'l' : r > 5.2 ? 'm' : 'd';
  return y < 5 && r > 6.2 ? 'l' : r > 6.6 ? 'd' : 'm';
}

function bevel(p, e) {
  if (e.edge < 1) return p.o;
  if (e.edge < 2) return e.t <= e.b && e.t <= e.r ? p.l : e.l < e.r && e.b > 2 ? p.l : p.d;
  if (e.edge < 3 && (e.b === e.edge || e.r === e.edge)) return mix(p.m, p.d, 0.5);
  return null;
}

function rivet(p, x, y) {
  for (const cx of [6.5, 24.5]) {
    for (const cy of [17.5, 26.5]) {
      const u = x - cx, v = y - cy;
      const r = Math.hypot(u, v);
      if (r > 2.2) continue;
      if (r > 1.6) return u + v > 0 ? mix(p.o, p.d, 0.35) : p.d;
      return u < 0 && v < 0 ? p.h : u + v > 0 ? p.m : p.l;
    }
  }
  return null;
}

const gloss = (x, y) => x > 5 && x < 15 && y > 15 && y < 24 && (Math.abs(x + y - 28) < 1.5 || x + y === 32);

/** ring: anahtar deliğinin çevresindeki halkanın renkleri ya da null. */
function metalBody(p, ring) {
  return (x, y) => {
    const e = boxAt(x, y);
    if (!e) return null;
    if (inKeyhole(x, y, 18)) return rgb('#170d14');
    if (ring) {
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) if (inKeyhole(x + i, y + j, 18)) return x < MID ? ring.l : x + y > 40 ? ring.d : ring.m;
      }
    } else if (inKeyhole(x, y - 1, 18)) return p.l;
    return bevel(p, e) || rivet(p, x, y) || (gloss(x, y) ? p.l : x + y > 48 ? mix(p.m, p.d, 0.45) : p.m);
  };
}

/** Köşebentli kesme taş. tone(x, y, k): k 0 koyu … 1 açık. */
function gemBody(outline, tone) {
  return (x, y) => {
    const e = boxAt(x, y, 2, 13, 4);
    if (!e) return null;
    if (e.edge < 1) return outline;
    if (inKeyhole(x, y, 18)) return mix(outline, BLACK, 0.45);
    if (inKeyhole(x, y - 1, 18)) return tone(x, y, 0.95);
    const { dx, dy } = e;
    if (dx >= 6 && dy >= 4 && dx + dy >= 12) {
      if (dx === 6 || dy === 4 || dx + dy === 12) return tone(x, y, e.t < e.b || e.l < e.r ? 0.92 : 0.72);
      return tone(x, y, gloss(x, y) ? 0.8 : x + y > 40 ? 0.42 : 0.52);
    }
    const skew = dx - dy;
    if (skew === 4 || skew === -2) return tone(x, y, 0.9);
    const top = e.t < e.b, left = e.l < e.r;
    if (skew > -2 && skew < 4) return tone(x, y, top && left ? 0.86 : top ? 0.62 : left ? 0.5 : 0.16);
    if (skew >= 4) return tone(x, y, top ? 0.7 : 0.14);
    return tone(x, y, left ? 0.44 : 0.22);
  };
}

const rampTone = (p) => (x, y, k) =>
  k < 0.5 ? mix(p.d, p.m, k * 2) : k < 0.8 ? mix(p.m, p.l, (k - 0.5) / 0.3) : mix(p.l, p.h, (k - 0.8) / 0.2);

function diamondBody(p) {
  const half = (y) => (y < 13 || y > 31 ? -1 : y < 18 ? 9.5 + (y - 13) * 1.35 : y < 21 ? 16 : 16 - (y - 20) * 1.36);
  const inside = (x, y) => Math.abs(x - MID) < half(y);
  return (x, y) => {
    if (!inside(x, y)) return null;
    if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) return p.o;
    if (inSmallKeyhole(x, y - 1)) return rgb('#052238');
    const u = x - MID;
    const a = Math.abs(u);
    if (y === 19) return p.h;
    if (y < 19) {
      const fold = 3 + (y - 13) * 0.7; // tepeden yanlara inen kırık
      if (Math.abs(a - fold) < 0.6 || Math.abs(a - (13 - (y - 13) * 0.9)) < 0.6) return p.h;
      if (a < fold) return p.l;
      return a < 13 - (y - 13) * 0.9 ? (u < 0 ? mix(p.l, p.h, 0.45) : p.m) : u < 0 ? p.m : p.d;
    }
    const fold = 7 * (31 - y) / 12;
    if (Math.abs(a - fold) < 0.6) return p.h;
    if (a < fold) return x + y < 37 ? p.l : p.m;
    return u < 0 ? mix(p.d, p.m, 0.45) : p.d;
  };
}

/** Elmasın açık yüzlerinde dolaşan gökkuşağı kırılması. */
const prism = (body, turn) => (x, y) => {
  const c = body(x, y);
  return c && c[0] + c[1] + c[2] > 560 ? mix(c, hsl((x * 14 + y * 9 + turn * 360) % 360, 0.95, 0.72), 0.42) : c;
};

function rainbowBody(shift) {
  return (x, y) => {
    const e = boxAt(x, y);
    if (!e) return null;
    if (e.edge < 1) return rgb('#33071f');
    if (inKeyhole(x, y, 18)) return rgb('#1d1116');
    const c = RAINBOW[Math.floor((((y - 14 + shift) % 18) + 18) % 18 / 3)];
    if (inKeyhole(x, y - 1, 18)) return mix(c, WHITE, 0.6);
    if (e.edge < 2) return e.t === 1 || e.l === 1 ? mix(c, WHITE, 0.4) : mix(c, BLACK, 0.3);
    if (e.r === 2 || e.b === 2) return mix(c, BLACK, 0.16);
    if ((x === 5 && y > 17 && y < 26) || (x + y >= 23 && x + y <= 24 && x > 5 && x < 10)) return mix(c, WHITE, 0.75);
    return c;
  };
}

function obsidianBody(glow) {
  const p = OBSIDIAN;
  const core = mix(rgb('#7a12d6'), rgb('#c93cff'), glow);
  return (x, y) => {
    const e = boxAt(x, y, 2, 13, 4);
    if (!e) return null;
    if (e.edge < 1) return p.o;
    const u = x - MID, v = y - 22;
    const r = Math.hypot(u, v);
    if (r < 3.7) return Math.hypot(u + 1.4, v + 1.4) < 1.2 ? WHITE : mix(core, rgb('#4a0a92'), Math.max(0, (u + v) / 7));
    if (r < 4.7) return p.o;
    if (r < 5.8) return mix(p.l, core, 0.25 + glow * 0.6);
    const oct = Math.max(Math.abs(u), Math.abs(v), (Math.abs(u) + Math.abs(v)) * 0.74);
    if (oct < 7.4) return p.d;
    if (oct < 8.3) return mix(p.o, core, glow * 0.35);
    if (e.dx + e.dy < 9) return x + y < 31 || (x < MID && e.dx + e.dy < 6) ? p.l : e.dx + e.dy === 8 ? p.o : p.m;
    if (e.edge < 2) return e.t === 1 || e.l === 1 ? p.l : p.d;
    return e.dx === 6 || e.dy === 4 ? p.o : p.m;
  };
}

// Sol boynuz ve dikenler; sağ taraf aynalanır
const DRAGON_SPIKES = [
  '..o.....',
  '.olo....',
  '.ollo...',
  '.olmmo..',
  '.olmmmo.',
  '.odmmmmo',
  '..odmmmo',
  '...oddoo',
  '....oo..',
  '........',
  'oo......',
  'olloo...',
  '.odmmo..',
  '..oddo..',
  '...oo...',
  '.oooo...',
  'ollmmo..',
  '.oodmo..',
  '...ooo..',
];

// Bir pul: altı yuvarlak, x derz
const SCALE = ['xlmmmx', 'xmmmmx', 'dxmmxd', 'mdxxdm'];

function dragonBody(heat) {
  const p = DRAGON;
  const shieldHalf = (y) => (y < 16 || y > 29 ? -1 : y === 16 ? 1.6 : y < 19 ? 5.6 : y < 24 ? 5.6 : 5.6 - (y - 23) * 0.9);
  const inShield = (x, y) => Math.abs(x - MID) < shieldHalf(y);
  return (x, y) => {
    if (inShield(x, y)) {
      if (!inShield(x - 1, y) || !inShield(x + 1, y) || !inShield(x, y - 1) || !inShield(x, y + 1)) return GOLD.o;
      if (inSmallKeyhole(x, y)) return rgb('#260d06');
      return x < MID ? (x + y < 32 ? GOLD.h : GOLD.l) : x + y > 41 ? GOLD.d : GOLD.m;
    }
    const spike = DRAGON_SPIKES[y - 9]?.[Math.min(x, 31 - x)];
    if (spike && spike !== '.') return GOLD[spike === 'm' && x > MID ? 'd' : spike];
    const e = boxAt(x, y, 5, 13, 2);
    if (!e) return null;
    if (e.edge < 1) return p.o;
    // Kiremit gibi dizilen pullar; ateş parlaması aşağıdan yukarı gezer
    const row = Math.floor((y - 13) / 4);
    const k = SCALE[(y - 13) % 4][(x + (row & 1 ? 3 : 0)) % 6];
    let c = k === 'x' ? mix(p.d, p.o, 0.55) : p[k];
    const near = Math.abs(y - heat);
    if (near < 4) c = mix(c, rgb('#ffb52e'), (1 - near / 4) * 0.8);
    return e.edge < 2 && (e.r === 1 || e.b === 1) ? mix(c, BLACK, 0.25) : c;
  };
}

function starAt(x, y) {
  const u = x - MID, v = y - 22.6;
  const r = Math.hypot(u, v);
  const wave = Math.abs((((Math.atan2(u, -v) / (Math.PI * 2 / 5)) % 1) + 1) % 1 - 0.5) * 2; // 1 uçta, 0 çukurda
  return r <= 5.3 + 4 * wave ** 1.4;
}

function starBody(wave) {
  const p = PEARL;
  return (x, y) => {
    const e = boxAt(x, y, 2, 13, 4);
    if (!e) return null;
    if (starAt(x, y) && e.edge >= 1) {
      if (inSmallKeyhole(x, y)) return rgb('#2c1408');
      if (!starAt(x - 1, y) || !starAt(x + 1, y) || !starAt(x, y - 1) || !starAt(x, y + 1)) return GOLD.d;
      return mix(x + y < 35 ? GOLD.h : x + y > 42 ? GOLD.m : GOLD.l, WHITE, wave * 0.4);
    }
    if (e.edge < 1) return p.o;
    if (e.edge < 2) return e.t === 1 || e.l === 1 ? p.h : p.d;
    if (e.edge < 3 && (e.b === e.edge || e.r === e.edge)) return mix(p.m, p.d, 0.5);
    return x + y > 47 ? mix(p.m, p.d, 0.3) : gloss(x, y) ? p.h : p.m;
  };
}

const solidShackle = (p) => (x, y) => {
  const k = shackleTone(x, y);
  return k && p[k];
};

const tintedShackle = (outline, tone) => (x, y) => {
  const k = shackleTone(x, y);
  return k && (k === 'o' ? outline : tone(x, y, { d: 0.18, m: 0.5, l: 0.78, h: 1 }[k]));
};

/** Kilidin bu karedeki parçaları ve parıltı ayarı. turn: 0–1 döngü, wave: 0–1–0 nabız. */
function design(id, turn, wave) {
  switch (id) {
    case ITEM_ID.SMALL_LOCK: return { shackle: solidShackle(BRONZE), body: metalBody(BRONZE, null) };
    case ITEM_ID.HUGE_LOCK: return { shackle: solidShackle(SILVER), body: metalBody(SILVER, GOLD) };
    case ITEM_ID.WORLD_LOCK: return { shackle: solidShackle(GOLD), body: metalBody(GOLD, PEARL) };
    case ITEM_ID.RUBY_LOCK: return { shackle: solidShackle(GOLD), body: gemBody(RUBY.o, rampTone(RUBY)), glint: true };
    case ITEM_ID.DIAMOND_LOCK: return { shackle: solidShackle(DIAMOND), body: prism(diamondBody(DIAMOND), turn), glint: true, sparkles: [[6, 17], [22, 23], [25, 18], [15, 28]] };
    case ITEM_ID.AMETHYST_LOCK: return { shackle: solidShackle(AMETHYST), body: gemBody(AMETHYST.o, rampTone(AMETHYST)), glint: true };
    case ITEM_ID.OPAL_LOCK: {
      const outline = rgb('#2c2462');
      const tone = (x, y, k) => hsl((300 + x * 9 + y * 11 + turn * 360) % 360, 0.85, 0.66 + k * 0.3);
      return { shackle: tintedShackle(outline, tone), body: gemBody(outline, tone) };
    }
    case ITEM_ID.RAINBOW_LOCK: {
      const shift = turn * 18;
      const band = (x, y, k) => mix(RAINBOW[Math.floor(((y * 1.5 + 17 + shift) % 18) / 3)], k > 0.5 ? WHITE : BLACK, Math.abs(k - 0.5) * 0.7);
      return { shackle: tintedShackle(rgb('#33071f'), band), body: rainbowBody(shift) };
    }
    case ITEM_ID.OBSIDIAN_LOCK: return { shackle: solidShackle(OBSIDIAN), body: obsidianBody(wave) };
    case ITEM_ID.DRAGON_LOCK: return { shackle: solidShackle(GOLD), body: dragonBody(36 - turn * 28), glint: true };
    case ITEM_ID.STAR_LOCK: return { shackle: solidShackle(PEARL), body: starBody(wave), glint: true, sparkles: [[6, 17], [25, 20], [8, 27]] };
    default: return null;
  }
}

function paint(colorAt, glintAt, sparkles, frame) {
  const canvas = createOffscreen(SIZE, SIZE);
  const ctx = canvas.getContext('2d');
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let c = colorAt(x, y);
      if (!c) continue;
      // Koyu dış çizgi parlamaz
      if (glintAt !== null && Math.abs(x + y - glintAt) < 2.5 && c[0] + c[1] + c[2] > 230) c = mix(c, WHITE, 0.6);
      ctx.fillStyle = `rgb(${c.join(',')})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Sırayla yanıp sönen küçük yıldızlar
  sparkles.forEach(([x, y], i) => {
    const age = (frame + LOCK_FRAMES - 4 - i * 9) % LOCK_FRAMES;
    const arm = [1, 2, 1][age];
    if (!arm) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - arm, y, arm * 2 + 1, 1);
    ctx.fillRect(x, y - arm, 1, arm * 2 + 1);
  });
  return canvas;
}

/** Kilidin bütün karelerini üretir: { shackle: [canvas], body: [canvas] } ya da null. */
export function buildLockArt(id) {
  if (!design(id, 0, 0)) return null;
  const art = { shackle: [], body: [] };
  for (let f = 0; f < LOCK_FRAMES; f++) {
    const turn = f / LOCK_FRAMES;
    const d = design(id, turn, 0.5 - 0.5 * Math.cos(turn * Math.PI * 2));
    const glintAt = d.glint && f > 20 ? (f - 20) * 6 : null;
    art.shackle.push(paint(d.shackle, glintAt, [], f));
    art.body.push(paint(d.body, glintAt, d.sparkles || [], f));
  }
  return art;
}

/** Kemerin kalkma yüksekliği: kalkar, bekler, hızla kapanır, bir piksel seker. */
export function shackleLift(sec) {
  if (sec < 0 || sec >= 0.56) return 0;
  if (sec < 0.08) return Math.round((sec / 0.08) * 5);
  if (sec < 0.34) return 5;
  if (sec < 0.44) return Math.round(5 * (1 - ((sec - 0.34) / 0.1) ** 2));
  return sec < 0.5 ? 0 : 1;
}

/**
 * open: herkese açık kilit; kemer kalkık durur, sağ bacağı gövdeden çıkmıştır.
 * ajar: bakan oyuncu kilidin sahibi ya da izinlisi; kemer hafif aralık durur.
 */
export function drawLock(ctx, art, frame, px, py, lift = 0, open = false, ajar = false) {
  const f = frame % LOCK_FRAMES;
  const shackle = art.shackle[f];
  if (open || ajar) {
    const { lift: rest, leg } = open ? OPEN : AJAR;
    const y = py - Math.max(rest, lift);
    const half = SIZE / 2;
    ctx.drawImage(shackle, 0, 0, half, SIZE, px, y, half, SIZE);
    ctx.drawImage(shackle, half, 0, half, leg, px + half, y, half, leg);
    ctx.drawImage(shackle, half, 19, half, 1, px + half, y + leg, half, 1); // bacağın koyu ucu
  } else {
    ctx.drawImage(shackle, px, py - lift);
  }
  ctx.drawImage(art.body[f], px, py);
}

const rand = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

function star(ctx, x, y, arm) {
  ctx.fillRect(x - arm, y, arm * 2 + 1, 1);
  ctx.fillRect(x, y - arm, 1, arm * 2 + 1);
}

/** Pencerelerdeki canlı kilit: kare tuval auranın en uzağa giden parçasını da alır (huzmeler 40 piksel). */
export const LOCK_STAGE = 88;
export function drawLockStage(ctx, art, id, t, open = false) {
  ctx.clearRect(0, 0, LOCK_STAGE, LOCK_STAGE);
  drawLock(ctx, art, Math.floor(t * LOCK_FPS), 28, 25, 0, open);
  drawLockAura(ctx, id, 44, 41, t);
}

/** Pahalı kilitlerin çevresindeki aura; (cx, cy) kilidin ortası, t saniye. */
export function drawLockAura(ctx, id, cx, cy, t) {
  ctx.save();
  // Yükselen parçacıklar: her birinin ömrü 0–1
  const rise = (count, speed, width, height, colors) => {
    for (let i = 0; i < count; i++) {
      const phase = t * speed + i * 0.618;
      const life = phase % 1;
      const seed = (Math.floor(phase) % 997) * 17 + i;
      const x = Math.round(cx + (rand(seed) - 0.5) * width + Math.sin(life * 6 + i) * 2);
      const y = Math.round(cy + 14 - life * height);
      const size = life < 0.5 ? 2 : 1;
      ctx.globalAlpha = Math.min(1, life * 5, (1 - life) * 2);
      ctx.fillStyle = colors[Math.min(colors.length - 1, Math.floor(life * colors.length))];
      ctx.fillRect(x, y, size, size);
    }
    ctx.globalAlpha = 1;
  };
  // Kilidin çevresinde eğik yörüngede dönen yıldızlar
  const orbit = (count, speed, rx, ry, colors) => {
    for (let i = 0; i < count; i++) {
      const a = t * speed + (i / count) * Math.PI * 2;
      const near = Math.sin(a) * 0.5 + 0.5; // öndekiler büyük ve parlak
      ctx.globalAlpha = 0.45 + near * 0.55;
      ctx.fillStyle = colors[i % colors.length];
      star(ctx, Math.round(cx + Math.cos(a) * rx), Math.round(cy + 2 + Math.sin(a) * ry), near > 0.5 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
  };
  switch (id) {
    case ITEM_ID.OBSIDIAN_LOCK:
      rise(9, 0.45, 40, 44, ['#6d1fd1', '#b04dff', '#e3b8ff']);
      break;
    case ITEM_ID.STAR_LOCK:
      orbit(6, 1.1, 24, 11, ['#ffe680', '#ffffff', '#ffc53d']);
      rise(4, 0.35, 44, 40, ['#ffffff', '#fff1b0']);
      break;
    case ITEM_ID.OPAL_LOCK:
      orbit(5, 0.8, 23, 11, ['#ffc9f3', '#c9ffd8', '#bfe3ff', '#fff3b8', '#e0c8ff']);
      rise(8, 0.4, 42, 42, ['#ffd6f5', '#cfeaff', '#ffffff']);
      break;
    case ITEM_ID.DRAGON_LOCK:
      rise(22, 0.95, 38, 46, ['#fff1a8', '#ffc22e', '#ff7a1a', '#d92b14']);
      break;
    case ITEM_ID.DIAMOND_LOCK:
      for (let i = 0; i < 6; i++) { // dönen ışık huzmeleri
        const a = t * 0.5 + (i / 6) * Math.PI * 2;
        ctx.globalAlpha = 0.13 + 0.06 * Math.sin(t * 2 + i);
        ctx.fillStyle = i % 2 ? '#d9fbff' : '#8fe6ff';
        ctx.beginPath();
        ctx.moveTo(cx, cy + 3);
        ctx.lineTo(cx + Math.cos(a - 0.16) * 40, cy + 3 + Math.sin(a - 0.16) * 40);
        ctx.lineTo(cx + Math.cos(a + 0.16) * 40, cy + 3 + Math.sin(a + 0.16) * 40);
        ctx.fill();
      }
      orbit(8, 0.9, 26, 12, ['#ffffff', '#9ff0ff', '#ffc9f3', '#c9ffd8']);
      rise(6, 0.5, 44, 44, ['#ffffff', '#bff4ff']);
      break;
    default:
  }
  ctx.restore();
}

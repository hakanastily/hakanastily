import { createOffscreen } from './PixelMatrix.js';
import { THEMES, mixHex } from './WeatherArt.js';

/**
 * Hava makinesi: çelik gövde, ekranında verdiği havanın küçük resmi (22×15 piksel), altta ışık ve düğmeler.
 * Çalışırken ekran aydınlık ve ışık yeşil, kapalıyken ekran sönük ve ışık kırmızıdır.
 */
const W = 22, H = 15;

// Ekrandaki resim. r(x, y, en, boy, renk), disc(x, y, yarıçap, renk)
const hills = (r, far, near) => {
  [8, 7, 6, 6, 7, 8, 9, 9, 8, 7, 6, 5, 5, 6, 7, 8, 8, 7, 6, 6, 7, 8].forEach((y, x) => r(x, y + 2, 1, H, far));
  [12, 12, 11, 11, 11, 11, 12, 12, 12, 13, 13, 13, 12, 12, 11, 11, 11, 11, 11, 12, 12, 12].forEach((y, x) => r(x, y, 1, H, near));
};
const cloud = (r, x, y, c, d) => { r(x + 2, y, 4, 1, c); r(x + 1, y + 1, 7, 1, c); r(x, y + 2, 9, 1, c); r(x, y + 3, 9, 1, d); };
const stars = (r, c) => [[2, 2], [7, 4], [12, 1], [19, 5], [5, 7]].forEach(([x, y]) => r(x, y, 1, 1, c));
const SCREEN = {
  sunny: (r, disc) => { disc(16, 4, 3, '#ffe88f'); cloud(r, 2, 3, '#ffffff', '#c3e8ff'); },
  night: (r, disc) => { disc(16, 4, 3, '#dde6f4'); r(15, 3, 1, 1, '#a9b9d6'); r(17, 5, 1, 1, '#a9b9d6'); stars(r, '#fffce0'); },
  rainy: (r) => { cloud(r, 2, 1, '#dbe4ea', '#aab8c2'); cloud(r, 11, 2, '#dbe4ea', '#aab8c2'); [[4, 6], [8, 7], [13, 7], [17, 7], [6, 10], [11, 10], [16, 11]].forEach(([x, y]) => r(x, y, 1, 2, '#d3effc')); },
  spooky: (r, disc) => { disc(15, 5, 4, '#f19a45'); r(5, 4, 1, 9, '#120a20'); r(3, 5, 2, 1, '#120a20'); r(6, 6, 2, 1, '#120a20'); r(8, 5, 1, 1, '#120a20'); r(13, 5, 2, 1, '#120a20'); r(16, 5, 2, 1, '#120a20'); r(15, 6, 1, 1, '#120a20'); },
  snowy: (r) => { r(10, 2, 1, 9, '#ffffff'); r(6, 6, 9, 1, '#ffffff'); [[7, 3], [8, 4], [12, 4], [13, 3], [7, 9], [8, 8], [12, 8], [13, 9]].forEach(([x, y]) => r(x, y, 1, 1, '#ffffff')); r(2, 3, 1, 1, '#ffffff'); r(18, 2, 1, 1, '#ffffff'); r(18, 9, 1, 1, '#ffffff'); },
  sunset: (r, disc) => disc(11, 8, 5, '#ffdb8e'),
  galaxy: (r, disc) => { stars(r, '#ffffff'); disc(12, 7, 3, '#f0a07a'); r(6, 8, 4, 1, '#f0d0a0'); r(15, 6, 4, 1, '#f0d0a0'); r(10, 7, 6, 1, '#f0d0a0'); },
  warp: (r) => [[1, 2, 7], [12, 3, 9], [5, 6, 12], [0, 9, 6], [11, 10, 8], [4, 13, 9]].forEach(([x, y, w], i) => r(x, y, w, 1, i % 2 ? '#8cdcfa' : '#e8faff')),
  midnight_purple: (r, disc) => { stars(r, '#ecdcff'); disc(15, 5, 3, '#f3e6ff'); disc(17, 4, 2, '#5a3186'); r(1, 5, 9, 1, '#b06cf0'); r(3, 4, 5, 1, '#7f4fc0'); },
  autumn: (r, disc) => { r(10, 8, 2, 6, '#5a3a24'); disc(11, 5, 4, '#d9652d'); disc(10, 4, 2, '#e5a035'); r(3, 4, 2, 1, '#bb4630'); r(17, 9, 2, 1, '#e5a035'); r(4, 10, 2, 1, '#d9652d'); },
  harvest_moon: (r, disc) => { disc(11, 6, 5, '#f8c04f'); r(9, 4, 2, 2, '#e3a23f'); r(13, 7, 2, 1, '#e3a23f'); for (let x = 0; x < W; x += 2) r(x, 10 + (x % 4) / 2, 1, 4, '#ecc15c'); },
  valentine: (r) => { [[6, 3, 4], [12, 3, 4], [5, 4, 12], [5, 5, 12], [6, 6, 10], [7, 7, 8], [8, 8, 6], [9, 9, 4], [10, 10, 2]].forEach(([x, y, w]) => r(x, y, w, 1, '#e8567f')); r(7, 4, 2, 1, '#ffd9e4'); },
  st_patrick: (r) => { [[9, 2], [5, 6], [13, 6]].forEach(([x, y]) => { r(x, y, 4, 4, '#2f9a4b'); r(x, y, 2, 2, '#8fe39a'); }); r(10, 10, 2, 4, '#2b7a3e'); },
  beach: (r, disc) => { disc(17, 3, 2, '#ffe88f'); r(0, 9, W, 3, '#2c97c6'); r(0, 11, W, 4, '#ecd398'); r(7, 4, 1, 8, '#a87443'); r(3, 4, 9, 1, '#2f8f4e'); r(5, 3, 5, 1, '#4fbf67'); r(2, 5, 2, 1, '#2f8f4e'); r(11, 5, 2, 1, '#2f8f4e'); },
  city: (r) => [[1, 6, 4], [6, 3, 5], [12, 7, 4], [17, 4, 4]].forEach(([x, y, w]) => { r(x, y, w, H, '#1d1a3c'); for (let wy = y + 1; wy < H - 1; wy += 2) for (let wx = x + 1; wx < x + w - 1; wx += 2) r(wx, wy, 1, 1, (wx + wy) % 3 ? '#ffd66b' : '#6fe3f5'); }),
  underwater: (r) => { r(8, 5, 6, 5, '#f5a24a'); r(7, 6, 8, 3, '#f5a24a'); r(15, 5, 2, 2, '#d9702f'); r(15, 8, 2, 2, '#d9702f'); r(9, 6, 1, 1, '#2a1a1a'); r(3, 3, 1, 1, '#e0f8ff'); r(5, 1, 1, 1, '#e0f8ff'); r(18, 11, 1, 4, '#2f7d5c'); r(3, 10, 1, 5, '#2f7d5c'); },
  matrix: (r) => [[2, 1, 6], [5, 5, 8], [8, 0, 5], [11, 3, 9], [14, 7, 6], [17, 1, 7], [20, 5, 8]].forEach(([x, y, n]) => { for (let i = 0; i < n; i++) if ((i + x) % 4) r(x, y + i, 1, 1, i === n - 1 ? '#d7ffe0' : '#4ade80'); }),
  ghost: (r) => { r(8, 2, 6, 1, '#e9fff7'); r(7, 3, 8, 8, '#e9fff7'); r(7, 11, 2, 1, '#e9fff7'); r(10, 11, 2, 1, '#e9fff7'); r(13, 11, 2, 1, '#e9fff7'); r(9, 5, 1, 2, '#2b5552'); r(12, 5, 1, 2, '#2b5552'); },
  party: (r, disc) => { r(11, 0, 1, 2, '#c9bfe0'); disc(11, 6, 4, '#b9c4ea'); [[9, 4], [13, 5], [10, 7], [12, 9], [8, 6]].forEach(([x, y], i) => r(x, y, 1, 1, i % 2 ? '#f5a9d0' : '#ffffff')); [[2, 3, '#facc15'], [4, 9, '#22d3ee'], [18, 3, '#4ade80'], [19, 9, '#f43f5e'], [3, 6, '#f43f5e'], [17, 11, '#facc15']].forEach(([x, y, c]) => r(x, y, 1, 2, c)); },
  volcanic: (r) => { for (let y = 5; y < H; y++) r(11 - (y - 3), y, (y - 3) * 2, 1, '#6e3d3c'); r(9, 5, 4, 1, '#ffc04a'); r(10, 6, 1, 5, '#ee5f26'); r(12, 6, 1, 7, '#ee5f26'); r(10, 2, 1, 2, '#ffc04a'); r(13, 1, 1, 2, '#ee5f26'); r(7, 3, 1, 1, '#ee5f26'); },
};
const NO_HILLS = new Set(['warp', 'galaxy', 'matrix', 'beach', 'city', 'volcanic', 'valentine', 'st_patrick', 'snowy']);

/** Makinenin 32×32 görseli. on: çalışıyor mu. */
export function drawWeatherMachine(weather, on = true) {
  const c = createOffscreen(32, 32);
  const x = c.getContext('2d');
  const th = THEMES[weather];
  const box = (bx, by, w, h, col) => { x.fillStyle = col; x.fillRect(bx, by, w, h); };
  // Gövde
  box(0, 0, 32, 32, '#22262c');
  box(1, 1, 30, 30, '#8a939d');
  box(1, 1, 30, 1, '#bcc4cc');
  box(1, 1, 1, 30, '#bcc4cc');
  box(1, 30, 30, 1, '#59616b');
  box(30, 1, 1, 30, '#59616b');
  // Ekran çerçevesi
  box(3, 3, 26, 19, '#59616b');
  box(4, 4, 24, 17, '#22262c');

  x.save();
  x.translate(5, 5);
  x.beginPath();
  x.rect(0, 0, W, H);
  x.clip();
  const r = (px, py, w, h, col) => box(px, py, w, h, on ? col : mixHex(col, '#1b2027', 0.72));
  const disc = (cx, cy, rad, col) => {
    for (let dy = -rad; dy <= rad; dy++) {
      const hw = Math.round(Math.sqrt((rad + 0.3) ** 2 - dy * dy) - 0.2);
      r(cx - hw, cy + dy, hw * 2 + 1, 1, col);
    }
  };
  for (let y = 0; y < H; y += 3) r(0, y, W, 3, mixHex(th.sky[0], th.sky[1], y / 12));
  const late = ['rainy', 'spooky', 'underwater', 'ghost', 'party', 'harvest_moon', 'autumn'].includes(weather); // öndeki resim tepelerin üstünde
  const land = () => { if (!NO_HILLS.has(weather)) hills(r, th.mid.color, th.near.color); };
  if (late) land();
  SCREEN[weather](r, disc);
  if (!late) land();
  x.restore();

  // Işık, düğmeler ve hoparlör
  box(4, 24, 5, 5, '#22262c');
  box(5, 25, 3, 3, on ? '#4fe07a' : '#a63a3f');
  box(5, 25, 1, 1, on ? '#d2ffdc' : '#e08a8c');
  for (let n = 0; n < 4; n++) box(12 + n * 2, 25, 1, 3, '#59616b');
  box(22, 24, 6, 5, '#22262c');
  box(23, 25, 4, 3, '#d5dbe1');
  box(on ? 25 : 23, 25, 2, 3, '#59616b');
  return c;
}

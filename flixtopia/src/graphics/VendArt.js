import { createOffscreen } from './PixelMatrix.js';

/** Satılan eşyanın camın içindeki yeri (16×16). */
export const VEND_SLOT = [8, 8];

/** Otomat: çizgili tente, geniş cam, altta ışık, alma gözü ve bozuk para yuvası. Stok varken ışık yeşil, yoksa kırmızıdır. */
export function drawVend(on) {
  const c = createOffscreen(32, 32);
  const x = c.getContext('2d');
  const box = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
  // Gövde
  box(3, 4, 26, 28, '#123b42');
  box(4, 5, 24, 26, '#2f8f8a');
  box(4, 5, 1, 26, '#55b8ab');
  box(27, 5, 1, 26, '#1f6a6c');
  box(4, 30, 24, 1, '#1f6a6c');
  // Cam
  box(5, 7, 22, 18, '#123b42');
  box(6, 8, 20, 16, '#24404f');
  box(6, 8, 20, 1, '#1a303d');
  box(6, 23, 20, 1, '#7f95a1');
  for (let n = 0; n < 4; n++) { box(9 - n, 9 + n, 1, 1, '#4f7485'); box(25 - n, 19 + n, 1, 1, '#4f7485'); }
  // Tente: yedi şerit, iki uçta aynı renk
  box(1, 0, 30, 7, '#4a2417');
  for (let n = 0; n < 7; n++) {
    const [main, light, dark] = n % 2 ? ['#f5e6c4', '#fff6df', '#cdb88e'] : ['#e8793a', '#f9a05c', '#b9542a'];
    box(2 + n * 4, 1, 4, 4, main);
    box(2 + n * 4, 1, 4, 1, light);
    box(2 + n * 4, 5, 4, 1, dark);
    box(2 + n * 4, 6, 1, 1, '#4a2417');
  }
  // Alt pano
  box(5, 26, 4, 4, '#123b42');
  box(6, 27, 2, 2, on ? '#4fe07a' : '#a63a3f');
  box(6, 27, 1, 1, on ? '#d2ffdc' : '#e08a8c');
  box(10, 26, 12, 4, '#123b42');
  box(11, 27, 10, 2, '#0b2429');
  box(11, 29, 10, 1, '#7f95a1');
  box(23, 26, 4, 4, '#8a5a17');
  box(24, 26, 2, 3, '#f6c92b');
  box(24, 27, 2, 1, '#4a2f0b');
  return c;
}

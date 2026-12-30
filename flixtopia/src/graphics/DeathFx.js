/**
 * Ölüm efekti: karakter kızarıp titrer, sonra kendi piksellerine dağılır.
 * Kendi oyuncumuz ve uzaktaki oyuncular aynı kodu kullanır; durum `dying` alanında durur.
 */
const FLASH = 0.22; // kızarma süresi
export const DEATH_TIME = 1; // yeniden doğana kadar geçen süre

// Karakterin fotoğrafı; ayakların ortası (OX, OY) noktasındadır, 1 piksel = 1 dünya birimi
const W = 128, H = 96, OX = 64, OY = 80;
const PIECE = 3;
const MAX_PIECES = 110; // parçacık havuzunun tamamını doldurmasın

const surface = () => Object.assign(document.createElement('canvas'), { width: W, height: H });

/** ch: x, y, w, h ve çizim bilgisi. */
export function startDeath(renderer, ch, nowSec) {
  const x = Math.round(ch.x + ch.w / 2);
  const y = Math.round(ch.y + ch.h);
  const body = surface();
  const ctx = body.getContext('2d', { willReadFrequently: true });
  ctx.translate(OX, OY);
  renderer.drawBody(ctx, ch, x, y, nowSec);

  const red = surface();
  const tint = red.getContext('2d');
  tint.drawImage(body, 0, 0);
  tint.globalCompositeOperation = 'source-atop';
  tint.fillStyle = '#ff3b30';
  tint.fillRect(0, 0, W, H);
  return { t: 0, x, y, body, red, burst: false };
}

/** Parçalanma anında true döner. */
export function updateDeath(d, dt, particles) {
  d.t += dt;
  if (d.burst || d.t < FLASH) return false;
  d.burst = true;

  const px = d.body.getContext('2d').getImageData(0, 0, W, H).data;
  const pieces = [];
  for (let y = 1; y < H; y += PIECE) {
    for (let x = 1; x < W; x += PIECE) {
      const i = (y * W + x) * 4;
      if (px[i + 3] > 100) pieces.push([x, y, `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`]);
    }
  }
  const keep = Math.min(1, MAX_PIECES / pieces.length);
  for (const [x, y, color] of pieces) {
    if (Math.random() > keep) continue;
    // Parça, gövdenin ortasından kendi yönüne savrulur
    const angle = Math.atan2(y - (OY - 14), x - OX) + (Math.random() - 0.5) * 0.7;
    const speed = 35 + Math.random() * 105;
    const life = 0.5 + Math.random() * 0.4;
    particles._emit('square', d.x + x - OX, d.y + y - OY, Math.cos(angle) * speed, Math.sin(angle) * speed - 90, PIECE, color, life, life, 420);
  }
  return true;
}

export function drawDeath(ctx, d) {
  if (d.burst) return;
  const k = d.t / FLASH;
  const x = d.x - OX + Math.round(Math.sin(d.t * 95) * 2);
  const y = d.y - OY;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(d.body, x, y);
  ctx.globalAlpha = 0.35 + k * 0.5;
  ctx.drawImage(d.red, x, y);
  ctx.restore();
}

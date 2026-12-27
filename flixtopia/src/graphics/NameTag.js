import { NAME_COLORS } from '../systems/NameLook.js';

export const NAME_FONT = '9px "Monocraft Isim", monospace';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Renk dizisinde p konumundaki ara renk; dizi başa sarar. */
function flow(colors, p) {
  const at = ((p % colors.length) + colors.length) % colors.length;
  const i = Math.floor(at);
  const a = rgb(colors[i]);
  const b = rgb(colors[(i + 1) % colors.length]);
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * (at - i))).join(',')})`;
}
const noise = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

const HEART = [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]];
/** Harflerin çevresindeki parçacıklar: adet, hız ve çizim (x, isim taban çizgisi, 0–1 ömür, tohum). */
const PARTICLES = {
  sparkle: [5, 0.9, (ctx, x, y, life, seed) => {
    const py = Math.round(y - noise(seed + 0.5) * 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, py, 1, 1);
    if (life > 0.3 && life < 0.7) {
      ctx.fillRect(x - 1, py, 3, 1);
      ctx.fillRect(x, py - 1, 1, 3);
    }
  }],
  flame: [12, 1.5, (ctx, x, y, life) => {
    ctx.fillStyle = life < 0.35 ? '#ffe14d' : life < 0.7 ? '#ff9d1e' : '#ff4326';
    ctx.fillRect(x, Math.round(y - 5 - life * 9), 1, life < 0.5 ? 2 : 1);
  }],
  hearts: [4, 0.55, (ctx, x, y, life, seed) => {
    ctx.globalAlpha = Math.min(1, (1 - life) * 2.5);
    ctx.fillStyle = seed % 2 ? '#ff5d7e' : '#ff9ac0';
    const hx = x + Math.round(Math.sin(life * 6 + seed));
    const hy = Math.round(y - 5 - life * 13);
    for (const [a, b] of HEART) ctx.fillRect(hx + a, hy + b, 1, 1);
  }],
  snow: [9, 0.4, (ctx, x, y, life, seed) => {
    ctx.globalAlpha = Math.min(1, (1 - life) * 3);
    ctx.fillStyle = seed % 3 ? '#ffffff' : '#bfe6ff';
    ctx.fillRect(x + Math.round(Math.sin(life * 7 + seed) * 1.5), Math.round(y - 15 + life * 17), 1, 1);
  }],
};

/** İsmin üstünden çakan kısa şimşek. */
function drawLightning(ctx, width, y, t) {
  const phase = t * 1.1;
  if (phase % 1 > 0.28) return;
  const seed = (Math.floor(phase) % 997) * 31 + Math.floor((phase % 1) * 14) * 7;
  let py = Math.round(y - 4 + (noise(seed) - 0.5) * 6);
  for (let x = Math.round(-width / 2 - 2), i = 1; x < width / 2 + 2; x += 3, i++) {
    const next = Math.round(y - 4 + (noise(seed + i) - 0.5) * 10);
    ctx.fillStyle = '#8fdcff';
    ctx.fillRect(x, Math.min(py, next), 1, Math.abs(next - py) + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, next, 3, 1);
    py = next;
  }
}

/** İsmi x = 0 ekseninde, görünen harflerine göre tam ortalar. Yazının genişliğini döndürür. */
export function drawNameTag(ctx, text, y, baseColor, look, t) {
  if (!text) return 0;
  ctx.save();
  ctx.font = NAME_FONT;
  ctx.letterSpacing = '-0.5px'; // isimde harf arası biraz dar
  ctx.textAlign = 'left';
  const box = ctx.measureText(text);
  const width = box.actualBoundingBoxRight + box.actualBoundingBoxLeft;
  const left = (box.actualBoundingBoxLeft - box.actualBoundingBoxRight) / 2;
  const colors = NAME_COLORS[look?.color]?.[1] || [baseColor];
  const has = (e) => Boolean(look?.effects?.includes(e));
  const step = ctx.measureText('MM').width - ctx.measureText('M').width;
  const single = colors.length === 1 && !has('wave') && !has('shake');
  if (has('pulse')) { // alt kenarı sabit kalır, kafanın üstüne inmez
    const size = 1 + 0.14 * Math.sin(t * 3.2);
    ctx.translate(0, y);
    ctx.scale(size, size);
    ctx.translate(0, -y);
  }
  const jolt = Math.floor(t * 16) % 997;
  const letters = (dx, dy, color) => {
    if (color) ctx.fillStyle = color;
    if (single) {
      ctx.fillText(text, left + dx, y + dy);
      return;
    }
    for (let i = 0; i < text.length; i++) {
      if (!color) ctx.fillStyle = flow(colors, i * 0.45 - t * 1.6);
      const lift = has('wave') ? Math.sin(t * 5 - i * 0.7) * 1.3 : 0;
      const sx = has('shake') ? (noise(jolt + i * 7) - 0.5) * 1.4 : 0;
      const sy = has('shake') ? (noise(jolt + i * 7 + 3) - 0.5) * 1.4 : 0;
      ctx.fillText(text[i], left + i * step + dx + sx, y + dy + lift + sy);
    }
  };

  if (has('glow')) {
    ctx.globalAlpha = 0.16 + 0.12 * Math.sin(t * 3);
    for (const d of [1, 2]) for (const [a, b] of [[-d, 0], [d, 0], [0, -d], [0, d]]) letters(a, b, single ? colors[0] : null);
    ctx.globalAlpha = 1;
  }
  letters(1, 1, 'rgba(0, 0, 0, 0.88)');
  letters(0, 0, single ? colors[0] : null);

  if (has('shine')) { // harflerin üstünden soldan sağa geçen eğik ışık
    const at = -width / 2 - 8 + ((t * 0.45) % 1) * (width + 40);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(at + 5, y - 12);
    ctx.lineTo(at + 11, y - 12);
    ctx.lineTo(at + 5, y + 4);
    ctx.lineTo(at - 1, y + 4);
    ctx.clip();
    ctx.globalAlpha = 0.85;
    letters(0, 0, '#ffffff');
    ctx.restore();
  }
  if (has('lightning')) drawLightning(ctx, width, y, t);
  for (const [key, [count, speed, draw]] of Object.entries(PARTICLES)) {
    if (!has(key)) continue;
    for (let i = 0; i < count; i++) {
      const phase = t * speed + i * 0.37;
      const seed = (Math.floor(phase) % 997) * 13 + i;
      draw(ctx, Math.round((noise(seed) - 0.5) * (width + 6)), y, phase % 1, seed);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  return has('pulse') ? width * 1.14 : width; // yandaki simge büyüyen isme değmez
}

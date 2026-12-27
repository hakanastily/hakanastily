/**
 * PixelMatrix.js
 * Offscreen Canvas önbellekli 32×32 & 48×48 piksel sanat derleyicisi.
 * Tüm çizimler tam piksel koordinatlarında (imageSmoothingEnabled = false) yapılır,
 * açılışta bir kez önbelleğe alınır ve 60 FPS'te doğrudan canvas'a kopyalanır.
 */

export function createOffscreen(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function shadeHex(hex, factor) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return hex || '#888888';
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const num = parseInt(h, 16);
  const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

export function compileMatrix(rows, palette, opts = {}) {
  const scale = opts.scale || 1;
  const flipX = Boolean(opts.flipX);
  const autoOutline = opts.autoOutline || null;

  const h = rows.length;
  const w = rows.reduce((max, r) => Math.max(max, r.length), 0);
  const c = createOffscreen(w * scale, h * scale);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const isFilled = (x, y) => {
    if (y < 0 || y >= h || x < 0 || x >= rows[y].length) return false;
    const ch = rows[y][x];
    return ch !== '.' && ch !== ' ' && Boolean(palette[ch]);
  };

  if (autoOutline) {
    ctx.fillStyle = autoOutline;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (isFilled(x, y)) continue;
        if (isFilled(x - 1, y) || isFilled(x + 1, y) || isFilled(x, y - 1) || isFilled(x, y + 1)) {
          const dx = flipX ? w - 1 - x : x;
          ctx.fillRect(dx * scale, y * scale, scale, scale);
        }
      }
    }
  }

  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      const dx = flipX ? w - 1 - x : x;
      ctx.fillStyle = col;
      ctx.fillRect(dx * scale, y * scale, scale, scale);
    }
  }
  return c;
}

export function drawMatrixToCtx(ctx, rows, palette, ox = 0, oy = 0, scale = 2) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
    }
  }
}

/**
 * PixelCanvas: 32×32 ve 48×48 gerçek piksel-art çizim tuvali.
 * Her piksel ayrı ayrı tamponda tutulur; çizim bittikten sonra
 * 1 piksellik keskin koyu dış kontur (applyOutline) otomatik basılır
 * ve tek seferde Offscreen Canvas'a dönüştürülür.
 */
export class PixelCanvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.grid = new Array(w * h).fill(null);
  }

  inBounds(x, y) {
    return x >= 0 && x < this.w && y >= 0 && y < this.h;
  }

  set(x, y, color) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!this.inBounds(ix, iy)) return;
    this.grid[iy * this.w + ix] = color;
  }

  get(x, y) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!this.inBounds(ix, iy)) return null;
    return this.grid[iy * this.w + ix];
  }

  clear(x, y) {
    this.set(x, y, null);
  }

  rect(x, y, w, h, color) {
    for (let py = y; py < y + h; py++) {
      for (let px = x; px < x + w; px++) {
        this.set(px, py, color);
      }
    }
  }

  // Tam piksel Bresenham çizgisi (kalınlık destekli)
  line(x0, y0, x1, y1, color, thickness = 1) {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      if (thickness <= 1) {
        this.set(ix0, iy0, color);
      } else {
        const r = Math.floor(thickness / 2);
        for (let oy = -r; oy <= r; oy++) {
          for (let ox = -r; ox <= r; ox++) {
            if (ox * ox + oy * oy <= r * r + 0.5) this.set(ix0 + ox, iy0 + oy, color);
          }
        }
      }
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; ix0 += sx; }
      if (e2 < dx) { err += dx; iy0 += sy; }
    }
  }

  // İkinci derece Bezier eğrisi (kavisli kanat kemerleri, saç tutamları, tırpan bıçağı)
  curve(x0, y0, cx, cy, x1, y1, color, thickness = 1, steps = 28) {
    let prevX = x0;
    let prevY = y0;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const nx = u * u * x0 + 2 * u * t * cx + t * t * x1;
      const ny = u * u * y0 + 2 * u * t * cy + t * t * y1;
      this.line(prevX, prevY, nx, ny, color, thickness);
      prevX = nx;
      prevY = ny;
    }
  }

  // Dolgulu tam piksel elips / daire
  ellipse(cx, cy, rx, ry, color) {
    const x0 = Math.floor(cx - rx);
    const x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry);
    const y1 = Math.ceil(cy + ry);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / (rx || 1);
        const ny = (y - cy) / (ry || 1);
        if (nx * nx + ny * ny <= 1.0) this.set(x, y, color);
      }
    }
  }

  // Dolu piksel çokgen (tüy uçları, yarasa membranı, taç dişleri, pelerin dalgaları)
  polygon(points, color) {
    if (!points || points.length < 3) return;
    let minY = this.h;
    let maxY = 0;
    for (const [, y] of points) {
      if (y < minY) minY = Math.floor(y);
      if (y > maxY) maxY = Math.ceil(y);
    }
    minY = Math.max(0, minY);
    maxY = Math.min(this.h - 1, maxY);

    for (let y = minY; y <= maxY; y++) {
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[(i + 1) % points.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          const t = (y - y1) / (y2 - y1);
          xs.push(x1 + t * (x2 - x1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length; i += 2) {
        if (xs[i + 1] === undefined) break;
        const start = Math.round(xs[i]);
        const end = Math.round(xs[i + 1]);
        for (let x = start; x <= end; x++) this.set(x, y, color);
      }
    }
  }

  // Yatay simetri kopyalama (sol yarıyı sağa veya merkezi çift kanat için)
  mirrorHorizontal(axisX = null) {
    const mid = axisX !== null ? axisX : (this.w - 1) / 2;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < Math.floor(this.w / 2); x++) {
        const col = this.get(x, y);
        if (col !== null) {
          const mx = Math.round(mid * 2 - x);
          if (this.inBounds(mx, y) && this.get(mx, y) === null) {
            this.set(mx, y, col);
          }
        }
      }
    }
  }

  // 1 piksellik keskin koyu dış kontur (4-komşuluk Growtopia pixel outline)
  applyOutline(outlineColor = '#111827') {
    const toOutline = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y) !== null) continue;
        if (
          this.get(x - 1, y) !== null ||
          this.get(x + 1, y) !== null ||
          this.get(x, y - 1) !== null ||
          this.get(x, y + 1) !== null
        ) {
          toOutline.push([x, y]);
        }
      }
    }
    for (const [x, y] of toOutline) {
      this.set(x, y, outlineColor);
    }
  }

  toCanvas(scale = 1) {
    const c = createOffscreen(this.w * scale, this.h * scale);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const col = this.grid[y * this.w + x];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    return c;
  }
}

/**
 * Bir sprite canvas'ını otomatik kırpıp (trim) ortalayarak 32×32 keskin envanter ikonu üretir.
 */
export function fitToIcon32(srcCanvas) {
  const icon = createOffscreen(32, 32);
  if (!srcCanvas) return icon;
  const sctx = srcCanvas.getContext('2d');
  const { width: sw, height: sh } = srcCanvas;
  const data = sctx.getImageData(0, 0, sw, sh).data;

  let minX = sw;
  let minY = sh;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (data[(y * sw + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }
  if (!found) return icon;

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const maxDim = Math.max(bw, bh);
  const target = 28;
  const ratio = Math.min(2, target / maxDim);
  const dw = Math.max(1, Math.round(bw * ratio));
  const dh = Math.max(1, Math.round(bh * ratio));
  const dx = Math.floor((32 - dw) / 2);
  const dy = Math.floor((32 - dh) / 2);

  const ictx = icon.getContext('2d');
  ictx.imageSmoothingEnabled = false;
  ictx.drawImage(srcCanvas, minX, minY, bw, bh, dx, dy, dw, dh);
  return icon;
}

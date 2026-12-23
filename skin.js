// hakanastily.com skinleri: kart sırtları, okey ıstakaları ve masaları, Kızma Birader tahtaları ve üsleri.
// Bütün desenler burada kodla çizilir, resim dosyası yoktur. Adlar ve fiyatlar en alttaki ITEMS listesindedir;
// fiyat değişirse api/hesap.mjs içindeki ITEMS de aynı olmalıdır (parayı sunucu keser).
window.SKIN = (() => {
  const W = window, D = document, TAU = Math.PI * 2, PI = Math.PI;
  let c = null; // o an çizilen tuval

  // ==================== ÇİZİM TAKIMI ====================
  const seed = n => () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };
  const on = (ctx, fn) => { const old = c; c = ctx; c.save(); try { fn(); } finally { c.restore(); c = old; } };
  const at = (x, y, s, r, fn, fx = 1) => { c.save(); c.translate(x, y); if (r) c.rotate(r); c.scale(s * fx, s); fn(); c.restore(); };
  const lin = (x0, y0, x1, y1, L) => { const g = c.createLinearGradient(x0, y0, x1, y1); L.forEach((v, i) => (Array.isArray(v) ? g.addColorStop(v[0], v[1]) : g.addColorStop(i / (L.length - 1), v))); return g; };
  const rad = (x, y, r0, r1, L) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); L.forEach((v, i) => (Array.isArray(v) ? g.addColorStop(v[0], v[1]) : g.addColorStop(i / (L.length - 1), v))); return g; };
  const box = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const paint = (f, s, w) => { if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w || 2; c.stroke(); } };
  const dot = (x, y, r, f, s, w) => { c.beginPath(); c.arc(x, y, r, 0, TAU); paint(f, s, w); };
  const oval = (x, y, rx, ry, rot, f, s, w) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); paint(f, s, w); };
  const poly = (L, f, s, w) => { c.beginPath(); L.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); paint(f, s, w); };
  const line = (L, s, w) => { c.beginPath(); L.forEach(p => c.lineTo(p[0], p[1])); c.strokeStyle = s; c.lineWidth = w; c.stroke(); };
  const P = {}; const path = (d, f, s, w) => { const p = P[d] || (P[d] = new Path2D(d)); if (f) { c.fillStyle = f; c.fill(p); } if (s) { c.strokeStyle = s; c.lineWidth = w || 2; c.stroke(p); } };
  const glow = (col, b, fn) => { c.save(); c.shadowColor = col; c.shadowBlur = b; fn(); c.restore(); };
  const star = (x, y, r, n, k, rot, f, s, w) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (rot || 0) + i * PI / n - PI / 2, q = i % 2 ? r * k : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); paint(f, s, w); };

  // FLIX yazısı: yazı tipine bağlı kalmasın diye harfler yol olarak çizilir
  const FLIX = [['M0 0H64V25H29V40H58V64H29V100H0Z', 0], ['M0 0H29V75H62V100H0Z', 72], ['M0 0H29V100H0Z', 142], ['M0 0H33L46 29L60 0H92L63 49L95 100H61L45 69L29 100H-4L29 49Z', 180]];
  const logo = (x, y, w, o = {}) => at(x, y, w / 276, o.rot ?? -0.3, () => {
    c.transform(1, 0, -0.1, 1, 5, 0); c.lineJoin = 'round'; const e = o.edge || '#111', each = fn => FLIX.forEach(([d, dx], i) => { c.save(); c.translate(dx - 138, -50 + (i - 1.5) * (o.step || 0)); fn(d); c.restore(); });
    const n = o.deep ?? 9; if (n) for (let k = n; k > 0; k--) { c.save(); c.translate(-k * 0.9, k * 1.1); each(d => path(d, o.shade || e, o.shade || e, 24)); c.restore(); }
    each(d => path(d, e, e, 24)); if (o.rim) each(d => path(d, o.rim, o.rim, 11)); if (o.rim2) each(d => path(d, o.rim2, o.rim2, 4));
    each(d => { c.fillStyle = lin(0, 0, 0, 100, o.fill || ['#ffe45c', '#ffb81c']); c.fill(P[d] || new Path2D(d)); if (o.shine) { c.save(); c.clip(P[d]); c.fillStyle = o.shine; c.beginPath(); c.ellipse(40, 0, 90, 38, 0, 0, TAU); c.fill(); c.restore(); } });
  });

  // ==================== HAZIR ŞEKİLLER ====================
  const K = (() => {
    const rng = n => {
      let s = (Math.abs(Math.floor(n)) % 2147483646) || 1;
      return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    };

    const rr = (c, x, y, w, h, r) => {
      const k = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + k, y);
      c.lineTo(x + w - k, y);
      c.quadraticCurveTo(x + w, y, x + w, y + k);
      c.lineTo(x + w, y + h - k);
      c.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
      c.lineTo(x + k, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - k);
      c.lineTo(x, y + k);
      c.quadraticCurveTo(x, y, x + k, y);
      c.closePath();
    };

    const frame = (c, W, H, ins, lw, col, r = 0) => {
      c.save();
      c.strokeStyle = col;
      c.lineWidth = lw;
      r > 0 ? rr(c, ins, ins, W - ins * 2, H - ins * 2, r) : (c.beginPath(), c.rect(ins, ins, W - ins * 2, H - ins * 2));
      c.stroke();
      c.restore();
    };

    const sym = (c, W, H, draw) => {
      draw(c);
      c.save();
      c.translate(W / 2, H / 2);
      c.rotate(Math.PI);
      c.translate(-W / 2, -H / 2);
      draw(c);
      c.restore();
    };

    const star = (c, x, y, r, n = 5, k = 0.45, rot = 0) => {
      c.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const a = rot + (i * Math.PI) / n - Math.PI / 2;
        const q = i % 2 ? r * k : r;
        i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      c.closePath();
    };

    const sp4 = (c, x, y, r, fill = '#fff') => {
      c.save();
      c.translate(x, y);
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(0, -r);
      c.quadraticCurveTo(r * 0.14, -r * 0.14, r, 0);
      c.quadraticCurveTo(r * 0.14, r * 0.14, 0, r);
      c.quadraticCurveTo(-r * 0.14, r * 0.14, -r, 0);
      c.quadraticCurveTo(-r * 0.14, -r * 0.14, 0, -r);
      c.closePath();
      c.fill();
      c.restore();
    };

    const heart = (c, x, y, s, fill, stroke, lw = 2) => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.beginPath();
      c.moveTo(0, 12);
      c.bezierCurveTo(-18, 0, -19, -15, -8, -15);
      c.bezierCurveTo(-3, -15, 0, -10, 0, -7);
      c.bezierCurveTo(0, -10, 3, -15, 8, -15);
      c.bezierCurveTo(19, -15, 18, 0, 0, 12);
      c.closePath();
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
      c.restore();
    };

    const moon = (c, x, y, r, rot = 0, fill = '#fde68a', stroke = null, lw = 2) => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.beginPath();
      c.arc(0, 0, r, 0.88, Math.PI * 2 - 0.88, false);
      c.quadraticCurveTo(-r * 0.52, 0, Math.cos(0.88) * r, Math.sin(0.88) * r);
      c.closePath();
      c.fillStyle = fill;
      c.fill();
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
      c.restore();
    };

    const carbon = (c, x, y, w, h, s = 8) => {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.fillStyle = '#0d0e13';
      c.fillRect(x, y, w, h);
      for (let yy = y - s; yy < y + h + s; yy += s) {
        for (let xx = x - s; xx < x + w + s; xx += s) {
          const alt = ((Math.floor(xx / s) + Math.floor(yy / s)) & 1) === 0;
          const g = c.createLinearGradient(xx, yy, xx + s, yy + s);
          if (alt) {
            g.addColorStop(0, '#1f232c');
            g.addColorStop(0.5, '#151820');
            g.addColorStop(1, '#0c0d12');
          } else {
            g.addColorStop(0, '#12141a');
            g.addColorStop(0.5, '#262b36');
            g.addColorStop(1, '#101217');
          }
          c.fillStyle = g;
          c.fillRect(xx, yy, s, s * 0.85);
        }
      }
      c.restore();
    };

    const hazard = (c, x, y, w, h, sw = 12, c1 = '#facc15', c2 = '#111118') => {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.fillStyle = c2;
      c.fillRect(x, y, w, h);
      c.fillStyle = c1;
      const span = h + w + sw * 2;
      for (let i = -h; i < span; i += sw * 2) {
        c.beginPath();
        c.moveTo(x + i, y);
        c.lineTo(x + i + sw, y);
        c.lineTo(x + i + sw - h, y + h);
        c.lineTo(x + i - h, y + h);
        c.closePath();
        c.fill();
      }
      c.restore();
    };

    const checker = (c, x, y, w, h, sz = 10, c1 = '#f8fafc', c2 = '#111118') => {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      const cols = Math.ceil(w / sz);
      const rows = Math.ceil(h / sz);
      for (let r = 0; r < rows; r++) {
        for (let k = 0; k < cols; k++) {
          c.fillStyle = (r + k) % 2 ? c2 : c1;
          c.fillRect(x + k * sz, y + r * sz, sz, sz);
        }
      }
      c.restore();
    };

    const dots = (c, x, y, w, h, sp, r, col, stagger = true) => {
      c.save();
      c.fillStyle = col;
      for (let row = 0, yy = y; yy < y + h + sp; row++, yy += sp) {
        const ox = stagger && row % 2 ? sp / 2 : 0;
        for (let xx = x + ox; xx < x + w + sp; xx += sp) {
          c.beginPath();
          c.arc(xx, yy, r, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.restore();
    };

    const seigaiha = (c, x, y, w, h, r, bg, line, lw = 1.6) => {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.fillStyle = bg;
      c.fillRect(x, y, w, h);
      c.strokeStyle = line;
      c.lineWidth = lw;
      const rows = Math.ceil(h / (r * 0.5)) + 2;
      const cols = Math.ceil(w / (r * 2)) + 2;
      for (let ry = 0; ry < rows; ry++) {
        const cy = y + ry * r * 0.5;
        const ox = (ry % 2) * r;
        for (let cx = -1; cx < cols; cx++) {
          const px = x + cx * r * 2 + ox;
          c.fillStyle = bg;
          c.beginPath();
          c.arc(px, cy, r, Math.PI, 0, false);
          c.closePath();
          c.fill();
          for (let k = 1; k <= 4; k++) {
            c.beginPath();
            c.arc(px, cy, (r * k) / 4, Math.PI, 0, false);
            c.stroke();
          }
        }
      }
      c.restore();
    };

    const jpCloud = (c, x, y, s, fill, stroke, lw = 2.2) => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.beginPath();
      c.moveTo(-48, 12);
      c.bezierCurveTo(-56, 2, -46, -14, -30, -10);
      c.bezierCurveTo(-24, -26, 2, -30, 12, -12);
      c.bezierCurveTo(24, -22, 46, -12, 44, 6);
      c.bezierCurveTo(54, 14, 42, 26, 22, 20);
      c.quadraticCurveTo(0, 26, -24, 20);
      c.quadraticCurveTo(-40, 26, -48, 12);
      c.closePath();
      c.fillStyle = fill;
      c.fill();
      if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = lw;
        c.stroke();
        c.beginPath();
        c.arc(-8, -4, 9, 0.3, Math.PI * 1.45);
        c.stroke();
        c.beginPath();
        c.arc(24, 2, 7, -Math.PI * 0.4, Math.PI * 0.9);
        c.stroke();
      }
      c.restore();
    };

    const fluffyCloud = (c, x, y, s, fill = '#fff', shadow = null) => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      const drawShape = oy => {
        c.beginPath();
        c.arc(-28, 6 + oy, 18, 0, Math.PI * 2);
        c.arc(-10, -8 + oy, 22, 0, Math.PI * 2);
        c.arc(14, -4 + oy, 19, 0, Math.PI * 2);
        c.arc(32, 8 + oy, 15, 0, Math.PI * 2);
        c.rect(-28, 4 + oy, 60, 19);
      };
      if (shadow) { drawShape(4); c.fillStyle = shadow; c.fill(); }
      drawShape(0);
      c.fillStyle = fill;
      c.fill();
      c.restore();
    };

    const sakura = (c, x, y, r, rot = 0, col = '#ffb7cf', core = '#f43f5e') => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      for (let i = 0; i < 5; i++) {
        c.save();
        c.rotate((i * Math.PI * 2) / 5);
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(-r * 0.48, -r * 0.36, -r * 0.52, -r * 0.95, -r * 0.14, -r);
        c.lineTo(0, -r * 0.8);
        c.lineTo(r * 0.14, -r);
        c.bezierCurveTo(r * 0.52, -r * 0.95, r * 0.48, -r * 0.36, 0, 0);
        c.closePath();
        c.fill();
        c.restore();
      }
      c.fillStyle = core;
      c.beginPath();
      c.arc(0, 0, r * 0.16, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };

    const bow = (c, x, y, s, fill = '#ff6b9d', shade = '#db2777', line = '#7a1942') => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.strokeStyle = line;
      c.lineWidth = 2.4;
      c.lineJoin = 'round';
      [-1, 1].forEach(d => {
        c.fillStyle = shade;
        c.beginPath();
        c.moveTo(d * 6, 4);
        c.quadraticCurveTo(d * 20, 20, d * 24, 34);
        c.lineTo(d * 10, 26);
        c.lineTo(d * 4, 14);
        c.closePath();
        c.fill();
        c.stroke();

        c.fillStyle = fill;
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(d * 14, -22, d * 36, -16, d * 34, 4);
        c.bezierCurveTo(d * 32, 20, d * 12, 16, 0, 4);
        c.closePath();
        c.fill();
        c.stroke();

        c.fillStyle = 'rgba(255,255,255,0.45)';
        c.beginPath();
        c.ellipse(d * 16, -5, 7, 3, d * -0.25, 0, Math.PI * 2);
        c.fill();
      });
      c.fillStyle = fill;
      c.beginPath();
      c.ellipse(0, 1, 9, 8, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    };

    const strawberry = (c, x, y, s, rot = 0) => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.scale(s, s);
      c.fillStyle = '#fb4d72';
      c.strokeStyle = '#881337';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, -14);
      c.bezierCurveTo(18, -14, 16, 8, 0, 18);
      c.bezierCurveTo(-16, 8, -18, -14, 0, -14);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#fde68a';
      [[-6, -3], [6, -3], [0, 3], [-5, 7], [5, 7], [0, -6]].forEach(([sx, sy]) => {
        c.beginPath();
        c.ellipse(sx, sy, 1.3, 2, 0, 0, Math.PI * 2);
        c.fill();
      });
      c.fillStyle = '#4ade80';
      c.strokeStyle = '#14532d';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(0, -21);
      c.lineTo(3, -15);
      c.lineTo(11, -17);
      c.lineTo(6, -11);
      c.lineTo(0, -13);
      c.lineTo(-6, -11);
      c.lineTo(-11, -17);
      c.lineTo(-3, -15);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    };

    const paw = (c, x, y, s, col = '#fbcfe8', stroke = null) => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(0, 6, 12, 9.5, 0, 0, Math.PI * 2);
      c.fill();
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.6; c.stroke(); }
      [[-12, -5, -0.35], [-4.5, -11, -0.12], [4.5, -11, 0.12], [12, -5, 0.35]].forEach(([px, py, r]) => {
        c.save();
        c.translate(px, py);
        c.rotate(r);
        c.beginPath();
        c.ellipse(0, 0, 4.4, 5.8, 0, 0, Math.PI * 2);
        c.fill();
        if (stroke) c.stroke();
        c.restore();
      });
      c.restore();
    };

    const wing = (c, x, y, s, dir = 1, col = '#c084fc', stroke = '#fff', lw = 1.8) => {
      c.save();
      c.translate(x, y);
      c.scale(dir * s, s);
      c.fillStyle = col;
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.lineJoin = 'round';
      [[0, -2, 48, -32, 44, -8, 12, 2], [2, 4, 42, -16, 36, 4, 10, 8], [2, 8, 30, 0, 24, 14, 6, 14], [0, 12, 18, 12, 14, 22, 2, 18]].forEach(([x0, y0, cx, cy, x1, y1, x2, y2]) => {
        c.beginPath();
        c.moveTo(x0, y0);
        c.quadraticCurveTo(cx, cy, x1, y1);
        c.quadraticCurveTo(x2 + 12, y1 + 8, x2, y2);
        c.closePath();
        c.fill();
        c.stroke();
      });
      c.restore();
    };

    const wand = (c, x, y, s, rot = 0, pink = '#f472b6', gold = '#fde68a') => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.scale(s, s);
      c.strokeStyle = gold;
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 10);
      c.lineTo(0, 56);
      c.stroke();
      wing(c, -8, -4, 0.56, -1, '#fff', pink, 1.5);
      wing(c, 8, -4, 0.56, 1, '#fff', pink, 1.5);
      c.fillStyle = gold;
      c.beginPath();
      c.arc(0, -2, 13, 0, Math.PI * 2);
      c.fill();
      heart(c, 0, 0, 0.62, pink, '#fff', 1.8);
      sp4(c, 0, -26, 7, '#fef08a');
      c.restore();
    };

    const kitsune = (c, x, y, s, col = '#fef3c7', accent = '#dc2626') => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.fillStyle = col;
      c.strokeStyle = '#3b1510';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(0, 34);
      c.bezierCurveTo(-18, 22, -26, 2, -22, -14);
      c.lineTo(-26, -40);
      c.lineTo(-8, -22);
      c.quadraticCurveTo(0, -24, 8, -22);
      c.lineTo(26, -40);
      c.lineTo(22, -14);
      c.bezierCurveTo(26, 2, 18, 22, 0, 34);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = accent;
      [-1, 1].forEach(d => {
        c.beginPath();
        c.moveTo(d * 21, -33);
        c.lineTo(d * 18, -16);
        c.lineTo(d * 10, -21);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(d * 4, -8);
        c.quadraticCurveTo(d * 16, -12, d * 17, 0);
        c.quadraticCurveTo(d * 11, -3, d * 4, -2);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(d * 6, 12);
        c.quadraticCurveTo(d * 18, 10, d * 16, 19);
        c.quadraticCurveTo(d * 10, 15, d * 5, 16);
        c.closePath();
        c.fill();
        c.fillStyle = '#1f100e';
        c.beginPath();
        c.moveTo(d * 6, 4);
        c.quadraticCurveTo(d * 14, 0, d * 18, 6);
        c.quadraticCurveTo(d * 11, 8, d * 6, 4);
        c.fill();
        c.fillStyle = accent;
      });
      c.beginPath();
      c.arc(0, -14, 4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#1f100e';
      c.beginPath();
      c.arc(0, 26, 3, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };

    const soot = (c, x, y, r) => {
      c.save();
      c.translate(x, y);
      c.fillStyle = '#1f2329';
      c.beginPath();
      const spikes = 16;
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i * Math.PI) / spikes;
        const q = i % 2 ? r * 0.8 : r * 1.12;
        i ? c.lineTo(Math.cos(a) * q, Math.sin(a) * q) : c.moveTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      c.closePath();
      c.fill();
      [-1, 1].forEach(d => {
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(d * r * 0.3, -r * 0.08, r * 0.25, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#111827';
        c.beginPath();
        c.arc(d * r * 0.28, -r * 0.08, r * 0.11, 0, Math.PI * 2);
        c.fill();
      });
      c.restore();
    };

    const bunny = (c, x, y, s, col = '#ffffff', ear = '#fbcfe8') => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.fillStyle = col;
      c.strokeStyle = '#6b8e78';
      c.lineWidth = 2;
      [-1, 1].forEach(d => {
        c.beginPath();
        c.ellipse(d * 8, -22, 5.5, 15, d * 0.16, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = ear;
        c.beginPath();
        c.ellipse(d * 8, -22, 2.8, 10, d * 0.16, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = col;
      });
      c.beginPath();
      c.ellipse(0, 0, 17, 14, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#1f2937';
      [-6, 6].forEach(ex => { c.beginPath(); c.arc(ex, -1, 1.9, 0, Math.PI * 2); c.fill(); });
      c.fillStyle = '#fda4af';
      c.beginPath();
      c.arc(0, 3, 2, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };

    const mushroom = (c, x, y, s, cap = '#f87171') => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.fillStyle = '#fef3c7';
      c.strokeStyle = '#78350f';
      c.lineWidth = 2;
      rr(c, -7, -2, 14, 18, 5);
      c.fill();
      c.stroke();
      c.fillStyle = cap;
      c.beginPath();
      c.arc(0, 0, 16, Math.PI, 0, false);
      c.quadraticCurveTo(0, 5, -16, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#fff';
      [[-7, -7, 3], [6, -6, 2.6], [0, -11, 2.8]].forEach(([sx, sy, sr]) => {
        c.beginPath(); c.arc(sx, sy, sr, 0, Math.PI * 2); c.fill();
      });
      c.restore();
    };

    const torii = (c, x, y, s, col = '#dc2626', cap = '#141418') => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.fillStyle = col;
      c.fillRect(-30, -10, 8, 52);
      c.fillRect(22, -10, 8, 52);
      c.fillRect(-38, -10, 76, 8);
      c.fillRect(-44, -22, 88, 9);
      c.fillStyle = cap;
      c.beginPath();
      c.moveTo(-48, -26);
      c.quadraticCurveTo(0, -19, 48, -26);
      c.lineTo(44, -20);
      c.quadraticCurveTo(0, -14, -44, -20);
      c.closePath();
      c.fill();
      c.fillStyle = '#fbbf24';
      c.fillRect(-5, -16, 10, 10);
      c.restore();
    };

    const katana = (c, x1, y1, x2, y2, s = 1, blade = '#e5e7eb', wrap = '#991b1b') => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      c.save();
      c.translate(x1, y1);
      c.rotate(ang);
      // Kabza (tsuka)
      c.fillStyle = '#18181b';
      c.fillRect(0, -5 * s, len * 0.24, 10 * s);
      c.strokeStyle = wrap;
      c.lineWidth = 2 * s;
      for (let lx = 4 * s; lx < len * 0.23; lx += 8 * s) {
        c.beginPath();
        c.moveTo(lx, -5 * s);
        c.lineTo(lx + 4 * s, 5 * s);
        c.moveTo(lx + 4 * s, -5 * s);
        c.lineTo(lx, 5 * s);
        c.stroke();
      }
      // Tsuba (siperlik)
      c.fillStyle = '#d4af37';
      c.fillRect(len * 0.24, -12 * s, 5 * s, 24 * s);
      // Kavisli çelik namlu
      c.fillStyle = blade;
      c.strokeStyle = '#334155';
      c.lineWidth = 1.4 * s;
      c.beginPath();
      c.moveTo(len * 0.24 + 5 * s, -4 * s);
      c.quadraticCurveTo(len * 0.65, -11 * s, len, -2 * s);
      c.lineTo(len - 10 * s, 4 * s);
      c.quadraticCurveTo(len * 0.65, -2 * s, len * 0.24 + 5 * s, 4 * s);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    };

    const oni = (c, x, y, s, main = '#b91c1c', gold = '#eab308') => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      // Boynuzlar
      c.fillStyle = gold;
      c.strokeStyle = '#1c0f0a';
      c.lineWidth = 2.6;
      [-1, 1].forEach(d => {
        c.beginPath();
        c.moveTo(d * 20, -28);
        c.quadraticCurveTo(d * 34, -52, d * 48, -62);
        c.quadraticCurveTo(d * 38, -36, d * 32, -20);
        c.closePath();
        c.fill();
        c.stroke();
      });
      // Kabuto kulaklar
      [-1, 1].forEach(d => {
        c.fillStyle = '#271414';
        c.beginPath();
        c.moveTo(d * 42, -16);
        c.lineTo(d * 60, -4);
        c.lineTo(d * 52, 26);
        c.lineTo(d * 36, 18);
        c.closePath();
        c.fill();
        c.strokeStyle = gold;
        c.lineWidth = 2;
        c.stroke();
      });
      // Ana yüz
      const fg = c.createRadialGradient(0, -10, 6, 0, 6, 56);
      fg.addColorStop(0, '#ef4444');
      fg.addColorStop(0.6, main);
      fg.addColorStop(1, '#450a0a');
      c.fillStyle = fg;
      c.strokeStyle = '#120707';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, -40);
      c.bezierCurveTo(38, -40, 48, -10, 40, 22);
      c.quadraticCurveTo(28, 48, 0, 52);
      c.quadraticCurveTo(-28, 48, -40, 22);
      c.bezierCurveTo(-48, -10, -38, -40, 0, -40);
      c.closePath();
      c.fill();
      c.stroke();
      // Kaş & gözler
      [-1, 1].forEach(d => {
        c.fillStyle = '#120707';
        c.beginPath();
        c.moveTo(d * 6, -4);
        c.lineTo(d * 30, -14);
        c.lineTo(d * 28, -2);
        c.lineTo(d * 8, 4);
        c.closePath();
        c.fill();
        c.fillStyle = gold;
        c.beginPath();
        c.ellipse(d * 18, -3, 6.5, 4, d * -0.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fef9c3';
        c.beginPath();
        c.arc(d * 18, -3, 2, 0, Math.PI * 2);
        c.fill();
      });
      // Ağız & dişler
      c.fillStyle = '#170808';
      c.beginPath();
      c.moveTo(-26, 22);
      c.quadraticCurveTo(0, 14, 26, 22);
      c.lineTo(22, 36);
      c.quadraticCurveTo(0, 44, -22, 36);
      c.closePath();
      c.fill();
      c.fillStyle = '#fef3c7';
      for (let tx = -14; tx <= 14; tx += 7) c.fillRect(tx - 2.5, 22, 5, 6);
      [-1, 1].forEach(d => {
        c.beginPath();
        c.moveTo(d * 22, 34);
        c.lineTo(d * 15, 18);
        c.lineTo(d * 12, 34);
        c.closePath();
        c.fill();
      });
      // Alın mücevheri
      c.fillStyle = gold;
      star(c, 0, -24, 9, 4, 0.45);
      c.fill();
      c.restore();
    };

    const gear = (c, x, y, r, teeth = 10, fill = '#64748b', stroke = '#1e293b', holeR = 0.36) => {
      c.save();
      c.translate(x, y);
      c.beginPath();
      const out = r * 1.18;
      const step = (Math.PI * 2) / teeth;
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step;
        c.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
        c.lineTo(Math.cos(a0 + step * 0.18) * out, Math.sin(a0 + step * 0.18) * out);
        c.lineTo(Math.cos(a0 + step * 0.48) * out, Math.sin(a0 + step * 0.48) * out);
        c.lineTo(Math.cos(a0 + step * 0.66) * r, Math.sin(a0 + step * 0.66) * r);
      }
      c.closePath();
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = stroke;
      c.lineWidth = Math.max(1.5, r * 0.08);
      c.stroke();
      c.beginPath();
      c.arc(0, 0, r * 0.74, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = stroke;
      c.beginPath();
      c.arc(0, 0, r * holeR, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };

    const wheel = (c, x, y, r, rim = '#e2e8f0', tire = '#111116') => {
      c.save();
      c.translate(x, y);
      c.fillStyle = tire;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#334155';
      c.lineWidth = r * 0.07;
      c.setLineDash([r * 0.16, r * 0.1]);
      c.beginPath();
      c.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      const inner = r * 0.72;
      c.fillStyle = '#09090d';
      c.beginPath();
      c.arc(0, 0, inner, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = rim;
      c.lineWidth = r * 0.11;
      c.beginPath();
      c.arc(0, 0, inner * 0.92, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = rim;
      for (let i = 0; i < 5; i++) {
        c.save();
        c.rotate((i * Math.PI * 2) / 5);
        rr(c, -r * 0.085, -inner * 0.88, r * 0.17, inner * 0.88, r * 0.04);
        c.fill();
        c.restore();
      }
      c.fillStyle = '#18181b';
      c.beginPath();
      c.arc(0, 0, r * 0.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rim;
      c.beginPath();
      c.arc(0, 0, r * 0.09, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };

    const skull = (c, x, y, s, col = '#f1f5f9', dark = '#0f172a') => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      // Çapraz kemikler
      c.strokeStyle = col;
      c.lineWidth = 7;
      c.lineCap = 'round';
      [[-26, -18, 26, 22], [26, -18, -26, 22]].forEach(([x1, y1, x2, y2]) => {
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        [[x1, y1], [x2, y2]].forEach(([kx, ky]) => { c.fillStyle = col; c.beginPath(); c.arc(kx, ky, 4.5, 0, Math.PI * 2); c.fill(); });
      });
      // Kafatası
      c.fillStyle = col;
      c.strokeStyle = dark;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, -5, 16, Math.PI * 0.82, Math.PI * 2.18, false);
      c.lineTo(9, 13);
      c.lineTo(-9, 13);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = dark;
      [-6, 6].forEach(ex => { c.beginPath(); c.arc(ex, -3, 4.5, 0, Math.PI * 2); c.fill(); });
      c.beginPath(); c.moveTo(0, 2); c.lineTo(-2.5, 7); c.lineTo(2.5, 7); c.closePath(); c.fill();
      for (let tx = -5; tx <= 5; tx += 5) c.fillRect(tx - 1, 9, 2, 4);
      c.restore();
    };

    const chainBorder = (c, x, y, w, h, step = 16, col = '#cbd5e1') => {
      c.save();
      c.strokeStyle = col;
      c.lineWidth = 2.4;
      const link = (lx, ly, hor) => {
        c.save();
        c.translate(lx, ly);
        if (!hor) c.rotate(Math.PI / 2);
        rr(c, -step * 0.42, -3.2, step * 0.84, 6.4, 3.2);
        c.stroke();
        c.restore();
      };
      for (let xx = x + step / 2; xx < x + w; xx += step) { link(xx, y, true); link(xx, y + h, true); }
      for (let yy = y + step / 2; yy < y + h; yy += step) { link(x, yy, false); link(x + w, yy, false); }
      c.restore();
    };

    const splatter = (c, x, y, r, col, seed = 7) => {
      const rd = rng(seed);
      c.save();
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI * 2) / 14;
        const q = r * (0.45 + rd() * 0.55);
        i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      c.closePath();
      c.fill();
      for (let i = 0; i < 12; i++) {
        const a = rd() * Math.PI * 2;
        const d = r * (0.7 + rd() * 0.9);
        c.beginPath();
        c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.04 + rd() * 0.1), 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    };

    const graffiti = (c, x, y, text, sz, fill, outline = '#09090b', rot = -0.1) => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.font = `900 italic ${sz}px Impact, 'Arial Black', Inter, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.strokeStyle = outline;
      c.lineWidth = sz * 0.28;
      c.strokeText(text, 0, 0);
      c.fillStyle = fill;
      c.fillText(text, 0, 0);
      c.fillStyle = 'rgba(255,255,255,0.45)';
      c.fillRect(-sz * text.length * 0.14, -sz * 0.34, sz * text.length * 0.26, sz * 0.1);
      c.restore();
    };

    const cassette = (c, x, y, s, rot = 0, body = '#1e1b4b', label = '#f472b6') => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.scale(s, s);
      rr(c, -40, -25, 80, 50, 6);
      c.fillStyle = body;
      c.fill();
      c.strokeStyle = '#c4b5fd';
      c.lineWidth = 2;
      c.stroke();
      rr(c, -34, -18, 68, 28, 3);
      c.fillStyle = label;
      c.fill();
      rr(c, -22, -10, 44, 15, 4);
      c.fillStyle = '#0f172a';
      c.fill();
      [-12, 12].forEach(rx => {
        c.fillStyle = '#e2e8f0';
        c.beginPath();
        c.arc(rx, -2.5, 5.5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#0f172a';
        c.beginPath();
        c.arc(rx, -2.5, 2.5, 0, Math.PI * 2);
        c.fill();
      });
      c.fillStyle = '#09090d';
      c.beginPath();
      c.moveTo(-26, 25);
      c.lineTo(-20, 14);
      c.lineTo(20, 14);
      c.lineTo(26, 25);
      c.closePath();
      c.fill();
      c.restore();
    };

    const gamepad = (c, x, y, s, stroke = '#fff', fill = 'rgba(15,23,42,0.75)') => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      rr(c, -26, -13, 52, 26, 12);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = stroke;
      c.lineWidth = 2.4;
      c.stroke();
      c.fillStyle = stroke;
      c.fillRect(-16, -2, 12, 4);
      c.fillRect(-12, -6, 4, 12);
      [[10, -4], [16, 0], [10, 4], [4, 0]].forEach(([bx, by]) => {
        c.beginPath(); c.arc(bx, by, 2.1, 0, Math.PI * 2); c.fill();
      });
      c.restore();
    };

    const skateboard = (c, x, y, s, rot = 0, deck = '#22d3ee', wheelCol = '#facc15') => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.scale(s, s);
      [-16, 16].forEach(wy => {
        c.fillStyle = wheelCol;
        c.fillRect(-11, wy - 2.5, 4, 5);
        c.fillRect(7, wy - 2.5, 4, 5);
      });
      rr(c, -8.5, -28, 17, 56, 8.5);
      c.fillStyle = deck;
      c.fill();
      c.strokeStyle = '#09090b';
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.45)';
      c.fillRect(-2, -14, 4, 28);
      c.restore();
    };

    const sneaker = (c, x, y, s, col = '#dc2626', flip = 1) => {
      c.save();
      c.translate(x, y);
      c.scale(flip * s, s);
      c.fillStyle = col;
      c.strokeStyle = '#09090b';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-24, 10);
      c.lineTo(-22, -14);
      c.lineTo(-4, -14);
      c.lineTo(4, -2);
      c.quadraticCurveTo(22, -2, 28, 10);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#fff';
      c.fillRect(-25, 8, 54, 6);
      c.strokeRect(-25, 8, 54, 6);
      c.beginPath();
      c.moveTo(-14, 2);
      c.lineTo(2, -4);
      c.lineTo(0, 3);
      c.closePath();
      c.fill();
      c.restore();
    };

    const pixelRect = (c, x, y, u, rows, pal) => {
      rows.forEach((row, ry) => {
        for (let rx = 0; rx < row.length; rx++) {
          const col = pal[row[rx]];
          if (!col) continue;
          c.fillStyle = col;
          c.fillRect(Math.floor(x + rx * u), Math.floor(y + ry * u), Math.ceil(u), Math.ceil(u));
        }
      });
    };

    const laceBorder = (c, x, y, w, h, r, fill = '#fff', stroke = null) => {
      // önce bütün kenar çizgileri, sonra dolgular: ilmekler birbirinin içine çizgi bırakmaz
      const n = Math.round(w / (r * 1.65)), m = Math.round(h / (r * 1.65)), L = [];
      for (let i = 0; i <= n; i++) L.push([x + (i * w) / n, y], [x + (i * w) / n, y + h]);
      for (let i = 1; i < m; i++) L.push([x, y + (i * h) / m], [x + w, y + (i * h) / m]);
      c.save();
      for (const [f, q] of [[stroke, r + Math.max(1.2, r * 0.1)], [fill, r]]) {
        if (!f) continue;
        c.fillStyle = f;
        L.forEach(([a, b]) => { c.beginPath(); c.arc(a, b, q, 0, Math.PI * 2); c.fill(); });
      }
      c.restore();
    };

    // Gövde baştan kuyruğa incelir, sırtında dikenler vardır
    const dragon = (c, pts, w, bodyCol, ridgeCol = '#fde68a', eyeCol = '#fef08a') => {
      const S = [], N = 26, q = [pts[0], ...pts, pts[pts.length - 1]];
      for (let i = 1; i < q.length - 2; i++) {
        const [a, b, d, e] = [q[i - 1], q[i], q[i + 1], q[i + 2]];
        for (let j = 0; j < N; j++) {
          const t = j / N;
          S.push([0, 1].map(k => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t)));
        }
      }
      const n = S.length, rad = i => (w / 2) * (i < n * 0.12 ? 0.82 + (0.18 * i) / (n * 0.12) : Math.pow(1 - (i - n * 0.12) / (n * 0.88), 0.7) * 0.93 + 0.07);
      const dir = i => { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
      const blob = (col, add) => { c.fillStyle = col; for (let i = n - 1; i >= 0; i--) { c.beginPath(); c.arc(S[i][0], S[i][1], rad(i) + add, 0, Math.PI * 2); c.fill(); } };
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const line = Math.max(1.6, w * 0.07);
      // Sırt dikenleri
      c.fillStyle = ridgeCol;
      c.strokeStyle = '#0a0a0f';
      c.lineWidth = line;
      for (let i = 5; i < n - 4; i += 5) {
        const a = dir(i), r = rad(i), nx = Math.sin(a), ny = -Math.cos(a), tx = Math.cos(a), ty = Math.sin(a), [x, y] = S[i];
        c.beginPath();
        c.moveTo(x + nx * r * 0.7 - tx * r * 0.5, y + ny * r * 0.7 - ty * r * 0.5);
        c.lineTo(x + nx * r * 1.75 + tx * r * 0.5, y + ny * r * 1.75 + ty * r * 0.5);
        c.lineTo(x + nx * r * 0.7 + tx * r * 0.5, y + ny * r * 0.7 + ty * r * 0.5);
        c.closePath();
        c.stroke();
        c.fill();
      }
      // Kuyruk ucu
      const [ex, ey] = S[n - 1], ea = dir(n - 1);
      c.save();
      c.translate(ex, ey);
      c.rotate(ea);
      c.beginPath();
      c.moveTo(-w * 0.1, 0);
      c.quadraticCurveTo(w * 0.2, -w * 0.5, w * 0.8, -w * 0.45);
      c.quadraticCurveTo(w * 0.45, -w * 0.1, w * 1.05, 0);
      c.quadraticCurveTo(w * 0.45, w * 0.1, w * 0.8, w * 0.45);
      c.quadraticCurveTo(w * 0.2, w * 0.5, -w * 0.1, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
      blob('#0a0a0f', line);
      blob(bodyCol, 0);
      // Pullar ve karın
      for (let i = 4; i < n - 3; i += 3) {
        const a = dir(i), r = rad(i), [x, y] = S[i];
        c.strokeStyle = 'rgba(8,8,16,0.38)';
        c.lineWidth = line * 0.7;
        c.beginPath();
        c.arc(x, y, r * 0.72, a + Math.PI * 0.62, a + Math.PI * 1.45);
        c.stroke();
        c.strokeStyle = ridgeCol;
        c.lineWidth = line * 0.9;
        c.beginPath();
        c.moveTo(x - Math.sin(a) * r * 0.45, y + Math.cos(a) * r * 0.45);
        c.lineTo(x - Math.sin(a) * r * 0.92, y + Math.cos(a) * r * 0.92);
        c.stroke();
      }
      // Baş, sola bakarken ters durmasın diye gerekirse aynalanır
      const h = dir(1) + Math.PI, flip = Math.cos(h) < 0 ? -1 : 1, k = w / 20;
      c.translate(S[0][0], S[0][1]);
      c.rotate(h);
      c.scale(k, k * flip);
      c.strokeStyle = '#0a0a0f';
      c.lineWidth = 2;
      c.fillStyle = ridgeCol;
      for (const [a, b, d, e, f, g] of [[-2, -6, -16, -10, -24, -22], [3, -7, -5, -15, -9, -25]]) { // yele ve boynuz
        c.beginPath();
        c.moveTo(a, b);
        c.quadraticCurveTo(d, e, f, g);
        c.quadraticCurveTo(d + 8, e + 1, a + 6, b);
        c.closePath();
        c.fill();
        c.stroke();
      }
      c.beginPath();
      c.moveTo(-4, 6);
      c.lineTo(-20, 11);
      c.lineTo(-9, 13);
      c.lineTo(-15, 20);
      c.lineTo(3, 11);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = bodyCol; // alt çene
      c.beginPath();
      c.moveTo(-6, 4);
      c.quadraticCurveTo(8, 15, 24, 11);
      c.lineTo(23, 8);
      c.lineTo(8, 4);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#7f1023';
      c.beginPath();
      c.moveTo(6, 4);
      c.lineTo(23, 8);
      c.lineTo(28, 3);
      c.closePath();
      c.fill();
      c.fillStyle = bodyCol; // üst çene
      c.beginPath();
      c.moveTo(-10, 5);
      c.bezierCurveTo(-13, -10, 2, -13, 11, -8);
      c.quadraticCurveTo(18, -4, 25, -7);
      c.quadraticCurveTo(33, -5, 30, 3);
      c.quadraticCurveTo(18, 6, 8, 4);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#fff';
      for (const [a, b] of [[27, 3], [21, 4], [15, 4.6]]) { c.beginPath(); c.moveTo(a - 2, b); c.lineTo(a, b + 5); c.lineTo(a + 2, b - 0.4); c.closePath(); c.fill(); }
      c.fillStyle = eyeCol;
      c.beginPath();
      c.ellipse(7, -4, 4, 2.6, 0.25, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#0a0a0f';
      c.beginPath();
      c.arc(8.4, -3.8, 1.3, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = ridgeCol; // bıyıklar
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(28, -5);
      c.bezierCurveTo(40, -16, 44, -2, 54, -12);
      c.moveTo(27, 3);
      c.bezierCurveTo(38, 14, 42, 4, 50, 15);
      c.stroke();
      c.restore();
    };

    return {
      rng, rr, frame, sym, star, sp4, heart, moon, carbon, hazard, checker, dots,
      seigaiha, jpCloud, fluffyCloud, sakura, bow, strawberry, paw, wing, wand,
      kitsune, soot, bunny, mushroom, torii, katana, oni, dragon, gear, wheel,
      skull, chainBorder, splatter, graffiti, cassette, gamepad, skateboard,
      sneaker, laceBorder, pixelRect
    };
  })();

  // ==================== KART SIRTLARI (256 x 364) ====================
  // Kenar beyazı kartın tamamını doldurur, köşeleri oyunlar yuvarlar
  const back = (edge, fn) => { c.save(); c.scale(500 / 256, 710 / 364); box(0, 0, 256, 364, edge); K.rr(c, 12, 12, 232, 340, 12); c.clip(); fn(12, 12, 232, 340); c.restore(); };
  const spokes = (n, r0, w, a, b) => { c.save(); c.translate(128, 182); for (let i = 0; i < n; i++) { c.rotate(TAU / n); poly([[r0, 0], [240, -w], [240, w]], i % 2 ? a : b); } c.restore(); };
  // Eğik oval ve FLIX yazısı; süsler görünsün diye oval kartın kenarlarına kadar uzanmaz
  const flix = (o = {}) => {
    const e = () => { c.beginPath(); c.ellipse(128, 182, 80, 134, 0.56, 0, TAU); }; c.save(); if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = 18; } e(); paint(o.oval, o.rim || '#fff', o.w || 7); c.restore();
    if (o.over) o.over(); logo(128, 182, 158, { rot: -0.26, fill: [o.text || '#facc15', o.text2 || o.text || '#facc15'], edge: o.edge || '#111118', deep: 7 });
  };
  const card = (edge, bg, fn, o = {}) => { const m = o.m ?? 26, q = o.r ?? 24; box(0, 0, 500, 710, typeof edge === 'function' ? edge() : edge); c.save(); rr(m, m, 500 - 2 * m, 710 - 2 * m, q); c.save(); c.clip(); box(0, 0, 500, 710, typeof bg === 'function' ? bg() : bg); if (fn) fn(); c.restore(); if (o.line) { rr(m, m, 500 - 2 * m, 710 - 2 * m, q); paint(null, o.line, o.lw || 3); } c.restore(); };
  const orb = (f, s, w = 9, k = 1) => oval(250, 355, 176 * k, 302 * k, 0.46, f, s, w); // eğik büyük oval
  const white = '#f7f5f8';
  const UNO = {
    klasik() { card(white, '#121014', () => { orb('#d81f2a', null); orb(null, 'rgba(255,255,255,.12)', 3, 0.95); }); logo(250, 355, 372, { rim: '#fff' }); },
    ates() { back('#f8fafc', (x, y, w, h) => {
      box(x, y, w, h, rad(128, 182, 20, 210, [[0, '#f97316'], [0.55, '#991b1b'], [1, '#2d0a0a']])); spokes(32, 60, 9, 'rgba(253,224,71,.2)', 'rgba(255,255,255,.1)');
      for (const [a, b, r, t] of [[46, 52, 20, 0.2], [210, 312, 20, -0.4], [224, 44, 11, 0.5], [32, 320, 11, 0.1], [92, 30, 8, 0.9], [164, 334, 8, 0.3], [30, 104, 9, 0], [226, 260, 9, 0.7]]) K.sakura(c, a, b, r, t);
      flix({ oval: '#dc2626', rim: '#fde047', text: '#fef08a', text2: '#facc15', glow: '#f97316' });
    }); },
    sehir() { back('#f5f3ff', (x, y, w, h) => {
      box(x, y, w, h, lin(0, 0, 0, 364, [[0, '#1e1b4b'], [0.55, '#6b21a8'], [1, '#fb7185']])); const rd = K.rng(808); for (let i = 0; i < 40; i++) K.sp4(c, rd() * 256, rd() * 210, 2 + rd() * 5, '#fff');
      K.moon(c, 54, 60, 25, -0.4, '#fef08a'); for (let bx = 4; bx < 256; bx += 26) { const bh = 46 + rd() * 72; box(bx, 364 - bh, 25, bh, '#181130'); for (let wy = 370 - bh; wy < 346; wy += 10) for (let wx = bx + 4; wx < bx + 20; wx += 7) if (rd() < 0.4) box(wx, wy, 3.5, 5, rd() < 0.5 ? '#fcd34d' : '#f472b6'); }
      flix({ oval: 'rgba(24,14,58,.82)', rim: '#e9d5ff', w: 5, text: '#fdf4ff', text2: '#f0abfc', glow: '#e879f9' }); K.cassette(c, 206, 48, 0.68, 0.22); K.cassette(c, 52, 314, 0.68, 0.22, '#312e81', '#38bdf8');
    }); },
    graffiti() { back('#f8fafc', (x, y, w, h) => {
      box(x, y, w, h, '#111114'); K.splatter(c, 46, 92, 44, '#22d3ee', 81); K.splatter(c, 212, 278, 46, '#ec4899', 83); K.splatter(c, 222, 74, 24, '#4ade80', 29); K.splatter(c, 34, 292, 24, '#a855f7', 23); K.hazard(c, 12, 12, 232, 16, 10); K.hazard(c, 12, 336, 232, 16, 10);
      flix({ oval: '#09090b', rim: '#facc15' }); K.graffiti(c, 76, 56, 'STREET', 29, '#facc15', '#09090b', -0.12); K.graffiti(c, 186, 308, 'WILD!', 31, '#22d3ee', '#09090b', -0.1);
    }); },
    rgb() { back('#f8fafc', (x, y, w, h) => {
      K.carbon(c, x, y, w, h, 8); const g = lin(0, 0, 256, 364, [[0, '#22d3ee'], [0.28, '#4ade80'], [0.54, '#facc15'], [0.76, '#f43f5e'], [1, '#a855f7']]); glow('#a855f7', 14, () => K.frame(c, 256, 364, 24, 4, g, 16));
      K.gamepad(c, 62, 58, 0.85, '#22d3ee'); K.gamepad(c, 194, 306, 0.85, '#c084fc'); K.sp4(c, 212, 48, 12, '#4ade80'); K.sp4(c, 44, 316, 12, '#f43f5e'); flix({ oval: 'rgba(10,10,16,.86)', rim: g, w: 6, text: '#fef08a', text2: '#facc15', glow: '#22d3ee' });
    }); },
    ejder() { back('#f8fafc', (x, y, w, h) => {
      box(x, y, w, h, rad(128, 182, 30, 220, ['#4a1608', '#0d090b'])); spokes(24, 40, 7, 'rgba(249,115,22,.3)', 'rgba(251,191,36,.14)');
      const P = [[184, 50], [92, 34], [28, 96], [58, 176], [40, 262], [84, 330], [178, 334], [232, 288], [214, 232]]; flix({ oval: '#dc2626', rim: '#fb923c', text: '#fef08a', text2: '#facc15', glow: '#f97316', over: () => K.dragon(c, P, 24, '#4b4b55', '#f97316', '#fde047') });
    }); },
    yaris() { back('#f8fafc', (x, y, w, h) => {
      K.carbon(c, x, y, w, h, 7); c.save(); c.translate(128, 182); c.rotate(-0.4); box(10, -240, 18, 480, '#e11d48'); box(-16, -240, 18, 480, '#facc15'); c.restore(); K.checker(c, 12, 12, 66, 66, 11); K.checker(c, 178, 286, 66, 66, 11);
      flix({ oval: '#dc2626', rim: '#f8fafc', w: 5, text: '#fef08a', text2: '#facc15' }); K.wheel(c, 208, 52, 33, '#cbd5e1', '#18181b'); K.wheel(c, 48, 312, 33, '#cbd5e1', '#18181b');
    }); },
    fiyonk() { back('#fff5f7', (x, y, w, h) => {
      box(x, y, w, h, '#ffd4e5'); K.dots(c, x, y, w, h, 24, 3, 'rgba(255,255,255,.6)'); K.laceBorder(c, 14, 14, 228, 336, 7, '#fff7f9', '#f9a8c4');
      flix({ oval: '#fb7185', text: '#fff7c2', text2: '#fde68a', edge: '#9d174d' }); K.bow(c, 58, 58, 0.98); K.bow(c, 198, 306, 0.98); K.strawberry(c, 208, 54, 1.05, 0.25); K.strawberry(c, 48, 310, 1.05, -0.25); K.heart(c, 30, 122, 0.6, '#fb7185', '#fff', 2); K.heart(c, 226, 242, 0.6, '#fb7185', '#fff', 2);
    }); },
    sihir() { back('#fff7ed', (x, y, w, h) => {
      box(x, y, w, h, lin(0, 0, 256, 364, ['#c4b5fd', '#f5d0fe', '#fda4c4'])); const rd = K.rng(909); for (let i = 0; i < 34; i++) K.sp4(c, rd() * 256, rd() * 364, 3 + rd() * 8, i % 2 ? '#fff' : '#fef08a');
      flix({ oval: '#a855f7', rim: '#fef08a', w: 6, text: '#fef9c3', text2: '#fde047', edge: '#581c87' }); K.moon(c, 52, 56, 24, -0.45, '#fde68a', '#b45309', 1.8); K.moon(c, 204, 308, 24, 2.7, '#fde68a', '#b45309', 1.8); K.wand(c, 218, 46, 0.78, 0.55); K.wand(c, 38, 318, 0.78, -2.6);
    }); },
    piksel() { back('#f8fafc', (x, y, w, h) => {
      box(x, y, w, h, lin(0, 0, 256, 364, ['#fbcfe8', '#fef08a', '#bae6fd'])); const H = ['.KK.KK.', 'KRRKRRK', 'KRWRRRK', 'KRRRRRK', '.KRRRK.', '..KRK..', '...K...']; for (const [a, b, r] of [[28, 30, '#fb7185'], [180, 288, '#f472b6']]) K.pixelRect(c, a, b, 6.6, H, { R: r, K: '#312e81', W: '#fff' });
      flix({ oval: '#a855f7', w: 6, text: '#fef9c3', text2: '#fde047', edge: '#312e81' }); K.gamepad(c, 206, 48, 0.95, '#8b5cf6', '#ede9fe'); K.gamepad(c, 50, 316, 0.95, '#0284c7', '#e0f2fe'); K.sp4(c, 34, 112, 10, '#facc15'); K.sp4(c, 222, 252, 10, '#f472b6');
    }); },
    bulut() { back('#fdf4ff', (x, y, w, h) => {
      box(x, y, w, h, lin(0, 0, 0, 364, ['#c4b5fd', '#fbcfe8', '#bae6fd'])); K.fluffyCloud(c, 206, 58, 0.8, '#fff', 'rgba(244,114,182,.35)'); K.fluffyCloud(c, 48, 316, 0.8, '#fff', 'rgba(125,211,252,.4)');
      flix({ oval: '#b98af0', text: '#fffbe0', text2: '#fef08a', edge: '#6b21a8' }); K.fluffyCloud(c, 54, 62, 1, '#fff', 'rgba(150,120,230,.45)'); K.fluffyCloud(c, 200, 308, 1, '#fff', 'rgba(150,120,230,.45)'); K.sp4(c, 128, 34, 10, '#fef08a'); K.sp4(c, 128, 330, 10, '#fff'); K.sp4(c, 30, 124, 8, '#fff'); K.sp4(c, 226, 238, 8, '#fef08a');
    }); }
  };

  const PISTI = {
    kitsune() { back('#f6ecd2', (x, y, w, h) => {
      box(x, y, w, h, '#7f1d1d'); K.seigaiha(c, x, y, w, h, 18, '#691717', 'rgba(253,224,71,.18)', 1); K.frame(c, 256, 364, 22, 2.5, '#f6d57a', 8);
      K.sym(c, 256, 364, () => { K.jpCloud(c, 58, 54, 0.56, '#fef3c7', '#7f1d1d', 1.6); K.jpCloud(c, 198, 54, 0.56, '#fef3c7', '#7f1d1d', 1.6); K.sakura(c, 42, 128, 13, 0.2, '#fda4af', '#b91c1c'); K.sakura(c, 214, 128, 13, -0.3, '#fda4af', '#b91c1c'); K.sakura(c, 60, 160, 8, 0.6, '#fda4af', '#b91c1c'); K.sakura(c, 196, 160, 8, 0.1, '#fda4af', '#b91c1c'); K.kitsune(c, 128, 112, 1.5, '#fef3c7', '#dc2626'); });
      K.star(c, 128, 182, 15, 8, 0.45); paint('#facc15');
    }); },
    takim() { back('#e9d5ff', (x, y, w, h) => {
      box(x, y, w, h, lin(0, 0, 0, 364, ['#1e1b4b', '#3b2667', '#1e1b4b'])); const rd = K.rng(17); for (let i = 0; i < 60; i++) K.sp4(c, 26 + rd() * 204, 26 + rd() * 312, 1 + rd() * 2.6, 'rgba(233,213,255,.6)'); K.frame(c, 256, 364, 22, 2, '#c4b5fd', 8);
      K.sym(c, 256, 364, () => {
        dot(128, 108, 62, 'rgba(22,16,60,.6)', 'rgba(216,180,254,.75)', 1.8); c.setLineDash([4, 5]); dot(128, 108, 54, null, 'rgba(216,180,254,.6)', 1.4); c.setLineDash([]); K.moon(c, 128, 107, 22, -0.45, '#f5d0fe'); K.moon(c, 46, 46, 13, -0.5, '#c4b5fd'); K.moon(c, 210, 46, 13, 0.5, '#c4b5fd');
        const pts = [[94, 84], [114, 68], [150, 78], [164, 118], [138, 144], [94, 134]]; line(pts, 'rgba(255,255,255,.6)', 1); pts.forEach(([a, b]) => K.sp4(c, a, b, 5, '#fff'));
      });
    }); },
    zincir() { back('#f8fafc', (x, y, w, h) => {
      box(x, y, w, h, '#0f172a'); K.chainBorder(c, 26, 36, 204, 292, 15, '#22d3ee'); K.hazard(c, 12, 12, 232, 14, 10, '#facc15', '#0f172a'); K.hazard(c, 12, 338, 232, 14, 10, '#facc15', '#0f172a');
      K.sym(c, 256, 364, () => { dot(128, 114, 56, '#13213d', '#facc15', 2.4); c.setLineDash([4, 4]); dot(128, 114, 49, null, '#22d3ee', 2); c.setLineDash([]); K.splatter(c, 60, 66, 15, '#facc15', 71); K.splatter(c, 196, 66, 15, '#22d3ee', 73); K.skateboard(c, 128, 114, 1.5, 0.55, '#22d3ee', '#facc15'); });
    }); },
    sokak() { back('#f8fafc', (x, y, w, h) => {
      box(x, y, w, h, '#111114'); K.chainBorder(c, 26, 38, 204, 288, 15, '#9ca3af'); K.hazard(c, 12, 12, 232, 16, 10); K.hazard(c, 12, 336, 232, 16, 10);
      K.sym(c, 256, 364, () => { K.splatter(c, 128, 92, 48, '#2a2a31', 19); K.splatter(c, 58, 124, 13, '#facc15', 71); K.splatter(c, 198, 124, 13, '#f8fafc', 73); });
      c.save(); c.translate(128, 182); c.rotate(0.45); K.hazard(c, -150, -10, 300, 20, 12); c.rotate(-0.9); K.hazard(c, -150, -10, 300, 20, 12); c.restore(); K.sym(c, 256, 364, () => K.skull(c, 128, 92, 1.45, '#f1f5f9', '#09090b'));
    }); },
    samuray() { back('#f3e7cf', (x, y, w, h) => {
      box(x, y, w, h, rad(128, 182, 20, 210, ['#6b1717', '#3b0c0c'])); K.frame(c, 256, 364, 22, 3, '#d4af37', 8); K.katana(c, 42, 296, 214, 68, 0.8, '#e2e8f0', '#d4af37'); K.katana(c, 214, 296, 42, 68, 0.8, '#e2e8f0', '#d4af37');
      K.sym(c, 256, 364, () => { K.jpCloud(c, 56, 48, 0.5, '#cbd5e1', '#1c0f0a', 1.5); K.jpCloud(c, 200, 48, 0.5, '#cbd5e1', '#1c0f0a', 1.5); K.oni(c, 128, 104, 0.92, '#b91c1c', '#eab308'); }); K.sakura(c, 48, 182, 13, 0, '#fda4af', '#b91c1c'); K.sakura(c, 208, 182, 13, 0.6, '#fda4af', '#b91c1c'); K.star(c, 128, 182, 12, 4, 0.45); paint('#eab308');
    }); },
    mecha() { back('#f8fafc', (x, y, w, h) => {
      box(x, y, w, h, '#182430'); K.frame(c, 256, 364, 22, 3, '#475569', 8); K.frame(c, 256, 364, 30, 1.5, '#38bdf8', 4);
      K.sym(c, 256, 364, () => { line([[86, 134], [128, 72], [170, 134]], '#94a3b8', 2.4); line([[94, 140], [128, 90], [162, 140]], '#38bdf8', 1.4); K.gear(c, 68, 86, 27, 10, '#64748b', '#0f172a', 0.34); K.gear(c, 188, 86, 27, 10, '#64748b', '#0f172a', 0.34); dot(68, 86, 5, '#38bdf8'); dot(188, 86, 5, '#38bdf8'); box(118, 42, 20, 6, '#38bdf8'); box(42, 38, 8, 8, '#38bdf8'); box(206, 38, 8, 8, '#38bdf8'); });
      K.gear(c, 128, 182, 48, 14, '#94a3b8', '#0f172a', 0.52); glow('#38bdf8', 16, () => dot(128, 182, 22, rad(128, 182, 2, 22, ['#e0f2fe', '#38bdf8', '#0c4a6e'])));
    }); },
    fiyonk() { back('#fff7f9', (x, y, w, h) => {
      box(x, y, w, h, '#ffd6e4'); K.dots(c, x, y, w, h, 20, 2, 'rgba(255,255,255,.6)'); K.laceBorder(c, 18, 18, 220, 328, 8, '#fff5f7', '#f9a8c4'); K.frame(c, 256, 364, 31, 2, '#fb7185', 10);
      K.sym(c, 256, 364, () => { dot(128, 112, 47, 'rgba(255,255,255,.45)', 'rgba(244,114,182,.6)', 2); K.bow(c, 128, 106, 1.12, '#fb7185', '#e11d48', '#881337'); K.strawberry(c, 54, 60, 0.9, -0.2); K.strawberry(c, 202, 60, 0.9, 0.2); K.heart(c, 128, 50, 0.55, '#fb7185', '#fff', 1.5); K.heart(c, 52, 142, 0.5, '#fb7185', '#fff', 1.5); K.heart(c, 204, 142, 0.5, '#fb7185', '#fff', 1.5); }); K.heart(c, 128, 183, 0.8, '#f43f5e', '#fff', 2);
    }); },
    sihir() { back('#fff7ed', (x, y, w, h) => {
      box(x, y, w, h, lin(0, 0, 256, 364, ['#d8b4fe', '#f5d0fe', '#c084fc'])); const rd = K.rng(31); for (let i = 0; i < 46; i++) K.sp4(c, 28 + rd() * 200, 28 + rd() * 308, 2 + rd() * 4, i % 3 ? '#fff' : '#fef08a'); K.frame(c, 256, 364, 24, 3, '#fde047', 10);
      K.sym(c, 256, 364, () => { K.moon(c, 52, 54, 17, -0.4, '#fde68a', '#b45309', 1.8); K.moon(c, 204, 54, 17, 0.4, '#fde68a', '#b45309', 1.8); K.wing(c, 116, 104, 1.2, -1, '#fff', '#d946ef', 1.4); K.wing(c, 140, 104, 1.2, 1, '#fff', '#d946ef', 1.4); K.wand(c, 128, 96, 1.05, 0); K.sp4(c, 128, 46, 8, '#fef08a'); });
      K.bow(c, 128, 182, 1.05, '#f472b6', '#c084fc', '#86198f'); K.heart(c, 128, 183, 0.55, '#fde047', '#fff', 1.5);
    }); },
    minik() { back('#fefce8', (x, y, w, h) => {
      box(x, y, w, h, '#bae6fd'); K.dots(c, x, y, w, h, 26, 2.5, 'rgba(255,255,255,.65)'); K.frame(c, 256, 364, 22, 3, '#fde047', 10);
      K.sym(c, 256, 364, () => { K.paw(c, 52, 54, 0.95, '#fbcfe8', '#ec4899'); K.paw(c, 204, 54, 0.95, '#fef08a', '#eab308'); K.bunny(c, 82, 124, 1.35, '#fff', '#fbcfe8'); K.kitsune(c, 176, 116, 0.88, '#fef3c7', '#fb923c'); K.sp4(c, 128, 54, 10, '#fde047'); K.heart(c, 128, 142, 0.6, '#fb7185', '#fff', 1.5); }); K.bow(c, 128, 182, 1.0, '#f472b6', '#38bdf8', '#1e3a8a');
    }); },
    orman() { back('#f0fdf4', (x, y, w, h) => {
      box(x, y, w, h, lin(0, 0, 0, 364, ['#d5f5df', '#ecfccb', '#d5f5df'])); K.frame(c, 256, 364, 22, 3, '#65a30d', 12);
      K.sym(c, 256, 364, () => {
        c.lineCap = 'round'; c.beginPath(); c.moveTo(36, 172); c.quadraticCurveTo(128, 126, 220, 172); paint(null, '#4ade80', 3); for (const [a, b, r] of [[62, 160, -0.9], [92, 151, -2.2], [128, 148, -1.1], [164, 151, -2], [194, 160, -0.8]]) { c.save(); c.translate(a, b); c.rotate(r); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(9, -8, 18, 0); c.quadraticCurveTo(9, 8, 0, 0); paint('#86efac', '#16a34a', 1.2); c.restore(); }
        K.bunny(c, 80, 112, 1.4, '#fff', '#bbf7d0'); K.soot(c, 198, 62, 16); K.soot(c, 128, 126, 10); K.mushroom(c, 180, 116, 1.25, '#f87171'); K.sakura(c, 130, 58, 14, 0.3, '#fbcfe8', '#facc15'); K.sakura(c, 46, 48, 10, 0.1, '#a7f3d0', '#16a34a');
      });
    }); }
  };

  // ==================== OKEY ISTAKALARI (2048 x 384) ====================
  const RACK = {
    ejder: { color: '#1b1416', cap: '#7f1d1d', screw: '#fde047', rough: 0.22, art(w, h) {
      box(0, 0, w, h, '#0f0e13'); K.seigaiha(c, 0, 0, w, h, 36, '#141219', 'rgba(234,179,8,.1)', 1.5); K.torii(c, 340, 200, 2.7); K.torii(c, 1700, 200, 2.7);
      K.jpCloud(c, 150, 110, 2.2, '#1f1c24', '#d4af37', 2); K.jpCloud(c, 1900, 280, 2.4, '#1f1c24', '#d4af37', 2); K.jpCloud(c, 640, 320, 2.1, '#1c1822', '#ef4444', 2); K.jpCloud(c, 1420, 90, 2, '#1c1822', '#ef4444', 2);
      const rd = K.rng(303); for (let i = 0; i < 30; i++) K.sakura(c, rd() * w, rd() * h, 12 + rd() * 14, rd() * 6); K.dragon(c, [[890, 130], [1000, 80], [1030, 260], [1170, 330], [1330, 120], [1500, 130], [1610, 300]], 50, '#dc2626', '#fde047', '#fef9c3'); K.dragon(c, [[780, 130], [690, 80], [650, 260], [540, 310], [470, 160], [370, 210]], 38, '#38bdf8', '#e0f2fe', '#fef08a'); K.frame(c, w, h, 14, 5, '#d4af37');
    } },
    sehir: { color: '#251e42', cap: '#17122b', screw: '#f472b6', rough: 0.3, art(w, h) {
      box(0, 0, w, h, lin(0, 0, 0, h, [[0, '#120f2f'], [0.58, '#4c2c69'], [1, '#e87979']])); const rd = K.rng(505); for (let i = 0; i < 80; i++) K.sp4(c, rd() * w, rd() * 210, 3 + rd() * 7, '#fff'); line([[1150, 40], [1420, 170]], lin(1150, 40, 1420, 170, ['#fff', 'rgba(255,255,255,0)']), 4); K.moon(c, 740, 96, 50, -0.35, '#fef08a');
      for (let x = 0; x < w; x += 68) { const bw = 68, bh = 95 + rd() * 130; box(x, h - bh, bw, bh, '#181130'); for (let y = h - bh + 16; y < h - 18; y += 20) for (let q = x + 10; q < x + bw - 12; q += 15) if (rd() < 0.38) box(q, y, 6, 8, rd() < 0.7 ? '#fde68a' : '#f472b6'); }
      K.cassette(c, 260, 165, 2.4, -0.18); K.cassette(c, 1790, 170, 2.4, 0.2, '#312e81', '#38bdf8'); K.frame(c, w, h, 10, 4, '#c084fc');
    } },
    duvar: { color: '#1b1b22', cap: '#facc15', screw: '#09090b', rough: 0.36, art(w, h) {
      box(0, 0, w, h, '#121216'); K.splatter(c, 420, 190, 150, '#22d3ee', 41); K.splatter(c, 1020, 210, 160, '#facc15', 43); K.splatter(c, 1580, 180, 150, '#ec4899', 47); K.splatter(c, 720, 90, 60, '#a855f7', 23); K.splatter(c, 1290, 300, 60, '#4ade80', 29); K.hazard(c, 0, 0, w, 26, 16); K.hazard(c, 0, h - 26, w, 26, 16);
      K.graffiti(c, 410, 195, 'STREET', 130, '#facc15', '#09090b', -0.07); K.graffiti(c, 1010, 192, 'FLIX', 160, '#ec4899', '#09090b', 0.06); K.graffiti(c, 1580, 198, 'SPRAY', 132, '#22d3ee', '#09090b', -0.06); K.skateboard(c, 1920, 190, 3.4, 0.35, '#a855f7', '#facc15'); K.sneaker(c, 110, 230, 2.7, '#ef4444');
    } },
    oni: { color: '#191416', cap: '#271212', screw: '#d4af37', rough: 0.24, art(w, h) {
      box(0, 0, w, h, rad(w / 2, h / 2, 60, 1000, ['#3a1012', '#100d0f'])); const rd = K.rng(77); for (const k of [1, -1]) { c.save(); if (k < 0) { c.translate(w, 0); c.scale(-1, 1); } K.jpCloud(c, 140, 180, 2.6, '#7f1d1d', '#eab308', 2); K.jpCloud(c, 330, 330, 1.7, '#7f1d1d', '#eab308', 2); K.dragon(c, [[830, 120], [690, 70], [560, 170], [420, 110], [310, 150]], 36, '#94a3b8', '#e2e8f0', '#ef4444'); K.katana(c, 330, 292, 1060, 250, 2.4, '#e2e8f0', '#d4af37'); c.restore(); }
      for (let i = 0; i < 18; i++) K.sakura(c, rd() * w, rd() * h, 9 + rd() * 9, rd() * 6); K.oni(c, w / 2, h / 2 + 8, 2.9); K.frame(c, w, h, 12, 6, '#eab308');
    } },
    fiyonk: { color: '#fbcfe8', cap: '#f472b6', screw: '#fff1f2', rough: 0.28, art(w, h) {
      box(0, 0, w, h, lin(0, 0, 0, h, ['#ffd4e5', '#fda4c4'])); K.dots(c, 0, 0, w, h, 48, 6, 'rgba(255,255,255,.55)'); K.laceBorder(c, 22, 24, w - 44, h - 48, 18, '#fff7f9', '#fb7185'); K.bow(c, w / 2, 180, 3.4); K.bow(c, 250, 176, 3); K.bow(c, w - 250, 176, 3);
      [[110, 260], [410, 260], [w - 110, 260], [w - 410, 260], [700, 120], [w - 700, 120]].forEach(([x, y], i) => K.strawberry(c, x, y, 2.5, i % 2 ? 0.25 : -0.25)); [[570, 210], [810, 270], [w - 570, 210], [w - 810, 270], [420, 110], [w - 420, 110]].forEach(([x, y]) => K.heart(c, x, y, 2, '#fb7185', '#fff', 2.4));
    } },
    sihir: { color: '#d8b4fe', cap: '#a855f7', screw: '#fef08a', rough: 0.22, art(w, h) {
      box(0, 0, w, h, lin(0, 0, w, h, ['#c4b5fd', '#f5d0fe', '#c084fc'])); const rd = K.rng(606); for (let i = 0; i < 80; i++) K.sp4(c, rd() * w, rd() * h, 5 + rd() * 14, i % 3 ? '#fff' : '#fef08a'); K.moon(c, 220, 190, 84, -0.45, '#fde68a', '#b45309', 3); K.moon(c, w - 220, 190, 84, 2.7, '#fde68a', '#b45309', 3);
      K.wing(c, w / 2 - 20, 170, 4.6, -1, '#fff', '#d946ef', 1); K.wing(c, w / 2 + 20, 170, 4.6, 1, '#fff', '#d946ef', 1); K.heart(c, w / 2, 190, 5, '#f472b6', '#fde047', 1.6); K.wand(c, 800, 150, 2.3, -0.3); K.wand(c, w - 800, 150, 2.3, 0.3); K.bow(c, 540, 192, 2.5, '#f9a8d4', '#c084fc', '#86198f'); K.bow(c, w - 540, 192, 2.5, '#f9a8d4', '#c084fc', '#86198f'); K.frame(c, w, h, 16, 5, '#fde047');
    } }
  };

  // ==================== OKEY MASALARI (1024 x 1024, orta alan sakin) ====================
  const TABLE = {
    ejder: { felt: '#121526', wood: '#3a1a1a', accent: '#ef4444', accent2: '#38bdf8', bg: '#070812', art() {
      box(0, 0, 1024, 1024, rad(512, 512, 60, 680, ['#1e2238', '#0d0f1a'])); K.seigaiha(c, 0, 0, 1024, 1024, 46, 'rgba(20,25,45,.45)', 'rgba(148,163,184,.1)', 1.5); K.frame(c, 1024, 1024, 44, 4, 'rgba(251,191,36,.45)'); const rd = K.rng(101); for (let i = 0; i < 40; i++) K.sakura(c, i % 2 ? 770 + rd() * 240 : 14 + rd() * 240, 30 + rd() * 964, 12 + rd() * 14, rd() * 6, '#fda4af', '#e11d48');
      K.dragon(c, [[250, 150], [110, 250], [210, 420], [100, 580], [200, 720], [120, 880]], 50, '#38bdf8', '#e0f2fe', '#fef08a'); K.dragon(c, [[774, 874], [914, 774], [814, 604], [924, 444], [824, 304], [904, 144]], 50, '#ef4444', '#fde047', '#fef9c3');
    } },
    sehir: { felt: '#1b1636', wood: '#281f44', accent: '#a855f7', accent2: '#f472b6', bg: '#090714', art() {
      box(0, 0, 1024, 1024, lin(0, 0, 0, 1024, [[0, '#0f0c29'], [0.55, '#302b63'], [0.82, '#8b4172'], [1, '#db706c']])); const rd = K.rng(202); for (let i = 0; i < 95; i++) K.sp4(c, rd() * 1024, rd() * 640, 2 + rd() * 6, i % 5 ? 'rgba(255,255,255,.75)' : '#fde68a'); K.moon(c, 850, 160, 62, -0.35, '#fef08a');
      for (const k of [0, 1]) for (let x = 0; x < 1024; x += 68) { const bh = (k ? 90 : 170) + rd() * 130, f = k ? '#110d24' : '#1f1840'; box(x, 1024 - bh, 69, bh, f); for (let y = 1046 - bh; y < 1000; y += 24) for (let q = x + 10; q < x + 54; q += 18) if (rd() < 0.35) box(q, y, 7, 10, k ? '#f472b6' : '#fcd34d'); }
      K.frame(c, 1024, 1024, 42, 3, 'rgba(244,114,182,.4)');
    } },
    duvar: { felt: '#141418', wood: '#27272a', accent: '#facc15', accent2: '#22d3ee', bg: '#070709', art() {
      box(0, 0, 1024, 1024, '#141418'); K.dots(c, 0, 0, 1024, 1024, 24, 1.4, 'rgba(255,255,255,.05)'); K.splatter(c, 180, 170, 130, '#ec4899', 11); K.splatter(c, 844, 180, 140, '#22d3ee', 19); K.splatter(c, 180, 844, 135, '#facc15', 23); K.splatter(c, 844, 844, 130, '#4ade80', 29); K.hazard(c, 0, 0, 1024, 26, 16); K.hazard(c, 0, 998, 1024, 26, 16);
      K.graffiti(c, 200, 172, 'TAG!', 92, '#22d3ee', '#09090b', -0.14); K.graffiti(c, 826, 176, 'WILD', 88, '#facc15', '#09090b', 0.12); K.graffiti(c, 200, 850, 'POP', 104, '#ec4899', '#09090b', 0.08); K.graffiti(c, 826, 846, 'RAW', 96, '#a855f7', '#09090b', -0.12); K.skateboard(c, 88, 512, 3.2, 0.12, '#22d3ee', '#facc15'); K.skateboard(c, 936, 512, 3.2, -0.12, '#ec4899', '#facc15');
    } },
    oni: { felt: '#4a1010', wood: '#1c1517', accent: '#dc2626', accent2: '#eab308', bg: '#0c0506', art() {
      box(0, 0, 1024, 1024, rad(512, 512, 80, 680, ['#7f1d1d', '#3b0a0a'])); K.seigaiha(c, 0, 0, 1024, 1024, 48, 'rgba(69,10,10,.4)', 'rgba(254,202,202,.12)', 1.8);
      K.sym(c, 1024, 1024, () => { K.katana(c, 100, 730, 100, 250, 1.7, '#e5e7eb', '#d4af37'); K.katana(c, 294, 930, 780, 930, 1.7, '#e5e7eb', '#d4af37'); K.jpCloud(c, 160, 130, 2.3, '#141114', '#eab308', 2.2); K.jpCloud(c, 160, 900, 2, '#991b1b', '#eab308', 2); }); K.frame(c, 1024, 1024, 34, 8, '#eab308');
    } },
    fiyonk: { felt: '#f9a8c4', wood: '#ec4899', accent: '#ec4899', accent2: '#fda4af', bg: '#180912', art() {
      box(0, 0, 1024, 1024, rad(512, 512, 60, 690, ['#ffe4ec', '#f9a8c4'])); K.dots(c, 0, 0, 1024, 1024, 46, 5, 'rgba(255,255,255,.45)'); K.laceBorder(c, 66, 66, 892, 892, 22, '#fff5f7', '#f472b6'); K.frame(c, 1024, 1024, 84, 5, '#fb7185', 22);
      for (let i = 0; i < 4; i++) { c.save(); c.translate(512, 512); c.rotate(i * PI / 2); c.translate(-512, -512); K.bow(c, 512, 88, 1.35); K.strawberry(c, 270, 92, 1.55, -0.25); K.strawberry(c, 754, 92, 1.55, 0.25); K.heart(c, 390, 92, 1.35, '#fb7185', '#fff', 2); K.heart(c, 634, 92, 1.35, '#fb7185', '#fff', 2); c.restore(); } for (const [x, y] of [[132, 132], [892, 132], [132, 892], [892, 892]]) K.bow(c, x, y, 2.1);
    } },
    sihir: { felt: '#c084fc', wood: '#9333ea', accent: '#a855f7', accent2: '#fde047', bg: '#12081c', art() {
      box(0, 0, 1024, 1024, lin(0, 0, 1024, 1024, ['#d8b4fe', '#f5d0fe', '#c4b5fd'])); const rd = K.rng(404); for (let i = 0; i < 70; i++) K.sp4(c, rd() * 1024, rd() * 1024, 5 + rd() * 12, i % 3 ? '#fff' : '#fef08a'); K.frame(c, 1024, 1024, 56, 6, '#f6d57a', 26); K.frame(c, 1024, 1024, 74, 2.5, '#fff', 20);
      K.sym(c, 1024, 1024, () => { K.moon(c, 150, 150, 66, -0.4, '#fde68a', '#b45309', 2.5); K.wand(c, 884, 140, 1.9, 0.55); K.bow(c, 512, 88, 1.6, '#f472b6', '#c084fc', '#9d174d'); K.sp4(c, 310, 100, 22, '#fff'); K.sp4(c, 714, 100, 22, '#fef08a'); });
    } }
  };

  // ==================== KIZMA BİRADER ====================
  // Tahta: 1000 x 1000. bg zemin, cell yol karesinin dolgusu ve kenarı, ring kareye göre değişen kenar, see oyuncu karelerinin saydamlığı
  const RGB4 = ['#ec4899', '#38bdf8', '#4ade80', '#facc15'];
  const BOARD = {
    mecha: { shape: 'sq', cell: ['#1e293b', '#5b6b82'], edge: '#0b1018', dark: 1, glow: 1, see: '66', bg() { K.carbon(c, 0, 0, 1000, 1000, 12); K.frame(c, 1000, 1000, 10, 4, '#475569', 14); for (let i = 0; i < 4; i++) { c.save(); c.translate(500, 500); c.rotate(i * PI / 2); c.translate(-500, -500); K.hazard(c, 60, 14, 250, 14, 12); K.hazard(c, 690, 14, 250, 14, 12); K.gear(c, 48, 48, 26, 10, '#64748b', '#0f172a', 0.34); dot(48, 48, 6, '#22d3ee'); c.restore(); } }, mid() { glow('#22d3ee', 26, () => dot(500, 500, 34, rad(500, 500, 3, 36, ['#fff', '#22d3ee', '#0e5a70']), '#a5f3fc', 4)); } },
    oni: { shape: 'sq', cell: ['#f3e7cf', '#d4af37'], edge: '#450a0a', bg() { box(0, 0, 1000, 1000, '#1a0a0c'); K.seigaiha(c, 0, 0, 1000, 1000, 40, '#300b0e', 'rgba(234,179,8,.14)', 1.5); K.frame(c, 1000, 1000, 12, 6, '#eab308', 10); K.sym(c, 1000, 1000, () => { K.jpCloud(c, 92, 62, 1.15, '#7f1d1d', '#eab308', 2); K.jpCloud(c, 908, 62, 1.15, '#141114', '#eab308', 2); K.katana(c, 28, 380, 28, 120, 0.8, '#e5e7eb', '#d4af37'); K.katana(c, 972, 120, 972, 380, 0.8, '#e5e7eb', '#d4af37'); }); }, mid() { K.oni(c, 500, 500, 0.86); } },
    rgb: { shape: 'sq', cell: ['#0b0c12', '#38bdf8'], edge: '#0b0c12', dark: 1, glow: 1, see: '77', ring: i => RGB4[i & 3], bg() { K.carbon(c, 0, 0, 1000, 1000, 10); const g = lin(0, 0, 1000, 1000, ['#ec4899', '#a855f7', '#22d3ee', '#4ade80']); glow('#a855f7', 20, () => K.frame(c, 1000, 1000, 14, 6, g, 24)); K.gamepad(c, 72, 60, 1.3, '#ec4899'); K.gamepad(c, 928, 60, 1.3, '#38bdf8'); K.gamepad(c, 928, 940, 1.3, '#4ade80'); K.gamepad(c, 72, 940, 1.3, '#facc15'); }, mid() { glow('#22d3ee', 18, () => poly([[500, 458], [540, 530], [460, 530]], lin(460, 460, 540, 540, ['#ec4899', '#22d3ee', '#4ade80']))); } },
    yaris: { shape: 'sq', cell: ['#2b2b30', '#facc15'], edge: '#09090b', dark: 1, bg() { box(0, 0, 1000, 1000, '#18181b'); K.dots(c, 0, 0, 1000, 1000, 22, 1.3, 'rgba(255,255,255,.06)'); K.hazard(c, 0, 0, 1000, 20, 14); K.hazard(c, 0, 980, 1000, 20, 14); for (const [x, y] of [[20, 34], [900, 34], [20, 886], [900, 886]]) K.checker(c, x, y, 80, 80, 16); K.sneaker(c, 180, 72, 1.7, '#ef4444'); K.sneaker(c, 820, 72, 1.7, '#38bdf8', -1); K.sneaker(c, 180, 936, 1.7, '#facc15'); K.sneaker(c, 820, 936, 1.7, '#22c55e', -1); }, mid() { K.checker(c, 460, 460, 80, 80, 16); c.strokeStyle = '#facc15'; c.lineWidth = 5; c.strokeRect(460, 460, 80, 80); } },
    krallik: { shape: 'px', cell: ['#cbd5e1', '#0f172a'], edge: '#0f172a', bg() { const s = 1000 / 32; for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) box(i * s, j * s, s + 0.5, s + 0.5, (i + j) % 2 ? '#2a3a55' : '#1f2c42'); for (let i = 0; i < 32; i++) for (const [x, y] of [[i, 0], [i, 31], [0, i], [31, i]]) box(x * s, y * s, s + 0.5, s + 0.5, (x + y) % 2 ? '#22c55e' : '#16a34a'); for (const [x, y] of [[54, 54], [874, 54], [54, 890], [874, 890]]) K.pixelRect(c, x, y, 8, TREE, PXC); }, mid() { K.pixelRect(c, 460, 472, 9, CROWN, PXC); } }
  };
  const PXC = { Y: '#facc15', L: '#fef9c3', D: '#b45309', R: '#ef4444', B: '#38bdf8', G: '#22c55e', N: '#15803d', T: '#78350f', S: '#94a3b8', M: '#64748b', K: '#0f172a', W: '#fde68a' }, CROWN = ['Y...Y...Y', 'YY.YYY.YY', 'YYYYYYYYY', 'YRYBYYRYB', 'YYYYYYYYY'], TREE = ['...GG...', '..GGGG..', '.GGNGGG.', 'GGGGGNGG', '.GNGGGG.', '...TT...', '...TT...'], COIN = ['.KKKKK.', 'KYLLYYK', 'KLYYYDK', 'KLYYYDK', 'KYYYYDK', 'KYYDDDK', '.KKKKK.'], CASTLE = ['S.S.S......S.S.S', 'SSSSS.SSSS.SSSSS', 'MMMMMMMMMMMMMMMM', 'MWWMWWMMMMWWMWWM', 'MWWMWWMKKMWWMWWM', 'MMMMMMMKKMMMMMMM'];
  // yolun bir karesi; dolgu oyuncu rengi olabilir (başlangıç ve bitiş kareleri)
  const cell = (B, x, y, R, k, i = 0) => {
    const f = k ? k + (B.see || '') : B.cell[0], e = k ? (B.see ? k : B.dark ? '#fff' : B.edge) : B.ring ? B.ring(i) : B.cell[1], w = R * 0.13, q = R * 0.93;
    c.lineJoin = 'round'; const draw = () => {
      if (B.shape === 'dot') dot(x, y, R, f, e, w * 1.2);
      else if (B.shape === 'cut') { const t = q * 0.36; poly([[x - q + t, y - q], [x + q - t, y - q], [x + q, y - q + t], [x + q, y + q - t], [x + q - t, y + q], [x - q + t, y + q], [x - q, y + q - t], [x - q, y - q + t]], f, e, w); }
      else if (B.shape === 'px') { box(x - q, y - q, q * 2, q * 2, e); box(x - q + w, y - q + w, (q - w) * 2, (q - w) * 2, f); box(x - q + w, y - q + w, (q - w) * 2, w, 'rgba(255,255,255,.45)'); box(x - q + w, y + q - w * 2, (q - w) * 2, w, 'rgba(0,0,0,.25)'); return; }
      else { rr(x - q, y - q, q * 2, q * 2, q * (B.shape === 'sq' ? 0.22 : B.shape === 'stone' ? 0.55 : 0.42)); paint(f, e, w); }
      if (B.shape === 'round' || B.shape === 'stone') { c.beginPath(); c.arc(x, y, R * 0.66, PI * 1.05, PI * 1.45); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
    }; if (k && B.glow) glow(k, 14, draw); else draw();
  };

  // Evler: 1000 x 1000, k = oyuncu rengi, H = taş yuvaları, r = yuva yarıçapı
  const yard = (k, bg, fn, w = 40, e = 'rgba(0,0,0,.35)') => { rr(0, 0, 1000, 1000, 154); c.save(); c.clip(); box(0, 0, 1000, 1000, bg); fn(); c.restore(); rr(w / 2, w / 2, 1000 - w, 1000 - w, 154 - w / 2); paint(null, e, w + 10); rr(w / 2, w / 2, 1000 - w, 1000 - w, 154 - w / 2); paint(null, k, w); };
  const wash = (k, a) => { c.globalAlpha = a; box(0, 0, 1000, 1000, k); c.globalAlpha = 1; };
  const BASE = {
    mecha: (k, H, r) => yard(k, '#273244', () => { K.carbon(c, 0, 0, 1000, 1000, 40); rr(70, 70, 860, 860, 90); paint('#273244', '#64748b', 14); K.hazard(c, 260, 44, 480, 44, 32); K.hazard(c, 260, 912, 480, 44, 32); H.forEach(([x, y]) => line([[500, 520], [x, y]], k, 22)); H.forEach(([x, y]) => { dot(x, y, r, '#0f172a', k, 20); dot(x, y, r - 34, null, '#475569', 6); }); dot(500, 520, 170, rad(500, 520, 8, 170, [[0, '#fff'], [0.4, k], [1, k + '00']])); }, 30, '#0b1018'),
    oni: (k, H, r) => yard(k, '#180c0d', () => { K.seigaiha(c, 0, 0, 1000, 1000, 100, '#2a0b0d', 'rgba(234,179,8,.25)', 5); wash(k, 0.16); K.oni(c, 500, 520, 4.6, k); H.forEach(([x, y]) => dot(x, y, r - 8, 'rgba(12,6,8,.86)', '#eab308', 18)); }, 34, '#eab308'),
    rgb: (k, H, r) => yard(k, '#0c0d14', () => { K.carbon(c, 0, 0, 1000, 1000, 60); wash(k, 0.08); const g = lin(0, 0, 1000, 1000, ['#ec4899', '#a855f7', '#22d3ee', '#4ade80']); rr(62, 62, 876, 876, 104); paint(null, g, 14); H.forEach(([x, y]) => line([[500, 520], [x, y]], g, 18)); glow(k, 40, () => { dot(500, 520, 120, '#0c0d14', g, 20); H.forEach(([x, y]) => dot(x, y, r - 4, '#090a10', k, 22)); }); K.gamepad(c, 500, 520, 3, k); }, 26, '#05060a'),
    yaris: (k, H, r) => yard(k, '#202024', () => { K.dots(c, 0, 0, 1000, 1000, 60, 5, 'rgba(255,255,255,.07)'); K.checker(c, 30, 30, 200, 200, 40); K.checker(c, 770, 770, 200, 200, 40); K.hazard(c, 0, 30, 1000, 50, 40); K.hazard(c, 0, 920, 1000, 50, 40); K.splatter(c, 500, 500, 190, k, 91); H.forEach(([x, y]) => K.wheel(c, x, y, r, '#e5e7eb', '#09090b')); K.skateboard(c, 500, 520, 5.6, 0.12, k); }, 34, '#09090b'),
    krallik: (k, H, r) => yard(k, '#7dd3fc', () => { K.pixelRect(c, 0, 40, 62.5, CASTLE, PXC); for (let i = 0; i < 16; i++) box(i * 62.5, 415, 63, 600, i % 2 ? '#22c55e' : '#1fb455'); rr(70, 90, 860, 860, 40); paint(k + '70', '#0f172a', 14); H.forEach(([x, y]) => { box(x - r + 10, y - r + 10, 2 * r - 20, 2 * r - 20, 'rgba(15,23,42,.55)'); K.pixelRect(c, x - 101, y - 101, 29, COIN, PXC); }); K.pixelRect(c, 428, 478, 16, CROWN, PXC); }, 34, '#0f172a')
  };

  const BHOLE = [[265, 279], [735, 279], [265, 765], [735, 765]];
  // Oyunun kendi birimleriyle çağrılan parçalar: zemin (yarı boy h), ev, kare, göbek
  const inUnit = (ctx, x, y, h, fn) => on(ctx, () => { c.translate(x - h, y - h); c.scale(h / 500, h / 500); fn(); });
  const kb = {
    has: id => !!BOARD[id], line: id => BOARD[id].cell[1],
    bg: (ctx, id, h) => inUnit(ctx, 0, 0, h, () => { c.beginPath(); c.rect(0, 0, 1000, 1000); c.clip(); BOARD[id].bg(); }),
    mid: (ctx, id, h) => inUnit(ctx, 0, 0, h, () => BOARD[id].mid()),
    cell: (ctx, id, x, y, r, k, i) => inUnit(ctx, x, y, r * 500 / 36, () => cell(BOARD[id], 500, 500, 36, k, i)),
    yard: (ctx, id, x, y, h, k, n) => { if (!BASE[id]) return false; inUnit(ctx, x, y, h, () => BASE[id](k, BHOLE.slice(0, n), 147)); return true; }
  };
  // Marketteki küçük tahta
  const TRK = (() => { const q = [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [5, 0]], L = []; for (let r = 0; r < 4; r++) q.forEach(p => L.push(turn4(p, r))); return L; })();
  function turn4([x, y], r) { for (let i = 0; i < r; i++) [x, y] = [10 - y, x]; return [x, y]; }
  const plainYard = (x, y, h, k) => { const R = h * 0.31; rr(x - h, y - h, h * 2, h * 2, R); paint(k + '40', k, h * 0.05); BHOLE.forEach(([a, b]) => dot(x + (a - 500) / 500 * h, y + (b - 500) / 500 * h, h * 0.294, 'rgba(10,6,18,.6)', k, h * 0.05)); };
  const boardThumb = id => {
    const U = v => (v - 5) * 0.86 / 9.9 * 1000 + 500, KC = ['#ef4444', '#3b82f6', '#22c55e', '#f5b81f'], B = BOARD[id];
    if (B) B.bg(); else box(0, 0, 1000, 1000, rad(500, 500, 60, 720, ['#3b2a63', '#170f2a']));
    KC.forEach((k, q) => plainYard(U(q === 0 || q === 3 ? 1.74 : 8.26), U(q < 2 ? 2.02 : 7.98), 137, k));
    const one = (x, y, r, k, i) => (B ? cell(B, U(x), U(y), r, k, i) : dot(U(x), U(y), r, k || '#f5f0fb', k ? '#fff' : 'rgba(0,0,0,.4)', 5));
    TRK.forEach((p, i) => one(...p, 36, i % 10 ? null : KC[i / 10], i)); KC.forEach((k, q) => [1, 2, 3, 4].forEach(x => one(...turn4([x, 5], q), 34, k))); if (B) B.mid(); else dot(500, 500, 40, null, 'rgba(255,255,255,.3)', 5);
  };
  const plainBack = () => { box(0, 0, 500, 710, '#f6f1fb'); box(28, 28, 444, 654, lin(0, 0, 500, 710, ['#24232a', '#0a0a0d'])); c.save(); c.beginPath(); c.rect(28, 28, 444, 654); c.clip(); for (let i = -30; i < 60; i++) { line([[i * 28, 0], [i * 28 + 710, 710]], 'rgba(255,255,255,.09)', 4); line([[i * 28, 710], [i * 28 + 710, 0]], 'rgba(255,255,255,.09)', 4); } c.restore(); dot(250, 355, 105, 'rgba(0,0,0,.7)', 'rgba(255,255,255,.55)', 8); c.fillStyle = '#fff'; c.font = '800 130px Inter, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('F', 250, 362); };
  const plainBase = k => { rr(0, 0, 1000, 1000, 154); paint('#241a3d'); plainYard(500, 500, 480, k); };

  // ==================== ADLAR VE FİYATLAR ====================
  // api/hesap.mjs içindeki ITEMS ile aynı kalmalı. Günlük kazanç sınırı 300 coin: en ucuzu iki üç gün, en pahalısı on gün ister.
  const ITEMS = {}, put = (kind, L) => L.forEach(([id, name, price]) => { ITEMS[kind + ':' + id] = [name, price]; });
  put('uno', [['graffiti', 'Sokak', 1200], ['piksel', 'Sevimli Piksel', 1200], ['bulut', 'Masal Bulutları', 1200], ['yaris', 'Yarış', 1200], ['sehir', 'Gece Şehri', 1200], ['ates', 'Alev', 1800], ['fiyonk', 'Pembe Fiyonk', 1800], ['rgb', 'RGB', 2800], ['ejder', 'Ejderha', 2800], ['sihir', 'Sihirli Kız', 2800]]);
  put('pisti', [['zincir', 'Kaykay', 1200], ['sokak', 'Sokak', 1200], ['takim', 'Takımyıldız', 1200], ['minik', 'Minik Dostlar', 1200], ['mecha', 'Mecha', 1800], ['fiyonk', 'Pembe Fiyonk', 1800], ['orman', 'Masal Ormanı', 1800], ['kitsune', 'Kitsune', 2800], ['samuray', 'Samuray', 2800], ['sihir', 'Sihirli Kız', 2800]]);
  put('kboard', [['yaris', 'Yarış', 1900], ['krallik', 'Piksel Krallık', 1900], ['mecha', 'Mecha', 3000], ['oni', 'Oni', 3000], ['rgb', 'RGB', 3000]]);
  put('kbase', [['yaris', 'Jantlar', 1200], ['krallik', 'Piksel Krallık', 1200], ['mecha', 'Mecha', 1800], ['oni', 'Oni', 1800], ['rgb', 'RGB', 1800]]);
  put('rack', [['tel', 'Gül ağacı, altın tel', 750], ['sedef', 'Ceviz, sedef kakma', 900], ['telkari', 'Abanoz, gümüş telkari', 1000], ['ebru', 'Ebru', 1100], ['mermer', 'Siyah mermer', 1200], ['iznik', 'İznik bahçesi', 1400], ['bogaz', 'Boğaz akşamı', 1600], ['kapadokya', 'Kapadokya sabahı', 1800], ['duvar', 'Sokak duvarı', 1800], ['sehir', 'Gece şehri', 1800], ['fiyonk', 'Pembe fiyonk', 1800], ['sihir', 'Sihirli kız', 2800], ['oni', 'Oni', 2800], ['ejder', 'Ejderha', 2800]]);
  put('table', [['konak', 'Konak', 750], ['mehtap', 'Mehtap', 850], ['deko', 'Pera gecesi', 950], ['ebru', 'Mürdüm ebru', 1050], ['hali', 'Saray halısı', 1300], ['duvar', 'Sokak duvarı', 1800], ['sehir', 'Gece şehri', 1800], ['fiyonk', 'Pembe fiyonk', 1800], ['sihir', 'Sihirli kız', 2800], ['oni', 'Oni', 2800], ['ejder', 'Ejderhalar', 2800]]);

  const KIND = {
    uno: { title: 'Kart sırtları', free: ['klasik', 'Klasik'], w: 500, h: 710, draw: id => (UNO[id] || UNO.klasik)() },
    pisti: { title: 'Kart sırtları', free: ['sade', 'Sade'], w: 500, h: 710, draw: id => (PISTI[id] || plainBack)() },
    kboard: { title: 'Tahtalar', free: ['sade', 'Sade'], w: 1000, h: 1000, draw: boardThumb, note: 'Tahtayı yalnızca sen görürsün.' },
    kbase: { title: 'Evler', free: ['sade', 'Sade'], w: 1000, h: 1000, draw: id => (BASE[id] || plainBase)('#3b82f6', BHOLE, 147), note: 'Evini masadaki herkes görür, rengi senin rengin olur.' }
  };

  // ==================== SEÇİM ====================
  const KEY = 'flix_skins_v1', read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const has = (kind, id) => typeof id === 'string' && (id === KIND[kind].free[0] || Object.hasOwn(ITEMS, kind + ':' + id)), owns = (kind, id) => id === KIND[kind].free[0] || !W.FX || W.FX.owns(kind + ':' + id);
  const cur = kind => { const id = read()[kind]; return has(kind, id) && owns(kind, id) ? id : KIND[kind].free[0]; };
  const tell = () => dispatchEvent(new Event('skin'));
  const pick = (kind, id) => { if (!has(kind, id) || !owns(kind, id)) return; localStorage.setItem(KEY, JSON.stringify({ ...read(), [kind]: id })); if (W.FX) W.FX.save(); tell(); };
  const use = o => { if (!o || typeof o !== 'object') return; const n = read(); for (const k in KIND) if (has(k, o[k])) n[k] = o[k]; localStorage.setItem(KEY, JSON.stringify(n)); tell(); }; // hesaptan gelen seçim

  // ==================== RESİM ====================
  const paintTo = (cv, kind, id) => { const K = KIND[kind], x = cv.getContext('2d'); x.save(); x.scale(cv.width / K.w, cv.height / K.h); on(x, () => K.draw(id)); x.restore(); return cv; };
  const canvas = (kind, id, w) => { const cv = D.createElement('canvas'); cv.width = w; cv.height = Math.round(w * KIND[kind].h / KIND[kind].w); return paintTo(cv, kind, id); };
  const urls = {}; // 2D kartların arkası: bir kez çizilir, sonra resim gibi kullanılır
  const url = (kind, id) => { const k = kind + ':' + id; if (urls[k]) return urls[k].u; const b = atob(canvas(kind, id, 300).toDataURL('image/jpeg', 0.92).split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); const u = URL.createObjectURL(new Blob([a], { type: 'image/jpeg' })), im = new Image(); im.src = u; urls[k] = { u, im }; return u; };

  // ==================== MARKET ====================
  const CSS = `#skMarket .modal-box{max-width:900px;width:100%;max-height:calc(100dvh - 32px);overflow:hidden;padding:0;display:flex;flex-direction:column}
  .sk-head{display:flex;align-items:center;gap:10px;padding:14px 16px 10px;flex-shrink:0}.sk-head h2{font-size:1.1rem;font-weight:800;margin:0;color:#fff}.sk-head .sk-bal{margin-left:auto;font-weight:800;color:#fff;font-variant-numeric:tabular-nums}.sk-head .icon-btn{width:30px;height:30px;font-size:.8rem}
  .sk-tabs{display:flex;gap:6px;padding:0 16px 10px;flex-shrink:0}.sk-tabs button{flex:1;padding:9px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:inherit;font:inherit;font-size:.82rem;font-weight:700;cursor:pointer}.sk-tabs button.on{background:rgba(255,255,255,.16);border-color:var(--accent2,#c084fc);color:#fff}
  .sk-body{overflow-y:auto;overscroll-behavior:contain;padding:2px 16px 16px;min-height:0}.sk-note{font-size:.76rem;line-height:1.5;color:var(--muted,#b9b2c8);margin:0 0 12px}.sk-note a{color:#fff}
  .sk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--skw,138px),1fr));gap:12px}
  .sk-it{display:flex;flex-direction:column;gap:7px;padding:8px;border-radius:14px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);min-width:0}.sk-it.on{border-color:var(--accent2,#c084fc)}
  .sk-see{padding:0;border:0;background:none;cursor:zoom-in;display:block;border-radius:9px;transition:transform .18s}.sk-see:hover{transform:translateY(-3px)}.sk-see canvas{width:100%;height:auto;display:block;border-radius:9px;box-shadow:0 6px 16px rgba(0,0,0,.4)}
  .sk-it b{font-size:.8rem;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sk-p{font-size:.78rem;font-weight:700;color:#ffe0a0}.sk-it .btn{width:100%;margin-top:auto}.sk-it .btn:disabled{opacity:.55;cursor:default}
  .sk-big{position:absolute;inset:0;z-index:8;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px;border-radius:inherit;background:rgba(8,5,16,.82);perspective:1100px}.sk-big.on{display:flex}.sk-big canvas{max-width:min(78vw,560px);max-height:calc(100% - 100px);border-radius:16px;box-shadow:0 30px 60px rgba(0,0,0,.6);transition:transform .16s ease-out;touch-action:none}.sk-big .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center}.sk-big b{color:#fff}
  @media (max-width:520px){.sk-grid{grid-template-columns:1fr 1fr}}`;
  let kinds = null, tab = '', job = 0, big = null, busy = false; const $i = id => D.getElementById(id), nf = n => Number(n).toLocaleString('tr-TR');
  const coins = () => (W.FX ? W.FX.me().coins : 0), coin = n => (W.FX && W.FX.coin ? W.FX.coin() : '') + ' ' + nf(n), note = t => { if (typeof W.showToast === 'function') W.showToast(t); }, snd = () => { try { if (typeof SFX !== 'undefined' && SFX.click) SFX.click(); } catch (e) {} };
  const list = kind => [[KIND[kind].free[0], KIND[kind].free[1], 0], ...Object.keys(ITEMS).filter(k => k.startsWith(kind + ':')).map(k => [k.slice(kind.length + 1), ...ITEMS[k]])];
  const state = (kind, id, price) => { const own = owns(kind, id), on = cur(kind) === id, less = price - coins(); return { own, on, less, text: on ? 'Kullanılıyor' : own ? 'Kullan' : less > 0 ? `${nf(less)} coin eksik` : 'Satın al', off: on || (!own && less > 0) }; };
  const btn = (kind, id, price) => { const s = state(kind, id, price); return `<button type="button" class="btn btn-sm${!s.own && !s.off ? ' btn-primary' : ''}" data-sk="${id}" ${s.off ? 'disabled' : ''}>${s.text}</button>`; };
  function build() {
    if ($i('skMarket')) return; const st = D.createElement('style'); st.textContent = CSS; D.head.append(st);
    const m = D.createElement('div'); m.id = 'skMarket'; m.className = 'modal-bg'; m.innerHTML = `<div class="modal-box liquid-glass" role="dialog" aria-modal="true" aria-label="Market"><div class="sk-head"><h2>Market</h2><span class="sk-bal"></span><button type="button" class="icon-btn" data-skx aria-label="Kapat">✕</button></div><div class="sk-tabs" ${kinds.length < 2 ? 'hidden style="display:none"' : ''}>${kinds.map(k => `<button type="button" data-skt="${k}">${KIND[k].title}</button>`).join('')}</div><div class="sk-body"><p class="sk-note"></p><div class="sk-grid"></div></div><div class="sk-big"></div></div>`;
    D.body.append(m);
    m.addEventListener('click', e => {
      const t = e.target; if (t === m || t.closest('[data-skx]')) return close(); const a = t.closest('[data-skt]'), b = t.closest('[data-sk]'), v = t.closest('[data-skv]'); if (a) { tab = a.dataset.skt; snd(); draw(true); return; } if (b) return act(tab, b.dataset.sk); if (v) return show(v.dataset.skv); if (t.closest('[data-skb]') || t.classList.contains('sk-big')) show(null);
    });
    m.addEventListener('pointermove', e => { const cv = m.querySelector('.sk-big canvas'); if (!big || !cv) return; const r = m.querySelector('.sk-big').getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; cv.style.transform = `rotateY(${(x * 34).toFixed(1)}deg) rotateX(${(-y * 26).toFixed(1)}deg)`; });
    D.addEventListener('keydown', e => { if (e.key === 'Escape' && m.classList.contains('open')) { e.stopPropagation(); big ? show(null) : close(); } }, true);
  }
  const close = () => { show(null); job++; if (typeof W.closeModal === 'function') W.closeModal('skMarket'); else $i('skMarket').classList.remove('open'); };
  function show(id) {
    big = id; const e = $i('skMarket').querySelector('.sk-big'); e.classList.toggle('on', !!id); if (!id) { e.textContent = ''; return; }
    const it = list(tab).find(x => x[0] === id), s = state(tab, id, it[2]); e.innerHTML = `<div class="row"><b>${it[1]}</b>${s.own ? '' : `<span class="sk-p">${coin(it[2])}</span>`}</div><div class="row">${btn(tab, id, it[2])}<button type="button" class="btn btn-sm" data-skb>Geri</button></div>`; e.prepend(canvas(tab, id, KIND[tab].w === 500 ? 500 : 900));
  }
  function draw(fresh) {
    const m = $i('skMarket'); if (!m) return; const L = list(tab), K = KIND[tab], g = m.querySelector('.sk-grid'), guest = W.FX && !W.FX.logged;
    m.querySelector('.sk-bal').innerHTML = coin(coins()); m.querySelectorAll('[data-skt]').forEach(b => b.classList.toggle('on', b.dataset.skt === tab));
    m.querySelector('.sk-note').innerHTML = [K.note || '', guest ? 'Misafirken aldıkların hesaba geçmez, önce <a href="profil.html">hesap aç</a>.' : ''].filter(Boolean).join(' '); m.querySelector('.sk-note').style.display = K.note || guest ? '' : 'none';
    if (!fresh && g.dataset.k === tab) { L.forEach(([id, , price], i) => { const e = g.children[i], s = state(tab, id, price); e.classList.toggle('on', s.on); e.querySelector('.sk-p').style.display = s.own ? 'none' : ''; e.querySelector('.btn').outerHTML = btn(tab, id, price); }); if (big) show(big); return; }
    g.dataset.k = tab; g.style.setProperty('--skw', K.w === 500 ? '138px' : '190px'); const w = K.w === 500 ? 260 : 380;
    g.innerHTML = L.map(([id, name, price]) => { const s = state(tab, id, price); return `<div class="sk-it${s.on ? ' on' : ''}"><button type="button" class="sk-see" data-skv="${id}" aria-label="${name}, büyüt"><canvas width="${w}" height="${Math.round(w * K.h / K.w)}"></canvas></button><b>${name}</b><span class="sk-p" ${s.own ? 'style="display:none"' : ''}>${coin(price)}</span>${btn(tab, id, price)}</div>`; }).join('');
    m.querySelector('.sk-body').scrollTop = 0; const J = ++job, kind = tab, cvs = [...g.querySelectorAll('.sk-see canvas')]; let i = 0; (function next() { if (J !== job || i >= cvs.length) return; paintTo(cvs[i], kind, L[i][0]); i++; requestAnimationFrame(next); })(); // kare başına bir desen, takılmasın
  }
  async function act(kind, id) {
    if (busy) return; const it = list(kind).find(x => x[0] === id); if (!it) return;
    if (!owns(kind, id)) { busy = true; try { await W.FX.buy(kind + ':' + id, it[2]); note(`${it[1]} artık senin.`); } catch (e) { note(e.message); draw(); return; } finally { busy = false; } }
    snd(); pick(kind, id); draw();
  }
  const open = k => { if (k && KIND[k]) tab = k; build(); big = null; draw(true); if (typeof W.openModal === 'function') W.openModal('skMarket'); else $i('skMarket').classList.add('open'); };
  // Sayfa hangi türleri sattığını söyler; [data-market] taşıyan her düğme marketi açar
  const market = (...k) => { kinds = k; tab = k[0]; D.addEventListener('click', e => { const b = e.target.closest('[data-market]'); if (b) { e.preventDefault(); open(); } }); const hook = () => { if (!W.FX) return; W.FX.on(() => { const m = $i('skMarket'); if (m && m.classList.contains('open')) draw(); const now = kinds.map(cur).join(); if (now !== last) { last = now; tell(); } }); last = kinds.map(cur).join(); tell(); }; let last = ''; addEventListener('flix', hook, { once: true }); };

  const SKIN = { items: ITEMS, has, cur, pick, use, all: read, url, canvas, market, open, kb, rack: RACK, table: TABLE, on, clean: (kind, id) => (has(kind, id) ? id : KIND[kind].free[0]), paint: (ctx, kind, id) => on(ctx, () => KIND[kind].draw(id)) };
  return SKIN;
})();

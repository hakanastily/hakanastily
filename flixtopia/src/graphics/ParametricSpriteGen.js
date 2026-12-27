import { TILE_SIZE } from '../core/Constants.js';
import { createOffscreen, shadeHex } from './PixelMatrix.js';

function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Hue-Shifted 5-Ton Palet: parlak tonlar hafif sıcak, gölgeler derin soğuk/harmonik tona kayar.
 */
function buildHarmonicPalette(hex) {
  return {
    hi: shadeHex(hex, 1.32),
    main: hex,
    mid: shadeHex(hex, 0.85),
    sh: shadeHex(hex, 0.64),
    outline: shadeHex(hex, 0.36),
  };
}

function applyAutoTileBorders(ctx, ox, mask, outline, hi, sh) {
  const N = (mask & 1) !== 0;
  const E = (mask & 2) !== 0;
  const S = (mask & 4) !== 0;
  const W = (mask & 8) !== 0;
  const s = TILE_SIZE;

  if (!N) { ctx.fillStyle = hi; ctx.fillRect(ox, 2, s, 2); }
  if (!W) { ctx.fillStyle = hi; ctx.fillRect(ox + 2, 0, 2, s); }
  if (!S) { ctx.fillStyle = sh; ctx.fillRect(ox, s - 4, s, 2); }
  if (!E) { ctx.fillStyle = sh; ctx.fillRect(ox + s - 4, 0, 2, s); }

  ctx.fillStyle = outline;
  if (!N) ctx.fillRect(ox, 0, s, 2);
  if (!S) ctx.fillRect(ox, s - 2, s, 2);
  if (!W) ctx.fillRect(ox, 0, 2, s);
  if (!E) ctx.fillRect(ox + s - 2, 0, 2, s);

  if (!N && !W) ctx.fillRect(ox + 2, 2, 2, 2);
  if (!N && !E) ctx.fillRect(ox + s - 4, 2, 2, 2);
  if (!S && !W) ctx.fillRect(ox + 2, s - 4, 2, 2);
  if (!S && !E) ctx.fillRect(ox + s - 4, s - 4, 2, 2);
}

function drawParametricTile(ctx, ox, mask, item) {
  const spec = item.spriteSpec;
  if (!spec) return;
  const kind = spec.kind;
  const pal = buildHarmonicPalette(spec.base || item.color || '#64748b');
  const rng = createRng(item.id * 97 + 13);

  // ================= 1. İKONİK FARMABLE SERİSİ =================
  if (kind === 'farmable_pepper') {
    ctx.fillStyle = pal.main;
    ctx.fillRect(ox, 0, 32, 32);
    // Kor biber dokusu + parlayan çekirdekler + üst yeşil yaprak
    for (let y = 2; y < 30; y += 2) {
      for (let x = 2; x < 30; x += 2) {
        const r = rng();
        ctx.fillStyle = r < 0.25 ? spec.accent : r < 0.45 ? pal.sh : pal.main;
        ctx.fillRect(ox + x, y, 2, 2);
      }
    }
    ctx.fillStyle = '#fde047';
    ctx.fillRect(ox + 8, 12, 4, 4);
    ctx.fillRect(ox + 18, 18, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 8, 12, 2, 2);
    if ((mask & 1) === 0) {
      ctx.fillStyle = spec.leaf;
      ctx.fillRect(ox + 4, 2, 24, 5);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(ox + 6, 2, 16, 2);
    }
    applyAutoTileBorders(ctx, ox, mask, '#450a0a', '#fb923c', '#7f1d1d');
    return;
  }

  if (kind === 'farmable_aqua') {
    ctx.fillStyle = 'rgba(14, 165, 233, 0.52)';
    ctx.fillRect(ox, 0, 32, 32);
    // Su dalgası + cam parlama
    ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.fillRect(ox + 4, 5, 10, 2);
    ctx.fillRect(ox + 16, 8, 8, 2);
    // İçinde yüzen minik turuncu tropik balık
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(ox + 11, 14, 10, 6);
    ctx.fillStyle = spec.fish || '#f97316';
    ctx.fillRect(ox + 12, 15, 8, 4);
    ctx.fillRect(ox + 9, 14, 3, 6);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(ox + 14, 15, 2, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 18, 16, 1, 1);
    // Alt mercan çakılları
    ctx.fillStyle = '#eab676';
    ctx.fillRect(ox + 4, 26, 24, 3);
    applyAutoTileBorders(ctx, ox, mask, '#075985', '#bae6fd', '#0369a1');
    return;
  }

  if (kind === 'farmable_lattice') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    // Parlak neon lazer ızgara hatları
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 2, 7, 28, 2);
    ctx.fillRect(ox + 2, 15, 28, 2);
    ctx.fillRect(ox + 2, 23, 28, 2);
    ctx.fillRect(ox + 7, 2, 2, 28);
    ctx.fillRect(ox + 15, 2, 2, 28);
    ctx.fillRect(ox + 23, 2, 2, 28);
    // Kesişim noktalarında neon çekirdek
    ctx.fillStyle = spec.core;
    for (const gx of [7, 15, 23]) {
      for (const gy of [7, 15, 23]) {
        ctx.fillRect(ox + gx, gy, 2, 2);
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 15, 15, 2, 2);
    applyAutoTileBorders(ctx, ox, mask, '#020617', spec.accent, '#1e1b4b');
    return;
  }

  if (kind === 'farmable_sorcerer') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    // Büyülü rün çerçevesi ve merkez altın yıldız
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 4, 4, 24, 24);
    ctx.fillStyle = '#2e1065';
    ctx.fillRect(ox + 6, 6, 20, 20);
    ctx.fillStyle = spec.star;
    ctx.fillRect(ox + 14, 8, 4, 16);
    ctx.fillRect(ox + 8, 14, 16, 4);
    ctx.fillRect(ox + 11, 11, 10, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 14, 14, 4, 4);
    applyAutoTileBorders(ctx, ox, mask, '#140424', '#d8b4fe', '#2e1065');
    return;
  }

  // ================= 2. İLERİ MAKİNELER & ETKİLEŞİMLİ BLOKLAR =================
  if (kind === 'machine_atm') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 2, 1, 28, 30);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 3, 24, 26);
    // Üst yeşil ekran + elmas ikonu
    ctx.fillStyle = '#052e16';
    ctx.fillRect(ox + 6, 5, 20, 10);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 8, 7, 16, 6);
    ctx.fillStyle = spec.gold;
    ctx.fillRect(ox + 14, 8, 4, 4);
    // Tuş takımı + Gem haznesi
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ox + 7, 17, 10, 5);
    ctx.fillStyle = spec.gold;
    ctx.fillRect(ox + 19, 17, 6, 3);
    ctx.fillStyle = '#020617';
    ctx.fillRect(ox + 7, 24, 18, 4);
    return;
  }

  if (kind === 'machine_tackle') {
    // Kırmızı balıkçı kutusu + üst kulp + metal kilit
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(ox + 10, 4, 12, 5);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 12, 6, 8, 2);
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(ox + 2, 9, 28, 22);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 11, 24, 18);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(ox + 4, 11, 24, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 3, 17, 26, 2);
    ctx.fillStyle = spec.trim;
    ctx.fillRect(ox + 13, 15, 6, 5);
    // Minik balık amblemi
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(ox + 8, 22, 8, 4);
    ctx.fillRect(ox + 16, 21, 3, 6);
    return;
  }

  if (kind === 'machine_gravity') {
    ctx.fillStyle = '#090212';
    ctx.fillRect(ox + 2, 2, 28, 28);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 4, 24, 24);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 7, 7, 18, 18);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 10, 10, 12, 12);
    ctx.fillStyle = spec.core;
    ctx.fillRect(ox + 12, 12, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 14, 14, 4, 4);
    // Köşe bobinleri
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(ox + 4, 4, 4, 4);
    ctx.fillRect(ox + 24, 4, 4, 4);
    ctx.fillRect(ox + 4, 24, 4, 4);
    ctx.fillRect(ox + 24, 24, 4, 4);
    return;
  }

  if (kind === 'machine_dice') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 2, 2, 28, 28);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(ox + 4, 4, 24, 24);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 4, 22, 22);
    ctx.fillStyle = spec.dot;
    for (const [dx, dy] of [[8, 8], [20, 8], [14, 14], [8, 20], [20, 20]]) {
      ctx.fillRect(ox + dx, dy, 4, 4);
    }
    return;
  }

  if (kind === 'machine_roulette') {
    ctx.fillStyle = '#451a03';
    ctx.fillRect(ox + 2, 2, 28, 28);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 4, 24, 24);
    ctx.fillStyle = spec.red;
    ctx.fillRect(ox + 6, 6, 10, 10);
    ctx.fillRect(ox + 16, 16, 10, 10);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 16, 6, 10, 10);
    ctx.fillRect(ox + 6, 16, 10, 10);
    ctx.fillStyle = spec.green;
    ctx.fillRect(ox + 14, 6, 4, 4);
    ctx.fillStyle = spec.gold;
    ctx.fillRect(ox + 12, 12, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 15, 15, 2, 2);
    return;
  }

  if (kind === 'conveyor') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 2, 4, 28, 24);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 2, 2, 28, 6);
    // Yönlü ok chevrons
    ctx.fillStyle = spec.accent;
    for (const cx of [7, 16, 25]) {
      if (spec.dir > 0) {
        ctx.fillRect(ox + cx - 2, 12, 2, 2);
        ctx.fillRect(ox + cx, 14, 2, 4);
        ctx.fillRect(ox + cx - 2, 18, 2, 2);
      } else {
        ctx.fillRect(ox + cx + 2, 12, 2, 2);
        ctx.fillRect(ox + cx, 14, 2, 4);
        ctx.fillRect(ox + cx + 2, 18, 2, 2);
      }
    }
    // Alt silindir tekerlekler
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ox + 5, 24, 4, 4);
    ctx.fillRect(ox + 14, 24, 4, 4);
    ctx.fillRect(ox + 23, 24, 4, 4);
    return;
  }

  if (kind === 'teleporter') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 2, 22, 28, 10);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 24, 24, 6);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 6, 21, 20, 4);
    // Yukarı yükselen portal ışın huzmesi
    ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.fillRect(ox + 7, 4, 18, 17);
    ctx.fillStyle = 'rgba(192, 132, 252, 0.55)';
    ctx.fillRect(ox + 11, 6, 10, 15);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 14, 10, 4, 10);
    return;
  }

  if (kind === 'trampoline') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 2, 14, 28, 16);
    ctx.fillStyle = spec.frame;
    ctx.fillRect(ox + 4, 18, 3, 14);
    ctx.fillRect(ox + 25, 18, 3, 14);
    ctx.fillRect(ox + 14, 20, 4, 10);
    // Üst yaylı zıplama yüzeyi
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 1, 10, 30, 8);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 3, 11, 26, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 8, 12, 16, 2);
    return;
  }

  if (kind === 'speed_pad') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 1, 22, 30, 10);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 3, 24, 26, 6);
    ctx.fillStyle = spec.accent;
    for (const ax of [6, 14, 22]) {
      ctx.fillRect(ox + ax, 25, 4, 4);
    }
    ctx.fillStyle = spec.glow;
    ctx.fillRect(ox + 4, 21, 24, 2);
    return;
  }

  if (kind === 'secret') {
    // Dışarıdan taş duvar gibi görünür ama köşede çok hafif mor gizem pikseli
    ctx.fillStyle = '#334155';
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 2, 2, 13, 12);
    ctx.fillRect(ox + 17, 2, 13, 12);
    ctx.fillRect(ox + 2, 16, 13, 14);
    ctx.fillRect(ox + 17, 16, 13, 14);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 2, 2, 13, 2);
    ctx.fillRect(ox + 17, 2, 13, 2);
    ctx.fillStyle = 'rgba(192, 132, 252, 0.55)';
    ctx.fillRect(ox + 15, 14, 2, 2);
    return;
  }

  if (kind === 'ladder') {
    ctx.fillStyle = '#45260c';
    ctx.fillRect(ox + 5, 0, 5, 32);
    ctx.fillRect(ox + 22, 0, 5, 32);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 6, 0, 3, 32);
    ctx.fillRect(ox + 23, 0, 3, 32);
    for (const ry of [4, 12, 20, 28]) {
      ctx.fillStyle = '#45260c';
      ctx.fillRect(ox + 6, ry, 20, 4);
      ctx.fillStyle = spec.accent;
      ctx.fillRect(ox + 8, ry + 1, 16, 2);
    }
    return;
  }

  if (kind === 'machine_chest') {
    ctx.fillStyle = '#261408';
    ctx.fillRect(ox + 2, 6, 28, 25);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 8, 24, 21);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(ox + 4, 8, 24, 6);
    ctx.fillStyle = spec.trim;
    ctx.fillRect(ox + 2, 14, 28, 3);
    ctx.fillRect(ox + 6, 8, 3, 21);
    ctx.fillRect(ox + 23, 8, 3, 21);
    ctx.fillStyle = spec.lock;
    ctx.fillRect(ox + 13, 13, 6, 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 15, 15, 2, 3);
    return;
  }

  if (kind === 'machine_camera') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(ox + 14, 2, 4, 9);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 5, 9, 22, 13);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 7, 11, 18, 9);
    ctx.fillStyle = spec.lens;
    ctx.fillRect(ox + 21, 12, 5, 7);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(ox + 23, 14, 2, 3);
    ctx.fillStyle = spec.led;
    ctx.fillRect(ox + 9, 13, 3, 3);
    return;
  }

  if (kind === 'machine_board') {
    ctx.fillStyle = '#451a03';
    ctx.fillRect(ox + 2, 3, 28, 24);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 5, 24, 20);
    ctx.fillStyle = spec.cork;
    ctx.fillRect(ox + 6, 7, 20, 16);
    // İğneli not kağıtları
    ctx.fillStyle = spec.note;
    ctx.fillRect(ox + 8, 9, 7, 7);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(ox + 17, 10, 7, 6);
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(ox + 11, 16, 8, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(ox + 11, 9, 2, 2);
    ctx.fillRect(ox + 20, 10, 2, 2);
    return;
  }

  if (kind === 'machine_note') {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(ox + 2, 2, 28, 28);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 4, 24, 24);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 6, 6, 20, 20);
    // Müzik notası (♪)
    ctx.fillStyle = spec.note;
    ctx.fillRect(ox + 14, 8, 3, 14);
    ctx.fillRect(ox + 14, 8, 8, 3);
    ctx.fillRect(ox + 10, 19, 6, 5);
    return;
  }

  if (kind === 'jammer') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 3, 6, 26, 25);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 5, 8, 22, 21);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(ox + 15, 1, 2, 6);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 13, 0, 6, 3);
    ctx.fillStyle = '#020617';
    ctx.fillRect(ox + 7, 10, 18, 15);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 11, 13, 10, 9);
    ctx.fillStyle = '#020617';
    ctx.fillRect(ox + 13, 15, 2, 2);
    ctx.fillRect(ox + 17, 15, 2, 2);
    return;
  }

  if (kind === 'switch') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 8, 14, 16, 16);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 10, 16, 12, 12);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 14, 6, 4, 14);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 13, 5, 6, 4);
    return;
  }

  if (kind === 'acid') {
    ctx.fillStyle = 'rgba(22, 163, 74, 0.72)';
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = 'rgba(134, 239, 172, 0.85)';
    ctx.fillRect(ox, 0, 32, 5);
    ctx.fillStyle = spec.bubble;
    ctx.fillRect(ox + 6, 8, 4, 4);
    ctx.fillRect(ox + 20, 18, 4, 4);
    ctx.fillRect(ox + 12, 24, 3, 3);
    return;
  }

  // ================= 3. GENEL PARAMETRİK BLOK, DUVAR, DEKOR & YEM KALIPLARI =================
  if (kind === 'stone') {
    ctx.fillStyle = pal.main;
    ctx.fillRect(ox, 0, 32, 32);
    for (let y = 2; y < 30; y += 2) {
      for (let x = 2; x < 30; x += 2) {
        const r = rng();
        if (r < 0.22) { ctx.fillStyle = pal.hi; ctx.fillRect(ox + x, y, 2, 2); }
        else if (r < 0.42) { ctx.fillStyle = pal.mid; ctx.fillRect(ox + x, y, 2, 2); }
      }
    }
    ctx.fillStyle = spec.vein || pal.sh;
    ctx.fillRect(ox + 6, 8, 8, 2);
    ctx.fillRect(ox + 12, 10, 6, 2);
    ctx.fillRect(ox + 16, 20, 8, 2);
    applyAutoTileBorders(ctx, ox, mask, pal.outline, pal.hi, pal.sh);
  } else if (kind === 'brick') {
    ctx.fillStyle = spec.mortar || '#cbd5e1';
    ctx.fillRect(ox, 0, 32, 32);
    for (let row = 0; row < 4; row++) {
      const y = row * 8;
      const off = row % 2 === 0 ? 0 : 8;
      for (let bx = -8; bx < 32; bx += 16) {
        const x0 = Math.max(0, bx + off);
        const x1 = Math.min(32, bx + off + 14);
        if (x1 <= x0) continue;
        ctx.fillStyle = pal.main;
        ctx.fillRect(ox + x0, y + 1, x1 - x0, 6);
        ctx.fillStyle = pal.hi;
        ctx.fillRect(ox + x0, y + 1, x1 - x0, 2);
        ctx.fillStyle = pal.sh;
        ctx.fillRect(ox + x0, y + 6, x1 - x0, 1);
      }
    }
    applyAutoTileBorders(ctx, ox, mask, pal.outline, pal.hi, pal.sh);
  } else if (kind === 'metal') {
    ctx.fillStyle = pal.main;
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.accent || pal.hi;
    ctx.fillRect(ox + 4, 4, 24, 3);
    ctx.fillRect(ox + 4, 4, 3, 24);
    ctx.fillStyle = pal.sh;
    ctx.fillRect(ox + 4, 25, 24, 3);
    ctx.fillRect(ox + 25, 4, 3, 24);
    ctx.fillStyle = pal.outline;
    ctx.fillRect(ox + 6, 6, 2, 2);
    ctx.fillRect(ox + 24, 6, 2, 2);
    ctx.fillRect(ox + 6, 24, 2, 2);
    ctx.fillRect(ox + 24, 24, 2, 2);
    applyAutoTileBorders(ctx, ox, mask, pal.outline, pal.hi, pal.sh);
  } else if (kind === 'crystal') {
    ctx.fillStyle = pal.main;
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.accent || pal.hi;
    ctx.fillRect(ox + 5, 5, 10, 8);
    ctx.fillRect(ox + 17, 15, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 6, 6, 4, 4);
    ctx.fillStyle = pal.sh;
    ctx.fillRect(ox + 14, 14, 4, 4);
    applyAutoTileBorders(ctx, ox, mask, pal.outline, '#ffffff', pal.sh);
  } else if (kind === 'wood') {
    ctx.fillStyle = pal.main;
    ctx.fillRect(ox, 0, 32, 32);
    for (let x = 0; x < 32; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? pal.main : pal.mid;
      ctx.fillRect(ox + x, 0, 7, 32);
      ctx.fillStyle = spec.accent || pal.hi;
      ctx.fillRect(ox + x + 1, 0, 2, 32);
      ctx.fillStyle = pal.outline;
      ctx.fillRect(ox + x + 7, 0, 1, 32);
    }
    ctx.fillStyle = pal.sh;
    ctx.fillRect(ox, 10, 32, 2);
    ctx.fillRect(ox, 22, 32, 2);
    applyAutoTileBorders(ctx, ox, mask, pal.outline, pal.hi, pal.sh);
  } else if (kind === 'cyber') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 4, 8, 12, 2);
    ctx.fillRect(ox + 16, 8, 2, 12);
    ctx.fillRect(ox + 16, 20, 12, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 16, 8, 2, 2);
    ctx.fillRect(ox + 16, 20, 2, 2);
    if (item.autoTile) applyAutoTileBorders(ctx, ox, mask, '#020617', spec.accent, '#0f172a');
  } else if (kind === 'vine') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 6, 0, 4, 32);
    ctx.fillRect(ox + 20, 0, 4, 32);
    ctx.fillStyle = spec.accent;
    for (const ly of [3, 11, 19, 27]) {
      ctx.fillRect(ox + 3, ly, 8, 4);
      ctx.fillRect(ox + 18, ly + 2, 9, 4);
    }
  } else if (kind === 'laser') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 2, 0, 28, 5);
    ctx.fillRect(ox + 2, 27, 28, 5);
    ctx.fillStyle = spec.beam;
    ctx.fillRect(ox + 8, 5, 4, 22);
    ctx.fillRect(ox + 20, 5, 4, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 9, 5, 2, 22);
    ctx.fillRect(ox + 21, 5, 2, 22);
  } else if (kind === 'star_tile') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.star;
    ctx.fillRect(ox + 7, 7, 2, 6); ctx.fillRect(ox + 5, 9, 6, 2);
    ctx.fillRect(ox + 22, 18, 2, 6); ctx.fillRect(ox + 20, 20, 6, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 7, 9, 2, 2);
    ctx.fillRect(ox + 22, 20, 2, 2);
    if (item.autoTile) applyAutoTileBorders(ctx, ox, mask, '#020617', '#818cf8', '#0f172a');
  } else if (kind === 'carpet') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.trim;
    ctx.fillRect(ox + 4, 4, 24, 2);
    ctx.fillRect(ox + 4, 26, 24, 2);
    ctx.fillRect(ox + 12, 12, 8, 8);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 14, 14, 4, 4);
    applyAutoTileBorders(ctx, ox, mask, '#450a0a', spec.trim, '#450a0a');
  } else if (kind === 'bookshelf') {
    ctx.fillStyle = '#451a03';
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 2, 2, 28, 28);
    const cols = ['#ef4444', '#38bdf8', '#22c55e', '#facc15', '#a855f7', '#f97316'];
    for (const sy of [4, 17]) {
      ctx.fillStyle = '#261408';
      ctx.fillRect(ox + 3, sy, 26, 11);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = cols[(i + sy) % cols.length];
        ctx.fillRect(ox + 4 + i * 4, sy + 1, 3, 9);
      }
    }
  } else if (kind === 'fireplace') {
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(ox + 2, 4, 28, 28);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 6, 24, 26);
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(ox + 8, 13, 16, 17);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(ox + 10, 20, 12, 10);
    ctx.fillStyle = spec.fire;
    ctx.fillRect(ox + 11, 17, 10, 11);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(ox + 13, 21, 6, 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 15, 24, 2, 4);
  } else if (kind === 'tv') {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ox + 10, 2, 2, 7);
    ctx.fillRect(ox + 20, 2, 2, 7);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 3, 8, 26, 22);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 5, 10, 22, 18);
    ctx.fillStyle = spec.screen;
    ctx.fillRect(ox + 7, 12, 14, 12);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(ox + 9, 14, 6, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(ox + 23, 13, 2, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(ox + 23, 17, 2, 2);
  } else if (kind === 'boombox') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 8, 8, 16, 5);
    ctx.fillRect(ox + 2, 13, 28, 17);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 15, 24, 13);
    // İki yuvarlak hoparlör + kaset yuvası
    ctx.fillStyle = '#020617';
    ctx.fillRect(ox + 5, 17, 7, 9);
    ctx.fillRect(ox + 20, 17, 7, 9);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 7, 19, 3, 5);
    ctx.fillRect(ox + 22, 19, 3, 5);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(ox + 13, 19, 6, 4);
  } else if (kind === 'plant') {
    ctx.fillStyle = '#451a03';
    ctx.fillRect(ox + 9, 19, 14, 13);
    ctx.fillStyle = spec.pot;
    ctx.fillRect(ox + 10, 20, 12, 10);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(ox + 14, 9, 4, 11);
    ctx.fillStyle = spec.leaf;
    ctx.fillRect(ox + 7, 9, 8, 6);
    ctx.fillRect(ox + 17, 7, 8, 6);
    ctx.fillRect(ox + 12, 4, 8, 6);
    ctx.fillStyle = '#86efac';
    ctx.fillRect(ox + 13, 5, 4, 2);
  } else if (kind === 'streetlamp') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 13, 12, 6, 20);
    ctx.fillRect(ox + 10, 29, 12, 3);
    ctx.fillStyle = spec.pole;
    ctx.fillRect(ox + 14, 12, 4, 18);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 9, 2, 14, 11);
    ctx.fillStyle = spec.glow;
    ctx.fillRect(ox + 11, 4, 10, 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 13, 6, 6, 3);
  } else if (kind === 'lamp') {
    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(ox + 14, 0, 4, 6);
    ctx.fillRect(ox + 8, 6, 16, 20);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 10, 8, 12, 16);
    ctx.fillStyle = spec.glow;
    ctx.fillRect(ox + 12, 10, 8, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 14, 13, 4, 6);
  } else if (kind === 'coins') {
    ctx.fillStyle = '#713f12';
    ctx.fillRect(ox + 4, 18, 24, 14);
    ctx.fillRect(ox + 8, 13, 16, 6);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 6, 20, 20, 10);
    ctx.fillRect(ox + 10, 15, 12, 6);
    ctx.fillStyle = spec.hi;
    ctx.fillRect(ox + 8, 21, 4, 2);
    ctx.fillRect(ox + 16, 17, 4, 2);
    ctx.fillRect(ox + 19, 24, 4, 2);
  } else if (kind === 'trophy') {
    ctx.fillStyle = '#475569';
    ctx.fillRect(ox + 7, 22, 18, 10);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 9, 24, 14, 6);
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(ox + 13, 16, 6, 7);
    ctx.fillStyle = spec.gold;
    ctx.fillRect(ox + 8, 5, 16, 12);
    ctx.fillRect(ox + 5, 7, 4, 6);
    ctx.fillRect(ox + 23, 7, 4, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 11, 7, 3, 6);
  } else if (kind === 'wallpaper') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.accent;
    for (let x = 0; x < 32; x += 8) ctx.fillRect(ox + x, 0, 4, 32);
    ctx.fillStyle = spec.stripe;
    ctx.fillRect(ox, 15, 32, 2);
  } else if (kind === 'glass') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i++) ctx.fillRect(ox + 6 + i * 2, 18 - i * 2, 2, 2);
    applyAutoTileBorders(ctx, ox, mask, spec.border, 'rgba(255,255,255,0.85)', spec.border);
  } else if (kind === 'stained_glass') {
    ctx.fillStyle = spec.c1; ctx.fillRect(ox + 2, 2, 14, 14);
    ctx.fillStyle = spec.c2; ctx.fillRect(ox + 16, 2, 14, 14);
    ctx.fillStyle = spec.c3; ctx.fillRect(ox + 2, 16, 14, 14);
    ctx.fillStyle = spec.c4; ctx.fillRect(ox + 16, 16, 14, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(ox + 5, 5, 6, 4);
    ctx.fillRect(ox + 19, 19, 6, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 15, 0, 2, 32);
    ctx.fillRect(ox, 15, 32, 2);
    applyAutoTileBorders(ctx, ox, mask, '#0f172a', 'rgba(255,255,255,0.7)', '#1e293b');
  } else if (kind === 'pillar') {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(ox + 5, 0, 22, 6);
    ctx.fillRect(ox + 5, 26, 22, 6);
    ctx.fillRect(ox + 8, 6, 16, 20);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 7, 1, 18, 4);
    ctx.fillRect(ox + 7, 27, 18, 4);
    ctx.fillRect(ox + 10, 6, 12, 20);
    ctx.fillStyle = spec.trim;
    ctx.fillRect(ox + 8, 5, 16, 2);
    ctx.fillRect(ox + 8, 25, 16, 2);
  } else if (kind === 'padlock') {
    // 32×32 gerçek asma kilit silueti (metal kemer + 4 tonlu gövde + amblem)
    ctx.fillStyle = '#334155';
    ctx.fillRect(ox + 8, 1, 16, 13);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(ox + 10, 3, 12, 11);
    ctx.clearRect(ox + 12, 6, 8, 8);
    ctx.fillStyle = spec.dark;
    ctx.fillRect(ox + 3, 11, 26, 20);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 5, 13, 22, 16);
    ctx.fillStyle = spec.hi;
    ctx.fillRect(ox + 6, 14, 20, 3);
    ctx.fillRect(ox + 6, 14, 3, 14);
    ctx.fillStyle = spec.emblem;
    ctx.fillRect(ox + 11, 17, 10, 9);
    ctx.fillStyle = spec.emblem2 || '#ffffff';
    ctx.fillRect(ox + 13, 19, 6, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 14, 19, 2, 2);
  } else if (kind === 'weather_machine') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 2, 2, 28, 28);
    ctx.fillStyle = '#475569';
    ctx.fillRect(ox + 4, 4, 24, 24);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(ox + 4, 4, 24, 2);
    ctx.fillStyle = spec.screenBg || '#1e1b4b';
    ctx.fillRect(ox + 6, 6, 20, 14);
    const ik = spec.iconKind;
    ctx.fillStyle = spec.accent || '#38bdf8';
    if (ik === 'snow') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 15, 8, 2, 10); ctx.fillRect(ox + 11, 12, 10, 2);
      ctx.fillRect(ox + 8, 8, 2, 2); ctx.fillRect(ox + 22, 15, 2, 2);
    } else if (ik === 'sunset' || ik === 'beach' || ik === 'hmoon') {
      ctx.fillRect(ox + 11, 8, 10, 9);
      ctx.fillStyle = '#fef9c3'; ctx.fillRect(ox + 13, 10, 6, 5);
      ctx.fillStyle = ik === 'beach' ? '#0ea5e9' : '#451a03';
      ctx.fillRect(ox + 6, 16, 20, 4);
    } else if (ik === 'galaxy' || ik === 'midnight') {
      ctx.fillRect(ox + 9, 9, 4, 4); ctx.fillRect(ox + 18, 12, 4, 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ox + 10, 10, 2, 2); ctx.fillRect(ox + 15, 8, 2, 2); ctx.fillRect(ox + 19, 13, 2, 2);
    } else if (ik === 'warp' || ik === 'matrix') {
      for (let i = 0; i < 4; i++) ctx.fillRect(ox + 8 + i * 4, 8 + (i % 2) * 3, 2, 7);
    } else if (ik === 'heart') {
      ctx.fillRect(ox + 11, 9, 4, 4); ctx.fillRect(ox + 17, 9, 4, 4);
      ctx.fillRect(ox + 12, 12, 8, 4); ctx.fillRect(ox + 14, 16, 4, 2);
    } else if (ik === 'rainbow') {
      ctx.fillStyle = '#ef4444'; ctx.fillRect(ox + 8, 8, 16, 2);
      ctx.fillStyle = '#facc15'; ctx.fillRect(ox + 8, 10, 16, 2);
      ctx.fillStyle = '#22c55e'; ctx.fillRect(ox + 8, 12, 16, 2);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(ox + 8, 14, 16, 2);
    } else if (ik === 'city') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 8, 11, 5, 9); ctx.fillRect(ox + 14, 8, 6, 12); ctx.fillRect(ox + 21, 12, 4, 8);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ox + 9, 13, 2, 2); ctx.fillRect(ox + 16, 10, 2, 2); ctx.fillRect(ox + 16, 14, 2, 2);
    } else if (ik === 'bubbles' || ik === 'ghost') {
      ctx.fillRect(ox + 10, 10, 5, 5); ctx.fillRect(ox + 17, 13, 4, 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ox + 11, 11, 2, 2);
    } else if (ik === 'volcano') {
      ctx.fillStyle = '#1c1917'; ctx.fillRect(ox + 10, 13, 12, 7);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(ox + 14, 9, 4, 5);
      ctx.fillStyle = '#fde047'; ctx.fillRect(ox + 15, 7, 2, 3);
    } else {
      ctx.fillRect(ox + 11, 9, 10, 8);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ox + 14, 11, 4, 4);
    }
    ctx.fillStyle = '#ef4444'; ctx.fillRect(ox + 7, 22, 4, 3);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(ox + 14, 22, 4, 3);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(ox + 21, 22, 4, 3);
  } else if (kind === 'soil') {
    ctx.fillStyle = pal.main;
    ctx.fillRect(ox, 0, 32, 32);
    for (let y = 2; y < 30; y += 2) {
      for (let x = 2; x < 30; x += 2) {
        const r = rng();
        if (r < 0.25) { ctx.fillStyle = spec.speck || pal.sh; ctx.fillRect(ox + x, y, 2, 2); }
        else if (r < 0.42) { ctx.fillStyle = pal.hi; ctx.fillRect(ox + x, y, 2, 2); }
      }
    }
    applyAutoTileBorders(ctx, ox, mask, pal.outline, pal.hi, pal.sh);
  } else if (kind === 'snow') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.top;
    ctx.fillRect(ox, 2, 32, 8);
    ctx.fillStyle = spec.shadow;
    ctx.fillRect(ox + 6, 16, 6, 2);
    ctx.fillRect(ox + 18, 22, 8, 2);
    applyAutoTileBorders(ctx, ox, mask, '#64748b', '#ffffff', spec.shadow);
  } else if (kind === 'log') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    for (let x = 2; x < 30; x += 6) {
      ctx.fillStyle = spec.bark;
      ctx.fillRect(ox + x, 0, 2, 32);
    }
    ctx.fillStyle = spec.ring;
    ctx.fillRect(ox + 10, 6, 4, 4);
    ctx.fillRect(ox + 18, 18, 4, 4);
    applyAutoTileBorders(ctx, ox, mask, '#261408', spec.ring, spec.bark);
  } else if (kind === 'leaves') {
    ctx.fillStyle = pal.main;
    ctx.fillRect(ox, 0, 32, 32);
    for (let y = 2; y < 30; y += 4) {
      for (let x = 2; x < 30; x += 4) {
        ctx.fillStyle = rng() < 0.45 ? spec.accent : pal.sh;
        ctx.fillRect(ox + x, y, 4, 4);
      }
    }
    if (spec.berry) {
      ctx.fillStyle = spec.berry;
      ctx.fillRect(ox + 8, 8, 3, 3);
      ctx.fillRect(ox + 20, 18, 3, 3);
    }
    applyAutoTileBorders(ctx, ox, mask, pal.outline, spec.accent, pal.sh);
  } else if (kind === 'cactus') {
    ctx.fillStyle = '#052e16';
    ctx.fillRect(ox + 10, 4, 12, 28);
    ctx.fillRect(ox + 3, 12, 8, 10);
    ctx.fillRect(ox + 21, 9, 8, 10);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 12, 6, 8, 26);
    ctx.fillRect(ox + 5, 14, 7, 6);
    ctx.fillRect(ox + 20, 11, 7, 6);
    ctx.fillStyle = spec.hi;
    ctx.fillRect(ox + 14, 6, 2, 24);
    ctx.fillStyle = spec.spike;
    ctx.fillRect(ox + 9, 10, 2, 2); ctx.fillRect(ox + 21, 22, 2, 2); ctx.fillRect(ox + 15, 3, 2, 2);
  } else if (kind === 'flower') {
    ctx.fillStyle = spec.stem;
    ctx.fillRect(ox + 15, 15, 2, 17);
    ctx.fillRect(ox + 11, 22, 4, 3);
    ctx.fillRect(ox + 17, 24, 4, 3);
    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(ox + 9, 5, 14, 12);
    ctx.fillStyle = spec.petal;
    ctx.fillRect(ox + 11, 7, 10, 8);
    ctx.fillRect(ox + 13, 5, 6, 12);
    ctx.fillStyle = spec.center;
    ctx.fillRect(ox + 14, 9, 4, 4);
  } else if (kind === 'cloud') {
    ctx.fillStyle = pal.outline;
    ctx.fillRect(ox + 2, 7, 28, 12);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 3, 5, 26, 12);
    ctx.fillStyle = spec.hi;
    ctx.fillRect(ox + 5, 2, 22, 10);
    if (spec.star) {
      ctx.fillStyle = spec.star;
      ctx.fillRect(ox + 9, 7, 2, 2); ctx.fillRect(ox + 20, 5, 2, 2);
    }
  } else if (kind === 'stalagmite') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 6, 24, 20, 8);
    ctx.fillRect(ox + 9, 16, 14, 10);
    ctx.fillRect(ox + 12, 8, 8, 10);
    ctx.fillRect(ox + 14, 3, 4, 6);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 8, 25, 16, 7);
    ctx.fillRect(ox + 11, 17, 10, 9);
    ctx.fillRect(ox + 13, 9, 6, 9);
    ctx.fillStyle = spec.hi;
    ctx.fillRect(ox + 14, 5, 2, 20);
  } else if (kind === 'mushroom_glow') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 11, 17, 10, 15);
    ctx.fillStyle = spec.stem;
    ctx.fillRect(ox + 13, 18, 6, 14);
    ctx.fillStyle = '#083344';
    ctx.fillRect(ox + 2, 7, 28, 12);
    ctx.fillRect(ox + 6, 3, 20, 6);
    ctx.fillStyle = spec.cap;
    ctx.fillRect(ox + 4, 9, 24, 8);
    ctx.fillRect(ox + 8, 5, 16, 6);
    ctx.fillStyle = spec.spot;
    ctx.fillRect(ox + 7, 10, 4, 4); ctx.fillRect(ox + 19, 8, 4, 4);
  } else if (kind === 'door_custom') {
    ctx.fillStyle = spec.dark;
    ctx.fillRect(ox + 4, 2, 24, 30);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 6, 4, 20, 28);
    if (spec.bars) {
      ctx.fillStyle = '#020617'; ctx.fillRect(ox + 8, 6, 16, 22);
      ctx.fillStyle = '#94a3b8';
      for (let bx = 10; bx <= 22; bx += 4) ctx.fillRect(ox + bx, 6, 2, 22);
    } else if (spec.glass) {
      ctx.fillStyle = 'rgba(224,242,254,0.65)'; ctx.fillRect(ox + 8, 6, 16, 22);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ox + 10, 8, 3, 14);
    } else {
      ctx.fillStyle = spec.dark;
      ctx.fillRect(ox + 9, 7, 14, 7); ctx.fillRect(ox + 9, 17, 14, 10);
    }
    ctx.fillStyle = spec.knob;
    ctx.fillRect(ox + 21, 15, 3, 3);
  } else if (kind === 'neon_custom') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.glow;
    ctx.fillRect(ox + 4, 4, 24, 24);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 8, 8, 16, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 12, 12, 8, 8);
    applyAutoTileBorders(ctx, ox, mask, '#020617', spec.glow, spec.base);
  } else if (kind === 'platform') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox, 0, 32, 11);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 2, 2, 28, 7);
    ctx.fillStyle = spec.hi;
    ctx.fillRect(ox + 2, 2, 28, 2);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 4, 11, 4, 4);
    ctx.fillRect(ox + 24, 11, 4, 4);
  } else if (kind === 'fence_iron') {
    ctx.fillStyle = '#0f172a';
    for (let x = 3; x < 30; x += 8) ctx.fillRect(ox + x, 6, 4, 26);
    ctx.fillRect(ox, 12, 32, 4);
    ctx.fillRect(ox, 23, 32, 4);
    ctx.fillStyle = spec.hi;
    for (let x = 4; x < 30; x += 8) ctx.fillRect(ox + x, 7, 2, 24);
  } else if (kind === 'table') {
    ctx.fillStyle = '#3b210e';
    ctx.fillRect(ox + 1, 4, 30, 8);
    ctx.fillRect(ox + 4, 12, 5, 20);
    ctx.fillRect(ox + 23, 12, 5, 20);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 3, 6, 26, 4);
    ctx.fillRect(ox + 5, 12, 3, 19);
    ctx.fillRect(ox + 24, 12, 3, 19);
    ctx.fillStyle = spec.hi;
    ctx.fillRect(ox + 3, 6, 26, 2);
  } else if (kind === 'chair') {
    ctx.fillStyle = '#3b210e';
    ctx.fillRect(ox + 6, 4, 5, 28);
    ctx.fillRect(ox + 6, 16, 18, 5);
    ctx.fillRect(ox + 20, 18, 5, 14);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 7, 5, 3, 26);
    ctx.fillRect(ox + 7, 17, 16, 3);
    ctx.fillRect(ox + 21, 19, 3, 12);
  } else if (kind === 'bed') {
    ctx.fillStyle = spec.frame;
    ctx.fillRect(ox + 1, 12, 5, 20);
    ctx.fillRect(ox + 26, 16, 5, 16);
    ctx.fillRect(ox + 2, 22, 28, 6);
    ctx.fillStyle = spec.pillow;
    ctx.fillRect(ox + 6, 15, 8, 6);
    ctx.fillStyle = spec.blanket;
    ctx.fillRect(ox + 12, 16, 15, 8);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(ox + 13, 17, 12, 2);
  } else if (kind === 'barrel') {
    ctx.fillStyle = '#261408';
    ctx.fillRect(ox + 4, 2, 24, 28);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 6, 4, 20, 24);
    ctx.fillStyle = spec.band;
    ctx.fillRect(ox + 4, 8, 24, 3);
    ctx.fillRect(ox + 4, 21, 24, 3);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(ox + 12, 4, 2, 24);
    ctx.fillRect(ox + 18, 4, 2, 24);
  } else if (kind === 'crate') {
    ctx.fillStyle = spec.dark;
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 2, 2, 28, 28);
    ctx.fillStyle = spec.dark;
    ctx.fillRect(ox + 5, 5, 22, 22);
    ctx.fillStyle = '#d99b5e';
    ctx.fillRect(ox + 7, 7, 18, 18);
    ctx.fillStyle = spec.dark;
    for (let i = 0; i < 18; i += 2) ctx.fillRect(ox + 7 + i, 7 + i, 2, 2);
  } else if (kind === 'neon_sign') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(ox + 14, 20, 4, 12);
    ctx.fillStyle = spec.glow;
    ctx.fillRect(ox + 2, 4, 28, 18);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 4, 6, 24, 14);
    ctx.fillStyle = spec.text;
    ctx.fillRect(ox + 7, 9, 18, 2);
    ctx.fillRect(ox + 7, 14, 13, 2);
  } else if (kind === 'clock') {
    ctx.fillStyle = '#451a03';
    ctx.fillRect(ox + 5, 5, 22, 22);
    ctx.fillStyle = spec.frame;
    ctx.fillRect(ox + 7, 7, 18, 18);
    ctx.fillStyle = spec.face;
    ctx.fillRect(ox + 9, 9, 14, 14);
    ctx.fillStyle = spec.hand;
    ctx.fillRect(ox + 15, 11, 2, 6);
    ctx.fillRect(ox + 15, 15, 6, 2);
  } else if (kind === 'candelabra') {
    ctx.fillStyle = '#713f12';
    ctx.fillRect(ox + 14, 14, 4, 18);
    ctx.fillRect(ox + 10, 29, 12, 3);
    ctx.fillStyle = spec.gold;
    ctx.fillRect(ox + 6, 13, 20, 3);
    ctx.fillRect(ox + 6, 8, 3, 6); ctx.fillRect(ox + 14, 6, 4, 8); ctx.fillRect(ox + 23, 8, 3, 6);
    ctx.fillStyle = spec.fire;
    ctx.fillRect(ox + 6, 4, 3, 4); ctx.fillRect(ox + 15, 2, 2, 4); ctx.fillRect(ox + 23, 4, 3, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ox + 7, 5, 1, 2); ctx.fillRect(ox + 15, 3, 2, 2); ctx.fillRect(ox + 24, 5, 1, 2);
  } else if (kind === 'shingles') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    for (let y = 0; y < 32; y += 8) {
      ctx.fillStyle = spec.hi; ctx.fillRect(ox, y + 1, 32, 3);
      ctx.fillStyle = pal.outline; ctx.fillRect(ox, y + 7, 32, 1);
      for (let x = (y % 16 === 0 ? 0 : 4); x < 32; x += 8) ctx.fillRect(ox + x, y, 1, 8);
    }
    applyAutoTileBorders(ctx, ox, mask, pal.outline, spec.hi, pal.sh);
  } else if (kind === 'banner') {
    ctx.fillStyle = '#451a03'; ctx.fillRect(ox + 4, 2, 24, 4);
    ctx.fillStyle = spec.base; ctx.fillRect(ox + 6, 6, 20, 20);
    ctx.fillRect(ox + 9, 26, 14, 4); ctx.fillRect(ox + 12, 30, 8, 2);
    ctx.fillStyle = spec.trim;
    ctx.fillRect(ox + 6, 6, 20, 2); ctx.fillRect(ox + 12, 12, 8, 8);
    ctx.fillStyle = spec.base; ctx.fillRect(ox + 14, 14, 4, 4);
  } else if (kind === 'window_arch') {
    ctx.fillStyle = spec.frame;
    ctx.fillRect(ox + 3, 6, 26, 26); ctx.fillRect(ox + 7, 2, 18, 6);
    ctx.fillStyle = spec.glass;
    ctx.fillRect(ox + 6, 8, 20, 21); ctx.fillRect(ox + 9, 5, 14, 5);
    ctx.fillStyle = spec.frame;
    ctx.fillRect(ox + 15, 5, 2, 24); ctx.fillRect(ox + 6, 16, 20, 2);
  } else if (kind === 'grate') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.base;
    for (let x = 2; x < 32; x += 6) ctx.fillRect(ox + x, 0, 2, 32);
    for (let y = 2; y < 32; y += 6) ctx.fillRect(ox, y, 32, 2);
    ctx.fillStyle = spec.hi;
    ctx.fillRect(ox + 2, 2, 28, 1);
    applyAutoTileBorders(ctx, ox, mask, '#020617', spec.hi, '#1e293b');
  } else if (kind === 'caution') {
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.dark;
    for (let y = 0; y < 32; y += 2) {
      for (let x = 0; x < 32; x += 2) {
        if (((x + y) >> 3) % 2 === 0) ctx.fillRect(ox + x, y, 2, 2);
      }
    }
    applyAutoTileBorders(ctx, ox, mask, '#09090b', '#fef08a', '#713f12');
  } else if (kind === 'mirror') {
    ctx.fillStyle = spec.frame; ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.base; ctx.fillRect(ox + 3, 3, 26, 26);
    ctx.fillStyle = spec.hi;
    for (let i = 0; i < 10; i++) ctx.fillRect(ox + 5 + i * 2, 22 - i * 2, 4, 2);
    applyAutoTileBorders(ctx, ox, mask, '#1e293b', '#ffffff', '#475569');
  } else if (kind === 'pastel') {
    ctx.fillStyle = spec.base; ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.hi; ctx.fillRect(ox + 4, 4, 24, 4); ctx.fillRect(ox + 4, 4, 4, 24);
    applyAutoTileBorders(ctx, ox, mask, pal.outline, '#ffffff', pal.mid);
  } else if (kind === 'magma_plant') {
    // Koyu volkanik bazalt kaya + içinden fışkıran parlak lav yaprakları
    ctx.fillStyle = '#18181b';
    ctx.fillRect(ox, 0, 32, 32);
    ctx.fillStyle = spec.rock || '#27272a';
    ctx.fillRect(ox + 2, 12, 28, 18);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(ox + 4, 14, 10, 6);
    ctx.fillRect(ox + 18, 18, 10, 6);
    // Fışkıran parlak kırmızı-turuncu-sarı lav yaprakları
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(ox + 12, 4, 8, 16);
    ctx.fillRect(ox + 5, 7, 10, 8);
    ctx.fillRect(ox + 17, 7, 10, 8);
    ctx.fillStyle = spec.fire || '#f97316';
    ctx.fillRect(ox + 14, 3, 4, 14);
    ctx.fillRect(ox + 7, 8, 7, 5);
    ctx.fillRect(ox + 18, 8, 7, 5);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(ox + 15, 5, 2, 10);
    ctx.fillRect(ox + 9, 9, 4, 2);
    ctx.fillRect(ox + 19, 9, 4, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 15, 7, 2, 3);
    applyAutoTileBorders(ctx, ox, mask, '#09090b', '#fb923c', '#27272a');
  } else if (kind === 'venus_maw') {
    ctx.fillStyle = '#14532d'; ctx.fillRect(ox + 14, 18, 4, 14);
    ctx.fillStyle = spec.leaf; ctx.fillRect(ox + 4, 6, 24, 14);
    ctx.fillStyle = spec.mouth; ctx.fillRect(ox + 7, 9, 18, 8);
    ctx.fillStyle = spec.tooth;
    for (let x = 8; x <= 20; x += 4) { ctx.fillRect(ox + x, 9, 2, 3); ctx.fillRect(ox + x + 1, 14, 2, 3); }
  } else if (kind === 'bell') {
    ctx.fillStyle = '#451a03'; ctx.fillRect(ox + 14, 2, 4, 5);
    ctx.fillStyle = spec.gold; ctx.fillRect(ox + 8, 7, 16, 16); ctx.fillRect(ox + 5, 20, 22, 5);
    ctx.fillStyle = spec.hi; ctx.fillRect(ox + 10, 9, 4, 12);
    ctx.fillStyle = spec.glow; ctx.fillRect(ox + 14, 25, 4, 5);
  } else if (kind === 'digi_vend') {
    ctx.fillStyle = '#020617'; ctx.fillRect(ox + 2, 1, 28, 30);
    ctx.fillStyle = spec.base; ctx.fillRect(ox + 4, 3, 24, 26);
    ctx.fillStyle = spec.accent; ctx.fillRect(ox + 4, 3, 24, 2);
    ctx.fillStyle = spec.screen; ctx.fillRect(ox + 6, 7, 13, 13);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(ox + 7, 8, 11, 11);
    ctx.fillStyle = '#22d3ee'; ctx.fillRect(ox + 21, 8, 4, 2); ctx.fillRect(ox + 21, 12, 4, 2);
    ctx.fillStyle = '#facc15'; ctx.fillRect(ox + 21, 16, 4, 2);
    ctx.fillStyle = '#020617'; ctx.fillRect(ox + 6, 22, 20, 5);
  } else if (kind === 'biolab') {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(ox + 2, 4, 28, 28);
    ctx.fillStyle = spec.base; ctx.fillRect(ox + 4, 6, 24, 24);
    ctx.fillStyle = '#020617'; ctx.fillRect(ox + 8, 8, 16, 16);
    ctx.fillStyle = spec.liquid; ctx.fillRect(ox + 10, 14, 12, 9);
    ctx.fillStyle = '#bbf7d0'; ctx.fillRect(ox + 12, 16, 3, 3); ctx.fillRect(ox + 17, 12, 2, 2);
    ctx.fillStyle = spec.accent; ctx.fillRect(ox + 6, 26, 20, 2);
  } else if (kind === 'combiner') {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(ox + 1, 4, 30, 28);
    ctx.fillStyle = spec.base; ctx.fillRect(ox + 3, 6, 26, 24);
    ctx.fillStyle = spec.c1; ctx.fillRect(ox + 5, 9, 6, 10);
    ctx.fillStyle = spec.c2; ctx.fillRect(ox + 13, 9, 6, 10);
    ctx.fillStyle = spec.c3; ctx.fillRect(ox + 21, 9, 6, 10);
    ctx.fillStyle = '#facc15'; ctx.fillRect(ox + 7, 22, 18, 5);
  } else if (kind === 'oven') {
    ctx.fillStyle = '#334155'; ctx.fillRect(ox + 2, 2, 28, 30);
    ctx.fillStyle = spec.base; ctx.fillRect(ox + 4, 4, 24, 26);
    ctx.fillStyle = spec.knob; ctx.fillRect(ox + 6, 6, 4, 3); ctx.fillRect(ox + 14, 6, 4, 3); ctx.fillRect(ox + 22, 6, 4, 3);
    ctx.fillStyle = '#450a0a'; ctx.fillRect(ox + 6, 12, 20, 15);
    ctx.fillStyle = spec.glass; ctx.fillRect(ox + 8, 14, 16, 11);
    ctx.fillStyle = '#fde047'; ctx.fillRect(ox + 10, 20, 12, 4);
  } else if (kind === 'console') {
    ctx.fillStyle = '#020617'; ctx.fillRect(ox + 2, 4, 28, 28);
    ctx.fillStyle = spec.base; ctx.fillRect(ox + 4, 6, 24, 24);
    ctx.fillStyle = spec.screen; ctx.fillRect(ox + 6, 8, 20, 12);
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(ox + 8, 10, 6, 2); ctx.fillRect(ox + 8, 14, 14, 2);
    ctx.fillStyle = spec.accent; ctx.fillRect(ox + 6, 22, 6, 4);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(ox + 14, 22, 5, 4);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(ox + 21, 22, 5, 4);
  } else if (kind === 'hospital_bed') {
    ctx.fillStyle = spec.frame; ctx.fillRect(ox + 1, 10, 4, 22); ctx.fillRect(ox + 27, 15, 4, 17); ctx.fillRect(ox + 2, 21, 28, 6);
    ctx.fillStyle = spec.sheet; ctx.fillRect(ox + 5, 16, 22, 7);
    ctx.fillStyle = spec.cross; ctx.fillRect(ox + 14, 17, 4, 2); ctx.fillRect(ox + 15, 16, 2, 4);
  } else if (kind === 'medbot') {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(ox + 7, 4, 18, 24);
    ctx.fillStyle = spec.base; ctx.fillRect(ox + 9, 6, 14, 20);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(ox + 11, 8, 10, 7);
    ctx.fillStyle = spec.screen; ctx.fillRect(ox + 13, 10, 2, 3); ctx.fillRect(ox + 17, 10, 2, 3);
    ctx.fillStyle = spec.cross; ctx.fillRect(ox + 14, 18, 4, 2); ctx.fillRect(ox + 15, 17, 2, 4);
  } else if (kind === 'charger') {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(ox + 2, 22, 28, 10);
    ctx.fillStyle = spec.base; ctx.fillRect(ox + 4, 24, 24, 6);
    ctx.fillStyle = spec.accent; ctx.fillRect(ox + 8, 18, 16, 6);
    ctx.fillStyle = spec.core; ctx.fillRect(ox + 12, 10, 8, 8);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(ox + 14, 12, 4, 4);
  } else if (kind === 'cauldron') {
    ctx.fillStyle = '#09090b'; ctx.fillRect(ox + 4, 12, 24, 18); ctx.fillRect(ox + 7, 28, 4, 4); ctx.fillRect(ox + 21, 28, 4, 4);
    ctx.fillStyle = spec.base; ctx.fillRect(ox + 6, 14, 20, 14);
    ctx.fillStyle = spec.brew; ctx.fillRect(ox + 6, 10, 20, 5);
    ctx.fillStyle = spec.glow; ctx.fillRect(ox + 10, 5, 4, 4); ctx.fillRect(ox + 18, 3, 3, 3);
  } else if (kind === 'fountain') {
    ctx.fillStyle = '#64748b'; ctx.fillRect(ox + 2, 22, 28, 10); ctx.fillRect(ox + 12, 10, 8, 12);
    ctx.fillStyle = spec.stone; ctx.fillRect(ox + 4, 24, 24, 6); ctx.fillRect(ox + 13, 10, 6, 12);
    ctx.fillStyle = spec.water; ctx.fillRect(ox + 6, 22, 20, 3); ctx.fillRect(ox + 8, 8, 16, 4); ctx.fillRect(ox + 8, 12, 3, 10); ctx.fillRect(ox + 21, 12, 3, 10);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(ox + 13, 5, 6, 3);
  } else if (kind === 'ice_spike') {
    ctx.fillStyle = '#0284c7'; ctx.fillRect(ox, 27, 32, 5);
    for (let i = 0; i < 4; i++) {
      const bx = ox + i * 8;
      ctx.fillStyle = '#0369a1'; ctx.fillRect(bx + 1, 18, 6, 10);
      ctx.fillStyle = spec.base; ctx.fillRect(bx + 2, 10, 4, 16);
      ctx.fillStyle = spec.hi; ctx.fillRect(bx + 3, 6, 2, 14);
    }
  } else if (kind === 'bait') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 7, 10, 18, 12);
    ctx.fillStyle = spec.base;
    ctx.fillRect(ox + 9, 12, 14, 8);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(ox + 11, 13, 8, 3);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(ox + 22, 8, 3, 10);
    ctx.fillRect(ox + 20, 17, 5, 3);
  }
}

export function registerParametricSprites(atlas, itemsDict) {
  for (const key of Object.keys(itemsDict)) {
    const id = Number(key);
    const item = itemsDict[id];
    if (!item || !item.spriteSpec) continue;
    if (atlas.autoTileSheets.has(id) || atlas.staticTiles.has(id) || atlas.icons.has(id)) continue;

    if (item.autoTile) {
      const sheet = createOffscreen(TILE_SIZE * 16, TILE_SIZE);
      const ctx = sheet.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      for (let mask = 0; mask < 16; mask++) {
        drawParametricTile(ctx, mask * TILE_SIZE, mask, item);
      }
      atlas.autoTileSheets.set(id, sheet);
    } else {
      const c = createOffscreen(TILE_SIZE, TILE_SIZE);
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      drawParametricTile(ctx, 0, 0, item);
      atlas.staticTiles.set(id, c);
    }
  }
}

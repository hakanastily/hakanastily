import { ITEM_ID, SKIN_TONES } from '../core/Constants.js';
import { PixelCanvas, shadeHex, fitToIcon32 } from './PixelMatrix.js';
import { buildAllWingsAndPets } from './WingAndPetSprites.js';
import { buildAllRingsRelicsAndNewPets } from './RingRelicPetSprites.js';

/**
 * CharacterSprites.js
 * Orijinal Growtopia'nın tatlı Chibi piksel tipini %100 koruyan 32×32 & 48×48 Offscreen Sprite Bankası.
 *
 * Ortak 32×32 Kafa Tuvali Hizalaması (Sağa bakan yön, sola bakarken ctx.scale(-1, 1)):
 *   - Kafa sınırları: x = 7..24 (18px genişlik), y = 10..26 (17px yükseklik), merkez x = 15.5
 *   - Saç/Şapka alanı: y = 0..28 (kafa üstüne ve omuzlara taşan detaylı tutamlar için bol alan)
 *   - Göz hizası: sol göz x = 11..15, sağ göz x = 18..22, y = 16..20 (baktığı sağ yöne kayık!)
 */

// ==================== 1. ORİJİNAL CHIBI KAFA (32×32, 5 tonlu + 1px koyu kontur) ====================
function buildChibiHead(tone) {
  const pc = new PixelCanvas(32, 32);
  const hi = tone.light;
  const base = tone.base;
  const mid = shadeHex(base, 0.91);
  const sh = shadeHex(base, 0.80);

  // Yuvarlatılmış karemsi Growtopia chibi kafa gövdesi (x=8..23, y=11..25)
  pc.rect(8, 12, 16, 13, base);
  pc.rect(9, 11, 14, 15, base);
  // Alın üst ışığı (highlight)
  pc.rect(10, 12, 12, 3, hi);
  pc.rect(9, 13, 2, 4, hi);
  // Sol yan ve çene altı kademeli gölgeleme (4-5 ton)
  pc.rect(8, 18, 2, 6, mid);
  pc.rect(9, 23, 14, 2, mid);
  pc.rect(10, 24, 12, 2, sh);
  pc.rect(22, 19, 2, 5, mid);
  // Hafif sıcak yanak dokusu
  pc.set(10, 21, shadeHex(base, 0.94));
  pc.set(21, 21, shadeHex(base, 0.94));

  pc.applyOutline(tone.outline);
  return pc.toCanvas(1);
}

// ==================== 2. GÖZLER & 8 YÜZ İFADESİ (32×32) ====================
function buildEyesExpression(expr = 'normal') {
  const pc = new PixelCanvas(32, 32);
  // Göz konumları (sağa bakan yön: x=11..15 ve x=18..22, y=16..20)
  const drawOpenEye = (ex, ey, pupilCol = '#111827', browStyle = 'normal') => {
    // Beyaz sklera + koyu üst göz kapağı konturu
    pc.rect(ex, ey, 4, 5, '#ffffff');
    pc.rect(ex, ey, 4, 1, '#e0f2fe');
    pc.rect(ex, ey - 1, 4, 1, '#261408'); // Üst kirpik/kontur
    pc.rect(ex + 2, ey + 1, 2, 3, pupilCol); // Sağa kaymış göz bebeği
    pc.set(ex + 2, ey + 1, '#ffffff'); // Canlı göz parıltısı
    if (browStyle === 'focus') {
      pc.line(ex, ey - 2, ex + 3, ey - 1, '#3b200e', 1);
    } else if (browStyle === 'mad') {
      pc.line(ex, ey - 2, ex + 3, ey, '#261408', 1);
    } else {
      pc.rect(ex, ey - 2, 3, 1, '#5c3615');
    }
  };

  if (expr === 'normal') {
    drawOpenEye(11, 16, '#111827', 'normal');
    drawOpenEye(18, 16, '#111827', 'normal');
    // Tatlı Growtopia gülümsemesi
    pc.rect(14, 23, 4, 1, '#7c4328');
    pc.set(18, 22, '#9a5838');
  } else if (expr === 'blink') {
    pc.rect(11, 18, 4, 1, '#261408');
    pc.rect(18, 18, 4, 1, '#261408');
    pc.rect(12, 19, 2, 1, '#7c4328');
    pc.rect(19, 19, 2, 1, '#7c4328');
    pc.rect(14, 23, 4, 1, '#7c4328');
  } else if (expr === 'focus') {
    drawOpenEye(11, 16, '#0f172a', 'focus');
    drawOpenEye(18, 16, '#0f172a', 'focus');
    pc.rect(15, 23, 3, 1, '#5c301c');
  } else if (expr === 'mad') {
    drawOpenEye(11, 16, '#dc2626', 'mad');
    drawOpenEye(18, 16, '#dc2626', 'mad');
    // Kızgın ağız
    pc.rect(14, 23, 5, 1, '#7f1d1d');
    pc.set(14, 24, '#7f1d1d');
    pc.set(18, 24, '#7f1d1d');
  } else if (expr === 'love') {
    // Kalp gözler!
    for (const ex of [11, 18]) {
      pc.set(ex, 16, '#f43f5e'); pc.set(ex + 1, 16, '#fda4af'); pc.set(ex + 3, 16, '#f43f5e');
      pc.rect(ex, 17, 4, 2, '#f43f5e');
      pc.rect(ex + 1, 19, 2, 1, '#e11d48');
      pc.set(ex + 1, 20, '#be123c');
    }
    pc.rect(10, 21, 2, 1, '#f472b6');
    pc.rect(20, 21, 2, 1, '#f472b6');
    pc.rect(14, 23, 4, 1, '#be123c');
  } else if (expr === 'cry') {
    drawOpenEye(11, 16, '#1e3a8a', 'normal');
    drawOpenEye(18, 16, '#1e3a8a', 'normal');
    // Akan mavi gözyaşları
    pc.rect(11, 21, 2, 4, '#38bdf8');
    pc.set(11, 22, '#e0f2fe');
    pc.rect(19, 21, 2, 4, '#38bdf8');
    pc.set(19, 23, '#e0f2fe');
    // Üzgün ağız
    pc.rect(15, 23, 3, 1, '#7c4328');
    pc.set(14, 24, '#7c4328');
    pc.set(18, 24, '#7c4328');
  } else if (expr === 'laugh') {
    // Mutlu ^ ^ gözler
    for (const ex of [11, 18]) {
      pc.set(ex, 18, '#261408');
      pc.set(ex + 1, 17, '#261408');
      pc.set(ex + 2, 17, '#261408');
      pc.set(ex + 3, 18, '#261408');
    }
    // Açık gülen ağız
    pc.rect(14, 22, 5, 3, '#7f1d1d');
    pc.rect(15, 22, 3, 1, '#ffffff');
    pc.rect(15, 24, 3, 1, '#f43f5e');
  } else if (expr === 'sleep') {
    pc.rect(11, 18, 4, 1, '#261408');
    pc.rect(18, 18, 4, 1, '#261408');
    pc.set(12, 19, '#261408');
    pc.set(19, 19, '#261408');
    pc.rect(15, 22, 2, 2, '#7c4328');
  }
  return pc.toCanvas(1);
}

// ==================== 3. 12 DETAYLI 32×32 SAÇ MODELİ (TUTAM, KAHKÜL, PARLAMA) ====================
function buildHair32(type, frame = 0) {
  const pc = new PixelCanvas(32, 32);

  const drawSpiky = (pal) => {
    // Ana kafa örtüsü + yan favori tutamları
    pc.polygon([[7, 15], [8, 9], [23, 9], [25, 14], [22, 13], [19, 15], [16, 13], [12, 15], [9, 14]], pal.main);
    // Arkaya ve yukarı fırlayan katmanlı diken tutamlar (5 büyük tutam)
    pc.polygon([[7, 13], [3, 9], [10, 9]], pal.shadow);
    pc.polygon([[9, 10], [7, 4], [14, 8]], pal.main);
    pc.polygon([[13, 9], [15, 2], [19, 8]], pal.main);
    pc.polygon([[18, 9], [23, 4], [23, 10]], pal.main);
    pc.polygon([[21, 11], [27, 8], [24, 14]], pal.shadow);
    // Alın kahkülleri (ayrı ayrı pikselli)
    pc.polygon([[10, 12], [11, 16], [13, 12]], pal.mid);
    pc.polygon([[15, 12], [17, 16], [19, 12]], pal.mid);
    pc.polygon([[20, 12], [22, 15], [24, 12]], pal.mid);
    // Sol yan sarkık tutam (ense/kulak yanı)
    pc.polygon([[6, 14], [5, 20], [9, 18]], pal.shadow);
    // Üst parlama şeridi (specular highlight)
    pc.line(10, 9, 14, 7, pal.hi, 1);
    pc.line(15, 6, 18, 8, pal.hi, 1);
    pc.line(20, 8, 22, 7, pal.hi, 1);
    pc.applyOutline(pal.outline);
  };

  if (type === 'spiky_gold') {
    drawSpiky({ outline: '#451a03', hi: '#fef9c3', main: '#facc15', mid: '#eab308', shadow: '#a16207' });
  } else if (type === 'spiky_black') {
    drawSpiky({ outline: '#020617', hi: '#52525b', main: '#18181b', mid: '#27272a', shadow: '#09090b' });
  } else if (type === 'spiky_white') {
    drawSpiky({ outline: '#1e3a5f', hi: '#ffffff', main: '#f1f5f9', mid: '#bae6fd', shadow: '#64748b' });
  } else if (type === 'spiky_purple') {
    drawSpiky({ outline: '#1e083b', hi: '#e9d5ff', main: '#7c3aed', mid: '#5b21b6', shadow: '#3b0764' });
  } else if (type === 'spiky_crimson') {
    drawSpiky({ outline: '#2b0606', hi: '#fca5a5', main: '#dc2626', mid: '#991b1b', shadow: '#5c0c14' });
  } else if (type === 'punk') {
    // Neon Pembe Mohawk / Punk
    pc.polygon([[8, 14], [9, 9], [23, 9], [24, 14], [19, 13], [12, 14]], '#be185d');
    pc.polygon([[11, 9], [10, 2], [14, 8]], '#ec4899');
    pc.polygon([[14, 9], [16, 1], [19, 8]], '#f472b6');
    pc.polygon([[18, 9], [21, 3], [22, 9]], '#ec4899');
    pc.line(12, 5, 13, 8, '#fbcfe8', 1);
    pc.line(16, 3, 17, 7, '#ffffff', 1);
    pc.rect(6, 13, 3, 6, '#831843');
    pc.applyOutline('#4a044e');
  } else if (type === 'messy_gamer') {
    // 2. Messy Gamer Hair (dağınık alın kahküllü, yanlardan sarkık)
    pc.ellipse(15.5, 11, 9, 4.5, '#1e293b');
    pc.polygon([[6, 13], [5, 22], [9, 20], [9, 13]], '#0f172a');
    pc.polygon([[22, 13], [26, 19], [23, 20], [21, 14]], '#0f172a');
    // Dağınık katmanlı kahküller
    pc.polygon([[9, 12], [10, 17], [13, 13]], '#334155');
    pc.polygon([[13, 12], [15, 17], [17, 13]], '#1e293b');
    pc.polygon([[17, 12], [20, 16], [22, 13]], '#334155');
    // Üst dağınık tutamlar & parlama
    pc.polygon([[11, 8], [13, 5], [16, 8]], '#334155');
    pc.polygon([[17, 8], [21, 6], [21, 9]], '#334155');
    pc.line(10, 9, 14, 9, '#64748b', 1);
    pc.line(17, 9, 21, 9, '#64748b', 1);
    pc.applyOutline('#020617');
  } else if (type === 'long_wavy') {
    // 3. Long Wavy Hair (omuzlara sarkan dalgalı ve parlama şeritli uzun saç)
    pc.ellipse(15.5, 11, 9.5, 4.5, '#92400e');
    // Sol ve sağ dalgalı uzun saç kolları (y=12..29)
    pc.polygon([[6, 12], [4, 21], [6, 28], [10, 27], [9, 15]], '#78350f');
    pc.polygon([[22, 13], [26, 21], [25, 28], [22, 26], [22, 15]], '#78350f');
    // Dalga parlama şeritleri
    pc.curve(7, 14, 5, 20, 8, 26, '#d97706', 1, 14);
    pc.curve(23, 15, 25, 21, 23, 26, '#b45309', 1, 14);
    pc.line(10, 9, 20, 9, '#f59e0b', 1);
    pc.line(11, 10, 19, 10, '#d97706', 1);
    // Yumuşak alın kahkülü
    pc.polygon([[9, 12], [12, 15], [16, 12], [20, 15], [23, 12]], '#92400e');
    pc.applyOutline('#3b1806');
  } else if (type === 'high_ponytail') {
    // 4. High Ponytail (hareket ederken arkada sallanan at kuyruğu — 2 kare)
    const sway = frame === 1 ? -2 : 1;
    // Arkadaki uzun at kuyruğu
    pc.curve(8, 10, 2, 13 + sway, 3 + sway, 24, '#312e81', 4, 16);
    pc.curve(8, 10, 3, 13 + sway, 4 + sway, 22, '#4338ca', 2, 14);
    pc.curve(7, 11, 4, 15 + sway, 5 + sway, 20, '#818cf8', 1, 12);
    // Kırmızı saç tokası
    pc.rect(7, 9, 3, 3, '#ef4444');
    pc.set(8, 9, '#fca5a5');
    // Kafa üstü düzgün toplanmış saç + ön kahkül
    pc.ellipse(16, 11, 8.5, 3.8, '#312e81');
    pc.line(11, 9, 21, 9, '#818cf8', 1);
    pc.polygon([[19, 11], [23, 15], [24, 12]], '#4338ca');
    pc.applyOutline('#0f0e2e');
  } else if (type === 'curtain') {
    // 5. Curtain / Middle Part Hair (iki yana simetrik ayrılmış modern orta ayrım)
    pc.ellipse(15.5, 10.5, 9, 4, '#4a3525');
    // Orta ayrım çizgisi (x=16)
    pc.polygon([[7, 11], [7, 18], [11, 16], [15, 11]], '#5c4330');
    pc.polygon([[17, 11], [21, 16], [25, 18], [24, 11]], '#5c4330');
    pc.line(10, 10, 14, 12, '#8c694d', 1);
    pc.line(18, 12, 22, 10, '#8c694d', 1);
    pc.line(7, 14, 9, 17, '#332317', 1);
    pc.line(24, 14, 22, 17, '#332317', 1);
    pc.applyOutline('#1f140d');
  } else if (type === 'twin_tails') {
    // 6. Twin Tails (iki yandan uzun kurdeleli tutamlar)
    const bob = frame === 1 ? 1 : 0;
    // Sol ve sağ uzun kuyruklar
    pc.curve(7, 13, 3, 19, 4, 28 + bob, '#e11d48', 4, 14);
    pc.curve(24, 13, 28, 19, 27, 28 + bob, '#e11d48', 4, 14);
    pc.curve(6, 14, 4, 20, 5, 26 + bob, '#fb7185', 1, 12);
    pc.curve(25, 14, 27, 20, 26, 26 + bob, '#fb7185', 1, 12);
    // Kafa üstü + alın kahkülü
    pc.ellipse(15.5, 11, 8.5, 4, '#e11d48');
    pc.line(10, 9, 21, 9, '#fda4af', 1);
    pc.polygon([[9, 12], [11, 15], [15, 13], [19, 15], [22, 12]], '#be123c');
    // Kırmızı-siyah kurdeleler
    pc.rect(5, 11, 4, 3, '#18181b');
    pc.rect(22, 11, 4, 3, '#18181b');
    pc.rect(6, 11, 2, 3, '#ef4444');
    pc.rect(23, 11, 2, 3, '#ef4444');
    pc.applyOutline('#4c0519');
  } else if (type === 'cyber_neon') {
    // 7. Cyber Neon Hair (koyu mor kökler -> parlak turkuaz/neon mor uçlar)
    pc.ellipse(15.5, 11, 9, 4, '#3b0764');
    pc.polygon([[6, 12], [4, 21], [9, 18]], '#581c87');
    pc.polygon([[10, 10], [8, 4], [15, 9]], '#6d28d9');
    pc.polygon([[15, 9], [18, 3], [22, 10]], '#7c3aed');
    pc.polygon([[19, 11], [26, 14], [23, 17]], '#6d28d9');
    // Neon turkuaz uçlar (gradient hissi!)
    pc.line(8, 4, 10, 7, '#22d3ee', 2);
    pc.line(18, 3, 20, 7, '#22d3ee', 2);
    pc.line(4, 20, 6, 17, '#e879f9', 2);
    pc.line(25, 14, 23, 16, '#22d3ee', 2);
    pc.set(9, 4, '#ffffff');
    pc.set(18, 3, '#ffffff');
    pc.applyOutline('#120424');
  } else if (type === 'flame') {
    // 8. Flame Hair (2 kare canlı alev animasyonu!)
    const f = frame === 1 ? 1 : -1;
    pc.ellipse(15.5, 11, 8.5, 3.8, '#dc2626');
    // Alev dilleri
    pc.polygon([[8, 11], [6 + f, 4], [12, 9]], '#ef4444');
    pc.polygon([[11, 10], [13 - f, 1], [17, 9]], '#f97316');
    pc.polygon([[16, 10], [20 + f, 2], [22, 10]], '#ef4444');
    pc.polygon([[20, 12], [26 - f, 6], [24, 14]], '#f97316');
    // İç sarı-beyaz sıcak çekirdek
    pc.polygon([[12, 10], [13 - f, 4], [16, 10]], '#fde047');
    pc.polygon([[17, 10], [19 + f, 5], [21, 10]], '#fde047');
    pc.set(13 - f, 6, '#ffffff');
    pc.set(19 + f, 7, '#ffffff');
    pc.rect(6, 12, 3, 5, '#b91c1c');
    pc.applyOutline('#450a0a');
  } else if (type === 'samurai_topknot') {
    // 9. Samurai Topknot (kırmızı şerit bağlamalı klasik samuray topuzu)
    pc.ellipse(15.5, 11, 8.5, 3.8, '#18181b');
    pc.rect(7, 11, 3, 6, '#18181b');
    // Tepe topuzu (chonmage)
    pc.ellipse(14, 5, 4, 3, '#18181b');
    pc.line(12, 4, 16, 4, '#52525b', 1);
    // Kırmızı bağlama şeridi + arkaya sarkan kurdele
    pc.rect(12, 7, 5, 2, '#dc2626');
    pc.line(11, 8, 7, 11, '#ef4444', 1);
    pc.line(11, 9, 8, 13, '#b91c1c', 1);
    pc.line(11, 10, 21, 10, '#3f3f46', 1);
    pc.applyOutline('#020617');
  } else if (type === 'frost_crystal') {
    pc.polygon([[7, 15], [8, 9], [23, 9], [25, 14], [21, 13], [17, 15], [13, 13], [9, 15]], '#38bdf8');
    pc.polygon([[7, 12], [3, 6], [11, 9]], '#0284c7');
    pc.polygon([[10, 10], [8, 2], [15, 8]], '#7dd3fc');
    pc.polygon([[14, 9], [17, 1], [21, 9]], '#bae6fd');
    pc.polygon([[19, 10], [26, 5], [24, 13]], '#38bdf8');
    pc.polygon([[6, 14], [5, 22], [9, 18]], '#0369a1');
    pc.line(9, 4, 13, 8, '#ffffff', 1);
    pc.line(17, 2, 18, 7, '#ffffff', 1);
    pc.line(22, 7, 25, 6, '#e0f2fe', 1);
    pc.set(15, 12, '#e0f2fe');
    pc.set(20, 11, '#ffffff');
    pc.applyOutline('#082f49');
  } else if (type === 'wolf_cut') {
    pc.ellipse(15.5, 11, 9.2, 4.4, '#94a3b8');
    pc.polygon([[6, 13], [3, 21], [6, 26], [10, 22], [9, 14]], '#64748b');
    pc.polygon([[5, 18], [2, 23], [7, 22]], '#475569');
    pc.polygon([[22, 13], [26, 20], [23, 23], [21, 15]], '#64748b');
    pc.polygon([[9, 11], [10, 17], [13, 12]], '#cbd5e1');
    pc.polygon([[13, 11], [15, 18], [17, 12]], '#e2e8f0');
    pc.polygon([[17, 11], [20, 17], [22, 12]], '#cbd5e1');
    pc.polygon([[10, 8], [13, 5], [16, 8]], '#cbd5e1');
    pc.polygon([[16, 8], [20, 6], [22, 9]], '#cbd5e1');
    pc.line(10, 9, 15, 8, '#ffffff', 1);
    pc.line(17, 8, 21, 9, '#f1f5f9', 1);
    pc.applyOutline('#1e293b');
  } else if (type === 'mohawk_neon') {
    pc.rect(8, 11, 16, 3, '#3b0764');
    pc.rect(7, 12, 2, 4, '#2e1065');
    pc.polygon([[11, 11], [9, 2], [14, 9]], '#22c55e');
    pc.polygon([[13, 10], [15, 0], [18, 9]], '#4ade80');
    pc.polygon([[17, 10], [21, 2], [21, 10]], '#22c55e');
    pc.polygon([[10, 4], [9, 2], [12, 5]], '#a855f7');
    pc.polygon([[14, 3], [15, 0], [17, 3]], '#c084fc');
    pc.polygon([[19, 4], [21, 2], [20, 6]], '#a855f7');
    pc.line(14, 4, 16, 8, '#bbf7d0', 1);
    pc.applyOutline('#052e16');
  } else if (type === 'galaxy') {
    pc.ellipse(15.5, 11, 9.2, 4.5, '#1e1b4b');
    pc.polygon([[6, 12], [4, 22], [8, 26], [10, 21], [9, 14]], '#312e81');
    pc.polygon([[21, 13], [26, 20], [23, 24], [21, 15]], '#312e81');
    pc.polygon([[9, 12], [11, 16], [15, 12], [19, 16], [23, 12]], '#4c1d95');
    pc.line(9, 9, 16, 8, '#7c3aed', 2);
    pc.line(16, 9, 22, 10, '#0284c7', 2);
    const s1 = frame === 1 ? '#ffffff' : '#fde047';
    const s2 = frame === 1 ? '#38bdf8' : '#ffffff';
    pc.set(11, 9, s1);
    pc.set(18, 8, s2);
    pc.set(6, 18, s2);
    pc.set(15, 11, s1);
    pc.set(23, 17, s1);
    pc.set(8, 22, '#e879f9');
    pc.applyOutline('#090314');
  } else if (type === 'vampire') {
    pc.polygon([[7, 14], [6, 9], [14, 7], [22, 8], [25, 13], [22, 12], [16, 15], [10, 12]], '#18181b');
    pc.polygon([[7, 11], [2, 8], [9, 8]], '#18181b');
    pc.polygon([[10, 8], [5, 4], [15, 7]], '#27272a');
    pc.polygon([[6, 13], [4, 21], [9, 18]], '#18181b');
    pc.line(16, 12, 16, 15, '#dc2626', 1);
    pc.line(8, 9, 15, 8, '#dc2626', 1);
    pc.line(17, 9, 22, 10, '#ef4444', 1);
    pc.line(6, 15, 7, 19, '#991b1b', 1);
    pc.set(12, 8, '#fca5a5');
    pc.applyOutline('#090205');
  } else if (type === 'pastel_pink') {
    pc.ellipse(15.5, 11, 9.2, 4.4, '#f9a8d4');
    pc.polygon([[6, 12], [4, 21], [6, 27], [10, 25], [9, 14]], '#f472b6');
    pc.polygon([[22, 13], [26, 21], [24, 27], [21, 24], [21, 15]], '#f472b6');
    pc.polygon([[9, 12], [11, 16], [14, 12], [17, 16], [20, 12], [23, 15], [23, 12]], '#fbcfe8');
    pc.line(10, 9, 21, 9, '#ffffff', 1);
    pc.curve(7, 15, 5, 20, 8, 25, '#fbcfe8', 1, 12);
    pc.rect(20, 10, 3, 3, '#fb7185');
    pc.set(21, 11, '#fef08a');
    pc.applyOutline('#831843');
  } else if (type === 'dragon_mane') {
    const f = frame === 1 ? 1 : 0;
    pc.polygon([[6, 12], [1, 18 + f], [3, 28], [9, 25], [9, 14]], '#b91c1c');
    pc.polygon([[21, 12], [29, 17 - f], [27, 27], [22, 24], [21, 14]], '#b91c1c');
    pc.ellipse(15.5, 10.5, 9.5, 4.8, '#dc2626');
    pc.polygon([[8, 10], [4, 3 + f], [13, 8]], '#ef4444');
    pc.polygon([[12, 9], [14, 1], [19, 8]], '#f97316');
    pc.polygon([[17, 9], [24, 2 - f], [23, 10]], '#ef4444');
    pc.polygon([[21, 11], [29, 9 + f], [24, 15]], '#f97316');
    pc.polygon([[9, 12], [11, 16], [14, 12], [17, 16], [20, 12], [23, 15]], '#f97316');
    pc.line(6, 5 + f, 11, 8, '#facc15', 1);
    pc.line(14, 3, 16, 8, '#fde047', 1);
    pc.line(22, 4 - f, 20, 8, '#facc15', 1);
    pc.curve(6, 16, 3, 21, 5, 26, '#facc15', 1, 12);
    pc.curve(24, 16, 27, 21, 25, 25, '#facc15', 1, 12);
    pc.set(14, 3, '#ffffff');
    pc.applyOutline('#450a0a');
  } else {
    // 10. Classic Growtopian Hair (nostaljik kahverengi-siyah Growtopia saçı)
    pc.ellipse(15.5, 11, 8.8, 3.8, '#6b3e1f');
    pc.rect(7, 11, 3, 6, '#4d2b14');
    pc.polygon([[9, 12], [11, 15], [14, 12], [18, 14], [22, 12], [24, 14], [24, 11]], '#6b3e1f');
    pc.line(10, 9, 20, 9, '#9c6434', 1);
    pc.line(11, 10, 17, 10, '#854d27', 1);
    pc.applyOutline('#261408');
  }

  return pc.toCanvas(1);
}

// ==================== 4. 8 DETAYLI 32×32 ŞAPKA / TAÇ / HALO ====================
function buildHat32(id, frame = 0) {
  const pc = new PixelCanvas(32, 32);

  if (id === ITEM_ID.GOLDEN_CROWN) {
    // #151 Golden Crown: 5 dişli, kırmızı-mavi mücevherli, 2 kare parlamalı kraliyet tacı
    pc.rect(8, 7, 16, 5, '#eab308');
    const spikes = [
      [8, 7, 9, 2, 11, 7],
      [11, 7, 13, 3, 15, 7],
      [14, 7, 16, 1, 18, 7],
      [17, 7, 19, 3, 21, 7],
      [20, 7, 23, 2, 24, 7],
    ];
    for (const [x1, y1, x2, y2, x3, y3] of spikes) pc.polygon([[x1, y1], [x2, y2], [x3, y3]], '#facc15');
    pc.rect(9, 8, 14, 2, '#fef08a');
    pc.rect(8, 11, 16, 2, '#a16207');
    pc.rect(15, 8, 2, 3, '#ef4444');
    pc.set(15, 8, '#fecaca');
    pc.rect(10, 9, 2, 2, '#38bdf8');
    pc.rect(20, 9, 2, 2, '#38bdf8');
    pc.set(frame === 0 ? 16 : 9, frame === 0 ? 2 : 3, '#ffffff');
    pc.applyOutline('#451a03');
  } else if (id === ITEM_ID.HAT_DIAMOND_CROWN) {
    // #152 Diamond Crown: fasetli camgöbeği elmas taşlı, 2 kare beyaz parıltılı efsanevi taç
    pc.rect(8, 7, 16, 5, '#0284c7');
    const spikes = [
      [8, 7, 9, 2, 11, 7],
      [11, 7, 13, 3, 15, 7],
      [14, 7, 16, 1, 18, 7],
      [17, 7, 19, 3, 21, 7],
      [20, 7, 23, 2, 24, 7],
    ];
    for (const [x1, y1, x2, y2, x3, y3] of spikes) pc.polygon([[x1, y1], [x2, y2], [x3, y3]], '#22d3ee');
    pc.rect(9, 8, 14, 2, '#a5f3fc');
    pc.rect(8, 11, 16, 2, '#075985');
    pc.polygon([[16, 6], [18, 9], [16, 11], [14, 9]], '#e0f2fe');
    pc.rect(10, 9, 2, 2, '#ffffff');
    pc.rect(20, 9, 2, 2, '#ffffff');
    // Üstünden geçen beyaz parıltı
    const sx = frame === 0 ? 11 : 19;
    pc.line(sx, 3, sx + 2, 7, '#ffffff', 1);
    pc.set(16, 2, '#ffffff');
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.GOLDEN_HALO) {
    // #153 Golden Halo: kafanın 2px üstünde süzülen altın halka
    pc.ellipse(15.5, 5, 7.5, 2.5, '#eab308');
    pc.ellipse(15.5, 5, 4.5, 1.1, null);
    pc.line(10, 4, 21, 4, '#fef08a', 1);
    pc.set(frame === 0 ? 12 : 19, 3, '#ffffff');
    pc.applyOutline('#713f12');
  } else if (id === ITEM_ID.HAT_DARK_HALO) {
    // #154 Eclipse Dark Halo: siyah-gece moru enerji alevli gölge halkası
    pc.ellipse(15.5, 5, 8, 2.6, '#3b0764');
    pc.ellipse(15.5, 5, 4.6, 1.1, null);
    pc.line(9, 4, 22, 4, '#a855f7', 1);
    pc.line(10, 6, 21, 6, '#18181b', 1);
    // 2 kare enerji alev kıvılcımları
    const f = frame === 1 ? 1 : -1;
    pc.polygon([[10, 4], [9 + f, 1], [12, 4]], '#7c3aed');
    pc.polygon([[15, 3], [16 - f, 0], [18, 3]], '#c084fc');
    pc.polygon([[20, 4], [22 + f, 1], [23, 4]], '#7c3aed');
    pc.set(16 - f, 1, '#f3e8ff');
    pc.applyOutline('#090212');
  } else if (id === ITEM_ID.HAT_MECHA_HALO) {
    // #155 Cyber Mecha Halo: turkuaz hologram halkası + dönen veri pikselleri
    pc.rect(8, 4, 16, 3, '#0284c7');
    pc.rect(10, 4, 12, 1, '#22d3ee');
    pc.rect(11, 5, 10, 1, null);
    pc.set(9, 5, '#e0f2fe');
    pc.set(22, 5, '#e0f2fe');
    // Dönen veri pikselleri (2 kare)
    if (frame === 0) {
      pc.rect(6, 2, 2, 2, '#22d3ee');
      pc.rect(24, 6, 2, 2, '#c084fc');
      pc.set(15, 1, '#ffffff');
    } else {
      pc.rect(24, 2, 2, 2, '#22d3ee');
      pc.rect(6, 6, 2, 2, '#c084fc');
      pc.set(17, 1, '#ffffff');
    }
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.WIZARD_HAT) {
    // #156 Starlight Wizard Hat
    pc.polygon([[4, 12], [27, 12], [25, 10], [6, 10]], '#1e1b4b');
    pc.polygon([[8, 11], [23, 11], [19, 1], [14, 2], [11, 5]], '#312e81');
    pc.polygon([[14, 2], [19, 1], [16, 10]], '#4338ca');
    pc.rect(8, 9, 15, 2, '#eab308');
    pc.set(15, 5, '#fef08a');
    pc.set(12, 7, '#fde047');
    pc.set(19, 7, '#fde047');
    pc.set(18, 2, '#ffffff');
    pc.applyOutline('#0f0e2e');
  } else if (id === ITEM_ID.HAT_WITCH) {
    // #157 Shadow Witch Hat: geniş kenarlı siyah-mor kemerli cadı şapkası
    pc.polygon([[3, 12], [28, 12], [26, 10], [5, 10]], '#18181b');
    pc.polygon([[8, 11], [23, 11], [13, 1], [9, 4]], '#27272a');
    pc.polygon([[13, 1], [17, 10], [10, 10]], '#3f3f46');
    pc.rect(8, 9, 15, 2, '#7c3aed');
    pc.rect(14, 8, 4, 3, '#facc15');
    pc.rect(15, 9, 2, 1, '#18181b');
    pc.applyOutline('#090212');
  } else if (id === ITEM_ID.PIRATE_HAT) {
    // #158 Captain Tricorne Hat: koyu kahve, altın şeritli & kurukafalı
    pc.polygon([[4, 11], [27, 11], [24, 4], [16, 2], [7, 4]], '#451a03');
    pc.polygon([[6, 10], [25, 10], [23, 5], [16, 3], [8, 5]], '#5c3615');
    pc.line(5, 11, 26, 11, '#facc15', 1);
    pc.line(7, 4, 16, 2, '#eab308', 1);
    pc.line(16, 2, 24, 4, '#eab308', 1);
    pc.rect(14, 6, 4, 3, '#f8fafc');
    pc.set(15, 7, '#0f172a');
    pc.set(17, 7, '#0f172a');
    pc.rect(15, 9, 2, 1, '#f8fafc');
    pc.applyOutline('#261004');
  } else if (id === ITEM_ID.SAMURAI_KABUTO) {
    // #159 Samurai Kabuto Helmet
    pc.ellipse(15.5, 9, 9.5, 4.5, '#991b1b');
    pc.rect(6, 10, 20, 3, '#7f1d1d');
    pc.rect(5, 12, 4, 5, '#450a0a');
    pc.rect(23, 12, 4, 5, '#450a0a');
    pc.rect(6, 11, 20, 1, '#18181b');
    pc.curve(15, 8, 10, 4, 8, 1, '#facc15', 2, 12);
    pc.curve(16, 8, 21, 4, 23, 1, '#facc15', 2, 12);
    pc.rect(14, 7, 4, 3, '#fef08a');
    pc.applyOutline('#2b0909');
  } else if (id === ITEM_ID.HAT_VIKING) {
    // #160 Frost Viking Helmet: çift kavisli kemik boynuzlu perçinli demir miğfer
    pc.ellipse(15.5, 9.5, 8.5, 4.5, '#64748b');
    pc.rect(7, 10, 17, 3, '#475569');
    pc.line(9, 7, 22, 7, '#cbd5e1', 1);
    pc.rect(14, 5, 3, 7, '#94a3b8'); // Burun/orta bant
    // Perçinler
    pc.set(9, 11, '#e2e8f0');
    pc.set(15, 11, '#e2e8f0');
    pc.set(22, 11, '#e2e8f0');
    // Çift kavisli kemik boynuzlar
    pc.curve(7, 9, 2, 8, 3, 2, '#f5ebd6', 2, 14);
    pc.curve(24, 9, 29, 8, 28, 2, '#f5ebd6', 2, 14);
    pc.set(3, 2, '#ffffff');
    pc.set(28, 2, '#ffffff');
    pc.applyOutline('#0f172a');
  } else if (id === ITEM_ID.HAT_KNIGHT) {
    // #161 Paladin Knight Helmet: gümüş vizörlü + kırmızı tüy sorgucu
    // Kırmızı tüy sorgucu
    pc.polygon([[12, 6], [15, 1], [21, 3], [19, 7]], '#dc2626');
    pc.line(14, 2, 19, 3, '#f87171', 1);
    // Gümüş zırh miğferi
    pc.ellipse(15.5, 10, 9, 4.5, '#94a3b8');
    pc.rect(7, 10, 17, 5, '#cbd5e1');
    pc.rect(8, 8, 15, 2, '#f1f5f9');
    pc.rect(14, 7, 3, 8, '#eab308'); // Altın alın şeridi
    pc.rect(9, 13, 13, 2, '#1e293b'); // Vizör aralığı
    pc.applyOutline('#0f172a');
  } else if (id === ITEM_ID.HAT_ASTRONAUT) {
    // #162 Astro-Voyage Helmet: yansımalı cam vizör + yan anten
    pc.line(6, 13, 6, 4, '#94a3b8', 1);
    pc.rect(5, 3, 3, 2, '#38bdf8');
    pc.ellipse(15.5, 17, 10, 9.5, '#e2e8f0');
    pc.ellipse(15.5, 16, 9, 8.5, '#f8fafc');
    // Mavi yansımalı cam vizör
    pc.rect(10, 14, 13, 8, '#0369a1');
    pc.rect(11, 15, 11, 6, '#38bdf8');
    pc.line(12, 16, 16, 16, '#e0f2fe', 1);
    pc.set(12, 17, '#ffffff');
    // Alt mavi yaka halkası
    pc.rect(8, 24, 15, 2, '#2563eb');
    pc.applyOutline('#0f172a');
  } else if (id === ITEM_ID.TOP_HAT) {
    // #163 Gentleman's Top Hat
    pc.rect(9, 2, 14, 9, '#1e293b');
    pc.rect(11, 3, 3, 7, '#475569');
    pc.rect(9, 9, 14, 2, '#dc2626');
    pc.rect(5, 11, 22, 3, '#0f172a');
    pc.rect(6, 11, 20, 1, '#334155');
    pc.applyOutline('#020617');
  } else if (id === ITEM_ID.HAT_COWBOY) {
    // #164 Outlaw Cowboy Hat: tokalı deri şerit + kıvrık kenar
    pc.polygon([[3, 10], [7, 12], [24, 12], [28, 10], [27, 9], [23, 10], [8, 10], [4, 9]], '#78350f');
    pc.polygon([[9, 10], [22, 10], [20, 4], [16, 6], [11, 4]], '#92400e');
    pc.line(11, 5, 19, 5, '#b45309', 1);
    pc.rect(9, 9, 13, 2, '#451a03');
    pc.rect(14, 9, 3, 2, '#facc15');
    pc.applyOutline('#261004');
  } else if (id === ITEM_ID.CAT_EARS) {
    // #165 Midnight Cat Ears: siyah-gece moru tüylü + eflatun iç
    pc.polygon([[6, 12], [8, 3], [13, 10]], '#1e1b4b');
    pc.polygon([[18, 10], [23, 3], [25, 12]], '#1e1b4b');
    pc.polygon([[8, 10], [9, 6], [11, 9]], '#c084fc');
    pc.polygon([[20, 9], [22, 6], [23, 10]], '#c084fc');
    pc.line(11, 10, 20, 10, '#4c1d95', 1);
    pc.applyOutline('#090314');
  } else if (id === ITEM_ID.GAMING_HEADPHONES) {
    // #166 Pro Gaming Headphones
    pc.curve(7, 16, 15.5, 5, 24, 16, '#18181b', 2, 20);
    pc.curve(9, 12, 15.5, 7, 22, 12, '#7c3aed', 1, 16);
    pc.rect(5, 15, 4, 8, '#18181b');
    pc.rect(6, 16, 2, 6, '#a855f7');
    pc.rect(6, 18, 2, 2, '#22d3ee');
    pc.rect(23, 15, 4, 8, '#18181b');
    pc.rect(24, 16, 2, 6, '#a855f7');
    pc.rect(24, 18, 2, 2, '#22d3ee');
    pc.line(23, 22, 19, 24, '#475569', 1);
    pc.set(19, 24, '#22d3ee');
    pc.applyOutline('#020617');
  } else if (id === ITEM_ID.HAT_DEVIL_HORNS) {
    // #167 Crimson Devil Horns: kavisli koyu kırmızı-siyah boynuzlar
    pc.curve(9, 11, 5, 7, 7, 2, '#991b1b', 3, 14);
    pc.curve(22, 11, 26, 7, 24, 2, '#991b1b', 3, 14);
    pc.curve(9, 10, 6, 7, 7, 3, '#ef4444', 1, 12);
    pc.curve(22, 10, 25, 7, 24, 3, '#ef4444', 1, 12);
    pc.set(7, 2, '#fca5a5');
    pc.set(24, 2, '#fca5a5');
    pc.applyOutline('#2b0606');
  } else if (id === ITEM_ID.HAT_PHANTOM_HOOD) {
    // #168 Phantom Assassin Hood: yüzün üstünü gölgeleyen obsidyen-mor kapüşon
    pc.polygon([[5, 19], [6, 9], [16, 5], [25, 9], [26, 19], [23, 16], [16, 13], [8, 16]], '#18181b');
    pc.polygon([[7, 13], [16, 7], [24, 13], [16, 11]], '#2e1065');
    pc.line(8, 10, 16, 6, '#7c3aed', 1);
    pc.line(16, 6, 23, 10, '#7c3aed', 1);
    // Yüz üstü hafif gölge perdesi
    pc.rect(9, 13, 14, 3, 'rgba(9, 2, 18, 0.58)');
    pc.applyOutline('#090212');
  }

  return pc.toCanvas(1);
}

// ==================== 5. 16+ DETAYLI 32×32 YÜZ / GÖZ AKSESUARI ====================
function buildFace32(id, frame = 0) {
  const pc = new PixelCanvas(32, 32);

  if (id === ITEM_ID.COOL_SHADES) {
    // #174 Cool Shades
    pc.rect(10, 16, 6, 4, '#0f172a');
    pc.rect(17, 16, 6, 4, '#0f172a');
    pc.rect(16, 17, 1, 2, '#334155');
    pc.line(11, 17, 13, 17, '#38bdf8', 1);
    pc.line(18, 17, 20, 17, '#38bdf8', 1);
    pc.set(11, 17, '#ffffff');
    pc.set(18, 17, '#ffffff');
    pc.applyOutline('#020617');
  } else if (id === ITEM_ID.FOCUSED_EYES) {
    // #169 Focused Eyes
    pc.rect(10, 16, 6, 4, '#7f1d1d');
    pc.rect(17, 16, 6, 4, '#7f1d1d');
    pc.rect(11, 17, 4, 2, '#ef4444');
    pc.rect(18, 17, 4, 2, '#ef4444');
    pc.rect(12, 17, 2, 2, '#fde047');
    pc.rect(19, 17, 2, 2, '#fde047');
    pc.set(12, 17, '#ffffff');
    pc.set(19, 17, '#ffffff');
    pc.applyOutline('#450a0a');
  } else if (id === ITEM_ID.FACE_GLOW_PURPLE || id === ITEM_ID.FACE_GLOW_CYAN || id === ITEM_ID.FACE_GLOW_GOLD) {
    // #170, #171, #172 Glowing Eyes (Midnight / Cyber / Solar)
    const pal =
      id === ITEM_ID.FACE_GLOW_PURPLE
        ? { outer: '#581c87', main: '#a855f7', hi: '#f3e8ff' }
        : id === ITEM_ID.FACE_GLOW_CYAN
          ? { outer: '#0e7490', main: '#22d3ee', hi: '#ffffff' }
          : { outer: '#a16207', main: '#facc15', hi: '#ffffff' };
    for (const ex of [11, 18]) {
      pc.rect(ex, 16, 4, 4, pal.outer);
      pc.rect(ex + 1, 17, 3, 2, pal.main);
      pc.set(ex + 2, 17, pal.hi);
      if (frame === 1) {
        pc.set(ex - 1, 17, pal.main);
        pc.set(ex + 4, 17, pal.main);
      }
    }
  } else if (id === ITEM_ID.CYBER_VISOR) {
    // #173 Cyber Neon Visor (2 kare animasyonlu ışık tarama çizgisi!)
    pc.rect(9, 15, 15, 6, '#0f172a');
    pc.rect(10, 16, 13, 4, '#0891b2');
    pc.line(10, 17, 22, 17, '#22d3ee', 1);
    pc.line(11, 19, 21, 19, '#a855f7', 1);
    const scanX = frame === 0 ? 12 : 18;
    pc.rect(scanX, 16, 3, 4, '#ffffff');
    pc.applyOutline('#020617');
  } else if (id === ITEM_ID.SURGICAL_MASK) {
    // #175 Surgical Mask
    pc.rect(10, 20, 13, 6, '#7dd3fc');
    pc.rect(11, 21, 11, 4, '#bae6fd');
    pc.line(11, 22, 21, 22, '#e0f2fe', 1);
    pc.line(11, 24, 21, 24, '#38bdf8', 1);
    pc.line(8, 21, 10, 21, '#f8fafc', 1);
    pc.line(8, 24, 10, 24, '#f8fafc', 1);
    pc.applyOutline('#0369a1');
  } else if (id === ITEM_ID.FACE_KITSUNE_MASK) {
    // #176 Mystic Kitsune Mask: beyaz porselen + kırmızı-altın tilki boyaması
    pc.polygon([[9, 14], [10, 10], [13, 14]], '#f8fafc');
    pc.polygon([[19, 14], [22, 10], [23, 14]], '#f8fafc');
    pc.polygon([[9, 14], [23, 14], [23, 21], [16, 26], [9, 21]], '#f8fafc');
    pc.rect(10, 15, 12, 5, '#ffffff');
    // Kırmızı göz çizgileri & alın mührü
    pc.line(11, 17, 14, 18, '#dc2626', 1);
    pc.line(18, 18, 21, 17, '#dc2626', 1);
    pc.set(16, 15, '#dc2626');
    pc.line(10, 21, 13, 22, '#ef4444', 1);
    pc.line(19, 22, 22, 21, '#ef4444', 1);
    // Altın süsleme & kulak içi
    pc.set(11, 12, '#ef4444');
    pc.set(21, 12, '#ef4444');
    pc.set(16, 14, '#facc15');
    pc.set(16, 24, '#18181b');
    pc.applyOutline('#334155');
  } else if (id === ITEM_ID.FACE_NEON_ONI) {
    // #177 Neon Oni Mask: siyah zemin + parlayan mor-kızıl dişli siber iblis
    pc.polygon([[9, 14], [23, 14], [23, 23], [16, 26], [9, 23]], '#18181b');
    pc.polygon([[9, 14], [7, 10], [11, 14]], '#a855f7');
    pc.polygon([[21, 14], [25, 10], [23, 14]], '#a855f7');
    // Parlayan kızıl iblis gözleri
    pc.line(11, 16, 14, 18, '#ef4444', 2);
    pc.line(21, 16, 18, 18, '#ef4444', 2);
    pc.set(13, 17, '#fde047');
    pc.set(19, 17, '#fde047');
    // Parlayan mor-beyaz keskin dişler
    pc.rect(11, 21, 10, 3, '#4c1d95');
    pc.set(12, 21, '#f8fafc');
    pc.set(15, 22, '#e879f9');
    pc.set(17, 22, '#e879f9');
    pc.set(20, 21, '#f8fafc');
    pc.applyOutline('#090212');
  } else if (id === ITEM_ID.FACE_PLAGUE_MASK) {
    // #178 Plague Doctor Mask: uzun gagalı, gümüş camlı koyu deri
    pc.rect(9, 15, 14, 9, '#27272a');
    pc.polygon([[19, 18], [29, 22], [27, 25], [18, 24]], '#18181b');
    pc.line(20, 19, 28, 22, '#52525b', 1);
    // Gümüş yuvarlak lensler
    pc.ellipse(13, 18, 2.2, 2.2, '#cbd5e1');
    pc.ellipse(19.5, 18, 2.2, 2.2, '#cbd5e1');
    pc.set(12, 17, '#ffffff');
    pc.set(19, 17, '#ffffff');
    pc.applyOutline('#09090b');
  } else if (id === ITEM_ID.FACE_GAS_MASK) {
    // #179 Hazard Gas Mask: çift filtre + yeşil-sarı cam
    pc.rect(9, 15, 14, 10, '#27272a');
    pc.rect(10, 16, 5, 4, '#22c55e');
    pc.rect(17, 16, 5, 4, '#22c55e');
    pc.set(11, 17, '#fef08a');
    pc.set(18, 17, '#fef08a');
    // Çift yuvarlak solunum filtresi
    pc.ellipse(11, 23, 2.6, 2.2, '#3f3f46');
    pc.ellipse(21, 23, 2.6, 2.2, '#3f3f46');
    pc.rect(14, 21, 4, 4, '#18181b');
    pc.set(11, 23, '#facc15');
    pc.set(21, 23, '#facc15');
    pc.applyOutline('#09090b');
  } else if (id === ITEM_ID.NINJA_MASK) {
    // #180 Shadow Ninja Mask: sadece gözleri açık bırakan + arkadan düğümlü siyah maske
    pc.rect(8, 12, 16, 4, '#18181b');
    pc.rect(8, 20, 16, 6, '#18181b');
    pc.rect(9, 21, 14, 4, '#27272a');
    pc.line(10, 22, 21, 22, '#3f3f46', 1);
    // Arkadan düğümlü kuyruk
    pc.rect(6, 13, 2, 2, '#18181b');
    pc.line(6, 14, 3, 17, '#27272a', 2);
    pc.line(6, 15, 4, 19, '#18181b', 1);
    pc.applyOutline('#020617');
  } else if (id === ITEM_ID.NINJA_BANDANA) {
    pc.rect(8, 12, 16, 3, '#dc2626');
    pc.rect(13, 12, 6, 3, '#cbd5e1');
    pc.line(14, 13, 17, 13, '#475569', 1);
    pc.line(7, 13, 3, 16, '#dc2626', 2);
    pc.line(7, 14, 4, 19, '#991b1b', 1);
    pc.applyOutline('#450a0a');
  } else if (id === ITEM_ID.FACE_EYEPATCH) {
    // #181 Pirate Eyepatch: çapraz kayış + siyah göz bandı
    pc.line(8, 14, 23, 20, '#18181b', 1);
    pc.rect(17, 16, 5, 5, '#09090b');
    pc.rect(18, 17, 3, 3, '#27272a');
    pc.set(18, 17, '#52525b');
    pc.applyOutline('#020617');
  } else if (id === ITEM_ID.ANIME_BLUSH_EYES) {
    for (const ex of [11, 18]) {
      pc.rect(ex, 16, 4, 5, '#4c1d95');
      pc.rect(ex + 1, 17, 2, 3, '#a855f7');
      pc.set(ex + 1, 16, '#ffffff');
      pc.set(ex + 2, 19, '#e9d5ff');
    }
    pc.rect(9, 21, 3, 2, '#f472b6');
    pc.rect(20, 21, 3, 2, '#f472b6');
    pc.set(10, 21, '#fbcfe8');
    pc.set(21, 21, '#fbcfe8');
  } else if (id === ITEM_ID.GOLDEN_MONOCLE) {
    // #182 Golden Monocle
    pc.ellipse(19.5, 18, 3, 3, '#facc15');
    pc.ellipse(19.5, 18, 1.8, 1.8, 'rgba(186, 230, 253, 0.55)');
    pc.set(18, 17, '#ffffff');
    pc.curve(22, 20, 23, 24, 21, 27, '#eab308', 1, 10);
    pc.applyOutline('#713f12');
  } else if (id === ITEM_ID.FACE_WIZARD_BEARD) {
    // #183 Archmage Beard: göğse inen gür katmanlı gümüş-beyaz sakal
    pc.polygon([[9, 21], [23, 21], [22, 28], [16, 31], [10, 28]], '#e2e8f0');
    pc.polygon([[11, 22], [21, 22], [19, 29], [16, 30], [13, 29]], '#f8fafc');
    pc.line(13, 23, 13, 28, '#cbd5e1', 1);
    pc.line(16, 23, 16, 29, '#ffffff', 1);
    pc.line(19, 23, 19, 28, '#cbd5e1', 1);
    // Gür bıyık
    pc.rect(11, 21, 10, 2, '#ffffff');
    pc.applyOutline('#475569');
  } else if (id === ITEM_ID.FACE_3D_GLASSES) {
    // #184 Retro 3D Glasses: beyaz çerçeve + sol kırmızı, sağ mavi cam
    pc.rect(9, 15, 15, 6, '#f8fafc');
    pc.rect(10, 16, 5, 4, '#ef4444');
    pc.rect(17, 16, 5, 4, '#3b82f6');
    pc.set(11, 17, '#fecaca');
    pc.set(18, 17, '#bfdbfe');
    pc.applyOutline('#334155');
  }

  return pc.toCanvas(1);
}

// ==================== 6. 11+ DETAYLI 32×32 GÖVDE / GÖMLEK / ZIRH ====================
function buildShirt32(id, frame = 0) {
  const pc = new PixelCanvas(32, 32);

  const drawBaseTorso = (hi, main, mid, sh, outline) => {
    pc.rect(10, 12, 12, 10, main);
    pc.rect(10, 12, 12, 2, hi);
    pc.rect(10, 19, 12, 3, mid);
    pc.rect(10, 21, 12, 1, sh);
    pc.rect(10, 12, 2, 10, sh);
    pc.applyOutline(outline);
  };

  if (id === ITEM_ID.MIDNIGHT_PURPLE_HOODIE) {
    // #185 Midnight Purple Hoodie: mat siyah kollu, gece moru gövdeli, beyaz ipli & cepli
    pc.rect(9, 11, 14, 11, '#4c1d95');
    pc.rect(10, 11, 12, 3, '#6d28d9');
    pc.rect(9, 19, 14, 3, '#2e1065');
    pc.rect(9, 11, 3, 9, '#18181b');
    pc.rect(20, 11, 3, 9, '#18181b');
    pc.rect(14, 13, 1, 5, '#ffffff');
    pc.rect(17, 13, 1, 5, '#ffffff');
    pc.rect(12, 18, 8, 3, '#1e1b4b');
    pc.line(12, 18, 19, 18, '#a855f7', 1);
    pc.applyOutline('#090314');
  } else if (id === ITEM_ID.RED_HOODIE) {
    pc.rect(9, 11, 14, 11, '#dc2626');
    pc.rect(10, 11, 12, 3, '#f87171');
    pc.rect(9, 19, 14, 3, '#991b1b');
    pc.rect(14, 13, 1, 5, '#ffffff');
    pc.rect(17, 13, 1, 5, '#ffffff');
    pc.rect(12, 18, 8, 3, '#7f1d1d');
    pc.applyOutline('#450a0a');
  } else if (id === ITEM_ID.BLACK_TUXEDO) {
    // #186 Obsidian Tuxedo
    pc.rect(10, 12, 12, 10, '#18181b');
    pc.rect(10, 12, 2, 10, '#27272a');
    pc.polygon([[13, 12], [18, 12], [15.5, 18]], '#f8fafc');
    pc.rect(14, 12, 4, 2, '#ef4444');
    pc.set(15, 19, '#facc15');
    pc.set(15, 21, '#facc15');
    pc.applyOutline('#020617');
  } else if (id === ITEM_ID.SHIRT_WHITE_TUXEDO) {
    // #187 Royal White Tuxedo: altın papyonlu & yaka mendilli saf beyaz smokin
    pc.rect(10, 12, 12, 10, '#f1f5f9');
    pc.rect(10, 12, 12, 2, '#ffffff');
    pc.rect(10, 20, 12, 2, '#cbd5e1');
    pc.polygon([[13, 12], [18, 12], [15.5, 18]], '#e2e8f0');
    pc.rect(14, 12, 4, 2, '#facc15');
    pc.rect(19, 15, 2, 1, '#eab308'); // Yaka mendili
    pc.set(15, 19, '#eab308');
    pc.applyOutline('#334155');
  } else if (id === ITEM_ID.NINJA_GARB) {
    // #188 Shadow Ninja Garb: çapraz kemer + mor kuşak
    pc.rect(10, 12, 12, 10, '#18181b');
    pc.rect(11, 12, 10, 2, '#27272a');
    pc.line(11, 12, 20, 20, '#3f3f46', 2);
    pc.rect(10, 19, 12, 2, '#7c3aed');
    pc.rect(15, 19, 2, 2, '#c084fc');
    pc.applyOutline('#020617');
  } else if (id === ITEM_ID.SHIRT_SAMURAI_ARMOR) {
    // #189 Crimson Samurai Armor: altın şeritli katmanlı kızıl-siyah zırh
    pc.rect(9, 11, 14, 11, '#7f1d1d');
    pc.rect(9, 11, 3, 4, '#991b1b'); // Omuzluk
    pc.rect(20, 11, 3, 4, '#991b1b');
    pc.rect(10, 13, 12, 2, '#dc2626');
    pc.rect(10, 16, 12, 2, '#991b1b');
    pc.rect(10, 19, 12, 2, '#18181b');
    pc.line(10, 12, 21, 12, '#facc15', 1);
    pc.line(10, 18, 21, 18, '#eab308', 1);
    pc.rect(15, 14, 2, 3, '#fde047');
    pc.applyOutline('#2b0606');
  } else if (id === ITEM_ID.SHIRT_KNIGHT_PLATE) {
    // #190 Paladin Chestplate: gümüş-çelik zırh + ortada altın kalkan amblemi
    pc.rect(9, 11, 14, 11, '#94a3b8');
    pc.rect(10, 11, 12, 3, '#e2e8f0');
    pc.rect(9, 19, 14, 3, '#64748b');
    pc.rect(14, 13, 4, 5, '#eab308');
    pc.rect(15, 14, 2, 3, '#fef08a');
    pc.set(11, 12, '#ffffff');
    pc.set(20, 12, '#ffffff');
    pc.applyOutline('#0f172a');
  } else if (id === ITEM_ID.DOCTOR_SCRUBS) {
    // #192 Doctor Scrubs
    pc.rect(10, 12, 12, 10, '#0d9488');
    pc.rect(10, 12, 12, 2, '#2dd4bf');
    pc.rect(10, 20, 12, 2, '#115e59');
    pc.polygon([[14, 12], [18, 12], [16, 15]], '#f8fafc');
    pc.curve(12, 12, 16, 19, 20, 12, '#cbd5e1', 1, 12);
    pc.set(16, 17, '#38bdf8');
    pc.applyOutline('#042f2e');
  } else if (id === ITEM_ID.CYBERPUNK_ARMOR) {
    // #191 Cyberpunk Exosuit
    pc.rect(9, 11, 14, 11, '#1e293b');
    pc.rect(10, 12, 12, 4, '#334155');
    pc.rect(14, 14, 4, 3, '#22d3ee');
    pc.rect(15, 15, 2, 1, '#ffffff');
    pc.line(10, 13, 13, 15, '#a855f7', 1);
    pc.line(21, 13, 18, 15, '#a855f7', 1);
    pc.line(10, 19, 21, 19, '#38bdf8', 1);
    pc.applyOutline('#020617');
  } else if (id === ITEM_ID.SHIRT_ROYAL_ROBE) {
    // #193 Emperor Royal Robe: beyaz kürk yaka + altın işlemeli kadife kırmızı kaftan
    pc.rect(9, 11, 14, 11, '#991b1b');
    pc.rect(10, 13, 12, 8, '#b91c1c');
    // Beyaz kürk yaka
    pc.rect(9, 11, 14, 3, '#f8fafc');
    pc.set(11, 12, '#18181b');
    pc.set(16, 12, '#18181b');
    pc.set(20, 12, '#18181b');
    // Orta altın işlemeli şerit
    pc.rect(15, 14, 2, 8, '#facc15');
    pc.rect(10, 20, 12, 2, '#eab308');
    pc.applyOutline('#450a0a');
  } else if (id === ITEM_ID.SHIRT_FLAME_ARMOR) {
    // #194 Infernal Flame Armor: koyu obsidyen plakalar + 2 kare parlayan lav damarları
    pc.rect(9, 11, 14, 11, '#18181b');
    pc.rect(10, 11, 12, 3, '#27272a');
    const cCore = frame === 1 ? '#fef08a' : '#f97316';
    const cEdge = frame === 1 ? '#f97316' : '#dc2626';
    pc.rect(14, 13, 4, 4, cEdge);
    pc.rect(15, 14, 2, 2, cCore);
    pc.line(10, 14, 14, 16, cEdge, 1);
    pc.line(21, 14, 17, 16, cEdge, 1);
    pc.line(11, 19, 20, 19, cCore, 1);
    pc.applyOutline('#090205');
  } else {
    drawBaseTorso('#60a5fa', '#2563eb', '#1d4ed8', '#1e3a8a', '#0f172a');
  }

  return pc.toCanvas(1);
}

// ==================== 7. 8 ÖZEL YETENEKLİ 32×32 EL EŞYASI ====================

function buildHandDragon32(pal, isLegend = false) {
  const pc = new PixelCanvas(32, 32);

  // Kavisli arka kanat
  pc.polygon([[13, 14], [3, 4], [5, 13], [13, 18]], pal.wingDark);
  pc.line(13, 14, 3, 4, pal.bone, 1);

  // Kıvrık pullu kuyruk (elin etrafına sarılır)
  pc.curve(13, 22, 5, 27, 4, 20, pal.dark, 3, 14);
  pc.polygon([[2, 18], [6, 18], [4, 22]], pal.horn);

  // Gövde & parlak karın pulları
  pc.ellipse(15, 19, 5.5, 5, pal.body);
  pc.ellipse(17, 20, 3.2, 3.2, pal.belly);
  pc.rect(16, 18, 2, 1, pal.bellyHi);
  pc.rect(16, 20, 2, 1, pal.bellyHi);
  pc.rect(16, 22, 2, 1, pal.bellyHi);

  // Uzun boyun & heybetli ejderha kafası (sağa, hedefe doğru bakar!)
  pc.ellipse(19, 13, 4, 3.5, pal.main);
  pc.ellipse(22, 10, 5.5, 4.5, pal.main);
  pc.ellipse(22, 9, 3.5, 2.2, pal.hi);
  // Çene & ağız (ateş çıkışı)
  pc.rect(25, 9, 5, 3, pal.main);
  pc.rect(25, 12, 4, 2, pal.dark);
  pc.set(29, 10, pal.glow); // Burun dumanı/ateşi

  // Boynuzlar (Dragon of Legend ekstra altın taç boynuzlu)
  pc.line(19, 7, 15, 2, pal.hornHi, 2);
  pc.line(22, 6, 19, 2, pal.horn, 1);
  if (isLegend) {
    pc.line(24, 6, 24, 1, '#fef08a', 2);
    pc.set(24, 1, '#ffffff');
    // Sırt alev sırt dikenleri
    pc.polygon([[14, 12], [11, 8], [16, 11]], '#facc15');
    pc.polygon([[12, 16], [8, 13], [14, 15]], '#f97316');
  }

  // Parlayan ejderha gözü
  pc.rect(22, 8, 3, 3, pal.eye);
  pc.rect(23, 9, 1, 2, '#111827');
  pc.set(22, 8, '#ffffff');

  // Ön kanat (parlak 4-tonlu)
  pc.polygon([[15, 16], [6, 6], [8, 15], [15, 19]], pal.hi);
  pc.curve(15, 16, 10, 10, 6, 6, pal.bone, 1, 10);
  pc.line(10, 11, 8, 15, pal.wingAccent, 1);

  // Pençeler (el kavrama bölgesi: x=14..18, y=23..26)
  pc.rect(13, 23, 3, 4, pal.dark);
  pc.rect(17, 23, 3, 4, pal.dark);
  pc.set(14, 26, pal.horn);
  pc.set(18, 26, pal.horn);

  pc.applyOutline(pal.outline);
  return pc.toCanvas(1);
}

function buildHandItem32(id) {
  const pc = new PixelCanvas(32, 32);

  if (id === ITEM_ID.RAYMAN_FIST) {
    pc.ellipse(16, 16, 7.5, 6.5, '#0284c7');
    pc.ellipse(16, 15, 6, 5, '#38bdf8');
    pc.rect(12, 12, 8, 3, '#e0f2fe');
    pc.rect(13, 11, 2, 5, '#0284c7');
    pc.rect(17, 11, 2, 5, '#0284c7');
    pc.rect(11, 19, 10, 2, '#facc15'); // Altın bileklik
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.ZEUS_LIGHTNING) {
    // Altın zikzaklı Zeus şimşek asası
    pc.polygon([[18, 2], [24, 2], [17, 13], [23, 13], [11, 29], [14, 17], [9, 17]], '#facc15');
    pc.line(20, 3, 15, 14, '#fef9c3', 2);
    pc.line(19, 14, 12, 26, '#ffffff', 1);
    // Etrafında mavi elektrik kıvılcımları
    pc.set(9, 11, '#38bdf8');
    pc.set(24, 9, '#38bdf8');
    pc.set(22, 21, '#38bdf8');
    pc.applyOutline('#713f12');
  } else if (id === ITEM_ID.FLAME_SCYTHE) {
    // Uzun kavisli siyah sap + parlak alevli tırpan bıçağı
    pc.line(7, 27, 21, 9, '#451a03', 3);
    pc.line(8, 26, 21, 9, '#78350f', 1);
    pc.curve(20, 8, 12, 3, 4, 11, '#dc2626', 4, 20);
    pc.curve(20, 8, 13, 4, 6, 10, '#f97316', 2, 18);
    pc.curve(19, 7, 13, 5, 8, 9, '#fde047', 1, 16);
    pc.set(16, 6, '#ffffff');
    pc.applyOutline('#2b0909');
  } else if (id === ITEM_ID.DRAGON_HAND) {
    // Kızıl ejderha pençesi
    pc.ellipse(14, 18, 6, 5, '#991b1b');
    pc.ellipse(15, 17, 4.5, 3.5, '#dc2626');
    // 3 keskin altın/alev pençe tırnağı
    pc.polygon([[18, 14], [27, 9], [20, 17]], '#f97316');
    pc.polygon([[19, 17], [28, 16], [20, 20]], '#fde047');
    pc.polygon([[18, 20], [26, 23], [18, 23]], '#ef4444');
    pc.set(15, 16, '#fde047');
    pc.applyOutline('#2b0909');
  } else if (id === ITEM_ID.PICKAXE) {
    pc.line(6, 26, 22, 10, '#78350f', 3);
    pc.line(7, 25, 22, 10, '#b57b42', 1);
    pc.curve(11, 5, 22, 6, 26, 19, '#64748b', 4, 20);
    pc.curve(12, 5, 22, 7, 25, 17, '#cbd5e1', 2, 18);
    pc.line(15, 6, 21, 8, '#ffffff', 1);
    pc.applyOutline('#0f172a');
  } else if (id === ITEM_ID.KATANA) {
    // Kabza + altın tsuba + keskin kavisli çelik bıçak
    pc.line(6, 26, 11, 21, '#1e1b4b', 3);
    pc.line(9, 19, 13, 23, '#facc15', 2);
    pc.curve(12, 20, 20, 12, 27, 4, '#cbd5e1', 3, 20);
    pc.curve(13, 19, 20, 11, 27, 4, '#ffffff', 1, 18);
    pc.applyOutline('#0f172a');
  } else if (id === ITEM_ID.CADUCEUS) {
    // Altın kanatlı doktor asası + 2 yılan kıvrımı
    pc.line(16, 5, 16, 28, '#eab308', 2);
    pc.ellipse(16, 5, 2.5, 2.5, '#fef08a');
    // İki küçük beyaz kanat
    pc.polygon([[14, 8], [5, 5], [7, 11], [14, 11]], '#f8fafc');
    pc.polygon([[18, 8], [27, 5], [25, 11], [18, 11]], '#f8fafc');
    // Yılan kıvrımları
    pc.curve(12, 12, 21, 16, 12, 22, '#22c55e', 2, 16);
    pc.curve(20, 12, 11, 16, 20, 22, '#14b8a6', 2, 16);
    pc.applyOutline('#451a03');
  } else if (id === ITEM_ID.BAN_WAND) {
    pc.line(5, 27, 21, 11, '#581c87', 3);
    pc.line(6, 26, 20, 12, '#c084fc', 1);
    pc.ellipse(23, 9, 5, 5, '#dc2626');
    pc.ellipse(23, 9, 3.2, 3.2, '#fde047');
    pc.rect(22, 8, 2, 2, '#ffffff');
    pc.applyOutline('#1e1b4b');
  } else if (id === ITEM_ID.RED_DRAGON) {
    return buildHandDragon32({
      outline: '#1a0505', bone: '#450a0a', wingDark: '#7f1d1d', wingAccent: '#f97316',
      dark: '#991b1b', body: '#b91c1c', main: '#dc2626', hi: '#ef4444',
      belly: '#f59e0b', bellyHi: '#fef08a', horn: '#facc15', hornHi: '#fef08a', eye: '#fef08a', glow: '#f97316',
    });
  } else if (id === ITEM_ID.EMERALD_DRAGON) {
    return buildHandDragon32({
      outline: '#052e16', bone: '#14532d', wingDark: '#047857', wingAccent: '#86efac',
      dark: '#065f46', body: '#059669', main: '#10b981', hi: '#34d399',
      belly: '#a7f3d0', bellyHi: '#ffffff', horn: '#fde047', hornHi: '#fef9c3', eye: '#fef08a', glow: '#4ade80',
    });
  } else if (id === ITEM_ID.FROST_DRAGON) {
    return buildHandDragon32({
      outline: '#082f49', bone: '#075985', wingDark: '#0369a1', wingAccent: '#e0f2fe',
      dark: '#0284c7', body: '#0ea5e9', main: '#38bdf8', hi: '#7dd3fc',
      belly: '#e0f2fe', bellyHi: '#ffffff', horn: '#ffffff', hornHi: '#bae6fd', eye: '#fef08a', glow: '#e0f2fe',
    });
  } else if (id === ITEM_ID.GOLDEN_DRAGON) {
    return buildHandDragon32({
      outline: '#451a03', bone: '#713f12', wingDark: '#a16207', wingAccent: '#ffffff',
      dark: '#b45309', body: '#ca8a04', main: '#eab308', hi: '#facc15',
      belly: '#fef08a', bellyHi: '#ffffff', horn: '#38bdf8', hornHi: '#e0f2fe', eye: '#38bdf8', glow: '#fef08a',
    });
  } else if (id === ITEM_ID.SHADOW_DRAGON) {
    return buildHandDragon32({
      outline: '#090212', bone: '#2e1065', wingDark: '#3b0764', wingAccent: '#e879f9',
      dark: '#4c1d95', body: '#581c87', main: '#7c3aed', hi: '#a855f7',
      belly: '#c084fc', bellyHi: '#f3e8ff', horn: '#f43f5e', hornHi: '#fda4af', eye: '#f43f5e', glow: '#e879f9',
    });
  } else if (id === ITEM_ID.HAND_GOLDEN_PICKAXE) {
    pc.line(6, 26, 22, 10, '#78350f', 3);
    pc.line(7, 25, 22, 10, '#b57b42', 1);
    pc.curve(11, 5, 22, 6, 26, 19, '#ca8a04', 4, 20);
    pc.curve(12, 5, 22, 7, 25, 17, '#facc15', 2, 18);
    pc.line(15, 6, 22, 8, '#fef9c3', 1);
    pc.set(19, 7, '#ffffff');
    pc.applyOutline('#451a03');
  } else if (id === ITEM_ID.HAND_DIAMOND_PICKAXE) {
    pc.line(6, 26, 22, 10, '#1e293b', 3);
    pc.line(7, 25, 22, 10, '#64748b', 1);
    pc.curve(9, 6, 21, 5, 27, 19, '#0284c7', 5, 20);
    pc.curve(11, 6, 21, 7, 26, 17, '#22d3ee', 3, 18);
    pc.curve(14, 7, 21, 8, 24, 15, '#e0f2fe', 1, 14);
    pc.set(20, 7, '#ffffff');
    pc.set(12, 5, '#fde047');
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.HAND_FROST_SCYTHE) {
    pc.line(7, 27, 21, 9, '#0369a1', 3);
    pc.line(8, 26, 21, 9, '#38bdf8', 1);
    pc.curve(20, 8, 12, 3, 4, 11, '#0284c7', 4, 20);
    pc.curve(20, 8, 13, 4, 6, 10, '#7dd3fc', 2, 18);
    pc.curve(19, 7, 13, 5, 8, 9, '#ffffff', 1, 16);
    pc.set(11, 6, '#ffffff');
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.HAND_SHADOW_KATANA) {
    pc.line(6, 26, 11, 21, '#18181b', 3);
    pc.line(9, 19, 13, 23, '#a855f7', 2);
    pc.curve(12, 20, 20, 12, 27, 4, '#2e1065', 3, 20);
    pc.curve(13, 19, 20, 11, 27, 4, '#c084fc', 1, 18);
    pc.set(25, 6, '#ffffff');
    pc.applyOutline('#090212');
  } else if (id === ITEM_ID.HAND_ICE_BLADE) {
    pc.line(6, 26, 11, 21, '#1e3a8a', 3);
    pc.line(8, 18, 14, 24, '#38bdf8', 2);
    pc.polygon([[12, 19], [26, 4], [28, 6], [14, 21]], '#0ea5e9');
    pc.line(13, 19, 27, 5, '#e0f2fe', 2);
    pc.set(25, 6, '#ffffff');
    pc.set(19, 12, '#ffffff');
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.HAND_SPACE_SABER_CYAN || id === ITEM_ID.HAND_SPACE_SABER_PURPLE) {
    const isCyan = id === ITEM_ID.HAND_SPACE_SABER_CYAN;
    const outer = isCyan ? '#06b6d4' : '#7c3aed';
    const mid = isCyan ? '#67e8f9' : '#c084fc';
    pc.line(5, 27, 11, 21, '#475569', 3);
    pc.line(6, 26, 10, 22, '#cbd5e1', 1);
    pc.set(9, 23, isCyan ? '#22d3ee' : '#e879f9');
    pc.line(12, 20, 27, 5, outer, 4);
    pc.line(12, 20, 27, 5, mid, 2);
    pc.line(13, 19, 26, 6, '#ffffff', 1);
    pc.applyOutline('#020617');
  } else if (id === ITEM_ID.HAND_VOID_STAFF) {
    pc.line(6, 27, 20, 13, '#2e1065', 3);
    pc.line(7, 26, 20, 13, '#7c3aed', 1);
    pc.curve(18, 12, 21, 5, 27, 8, '#18181b', 2, 12);
    pc.ellipse(23, 9, 4.5, 4.5, '#7c3aed');
    pc.ellipse(23, 9, 3, 3, '#c084fc');
    pc.rect(22, 8, 2, 2, '#ffffff');
    pc.set(17, 7, '#e879f9');
    pc.set(28, 12, '#22d3ee');
    pc.applyOutline('#090212');
  } else if (id === ITEM_ID.HAND_PLASMA_HAMMER) {
    pc.line(6, 27, 19, 14, '#334155', 3);
    pc.line(7, 26, 19, 14, '#94a3b8', 1);
    pc.polygon([[13, 7], [21, 3], [29, 11], [21, 19], [13, 11]], '#1e293b');
    pc.polygon([[15, 8], [21, 5], [27, 11], [21, 17]], '#0284c7');
    pc.line(16, 10, 22, 16, '#22d3ee', 2);
    pc.set(20, 9, '#ffffff');
    pc.set(23, 12, '#e0f2fe');
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.HAND_FROST_HAMMER) {
    pc.line(6, 27, 19, 14, '#475569', 3);
    pc.line(7, 26, 19, 14, '#cbd5e1', 1);
    pc.polygon([[12, 7], [21, 2], [29, 11], [21, 20], [12, 12]], '#0284c7');
    pc.polygon([[14, 8], [21, 4], [27, 11], [21, 17]], '#7dd3fc');
    pc.line(16, 7, 24, 15, '#e0f2fe', 2);
    pc.set(19, 6, '#ffffff');
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.HAND_CHAINSAW) {
    pc.rect(5, 16, 10, 9, '#eab308');
    pc.rect(6, 17, 8, 3, '#fef08a');
    pc.rect(6, 21, 4, 3, '#18181b');
    pc.line(5, 16, 8, 12, '#18181b', 2);
    pc.rect(14, 17, 14, 6, '#64748b');
    pc.rect(15, 18, 12, 4, '#cbd5e1');
    for (let tx = 15; tx <= 27; tx += 3) {
      pc.set(tx, 16, '#18181b');
      pc.set(tx, 23, '#18181b');
    }
    pc.applyOutline('#09090b');
  } else if (id === ITEM_ID.HAND_EXCALIBUR) {
    pc.line(5, 27, 10, 22, '#1d4ed8', 3);
    pc.set(5, 27, '#facc15');
    pc.line(7, 18, 14, 25, '#eab308', 3);
    pc.set(10, 21, '#38bdf8');
    pc.polygon([[12, 18], [26, 3], [29, 6], [14, 20]], '#e2e8f0');
    pc.line(13, 19, 27, 5, '#ffffff', 2);
    pc.line(14, 20, 25, 9, '#fef08a', 1);
    pc.applyOutline('#451a03');
  } else if (id === ITEM_ID.HAND_PHANTOM_BLASTER) {
    pc.rect(5, 17, 6, 8, '#334155');
    pc.rect(8, 13, 15, 8, '#475569');
    pc.rect(10, 14, 11, 3, '#94a3b8');
    pc.rect(11, 17, 7, 3, '#22c55e');
    pc.set(13, 18, '#bbf7d0');
    pc.rect(23, 14, 6, 5, '#1e293b');
    pc.rect(26, 15, 3, 3, '#4ade80');
    pc.applyOutline('#052e16');
  } else if (id === ITEM_ID.HAND_GEIGER_COUNTER) {
    pc.rect(8, 11, 15, 14, '#eab308');
    pc.rect(9, 12, 13, 4, '#fef08a');
    pc.rect(10, 13, 11, 5, '#0f172a');
    pc.rect(11, 14, 4, 3, '#22c55e');
    pc.rect(16, 14, 4, 3, '#ef4444');
    pc.rect(11, 20, 9, 3, '#18181b');
    pc.line(23, 16, 28, 11, '#475569', 2);
    pc.set(28, 10, '#facc15');
    pc.applyOutline('#18181b');
  } else if (id === ITEM_ID.HAND_BAMBOO_ROD) {
    pc.line(6, 26, 24, 5, '#854d0e', 2);
    pc.line(7, 25, 24, 5, '#d99b52', 1);
    pc.line(24, 6, 26, 22, '#e2e8f0', 1);
    pc.rect(24, 21, 4, 4, '#ef4444');
    pc.rect(24, 23, 4, 2, '#ffffff');
    pc.applyOutline('#261408');
  } else if (id === ITEM_ID.HAND_GOLDEN_ROD) {
    pc.line(6, 26, 24, 5, '#a16207', 2);
    pc.line(7, 25, 24, 5, '#facc15', 1);
    pc.set(17, 13, '#ffffff');
    pc.line(24, 6, 26, 22, '#fef08a', 1);
    pc.rect(24, 21, 4, 4, '#38bdf8');
    pc.rect(24, 23, 4, 2, '#fef08a');
    pc.applyOutline('#451a03');
  } else if (id === ITEM_ID.HAND_UMBRELLA) {
    pc.line(16, 8, 16, 27, '#18181b', 2);
    pc.line(16, 27, 13, 27, '#c084fc', 1);
    pc.polygon([[4, 15], [10, 7], [16, 5], [22, 7], [28, 15]], '#4c1d95');
    pc.polygon([[7, 14], [12, 8], [16, 6], [20, 8], [25, 14]], '#7c3aed');
    pc.line(5, 15, 27, 15, '#c084fc', 1);
    pc.set(16, 4, '#e9d5ff');
    pc.applyOutline('#090314');
  } else if (id === ITEM_ID.DRAGON_OF_LEGEND) {
    return buildHandDragon32({
      outline: '#2b0909', bone: '#713f12', wingDark: '#991b1b', wingAccent: '#fef08a',
      dark: '#b91c1c', body: '#dc2626', main: '#ef4444', hi: '#f97316',
      belly: '#facc15', bellyHi: '#ffffff', horn: '#fde047', hornHi: '#ffffff', eye: '#38bdf8', glow: '#ffffff',
    }, true);
  }

  return pc.toCanvas(1);
}

// ==================== 8. BACAKLAR, PANTOLON & AYAKKABILAR (32×12 — 4 yürüme + idle + jump + fall) ====================
function buildLegSet32(pantsId, shoesId) {
  let pMain = '#334155';
  let pDark = '#1e293b';
  let pAccent = null;
  let pStripe = null;
  if (pantsId === ITEM_ID.BLUE_JEANS) {
    pMain = '#2563eb';
    pDark = '#1e3a8a';
    pAccent = '#60a5fa';
  } else if (pantsId === ITEM_ID.CARGO_PANTS) {
    pMain = '#27272a';
    pDark = '#18181b';
    pAccent = '#52525b';
  } else if (pantsId === ITEM_ID.PANTS_TUXEDO) {
    pMain = '#18181b';
    pDark = '#09090b';
    pAccent = '#3f3f46';
  } else if (pantsId === ITEM_ID.PANTS_NINJA) {
    pMain = '#1e1b4b';
    pDark = '#0f0e2e';
    pAccent = '#7c3aed';
  } else if (pantsId === ITEM_ID.PANTS_CYBER) {
    pMain = '#0f172a';
    pDark = '#020617';
    pAccent = '#22d3ee';
    pStripe = '#a855f7';
  } else if (pantsId === ITEM_ID.PANTS_KNIGHT_GREAVES) {
    pMain = '#cbd5e1';
    pDark = '#64748b';
    pAccent = '#facc15';
  }

  const SHOE_PALETTES = {
    [ITEM_ID.AIR_ROBINSONS]:        { main: '#dc2626', hi: '#ffffff', sole: '#ffffff', wing: '#fde047' },
    [ITEM_ID.SPEED_BOOTS]:          { main: '#eab308', hi: '#fef08a', sole: '#18181b', wing: '#fde047' },
    [ITEM_ID.FIERY_BOOTS]:          { main: '#18181b', hi: '#f97316', sole: '#dc2626', wing: '#fde047' },
    [ITEM_ID.SHOES_ICE_SKATES]:     { main: '#38bdf8', hi: '#e0f2fe', sole: '#cbd5e1', wing: '#ffffff' },
    [ITEM_ID.SHOES_SPRING_BOOTS]:   { main: '#dc2626', hi: '#f87171', sole: '#94a3b8', wing: '#cbd5e1' },
    [ITEM_ID.SHOES_CYBER_BOOTS]:    { main: '#18181b', hi: '#22d3ee', sole: '#7c3aed', wing: '#22d3ee' },
    [ITEM_ID.SHOES_NINJA_TABI]:     { main: '#18181b', hi: '#3f3f46', sole: '#09090b', wing: '#7c3aed' },
    [ITEM_ID.SHOES_KNIGHT_SABATONS]:{ main: '#94a3b8', hi: '#e2e8f0', sole: '#475569', wing: '#facc15' },
    [ITEM_ID.SHOES_PIRATE_BOOTS]:   { main: '#78350f', hi: '#b45309', sole: '#451a03', wing: '#facc15' },
    [ITEM_ID.SHOES_GOLDEN_GREAVES]: { main: '#eab308', hi: '#fef9c3', sole: '#a16207', wing: '#ffffff' },
    [ITEM_ID.SHOES_SNEAKERS]:       { main: '#2e1065', hi: '#a855f7', sole: '#f8fafc', wing: '#c084fc' },
    [ITEM_ID.SHOES_BUNNY_SLIPPERS]: { main: '#f8fafc', hi: '#ffffff', sole: '#f9a8d4', wing: '#f472b6' },
    [ITEM_ID.SHOES_CLOUD_WALKERS]:  { main: '#e0f2fe', hi: '#ffffff', sole: '#7dd3fc', wing: '#ffffff' },
    [ITEM_ID.SHOES_SHADOW_STEPS]:   { main: '#18181b', hi: '#7c3aed', sole: '#3b0764', wing: '#c084fc' },
    [ITEM_ID.SHOES_ROCKET_BOOTS]:   { main: '#475569', hi: '#ef4444', sole: '#f97316', wing: '#fde047' },
  };
  const sp = SHOE_PALETTES[shoesId];
  const sMain = sp ? sp.main : '#5c3615';
  const sHi = sp ? sp.hi : '#8c5523';
  const sSole = sp ? sp.sole : '#2d1c12';
  const sWing = sp ? sp.wing : null;

  const drawFrame = (lx, ly, rx, ry) => {
    const pc = new PixelCanvas(32, 14);
    const drawLeg = (x, y) => {
      pc.rect(x, y, 5, 4, pMain);
      pc.rect(x, y + 3, 5, 1, pDark);
      if (pAccent) {
        pc.set(x + 1, y + 1, pAccent);
        pc.set(x + 2, y + 2, pAccent);
      }
      if (pStripe) {
        pc.rect(x, y, 1, 3, pStripe);
      }
      pc.rect(x, y + 4, 6, 3, sMain);
      pc.rect(x + 1, y + 4, 3, 1, sHi);
      pc.rect(x, y + 6, 6, 1, sSole);
      if (sWing) {
        pc.set(x - 1, y + 4, sWing);
        pc.set(x, y + 5, sWing);
      }
    };
    pc.rect(10, 1, 12, 2, pDark);
    drawLeg(lx, ly);
    drawLeg(rx, ry);
    pc.applyOutline('#0f172a');
    return pc.toCanvas(1);
  };

  return {
    idle: drawFrame(10, 3, 16, 3),
    walk: [
      drawFrame(8, 3, 18, 3),
      drawFrame(10, 2, 16, 4),
      drawFrame(17, 3, 9, 3),
      drawFrame(15, 2, 11, 4),
    ],
    jump: drawFrame(8, 2, 18, 1),
    fall: drawFrame(9, 3, 17, 2),
  };
}

function buildFistCanvas(tone, isRayman = false) {
  const pc = new PixelCanvas(12, 12);
  if (isRayman) {
    pc.ellipse(6, 6, 4, 3.5, '#0284c7');
    pc.ellipse(6, 5.5, 3, 2.5, '#38bdf8');
    pc.rect(4, 4, 4, 2, '#e0f2fe');
    pc.applyOutline('#082f49');
  } else {
    pc.ellipse(6, 6, 3.5, 3, tone.base);
    pc.rect(4, 4, 3, 2, tone.light);
    pc.set(5, 7, shadeHex(tone.base, 0.82));
    pc.applyOutline(tone.outline);
  }
  return pc.toCanvas(1);
}


// Her el eşyasının 32×32 sprite içindeki gerçek sap/tutma noktası (grip pivot) ve vuruş stili.
// Renderer silahı el merkezinde bu piksel etrafında döndürdüğü için sap elden ASLA kopmaz.
export const WEAPON_GRIPS = {
  [ITEM_ID.PICKAXE]: { gripX: 8, gripY: 24, scale: 0.78, restAngle: -0.22, style: 'heavy_axe' },
  [ITEM_ID.FLAME_SCYTHE]: { gripX: 9, gripY: 25, scale: 0.86, restAngle: -0.28, style: 'slash' },
  [ITEM_ID.KATANA]: { gripX: 8, gripY: 24, scale: 0.84, restAngle: -0.20, style: 'slash' },
  [ITEM_ID.ZEUS_LIGHTNING]: { gripX: 13, gripY: 21, scale: 0.80, restAngle: -0.10, style: 'energy_cast' },
  [ITEM_ID.DRAGON_HAND]: { gripX: 13, gripY: 18, scale: 0.76, restAngle: 0.0, style: 'energy_punch' },
  [ITEM_ID.CADUCEUS]: { gripX: 16, gripY: 24, scale: 0.80, restAngle: -0.10, style: 'energy_cast' },
  [ITEM_ID.BAN_WAND]: { gripX: 8, gripY: 24, scale: 0.78, restAngle: -0.15, style: 'energy_cast' },
  [ITEM_ID.RAYMAN_FIST]: { gripX: 16, gripY: 16, scale: 1.0, restAngle: 0.0, style: 'energy_punch' },
  [ITEM_ID.RED_DRAGON]: { gripX: 15, gripY: 23, scale: 0.92, restAngle: 0.0, style: 'energy_cast' },
  [ITEM_ID.EMERALD_DRAGON]: { gripX: 15, gripY: 23, scale: 0.92, restAngle: 0.0, style: 'energy_cast' },
  [ITEM_ID.FROST_DRAGON]: { gripX: 15, gripY: 23, scale: 0.92, restAngle: 0.0, style: 'energy_cast' },
  [ITEM_ID.GOLDEN_DRAGON]: { gripX: 15, gripY: 23, scale: 0.94, restAngle: 0.0, style: 'energy_cast' },
  [ITEM_ID.SHADOW_DRAGON]: { gripX: 15, gripY: 23, scale: 0.94, restAngle: 0.0, style: 'energy_cast' },
  [ITEM_ID.DRAGON_OF_LEGEND]: { gripX: 15, gripY: 23, scale: 1.04, restAngle: 0.0, style: 'energy_cast' },
  [ITEM_ID.HAND_GOLDEN_PICKAXE]: { gripX: 8, gripY: 24, scale: 0.80, restAngle: -0.22, style: 'heavy_axe' },
  [ITEM_ID.HAND_DIAMOND_PICKAXE]: { gripX: 8, gripY: 24, scale: 0.84, restAngle: -0.24, style: 'heavy_axe' },
  [ITEM_ID.HAND_FROST_SCYTHE]: { gripX: 9, gripY: 25, scale: 0.86, restAngle: -0.28, style: 'slash' },
  [ITEM_ID.HAND_SHADOW_KATANA]: { gripX: 8, gripY: 24, scale: 0.86, restAngle: -0.20, style: 'slash' },
  [ITEM_ID.HAND_ICE_BLADE]: { gripX: 8, gripY: 24, scale: 0.84, restAngle: -0.20, style: 'slash' },
  [ITEM_ID.HAND_SPACE_SABER_CYAN]: { gripX: 8, gripY: 24, scale: 0.86, restAngle: -0.18, style: 'slash' },
  [ITEM_ID.HAND_SPACE_SABER_PURPLE]: { gripX: 8, gripY: 24, scale: 0.86, restAngle: -0.18, style: 'slash' },
  [ITEM_ID.HAND_VOID_STAFF]: { gripX: 9, gripY: 24, scale: 0.88, restAngle: -0.12, style: 'energy_cast' },
  [ITEM_ID.HAND_PLASMA_HAMMER]: { gripX: 8, gripY: 25, scale: 0.88, restAngle: -0.28, style: 'heavy_axe' },
  [ITEM_ID.HAND_FROST_HAMMER]: { gripX: 8, gripY: 25, scale: 0.88, restAngle: -0.28, style: 'heavy_axe' },
  [ITEM_ID.HAND_CHAINSAW]: { gripX: 8, gripY: 20, scale: 0.84, restAngle: 0.0, style: 'energy_punch' },
  [ITEM_ID.HAND_EXCALIBUR]: { gripX: 8, gripY: 24, scale: 0.90, restAngle: -0.22, style: 'slash' },
  [ITEM_ID.HAND_PHANTOM_BLASTER]: { gripX: 8, gripY: 20, scale: 0.82, restAngle: 0.0, style: 'energy_cast' },
  [ITEM_ID.HAND_GEIGER_COUNTER]: { gripX: 12, gripY: 21, scale: 0.72, restAngle: 0.0, style: 'energy_cast' },
  [ITEM_ID.HAND_BAMBOO_ROD]: { gripX: 8, gripY: 24, scale: 0.86, restAngle: -0.10, style: 'energy_cast' },
  [ITEM_ID.HAND_GOLDEN_ROD]: { gripX: 8, gripY: 24, scale: 0.88, restAngle: -0.10, style: 'energy_cast' },
  [ITEM_ID.HAND_UMBRELLA]: { gripX: 16, gripY: 24, scale: 0.92, restAngle: -0.05, style: 'energy_cast' },
};

export function getWeaponGrip(itemId) {
  return WEAPON_GRIPS[itemId] || null;
}

export class CharacterSprites {
  constructor() {
    this.heads = [];
    this.fists = [];
    this.raymanFist = null;
    this.eyes = {};
    this.hairs = {};      // itemId|'default' -> Canvas veya [Canvas, Canvas] (animasyonlu)
    this.torsos = {};     // itemId|'default' -> Canvas
    this.legSets = {};
    this.wings = {};      // itemId -> [Canvas...] (48×48)
    this.pets = {};       // itemId -> [Canvas, Canvas] (32×32)
    this.rings = {};      // itemId -> Canvas (32×32)
    this.relics = {};     // itemId -> [Canvas, Canvas] (48×48)
    this.hats = {};       // itemId -> Canvas (32×32)
    this.faces = {};      // itemId -> Canvas (32×32)
    this.handItems = {};  // itemId -> Canvas (32×32)
    this.iconCache = new Map();
  }

  build() {
    // 1. 6 Ten Rengi Chibi Kafa & Yumruklar
    for (const tone of SKIN_TONES) {
      this.heads.push(buildChibiHead(tone));
      this.fists.push(buildFistCanvas(tone, false));
    }
    this.raymanFist = buildFistCanvas(SKIN_TONES[0], true);

    // 2. 8 Yüz İfadesi
    for (const expr of ['normal', 'blink', 'focus', 'mad', 'love', 'cry', 'laugh', 'sleep']) {
      this.eyes[expr] = buildEyesExpression(expr);
    }

    // 3. 12 Detaylı 32×32 Saç Modeli
    this.hairs.default = buildHair32('classic');
    this.hairs[ITEM_ID.CLASSIC_GT_HAIR] = buildHair32('classic');
    this.hairs[ITEM_ID.SPIKY_HAIR] = buildHair32('spiky_gold');
    this.hairs[ITEM_ID.SPIKY_HAIR_WHITE] = buildHair32('spiky_white');
    this.hairs[ITEM_ID.SPIKY_HAIR_PURPLE] = buildHair32('spiky_purple');
    this.hairs[ITEM_ID.PUNK_HAIR] = buildHair32('punk');
    this.hairs[ITEM_ID.MESSY_GAMER_HAIR] = buildHair32('messy_gamer');
    this.hairs[ITEM_ID.LONG_WAVY_HAIR] = buildHair32('long_wavy');
    this.hairs[ITEM_ID.HIGH_PONYTAIL] = [buildHair32('high_ponytail', 0), buildHair32('high_ponytail', 1)];
    this.hairs[ITEM_ID.CURTAIN_HAIR] = buildHair32('curtain');
    this.hairs[ITEM_ID.TWIN_TAILS] = [buildHair32('twin_tails', 0), buildHair32('twin_tails', 1)];
    this.hairs[ITEM_ID.CYBER_NEON_HAIR] = buildHair32('cyber_neon');
    this.hairs[ITEM_ID.FLAME_HAIR] = [buildHair32('flame', 0), buildHair32('flame', 1)];
    this.hairs[ITEM_ID.SAMURAI_TOPKNOT] = buildHair32('samurai_topknot');
    this.hairs[ITEM_ID.HAIR_ANIME_BLACK] = buildHair32('spiky_black');
    this.hairs[ITEM_ID.HAIR_ANIME_CRIMSON] = buildHair32('spiky_crimson');
    this.hairs[ITEM_ID.HAIR_FROST_CRYSTAL] = buildHair32('frost_crystal');
    this.hairs[ITEM_ID.HAIR_WOLF_CUT] = buildHair32('wolf_cut');
    this.hairs[ITEM_ID.HAIR_MOHAWK] = buildHair32('mohawk_neon');
    this.hairs[ITEM_ID.HAIR_GALAXY] = [buildHair32('galaxy', 0), buildHair32('galaxy', 1)];
    this.hairs[ITEM_ID.HAIR_VAMPIRE] = buildHair32('vampire');
    this.hairs[ITEM_ID.HAIR_PASTEL_PINK] = buildHair32('pastel_pink');
    this.hairs[ITEM_ID.HAIR_DRAGON_MANE] = [buildHair32('dragon_mane', 0), buildHair32('dragon_mane', 1)];

    // 4. 18 Detaylı 32×32 Şapka / Taç / Halo (bazıları 2 kare parıltılı/alevli)
    const animatedHats = new Set([
      ITEM_ID.GOLDEN_CROWN, ITEM_ID.HAT_DIAMOND_CROWN,
      ITEM_ID.GOLDEN_HALO, ITEM_ID.HAT_DARK_HALO, ITEM_ID.HAT_MECHA_HALO,
    ]);
    for (const id of [
      ITEM_ID.GOLDEN_CROWN, ITEM_ID.HAT_DIAMOND_CROWN, ITEM_ID.GOLDEN_HALO,
      ITEM_ID.HAT_DARK_HALO, ITEM_ID.HAT_MECHA_HALO, ITEM_ID.WIZARD_HAT,
      ITEM_ID.HAT_WITCH, ITEM_ID.PIRATE_HAT, ITEM_ID.SAMURAI_KABUTO,
      ITEM_ID.HAT_VIKING, ITEM_ID.HAT_KNIGHT, ITEM_ID.HAT_ASTRONAUT,
      ITEM_ID.TOP_HAT, ITEM_ID.HAT_COWBOY, ITEM_ID.CAT_EARS,
      ITEM_ID.GAMING_HEADPHONES, ITEM_ID.HAT_DEVIL_HORNS, ITEM_ID.HAT_PHANTOM_HOOD,
    ]) {
      this.hats[id] = animatedHats.has(id) ? [buildHat32(id, 0), buildHat32(id, 1)] : buildHat32(id, 0);
    }

    // 5. 18 Detaylı 32×32 Yüz / Göz Aksesuarı
    const animatedFaces = new Set([
      ITEM_ID.CYBER_VISOR, ITEM_ID.FACE_GLOW_PURPLE, ITEM_ID.FACE_GLOW_CYAN, ITEM_ID.FACE_GLOW_GOLD,
    ]);
    for (const id of [
      ITEM_ID.COOL_SHADES, ITEM_ID.FOCUSED_EYES, ITEM_ID.FACE_GLOW_PURPLE,
      ITEM_ID.FACE_GLOW_CYAN, ITEM_ID.FACE_GLOW_GOLD, ITEM_ID.CYBER_VISOR,
      ITEM_ID.SURGICAL_MASK, ITEM_ID.FACE_KITSUNE_MASK, ITEM_ID.FACE_NEON_ONI,
      ITEM_ID.FACE_PLAGUE_MASK, ITEM_ID.FACE_GAS_MASK, ITEM_ID.NINJA_MASK,
      ITEM_ID.NINJA_BANDANA, ITEM_ID.FACE_EYEPATCH, ITEM_ID.ANIME_BLUSH_EYES,
      ITEM_ID.GOLDEN_MONOCLE, ITEM_ID.FACE_WIZARD_BEARD, ITEM_ID.FACE_3D_GLASSES,
    ]) {
      this.faces[id] = animatedFaces.has(id) ? [buildFace32(id, 0), buildFace32(id, 1)] : buildFace32(id, 0);
    }

    // 6. 11 Detaylı 32×32 Gövde / Gömlek / Zırh
    this.torsos.default = buildShirt32(0);
    for (const id of [
      ITEM_ID.MIDNIGHT_PURPLE_HOODIE, ITEM_ID.RED_HOODIE, ITEM_ID.BLACK_TUXEDO,
      ITEM_ID.SHIRT_WHITE_TUXEDO, ITEM_ID.NINJA_GARB, ITEM_ID.SHIRT_SAMURAI_ARMOR,
      ITEM_ID.SHIRT_KNIGHT_PLATE, ITEM_ID.DOCTOR_SCRUBS, ITEM_ID.CYBERPUNK_ARMOR,
      ITEM_ID.SHIRT_ROYAL_ROBE, ITEM_ID.SHIRT_FLAME_ARMOR,
    ]) {
      this.torsos[id] =
        id === ITEM_ID.SHIRT_FLAME_ARMOR
          ? [buildShirt32(id, 0), buildShirt32(id, 1)]
          : buildShirt32(id, 0);
    }

    // 7. 8 Özel Yetenekli El Eşyası
    for (const id of [
      ITEM_ID.RAYMAN_FIST, ITEM_ID.ZEUS_LIGHTNING, ITEM_ID.FLAME_SCYTHE,
      ITEM_ID.DRAGON_HAND, ITEM_ID.PICKAXE, ITEM_ID.KATANA,
      ITEM_ID.CADUCEUS, ITEM_ID.BAN_WAND,
      ITEM_ID.RED_DRAGON, ITEM_ID.EMERALD_DRAGON, ITEM_ID.FROST_DRAGON,
      ITEM_ID.GOLDEN_DRAGON, ITEM_ID.SHADOW_DRAGON, ITEM_ID.DRAGON_OF_LEGEND,
      ITEM_ID.HAND_GOLDEN_PICKAXE, ITEM_ID.HAND_DIAMOND_PICKAXE, ITEM_ID.HAND_FROST_SCYTHE,
      ITEM_ID.HAND_SHADOW_KATANA, ITEM_ID.HAND_ICE_BLADE, ITEM_ID.HAND_SPACE_SABER_CYAN,
      ITEM_ID.HAND_SPACE_SABER_PURPLE, ITEM_ID.HAND_VOID_STAFF, ITEM_ID.HAND_PLASMA_HAMMER,
      ITEM_ID.HAND_FROST_HAMMER, ITEM_ID.HAND_CHAINSAW, ITEM_ID.HAND_EXCALIBUR,
      ITEM_ID.HAND_PHANTOM_BLASTER, ITEM_ID.HAND_GEIGER_COUNTER, ITEM_ID.HAND_BAMBOO_ROD,
      ITEM_ID.HAND_GOLDEN_ROD, ITEM_ID.HAND_UMBRELLA,
    ]) {
      this.handItems[id] = buildHandItem32(id);
    }

    // 8. 10 Efsanevi 48×48 Kanat/Pelerin & 5 Animasyonlu 32×32 Pet
    const wp = buildAllWingsAndPets();
    this.wings = wp.wings;
    const rrp = buildAllRingsRelicsAndNewPets();
    this.rings = rrp.rings;
    this.relics = rrp.relics;
    this.pets = { ...wp.pets, ...rrp.newPets };
  }

  /**
   * Tüm kozmetik, kanat, saç, silah ve pet sprite'larının gerçek yüksek detaylı 32×32 piksel ikonlarını
   * SpriteAtlas.icons haritasına kaydeder (Envanter, Store, Mod Spawner, Profil ve Tooltip'te 1:1 görünür!).
   */
  registerCosmeticIcons(atlasIconsMap) {
    const reg = (id, src) => {
      const canvas = Array.isArray(src) ? src[0] : src;
      if (!canvas) return;
      atlasIconsMap.set(id, fitToIcon32(canvas));
    };

    for (const [k, v] of Object.entries(this.hairs)) {
      if (k !== 'default') reg(Number(k), v);
    }
    for (const [k, v] of Object.entries(this.hats)) reg(Number(k), v);
    for (const [k, v] of Object.entries(this.faces)) reg(Number(k), v);
    for (const [k, v] of Object.entries(this.torsos)) {
      if (k !== 'default') reg(Number(k), v);
    }
    for (const [k, v] of Object.entries(this.handItems)) reg(Number(k), v);
    for (const [k, v] of Object.entries(this.wings)) reg(Number(k), v);
    for (const [k, v] of Object.entries(this.pets)) reg(Number(k), v);
    for (const [k, v] of Object.entries(this.rings)) reg(Number(k), v);
    for (const [k, v] of Object.entries(this.relics)) reg(Number(k), v);

    // Pantolon ve Ayakkabı ikonları (32×32 detaylı)
    const pantsIcon = (main, dark, belt, buckle) => {
      const pc = new PixelCanvas(32, 32);
      pc.rect(8, 6, 16, 4, belt);
      pc.rect(14, 6, 4, 4, buckle);
      pc.rect(8, 10, 16, 7, main);
      pc.rect(8, 17, 7, 10, main);
      pc.rect(17, 17, 7, 10, main);
      pc.rect(8, 25, 7, 2, dark);
      pc.rect(17, 25, 7, 2, dark);
      pc.rect(9, 12, 3, 11, shadeHex(main, 1.2));
      pc.applyOutline('#0f172a');
      return pc.toCanvas(1);
    };
    const pantsIconDetailed = (main, dark, belt, buckle, stripe = null, knee = null) => {
      const pc = new PixelCanvas(32, 32);
      pc.rect(8, 6, 16, 4, belt);
      pc.rect(14, 6, 4, 4, buckle);
      pc.rect(8, 10, 16, 7, main);
      pc.rect(8, 17, 7, 10, main);
      pc.rect(17, 17, 7, 10, main);
      pc.rect(8, 25, 7, 2, dark);
      pc.rect(17, 25, 7, 2, dark);
      pc.rect(9, 12, 3, 11, shadeHex(main, 1.25));
      if (stripe) {
        pc.rect(8, 11, 2, 14, stripe);
        pc.rect(22, 11, 2, 14, stripe);
      }
      if (knee) {
        pc.rect(9, 19, 5, 3, knee);
        pc.rect(18, 19, 5, 3, knee);
      }
      pc.applyOutline('#0f172a');
      return pc.toCanvas(1);
    };
    atlasIconsMap.set(ITEM_ID.BLUE_JEANS, pantsIconDetailed('#2563eb', '#1e3a8a', '#451a03', '#facc15'));
    atlasIconsMap.set(ITEM_ID.CARGO_PANTS, pantsIconDetailed('#27272a', '#18181b', '#09090b', '#94a3b8', null, '#3f3f46'));
    atlasIconsMap.set(ITEM_ID.PANTS_TUXEDO, pantsIconDetailed('#18181b', '#09090b', '#09090b', '#facc15', '#27272a'));
    atlasIconsMap.set(ITEM_ID.PANTS_NINJA, pantsIconDetailed('#1e1b4b', '#0f0e2e', '#7c3aed', '#c084fc', null, '#7c3aed'));
    atlasIconsMap.set(ITEM_ID.PANTS_CYBER, pantsIconDetailed('#0f172a', '#020617', '#1e293b', '#22d3ee', '#22d3ee', '#a855f7'));
    atlasIconsMap.set(ITEM_ID.PANTS_KNIGHT_GREAVES, pantsIconDetailed('#cbd5e1', '#64748b', '#475569', '#facc15', null, '#facc15'));

    const bootIcon = (main, hi, sole, wing) => {
      const pc = new PixelCanvas(32, 32);
      for (const bx of [3, 17]) {
        pc.rect(bx + 1, 13, 9, 9, main);
        pc.rect(bx + 1, 18, 11, 5, main);
        pc.rect(bx + 2, 14, 4, 3, hi);
        pc.rect(bx + 1, 22, 11, 3, sole);
        pc.polygon([[bx + 1, 15], [bx - 2, 11], [bx - 1, 18]], wing);
      }
      pc.applyOutline('#0f172a');
      return pc.toCanvas(1);
    };
    atlasIconsMap.set(ITEM_ID.AIR_ROBINSONS, bootIcon('#dc2626', '#ffffff', '#ffffff', '#fde047'));
    atlasIconsMap.set(ITEM_ID.SPEED_BOOTS, bootIcon('#eab308', '#fef08a', '#18181b', '#fde047'));
    atlasIconsMap.set(ITEM_ID.FIERY_BOOTS, bootIcon('#18181b', '#f97316', '#dc2626', '#fde047'));
    atlasIconsMap.set(ITEM_ID.SHOES_ICE_SKATES, bootIcon('#38bdf8', '#e0f2fe', '#cbd5e1', '#ffffff'));
    atlasIconsMap.set(ITEM_ID.SHOES_SPRING_BOOTS, bootIcon('#dc2626', '#f87171', '#94a3b8', '#cbd5e1'));
    atlasIconsMap.set(ITEM_ID.SHOES_CYBER_BOOTS, bootIcon('#18181b', '#22d3ee', '#7c3aed', '#22d3ee'));
    atlasIconsMap.set(ITEM_ID.SHOES_NINJA_TABI, bootIcon('#18181b', '#3f3f46', '#09090b', '#7c3aed'));
    atlasIconsMap.set(ITEM_ID.SHOES_KNIGHT_SABATONS, bootIcon('#94a3b8', '#e2e8f0', '#475569', '#facc15'));
    atlasIconsMap.set(ITEM_ID.SHOES_PIRATE_BOOTS, bootIcon('#78350f', '#b45309', '#451a03', '#facc15'));
    atlasIconsMap.set(ITEM_ID.SHOES_GOLDEN_GREAVES, bootIcon('#eab308', '#fef9c3', '#a16207', '#ffffff'));
    atlasIconsMap.set(ITEM_ID.SHOES_SNEAKERS, bootIcon('#2e1065', '#a855f7', '#f8fafc', '#c084fc'));
    atlasIconsMap.set(ITEM_ID.SHOES_BUNNY_SLIPPERS, bootIcon('#f8fafc', '#ffffff', '#f9a8d4', '#f472b6'));
    atlasIconsMap.set(ITEM_ID.SHOES_CLOUD_WALKERS, bootIcon('#e0f2fe', '#ffffff', '#7dd3fc', '#ffffff'));
    atlasIconsMap.set(ITEM_ID.SHOES_SHADOW_STEPS, bootIcon('#18181b', '#7c3aed', '#3b0764', '#c084fc'));
    atlasIconsMap.set(ITEM_ID.SHOES_ROCKET_BOOTS, bootIcon('#475569', '#ef4444', '#f97316', '#fde047'));
  }

  getLegSet(pantsId, shoesId) {
    const key = `${pantsId || 0}_${shoesId || 0}`;
    if (!this.legSets[key]) {
      this.legSets[key] = buildLegSet32(pantsId, shoesId);
    }
    return this.legSets[key];
  }

  getHead(skinTone = 0) {
    return this.heads[skinTone] || this.heads[0];
  }

  getFist(skinTone = 0, isRayman = false) {
    if (isRayman) return this.raymanFist;
    return this.fists[skinTone] || this.fists[0];
  }

  getHairCanvas(hairId, nowSec = 0) {
    const entry = this.hairs[hairId] || this.hairs.default;
    if (Array.isArray(entry)) {
      return entry[Math.floor(nowSec * 6) % entry.length];
    }
    return entry;
  }

  getHatCanvas(hatId, nowSec = 0) {
    const entry = this.hats[hatId];
    if (!entry) return null;
    if (Array.isArray(entry)) return entry[Math.floor(nowSec * 5) % entry.length];
    return entry;
  }

  getFaceCanvas(faceId, nowSec = 0) {
    const entry = this.faces[faceId];
    if (!entry) return null;
    if (Array.isArray(entry)) return entry[Math.floor(nowSec * 6) % entry.length];
    return entry;
  }

  getTorsoCanvas(shirtId, nowSec = 0) {
    const entry = this.torsos[shirtId] || this.torsos.default;
    if (Array.isArray(entry)) return entry[Math.floor(nowSec * 5) % entry.length];
    return entry;
  }

  getPetCanvas(petId, nowSec = 0) {
    const frames = this.pets[petId];
    if (!frames) return null;
    return frames[Math.floor(nowSec * 6) % frames.length];
  }

  getRelicCanvas(relicId, nowSec = 0) {
    const frames = this.relics[relicId];
    if (!frames) return null;
    return frames[Math.floor(nowSec * 4) % frames.length];
  }
}

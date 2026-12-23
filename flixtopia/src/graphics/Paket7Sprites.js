import { ITEM_ID } from '../core/Constants.js';
import { PixelCanvas } from './PixelMatrix.js';

function drawFlask(pc, liquidMain, liquidHi, liquidDark, capCol, outline, bubbling = false) {
  // Erlenmeyer şişesi / kimya iksir şişesi
  pc.rect(13, 4, 6, 3, capCol);
  pc.rect(14, 7, 4, 6, '#e0f2fe');
  pc.polygon([[14, 13], [18, 13], [25, 25], [23, 28], [9, 28], [7, 25]], '#bae6fd');
  pc.polygon([[11, 18], [21, 18], [24, 25], [22, 27], [10, 27], [8, 25]], liquidMain);
  pc.rect(10, 24, 12, 3, liquidDark);
  pc.line(10, 20, 13, 25, liquidHi, 2);
  pc.set(11, 19, '#ffffff');
  if (bubbling) {
    pc.set(16, 15, liquidHi);
    pc.rect(18, 10, 2, 2, liquidHi);
    pc.set(15, 21, '#ffffff');
  }
  pc.applyOutline(outline);
}

function drawCrystal32(pc, main, hi, dark, outline, aura = null) {
  if (aura) pc.ellipse(16, 16, 11, 11, aura);
  pc.polygon([[16, 3], [22, 13], [19, 28], [13, 28], [10, 13]], dark);
  pc.polygon([[16, 4], [21, 13], [18, 27], [14, 27], [11, 13]], main);
  pc.polygon([[16, 4], [16, 26], [11, 13]], hi);
  // Yan küçük kristaller
  pc.polygon([[9, 15], [6, 19], [10, 27], [13, 26]], main);
  pc.polygon([[23, 15], [26, 19], [22, 27], [19, 26]], dark);
  pc.line(14, 8, 13, 16, '#ffffff', 1);
  pc.set(16, 5, '#ffffff');
  pc.applyOutline(outline);
}

function drawFish32(pc, body, belly, fin, stripe, outline, isOrca = false) {
  // Kuyruk yüzgeci
  pc.polygon([[9, 16], [3, 9], [6, 16], [3, 23]], fin);
  // Gövde
  pc.ellipse(17, 16, 9, 5.5, body);
  pc.ellipse(18, 18, 7, 3, belly);
  // Sırt & alt yüzgeçler
  pc.polygon([[13, 11], [17, 6], [21, 11]], fin);
  pc.polygon([[14, 21], [17, 25], [20, 21]], fin);
  if (isOrca) {
    // Katil balina beyaz göz lekesi & sırt
    pc.ellipse(21, 14, 2.5, 1.5, '#ffffff');
    pc.rect(14, 19, 9, 3, '#f8fafc');
    pc.set(22, 15, '#09090b');
  } else {
    if (stripe) {
      pc.line(13, 12, 13, 19, stripe, 1);
      pc.line(16, 12, 16, 19, stripe, 1);
      pc.line(19, 12, 19, 19, stripe, 1);
    }
    pc.rect(22, 14, 2, 2, '#0f172a');
    pc.set(22, 14, '#ffffff');
  }
  pc.applyOutline(outline);
}

function buildPaket7Sprite(id) {
  const pc = new PixelCanvas(32, 32);

  // ==================== 10 CERRAHİ ALETİ (#301 – #310) ====================
  if (id === ITEM_ID.SURG_ANESTHETIC) {
    pc.rect(12, 4, 8, 4, '#16a34a');
    pc.rect(14, 8, 4, 3, '#94a3b8');
    pc.rect(9, 11, 14, 17, '#e2e8f0');
    pc.rect(10, 12, 12, 15, '#f8fafc');
    pc.rect(10, 16, 12, 7, '#22c55e');
    pc.rect(11, 17, 10, 2, '#86efac');
    pc.set(16, 20, '#ffffff');
    pc.applyOutline('#052e16');
  } else if (id === ITEM_ID.SURG_SCALPEL) {
    pc.line(5, 26, 18, 13, '#64748b', 3);
    pc.line(6, 25, 18, 13, '#cbd5e1', 1);
    pc.polygon([[18, 12], [27, 4], [25, 11], [19, 15]], '#e2e8f0');
    pc.line(19, 12, 26, 5, '#ffffff', 1);
    pc.applyOutline('#0f172a');
  } else if (id === ITEM_ID.SURG_SPONGE) {
    pc.rect(6, 9, 20, 14, '#eab308');
    pc.rect(7, 10, 18, 11, '#facc15');
    pc.rect(7, 10, 18, 3, '#fef08a');
    for (const [hx, hy] of [[9, 13], [14, 15], [20, 13], [12, 19], [18, 19], [22, 17]]) {
      pc.rect(hx, hy, 2, 2, '#a16207');
    }
    pc.applyOutline('#451a03');
  } else if (id === ITEM_ID.SURG_STITCHES) {
    pc.rect(8, 11, 10, 15, '#1d4ed8');
    pc.rect(9, 12, 8, 13, '#38bdf8');
    pc.rect(7, 9, 12, 3, '#cbd5e1');
    pc.rect(7, 25, 12, 3, '#cbd5e1');
    pc.curve(18, 14, 27, 11, 22, 25, '#e0f2fe', 1, 14);
    pc.line(21, 8, 27, 15, '#e2e8f0', 2);
    pc.set(21, 8, '#ffffff');
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.SURG_ANTIBIOTICS) {
    pc.rect(6, 8, 20, 17, '#f8fafc');
    pc.rect(7, 9, 18, 5, '#ef4444');
    pc.rect(14, 10, 4, 2, '#ffffff');
    pc.rect(15, 9, 2, 4, '#ffffff');
    // İki kırmızı-beyaz kapsül
    pc.rect(9, 16, 6, 3, '#ef4444');
    pc.rect(12, 16, 3, 3, '#ffffff');
    pc.rect(17, 19, 6, 3, '#ef4444');
    pc.rect(20, 19, 3, 3, '#ffffff');
    pc.applyOutline('#450a0a');
  } else if (id === ITEM_ID.SURG_ANTISEPTIC) {
    pc.rect(13, 5, 8, 3, '#f8fafc');
    pc.rect(15, 8, 4, 4, '#94a3b8');
    pc.rect(10, 12, 12, 16, '#0284c7');
    pc.rect(11, 13, 10, 14, '#38bdf8');
    pc.rect(12, 14, 3, 11, '#bae6fd');
    pc.rect(12, 18, 8, 5, '#ffffff');
    pc.rect(15, 19, 2, 3, '#0284c7');
    pc.set(24, 6, '#bae6fd');
    pc.set(26, 4, '#e0f2fe');
    pc.set(26, 8, '#e0f2fe');
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.SURG_DEFIBRILLATOR) {
    pc.rect(5, 11, 9, 13, '#eab308');
    pc.rect(18, 11, 9, 13, '#eab308');
    pc.rect(6, 12, 7, 11, '#facc15');
    pc.rect(19, 12, 7, 11, '#facc15');
    pc.rect(7, 7, 5, 4, '#18181b');
    pc.rect(20, 7, 5, 4, '#18181b');
    pc.curve(9, 24, 16, 29, 22, 24, '#334155', 2, 12);
    // Ortada parlayan elektrik şimşeği
    pc.line(14, 15, 17, 17, '#38bdf8', 2);
    pc.line(17, 17, 15, 20, '#ffffff', 1);
    pc.applyOutline('#1e293b');
  } else if (id === ITEM_ID.SURG_LAB_KIT) {
    pc.rect(12, 6, 8, 4, '#1e3a8a');
    pc.rect(5, 10, 22, 17, '#1d4ed8');
    pc.rect(7, 12, 18, 13, '#3b82f6');
    // 3 renkli test tüpü
    pc.rect(9, 14, 3, 9, '#4ade80');
    pc.rect(14, 14, 3, 9, '#facc15');
    pc.rect(19, 14, 3, 9, '#f43f5e');
    pc.set(10, 15, '#ffffff');
    pc.set(15, 15, '#ffffff');
    pc.set(20, 15, '#ffffff');
    pc.applyOutline('#0f172a');
  } else if (id === ITEM_ID.SURG_SPLINT) {
    pc.line(6, 25, 25, 6, '#92400e', 5);
    pc.line(7, 24, 24, 7, '#d99b5e', 3);
    // Beyaz tıbbi bandaj sargıları
    pc.line(10, 17, 15, 22, '#f8fafc', 3);
    pc.line(16, 11, 21, 16, '#f8fafc', 3);
    pc.set(12, 19, '#cbd5e1');
    pc.set(18, 13, '#cbd5e1');
    pc.applyOutline('#451a03');
  } else if (id === ITEM_ID.SURG_NANO_THINGY) {
    pc.ellipse(16, 16, 10, 10, '#eab308');
    pc.ellipse(16, 16, 7.5, 7.5, '#0f172a');
    pc.ellipse(16, 16, 5.2, 5.2, '#22d3ee');
    pc.rect(14, 14, 4, 4, '#ffffff');
    pc.rect(15, 3, 2, 4, '#facc15');
    pc.rect(15, 25, 2, 4, '#facc15');
    pc.rect(3, 15, 4, 2, '#facc15');
    pc.rect(25, 15, 4, 2, '#facc15');
    pc.applyOutline('#451a03');

  // ==================== 10 BIO-LAB KİMYASALI & ÜRÜNÜ (#311 – #320) ====================
  } else if (id === ITEM_ID.CHEM_GREEN) {
    drawFlask(pc, '#22c55e', '#86efac', '#15803d', '#475569', '#052e16', true);
  } else if (id === ITEM_ID.CHEM_RED) {
    drawFlask(pc, '#ef4444', '#fca5a5', '#991b1b', '#475569', '#450a0a', true);
  } else if (id === ITEM_ID.CHEM_YELLOW) {
    drawFlask(pc, '#eab308', '#fef08a', '#a16207', '#475569', '#451a03', true);
  } else if (id === ITEM_ID.CHEM_BLUE) {
    drawFlask(pc, '#0ea5e9', '#bae6fd', '#0369a1', '#475569', '#082f49', true);
  } else if (id === ITEM_ID.CHEM_MYSTERIOUS) {
    drawFlask(pc, '#7c3aed', '#e879f9', '#3b0764', '#facc15', '#1e083b', true);
  } else if (id === ITEM_ID.CHEM_STAR_FUEL) {
    // Turkuaz uzay yakıt bidonu
    pc.rect(11, 4, 10, 4, '#475569');
    pc.rect(7, 8, 18, 20, '#1e293b');
    pc.rect(9, 10, 14, 16, '#0284c7');
    pc.rect(11, 12, 10, 12, '#22d3ee');
    pc.polygon([[16, 13], [19, 18], [16, 23], [13, 18]], '#ffffff');
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.CHEM_BIO_SPRAY) {
    // Yeşil yapraklı gübre spreyi
    pc.rect(12, 5, 9, 3, '#16a34a');
    pc.rect(15, 8, 3, 4, '#cbd5e1');
    pc.rect(9, 12, 14, 16, '#15803d');
    pc.rect(10, 13, 12, 14, '#22c55e');
    pc.polygon([[16, 15], [20, 20], [16, 25], [12, 20]], '#fef08a');
    pc.set(23, 5, '#86efac');
    pc.set(26, 4, '#bbf7d0');
    pc.set(26, 7, '#bbf7d0');
    pc.applyOutline('#052e16');
  } else if (id === ITEM_ID.CHEM_SPEED_SERUM) {
    drawFlask(pc, '#06b6d4', '#cffafe', '#0e7490', '#facc15', '#082f49', true);
  } else if (id === ITEM_ID.CHEM_LUCK_ELIXIR) {
    drawFlask(pc, '#eab308', '#fef9c3', '#7c3aed', '#22c55e', '#3b0764', true);
  } else if (id === ITEM_ID.CHEM_GHOST_ESSENCE) {
    // Kavanozda parlayan neon yeşil ruh özü
    pc.rect(10, 5, 12, 4, '#475569');
    pc.rect(8, 9, 16, 19, '#14532d');
    pc.rect(10, 11, 12, 15, '#22c55e');
    pc.ellipse(16, 18, 4.5, 4.5, '#86efac');
    pc.set(14, 17, '#052e16');
    pc.set(18, 17, '#052e16');
    pc.set(15, 15, '#ffffff');
    pc.applyOutline('#052e16');

  // ==================== 10 YEMEK MALZEMESİ & PİŞMİŞ YEMEK (#321 – #330) ====================
  } else if (id === ITEM_ID.ING_FLOUR_MIX) {
    pc.polygon([[11, 6], [21, 6], [19, 11], [24, 16], [23, 27], [9, 27], [8, 16], [13, 11]], '#e2e8f0');
    pc.rect(10, 14, 12, 11, '#ffffff');
    pc.rect(12, 10, 8, 2, '#d97706');
    pc.rect(14, 17, 4, 4, '#f59e0b');
    pc.applyOutline('#475569');
  } else if (id === ITEM_ID.ING_PRIME_MEAT) {
    pc.ellipse(16, 17, 10, 7, '#b91c1c');
    pc.ellipse(16, 16, 8.5, 5.5, '#ef4444');
    pc.ellipse(19, 16, 2.5, 2, '#f8fafc');
    pc.line(10, 15, 14, 19, '#fecaca', 1);
    pc.line(13, 13, 16, 17, '#fecaca', 1);
    pc.applyOutline('#450a0a');
  } else if (id === ITEM_ID.ING_FRESH_BERRY) {
    pc.rect(15, 6, 2, 5, '#16a34a');
    pc.rect(12, 8, 8, 3, '#22c55e');
    pc.ellipse(12, 16, 4.5, 4.5, '#db2777');
    pc.ellipse(20, 16, 4.5, 4.5, '#9333ea');
    pc.ellipse(16, 22, 4.5, 4.5, '#ec4899');
    pc.set(11, 14, '#fbcfe8');
    pc.set(19, 14, '#e9d5ff');
    pc.set(15, 20, '#ffffff');
    pc.applyOutline('#4c0519');
  } else if (id === ITEM_ID.ING_SPICY_HERB) {
    pc.polygon([[6, 17], [26, 17], [22, 26], [10, 26]], '#78350f');
    pc.ellipse(16, 16, 9, 4, '#dc2626');
    pc.ellipse(16, 15, 7, 3, '#f97316');
    pc.set(13, 14, '#fde047');
    pc.set(19, 15, '#fde047');
    pc.line(18, 9, 22, 13, '#ef4444', 2);
    pc.set(18, 8, '#22c55e');
    pc.applyOutline('#450a0a');
  } else if (id === ITEM_ID.FOOD_BERRY_PANCAKE) {
    pc.ellipse(16, 24, 11, 4, '#cbd5e1');
    for (const py of [21, 17, 13]) {
      pc.ellipse(16, py, 9, 3.2, '#d97706');
      pc.ellipse(16, py - 1, 8, 2.2, '#fbbf24');
    }
    pc.rect(13, 11, 6, 3, '#fef08a'); // Tereyağı
    pc.ellipse(12, 11, 2, 2, '#ec4899');
    pc.ellipse(20, 11, 2, 2, '#9333ea');
    pc.applyOutline('#451a03');
  } else if (id === ITEM_ID.FOOD_SPICY_STEAK) {
    pc.ellipse(16, 21, 12, 6, '#e2e8f0');
    pc.ellipse(16, 19, 9, 5.2, '#7c2d12');
    pc.ellipse(16, 18, 8, 4.2, '#b45309');
    pc.line(11, 16, 15, 20, '#451a03', 1);
    pc.line(16, 15, 20, 19, '#451a03', 1);
    pc.set(13, 10, '#f97316');
    pc.set(18, 8, '#fde047');
    pc.applyOutline('#261004');
  } else if (id === ITEM_ID.FOOD_GOLDEN_PIZZA) {
    // İnce hamurlu altın-kırmızı pizza dilimi/tepsisi
    pc.ellipse(16, 17, 11, 10, '#d97706');
    pc.ellipse(16, 17, 9, 8, '#facc15');
    pc.ellipse(16, 17, 7.5, 6.5, '#fde047');
    for (const [px, py] of [[12, 14], [19, 14], [15, 19], [20, 20], [11, 19]]) {
      pc.ellipse(px, py, 2, 1.8, '#dc2626');
    }
    pc.set(16, 14, '#22c55e');
    pc.set(14, 17, '#ffffff');
    pc.applyOutline('#451a03');
  } else if (id === ITEM_ID.FOOD_ROYAL_CAKE) {
    pc.rect(6, 18, 20, 9, '#f472b6');
    pc.rect(6, 18, 20, 3, '#ffffff');
    pc.rect(9, 11, 14, 7, '#fbcfe8');
    pc.rect(9, 11, 14, 2, '#ffffff');
    // Altın mumlar & çilekler
    pc.rect(12, 6, 2, 5, '#facc15');
    pc.rect(18, 6, 2, 5, '#facc15');
    pc.set(12, 5, '#f97316');
    pc.set(18, 5, '#f97316');
    pc.set(15, 14, '#ef4444');
    pc.set(10, 22, '#facc15');
    pc.set(21, 22, '#facc15');
    pc.applyOutline('#831843');
  } else if (id === ITEM_ID.FOOD_ENERGY_BROTH) {
    pc.polygon([[5, 16], [27, 16], [23, 26], [9, 26]], '#1e293b');
    pc.rect(9, 25, 14, 2, '#38bdf8');
    pc.ellipse(16, 16, 10, 4, '#06b6d4');
    pc.ellipse(16, 16, 7.5, 2.5, '#67e8f9');
    pc.line(12, 11, 12, 7, '#cffafe', 1);
    pc.line(16, 10, 16, 5, '#ffffff', 1);
    pc.line(20, 11, 20, 7, '#cffafe', 1);
    pc.applyOutline('#082f49');
  } else if (id === ITEM_ID.FOOD_SUSHI_PLATTER) {
    pc.rect(4, 19, 24, 6, '#92400e');
    pc.rect(5, 20, 22, 2, '#d99b5e');
    // 3 renkli suşi parçası
    pc.rect(6, 13, 6, 6, '#f8fafc'); pc.rect(6, 12, 6, 3, '#fb7185');
    pc.rect(13, 13, 6, 6, '#18181b'); pc.rect(14, 14, 4, 4, '#ffffff'); pc.rect(15, 15, 2, 2, '#22c55e');
    pc.rect(20, 13, 6, 6, '#f8fafc'); pc.rect(20, 12, 6, 3, '#f97316');
    pc.applyOutline('#261004');

  // ==================== 8 BALIKÇILIK YEMİ & BALIK (#331 – #338) ====================
  } else if (id === ITEM_ID.BAIT_WORM) {
    pc.curve(7, 22, 13, 10, 24, 18, '#f472b6', 4, 16);
    pc.curve(8, 21, 13, 11, 23, 17, '#fbcfe8', 1, 14);
    pc.applyOutline('#831843');
  } else if (id === ITEM_ID.BAIT_SHINY) {
    pc.ellipse(14, 16, 7, 4, '#cbd5e1');
    pc.rect(14, 13, 6, 6, '#ef4444');
    pc.set(10, 15, '#ffffff');
    pc.line(21, 16, 26, 12, '#94a3b8', 1);
    pc.line(26, 12, 24, 21, '#94a3b8', 1);
    pc.applyOutline('#0f172a');
  } else if (id === ITEM_ID.BAIT_GLOW) {
    pc.ellipse(15, 16, 8, 5, '#16a34a');
    pc.ellipse(15, 16, 6, 3.5, '#4ade80');
    pc.rect(13, 14, 5, 3, '#fef08a');
    pc.line(23, 15, 27, 19, '#cbd5e1', 1);
    pc.set(11, 9, '#86efac');
    pc.set(20, 9, '#fef08a');
    pc.applyOutline('#052e16');
  } else if (id === ITEM_ID.FISH_BASS) {
    drawFish32(pc, '#16a34a', '#e2e8f0', '#15803d', '#052e16', '#052e16');
  } else if (id === ITEM_ID.FISH_CATFISH) {
    drawFish32(pc, '#475569', '#cbd5e1', '#334155', null, '#0f172a');
    // Yayın balığı bıyıkları
    pc.line(25, 17, 29, 20, '#cbd5e1', 1);
    pc.line(25, 15, 29, 13, '#cbd5e1', 1);
  } else if (id === ITEM_ID.FISH_TUNA) {
    drawFish32(pc, '#1d4ed8', '#e0f2fe', '#38bdf8', '#1e3a8a', '#082f49');
  } else if (id === ITEM_ID.FISH_GOLDEN_KOI) {
    drawFish32(pc, '#eab308', '#fef08a', '#f97316', '#ef4444', '#713f12');
    pc.set(16, 13, '#ffffff');
  } else if (id === ITEM_ID.FISH_ORCA) {
    drawFish32(pc, '#18181b', '#f8fafc', '#09090b', null, '#020617', true);

  // ==================== 6 KRİSTAL & FOSİL (#339 – #344) ====================
  } else if (id === ITEM_ID.CRYSTAL_GREEN) {
    drawCrystal32(pc, '#22c55e', '#86efac', '#15803d', '#052e16');
  } else if (id === ITEM_ID.CRYSTAL_RED) {
    drawCrystal32(pc, '#ef4444', '#fca5a5', '#991b1b', '#450a0a');
  } else if (id === ITEM_ID.CRYSTAL_WHITE) {
    drawCrystal32(pc, '#e2e8f0', '#ffffff', '#94a3b8', '#334155');
  } else if (id === ITEM_ID.CRYSTAL_BLACK) {
    drawCrystal32(pc, '#18181b', '#a855f7', '#09090b', '#3b0764', 'rgba(168, 85, 247, 0.25)');
  } else if (id === ITEM_ID.FOSSIL_POLISHED) {
    pc.rect(4, 6, 24, 20, '#78716c');
    pc.rect(6, 8, 20, 16, '#a8a29e');
    // Taş plakada beyaz ejderha iskeleti fosili
    pc.curve(8, 20, 15, 14, 22, 12, '#f8fafc', 2, 14);
    pc.rect(20, 10, 5, 4, '#ffffff'); // Kafatası
    pc.line(12, 15, 11, 21, '#f1f5f9', 1);
    pc.line(15, 14, 15, 21, '#f1f5f9', 1);
    pc.line(18, 13, 19, 20, '#f1f5f9', 1);
    pc.applyOutline('#292524');
  } else if (id === ITEM_ID.TOOL_FOSSIL_KIT) {
    pc.rect(5, 11, 22, 16, '#92400e');
    pc.rect(7, 13, 18, 12, '#b45309');
    pc.rect(12, 7, 8, 4, '#78350f');
    // Çekiç & fırça detayı
    pc.line(9, 22, 15, 15, '#cbd5e1', 2);
    pc.rect(13, 13, 5, 3, '#64748b');
    pc.line(19, 22, 23, 15, '#fde047', 2);
    pc.applyOutline('#261004');

  // ==================== 6 BUFF, BİLET & GACHA KUTUSU (#345 – #350) ====================
  } else if (id === ITEM_ID.BUFF_LUCKY_CLOVER) {
    pc.line(16, 18, 14, 28, '#15803d', 2);
    pc.ellipse(12, 12, 4.5, 4.5, '#22c55e');
    pc.ellipse(20, 12, 4.5, 4.5, '#22c55e');
    pc.ellipse(12, 19, 4.5, 4.5, '#16a34a');
    pc.ellipse(20, 19, 4.5, 4.5, '#16a34a');
    pc.set(11, 11, '#bbf7d0');
    pc.set(19, 11, '#bbf7d0');
    pc.set(16, 15, '#fef08a');
    pc.applyOutline('#052e16');
  } else if (id === ITEM_ID.BUFF_MOONCAKE) {
    pc.ellipse(16, 16, 10, 10, '#b45309');
    pc.ellipse(16, 16, 8.5, 8.5, '#eab308');
    pc.ellipse(16, 16, 6.5, 6.5, '#facc15');
    pc.rect(13, 13, 6, 6, '#b45309');
    pc.rect(14, 14, 4, 4, '#fef08a');
    pc.applyOutline('#451a03');
  } else if (id === ITEM_ID.BUFF_BUILDERS_ELIXIR) {
    drawFlask(pc, '#f97316', '#fef08a', '#c2410c', '#cbd5e1', '#451a03', true);
  } else if (id === ITEM_ID.TICKET_CARNIVAL) {
    pc.rect(4, 10, 24, 12, '#dc2626');
    pc.rect(6, 12, 20, 8, '#facc15');
    pc.rect(8, 14, 16, 4, '#ef4444');
    pc.rect(14, 14, 4, 4, '#fef08a');
    pc.clear(4, 15); pc.clear(4, 16);
    pc.clear(27, 15); pc.clear(27, 16);
    pc.applyOutline('#450a0a');
  } else if (id === ITEM_ID.BOX_MEGA_MYSTERY) {
    // Parlayan gece moru-altın soru işaretli efsanevi sandık
    pc.rect(4, 7, 24, 21, '#3b0764');
    pc.rect(6, 9, 20, 17, '#6d28d9');
    pc.rect(4, 7, 24, 3, '#facc15');
    pc.rect(4, 25, 24, 3, '#eab308');
    pc.rect(4, 7, 3, 21, '#eab308');
    pc.rect(25, 7, 3, 21, '#eab308');
    // Altın soru işareti (?)
    pc.rect(13, 12, 6, 2, '#fef08a');
    pc.rect(17, 14, 2, 3, '#fef08a');
    pc.rect(15, 17, 3, 2, '#fef08a');
    pc.rect(15, 21, 2, 2, '#ffffff');
    pc.applyOutline('#1e083b');
  } else if (id === ITEM_ID.BOX_FESTIVAL_CHEST) {
    // Kırmızı-altın kurdeleli festival hazine kutusu
    pc.rect(4, 10, 24, 18, '#b91c1c');
    pc.rect(6, 12, 20, 14, '#dc2626');
    pc.rect(14, 10, 4, 18, '#facc15');
    pc.rect(4, 17, 24, 4, '#facc15');
    // Üst altın fiyonk
    pc.polygon([[16, 10], [9, 5], [12, 10]], '#fde047');
    pc.polygon([[16, 10], [23, 5], [20, 10]], '#fde047');
    pc.rect(15, 8, 2, 3, '#ffffff');
    pc.applyOutline('#450a0a');
  }

  return pc.toCanvas(1);
}

export function registerPaket7Icons(atlasIconsMap, paket7Items) {
  for (const entry of paket7Items) {
    atlasIconsMap.set(entry.id, buildPaket7Sprite(entry.id));
  }
}

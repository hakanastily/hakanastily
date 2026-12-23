import { ITEM_ID } from '../core/Constants.js';
import { PixelCanvas } from './PixelMatrix.js';

// ==================== 10 DETAYLI 32×32 MYTHIC YÜZÜK ====================
function buildRing32(pal) {
  const pc = new PixelCanvas(32, 32);

  // Alt halka gövdesi (kalın 4-tonlu metal halka)
  pc.ellipse(16, 19, 8.5, 8.5, pal.bandDark);
  pc.ellipse(16, 18.5, 7.6, 7.6, pal.bandMain);
  pc.ellipse(15.5, 17.8, 6.8, 6.8, pal.bandHi);
  pc.ellipse(16, 19.2, 4.6, 4.6, null); // İç delik

  // Üst taş yuvası / özel motif
  if (pal.motif === 'wings') {
    // Ring of Winds: yanlara açılan gümüş kanatçıklar
    pc.polygon([[12, 12], [5, 7], [7, 14]], '#e0f2fe');
    pc.polygon([[20, 12], [27, 7], [25, 14]], '#e0f2fe');
    pc.polygon([[16, 7], [20, 11], [16, 15], [12, 11]], '#22d3ee');
    pc.set(15, 9, '#ffffff');
  } else if (pal.motif === 'prism') {
    // Prism Ring: 3 renkli çoklu mücevher seti
    pc.rect(9, 10, 4, 4, '#ef4444');
    pc.rect(14, 7, 5, 6, '#22d3ee');
    pc.rect(20, 10, 4, 4, '#facc15');
    pc.set(15, 8, '#ffffff');
    pc.set(10, 11, '#fecaca');
    pc.set(21, 11, '#fef9c3');
  } else if (pal.motif === 'phantom') {
    // Phantom Ring (The One Ring): sade parlayan altın halka + ince parlak rün yazısı
    pc.line(11, 14, 21, 14, '#fef08a', 1);
    pc.set(13, 14, '#f97316');
    pc.set(16, 14, '#ffffff');
    pc.set(19, 14, '#f97316');
    pc.set(16, 10, '#ffffff');
  } else if (pal.motif === 'moon') {
    // Ring of Midnight: siyah-mor hilal amblemi
    pc.ellipse(16, 10, 4.5, 4.5, '#c084fc');
    pc.ellipse(18, 9.5, 3.2, 3.2, '#1e1b4b');
    pc.set(13, 9, '#ffffff');
  } else if (pal.motif === 'bolt') {
    // Ring of Velocity: mavi şimşek amblemi
    pc.polygon([[17, 5], [12, 12], [16, 12], [14, 17], [20, 10], [16, 10]], '#38bdf8');
    pc.set(16, 8, '#ffffff');
  } else if (pal.motif === 'clover') {
    // Ring of Fortune: 3 yapraklı zümrüt yonca
    pc.ellipse(13.5, 11, 2.5, 2.5, '#22c55e');
    pc.ellipse(18.5, 11, 2.5, 2.5, '#22c55e');
    pc.ellipse(16, 8, 2.5, 2.5, '#4ade80');
    pc.set(16, 7, '#bbf7d0');
  } else {
    // Klasik büyük fasetli değerli taş (Force, Water, Smithing, Shrinking)
    pc.polygon([[16, 6], [21, 11], [16, 16], [11, 11]], pal.gemDark);
    pc.polygon([[16, 7], [20, 11], [16, 15], [12, 11]], pal.gemMain);
    pc.polygon([[16, 7], [19, 10], [15, 11], [13, 10]], pal.gemHi);
    pc.set(15, 8, '#ffffff');
  }

  pc.applyOutline(pal.outline);
  return pc.toCanvas(1);
}

// ==================== 8 ANCIENT RELIC (48×48 SÜZÜLEN OMUZ ESERİ, 2 KARE) ====================
function buildRelic48(kind, frame = 0) {
  const pc = new PixelCanvas(48, 48);
  const pulse = frame === 1 ? 1 : 0;

  if (kind === 'riches') {
    // #261 Relic of Riches: süzülen altın kadeh/küre + altın sikke halesi
    pc.ellipse(24, 22, 11 + pulse, 11 + pulse, 'rgba(250, 204, 21, 0.25)');
    pc.polygon([[17, 13], [31, 13], [28, 25], [20, 25]], '#eab308');
    pc.polygon([[19, 14], [29, 14], [27, 23], [21, 23]], '#facc15');
    pc.rect(22, 25, 4, 7, '#ca8a04');
    pc.rect(18, 31, 12, 3, '#eab308');
    pc.rect(19, 15, 3, 7, '#fef9c3');
    // Üstte parlayan elmas & etrafta süzülen altın sikkeler
    pc.polygon([[24, 7 - pulse], [28, 11 - pulse], [24, 15 - pulse], [20, 11 - pulse]], '#38bdf8');
    pc.set(23, 9 - pulse, '#ffffff');
    pc.ellipse(11, 18 + pulse * 2, 2.5, 2.5, '#facc15');
    pc.ellipse(37, 24 - pulse * 2, 2.5, 2.5, '#facc15');
    pc.applyOutline('#451a03');
  } else if (kind === 'growth') {
    // #262 Relic of Growth: süzülen zümrüt tohum/ağaç küresi + yapraklar
    pc.ellipse(24, 23, 12 + pulse, 12 + pulse, 'rgba(74, 222, 128, 0.24)');
    pc.ellipse(24, 24, 8.5, 8.5, '#047857');
    pc.ellipse(24, 23, 7, 7, '#10b981');
    pc.ellipse(22, 20, 3.5, 3, '#6ee7b7');
    // Üstten filizlenen canlı altın-yeşil yapraklar
    pc.polygon([[24, 16], [16, 9 - pulse], [22, 12]], '#22c55e');
    pc.polygon([[24, 16], [32, 9 - pulse], [26, 12]], '#4ade80');
    pc.rect(23, 18, 2, 10, '#fef08a');
    pc.set(13, 28 - pulse, '#86efac');
    pc.set(35, 19 + pulse, '#fef08a');
    pc.applyOutline('#052e16');
  } else if (kind === 'wisdom') {
    // #263 Relic of Wisdom: süzülen parlayan mavi büyü kitabı + rünler
    pc.ellipse(24, 24, 13, 10 + pulse, 'rgba(56, 189, 248, 0.22)');
    // Açık büyü kitabı kanatları
    pc.polygon([[11, 18], [24, 21], [24, 33], [11, 30]], '#1d4ed8');
    pc.polygon([[37, 18], [24, 21], [24, 33], [37, 30]], '#1e40af');
    pc.polygon([[13, 17], [24, 20], [24, 30], [13, 27]], '#e0f2fe');
    pc.polygon([[35, 17], [24, 20], [24, 30], [35, 27]], '#bae6fd');
    pc.line(15, 21, 21, 22, '#38bdf8', 1);
    pc.line(15, 24, 21, 25, '#38bdf8', 1);
    pc.line(27, 22, 33, 21, '#0284c7', 1);
    // Üstte süzülen parlayan rün küresi
    pc.polygon([[24, 9 - pulse], [28, 13 - pulse], [24, 17 - pulse], [20, 13 - pulse]], '#22d3ee');
    pc.set(24, 12 - pulse, '#ffffff');
    pc.applyOutline('#082f49');
  } else if (kind === 'architect') {
    // #264 Relic of the Architect: süzülen mor geometrik oktahedron prizma + altın halka
    pc.ellipse(24, 24, 12, 12, 'rgba(168, 85, 247, 0.24)');
    pc.ellipse(24, 24, 13, 4.5, '#facc15');
    pc.ellipse(24, 24, 10, 2.5, null);
    pc.polygon([[24, 8 - pulse], [33, 23], [24, 38 + pulse], [15, 23]], '#6d28d9');
    pc.polygon([[24, 8 - pulse], [24, 38 + pulse], [15, 23]], '#a855f7');
    pc.polygon([[24, 11 - pulse], [28, 22], [24, 26], [20, 22]], '#e9d5ff');
    pc.set(22, 17, '#ffffff');
    pc.applyOutline('#1e083b');
  } else if (kind === 'shadows') {
    // #265 Relic of Shadows: süzülen gece moru gölge tacı/küresi + karanlık alev
    pc.ellipse(24, 24, 13, 13, 'rgba(124, 58, 237, 0.26)');
    pc.ellipse(24, 24, 8.5, 8.5, '#090212');
    pc.ellipse(24, 24, 6.2, 6.2, '#3b0764');
    pc.ellipse(24, 24, 3.5, 3.5, '#a855f7');
    pc.set(23, 23, '#f3e8ff');
    // Üstte süzülen keskin gölge tacı
    pc.polygon([[16, 15 - pulse], [18, 9 - pulse], [21, 14 - pulse], [24, 7 - pulse], [27, 14 - pulse], [30, 9 - pulse], [32, 15 - pulse]], '#7c3aed');
    pc.set(24, 9 - pulse, '#e879f9');
    pc.rect(11, 20 + pulse * 2, 2, 2, '#c084fc');
    pc.rect(35, 25 - pulse * 2, 2, 2, '#a855f7');
    pc.applyOutline('#090212');
  } else if (kind === 'frost') {
    // #266 Relic of Eternal Frost: süzülen buz mavisi elmas yıldızı
    pc.ellipse(24, 24, 13, 13, 'rgba(125, 211, 252, 0.25)');
    pc.polygon([[24, 7 - pulse], [28, 20], [40 + pulse, 24], [28, 28], [24, 41 + pulse], [20, 28], [8 - pulse, 24], [20, 20]], '#0284c7');
    pc.polygon([[24, 10 - pulse], [27, 21], [37 + pulse, 24], [27, 27], [24, 38 + pulse], [21, 27], [11 - pulse, 24], [21, 21]], '#7dd3fc');
    pc.polygon([[24, 18], [29, 24], [24, 30], [19, 24]], '#e0f2fe');
    pc.rect(23, 23, 2, 2, '#ffffff');
    pc.applyOutline('#082f49');
  } else if (kind === 'storms') {
    // #267 Relic of Tempests: süzülen elektrikli bulut + şimşek küresi
    pc.ellipse(24, 22, 13, 11, 'rgba(34, 211, 238, 0.24)');
    pc.ellipse(19, 20, 6.5, 5, '#334155');
    pc.ellipse(29, 20, 6.5, 5, '#334155');
    pc.ellipse(24, 16, 7.5, 5.5, '#475569');
    pc.line(18, 13, 30, 13, '#94a3b8', 1);
    // Altından çakan altın-turkuaz şimşek
    pc.polygon([[25, 20], [19, 28], [24, 28], [20, 38 + pulse], [30, 26], [25, 26]], '#facc15');
    pc.line(24, 21, 22, 34, '#ffffff', 1);
    pc.set(13, 25 - pulse, '#22d3ee');
    pc.set(35, 22 + pulse, '#22d3ee');
    pc.applyOutline('#0f172a');
  } else {
    // #268 Relic of the Cosmos: süzülen mini galaksi gezegen eseri + dönen yıldızlar
    pc.ellipse(24, 24, 14, 14, 'rgba(192, 132, 252, 0.22)');
    // Eğik Satürn halkası (arka)
    pc.curve(9, 29, 24, 15, 39, 19, '#38bdf8', 2, 20);
    // Gezegen gövdesi
    pc.ellipse(24, 24, 8, 8, '#312e81');
    pc.ellipse(23, 23, 6.5, 6.5, '#6d28d9');
    pc.ellipse(21, 21, 3.5, 3, '#c084fc');
    pc.set(20, 19, '#ffffff');
    // Eğik Satürn halkası (ön)
    pc.curve(9, 29, 24, 33, 39, 19, '#fde047', 2, 20);
    // Dönen minik yıldızlar
    pc.rect(11, 12 + pulse * 2, 2, 2, '#fef08a');
    pc.rect(36, 33 - pulse * 2, 2, 2, '#38bdf8');
    pc.set(24, 9 + pulse, '#ffffff');
    pc.applyOutline('#090314');
  }

  return pc.toCanvas(1);
}

// ==================== 11 YENİ ANİMASYONLU 32×32 PET (2 KARE) ====================
function buildShadowDragonPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const wingUp = frame === 1 ? -4 : 2;
  pc.polygon([[12, 14], [4, 7 + wingUp], [6, 15 + wingUp * 0.5], [12, 18]], '#2e1065');
  pc.line(12, 14, 4, 7 + wingUp, '#090212', 1);
  pc.curve(11, 21, 5, 23, 3, 18 + (frame === 1 ? -1 : 1), '#18181b', 2, 12);
  pc.polygon([[2, 17], [5, 16], [3, 20]], '#a855f7');
  pc.ellipse(15, 19, 5, 4.5, '#18181b');
  pc.ellipse(16, 20, 3, 3, '#581c87');
  pc.rect(15, 19, 2, 1, '#c084fc');
  pc.rect(15, 21, 2, 1, '#c084fc');
  pc.ellipse(20, 12, 5.5, 4.5, '#18181b');
  pc.ellipse(21, 11, 3.5, 2.5, '#27272a');
  pc.rect(24, 11, 4, 4, '#18181b');
  pc.set(27, 12, '#e879f9');
  pc.line(18, 8, 15, 4, '#c084fc', 1);
  pc.line(21, 8, 19, 4, '#a855f7', 1);
  pc.rect(21, 10, 3, 3, '#e879f9');
  pc.rect(22, 11, 1, 2, '#ffffff');
  pc.polygon([[15, 16], [7, 9 + wingUp], [9, 17 + wingUp * 0.5], [15, 20]], '#6d28d9');
  pc.line(15, 16, 7, 9 + wingUp, '#c084fc', 1);
  pc.rect(13, 23, 2, 3, '#18181b');
  pc.rect(18, 23, 2, 3, '#18181b');
  pc.applyOutline('#090212');
  return pc.toCanvas(1);
}

function buildEctoBuddyPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const w = frame === 1 ? 1 : -1;
  pc.ellipse(16, 14, 7.5, 7, '#22c55e');
  pc.rect(9, 14, 15, 8, '#22c55e');
  pc.ellipse(14, 11, 3.5, 3, '#bbf7d0');
  pc.rect(10, 18, 13, 4, '#16a34a');
  pc.polygon([[9, 21], [11 + w, 27], [14, 21]], '#4ade80');
  pc.polygon([[14, 21], [16 + w, 28], [19, 21]], '#4ade80');
  pc.polygon([[19, 21], [22 + w, 27], [23, 21]], '#4ade80');
  pc.rect(13, 13, 3, 4, '#052e16');
  pc.set(13, 13, '#fef08a');
  pc.rect(19, 13, 3, 4, '#052e16');
  pc.set(19, 13, '#fef08a');
  pc.rect(15, 18, 4, 2, '#052e16');
  pc.applyOutline('#052e16');
  return pc.toCanvas(1);
}

function buildBabyKitsunePet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const hop = frame === 1 ? -2 : 0;
  // 3 kabarık beyaz-kızıl tilki kuyruğu
  pc.curve(10, 22 + hop, 3, 17 + hop, 5, 10 + hop, '#f8fafc', 3, 12);
  pc.curve(10, 23 + hop, 2, 22 + hop, 4, 16 + hop, '#f1f5f9', 3, 12);
  pc.set(5, 10 + hop, '#ef4444');
  pc.set(4, 16 + hop, '#ef4444');
  // Gövde & altın kolye
  pc.ellipse(15, 22 + hop, 5.5, 4, '#f8fafc');
  pc.rect(15, 19 + hop, 6, 2, '#ef4444');
  pc.rect(18, 20 + hop, 2, 2, '#facc15');
  // Kafa & büyük tilki kulakları
  pc.ellipse(20, 14 + hop, 5.5, 4.5, '#ffffff');
  pc.polygon([[16, 11 + hop], [16, 5 + hop], [20, 10 + hop]], '#ffffff');
  pc.polygon([[21, 10 + hop], [25, 5 + hop], [25, 11 + hop]], '#ffffff');
  pc.set(17, 7 + hop, '#ef4444');
  pc.set(24, 7 + hop, '#ef4444');
  pc.rect(24, 14 + hop, 3, 2, '#f8fafc');
  pc.set(26, 14 + hop, '#18181b');
  // Kırmızı maske göz izi
  pc.rect(19, 13 + hop, 3, 2, '#dc2626');
  pc.set(20, 13 + hop, '#facc15');
  // Patiler
  pc.rect(11, 25 + hop, 3, 4, '#e2e8f0');
  pc.rect(18, 25 + hop, 3, 4, '#e2e8f0');
  pc.applyOutline('#475569');
  return pc.toCanvas(1);
}

function buildCrystalGolemPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const step = frame === 1 ? -2 : 0;
  // Omuz & kaya gövde
  pc.rect(9, 11 + step, 14, 13, '#64748b');
  pc.rect(10, 12 + step, 12, 4, '#94a3b8');
  pc.rect(7, 13 + step, 4, 8, '#475569');
  pc.rect(21, 13 + step, 4, 8, '#475569');
  // Baş üstü camgöbeği kristal çıkıntısı
  pc.polygon([[13, 11 + step], [16, 5 + step], [19, 11 + step]], '#22d3ee');
  pc.set(16, 7 + step, '#ffffff');
  // Parlayan gözler & göğüs kristal çekirdeği
  pc.rect(12, 13 + step, 2, 2, '#22d3ee');
  pc.rect(18, 13 + step, 2, 2, '#22d3ee');
  pc.polygon([[16, 16 + step], [19, 19 + step], [16, 22 + step], [13, 19 + step]], '#38bdf8');
  pc.set(16, 18 + step, '#ffffff');
  // Ağır taş bacaklar
  pc.rect(10, 24 + (frame ? -1 : 0), 4, 5, '#475569');
  pc.rect(18, 24 + (frame ? 0 : -1), 4, 5, '#475569');
  pc.applyOutline('#0f172a');
  return pc.toCanvas(1);
}

function buildVoidWispPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const s = frame === 1 ? 1 : -1;
  // Gece moru enerji kuyruğu
  pc.polygon([[14, 16], [5, 19 + s], [9, 24], [17, 20]], '#581c87');
  pc.polygon([[15, 16], [8, 18 + s], [11, 21]], '#a855f7');
  // Parlayan çekirdek küre
  pc.ellipse(18, 15, 6.5, 6.5, '#6d28d9');
  pc.ellipse(18, 15, 4.5, 4.5, '#c084fc');
  pc.ellipse(18, 14, 2.5, 2.5, '#ffffff');
  // Küçük parlayan gözler & yörünge kıvılcımları
  pc.set(17, 15, '#1e1b4b');
  pc.set(20, 15, '#1e1b4b');
  pc.rect(11, 8 + s, 2, 2, '#38bdf8');
  pc.rect(25, 21 - s, 2, 2, '#e879f9');
  pc.applyOutline('#1e083b');
  return pc.toCanvas(1);
}

function buildMiniSlimePet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  if (frame === 1) {
    // Zıplarken dikey esnemiş slime
    pc.ellipse(16, 17, 6.5, 8.5, '#22c55e');
    pc.ellipse(15, 14, 4.5, 5, '#4ade80');
    pc.rect(13, 11, 3, 2, '#bbf7d0');
    pc.rect(13, 16, 2, 3, '#052e16');
    pc.rect(18, 16, 2, 3, '#052e16');
    pc.set(13, 16, '#ffffff');
    pc.set(18, 16, '#ffffff');
  } else {
    // Yerde ezilmiş (squashed) tatlı slime
    pc.ellipse(16, 23, 9, 5.5, '#22c55e');
    pc.ellipse(15, 21, 6.5, 3.5, '#4ade80');
    pc.rect(12, 19, 4, 2, '#bbf7d0');
    pc.rect(12, 22, 2, 2, '#052e16');
    pc.rect(18, 22, 2, 2, '#052e16');
    pc.set(12, 22, '#ffffff');
    pc.set(18, 22, '#ffffff');
  }
  pc.applyOutline('#052e16');
  return pc.toCanvas(1);
}

function buildMiniAstronautPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const bob = frame === 1 ? -1 : 1;
  // Mini Jetpack + alev
  pc.rect(8, 14 + bob, 4, 9, '#64748b');
  pc.polygon([[8, 23 + bob], [12, 23 + bob], [10, 28 + bob]], frame ? '#fde047' : '#f97316');
  // Beyaz uzay kıyafeti gövdesi
  pc.rect(12, 16 + bob, 9, 8, '#f1f5f9');
  pc.rect(14, 18 + bob, 5, 3, '#38bdf8');
  // Büyük yuvarlak kask & mavi vizör
  pc.ellipse(17, 11 + bob, 6.5, 5.8, '#ffffff');
  pc.rect(14, 9 + bob, 8, 5, '#0284c7');
  pc.rect(15, 10 + bob, 6, 3, '#38bdf8');
  pc.set(16, 10 + bob, '#ffffff');
  // Küçük botlar
  pc.rect(12, 24 + bob, 3, 3, '#334155');
  pc.rect(18, 24 + bob, 3, 3, '#334155');
  pc.applyOutline('#0f172a');
  return pc.toCanvas(1);
}

function buildBabyOwlPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const flap = frame === 1 ? -4 : 2;
  // Kanatlar
  pc.polygon([[10, 16], [4, 12 + flap], [6, 20], [11, 20]], '#e2e8f0');
  pc.polygon([[22, 16], [28, 12 + flap], [26, 20], [21, 20]], '#e2e8f0');
  // Yuvarlak kar beyazı gövde & gri benekler
  pc.ellipse(16, 17, 6.5, 7.5, '#f8fafc');
  pc.ellipse(16, 19, 4.5, 4.5, '#e2e8f0');
  pc.set(14, 20, '#94a3b8');
  pc.set(18, 20, '#94a3b8');
  // Kulak tutamları
  pc.polygon([[11, 11], [11, 7], [14, 10]], '#cbd5e1');
  pc.polygon([[18, 10], [21, 7], [21, 11]], '#cbd5e1');
  // Büyük altın baykuş gözleri & minik gaga
  pc.rect(12, 12, 3, 3, '#facc15');
  pc.set(13, 13, '#0f172a');
  pc.rect(17, 12, 3, 3, '#facc15');
  pc.set(18, 13, '#0f172a');
  pc.polygon([[15, 15], [17, 15], [16, 17]], '#f59e0b');
  pc.applyOutline('#334155');
  return pc.toCanvas(1);
}

function buildRoboDogPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const run = frame === 1 ? 2 : 0;
  // Metalik kuyruk anteni
  pc.line(9, 20, 5, 14 - run, '#64748b', 1);
  pc.set(5, 13 - run, '#4ade80');
  // Gövde
  pc.rect(9, 17, 12, 7, '#94a3b8');
  pc.rect(10, 18, 10, 3, '#cbd5e1');
  pc.rect(13, 19, 4, 2, '#0284c7');
  // Robot kafa & yeşil LED göz
  pc.rect(18, 11, 9, 7, '#94a3b8');
  pc.rect(19, 12, 7, 3, '#e2e8f0');
  pc.rect(22, 13, 4, 3, '#0f172a');
  pc.rect(23, 14, 2, 1, '#4ade80');
  // Kulak plakası
  pc.rect(18, 9, 3, 3, '#38bdf8');
  // Hareketli metal bacaklar
  pc.rect(9 - run, 24, 3, 5, '#475569');
  pc.rect(18 + run, 24, 3, 5, '#475569');
  pc.applyOutline('#0f172a');
  return pc.toCanvas(1);
}

function buildFrostFairyPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const flap = frame === 1 ? -3 : 2;
  // Parlayan buz kanatları
  pc.polygon([[15, 16], [6, 8 + flap], [5, 17], [14, 20]], '#bae6fd');
  pc.polygon([[15, 18], [9, 21], [10, 26], [15, 22]], '#7dd3fc');
  // Mavi elbise & kafa
  pc.polygon([[15, 16], [21, 16], [22, 24], [14, 24]], '#0ea5e9');
  pc.ellipse(18, 12, 4, 4, '#ffe0cc');
  pc.ellipse(18, 10, 4.2, 2.5, '#38bdf8');
  pc.set(19, 12, '#0f172a');
  pc.set(17, 12, '#0f172a');
  // Küçük buz asası
  pc.line(21, 18, 26, 13, '#e0f2fe', 1);
  pc.rect(25, 11, 3, 3, '#ffffff');
  pc.applyOutline('#082f49');
  return pc.toCanvas(1);
}

function buildGoldenKoiPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const sw = frame === 1 ? 2 : -2;
  // Kıvrımlı altın kuyruk yüzgeci
  pc.polygon([[10, 16], [3, 10 + sw], [5, 16], [3, 22 + sw]], '#f97316');
  pc.line(10, 16, 4, 12 + sw, '#fef08a', 1);
  // Uzun altın-turuncu koi gövdesi
  pc.ellipse(17, 16, 8, 4.8, '#f59e0b');
  pc.ellipse(18, 15, 6.5, 3, '#facc15');
  // Kırmızı-beyaz koi desen lekeleri
  pc.rect(13, 13, 4, 3, '#ef4444');
  pc.rect(19, 14, 3, 2, '#ffffff');
  // Sırt & alt yüzgeç
  pc.polygon([[14, 11], [18, 7], [21, 12]], '#fde047');
  pc.polygon([[15, 20], [18, 24], [20, 20]], '#f97316');
  // Göz & bıyık
  pc.rect(22, 14, 2, 2, '#111827');
  pc.set(22, 14, '#ffffff');
  pc.line(25, 17, 28, 19 + (frame ? 1 : -1), '#fef08a', 1);
  pc.applyOutline('#78350f');
  return pc.toCanvas(1);
}

export function buildAllRingsRelicsAndNewPets() {
  const rings = {
    [ITEM_ID.RING_FORCE]: buildRing32({ outline: '#451a03', bandDark: '#a16207', bandMain: '#eab308', bandHi: '#fef08a', gemDark: '#1d4ed8', gemMain: '#38bdf8', gemHi: '#e0f2fe' }),
    [ITEM_ID.RING_WINDS]: buildRing32({ outline: '#082f49', bandDark: '#64748b', bandMain: '#cbd5e1', bandHi: '#ffffff', motif: 'wings' }),
    [ITEM_ID.RING_WATER]: buildRing32({ outline: '#082f49', bandDark: '#0369a1', bandMain: '#0ea5e9', bandHi: '#7dd3fc', gemDark: '#0284c7', gemMain: '#38bdf8', gemHi: '#ffffff' }),
    [ITEM_ID.RING_PHANTOM]: buildRing32({ outline: '#451a03', bandDark: '#a16207', bandMain: '#facc15', bandHi: '#fef9c3', motif: 'phantom' }),
    [ITEM_ID.RING_PRISM]: buildRing32({ outline: '#3b0764', bandDark: '#a16207', bandMain: '#facc15', bandHi: '#fef08a', motif: 'prism' }),
    [ITEM_ID.RING_SMITHING]: buildRing32({ outline: '#451a03', bandDark: '#475569', bandMain: '#94a3b8', bandHi: '#e2e8f0', gemDark: '#c2410c', gemMain: '#f97316', gemHi: '#fde047' }),
    [ITEM_ID.RING_SHRINKING]: buildRing32({ outline: '#1e083b', bandDark: '#4c1d95', bandMain: '#7c3aed', bandHi: '#c084fc', gemDark: '#701a75', gemMain: '#e879f9', gemHi: '#ffffff' }),
    [ITEM_ID.RING_NIGHT]: buildRing32({ outline: '#090212', bandDark: '#18181b', bandMain: '#3b0764', bandHi: '#7c3aed', motif: 'moon' }),
    [ITEM_ID.RING_FORTUNE]: buildRing32({ outline: '#052e16', bandDark: '#a16207', bandMain: '#eab308', bandHi: '#fef08a', motif: 'clover' }),
    [ITEM_ID.RING_VELOCITY]: buildRing32({ outline: '#0f172a', bandDark: '#334155', bandMain: '#94a3b8', bandHi: '#e2e8f0', motif: 'bolt' }),
  };

  const relics = {
    [ITEM_ID.RELIC_RICHES]: [buildRelic48('riches', 0), buildRelic48('riches', 1)],
    [ITEM_ID.RELIC_GROWTH]: [buildRelic48('growth', 0), buildRelic48('growth', 1)],
    [ITEM_ID.RELIC_WISDOM]: [buildRelic48('wisdom', 0), buildRelic48('wisdom', 1)],
    [ITEM_ID.RELIC_ARCHITECT]: [buildRelic48('architect', 0), buildRelic48('architect', 1)],
    [ITEM_ID.RELIC_SHADOWS]: [buildRelic48('shadows', 0), buildRelic48('shadows', 1)],
    [ITEM_ID.RELIC_FROST]: [buildRelic48('frost', 0), buildRelic48('frost', 1)],
    [ITEM_ID.RELIC_STORMS]: [buildRelic48('storms', 0), buildRelic48('storms', 1)],
    [ITEM_ID.RELIC_STARS]: [buildRelic48('stars', 0), buildRelic48('stars', 1)],
  };

  const newPets = {
    [ITEM_ID.PET_SHADOW_DRAGON]: [buildShadowDragonPet(0), buildShadowDragonPet(1)],
    [ITEM_ID.PET_ECTO_BUDDY]: [buildEctoBuddyPet(0), buildEctoBuddyPet(1)],
    [ITEM_ID.PET_BABY_KITSUNE]: [buildBabyKitsunePet(0), buildBabyKitsunePet(1)],
    [ITEM_ID.PET_CRYSTAL_GOLEM]: [buildCrystalGolemPet(0), buildCrystalGolemPet(1)],
    [ITEM_ID.PET_VOID_WISP]: [buildVoidWispPet(0), buildVoidWispPet(1)],
    [ITEM_ID.PET_MINI_SLIME]: [buildMiniSlimePet(0), buildMiniSlimePet(1)],
    [ITEM_ID.PET_MINI_ASTRONAUT]: [buildMiniAstronautPet(0), buildMiniAstronautPet(1)],
    [ITEM_ID.PET_BABY_OWL]: [buildBabyOwlPet(0), buildBabyOwlPet(1)],
    [ITEM_ID.PET_ROBO_DOG]: [buildRoboDogPet(0), buildRoboDogPet(1)],
    [ITEM_ID.PET_FROST_FAIRY]: [buildFrostFairyPet(0), buildFrostFairyPet(1)],
    [ITEM_ID.PET_GOLDEN_KOI_FLOAT]: [buildGoldenKoiPet(0), buildGoldenKoiPet(1)],
  };

  return { rings, relics, newPets };
}

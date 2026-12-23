import { ITEM_ID } from '../core/Constants.js';
import { PixelCanvas } from './PixelMatrix.js';

/**
 * 48×48 Kavisli Katmanlı Tüy Kanadı Üreticisi
 * Angel Wings, Golden Angel Wings, Phoenix Wings, Crimson Eagle Wings için
 * gerçek 6 kademeli ayrık tüy uçları, üst omuz kemeri, 4-5 ton gölgelendirme ve 1px koyu kontur çizer.
 */
function buildFeatheredWings48(pal, flapFrame = 0) {
  const pc = new PixelCanvas(48, 48);
  const cx = 23.5;

  // Kanat açısı & yüksekliği (0: normal, 1: orta açılış, 2: geniş çırpış)
  const liftY = flapFrame === 0 ? 0 : flapFrame === 1 ? -4 : -8;
  const spreadX = flapFrame === 0 ? 0 : flapFrame === 1 ? 2 : 4;

  // Sol kanadı çizip sağa tam simetrik aynalayacağız (x <= 23)
  // 6 kademeli uzun birincil tüyler (en dıştan en içe)
  const feathers = [
    { tipX: 4 - spreadX * 0.6, tipY: 13 + liftY, baseX: 20, baseY: 20, w: 3 },
    { tipX: 5 - spreadX * 0.5, tipY: 19 + liftY * 0.85, baseX: 20, baseY: 22, w: 3 },
    { tipX: 7 - spreadX * 0.4, tipY: 25 + liftY * 0.7, baseX: 20, baseY: 24, w: 3 },
    { tipX: 10 - spreadX * 0.25, tipY: 30 + liftY * 0.5, baseX: 20, baseY: 26, w: 2.5 },
    { tipX: 13 - spreadX * 0.1, tipY: 34 + liftY * 0.3, baseX: 21, baseY: 27, w: 2.5 },
    { tipX: 16, tipY: 37 + liftY * 0.15, baseX: 21, baseY: 28, w: 2 },
  ];

  // Alt gölge tüy katmanı (derin gölge)
  for (let i = feathers.length - 1; i >= 0; i--) {
    const f = feathers[i];
    const midX = (f.tipX + f.baseX) * 0.5 - 1;
    const midY = (f.tipY + f.baseY) * 0.5 + 1;
    pc.polygon(
      [
        [f.baseX, f.baseY - 1],
        [midX, midY - f.w],
        [f.tipX, f.tipY],
        [f.tipX + 2, f.tipY + 3],
        [midX + 1, midY + f.w],
        [f.baseX, f.baseY + 2],
      ],
      i >= 4 ? pal.deep : pal.shadow
    );
  }

  // Ana tüy gövdesi ve parlak tüy kenarları
  for (let i = 0; i < feathers.length; i++) {
    const f = feathers[i];
    const midX = (f.tipX + f.baseX) * 0.5;
    const midY = (f.tipY + f.baseY) * 0.5;
    pc.polygon(
      [
        [f.baseX, f.baseY - 1],
        [midX, midY - f.w + 0.6],
        [f.tipX + 1, f.tipY + 0.5],
        [midX + 1, midY + f.w - 1.2],
        [f.baseX, f.baseY + 1],
      ],
      i % 2 === 0 ? pal.main : pal.mid
    );
    // Üst kenar parlak ışık (highlight) ve tüy ayrım çizgisi
    pc.curve(f.baseX, f.baseY - 1, midX, midY - f.w + 0.5, f.tipX + 1, f.tipY + 0.5, pal.highlight, 1, 16);
    pc.curve(f.baseX, f.baseY + 1, midX + 1, midY + f.w - 0.5, f.tipX + 2, f.tipY + 2, pal.sep, 1, 14);
  }

  // İkincil üst tüy örtüsü (omuz kemeri + katmanlı üst tüyler)
  pc.curve(21, 19, 13, 12 + liftY, 5 - spreadX * 0.5, 13 + liftY, pal.highlight, 3, 20);
  pc.curve(21, 20, 14, 15 + liftY * 0.9, 8 - spreadX * 0.3, 16 + liftY * 0.9, pal.main, 2, 18);
  pc.curve(21, 22, 15, 19 + liftY * 0.7, 11, 22 + liftY * 0.6, pal.mid, 2, 16);

  // Eğer ateş/altın kanatsa tüy uçlarına ekstra parlama pikseli
  if (pal.tipAccent) {
    for (let i = 0; i < 4; i++) {
      const f = feathers[i];
      pc.set(f.tipX + 1, f.tipY + 1, pal.tipAccent);
      pc.set(f.tipX + 2, f.tipY + 1, pal.tipAccent);
    }
  }
  if (pal.starDots) {
    for (let i = 0; i < 4; i++) {
      const f = feathers[i];
      const sx = Math.round((f.tipX + f.baseX) * 0.5);
      const sy = Math.round((f.tipY + f.baseY) * 0.5);
      pc.set(sx, sy, (i + flapFrame) % 2 === 0 ? '#ffffff' : '#fef08a');
    }
  }

  // Sağ kanada simetrik aynala
  pc.mirrorHorizontal(cx);

  // Orta sırt kemeri / altın bağlantı tokası
  pc.ellipse(23.5, 22, 3.2, 3.2, pal.claspDark);
  pc.ellipse(23.5, 21.5, 2.2, 2.2, pal.claspMain);
  pc.set(23, 20, pal.claspHi);
  pc.set(24, 20, pal.claspHi);

  // 1px koyu piksel dış kontur
  pc.applyOutline(pal.outline);
  return pc.toCanvas(1);
}

/**
 * 48×48 Şeytan / Nightmare Kanadı Üreticisi
 * Kavisli kemik kaburga iskeleti, sivri üst mahmuz, gerili membran, keskin tırtıklı alt kenar.
 */
function buildDevilWings48(pal, flapFrame = 0) {
  const pc = new PixelCanvas(48, 48);
  const cx = 23.5;

  const liftY = flapFrame === 0 ? 0 : flapFrame === 1 ? -4 : -8;
  const spread = flapFrame === 0 ? 0 : flapFrame === 1 ? 2 : 4;

  const shoulder = [21, 21];
  const elbow = [14 - spread * 0.2, 13 + liftY * 0.8];
  const tip1 = [3 - spread * 0.6, 12 + liftY];
  const tip2 = [5 - spread * 0.5, 24 + liftY * 0.7];
  const tip3 = [11 - spread * 0.2, 33 + liftY * 0.4];
  const tip4 = [17, 36 + liftY * 0.2];
  const notch1 = [10, 21 + liftY * 0.65];
  const notch2 = [14, 28 + liftY * 0.45];
  const notch3 = [19, 30 + liftY * 0.25];

  // 1. Membran parçaları (3 bölme — koyu -> ana -> parlama tonları)
  pc.polygon([shoulder, elbow, tip1, tip2, notch1], pal.memMain);
  pc.polygon([shoulder, elbow, tip2, notch1, tip3, notch2], pal.memShadow);
  pc.polygon([shoulder, notch2, tip3, tip4, notch3], pal.memDeep);

  // Membran içi hafif kırmızı/mor parlama şeritleri
  pc.curve(shoulder[0] - 2, shoulder[1] + 1, elbow[0] - 1, elbow[1] + 5, tip1[0] + 4, tip1[1] + 5, pal.memHi, 1, 14);
  pc.curve(shoulder[0] - 2, shoulder[1] + 3, 12, 22 + liftY * 0.6, tip2[0] + 3, tip2[1] - 2, pal.memHi, 1, 14);

  // Eğer Nightmare Devil Wings ise uçlara mor/kızıl karanlık alev dilleri ekle
  if (pal.flameTip) {
    for (const pt of [tip1, tip2, tip3]) {
      pc.polygon(
        [
          [pt[0], pt[1]],
          [pt[0] - 2, pt[1] + 2],
          [pt[0] + 2, pt[1] + 4],
        ],
        pal.flameTip
      );
      pc.set(pt[0], pt[1] + 1, pal.flameCore);
    }
  }

  // 2. Kavisli siyah/bordo kemik iskelet kaburgaları ve üst sivri mahmuz
  pc.curve(shoulder[0], shoulder[1], elbow[0] + 1, elbow[1] - 1, tip1[0], tip1[1], pal.boneMain, 2, 20);
  pc.curve(elbow[0], elbow[1], (elbow[0] + tip2[0]) * 0.5, (elbow[1] + tip2[1]) * 0.5, tip2[0], tip2[1], pal.boneDark, 1, 16);
  pc.curve(elbow[0] + 1, elbow[1] + 1, (elbow[0] + tip3[0]) * 0.5, (elbow[1] + tip3[1]) * 0.5, tip3[0], tip3[1], pal.boneDark, 1, 16);
  pc.line(shoulder[0], shoulder[1] + 2, tip4[0], tip4[1], pal.boneDark, 1);

  // Üst sivri mahmuz (claw spur)
  pc.line(elbow[0], elbow[1], elbow[0] - 2, elbow[1] - 5, pal.boneHi, 1);
  pc.set(elbow[0] - 2, elbow[1] - 6, pal.boneHi);

  // Kemik üstü hafif ışık çizgisi
  pc.curve(shoulder[0], shoulder[1] - 1, elbow[0], elbow[1] - 1, tip1[0] + 2, tip1[1], pal.boneHi, 1, 14);

  pc.mirrorHorizontal(cx);

  // Merkez omurga bağlantısı
  pc.ellipse(23.5, 22, 3, 3.5, pal.boneDark);
  pc.ellipse(23.5, 21.5, 1.8, 2, pal.memMain);

  pc.applyOutline(pal.outline);
  return pc.toCanvas(1);
}

/**
 * 48×48 3 Karelik Dalgalanan Pelerin Üreticisi (Cosmic Cape, Royal Cape, Moderator Cape)
 */
function buildCape48(pal, waveFrame = 0) {
  const pc = new PixelCanvas(48, 48);
  const sway = waveFrame === 0 ? 0 : waveFrame === 1 ? -3 : -6;
  const lift = waveFrame === 0 ? 0 : waveFrame === 1 ? -2 : -3;

  // Pelerin ana kumaşı (omuzdan aşağı genişleyen dalgalı siluet)
  pc.polygon(
    [
      [17, 17],
      [30, 17],
      [32 + sway * 0.5, 30 + lift * 0.5],
      [30 + sway, 41 + lift],
      [24 + sway * 0.85, 39 + lift],
      [18 + sway, 42 + lift],
      [11 + sway, 39 + lift],
      [14 + sway * 0.5, 28 + lift * 0.5],
    ],
    pal.main
  );

  // Kumaş kıvrım gölgeleri (3 ton)
  pc.polygon(
    [
      [18, 18],
      [22, 18],
      [19 + sway * 0.8, 40 + lift],
      [13 + sway * 0.9, 38 + lift],
    ],
    pal.shadow
  );
  pc.polygon(
    [
      [25, 18],
      [29, 18],
      [29 + sway * 0.85, 39 + lift],
      [25 + sway * 0.75, 38 + lift],
    ],
    pal.highlight
  );

  // Alt ve yan kenar altın/yıldız bordür
  pc.line(11 + sway, 38 + lift, 18 + sway, 41 + lift, pal.trim, 2);
  pc.line(18 + sway, 41 + lift, 24 + sway * 0.85, 38 + lift, pal.trim, 2);
  pc.line(24 + sway * 0.85, 38 + lift, 30 + sway, 40 + lift, pal.trim, 2);

  // Omuz yakası / kürk / altın toka
  pc.rect(16, 16, 15, 3, pal.collar);
  pc.rect(22, 16, 3, 3, pal.clasp);

  // Özel pelerin desenleri (Cosmic yıldızları / Royal amblem / Mod amblemi)
  if (pal.stars) {
    const starCoords = [
      [18 + sway * 0.4, 24],
      [25 + sway * 0.5, 27],
      [16 + sway * 0.7, 32],
      [22 + sway * 0.65, 34],
      [27 + sway * 0.75, 33],
      [21 + sway * 0.3, 22],
    ];
    starCoords.forEach(([sx, sy], i) => {
      const bright = (i + waveFrame) % 2 === 0;
      pc.set(sx, sy, bright ? '#ffffff' : '#38bdf8');
      if (bright) {
        pc.set(sx + 1, sy, '#c084fc');
      }
    });
  } else if (pal.emblemColor) {
    const ex = Math.round(22 + sway * 0.45);
    const ey = 28;
    pc.polygon([[ex, ey - 3], [ex + 3, ey], [ex, ey + 3], [ex - 3, ey]], pal.emblemColor);
    pc.set(ex, ey, '#ffffff');
  }
  if (pal.highCollar) {
    // Yüksek dik vampir yakası
    pc.polygon([[15, 17], [13, 10], [18, 16]], pal.collar);
    pc.polygon([[32, 17], [34, 10], [29, 16]], pal.collar);
    pc.line(14, 11, 17, 16, pal.trim, 1);
    pc.line(33, 11, 30, 16, pal.trim, 1);
  }
  if (pal.riftEdge) {
    // Kenarları enerji gibi dağılan boyut parçacıkları
    const off = waveFrame === 1 ? 2 : 0;
    pc.rect(9 + sway, 37 + lift + off, 2, 2, pal.trim);
    pc.rect(15 + sway, 43 + lift - off, 2, 2, pal.clasp);
    pc.rect(26 + sway, 42 + lift + off, 2, 2, pal.trim);
    pc.rect(32 + sway, 38 + lift - off, 2, 2, pal.clasp);
  }

  pc.applyOutline(pal.outline);
  return pc.toCanvas(1);
}

/**
 * 48×48 Detaylı Çift Tüplü Jetpack (Idle & Boost 2 kare)
 */
function buildJetpack48(boosting = false, isCyber = false) {
  const pc = new PixelCanvas(48, 48);

  if (isCyber) {
    // #220 Cyber Thruster Pack: mat siyah siber şasi + neon turkuaz-mor plazma nozulları
    pc.rect(18, 17, 12, 12, '#18181b');
    pc.rect(20, 19, 8, 8, '#27272a');
    pc.rect(22, 21, 4, 4, '#22d3ee');
    pc.set(23, 22, '#ffffff');
    // Yan açılı itici kanatçıklar
    pc.polygon([[13, 14], [19, 17], [19, 31], [12, 29]], '#18181b');
    pc.polygon([[35, 14], [29, 17], [29, 31], [36, 29]], '#18181b');
    for (const tx of [12, 29]) {
      pc.rect(tx + 1, 16, 5, 14, '#27272a');
      pc.line(tx + 2, 16, tx + 2, 29, '#a855f7', 1);
      pc.line(tx + 4, 17, tx + 4, 28, '#22d3ee', 1);
      pc.rect(tx + 1, 30, 5, 3, '#0f172a');
      if (boosting) {
        pc.polygon([[tx + 1, 33], [tx + 6, 33], [tx + 3.5, 46]], '#7c3aed');
        pc.polygon([[tx + 1.5, 33], [tx + 5.5, 33], [tx + 3.5, 43]], '#22d3ee');
        pc.polygon([[tx + 2.2, 33], [tx + 4.8, 33], [tx + 3.5, 39]], '#ffffff');
      }
    }
    pc.applyOutline('#020617');
    return pc.toCanvas(1);
  }

  // #219 Classic Jetpack: çift metalik yakıt tüpü, kırmızı şerit + turuncu-sarı alev
  pc.rect(19, 19, 10, 9, '#334155');
  pc.rect(21, 20, 6, 7, '#64748b');
  pc.rect(22, 22, 4, 3, '#38bdf8');
  for (const tx of [13, 28]) {
    pc.rect(tx, 15, 7, 17, '#64748b');
    pc.rect(tx + 1, 14, 5, 19, '#94a3b8');
    pc.rect(tx + 1, 15, 2, 16, '#e2e8f0');
    pc.rect(tx + 5, 15, 1, 16, '#334155');
    pc.rect(tx + 1, 18, 5, 2, '#dc2626');
    pc.rect(tx + 1, 18, 2, 2, '#f87171');
    pc.rect(tx + 1, 26, 5, 2, '#dc2626');
    pc.rect(tx + 1, 32, 5, 3, '#1e293b');
    pc.rect(tx + 2, 32, 3, 2, '#475569');
    if (boosting) {
      pc.polygon([[tx + 1, 35], [tx + 6, 35], [tx + 3.5, 45]], '#ef4444');
      pc.polygon([[tx + 1.5, 35], [tx + 5.5, 35], [tx + 3.5, 43]], '#f97316');
      pc.polygon([[tx + 2, 35], [tx + 5, 35], [tx + 3.5, 40]], '#fde047');
      pc.rect(tx + 3, 35, 1, 3, '#ffffff');
    }
  }
  pc.applyOutline('#0f172a');
  return pc.toCanvas(1);
}

/**
 * 48×48 Çok Renkli Katmanlı Tüy Kanadı (Prism Rainbow & Tropical Parrot Wings)
 */
function buildMultiColorFeatheredWings48(bandColors, outline, flapFrame = 0) {
  const pc = new PixelCanvas(48, 48);
  const cx = 23.5;
  const liftY = flapFrame === 0 ? 0 : flapFrame === 1 ? -4 : -8;
  const spreadX = flapFrame === 0 ? 0 : flapFrame === 1 ? 2 : 4;

  const feathers = [
    { tipX: 4 - spreadX * 0.6, tipY: 12 + liftY, baseX: 20, baseY: 20, w: 3 },
    { tipX: 5 - spreadX * 0.5, tipY: 18 + liftY * 0.85, baseX: 20, baseY: 22, w: 3 },
    { tipX: 7 - spreadX * 0.4, tipY: 24 + liftY * 0.7, baseX: 20, baseY: 24, w: 3 },
    { tipX: 10 - spreadX * 0.25, tipY: 29 + liftY * 0.5, baseX: 20, baseY: 26, w: 2.5 },
    { tipX: 13 - spreadX * 0.1, tipY: 33 + liftY * 0.3, baseX: 21, baseY: 27, w: 2.5 },
    { tipX: 16, tipY: 36 + liftY * 0.15, baseX: 21, baseY: 28, w: 2 },
  ];

  for (let i = feathers.length - 1; i >= 0; i--) {
    const f = feathers[i];
    const col = bandColors[i % bandColors.length];
    const midX = (f.tipX + f.baseX) * 0.5;
    const midY = (f.tipY + f.baseY) * 0.5;
    pc.polygon(
      [
        [f.baseX, f.baseY - 1],
        [midX, midY - f.w],
        [f.tipX, f.tipY],
        [f.tipX + 2, f.tipY + 3],
        [midX + 1, midY + f.w],
        [f.baseX, f.baseY + 2],
      ],
      col
    );
    pc.curve(f.baseX, f.baseY - 1, midX, midY - f.w + 0.5, f.tipX + 1, f.tipY + 0.5, '#ffffff', 1, 14);
  }

  pc.curve(21, 19, 13, 12 + liftY, 5 - spreadX * 0.5, 13 + liftY, bandColors[0], 3, 18);
  pc.mirrorHorizontal(cx);
  pc.ellipse(23.5, 22, 3, 3, '#facc15');
  pc.set(23, 21, '#ffffff');
  pc.applyOutline(outline);
  return pc.toCanvas(1);
}

/**
 * #209 Frost Crystal Wings: 48×48 fasetli buz mavisi kristal prizma kanatları
 */
function buildCrystalWings48(flapFrame = 0) {
  const pc = new PixelCanvas(48, 48);
  const cx = 23.5;
  const liftY = flapFrame === 0 ? 0 : flapFrame === 1 ? -4 : -8;
  const spread = flapFrame === 0 ? 0 : flapFrame === 1 ? 2 : 4;

  const shards = [
    [[20, 20], [11 - spread * 0.3, 11 + liftY], [3 - spread * 0.6, 12 + liftY], [12, 18 + liftY * 0.6]],
    [[20, 22], [11 - spread * 0.2, 19 + liftY * 0.7], [4 - spread * 0.5, 22 + liftY * 0.6], [13, 25 + liftY * 0.4]],
    [[20, 25], [12, 26 + liftY * 0.4], [8 - spread * 0.3, 32 + liftY * 0.3], [16, 30 + liftY * 0.2]],
    [[21, 27], [15, 31 + liftY * 0.2], [14, 37 + liftY * 0.1], [19, 34]],
  ];

  shards.forEach((pts, idx) => {
    pc.polygon(pts, idx % 2 === 0 ? '#38bdf8' : '#0284c7');
    pc.line(pts[0][0], pts[0][1], pts[2][0], pts[2][1], '#e0f2fe', 1);
    pc.set(pts[2][0] + 1, pts[2][1], '#ffffff');
  });

  pc.mirrorHorizontal(cx);
  pc.polygon([[23.5, 18], [26.5, 22], [23.5, 26], [20.5, 22]], '#bae6fd');
  pc.set(23, 21, '#ffffff');
  pc.applyOutline('#082f49');
  return pc.toCanvas(1);
}

/**
 * #211 Aurora Fairy Wings & #216 Monarch Butterfly Wings: 48×48 çift loplu zarif peri/kelebek kanadı
 */
function buildButterflyFairyWings48(pal, flapFrame = 0) {
  const pc = new PixelCanvas(48, 48);
  const cx = 23.5;
  const liftY = flapFrame === 0 ? 0 : flapFrame === 1 ? -4 : -7;
  const spread = flapFrame === 0 ? 0 : flapFrame === 1 ? 2 : 3;

  // Üst büyük kanat lobu
  pc.polygon(
    [
      [21, 22],
      [14, 12 + liftY],
      [5 - spread, 10 + liftY],
      [4 - spread, 18 + liftY * 0.7],
      [11, 24 + liftY * 0.4],
    ],
    pal.upper
  );
  // İç parlak geçiş katmanı
  pc.polygon(
    [
      [20, 22],
      [14, 15 + liftY * 0.9],
      [8 - spread * 0.6, 14 + liftY * 0.9],
      [9, 21 + liftY * 0.5],
    ],
    pal.inner
  );
  // Alt zarif kanat lobu
  pc.polygon(
    [
      [21, 24],
      [11, 25 + liftY * 0.3],
      [9 - spread * 0.4, 34 + liftY * 0.2],
      [16, 36 + liftY * 0.1],
      [20, 30],
    ],
    pal.lower
  );

  // Damarlar & kenar beyaz noktaları
  pc.curve(21, 22, 13, 16 + liftY * 0.8, 6 - spread, 12 + liftY, pal.vein, 1, 14);
  pc.curve(21, 24, 14, 28 + liftY * 0.3, 11 - spread * 0.3, 33 + liftY * 0.2, pal.vein, 1, 12);
  pc.set(7 - spread, 12 + liftY, pal.dot);
  pc.set(6 - spread, 16 + liftY * 0.8, pal.dot);
  pc.set(11 - spread * 0.3, 32 + liftY * 0.2, pal.dot);
  pc.set(14, 18 + liftY * 0.7, '#ffffff');

  pc.mirrorHorizontal(cx);
  pc.ellipse(23.5, 23, 2.2, 3.5, pal.vein);
  pc.set(23, 21, '#ffffff');
  pc.applyOutline(pal.outline);
  return pc.toCanvas(1);
}

/**
 * #213 Cyber Mech Wings: 48×48 titanyum mekanik kollar + parlayan neon camgöbeği plazma bıçakları
 */
function buildCyberMechWings48(flapFrame = 0) {
  const pc = new PixelCanvas(48, 48);
  const cx = 23.5;
  const liftY = flapFrame === 0 ? 0 : flapFrame === 1 ? -4 : -8;
  const spread = flapFrame === 0 ? 0 : flapFrame === 1 ? 2 : 4;

  // Parlayan 4 neon camgöbeği plazma bıçağı
  const blades = [
    [[17, 17 + liftY * 0.4], [3 - spread * 0.6, 11 + liftY], [6 - spread * 0.5, 16 + liftY * 0.8], [18, 20 + liftY * 0.3]],
    [[18, 20 + liftY * 0.3], [4 - spread * 0.5, 20 + liftY * 0.6], [7 - spread * 0.4, 24 + liftY * 0.5], [18, 24]],
    [[18, 23], [7 - spread * 0.3, 28 + liftY * 0.3], [10 - spread * 0.2, 32 + liftY * 0.2], [19, 27]],
    [[19, 26], [12, 34 + liftY * 0.1], [15, 37], [20, 29]],
  ];
  for (const b of blades) {
    pc.polygon(b, '#06b6d4');
    pc.line(b[0][0], b[0][1], b[1][0], b[1][1], '#cffafe', 1);
    pc.set(b[1][0] + 1, b[1][1] + 1, '#ffffff');
  }

  // Titanyum mekanik üst kol + eklemler
  pc.curve(21, 21, 14, 13 + liftY * 0.7, 7 - spread * 0.4, 11 + liftY, '#64748b', 3, 18);
  pc.curve(21, 20, 14, 13 + liftY * 0.7, 8 - spread * 0.4, 11 + liftY, '#cbd5e1', 1, 16);
  pc.rect(13, 13 + Math.round(liftY * 0.7), 3, 3, '#a855f7');
  pc.rect(18, 19, 3, 6, '#334155');

  pc.mirrorHorizontal(cx);
  pc.rect(21, 19, 6, 8, '#1e293b');
  pc.rect(22, 21, 4, 4, '#22d3ee');
  pc.set(23, 22, '#ffffff');
  pc.applyOutline('#020617');
  return pc.toCanvas(1);
}

/**
 * #217 Void Rift Wings: 48×48 gövdeden hafif ayrı süzülen kırık siyah-mor boyut yarığı kanatları
 */
function buildVoidRiftWings48(flapFrame = 0) {
  const pc = new PixelCanvas(48, 48);
  const cx = 23.5;
  const liftY = flapFrame === 0 ? 0 : flapFrame === 1 ? -4 : -7;
  const gap = flapFrame === 2 ? 2 : 0;

  // 4 ayrı süzülen kırık obsidyen-mor boyut parçası (aralarında mor enerji boşluğu!)
  const shards = [
    [[16 - gap, 17 + liftY * 0.5], [10 - gap, 10 + liftY], [3 - gap, 11 + liftY], [8 - gap, 17 + liftY * 0.7]],
    [[17 - gap, 22 + liftY * 0.3], [9 - gap, 19 + liftY * 0.6], [4 - gap, 24 + liftY * 0.5], [12 - gap, 26 + liftY * 0.3]],
    [[18 - gap, 27], [11 - gap, 28 + liftY * 0.2], [8 - gap, 34 + liftY * 0.1], [15 - gap, 33]],
    [[19, 31], [15, 35], [16, 40], [20, 36]],
  ];

  for (const s of shards) {
    pc.polygon(s, '#18181b');
    pc.line(s[0][0], s[0][1], s[1][0], s[1][1], '#a855f7', 1);
    pc.line(s[1][0], s[1][1], s[2][0], s[2][1], '#e879f9', 1);
    pc.set(s[2][0] + 1, s[2][1], '#ffffff');
  }
  // Yarıktan sızan mor enerji kıvılcımları
  pc.set(19, 20 + Math.round(liftY * 0.3), '#c084fc');
  pc.set(18, 25, '#e879f9');

  pc.mirrorHorizontal(cx);
  pc.ellipse(23.5, 22, 2.5, 3, '#581c87');
  pc.set(23, 21, '#f3e8ff');
  pc.applyOutline('#090212');
  return pc.toCanvas(1);
}

/**
 * #218 Steampunk Gear Wings: 48×48 bronz borular, bakır kanatlar ve 3 kare dönen altın dişli çarklar
 */
function buildSteamWings48(flapFrame = 0) {
  const pc = new PixelCanvas(48, 48);
  const cx = 23.5;
  const liftY = flapFrame === 0 ? 0 : flapFrame === 1 ? -4 : -7;
  const spread = flapFrame === 0 ? 0 : flapFrame === 1 ? 2 : 3;

  // Kanat yelken kumaşı (krem-bakır)
  pc.polygon([[20, 21], [13, 14 + liftY * 0.8], [4 - spread, 15 + liftY], [6 - spread, 25 + liftY * 0.6], [14, 31 + liftY * 0.3], [20, 27]], '#92400e');
  pc.polygon([[19, 22], [13, 16 + liftY * 0.8], [6 - spread, 17 + liftY], [8 - spread, 24 + liftY * 0.6], [15, 29 + liftY * 0.3]], '#d97706');
  // Bronz boru iskelet
  pc.curve(21, 20, 13, 12 + liftY * 0.8, 4 - spread, 14 + liftY, '#78350f', 3, 18);
  pc.curve(21, 20, 13, 12 + liftY * 0.8, 5 - spread, 14 + liftY, '#fbbf24', 1, 16);
  pc.line(19, 22, 6 - spread, 25 + liftY * 0.6, '#78350f', 2);
  pc.line(19, 25, 13, 32 + liftY * 0.3, '#78350f', 2);

  // Dönen altın dişli çark (omuz ekleminde 3 kare açı değişimi)
  const gx = 15;
  const gy = 19 + Math.round(liftY * 0.5);
  pc.ellipse(gx, gy, 3.2, 3.2, '#eab308');
  pc.ellipse(gx, gy, 1.4, 1.4, '#451a03');
  const toothOffsets = flapFrame === 1 ? [[3, 3], [-3, -3], [3, -3], [-3, 3]] : [[4, 0], [-4, 0], [0, 4], [0, -4]];
  for (const [dx, dy] of toothOffsets) pc.set(gx + dx, gy + dy, '#fef08a');

  pc.mirrorHorizontal(cx);
  pc.rect(20, 18, 8, 9, '#78350f');
  pc.ellipse(23.5, 22, 2.5, 2.5, '#facc15');
  pc.set(23, 21, '#ffffff');
  pc.applyOutline('#261004');
  return pc.toCanvas(1);
}

// ==================== 5 ANİMASYONLU 32×32 EVCİL HAYVAN (PET) ====================

function buildDragonPetWithPalette(pal, frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const wingUp = frame === 1 ? -4 : 2;

  // Arka kanat
  pc.polygon([[12, 14], [4, 7 + wingUp], [6, 15 + wingUp * 0.5], [12, 18]], pal.wingBack);
  pc.line(12, 14, 4, 7 + wingUp, pal.bone, 1);

  // Kuyruk
  pc.curve(11, 21, 5, 23, 3, 18 + (frame === 1 ? -1 : 1), pal.dark, 2, 12);
  pc.polygon([[2, 17], [5, 16], [3, 20]], pal.horn);

  // Gövde & karın pulları
  pc.ellipse(15, 19, 5, 4.5, pal.body);
  pc.ellipse(16, 20, 3, 3, pal.belly);
  pc.rect(15, 19, 2, 1, pal.bellyHi);
  pc.rect(15, 21, 2, 1, pal.bellyHi);

  // Kafa & boynuzlar
  pc.ellipse(20, 12, 5.5, 4.5, pal.main);
  pc.ellipse(21, 11, 3.5, 2.5, pal.hi);
  pc.rect(24, 11, 4, 4, pal.main);
  pc.set(27, 12, '#111827');
  pc.line(18, 8, 15, 4, pal.hornHi, 1);
  pc.line(21, 8, 19, 4, pal.horn, 1);
  pc.rect(21, 10, 3, 3, pal.eye);
  pc.rect(22, 11, 1, 2, '#111827');

  // Ön kanat
  pc.polygon([[15, 16], [7, 9 + wingUp], [9, 17 + wingUp * 0.5], [15, 20]], pal.hi);
  pc.line(15, 16, 7, 9 + wingUp, pal.bone, 1);

  pc.rect(13, 23, 2, 3, pal.dark);
  pc.rect(18, 23, 2, 3, pal.dark);

  pc.applyOutline(pal.outline);
  return pc.toCanvas(1);
}

function buildMiniDragonPet(frame = 0) {
  return buildDragonPetWithPalette({
    outline: '#1a0505', bone: '#450a0a', wingBack: '#7f1d1d', dark: '#991b1b',
    body: '#b91c1c', main: '#dc2626', hi: '#ef4444',
    belly: '#f59e0b', bellyHi: '#fef08a', horn: '#facc15', hornHi: '#fef08a', eye: '#fef08a',
  }, frame);
}

function buildGoldenDragonPet(frame = 0) {
  return buildDragonPetWithPalette({
    outline: '#451a03', bone: '#713f12', wingBack: '#a16207', dark: '#b45309',
    body: '#ca8a04', main: '#eab308', hi: '#facc15',
    belly: '#fef08a', bellyHi: '#ffffff', horn: '#38bdf8', hornHi: '#bae6fd', eye: '#38bdf8',
  }, frame);
}

function buildFrostDragonPet(frame = 0) {
  return buildDragonPetWithPalette({
    outline: '#082f49', bone: '#075985', wingBack: '#0369a1', dark: '#0284c7',
    body: '#0ea5e9', main: '#38bdf8', hi: '#7dd3fc',
    belly: '#e0f2fe', bellyHi: '#ffffff', horn: '#ffffff', hornHi: '#e0f2fe', eye: '#fef08a',
  }, frame);
}

function buildPhoenixChickPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const flap = frame === 1 ? -3 : 2;

  // Alevli kuyruk tüyleri
  pc.polygon([[10, 18], [3, 13 + flap * 0.5], [5, 20], [11, 21]], '#ef4444');
  pc.polygon([[10, 19], [5, 16], [7, 21]], '#facc15');

  // Yuvarlak sıcak alev gövdesi
  pc.ellipse(16, 17, 6.5, 6, '#f97316');
  pc.ellipse(17, 16, 4.5, 4, '#fb923c');
  pc.ellipse(17, 19, 3.5, 2.5, '#fde047');

  // Tepe alev ibiği (2 kare animasyonlu)
  pc.polygon([[15, 11], [17 + (frame ? 1 : -1), 5], [20, 11]], '#ef4444');
  pc.polygon([[16, 11], [17, 7], [19, 11]], '#fde047');

  // Küçük ateş kanadı
  pc.polygon([[14, 16], [8, 12 + flap], [11, 19 + flap * 0.4], [16, 19]], '#fde047');

  // Büyük sevimli gözler & gaga
  pc.rect(19, 14, 3, 3, '#111827');
  pc.set(19, 14, '#ffffff');
  pc.polygon([[22, 16], [26, 17], [22, 19]], '#facc15');
  pc.set(24, 17, '#fef08a');

  pc.applyOutline('#431407');
  return pc.toCanvas(1);
}

function buildFloatingGhostPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const wave = frame === 1 ? 1 : -1;

  // Dalgalı hayalet gövdesi
  pc.ellipse(16, 14, 7.5, 7.5, '#e0f2fe');
  pc.rect(9, 14, 15, 8, '#e0f2fe');
  // Parlama & buz mavisi gölge
  pc.ellipse(14, 11, 3.5, 3, '#ffffff');
  pc.rect(10, 18, 13, 4, '#bae6fd');

  // Dalgalı alt etek uçları
  pc.polygon([[9, 21], [11 + wave, 26], [14, 21]], '#bae6fd');
  pc.polygon([[14, 21], [16 + wave, 27], [19, 21]], '#bae6fd');
  pc.polygon([[19, 21], [22 + wave, 26], [23, 21]], '#bae6fd');

  // Sevimli kocaman gözler + yanak allığı
  pc.rect(13, 13, 3, 4, '#0f172a');
  pc.set(13, 13, '#ffffff');
  pc.rect(19, 13, 3, 4, '#0f172a');
  pc.set(19, 13, '#ffffff');
  pc.rect(11, 17, 2, 1, '#f472b6');
  pc.rect(22, 17, 2, 1, '#f472b6');
  // Minik "o" ağız
  pc.rect(16, 17, 2, 2, '#334155');

  pc.applyOutline('#38bdf8');
  return pc.toCanvas(1);
}

function buildCyberDronePet(frame = 0) {
  const pc = new PixelCanvas(32, 32);

  // Üst anten & dönen pervane ışığı
  pc.line(16, 10, 16, 5, '#94a3b8', 1);
  pc.rect(15, 4, 3, 2, frame === 1 ? '#22d3ee' : '#c084fc');
  pc.rect(7 + (frame ? 2 : 0), 9, 18 - (frame ? 4 : 0), 2, '#7dd3fc');

  // Fütüristik küresel metal şasi
  pc.ellipse(16, 16, 7.5, 6, '#334155');
  pc.ellipse(16, 15, 6.5, 4.5, '#64748b');
  pc.rect(12, 11, 8, 2, '#cbd5e1');

  // Siyah vizör ekranı & parlayan turkuaz tarama gözü
  pc.rect(11, 14, 11, 5, '#020617');
  const eyeX = frame === 1 ? 17 : 13;
  pc.rect(eyeX, 15, 4, 3, '#22d3ee');
  pc.rect(eyeX + 1, 16, 2, 1, '#ffffff');

  // Alt itici halka & tarama ışığı
  pc.rect(12, 22, 8, 2, '#0284c7');
  pc.polygon([[13, 24], [19, 24], [22, 29], [10, 29]], frame === 1 ? 'rgba(34,211,238,0.45)' : 'rgba(56,189,248,0.28)');

  pc.applyOutline('#0f172a');
  return pc.toCanvas(1);
}

function buildShadowCatPet(frame = 0) {
  const pc = new PixelCanvas(32, 32);
  const hop = frame === 1 ? -2 : 0;

  // Dik kıvrık siyah kedi kuyruğu
  pc.curve(9, 23 + hop, 4, 20 + hop, 6, 12 + hop, '#1e1b4b', 2, 12);
  pc.set(6, 12 + hop, '#7c3aed');

  // Gövde
  pc.ellipse(14, 22 + hop, 5.5, 4, '#18181b');
  pc.ellipse(14, 21 + hop, 4, 2.5, '#27272a');

  // Kafa & sivri kulaklar
  pc.ellipse(19, 15 + hop, 5.5, 4.5, '#18181b');
  pc.polygon([[15, 12 + hop], [16, 6 + hop], [19, 11 + hop]], '#18181b');
  pc.polygon([[20, 11 + hop], [23, 6 + hop], [24, 12 + hop]], '#18181b');
  // Mor kulak içi
  pc.set(16, 9 + hop, '#9333ea');
  pc.set(22, 9 + hop, '#9333ea');

  // Parlayan gece moru kedi gözleri & minik burun
  pc.rect(17, 14 + hop, 2, 2, '#c084fc');
  pc.set(17, 14 + hop, '#ffffff');
  pc.rect(21, 14 + hop, 2, 2, '#c084fc');
  pc.set(21, 14 + hop, '#ffffff');
  pc.set(20, 17 + hop, '#f472b6');

  // Patiler (zıplarken açık, yerde dik)
  const legSpread = frame === 1 ? 2 : 0;
  pc.rect(10 - legSpread, 25 + hop, 3, 4, '#18181b');
  pc.rect(17 + legSpread, 25 + hop, 3, 4, '#18181b');
  pc.set(11 - legSpread, 28 + hop, '#7c3aed');
  pc.set(18 + legSpread, 28 + hop, '#7c3aed');

  pc.applyOutline('#09090b');
  return pc.toCanvas(1);
}

export function buildAllWingsAndPets() {
  const wings = {};

  // 1. Angel Wings (48×48, 3 kare)
  const angelPal = {
    outline: '#334155', highlight: '#ffffff', main: '#f8fafc', mid: '#e0f2fe',
    shadow: '#bae6fd', deep: '#7dd3fc', sep: '#94a3b8',
    claspDark: '#854d0e', claspMain: '#eab308', claspHi: '#fef9c3',
  };
  wings[ITEM_ID.ANGEL_WINGS] = [0, 1, 2].map((f) => buildFeatheredWings48(angelPal, f));

  // 2. Golden Angel Wings (48×48, 3 kare)
  const goldAngelPal = {
    outline: '#713f12', highlight: '#ffffff', main: '#fef9c3', mid: '#fde047',
    shadow: '#eab308', deep: '#ca8a04', sep: '#a16207', tipAccent: '#ffffff',
    claspDark: '#0369a1', claspMain: '#38bdf8', claspHi: '#ffffff',
  };
  wings[ITEM_ID.GOLDEN_ANGEL_WINGS] = [0, 1, 2].map((f) => buildFeatheredWings48(goldAngelPal, f));

  // 3. Devil Wings (48×48, 3 kare)
  const devilPal = {
    outline: '#1a0505', boneHi: '#571212', boneMain: '#2b0909', boneDark: '#1c0606',
    memHi: '#ef4444', memMain: '#dc2626', memShadow: '#991b1b', memDeep: '#7f1d1d',
  };
  wings[ITEM_ID.DEVIL_WINGS] = [0, 1, 2].map((f) => buildDevilWings48(devilPal, f));

  // 4. Nightmare Devil Wings (48×48, 3 kare — siyah-mor-kızıl karanlık alev uçlu)
  const nightmarePal = {
    outline: '#090212', boneHi: '#6b21a8', boneMain: '#1e0a33', boneDark: '#120420',
    memHi: '#a855f7', memMain: '#581c87', memShadow: '#3b0764', memDeep: '#24053d',
    flameTip: '#ef4444', flameCore: '#fde047',
  };
  wings[ITEM_ID.NIGHTMARE_DEVIL_WINGS] = [0, 1, 2].map((f) => buildDevilWings48(nightmarePal, f));

  // 5. Phoenix Wings (48×48, 3 kare — katmanlı ateş tüyleri)
  const phoenixPal = {
    outline: '#450a0a', highlight: '#fef9c3', main: '#fde047', mid: '#f97316',
    shadow: '#ea580c', deep: '#dc2626', sep: '#991b1b', tipAccent: '#ffffff',
    claspDark: '#7f1d1d', claspMain: '#facc15', claspHi: '#ffffff',
  };
  wings[ITEM_ID.PHOENIX_WINGS] = [0, 1, 2].map((f) => buildFeatheredWings48(phoenixPal, f));

  // 6. Crimson Eagle Wings (48×48, 3 kare)
  const eaglePal = {
    outline: '#2b0d09', highlight: '#fca5a5', main: '#dc2626', mid: '#b91c1c',
    shadow: '#7c2d12', deep: '#451a03', sep: '#5c1914', tipAccent: '#fde68a',
    claspDark: '#451a03', claspMain: '#d97706', claspHi: '#fef08a',
  };
  wings[ITEM_ID.CRIMSON_EAGLE_WINGS] = [0, 1, 2].map((f) => buildFeatheredWings48(eaglePal, f));

  // 7. Jetpack (48×48, 2 kare: idle & boost)
  wings[ITEM_ID.JETPACK] = [buildJetpack48(false), buildJetpack48(true)];

  // 8. Cosmic Cape (48×48, 3 kare dalgalanan + yıldızlı)
  const cosmicPal = {
    outline: '#090314', highlight: '#6d28d9', main: '#2e1065', shadow: '#170733',
    trim: '#c084fc', collar: '#1e1b4b', clasp: '#38bdf8', stars: true,
  };
  wings[ITEM_ID.COSMIC_CAPE] = [0, 1, 2].map((f) => buildCape48(cosmicPal, f));

  // 9. Royal Cape (48×48, 3 kare dalgalanan + altın kenar + beyaz kürk yaka)
  const royalPal = {
    outline: '#2b0909', highlight: '#ef4444', main: '#b91c1c', shadow: '#7f1d1d',
    trim: '#facc15', collar: '#f8fafc', clasp: '#fde047', emblemColor: '#facc15',
  };
  wings[ITEM_ID.ROYAL_CAPE] = [0, 1, 2].map((f) => buildCape48(royalPal, f));

  // 10. Moderator Cape (48×48, 3 kare)
  const modCapePal = {
    outline: '#1e083b', highlight: '#8b5cf6', main: '#6d28d9', shadow: '#4c1d95',
    trim: '#fde047', collar: '#38bdf8', clasp: '#fef08a', emblemColor: '#38bdf8',
  };
  wings[ITEM_ID.MOD_CAPE] = [0, 1, 2].map((f) => buildCape48(modCapePal, f));

  // 11. Shadow Monarch Wings (#207 — obsidyen + gece moru parlayan enerji damarları)
  const shadowMonarchPal = {
    outline: '#090212', boneHi: '#c084fc', boneMain: '#3b0764', boneDark: '#18181b',
    memHi: '#a855f7', memMain: '#2e1065', memShadow: '#1e0a33', memDeep: '#0f051a',
    flameTip: '#c084fc', flameCore: '#ffffff',
  };
  wings[ITEM_ID.WINGS_SHADOW_MONARCH] = [0, 1, 2].map((f) => buildDevilWings48(shadowMonarchPal, f));

  // 12. Emerald Dragon Wings (#208 — zümrüt pullu ejderha kanadı + yeşil alev uçları)
  const emeraldDragPal = {
    outline: '#052e16', boneHi: '#6ee7b7', boneMain: '#065f46', boneDark: '#064e3b',
    memHi: '#34d399', memMain: '#10b981', memShadow: '#059669', memDeep: '#047857',
    flameTip: '#4ade80', flameCore: '#fef08a',
  };
  wings[ITEM_ID.WINGS_EMERALD_DRAGON] = [0, 1, 2].map((f) => buildDevilWings48(emeraldDragPal, f));

  // 13. Frost Crystal Wings (#209 — fasetli buz mavisi kristal prizma kanatları)
  wings[ITEM_ID.WINGS_FROST_CRYSTAL] = [0, 1, 2].map((f) => buildCrystalWings48(f));

  // 14. Starlight Galaxy Wings (#210 — uzay mavisi-mor nebula + yanıp sönen yıldızlar)
  const starlightPal = {
    outline: '#090314', highlight: '#c084fc', main: '#4338ca', mid: '#312e81',
    shadow: '#1e1b4b', deep: '#0f172a', sep: '#38bdf8', tipAccent: '#38bdf8', starDots: true,
    claspDark: '#1e1b4b', claspMain: '#facc15', claspHi: '#ffffff',
  };
  wings[ITEM_ID.WINGS_STARLIGHT] = [0, 1, 2].map((f) => buildFeatheredWings48(starlightPal, f));

  // 15. Aurora Fairy Wings (#211 — pastel turkuaz-mor-pembe peri kanadı)
  const auroraPal = {
    outline: '#4c1d95', upper: '#22d3ee', inner: '#f472b6', lower: '#c084fc', vein: '#e0f2fe', dot: '#ffffff',
  };
  wings[ITEM_ID.WINGS_AURORA_FAIRY] = [0, 1, 2].map((f) => buildButterflyFairyWings48(auroraPal, f));

  // 16. Prism Rainbow Wings (#212 — 6 renk katmanlı gökkuşağı tüy kanadı)
  wings[ITEM_ID.WINGS_RAINBOW] = [0, 1, 2].map((f) =>
    buildMultiColorFeatheredWings48(['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'], '#1e1b4b', f)
  );

  // 17. Cyber Mech Wings (#213 — titanyum kollar + neon camgöbeği plazma bıçakları)
  wings[ITEM_ID.WINGS_CYBER_MECH] = [0, 1, 2].map((f) => buildCyberMechWings48(f));

  // 18. Nocturnal Bat Wings (#214 — klasik koyu mor-siyah yarasa kanadı)
  const batPal = {
    outline: '#090212', boneHi: '#581c87', boneMain: '#18181b', boneDark: '#09090b',
    memHi: '#4c1d95', memMain: '#2e1065', memShadow: '#1e1b4b', memDeep: '#0f0e2e',
  };
  wings[ITEM_ID.WINGS_BAT] = [0, 1, 2].map((f) => buildDevilWings48(batPal, f));

  // 19. Tropical Parrot Wings (#215 — canlı kırmızı-sarı-mavi papağan tüyü)
  wings[ITEM_ID.WINGS_PARROT] = [0, 1, 2].map((f) =>
    buildMultiColorFeatheredWings48(['#ef4444', '#dc2626', '#facc15', '#eab308', '#3b82f6', '#1d4ed8'], '#450a0a', f)
  );

  // 20. Monarch Butterfly Wings (#216 — siyah damarlı beyaz noktalı turuncu kelebek)
  const butterflyPal = {
    outline: '#18181b', upper: '#f97316', inner: '#fde047', lower: '#ea580c', vein: '#18181b', dot: '#ffffff',
  };
  wings[ITEM_ID.WINGS_BUTTERFLY] = [0, 1, 2].map((f) => buildButterflyFairyWings48(butterflyPal, f));

  // 21. Void Rift Wings (#217 — ayrı süzülen kırık siyah-mor boyut yarığı)
  wings[ITEM_ID.WINGS_VOID] = [0, 1, 2].map((f) => buildVoidRiftWings48(f));

  // 22. Steampunk Gear Wings (#218 — bronz borular + 3 kare dönen altın dişliler)
  wings[ITEM_ID.WINGS_STEAM] = [0, 1, 2].map((f) => buildSteamWings48(f));

  // 23. Cyber Thruster Pack (#220 — mat siyah siber itici + neon turkuaz-mor plazma)
  wings[ITEM_ID.BACK_CYBER_THRUSTER] = [buildJetpack48(false, true), buildJetpack48(true, true)];

  // 24. Crimson Vampire Cape (#223 — yüksek dik yakalı, dışı siyah içi kan kırmızısı)
  const vampCapePal = {
    outline: '#090205', highlight: '#dc2626', main: '#18181b', shadow: '#7f1d1d',
    trim: '#dc2626', collar: '#18181b', clasp: '#ef4444', highCollar: true,
  };
  wings[ITEM_ID.CAPE_VAMPIRE] = [0, 1, 2].map((f) => buildCape48(vampCapePal, f));

  // 25. Dimensional Rift Cape (#224 — kenarları enerji gibi dağılan mor-camgöbeği pelerin)
  const riftCapePal = {
    outline: '#090314', highlight: '#a855f7', main: '#3b0764', shadow: '#1e1b4b',
    trim: '#22d3ee', collar: '#1e1b4b', clasp: '#e879f9', stars: true, riftEdge: true,
  };
  wings[ITEM_ID.CAPE_RIFT] = [0, 1, 2].map((f) => buildCape48(riftCapePal, f));

  // 26. Shadow Overlord Cape (#225 — uçları gölge alevli hükümdar pelerini)
  const overlordCapePal = {
    outline: '#090212', highlight: '#7c3aed', main: '#18181b', shadow: '#09090b',
    trim: '#f43f5e', collar: '#2e1065', clasp: '#c084fc', emblemColor: '#a855f7', riftEdge: true,
  };
  wings[ITEM_ID.CAPE_SHADOW_OVERLORD] = [0, 1, 2].map((f) => buildCape48(overlordCapePal, f));

  // 5 Animasyonlu 32×32 Pet
  const pets = {
    [ITEM_ID.PET_MINI_DRAGON]: [buildMiniDragonPet(0), buildMiniDragonPet(1)],
    [ITEM_ID.PET_PHOENIX_CHICK]: [buildPhoenixChickPet(0), buildPhoenixChickPet(1)],
    [ITEM_ID.PET_FLOATING_GHOST]: [buildFloatingGhostPet(0), buildFloatingGhostPet(1)],
    [ITEM_ID.PET_CYBER_DRONE]: [buildCyberDronePet(0), buildCyberDronePet(1)],
    [ITEM_ID.PET_SHADOW_CAT]: [buildShadowCatPet(0), buildShadowCatPet(1)],
    [ITEM_ID.PET_GOLDEN_DRAGON]: [buildGoldenDragonPet(0), buildGoldenDragonPet(1)],
    [ITEM_ID.PET_FROST_DRAGON]: [buildFrostDragonPet(0), buildFrostDragonPet(1)],
  };

  return { wings, pets };
}

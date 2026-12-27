import { ITEM_ID } from '../core/Constants.js';
import { PixelCanvas, compileMatrix, fitToIcon32 } from './PixelMatrix.js';

/** Karakterin taşıdığı eşyaların çizimleri: kazma ve melek kanadı. Gövde Hero.js içindedir. */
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

function buildAngelWings() {
  const angelPal = {
    outline: '#334155', highlight: '#ffffff', main: '#f8fafc', mid: '#e0f2fe',
    shadow: '#bae6fd', deep: '#7dd3fc', sep: '#94a3b8',
    claspDark: '#854d0e', claspMain: '#eab308', claspHi: '#fef9c3',
  };
  return [0, 1, 2].map((f) => buildFeatheredWings48(angelPal, f));
}

// 16×16 aletler, sap ekseninde simetrik.
const PICKAXE_PIXELS = [
  '................',
  '.....ddddd......',
  '....dLLMMLd.Dw..',
  '...dLkkkmMMdWD..',
  '........kdMLd...',
  '.........DdMMd..',
  '........DwDdMLd.',
  '.......DwD.kmMd.',
  '......DWD...kMd.',
  '.....DwD....kLd.',
  '....DWD.....kLd.',
  '...DwD......Ld..',
  '..DwD.......d...',
  '.DWD............',
  '.DD.............',
  '................',
];

// d/k koyu kenar, L/M/m gri metal, D sap kenarı, w/W ahşap
const PICKAXE_PALETTE = {
  d: '#4e5051', k: '#333535', L: '#abb0b4', M: '#929498', m: '#7f7f80',
  D: '#3f2a13', w: '#735020', W: '#8e6326',
};

const HAMMER_PIXELS = [
  '......oo........',
  '.....oLLo.......',
  '....oMMSLo......',
  '....oSSMLLo.....',
  '.....oSMMLYo....',
  '......oSMYYYo...',
  '.......oGGYLLo..',
  '......oWwGMMLLo.',
  '.....oWwWoSMMSLo',
  '....oWwWo.oSSMLo',
  '...oRrWo...oSMo.',
  '..oWwRo.....oo..',
  '.oRrWo..........',
  'oWwRo...........',
  '.oWo............',
  '..o.............',
];

// o dış çizgi, L/M/S çelik, Y/G altın bilezik, w/W ahşap, r/R sargı
const HAMMER_PALETTE = {
  o: '#14131a', L: '#eef4fb', M: '#a8b6ca', S: '#64748f', Y: '#ffe27a', G: '#d99a2b',
  w: '#b8733a', W: '#7a4524', r: '#d8483e', R: '#8f2730',
};
const buildTool = (rows, palette) => compileMatrix(rows, palette, { scale: 2 });

// Her el eşyasının 32×32 sprite içindeki gerçek sap/tutma noktası (grip pivot) ve vuruş stili.
// Renderer silahı el merkezinde bu piksel etrafında döndürdüğü için sap elden ASLA kopmaz.
export const WEAPON_GRIPS = {
  // 0.5 ölçek: 16×16 çizimin her karesi karakterin bir pikseline denk gelir.
  [ITEM_ID.PICKAXE]: { gripX: 8, gripY: 24, scale: 0.5, restAngle: 0, style: 'heavy_axe' },
  [ITEM_ID.HAMMER]: { gripX: 8, gripY: 24, scale: 0.5, restAngle: 0, style: 'heavy_axe' },
};

export function getWeaponGrip(itemId) {
  return WEAPON_GRIPS[itemId] || null;
}

export class CharacterSprites {
  constructor() {
    this.wings = {};      // itemId -> [Canvas...] (48×48)
    this.handItems = {};  // itemId -> Canvas (32×32)
  }

  build() {
    this.wings[ITEM_ID.ANGEL_WINGS] = buildAngelWings();
    this.handItems[ITEM_ID.PICKAXE] = buildTool(PICKAXE_PIXELS, PICKAXE_PALETTE);
    this.handItems[ITEM_ID.HAMMER] = buildTool(HAMMER_PIXELS, HAMMER_PALETTE);
  }

  /** Taşınan eşyaların envanter ve mağaza simgeleri. */
  registerCosmeticIcons(atlasIconsMap) {
    for (const [id, canvas] of Object.entries(this.handItems)) atlasIconsMap.set(Number(id), fitToIcon32(canvas));
    for (const [id, frames] of Object.entries(this.wings)) atlasIconsMap.set(Number(id), fitToIcon32(frames[0]));
  }
}

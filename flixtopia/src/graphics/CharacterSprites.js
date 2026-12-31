import { ITEM_ID } from '../core/Constants.js';
import { compileMatrix, createOffscreen, fitToIcon32 } from './PixelMatrix.js';
import { eclipseIcon } from './EclipseWings.js';
import { HAIRS, hairSprite } from './Hair.js';

/** Karakterin taşıdığı eşyaların çizimleri: kazma ve melek kanadı. Gövde Hero.js içindedir. */
// Sol kanat, gövdeye bakan kenarı sağda. Düz ve basamaklı tüyler; her kare karakterin bir pikselidir.
const WING_PIXELS = [
  '...................',
  '......wwww.........',
  '....wwwwwwww.......',
  '...wwwwwwwwwww.....',
  '...wwwwwwwwwwwww...',
  '...wwwwwwwwwwwwwww.',
  '...wwwwwwwwwwwwwwww',
  '...wwwmwwwmwwwmwwwm',
  '...wwmmwwmmwwmmwwmm',
  '..mmssmmssmmssmmssm',
  '..wwwswwwswwwswwwsw',
  '..wwwswwwswwwswwwsw',
  '..wwwswwwswwwswww..',
  '..wwwswwwswwwsmm...',
  '..wwwswwwswwws.....',
  '.wwwswwwswww.......',
  '.wwwswwwsmm........',
  '.wwwswwws..........',
  '.wwwswww...........',
  '.wwwsmm............',
  '.wwws..............',
  '.www...............',
  '.mm................',
  '...................',
];
const WING_PALETTE = { w: '#f8fafc', m: '#d5e2ee', s: '#9db4ca' };

/** Kanat çifti: sol yarı ve aynası yan yana. */
function buildWings(rows, palette, outline) {
  const half = compileMatrix(rows, palette, { autoOutline: outline });
  const pair = createOffscreen(half.width * 2, half.height);
  const ctx = pair.getContext('2d');
  ctx.drawImage(half, 0, 0);
  ctx.translate(pair.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(half, 0, 0);
  return pair;
}

// 16×16 aletler, sap ekseninde simetrik.
const PICKAXE_PIXELS = [
  '................',
  '................',
  '.....ddddd......',
  '....dMMMLLd.....',
  '.....ddMMLLd....',
  '.......dMMLLd...',
  '........dMMLLd..',
  '.......DwdMMLd..',
  '......DwD.dMMd..',
  '.....DwD...dMd..',
  '....DwD....dMd..',
  '...DwD......d...',
  '..DwD...........',
  '...D............',
  '................',
  '................',
];

// d koyu kenar, L/M gri metal, D sap kenarı, w/W ahşap
const PICKAXE_PALETTE = {
  d: '#3b3d3e', L: '#b4b9bd', M: '#8a8c90',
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
  [ITEM_ID.PICKAXE]: { gripX: 10, gripY: 21, scale: 0.5, restAngle: 0, style: 'heavy_axe' },
  [ITEM_ID.HAMMER]: { gripX: 8, gripY: 24, scale: 0.5, restAngle: 0, style: 'heavy_axe' },
};

export function getWeaponGrip(itemId) {
  return WEAPON_GRIPS[itemId] || null;
}

export class CharacterSprites {
  constructor() {
    this.wings = {};      // itemId -> Canvas (sol ve sağ yarı yan yana)
    this.handItems = {};  // itemId -> Canvas (32×32)
  }

  build() {
    this.wings[ITEM_ID.ANGEL_WINGS] = buildWings(WING_PIXELS, WING_PALETTE, '#33435a');
    this.handItems[ITEM_ID.PICKAXE] = buildTool(PICKAXE_PIXELS, PICKAXE_PALETTE);
    this.handItems[ITEM_ID.HAMMER] = buildTool(HAMMER_PIXELS, HAMMER_PALETTE);
  }

  /** Taşınan eşyaların envanter ve mağaza simgeleri. */
  registerCosmeticIcons(atlasIconsMap) {
    for (const [id, canvas] of Object.entries(this.handItems)) atlasIconsMap.set(Number(id), fitToIcon32(canvas));
    for (const [id, canvas] of Object.entries(this.wings)) atlasIconsMap.set(Number(id), fitToIcon32(canvas));
    for (const id of HAIRS.keys()) atlasIconsMap.set(id, fitToIcon32(hairSprite(id)));
    atlasIconsMap.set(ITEM_ID.ECLIPSE_WINGS, eclipseIcon());
  }
}

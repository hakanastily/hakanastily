import { getItem, tint } from '../data/ItemDatabase.js';
import { ITEM_ID } from '../core/Constants.js';

// Soldan sağa dört büyüme evresi ve hasada hazır ağaç. Noktalar saydamdır.
export const TREE_COLORS = {
  o: '#182711', d: '#113615', s: '#265f1c', g: '#459326', l: '#88c63a',
  b: '#33150e', t: '#613419', h: '#90542a',
};

// Aynı desenin yaprak, gölge ve gövde tonları blok türüne göre değişir.
export const TREE_PALETTES = {
  [ITEM_ID.DIRT]: TREE_COLORS,
  [ITEM_ID.CAVE_BG]: {
    o: '#2c191b', d: '#4e2920', s: '#874522', g: '#c57a32', l: '#ffcf70',
    b: '#21131a', t: '#4e392a', h: '#966044',
  },
  [ITEM_ID.ROCK]: {
    o: '#171e31', d: '#273349', s: '#495b70', g: '#899fb1', l: '#d6f3ff',
    b: '#1e1c29', t: '#414354', h: '#797889',
  },
  [ITEM_ID.LAVA]: {
    o: '#351324', d: '#71192b', s: '#c72b16', g: '#ff641b', l: '#ffe14d',
    b: '#1e1023', t: '#482036', h: '#ad3923',
  },
  // Rainbow ağacının yaprakları birkaç renkten oluşur
  [ITEM_ID.FRAME_RAINBOW]: {
    o: '#2a1550', d: '#7a35c0', s: '#2f7de1', g: '#43b649', l: '#f6c92b',
    b: '#33150e', t: '#613419', h: '#e0653a',
  },
};

TREE_PALETTES[ITEM_ID.RAINBOW_LOCK] = TREE_PALETTES[ITEM_ID.FRAME_RAINBOW];
TREE_PALETTES[ITEM_ID.OPAL_LOCK] = {
  o: '#3b2f66', d: '#8d7bd0', s: '#86c5f2', g: '#f3b6de', l: '#fff3c4',
  b: '#2c2450', t: '#6d5fa8', h: '#b9a7ea',
};

export function treePalette(blockId) {
  if (TREE_PALETTES[blockId]) return TREE_PALETTES[blockId];
  const item = getItem(blockId);
  const main = item.seedColor1 || item.color;
  const accent = item.seedColor2;
  // Çok koyu ve açık bloklarda da yaprakların ışık ve gölgesi ayrı kalsın.
  const leaf = tint(main, 128, 0.22);
  return {
    o: tint(leaf, 0, 0.82), d: tint(leaf, 0, 0.60), s: tint(leaf, 0, 0.32),
    g: leaf, l: tint(leaf, 255, 0.48),
    b: tint(accent, 0, 0.8), t: tint(accent, 0, 0.48), h: tint(accent, 255, 0.18),
  };
}

// Kullanıcının verdiği tohum çizimi (32×32). a–d filiz, o–z gövde (koyudan açığa).
export const SEED_PIXELS = [
  '................................',
  '................................',
  '................................',
  '................................',
  '..............aaaa..............',
  '..............aaaa..............',
  '............aaccddaaaaaa........',
  '............aabbddaaaaaa........',
  '................aaccddccaa......',
  '................aaccddbbaa......',
  '..............ooooccaa..........',
  '..............ooooccaa..........',
  '..........oooowwttssoo..........',
  '..........oooowwttssoo..........',
  '........oottzzxxxxttssoo........',
  '........oottzzxxxxttssoo........',
  '......oottxxxxxxttttssoo........',
  '......oottxxxxxxttttssoo........',
  '......oottttttttttssppoo........',
  '......oottttttttttssppoo........',
  '......oossttttttssppssoo........',
  '......oossttttttssppssoo........',
  '......ooppssssssppssoo..........',
  '......ooppssssssppssoo..........',
  '........ooppppppssoo............',
  '........ooppppppssoo............',
  '..........oooooooo..............',
  '..........oooooooo..............',
  '................................',
  '................................',
  '................................',
  '................................',
];

/** Filiz hep yeşil; gövde seedColor1'den, ışık ya da gölgesi seedColor2'den türetilir. */
export function seedPalette(seed) {
  const main = seed.seedColor1;
  const accent = seed.seedColor2;
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const hex = (list) => '#' + list.map((v) => Math.min(255, Math.round(v)).toString(16).padStart(2, '0')).join('');
  const lum = (color) => rgb(color).reduce((sum, v, i) => sum + v * [0.3, 0.59, 0.11][i], 0);
  const middle = (a, b) => hex(rgb(a).map((v, i) => (v + rgb(b)[i]) / 2));
  const light = lum(accent) > lum(main);
  const x = light ? accent : tint(hex(rgb(main).map((v) => v * 1.2)), 255, 0.15);
  const p = light ? tint(main, 0, 0.5) : accent;
  return {
    a: '#205c22', b: '#2a9338', c: '#37c54a', d: '#75d936',
    o: tint(p, 0, 0.72), p, s: middle(main, p), t: main, w: middle(main, x), x, z: tint(x, 255, 0.6),
  };
}

export const TREE_STAGES = [
  [
    '..........ss.......',
    '.........slgs......',
    '.....ss..sgs.......',
    '.....sls.h.ss......',
    '......sshtsls......',
    '........btsss......',
    '........bh.........',
    '.......bbhbb.......',
    '......bhhttb.......',
  ],
  [
    '..........sss......',
    '.........slls......',
    '....sss..sgs.......',
    '....sllsths........',
    '.....sssth.sss.....',
    '........bhslls.....',
    '........bhtsss.....',
    '........bt.........',
    '........bt.........',
    '.......bbtbb.......',
    '......bhhttb.......',
  ],
  [
    '.......oooo........',
    '......olllgo.......',
    '.....olggggso......',
    '....olggggssoo.....',
    '...olggggssgggo....',
    '...ogggsssgggso....',
    '...oggsddssggso....',
    '....ossdbtbdso.....',
    '.....oobttboo......',
    '.......btbb........',
    '........hb.........',
    '........hb.........',
    '........hb.........',
    '........hb.........',
    '.......bhtb........',
  ],
  [
    '.......oooo........',
    '.....ollgggoo......',
    '....ollggggggo.....',
    '...olggggggggso....',
    '...ogggggggsgso....',
    '..olsgggggggssdo...',
    '.olggsggggssgggo...',
    '.oggggsssssgggso...',
    '.osggssdddsggsso...',
    '..osssdttbdssso....',
    '...ooobttb.boo.....',
    '......bhhbtb.......',
    '.......bhtb........',
    '.......bhhtb.......',
    '.......bhttb.......',
    '.......bhbtb.......',
    '.......bhbtb.......',
    '......bhhhttb......',
  ],
  [
    '.......ooooo.......',
    '......ollllgo......',
    '....odllgggggdo....',
    '..odllgggggggggdo..',
    '..olggllgggggggso..',
    '..oggggggggssgsso..',
    '.olggggggggggsssso.',
    'olgggsgggggggsgggso',
    'oggsggssggggsggggso',
    'ossgggsssssssgggsso',
    '.osssssdsssdssssso.',
    '.osssddsdddsddsso..',
    '...oobtbtttbtboo...',
    '......bhhtttb......',
    '.......bhhtb.......',
    '.......bhhtb.......',
    '.......bhhtb.......',
    '.......bhhtb.......',
    '......bhhhttb......',
    '.....bhhthhttb.....',
  ],
];

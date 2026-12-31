import { ITEM_ID } from '../core/Constants.js';
import { compileMatrix } from './PixelMatrix.js';

/**
 * Giyilen saçlar ve bandana. Çizimler karakterle aynı ölçüdedir: 1 piksel = 1 dünya pikseli.
 * x, y: çizimin sol üst köşesinin Hero.js karakter karesindeki (42×44) yeri. Kafanın tepesi y = 9'dadır.
 * Kulak x = 7-9, y = 17-20 karelerindedir; saç onu örtmez.
 * '#' koyu kenar, d/m/b/o/y koyudan açığa saç, x/r/R bandana,
 * s saçın yüze düşen gölgesi (kenar çizgisinin yerine geçer).
 */
const HEAD_TOP = 9;
const EDGE = '#1d0e07';

// 'outline' verilen saçlar kenarsız yazılır, dış çizgileri derlerken eklenir
const POMPADOUR = [
  '..........................',
  '...............mmmmmm.....',
  '...........mmmbbmmbbmm....',
  '.........dmbbmoombbombm...',
  '.......dmmbmmooymboymobm..',
  '......dmbbmmoobmmobmboom..',
  '.....dmbbmmmobmmmobmmomd..',
  '....dmbbmmddmbmmdmbmmdmd..',
  '...dmbbmmddmmmmdddmmmddd..',
  '...dmbmmddmdddmdddddmdd...',
  '...dmbmddmddsddmdddsddd...',
  '...dmmdddsssssdsssssss....',
  '....dmddss....s...........',
  '....dmds..................',
  '....dds...................',
  '....ss....................',
  '..........................',
];

const SPIKY = [
  '.............................',
  '................d............',
  '................d............',
  '...........dm...dmd..........',
  '............mmd.domd.........',
  '......dmmm..mmomddomd...d....',
  '.......dooddmmoomdmom..dm....',
  '........mmoodmmoodmom.dmd....',
  '..dddddddmmmmdmmmmmmoddmd....',
  '...dmoomdmmmmddmmmdmmmomd....',
  '....dmmomddmmmmmdmmmdmod.....',
  '..dmddmmddmomddmmmdommmmd....',
  '...dmmdmdsdmssdmdssdmssdmod..',
  '....dmmds.ss..sss..ss.sdmd...',
  '....dmds................d....',
  '....dds......................',
  '.............................',
];

// Gözlerin hemen üstünden bağlanır; düğümü ensededir. Kel kafaya da oturur. Saçın altında mı üstünde mi duracağını saçın overHat ayarı belirler.
const BANDANA = [
  '..####.rrrrrrrrrrrrrrrrrr#',
  '.#rRxxxrRRRRRRRRRRRRRRRrr#',
  '#rRrxxxrrRRRRRRRRRRRRRrrr#',
  '#xR#r#xrrrrrrrrrrrrrrrrrr#',
  '#r##x#.sssss..............',
  '.#..#.....................',
];

const CURTAIN = [
  '......######..#####.......',
  '.....#dmmmmm##dmmmb#......',
  '....#mmmmmdddddmdmmb#.....',
  '...#bbmmmdmmmdddmmmmb#....',
  '..#mbbbbdbbd#ddm#dbmbb#...',
  '.#dmmbbdbbd#d#d#d#dbdb#...',
  '.#dmdmmdmb#.......#mdmm#..',
  '#dddmmdmmm#.......#mddm#..',
  '#ddmmdmmmd#.......#dmdd#..',
  '#ddddmmmd#.........#dddd#.',
  '#ddddddd#...........#dd#..',
  '#d##dd##.............##...',
  '.#..#d#...................',
  '.....#....................',
];

// overHat: saç yüzün yanından aşağı sarkıyorsa true yazılır; bant ve benzeri şapkalar saçın altında kalır, yalnız alın açıklığında görünür.
// Kısa ya da yukarı kalkan saçta yazılmaz, bant saçın üstüne bağlanır.
export const HAIRS = new Map([
  [ITEM_ID.HAIR_POMPADOUR, { x: 5, y: 2, rows: POMPADOUR, outline: EDGE, pal: { d: '#3a1d0f', m: '#522b16', b: '#7a3f12', o: '#b8640f', y: '#e08a12' } }],
  [ITEM_ID.HAIR_SPIKY, { x: 4, y: 1, rows: SPIKY, outline: EDGE, pal: { d: '#57341a', m: '#7c4019', o: '#b35c17' } }],
  [ITEM_ID.HAIR_CURTAIN, { x: 6, y: 6, overHat: true, rows: CURTAIN, pal: { '#': EDGE, d: '#40200d', m: '#5b3317', b: '#7f4422' } }],
  [ITEM_ID.BANDANA, { x: 2, y: 12, rows: BANDANA, pal: { '#': EDGE, x: '#a81c22', r: '#dc2626', R: '#f0504c' } }],
]);

const sprites = new Map();
export function hairSprite(id) {
  const hair = HAIRS.get(id);
  if (!hair) return null;
  if (!sprites.has(id)) {
    const sprite = compileMatrix(hair.rows, hair.pal, { autoOutline: hair.outline });
    const ctx = sprite.getContext('2d');
    ctx.fillStyle = 'rgba(50, 18, 8, 0.38)';
    hair.rows.forEach((row, y) => {
      for (let x = row.indexOf('s'); x >= 0; x = row.indexOf('s', x + 1)) {
        ctx.clearRect(x, y, 1, 1);
        ctx.fillRect(x, y, 1, 1);
      }
    });
    sprites.set(id, sprite);
  }
  return sprites.get(id);
}

/** Saçın kafanın üstüne taştığı piksel; isim ve simgeler bu kadar yukarı kayar. */
export function hairRise(id) {
  const hair = HAIRS.get(id);
  return hair ? Math.max(0, HEAD_TOP - hair.y) : 0;
}

/** Saç ve şapkanın çizim sırası, alttakinden üsttekine. */
export const hairOrder = ({ hair, hat }) => (HAIRS.get(hair)?.overHat ? [hat, hair] : [hair, hat]);

/** ctx başlangıcı karakterin ayak ortasıdır; lift kafanın o karedeki yükseklik farkıdır. */
export function drawHair(ctx, eq, lift) {
  for (const id of hairOrder(eq)) {
    const sprite = hairSprite(id);
    if (sprite) ctx.drawImage(sprite, HAIRS.get(id).x - 18, HAIRS.get(id).y - 42 + lift);
  }
}

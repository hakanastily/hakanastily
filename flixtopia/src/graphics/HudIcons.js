/**
 * HudIcons.js — sağ üstteki dört düğmenin simgeleri (özgün çizim, kullanıcının örnekleri esas alındı).
 * w açık, g orta, d koyu, e arkadaki kişinin gölgesi, o iç boşluk.
 */
import { compileMatrix } from './PixelMatrix.js';

const PALETTE = { w: '#e8ecee', g: '#b4bec4', d: '#84919a', e: '#5f6c76', o: '#1a242c' };

const ICONS = {
  chat: [
    '.wwwwwwwwwwwwww.',
    'wwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwww',
    'wwwoowwoowwoowww',
    'wwwddwwddwwddwww',
    'wwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwww',
    'gwwwwwwwwwwwwwwg',
    '.ggwwwgggggggggg',
    '...wwg..........',
    '...wg...........',
    '...g............',
  ],
  friends: [
    '...wwww..........',
    '..wwwwww...dddd..',
    '..wwwwww..dddddd.',
    '..wwwwww..dddddd.',
    '..wwwwww..dddddd.',
    '..gwwwwg..dddddd.',
    '...gggg....eeee..',
    '.................',
    '..wwwwww...dddd..',
    '.wwwwwwww.dddddd.',
    'wwwwwwwwww.dddddd',
    'wwwwwwwwww.dddddd',
    'wwwwwwwwww.eeeeee',
    'gggggggggg.......',
  ],
  shop: [
    'www..............',
    '..wg.............',
    '...wwwwwwwwwwwwww',
    '...gggggggggggggg',
    '....gggggggggggg.',
    '....gggggggggggg.',
    '.....gggggggggg..',
    '.....dddddddddd..',
    '.....d...........',
    '.....dddddddddd..',
    '.................',
    '.....ww.....ww...',
    '.....gd.....gd...',
  ],
  menu: [
    '.....www.....',
    '.ww..www..ww.',
    '.wwwwwwwwwwg.',
    '..wwwwwwwgg..',
    '..wwwwwwggg..',
    'wwwww...ggggg',
    'wwwww...ggggg',
    'wwwgg...ggggg',
    '..wgggggggg..',
    '..ggggggggg..',
    '.gggggggggdd.',
    '.gg..ggg..dd.',
    '.....ggg.....',
  ],
};

export function hudIcon(name) {
  return compileMatrix(ICONS[name], PALETTE, { scale: 2 });
}

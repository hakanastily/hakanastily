import { PixelCanvas, compileMatrix } from './PixelMatrix.js';

// Kullanıcının verdiği 28×28 kapı. Düz kenar sıraları çoğaltılarak kareyi dolduracak 32×32 boyuna getirildi.
export const DOOR_PIXELS = [
  'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  'abbcccccccccccccccccccccccccccba',
  'abbcccccccccccccccccccccccccccba',
  'abbcccccccccccccccccccccccccccba',
  'abbcccccccccccccccccccccccccccba',
  'abbccccbbbbbbbbcccbbbbbbbbccccba',
  'aaacccdeeefeeebccdeeefeeebccccba',
  'ccacccdefghffebccdefghffebccccba',
  'aaacccdegfhffebccdegfhffebccccba',
  'abbcccdfhhhhhfbccdfhhhhhfbccccba',
  'abbcccdeffhffebccdeffhffebccccba',
  'abbcccdeffhfgebccdeffhfgebccccba',
  'abbcccdeffhgfebccdeffhgfebccccba',
  'abbcccdeeefeeebccdeeefeeebccccba',
  'abbcccddddddddcccddddddddcccccba',
  'abbcccccccccccccdccccccciiccccba',
  'abbccccccccccccbcccccccijkicccba',
  'abbccccbbbbbbbbcccbbbbbijjicccba',
  'abbcccdlllllllbccdllllbbiiccccba',
  'abbcccdllbbbblbccdllbbbbbbccccba',
  'abbcccdldcccblbccdldcccblbccccba',
  'abbcccdldcccblbccdldcccblbccccba',
  'abbcccdldcccblbccdldcccblbccccba',
  'abbcccdldcccblbccdldcccblbccccba',
  'aaacccdlddddllbccdlddddllbccccba',
  'ccacccdlllllllbccdlllllllbccccba',
  'aaacccddddddddcccddddddddcccccba',
  'abbcccccccccccccccccccccccccccba',
  'abbcccccccccccccccccccccccccccba',
  'abbcccccccccccccccccccccccccccba',
  'abbcccccccccccccccccccccccccccba',
  'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
];
export const DOOR_PALETTE = { a: '#2f1809', b: '#70421d', c: '#8c5928', d: '#b26b36', e: '#64a7f7', f: '#8ec2fc', g: '#e0f0fc', h: '#a5d2fe', i: '#f3af04', j: '#fdcd1a', k: '#ffe782', l: '#9f512a' };

export const drawLinkDoor = () => compileMatrix(DOOR_PIXELS, DOOR_PALETTE);

/**
 * Ahşap geçit, çerçevesiz. Kapalıyken yandan görünür: meşe kalınlığı, iki demir kuşak ve iki yüzünde birer kol.
 * open: içinden biri geçerken kanat döner ve ön yüzü görünür: tahtalar, demir menteşe kolları, halka.
 * Kilitli geçidin görünüşü aynıdır.
 */
export function drawGate(open) {
  const [edge, dark, body, lit, pale] = ['#3d2714', '#9a6a35', '#c08a4a', '#d9a763', '#efc98a'];
  const [iron, ironMid, ironLit] = ['#23262e', '#4a5060', '#7c8598'];
  const pc = new PixelCanvas(32, 32);
  if (open) {
    pc.rect(3, 0, 26, 32, edge);
    pc.rect(4, 1, 24, 30, body);
    for (const x of [4, 10, 16, 22]) {
      pc.rect(x, 1, 1, 30, lit);
      pc.rect(x + 5, 1, 1, 30, dark);
    }
    pc.rect(4, 1, 24, 1, pale);
    pc.rect(4, 30, 24, 1, dark);
    // Menteşe kolları soldan uzanır, ucu sivridir
    for (const y of [5, 23]) {
      pc.rect(2, y, 19, 4, iron);
      pc.rect(21, y + 1, 2, 2, iron);
      pc.rect(3, y + 1, 18, 2, ironMid);
      pc.rect(3, y + 1, 18, 1, ironLit);
      for (const x of [6, 12, 18]) pc.set(x, y + 2, iron);
    }
    // Halka
    pc.rect(22, 13, 4, 2, iron);
    pc.rect(21, 15, 6, 5, iron);
    pc.rect(23, 16, 2, 2, body);
    pc.rect(22, 15, 1, 4, ironLit);
    pc.set(21, 19, dark);
    pc.set(26, 19, body);
    return pc.toCanvas(1);
  }
  // Çekme kollar
  for (const [x, lean] of [[4, 1], [24, -1]]) {
    pc.rect(x, 11, 4, 3, iron);
    pc.rect(x, 18, 4, 3, iron);
    pc.rect(lean > 0 ? x : x + 1, 11, 3, 10, iron);
    pc.rect(lean > 0 ? x + 1 : x + 2, 12, 1, 8, ironLit);
  }
  pc.rect(8, 0, 16, 32, edge);
  pc.rect(9, 1, 14, 30, body);
  pc.rect(9, 1, 2, 30, lit);
  pc.rect(21, 1, 2, 30, dark);
  pc.rect(9, 1, 14, 1, pale);
  pc.rect(9, 30, 14, 1, dark);
  pc.rect(15, 2, 1, 28, dark);
  pc.rect(16, 2, 1, 28, lit);
  // Kuşaklar
  for (const y of [5, 23]) {
    pc.rect(8, y, 16, 4, iron);
    pc.rect(9, y + 1, 14, 2, ironMid);
    pc.rect(9, y + 1, 14, 1, ironLit);
    for (const x of [11, 20]) pc.set(x, y + 2, iron);
  }
  return pc.toCanvas(1);
}

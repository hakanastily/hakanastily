import { compileMatrix } from './PixelMatrix.js';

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

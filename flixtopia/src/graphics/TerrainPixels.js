/** Kullanıcının verdiği karo görsellerinden örneklenen pikseller (1 harf = 1 piksel, nokta = boş). */
export const TERRAIN_PIXELS = {
  grassTop: {
    pal: { a: '#affe46', b: '#affc46', c: '#acfd44', d: '#96ea39', e: '#86db2f', f: '#83db2c', g: '#82db2e', h: '#85da2f', i: '#81da2f', j: '#85d438', k: '#7cd235', l: '#5db228', m: '#41971f', n: '#458525', o: '#396313', p: '#365012', q: '#3a4715', r: '#243e14' },
    rows: [
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'bbbbbccccbccbccccccbbcacccccabbaabbbbbbbcaaaacaaaaaabcccccbcbcbabbaaaaabbabcacbaaaaaaccccccbbbaa',
      'ffgfffffifffffgfgffffffffgifffffffifffffffffhfffffffiffffffffgiffffffhiffefeeefgifffffffggffffff',
      'fflgfikjmililklimffflefikkmikiljljmffglifilimikililimgfglifikkmikelhljmffgkeehkimikilhlimffglgfi',
      'mjmjgjmjmlmlojpjmimjmhejmjmlmlpjojmimkmjgkmimlmlpjojmgmemjhkmjmllkpjojmgmimhfkmjmlmlojpkmimjmkhj',
      'mmpkknojnpnpqnpmmjmmpjjnoenpnpqnpmmemmpjjnpjnpnpqnplmgmmpjjnojnpnqqnqmmjmmpjjnojnpnqqnpnmjmmpjjm',
      'o.qknqodo.q...q.ojo.pknqojq.q...q.oeo.qjnqpjo.q...q.ojo.pknqojo.....q.ojo.qjnqojo.q...q.njo.qknq',
      'q..p..qo........pjp..o..qp........pjq..o...p........pjq..o..qo........pjq..o..qo........pjq..p..',
      '................qn.................n.................n................qn.................n......',
      '................................................................................................',
    ],
  },
  dirt: {
    pal: { a: '#c6bcb3', b: '#8b481e', c: '#dc8552', d: '#9b847a', e: '#8d8d38', f: '#bc6230', g: '#7e6b60', h: '#8d682e', i: '#996a4d', j: '#a55228', k: '#d6753c', l: '#b16b44', m: '#96918e', n: '#c3703b', o: '#a59082', p: '#ab612f', q: '#9a4624', r: '#8f6c59', s: '#97542a', t: '#a15933', u: '#b8653b', v: '#884b29', w: '#b05e38', x: '#cd6f39', y: '#a28874', z: '#924c24' },
    rows: [
      'fuuwfustqqffxppfffpfppfffuqjfq',
      'xnuaoujjwfffxfjjkffffuuuffwffq',
      'ujjntuufjfuffjbjkquffwuuoffxfq',
      'fujpuuufbuqffjjffffffpuuffffqq',
      'qfffxxffufufffxxffqupjffuffxfz',
      'ffubfxfnxbuffffxffussffxjffxfz',
      'xfffpzfpjvjffffxfxufnpxxuffxxh',
      'xffxnjfuujxfxxfffffffxfxfffxxe',
      'ffjjpjpujuxxjffffffffffffbfubp',
      'fffncfsjznxxxfffnnffpjcfffnfxf',
      'fffjffupufffxffftvufuuffjjbxft',
      'lxufnfpfqwfxnujjuamuwffuufjuub',
      'dxuffuuuffffbvuffyruuffjzfffuf',
      'ikkuufwffufuzvuffjxuuufffffnuf',
      'xfffuppppfuffpussfffffffffpfxp',
      'ffffubpuuffffputjfxffuwpfffffp',
      'fffkkjspjqfffjfxuzzupfttffpqff',
      'ffffffpfjqnffjjxfnfffpwfffpqff',
      'fffnfuaoffxfjjjxffuffuaoffffkf',
      'ffjfuuuuffffuxfujjffffgtnxfxfb',
      'ffjfuunpsuffjffujjffpfutuuufuu',
      'kkuffffujujpfffujffffffjuujuqp',
    ],
  },
  stoneTop: {
    pal: { a: '#cfd5dd', b: '#cfd3db', c: '#ced3dc', d: '#ced3da', e: '#ced2da', f: '#a9adb5', g: '#a3a7af', h: '#a2a6ae', i: '#a1a5ae', j: '#9fa3ab', k: '#838791', l: '#2e303a' },
    rows: [
      'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
      'eeeeecddcecbeefkkkkjceecakjjccccdddcccbaaaaaccaaaeeedccdbccbbcccbaeckkkkkfeeeefkkkcadbbaaaaaacce',
      'ijjjihhhhiihiigjkiijgggggkhiiigggggijijhgggggggggggggigggihhhhhhihhihkghiiggggjkiijjiiijiggijijh',
    ],
  },
  stone: {
    pal: { a: '#9699a3', b: '#81858e', c: '#80838e', d: '#7e838e', e: '#7e838c', f: '#7e838a', g: '#7d838c', h: '#82828e', i: '#7f828e', j: '#7f828c', k: '#7f828a', l: '#7d828b', m: '#7e818b', n: '#7d8089', o: '#767a84', p: '#6d707a', q: '#686b75', r: '#545760' },
    rows: [
      'jjnroqokbbcdekkgjjbmopormjccjjgl',
      'pflnnnonbcekegeeeemoqpmmoealejgl',
      'nmrrqpnpqpqllldjjijqrqqpnrqqleej',
      'qqarrppoppqpnaejejebrrroqoqqpmac',
      'irpaaqploppnnccrrrrqoaqpnnqqmmmc',
      'bbcjqrolebabmlrnaajnjnqrmjcaaell',
      'ecpqonnleemcapanejjnppnbkkccpalj',
      'rannppppolmnrbbccqbkmoqpqpllnrjm',
      'qjmmcjcppnrrarqcjpmjjmllprnrrarr',
      'apkpccmjqraabjrjjaonnoeeeoraabmr',
      'picnjllecnqqqpnpcnnnjleeemapqppn',
      'ccjpnllecpqbnqppcimjnoeeejjmnnqq',
      'cjjjgelelqmcmnnqpeeejgeleeejlenn',
      'cjjeeeeegqajfejnqfejeeeejmemmeei',
      'jeeejeeecacllejjncjjjeeejeeeeejj',
      'mjjjmjjnqajjjjeejjcmjjpkjeeeejll',
      'mejaacjqqqmmkpejjimpqqcjjeejqqjc',
      'jjjjjcoalmqjkkjjjqqapjeljjjjqach',
      'jjjjjnpcjjjrjjjjjmnqjmjmmjqabjce',
      'jjjjejejjjjrrpjjeejqcrrrrrakceee',
      'oqqqpeejjjkrrrqccjjrrnlecmrmeejp',
      'aaooleejjjmraarqqrracqccceeqekjj',
      'jeeeeeejjcraidarraaccbqkjeeqpkjj',
      'jeeeeeoqoraccccaamjcccrnmeekkjjj',
      'jjeejjjjqajcccjjjjcjjjcrqmkfjqjj',
      'njkjjcqrrbcccccccccejjccrqkjjjjj',
      'qqqqqqpabbbcccejjjcqejccarqqbjqq',
      'jqrrpkedcbccpcjjejcajjcccarrqqqq',
      'omoqoejkkjjppijjejjjajeejjnrknme',
      'ejorqjejjjjaaqjgjjjjjjjjjjrqmmpm',
      'kjerrqcjjjjjkkjejjkkjjkkjkrnnmmj',
    ],
  },
};

/** Kar örtüsü: çimen şeridiyle aynı ölçüde (96×10), altı yuvarlak sarkan yumuşak yığın. */
TERRAIN_PIXELS.snowTop = (() => {
  const pal = { a: '#ffffff', b: '#eaf5ff', c: '#cbe2f5', d: '#9fc3e0', r: '#54789a' };
  const W = 96;
  const wave = (x, turns, phase) => Math.sin((x / W) * Math.PI * 2 * turns + phase);
  const rows = Array.from({ length: 10 }, () => new Array(W).fill('.'));
  for (let x = 0; x < W; x++) {
    const depth = Math.round(5.6 + 1.5 * wave(x, 9, 0.4) + 0.9 * wave(x, 4, 2)); // dalgalar 96 pikselde kapanır
    for (let y = 0; y <= depth; y++) {
      const left = depth - y;
      rows[y][x] = y === 0 || left === 0 ? 'r' : left === 1 ? 'd' : left === 2 ? 'c' : y === 1 ? 'a' : 'b';
    }
  }
  for (const x of [5, 22, 37, 58, 71, 88]) rows[2][x] = 'a'; // tek tük parıltı
  return { pal, rows: rows.map((r) => r.join('')) };
})();

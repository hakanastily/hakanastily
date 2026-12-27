import { createOffscreen } from './PixelMatrix.js';

/**
 * PixelIcons.js — arayüzdeki bütün simgeler. 12×12 harf haritaları tek renkli konturla
 * 14×14 tuvale basılır ve `.px-<ad>` CSS sınıfı olarak sayfaya eklenir.
 */
const PALETTE = {
  W: '#f7ecd6', w: '#c4ab88', G: '#ffc53d', g: '#b8741a', R: '#e2493a', r: '#8e2420',
  B: '#58aee0', b: '#2c6594', N: '#7cc24a', n: '#3f7d30', D: '#3a2923', S: '#b4b8c7',
  s: '#666a7d', O: '#a0683f', o: '#643b26', P: '#b277e0', p: '#663394',
};

const MAPS = {
  globe: '....BBBB....|..BBNNBBBB..|.BBNNNNBBBB.|.BNNNNBBNNB.|BBNNNBBBNNNB|BBBNNBBBBNNB|BBBBNNBBBNBB|BbBBNNNBBBBb|.bBBNNNBBBb.|.bbBBNBBBbb.|..bbbbBbbb..|....bbbb....',
  mic: '....WWWW....|...WSSSSW...|...WSwSwW...|...WSSSSW...|...WwSwSW...|...WSSSSW...|.S.WWWWWW.S.|.S..wwww..S.|..SS....SS..|....SSSS....|.....SS.....|...SSSSSS...',
  store: '....OO.OO...|.....OOO....|....gGGg....|...OOOOOO...|..OOOOOOOO..|.OOOOGGOOOO.|.OOOGGGGOOO.|OOOOGGOOOOOO|OOOOOGGOOOOO|.oOOGGGGOOo.|.oooOGGOooo.|..oooooooo..',
  book: '.OOOOOOOOOO.|.ORRRRRRRRO.|.oRRRRRRRRO.|.oRRGGGGRRO.|.oRRGRRGRRO.|.oRRGGGGRRO.|.oRRRRRRRRO.|.oRRRRRRRRO.|.oRRRRRRRRO.|.oWWWWWWWWO.|.oWwwwwwwWO.|.ooooooooo..',
  scroll: '.WWWWWWWWW..|WwWWWWWWWWw.|WwWWWWWWWWw.|.wWDDDDDWW..|.wWWWWWWWW..|.wWDDDDDWW..|.wWWWWWWWW..|.wWDDDDWWW..|.wWWWWWWRR..|.wWWWWWRRRR.|wwwwwwwwRRW.|.WWWWWWWWW..',
  star: '.....GG.....|.....GG.....|....GGGG....|....WGGG....|GGGGWGGGGGGG|.GGWGGGGGGg.|..GGGGGGGg..|...GGGGGg...|..GGGGGGGg..|..GGGggGGg..|.GGgg..ggGg.|.gg......gg.',
  bolt: '......GGGG..|.....GGGG...|....GGGG....|...GGGG.....|..GGGGGGG...|..GGGGGG....|.....GGg....|....GGg.....|...GGg......|...Gg.......|..Gg........|..g.........',
  menu: '............|WWWWWWWWWWWW|WWWWWWWWWWWW|wwwwwwwwwwww|............|WWWWWWWWWWWW|WWWWWWWWWWWW|wwwwwwwwwwww|............|WWWWWWWWWWWW|WWWWWWWWWWWW|wwwwwwwwwwww',
  close: '............|.WW......WW.|.WWW....WWW.|..WWW..WWW..|...WWWWWW...|....WWWW....|....WWWW....|...WWWWWW...|..WWW..WWW..|.WWW....WWW.|.WW......WW.|............',
  chat: '.WWWWWWWWWW.|WWWWWWWWWWWW|WWWWWWWWWWWW|WWDDWDDWDDWW|WWDDWDDWDDWW|WWWWWWWWWWWW|WWWWWWWWWWWW|.wwWWwwwwww.|..wWWw......|..wWw.......|..Ww........|..w.........',
  send: '............|.....WW.....|.....WWW....|.....WWWW...|WWWWWWWWWW..|WWWWWWWWWWW.|WWWWWWWWWWW.|wwwwwWWWWw..|.....WWWw...|.....WWw....|.....ww.....|............',
  lock: '...SSSSSS...|..SSssssSS..|..SS....SS..|..SS....SS..|.GGGGGGGGGG.|.GGGGGGGGGg.|.GGGGDDGGGg.|.GGGGDDGGGg.|.GGGGGDGGGg.|.GGGGGDGGGg.|.GGGGGGGGGg.|.gggggggggg.',
  bag: '....OOOO....|...OO..OO...|..OOOOOOOO..|.OOOOOOOOOO.|.OOOOOOOOOO.|.oooooooooo.|.OOOOGGOOOO.|.OOOOGGOOOO.|.OooooooooO.|.OoOOOOOOoO.|.OoOOOOOOoO.|..oooooooo..',
  trash: '....SSSS....|.SSSSSSSSSS.|.ssssssssss.|............|..SSSSSSSS..|..SsSsSsSs..|..SsSsSsSs..|..SsSsSsSs..|..SsSsSsSs..|..SsSsSsSs..|..SSSSSSSs..|..ssssssss..',
  undo: '....WW......|...WWW......|..WWWWWWWW..|.WWWWWWWWWW.|..WWWwwwwWWW|...WWW....WW|....ww....WW|..........WW|.........WWw|...WWWWWWWw.|...WWWWWWw..|...wwwwww...',
  sound: '......W.....|.....WW...B.|....WWW....B|.WWWWWW.B..B|.WWWWWW..B.B|.WWWWWW..B.B|.WWWWWW..B.B|.WWWWWW..B.B|.wwwWWW.B..B|....wWW....B|.....wW...B.|......w.....',
  zoom: '...WWWWW....|..WBBBBBW...|.WBBWWBBBW..|.WBWWBBBBW..|.WBWBBBBBW..|.WBBBBBBBW..|.WBBBBBBBW..|..WBBBBBW...|...WWWWWOO..|........OOO.|.........OOO|..........Oo',
  door: '...SSSSSS...|..SSSSSSSS..|.SSOOOOOOSS.|.SOOOooOOOS.|.SOOOooOOOS.|.SOOOooOOOS.|.SOOOooOOOS.|.SOOOooOGOS.|.SOOOooOGOS.|.SOOOooOOOS.|.SOOOooOOOS.|.SOOOooOOOS.',
  person: '....oooo....|...oooooo...|...oWWWWo...|...oWWWWo...|...oooooo...|....oooo....|..RRRRRRRR..|.RRRRRRRRRR.|WRRRRRRRRRRW|WWrRRRRRRrWW|WWrRRRRRRrWW|..BBBBBBBB..',
  play: '............|..NN........|..NNNN......|..NNNNNN....|..NNNNNNNN..|..NNNNNNNNN.|..NNNNNNNNn.|..NNNNNNnn..|..NNNNnn....|..NNnn......|..nn........|............',
  exit: 'SSSSSSS.....|SoooooS.....|SooooDS..W..|SoooDDS..WW.|SooDDDS..WWW|SooDDWWWWWWW|SooDDWWWWWWW|SooDDDS..WWW|SooDDDS..WW.|SooDDDS..W..|SSSDDDS.....|...SSSS.....',
  help: '...GGGGGG...|..GGGGGGGG..|.GGG....GGg.|.GGg....GGg.|.gg.....GGg.|.......GGg..|......GGg...|.....GGg....|.....GGg....|.....ggg....|.....GGg....|.....GGg....',
  up: '............|............|.....WW.....|....WWWW....|...WWWWWW...|..WWWwwWWW..|.WWWw..wWWW.|.WWw....wWW.|.ww......ww.|............|............|............',
  down: '............|............|.WW......WW.|.WWW....WWW.|.wWWW..WWWw.|..wWWWWWWw..|...wWWWWw...|....wWWw....|.....ww.....|............|............|............',
  heart: '............|..RRR..RRR..|.RWWRRRRRRR.|RWWRRRRRRRRR|RWRRRRRRRRRR|RRRRRRRRRRRr|.RRRRRRRRRr.|..RRRRRRRr..|...RRRRRr...|....RRRr....|.....Rr.....|............',
  box: '.OOOOOOOOOO.|OOOOOOOOOOOO|oooooooooooo|OOOOOGGOOOOO|OOOOOGGOOOOO|OOOOOggOOOOO|OOOOOOOOOOOO|OOoOOOOOOoOO|OOOOOOOOOOOO|OOOOOOOOOOOO|oooooooooooo|.oooooooooo.',
  gem: '............|...GGGGGG...|..GWWGGGGG..|.GWWGGGGGGg.|GGWGGGGGGGgg|GGGGGGGGGGgg|gGGGGGGGGggg|.gGGGGGGgg..|..gGGGGgg...|...gGGgg....|....ggg.....|............',
  pin: '...RRRRRR...|..RWWRRRRR..|.RWWRRRRRRr.|.RWRRWWRRRr.|.RRRWWWWRRr.|.RRRWWWWRRr.|.RRRRWWRRRr.|..RRRRRRRr..|...RRRRRr...|....RRRr....|.....Rr.....|.....r......',
};

const SLASHED = { 'mic-off': 'mic', 'sound-off': 'sound' };
const OUTLINE = '#1a1014';
const canvases = new Map();

function draw(name) {
  const rows = MAPS[SLASHED[name] || name].split('|');
  const c = createOffscreen(14, 14);
  const x = c.getContext('2d');
  const cells = [];
  rows.forEach((row, yy) => {
    for (let xx = 0; xx < 12; xx++) {
      let ch = row[xx] || '.';
      if (SLASHED[name] && (xx + yy === 11 || xx + yy === 12)) ch = 'R';
      if (ch !== '.') cells.push([xx + 1, yy + 1, PALETTE[ch]]);
    }
  });
  x.fillStyle = OUTLINE;
  for (const [cx, cy] of cells) {
    x.fillRect(cx - 1, cy, 3, 1);
    x.fillRect(cx, cy - 1, 1, 3);
  }
  for (const [cx, cy, col] of cells) {
    x.fillStyle = col;
    x.fillRect(cx, cy, 1, 1);
  }
  return c;
}

export function getPixelIcon(name) {
  if (!canvases.has(name)) canvases.set(name, draw(name));
  return canvases.get(name);
}

/** Metin içine gömülecek simge etiketi. */
export function iconHtml(name) {
  return `<i class="px px-${name}" aria-hidden="true"></i>`;
}

export function setButtonLabel(btn, icon, text) {
  btn.innerHTML = iconHtml(icon);
  btn.append(text);
}

export function installPixelIcons() {
  const css = [...Object.keys(MAPS), ...Object.keys(SLASHED)].map((n) => {
    const src = getPixelIcon(n);
    const c = document.createElement('canvas');
    c.width = 14;
    c.height = 14;
    c.getContext('2d').drawImage(src, 0, 0);
    return `.px-${n}{background-image:url(${c.toDataURL()})}`;
  });
  const style = document.createElement('style');
  style.textContent = css.join('');
  document.head.appendChild(style);
}

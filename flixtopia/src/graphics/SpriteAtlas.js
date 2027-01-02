import { treePalette, TREE_STAGES, seedPalette, SEED_PIXELS } from './TreePixels.js';
import { drawCaveTile } from './CaveBg.js';
import { drawUserMainDoor, drawUserSign, drawUserGemFrames, drawDropGemFrames } from './UserArt.js';
import { BlobTiles, NATURAL_TURF } from './BlobTiles.js';
import { TILE_SIZE, ITEM_ID, isSeedId } from '../core/Constants.js';
import { ITEMS, FRAME_BLOCKS, GEM_BLOCKS, LOCKS, WEATHER_MACHINES, getItem } from '../data/ItemDatabase.js';
import { buildLockArt, drawLock } from './LockArt.js';
import { frameTile, framePalette, rainbowSprite, OPAL } from './FrameBlock.js';
import { gemTile } from './GemBlock.js';
import { drawGate, drawLinkDoor } from './DoorArt.js';
import { drawVend } from './VendArt.js';
import { drawWeatherMachine } from './WeatherMachine.js';
import { drawLog, leafTile } from './WoodLeaf.js';
import { createOffscreen, compileMatrix } from './PixelMatrix.js';
import { registerParametricSprites } from './ParametricSpriteGen.js';
import * as Terrain from './TerrainArt.js';

// Kullanıcının verdiği piksel görsellerden birebir alındı (20×20).
const ICON_FIST = [
  '....................',
  '....................',
  '........aaaaaa......',
  '.......abbbbbbaaaa..',
  '......abbbbbbbabbba.',
  '.....abbbccabbacbbba',
  '....abbbbdaabbbaccca',
  'aaaabbbbbcdacbbaaaa.',
  'abbbbbbbbcadaccabbba',
  'abbbbbbbbcaddaacbbba',
  'abbbbbbbcaaddcccccca',
  'abbbbcccaddaaaaaaaa.',
  'abbbbbbccdaccbbbbba.',
  'accccbbbbcaccccccca.',
  'acccacbbbcdaaaaaaa..',
  'aaaaacccccaccbbba...',
  '.....aaccccacccca...',
  '.......aaaaaaaaa....',
  '....................',
  '....................',
];

const ICON_WRENCH = [
  '............aaaa....',
  '...........abbca....',
  '..........abcda.....',
  '.........abcda....a.',
  '.........acdea...aca',
  '.........acdca..acda',
  '.........acddcaacdda',
  '.........acdddccddfa',
  '........acdedddddfa.',
  '.......acdddeeeefa..',
  '......acdddefaaaa...',
  '.....acdddefa.......',
  '....acdddega........',
  '...acdddega.........',
  '..acdddega..........',
  '.acdddega...........',
  'acdddega............',
  'adddega.............',
  'aeeega..............',
  '.aaaa...............',
];

// Mağazadaki çanta genişletme simgesi (16×16)
const ICON_BAG = [
  '................',
  '.....oooooo.....',
  '....obbbbbbo....',
  '....ob.oo.bo....',
  '...oooooooooo...',
  '..ohhhhhhhhhho..',
  '..ohmmmmmmmmdo..',
  '..oooooooooooo..',
  '.ohmmmmyymmmmdo.',
  '.ohmmmyyyymmmdo.',
  '.ohmmmmyymmmmdo.',
  '.ohmmmmmmmmmmdo.',
  '.ohmmoooooommdo.',
  '.ohmmommmmommdo.',
  '.oddddddddddddo.',
  '..oooooooooooo..',
];

export class SpriteAtlas {
  constructor() {
    this.blobTiles = new BlobTiles();
    this.autoTileSheets = new Map();       // itemId -> canvas (512×32)
    this.animatedAutoTiles = new Map();    // itemId -> [canvas0, canvas1, canvas2]
    this.staticTiles = new Map();          // itemId -> canvas (32×32)
    this.icons = new Map();                // itemId -> canvas (32×32)
    this.seedIcons = new Map();
    this.treeCache = new Map();
    this.shapedCracks = new Map();         // eşyanın biçimine göre kesilmiş çatlaklar
    this.dropGemFrames = new Map();        // yerdeki gem: boyu değere göre
    this.gemFrames = new Map();            // value (1,5,10,50,100) -> [f0, f1, f2]
    this.blockPalettes = new Map();
    this.lockArt = new Map();              // itemId -> { shackle: [canvas], body: [canvas] }
    this.cracks = [];
    this.growtokenIcon = null;
    this.weatherOff = new Map();           // kapalı hava makinesi; simge ve staticTiles açık hâlidir
  }

  build() {
    // 1. 16 durumlu Auto-Tile bloklar (16×16 pixel-art doku -> 32×32 keskin render)
    this._buildAutoTile(ITEM_ID.DIRT, (ctx, ox, m) => this._drawDirt(ctx, ox, m, m & 1 ? 0 : NATURAL_TURF));
    this._buildAutoTile(ITEM_ID.ROCK, (ctx, ox, m) => this._drawRock(ctx, ox, m));

    // 2. 3 Karelik Canlı Animasyonlu Lav (Auto-Tile!)
    const lavaFrames = [0, 1, 2].map((frame) => {
      const sheet = createOffscreen(TILE_SIZE * 16, TILE_SIZE);
      const ctx = sheet.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      for (let mask = 0; mask < 16; mask++) {
        this._drawLava(ctx, mask * TILE_SIZE, mask, frame);
      }
      return sheet;
    });
    this.animatedAutoTiles.set(ITEM_ID.LAVA, lavaFrames);
    this.autoTileSheets.set(ITEM_ID.LAVA, lavaFrames[0]);

    // 3. Statik bloklar
    this._buildStatic(ITEM_ID.CAVE_BG, (ctx) => this._drawCaveBg(ctx));
    this._buildAutoTile(ITEM_ID.BEDROCK, (ctx, ox, m) => Terrain.drawBedrock(ctx, ox, m));

    this.staticTiles.set(ITEM_ID.WHITE_DOOR, drawUserMainDoor());
    this.staticTiles.set(ITEM_ID.SIGN, drawUserSign());
    this.staticTiles.set(ITEM_ID.LINK_DOOR, drawLinkDoor());
    this.gates = { open: drawGate(true), shut: drawGate(false) };
    this.staticTiles.set(ITEM_ID.GATE, this.gates.shut);
    this.icons.set(ITEM_ID.GATE, this.gates.open); // yandan görünüşü simgede tanınmaz, ön yüzü kullanılır

    this.vendFull = drawVend(true);
    this.staticTiles.set(ITEM_ID.OTOMAT, drawVend(false));

    // 4. Araç ikonları
    this.icons.set(ITEM_ID.FIST, compileMatrix(ICON_FIST, { a: '#221414', b: '#fdd6bc', c: '#f29970', d: '#be6141' }, { scale: 2 }));
    this.icons.set(ITEM_ID.WRENCH, compileMatrix(ICON_WRENCH, { a: '#17181c', b: '#ffffff', c: '#e1e5ea', d: '#c0c6d6', e: '#97a2b1', f: '#4a5568', g: '#313a4b' }, { scale: 2 }));

    this.icons.set('bag', compileMatrix(ICON_BAG, { o: '#2b170f', h: '#d08a4a', m: '#a05f2e', d: '#6f3d1d', b: '#7d4a26', y: '#f6c92b' }, { scale: 2 }));

    // Çerçeveli renkli bloklar
    for (const [id] of FRAME_BLOCKS) this.staticTiles.set(id, frameTile(id));
    for (const [id] of GEM_BLOCKS) this.staticTiles.set(id, gemTile(id));

    for (const [id, weather] of WEATHER_MACHINES) {
      this.staticTiles.set(id, drawWeatherMachine(weather));
      this.weatherOff.set(id, drawWeatherMachine(weather, false));
    }

    // Odun ve yaprak, arka planlarıyla
    this._buildStatic(ITEM_ID.LOG_BLOCK, (ctx) => drawLog(ctx, false));
    this._buildStatic(ITEM_ID.LOG_BACKGROUND, (ctx) => drawLog(ctx, true));
    for (const id of [ITEM_ID.LEAF_BLOCK, ITEM_ID.LEAF_BACKGROUND]) this.staticTiles.set(id, leafTile(id));

    // Kilitler: kareleri dünyada Renderer oynatır, simge ilk karedir
    for (const [id] of LOCKS) {
      this.lockArt.set(id, buildLockArt(id));
      this._buildStatic(id, (ctx) => drawLock(ctx, this.lockArt.get(id), 0, 0, 0));
    }

    // Parametrik 32×32 Hue-Shifted Blok/Farmable/Makine Sprite Üretimi (Tek Seferde Cache)
    registerParametricSprites(this, ITEMS);

    // Blok ikonları + palet çıkarıcı
    for (const key of Object.keys(ITEMS)) {
      const id = Number(key);
      if (id === ITEM_ID.AIR) continue;
      if (!this.icons.has(id)) {
        const icon = createOffscreen(TILE_SIZE, TILE_SIZE);
        const ictx = icon.getContext('2d');
        ictx.imageSmoothingEnabled = false;
        if (this.autoTileSheets.has(id)) {
          ictx.drawImage(this.autoTileSheets.get(id), 0, 0, TILE_SIZE, TILE_SIZE, 0, 0, TILE_SIZE, TILE_SIZE);
        } else if (this.staticTiles.has(id)) {
          ictx.drawImage(this.staticTiles.get(id), 0, 0);
        }
        this.icons.set(id, icon);
      }
      this._extractPalette(id, this.icons.get(id));
    }

    // Çatlak kaplamaları
    for (let stage = 0; stage < Terrain.CRACK_STAGES; stage++) this.cracks.push(this._createCrackStage(stage));

    // 5 Seviye Fasetli Gemler (Her biri 3 parıltı karesi!)
    for (const val of [1, 5, 10, 50, 100]) {
      this.gemFrames.set(val, drawUserGemFrames(val));
      this.dropGemFrames.set(val, drawDropGemFrames(val));
    }
    this.growtokenIcon = this._createGrowtokenSprite();
  }

  _extractPalette(itemId, canvas) {
    if (!canvas) return;
    try {
      const ctx = canvas.getContext('2d');
      const data = ctx.getImageData(4, 4, 24, 24).data;
      const colors = [];
      for (let i = 0; i < data.length; i += 28) {
        if (data[i + 3] > 180) {
          const hex = `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`;
          if (!colors.includes(hex)) colors.push(hex);
          if (colors.length >= 6) break;
        }
      }
      if (colors.length > 0) this.blockPalettes.set(itemId, colors);
    } catch {
      // ignore
    }
  }

  getBlockPalette(itemId) {
    return this.blockPalettes.get(itemId) || [getItem(itemId).color || '#cbd5e1'];
  }

  getTreeSprite(progress, blockId = ITEM_ID.DIRT) {
    if (!this.treeCache.has(blockId)) {
      const palette = treePalette(blockId);
      this.treeCache.set(blockId, TREE_STAGES.map(rows => compileMatrix(rows, palette)));
    }
    const stages = this.treeCache.get(blockId);
    return stages[Math.floor(progress * (stages.length - 1))];
  }

  _buildAutoTile(itemId, drawFn) {
    const sheet = createOffscreen(TILE_SIZE * 16, TILE_SIZE);
    const ctx = sheet.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let mask = 0; mask < 16; mask++) drawFn(ctx, mask * TILE_SIZE, mask);
    this.autoTileSheets.set(itemId, sheet);
  }

  _buildStatic(itemId, drawFn) {
    const c = createOffscreen(TILE_SIZE, TILE_SIZE);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx);
    this.staticTiles.set(itemId, c);
  }

  _drawDirt(ctx, ox, mask, turf = 0) {
    ctx.drawImage(this.blobTiles.get(ITEM_ID.DIRT, mask, 0, turf, 0, 0, 0), ox, 0);
  }

  _drawRock(ctx, ox, mask) {
    ctx.drawImage(this.blobTiles.get(ITEM_ID.ROCK, mask, 0, 0, 0, 0, 0), ox, 0);
  }

  _drawLava(ctx, ox, mask, frame = 0) {
    Terrain.drawLava(ctx, ox, mask, frame);
  }

  _drawCaveBg(ctx) {
    drawCaveTile(ctx);
  }

  _createGrowtokenSprite() {
    const c = createOffscreen(16, 16);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#713f12';
    ctx.fillRect(3, 1, 10, 14);
    ctx.fillRect(1, 3, 14, 10);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(4, 2, 8, 12);
    ctx.fillRect(2, 4, 12, 8);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(5, 4, 6, 2);
    ctx.fillStyle = '#a16207';
    ctx.fillRect(6, 6, 4, 5);
    return c;
  }

  _createSeedSprite(seedDef) {
    const draw = (def) => compileMatrix(SEED_PIXELS, seedPalette(def));
    if (seedDef.seedStyle) {
      return rainbowSprite(color => draw({ seedColor1: color, seedColor2: framePalette(color).s }), seedDef.seedStyle === 'opal' ? OPAL : undefined);
    }
    return draw(seedDef);
  }

  _createCrackStage(stage) {
    return Terrain.drawCrack(stage);
  }

  getTileSprite(itemId, mask = 0, animFrame = 0) {
    if (this.animatedAutoTiles.has(itemId)) {
      const frames = this.animatedAutoTiles.get(itemId);
      const sheet = frames[animFrame % frames.length];
      return { image: sheet, sx: (mask & 15) * TILE_SIZE, sy: 0, sw: TILE_SIZE, sh: TILE_SIZE };
    }
    if (this.autoTileSheets.has(itemId)) {
      return {
        image: this.autoTileSheets.get(itemId),
        sx: (mask & 15) * TILE_SIZE,
        sy: 0,
        sw: TILE_SIZE,
        sh: TILE_SIZE,
      };
    }
    if (this.staticTiles.has(itemId)) {
      return { image: this.staticTiles.get(itemId), sx: 0, sy: 0, sw: TILE_SIZE, sh: TILE_SIZE };
    }
    return null;
  }

  /** Kırılma çizgisi. Kareyi doldurmayan eşyada (tabela, kapı) yalnız eşyanın üstünde görünür. */
  getCrackSprite(ratio, itemId = 0) {
    if (ratio <= 0) return null;
    const stage = Terrain.crackStage(ratio);
    const shape = this.staticTiles.get(itemId);
    if (!shape) return this.cracks[stage];
    const key = itemId * Terrain.CRACK_STAGES + stage;
    if (!this.shapedCracks.has(key)) {
      const c = createOffscreen(TILE_SIZE, TILE_SIZE);
      const ctx = c.getContext('2d');
      ctx.drawImage(this.cracks[stage], 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(shape, 0, 0);
      this.shapedCracks.set(key, c);
    }
    return this.shapedCracks.get(key);
  }

  /** Yerdeki gem: boyu değerine göredir. Arayüz simgeleri getGemSprite ile hep 16 pikseldir. */
  getDropGem(value, frame = 0) {
    return (this.dropGemFrames.get(value) || this.dropGemFrames.get(1))[frame];
  }

  getGemSprite(value, frame = 0) {
    const frames = this.gemFrames.get(value) || this.gemFrames.get(1);
    return frames[frame % frames.length];
  }

  getIconCanvas(itemId) {
    if (isSeedId(itemId)) {
      if (!this.seedIcons.has(itemId)) {
        this.seedIcons.set(itemId, this._createSeedSprite(getItem(itemId)));
      }
      return this.seedIcons.get(itemId);
    }
    return this.icons.get(itemId) || null;
  }
}

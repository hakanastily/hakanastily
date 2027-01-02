import {
  GATE_CLOSE_SEC,
  WORLD_WIDTH,
  WORLD_HEIGHT,
  PHYSICS, TILE_SIZE,
  ITEM_ID,
  TILE_HEAL_DELAY,
  USE_AGAIN_SEC,
  LAYER,
  WEATHER,
  DEFAULT_WEATHER,
  REMOVED_BLOCKS,
  MAX_MACHINE_STOCK,
  isSeedId,
  getSeedId,
  getBlockIdFromSeed,
} from '../core/Constants.js';
import { digHits, getItem, isWearable } from '../data/ItemDatabase.js';
import { findSpliceResult } from '../data/SplicingRecipes.js';
import { cleanName, lockArea, lockAt, lockPlaceError, mayBuild, mayManage, perksOf, worldLockOf } from '../systems/Locks.js';
import { BREAK_PICKUP_SEC, WorldDrop, splitGemsIntoDrops, mergeNearbyItemDrops } from '../entities/WorldDrop.js';

/** Toprak, içine gömülü kaya ve lavla kontursuz birleşir. */
/** Yalnız moderatörün kırıp koyabildiği bloklar. Sunucu da denetler (server.js applyCell). */
export const MOD_ONLY = new Set([ITEM_ID.BEDROCK, ITEM_ID.WHITE_DOOR]);

/** Sol üst köşesi (x, y) olan oyuncunun gövdesi bu karede mi? slack: kareye bu kadar piksel taşması sayılmaz. İstemci ve sunucu kullanır. */
export function bodyInTile(x, y, tx, ty, slack = 0) {
  const left = tx * TILE_SIZE, top = ty * TILE_SIZE;
  return x + slack < left + TILE_SIZE && x + PHYSICS.PLAYER_WIDTH - slack > left
    && y + slack < top + TILE_SIZE && y + PHYSICS.PLAYER_HEIGHT - slack > top;
}
/** Kodeksi yalnız moderatöre açık eşya: bedrock, beyaz kapı ve bunların, kilitlerin, giyilebilirlerin tohumu. */
export const hiddenInCodex = (item) => {
  const base = item.isSeed ? getItem(item.blockId) : item;
  return MOD_ONLY.has(base.id) || Boolean(item.isSeed && (base.isLock || isWearable(base)));
};
const breakHardness = (item) => Math.min(item.hardness, 12); // bedrock ve kapı moderatörde makul sürede kırılsın

function blocksJoin(id, n) {
  return n === id || (id === ITEM_ID.ROCK && (n === ITEM_ID.DIRT || n === ITEM_ID.LAVA)) || (id === ITEM_ID.DIRT && (n === ITEM_ID.ROCK || n === ITEM_ID.LAVA || n === ITEM_ID.BEDROCK));
}

export class World {
  constructor(name = 'START') {
    this.name = name.toUpperCase();
    this.width = WORLD_WIDTH;
    this.height = WORLD_HEIGHT;

    const total = this.width * this.height;
    this.fg = new Uint16Array(total);
    this.bg = new Uint16Array(total);
    this.placedDirt = new Set();
    this.placedBg = new Set(); // sonradan koyulan arka planlar (doğal mağara duvarından ayırmak için)
    this.autoTileMasks = new Uint8Array(total);
    this.lightDirty = true;

    this.spawnX = Math.floor(this.width / 2);
    this.spawnY = 23;
    this._weather = DEFAULT_WEATHER;

    this.damages = new Map();
    this.tileShakes = new Map(); // idx -> { timer, maxTimer, flashTimer }
    this.trees = new Map();
    this.locks = new Map();
    this.signs = new Map();
    this.doors = new Map();

    // Faz 2 Makine & Sosyal Blok Verileri
    // Otomat: tileIndex -> { itemId, stock, price, earned } (systems/Vend.js)
    this.vendingMachines = new Map();
    // tileIndex -> { itemId, stock }
    this.magplants = new Map();
    // tileIndex -> { items: { [seedId]: count }, total: number }
    this.gaias = new Map();
    // tileIndex -> { items: { [blockId]: count }, total: number }
    this.uts = new Map();
    // tileIndex -> { itemId }
    this.displayBoxes = new Map();
    // tileIndex -> { items: [{ itemId, count, donor }] }
    this.donationBoxes = new Map();
    // tileIndex -> { equipped: { hat, hair, face, shirt, pants, shoes, hand, wings } }
    this.mannequins = new Map();
    // tileIndex -> { type: 'punch_jammer'|'signal_jammer'|'zombie_jammer', enabled: boolean }
    this.jammers = new Map();

    // Wiki Remix Faz 1 Makine & Mantık Haritaları
    this.atms = new Map();             // idx -> { lastCollectMs }
    this.tackleBoxes = new Map();      // idx -> { lastCollectMs }
    this.gravityWells = new Map();     // idx -> { mode: 'low'|'reverse', enabled: true }
    this.teleporters = new Map();      // idx -> { channel: 'A1' }
    this.storageChests = new Map();    // idx -> { items: [{ itemId, count }] }
    this.securityCameras = new Map();  // idx -> { logs: [{ time, text }] }
    this.bulletinBoards = new Map();   // idx -> { notes: [{ author, text, time }] }
    this.noteBlocks = new Map();       // idx -> { pitch: 'C4', inst: 'piano' }
    this.switches = new Map();         // idx -> { on: false }
    this.diceStates = new Map();       // idx -> { value: 6, spinTimer: 0 }
    this.rouletteStates = new Map();   // idx -> { value: 0, color: 'Yeşil', spinTimer: 0 }
    this.openPortcullises = new Set();
    this.hammered = new Set(); // çekiçle çimi kaldırılan ya da komşularından ayrılan kareler
    this.grassed = new Set(); // kendiliğinden çimlenmeyen yerde çekiçle çim koyulan topraklar
    this.snowed = new Set(); // kendiliğinden karlanmayan yerde çekiçle kar koyulan topraklar
    this.openLids = new Set(); // kapağı açık sandıklar
    this.lockedGates = new Set(); // kilitli geçit kapıları
    this.swungGates = new Map(); // kanadı açık geçitler: kare -> kapanmasına kalan saniye; kaydedilmez
    this.walker = null; // bu ekranın oyuncusu: { name, isMod, inside: [kare] }; sunucuda yoktur
    this.tvChannels = new Map();
    this.neonSignColors = new Map();
    this.bioLabs = new Map();          // idx -> { lastCollectMs }
    this.aquariums = new Map();        // idx -> { fishId, weightLb }

    // Kilit alanı vurgu sayacı (Wrench veya koyma sonrası ekstra parlama)
    this.highlightLockIdx = -1;
    this.highlightLockTimer = 0;
    this.highlightLockAge = 0;

    this.drops = [];
    this._mergeTimer = 0;
    this._suctionTimer = 0;
  }


  /** Gökyüzünde görünen hava: dünya kilidinde seçilmişse o, yoksa dünyanınki. */
  get sky() {
    const lock = worldLockOf(this.locks);
    return (lock?.sky && perksOf(lock.itemId).sky && lock.sky) || this._weather;
  }

  get weather() {
    return this._weather;
  }

  set weather(val) {
    if (this._weather !== val) {
      this._weather = val;
      this.lightDirty = true;
    }
  }

  /**
   * Hava makinesine vuruldu: o havayı açar, zaten açıksa ana havaya (DEFAULT_WEATHER) döner. Kilitte seçilmiş hava varsa önce o kalkar,
   * çünkü gökyüzünde kilidinki görünür; onu yalnız kilidi yönetebilen kaldırır. Döner: değişti mi, 'lock' ya da false.
   */
  switchWeather(type, ownsLock) {
    const lock = worldLockOf(this.locks);
    const next = this.sky === type ? DEFAULT_WEATHER : type;
    if (next === this.sky) return false;
    if (lock?.sky && this.sky === lock.sky) {
      if (!ownsLock(lock)) return 'lock';
      lock.sky = '';
    }
    this.weather = next;
    this.lightDirty = true;
    return true;
  }

  /** Çalışan makine kırıldı: aynı havanın başka makinesi yoksa dünya ana havaya döner. */
  weatherMachineGone(type) {
    if (this._weather === type && !this.fg.some((id) => id && getItem(id).weatherType === type)) this.weather = DEFAULT_WEATHER;
  }

  /** (tx, ty) karesi verilen blokla kenarsız birleşiyor mu? Dünya dışı dolu sayılır. */
  joinsWith(id, tx, ty) {
    if (!this.inBounds(tx, ty)) return true;
    const idx = this.getIndex(tx, ty);
    return blocksJoin(id, this.fg[idx]) && !(this.hammered.has(idx) && getItem(id).joinsSame);
  }

  setHammered(tx, ty, on) {
    const idx = this.getIndex(tx, ty);
    if (on) this.hammered.add(idx);
    else this.hammered.delete(idx);
    this._updateAutoTileNeighborhood(tx, ty);
    this.lightDirty = true;
  }

  _recomputeAutoTileMaskAt(tx, ty) {
    if (!this.inBounds(tx, ty)) return;
    const idx = this.getIndex(tx, ty);
    const id = this.fg[idx];
    if (id === ITEM_ID.AIR || (this.hammered.has(idx) && getItem(id).joinsSame)) {
      this.autoTileMasks[idx] = 0;
      return;
    }
    let mask = 0;
    if (this.joinsWith(id, tx, ty - 1)) mask |= 1;
    if (this.joinsWith(id, tx + 1, ty)) mask |= 2;
    if (this.joinsWith(id, tx, ty + 1)) mask |= 4;
    if (this.joinsWith(id, tx - 1, ty)) mask |= 8;
    this.autoTileMasks[idx] = mask;
  }

  _updateAutoTileNeighborhood(tx, ty) {
    this._recomputeAutoTileMaskAt(tx, ty);
    this._recomputeAutoTileMaskAt(tx, ty - 1);
    this._recomputeAutoTileMaskAt(tx + 1, ty);
    this._recomputeAutoTileMaskAt(tx, ty + 1);
    this._recomputeAutoTileMaskAt(tx - 1, ty);
  }

  rebuildAllAutoTileMasks() {
    for (let ty = 0; ty < this.height; ty++) {
      for (let tx = 0; tx < this.width; tx++) {
        this._recomputeAutoTileMaskAt(tx, ty);
      }
    }
    this.lightDirty = true;
  }

  inBounds(tx, ty) {
    return tx >= 0 && tx < this.width && ty >= 0 && ty < this.height;
  }

  getIndex(tx, ty) {
    return ty * this.width + tx;
  }

  getFG(tx, ty) {
    if (!this.inBounds(tx, ty)) return ITEM_ID.BEDROCK;
    return this.fg[this.getIndex(tx, ty)];
  }

  getBG(tx, ty) {
    if (!this.inBounds(tx, ty)) return ITEM_ID.AIR;
    return this.bg[this.getIndex(tx, ty)];
  }

  _clearTileMetadata(idx) {
    this.placedDirt.delete(idx);
    this.locks.delete(idx);
    this.signs.delete(idx);
    this.doors.delete(idx);
    this.vendingMachines.delete(idx);
    this.magplants.delete(idx);
    this.gaias.delete(idx);
    this.uts.delete(idx);
    this.displayBoxes.delete(idx);
    this.donationBoxes.delete(idx);
    this.mannequins.delete(idx);
    this.jammers.delete(idx);
    this.atms.delete(idx);
    this.tackleBoxes.delete(idx);
    this.gravityWells.delete(idx);
    this.teleporters.delete(idx);
    this.storageChests.delete(idx);
    this.securityCameras.delete(idx);
    this.bulletinBoards.delete(idx);
    this.noteBlocks.delete(idx);
    this.switches.delete(idx);
    this.diceStates.delete(idx);
    this.rouletteStates.delete(idx);
    this.openPortcullises.delete(idx);
    this.hammered.delete(idx);
    this.grassed.delete(idx);
    this.snowed.delete(idx);
    this.openLids.delete(idx);
    this.lockedGates.delete(idx);
    this.tvChannels.delete(idx);
    this.neonSignColors.delete(idx);
    this.bioLabs.delete(idx);
    this.aquariums.delete(idx);
  }

  setFG(tx, ty, itemId) {
    if (!this.inBounds(tx, ty)) return false;
    if (REMOVED_BLOCKS.has(itemId)) itemId = ITEM_ID.AIR;
    const idx = this.getIndex(tx, ty);
    const prev = this.fg[idx];
    if (prev !== itemId) {
      this._clearTileMetadata(idx);
      const def = getItem(itemId);
      if (def.machineType === 'magplant') {
        this.magplants.set(idx, { itemId: 0, stock: 0 });
      } else if (def.machineType === 'gaia') {
        this.gaias.set(idx, { items: {}, total: 0 });
      } else if (def.machineType === 'ut') {
        this.uts.set(idx, { items: {}, total: 0 });
      } else if (def.machineType === 'display') {
        this.displayBoxes.set(idx, { itemId: 0 });
      } else if (def.machineType === 'donation') {
        this.donationBoxes.set(idx, { items: [] });
      } else if (def.machineType === 'mannequin') {
        this.mannequins.set(idx, { equipped: {} });
      } else if (def.machineType === 'punch_jammer' || def.machineType === 'signal_jammer' || def.machineType === 'zombie_jammer') {
        this.jammers.set(idx, { type: def.machineType, enabled: true });
      } else if (def.machineType === 'atm') {
        this.atms.set(idx, { lastCollectMs: Date.now() });
      } else if (def.machineType === 'tackle') {
        this.tackleBoxes.set(idx, { lastCollectMs: Date.now() });
      } else if (def.machineType === 'gravity_well') {
        this.gravityWells.set(idx, { mode: 'low', enabled: true });
      } else if (def.machineType === 'teleporter') {
        this.teleporters.set(idx, { channel: 'A1' });
      } else if (def.machineType === 'storage_chest') {
        this.storageChests.set(idx, { items: [] });
      } else if (def.machineType === 'security_camera') {
        this.securityCameras.set(idx, { logs: [] });
      } else if (def.machineType === 'bulletin_board') {
        this.bulletinBoards.set(idx, { notes: [] });
      } else if (def.machineType === 'note_block') {
        this.noteBlocks.set(idx, { pitch: 'C4', inst: 'piano' });
      } else if (def.machineType === 'logic_switch') {
        this.switches.set(idx, { on: false });
      } else if (def.machineType === 'dice') {
        this.diceStates.set(idx, { value: 6, spinTimer: 0 });
      } else if (def.machineType === 'biolab') {
        this.bioLabs.set(idx, { lastCollectMs: Date.now() });
      } else if (def.machineType === 'aquarium') {
        this.aquariums.set(idx, { fishId: 0, weightLb: 0 });
      } else if (def.machineType === 'roulette') {
        this.rouletteStates.set(idx, { value: 0, color: 'Yeşil', spinTimer: 0 });
      }
    }
    if (itemId === ITEM_ID.DIRT) this.placedDirt.add(idx);
    this.fg[idx] = itemId;
    this.damages.delete(idx);
    this._updateAutoTileNeighborhood(tx, ty);
    this.lightDirty = true;
    return true;
  }

  setBG(tx, ty, itemId) {
    if (!this.inBounds(tx, ty)) return false;
    const idx = this.getIndex(tx, ty);
    this.bg[idx] = itemId;
    if (itemId === ITEM_ID.AIR) this.placedBg.delete(idx);
    else this.placedBg.add(idx);
    this.damages.delete(idx);
    this.lightDirty = true;
    return true;
  }

  isPunchJammed() {
    for (const j of this.jammers.values()) {
      if (j.type === 'punch_jammer' && j.enabled) return true;
    }
    return false;
  }


  isZombieJammed() {
    for (const j of this.jammers.values()) {
      if (j.type === 'zombie_jammer' && j.enabled) return true;
    }
    return false;
  }

  // ATM Machine: Her 20 saniyede 1 Gem üretir (maks 100 Gem)
  getAtmReadyGems(idx, nowMs = Date.now()) {
    const atm = this.atms.get(idx);
    if (!atm) return 0;
    const elapsedSec = Math.max(0, (nowMs - (atm.lastCollectMs || nowMs)) / 1000);
    return Math.min(100, Math.floor(elapsedSec / 20));
  }

  collectAtmGems(idx, nowMs = Date.now()) {
    const ready = this.getAtmReadyGems(idx, nowMs);
    if (ready <= 0) return 0;
    this.atms.set(idx, { lastCollectMs: nowMs });
    return ready;
  }

  // Tackle Box: Her 45 saniyede 1 olta yemi üretir (maks 20)
  getTackleReadyBaits(idx, nowMs = Date.now()) {
    const tb = this.tackleBoxes.get(idx);
    if (!tb) return 0;
    const elapsedSec = Math.max(0, (nowMs - (tb.lastCollectMs || nowMs)) / 1000);
    return Math.min(20, Math.floor(elapsedSec / 45));
  }

  collectTackleBaits(idx, nowMs = Date.now()) {
    const ready = this.getTackleReadyBaits(idx, nowMs);
    if (ready <= 0) return [];
    this.tackleBoxes.set(idx, { lastCollectMs: nowMs });
    const result = [];
    for (let i = 0; i < ready; i++) {
      const r = Math.random();
      if (r < 0.65) result.push(ITEM_ID.BAIT_WORM);
      else if (r < 0.90) result.push(ITEM_ID.BAIT_SHINY);
      else result.push(ITEM_ID.BAIT_GLOW);
    }
    return result;
  }


  // Bio-Lab Station: Her 30 saniyede 1 kimyasal üretir (maks 15)
  getBioLabReadyChems(idx, nowMs = Date.now()) {
    const bl = this.bioLabs.get(idx);
    if (!bl) return 0;
    const elapsedSec = Math.max(0, (nowMs - (bl.lastCollectMs || nowMs)) / 1000);
    return Math.min(15, Math.floor(elapsedSec / 30));
  }

  collectBioLabChems(idx, nowMs = Date.now()) {
    const ready = this.getBioLabReadyChems(idx, nowMs);
    if (ready <= 0) return [];
    this.bioLabs.set(idx, { lastCollectMs: nowMs });
    const out = [];
    for (let i = 0; i < ready; i++) {
      const r = Math.random();
      if (r < 0.30) out.push(ITEM_ID.CHEM_GREEN);
      else if (r < 0.52) out.push(ITEM_ID.CHEM_RED);
      else if (r < 0.74) out.push(ITEM_ID.CHEM_YELLOW);
      else if (r < 0.90) out.push(ITEM_ID.CHEM_BLUE);
      else out.push(ITEM_ID.CHEM_MYSTERIOUS);
    }
    return out;
  }

  /**
   * Bio-Growth Spray (#317): Büyümekte olan ağacın kalan süresini anında %50 kısaltır!
   * 2. spreyde (veya kalan süre <= 2 sn ise) ağaç anında %100 olgunlaşır.
   */
  applyBioSprayToTree(tx, ty, nowMs = Date.now()) {
    const tree = this.getTree(tx, ty);
    if (!tree) return { ok: false, reason: 'no_tree' };
    const totalMs = (tree.growTimeSec || 30) * 1000;
    const endMs = tree.plantedAtMs + totalMs;
    const remMs = endMs - nowMs;
    if (remMs <= 0) return { ok: false, reason: 'already_ready' };

    tree.sprayCount = (tree.sprayCount || 0) + 1;
    if (tree.sprayCount >= 2 || remMs <= 2000) {
      tree.plantedAtMs = nowMs - totalMs - 1000;
      return { ok: true, matured: true, remainingSec: 0 };
    }
    const cutMs = Math.ceil(remMs * 0.5);
    tree.plantedAtMs -= cutMs;
    const nextRemSec = Math.max(1, Math.ceil((tree.plantedAtMs + totalMs - nowMs) / 1000));
    return { ok: true, matured: false, remainingSec: nextRemSec };
  }

  // Gravity Well: 4.5 blok yarıçapta yerçekimi çarpanı (Düşük: 0.35x, Ters: -0.65x)
  getGravityModifierAt(worldX, worldY) {
    if (this.gravityWells.size === 0) return 1.0;
    for (const [idx, gw] of this.gravityWells.entries()) {
      if (!gw.enabled) continue;
      const gx = ((idx % this.width) + 0.5) * TILE_SIZE;
      const gy = (Math.floor(idx / this.width) + 0.5) * TILE_SIZE;
      if (Math.hypot(worldX - gx, worldY - gy) <= TILE_SIZE * 4.5) {
        return gw.mode === 'reverse' ? -0.65 : 0.50;
      }
    }
    return 1.0;
  }

  findLinkedTeleporter(srcIdx) {
    const src = this.teleporters.get(srcIdx);
    if (!src || !src.channel) return null;
    for (const [idx, tp] of this.teleporters.entries()) {
      if (idx !== srcIdx && tp.channel && tp.channel.toUpperCase() === src.channel.toUpperCase()) {
        return { idx, tx: idx % this.width, ty: Math.floor(idx / this.width) };
      }
    }
    return null;
  }

  recordSecurityEvent(text) {
    if (this.securityCameras.size === 0) return;
    const now = new Date();
    const stamp = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    for (const cam of this.securityCameras.values()) {
      if (!Array.isArray(cam.logs)) cam.logs = [];
      cam.logs.unshift({ time: stamp, text });
      if (cam.logs.length > 40) cam.logs.length = 40;
    }
  }

  isSignalJammed() {
    for (const j of this.jammers.values()) {
      if (j.type === 'signal_jammer' && j.enabled) return true;
    }
    return false;
  }

  isSolid(tx, ty) {
    if (!this.inBounds(tx, ty)) return true;
    const idx = this.getIndex(tx, ty);
    const fgId = this.fg[idx];
    if (fgId === ITEM_ID.PORTCULLIS && this.openPortcullises.has(idx)) return false;
    if (fgId === ITEM_ID.GATE) return this.gateShut(idx);
    const def = getItem(fgId);
    return def.solid && !def.dropBox; // sahibi içine girip eşyasını alır
  }

  /** Kilitli geçitten bu oyuncu geçer mi? Kapsayan kilitte izni olan ve moderatör geçer; hiç kilit yoksa herkes geçer. */
  gateAllows(idx) {
    const who = this.walker;
    if (!who) return true;
    return who.isMod || mayManage(this.locks, idx, who.name);
  }

  /** Geçit bu oyuncuya duvar mı? İçindeyken kilitlenirse sıkışmaz, çıkana kadar geçer. */
  gateShut(idx) {
    return this.lockedGates.has(idx) && !this.gateAllows(idx) && !this.walker.inside.includes(idx);
  }

  /** Gövdenin değdiği kareler. */
  tilesOf(body) {
    const inside = [];
    for (let ty = Math.floor(body.y / TILE_SIZE); ty * TILE_SIZE < body.y + body.h; ty++) {
      for (let tx = Math.floor(body.x / TILE_SIZE); tx * TILE_SIZE < body.x + body.w; tx++) {
        if (this.inBounds(tx, ty)) inside.push(this.getIndex(tx, ty));
      }
    }
    return inside;
  }

  /** Her adımdan önce çağrılır: gövdenin o an bulunduğu kareler geçit kuralında sayılır. */
  setWalker(body, name, isMod) {
    this.walker = { name, isMod, inside: this.tilesOf(body) };
  }

  /** Her adımda çağrılır: içinde oyuncu olan geçidin kanadı açılır, çıkınca kendiliğinden kapanır. */
  swingGates(dt, bodies) {
    for (const [idx, left] of this.swungGates) {
      if (left > dt) this.swungGates.set(idx, left - dt);
      else this.swungGates.delete(idx);
    }
    for (const body of bodies) {
      for (const idx of this.tilesOf(body)) if (this.fg[idx] === ITEM_ID.GATE) this.swungGates.set(idx, GATE_CLOSE_SEC);
    }
  }

  toggleGate(idx) {
    if (!this.lockedGates.delete(idx)) this.lockedGates.add(idx);
    return this.lockedGates.has(idx);
  }

  // ---- Eşya bırakma ve kaplar (sandık, cam). İstemci ve sunucu aynı kuralı kullanır.

  /** Karedeki kabın türü: 'lid', 'open' ya da null. */
  boxAt(tx, ty) {
    return getItem(this.getFG(tx, ty)).dropBox;
  }

  /** Kapağı kapalı sandık: içine eşya girmez, içinden çıkmaz ve içi görünmez. */
  isBoxShut(tx, ty) {
    return this.boxAt(tx, ty) === 'lid' && !this.openLids.has(this.getIndex(tx, ty));
  }

  /** Oyuncunun bıraktığı eşyanın düşeceği kare: baktığı yöndeki komşu kare. */
  dropTile(x, y, facing) {
    return { tx: Math.max(0, Math.min(this.width - 1, Math.floor(x / TILE_SIZE) + facing)), ty: Math.floor(y / TILE_SIZE) };
  }

  /** Eşya bu kareye neden bırakılamaz: 'solid', 'shut' ya da null. */
  dropError(tx, ty) {
    if (this.isSolid(tx, ty)) return 'solid';
    return this.isBoxShut(tx, ty) ? 'shut' : null;
  }

  /** Oyuncu bu karedeki eşyayı toplayabilir mi? Kaptan yalnız kilidin sahibi, izinlisi ve moderatör alır. */
  mayTakeDrop(tx, ty, name, isMod = false, locks = this.locks) {
    if (this.dropError(tx, ty)) return false;
    if (!this.boxAt(tx, ty) || isMod) return true;
    const lock = lockAt(locks, this.getIndex(tx, ty));
    return !lock || mayBuild({ ...lock, isPublic: false }, name);
  }

  /** Doğma yeri: beyaz kapı. Kapı yoksa dünyanın sol köşesine en yakın, ayakta durulabilen kare. */
  getSpawn() {
    if (this.getFG(this.spawnX, this.spawnY) === ITEM_ID.WHITE_DOOR) return { tx: this.spawnX, ty: this.spawnY };
    const door = this.fg.indexOf(ITEM_ID.WHITE_DOOR);
    if (door >= 0) return { tx: door % this.width, ty: Math.floor(door / this.width) };
    for (let tx = 0; tx < this.width; tx++) {
      for (let ty = 0; ty < this.height; ty++) {
        if (!this.isSolid(tx, ty) && this.isSolid(tx, ty + 1) && !getItem(this.getFG(tx, ty)).hazard && !getItem(this.getFG(tx, ty + 1)).hazard) return { tx, ty };
      }
    }
    return { tx: 0, ty: 0 };
  }

  isOneWay(tx, ty) {
    if (!this.inBounds(tx, ty)) return false;
    const def = getItem(this.fg[this.getIndex(tx, ty)]);
    return def.oneWay;
  }

  getTree(tx, ty) {
    if (!this.inBounds(tx, ty)) return null;
    return this.trees.get(this.getIndex(tx, ty)) || null;
  }

  isTreeReady(tree, nowMs = Date.now()) {
    if (!tree) return false;
    return nowMs - tree.plantedAtMs >= tree.growTimeSec * 1000;
  }

  getTreeProgress(tree, nowMs = Date.now()) {
    if (!tree) return 0;
    if (tree.growTimeSec <= 0) return 1;
    return Math.max(0, Math.min(1, (nowMs - tree.plantedAtMs) / (tree.growTimeSec * 1000)));
  }

  getAutoTileMask(tx, ty) {
    if (!this.inBounds(tx, ty)) return 15;
    return this.autoTileMasks[this.getIndex(tx, ty)];
  }

  /**
   * Eşya (blok, kilit, duvar ya da tohum) bu kareye neden konamaz; konabiliyorsa null.
   * Bütün koyma yolları ve menzil çerçevesi yalnız bunu sorar, ayrı doluluk denetimi yazılmaz.
   * İzin, kilit kuralı ve oyuncunun karede durması ayrı denetlenir.
   */
  placeError(tx, ty, itemId, nowMs = Date.now()) {
    if (!this.inBounds(tx, ty)) return 'bounds';
    const idx = this.getIndex(tx, ty);
    const tree = this.trees.get(idx);
    if (!isSeedId(itemId)) {
      if (getItem(itemId).layer === LAYER.BG) return this.bg[idx] === itemId ? 'same_wall' : null;
      return tree || this.fg[idx] !== ITEM_ID.AIR ? 'occupied' : null;
    }
    const seedBlockId = getBlockIdFromSeed(itemId);
    if (tree) {
      if (this.isTreeReady(tree, nowMs)) return 'already_ready';
      if (tree.blockId === seedBlockId) return 'same_seed';
      return findSpliceResult(tree.blockId, seedBlockId) ? null : 'no_recipe';
    }
    if (this.fg[idx] !== ITEM_ID.AIR) return 'occupied';
    return this.isSolid(tx, ty + 1) || this.isOneWay(tx, ty + 1) ? null : 'no_support';
  }

  plantOrSplice(tx, ty, seedBlockId, nowMs = Date.now()) {
    const reason = this.placeError(tx, ty, getSeedId(seedBlockId), nowMs);
    if (reason) return { ok: false, reason };
    const idx = this.getIndex(tx, ty);
    const existingTree = this.trees.get(idx);

    if (existingTree) {
      const resultBlockId = findSpliceResult(existingTree.blockId, seedBlockId);
      const resItem = getItem(resultBlockId);
      const newTree = {
        blockId: resultBlockId,
        plantedAtMs: nowMs,
        growTimeSec: resItem.growTime || 35,
        fruitCount: 1 + Math.floor(Math.random() * 4),
        hits: 0,
      };
      this.trees.set(idx, newTree);
      return {
        ok: true,
        spliced: true,
        parentA: existingTree.blockId,
        parentB: seedBlockId,
        resultBlockId,
        tree: newTree,
      };
    }

    const baseItem = getItem(seedBlockId);
    const tree = {
      blockId: seedBlockId,
      plantedAtMs: nowMs,
      growTimeSec: baseItem.growTime || 25,
      fruitCount: 1 + Math.floor(Math.random() * 4),
      hits: 0,
    };
    this.trees.set(idx, tree);
    return { ok: true, spliced: false, resultBlockId: seedBlockId, tree };
  }

  harvestTree(tx, ty, nowMs = Date.now(), gemMult = 1) {
    const idx = this.getIndex(tx, ty);
    const tree = this.trees.get(idx);
    if (!tree || !this.isTreeReady(tree, nowMs)) return null;

    this.trees.delete(idx);
    const item = getItem(tree.blockId);
    const wx = (tx + 0.5) * TILE_SIZE;
    const wy = (ty + 0.5) * TILE_SIZE;

    const yieldCount = tree.fruitCount || 1 + Math.floor(Math.random() * 4);
    this.spawnItemDrop(tree.blockId, yieldCount, wx, wy);

    if (item.farmable && Math.random() < 0.34) {
      this.spawnItemDrop(getSeedId(tree.blockId), 1, wx, wy - 4);
    }

    const gemReward = Math.max(1, Math.floor((item.rarity || 1) * (0.8 + Math.random() * 1.4) * gemMult));
    this.spawnGemDrops(gemReward, wx, wy);

    // Berry Bush -> Sweet Star-Berry, Ember Pepper -> Ember Spice Mix şansı!
    if (tree.blockId === ITEM_ID.BUSH && Math.random() < 0.45) {
      this.spawnItemDrop(ITEM_ID.ING_FRESH_BERRY, 1, wx, wy - 4, 0);
    } else if (tree.blockId === ITEM_ID.EMBER_PEPPER && Math.random() < 0.45) {
      this.spawnItemDrop(ITEM_ID.ING_SPICY_HERB, 1, wx, wy - 4, 0);
    }
    return { item, yieldCount, gemReward };
  }

  placeLock(tx, ty, item, ownerName = 'Mod') {
    const idx = this.getIndex(tx, ty);
    const owner = cleanName(ownerName);
    const reason = lockPlaceError(this.locks, idx, item.lockWholeWorld, owner);
    if (reason) {
      const existing = this.getWorldOwnerLock();
      if (existing) this.highlightLock(existing.idx);
      return { ok: false, reason, existing };
    }

    this.setFG(tx, ty, item.id);
    // Alan sırası sunucudaki applyCell ile aynı
    this.locks.set(idx, {
      itemId: item.id,
      owner,
      isPublic: false,
      wholeWorld: item.lockWholeWorld,
      ignoreAir: false,
      access: [],
      applied: 0,
      area: this.computeLockArea(idx, item, false),
    });
    this.highlightLock(idx);
    this.recordSecurityEvent(`${ownerName} dünyaya ${item.name} yerleştirdi (${tx}, ${ty}).`);
    return { ok: true };
  }

  computeLockArea(idx, item, ignoreAir) {
    if (item.lockWholeWorld) return [];
    const grid = {
      width: this.width,
      height: this.height,
      fgAt: (i) => this.fg[i],
      isEmpty: (i) => !this.fg[i] && !this.bg[i] && !this.trees.has(i),
    };
    return lockArea(grid, this.locks, idx, item.lockSize, ignoreAir);
  }

  highlightLock(idx) {
    this.highlightLockIdx = idx;
    this.highlightLockTimer = 5.0;
    this.highlightLockAge = 0;
  }

  getWorldOwnerLock() {
    for (const [idx, lock] of this.locks.entries()) {
      if (lock.wholeWorld) {
        // Bloğun hâlâ o karede durduğunu doğrula
        const fgId = this.fg[idx];
        if (getItem(fgId).lockWholeWorld) {
          return {
            idx,
            tx: idx % this.width,
            ty: Math.floor(idx / this.width),
            ...lock,
          };
        }
      }
    }
    return null;
  }

  spawnItemDrop(itemId, count, wx, wy, dir = 0) {
    if (count <= 0) return null;
    if (dir) {
      wx = Math.max(0, Math.min(this.width * TILE_SIZE - 1, wx));
      wy = Math.max(0, Math.min(this.height * TILE_SIZE - 1, wy));
    }
    const drop = new WorldDrop({
      type: 'item',
      itemId,
      count,
      x: wx,
      y: wy,
      pickupDelay: dir !== 0 ? 0.85 : BREAK_PICKUP_SEC,
    });
    if (this.dropSync) this.dropSync.spawn(drop, dir);
    else this.drops.push(drop);
    return drop;
  }

  spawnGemDrops(totalGems, wx, wy) {
    if (totalGems <= 0) return;
    const newDrops = splitGemsIntoDrops(totalGems, wx, wy);
    for (const d of newDrops) {
      if (this.dropSync) this.dropSync.spawn(d);
      else this.drops.push(d);
    }
  }

  /** Açılıp kapanan eşyaya vuruldu. Döner: çalışsın mı; son vuruştan beri USE_AGAIN_SEC geçmediyse false, vuruş hasar verir. */
  punchUses(idx, nowSec) {
    const last = this._lastUse;
    this._lastUse = { idx, at: nowSec };
    return !last || last.idx !== idx || nowSec - last.at >= USE_AGAIN_SEC;
  }

  punchTile(tx, ty, nowSec, options = {}) {
    const { oneHit = false, isMod = false, punchPower = 1, dig = false, gemMult = 1, nowMs = Date.now() } = options;
    if (!this.inBounds(tx, ty)) return { hit: false };

    const idx = this.getIndex(tx, ty);
    const fgId = this.fg[idx];

    // Punch Jammer aktifse (Punch Jammer'ın kendisi ve One-Hit hariç) yumruk engellenir
    if (this.isPunchJammed() && !oneHit && fgId !== ITEM_ID.PUNCH_JAMMER) {
      return { hit: true, jammed: true, broken: false, unbreakable: true, item: getItem(fgId || this.bg[idx]) };
    }

    const tree = this.trees.get(idx);
    if (tree) {
      if (this.isTreeReady(tree, nowMs)) {
        const harvested = this.harvestTree(tx, ty, nowMs, gemMult);
        return { hit: true, harvested: true, ...harvested };
      }
      tree.hits = (tree.hits || 0) + (oneHit ? 3 : punchPower);
      if (tree.hits >= 3) {
        const item = getItem(tree.blockId);
        this.trees.delete(idx);
        return { hit: true, brokenTree: true, item };
      }
      return { hit: true, broken: false, item: getItem(tree.blockId), ratio: tree.hits / 3 };
    }

    const bgId = this.bg[idx];
    let targetId = ITEM_ID.AIR;
    let targetLayer = null;

    if (fgId !== ITEM_ID.AIR) {
      targetId = fgId;
      targetLayer = LAYER.FG;
    } else if (bgId !== ITEM_ID.AIR) {
      targetId = bgId;
      targetLayer = LAYER.BG;
    } else {
      return { hit: false };
    }

    const item = getItem(targetId);

    if (!item.breakable && !isMod) {
      return { hit: true, broken: false, unbreakable: true, item, layer: targetLayer };
    }

    if (item.dropBox === 'lid' && !oneHit && this.punchUses(idx, nowSec)) {
      if (!this.openLids.delete(idx)) this.openLids.add(idx);
      this.tileShakes.set(idx, { timer: 0.09, maxTimer: 0.09, flashTimer: 0.08 });
      return { hit: true, broken: false, unbreakable: false, item, layer: targetLayer, ratio: this.getTileDamageRatio(tx, ty) };
    }

    const entry = this.damages.get(idx) || { damage: 0, lastHitTime: nowSec };
    const hard = breakHardness(item);
    const perHit = dig ? hard / digHits(hard) : 1;
    entry.damage += oneHit ? Math.max(1, hard) : Math.max(1, punchPower) * perHit;
    entry.lastHitTime = nowSec;

    if (entry.damage >= hard - 1e-6 || oneHit) { // kesirli hasar toplamı 7,999… kalabilir
      const wx = (tx + 0.5) * TILE_SIZE;
      const wy = (ty + 0.5) * TILE_SIZE;

      // Display Box içindeki eşyayı da iade et
      if (targetLayer === LAYER.FG && this.displayBoxes.has(idx)) {
        const disp = this.displayBoxes.get(idx);
        if (disp && disp.itemId > 0) {
          this.spawnItemDrop(disp.itemId, 1, wx, wy - 6);
        }
      }

      if (targetLayer === LAYER.FG) {
        if (item.isLock) {
          this.recordSecurityEvent(`${item.name} kırıldı (${tx}, ${ty}).`);
        }
        this.fg[idx] = ITEM_ID.AIR;
        this._clearTileMetadata(idx);
        this._updateAutoTileNeighborhood(tx, ty);
      } else {
        this.bg[idx] = ITEM_ID.AIR;
      }
      this.damages.delete(idx);
      this.tileShakes.delete(idx);
      this.lightDirty = true;
      this._spawnBreakLoot(item, wx, wy, gemMult);

      return { hit: true, broken: true, unbreakable: false, item, layer: targetLayer };
    }

    this.damages.set(idx, entry);
    this.tileShakes.set(idx, { timer: 0.09, maxTimer: 0.09, flashTimer: 0.08 });
    return {
      hit: true,
      broken: false,
      unbreakable: false,
      item,
      layer: targetLayer,
      ratio: entry.damage / hard,
    };
  }

  _spawnBreakLoot(item, wx, wy, gemMult = 1) {
    // Kilit yere düşmez: online'da sunucu, tek başına main.js returnLock kırana verir
    if (item.isLock) {
      if (this.dropSync) this.spawnItemDrop(item.id, 1, wx, wy);
      return;
    }

    if (item.alwaysDropBlock || item.weatherType || item.machineType || item.parkourType) {
      this.spawnItemDrop(item.id, 1, wx, wy);
      return;
    }

    const roll = Math.random();
    if (item.farmable) {
      if (roll < 0.36) {
        this.spawnItemDrop(getSeedId(item.id), 1, wx, wy);
      } else if (roll < 0.80) {
        this.spawnItemDrop(item.id, 1, wx, wy);
      }
    } else {
      this.spawnItemDrop(item.id, 1, wx, wy);
    }

    if (item.gemChance > 0 && Math.random() < item.gemChance) {
      const min = item.gemMin || 1;
      const max = Math.max(min, item.gemMax || min);
      const amount = Math.round((min + Math.floor(Math.random() * (max - min + 1))) * gemMult);
      this.spawnGemDrops(amount, wx, wy);
    }
  }

  /** Başka oyuncunun vuruşu: aynı kareye birlikte vuranların hasarı birleşir. Son vuruş kırana kalır. */
  showDamage(idx, ratio, nowSec) {
    const item = getItem(this.fg[idx] || this.bg[idx]);
    if (item.id === ITEM_ID.AIR || !(ratio > 0)) return;
    const hard = breakHardness(item);
    const damage = Math.min(ratio * hard, hard - 0.01);
    this.damages.set(idx, { damage: Math.max(damage, this.damages.get(idx)?.damage || 0), lastHitTime: nowSec });
    this.tileShakes.set(idx, { timer: 0.09, maxTimer: 0.09, flashTimer: 0.08 });
  }

  getTileDamageRatio(tx, ty) {
    const idx = this.getIndex(tx, ty);
    const entry = this.damages.get(idx);
    if (!entry) return 0;
    const fgId = this.fg[idx];
    const activeId = fgId !== ITEM_ID.AIR ? fgId : this.bg[idx];
    const item = getItem(activeId);
    if (item.hardness <= 0) return 0;
    return Math.min(1, entry.damage / breakHardness(item));
  }

  growAllTrees() {
    let count = 0;
    const now = Date.now();
    for (const tree of this.trees.values()) {
      tree.plantedAtMs = now - tree.growTimeSec * 1000; // pahalı kilitler saatlerce büyür
      count++;
    }
    return count;
  }

  clearWorld() {
    const total = this.width * this.height;
    for (let idx = 0; idx < total; idx++) {
      const fgId = this.fg[idx];
      if (fgId !== ITEM_ID.BEDROCK && fgId !== ITEM_ID.WHITE_DOOR) {
        this.fg[idx] = ITEM_ID.AIR;
        this._clearTileMetadata(idx);
      }
      this.bg[idx] = ITEM_ID.AIR;
    }
    this.trees.clear();
    this.damages.clear();
    this.clearDrops();
    this.fg[this.getIndex(this.spawnX, this.spawnY)] = ITEM_ID.WHITE_DOOR;
    this.fg[this.getIndex(this.spawnX, this.spawnY + 1)] = ITEM_ID.BEDROCK;
    this.rebuildAllAutoTileMasks();
  }

  /**
   * Gaia's Beacon (Tohum) ve Unstable Tesseract (Blok) otomatik çekim döngüsü
   */
  _processAutoCollectors(particles) {
    if (this.drops.length === 0) return;
    if (this.gaias.size === 0 && this.uts.size === 0) return;
    if (this.guest) return; // başkasının kilitli dünyası

    const firstGaia = this.gaias.size > 0 ? this.gaias.entries().next().value : null;
    const firstUt = this.uts.size > 0 ? this.uts.entries().next().value : null;

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      if (d.collected || d.type !== 'item' || d.age < 0.35) continue;

      const dx = Math.floor(d.x / TILE_SIZE), dy = Math.floor(d.y / TILE_SIZE);
      if (this.isSolid(dx, dy) || this.boxAt(dx, dy)) continue; // kaptaki eşya makineye gitmez
      if (isSeedId(d.itemId) && firstGaia) {
        const [gIdx, gaia] = firstGaia;
        if (gaia.total + d.count <= MAX_MACHINE_STOCK) {
          gaia.items[d.itemId] = (gaia.items[d.itemId] || 0) + d.count;
          gaia.total += d.count;
          if (particles) {
            const gx = ((gIdx % this.width) + 0.5) * TILE_SIZE;
            const gy = (Math.floor(gIdx / this.width) + 0.5) * TILE_SIZE;
            particles.spawnGemSpark(d.x, d.y, '#4ade80');
            particles.spawnGemSpark(gx, gy, '#4ade80');
          }
          d.collected = true;
          this.drops.splice(i, 1);
        }
      } else if (!isSeedId(d.itemId) && firstUt) {
        const def = getItem(d.itemId);
        // Sadece normal blok/arka duvarları çeker (kilit/kozmetik/araçları çekmez)
        if ((def.layer === LAYER.FG || def.layer === LAYER.BG) && !def.isLock && !def.machineType) {
          const [uIdx, ut] = firstUt;
          if (ut.total + d.count <= MAX_MACHINE_STOCK) {
            ut.items[d.itemId] = (ut.items[d.itemId] || 0) + d.count;
            ut.total += d.count;
            if (particles) {
              const ux = ((uIdx % this.width) + 0.5) * TILE_SIZE;
              const uy = (Math.floor(uIdx / this.width) + 0.5) * TILE_SIZE;
              particles.spawnGemSpark(d.x, d.y, '#60a5fa');
              particles.spawnGemSpark(ux, uy, '#60a5fa');
            }
            d.collected = true;
            this.drops.splice(i, 1);
          }
        }
      }
    }
  }

  getTileHitEffect(tx, ty) {
    const entry = this.tileShakes.get(this.getIndex(tx, ty));
    if (!entry || entry.timer <= 0) return null;
    return {
      x: 0,
      y: 0,
      flash: entry.flashTimer > 0 ? Math.min(1, entry.flashTimer / 0.08) : 0,
    };
  }

  clearDrops() {
    const count = this.drops.length;
    if (this.dropSync) {
      this.dropSync.clearDrops();
      return count;
    }
    this.drops = [];
    return count;
  }

  update(nowSec, dt, player, onPickupDrop, particles) {
    for (const [idx, sh] of this.tileShakes.entries()) {
      sh.timer -= dt;
      if (sh.flashTimer > 0) sh.flashTimer = Math.max(0, sh.flashTimer - dt);
      if (sh.timer <= 0) this.tileShakes.delete(idx);
    }
    for (const st of this.diceStates.values()) {
      if (st.spinTimer > 0) st.spinTimer = Math.max(0, st.spinTimer - dt);
    }
    for (const st of this.rouletteStates.values()) {
      if (st.spinTimer > 0) st.spinTimer = Math.max(0, st.spinTimer - dt);
    }
    if (this.highlightLockTimer > 0) {
      this.highlightLockAge += dt;
      this.highlightLockTimer = Math.max(0, this.highlightLockTimer - dt);
      if (this.highlightLockTimer <= 0) this.highlightLockIdx = -1;
    }

    for (const [idx, entry] of this.damages.entries()) {
      if (nowSec - entry.lastHitTime >= TILE_HEAL_DELAY) {
        this.damages.delete(idx);
      }
    }

    const pc = player ? player.getCenter() : null;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      if (d.collected) {
        this.drops.splice(i, 1);
        continue;
      }
      d.update(dt);
      const tx = Math.floor(d.x / TILE_SIZE);
      const ty = Math.floor(d.y / TILE_SIZE);
      if (!pc || d.pickupDelay > 0 || Math.floor(pc.x / TILE_SIZE) !== tx ||
          Math.floor(pc.y / TILE_SIZE) !== ty || !this.mayTakeDrop(tx, ty, player.accountName, player.isMod)) continue;
      if (this.dropSync) this.dropSync.take(d);
      else if (!onPickupDrop || onPickupDrop(d)) {
        d.collected = true;
        this.drops.splice(i, 1);
      }
    }

    // Ortak dünyada makine stoğunu ve yerde kalan miktarı sunucu yönetir.
    if (this.dropSync) return;
    this._suctionTimer += dt;
    if (this._suctionTimer >= 0.3) {
      this._suctionTimer = 0;
      this._processAutoCollectors(particles);
    }

    this._mergeTimer += dt;
    if (this._mergeTimer >= 0.4) {
      this._mergeTimer = 0;
      mergeNearbyItemDrops(this.drops);
    }
  }

  serialize() {
    return {
      v: 4,
      name: this.name,
      spawnX: this.spawnX,
      spawnY: this.spawnY,
      weather: this.weather,
      fg: Array.from(this.fg),
      bg: Array.from(this.bg),
      placedDirt: Array.from(this.placedDirt),
      placedBg: Array.from(this.placedBg),
      trees: Array.from(this.trees.entries()),
      locks: Array.from(this.locks.entries()),
      signs: Array.from(this.signs.entries()),
      doors: Array.from(this.doors.entries()),
      vendingMachines: Array.from(this.vendingMachines.entries()),
      magplants: Array.from(this.magplants.entries()),
      gaias: Array.from(this.gaias.entries()),
      uts: Array.from(this.uts.entries()),
      displayBoxes: Array.from(this.displayBoxes.entries()),
      donationBoxes: Array.from(this.donationBoxes.entries()),
      mannequins: Array.from(this.mannequins.entries()),
      jammers: Array.from(this.jammers.entries()),
      atms: Array.from(this.atms.entries()),
      tackleBoxes: Array.from(this.tackleBoxes.entries()),
      gravityWells: Array.from(this.gravityWells.entries()),
      teleporters: Array.from(this.teleporters.entries()),
      storageChests: Array.from(this.storageChests.entries()),
      securityCameras: Array.from(this.securityCameras.entries()),
      bulletinBoards: Array.from(this.bulletinBoards.entries()),
      noteBlocks: Array.from(this.noteBlocks.entries()),
      switches: Array.from(this.switches.entries()),
      openPortcullises: Array.from(this.openPortcullises.values()),
      hammered: Array.from(this.hammered),
      grassed: Array.from(this.grassed),
      snowed: Array.from(this.snowed),
      openLids: Array.from(this.openLids),
      lockedGates: Array.from(this.lockedGates),
      tvChannels: Array.from(this.tvChannels.entries()),
      neonSignColors: Array.from(this.neonSignColors.entries()),
      bioLabs: Array.from(this.bioLabs.entries()),
      aquariums: Array.from(this.aquariums.entries()),
      drops: this.drops.map((d) => d.toJSON()),
    };
  }

  // Eski v2 localStorage kayıtlarıyla %100 geriye dönük uyumlu yükleme
  static deserialize(data) {
    const w = new World(data.name || 'START');
    w.spawnX = data.spawnX ?? 50;
    w.spawnY = data.spawnY ?? 23;
    // Eski kayıtta güneşli seçim değil başlangıç havasıydı
    w.weather = !data.weather || (!(data.v >= 4) && data.weather === WEATHER.SUNNY) ? DEFAULT_WEATHER : data.weather;
    if (Array.isArray(data.fg) && data.fg.length === w.fg.length) w.fg.set(data.fg);
    if (Array.isArray(data.bg) && data.bg.length === w.bg.length) w.bg.set(data.bg);
    if (Array.isArray(data.placedDirt)) w.placedDirt = new Set(data.placedDirt);
    if (Array.isArray(data.placedBg)) w.placedBg = new Set(data.placedBg);
    if (Array.isArray(data.trees)) w.trees = new Map(data.trees);
    if (Array.isArray(data.locks)) w.locks = new Map(data.locks);
    if (Array.isArray(data.signs)) w.signs = new Map(data.signs);
    if (Array.isArray(data.doors)) w.doors = new Map(data.doors);
    if (Array.isArray(data.vendingMachines)) w.vendingMachines = new Map(data.vendingMachines.filter(([i]) => w.fg[i] === ITEM_ID.OTOMAT));
    if (Array.isArray(data.magplants)) w.magplants = new Map(data.magplants);
    if (Array.isArray(data.gaias)) w.gaias = new Map(data.gaias);
    if (Array.isArray(data.uts)) w.uts = new Map(data.uts);
    if (Array.isArray(data.displayBoxes)) w.displayBoxes = new Map(data.displayBoxes);
    if (Array.isArray(data.donationBoxes)) w.donationBoxes = new Map(data.donationBoxes);
    if (Array.isArray(data.mannequins)) w.mannequins = new Map(data.mannequins);
    if (Array.isArray(data.jammers)) w.jammers = new Map(data.jammers);
    if (Array.isArray(data.atms)) w.atms = new Map(data.atms);
    if (Array.isArray(data.tackleBoxes)) w.tackleBoxes = new Map(data.tackleBoxes);
    if (Array.isArray(data.gravityWells)) w.gravityWells = new Map(data.gravityWells);
    if (Array.isArray(data.teleporters)) w.teleporters = new Map(data.teleporters);
    if (Array.isArray(data.storageChests)) w.storageChests = new Map(data.storageChests);
    if (Array.isArray(data.securityCameras)) w.securityCameras = new Map(data.securityCameras);
    if (Array.isArray(data.bulletinBoards)) w.bulletinBoards = new Map(data.bulletinBoards);
    if (Array.isArray(data.noteBlocks)) w.noteBlocks = new Map(data.noteBlocks);
    if (Array.isArray(data.switches)) w.switches = new Map(data.switches);
    if (Array.isArray(data.lockedGates)) w.lockedGates = new Set(data.lockedGates);
    if (Array.isArray(data.openPortcullises)) w.openPortcullises = new Set(data.openPortcullises);
    if (Array.isArray(data.hammered)) w.hammered = new Set(data.hammered);
    if (Array.isArray(data.grassed)) w.grassed = new Set(data.grassed);
    if (Array.isArray(data.snowed)) w.snowed = new Set(data.snowed);
    if (Array.isArray(data.openLids)) w.openLids = new Set(data.openLids);
    if (Array.isArray(data.tvChannels)) w.tvChannels = new Map(data.tvChannels);
    if (Array.isArray(data.neonSignColors)) w.neonSignColors = new Map(data.neonSignColors);
    if (Array.isArray(data.bioLabs)) w.bioLabs = new Map(data.bioLabs);
    if (Array.isArray(data.aquariums)) w.aquariums = new Map(data.aquariums);
    if (Array.isArray(data.drops)) w.drops = data.drops.map((d) => WorldDrop.fromJSON(d));

    // Oyundan kaldırılan blokların kareleri, ağaçları ve yerdeki eşyaları kalmaz
    for (let idx = 0; idx < w.fg.length; idx++) {
      if (!REMOVED_BLOCKS.has(w.fg[idx])) continue;
      w.fg[idx] = ITEM_ID.AIR;
      w._clearTileMetadata(idx);
    }
    for (const [idx, tree] of w.trees) if (REMOVED_BLOCKS.has(tree.blockId)) w.trees.delete(idx);
    w.drops = w.drops.filter((d) => !REMOVED_BLOCKS.has(isSeedId(d.itemId) ? getBlockIdFromSeed(d.itemId) : d.itemId));

    // Eski v2 dünyasında zaten koyulmuş Vending/Display Box varsa varsayılan metadata ata
    for (let idx = 0; idx < w.fg.length; idx++) {
      const id = w.fg[idx];
      if (id === ITEM_ID.DISPLAY_BOX && !w.displayBoxes.has(idx)) {
        w.displayBoxes.set(idx, { itemId: 0 });
      }
    }
    w.rebuildAllAutoTileMasks();
    return w;
  }
}

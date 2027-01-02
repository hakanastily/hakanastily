import { WorldDrop } from '../entities/WorldDrop.js';
import { MAX_STACK, TILE_SIZE } from '../core/Constants.js';
import { WorldGenerator } from '../world/WorldGenerator.js';
import { cleanName, lockAt, lockPlaceError, mayBuild, mayManage, worldRules } from '../systems/Locks.js';

// Dünyadaki kare başına bilgi tutan haritalar (sunucudaki META listesiyle aynı)
const META = [
  'locks', 'signs', 'doors', 'vendingMachines', 'magplants', 'gaias', 'uts', 'displayBoxes',
  'donationBoxes', 'mannequins', 'jammers', 'atms', 'tackleBoxes', 'gravityWells', 'teleporters',
  'storageChests', 'securityCameras', 'bulletinBoards', 'noteBlocks', 'switches',
  'openPortcullises', 'tvChannels', 'neonSignColors', 'bioLabs', 'aquariums', 'hammered', 'grassed', 'snowed', 'openLids', 'lockedGates',
];

const treeKey = (t) => (t ? `${t.blockId}|${t.plantedAtMs}|${t.growTimeSec}|${t.fruitCount}` : '');
const copy = (v) => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);

/**
 * Ortak dünyayı sunucuyla eşitler. Son bilinen hâlin gölgesini tutar; oyunun hangi
 * köşesi değiştirirse değiştirsin farkı bulup yollar.
 */
export class WorldSync {
  constructor(game) {
    this.game = game;
    this.world = null;
    this.ready = false;
  }

  reset() {
    this.world = null;
    this.ready = false;
  }

  begin(world, cells, drops) {
    this.sharedDrops = Array.isArray(drops);
    this.loot = [];
    this.claim = null;
    world.dropSync = this;
    world.drops = (drops || []).map(d => WorldDrop.fromJSON(d));
    this.world = world;
    this.pristine = WorldGenerator.generate(world.name);
    for (const c of cells) this._apply(c);
    this.fg = Uint16Array.from(world.fg);
    this.bg = Uint16Array.from(world.bg);
    this.trees = new Map(Array.from(world.trees, ([i, t]) => [i, treeKey(t)]));
    this.meta = new Map(META.map((m) => [m, this._snap(m)]));
    this.weather = world.weather;
    this.ready = true;
  }

  spawn(drop, dir = 0) {
    if (!this.ready || this.game.world !== this.world) return;
    if (dir) {
      this.game.net.send({ type: 'mod_drop', itemId: drop.itemId, count: drop.count });
    } else {
      this.loot.push(drop.toJSON());
    }
  }

  clearDrops() {
    if (this.ready) this.game.net.send({ type: 'clear_drops' });
  }

  take(drop) {
    if (!this.ready || this.claim || !drop.id || !this.game.net.connected) return;
    const inv = this.game.inventory;
    let count = 1;
    if (drop.type === 'item') {
      if (!inv.canFit(drop.itemId, 1)) {
        this.game.noticeBagFull?.(drop.itemId);
        return;
      }
      count = Math.min(drop.count, MAX_STACK - inv.getCount(drop.itemId));
    }
    this.flush();
    this.claim = drop.id;
    const net = this.game.net;
    net.send({ type: 'state', state: net._buildLocalState() });
    net.send({ type: 'take_drop', id: drop.id, count });
  }

  receiveDrop(msg) {
    if (!this.ready || this.game.world !== this.world || msg.worldName !== this.world.name) return;
    const list = this.world.drops;
    if (msg.type === 'drop_result') {
      if (this.claim !== msg.id) return;
      this.claim = null;
      if (msg.granted) {
        this.game._onPickupDrop(WorldDrop.fromJSON(msg.granted));
        this.game.saveAll();
      } else {
        const retry = list.find(d => d.id === msg.id);
        if (retry) retry.pickupDelay = 0.15;
      }
      return;
    }
    if (msg.clear) list.length = 0;
    const at = list.findIndex(d => d.id === msg.id);
    if (at >= 0) list.splice(at, 1);
    if (msg.drop) list.push(WorldDrop.fromJSON(msg.drop));
  }

  _snap(name) {
    const src = this.world[name];
    if (src instanceof Set) return new Map(Array.from(src, (i) => [i, 'true']));
    return new Map(Array.from(src, ([i, v]) => [i, JSON.stringify(v)]));
  }

  /** Son gönderimden beri değişenleri yollar. */
  flush() {
    const net = this.game.net;
    const w = this.world;
    if (!this.ready || !net.connected || this.game.world !== w) return;
    const cells = [];
    for (let i = 0; i < w.fg.length; i++) {
      if (w.fg[i] !== this.fg[i]) {
        cells.push(['f', i, w.fg[i]]);
        this.fg[i] = w.fg[i];
        // Sunucu blok değişince o karenin bilgisini siler; gölge de öyle
        for (const m of this.meta.values()) m.delete(i);
      }
      if (w.bg[i] !== this.bg[i]) {
        cells.push(['b', i, w.bg[i]]);
        this.bg[i] = w.bg[i];
      }
    }
    for (const [i, t] of w.trees) {
      const k = treeKey(t);
      if (this.trees.get(i) !== k) {
        cells.push(['t', i, t]);
        this.trees.set(i, k);
      }
    }
    for (const i of this.trees.keys()) {
      if (!w.trees.has(i)) {
        cells.push(['t', i, null]);
        this.trees.delete(i);
      }
    }
    for (const lock of w.locks.values()) lock.owner = cleanName(lock.owner);
    for (const name of META) {
      const now = this._snap(name);
      const old = this.meta.get(name);
      for (const [i, s] of now) if (old.get(i) !== s) cells.push([name, i, JSON.parse(s)]);
      for (const i of old.keys()) if (!now.has(i)) cells.push([name, i, null]);
      this.meta.set(name, now);
    }
    if (w.weather !== this.weather) {
      cells.push(['w', 0, w.weather]);
      this.weather = w.weather;
    }
    for (let i = 0; i < cells.length; i += 1000) {
      const batch = cells.slice(i, i + 1000);
      const changed = new Set(batch.map(c => c[1]));
      const loot = this.loot.filter(d => changed.has(w.getIndex(Math.floor(d.x / TILE_SIZE), Math.floor(d.y / TILE_SIZE))));
      net.send({ type: 'cells', cells: batch, loot });
    }
    this.loot.length = 0;
  }

  /** Sunucudan gelen değişiklikler. */
  receive(cells) {
    if (!this.ready || this.game.world !== this.world) return;
    this.flush();
    for (const c of cells) this._apply(c);
    const w = this.world;
    for (const [kind, i] of cells) {
      if (kind === 'w') this.weather = w.weather;
      else if (kind === 'r') this.game.modMenu?.sync();
      else if (kind === 'b') this.bg[i] = w.bg[i];
      else if (kind === 't') {
        if (w.trees.has(i)) this.trees.set(i, treeKey(w.trees.get(i)));
        else this.trees.delete(i);
      } else {
        this.fg[i] = w.fg[i];
        const names = kind === 'f' ? META : [kind];
        for (const n of names) {
          const has = w[n].has(i);
          if (!has) this.meta.get(n).delete(i);
          else this.meta.get(n).set(i, w[n] instanceof Set ? 'true' : JSON.stringify(w[n].get(i)));
        }
      }
      // Açık penceredeki kutu başkası tarafından değiştiyse eski hâliyle işlem yapılmasın
      if (kind === 'vendingMachines') this.game.ui.vendWindow?.changed(i);
      else if (kind !== 'b' && kind !== 't' && kind !== 'w' && kind !== 'r' && this.game.ui.wrenchIdx === i) this.game.ui.closeWrench();
    }
    this.game.updateWorldOwnerBadge();
    this.game.updateJammerBadge();
  }

  _apply([kind, i, val]) {
    const w = this.world;
    const p = this.pristine;
    const x = i % w.width;
    const y = Math.floor(i / w.width);
    if (kind === 'w') {
      w.weather = val || p.weather;
    } else if (kind === 'r') {
      w.rules = val;
    } else if (kind === 'f') {
      const id = val === null ? p.fg[i] : val;
      const changed = w.fg[i] !== id;
      w.setFG(x, y, id);
      if (val === null) w.placedDirt.delete(i);
      if (changed && id === p.fg[i]) for (const n of META) this._pristineMeta(n, i);
    } else if (kind === 'b') {
      w.setBG(x, y, val === null ? p.bg[i] : val);
      if (val === null) w.placedBg.delete(i); // ilk hâline döndü: yine doğal duvar
    } else if (kind === 't') {
      if (val) w.trees.set(i, val);
      else w.trees.delete(i);
    } else if (META.includes(kind)) {
      const map = w[kind];
      if (map instanceof Set) {
        if (val) map.add(i);
        else map.delete(i);
        if (kind === 'hammered') w.setHammered(x, y, Boolean(val));
      } else if (val === null) {
        map.delete(i);
        if (w.fg[i] === p.fg[i]) this._pristineMeta(kind, i);
      } else {
        const cur = map.get(i);
        if (cur && typeof cur === 'object' && typeof val === 'object') {
          for (const k of Object.keys(cur)) delete cur[k];
          Object.assign(cur, val);
        } else {
          map.set(i, val);
        }
      }
      w.lightDirty = true;
    }
  }

  _pristineMeta(name, i) {
    const src = this.pristine[name];
    if (src instanceof Set || !src.has(i)) return;
    this.world[name].set(i, copy(src.get(i)));
  }

  /** Moderatör: oyuncuların bu dünyada yapabildikleri (Locks.js worldRules). */
  setRules(rules) {
    this.world.rules = rules;
    this.game.net.send({ type: 'cells', cells: [['r', 0, rules]] });
  }

  /** Bu karedeki eşyayı anahtarla ayarlayabilir miyim? Değilse nedenini döner. */
  manageReason(tx, ty) {
    const g = this.game;
    if (!this.ready || !g.net.connected) return 'Bağlantı bekleniyor…';
    if (g.isMod) return null;
    const w = this.world;
    if (!worldRules(w.name, w.rules).build) return 'Bu dünyada blokları yalnız modlar değiştirebilir.';
    const idx = w.getIndex(tx, ty);
    if (mayManage(w.locks, idx, g.auth.currentUser.username)) return null;
    return `Bunu yalnız ${lockAt(w.locks, idx).owner} ve kilide eklediği oyuncular ayarlayabilir.`;
  }

  /** Bu kareyi değiştirebilir miyim? Değilse nedenini döner. */
  blockReason(tx, ty, item = null) {
    const g = this.game;
    if (!this.ready || !g.net.connected) return 'Bağlantı bekleniyor…';
    if (g.isMod) return null;
    const w = this.world;
    const rules = worldRules(w.name, w.rules);
    if (!rules.build) return 'Bu dünyada blokları yalnız modlar değiştirebilir.';
    if (item && item.isLock && !rules.lock) return 'Bu dünya herkese açık, kilit koyulamaz. Kendi dünyanı aç!';
    const me = g.auth.currentUser.username;
    const idx = w.getIndex(tx, ty);
    const lock = lockAt(w.locks, idx);
    if (!mayBuild(lock, me)) return `Burası ${lock.owner} adlı oyuncunun kilidi altında.`;
    // Alanda izni olsa bile kilidi yalnız sahibi kırar, dünya sahibi olmayan yeni kilit koyamaz
    const here = w.locks.get(idx);
    if (here && here.owner !== me) return `Bu kilidi yalnız ${here.owner} kırabilir.`;
    if (item && item.isLock && lockPlaceError(w.locks, idx, item.lockWholeWorld, me) === 'world_owner') {
      return 'Bu dünyaya yalnız dünya sahibi kilit koyabilir.';
    }
    return null;
  }
}

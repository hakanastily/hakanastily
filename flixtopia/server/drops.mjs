import { randomUUID } from 'node:crypto';
import { WorldGenerator } from '../src/world/WorldGenerator.js';
import { getItem, isTool } from '../src/data/ItemDatabase.js';
import hile from './hile.js';
import { mergeGemDrops, BREAK_PICKUP_SEC } from '../src/entities/WorldDrop.js';
import { ITEM_ID, TILE_SIZE, PHYSICS, MAX_STACK, getSeedId } from '../src/core/Constants.js';

const tile = x => Math.floor(x / TILE_SIZE);
const center = t => (t + 0.5) * TILE_SIZE;
const playerTile = p => [tile(p.x + PHYSICS.PLAYER_WIDTH / 2), tile(p.y + PHYSICS.PLAYER_HEIGHT / 2)];
const valid = (id, n) => Number.isInteger(id) && id > 2 && !isTool(id) && id <= 65535 && getItem(id).id === id &&
  Number.isInteger(n) && n > 0 && n <= MAX_STACK;

export class RoomDrops {
  constructor(room, saved, broadcast) {
    this.room = room;
    this.broadcast = broadcast;
    this.list = new Map(saved.map(d => [d.id, d]));
    this.base = WorldGenerator.generate(room.name);
    for (const [i, id] of room.f) this.base.fg[i] = id;
    for (const [i, id] of room.b) this.base.bg[i] = id;
    this.base.openPortcullises = room.meta.get('openPortcullises');
    this.base.openLids = room.meta.get('openLids');
  }

  snapshot() { return Array.from(this.list.values()); }

  change(id, drop) {
    if (drop) this.list.set(id, drop);
    else this.list.delete(id);
    this.room.dirty = true;
    this.broadcast(this.room, { type: 'drop_change', worldName: this.room.name, id, drop });
  }

  clear() {
    this.list.clear();
    this.room.dirty = true;
    this.broadcast(this.room, { type: 'drop_change', worldName: this.room.name, clear: true });
  }

  add(tx, ty, fields, delay) {
    const id = randomUUID();
    const created = Date.now();
    this.change(id, { id, ...fields, x: center(tx), y: center(ty), created, readyAt: created + delay });
  }

  mergeGems() {
    const gems = this.snapshot().filter(d => d.type === 'gem').map(d => ({ ...d }));
    mergeGemDrops(gems);
    for (const d of gems) {
      if (d.collected) this.change(d.id, null);
      else if (d.gemValue !== this.list.get(d.id).gemValue) this.change(d.id, d);
    }
  }

  manual(client, itemId, count, inventory) {
    if (!valid(itemId, count) || !client.spend(1) || this.list.size >= 5000) return false;
    const p = client.playerState;
    const [x, y] = playerTile(p);
    if (!this.base.inBounds(x, y)) return false;
    const { tx, ty } = this.base.dropTile(p.x + PHYSICS.PLAYER_WIDTH / 2, p.y + PHYSICS.PLAYER_HEIGHT / 2, p.facing);
    if (this.base.dropError(tx, ty)) return false; // önü dolu ya da sandığın kapağı kapalı
    if (inventory) {
      const slot = inventory.items.find(e => e?.itemId === itemId);
      if (!slot || !Number.isInteger(slot.count) || slot.count < count) return false;
      slot.count -= count;
      if (!slot.count) inventory.items.splice(inventory.items.indexOf(slot), 1);
    } else if (!client.mod) return false;
    this.add(tx, ty, { type: 'item', itemId, count, transfer: true }, 850);
    return true;
  }

  // Bir karenin eski içeriği yalnız ilk kabul edilen kırma için geçerlidir.
  source(kind, idx) {
    if (kind === 't') return this.room.t.get(idx);
    if (kind === 'f') return { blockId: this.base.fg[idx], lock: this.room.meta.get('locks').get(idx)?.itemId, display: this.room.meta.get('displayBoxes').get(idx)?.itemId };
    if (kind === 'b') return { blockId: this.base.bg[idx] };
  }

  // Kırılan kilit yere düşmez, giveLock ile kırana verilir. Yalnız kaydı olan kilit sayılır.
  cells(changes, sources, loot, giveLock) {
    const allowed = new Map();
    for (const c of changes) {
      const [kind, i, value] = c;
      if (kind === 'f') this.base.fg[i] = value;
      if (kind === 'b') this.base.bg[i] = value;
      const old = sources.get(c);
      if (!old?.blockId) continue;
      const a = allowed.get(i) || { items: new Map(), gems: 0 };
      allowed.set(i, a);
      if (value) {
        if (kind === 't' && value.blockId !== old.blockId) a.items.set(getSeedId(value.blockId), 1);
        continue;
      }
      const def = getItem(old.blockId);
      const lockBlock = kind === 'f' && def.isLock; // kilit aÄŸacÄ± sÄ±radan Ã¼rÃ¼n gibi dÃ¼ÅŸer
      if (lockBlock && old.lock !== old.blockId) continue;
      if (kind === 't' && !this.base.isTreeReady(old, Date.now() + 1000)) continue;
      if (lockBlock) a.lock = old.blockId;
      a.items.set(old.blockId, kind === 't' ? old.fruitCount + (hile.isPriced(old.blockId) ? 0 : 2) : 1);
      if (kind === 't') a.tree = true;
      if (def.farmable) a.items.set(getSeedId(old.blockId), 1);
      // Vitrin etkin eşya değilken eski kayıttaki sahte vitrinden bir şey düşmez
      if (old.display && old.blockId === ITEM_ID.DISPLAY_BOX && getItem(ITEM_ID.DISPLAY_BOX).id === ITEM_ID.DISPLAY_BOX) a.items.set(old.display, 1);
      if (kind === 't' && old.blockId === ITEM_ID.BUSH) a.items.set(ITEM_ID.ING_FRESH_BERRY, 1);
      if (kind === 't' && old.blockId === ITEM_ID.EMBER_PEPPER) a.items.set(ITEM_ID.ING_SPICY_HERB, 1);
      a.gems += kind === 't' ? (def.rarity || 1) * 12 : def.gemChance ? (def.gemMax || def.gemMin || 1) * 5 : 0;
    }
    if (!Array.isArray(loot)) return;
    for (const d of loot.slice(0, 1000)) {
      if (!Number.isFinite(d?.x) || !Number.isFinite(d.y)) continue;
      const x = tile(d.x), y = tile(d.y);
      if (!this.base.inBounds(x, y)) continue;
      const a = allowed.get(this.base.getIndex(x, y));
      if (!a) continue;
      if (d.type === 'item' && valid(d.itemId, d.count) && a.items.get(d.itemId) >= d.count) {
        a.items.set(d.itemId, a.items.get(d.itemId) - d.count);
        if (getItem(d.itemId).isLock && d.itemId === a.lock) {
          a.lock = 0;
          giveLock?.(d.itemId);
          continue;
        }
        this.add(x, y, { type: 'item', itemId: d.itemId, count: d.count, ...((a.tree || getItem(d.itemId).weatherType) && { transfer: true }) }, BREAK_PICKUP_SEC * 1000); // transfer: toplayanın defterine işlenir
      } else if (d.type === 'gem' && [1,5,10,50,100].includes(d.gemValue) && a.gems >= d.gemValue) {
        a.gems -= d.gemValue;
        this.add(x, y, { type: 'gem', gemValue: d.gemValue, count: 1 }, BREAK_PICKUP_SEC * 1000);
      }
    }
    this.mergeGems();
  }

  take(client, { id, count }) {
    const d = this.list.get(id);
    const [x, y] = playerTile(client.playerState);
    let granted = null;
    if (d && Date.now() >= d.readyAt && tile(d.x) === x && tile(d.y) === y &&
        this.base.mayTakeDrop(x, y, client.username, client.mod, this.room.meta.get('locks')) && Number.isInteger(count) && count > 0 && count <= d.count) {
      granted = { ...d, count };
      this.change(id, count === d.count ? null : { ...d, count: d.count - count });
    }
    client.sendJson({ type: 'drop_result', worldName: this.room.name, id, granted });
    return granted;
  }

  machines() {
    const w = this.base;
    if (!this.list.size) return;
    w.gaias = this.room.meta.get('gaias');
    w.uts = this.room.meta.get('uts');
    if (!w.gaias.size && !w.uts.size) return;
    const cells = [];
    for (const name of ['gaias', 'uts']) {
      const first = w[name].entries().next().value;
      if (!first) continue;
      const [idx, m] = first;
      if (!m?.items || typeof m.items !== 'object' || !Number.isFinite(m.total)) return;
      cells.push([name, idx, m]);
    }
    const now = Date.now();
    const drops = Array.from(this.list.values(), d => ({ ...d, age: (now - d.created) / 1000 }));
    w.drops = drops.slice();
    w._processAutoCollectors();
    w.drops = [];
    if (!drops.some(d => d.collected)) return;
    for (const d of drops) if (d.collected) this.change(d.id, null);
    this.broadcast(this.room, { type: 'cells', cells });
  }
}

import { WorldGenerator } from '../world/WorldGenerator.js';

// Dünyadaki kare başına bilgi tutan haritalar (sunucudaki META listesiyle aynı)
const META = [
  'locks', 'signs', 'doors', 'vendingMachines', 'magplants', 'gaias', 'uts', 'displayBoxes',
  'donationBoxes', 'mannequins', 'jammers', 'atms', 'tackleBoxes', 'gravityWells', 'teleporters',
  'storageChests', 'securityCameras', 'bulletinBoards', 'noteBlocks', 'switches',
  'openPortcullises', 'tvChannels', 'neonSignColors', 'bioLabs', 'aquariums',
];
const PRESET = new Set(['START', 'FARM', 'BUYWL', 'PARKOUR']);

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

  begin(world, cells) {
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
    for (const lock of w.locks.values()) lock.owner = String(lock.owner).replace(/^(Dr\. )?@?/, '');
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
    for (let i = 0; i < cells.length; i += 1000) net.send({ type: 'cells', cells: cells.slice(i, i + 1000) });
  }

  /** Sunucudan gelen değişiklikler. */
  receive(cells) {
    if (!this.ready || this.game.world !== this.world) return;
    this.flush();
    for (const c of cells) this._apply(c);
    const w = this.world;
    for (const [kind, i] of cells) {
      if (kind === 'w') this.weather = w.weather;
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
      if (kind !== 'b' && kind !== 't' && kind !== 'w' && this.game.ui.wrenchIdx === i) this.game.ui.closeWrench();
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
    } else if (kind === 'f') {
      const id = val === null ? p.fg[i] : val;
      const changed = w.fg[i] !== id;
      w.setFG(x, y, id);
      if (changed && id === p.fg[i]) for (const n of META) this._pristineMeta(n, i);
    } else if (kind === 'b') {
      w.setBG(x, y, val === null ? p.bg[i] : val);
    } else if (kind === 't') {
      if (val) w.trees.set(i, val);
      else w.trees.delete(i);
    } else if (META.includes(kind)) {
      const map = w[kind];
      if (map instanceof Set) {
        if (val) map.add(i);
        else map.delete(i);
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

  /** Bu kareyi değiştirebilir miyim? Değilse nedenini döner. */
  blockReason(tx, ty, item = null) {
    const g = this.game;
    if (!this.ready || !g.net.connected) return 'Bağlantı bekleniyor…';
    if (g.isMod) return null;
    const w = this.world;
    if (w.name === 'PARKOUR') return 'Parkur dünyasındaki bloklar değiştirilemez.';
    if (item && item.isLock && PRESET.has(w.name)) return 'Bu dünya herkese açık, kilit koyulamaz. Kendi dünyanı aç!';
    const me = g.auth.currentUser.username;
    let whole = null;
    let mine = false;
    let other = null;
    for (const [li, l] of w.locks) {
      if (l.wholeWorld) { whole = l; continue; }
      if (Math.abs((li % w.width) - tx) > l.radius || Math.abs(Math.floor(li / w.width) - ty) > l.radius) continue;
      if (l.owner === me) mine = true;
      else if (!l.isPublic) other = l;
    }
    if (mine) return null;
    if (!other && whole && !whole.isPublic && whole.owner !== me) other = whole;
    return other ? `Burası ${other.owner} adlı oyuncunun kilidi altında.` : null;
  }
}

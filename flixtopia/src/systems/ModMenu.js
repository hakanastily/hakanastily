import { WEATHER_NAMES } from '../core/Constants.js';
// Moderatör menüsü (F2): Eşya, Güçler, İsim, Dünya. Seyrek işler sohbet komutlarında: /level, /set, /unlockrecipes, /al.
import { getAllSpawnableItems, getItemKind, getItemTypeMeta } from '../data/ItemDatabase.js';
import { NAME_COLORS, NAME_EFFECTS, NAME_TITLES, nameCss, titledName, worldNameColor } from './NameLook.js';
import { worldLockOf } from './Locks.js';
import { drawNameTag } from '../graphics/NameTag.js';
import { worldRules } from './Locks.js';
import { World } from '../world/World.js';
import { StorageManager } from '../world/StorageManager.js';

const CATS = {
  all: 'Tümü', lock: 'Kilit', block: 'Blok', bg: 'Duvar', machine: 'Makine', weather: 'Hava',
  seed: 'Tohum', wearable: 'Kıyafet', pet: 'Pet', profession: 'Meslek',
};
const POWERS = [
  ['modMode', 'Mod modu'], ['creativeMode', 'Sınırsız blok'], ['oneHitBreak', 'Tek vuruşta kır'], ['flyNoClip', 'Uçma'],
  ['godMode', 'Ölümsüzlük'], ['infiniteRange', 'Sınırsız menzil'], ['invisible', 'Görünmezlik'],
];
const RATES = [['speedMult', 'Hız', 0.5, 3], ['jumpMult', 'Zıplama', 0.5, 2.5], ['gravityMult', 'Yerçekimi', 0.3, 2]];
const EVENTS = { normal: 'Yok', gems: 'Çift gem', harvest: 'Hasat şenliği', carnival: 'Karnaval' };
const $ = (id) => document.getElementById(id);

function button(cls, text, onClick) {
  const b = document.createElement('button');
  b.className = cls;
  b.textContent = text;
  b.addEventListener('click', onClick);
  return b;
}

export class ModMenu {
  constructor(game) {
    this.game = game;
    this.el = $('mod-menu');
    this.items = getAllSpawnableItems();
    this.cat = 'all';
    this.qty = 1;
    this.search = $('mod-search');
    this.tabs = [...$('mod-tabs').querySelectorAll('.tab-btn')];
    for (const b of this.tabs) b.addEventListener('click', () => this.openTab(b.dataset.modTab));
    $('btn-mod-close').addEventListener('click', () => this.close());
    // Odak düğmede kalırsa Space ile zıplarken yeniden basılır
    this.el.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
    this.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });
    this.el.addEventListener('change', (e) => { if (e.target.matches('select, [type="range"]')) e.target.blur(); });
    this._bindItems();
    this._bindPowers();
    this._bindName();
    this._bindWorld();
    this._makeDraggable();
    this._renderItems();
  }

  get isOpen() { return !this.el.classList.contains('hidden'); }

  toggle() {
    if (this.isOpen) return this.close();
    if (this.game.inWorldMenu || !this.game.isMod) return;
    this.game.syncModUI();
    this.el.classList.remove('hidden');
  }

  close() {
    this.el.classList.add('hidden');
    this.game.ui.hideTooltip();
  }

  openTab(name) {
    if (!this.isOpen) this.toggle();
    for (const b of this.tabs) b.classList.toggle('active', b.dataset.modTab === name);
    for (const p of this.el.querySelectorAll('.mod-pane')) p.classList.toggle('hidden', p.dataset.pane !== name);
  }

  /** Oyundaki durumu düğmelere yansıtır. */
  sync() {
    const { mod, world } = this.game;
    for (const [prop, b] of this.powerBtns) {
      b.classList.toggle('active', mod[prop]);
      b.setAttribute('aria-pressed', mod[prop]);
    }
    for (const [prop, input, val] of this.rates) {
      input.value = mod[prop];
      val.textContent = `${mod[prop].toFixed(1)}x`;
    }
    for (const [part, id, b] of this.lookBtns) {
      const v = mod.nameLook[part];
      b.classList.toggle('active', Array.isArray(v) ? (id ? v.includes(id) : !v.length) : v === id);
    }
    this.eventSel.value = mod.activeEvent;
    if (world) this.weatherSel.value = world.weather;
    $('mod-rules').classList.toggle('hidden', !this.game.online); // tek başına oyunda kısıt yok
    if (world) for (const [rule, on] of Object.entries(worldRules(world.name, world.rules))) $(`mod-rule-${rule}`).checked = on;
    $('mod-backup-load').classList.toggle('hidden', this.game.online); // ortak dünyaya dosyadan yüklenmez
  }

  _say(text, type = 'success') {
    this.game.chat.addSystem(`[MOD] ${text}`, type);
    $('mod-note').textContent = text;
    $('mod-note').classList.toggle('bad', type === 'error');
  }

  // ---------- Eşya ----------
  _bindItems() {
    this.search.addEventListener('input', () => this._renderItems());
    const present = new Set(this.items.map(getItemKind));
    for (const [id, label] of Object.entries(CATS)) {
      if (id !== 'all' && !present.has(id)) continue;
      const b = button(`pill-tab${id === 'all' ? ' active' : ''}`, label, () => {
        this.cat = id;
        for (const x of $('mod-cats').children) x.classList.toggle('active', x === b);
        this._renderItems();
      });
      $('mod-cats').append(b);
    }
    const seg = $('mod-qty');
    for (const n of [1, 10, 50, 200]) {
      const b = button(`seg-btn${n === 1 ? ' active' : ''}`, String(n), () => {
        this.qty = n;
        for (const x of seg.children) x.classList.toggle('active', x === b);
      });
      seg.append(b);
    }
    for (const n of [1000, 10000, 100000]) {
      $('mod-gems').append(button('gt-btn gt-btn-sm flex-1', `+${n.toLocaleString('tr-TR')}`, () => {
        this.game.addGems(n);
        this.game.audio.playGemPickup(100);
        this._say(`+${n.toLocaleString('tr-TR')} Gem eklendi.`);
      }));
    }
  }

  _renderItems() {
    const q = this.search.value.trim().toLocaleLowerCase('tr');
    const has = (s) => String(s || '').toLocaleLowerCase('tr').includes(q) || String(s || '').toLowerCase().includes(q);
    const grid = $('mod-item-list');
    grid.textContent = '';
    for (const item of this.items) {
      if (this.cat !== 'all' && getItemKind(item) !== this.cat) continue;
      if (q && !has(item.name) && !has(item.key) && !has(item.id)) continue;
      const cell = button('mod-item-cell', '', () => this._give(item));
      cell.setAttribute('aria-label', item.name);
      cell.style.setProperty('--cat', getItemTypeMeta(item).color);
      const icon = this.game.atlas.getIconCanvas(item.id);
      if (icon) {
        const c = document.createElement('canvas');
        c.width = icon.width;
        c.height = icon.height;
        c.getContext('2d').drawImage(icon, 0, 0);
        cell.append(c);
      }
      this.game.ui.bindItemTooltip(cell, item.id);
      grid.append(cell);
    }
    if (!grid.childElementCount) grid.innerHTML = '<div class="empty-note">Eşya bulunamadı.</div>';
  }

  _give(item) {
    const { game } = this;
    const added = game.inventory.addItem(item.id, this.qty);
    if (!added) return this._say('Eklenemedi: çantan dolu ya da bu eşyadan en fazla sayıda var.', 'error');
    game.audio.playItemPickup();
    game.refreshInventoryUI();
    game.saveAll();
    this._say(`${added} ${item.name} çantana eklendi.`);
  }

  // ---------- Güçler ----------
  _bindPowers() {
    const { game } = this;
    this.powerBtns = POWERS.map(([prop, label]) => {
      const b = button('mod-power', label, () => {
        game.mod[prop] = !game.mod[prop];
        game.syncModUI();
        game.saveAll();
        this._say(`${label}: ${game.mod[prop] ? 'açık' : 'kapalı'}`, 'system');
      });
      if (prop === 'modMode') b.title = 'Açıkken atılamaz ve banlanamazsın, banlı olduğun dünyaya girersin';
      $('mod-powers').append(b);
      return [prop, b];
    });
    this.rates = RATES.map(([prop, label, min, max]) => {
      const row = document.createElement('label');
      row.className = 'mod-rate';
      row.innerHTML = `<span>${label}</span><input type="range" min="${min}" max="${max}" step="0.1" /><b></b>`;
      const [, input, val] = row.children;
      input.addEventListener('input', () => {
        game.mod[prop] = parseFloat(input.value) || 1;
        val.textContent = `${game.mod[prop].toFixed(1)}x`;
        game._renderActiveModChips();
        game.saveAll();
      });
      $('mod-rates').append(row);
      return [prop, input, val];
    });
    $('btn-mod-reset-powers').addEventListener('click', () => {
      game.mod.resetPowers();
      game.syncModUI();
      game.saveAll();
      this._say('Bütün güçler kapatıldı.', 'system');
    });
  }

  // ---------- İsim ----------
  _bindName() {
    const { game } = this;
    this.lookBtns = [];
    const row = (part, box, list) => {
      for (const [id, label] of [['', part === 'color' ? 'Normal' : 'Yok'], ...list]) {
        const b = button('seg-btn', label, () => {
          const { effects } = game.mod.nameLook;
          const value = part !== 'effects' ? id : !id ? [] : effects.includes(id) ? effects.filter((e) => e !== id) : [...effects, id];
          game.mod.nameLook = { ...game.mod.nameLook, [part]: value };
          game._applyPlayerIdentity();
          game.syncModUI();
          game.saveAll();
        });
        if (part === 'color' && id) b.innerHTML = `<span style="${nameCss({ color: id })}">${label}</span>`;
        $(box).append(b);
        this.lookBtns.push([part, id, b]);
      }
    };
    row('color', 'mod-name-colors', Object.entries(NAME_COLORS).map(([id, [label]]) => [id, label]));
    row('effects', 'mod-name-effects', Object.entries(NAME_EFFECTS));
    row('title', 'mod-name-titles', Object.entries(NAME_TITLES).map(([id, [label]]) => [id, label]));
  }

  /** İsim sekmesindeki canlı önizleme. */
  drawPreview(t) {
    const c = $('mod-name-preview');
    if (!this.isOpen || c.offsetParent === null) return;
    const { player } = this.game;
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(3, 0, 0, 3, c.width / 2, c.height / 2);
    drawNameTag(ctx, titledName(player.displayName, player.look), 4, worldNameColor(worldLockOf(this.game.world.locks), player.displayName), player.look, t);
  }

  // ---------- Dünya ----------
  _bindWorld() {
    const { game } = this;
    const onSubmit = (id, run) => $(id).addEventListener('submit', (e) => {
      e.preventDefault();
      const input = e.target.querySelector('input');
      const value = input.value.trim();
      if (!value) return;
      input.value = '';
      input.blur();
      run(value);
    });
    onSubmit('mod-warp-form', (name) => game.enterWorld(name, true));
    onSubmit('mod-sb-form', (text) => game.chat.triggerSB(text));

    const fill = (select, options, onPick) => {
      for (const [value, label] of Object.entries(options)) select.add(new Option(label, value));
      select.addEventListener('change', () => onPick(select.value, options[select.value]));
      return select;
    };
    this.weatherSel = fill($('mod-weather'), WEATHER_NAMES, (id, label) => {
      game.world.weather = id;
      game.audio.playLock();
      game.saveAll();
      this._say(`Hava: ${label}`);
    });
    this.eventSel = fill($('mod-event'), EVENTS, (id, label) => {
      game.mod.activeEvent = id;
      game.syncModUI();
      game.saveAll();
      game.audio.playLock();
      this._say(`Etkinlik: ${label}`, 'sb');
    });

    for (const [rule, label] of [['lock', 'Oyuncuların kilit koyması'], ['build', 'Oyuncuların blok koyup kırması']]) {
      $(`mod-rule-${rule}`).addEventListener('change', (e) => {
        const { world, net } = game;
        e.target.blur();
        if (!net.sync.ready) return this.sync();
        net.sync.setRules({ ...worldRules(world.name, world.rules), [rule]: e.target.checked });
        this._say(`${world.name}: ${label} ${e.target.checked ? 'açık' : 'kapalı'}`);
      });
    }

    $('btn-mod-growall').addEventListener('click', () => {
      const n = game.world.growAllTrees();
      game.audio.playSplice();
      game.saveAll();
      this._say(`${n} ağaç büyütüldü.`);
    });
    $('btn-mod-cleardrops').addEventListener('click', () => {
      const n = game.world.clearDrops();
      game.audio.playBreak();
      game.saveAll();
      this._say(`Yerdeki ${n} eşya silindi.`, 'system');
    });
    // Geri dönüşü olmadığı için ikinci tıklamayı bekler
    const clear = $('btn-mod-clearworld');
    let armed = 0;
    const disarm = () => {
      clearTimeout(armed);
      armed = 0;
      clear.textContent = 'Dünyayı sıfırla';
    };
    clear.addEventListener('click', () => {
      if (!armed) {
        clear.textContent = 'Emin misin? Kilitler dahil silinir';
        armed = setTimeout(disarm, 4000);
        return;
      }
      disarm();
      if (game.online && !game.net.sync.ready) return this._say('Bağlantı bekleniyor…', 'error');
      game.resetWorld();
      game.audio.playBreak();
      this._say(game.online ? 'Sıfırlama istendi.' : 'Dünya sıfırlandı.');
    });

    $('mod-import-file').addEventListener('change', (e) => {
      if (e.target.files[0]) this._importWorld(e.target.files[0]);
      e.target.value = '';
    });
    $('mod-backup-load').addEventListener('click', () => $('mod-import-file').click());
  }

  async _importWorld(file) {
    if (this.game.online) return;
    try {
      const loaded = World.deserialize(JSON.parse(await file.text()));
      StorageManager.saveWorld(loaded);
      this.game.enterWorld(loaded.name, true);
      this._say(`${loaded.name} dosyadan yüklendi.`);
    } catch {
      this._say('Bu dosya bir dünya yedeği değil.', 'error');
    }
  }

  _makeDraggable() {
    let from = null;
    const head = $('mod-menu-header');
    head.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const r = this.el.getBoundingClientRect();
      from = { x: e.clientX - r.left, y: e.clientY - r.top };
      head.setPointerCapture(e.pointerId);
    });
    head.addEventListener('pointermove', (e) => {
      if (!from) return;
      this.el.style.right = 'auto';
      this.el.style.left = `${Math.max(8, Math.min(window.innerWidth - 120, e.clientX - from.x))}px`;
      this.el.style.top = `${Math.max(8, Math.min(window.innerHeight - 60, e.clientY - from.y))}px`;
    });
    for (const type of ['pointerup', 'pointercancel']) head.addEventListener(type, () => { from = null; });
  }
}

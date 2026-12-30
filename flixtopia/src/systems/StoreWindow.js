// Mağaza penceresi: sekmeler, kare ürün kartları, altta seçilen ürünün ayrıntısı ve satın alma düğmesi.
// Ürünler StoreSystem.js içinde; bedeli alıp eşyayı veren kod main.js _buyStoreItem.
import { getItem } from '../data/ItemDatabase.js';
import { drawLockStage, LOCK_STAGE } from '../graphics/LockArt.js';
import { STORE_CATALOG, STORE_TABS } from './StoreSystem.js';
import { MAX_SLOTS } from './Slots.js';

const FRAME_MS = 80; // kilit animasyonunun yenilenme aralığı
const $ = (id) => document.getElementById(id);

function make(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function copyCanvas(src) {
  const c = make('canvas');
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}

export class StoreWindow {
  constructor(game) {
    this.game = game;
    this.modal = $('store-modal');
    this.grid = $('store-grid');
    this.noteEl = $('store-note');
    this.buyBtn = $('store-buy');
    this.tab = STORE_TABS[0][0];
    this.selected = null;
    this.locks = []; // canlı çizilen kilitler: { ctx, id }

    // Yalnız içinde ürün olan sekmeler
    this.tabs = STORE_TABS.map(([id, label]) => {
      const b = make('button', 'tab-btn', label);
      b.dataset.storeTab = id;
      b.addEventListener('click', () => this.showTab(id));
      $('store-tabs').append(b);
      return b;
    });
    $('store-gem-icon').append(this._gem());
    $('store-price-icon').append(this._gem());
    this.buyBtn.addEventListener('click', () => this.selected && game._buyStoreItem(this.selected));
    setInterval(() => {
      if (!this.modal.classList.contains('hidden')) this._drawLocks();
    }, FRAME_MS);
  }

  open(tab = this.tab) {
    this.showTab(tab);
    this.game.ui._showModal(this.modal);
  }

  showTab(id) {
    this.tab = id;
    for (const b of this.tabs) b.classList.toggle('active', b.dataset.storeTab === id);
    this.entries = STORE_CATALOG.filter((e) => e.tab === id);
    this.selected = this.entries[0];
    this.grid.scrollTop = 0;
    this.render();
  }

  /** Kartları ve ayrıntıyı yeniden çizer; Gem ya da slot sayısı değişince de çağrılır. */
  render() {
    const scroll = this.grid.scrollTop;
    this.grid.textContent = '';
    this.locks = [];
    this.note('');
    for (const entry of this.entries) this.grid.append(this._card(entry));
    this.grid.scrollTop = scroll;
    this._renderDetail();
    this._drawLocks();
  }

  note(text, ok = false) {
    this.noteEl.textContent = text;
    this.noteEl.classList.toggle('hidden', !text);
    this.noteEl.classList.toggle('ok', ok);
  }

  _gem() {
    return copyCanvas(this.game.atlas.getGemSprite(1));
  }

  _soldOut(entry) {
    return Boolean(entry.slots) && this.game.inventory.maxSlots >= MAX_SLOTS;
  }

  _priceText(entry) {
    if (this._soldOut(entry)) return 'Dolu';
    return this.game._storePrice(entry).toLocaleString('tr-TR');
  }

  _paint(el, entry) {
    el.style.setProperty('--card', entry.color || getItem(entry.iconItemId).color);
    el.classList.toggle('fx-rainbow', entry.id === 'rainbow_lock');
    el.classList.toggle('fx-opal', entry.id === 'opal_lock');
  }

  /** Ürünün resmi. Kilitler dünyadaki gibi canlıdır, diğerleri envanter simgesidir. */
  _art(entry) {
    if (this.game.atlas.lockArt.get(entry.iconItemId)) {
      const c = make('canvas', 'shop-art live');
      c.width = c.height = LOCK_STAGE;
      this.locks.push({ ctx: c.getContext('2d'), id: entry.iconItemId });
      return c;
    }
    const c = copyCanvas(this.game.atlas.getIconCanvas(entry.icon || entry.iconItemId));
    c.className = 'shop-art';
    return c;
  }

  _drawLocks() {
    const t = performance.now() / 1000;
    for (const { ctx, id } of this.locks) {
      drawLockStage(ctx, this.game.atlas.lockArt.get(id), id, t);
    }
  }

  _card(entry) {
    const card = make('button', 'shop-card');
    card.dataset.offer = entry.id;
    this._paint(card, entry);
    const price = make('span', 'shop-price');
    if (!this._soldOut(entry)) price.append(this._gem());
    price.append(this._priceText(entry));
    price.classList.toggle('poor', this.game.gems < this.game._storePrice(entry));
    card.append(make('span', 'shop-ribbon', entry.tag), make('b', '', entry.name.replace(/ \(.*/, '')), this._art(entry), make('small', '', entry.short), price);
    card.addEventListener('click', () => {
      this.selected = entry;
      this.note('');
      this._renderDetail();
    });
    return card;
  }

  _renderDetail() {
    const entry = this.selected;
    for (const c of this.grid.children) {
      const on = c.dataset.offer === entry.id;
      c.classList.toggle('selected', on);
      c.setAttribute('aria-pressed', String(on));
    }
    const box = $('store-detail-icon');
    this.locks = this.locks.filter((l) => this.grid.contains(l.ctx.canvas));
    box.replaceChildren(this._art(entry));
    this._paint(box, entry);
    $('store-detail-name').textContent = entry.name;
    $('store-detail-desc').textContent = entry.slots ? `${entry.desc} Şu an: ${this.game.inventory.maxSlots} slot.` : entry.desc;
    $('store-detail-list').replaceChildren(...(entry.features || []).map((f) => make('li', '', f)));
    $('store-price').textContent = this._priceText(entry);
    this.buyBtn.disabled = this._soldOut(entry);
    this._drawLocks();
  }
}

// Otomat penceresi: yöneten eşya koyar, fiyat yazar, kazancı alır; öteki oyuncular satın alır. Kurallar: Vend.js
import { MAX_MACHINE_STOCK } from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
import { VEND_PRICE_MAX, emptyVend, vendItemOk } from './Vend.js';

function make(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...children);
  return e;
}

export class VendWindow {
  constructor(game, ui) {
    this.game = game;
    this.ui = ui;
    this.idx = -1;
  }

  get isOpen() {
    return this.idx >= 0 && this.ui.wrenchIdx === this.idx && !this.ui.wrenchModal.classList.contains('hidden') && Boolean(this.ui.wrenchBody.querySelector('.vend'));
  }

  get vend() { return this.game.world.vendingMachines.get(this.idx) || emptyVend(); }

  open(idx, item, guest) {
    const { ui } = this;
    Object.assign(this, { idx, guest, picked: 0, count: 1, price: this.game.world.vendingMachines.get(idx)?.price || 1, busy: false, error: '' });
    ui.wrenchTitle.replaceChildren(make('span', 'win-title', ui._makeIconClone(item.id), 'OTOMAT'));
    this.render();
    ui._showModal(ui.wrenchModal);
  }

  /** Kayıt değişti (satış, stok, fiyat): yazılan adet ve fiyat korunur. */
  changed(idx) {
    if (this.isOpen && idx === this.idx) this.render();
  }

  result(idx, error = '') {
    if (idx !== this.idx) return;
    clearTimeout(this.timer);
    this.busy = false;
    this.error = error;
    if (!this.isOpen) return error && this.game.chat.addSystem(error, 'error');
    this.render();
  }

  async _send(act, extra = {}) {
    if (this.busy) return;
    const { idx } = this;
    this.busy = true;
    this.error = '';
    this.render();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.busy && this.result(idx, 'Yanıt gelmedi, tekrar dene.'), 8000);
    const error = await this.game.vendAct({ idx, act, ...extra });
    if (error !== undefined) this.result(idx, error);
  }

  _number(key, label, max) {
    const input = make('input', 'gt-input');
    Object.assign(input, { type: 'number', min: 1, max, step: 1, value: Math.min(this[key], max) });
    this[key] = Math.min(this[key], max);
    const step = (d) => {
      input.value = Math.max(1, Math.min(max, (Math.floor(input.valueAsNumber) || 0) + d));
      input.dispatchEvent(new Event('input'));
    };
    input.addEventListener('input', () => { this[key] = input.valueAsNumber; this._sync?.(); });
    const less = make('button', 'gt-btn', '−');
    const more = make('button', 'gt-btn', '+');
    less.addEventListener('click', () => step(-1));
    more.addEventListener('click', () => step(1));
    const row = [less, input, more];
    if (key === 'count') {
      const all = make('button', 'gt-btn', 'Hepsi');
      all.addEventListener('click', () => step(max));
      row.push(all);
    }
    return make('div', 'lock-field', label, make('div', 'trade-qty', ...row));
  }

  _button(text, cls, act, extra) {
    const b = make('button', `gt-btn ${cls}`, text);
    b.disabled = this.busy;
    b.addEventListener('click', () => this._send(act, extra?.()));
    return b;
  }

  render() {
    const { game, ui, guest, vend } = this;
    const inv = game.inventory;
    const has = vend.stock > 0;
    const shown = has ? vend.itemId : this.picked;
    const parts = [];
    const foot = [];
    this._sync = null;

    const slot = make('div', `inv-slot${shown ? '' : ' empty'}`);
    if (shown) {
      slot.append(ui._makeIconClone(shown));
      ui.bindItemTooltip(slot, shown);
    }
    const lines = make('div', 'vend-info', make('b', '', shown ? getItem(shown).name : 'Boş'));
    if (has) lines.append(make('span', '', `Tanesi ${vend.price} WL`), make('small', '', `Stok ${vend.stock}`));
    parts.push(make('div', 'vend-head', slot, lines));

    if (guest) {
      if (has) {
        parts.push(this._number('count', 'Adet', Math.min(200, vend.stock)));
        const buy = this._button('', 'gt-btn-green', 'buy', () => ({ itemId: vend.itemId, price: vend.price, count: this.count }));
        this._sync = () => { buy.textContent = `Satın al · ${(this.count || 0) * vend.price} WL`; };
        foot.push(buy);
      }
    } else {
      if (!has) {
        const items = inv.items.filter((e) => e && e.count > 0 && vendItemOk(e.itemId));
        if (this.picked && !items.some((e) => e.itemId === this.picked)) this.picked = 0;
        const bag = make('div', 'trade-picker vend-bag', ...items.map((e) => {
          const cell = make('button', `inv-slot${e.itemId === this.picked ? ' active' : ''}`, ui._makeIconClone(e.itemId), make('span', 'slot-count', String(e.count)));
          cell.type = 'button';
          cell.title = getItem(e.itemId).name;
          cell.dataset.itemId = e.itemId;
          cell.addEventListener('click', () => { this.picked = e.itemId; this.count = e.count; this.render(); });
          return cell;
        }));
        parts.push(items.length ? bag : make('div', 'door-note', 'Çantanda satılacak eşya yok'));
      }
      const have = shown ? Math.min(inv.getCount(shown), MAX_MACHINE_STOCK - vend.stock) : 0;
      if (shown) parts.push(this._number('price', 'Tanesi kaç WL', VEND_PRICE_MAX));
      if (have > 0) parts.push(this._number('count', has ? 'Eklenecek adet' : 'Adet', have));
      if (have > 0) foot.push(this._button(has ? 'Stoğa ekle' : 'Otomata koy', 'gt-btn-green', 'put', () => ({ itemId: shown, count: this.count, price: this.price })));
      if (has) {
        const save = this._button('Fiyatı kaydet', 'gt-btn-cyan', 'price', () => ({ price: this.price }));
        this._sync = () => { save.disabled = this.busy || this.price === vend.price; };
        foot.push(save, this._button('Geri al', '', 'take'));
      }
      if (vend.earned > 0) foot.push(this._button(`Kazancı al · ${vend.earned} WL`, 'gt-btn-gold', 'collect'));
    }
    if (this.error) parts.push(make('div', 'door-note bad', this.error));
    if (foot.length) parts.push(make('div', 'lock-foot vend-foot', ...foot));
    // Yazarken gelen değişiklik kutudaki imleci düşürmesin
    const at = [...ui.wrenchBody.querySelectorAll('.vend input')].indexOf(document.activeElement);
    const scroll = ui.wrenchBody.querySelector('.vend-bag')?.scrollTop || 0;
    ui.wrenchBody.replaceChildren(make('div', 'door-body vend', ...parts));
    this._sync?.();
    if (at >= 0) ui.wrenchBody.querySelectorAll('.vend input')[at]?.focus();
    const bagEl = ui.wrenchBody.querySelector('.vend-bag');
    if (bagEl) bagEl.scrollTop = scroll;
  }
}

// Takas penceresi: solda kendi teklifin, sağda karşınınki, altta çantan. Kurallar ve eşya aktarımı server/takas.js içinde.
import { getItem, getItemTypeMeta } from '../data/ItemDatabase.js';
import { cleanName } from './Locks.js';

const SLOTS = 4;
const LOOK_MS = 1500; // karşı teklif değişince kabul düğmesi bu kadar bekler: son anda eşya değiştirilemesin
const $ = (id) => document.getElementById(id);

export class TradeWindow {
  constructor(game) {
    this.game = game;
    this.modal = $('trade-modal');
    this.data = null; // sunucunun son hâli; pencere kapalıyken null
    this.offer = []; // [[itemId, adet]]
    this.picked = 0; // adedi değiştirilen eşya
    this.invites = new Set(); // takas isteyen oyuncuların kimlikleri
    this.waitUntil = 0;
    this.positions = new Map();
    const bag = this.game.invGridEl;
    bag.addEventListener('pointerdown', e => this._grab(e));
    bag.addEventListener('pointermove', e => this._move(e));
    bag.addEventListener('pointerup', e => this._drop(e));
    bag.addEventListener('lostpointercapture', e => {
      if (this.drag?.pointer === e.pointerId) this._clearDrag();
    });
    window.addEventListener('blur', () => this._clearDrag());

    $('trade-cancel').addEventListener('click', () => this.game.ui.closeModal(this.modal));
    $('trade-accept').addEventListener('click', () => {
      this.game.net.send({ type: 'trade_accept', ver: this.data.ver, on: !this.data.myOk });
    });
    $('trade-minus').addEventListener('click', () => this._setCount(this._count() - 1));
    $('trade-plus').addEventListener('click', () => this._setCount(this._count() + 1));
    $('trade-all').addEventListener('click', () => this._setCount(this.game.inventory.getCount(this.picked)));
    $('trade-remove').addEventListener('click', () => this._remove(this.picked));
    $('trade-qty').addEventListener('change', () => this._setCount(Math.floor(Number($('trade-qty').value)) || 1));
  }

  ask(id) {
    this.game.net.send({ type: 'trade_ask', id });
  }

  invite(id, on) {
    const { game } = this;
    if (on) {
      this.invites.add(id);
      const rp = game.net.remotePlayers.get(id);
      if (rp) {
        // İsteyenin başının üstünde de görünsün: sohbet kapalı olabilir
        rp.speechText = 'Takas yapmak istiyor';
        rp.speechTimer = 8;
        game.chat.addSystem(`${cleanName(rp.displayName)} seninle takas yapmak istiyor. Anahtarla ona tıkla.`, 'success');
        game.audio.playItemPickup();
      }
    } else this.invites.delete(id);
    game.playerCard.render();
  }

  setData(msg) {
    const first = !this.data;
    if (first) {
      this.offer = msg.mine.map((e) => [...e]);
      this.positions = new Map(msg.mine.map(([id], i) => [id, i]));
      this.waitUntil = 0;
      this.picked = 0;
      this.game.playerCard.close();
    }
    if (msg.open) this.invites.delete(msg.id);
    if (!first && JSON.stringify(msg.theirs) !== JSON.stringify(this.data.theirs)) {
      this.waitUntil = performance.now() + LOOK_MS;
      setTimeout(() => this.render(), LOOK_MS + 20);
    }
    this.data = msg;
    if (msg.busy) this._clearDrag();
    if (first) {
      this.game.closeChat();
      this.drawer = { open: this.game.invDrawerOpen, min: this.game.invSheetEl.classList.contains('min') };
      $('hud-bottom').classList.add('trading');
      this.game.setInventoryDrawerOpen(true);
      this.game.ui._showModal(this.modal);
    }
    this.render();
  }

  /** İki taraf da kabul etti: eşyalar değişene kadar pencere kapanmaz, çanta kullanılamaz. */
  get busy() { return Boolean(this.data?.busy); }

  /** Sunucu takası bitirdi ya da isteği reddetti. */
  end(text, ok = false) {
    this._clearDrag();
    if (ok && this.data) {
      const { id, mine, theirs } = this.data;
      const { player, net, atlas, effects } = this.game;
      const other = net.remotePlayers.get(id);
      if (other) {
        effects.addTrade(player, other, mine, atlas);
        effects.addTrade(other, player, theirs, atlas, true);
      }
    }
    const wasOpen = Boolean(this.data);
    this.data = null;
    this._restoreDrawer();
    if (wasOpen) this.game.ui.closeModal(this.modal);
    if (ok) this.game.audio.playTradeSuccess();
    else if (text) {
      this.game.chat.addSystem(text, 'error');
      this.game.playerCard.note(text, false);
    }
  }

  /** Pencere kapanınca çağrılır (UIManager.closeModal, main.js closeWindows). Onaylanmış takas yine tamamlanabilir. */
  cancel() {
    this._clearDrag();
    if (!this.data) return;
    this.data = null;
    this._restoreDrawer();
    this.game.net.send({ type: 'trade_cancel' });
  }

  _restoreDrawer() {
    if (!this.drawer) return;
    $('hud-bottom').classList.remove('trading');
    this.game.setInventoryDrawerOpen(this.drawer.open);
    this.game.invSheetEl.classList.toggle('min', this.drawer.min);
    this.drawer = null;
  }

  // Teklif çantadan düşülmez. Yalnız gösterilen kalan adet değişir.
  markInventory() {
    for (const cell of this.game.invGridEl.querySelectorAll('[data-item]')) {
      const id = Number(cell.dataset.item);
      const offered = this.offer.find(([item]) => item === id)?.[1] || 0;
      const left = Math.max(0, Number(cell.dataset.count) - offered);
      cell.classList.toggle('offered', offered > 0);
      const count = cell.querySelector('.slot-count');
      if (count.textContent !== String(left)) count.textContent = left;
    }
  }

  /** Bağlantı koptu: sunucu takası zaten bitirdi. */
  reset() {
    this.invites.clear();
    if (!this.data) return;
    this.end('Bağlantı koptu, takas iptal oldu.');
  }

  _count() { return this.offer.find(([id]) => id === this.picked)?.[1] || 0; }

  _send() {
    this.game.net.send({ type: 'trade_offer', items: this.offer });
    this.render();
  }

  _grab(e) {
    const cell = e.target.closest('[data-item]');
    if (!cell || !e.isPrimary || e.button !== 0 || this.drag || !this.data || this.busy) return;
    const bag = this.game.invGridEl;
    bag.setPointerCapture(e.pointerId);
    this.drag = { pointer: e.pointerId, id: Number(cell.dataset.item), x: e.clientX, y: e.clientY,
      start: e.timeStamp, scroll: bag.scrollTop };
    this.game.ui.hideTooltip();
  }

  _move(e) {
    const d = this.drag;
    if (!d || d.pointer !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.icon && !d.scrolling) {
      if (Math.hypot(dx, dy) < 5) return;
      // Hızlı dikey hareket çantayı kaydırır. Basılı tutup çekmek eşyayı taşır.
      d.scrolling = e.pointerType === 'touch' && e.timeStamp - d.start < 180 &&
        Math.abs(dy) > Math.abs(dx) && this.game.invGridEl.scrollHeight > this.game.invGridEl.clientHeight;
      if (!d.scrolling) {
        d.icon = this.game.ui._makeIconClone(d.id);
        d.icon.className = 'trade-drag';
        document.body.append(d.icon);
      }
    }
    if (d.scrolling) {
      this.game.invGridEl.scrollTop = d.scroll - dy;
      return;
    }
    d.icon.style.left = e.clientX + 'px';
    d.icon.style.top = e.clientY + 'px';
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    d.target?.classList.remove('drop-target');
    d.target = hit?.closest('#trade-mine .inspect-cell, #trade-my-side');
    d.target?.classList.add('drop-target');
  }

  _drop(e) {
    const d = this.drag;
    if (!d || d.pointer !== e.pointerId) return;
    this._move(e);
    this._clearDrag();
    if (d.icon) this.dropTime = performance.now();
    if (d.icon && d.target) this._add(d.id, Number(d.target.dataset.slot));
  }

  _clearDrag() {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    d.icon?.remove();
    d.target?.classList.remove('drop-target');
    const bag = this.game.invGridEl;
    if (bag.hasPointerCapture(d.pointer)) bag.releasePointerCapture(d.pointer);
  }

  _add(itemId, slot) {
    if (!this.data || this.busy || !this.game.inventory.getCount(itemId)) return;
    const existing = this.positions.has(itemId);
    if (!existing && this.offer.length >= SLOTS) return this._note(`En çok ${SLOTS} çeşit eşya koyabilirsin.`, false);
    this.picked = itemId;
    if (existing) return this._setCount(this._count() + 1);
    const taken = new Set(this.positions.values());
    if (!Number.isInteger(slot) || taken.has(slot)) {
      slot = 0;
      while (taken.has(slot)) slot++;
    }
    this.positions.set(itemId, slot);
    this.offer.push([itemId, 1]);
    this._send();
  }

  _setCount(n) {
    const entry = this.offer.find(([id]) => id === this.picked);
    if (!entry || this.data.busy) return;
    const count = Math.max(1, Math.min(this.game.inventory.getCount(this.picked), n));
    if (count === entry[1]) return this.render();
    entry[1] = count;
    this._send();
  }

  _remove(itemId) {
    if (this.data.busy || !this.offer.some(([id]) => id === itemId)) return;
    this.offer = this.offer.filter(([id]) => id !== itemId);
    this.positions.delete(itemId);
    this.picked = this.offer.at(-1)?.[0] || 0;
    this._send();
  }

  _note(text, ok = true) {
    $('trade-note').textContent = text;
    $('trade-note').classList.toggle('bad', !ok);
  }

  _cell(itemId, count, onClick) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'mod-item-cell inspect-cell';
    if (!itemId) {
      cell.disabled = true;
      return cell;
    }
    const item = getItem(itemId);
    cell.style.setProperty('--cat', getItemTypeMeta(item).color);
    cell.setAttribute('aria-label', `${item.name}, ${count} adet`);
    const n = document.createElement('small');
    n.textContent = count;
    cell.append(this.game.ui._makeIconClone(itemId), n);
    // Yakalama bitince tarayıcının ürettiği ilk hover, bırakılan eşyayı örtmesin.
    cell.addEventListener('mouseenter', e => {
      if (this.drag || performance.now() - this.dropTime < 150) e.stopImmediatePropagation();
    });
    this.game.ui.bindItemTooltip(cell, itemId);
    if (onClick) cell.addEventListener('click', onClick);
    return cell;
  }

  render() {
    const { data, game } = this;
    if (!data) return;
    game.ui.hideTooltip();
    const slots = (list, onClick) => Array.from({ length: SLOTS }, (_, i) => {
      const [id, n] = list[i] || [];
      const cell = this._cell(id, n, id && onClick && (() => onClick(id)));
      cell.dataset.slot = i;
      if (onClick && id && id === this.picked) cell.classList.add('selected');
      return cell;
    });
    const mineSlots = [];
    for (const entry of this.offer) mineSlots[this.positions.get(entry[0])] = entry;
    $('trade-mine').replaceChildren(...slots(mineSlots, (id) => {
      this.picked = id;
      this.render();
    }));
    $('trade-theirs').replaceChildren(...slots(data.theirs));
    $('trade-my-side').classList.toggle('accepted', data.myOk);
    $('trade-their-side').classList.toggle('accepted', data.theirOk);
    $('trade-their-name').textContent = data.name;
    $('trade-my-state').textContent = data.myOk ? 'Kabul ettin' : this.offer.length ? 'Teklifin hazır' : 'Buraya sürükle';
    $('trade-their-state').textContent = !data.open ? 'Bekleniyor…' : data.theirOk ? 'Kabul etti' : data.theirs.length ? 'Teklifini koydu' : 'Eşya seçiyor…';

    const count = this._count();
    $('trade-qty-row').classList.toggle('off', !count);
    for (const el of $('trade-qty-row').querySelectorAll('button, input')) el.disabled = !count || data.busy;
    $('trade-picked').textContent = count ? getItem(this.picked).name.replace(/ \(.*/, '') : 'Adet';
    $('trade-qty').value = count || '';

    this.markInventory();

    const looking = performance.now() < this.waitUntil;
    // Yoldaki teklif değişikliği sunucuya varmadan kabul edilmesin
    const synced = JSON.stringify(data.mine) === JSON.stringify(this.offer);
    $('trade-accept').disabled = !data.open || data.busy || looking || !synced || !(data.mine.length || data.theirs.length);
    $('trade-accept').textContent = data.busy ? 'Tamamlanıyor…' : data.myOk ? 'Onayı geri al' : 'Kabul et';
    $('trade-cancel').disabled = data.busy;
    if (data.note) this._note(data.note, false);
    else if (data.open && !this.offer.length && data.theirs.length) this._note('Karşılığında bir şey vermiyorsun.');
    else if (data.open && this.offer.length && !data.theirs.length) this._note('Dikkat: karşılığında hiçbir şey almıyorsun.', false);
    else this._note(data.open ? '' : `${data.name} sana anahtarla tıklayıp Takas'a basınca başlar.`);
  }
}

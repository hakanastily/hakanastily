// Takas penceresi: solda kendi teklifin, sağda karşınınki, altta çantan. Kurallar ve eşya aktarımı server/takas.js içinde.
import { getItem, getItemTypeMeta } from '../data/ItemDatabase.js';
import { cleanName } from './Locks.js';

import { worldKeyIcon } from '../graphics/LockArt.js';

const itemIdOf = cell => Number(cell.dataset.item) || cell.dataset.item;
const isKey = id => typeof id === 'string';
const titleOf = id => isKey(id) ? id.split(':')[1] + ' anahtarı' : getItem(id).name;
const SLOTS = 4;
const LOOK_MS = 1500; // karşı teklif değişince kabul düğmesi bu kadar bekler: son anda eşya değiştirilemesin
const $ = (id) => document.getElementById(id);

export class TradeWindow {
  constructor(game) {
    this.game = game;
    this.modal = $('trade-modal');
    this.data = null; // sunucunun son hâli; pencere kapalıyken null
    this.offer = []; // [[itemId, adet]]
    this.amount = $('trade-amount');
    this.selected = 0;
    this.draft = null;
    this.invites = new Set(); // takas isteyen oyuncuların kimlikleri
    this.waitUntil = 0;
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
    const qty = $('trade-qty');
    this.amount.addEventListener('keydown', e => e.stopPropagation());
    this.amount.addEventListener('cancel', e => {
      e.preventDefault();
      this._dismiss();
    });
    $('trade-dismiss').addEventListener('click', () => this._dismiss());
    $('trade-amount-form').addEventListener('submit', e => {
      e.preventDefault();
      this._commit(qty.valueAsNumber);
    });
    const adjust = delta => {
      const cur = Number.isFinite(qty.valueAsNumber) ? Math.floor(qty.valueAsNumber) : 0;
      qty.value = Math.min(Number(qty.max), Math.max(1, cur + delta));
    };
    $('trade-minus').addEventListener('click', () => adjust(-1));
    $('trade-plus').addEventListener('click', () => adjust(1));
    $('trade-all').addEventListener('click', () => { qty.value = qty.max; });
    $('trade-my-side').addEventListener('click', e => {
      if (this.selected && this.data && !this.busy && !this.draft && !e.target.closest('.inspect-cell')) {
        this._request(this.selected, false);
      }
    });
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
        rp.speech.add('Takas yapmak istiyor', 8);
        game.chat.addSystem(`${cleanName(rp.displayName)} seninle takas yapmak istiyor. Anahtarla ona tıkla.`, 'success');
        game.audio.playItemPickup();
      }
    } else this.invites.delete(id);
    game.playerCard.render();
  }

  setData(msg) {
    const first = !this.data;
    if (first) {
      this.selected = 0;
      this.draft = null;
      this.offer = msg.mine.map((e) => [...e]);
      this.waitUntil = 0;
      this.game.playerCard.close();
    }
    if (msg.open) this.invites.delete(msg.id);
    if (!first && JSON.stringify(msg.theirs) !== JSON.stringify(this.data.theirs)) {
      this.waitUntil = performance.now() + LOOK_MS;
      setTimeout(() => this.render(), LOOK_MS + 20);
    }
    this.data = msg;
    if (msg.busy) {
      this._clearDrag();
      this._dismiss(false);
      this.selected = 0;
    }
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
    this._dismiss(false);
    if (!this.drawer) return;
    $('hud-bottom').classList.remove('trading');
    this.game.setInventoryDrawerOpen(this.drawer.open);
    this.game.invSheetEl.classList.toggle('min', this.drawer.min);
    this.drawer = null;
  }

  // Teklif çantadan düşülmez. Yalnız gösterilen kalan adet değişir.
  markInventory() {
    for (const cell of this.game.invGridEl.querySelectorAll('[data-item]')) {
      const id = itemIdOf(cell);
      cell.classList.toggle('trade-selected', id === this.selected);
      const offered = this.offer.find(([item]) => item === id)?.[1] || 0;
      const left = Math.max(0, Number(cell.dataset.count) - offered);
      cell.classList.toggle('offered', offered > 0);
      const count = cell.querySelector('.slot-count');
      if (count && count.textContent !== String(left)) count.textContent = left;
    }
  }

  /** Bağlantı koptu: sunucu takası zaten bitirdi. */
  reset() {
    this.invites.clear();
    if (!this.data) return;
    this.end('Bağlantı koptu, takas iptal oldu.');
  }

  _send() {
    this.game.net.send({ type: 'trade_offer', items: this.offer });
    this.render();
  }

  _grab(e) {
    const cell = e.target.closest('[data-item]');
    if (!cell || !e.isPrimary || e.button !== 0 || this.drag || !this.data || this.busy || this.draft) return;
    const bag = this.game.invGridEl;
    bag.setPointerCapture(e.pointerId);
    this.drag = { pointer: e.pointerId, id: itemIdOf(cell), x: e.clientX, y: e.clientY,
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
        d.icon = this._icon(d.id);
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
    if (!d.icon && !d.scrolling) {
      this.selected = this.selected === d.id ? 0 : d.id;
      this.render();
    }
    if (d.icon) this.dropTime = performance.now();
    if (d.icon && d.target) this._request(d.id, false);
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

  _available(id) {
    return isKey(id) ? Number(this.game.worldKeys?.includes(id)) : this.game.inventory.getCount(id);
  }

  _icon(id) {
    return isKey(id) ? worldKeyIcon(id) : this.game.ui._makeIconClone(id);
  }

  _limit(id, removing) {
    const offered = this.offer.find(([item]) => item === id)?.[1] || 0;
    return removing ? offered : this._available(id) - offered;
  }

  _request(id, removing) {
    if (!id || !this.data || this.busy || this.draft) return;
    this.selected = 0;
    this.game.ui.hideTooltip();
    this.render();
    const max = this._limit(id, removing);
    if (max < 1) return this._note('Bu eşyadan ekleyebileceğin kalmadı.', false);
    if (!removing && this.offer.length >= SLOTS && !this.offer.some(([item]) => item === id)) {
      return this._note('En çok dört çeşit eşya koyabilirsin.', false);
    }
    this.draft = { id, removing };
    if (max === 1) return this._commit(1);
    $('trade-amount-title').textContent = removing ? 'Kaç tane çıkarılsın?' : 'Kaç tane koyulsun?';
    $('trade-icon').replaceChildren(this._icon(id));
    $('trade-picked').textContent = titleOf(id) + ' × ' + max;
    $('trade-put').textContent = removing ? 'Çıkar' : 'Koy';
    $('trade-put').classList.toggle('gt-btn-danger', removing);
    $('trade-put').classList.toggle('gt-btn-green', !removing);
    const qty = $('trade-qty');
    qty.max = max;
    qty.value = 1;
    this.amount.showModal();
    qty.focus();
    qty.select();
  }

  _dismiss(redraw = true) {
    this.draft = null;
    if (this.amount?.open) this.amount.close();
    if (redraw) this.render();
  }

  _commit(n) {
    if (!this.data || this.busy || !this.draft) return;
    const { id, removing } = this.draft;
    if (!Number.isInteger(n) || n < 1 || n > this._limit(id, removing)) {
      this._dismiss();
      return this._note('Adet değişti. Eşyayı yeniden seç.', false);
    }
    this._dismiss(false);
    // Dizi sırası aynı zamanda göz sırasıdır. Silinen eşyanın boşluğunu sonrakiler kapatır.
    const index = this.offer.findIndex(([item]) => item === id);
    if (index < 0) this.offer.push([id, n]);
    else {
      this.offer[index][1] += removing ? -n : n;
      if (!this.offer[index][1]) this.offer.splice(index, 1);
    }
    this._send();
  }

  _note(text, ok = true) {
    $('trade-note').textContent = text;
    $('trade-note').classList.toggle('bad', !ok);
  }

  _cell(itemId, count) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'mod-item-cell inspect-cell';
    if (!itemId) {
      cell.disabled = true;
      return cell;
    }
    const name = titleOf(itemId);
    cell.style.setProperty('--cat', isKey(itemId) ? '#ffdf86' : getItemTypeMeta(getItem(itemId)).color);
    cell.setAttribute('aria-label', `${name}, ${count} adet`);
    const n = document.createElement('small');
    n.textContent = count;
    cell.append(this._icon(itemId), n);
    // Yakalama bitince tarayıcının ürettiği ilk hover, bırakılan eşyayı örtmesin.
    cell.addEventListener('mouseenter', e => {
      if (this.drag || performance.now() - this.dropTime < 150) e.stopImmediatePropagation();
    });
    if (isKey(itemId)) cell.title = name;
    else this.game.ui.bindItemTooltip(cell, itemId);
    return cell;
  }

  render() {
    const { data, game } = this;
    if (!data) return;
    game.ui.hideTooltip();
    const slots = (list, mine = false) => Array.from({ length: SLOTS }, (_, i) => {
      const [id, n] = list[i] || [];
      const cell = this._cell(id, n);
      cell.dataset.slot = i;
      if (mine && (id || this.selected) && !data.busy) {
        cell.disabled = false;
        if (this.selected) cell.setAttribute('aria-label', titleOf(this.selected) + ' koy');
        cell.addEventListener('click', () => this._request(this.selected || id, !this.selected));
      }
      return cell;
    });
    $('trade-mine').replaceChildren(...slots(this.offer, true));
    $('trade-theirs').replaceChildren(...slots(data.theirs));
    for (const [side, list] of [['my', this.offer], ['their', data.theirs]]) {
      const names = list.filter(([id]) => isKey(id)).map(([id]) => id.split(':')[1]);
      $('trade-' + side + '-side').querySelector('.trade-keys').textContent =
        names.length ? (side === 'my' ? 'Devrediyorsun' : 'Devralıyorsun') + ' · ' + names.join(', ') : '';
    }
    $('trade-my-side').classList.toggle('accepted', data.myOk);
    $('trade-their-side').classList.toggle('accepted', data.theirOk);
    $('trade-their-name').textContent = data.name;
    $('trade-my-state').textContent = data.myOk ? 'Kabul ettin' : this.offer.length ? 'Teklifin hazır' : 'Seç veya sürükle';
    $('trade-their-state').textContent = !data.open ? 'Bekleniyor…' : data.theirOk ? 'Kabul etti' : data.theirs.length ? 'Teklifini koydu' : 'Eşya seçiyor…';

    this.markInventory();

    const looking = performance.now() < this.waitUntil;
    // Yoldaki teklif değişikliği sunucuya varmadan kabul edilmesin
    const synced = JSON.stringify(data.mine) === JSON.stringify(this.offer);
    $('trade-accept').disabled = Boolean(this.draft) || !data.open || data.busy || looking || !synced || !(data.mine.length || data.theirs.length);
    $('trade-accept').textContent = data.busy ? 'Tamamlanıyor…' : data.myOk ? 'Onayı geri al' : 'Kabul et';
    $('trade-cancel').disabled = data.busy;
    if (data.note) this._note(data.note, false);
    else if (this.selected) this._note(titleOf(this.selected) + ' · Kendi teklifinde bir göz seç.');
    else if (data.open && !this.offer.length && data.theirs.length) this._note('Karşılığında bir şey vermiyorsun.');
    else if (data.open && this.offer.length && !data.theirs.length) this._note('Dikkat: karşılığında hiçbir şey almıyorsun.', false);
    else this._note(data.open ? '' : `${data.name} sana anahtarla tıklayıp Takas'a basınca başlar.`);
  }
}

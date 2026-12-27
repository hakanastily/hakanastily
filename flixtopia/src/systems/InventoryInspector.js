// Moderatör: başka oyuncunun envanteri (/inv ya da Oyuncular penceresi). Yetkiyi server/server.js denetler.
import { MAX_STACK } from '../core/Constants.js';
import { compareItems, findItemByName, getItem, getItemTypeMeta, isTool } from '../data/ItemDatabase.js';

const $ = (id) => document.getElementById(id);

export class InventoryInspector {
  constructor(game) {
    this.game = game;
    this.modal = $('inspect-modal');
    this.name = '';
    this.data = null;
    this.picked = 0; // seçili eşyanın ID'si

    $('inspect-gem-form').addEventListener('submit', (e) => e.preventDefault());
    for (const [id, sign] of [['inspect-gem-add', 1], ['inspect-gem-take', -1]]) {
      $(id).addEventListener('click', () => {
        const n = Math.floor(Number($('inspect-gem-qty').value));
        if (n > 0) this._edit({ gems: sign * n });
      });
    }
    $('inspect-give').addEventListener('click', () => this._editPicked(this._qty()));
    $('inspect-take').addEventListener('click', () => this._editPicked(-this._qty()));
    $('inspect-take-all').addEventListener('click', () => this._editPicked(-this._count()));
    $('inspect-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('inspect-item');
      const item = findItemByName(input.value);
      if (!(item?.id > 0) || isTool(item.id)) return this.note('Böyle bir eşya yok.', false);
      input.value = '';
      this._edit({ itemId: item.id, delta: this._qty() });
    });
    $('inspect-refresh').addEventListener('click', () => this.refresh());
  }

  get isOpen() { return !this.modal.classList.contains('hidden'); }

  open(name) {
    this.name = name;
    this.data = null;
    this.picked = 0;
    this.note('Yükleniyor…');
    this.render();
    this.game.ui._showModal(this.modal);
    this.refresh();
  }

  refresh() {
    this.game.net.send({ type: 'inv_view', name: this.name });
  }

  note(text, ok = true) {
    const el = $('inspect-note');
    el.textContent = text;
    el.classList.toggle('bad', !ok);
  }

  setData(msg) {
    if (!this.isOpen || msg.name.toLowerCase() !== this.name.toLowerCase()) return;
    if (!this.data && $('inspect-note').textContent === 'Yükleniyor…') this.note('');
    this.name = msg.name;
    this.data = msg;
    this.render();
  }

  _qty() {
    return Math.max(1, Math.min(MAX_STACK, Math.floor(Number($('inspect-qty').value)) || 1));
  }

  _count() {
    return this.data?.items.find((e) => e.itemId === this.picked)?.count || 0;
  }

  _editPicked(delta) {
    if (!this.picked || !delta) return this.note('Önce bir eşya seç.', false);
    this._edit({ itemId: this.picked, delta });
  }

  _edit(change) {
    const { net } = this.game;
    net.send({ type: 'inv_edit', name: this.name, ...change });
    this.refresh(); // sunucu sırayla işler: yanıt düzenlemeden sonraki hâli gösterir
  }

  render() {
    const { data } = this;
    $('inspect-title').textContent = data ? `${this.name} · ${data.online ? 'Çevrimiçi' : 'Çevrimdışı'}` : this.name;
    $('inspect-gems').textContent = `Gem: ${(data?.gems || 0).toLocaleString('tr-TR')}`;
    const grid = $('inspect-items');
    grid.textContent = '';
    const list = (data?.items || []).filter((e) => getItem(e.itemId).id === e.itemId)
      .sort((a, b) => compareItems(getItem(a.itemId), getItem(b.itemId)));
    for (const { itemId, count } of list) {
      const item = getItem(itemId);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `mod-item-cell inspect-cell${itemId === this.picked ? ' selected' : ''}`;
      cell.title = item.name;
      cell.style.setProperty('--cat', getItemTypeMeta(item).color);
      const icon = this.game.atlas.getIconCanvas(itemId);
      if (icon) {
        const c = document.createElement('canvas');
        c.width = icon.width;
        c.height = icon.height;
        c.getContext('2d').drawImage(icon, 0, 0);
        cell.append(c);
      }
      const n = document.createElement('small');
      n.textContent = count;
      cell.append(n);
      cell.addEventListener('click', () => {
        this.picked = itemId;
        this.render();
      });
      grid.append(cell);
    }
    if (data && !list.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-note';
      empty.textContent = 'Envanter boş.';
      grid.append(empty);
    }
    $('inspect-picked').textContent = this.picked ? `${getItem(this.picked).name} (${this._count()})` : 'Eşya seç';
  }
}

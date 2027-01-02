// Oyuncular penceresi: arkadaşlar, bu dünyadakiler ve ses ayarları. Kurallar server/arkadas.js içinde.
import { cleanName, worldLockOf } from './Locks.js';
import { hudIcon } from '../graphics/HudIcons.js';

const POLL_MS = 5000; // pencere açıkken çevrimiçi bilgisi tazelenir
const $ = (id) => document.getElementById(id);

function make(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

export class PlayersWindow {
  constructor(game) {
    this.game = game;
    this.modal = $('online-modal');
    this.tabs = [...$('players-tabs').querySelectorAll('.tab-btn')];
    this.list = $('friend-list');
    this.worldList = $('world-player-list');
    this.nameInput = $('friend-name');
    this.addBtn = $('btn-friend-add');
    this.noteEl = $('friend-note');
    this.data = { friends: [], requests: [], sent: [] };
    this.confirming = ''; // silinmesi ikinci tıklamayı bekleyen arkadaş

    for (const b of this.tabs) b.addEventListener('click', () => this.showTab(b.dataset.playersTab));
    $('friend-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = this.nameInput.value.trim();
      if (!name) return;
      this.nameInput.value = '';
      this.act('friend_add', name);
    });
    setInterval(() => {
      if (!this.modal.classList.contains('hidden')) this.refresh();
    }, POLL_MS);
  }

  open() {
    this.confirming = '';
    this.showTab('friends');
    this.refresh();
    this.game.updateOnlineUI();
    this.game.ui._showModal(this.modal);
  }

  showTab(name) {
    this.note('');
    for (const b of this.tabs) b.classList.toggle('active', b.dataset.playersTab === name);
    for (const p of this.modal.querySelectorAll('[data-players-pane]')) {
      p.classList.toggle('hidden', p.dataset.playersPane !== name);
    }
  }

  refresh() {
    this.game.net.send({ type: 'friends' });
  }

  act(type, name) {
    this.confirming = '';
    this.game.net.send({ type, name });
  }

  note(text, ok = true) {
    this.noteEl.textContent = text;
    this.noteEl.classList.toggle('bad', !ok);
  }

  setData(msg) {
    this.data = { friends: msg.friends || [], requests: msg.requests || [], sent: msg.sent || [] };
    this.render();
  }

  render() {
    const online = this.game.net.connected;
    document.body.classList.toggle('friend-request', this.data.requests.length > 0);
    this.nameInput.disabled = this.addBtn.disabled = !online;
    this._renderFriends(online);
    this._renderWorld();
  }

  _row(name, sub, live, buttons = []) {
    const row = make('div', 'player-row');
    const text = make('div', 'player-text');
    text.append(make('b', '', name), make('small', '', sub));
    row.append(make('i', live ? 'dot on' : 'dot'), text);
    row.classList.toggle('manage', buttons.length > 3);
    for (const [label, cls, onClick] of buttons) {
      const b = make('button', `gt-btn gt-btn-sm ${cls}`, label);
      b.addEventListener('click', onClick);
      row.append(b);
    }
    return row;
  }

  _renderFriends(online) {
    this.list.textContent = '';
    if (!online) {
      this._empty(this.game.online ? 'Bağlanılıyor…' : 'Arkadaşlar yalnız online oyunda çalışır.');
      return;
    }
    const { friends, requests, sent } = this.data;
    for (const name of requests) {
      this.list.append(this._row(name, 'Arkadaş olmak istiyor', false, [
        ['Kabul et', 'gt-btn-green', () => this.act('friend_accept', name)],
        ['Reddet', '', () => this.act('friend_remove', name)],
      ]));
    }
    const sorted = [...friends].sort((a, b) => b.online - a.online || a.name.localeCompare(b.name, 'tr'));
    for (const f of sorted) {
      const here = f.world && f.world === this.game.world?.name;
      const sub = !f.online ? 'Çevrimdışı' : here ? 'Bu dünyada' : f.world || 'Dünya seçiyor';
      const sure = this.confirming === f.name;
      const buttons = [[sure ? 'Emin misin?' : 'Sil', sure ? 'gt-btn-danger' : '', () => {
        if (sure) return this.act('friend_remove', f.name);
        this.confirming = f.name;
        this.render();
      }]];
      if (f.online) buttons.unshift(['Mesaj', 'gt-btn-cyan', () => this._message(f.name)]);
      if (f.world && !here) buttons.unshift(['Yanına git', 'gt-btn-green', () => this._visit(f.world)]);
      this.list.append(this._row(f.name, sub, f.online, buttons));
    }
    for (const name of sent) {
      this.list.append(this._row(name, 'İstek yollandı, yanıt bekliyor', false, [['Geri çek', '', () => this.act('friend_remove', name)]]));
    }
    if (!this.list.childElementCount) {
      this._empty('Henüz arkadaşın yok.');
    }
  }

  _empty(text) {
    const box = make('div', 'friends-empty');
    box.append(hudIcon('pair'), text);
    this.list.append(box);
  }

  _renderWorld() {
    const { net, player } = this.game;
    this.worldList.textContent = '';
    $('world-player-count').textContent = net.remotePlayers.size + 1;
    if (player) this.worldList.append(this._row(player.displayName, 'Sen', true));
    const has = (list, name) => list.some((n) => (n.name || n).toLowerCase() === name.toLowerCase());
    for (const rp of net.remotePlayers.values()) {
      const name = cleanName(rp.displayName);
      const friend = has(this.data.friends, name);
      const waiting = has(this.data.sent, name);
      const sub = [friend && 'Arkadaşın', waiting && 'İstek yollandı', rp.voiceActive && 'Sesli sohbette'].filter(Boolean).join(' · ') || 'Bu dünyada';
      const buttons = friend || waiting ? [] : [['Arkadaş ekle', 'gt-btn-green', () => this.act('friend_add', name)]];
      this.worldList.append(this._row(rp.displayName, sub, true, [...buttons, ...this.adminButtons(name, rp.id)]));
    }
  }

  /** Dünya sahibi ve moderatör: çek, at, banla; moderatör ayrıca envanter. Yetkiyi sunucu denetler. */
  adminButtons(name, id, panel = this) {
    const { game } = this;
    const owner = game.world && worldLockOf(game.world.locks)?.owner === game.auth.currentUser?.username;
    if (!game.online || !(game.isMod || owner)) return [];
    const send = (type) => {
      panel.confirming = '';
      game.net.send({ type, name, id });
      panel.render();
    };
    // Atma ve banlama ikinci tıklamayı bekler
    const sure = (type, label) => {
      const key = `${type}:${id}`;
      const armed = panel.confirming === key;
      return [armed ? 'Emin misin?' : label, armed ? 'gt-btn-danger' : '', () => {
        if (armed) return send(type);
        panel.confirming = key;
        panel.render();
      }];
    };
    const buttons = [['Çek', '', () => send('pull')], sure('kick', 'At'), sure('ban', 'Banla')];
    if (game.isMod && panel === this) {
      buttons.push(['Envanter', 'gt-btn-cyan', () => {
        game.ui.closeModal(panel.modal);
        game.inspector.open(name);
      }]);
    }
    return buttons;
  }

  /** Sohbeti arkadaşın adı yazılı açar; gerisi /msg komutudur. */
  _message(name) {
    this.game.ui.closeModal(this.modal);
    this.game.openChatInput(`/msg "${name}" `);
  }

  _visit(world) {
    this.game.ui.closeModal(this.modal);
    this.game.enterWorld(world, true);
  }
}

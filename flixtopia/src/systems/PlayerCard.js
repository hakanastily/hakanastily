// Oyuncu kartı: anahtar eldeyken başka bir oyuncuya tıklayınca açılır. Seviye ve tarihleri sunucu verir (server.js sendPlayerCard).
import { cleanName, worldLockOf } from './Locks.js';
import { nameCss, worldNameColor } from './NameLook.js';
import { playTimeText } from './ProfileWindow.js';

const $ = (id) => document.getElementById(id);

export class PlayerCard {
  constructor(game) {
    this.game = game;
    this.modal = $('player-modal');
    this.id = 0;
    this.data = null;
    // Kabul edilirse takas penceresi bu kartı kapatır, edilmezse nedeni burada yazar
    $('pcard-trade').addEventListener('click', () => this.game.trade.ask(this.id));
    $('pcard-friend').addEventListener('click', () => {
      const asked = this._friendState() === 'asked';
      this.game.players.act(asked ? 'friend_accept' : 'friend_add', this.name);
    });
  }

  get isOpen() { return !this.modal.classList.contains('hidden'); }

  /** Karttaki karakteri main.js _renderDolls çizer. */
  get peer() { return this.game.net.remotePlayers.get(this.id) || null; }

  get name() { return cleanName(this.peer?.displayName); }

  /** Dünyada bu noktada duran oyuncunun kartını açar: gövdesi, ismi ya da yanındaki anahtar. */
  openAt(x, y) {
    let best = null;
    let near = Infinity;
    for (const rp of this.game.net.remotePlayers.values()) {
      if (rp.dying) continue;
      const cx = rp.x + rp.w / 2;
      const body = Math.abs(x - cx) <= 16 && y >= rp.y + rp.h - 52 && y <= rp.y + rp.h + 2;
      const icon = rp.wrenchAt && Math.hypot(x - rp.wrenchAt.x, y - rp.wrenchAt.y) <= 10;
      const d = Math.abs(x - cx);
      if ((body || icon) && d < near) [best, near] = [rp, d];
    }
    if (!best) return false;
    this.open(best.id);
    return true;
  }

  open(id) {
    this.id = id;
    this.confirming = '';
    this.data = null;
    this.note('');
    this.game.net.send({ type: 'player_card', id });
    this.game.net.send({ type: 'friends' });
    this.render(true);
    this.game.ui._showModal(this.modal);
  }

  close() { if (this.isOpen) this.game.ui.closeModal(this.modal); }

  left(id) { if (this.isOpen && id === this.id) this.close(); }

  note(text, ok = true) {
    $('pcard-note').textContent = text;
    $('pcard-note').classList.toggle('bad', !ok);
  }

  setData(msg) {
    if (msg.id !== this.id) return;
    this.data = msg;
    this.render();
  }

  _friendState() {
    const { friends, requests, sent } = this.game.players.data;
    const has = (list) => list.some((n) => (n.name || n).toLowerCase() === this.name.toLowerCase());
    return has(friends) ? 'friend' : has(requests) ? 'asked' : has(sent) ? 'sent' : '';
  }

  render(opening = false) {
    const { peer, data, game } = this;
    if (!peer || (!opening && !this.isOpen)) return;
    const lock = worldLockOf(game.world.locks);
    const color = worldNameColor(lock, peer.displayName);
    $('pcard-name').textContent = this.name;
    $('pcard-name').style.cssText = nameCss(peer.look) || `color:${color}`;
    $('pcard-level').textContent = data ? `Seviye ${data.level}` : 'Seviye …';
    $('pcard-role').textContent = peer.isModerator ? 'Moderatör' : lock?.owner === this.name ? 'Dünya sahibi' : color !== '#ffffff' ? 'Bu dünyada izinli' : '';
    $('pcard-since').textContent = data?.createdAt ? new Date(data.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : '…';
    $('pcard-time').textContent = data ? playTimeText(data.playSec) : '…';
    $('pcard-trade-text').textContent = game.trade.invites.has(this.id) ? 'Takası kabul et' : 'Takas';
    const actions = game.players.adminButtons(this.name, this.id, this);
    $('pcard-admin').replaceChildren(...actions.map(([label, style, run]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gt-btn ' + style;
      button.textContent = label;
      button.addEventListener('click', run);
      return button;
    }));
    const state = this._friendState();
    $('pcard-friend-text').textContent = { friend: 'Arkadaşın', asked: 'İsteği kabul et', sent: 'İstek yollandı' }[state] || 'Arkadaş ekle';
    $('pcard-friend').disabled = state === 'friend' || state === 'sent';
  }
}

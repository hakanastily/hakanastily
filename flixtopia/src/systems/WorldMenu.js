// Tam ekran dünya seçme ekranı: ad yazma kutusu ve dünya kartları. Oyuncu buradayken hiçbir dünyada değildir.
import { getItem } from '../data/ItemDatabase.js';
import { StorageManager } from '../world/StorageManager.js';
import { ProgressionSystem } from './ProgressionSystem.js';
import { PRESET_WORLDS } from './Locks.js';

const $ = (id) => document.getElementById(id);
const REFRESH_SEC = 5;

function make(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

// [gökyüzü üst, gökyüzü alt, uzak tepe, örtü, toprak]
const SCENES = [
  ['#4f9fd8', '#8fd0f2', '#5f9f8a', '#69ad42', '#7d4a2b'],
  ['#d9764a', '#f4b76a', '#8f5560', '#8f9a3e', '#6b3d2c'],
  ['#1d2748', '#3a4a7c', '#2b3860', '#3f7650', '#43303a'],
  ['#8fb4cc', '#cfe3ee', '#8aa3b6', '#eef6fa', '#7a5540'],
  ['#5fb6c9', '#f1dfa6', '#cfa765', '#e6c777', '#b98a4a'],
];

/** Kartın üstündeki küçük manzara. Dünyanın gerçek görüntüsü değildir, adından üretilir. */
function sceneCanvas(name) {
  const c = make('canvas', 'ws-scene');
  c.width = 48;
  c.height = 20;
  const ctx = c.getContext('2d');
  let h = 2166136261;
  for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const [top, low, hill, turf, dirt] = SCENES[h % SCENES.length];
  const phase = (h >>> 8) % 60;
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, 48, 20);
  ctx.fillStyle = low;
  ctx.fillRect(0, 7, 48, 13);
  for (let x = 0; x < 48; x += 2) {
    ctx.fillStyle = hill;
    ctx.fillRect(x, 10 - Math.round(Math.sin((x + phase) / 7) * 2), 2, 10);
  }
  for (let x = 0; x < 48; x += 4) {
    const y = 14 - Math.round(Math.sin((x + phase * 3) / 11) * 1.5);
    ctx.fillStyle = dirt;
    ctx.fillRect(x, y, 4, 20 - y);
    ctx.fillStyle = turf;
    ctx.fillRect(x, y, 4, 2);
  }
  return c;
}

export class WorldMenu {
  constructor(game) {
    this.game = game;
    this.mine = []; // sunucunun yolladığı kilitli dünyalarım: [{ name, itemId }]
    this._timer = 0;
    this._drawn = '';
    this.input = $('ws-input');
    this.input.addEventListener('input', () => {
      this.input.value = this.input.value.toUpperCase().replace(/[^A-Z0-9_]/g, '');
    });
    $('ws-form').addEventListener('submit', (e) => {
      e.preventDefault();
      game.enterWorld(this.input.value || 'START', true);
    });
    $('ws-logout').addEventListener('click', () => game.logoutAccount());
  }

  open() {
    this.input.value = '';
    this.note('');
    this._timer = 0;
    this._drawn = '';
    this.render();
    $('world-select-screen').classList.remove('hidden');
    setTimeout(() => this.input.focus(), 40);
  }

  note(text) {
    $('ws-note').textContent = text;
    $('ws-note').classList.toggle('hidden', !text);
  }

  setMine(worlds) {
    this.mine = worlds;
    if (this.game.inWorldMenu) this.render();
  }

  /** Ekran açıkken oyuncu sayıları tazelenir. */
  update(dt) {
    this._timer += dt;
    if (!this.game.online || this._timer < REFRESH_SEC) return;
    this._timer = 0;
    this.game.net.askWorlds();
  }

  /** Her dünya yalnız uyduğu ilk bölümde görünür. */
  _sections() {
    const { online, net, visited, auth } = this.game;
    const saved = online ? [] : StorageManager.getVisitedWorlds();
    const mine = online ? this.mine : saved.filter((w) => w.owner === auth.currentUser?.username).map((w) => ({ name: w.name, itemId: w.lockItemId }));
    const locks = new Map(mine.map((w) => [w.name, w.itemId]));
    const seen = new Set();
    const pick = (title, list) => ({
      title,
      worlds: list.filter((w) => !seen.has(w.name) && seen.add(w.name)).map((w) => ({ name: w.name, count: w.count || 0, lock: locks.get(w.name) || 0 })),
    });
    return [
      pick('Şu an oyuncu olanlar', online ? net.worlds : []),
      pick('Dünyalarım', mine),
      pick('Son girdiklerin', (online ? visited.map((name) => ({ name })) : saved).filter((w) => !PRESET_WORLDS.has(w.name))),
      pick('Hazır dünyalar', Array.from(PRESET_WORLDS, (name) => ({ name }))),
    ].filter((s) => s.worlds.length);
  }

  render() {
    const { game } = this;
    $('ws-player').textContent = game.player.displayName;
    $('ws-gems').textContent = game.gems.toLocaleString('tr-TR');
    $('ws-online').textContent = game.online && game.net.onlineTotal ? `${game.net.onlineTotal} oyuncu çevrimiçi` : '';
    const sections = this._sections();
    const key = JSON.stringify(sections);
    if (key === this._drawn) return; // aynı liste yeniden çizilmez, odak ve kaydırma yerinde kalır
    this._drawn = key;
    $('ws-lists').replaceChildren(...sections.map(({ title, worlds }) => {
      const box = make('section');
      const cards = make('div', 'ws-cards');
      cards.append(...worlds.map((w) => this._card(w)));
      box.append(make('h3', '', title), cards);
      return box;
    }));
  }

  _card({ name, count, lock }) {
    const card = make('button', 'ws-card');
    card.type = 'button';
    const best = this.game.progression.parkourBestMs[name];
    const meta = count ? `${count} oyuncu içeride`
      : best ? `En iyi: ${ProgressionSystem.formatMs(best)}`
        : lock ? getItem(lock).name.replace(/ \(.*/, '') : '';
    const text = make('span', 'ws-card-text');
    text.append(make('b', '', name));
    if (meta) text.append(make('small', count ? 'live' : '', meta));
    card.append(sceneCanvas(name), text);
    if (lock) card.append(this.game.ui._makeIconClone(lock));
    card.addEventListener('click', () => this.game.enterWorld(name, true));
    return card;
  }
}

// Profil: karakter, hesap bilgileri, giyilenlerin efektleri ve oyuncunun kilitli dünyaları. İsmin yanındaki anahtardan açılır.
import { EQUIP_SLOTS, SKIN_TONES } from '../core/Constants.js';
import { getItem } from '../data/ItemDatabase.js';
import { StorageManager } from '../world/StorageManager.js';
import { worldLockOf } from './Locks.js';

export const SLOT_LABELS = {
  hat: 'Şapka', hair: 'Saç', face: 'Yüz', shirt: 'Gömlek', pants: 'Pantolon', shoes: 'Ayakkabı',
  hand: 'El', wings: 'Kanat', ring: 'Yüzük', relic: 'Relic', pet: 'Pet',
};
const $ = (id) => document.getElementById(id);
const num = (n) => n.toLocaleString('tr-TR');
/** Ten tonunun açıklığı: kutular koyudan açığa dizilir. */
const brightness = (tone) => tone.base.slice(1).match(/../g).reduce((sum, c) => sum + parseInt(c, 16), 0);
const pct = (n) => `%${Math.round(n * 100)}`;

/** Eşya ya da geçici güç alanı → ekrandaki açıklaması. Yeni bir özellik eklenirse buraya da yazılır. */
const EFFECTS = {
  punchPower: (v) => v > 1 && `Blokları ${v} kat hızlı kırar`,
  digEffect: () => 'Kazma efekti: sert blokları daha az vuruşta kırar',
  punchPowerBonus: (v) => `Kırma gücü +${v}`,
  doubleJump: () => 'Havada ikinci kez zıplatır',
  slowFall: () => 'Yavaş düşürür',
  jumpBonus: (v) => `${pct(v)} yüksek zıplatır`,
  speedBonus: (v) => `${pct(v)} hızlı yürütür`,
  extraRange: (v) => `Menzil +${v} kare`,
  gemBonus: (v) => `${pct(v)} fazla Gem`,
  xpBonus: (v) => `${pct(v)} fazla XP`,
  doubleHarvestChance: (v) => `${pct(v)} çift hasat şansı`,
  waterSpeedMult: (v) => v > 1 && `Suda ${v} kat hızlı`,
  lavaImmune: () => 'Lavdan korur',
  hazardResist: () => 'Tehlikeli bloklardan korur',
  nightVisionGlow: () => 'Karanlıkta çevreni aydınlatır',
};
export const effectsOf = (def) => Object.entries(EFFECTS).map(([key, text]) => def[key] && text(def[key])).filter(Boolean);

export function playTimeText(sec) {
  const min = Math.floor(sec / 60);
  if (min < 1) return "1 dk'dan az";
  return min < 60 ? `${min} dk` : `${num(Math.floor(min / 60))} sa ${min % 60} dk`;
}

function make(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

export class ProfileWindow {
  constructor(game, ui) {
    this.game = game;
    this.ui = ui;
    this.worlds = null;
  }

  open() {
    const { game } = this;
    this.worlds = game.online ? null : this._localWorlds();
    if (game.online) game.net.send({ type: 'my_worlds' });
    this.render();
    this.ui._showModal(this.ui.profileModal);
  }

  /** Sunucunun yolladığı liste: [{ name, itemId }] */
  setWorlds(worlds) {
    this.worlds = worlds;
    this._renderWorlds();
  }

  /** Test modunda dünyalar bu tarayıcıda durur. */
  _localWorlds() {
    const { world, auth } = this.game;
    const me = auth.currentUser?.username;
    const here = world && worldLockOf(world.locks);
    const list = StorageManager.getVisitedWorlds().filter((w) => w.owner === me && w.name !== world?.name)
      .map((w) => ({ name: w.name, itemId: w.lockItemId }));
    if (here?.owner === me) list.push({ name: world.name, itemId: here.itemId });
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }

  render() {
    const { progression: prog, player, auth } = this.game;
    this.ui.hideTooltip();
    const nextXp = prog.getXpForNextLevel();
    $('profile-name').textContent = player.displayName;
    $('profile-level').textContent = `Seviye ${prog.level}`;
    $('profile-xp').textContent = `${num(prog.xp)} / ${num(nextXp)} XP`;
    $('profile-xp-fill').style.setProperty('--xp', `${prog.level >= prog.maxLevel ? 100 : Math.min(100, (prog.xp / nextXp) * 100)}%`);

    const created = auth.currentUser?.createdAt;
    $('profile-facts').replaceChildren(...[
      ['Hesap açılışı', created ? new Date(created).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Bilinmiyor'],
      ['Oynama süresi', playTimeText(prog.stats.playSec)],
      ['Growtoken', num(prog.growtokens)],
      ['Kırılan blok', num(prog.stats.blocksBroken)],
      ['Hasat', num(prog.stats.treesHarvested)],
      ['Kazma efekti', player.hasDigEffect() ? 'Var' : 'Yok'],
    ].map(([label, value]) => {
      const box = make('div');
      box.append(make('small', '', label), make('b', '', value));
      return box;
    }));

    $('profile-skins').replaceChildren(...[...SKIN_TONES].sort((a, b) => brightness(a) - brightness(b)).map((tone) => {
      const on = prog.skinTone === tone.id;
      const b = make('button', `skin-swatch${on ? ' active' : ''}`);
      b.style.setProperty('--skin', tone.base);
      b.title = tone.name;
      b.setAttribute('aria-label', `Ten rengi: ${tone.name}`);
      b.setAttribute('aria-pressed', String(on));
      b.addEventListener('click', () => {
        prog.skinTone = tone.id;
        player.skinTone = tone.id;
        this.game.audio.playPlace();
        this.game.saveAll();
        this.render();
      });
      return b;
    }));

    this._renderEffects();
    this._renderWorlds();
  }

  _row(icon, name, sub) {
    const row = make('div', 'profile-row');
    const text = make('div', 'player-text');
    text.append(make('b', '', name), make('small', '', sub));
    if (icon) row.append(icon);
    row.append(text);
    return row;
  }

  _renderEffects() {
    const { inventory, buffs } = this.game;
    const rows = EQUIP_SLOTS.map((slot) => inventory.equipped[slot]).filter(Boolean).map((id) => {
      const item = getItem(id);
      return this._row(this.ui._makeIconClone(id), item.name.replace(/ \(.*/, ''), effectsOf(item).join(' · ') || 'Yalnız görünüş');
    });
    for (const b of buffs?.active.values() || []) {
      rows.push(this._row(null, b.name, [...effectsOf(b), `${playTimeText(b.remainingSec)} kaldı`].join(' · ')));
    }
    if (!rows.length) rows.push(make('div', 'empty-note', 'Üzerinde efekt veren eşya yok.'));
    $('profile-effects').replaceChildren(...rows);
  }

  _renderWorlds() {
    const { game, worlds } = this;
    $('profile-world-count').textContent = worlds ? String(worlds.length) : '';
    const rows = (worlds || []).map(({ name, itemId }) => {
      const row = this._row(this.ui._makeIconClone(itemId), name, getItem(itemId).name.replace(/ \(.*/, ''));
      if (name === game.world?.name) row.append(make('span', 'profile-here', 'Buradasın'));
      else {
        const go = make('button', 'gt-btn gt-btn-sm gt-btn-cyan', 'Git');
        go.addEventListener('click', () => {
          this.ui.closeModal(this.ui.profileModal);
          game.enterWorld(name, true);
        });
        row.append(go);
      }
      return row;
    });
    if (!rows.length) rows.push(make('div', 'empty-note', worlds ? 'World Lock ya da üstü bir kilit koyduğun dünyalar burada görünür.' : 'Yükleniyor…'));
    $('profile-worlds').replaceChildren(...rows);
  }
}

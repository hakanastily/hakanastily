// Kilit ayarları: solda kilit, sahibi ve izinli oyuncular, sağda seçenekler. Kilide anahtarla tıklayınca açılır.
// Wrench penceresinin içine çizilir; kapanması ve dünya değişince kapanması oradan gelir.
import { WEATHER_NAMES } from '../core/Constants.js';
import { worldKeyIcon, drawLockStage, LOCK_FPS, LOCK_STAGE } from '../graphics/LockArt.js';
import { hudIcon } from '../graphics/HudIcons.js';
import { WELCOME_MAX, cleanAccess, cleanLockExtras, cleanName, mayBuild, perksOf } from './Locks.js';

function make(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...children);
  return e;
}

function button(cls, label, onClick, icon) {
  const b = make('button', `gt-btn ${cls}`, ...(icon ? [hudIcon(icon)] : []), label);
  b.addEventListener('click', onClick);
  return b;
}

const heading = (icon, ...text) => make('h4', '', hudIcon(icon), make('span', '', ...text));

export class LockWindow {
  constructor(game, ui) {
    this.game = game;
    this.ui = ui;
    this.timer = 0;
  }

  open(idx, item) {
    const lock = this.game.world.locks.get(idx);
    if (!lock) return;
    this.idx = idx;
    this.item = item;
    this.lock = lock;
    this.nameDraft = '';
    this.welcomeDraft = lock.welcome || '';
    this.error = '';
    this.render();
    this.ui._showModal(this.ui.wrenchModal);
    clearInterval(this.timer);
    this.timer = setInterval(() => this._draw(), 1000 / LOCK_FPS);
  }

  render() {
    const { game, ui, item, lock } = this;
    const mine = game.ownsLock(lock);
    const top = ui.wrenchBody.querySelector('.lock-body')?.scrollTop || 0;
    ui.wrenchTitle.replaceChildren(make('span', 'win-title', ui._makeIconClone(item.id), `${item.name.replace(/ \(.*/, '').toUpperCase()} AYARLARI`));

    this.canvas = make('canvas', 'lock-art');
    this.canvas.width = this.canvas.height = LOCK_STAGE;
    const side = make('div', 'lock-side',
      this.canvas,
      make('div', 'lock-owner', hudIcon('crown'), 'Sahibi:', make('b', '', lock.owner)),
      make('small', 'lock-area', lock.wholeWorld ? 'Bütün dünyayı korur' : `${lock.area.length} / ${item.lockSize} kareyi korur`),
    );
    const body = make('div', `lock-body${mine ? '' : ' guest'}`, side);
    if (mine) {
      side.append(...this._access());
      body.append(this._options());
    } else {
      const open = mayBuild(lock, game.auth.currentUser.username);
      side.append(make('div', `lock-state${open ? ' ok' : ''}`,
        lock.isPublic ? 'Herkes burada blok koyup kırabilir' : open ? 'Burada iznin var' : 'Burada iznin yok'));
    }
    ui.wrenchBody.replaceChildren(body);
    body.scrollTop = top;
    this._draw();
  }

  _draw() {
    if (!this.canvas.isConnected || this.ui.wrenchModal.classList.contains('hidden')) {
      clearInterval(this.timer);
      return;
    }
    const { itemId, isPublic } = this.lock;
    drawLockStage(this.canvas.getContext('2d'), this.game.atlas.lockArt.get(itemId), itemId, performance.now() / 1000, isPublic);
  }

  /** Her değişiklik hemen uygulanır, pencere güncel hâliyle yeniden çizilir. */
  _apply(change) {
    const { game, lock, idx } = this;
    if (game.world.locks.get(idx) !== lock) return;
    change();
    this.error = '';
    game.audio.playLock();
    game.saveAll();
    this.render();
  }

  _applyArea() {
    const { game, lock, idx, item } = this;
    lock.applied = (lock.applied || 0) + 1;
    lock.area = game.world.computeLockArea(idx, item, lock.ignoreAir);
    game.world.highlightLock(idx);
  }

  _add(name) {
    const { lock } = this;
    const { access: max } = perksOf(lock.itemId);
    const old = lock.access || [];
    const next = cleanAccess([...old, name], lock.owner, max);
    if (next.length > old.length) {
      this.nameDraft = '';
      this._apply(() => { lock.access = next; });
    } else {
      this.error = old.length >= max ? 'İzin listesi dolu.' : 'Eklenemedi: ad geçersiz ya da zaten izinli.';
      this.render();
    }
    this.ui.wrenchBody.querySelector('.lock-name').focus();
  }

  _access() {
    const { game, lock } = this;
    const access = lock.access || [];
    const known = new Set([lock.owner, ...access].map((n) => n.toLowerCase()));
    const nearby = Array.from(game.net?.remotePlayers.values() || [], (rp) => cleanName(rp.displayName))
      .filter((n) => !known.has(n.toLowerCase()));

    const list = make('div', 'lock-list', ...access.map((n) => make('div', 'lock-person', make('span', '', n),
      button('gt-btn-danger', 'Çıkar', () => this._apply(() => { lock.access = access.filter((o) => o !== n); })))));
    if (!access.length) list.append(make('div', 'lock-empty', 'Henüz kimse eklenmedi.'));

    const input = make('input', 'gt-input lock-name');
    Object.assign(input, { type: 'text', maxLength: 16, placeholder: 'Oyuncu adı yaz', autocomplete: 'off', value: this.nameDraft });
    input.addEventListener('input', () => { this.nameDraft = input.value; });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') this._add(input.value); });

    const out = [
      heading('friends', 'İzinli oyuncular ', make('small', '', `${access.length} / ${perksOf(lock.itemId).access}`)),
      list,
    ];
    if (nearby.length) {
      out.push(make('div', 'lock-nearby', make('small', '', 'Bu dünyada:'),
        ...nearby.map((n) => button('gt-btn-cyan', `+ ${n}`, () => this._add(n)))));
    }
    out.push(make('div', 'lock-line', input, button('gt-btn-green', 'İzin Ver', () => this._add(input.value), 'key')));
    if (this.error) out.push(make('div', 'lock-error', this.error));
    return out;
  }

  _toggle(label, sub, checked, onChange) {
    const input = make('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.addEventListener('change', () => this._apply(() => onChange(input.checked)));
    return make('label', 'lock-toggle',
      make('span', 'ios-switch', input, make('span', 'slider')),
      make('span', '', make('b', '', label), make('small', '', sub)));
  }

  _options() {
    const { lock } = this;
    const perks = perksOf(lock.itemId);
    const extra = (change) => Object.assign(lock, cleanLockExtras({ ...lock, ...change }, lock.itemId));
    const main = make('div', 'lock-main', heading('menu', 'Seçenekler'),
      this._toggle('Herkes blok koyup kırabilsin', lock.isPublic ? 'Herkes için açık' : 'Yalnız sen ve izinliler', Boolean(lock.isPublic), (on) => { lock.isPublic = on; }));

    if (lock.wholeWorld && this.game.online && lock.owner === this.game.auth.currentUser.username) {
      const taken = this.game.worldKeys?.some(id => id.split(':')[1] === this.game.world.name);
      const take = button('gt-btn-gold', taken ? 'Anahtar çantanda' : 'Anahtarı al', () => {
        this.game.net.send({ type: 'world_key_take', idx: this.idx });
        this.ui.closeModal(this.ui.wrenchModal);
      });
      take.prepend(worldKeyIcon(lock.itemId));
      take.disabled = taken;
      main.append(make('div', 'lock-field', take, make('small', '', 'Çıkınca anahtar gider. Takas edersen dünya ve kilit alıcıya geçer.')));
    }
    if (!lock.wholeWorld) {
      main.append(this._toggle('Boş kareleri atla', lock.ignoreAir ? 'Alan yalnız dolu karelere yayılır' : 'Alan boş kareleri de sayar', Boolean(lock.ignoreAir), (on) => {
        lock.ignoreAir = on;
        this._applyArea();
      }));
    }
    if (perks.privacy) {
      main.append(this._toggle('Yalnız izinliler girebilsin', lock.isPrivate ? 'Dünya başkalarına kapalı' : 'Dünyaya herkes girebilir', Boolean(lock.isPrivate), (on) => extra({ isPrivate: on })));
    }
    if (perks.sky) {
      const select = make('select', 'gt-select', new Option('Değiştirme', ''), ...Object.entries(WEATHER_NAMES).map(([id, name]) => new Option(name, id)));
      select.value = lock.sky || '';
      select.addEventListener('change', () => this._apply(() => extra({ sky: select.value })));
      main.append(make('label', 'lock-field', 'Dünyanın havası', select));
    }
    if (perks.welcome) {
      const input = make('input', 'gt-input');
      Object.assign(input, { type: 'text', maxLength: WELCOME_MAX, placeholder: 'Mesaj yaz', autocomplete: 'off', value: this.welcomeDraft });
      const save = () => this._apply(() => {
        extra({ welcome: input.value });
        this.welcomeDraft = lock.welcome;
      });
      input.addEventListener('input', () => { this.welcomeDraft = input.value; });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
      main.append(make('div', 'lock-field', 'Karşılama mesajı', make('div', 'lock-line', input, button('gt-btn-gold', 'Kaydet', save))));
    }
    if (perks.labels.length) {
      main.append(make('div', 'lock-field', 'Kilidin özellikleri', make('div', 'lock-perks', ...perks.labels.map((l) => make('span', '', l)))));
    }
    if (!lock.wholeWorld) {
      main.append(make('div', 'lock-foot', button('gt-btn-gold', 'Alanı Yeniden Uygula', () => this._apply(() => this._applyArea()), 'refresh')));
    }
    return main;
  }
}

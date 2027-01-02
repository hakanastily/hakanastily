// Kapı ayarları: kapının adı ve gideceği yer. Kapıya anahtarla tıklayınca wrench penceresinin içinde açılır.
import { DOOR_NAME_MAX, DOOR_ID_MAX, WORLD_NAME_MAX, cleanDoor, cleanDoorName, cleanDoorId, cleanTargetWorld, doorError, doorTargetText, findDoor, freeDoorId, isLinked } from './Doors.js';

function make(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...children);
  return e;
}

export class DoorWindow {
  constructor(game, ui) {
    this.game = game;
    this.ui = ui;
  }

  open(idx, item) {
    const { game, ui } = this;
    const { world } = game;
    const door = cleanDoor(world.doors.get(idx));
    this.idx = idx;
    this.world = world;

    const field = (label, hint, value, max, clean) => {
      const input = make('input', 'gt-input');
      Object.assign(input, { type: 'text', maxLength: max, placeholder: hint, autocomplete: 'off', spellcheck: false, value });
      input.addEventListener('input', () => {
        const at = input.selectionStart;
        const next = clean(input.value);
        if (next !== input.value) {
          const gone = input.value.length - next.length;
          input.value = next;
          input.setSelectionRange(at - gone, at - gone);
        }
        this._sync();
      });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') this._save(); });
      return [input, make('label', 'lock-field', label, input)];
    };
    const [name, nameField] = field('Kapı adı', 'Örn. Pazar Girişi', door.name, DOOR_NAME_MAX, cleanDoorName);
    const [id, idField] = field('Kapı ID', 'Örn. A', door.id || freeDoorId(world.doors), DOOR_ID_MAX, cleanDoorId);
    const [toWorld, worldField] = field('Gideceği dünya', 'Boş bırak: bu dünya', door.targetWorld, WORLD_NAME_MAX, cleanTargetWorld);
    const [toDoor, doorField] = field('Hedef ID', 'Örn. B', door.targetId, DOOR_ID_MAX, cleanDoorId);
    this.inputs = { name, id, toWorld, toDoor };

    // Bu dünyadaki öteki kapılar tek tıkla seçilir
    const others = Array.from(world.doors).filter(([i, d]) => i !== idx && d.id).map(([, d]) => cleanDoor(d)).sort((a, b) => a.id.localeCompare(b.id));
    this.chips = others.map(other => {
      const label = other.name && other.name !== other.id ? other.name + ' · ' + other.id : other.id;
      const chip = make('button', 'gt-btn', label);
      chip.dataset.doorId = other.id;
      chip.type = 'button';
      chip.addEventListener('click', () => {
        toWorld.value = '';
        toDoor.value = other.id;
        this._sync();
      });
      return chip;
    });

    this.note = make('div', 'door-note');
    const save = make('button', 'gt-btn gt-btn-gold', 'Kaydet');
    save.addEventListener('click', () => this._save());
    ui.wrenchTitle.replaceChildren(make('span', 'win-title', ui._makeIconClone(item.id), 'KAPI'));
    ui.wrenchBody.replaceChildren(make('div', 'door-body',
      nameField, make('div', 'door-ids', idField, doorField), worldField,
      ...(this.chips.length ? [make('div', 'lock-field', 'Bu dünyadaki kapılar', make('div', 'door-chips', ...this.chips))] : []),
      this.note, make('div', 'lock-foot', save)));
    this._sync();
    ui._showModal(ui.wrenchModal);
  }

  _read() {
    const { name, id, toWorld, toDoor } = this.inputs;
    const door = cleanDoor({ name: name.value, id: id.value, targetWorld: toWorld.value, targetId: toDoor.value });
    if (door.targetWorld === this.world.name && door.targetId) door.targetWorld = '';
    return door;
  }

  /** Alttaki satır, kaydedince kapının nereye gideceğini yazar. */
  _sync(error = '') {
    const door = this._read();
    const pending = !door.targetWorld && door.targetId && findDoor(this.world.doors, door.targetId, this.idx) < 0;
    const hint = pending ? door.targetId + ' henüz yok. Bu ID ile bir kapı oluşturunca bağlanır.' : '';
    this.note.textContent = error || hint || (isLinked(door) ? `Gittiği yer: ${doorTargetText(door, this.world.name)}` : 'Henüz bir yere bağlı değil');
    this.note.classList.toggle('bad', Boolean(error));
    for (const chip of this.chips) {
      const picked = !door.targetWorld && chip.dataset.doorId === door.targetId;
      chip.classList.toggle('gt-btn-cyan', !picked);
      chip.classList.toggle('gt-btn-green', picked);
      chip.setAttribute('aria-pressed', String(picked));
    }
  }

  _save() {
    const { game, ui, idx, world } = this;
    if (game.world !== world) return;
    const door = this._read();
    const error = doorError(world.doors, idx, door, world.name);
    if (error) return this._sync(error);
    world.doors.set(idx, door);
    // Yalnız bu kapının çıkışı değişir. Karşı kapı kendi hedefini korur.
    game.audio.playPlace();
    game.saveAll();
    ui.closeModal(ui.wrenchModal);
  }
}

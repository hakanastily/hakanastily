// Kapı ayarları: kapının adı ve gideceği yer. Kapıya anahtarla tıklayınca wrench penceresinin içinde açılır.
import { DOOR_NAME_MAX, WORLD_NAME_MAX, cleanDoor, cleanDoorName, cleanTargetWorld, doorTargetText, findDoor, freeDoorName, isLinked } from './Doors.js';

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
    const [id, idField] = field('Bu kapının adı', 'KAPI1', door.id || freeDoorName(world.doors), DOOR_NAME_MAX, cleanDoorName);
    const [toWorld, worldField] = field('Gideceği dünya', 'Boş bırak: bu dünya', door.targetWorld, WORLD_NAME_MAX, cleanTargetWorld);
    const [toDoor, doorField] = field('Gideceği kapı', 'Boş bırak: dünyanın girişi', door.targetId, DOOR_NAME_MAX, cleanDoorName);
    this.inputs = { id, toWorld, toDoor };

    // Bu dünyadaki öteki kapılar tek tıkla seçilir
    const others = Array.from(world.doors).filter(([i, d]) => i !== idx && d.id).map(([, d]) => d.id).sort();
    this.chips = others.map((name) => {
      const chip = make('button', 'gt-btn gt-btn-sm', name);
      chip.type = 'button';
      chip.addEventListener('click', () => {
        toWorld.value = '';
        toDoor.value = name;
        this._sync();
      });
      return chip;
    });

    this.note = make('div', 'door-note');
    const save = make('button', 'gt-btn gt-btn-green', 'Kaydet');
    save.addEventListener('click', () => this._save());
    ui.wrenchTitle.replaceChildren(make('span', 'win-title', ui._makeIconClone(item.id), 'KAPI'));
    ui.wrenchBody.replaceChildren(make('div', 'door-body',
      idField, worldField, doorField,
      ...(this.chips.length ? [make('div', 'lock-field', 'Bu dünyadaki kapılar', make('div', 'door-chips', ...this.chips))] : []),
      this.note, save));
    this._sync();
    ui._showModal(ui.wrenchModal);
  }

  _read() {
    const { id, toWorld, toDoor } = this.inputs;
    const door = cleanDoor({ id: id.value, targetWorld: toWorld.value, targetId: toDoor.value });
    if (door.targetWorld === this.world.name && door.targetId) door.targetWorld = '';
    return door;
  }

  _error(door) {
    if (door.id && findDoor(this.world.doors, door.id, this.idx) >= 0) return 'Bu dünyada aynı adda başka bir kapı var.';
    if (!door.targetWorld && door.targetId && door.targetId === door.id) return 'Kapı kendisine bağlanamaz.';
    if (!door.targetWorld && door.targetId && findDoor(this.world.doors, door.targetId, this.idx) < 0) return `Bu dünyada ${door.targetId} adında kapı yok.`;
    return '';
  }

  /** Alttaki satır, kaydedince kapının nereye gideceğini yazar. */
  _sync(error = '') {
    const door = this._read();
    this.note.textContent = error || (isLinked(door) ? `Gittiği yer: ${doorTargetText(door, this.world.name)}` : 'Henüz bir yere bağlı değil');
    this.note.classList.toggle('bad', Boolean(error));
    for (const chip of this.chips) chip.classList.toggle('picked', !door.targetWorld && chip.textContent === door.targetId);
  }

  _save() {
    const { game, ui, idx, world } = this;
    if (game.world !== world) return;
    const door = this._read();
    const error = this._error(door);
    if (error) return this._sync(error);
    world.doors.set(idx, door);
    // Karşı kapı boştaysa geri dönüş de kurulur
    const back = door.targetWorld ? -1 : findDoor(world.doors, door.targetId, idx);
    if (back >= 0 && door.id && !isLinked(world.doors.get(back)) && game.canEdit(back % world.width, Math.floor(back / world.width), null, true)) {
      world.doors.set(back, { ...cleanDoor(world.doors.get(back)), targetId: door.id });
      game.chat.addSystem(`${door.targetId} kapısı da buraya bağlandı.`, 'success');
    }
    game.audio.playPlace();
    game.saveAll();
    ui.closeModal(ui.wrenchModal);
  }
}

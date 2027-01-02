// Geçit ayarı: tek anahtarla herkese açık ya da kilitli. Geçide anahtarla tıklayınca wrench penceresinin içinde açılır.
function make(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...children);
  return e;
}

export class GateWindow {
  constructor(game, ui) {
    this.game = game;
    this.ui = ui;
  }

  open(idx, item) {
    const { game, ui } = this;
    const { world } = game;
    const input = make('input');
    input.type = 'checkbox';
    input.checked = !world.lockedGates.has(idx);
    input.addEventListener('change', () => {
      if (game.world !== world) return;
      if (world.lockedGates.has(idx) === input.checked) world.toggleGate(idx);
      game.audio.playLock();
      game.saveAll();
    });
    ui.wrenchTitle.replaceChildren(make('span', 'win-title', ui._makeIconClone(item.id), item.name.toLocaleUpperCase('tr')));
    ui.wrenchBody.replaceChildren(make('div', 'door-body',
      make('label', 'lock-toggle', make('span', 'ios-switch', input, make('span', 'slider')), make('span', '', make('b', '', 'Herkes geçebilsin')))));
    ui._showModal(ui.wrenchModal);
  }
}

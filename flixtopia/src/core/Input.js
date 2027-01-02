const MOVE_KEYS = new Set(['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();

    this.mouse = {
      screenX: 0,
      screenY: 0,
      clientX: 0,
      clientY: 0,
      leftDown: false,
      rightDown: false,
      leftJustPressed: false,
      rightJustPressed: false,
      inside: false,
    };

    this.textInputActive = false;
    this.modalBlocked = false;
    this.walkBehind = false;
    this.talkBehind = false;

    this.onZoomWheel = null;
    this.onZoomReset = null;
    this.onNumberSlot = null;
    this.onToggleInventory = null;
    this.onToolKey = null;
    this.onEnterKey = null;
    this.onEscapeKey = null;
    this.onModMenuKey = null;

    this._bindEvents();
  }

  _isEditableFocused() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  isInputLocked() {
    return this.textInputActive || this.modalBlocked || this._isEditableFocused();
  }

  /** Takas ve oyuncu kartı açıkken fare kilitlidir ama yürünür (walkBehind). */
  isMoveLocked() {
    return this.textInputActive || (this.modalBlocked && !this.walkBehind) || this._isEditableFocused();
  }

  /** Oyun içi pencereler açıkken de sohbet açılır ve konuşulur (talkBehind); yazı yazarken tuşlar metne gider. */
  isTalkLocked() {
    return this.textInputActive || (this.modalBlocked && !this.talkBehind) || this._isEditableFocused();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      const editing = this.textInputActive || this._isEditableFocused();

      if (code === 'Escape') {
        if (this.onEscapeKey) this.onEscapeKey(e);
        return;
      }

      if (code === 'F2' && !editing) {
        e.preventDefault();
        if (this.onModMenuKey) this.onModMenuKey();
        return;
      }

      if (code === 'Enter' && !this.isTalkLocked()) {
        e.preventDefault();
        if (!e.repeat && this.onEnterKey) this.onEnterKey();
        return;
      }

      if (code === 'Tab' && !editing && !this.modalBlocked) {
        e.preventDefault();
        if (!e.repeat && this.onToolKey) this.onToolKey();
        return;
      }

      if (code === 'KeyI' && !editing && !this.modalBlocked) {
        e.preventDefault();
        if (this.onToggleInventory) this.onToggleInventory();
        return;
      }

      if (this.isMoveLocked()) return;
      if (this.modalBlocked) {
        if (!MOVE_KEYS.has(code)) return;
        document.activeElement?.blur?.(); // boşluk zıplatsın, son basılan düğmeye yeniden basmasın
      }

      if (code === 'Digit0' || code === 'Numpad0') {
        e.preventDefault();
        if (this.onZoomReset) this.onZoomReset();
        return;
      }

      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }

      if (!this.keys.has(code)) this.justPressed.add(code);
      this.keys.add(code);

      if (code.startsWith('Digit') && this.onNumberSlot) {
        const digit = parseInt(code.replace('Digit', ''), 10);
        if (digit >= 1 && digit <= 9) this.onNumberSlot(digit - 1);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.clearAll();
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.screenX = e.clientX - rect.left;
      this.mouse.screenY = e.clientY - rect.top;
      this.mouse.clientX = e.clientX;
      this.mouse.clientY = e.clientY;
      this.mouse.inside = true;
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.mouse.inside = false;
      this.mouse.leftDown = false;
      this.mouse.rightDown = false;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.modalBlocked && !this.textInputActive && this._isEditableFocused()) {
        document.activeElement.blur();
      }
      if (this.isInputLocked()) return;
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.screenX = e.clientX - rect.left;
      this.mouse.screenY = e.clientY - rect.top;
      this.mouse.clientX = e.clientX;
      this.mouse.clientY = e.clientY;

      // Orta tık (Middle Click) -> Akıcı 1.0x Zoom Sıfırlama
      if (e.button === 1) {
        e.preventDefault();
        if (this.onZoomReset) this.onZoomReset();
        return;
      }
      if (e.button === 0) {
        this.mouse.leftDown = true;
        this.mouse.leftJustPressed = true;
      }
      if (e.button === 2) {
        this.mouse.rightDown = true;
        this.mouse.rightJustPressed = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.leftDown = false;
      if (e.button === 2) this.mouse.rightDown = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    // Yazı yazarken de yakınlaştırılır. Açık pencerelerin üstündeki tekerleği main.js _bindWindowZoom iletir.
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (e.target !== this.canvas) return;
        if (this.modalBlocked) return;
        e.preventDefault();
        if (this.onZoomWheel) {
          this.onZoomWheel(e.deltaY);
        }
      },
      { passive: false }
    );
  }

  clearAll() {
    this.keys.clear();
    this.justPressed.clear();
    this.releaseMouse();
  }

  releaseMouse() {
    this.mouse.leftDown = false;
    this.mouse.rightDown = false;
    this.mouse.leftJustPressed = false;
    this.mouse.rightJustPressed = false;
  }

  isLeft() {
    if (this.isMoveLocked()) return false;
    return this.keys.has('KeyA') || this.keys.has('ArrowLeft');
  }

  isRight() {
    if (this.isMoveLocked()) return false;
    return this.keys.has('KeyD') || this.keys.has('ArrowRight');
  }

  isUp() {
    if (this.isMoveLocked()) return false;
    return this.keys.has('KeyW') || this.keys.has('ArrowUp');
  }

  isDown() {
    if (this.isMoveLocked()) return false;
    return this.keys.has('KeyS') || this.keys.has('ArrowDown');
  }

  isJumpHeld() {
    if (this.isMoveLocked()) return false;
    return this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.keys.has('Space');
  }

  wasJumpPressed() {
    if (this.isMoveLocked()) return false;
    return (
      this.justPressed.has('KeyW') ||
      this.justPressed.has('ArrowUp') ||
      this.justPressed.has('Space')
    );
  }

  endFixedTick() {
    this.justPressed.clear();
    this.mouse.leftJustPressed = false;
    this.mouse.rightJustPressed = false;
  }
}

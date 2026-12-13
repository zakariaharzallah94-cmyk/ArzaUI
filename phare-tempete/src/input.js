// Commandes PC (clavier par position physique : ZQSD sur AZERTY = WASD sur QWERTY, souris verrouillée ou
// glisser pour regarder) et mobile (joystick à gauche, glisser à droite pour regarder, boutons).
export class Input {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;
    this.keys = new Set();
    this.lookDX = 0;
    this.lookDY = 0;
    this.joy = { x: 0, y: 0 };
    this.actionHeld = false;
    this.actionEdge = false;
    this.flashEdge = false;
    this.pauseEdge = false;
    this.runToggle = false;
    this.enabled = false;
    this.locked = false;
    this.lockFailed = false;
    this.dragging = false;
    this.touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches;
    this.mouseSens = 0.0021;
    this.touchSens = 0.0052;

    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (!this.enabled) return;
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { this.actionHeld = true; this.actionEdge = true; e.preventDefault(); }
      if (e.code === 'KeyF') this.flashEdge = true;
      if (e.code === 'Escape' || e.code === 'KeyP') this.pauseEdge = true;
      if (e.code.startsWith('Arrow')) e.preventDefault();
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') this.actionHeld = false;
    });
    addEventListener('blur', () => { this.keys.clear(); this.actionHeld = false; });

    // souris
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === canvas;
      if (was && !this.locked && this.enabled) this.pauseEdge = true; // Échap a libéré la souris
    });
    document.addEventListener('pointerlockerror', () => { this.lockFailed = true; });
    canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled || this.touch) return;
      if (!this.locked && !this.lockFailed) this.requestLock();
      if (this.locked && e.button === 0) { this.actionHeld = true; this.actionEdge = true; }
      if (!this.locked) this.dragging = true;
    });
    addEventListener('mouseup', () => { this.dragging = false; if (this.locked) this.actionHeld = false; });
    addEventListener('mousemove', (e) => {
      if (!this.enabled || this.touch) return;
      if (this.locked || this.dragging) {
        const k = this.locked ? 1 : 1.6;
        this.lookDX += Math.max(-200, Math.min(200, e.movementX)) * this.mouseSens * k;
        this.lookDY += Math.max(-200, Math.min(200, e.movementY)) * this.mouseSens * k;
      }
    });

    // tactile
    this.joyId = null;
    this.lookId = null;
    const area = ui.touchArea;
    area.addEventListener('touchstart', (e) => {
      if (!this.enabled) return;
      for (const t of e.changedTouches) {
        if (t.clientX < innerWidth * 0.45 && this.joyId === null) {
          this.joyId = t.identifier;
          this.joyO = [t.clientX, t.clientY];
          ui.showJoy(t.clientX, t.clientY, 0, 0);
        } else if (this.lookId === null) {
          this.lookId = t.identifier;
          this.lookP = [t.clientX, t.clientY];
        }
      }
      e.preventDefault();
    }, { passive: false });
    area.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.joyId) {
          let dx = t.clientX - this.joyO[0], dy = t.clientY - this.joyO[1];
          const R = 56, l = Math.hypot(dx, dy);
          if (l > R) { dx *= R / l; dy *= R / l; }
          this.joy.x = dx / R;
          this.joy.y = -dy / R;
          ui.showJoy(this.joyO[0], this.joyO[1], dx, dy);
        } else if (t.identifier === this.lookId) {
          this.lookDX += (t.clientX - this.lookP[0]) * this.touchSens;
          this.lookDY += (t.clientY - this.lookP[1]) * this.touchSens;
          this.lookP = [t.clientX, t.clientY];
        }
      }
      e.preventDefault();
    }, { passive: false });
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.joyId) { this.joyId = null; this.joy.x = this.joy.y = 0; ui.hideJoy(); }
        if (t.identifier === this.lookId) this.lookId = null;
      }
    };
    area.addEventListener('touchend', end);
    area.addEventListener('touchcancel', end);
    const hold = (el, down, up) => {
      el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); down(); }, { passive: false });
      el.addEventListener('touchend', (e) => { e.preventDefault(); up && up(); }, { passive: false });
      el.addEventListener('touchcancel', () => up && up());
      el.addEventListener('mousedown', (e) => { if (this.touch) { e.preventDefault(); down(); } });
    };
    hold(ui.btnAction, () => { this.actionHeld = true; this.actionEdge = true; }, () => { this.actionHeld = false; });
    hold(ui.btnRun, () => { this.runToggle = !this.runToggle; ui.setRun(this.runToggle); });
    hold(ui.btnLamp, () => { this.flashEdge = true; });
    hold(ui.btnPause, () => { this.pauseEdge = true; });
  }

  requestLock() {
    if (this.touch) return;
    try {
      const p = this.canvas.requestPointerLock?.();
      if (p && p.catch) p.catch(() => { this.lockFailed = true; });
    } catch { this.lockFailed = true; }
  }

  releaseLock() {
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch { /* rien */ }
  }

  get move() {
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    if (this.joy.x || this.joy.y) { x = this.joy.x; y = this.joy.y; }
    return { x, y };
  }

  get run() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.runToggle || Math.hypot(this.joy.x, this.joy.y) > 0.97;
  }

  consumeLook() {
    const d = [this.lookDX, this.lookDY];
    this.lookDX = this.lookDY = 0;
    return d;
  }

  consumeEdges() {
    const e = { action: this.actionEdge, flash: this.flashEdge, pause: this.pauseEdge };
    this.actionEdge = this.flashEdge = this.pauseEdge = false;
    return e;
  }
}

// Commandes : clavier (ZQSD, WASD, flèches), souris capturée ou glissée, tactile (joystick flottant à gauche, regard à droite).
const borne = (x, a, b) => Math.min(b, Math.max(a, x));
const AVANT = ['KeyW', 'KeyZ', 'ArrowUp'], ARRIERE = ['KeyS', 'ArrowDown'], GAUCHE = ['KeyA', 'KeyQ'], DROITE = ['KeyD'];
const LETTRES = { z: 'KeyZ', w: 'KeyW', q: 'KeyQ', a: 'KeyA', s: 'KeyS', d: 'KeyD', e: 'KeyE', p: 'KeyP', c: 'KeyC', ' ': 'Space' };

export class Entrees {
  constructor(zone, ctx) {
    Object.assign(this, { zone, ctx, actif: false, touches: new Set(), dx: 0, dy: 0, joy: { x: 0, y: 0 }, coups: {}, courir: false, captive: false, echecs: 0, dejaCaptive: false, glisse: false, tactile: ctx.mobile, sens: 1 });
    this.sx = this.sy = 0; this.joyId = this.oeilId = null; this.joyO = [0, 0];
    this.clavier(); this.souris(); this.doigts();
  }
  coup(n) { this.coups[n] = true; }
  prendre(n) { const v = !!this.coups[n]; this.coups[n] = false; return v; }
  vider() { this.touches.clear(); this.coups = {}; this.dx = this.dy = this.sx = this.sy = 0; this.joy.x = this.joy.y = 0; this.courir = false; this.glisse = false; if (this.joyId !== null) { this.joyId = null; this.ctx.emettre('joystick', { actif: false }); } this.oeilId = null; }

  clavier() {
    addEventListener('keydown', (e) => {
      const c = e.code || LETTRES[(e.key || '').toLowerCase()] || e.key;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (this.actif && (c === 'Space' || c.startsWith?.('Arrow'))) e.preventDefault();
      if (e.repeat) return;
      this.touches.add(c);
      if (c === 'KeyE' || c === 'Enter' || c === 'NumpadEnter') this.coup('action');
      if (c === 'Space') this.coup('saut');
      if (c === 'Escape' || c === 'KeyP') this.ctx.emettre('touchePause', { echap: c === 'Escape' });
      if (c === 'KeyC') this.ctx.emettre('toucheCarte');
    });
    addEventListener('keyup', (e) => this.touches.delete(e.code || LETTRES[(e.key || '').toLowerCase()] || e.key));
    addEventListener('blur', () => this.touches.clear());
  }
  tient(l) { return l.some((k) => this.touches.has(k)); }

  souris() {
    const z = this.zone;
    document.addEventListener('pointerlockchange', () => {
      const avant = this.captive; this.captive = document.pointerLockElement === z;
      if (this.captive) { this.dejaCaptive = true; this.echecs = 0; }
      this.ctx.emettre('capture', { captive: this.captive });
      if (avant && !this.captive && this.actif && !this.lache) this.ctx.emettre('touchePause', { souris: true });
      this.lache = false;
    });
    document.addEventListener('pointerlockerror', () => { this.echecs++; });
    z.addEventListener('mousedown', (e) => { if (!this.actif || this.tactile) return; if (!this.captive) { this.capturer(); this.glisse = true; } else if (e.button === 0) this.coup('action'); e.preventDefault(); });
    addEventListener('mouseup', () => { this.glisse = false; });
    addEventListener('mousemove', (e) => {
      if (!this.actif || this.tactile || !(this.captive || this.glisse)) return;
      const k = .0021 * this.sens * (this.captive ? 1 : 1.7);
      this.dx += borne(e.movementX, -220, 220) * k; this.dy += borne(e.movementY, -220, 220) * k;
    });
    z.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // la capture peut être refusée (iframe, juste après Échap) : on garde alors le regard en glissant
  capturer() {
    if (this.tactile || this.captive || (this.echecs > 2 && !this.dejaCaptive)) return;
    try { const p = this.zone.requestPointerLock?.(); p?.catch?.(() => { this.echecs++; }); } catch { this.echecs++; }
  }
  liberer() { if (document.pointerLockElement) { this.lache = true; try { document.exitPointerLock(); } catch {} } }

  doigts() {
    const z = this.zone, R = 58, opt = { passive: false };
    addEventListener('touchstart', () => { if (!this.tactile) { this.tactile = true; this.ctx.emettre('tactile', true); } }, { passive: true, capture: true });
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && this.tactile && !this.ctx.mobile) { this.tactile = false; this.ctx.emettre('tactile', false); } }, true);
    z.addEventListener('touchstart', (e) => {
      e.preventDefault(); if (!this.actif) return;
      for (const t of e.changedTouches) {
        if (t.clientX < innerWidth * .46 && this.joyId === null) {
          this.joyId = t.identifier; const m = R + 14; // jamais collé au bord : le pouce garde toute sa course
          this.joyO = [borne(t.clientX, m, innerWidth), borne(t.clientY, m, innerHeight - m)]; this.bouge(t, R);
        } else if (this.oeilId === null) { this.oeilId = t.identifier; this.oeil = [t.clientX, t.clientY]; }
      }
    }, opt);
    z.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === this.joyId) this.bouge(t, R);
        else if (t.identifier === this.oeilId) { const k = .0050 * this.sens * this.ctx.camera.fov / 68; this.sx += (t.clientX - this.oeil[0]) * k; this.sy += (t.clientY - this.oeil[1]) * k; this.oeil = [t.clientX, t.clientY]; }
      }
    }, opt);
    const fin = (e) => { for (const t of e.changedTouches) {
      if (t.identifier === this.joyId) { this.joyId = null; this.joy.x = this.joy.y = 0; this.ctx.emettre('joystick', { actif: false }); }
      if (t.identifier === this.oeilId) this.oeilId = null;
    } };
    addEventListener('touchend', fin); addEventListener('touchcancel', fin);
    // ni zoom, ni défilement, ni menu
    for (const n of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault(), opt);
    document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || !e.target.closest?.('.defile')) e.preventDefault(); }, opt);
  }
  bouge(t, R) {
    let x = t.clientX - this.joyO[0], y = t.clientY - this.joyO[1]; const l = Math.hypot(x, y);
    if (l > R * 1.5) { const s = l - R * 1.5; this.joyO[0] += x / l * s; this.joyO[1] += y / l * s; } // la base suit le pouce s'il part loin
    if (l > R) { x *= R / l; y *= R / l; }
    const m = borne(Math.hypot(x, y) / R, 0, 1), u = m < .12 ? 0 : (m - .12) / .88; this.joy.x = m ? x / R / m * u : 0; this.joy.y = m ? -y / R / m * u : 0;
    this.ctx.emettre('joystick', { actif: true, x: this.joyO[0], y: this.joyO[1], dx: x, dy: y });
  }

  get marche() {
    if (this.joyId !== null) return { x: this.joy.x, y: this.joy.y };
    let x = (this.tient(DROITE) ? 1 : 0) - (this.tient(GAUCHE) ? 1 : 0), y = (this.tient(AVANT) ? 1 : 0) - (this.tient(ARRIERE) ? 1 : 0);
    const l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y };
  }
  get course() { return this.touches.has('ShiftLeft') || this.touches.has('ShiftRight') || this.courir; }
  regard(dt) {
    // les flèches gauche / droite tournent la tête : le jeu se joue aussi sans souris
    const f = (this.touches.has('ArrowRight') ? 1 : 0) - (this.touches.has('ArrowLeft') ? 1 : 0); this.vf = (this.vf || 0) + (f * 2.1 - (this.vf || 0)) * Math.min(1, dt * 9);
    const k = 1 - Math.exp(-dt * 38), ux = this.sx * k, uy = this.sy * k; this.sx -= ux; this.sy -= uy; // doigt : léger lissage
    const r = [this.dx + ux + this.vf * dt, this.dy + uy]; this.dx = this.dy = 0; return r;
  }
}

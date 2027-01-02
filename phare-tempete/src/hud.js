// Interface par-dessus la 3D : objectif, distance du chalutier, invite d'action, repère de l'objectif,
// messages radio, jauge du lanceur, fondus et écrans.
const $ = (id) => document.getElementById(id);

export class Hud {
  constructor() {
    this.el = {
      hud: $('hud'), obj: $('obj'), objText: $('objText'), objStep: $('objStep'), boatCard: $('boatCard'), boatDist: $('boatDist'),
      boatBar: $('boatBar'), timer: $('timer'), marker: $('marker'), markerDist: $('markerDist'), ring: $('ring'), ringArc: $('ringArc'),
      prompt: $('prompt'), promptText: $('promptText'), toast: $('toast'), gauge: $('gauge'), gaugeZone: $('gaugeZone'),
      gaugeNeedle: $('gaugeNeedle'), gaugePips: $('gaugePips'), radio: $('radio'), radioText: $('radioText'), radioFrom: $('radioFrom'),
      fade: $('fade'), fadeTxt: $('fadeTxt'), vignette: $('vignetteRed'), joy: $('joy'), joyKnob: $('joyKnob'), touch: $('touch'),
      btnAction: $('btnAction'), btnRun: $('btnRun'), btnLamp: $('btnLamp'), btnPause: $('btnPause'),
    };
    this.touchArea = this.el.touch;
    this.btnAction = this.el.btnAction;
    this.btnRun = this.el.btnRun;
    this.btnLamp = this.el.btnLamp;
    this.btnPause = this.el.btnPause;
    this.radioQ = [];
    this.radioT = 0;
    this.toastT = 0;
    this.last = {};
  }

  set(key, el, prop, val) {
    if (this.last[key] === val) return;
    this.last[key] = val;
    if (prop === 'text') el.textContent = val;
    else if (prop === 'hidden') el.hidden = val;
    else el.style[prop] = val;
  }

  show(on) { this.el.hud.hidden = !on; }

  // scènes de fin : on ne garde que la distance du chalutier et la radio
  cinema(on) {
    if (this.last.cinema === on) return;
    this.last.cinema = on;
    this.el.obj.hidden = on;
    document.getElementById('cross').hidden = on;
    if (on) { this.prompt(null); this.marker(0, 0, 0, false, false); }
  }

  setTouch(on) {
    document.body.classList.toggle('touch', on);
    this.el.touch.hidden = !on;
  }

  showJoy(x, y, dx, dy) {
    this.el.joy.hidden = false;
    this.el.joy.style.left = x + 'px';
    this.el.joy.style.top = y + 'px';
    this.el.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  hideJoy() { this.el.joy.hidden = true; }

  setRun(on) { this.el.btnRun.classList.toggle('on', on); }

  objective(text, step, total) {
    if (this.last.obj === text) return;
    this.last.obj = text;
    this.el.objText.textContent = text;
    this.el.objStep.textContent = step ? `${step}/${total}` : '';
    this.el.obj.classList.add('flash');
    clearTimeout(this.objTO);
    this.objTO = setTimeout(() => this.el.obj.classList.remove('flash'), 1400);
  }

  boat(distM, timeLeft) {
    const km = (distM / 1000).toFixed(2).replace('.', ',');
    const t = Math.max(0, Math.ceil(timeLeft));
    const s = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    if (this.last.km !== km) { this.last.km = km; this.el.boatDist.firstChild.nodeValue = km; }
    this.set('timer', this.el.timer, 'text', s);
    this.set('bar', this.el.boatBar, 'transform', `scaleX(${Math.max(0, distM / 2400).toFixed(3)})`);
    const danger = distM < 600;
    if (this.last.danger !== danger) { this.last.danger = danger; this.el.boatCard.classList.toggle('danger', danger); }
  }

  prompt(text, hold, progress, touch) {
    this.set('pH', this.el.prompt, 'hidden', !text);
    if (text) this.set('pT', this.el.promptText, 'text', (hold && !touch ? 'Maintenir · ' : '') + text);
    this.set('ringH', this.el.ring, 'hidden', !(progress > 0));
    if (progress > 0) this.el.ringArc.style.strokeDashoffset = String(125.7 * (1 - progress));
    const ready = !!text;
    if (this.last.ready !== ready) { this.last.ready = ready; this.el.btnAction.classList.toggle('ready', ready); }
  }

  marker(sx, sy, dist, edge, visible) {
    this.set('mH', this.el.marker, 'hidden', !visible);
    if (!visible) return;
    this.el.marker.style.left = sx + 'px';
    this.el.marker.style.top = sy + 'px';
    this.set('mD', this.el.markerDist, 'text', dist > 2.5 ? `${Math.round(dist)} m` : '');
    if (this.last.edge !== edge) { this.last.edge = edge; this.el.marker.classList.toggle('edge', edge); }
  }

  toast(text, warn = false, secs = 2.6) {
    this.el.toast.textContent = text;
    this.el.toast.classList.toggle('warn', warn);
    this.el.toast.hidden = false;
    this.toastT = secs;
  }

  radio(text, from = 'Radio · Marie-Jeanne', secs) {
    this.radioQ.push({ text, from, secs: secs ?? Math.max(3.5, text.length * 0.06) });
  }

  gauge(show, needle = 0, zone = [0.4, 0.6], hits = 0) {
    this.set('gH', this.el.gauge, 'hidden', !show);
    if (!show) return;
    this.el.gaugeNeedle.style.left = (needle * 100).toFixed(2) + '%';
    this.el.gaugeZone.style.left = zone[0] * 100 + '%';
    this.el.gaugeZone.style.width = (zone[1] - zone[0]) * 100 + '%';
    [...this.el.gaugePips.children].forEach((p, i) => p.classList.toggle('on', i < hits));
  }

  fade(a, text = '') {
    this.set('fade', this.el.fade, 'opacity', String(a));
    this.set('fadeT', this.el.fadeTxt, 'text', text);
  }

  danger(a) { this.set('vig', this.el.vignette, 'opacity', a.toFixed(2)); }

  clearRadio() {
    this.radioQ = [];
    this.radioT = 0;
    this.el.radio.hidden = true;
  }

  update(dt) {
    if (this.toastT > 0) {
      this.toastT -= dt;
      if (this.toastT <= 0) this.el.toast.hidden = true;
    }
    if (this.radioT > 0) {
      this.radioT -= dt;
      if (this.radioT <= 0) this.el.radio.hidden = true;
    }
    if (this.radioT <= 0 && this.radioQ.length) {
      const m = this.radioQ.shift();
      this.el.radioText.textContent = m.text;
      this.el.radioFrom.textContent = m.from;
      this.el.radio.hidden = false;
      this.radioT = m.secs;
      this.onRadio?.(m);
    }
  }
}

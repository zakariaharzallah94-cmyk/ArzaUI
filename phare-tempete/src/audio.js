// Tout le son est fabriqué en direct (WebAudio, aucun fichier) : pluie, vent en rafales, ressac, tonnerre retardé
// par la distance, pas selon le sol, groupe électrogène spatialisé, corne de brume du chalutier, radio, interface.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class Sound {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.muted = false;
  }

  // à appeler pendant un clic (exigence des navigateurs)
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch { return; }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.25;
    this.master.connect(comp).connect(c.destination);
    // bus « dehors » (étouffé à l'intérieur) et bus direct
    this.outFilter = c.createBiquadFilter();
    this.outFilter.type = 'lowpass';
    this.outFilter.frequency.value = 18000;
    this.outGain = c.createGain();
    this.outFilter.connect(this.outGain).connect(this.master);
    this.reverb = c.createConvolver();
    this.reverb.buffer = this.impulse(3.2, 2.6);
    this.revGain = c.createGain();
    this.revGain.gain.value = 0.5;
    this.reverb.connect(this.revGain).connect(this.master);
    this.white = this.noiseBuffer('white', 4);
    this.brown = this.noiseBuffer('brown', 6);
    this.pink = this.noiseBuffer('pink', 5);
    this.buildAmbience();
    this.ready = true;
  }

  noiseBuffer(kind, secs) {
    const c = this.ctx, n = Math.floor(c.sampleRate * secs);
    const b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let last = 0, b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'white') d[i] = w;
        else if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else { b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
      }
    }
    return b;
  }

  impulse(secs, decay) {
    const c = this.ctx, n = Math.floor(c.sampleRate * secs);
    const b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
    }
    return b;
  }

  loop(buf, rate = 1) {
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.playbackRate.value = rate;
    s.loopStart = Math.random();
    s.start(0, Math.random() * buf.duration);
    return s;
  }

  filt(type, f, q = 0.7) {
    const b = this.ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  }

  gain(v = 0) {
    const g = this.ctx.createGain();
    g.gain.value = v;
    return g;
  }

  buildAmbience() {
    const c = this.ctx;
    // pluie : souffle aigu + crépitement
    const rain = this.loop(this.white);
    this.rainHP = this.filt('highpass', 900);
    this.rainLP = this.filt('lowpass', 9000);
    this.rainG = this.gain(0.0);
    rain.connect(this.rainHP).connect(this.rainLP).connect(this.rainG).connect(this.outFilter);
    const rain2 = this.loop(this.pink, 0.7);
    this.rain2G = this.gain(0.0);
    rain2.connect(this.filt('bandpass', 2600, 0.6)).connect(this.rain2G).connect(this.outFilter);
    // pluie sur un toit (tôle / verre) : bande plus étroite, plus forte quand on est dessous
    const roof = this.loop(this.white, 0.9);
    this.roofBP = this.filt('bandpass', 3200, 1.4);
    this.roofG = this.gain(0);
    roof.connect(this.roofBP).connect(this.roofG).connect(this.master);
    // vent : bruit brun filtré, rafales lentes
    const wind = this.loop(this.brown);
    this.windBP = this.filt('bandpass', 420, 0.9);
    this.windG = this.gain(0);
    wind.connect(this.windBP).connect(this.windG).connect(this.outFilter);
    const howl = this.loop(this.pink, 0.5);
    this.howlBP = this.filt('bandpass', 700, 9);
    this.howlG = this.gain(0);
    howl.connect(this.howlBP).connect(this.howlG).connect(this.outFilter);
    // mer : grondement + ressac
    const sea = this.loop(this.brown, 0.8);
    this.seaLP = this.filt('lowpass', 500);
    this.seaG = this.gain(0);
    sea.connect(this.seaLP).connect(this.seaG).connect(this.outFilter);
    const surf = this.loop(this.pink, 0.9);
    this.surfLP = this.filt('lowpass', 1800);
    this.surfG = this.gain(0);
    surf.connect(this.surfLP).connect(this.surfG).connect(this.outFilter);
    // nappe de tension (monte quand le bateau approche)
    this.droneG = this.gain(0);
    const dlp = this.filt('lowpass', 400);
    this.droneG.connect(dlp).connect(this.master);
    for (const [f, d] of [[55, 0], [55.4, 0], [82.4, 0.3], [110.6, -0.2]]) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = d * 100;
      const g = this.gain(0.25);
      o.connect(g).connect(this.droneG);
      o.start();
    }
    // groupe électrogène (moteur à 1 cylindre) spatialisé
    this.genPan = c.createPanner();
    this.genPan.panningModel = 'HRTF';
    this.genPan.distanceModel = 'inverse';
    this.genPan.refDistance = 3;
    this.genPan.rolloffFactor = 1.3;
    this.genG = this.gain(0);
    const o1 = c.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = 29;
    const am = c.createGain();
    am.gain.value = 0.5;
    const lfo = c.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = 14.5;
    const lfoG = this.gain(0.5);
    lfo.connect(lfoG).connect(am.gain);
    const engLP = this.filt('lowpass', 520, 2);
    o1.connect(am).connect(engLP).connect(this.genG);
    const engN = this.loop(this.brown, 1.5);
    const engNG = this.gain(0.6);
    engN.connect(this.filt('bandpass', 180, 2)).connect(engNG).connect(am);
    this.genG.connect(this.genPan).connect(this.master);
    o1.start();
    lfo.start();
    this.genOsc = o1;
    this.genLfo = lfo;
    this.wind = { gust: 0.5, target: 0.5, t: 0 };
  }

  // appelée à chaque image
  update(dt, { listener, inside, storm = 1, coast = 40, tension = 0, genOn = false, genPos }) {
    if (!this.ready) return;
    const c = this.ctx, now = c.currentTime;
    const L = c.listener;
    if (L.positionX) {
      L.positionX.setTargetAtTime(listener.position.x, now, 0.02);
      L.positionY.setTargetAtTime(listener.position.y, now, 0.02);
      L.positionZ.setTargetAtTime(listener.position.z, now, 0.02);
      L.forwardX.setTargetAtTime(listener.forward.x, now, 0.02);
      L.forwardY.setTargetAtTime(listener.forward.y, now, 0.02);
      L.forwardZ.setTargetAtTime(listener.forward.z, now, 0.02);
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else {
      L.setPosition(listener.position.x, listener.position.y, listener.position.z);
      L.setOrientation(listener.forward.x, listener.forward.y, listener.forward.z, 0, 1, 0);
    }
    // rafales
    const w = this.wind;
    w.t -= dt;
    if (w.t < 0) { w.target = 0.25 + Math.random() * 0.75; w.t = 1.5 + Math.random() * 4; }
    w.gust += (w.target - w.gust) * (1 - Math.exp(-dt * 0.9));
    const ins = inside === 'shed' || inside === 'boathouse';
    const lan = inside === 'lantern';
    const tc = 0.15;
    this.outFilter.frequency.setTargetAtTime(ins ? 900 : lan ? 2400 : 18000, now, 0.25);
    this.outGain.gain.setTargetAtTime(ins ? 0.55 : lan ? 0.6 : 1, now, 0.25);
    this.rainG.gain.setTargetAtTime(0.11 * storm, now, tc);
    this.rain2G.gain.setTargetAtTime(0.12 * storm, now, tc);
    this.roofG.gain.setTargetAtTime(ins ? 0.12 * storm : lan ? 0.07 * storm : 0, now, 0.3);
    this.roofBP.frequency.setTargetAtTime(lan ? 5200 : 2400, now, 0.3);
    const alt = clamp((listener.position.y - 10) / 20, 0, 1);
    this.windG.gain.setTargetAtTime((0.2 + 0.5 * w.gust + alt * 0.25) * storm, now, tc);
    this.windBP.frequency.setTargetAtTime(260 + w.gust * 520 + alt * 200, now, 0.4);
    this.howlG.gain.setTargetAtTime(Math.max(0, w.gust - 0.55) * 0.18 * storm * (1 + alt), now, 0.4);
    this.howlBP.frequency.setTargetAtTime(520 + w.gust * 600, now, 0.6);
    const near = clamp(1 - coast / 45, 0, 1);
    const swell = 0.5 + 0.5 * Math.sin(now * 0.55) * Math.sin(now * 0.23 + 1);
    this.seaG.gain.setTargetAtTime(0.25 + 0.45 * near, now, 0.3);
    this.surfG.gain.setTargetAtTime((0.04 + 0.3 * near * near) * (0.4 + 0.6 * swell), now, 0.2);
    this.surfLP.frequency.setTargetAtTime(700 + 1800 * swell * near, now, 0.2);
    this.droneG.gain.setTargetAtTime(0.03 * tension * tension, now, 0.8);
    if (genPos) {
      if (this.genPan.positionX) {
        this.genPan.positionX.value = genPos.x;
        this.genPan.positionY.value = genPos.y;
        this.genPan.positionZ.value = genPos.z;
      } else this.genPan.setPosition(genPos.x, genPos.y, genPos.z);
    }
    this.genG.gain.setTargetAtTime(genOn ? 0.5 : 0, now, genOn ? 0.6 : 0.2);
  }

  // bruit bref filtré (pas, clics, toux du moteur)
  burst({ dur = 0.08, f = 1000, q = 1, type = 'bandpass', vol = 0.3, buf, attack = 0.004, when = 0, rate = 1, dest, pan = 0 }) {
    if (!this.ready) return;
    const c = this.ctx, t0 = c.currentTime + when;
    const s = c.createBufferSource();
    s.buffer = buf || this.white;
    s.playbackRate.value = rate;
    const fl = this.filt(type, f, q);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + attack + dur);
    let out = g;
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      out = p;
    }
    s.connect(fl).connect(g);
    out.connect(dest || this.master);
    s.start(t0, Math.random() * 2);
    s.stop(t0 + attack + dur + 0.05);
  }

  tone({ f = 440, dur = 0.2, type = 'sine', vol = 0.2, when = 0, attack = 0.005, slide = 0, dest }) {
    if (!this.ready) return;
    const c = this.ctx, t0 = c.currentTime + when;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + attack + dur);
    o.connect(g).connect(dest || this.master);
    o.start(t0);
    o.stop(t0 + attack + dur + 0.05);
  }

  step(surface, run, side) {
    const v = run ? 1.25 : 1;
    const pan = side ? 0.15 : -0.15;
    switch (surface) {
      case 'gravel':
        for (let i = 0; i < 4; i++) this.burst({ f: 2400 + Math.random() * 2500, q: 1.2, dur: 0.05 + Math.random() * 0.05, vol: 0.09 * v, when: i * 0.018, pan });
        this.burst({ f: 500, q: 0.8, dur: 0.08, vol: 0.12 * v, buf: this.brown, pan });
        break;
      case 'wood':
        this.tone({ f: 105 + Math.random() * 20, dur: 0.12, vol: 0.2 * v, type: 'triangle', slide: 0.7 });
        this.burst({ f: 900, q: 2, dur: 0.06, vol: 0.12 * v, pan });
        break;
      case 'metal':
        this.burst({ f: 1300 + Math.random() * 300, q: 14, dur: 0.22, vol: 0.12 * v, pan });
        this.tone({ f: 85, dur: 0.1, vol: 0.12 * v, type: 'triangle' });
        break;
      case 'pebble':
        for (let i = 0; i < 3; i++) this.burst({ f: 3200 + Math.random() * 2000, q: 3, dur: 0.03, vol: 0.08 * v, when: i * 0.025, pan });
        this.burst({ f: 700, q: 0.7, dur: 0.1, vol: 0.12 * v, buf: this.brown, pan });
        break;
      default: // herbe mouillée
        this.burst({ f: 1500 + Math.random() * 600, q: 0.6, dur: 0.12, vol: 0.07 * v, pan });
        this.burst({ f: 380, q: 1, dur: 0.12, vol: 0.12 * v, buf: this.brown, pan });
        if (Math.random() < 0.4) this.burst({ f: 5000, q: 2, dur: 0.05, vol: 0.03 * v, when: 0.05, pan });
    }
  }

  thunder(delay, amp, dist) {
    if (!this.ready) return;
    const close = clamp(1 - dist / 1400, 0, 1);
    if (close > 0.2) this.burst({ f: 2600, type: 'highpass', q: 0.5, dur: 0.35, vol: 0.5 * close * amp, when: delay, attack: 0.002 });
    const v = clamp(0.25 + 0.75 * close, 0.2, 1) * amp;
    this.burst({ f: 160 + close * 200, type: 'lowpass', q: 0.4, dur: 3.5 + Math.random() * 2.5, vol: 0.85 * v, buf: this.brown, when: delay + 0.05, attack: 0.08 + (1 - close) * 0.5, dest: this.outFilter });
    this.burst({ f: 90, type: 'lowpass', q: 0.4, dur: 5.5, vol: 0.6 * v, buf: this.brown, when: delay + 0.6, attack: 0.6, dest: this.reverb });
    for (let i = 0; i < 3; i++) this.burst({ f: 300, type: 'lowpass', q: 0.5, dur: 0.6 + Math.random(), vol: 0.35 * v, buf: this.brown, when: delay + 0.4 + i * (0.5 + Math.random() * 0.6), attack: 0.05 });
  }

  // corne de brume du chalutier (au loin : grave, réverbérée)
  horn(dist = 800, n = 1) {
    if (!this.ready) return;
    const c = this.ctx;
    const vol = clamp(0.5 - dist / 6000, 0.12, 0.45);
    for (let k = 0; k < n; k++) {
      const t0 = c.currentTime + dist / 343 * 0.15 + k * 2.1;
      const g = c.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.25);
      g.gain.setValueAtTime(vol, t0 + 1.5);
      g.gain.linearRampToValueAtTime(0, t0 + 1.9);
      const lp = this.filt('lowpass', clamp(1600 - dist * 0.6, 380, 1600), 0.8);
      g.connect(lp);
      lp.connect(this.master);
      lp.connect(this.reverb);
      for (const [f, ty] of [[98, 'sawtooth'], [147, 'sawtooth'], [98.6, 'square']]) {
        const o = c.createOscillator();
        o.type = ty;
        o.frequency.value = f;
        const og = this.gain(ty === 'square' ? 0.12 : 0.22);
        o.connect(og).connect(g);
        o.start(t0);
        o.stop(t0 + 2);
      }
    }
  }

  radio(dur = 3) {
    if (!this.ready) return;
    this.tone({ f: 1320, dur: 0.07, vol: 0.06, type: 'square' });
    this.burst({ f: 2200, q: 0.8, dur: 0.25, vol: 0.12, when: 0.08 });
    for (let i = 0; i < Math.floor(dur * 6); i++) this.burst({ f: 1500 + Math.random() * 2500, q: 3, dur: 0.04, vol: 0.025 + Math.random() * 0.03, when: 0.2 + Math.random() * dur });
    this.burst({ f: 2200, q: 0.8, dur: 0.2, vol: 0.1, when: dur + 0.1 });
  }

  pickup() {
    this.burst({ f: 700, q: 2, dur: 0.08, vol: 0.18 });
    this.tone({ f: 880, dur: 0.18, vol: 0.06, type: 'triangle', when: 0.05 });
  }

  objective() {
    this.tone({ f: 659, dur: 0.6, vol: 0.06, type: 'sine' });
    this.tone({ f: 988, dur: 0.9, vol: 0.05, type: 'sine', when: 0.12 });
  }

  click() { this.burst({ f: 3000, q: 4, dur: 0.03, vol: 0.12 }); }

  fuel(dur) {
    // glouglou de l'essence
    for (let i = 0; i < dur * 9; i++) this.tone({ f: 180 + Math.random() * 160, dur: 0.07, vol: 0.05, type: 'sine', slide: 1.6, when: i / 9 + Math.random() * 0.05 });
    this.burst({ f: 900, q: 0.8, dur, vol: 0.05, attack: 0.3 });
  }

  pull(ok, catchIt) {
    // lanceur tiré, puis toux ou démarrage
    this.burst({ f: 1800, q: 1.5, dur: 0.35, vol: 0.2, attack: 0.02, rate: 1.4 });
    if (catchIt) return;
    const n = ok ? 3 : 1;
    for (let i = 0; i < n; i++) this.burst({ f: 140, q: 1.2, dur: 0.09, vol: 0.35, buf: this.brown, when: 0.25 + i * 0.12, type: 'lowpass' });
  }

  engineStart() {
    if (!this.ready) return;
    const c = this.ctx;
    for (let i = 0; i < 10; i++) this.burst({ f: 160, q: 1, dur: 0.08, vol: 0.4, buf: this.brown, when: 0.2 + i * (0.16 - i * 0.008), type: 'lowpass' });
    this.genOsc.frequency.setValueAtTime(14, c.currentTime);
    this.genOsc.frequency.linearRampToValueAtTime(29, c.currentTime + 1.6);
    this.genLfo.frequency.setValueAtTime(5, c.currentTime);
    this.genLfo.frequency.linearRampToValueAtTime(14.5, c.currentTime + 1.6);
  }

  lever() {
    this.burst({ f: 500, q: 3, dur: 0.2, vol: 0.3 });
    this.tone({ f: 70, dur: 0.4, vol: 0.25, type: 'triangle' });
  }

  bulbOn() {
    this.burst({ f: 6000, q: 1, dur: 0.15, vol: 0.12, type: 'highpass' });
    this.tone({ f: 120, dur: 2.5, vol: 0.06, type: 'sawtooth', attack: 0.4 });
  }

  // accord chaud qui monte quand le phare se rallume
  swell() {
    if (!this.ready) return;
    const c = this.ctx;
    const g = this.gain(0);
    const lp = this.filt('lowpass', 1600);
    g.connect(lp).connect(this.master);
    lp.connect(this.reverb);
    const t0 = c.currentTime;
    g.gain.linearRampToValueAtTime(0.16, t0 + 3);
    g.gain.setValueAtTime(0.16, t0 + 7);
    g.gain.linearRampToValueAtTime(0, t0 + 12);
    for (const f of [130.8, 196, 261.6, 329.6, 392, 523.3]) {
      for (const d of [-6, 6]) {
        const o = c.createOscillator();
        o.type = f < 200 ? 'sawtooth' : 'triangle';
        o.frequency.value = f;
        o.detune.value = d;
        const og = this.gain(0.1);
        o.connect(og).connect(g);
        o.start(t0);
        o.stop(t0 + 12.2);
      }
    }
  }

  stairs(secs) {
    for (let i = 0; i < secs * 3.2; i++) {
      this.burst({ f: 1200 + Math.random() * 300, q: 12, dur: 0.18, vol: 0.08, when: i / 3.2 });
      this.tone({ f: 80, dur: 0.08, vol: 0.1, type: 'triangle', when: i / 3.2 });
    }
    for (let i = 0; i < secs / 1.4; i++) this.burst({ f: 900, q: 0.6, dur: 0.5, vol: 0.04, when: 0.4 + i * 1.4, attack: 0.15, buf: this.pink });
  }

  splash() { this.burst({ f: 900, type: 'lowpass', q: 0.4, dur: 1.4, vol: 0.4, buf: this.pink, attack: 0.05, dest: this.outFilter }); }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05);
  }

  suspend() { try { this.ctx?.suspend(); } catch { /* rien */ } }
  resume() { try { this.ctx?.resume(); } catch { /* rien */ } }
}

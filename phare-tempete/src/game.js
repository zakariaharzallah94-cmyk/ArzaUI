// L'histoire : étapes, actions, compte à rebours (le chalutier approche du récif), messages radio,
// scènes de fin (le phare se rallume ou le bateau s'échoue).
import * as THREE from 'three';
import { POS, DOORS, heightAt } from './terrain.js';
import { clamp, smoothstep } from './util.js';

export const TOTAL_TIME = 300;
const START_DIST = 2400;

// étapes affichées (numérotées)
const STEPS = [
  { id: 'gen', text: 'Le courant est coupé. Va démarrer le groupe électrogène dans la cabane, à l\'est de la maison.' },
  { id: 'can', text: 'Le réservoir est vide ! Le jerrican d\'essence est dans l\'abri à bateaux, en bas de la crique au sud.' },
  { id: 'fuel', text: 'Rapporte le jerrican à la cabane et fais le plein du groupe électrogène.' },
  { id: 'start', text: 'Démarre le groupe électrogène : tire le lanceur au bon moment.' },
  { id: 'climb', text: 'Le courant est revenu. Monte en haut du phare !' },
  { id: 'bulb', text: 'L\'ampoule a grillé. Prends l\'ampoule de rechange sur l\'étagère.' },
  { id: 'install', text: 'Remplace l\'ampoule grillée au cœur de la lentille.' },
  { id: 'lever', text: 'Abaisse le levier pour lancer la lentille et allumer le feu.' },
];

const RADIO = [
  { at: 2300, text: '« Phare de Kerlé, ici le Marie-Jeanne… On ne voit plus votre feu ! Le radar est en panne, on rentre au compas. Répondez ! »' },
  { at: 1750, text: '« Kerlé, toujours rien… On garde le cap à l\'est. On a de l\'eau jusqu\'aux genoux sur le pont. »' },
  { at: 1150, text: '« La mer grossit encore… Kerlé, si vous m\'entendez, allumez ce feu ! »' },
  { at: 650, text: '« On entend les brisants ! Où sont les Roches de l\'Ouest ?! On ne voit rien ! »' },
  { at: 260, text: '« MAYDAY, MAYDAY ! Ici le Marie-Jeanne, on va taper ! »' },
];

export class Game {
  constructor(o) {
    Object.assign(this, o); // scene, camera, st, player, boat, sound, hud, lightning, beams, input, env
    this.state = 'title';
    this.t = 0;
    this.reset();
  }

  reset() {
    this.timeLeft = TOTAL_TIME;
    this.flags = { knowsEmpty: false, hasCan: false, fueled: false, power: false, inLantern: false, hasBulb: false, installed: false, lightOn: false };
    this.genHits = 0;
    this.radioIdx = 0;
    this.holdT = 0;
    this.holdId = null;
    this.mini = null;
    this.cine = null;
    this.won = false;
    this.lost = false;
    this.startedAt = 0;
    this.hornT = 25;
  }

  // ---------- étapes ----------
  stepIndex() {
    const f = this.flags;
    if (!f.power) {
      if (f.fueled) return 3;
      if (f.hasCan) return 2;
      return f.knowsEmpty ? 1 : 0;
    }
    if (!f.inLantern && !f.lightOn) return 4;
    if (!f.installed) return f.hasBulb ? 6 : 5;
    return 7;
  }

  objectiveTarget() {
    const f = this.flags, p = this.st.points;
    switch (this.stepIndex()) {
      case 0: return p.generator;
      case 1: return p.jerrycan;
      case 2: case 3: return p.generator;
      case 4: return p.lhDoor;
      case 5: return f.inLantern ? p.shelf : p.lhDoor;
      case 6: return f.inLantern ? p.lamp : p.lhDoor;
      case 7: return f.inLantern ? p.lever : p.lhDoor;
    }
    return null;
  }

  // ---------- actions possibles ----------
  interactables() {
    const f = this.flags, p = this.st.points, pl = this.player;
    const L = [];
    const inLan = pl.mode === 'lantern';
    if (!inLan) {
      if (!f.power) {
        L.push({
          id: 'generator', pos: p.generator, r: 2.3,
          label: f.fueled ? 'Tirer le lanceur' : f.hasCan ? 'Faire le plein' : 'Démarrer le groupe électrogène',
          hold: f.hasCan && !f.fueled ? 2.6 : 0,
        });
      }
      if (!f.hasCan && !f.fueled && this.st.dyn.jerrycan?.visible !== false) L.push({ id: 'can', pos: p.jerrycan, r: 2.2, label: 'Prendre le jerrican' });
      L.push({ id: 'door', pos: p.lhDoor, r: 3.0, label: 'Monter en haut du phare (112 marches)' });
      L.push({ id: 'radio', pos: this.st.points.radio, r: 2.0, label: 'Appeler le Marie-Jeanne à la radio' });
    } else {
      if (!f.hasBulb && !f.installed) L.push({ id: 'shelf', pos: p.shelf, r: 1.7, label: 'Prendre l\'ampoule de rechange' });
      if (!f.installed) L.push({ id: 'lamp', pos: p.lamp, r: 1.9, label: f.hasBulb ? 'Remplacer l\'ampoule' : 'Examiner la lampe', hold: f.hasBulb ? 2.0 : 0 });
      if (!f.lightOn) L.push({ id: 'lever', pos: p.lever, r: 1.6, label: 'Abaisser le levier' });
      L.push({ id: 'hatch', pos: p.hatch, r: 1.4, label: 'Redescendre' });
    }
    return L;
  }

  pickTarget() {
    const pl = this.player, cam = this.camera;
    const eye = cam.position;
    const dir = pl.lookDir(new THREE.Vector3());
    let best = null, bestS = -1;
    for (const it of this.interactables()) {
      const to = new THREE.Vector3().subVectors(it.pos, eye);
      const d = to.length();
      const flat = Math.hypot(to.x, to.z);
      if (flat > it.r || Math.abs(to.y) > 2.4) continue;
      const dot = to.normalize().dot(dir);
      const need = flat < 1.0 ? -0.2 : 0.45;
      if (dot < need) continue;
      const s = dot - d * 0.1;
      if (s > bestS) { bestS = s; best = it; }
    }
    return best;
  }

  use(it) {
    const f = this.flags, s = this.sound, h = this.hud;
    switch (it.id) {
      case 'generator':
        if (!f.fueled && !f.hasCan) {
          f.knowsEmpty = true;
          s.pull(false);
          setTimeout(() => s.burst({ f: 300, q: 1, dur: 0.15, vol: 0.2, buf: s.brown }), 300);
          h.toast('Le réservoir est vide !', true);
        } else if (f.hasCan && !f.fueled) {
          f.fueled = true;
          f.hasCan = false;
          this.player.setCarry(null);
          s.click();
          h.toast('Plein fait. Démarre le moteur !');
        } else if (f.fueled) {
          this.mini = { x: 0.1, dir: 1, speed: 0.95, zone: [0.62, 0.8], cool: 0 };
          this.genHits = 0;
        }
        break;
      case 'can':
        f.hasCan = true;
        f.knowsEmpty = true;
        this.st.dyn.jerrycan.visible = false;
        this.player.setCarry('jerrycan');
        s.pickup();
        h.toast('Jerrican pris : 20 litres d\'essence. C\'est lourd…');
        break;
      case 'door':
        this.climb(true);
        break;
      case 'hatch':
        this.climb(false);
        break;
      case 'radio':
        s.radio(2);
        if (f.lightOn) h.radio('« Kerlé, on voit votre feu ! Merci, le phare ! »');
        else h.radio('« …Kerlé ?… On vous reçoit mal… Allumez le feu, vite ! »');
        break;
      case 'shelf':
        f.hasBulb = true;
        if (this.st.dyn.spareBulb) this.st.dyn.spareBulb.visible = false;
        this.player.setCarry('bulb');
        s.pickup();
        h.toast('Ampoule neuve de 1 000 watts.');
        break;
      case 'lamp':
        if (!f.hasBulb) { h.toast('Le filament est cassé : il faut l\'ampoule de rechange.', true); s.click(); break; }
        f.installed = true;
        f.hasBulb = false;
        this.player.setCarry(null);
        this.st.dyn.bulb.visible = true;
        s.click();
        h.toast('Ampoule en place.');
        break;
      case 'lever':
        if (!f.installed) { h.toast('La lampe n\'a pas d\'ampoule en état.', true); s.click(); break; }
        if (!f.power) { h.toast('Pas de courant : le groupe électrogène ne tourne pas.', true); s.lever(); this.leverWiggle = 0.6; break; }
        this.win();
        break;
    }
  }

  climb(up) {
    if (this.cine) return;
    const pl = this.player, st = this.st;
    this.cine = { kind: 'climb', t: 0, up, dur: up ? 6.5 : 4.5, swapped: false };
    pl.mode = 'frozen';
    this.sound.stairs(this.cine.dur - 1.2);
    this.cine.swap = () => {
      if (up) {
        const L = st.lantern;
        const a = -1.2;
        pl.mode = 'lantern';
        pl.teleport(L.x + Math.cos(a) * 1.45, L.worldFloor, L.z + Math.sin(a) * 1.45, Math.atan2(Math.cos(a), Math.sin(a)) + 0.4, -0.05);
        this.flags.inLantern = true;
      } else {
        const d = DOORS.lighthouse;
        const a = Math.atan2(d.z - POS.lighthouse.z, d.x - POS.lighthouse.x);
        const x = POS.lighthouse.x + Math.cos(a) * 5.4, z = POS.lighthouse.z + Math.sin(a) * 5.4;
        pl.mode = 'walk';
        pl.teleport(x, heightAt(x, z), z, -a + Math.PI / 2 + Math.PI, 0);
        this.flags.inLantern = false;
      }
    };
  }

  // ---------- fins ----------
  win() {
    if (this.won || this.lost) return;
    this.won = true;
    this.flags.lightOn = true;
    this.sound.lever();
    this.leverAnim = 0;
    this.cine = { kind: 'win', t: 0 };
    this.player.mode = 'frozen';
    this.remainingAtWin = this.timeLeft;
    this.hud.clearRadio();
  }

  lose() {
    if (this.won || this.lost) return;
    this.lost = true;
    this.cine = { kind: 'lose', t: 0 };
    this.player.mode = 'frozen';
    this.boat.wreck();
    this.hud.clearRadio();
  }

  startIntro() {
    this.reset();
    this.state = 'intro';
    this.cine = { kind: 'intro', t: 0 };
    this.beams.level = 1;
    this.beams.speed = 0.63;
  }

  // ---------- boucle ----------
  update(dt, t) {
    this.t = t;
    const pl = this.player, h = this.hud, f = this.flags, s = this.sound;
    const edges = this.input.consumeEdges();
    if (this.state === 'play' && edges.pause && !this.cine) this.onPause?.();
    if (edges.flash && this.state === 'play') { pl.lampOn = !pl.lampOn; s.click(); }

    // compte à rebours et chalutier
    if (this.state === 'play' && !this.won && !this.lost) {
      this.timeLeft -= dt;
      const dist = Math.max(0, (this.timeLeft / TOTAL_TIME) * START_DIST);
      this.boat.dist = dist;
      while (this.radioIdx < RADIO.length && dist < RADIO[this.radioIdx].at) {
        h.radio(RADIO[this.radioIdx].text);
        this.radioIdx++;
      }
      this.hornT -= dt;
      if (this.hornT < 0) { s.horn(dist + 300, 1); this.hornT = 30 + Math.random() * 15; }
      if (this.timeLeft <= 0) this.lose();
    }
    h.boat(this.boat.dist, this.timeLeft);
    const tension = this.state === 'play' && !this.won ? 1 - this.timeLeft / TOTAL_TIME : 0;
    h.danger(this.state === 'play' && !this.won && !this.lost && this.timeLeft < 45 ? (0.25 + 0.2 * Math.sin(t * 5.5)) * (1 - this.timeLeft / 45) : 0);

    // scènes
    h.cinema(this.won || this.lost);
    if (this.cine) this.updateCine(dt, t);

    // jauge du lanceur
    if (this.mini) {
      const m = this.mini;
      m.cool = Math.max(0, m.cool - dt);
      m.x += m.dir * m.speed * dt;
      if (m.x > 1) { m.x = 1; m.dir = -1; }
      if (m.x < 0) { m.x = 0; m.dir = 1; }
      h.gauge(true, m.x, m.zone, this.genHits);
      const far = pl.pos.distanceTo(this.st.points.generator) > 3.2;
      if (far) { this.mini = null; h.gauge(false); }
      else if (edges.action && m.cool <= 0) {
        const ok = m.x >= m.zone[0] && m.x <= m.zone[1];
        m.cool = 0.45;
        if (ok) {
          this.genHits++;
          if (this.genHits >= 2) {
            s.pull(true, true);
            s.engineStart();
            f.power = true;
            this.st.setPower(true);
            this.mini = null;
            h.gauge(false);
            h.toast('Le moteur tourne ! Les lumières du phare reviennent.');
            this.player.shake = 0.3;
            return;
          }
          s.pull(true);
          m.zone = [0.12 + Math.random() * 0.5, 0];
          m.zone[1] = m.zone[0] + 0.16;
          m.speed *= 1.2;
        } else {
          s.pull(false);
          h.toast('Raté… le moteur tousse.', true, 1.2);
        }
      }
    }

    // actions
    let target = null;
    if (this.state === 'play' && !this.cine && !this.mini) target = this.pickTarget();
    let progress = 0;
    if (target && target.hold) {
      if (this.input.actionHeld) {
        if (this.holdId !== target.id) {
          this.holdId = target.id;
          this.holdT = 0;
          if (target.id === 'generator') s.fuel(target.hold);
        }
        this.holdT += dt;
        progress = clamp(this.holdT / target.hold, 0, 1);
        if (this.holdT >= target.hold) {
          this.holdId = null;
          this.holdT = 0;
          this.use(target);
          s.objective();
        }
      } else { this.holdId = null; this.holdT = 0; }
    } else {
      this.holdId = null;
      this.holdT = 0;
      if (target && edges.action) {
        const before = this.stepIndex();
        this.use(target);
        if (this.stepIndex() !== before) s.objective();
      }
    }
    h.prompt(target ? target.label : null, !!(target && target.hold), progress, this.input.touch);

    // objectif et repère
    if (this.state === 'play' && !this.won && !this.lost) {
      const i = this.stepIndex();
      let text = STEPS[i].text;
      if (i >= 5 && !f.inLantern) text = 'Remonte en haut du phare : la lampe n\'est pas réparée.';
      if (i === 7 && f.inLantern && !f.power) text = 'Il n\'y a pas de courant. Redescends démarrer le groupe électrogène.';
      h.objective(text, i + 1, STEPS.length);
      let tgt = this.objectiveTarget();
      if (i === 7 && !f.power) tgt = f.inLantern ? this.st.points.hatch : this.st.points.generator;
      this.updateMarker(tgt);
    } else this.hud.marker(0, 0, 0, false, false);

    // levier qui s'abaisse
    if (this.leverAnim !== undefined) {
      this.leverAnim = Math.min(1, this.leverAnim + dt * 3);
      this.st.dyn.leverArm.rotation.z = 0.6 - 1.2 * smoothstep(0, 1, this.leverAnim);
    }
    if (this.leverWiggle > 0) {
      this.leverWiggle -= dt;
      this.st.dyn.leverArm.rotation.z = 0.6 - Math.sin(this.leverWiggle * 20) * 0.3 * this.leverWiggle;
    }
    this.tension = tension;
  }

  updateMarker(target) {
    if (!target) { this.hud.marker(0, 0, 0, false, false); return; }
    const cam = this.camera;
    const W = innerWidth, H = innerHeight;
    const p = target.clone().project(cam);
    const behind = new THREE.Vector3().subVectors(target, cam.position).dot(this.player.lookDir(new THREE.Vector3())) < 0;
    let x = (p.x * 0.5 + 0.5) * W, y = (-p.y * 0.5 + 0.5) * H;
    const m = 56;
    let edge = behind || x < m || x > W - m || y < m + 60 || y > H - m;
    if (behind) { x = W - x; y = H - m; }
    if (edge) {
      x = clamp(x, m, W - m);
      y = clamp(y, m + 70, H - m - 40);
    }
    const dist = target.distanceTo(cam.position);
    const near = dist < 2.2 && !edge;
    this.hud.marker(x, y, dist, edge, !near);
  }

  updateCine(dt, t) {
    const c = this.cine, h = this.hud, pl = this.player, s = this.sound;
    c.t += dt;
    if (c.kind === 'intro') {
      // la foudre frappe : le feu vacille et s'éteint
      if (!c.struck && c.t > 0.15) {
        c.struck = true;
        this.lightning.strike(this.t, this.camera.position, { az: 0.6, amp: 1.5, dist: 150, bolt: true });
        this.player.shake = 0.8;
      }
      const k = c.t;
      if (k < 1.9) this.beams.level = Math.random() < 0.5 - k * 0.2 ? 0 : 1 - k * 0.3;
      else this.beams.level = 0;
      this.beams.speed *= Math.exp(-dt * 0.8);
      h.fade(smoothstep(1.7, 2.4, k) * (1 - smoothstep(2.6, 3.4, k)), k > 2.4 && k < 2.9 ? '23 h 47 · Maison du gardien' : '');
      if (k > 2.5 && !c.placed) {
        c.placed = true;
        this.beams.level = 0;
        this.beams.speed = 0;
        this.enterPlay?.();
      }
      if (k > 3.4) { this.cine = null; h.fade(0); }
      return;
    }
    if (c.kind === 'climb') {
      const a = smoothstep(0, 0.6, c.t) * (1 - smoothstep(c.dur - 0.6, c.dur, c.t));
      h.fade(a, c.up ? 'Tu montes les 112 marches…' : 'Tu redescends…');
      if (!c.swapped && c.t > c.dur / 2) { c.swapped = true; c.swap(); }
      if (c.t >= c.dur) { this.cine = null; h.fade(0); if (pl.mode === 'frozen') pl.mode = 'walk'; }
      return;
    }
    if (c.kind === 'win') {
      // 0–1,2 s : l'ampoule s'allume en crépitant ; la lentille démarre ; puis plan large dehors
      const k = c.t;
      const bm = this.st.dyn.bulbMat, lm = this.st.dyn.lensMat;
      const flick = k < 1.2 ? (Math.random() < 0.4 + k * 0.4 ? 1 : 0.15) : 1;
      if (!c.bulb && k > 0.3) { c.bulb = true; s.bulbOn(); }
      bm.emissiveIntensity = k > 0.3 ? 40 * flick : 0;
      lm.emissiveIntensity = k > 0.3 ? 0.8 * flick : 0;
      this.st.lights.room.intensity = k > 0.3 ? 9 * flick : 2.4;
      this.beams.level = k > 0.3 ? flick * smoothstep(0.3, 2.5, k) : 0;
      this.beams.speed = 0.63 * smoothstep(0.8, 4.5, k);
      if (!c.swell && k > 1.0) { c.swell = true; s.swell(); }
      if (k > 3.0 && !c.out) {
        c.out = true;
        this.cineCam = { kind: 'win', t0: this.t };
        this.boat.turnAway();
      }
      if (!c.horn && k > 5.5) { c.horn = true; s.horn(this.boat.dist + 200, 2); }
      if (!c.msg && k > 6.5) { c.msg = true; h.radio('« Kerlé, on voit votre feu ! On vire de bord… Merci, le phare ! Merci ! »', 'Radio · Marie-Jeanne', 5); }
      if (k > 13 && !c.end) { c.end = true; this.onEnd?.(true); }
      return;
    }
    if (c.kind === 'lose') {
      const k = c.t;
      if (!c.cam) { c.cam = true; this.cineCam = { kind: 'lose', t0: this.t }; }
      if (!c.crash && k > 0.6) { c.crash = true; s.splash(); s.horn(150, 1); }
      if (!c.msg && k > 3) { c.msg = true; h.radio('« …on a touché ! On prend l\'eau… MAYDAY… »', 'Radio · Marie-Jeanne', 4); }
      if (k > 9 && !c.end) { c.end = true; this.onEnd?.(false); }
    }
  }

  // étoiles : temps restant à l'allumage
  rating() {
    const r = this.remainingAtWin ?? 0;
    return r > 150 ? 3 : r > 75 ? 2 : 1;
  }

  snapshot() {
    return {
      timeLeft: this.timeLeft, flags: { ...this.flags }, radioIdx: this.radioIdx,
      pos: this.player.pos.toArray(), yaw: this.player.yaw, mode: this.player.mode === 'lantern' ? 'lantern' : 'walk',
    };
  }

  restore(d) {
    this.timeLeft = d.timeLeft;
    Object.assign(this.flags, d.flags);
    this.radioIdx = d.radioIdx;
    const f = this.flags;
    if (f.hasCan) { this.st.dyn.jerrycan.visible = false; this.player.setCarry('jerrycan'); }
    if (f.fueled) this.st.dyn.jerrycan.visible = false;
    if (f.hasBulb) { this.player.setCarry('bulb'); if (this.st.dyn.spareBulb) this.st.dyn.spareBulb.visible = false; }
    if (f.installed) { this.st.dyn.bulb.visible = true; if (this.st.dyn.spareBulb) this.st.dyn.spareBulb.visible = false; }
    if (f.power) { this.st.setPower(true); this.sound.engineStart(); }
    this.player.mode = d.mode;
    this.player.teleport(d.pos[0], d.pos[1], d.pos[2], d.yaw, 0);
  }
}

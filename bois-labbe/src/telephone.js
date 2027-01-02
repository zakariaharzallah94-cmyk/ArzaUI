// Réglage automatique sur téléphone, réutilisable dans nos autres jeux (aucune dépendance au quartier).
// 1. epreuve() : petit calcul au premier lancement → qualité de départ ; 2. regulateur() : netteté pendant la partie ;
// 3. suivi() : si la partie s'est trop bien ou trop mal passée, la qualité change au lancement suivant ;
// 4. essai(cle, true) avant un chargement lourd, essai(cle, false) une fois la partie lancée : après un plantage, on repart en « Fluide ».
export const lit = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
export const garde = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };

/** milliards d'opérations par seconde (ordre de grandeur) de la puce graphique, ~0,2 s ; 0 si la mesure échoue */
export function epreuve(gl) {
  try {
    const N = 256, T = 96, px = new Uint8Array(4), prog = gl.createProgram();
    for (const [type, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0.,1.);}'],
      [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;uniform float g;out vec4 c;void main(){vec4 v=vec4(gl_FragCoord.xy*.013,g,1.);for(int i=0;i<${T};i++){v=fract(v*vec4(1.13,.97,1.31,.89)+v.yzwx*v.wxyz+.137);}c=v;}`]]) {
      const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(prog, o); gl.deleteShader(o);
    }
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return 0;
    const tex = gl.createTexture(), fb = gl.createFramebuffer(), vao = gl.createVertexArray();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindVertexArray(vao); gl.useProgram(prog); gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const g = gl.getUniformLocation(prog, 'g');
    const passe = (n) => { const t = performance.now(); for (let i = 0; i < n; i++) { gl.uniform1f(g, i * .37); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    passe(1); let n = 2, ms = passe(n); while (ms < 30 && n < 4096) { n *= ms < 8 ? 4 : 2; ms = passe(n); }
    ms = Math.min(ms, passe(n));
    gl.deleteFramebuffer(fb); gl.deleteTexture(tex); gl.deleteVertexArray(vao); gl.deleteProgram(prog);
    return N * N * T * 16 * n / (ms * 1e6);
  } catch { return 0; }
}

/** qualité de départ : choix du joueur, sinon dernier réglage automatique, sinon l'épreuve */
export function niveau(gl, cle) {
  const choisi = lit(cle + '.qualite'); if (choisi) return { nom: choisi, auto: false };
  if (lit(cle + '.essai')) { garde(cle + '.auto', 'bas'); garde(cle + '.retombe', Date.now()); garde(cle + '.essai', null); } // la page s'est fermée en plein chargement : trop lourd
  let nom = lit(cle + '.auto'), note = +lit(cle + '.note') || 0;
  if (!nom) { note = epreuve(gl); nom = note >= SEUIL ? 'moyen' : 'bas'; garde(cle + '.auto', nom); garde(cle + '.note', note.toFixed(1)); }
  return { nom, auto: true, note };
}
export const SEUIL = 90; // au-dessus : « Équilibré » d'emblée ; suivi() corrige si la note s'est trompée

/** intervalle d'affichage au repos (ms) : 16,7 en général, 33 quand le téléphone est en économie d'énergie */
export const cadence = (n = 14) => new Promise((fin) => {
  const d = []; let avant = 0; const secours = setTimeout(() => fin(16.7), 1200);
  requestAnimationFrame(function f(t) { if (avant) d.push(t - avant); avant = t; if (d.length < n) return requestAnimationFrame(f); clearTimeout(secours); fin(d.sort((x, y) => x - y)[n >> 1]); });
});

/** ajuste la netteté pour tenir 60 images/s ; si c'est impossible (ou si l'écran est bloqué à 30), vise 30 images/s bien nettes au lieu de tout flouter */
export function regulateur({ depart, haut, mini = .8, lent = false, appliquer, bilan }) {
  let net, plafond = haut, somme = 0, n = 0, pause = 90, cible = lent ? 33.4 : 16.7;
  const regler = (v, p = 30) => { net = v; pause = p; somme = n = 0; appliquer(v); }; regler(depart, 90);
  return (ms) => {
    if (pause > 0) { pause--; return; } if (ms > 250) return; somme += ms; if (++n < 50) return;
    const m = somme / n; somme = n = 0; let trop = m > cible * 1.44, abandon = false;
    if (cible > 20 && m < 21) cible = 16.7;
    else if (trop && net > mini) { plafond = Math.max(mini - .01, net * .86); regler(plafond); }
    else if (trop && cible < 20) { abandon = true; cible = 33.4; plafond = haut; regler(Math.min(haut, depart)); }
    else if (!trop && m < cible * 1.055 && net < plafond - .04) regler(Math.min(plafond, net * 1.12));
    bilan?.({ m, net, cible, trop, abandon });
  };
}

/** d'une partie à l'autre : ~20 s sans effort à pleine netteté → un cran de plus ; trop flou ou 60 images/s impossibles → un cran de moins */
export function suivi({ cle, nom, haut, lent }) {
  let bien = 0, flou = 0;
  return ({ net, cible, trop, abandon }) => {
    if (cible < 20 && !trop && net >= haut - .06) bien++; else bien = Math.max(0, bien - 1);
    if (nom === 'bas' && bien === 24 && !(Date.now() - lit(cle + '.retombe') < 26e7)) garde(cle + '.auto', 'moyen'); // 26e7 ms = 3 jours
    flou = net < .95 ? flou + 1 : 0;
    if (nom !== 'bas' && !lent && (abandon || flou === 20)) { garde(cle + '.auto', 'bas'); garde(cle + '.retombe', Date.now()); }
  };
}

export const essai = (cle, o) => garde(cle + '.essai', o ? 1 : null);

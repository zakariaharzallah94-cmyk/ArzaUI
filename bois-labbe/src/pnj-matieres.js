// Matières de MUWWEIZ : tissu (manteau, cape, liserés, corde), peau, yeux, mèches, survêtement
import * as THREE from 'three';
const avant = (s, cle, ajout) => s.replace(cle, ajout + '\n' + cle), apres = (s, cle, ajout) => s.replace(cle, cle + '\n' + ajout);

export async function matieres(ctx, vent) {
  const T = (n, o) => ctx.charge.texture('tex/pnj-' + n + '.webp', o), uv = { retourner: false }; // uv des GLB : origine en haut
  const [peau, peauN, habits, habitsN, meches, oeil, tissu, tissuN, embleme] = await Promise.all([T('peau', uv), T('peau-n', { ...uv, couleur: false }), T('habits', uv), T('habits-n', { ...uv, couleur: false }), T('meches', { ...uv, repete: false }), T('oeil', { ...uv, repete: false }), T('tissu', { couleur: false }), T('tissu-n', { couleur: false }), ctx.charge.texture('tex/embleme.webp', { repete: false }).catch(() => null)]);
  const uFeu = { value: .35 }, uParle = { value: 0 }, u = ctx.uniforms, std = (o) => new THREE.MeshStandardMaterial({ metalness: 0, ...o });

  const mPeau = std({ map: peau, normalMap: peauN, normalScale: new THREE.Vector2(.9, .9), roughness: .5 });
  mPeau.onBeforeCompile = (s) => {
    // peau : un peu de lumière rouge traverse aux bords de l'ombre ; cheveux plus brillants
    s.fragmentShader = apres(s.fragmentShader, '#include <roughnessmap_fragment>', 'float lumP = dot(diffuseColor.rgb, vec3(.3, .59, .11)); float estPeau = smoothstep(.025, .10, lumP); roughnessFactor = mix(.46, .54, estPeau);');
    s.fragmentShader = apres(s.fragmentShader, '#include <lights_fragment_end>', 'reflectedLight.directDiffuse += estPeau * diffuseColor.rgb * vec3(.055, .012, .008) * (1. - exp(-3. * dot(reflectedLight.directDiffuse, vec3(.4))));');
  };

  const mHab = std({ map: habits, normalMap: habitsN, roughness: .72 });
  const mMec = std({ map: meches, roughness: .5, alphaTest: .34, side: THREE.DoubleSide });

  const mOeil = std({ map: oeil, roughness: .16 });
  mOeil.onBeforeCompile = (s) => {
    s.uniforms.uFeu = uFeu;
    s.fragmentShader = avant(s.fragmentShader, 'void main() {', 'uniform float uFeu; float gIris;');
    s.fragmentShader = apres(s.fragmentShader, '#include <map_fragment>', `
      vec2 dI = vMapUv - vec2(.4576, .6010); float rI = length(dI); gIris = 1. - smoothstep(.100, .112, rI);
      vec3 irisE = diffuseColor.rgb; diffuseColor.rgb *= mix(.62, .30, gIris) * mix(1., .55, smoothstep(.02, .15, -dI.y));`);
    s.fragmentShader = apres(s.fragmentShader, '#include <emissivemap_fragment>', `
      totalEmissiveRadiance += (irisE + vec3(.16, .0, .0)) * gIris * vec3(2.4, .16, .12) * (.5 + 2.6 * uFeu) + vec3(.55, .03, .01) * (1. - gIris) * (1. - smoothstep(.10, .20, rI)) * uFeu * .5;
      vec3 nO = normalize(vNormal), rO = reflect(-normalize(vViewPosition), nO); // reflet de lanterne : donne un regard
      totalEmissiveRadiance += vec3(1., .78, .52) * smoothstep(.972, .988, dot(rO, normalize(vec3(.38, .42, .83)))) * .95;`);
  };

  const mTis = std({ map: tissu, normalMap: tissuN, normalScale: new THREE.Vector2(.8, .8), roughness: .9, side: THREE.DoubleSide });
  mTis.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTemps: u.uTemps, uVentLocal: { value: vent }, tEmb: { value: embleme }, uFeu });
    s.vertexShader = avant(s.vertexShader, 'void main() {', 'attribute vec4 aInfos; attribute vec2 aType; varying vec4 vInfos; varying float vType; varying vec3 vLie; uniform float uTemps; uniform vec2 uVentLocal;');
    s.vertexShader = apres(s.vertexShader, '#include <begin_vertex>', `
      vInfos = aInfos; vType = aType.x; vLie = position;
      { float w = aInfos.y, ph = dot(position.xz, vec2(3.1, 2.3)) + position.y * 3.6, raf = .62 + .38 * sin(uTemps * .41) * sin(uTemps * .23 + 1.);
        float o = sin(uTemps * 1.5 - ph) + .5 * sin(uTemps * 2.9 - ph * 1.8 + 1.3);
        transformed.xz += uVentLocal * w * raf * (.030 + .020 * o); transformed.y += w * .008 * o;
        transformed += objectNormal * w * raf * .010 * sin(uTemps * 4.1 - ph * 2.6 + position.x * 5.); }`);
    s.fragmentShader = avant(s.fragmentShader, 'void main() {', 'varying vec4 vInfos; varying float vType; varying vec3 vLie; uniform sampler2D tEmb; uniform float uFeu; float gAo, gRug; vec3 gEm;');
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      vec4 g = texture2D(map, vMapUv); float dehors = gl_FrontFacing ? 1. : 0., cape = step(.1, vType) * step(vType, .3); gEm = vec3(0.); gRug = .90;
      gAo = mix(vInfos.w, vInfos.z, dehors);
      if (vType < .3) { // bas déchiré : lanières longues et fils
        float d = vInfos.x * .30; vec2 q = cape > .5 ? vec2(vMapUv.x * 1.05, vMapUv.y * .16 + .37) : vec2(vMapUv.x * .92, vMapUv.y * .11);
        float a = texture2D(map, q).g, f = texture2D(map, vMapUv * vec2(3.1, .5)).r; if (d < .29 && d < .012 + (cape > .5 ? .105 : .175) * pow(a, 2.2) + .030 * f * f) discard;
        vec3 c = mix(vec3(.0150, .0185, .046), vec3(.0145, .0130, .0235), cape); c *= .62 + .62 * g.b; c = mix(c, c * vec3(1.55, 1.42, 1.25) + .004, g.g * .45);
        c = mix(c, vec3(.060, .046, .038) * (.6 + .6 * g.b), (1. - smoothstep(.0, .24, d + .10 * (g.g - .5))) * .42); // poussière et cendre vers le bas
        c = mix(vec3(.070, .0065, .009) * (.55 + .6 * g.b), c, dehors); // doublure rouge sang
        if (cape * dehors > .5 && vLie.z < -.02) { vec2 e = vec2(.5 - (vLie.x - .004) / .33, .5 + (vLie.y - 1.262) / .33); if (all(lessThan(abs(e - .5), vec2(.5)))) { vec4 k = texture2D(tEmb, e); float fil = k.a * smoothstep(.16, .42, g.b + .25 * (1. - g.g)); c = mix(c, vec3(.33, .013, .016) * (.55 + .7 * g.b), fil * .94); gEm = vec3(.30, .012, .010) * fil * (.16 + .5 * uFeu); gRug = mix(gRug, .62, fil); } }
        diffuseColor.rgb = c;
      } else if (vType < .5) { diffuseColor.rgb = vec3(.26, .010, .014) * (.6 + .6 * g.b); gRug = .55; }
      else if (vType < .7) { float us = vInfos.x < .98 ? .75 : 1.; diffuseColor.rgb = mix(vec3(.175, .118, .066), vec3(.090, .056, .032), g.g * .7) * (.45 + .8 * g.b) * us; gRug = .95; }
      else { diffuseColor.rgb = vec3(.035, .034, .040) * (.7 + .6 * g.g); gRug = .38; }
      diffuseColor.rgb *= mix(.45, 1., smoothstep(.05, .75, gAo));`);
    s.fragmentShader = apres(s.fragmentShader, '#include <roughnessmap_fragment>', 'roughnessFactor = gRug;');
    s.fragmentShader = apres(s.fragmentShader, '#include <emissivemap_fragment>', 'totalEmissiveRadiance += gEm;');
    // duvet de laine : léger voile clair aux angles rasants
    s.fragmentShader = apres(s.fragmentShader, '#include <lights_fragment_end>', `reflectedLight.indirectDiffuse *= smoothstep(-.05, .8, gAo);
      { float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); reflectedLight.directDiffuse *= 1. + 1.1 * fr; reflectedLight.indirectDiffuse *= 1. + 1.6 * fr; }`);
  };
  return { peau: mPeau, habits: mHab, meches: mMec, yeux: mOeil, tissu: mTis, uFeu, uParle };
}

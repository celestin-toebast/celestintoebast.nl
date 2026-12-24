// De dierenwereld: het speelplein als zonnig eiland met strand, zee, hondenhokken als poort, een kampvuur en een vuurtoren.
// plein-wereld.js bouwt het eiland; dit bestand geeft de kleuren, de lucht, de zee en alles wat er anders uitziet dan bij de draken (het 'thema').
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, zacht = (a, b, x) => { const k = klem((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const { toeval, ruis3 } = await import(new URL('./plein-stijl.js' + new URL(import.meta.url).search, import.meta.url));

const ZEE = -1.3, STRAND = 8.2;   // hoogte van het water, en hoe ver je vanaf het gras kunt lopen (tot je knieën in zee)
// strand: d = afstand vanaf de graskant, e = hoogte daar. Vanaf 4,5 m is het profiel overal gelijk, zodat de waterlijn overal op 6 m ligt
const strand = (d, e) => lerp(e, .5 - .3 * d, zacht(-.6, 4.5, d));
const DOEKEN = [0x1f6fe0, 0xf5b014, 0x17a2a8, 0x2a9a55], WIMPEL = [0xe8433a, 0xf7b51e, 0x2a86e0, 0xffffff, 0x2fae6a];
const KUST = 'float kust(vec2 p){ float h = atan(p.y, p.x); return length(p) - (27. + 1.5 * sin(3. * h + 1.) + 1.1 * sin(5. * h + 2.3) + .6 * sin(9. * h)); }';

export const THEMA = {
  id: 'dieren', diep: -4.5, zon: 4.3, zonKleur: 0xfff0d2, hemelLicht: 1.55, mist: [.50, .70, .84],
  K: { steen: 0xcfc2a8, steenLicht: 0xe8dcc2, steenDonker: 0x9c8f78, rots: 0x9a8f80, rotsLicht: 0xc4b8a2, aarde: 0xa88a5c, gras: 0x5fa03c, grasTop: 0xa8d458, hout: 0xa9743f, houtDonker: 0x6b4526, lak: 0x2f8fb8, lakDonker: 0x1d6688, dak: 0xb8432e, dakRand: 0xe06a48, goud: 0xf2c14e, lamp: 0xffd890, blad: 0x5fae3e, bladHerfst: 0x93c13e, bladGroen: 0x4f9a3e, stam: 0x7a5a3c, stof: 0xe8433a },
  bomen: [0x5fae3e, 0x86bd3c, 0x4b9a44, 0x74b548, 0xa2c840], gras: [0x7cc043, 0x4ea03c, 0xc4d95a],
  blaadje: (i) => i % 3 ? [.95, .95, .88, 0] : [.95, .72, .18, 0],
  wolk: 'vec3 c = mix(vec3(.62, .74, .88), vec3(1.25, 1.24, 1.2), smoothstep(.25, .75, u.y + (a - b) * .8));',

  // waar je kunt lopen: het gras, dan het strand af tot je knieën in het water, en de rotsen in zee
  hoogte: ({ heuvel, randOp, ROTSEN }) => (x, z) => {
    for (const [a, b, r, y] of ROTSEN) if (Math.hypot(x - a, z - b) < r) return y;
    const l = Math.hypot(x, z), h = Math.atan2(z, x), R = randOp(h), d = l - R; if (d < -.6) return heuvel(x, z);
    if (d > STRAND) return -99; const k = (R - .6) / l; return strand(d, heuvel(x * k, z * k));
  },

  hemel: (RUIS) => `uniform vec3 zonR, maanR, oog; uniform float tijd, hoog; uniform sampler2D wk; ${RUIS}
    const vec3 ZR = vec3(-.505, .757, .410);
    vec3 lucht(vec3 d){ float y = max(d.y, 0.); vec3 c = mix(vec3(.60, .83, .95), vec3(.16, .46, .88), 1. - exp(-y * 4.2)); c = mix(c, vec3(.07, .27, .72), smoothstep(.35, 1., y)); float s = max(dot(d, ZR), 0.); return c + vec3(1., .85, .55) * (pow(s, 900.) * 9. + pow(s, 12.) * .16) + vec3(.16, .10, .03) * exp(-y * 16.); }
    float ster(vec2 q, float kans, float t){ vec2 i = floor(q); float r = h(i + 7.3); return step(kans, r) * smoothstep(.1, 0., length(fract(q) - .5)) * (.7 + .5 * sin(t * 2.5 + r * 200.)); }
    vec3 hemel(vec3 d){ vec3 c = lucht(d); float y = max(d.y, 0.); if (d.y < 0.) c = mix(c, vec3(.10, .42, .58), smoothstep(0., -.12, d.y));
      if (d.y > 0.) { vec2 w = d.xz / (y + .22); vec4 a = texture2D(wk, w * vec2(.07, .10) + tijd * .0008), b = texture2D(wk, w * .27 - tijd * .001); float k = smoothstep(.50, .78, a.b * .74 + b.b * .26) * smoothstep(.02, .16, y); c = mix(c, mix(vec3(.74, .84, .94), vec3(1.2, 1.18, 1.14), clamp(.6 + dot(a.xy - .5, vec2(-.6, -.6)) * 1.6, 0., 1.)), k * .85); }
      if (hoog > .005) { vec3 ru = mix(vec3(.010, .016, .075), vec3(.055, .035, .19), smoothstep(.6, -.5, d.y)); vec2 q = vec2(atan(d.x, d.z), asin(clamp(d.y, -1., 1.))); ru += vec3(1.5, 1.45, 1.9) * (ster(q * 30., .84, tijd) + .6 * ster(q * 58., .8, tijd)); c = mix(c, ru, smoothstep(0., 1., hoog)); }
      return c; }`,

  // de grond: warme zandsteen, fris gras, en pootafdrukken in plaats van runen
  grond(s) {
    const r = (a, b) => { if (!s.includes(a)) throw new Error('thema: ' + a); s = s.replace(a, b); };
    r('mix(vec3(.130, .126, .152), vec3(.350, .328, .332)', 'mix(vec3(.44, .35, .235), vec3(.74, .64, .47)'); r('tint = vec3(.72, .74, .92)', 'tint = vec3(.98, .74, .55)'); r('tint = vec3(.44, .47, .70)', 'tint = vec3(.98, .72, .52)'); r('tint = vec3(.78, .78, .96)', 'tint = vec3(1.02, .94, .82)');
    r('st = mix(st, vec3(.045, .095, .040) * (.6 + g1.b), mos * .72)', 'st = mix(st, vec3(.20, .36, .10) * (.6 + g1.b), mos * .5)'); r('vec3(.020, .021, .034) + vec3(.012, .034, .010) * smoothstep(3., 10., r)', 'vec3(.27, .20, .12) + vec3(-.08, .06, -.06) * smoothstep(6., 10., r)'); r('vec3(.55, .30, .09), goud * .8', 'vec3(.12, .36, .52), goud * .8');
    r('mix(vec3(.018, .078, .036), vec3(.075, .215, .070)', 'mix(vec3(.11, .29, .045), vec3(.27, .50, .085)'); r('vec3(.11, .17, .045)', 'vec3(.42, .52, .12)'); r('vec3(.034, .040, .028) * (.5 + s1.b)', 'vec3(.42, .33, .19) * (.6 + s1.b * .6)');
    r('totalEmissiveRadiance += vec3(1., .40, .10) * gloei * voeg * 1.25', 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .115, .06), clamp(gloei * 1.3, 0., .9)); totalEmissiveRadiance += vec3(0.)'); r('goud * .7;', '0.;');
    return s;
  },
  runen(k, b, hh) { k.fillStyle = '#000'; k.fillRect(0, 0, b, hh); k.fillStyle = '#fff'; for (let i = 0; i < 36; i++) { const x = i * 64 + 32, om = i % 2 ? 1 : -1, rond = (dx, dy, a, c) => { k.beginPath(); k.ellipse(x + dx, 32 + dy * om, a, c, 0, 0, TAU); k.fill(); }; rond(0, 9, 13, 10); rond(-16, -3, 5, 7); rond(-6, -13, 5, 7); rond(6, -13, 5, 7); rond(16, -3, 5, 7); } },

  // naamborden: crème hout met donkere letters
  borden(k, b, open) { open.forEach((p, i) => { k.save(); k.translate(0, i * 128); k.fillStyle = '#f6e7c4'; k.fillRect(0, 0, b, 128); k.strokeStyle = '#d9bf8c'; k.lineWidth = 2; for (let j = 0; j < 7; j++) { k.beginPath(); const y = 12 + j * 18; k.moveTo(0, y); k.bezierCurveTo(b * .3, y + toeval(i * 9 + j) * 12 - 6, b * .7, y - toeval(i * 5 + j) * 12 + 6, b, y); k.stroke(); } k.textAlign = 'center'; k.textBaseline = 'middle'; k.scale(2, 1); let m = 82; do { k.font = `800 ${m}px ui-rounded,-apple-system,"Segoe UI",Roboto,sans-serif`; m -= 2; } while (k.measureText(p.naam).width > b / 2 - 40); k.fillStyle = '#4a2a14'; k.fillText(p.naam, b / 4, 68); k.restore(); }); },

  // lantaarns, daken en lampions, ook in de spellen: hout, rechte daken en gekleurde bollen
  bouw(b, { K, V, doos }) {
    const dak = b.dak; b.dak = (p, o = {}, h = 0, kleur = K.dak) => dak(p, { ...o, krul: 0 }, h, kleur);
    b.lantaarn = (x, y, z, s = 1, h = 0) => { b.leg('hout', V.rol, K.hout, [x, y + .85 * s, z], [.075 * s, 1.75 * s, .075 * s], null, 1, K.houtDonker); b.leg('steen', V.bol, K.steen, [x, y + .02, z], [.24 * s, .12 * s, .24 * s]); b.leg('hout', doos(.36, .05, .36, .02), K.houtDonker, [x, y + 1.72 * s, z], s, [0, h, 0]); b.leg('licht', V.bol, 0xffe2a0, [x, y + 1.93 * s, z], .17 * s, null, 1.15); b.leg('hout', V.kegel, K.dak, [x, y + 2.2 * s, z], [.27 * s, .2 * s, .27 * s]); return b; };
    b.lampion = (x, y, z, s = 1) => { b.leg('glad', V.bol, WIMPEL[Math.floor(Math.abs(x * 7 + z * 3)) % 5], [x, y, z], .17 * s); return b; };
    return b;
  },

  // een poort is een hondenhok in de kleur van het spel; de doorgang is de deur
  poort({ p, i, h, op, rot, B, S, K, THREE, botsers }) {
    const kl = new THREE.Color(p.kleur).lerp(new THREE.Color(0xffffff), .12).multiplyScalar(p.dicht ? .5 : .82).getHex(), don = new THREE.Color(kl).multiplyScalar(.62).getHex(), wit = 0xf7f0e0, hel = Math.atan2(1.95, 2.55);
    B.leg('hout', S.doos(5.2, .2, 3.5, .05), K.hout, op(0, .06, -1.25), 1, rot);
    for (const k of [-1, 1]) { const q = op(k * 2.02, 0, 0); botsers.push({ x: q[0], z: q[2], r: .46 }, { x: op(k * 2.1, 0, -1.6)[0], z: op(k * 2.1, 0, -1.6)[2], r: .5 });
      B.leg('glad', S.doos(.5, 3.75, .3, .06), wit, op(k * 1.98, 1.95, .02), 1, rot, 1, 0xd8c8a4);
      for (let j = 0; j < 9; j++) B.leg('hout', S.doos(.14, .44, 2.7, .035), j % 2 ? kl : don, op(k * 2.12, .38 + j * .42, -1.45), 1, rot, .95 + toeval(i * 9 + j) * .12);
      // dakvlak van drie rijen planken
      for (let j = 0; j < 4; j++) { const u = .42 + j * .80, x = k * u * Math.cos(hel), y = 5.93 - u * Math.sin(hel); B.leg('hout', S.doos(.92, .1, 3.9, .035), j % 2 ? K.dak : K.dakRand, op(x, y + .02 * j, -1.2), 1, [0, h, -k * (hel - .07)], .95 + toeval(i + j * 3) * .15); }
      B.leg('glad', S.doos(3.3, .26, .16, .05), wit, op(k * 1.62 * Math.cos(hel), 5.86 - 1.62 * Math.sin(hel), .72), 1, [0, h, -k * hel]);
    }
    B.leg('hout', S.doos(4.3, 4.0, .14, .04), don, op(0, 2.1, -2.85), 1, rot); B.leg('hout', S.balk(.34, .3, 4.0, .08), wit, op(0, 5.98, -1.2), 1, rot);
    const gevel = new THREE.Shape([[-2.45, 3.62], [2.45, 3.62], [2.45, 3.98], [0, 5.86], [-2.45, 3.98]].map((q) => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(gevel, { depth: .16, bevelEnabled: false }); for (const z of [-.02, -2.9]) B.leg('hout', g, kl, op(0, 0, z), 1, rot); g.dispose();
    // het naambord is een bot
    B.leg('glad', S.doos(3.9, .96, .14, .06), 0xf6e7c4, op(0, 4.15, .28), 1, rot); for (const a of [-1, 1]) for (const c of [-1, 1]) B.leg('glad', S.vormen.bol, 0xf6e7c4, op(a * 2.02, 4.15 + c * .34, .27), [.42, .42, .15], rot);
    // poot in de top van de gevel
    B.leg('glad', S.vormen.bol, wit, op(0, 5.0, .16), [.2, .16, .05], rot); for (const [x, y] of [[-.24, 5.14], [-.09, 5.27], [.09, 5.27], [.24, 5.14]]) B.leg('glad', S.vormen.bol, wit, op(x, y, .16), [.07, .09, .05], rot);
    // voerbak met een bal erin
    const w = op(i % 2 ? 2.95 : -2.95, 0, .5); B.leg('glad', S.draai([[0, .06], [.25, .06], [.33, .26], [.37, .26], [.44, 0], [0, 0]].reverse(), 20), kl, [w[0], .02, w[2]]); B.leg('stof', S.vormen.bol, 0xc8e030, [w[0], .24, w[2]], .15);
    if (p.dicht) B.leg('hout', S.doos(3.6, .3, .12, .04), wit, op(0, 1.9, .2), 1, [0, h, .35]);
  },

  decor
};

function decor({ THREE, S, K, B, scene, grond, botsers, lamp, glans, pluk, kruin, tijd, lU, vast, tl, C, zetNeer, wig, ROTSEN, TEMPEL, VULKAAN, ARENA, PODIUM, VUURPLEK, TORENPLEK, NAAR, randOp, poorten, vrij, vlammen }) {
  const verte = [];   // zee en bergen: gaan weg als een spel zijn eigen lucht en zee heeft (de kartrace)
  const V3 = THREE.Vector3, bol = S.vormen.bol, o3 = new THREE.Object3D(), pos = (h, d) => { const a = randOp(h) + d, x = Math.cos(h) * a, z = Math.sin(h) * a; return [x, grond.hoogte(x, z), z]; };
  const zij = (g) => { const i = g.index; if (i) { const a = Array.from(i.array), n = a.length; for (let q = 0; q < n; q += 3) a.push(a[q], a[q + 2], a[q + 1]); g.setIndex(a); } return g; };   // van twee kanten te zien

  /* ---------- strand ---------- */
  { const SE = 160, RI = 26, p = [], id = [], a = []; for (let i = 0; i <= RI; i++) for (let j = 0; j < SE; j++) { const h = j / SE * TAU, R = randOp(h), d = lerp(-.7, 24, Math.pow(i / RI, 1.5)), c = Math.cos(h), s = Math.sin(h), e = grond.heuvel(c * (R - .6), s * (R - .6)); p.push(c * (R + d), strand(d, e) - (d < 0 ? .06 : 0) + (d > 1 && d < 5 ? (ruis3(c * 14 + 4, d * .5, s * 14) - .5) * .12 : 0), s * (R + d)); a.push(d); } for (let i = 0; i < RI; i++) for (let j = 0; j < SE; j++) { const q = i * SE + j, b = i * SE + (j + 1) % SE; id.push(q, b, q + SE, b, b + SE, q + SE); }
    const g = vast(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('af', new THREE.Float32BufferAttribute(a, 1)); g.setIndex(id); g.computeVertexNormals();
    const m = vast(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 })); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { dZ: { value: S.kaart('sneeuw') }, wk: lU.wk, tijd }); s.vertexShader = 'attribute float af; varying float vAf; varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAf = af; vW = position;');
      s.fragmentShader = 'varying float vAf; varying vec3 vW; uniform sampler2D dZ, wk; uniform float tijd; float nat;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec4 z1 = texture2D(dZ, vW.xz * .55), z2 = texture2D(wk, vW.xz * .045); float golf = sin(tijd * .7 + atan(vW.z, vW.x) * 9.) * .45; nat = smoothstep(4.2 + golf, 5.4 + golf, vAf + (z2.b - .5) * 1.4);
        vec3 zand = mix(vec3(.50, .355, .17), vec3(.66, .49, .255), z2.b) * (.78 + .44 * z1.b); diffuseColor.rgb = mix(zand, vec3(.27, .18, .085) * (.85 + .3 * z1.b), nat);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.96, .32, nat);').replace('#include <normal_fragment_maps>', 'float rib = cos(vAf * 9. + z2.b * 16.); normal = normalize(normal + mat3(viewMatrix) * vec3((z1.x - .5) * .9 + rib * .07, 0., (z1.y - .5) * .9 + rib * .07) * (1. - nat * .8));'); };
    const e = new THREE.Mesh(g, m); e.receiveShadow = true; scene.add(e); }

  /* ---------- zee: helder en turkoois bij het strand, diepblauw verderop, met schuim langs de kant ---------- */
  { const rots = ROTSEN.map(([x, z, r]) => new V3(x, z, r + .75)), g = vast(new THREE.RingGeometry(24, 298, 96, 40)); g.rotateX(-Math.PI / 2);
    const m = vast(new THREE.ShaderMaterial({ transparent: true, uniforms: { ...lU, rots: { value: rots } }, vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 w; uniform vec3 oog, rots[${rots.length}]; uniform float tijd, hoog; uniform sampler2D wk; ${KUST} const vec3 ZR = vec3(-.505, .757, .410);
        void main(){ vec2 p = w.xz; float d = kust(p) - 6., ver = length(oog - w); vec4 a = texture2D(wk, p * .035 + tijd * vec2(.008, .005)), b = texture2D(wk, p * .11 - tijd * vec2(.013, .009)), c0 = texture2D(wk, p * .012 + tijd * .002);
        vec2 q = (a.xy - .5) * .55 + (b.xy - .5) * .45 + (c0.xy - .5) * .3; q *= mix(1., .25, smoothstep(30., 220., ver)); vec3 n = normalize(vec3(q.x, 1., q.y)), v = normalize(oog - w), r = reflect(-v, n); r.y = abs(r.y);
        float f = .03 + .75 * pow(1. - max(dot(n, v), 0.), 4.), diep = clamp(d * .3, 0., 9.); vec3 k = mix(vec3(.20, .68, .64), vec3(.05, .42, .56), smoothstep(.2, 2.6, diep)); k = mix(k, vec3(.018, .19, .42), smoothstep(12., 60., d + (c0.b - .5) * 26.)); k *= .86 + .3 * a.b;
        vec3 lu = mix(vec3(.60, .83, .95), vec3(.16, .46, .88), 1. - exp(-r.y * 4.2)); vec3 c = mix(k, lu, min(f, .8)); c += vec3(1., .92, .7) * pow(max(dot(r, ZR), 0.), 220.) * 2.4;
        float s = 0., ruw = b.b * .6 + a.b * .4; for (int i = 0; i < 3; i++) { float t = fract(tijd * .09 + float(i) / 3.), waar = 7.5 * (1. - t) - .55; s += smoothstep(.62, .0, abs(d - waar + (a.b - .5) * 2.)) * smoothstep(.40, .62, ruw + .12) * sin(t * 3.1416); } s += smoothstep(.55, .0, abs(d - .15 - .35 * sin(tijd * .7 + atan(p.y, p.x) * 9.)));
        for (int i = 0; i < ${rots.length}; i++) { float e = length(p - rots[i].xy) - rots[i].z; s += smoothstep(1.1, .1, e + (ruw - .5) * 1.8 + .2 * sin(tijd + float(i))); } s += smoothstep(.70, .80, a.b * .55 + b.b * .45) * smoothstep(14., 40., d) * .45;
        s = clamp(s, 0., 1.); c = mix(c, vec3(.95, 1., 1.), s * .88); c = mix(c, vec3(.55, .77, .90), smoothstep(110., 292., ver) * .92); float dek = max(smoothstep(-.1, 2.3, d) * .5 + smoothstep(2., 9., d) * .5, s * .9) * smoothstep(-.9, .0, d); dek = max(dek, step(0., d) * .18); if (dek < .01) discard;
        gl_FragColor = vec4(c, dek * (1. - hoog)); ${NAAR} }` })); m.uniforms.wk = lU.wk; m.uniforms.tijd = tijd; m.uniforms.oog = lU.oog; m.uniforms.hoog = lU.hoog;
    const e = new THREE.Mesh(g, m); e.position.y = ZEE; e.renderOrder = -2; e.frustumCulled = false; scene.add(e); verte.push(e); }

  // bodem van de rotsen in zee, met gras erop
  ROTSEN.forEach(([x, z, r, y], i) => { B.eiland(x, y, z, r, { diep: 1.1, seg: 26, zaad: 20 + i, groen: .5 }); B.leg('rots', S.rots(i, 4), K.rotsLicht, [x, (y - .5 - 3.4) / 2, z], [r * 1.3, (y + 3.2) / 2, r * 1.3], [0, i * 1.3, 0], 1, K.rots); for (let k = 0; k < 5; k++) { const h = k * 1.26 + i, s = .5 + toeval(i * 5 + k) * .6; B.leg('rots', S.rots(k, 2), K.rotsLicht, [x + Math.cos(h) * (r + .7), ZEE - .1, z + Math.sin(h) * (r + .7)], s, [k, i, k], 1, 0x5a5a4c); } });

  /* ---------- kampvuur met boomstammen eromheen ---------- */
  for (let i = 0; i < 15; i++) { const h = i / 15 * TAU; B.leg('rots', S.rots(i % 5, 3), i % 2 ? K.steen : K.steenDonker, [Math.cos(h) * 1.45, .16, Math.sin(h) * 1.45], [.34, .28 + toeval(i) * .1, .3], [toeval(i), i, 0]); }
  B.leg('aarde' in S.SOORT ? 'aarde' : 'rots', S.vormen.rol, 0x3a2c24, [0, .05, 0], [1.35, .06, 1.35]); for (let i = 0; i < 6; i++) { const h = i / 6 * TAU; B.leg('hout', S.vormen.staaf, 0x6a452a, [Math.cos(h) * .5, .58, Math.sin(h) * .5], [.13, 1.5, .13], [Math.sin(h) * .75, 0, -Math.cos(h) * .75], 1, 0x201410); } for (let i = 0; i < 14; i++) B.leg('licht', S.rots(i % 4, 1), 0xff6a1c, [Math.cos(i * 2.4) * .8 * toeval(i), .12, Math.sin(i * 2.4) * .8 * toeval(i)], .11, [i, i, 0], 1.1);
  for (let i = 0; i < 4; i++) { const h = i / 4 * TAU + TAU / 8, c = Math.cos(h), s = Math.sin(h); B.leg('hout', S.vormen.rol, K.hout, [c * 2.65, .3, s * 2.65], [.29, 2.1, .29], [Math.PI / 2, 0, h], 1); for (const k of [-1, 1]) B.leg('hout', S.vormen.rol, 0xe2bd84, [c * 2.65 - s * k * 1.055, .3, s * 2.65 + c * k * 1.055], [.24, .012, .24], [Math.PI / 2, 0, h]); }
  Object.assign(vlammen.material, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); vlammen.material.fragmentShader = vlammen.material.fragmentShader.replace('c * v * .62, v', 'c * v * 1.5, v * .8');   // overdag: vuur dat dekt in plaats van optelt
  lamp(0, 1.2, 0, 8, 0xff8a30, 3); glans.push([0, 1.2, 0, 5, C(0xff7a26, .3)]);

  /* ---------- masten met vlaggetjes ---------- */
  // de camera blijft voor een hondenhok, want daar kijk je niet doorheen
  for (const p of poorten) if (p.soort !== 'kleed') { const l = Math.hypot(p.x, p.z), k = (l + 1.45) / l; pluk.push([p.x * k, 2.4, p.z * k, 2.75]); }
  const NP = poorten.length, vlag = zij(vast((() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.2, 0, 0, .2, 0, 0, 0, -.52, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 2, 1]); return g; })()));
  { const PA = []; for (let i = 0; i < NP; i++) { if (i === 0 || i === NP / 2) continue; const h = i / NP * TAU, x = Math.sin(h) * 15.7, z = -Math.cos(h) * 15.7, y = grond.heuvel(x, z); B.leg('glad', S.zuil, 0xf4ead6, [x, y - .1, z], [.1, 6.8, .1], null, 1, K.hout); B.leg('glad', bol, WIMPEL[i % 5], [x, y + 6.8, z], .19); botsers.push({ x, z, r: .27 }); PA.push([x, y + 6.5, z, i]); }
    PA.forEach((a, i) => { if (a[3] === NP / 2 - 1) return; const b = PA[(i + 1) % PA.length], n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / .52), pt = (f) => new V3(lerp(a[0], b[0], f), lerp(a[1], b[1], f) - Math.sin(f * Math.PI) * .95, lerp(a[2], b[2], f)), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, .25, .5, .75, 1].map(pt)), 14, .016, 4); B.leg('stof', g, 0xfaf2e0); g.dispose(); const hk = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); for (let k = 1; k < n; k++) { const q = pt(k / n); B.leg('stof', vlag, WIMPEL[(i + k) % 5], q.toArray(), 1, [toeval(k + i) * .3 - .15, hk, 0]); } }); }

  /* ---------- strandleven ---------- */
  const waaier = (() => { const l = []; for (let i = 0; i <= 9; i++) { const t = i / 9, w = .34 * Math.sin(Math.min(1, t * 1.25 + .08) * Math.PI * .86) + .02, x = t * 2.3, y = .55 * Math.sin(t * 2.1) - 1.25 * t * t * t; l.push([[x, y - .13 * (1 - t), -w], [x, y, 0], [x, y - .13 * (1 - t), w]]); } return zij(vast(S.strook(l))); })();
  const palm = (x, y, z, s, zaad, b = B) => { const h = toeval(zaad) * TAU, c = Math.cos(h) * .9, d = Math.sin(h) * .9, kr = new THREE.CatmullRomCurve3([[0, -.3, 0], [c * .35, 1.3, d * .35], [c * .8, 2.9, d * .8], [c * 1.5, 4.3, d * 1.5]].map((q) => new V3(...q))), g = new THREE.TubeGeometry(kr, 12, .15, 8); b.leg('hout', g, 0xb08a5a, [x, y, z], s, null, 1, 0x7a5a38); g.dispose(); for (let i = 0; i < 9; i++) { const q = kr.getPoint(.12 + i * .1); b.leg('hout', S.vormen.ring, 0x8a6a42, [x + q.x * s, y + q.y * s, z + q.z * s], [.155 * s, .155 * s, .3 * s], [Math.PI / 2, 0, 0]); }
    const T = [x + c * 1.5 * s, y + 4.3 * s, z + d * 1.5 * s]; for (let i = 0; i < 9; i++) b.leg('gras', waaier, [0x5fae3e, 0x7cc043, 0x4b9a3c][i % 3], T, s * (.85 + toeval(zaad + i) * .3), [0, i / 9 * TAU + toeval(i + zaad) * .3, (i % 2) * .28 - .1], 1.1); for (let i = 0; i < 3; i++) b.leg('hout', bol, 0x6b4526, [T[0] + Math.cos(i * 2.1) * .17 * s, T[1] - .15 * s, T[2] + Math.sin(i * 2.1) * .17 * s], .15 * s); if (b === B) { botsers.push({ x, z, r: .32 }); } };
  const PALM = [[.32, 2.6], [.52, 4.0], [1.25, 2.2], [1.95, 3.2], [2.62, 2.4], [3.35, 3.6], [3.55, 2.2], [4.3, 2.8], [4.95, 3.4], [5.12, 2.0], [5.75, 2.8]]; PALM.forEach(([h, d], i) => { const [x, y, z] = pos(h, d); palm(x, y, z, .85 + toeval(i + 9) * .4, i + 3); });
  const parasol = (h, d, k) => { const [x, y, z] = pos(h, d); B.leg('glad', S.vormen.staaf, 0xf4ead6, [x, y + 1.15, z], [.04, 2.5, .04], [.10, 0, .08]); const n = 10; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = [[0, .62, 0], [Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5], [Math.cos(b) * 1.5, 0, Math.sin(b) * 1.5]], g = zij(S.strook([[q[0], q[0]], [q[1], q[2]]])); B.leg('stof', g, i % 2 ? 0xfff6e4 : k, [x + .2, y + 2.05, z - .2], 1, [.10, 0, .08]); g.dispose(); } botsers.push({ x, z, r: .2 }); const t = pos(h + .055, d); B.leg('stof', S.doos(1.0, .04, 2.0, .015), k, [t[0], t[1] + .05, t[2]], 1, [0, -h, -.12]); for (const u of [-.55, 0, .55]) B.leg('stof', S.doos(1.01, .045, .18, .015), 0xfff6e4, [t[0] - Math.sin(-h) * -u, t[1] + .052, t[2] + Math.cos(h) * u], 1, [0, -h, -.12]); };
  parasol(.75, 2.9, 0xe8433a); parasol(2.25, 3.0, 0x2a86e0); parasol(3.95, 2.8, 0xf7b51e); parasol(5.45, 3.0, 0x2fae6a);
  // vier hokken op het strand, elk in de kleur van een van de dieren, met hun eigen bal
  DOEKEN.forEach((k, i) => { const h = 1.0 + i * .30 + (i > 1 ? .35 : 0), [x, y, z] = pos(h, 1.9), r = -h - Math.PI / 2, c = Math.cos(r), s = Math.sin(r), op = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c], rot = [0, r, 0], hel = .72; B.leg('hout', S.doos(1.7, 1.25, 1.7, .04), k, op(0, .5, 0), 1, rot); const sh = new THREE.Shape([[-.85, 1.1], [.85, 1.1], [0, 1.88]].map((q) => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(sh, { depth: 1.66, bevelEnabled: false }); B.leg('hout', g, k, op(0, 0, -.83), 1, rot); g.dispose();
    for (const q of [-1, 1]) B.leg('hout', S.doos(1.36, .1, 2.1, .03), i % 2 ? 0xb8432e : 0xd9b98a, op(q * .5, 1.52, 0), 1, [0, r, -q * hel]); B.leg('rots', S.doos(.8, .7, .06, .02), 0x20160e, op(0, .4, .84), 1, rot); B.leg('rots', S.vormen.rol, 0x20160e, op(0, .75, .84), [.4, .06, .4], [Math.PI / 2, 0, -r]); B.leg('glad', bol, 0xfff2da, op(0, 1.45, .86), [.13, .10, .04], rot); for (const [a, b] of [[-.15, 1.54], [-.05, 1.62], [.05, 1.62], [.15, 1.54]]) B.leg('glad', bol, 0xfff2da, op(a, b, .86), [.045, .055, .04], rot);
    B.leg('stof', bol, k, op(1.15, .15, 1.2), .2); botsers.push({ x, z, r: 1.05 }); });
  // botten, tennisballen, schelpen en zeesterren
  for (let i = 0; i < 30; i++) { const h = toeval(i + 900) * TAU, d = 1 + toeval(i + 940) * 4.6, [x, y, z] = pos(h, d), a = toeval(i + 5) * TAU, c = Math.cos(a), s = Math.sin(a); if (i % 5 === 0) { B.leg('glad', S.vormen.staaf, 0xfff4dc, [x, y + .08, z], [.06, .5, .06], [Math.PI / 2, 0, a]); for (const q of [-1, 1]) for (const w of [-1, 1]) B.leg('glad', bol, 0xfff4dc, [x - s * q * .27 + c * w * .065, y + .08, z + c * q * .27 + s * w * .065], .09); } else if (i % 5 === 1) B.leg('stof', bol, 0xc8e030, [x, y + .11, z], .13); else if (i % 5 === 2) for (let k = 0; k < 5; k++) B.leg('stof', bol, 0xf07a3a, [x + Math.cos(a + k * TAU / 5) * .13, y + .03, z + Math.sin(a + k * TAU / 5) * .13], [.15, .04, .06], [0, -(a + k * TAU / 5), 0]); else B.leg('glad', S.vormen.kegel, [0xffd9c0, 0xfff0e0][i % 2], [x, y + .05, z], [.09, .2, .07], [1.3, a, 0]); }
  // pootafdrukken in het zand
  { const l = [], sp = (h0, h1, d0, d1) => { const n = Math.round(Math.abs(h1 - h0) * 30 / .62); for (let i = 0; i < n; i++) { const f = i / n, h = lerp(h0, h1, f), d = lerp(d0, d1, f) + (i % 2 ? .2 : -.2), [x, y, z] = pos(h, d), b = pos(h, d + .3); l.push([x, y, z, -h + (h1 > h0 ? Math.PI : 0), Math.atan2(y - b[1], .3), h]); } }; sp(.1, 1.0, 3.6, 4.6); sp(2.9, 2.0, 4.2, 3.4); sp(3.1, 4.3, 4.0, 4.8); sp(6.1, 4.7, 3.4, 4.6);
    const t = tl(64, (k) => { k.fillStyle = '#5a3c1c'; const e = (x, y, a, b) => { k.beginPath(); k.ellipse(x, y, a, b, 0, 0, TAU); k.fill(); }; e(32, 42, 13, 11); e(14, 27, 5.5, 8); e(25, 15, 5.5, 8); e(39, 15, 5.5, 8); e(50, 27, 5.5, 8); }), m = new THREE.InstancedMesh(vast(new THREE.PlaneGeometry(.36, .36).rotateX(-Math.PI / 2)), vast(new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })), l.length), hel = new THREE.Quaternion(), as = new V3(); l.forEach(([x, y, z, r, k, h], i) => { o3.position.set(x, y + .05, z); o3.scale.setScalar(1); o3.rotation.set(0, r, 0); hel.setFromAxisAngle(as.set(Math.sin(h), 0, -Math.cos(h)), -k); o3.quaternion.premultiply(hel); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); }); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); }
  // steiger met een roeiboot
  { const h = 2.02 + Math.PI, c = Math.cos(h), s = Math.sin(h), R = randOp(h), op = (a, y, b) => [c * (R + a) - s * b, y, s * (R + a) + c * b]; for (let i = 0; i < 26; i++) B.leg('hout', S.doos(.42, .09, 1.9, .03), K.hout, op(6.6 + i * .46, -.55, 0), 1, [0, -h, 0], .85 + toeval(i) * .3); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) B.leg('hout', S.zuil, K.houtDonker, op(7 + i * 2.2, -4, k * .98), [.12, 4.1 + (i % 2) * .45, .12]);
    const [x, , z] = op(15, 0, 2.5), rij = []; for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1, w = .78 * Math.pow(1 - Math.pow(Math.abs(u), 2.6), .6) + .02, l = []; for (let j = 0; j <= 6; j++) { const v = j / 6 * 2 - 1; l.push([u * 1.9, .55 * Math.pow(Math.abs(v), 2.2) + .18 * u * u - .25, v * w]); } rij.push(l); } const g = zij(S.strook(rij)); B.leg('hout', g, 0xe8433a, [x, ZEE + .12, z], 1, [0, -h + .2, 0], 1, 0xfff2da); g.dispose(); for (const u of [-.7, .5]) B.leg('hout', S.doos(.3, .06, 1.2, .02), K.hout, [x + Math.cos(h - .2) * u, ZEE + .36, z + Math.sin(h - .2) * u], 1, [0, -h + .2, 0]); }

  /* ---------- vuurtoren, op de plek van de tempel ---------- */
  { const t = TEMPEL, b = S.bouwer(), y0 = 3.2; b.eiland(t.x, y0, t.z, t.r, { diep: 9, seg: 48, zaad: 50, groen: .8 }); for (let i = 0; i < 26; i++) { const h = i / 26 * TAU, s = 2.2 + toeval(i) * 2.4; b.leg('rots', S.rots(i % 5, 2), i % 2 ? K.rots : K.rotsLicht, [t.x + Math.cos(h) * (t.r - .6), -.6 + toeval(i + 4) * .8, t.z + Math.sin(h) * (t.r - .6)], [s, s * 1.1, s], [i, i * 2, i], 1, 0x6a6456); }
    const N = 6, H = 19, r = (f) => lerp(4.1, 2.5, Math.pow(f, .8)); for (let i = 0; i < N; i++) { const a = i / N, c = (i + 1) / N; b.leg('glad', S.draai([[r(a), 0], [r((a + c) / 2), H / N / 2], [r(c), H / N]], 40), i % 2 ? 0xfaf4e8 : 0xdc3b30, [t.x, y0 + a * H, t.z]); } b.leg('steen', S.draai([[0, 1.3], [4.4, 1.3], [4.5, 1.1], [4.8, 0]].reverse(), 40), K.steen, [t.x, y0 - .1, t.z]);
    const T = y0 + H; b.leg('steen', S.draai([[2.4, -.5], [3.5, 0], [3.5, .3], [0, .3]], 40), 0xfaf4e8, [t.x, T, t.z]); for (let i = 0; i < 16; i++) { const h = i / 16 * TAU; b.leg('ijzer', S.vormen.staaf, 0x3a4450, [t.x + Math.cos(h) * 3.35, T + .8, t.z + Math.sin(h) * 3.35], [.05, 1.1, .05]); } for (const y of [.85, 1.35]) b.leg('ijzer', S.vormen.ring, 0x3a4450, [t.x, T + y, t.z], [3.35, 3.35, .8], [Math.PI / 2, 0, 0]);
    b.leg('licht', S.vormen.rol, 0xfff0b8, [t.x, T + 1.5, t.z], [1.7, 2.4, 1.7], null, 1.25); for (let i = 0; i < 8; i++) { const h = i / 8 * TAU; b.leg('ijzer', S.vormen.staaf, 0x3a4450, [t.x + Math.cos(h) * 1.75, T + 1.5, t.z + Math.sin(h) * 1.75], [.08, 2.5, .08]); } b.leg('glad', S.draai([[2.3, 0], [2.2, .2], [1.5, 1.2], [.4, 1.8], [.15, 2.6], [0, 2.7]], 36), 0xdc3b30, [t.x, T + 2.7, t.z]); b.leg('goud', bol, K.goud, [t.x, T + 5.5, t.z], .32);
    b.leg('hout', S.doos(1.8, 3, .3, .06), 0x2f6f9a, [t.x, y0 + 2.6, t.z + 4.05]); for (const [y, k] of [[7.5, 3.6], [12.4, 3.15], [16.6, 2.85]]) b.leg('rots', S.vormen.rol, 0x24425a, [t.x, y0 + y, t.z + k - .12], [.6, .4, .6], [Math.PI / 2, 0, 0]);
    b.leg('hout', S.doos(5, 3, 4, .06), 0xfaf4e8, [t.x + 7.6, y0 + 1.4, t.z + 1]); b.dak([t.x + 7.6, y0 + 2.9, t.z + 1], { b: 5.8, d: 5, h: 1.9, stap: .4, rijen: 5 }); b.leg('hout', S.doos(1.1, 2, .14, .04), 0x2f6f9a, [t.x + 7.6, y0 + 1, t.z + 3.02]); for (const k of [-1, 1]) b.leg('rots', S.doos(.8, .8, .12, .04), 0x24425a, [t.x + 7.6 + k * 1.6, y0 + 1.6, t.z + 3.01]);
    for (let i = 0; i < 7; i++) { const h = i / 7 * TAU + .9, x = t.x + Math.cos(h) * 11, z = t.z + Math.sin(h) * 11; if (Math.hypot(x - t.x - 7.6, z - t.z - 1) > 5 && z < t.z + 9) b.boom(x, y0, z, 1.4, i, THEMA.bomen[i % 5]); } palm(t.x - 7, y0, t.z + 8, 1.5, 44, b); palm(t.x + 5, y0, t.z + 10.5, 1.3, 47, b); zetNeer(b, false); }

  /* ---------- groene bergen en eilandjes in de verte ---------- */
  { const berg = (px, pz, r, h, zaad) => { const g = new THREE.CylinderGeometry(.02, 1, 1, 64, 30, true).translate(0, .5, 0), q = g.attributes.position, c = [], k = new THREE.Color(), gr = new THREE.Color(0x5c9a48), gd = new THREE.Color(0x3f7f45), ro = new THREE.Color(0x93897c), za = new THREE.Color(0xe6cf9a); for (let i = 0; i < q.count; i++) { const y = q.getY(i), a = i % 65 / 64 * TAU, ca = Math.cos(a), sa = Math.sin(a), n = ruis3(ca * 2 + zaad, y * 2, sa * 2 + zaad) - .5, n2 = Math.abs(ruis3(ca * 5 + zaad, y * 4, sa * 5) - .5), w = Math.pow(1 - y, 1.25) * r * (1 + n * .9 * (1 - y * .4) - n2 * .5), yy = y * h * (1 + n * .25 * Math.sin(y * 3.1)); q.setXYZ(i, ca * w, yy, sa * w); k.copy(gd).lerp(gr, klem(.5 + n * 2 - n2)).lerp(ro, zacht(.55, .8, y + n * .5) * .9).lerp(za, 1 - zacht(.5, 2.2, yy)); c.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); S.las(g); vast(g); const m = new THREE.Mesh(g, bm); m.position.set(px, ZEE - .4, pz); scene.add(m); verte.push(m); }, bm = S.mat('rots', { vertexColors: true, roughness: .95 });
    berg(VULKAAN.x - 20, VULKAAN.z - 30, 58, 50, 3); berg(VULKAAN.x + 24, VULKAAN.z - 62, 44, 28, 8); berg(130, -150, 60, 34, 12); berg(-205, 70, 55, 30, 17); berg(-140, 175, 60, 26, 21); berg(215, -40, 40, 20, 25);
    const b = S.bouwer(), dicht = [[ARENA, 22], [PODIUM, 26], [VUURPLEK, 16], [TORENPLEK, 22], [TEMPEL, 28]]; for (let i = 0; i < 9; i++) { const h = i * 2.4 + .6, a = 58 + toeval(i + 410) * 55, x = Math.cos(h) * a, z = Math.sin(h) * a; if (dicht.some(([q, r]) => Math.hypot(x - q.x, z - q.z) < r)) continue; const r = 4 + toeval(i + 3) * 3; b.leg('sneeuw', bol, 0xf0d8a4, [x, ZEE - .2, z], [r, 1.0, r * .8]); b.leg('gras', bol, 0x7cb84a, [x, ZEE + .2, z], [r * .6, 1.0, r * .5]); palm(x, ZEE + .9, z, 1.1, i + 60, b); if (i % 2) palm(x + 1.2, ZEE + .8, z + .8, .85, i + 80, b); }
    // de eilandjes van de spellen staan op rotsen in zee
    for (const [q, r, y] of [[VUURPLEK, 3.4, 8], [PODIUM, 6, 5.4], [ARENA, 9.5, -.2], [TORENPLEK, 6.6, -1]]) { const z = q.z - (q === PODIUM ? 8.6 : 0); for (let i = 0; i < 9; i++) { const h = i / 9 * TAU, s = r * (.42 + toeval(i + r) * .22); b.leg('rots', S.rots(i % 5, 3), i % 2 ? K.rots : K.rotsLicht, [q.x + Math.cos(h) * r * .72, ZEE + .1, z + Math.sin(h) * r * .72], [s, Math.min(s * (.8 + toeval(i * 3 + r)), Math.max(.5, y + 1.5)), s], [i, i * 2, 0], 1, 0x6a6456); } b.leg('rots', S.rots(2, 4), K.rotsLicht, [q.x, (ZEE - 2 + y) / 2, z], [r * .82, (y + 3.6) / 2, r * .82], [0, r, 0], 1, K.rots); }
    // zeilbootjes
    for (const [x, z, k, r] of [[-36, -62, 0xe8433a, .5], [52, 34, 0x2a86e0, 2.2], [-62, 20, 0xf7b51e, 1.2], [30, -88, 0xffffff, -.4], [26, 74, 0x2fae6a, 3]]) { const c = Math.cos(r), s = Math.sin(r), op = (a, y, d) => [x + a * c + d * s, ZEE + y, z - a * s + d * c]; b.leg('hout', bol, 0xfaf4e8, op(0, .15, 0), [2.6, .8, .95], [0, r, 0], 1, k); b.leg('hout', S.doos(3.6, .1, 1.2, .04), K.hout, op(0, .86, 0), 1, [0, r, 0]); b.leg('hout', S.vormen.staaf, K.houtDonker, op(.3, 3.7, 0), [.07, 6, .07]); for (const [p0, kk] of [[[[.15, 1.3], [-2.4, 1.5], [.15, 6.5]], 0xfffaf0], [[[.5, 1.4], [2.4, 1.3], [.5, 5.6]], k]]) { const q = p0.map(([a, y]) => [a, y, 0]), m = [(q[0][0] + q[1][0]) / 2, 2.6, .5], g = zij(S.strook([[q[0], q[1]], [[q[0][0], 3.6, .12], m], [q[2], q[2]]])); b.leg('stof', g, kk, op(0, 0, 0), 1, [0, r, 0]); g.dispose(); } }
    zetNeer(b, false); }
  return { verte };
}

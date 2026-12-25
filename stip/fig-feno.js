// Feno, de feniks-krijger: roofvogelkop, kuif van vlamveren, bronzen zonneplaat, vleugels en staart waarvan de punten gloeien als kolen. Vorm: bron/feno.py.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-feno-lijf.js'), haal('./figuur.js')]);
// stoffen: 0 lijfveren, 1 grote veren (voet, midden, punt), 3 goud (snavel, klauwen), 4 poten, 5 oog, 6 bek, 7 donker, 8 brons, 9 zon, 10 leer, 11 doek, 12 gouden rand
export const LAK = {
  vuur: ['Vuur', 0, 0xf03c0c, {}],
  blauw: ['Blauw vuur', 200, 0x1c5ae0, { 0: [0x1450e0, 0x34b4ff, 0xb8f4ff], 1: [0x1444d8, 0x209cff, 0xa8f8ff], 9: [0xffb020] }],
  smaragd: ['Smaragd', 150, 0x12a060, { 0: [0x0c9a58, 0x5cdc70, 0xf0ffa0], 1: [0x0a8850, 0x30cc60, 0xe8ff50], 9: [0xff7a20] }],
  as: ['As en gloed', 300, 0x3a3640, { 0: [0x3c3844, 0x6a5a64, 0xff9a40], 1: [0x3a3440, 0xc0300c, 0xffa020], 9: [0xff6a10] }],
  zonlicht: ['Zonlicht', 450, 0xf4d9a0, { 0: [0xffcc60, 0xfff0c0, 0xffffff], 1: [0xffc850, 0xfff0c0, 0xff9020], 9: [0x30d0ff] }]
};
export const ONDERDELEN = {
  huid: { naam: 'Kleur', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  doek: { naam: 'Lendendoek', kleur: true, keuzes: { zee: ['Zee', 0, 0x0c8ca4], paars: ['Paars', 50, 0x6a28c0], nacht: ['Nacht', 100, 0x24368c], wijn: ['Wijn', 150, 0xa0183c] } },
  harnas: { naam: 'Harnas', kleur: true, keuzes: { goud: ['Goud', 0, 0xffb428], staal: ['Staal', 100, 0xb4c2d0], zwart: ['Zwart', 150, 0x34303c], brons: ['Brons', 200, 0xc87038] } },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { ijs: ['IJs', 0, 0x18b4f0], goud: ['Goud', 100, 0xffb010], groen: ['Groen', 100, 0x70e040], robijn: ['Robijn', 150, 0xff3030] } }
};
const HK = .58, dicht = { wacht: .9, hallo: .85, lopen: 1.05, ren: .62, struikel: .3, juich: -.02, sprong: .05, salto: .7, duik: .55, vlieg: 0, duw: .4, val: 0, sip: 1.35 };
let as = null, qv = null;
export const maak = (THREE) => { as = new THREE.Vector3(); let vouw2 = 1.0, dk = 0, dv = 0, wv = 0; return maakFiguur(THREE, LIJF, { id: 'feno', LAK, ONDERDELEN, kleurVan: { doek: [[11, 'uA']], harnas: [[8, 'uA']], ogen: [[5, 'uA']] },
  stof: { 0: { k: [0xe82408, 0xff8c14, 0xffc444], ruw: .6 }, 1: { k: [0xe01c08, 0xff6a08, 0xffca2c], ruw: .5, lak: .12 }, 3: { k: [0xff9c10, 0xd05808], ruw: .3, lak: .7 }, 4: { k: [0xffa020], ruw: .5, lak: .25 }, 5: { soort: 'oog', k: [0x18b4f0, 0xffffff], ruw: .08, lak: 1 }, 6: { k: [0xc02c40], ruw: .45 }, 7: { k: [0x120608], ruw: .5 },
    8: { soort: 'metaal', k: [0xffc030], ruw: .26, metaal: .42, lak: .8, sterk: .2 }, 9: { k: [0x20d0f0], ruw: .25, gloed: .55, lak: 1 }, 10: { soort: 'leer', k: [0x6a3018], ruw: .6, sterk: .3 }, 11: { soort: 'stof', k: [0x0c8ca4], ruw: .8, sterk: .4 }, 12: { soort: 'metaal', k: [0xffe490], ruw: .26, metaal: .45, sterk: .2 } },
  // grote veren: drie kleuren van voet naar punt, een schacht, baarden schuin naar buiten en een gloeiende punt
  glsl: `p /= .9; if (mi == 0) { vec2 c = p.y > 1.50 ? vec2(0., -.02) : p.x > .24 - .03 * step(p.y, 1.25) && p.y > .9 ? vec2(.31, -.015) : p.y < .95 ? vec2(.118, 0.) : vec2(0.); float R = p.y > 1.50 ? 14. : c.x > .2 ? 7. : c.x > .1 ? 10. : 16.; vec2 q = vec2(atan(p.x - c.x, p.z - c.y) / 6.2832 * R, p.y * 13.); float rij = floor(q.y), fy = fract(q.y), x1 = fract(q.x + .5 * mod(rij, 2.)) - .5, x2 = fract(q.x + .5 * mod(rij + 1., 2.)) - .5, c1 = 2.6 * x1 * x1, d = fy - c1; if (d < 0.) d = fy + 1. - 2.6 * x2 * x2;
      // grote zachte schubveren; het gezicht blijft glad
      float f = clamp(1.4 - length(fwidth(vR)) * 40., 0., 1.) * (p.y > 1.60 ? smoothstep(.03, -.05, p.z) : 1.); K *= mix(1., mix(1.16, .84, smoothstep(.0, .8, d)), f); K = mix(K, K * vec3(1.05, 1.35, 1.1) + vec3(.03, .02, 0.), smoothstep(.22, .0, d) * f * .6); }
    if (mi == 1) { float q = vT, w = abs(vD - .5) * 2.; K = q < .5 ? mix(uA[1], uB[1], smoothstep(.0, .5, q)) : mix(uB[1], uC[1], smoothstep(.45, .92, q)); float s = smoothstep(.12, .03, w), baard = sin((q * 13. - w * 1.8) * 6.2832) * clamp(1.3 - fwidth(q * 13.) * 2., 0., 1.); K *= .97 + .04 * baard; K *= 1. + .16 * s; K *= mix(1., .80, smoothstep(.70, 1., w) * (1. - q)); bult = baard * .3 + s; bultK = .0010; float kool = smoothstep(.6, .98, q); licht += .06 + kool * .20; mr.x = .5; }
    if (mi == 4 && p.y > .15 && p.y < .55) { float b = fract(p.y * 13.), v = smoothstep(-.03, .015, p.z); K *= mix(1., mix(.72, 1.1, smoothstep(.0, .22, b)), v); bult = smoothstep(.0, .3, b) * v; bultK = .003 * v; }`,
  oog: [.0648, 1.5894, .0540], pupil: [1, .38, .80, .25], lid: .0585, kopMaat: 2.14, handMaat: 1.3, krul: { y: .208, z: .012, s: .17, rx: .05 }, hoed: { y: .185, z: -.02, s: .95 }, wijd: .24, beenWijd: .06, benen: [.378, .3825], vouw: .34, stug: 1.1, ouder: { slag: 'vleugel' }, dubbel: ['slag'], duikY: .40,
  grond: [['voet', 0, -.0945, -.16], ['voet', 0, -.0945, .31], ['voet', .09, -.0945, .24], ['voet', -.09, -.0945, .24], ['knie', 0, -.03, .06]], staart: { wacht: [.04, .06, .06, .0, -.10], sip: [-.05, .02, .06, .06, .05] },
  houdingen: {
    // trots: borst vooruit, kin omhoog, een vuist in de zij en de andere hand open
    wacht: ({ t, sin, w, bw }) => { const a = sin(t * 1.9), k = sin(t * .5); return { op: 0, heup: [-.02, .20, .09], borst: [-.08 + .022 * a, -.12, -.13], hals: [.06, -.02, 0], hoofd: [.02 - .014 * a, -.10 + .18 * k, .05 + .03 * k], L: [.30, w + .52, -1.35, -1.25], R: [-.30 + .04 * a, w + .22, -.30, -1.05], hv: [.3, .3, -.1, .1], bL: [-.04, bw + .08, .06, .0], bR: [-.22, bw + .20, .36, .04], kijk: [k * .14, 0] }; },
    juich: ({ t, sin, cos, max, lerp, w, bw, TAU }) => { const f = (t * 1.1) % 1, j = max(0, sin(f * TAU)), b = max(0, -sin(f * TAU)); return { op: .34 * j, heup: [.08 * b - .05 * j, .12 * sin(t * 2.2), 0], borst: [.10 * b - .22 * j, .1 * sin(t * 3), 0], hals: [-.1 * j, 0, 0], hoofd: [-.20 * j, 0, .05 * sin(t * 4)], L: [lerp(-.7, -2.35, j), w + .45, 0, lerp(-1.7, -.25, j)], R: [lerp(-.7, -2.35, j), w + .45, 0, lerp(-1.7, -.25, j)], hv: [-.3, 0, -.3, 0], bL: [-.35 * b - .5 * j, bw, .7 * b + 1.0 * j, .7 * j], bR: [-.35 * b + .15 * j, bw, .7 * b + .5 * j, 1. * j] }; }
  },
  los({ bij, t, dt, S, ren, waai, krul, zij, fase, plat, sin, cos, max, TAU }) {
    const st = 1 - Math.exp(-dt * 8), klap = S === 'vlieg' ? .30 * sin(t * 7 - .9) : S === 'juich' ? .16 * sin(t * 9 - .8) : S === 'sprong' || S === 'val' ? .30 * sin(t * 12 - .9) : ren ? .06 * sin(fase * TAU * 2 - .8) : .03 * sin(t * 1.5 - .7); vouw2 += ((dicht[S] ?? 1) - vouw2) * st;
    for (const [z, s] of [['L', 1], ['R', -1]]) { as.set(Math.sin(HK), 0, Math.cos(HK) * s); bij['slag' + z].quaternion.setFromAxisAngle(as, klap - vouw2 + krul * .3); }
    // de lendendoek hangt recht omlaag en wijkt voor het voorste been
    const been = Math.min(bij.dijL.rotation.x, bij.dijR.rotation.x), doel = plat ? (S === 'duik' ? -.02 : -.4) : Math.min(-bij.heup.rotation.x * .8, been * .92 + .06) - (plat ? 0 : waai * .10) + .03 * sin(t * 1.7); dv += (-120 * (dk - doel) - 13 * dv) * Math.min(dt, .03); dk += dv * Math.min(dt, .03); bij.doek1.rotation.set(dk, 0, zij * .3); bij.doek2.rotation.set(-dk * .35 + .05 * sin(t * 2.1 + 1) + waai * .12 * sin(fase * TAU * 2), 0, zij * .3); bij.doek3.rotation.set(-dk * .25 + .06 * sin(t * 2.1 + .2) + waai * .2 * sin(fase * TAU * 2 - 1), 0, zij * .3);
  } }); };

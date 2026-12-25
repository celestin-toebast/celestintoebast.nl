// Kwaak, de kikker-samoerai: laag en gedrongen, gelakt harnas met koord, strohoed op de rug, houten zwaard. Zijn keel bolt op en neer. Vorm: bron/kwaak.py.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-kwaak-lijf.js'), haal('./figuur.js')]);
// stoffen: 0 huid (rug, buik, vlekken), 1 rode lak (plaat, koord), 2 zwarte lak, 3 koord, 4 stro, 5 oog, 6 bek, 7 donker, 8 goud, 9 hout, 10 stof, 11 tong, 12 zuignap
export const LAK = {
  groen: ['Vijvergroen', 0, 0x3f9a26, {}],
  blauw: ['Regenblauw', 150, 0x1c78d0, { 0: [0x1668c4, 0xe4eef0, 0x0a1c50], 12: [0xf0a030] }],
  oranje: ['Lava', 200, 0xe8601a, { 0: [0xe2540e, 0xf8dc98, 0x2a0c08], 12: [0xffd060] }],
  paars: ['Moeras', 250, 0x6a3ca0, { 0: [0x5a2f94, 0xd8cce8, 0x1c0a38], 12: [0x90e060] }],
  goud: ['Goudkikker', 400, 0xf0b81c, { 0: [0xf2b010, 0xfff0c0, 0x16120c], 12: [0x2a2018] }]
};
export const ONDERDELEN = {
  huid: { naam: 'Kleur', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  harnas: { naam: 'Harnas', kleur: true, keuzes: { rood: ['Rood', 0, 0xe01c12], nacht: ['Nacht', 100, 0x1c4a9c], jade: ['Jade', 150, 0x0c8c68], wit: ['Wit', 250, 0xf4eee0] } },
  koord: { naam: 'Koord', kleur: true, keuzes: { creme: ['Crème', 0, 0xf2e2b4], goud: ['Goud', 50, 0xe8a020], paars: ['Paars', 100, 0x7a3cb4], turkoois: ['Turkoois', 100, 0x28b0a8] } },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { goud: ['Goud', 0, 0xffa808], rood: ['Rood', 100, 0xf03818], groen: ['Groen', 100, 0x90e030] } }
};
export const maak = (THREE) => { let hd = 0, hv = 0, kw = 0, kv = 0, zw = 0; return maakFiguur(THREE, LIJF, { id: 'kwaak', LAK, ONDERDELEN, kleurVan: { harnas: [[1, 'uA']], koord: [[3, 'uA'], [1, 'uB']], ogen: [[5, 'uA']] },
  stof: { 0: { k: [0x4cb81c, 0xf6eeb0, 0x1a7a2c], ruw: .5, lak: .14 }, 1: { k: [0xe01c12, 0xe4d2a4], ruw: .3, lak: 1 }, 2: { k: [0x241f3a], ruw: .3, lak: 1 }, 3: { soort: 'stof', k: [0xf2e2b4], ruw: .8, sterk: .3 }, 4: { k: [0xeec060, 0xc88c38], ruw: .82 }, 5: { soort: 'oog', k: [0xffa808, 0xfffaf0], ruw: .06, lak: 1 }, 6: { k: [0x5c1420], ruw: .45, lak: .4 }, 7: { k: [0x0a120a], ruw: .4 },
    8: { soort: 'metaal', k: [0xffc848], ruw: .26, metaal: .95 }, 9: { soort: 'hout', k: [0x9a5c28], ruw: .5, lak: .35, maat: 1.4, sterk: .5 }, 10: { soort: 'stof', k: [0x2c2748], ruw: .85, sterk: .4 }, 11: { k: [0xd85a68], ruw: .4, lak: .5 }, 12: { k: [0xc8f060], ruw: .35, lak: .7 } },
  glsl: `if (mi == 0) { float rug = 1. - smoothstep(.15, .6, vT), n = vn(vec3(p.x, vR.yz) * 9. + 3.) * .9 + vn(vR * 22.) * .1, v = smoothstep(.56, .585, n) * rug, r = smoothstep(.30, .56, n) * (1. - v) * rug; K = mix(K, K * vec3(1.25, 1.14, .9), r * .6); K = mix(K, uC[0], v * .88);
      vec3 wc = vR * 30. + .5 * vn(vR * 7.), wf = fract(wc) - .5; float wr = hs(floor(wc)), w = smoothstep(.0, .22, .10 + .32 * wr * wr - length(wf + (wr - .5) * .2)), w2 = vn(vR * 190.), f = clamp(1.4 - length(fwidth(vR)) * 110., 0., 1.); K *= .92 + .14 * vn(vR * 7.) + .05 * w * f * rug; bult = w * rug; bultK = .0014 * f; mr.x += .10 * (w2 - .4) * f; }
    // gelakte platen: bovenin elke rij koordjes, daaronder een donkere naad en de glanzende lak
    if (mi == 1) K = uA[1];
    if (mi == 1 && vT < .79 || mi == 1 && vT > .81) { float yy = vR.y / 1.08, X = abs(vR.x) / 1.08, f = yy < .822 ? (.8 - yy) / .13 : X > .325 ? (1.262 - yy) / .098 : (1.105 - yy) / .092, h = yy > .822 && X < .325 ? atan(vR.x, vR.z) * 14. / 6.2832 : vD * 14.; f = fract(max(f, 0.)); vec2 q = vec2((fract(h) - .5) * (yy > .822 ? .115 : .114), (f - .30) * (yy < .822 ? .13 : .095)); float l = length(vec2(q.x, max(abs(q.y) - .012, 0.))), e = max(fwidth(l), .0008), kk = smoothstep(.0125 + e, .0125 - e, l); K *= mix(.86, 1.14, smoothstep(.2, 1., f)); K = mix(K, uB[1], kk); mr.x = mix(mr.x, .8, kk); mr.z = 1. - kk; bult = smoothstep(.016, .008, l); bultK = .003; }
    
    if (mi == 4) { vec3 c = vR - vec3(0., 1.323, -.243); float a2 = atan(c.x, c.y), str = sin(a2 * 40.), ring = sin(vT * 50.3); K = mix(K, uB[4], smoothstep(.0, 1., -ring * .5 + .1) * .7); K *= .96 + .07 * str * clamp(1.4 - fwidth(a2 * 40.), 0., 1.); K = mix(K, K * .72, smoothstep(.35, .0, vT)); bult = str * .5; bultK = .0014; }`,
  oog: [.1793, 1.6848, .0562], pupil: [.72, .33, .78, .2], lid: .110, kopMaat: 1.18, handMaat: 1.34, krul: { y: .205, z: .065, s: .31, rx: 0 }, hoed: { y: .25, z: -.05, s: 1.3, diep: .6 }, wijd: .20, beenWijd: .12, benen: [.380, .341], duikY: .43, wiegel: 1.3, stug: .5,
  ouder: { keel: 'hoofd', rokv: 'heup', rokz: 'heup', hoedr: 'borst', zwaard: 'heup' }, dubbel: ['rokv', 'rokz'], grond: [['voet', 0, -.112, -.09], ['voet', 0, -.112, .345], ['voet', .13, -.112, .26], ['voet', -.13, -.112, .26], ['voet', .14, -.112, .19], ['voet', -.14, -.112, .19], ['knie', 0, -.02, .11]],
  houdingen: {
    // diep door de knieën, een hand open naar voren, de andere bij het gevest van het zwaard
    wacht: ({ t, sin }) => { const a = sin(t * 1.7), k = sin(t * .45), d = .04 * a; return { op: 0, heup: [.10, .22, 0], borst: [.12 + .02 * a, -.05, 0], hals: [-.04, -.08, 0], hoofd: [-.16 - .015 * a, -.10 + .16 * k, .03 * k], L: [-.42, .30, -.55, -1.20], R: [-.95 + .04 * a, .42, -.25, -.75], hv: [.1, .1, -.55, 0], bL: [-.92 - d, .46, 1.42 + 2 * d, 0], bR: [-.62 - d, .56, 1.30 + 2 * d, 0], kijk: [k * .12, 0] }; },
    // eerst diep door de knieën, dan heel hoog springen
    juich: ({ t, sin, max, lerp, TAU }) => { const f = (t * .95) % 1, j = Math.pow(max(0, sin(f * TAU)), .8), b = max(0, -sin(f * TAU)); return { op: .78 * j, heup: [.12 * b - .05 * j, .10 * sin(t * 2), 0], borst: [.20 * b - .16 * j, 0, 0], hoofd: [-.20 * b + .10 * j, 0, .05 * sin(t * 3)], L: [lerp(-.3, -2.5, j), .42 + .3 * j, 0, lerp(-1.3, -.35, j)], R: [lerp(-.3, -2.5, j), .42 + .3 * j, 0, lerp(-1.3, -.35, j)], hv: [-.3, 0, -.3, 0], bL: [lerp(-1.25 * b - .1, .25, j), .50, lerp(2.0 * b + .16, .55, j), 1.0 * j], bR: [lerp(-1.25 * b - .1, -.9, j), .50, lerp(2.0 * b + .16, 1.75, j), .9 * j] }; },
    // lange lage sprongpassen
    sprong: ({ H, w }) => ({ y: H + .05, heup: [.25, .10, 0], borst: [.12, -.10, 0], hoofd: [-.32, 0, 0], L: [-1.3, .55, 0, -.5], R: [-1.7, .55, 0, -.4], hv: [-.3, 0, -.3, 0], bL: [-1.25, .45, 2.05, .8], bR: [.75, .22, .55, 1.6] }),
    val: ({ H, t, sin }) => ({ y: H + .13, heup: [.2, 0, 0], borst: [.20, .2 * sin(t * 9), 0], hoofd: [-.2, 0, .2 * sin(t * 11)], L: [-1.7 + .5 * sin(t * 15), 1, 0, -.5], R: [-1.4 - .5 * sin(t * 13), 1, 0, -.5], bL: [-.9 + .45 * sin(t * 14), .4, 1.1, .6], bR: [.1 - .45 * sin(t * 14), .4, 1.1, .8] }),
    salto: ({ H }) => ({ y: H + .08, heup: [.35, 0, 0], borst: [.42, 0, 0], hals: [.1, 0, 0], hoofd: [.1, 0, 0], L: [-.95, .25, -.3, -1.1], R: [-.95, .25, -.3, -1.1], bL: [-1.45, .42, 2.2, .5], bR: [-1.45, .42, 2.2, .5] })
  },
  los({ bij, t, dt, S, ren, waai, krul, zij, fase, plat, sin, TAU }) {
    // de keel: rustig op en neer, bij juichen en duwen een grote bol
    const adem = .5 + .5 * sin(t * 1.7), kd = S === 'juich' || S === 'duw' ? .62 + .1 * sin(t * 14) : ren ? .12 + .12 * sin(t * 9) : .05 + .26 * adem * adem; kv += (-90 * (kw - kd) - 11 * kv) * Math.min(dt, .03); kw += kv * Math.min(dt, .03); bij.keel.scale.set(1 + kw * .55, 1 + kw * 1.1, 1 + kw * .75);
    // de rokplaten gaan met de dijen mee
    for (const [z, s] of [['L', 1], ['R', -1]]) { const d = bij['dij' + z].rotation, v = Math.min(0, d.x); bij['rokv' + z].rotation.set(v * .86 + waai * .10 * sin(fase * TAU * 2), 0, d.z * .55 + zij * .15); bij['rokz' + z].rotation.set(d.x * .42, 0, s * (.10 + Math.abs(d.z) * .62 + Math.max(0, -d.x) * .16 + waai * .15) + zij * .2); }
    const v = Math.min(bij.dijL.rotation.x, bij.dijR.rotation.x), w = Math.max(bij.dijL.rotation.x, bij.dijR.rotation.x); bij.doek1.rotation.set(plat ? -.1 : Math.min(-bij.heup.rotation.x, w * .8) + .05 * sin(t * 1.9) + waai * .2 * sin(fase * TAU * 2), 0, zij * .5); bij.doek2.rotation.set(.08 * sin(t * 1.9 - .9) - krul * .4, 0, zij * .5);
    // de hoed wipt na en hangt bij het vliegen plat op de rug
    const hdoel = -krul * .28 + waai * .16 * (1 + .5 * sin(fase * TAU * 2)); hv += (-110 * (hd - hdoel) - 9 * hv) * Math.min(dt, .03); hd += hv * Math.min(dt, .03); bij.hoedr.rotation.set(hd, 0, zij * .25 + .012 * sin(t * 1.7)); zw += ((plat ? -1.25 : 0) - zw) * (1 - Math.exp(-dt * 10)); bij.zwaard.rotation.set(zw - krul * .12 + waai * .06 * sin(fase * TAU * 2), 0, zij * .1 + .05);
  } }); };

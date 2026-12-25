// Beuk, de neushoorn-bokser: kampioen met pantserhuid, een gehavende hoorn en rode bokshandschoenen. Vorm in fig-beuk-lijf.js (gegenereerd met bron/beuk.py), motor in figuur.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-beuk-lijf.js'), haal('./figuur.js')]);
// stoffen: 0 huid (tint = lichte buik en snuit, tint2 = plooi), 1 pantser, 2 hoorn (tint = voet, tint2 = punt), 3 leer van de handschoen, 4 wit (veters, manchet, zool), 5 oog, 6 broek (tint = goud, tint2 = wit biesje), 7 goud, 8 mond, 9 zwart, 10 gordel, 11 schoen, 12 pleister, 13 staal, 15 tand
export const LAK = {
  grijs: ['Grijs', 0, 0x82a0b9, {}],
  zand: ['Zand', 100, 0xb08a5c, { 0: [0xa47c50, 0xd8b88c, 0x6a4a2c], 1: [0x86603a, 0xb48a5c] }],
  nacht: ['Nacht', 200, 0x34384a, { 0: [0x4a5480, 0xa6aed2, 0x2a3054], 1: [0x2e3662, 0x5a669a], 2: [0xd0c8b4, 0x5a4a3c, 0xf4ecd8] }],
  wit: ['Wit', 300, 0xe4e0da, { 0: [0xd2ccc4, 0xf2e2da, 0x9a8c84], 1: [0xb8b0a8, 0xe0d8d0], 2: [0x4a4440, 0x2a2624, 0x8a7e70] }],
  lava: ['Lava', 450, 0xb83a1c, { 0: [0xb83c1c, 0xffb060, 0xffa020], 1: [0x5a1c1a, 0xe0480c], 2: [0x4a302c, 0xff7a18, 0x2c1c1c] }]
};
export const ONDERDELEN = {
  huid: { naam: 'Huid', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  handen: { naam: 'Handschoenen', kleur: true, keuzes: { rood: ['Rood', 0, 0xe01410], blauw: ['Blauw', 100, 0x1248c8], groen: ['Groen', 100, 0x128a3a], goud: ['Goud', 250, 0xe0a018], zwart: ['Zwart', 150, 0x17171c] } },
  broek: { naam: 'Broek', kleur: true, keuzes: { rood: ['Rood', 0, 0xd81418], blauw: ['Blauw', 100, 0x143cb0], zwart: ['Zwart', 100, 0x15151a], paars: ['Paars', 150, 0x6418a8] } },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { amber: ['Amber', 0, 0xf08a10], blauw: ['Blauw', 50, 0x2a8af0], groen: ['Groen', 50, 0x50b830], rood: ['Rood', 150, 0xf02a18] } }
};
export const maak = (THREE) => maakFiguur(THREE, LIJF, {
  id: 'beuk', LAK, ONDERDELEN, kleurVan: { handen: [[3, 'uA']], broek: [[6, 'uA']], ogen: [[5, 'uA']] },
  stof: {
    0: { k: [0x82a0b9, 0xecd9c8, 0x55738e], ruw: .50, lak: .12 }, 1: { k: [0x4d6d8a, 0x7898b4], ruw: .42, lak: .25 }, 2: { soort: 'bot', k: [0xf6e6bc, 0xc49a68, 0xfffaea], ruw: .34, lak: .4, sterk: 0 }, 3: { k: [0xe01410], ruw: .24, lak: 1 },
    4: { soort: 'stof', k: [0xf0ece2, 0xffffff], ruw: .7, sterk: .35 }, 5: { soort: 'oog', k: [0xf08a10, 0xffffff], ruw: .08, lak: 1 }, 6: { k: [0xd81418, 0xe8a51c, 0xf6f0e4], ruw: .34, lak: .35 }, 7: { soort: 'metaal', k: [0xf0b030], ruw: .22, metaal: .9, sterk: .5, gloed: .06 }, 8: { k: [0x5a1a1c], ruw: .5 }, 9: { k: [0x22344a], ruw: .55 },
    10: { soort: 'leer', k: [0x1a1618], ruw: .45, lak: .2 }, 11: { soort: 'leer', k: [0x1b1b21], ruw: .38, lak: .45, sterk: .5 }, 12: { k: [0xf0c092, 0xfff0dc], ruw: .75 }, 13: { soort: 'metaal', k: [0xc4ccd4], ruw: .25, metaal: .95 }, 15: { k: [0xfff6e2], ruw: .3, lak: .5, gloed: .22 }
  },
  glsl: `
    // gladde dikke huid: alleen een zachte kleurverandering, donkerder naar de rug toe, warm in de oren
    if (mi == 0 || mi == 1) { K *= .95 + .10 * vn(vR * 7.); if (mi == 0 && p.y > 1.82 && p.x > .13) K = mix(K, vec3(.90, .46, .42), .85 * smoothstep(.3, .8, vT)); }
    if (mi == 3) { float n = vn(vR * 120.); bult = n; bultK = .0004 * ver(120.); }
    // satijn: zachte glans die met de plooien meeloopt
    if (mi == 6) { float n = vn(vR * vec3(30., 7., 30.)); bult = n; bultK = .0030; mr.x += .10 * n; float st = abs(atan(p.z, p.x - .18)) * .17, g = step(p.y, .535), h = step(st, .040) * step(.2, p.x); if (g + h > .5) { K = uB[mi]; mr = vec4(.30, .55, .3, 0.); } else if (p.y < .548 || (st < .052 && p.x > .2)) K = uC[mi]; }
    if (mi == 12) K *= 1. - .35 * smoothstep(.55, .75, vn(vR * 260.)) * vT;`,
  oog: [.106, 1.762, .122], pupil: [1, .34, .66, .35], lid: .030, kopMaat: 1.34, handMaat: 1.36, krul: { y: .365, z: -.03, s: .27, rx: -.05 }, hoed: { y: .315, z: -.02, s: 1.45 },
  wijd: .25, beenWijd: .06, wiegel: 1.4, dubbel: ['pijp'], ouder: { pijp: 'dij' }, benen: [.29, .275], grond: [['voet', 0, -.122, -.15], ['voet', 0, -.122, .30], ['knie', 0, -.10, .10]], duikY: .42,
  houdingen: {
    // bokshouding: linkervoet voor, handschoenen omhoog, verend van voet op voet
    wacht: ({ t, bw, sin, max }) => { const f = t * 5.2, s = sin(f * .5), j = max(0, sin(f)), k = sin(t * .7), a = sin(t * 2.6); return { op: .030 * j, heup: [.08, -.30, .07 + .05 * s], borst: [.08 + .02 * a, -.06 + .04 * s, -.13 - .05 * s], hals: [0, .14, .03], hoofd: [-.10, .16 + .06 * k, .10 + .05 * s], L: [-.62 + .06 * s, .30, -.16, -1.62 + .05 * a], R: [-.36 - .06 * s, .34, -.22, -1.92 - .05 * a], hv: [.10, .10, .10, .10], bL: [-.42 - .05 * s, bw + .04, .42 + .10 * j, .25 * j], bR: [.22 - .05 * s, bw + .06, .34 + .12 * j, .22 + .20 * j], kijk: [.06 * k, 0] }; },
    // rennen als een stier: kop laag, vuisten hoog en wijd genoeg voor zijn buik
    ren: ({ fase, snel, w, bw, been, sin, cos, TAU }) => { const r = .84 + snel * .1, a = been(fase, r), b = been(fase + .5, r), f = fase * TAU, s = sin(f + .55), k = (fase * 2) % 1, lucht = k > .54 ? sin((k - .54) / .46 * Math.PI) : 0; return { op: .045 * lucht, heup: [.14 + snel * .06, -.18 * s, .08 * cos(f)], borst: [.18 + snel * .07, .32 * s, -.09 * cos(f)], hals: [.10, -.05 * s, 0], hoofd: [-.24 - snel * .1, -.08 * s, 0], L: [.72 * s - .10, w + .04, -.10, -1.62 + .30 * s], R: [-.72 * s - .10, w + .04, -.10, -1.62 - .30 * s], hv: [.1, 0, .1, 0], bL: [-a[0], bw * .5, a[1], a[2]], bR: [-b[0], bw * .5, b[1], b[2]] }; },
    // kampioen: beide vuisten de lucht in, met sprongetjes
    juich: ({ t, w, bw, sin, max }) => { const f = t * 8.2, j = max(0, sin(f)), b = max(0, -sin(f)), z = sin(f * .5); return { op: .17 * j, heup: [.06 * b, .12 * z, .04 * z], borst: [.05 * b - .12, .08 * z, .04 * z], hoofd: [-.02 - .06 * j, .06 * z, .06 * z], L: [-.22, 2.34 + .14 * j, 0, -.30 - .38 * b], R: [-.22, 2.34 + .14 * j, 0, -.30 - .38 * b], hv: [0, 0, 0, 0], bL: [-.32 * b - .12 * j, bw + .08, .56 * b + .36 * j, .7 * j], bR: [-.32 * b - .06 * j, bw + .08, .56 * b + .50 * j, .8 * j] }; },
    // jab met links, dan een stoot met rechts erachteraan
    duw: ({ sinds, bw, lerp, zacht }) => { const k = zacht((sinds - .06) / .10), i = zacht(sinds / .07) * (1 - k); return { op: 0, heup: [.14 * k, .30 * k - .25 * i, 0], borst: [.10 + .16 * k - .12 * i, .42 * k - .30 * i, 0], hals: [0, -.25 * k, 0], hoofd: [-.18 * k, -.35 * k, 0], L: [-.75, .14, -.30, -1.95], R: [lerp(.35, -1.52, k), .10, -.10, lerp(-2.0, -.10, k)], hv: [.1, .1, 0, 0], bL: [-.62, bw, .74, 0], bR: [.44, bw, .24, .2] }; },
    // sip: de kop zakt, maar de hoorn blijft van zijn borst af
    sip: ({ t, w, bw, sin }) => ({ op: 0, heup: [.05, 0, .03], borst: [.20 + .02 * sin(t * 2), .06, 0], hals: [.10, 0, 0], hoofd: [.10 + .02 * sin(t * 2), -.05 + .06 * sin(t * .9), .10], L: [-.14, w * .8, -.3, -.25], R: [-.18, w * .8, -.3, -.30], hv: [.2, 0, .2, 0], bL: [-.10, bw, .16, 0], bR: [.03, bw, .10, 0], kijk: [0, -.12] }),
    sprong: ({ H, bw }) => ({ y: H + .05, heup: [.10, .14, 0], borst: [.05, -.12, 0], hoofd: [-.13, 0, 0], L: [-.30, .75, -.2, -1.35], R: [-1.9, .45, -.1, -.65], hv: [0, 0, 0, 0], bL: [-1.05, .06 + bw, 1.6, .7], bR: [.5, .04 + bw, .55, 1.1] }),
  },
  los: ({ bij, t, krul, waai, zij, w, sin }) => { for (const [z, s] of [['L', 1], ['R', -1]]) bij['pijp' + z].rotation.set(-bij['dij' + z].rotation.x * .22 + krul * .35 + .03 * sin(t * 2.4 + s), 0, s * .05 + zij * .3); bij.staart1.rotation.set(krul * .3 + waai * .7, 0, .16 * sin(w) + zij * .5); bij.staart2.rotation.set(krul * .5 + waai * .4, 0, .30 * sin(w - .9) + zij * .6); },
});

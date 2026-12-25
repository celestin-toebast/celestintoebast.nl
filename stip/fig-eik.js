// Eik, de boomreus: bewaker van het bos, met een gewei van takken, een baard van mos en wortels en licht in zijn borst. Vorm in fig-eik-lijf.js (gegenereerd met bron/eik.py), motor in figuur.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-eik-lijf.js'), haal('./figuur.js')]);
// stoffen: 0 schors (tint = ruggen, tint2 = mos erop), 1 mos, 2 kaal hout, 3 blad (tint = nerf), 4 hoed van een paddenstoel, 5 oog, 6 steel, 7 licht in de borst, 8 mond, 9 wortels, 10 eikel, 11 dopje
export const LAK = {
  eik: ['Eik', 0, 0x6d4a2c, {}],
  berk: ['Berk', 150, 0xd9d2c0, { 0: [0xb9b0a0, 0xf4eee0, 0x5d7a2c], 9: [0x8d8272, 0x5a5148] }],
  kers: ['Kersenhout', 200, 0x7c2a1c, { 0: [0x6a2418, 0xc0603c, 0x5a6a20], 9: [0x5a2418, 0x32120c] }],
  steen: ['Oerhout', 250, 0x46555a, { 0: [0x3b474c, 0x8c9ca0, 0x2f7a62], 9: [0x39454a, 0x1c2427] }],
  spook: ['Nachtwoud', 400, 0x2c2440, { 0: [0x2a2240, 0x6c5a9c, 0x246a78], 9: [0x2a2240, 0x141020], 2: [0xa890d8] }]
};
export const ONDERDELEN = {
  huid: { naam: 'Hout', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  blad: { naam: 'Blad', kleur: true, keuzes: { zomer: ['Zomer', 0, 0x74d428], herfst: ['Herfst', 100, 0xe06a10], bloesem: ['Bloesem', 200, 0xf08ab8], goud: ['Goud', 250, 0xf0b818] } },
  licht: { naam: 'Licht', kleur: true, keuzes: { lente: ['Lente', 0, 0x9cf01c], vuur: ['Vuur', 100, 0xff8a1e], water: ['Water', 150, 0x38d0f0], sterren: ['Sterren', 250, 0xc07cff] } },
  zwam: { naam: 'Zwammen', kleur: true, keuzes: { amber: ['Amber', 0, 0xff5a14], blauw: ['Blauw', 100, 0x2aa8e8], rood: ['Rood', 100, 0xd82818], roze: ['Roze', 150, 0xe850a8] } }
};
const MOS = { k: [0x3a8416, 0x92cf30, 0x35780f], ruw: .85 };
export const maak = (THREE) => maakFiguur(THREE, LIJF, {
  id: 'eik', LAK, ONDERDELEN, kleurVan: { blad: [[3, 'uA'], [3, 'uC']], licht: [[7, 'uA']], zwam: [[4, 'uA']] },
  stof: {
    0: { soort: 'hout', k: [0x4e2a10, 0xa9692e, 0x6aa822], ruw: .74, maat: .7, sterk: .12 }, 1: MOS, 2: { k: [0xf6dca6, 0xc08a4c], ruw: .6, gloed: .08 }, 3: { k: [0x74d428, 0xe0f890, 0x5cc024], ruw: .42, lak: .3 }, 4: { k: [0xff5a14, 0xffe8b8], ruw: .28, lak: .7, gloed: .22 },
    5: { soort: 'oog', k: [0xffa01a, 0xfff0c4], ruw: .1, lak: 1 }, 6: { k: [0xf4e6c4], ruw: .6, gloed: .12 }, 7: { k: [0x8cf010, 0xf0ff50], ruw: .5, gloed: 1.35 }, 8: { k: [0x120a06], ruw: .9 }, 10: { k: [0xc08a34], ruw: .3, lak: .5 }, 11: { soort: 'schub', k: [0x8a5c2c], ruw: .7, maat: 2.4 }, 9: { soort: 'hout', k: [0x9a6a3a, 0x6e4826], ruw: .8, maat: 2, sterk: .4 }
  },
  dubbel: ['tak', 'blad', 'blad2'], ouder: { tak: 'hoofd', blad: 'tak', blad2: 'tak', baard1: 'hoofd', baard2: 'baard1' },
  glsl: `
    if (mi == 1) { float n = vn(vR * 90.), f = ver(70.); K *= (.90 + .20 * vn(vR * 11.)) * (1. + .16 * (n - .5) * f); bult = n; bultK = .0009 * f; }
    if (mi == 5) licht += .30;
    if (mi == 3) { K *= (.92 + .2 * vn(vR * 14.)) * (1.1 - .3 * vD); }
    if (mi == 7) { float n = vn(vec3(vR.xy * vec2(60., 14.) - vec2(0., uTijd * .7), vR.z * 20.)); K = mix(uA[7] * .30, mix(uA[7], uB[7], smoothstep(.35, 1., vT)), smoothstep(.0, .6, vT + .5 * n - .2)); licht += .35 * n * vT; }
    if (mi == 4) { float n = vn(vR * 42. + 1.); K = mix(K, vec3(1., .93, .78), smoothstep(.66, .70, n) * (1. - vT)); }
    if (mi == 2) { K *= .82 + .3 * vn(vR * 120.); }
    if (mi == 1 && vR.z > .1) { float q = length((vR.xy - vec2(.005, 1.03)) * vec2(1., .7)); K += uA[7] * .22 * exp(-q * q * 160.); }
    // het licht uit de spleet valt op de schors eromheen
    if (mi == 0 && vR.z > .05) { float q = length((vR.xy - vec2(.005, 1.02)) * vec2(1., .6)); K += uA[7] * .55 * exp(-q * q * 75.) * (.8 + .2 * sin(uTijd * 1.3)); }
    if (mi == 0) K += uA[5] * .14 * exp(-pow(distance(p, vec3(.094, 1.640, .235)) * 13., 2.));`,
  oog: [.0938, 1.6422, .1803], pupil: [1, .32, .70, 1.5], lid: .034, kopMaat: 1.36, handMaat: 1.12, krul: { y: .375, z: .0, s: .27, rx: 0 }, hoed: { y: .33, z: .0, s: 1.35 },
  wijd: .10, beenWijd: .05, wiegel: 1.7, benen: [.295, .276], grond: [['voet', 0, -.117, -.20], ['voet', 0, -.117, .30], ['knie', 0, -.10, .10]], duikY: .42,
  houdingen: {
    // zwaar en rustig: hij wiegt als een boom in de wind, één hand half open voor zich
    wacht: ({ t, w, bw, sin }) => { const a = sin(t * 1.15), k = sin(t * .42), z = sin(t * .75); return { op: 0, heup: [.02, .14, .07 + .02 * z], borst: [.04 + .022 * a, -.10 + .03 * k, -.12 + .02 * z], hals: [.03, -.03, .03], hoofd: [-.05 - .02 * a, -.04 + .14 * k, .07 + .04 * z], L: [.10 + .03 * a, w + .20, -.35, -.42 - .03 * a], R: [-.18 + .03 * a, w + .34, -.55, -1.15 - .05 * z], hv: [.05, .1, -.25 + .08 * a, .1], bL: [-.20, bw + .08, .24, 0], bR: [.06, bw + .06, .08, 0], kijk: [k * .12, .02] }; },
    // denderen met wijde armen, zodat de dikke onderarmen niet door de borst gaan
    ren: ({ fase, snel, w, bw, been, sin, cos, TAU }) => { const r = .84 + snel * .1, a = been(fase, r), b = been(fase + .5, r), f = fase * TAU, s = sin(f + .55); return { op: .03 * Math.abs(sin(f)), heup: [.16 + snel * .06, -.16 * s, .09 * cos(f)], borst: [.16 + snel * .06, .28 * s, -.11 * cos(f)], hals: [.06, -.04 * s, 0], hoofd: [-.30 - snel * .1, -.06 * s, .03 * cos(f)], L: [.80 * s + .02, w + .26, -.10, -.80 + .25 * s], R: [-.80 * s + .02, w + .26, -.10, -.80 - .25 * s], hv: [-.1, 0, -.1, 0], bL: [-a[0], bw * .6, a[1], a[2]], bR: [-b[0], bw * .6, b[1], b[2]] }; },
    // traag de armen naar de hemel, als een kroon die zich opent
    juich: ({ t, w, bw, sin, cos, max }) => { const f = t * 4.4, j = max(0, sin(f)), b = max(0, -sin(f)), z = sin(f * .5); return { op: .11 * j, heup: [.05 * b, .16 * z, .05 * z], borst: [-.05 - .10 * j + .08 * b, .08 * z, .05 * z], hoofd: [-.12 * j, .1 * z, .10 * z], L: [-.30 + .14 * z, 2.18 + .20 * j, 0, -.42 + .20 * z], R: [-.30 - .14 * z, 2.18 + .20 * j, 0, -.42 - .20 * z], hv: [-.25, .15, -.25, .15], bL: [-.34 * b - .06 * j, bw + .08, .56 * b + .16 * j, .3 * j], bR: [-.34 * b - .02 * j, bw + .08, .56 * b + .22 * j, .4 * j] }; },
    sprong: ({ H, w, bw }) => ({ y: H + .05, heup: [.10, .14, 0], borst: [.05, -.12, 0], hoofd: [-.10, 0, 0], L: [.25, 1.05, -.2, -.45], R: [-.95, w + .55, 0, -.55], hv: [.2, 0, .2, 0], bL: [-.95, .08 + bw, 1.45, .7], bR: [.45, .05 + bw, .55, 1.0] }),
  },
  // gewei, blad en baard zwaaien na; de baard blijft voor de borst hangen als hij zijn kop buigt
  los: ({ bij, t, krul, zij, waai, sin, max }) => { const knik = bij.hals.rotation.x + bij.hoofd.rotation.x; for (const [z, s] of [['L', 1], ['R', -1]]) { bij['tak' + z].rotation.set(krul * .10, 0, zij * .10 + .012 * sin(t * 1.3 + s)); bij['blad' + z].rotation.set(krul * .55 - waai * .12 + .05 * sin(t * 2.1 + s), .06 * sin(t * 1.7 + s * 2), zij * .45 + .05 * sin(t * 1.6 + s)); if (s > 0) bij['blad2' + z].rotation.set(krul * .6 + .06 * sin(t * 2.4), 0, zij * .5 + .06 * sin(t * 1.9 + 1)); }
    const r = -max(-.10, knik * .75); bij.baard1.rotation.set(r + krul * .22 + .015 * sin(t * 1.15), 0, zij * .22); bij.baard2.rotation.set(krul * .45 - waai * .10 + .03 * sin(t * 1.15 - .9), 0, zij * .45 + .03 * sin(t * .9)); },
});

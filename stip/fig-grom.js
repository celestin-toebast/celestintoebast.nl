// Grom, de ijsreus: vacht in grote plukken, hoorns van ijs, een baard vol ijspegels en armen tot zijn knieën.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-grom-lijf.js'), haal('./figuur.js')]);
// stoffen: 0 vel, 1 vacht, 2 ijs, 3 tand, 4 zwart, 5 oog, 6 tong, 7 riem, 8 staal, 9 nagel, 10 gesp, 11 wenkbrauw
export const LAK = {
  sneeuw: ['Sneeuw', 0, 0xdcecf8, {}],
  nacht: ['Poolnacht', 150, 0x2f55b8, { 0: [0x7a92c8, 0xb4c4ea, 0x4c62a0], 1: [0x1c3c9c, 0x6a98f0], 11: [0xc4d8ff, 0xffffff] }],
  gletsjer: ['Gletsjer', 200, 0x9adcf4, { 0: [0xd87830, 0xf8b060, 0xa84c18], 1: [0x3aa4dc, 0xd4f4ff], 11: [0xffffff, 0xffffff] }],
  mammoet: ['Mammoet', 250, 0xb8622c, { 0: [0xc09078, 0xe8c0a4, 0x80503c], 1: [0x8a3c14, 0xe89a50], 11: [0x5a2810, 0xa05a2c] }],
  roze: ['Noorderlicht', 400, 0xe884d0, { 0: [0x7a58d8, 0xb09cf4, 0x4c30a0], 1: [0xc84cb4, 0xffc4ec], 11: [0xfff0fa, 0xffffff] }]
};
export const ONDERDELEN = {
  huid: { naam: 'Vacht', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { ijs: ['IJsblauw', 0, 0x35c8ff], goud: ['Goud', 100, 0xffb020], groen: ['Groen', 100, 0x58e060], rood: ['Vuurrood', 150, 0xff4a30] } },
  ijs: { naam: 'IJs', kleur: true, keuzes: { blauw: ['Helder', 0, 0x6cc8f4], paars: ['Paars', 150, 0xa878ff], groen: ['Smaragd', 150, 0x40e0a0], vuur: ['Lava', 250, 0xff6420] } },
  riem: { naam: 'Riem', kleur: true, keuzes: { bruin: ['Bruin', 0, 0x3c1e10], zwart: ['Zwart', 50, 0x1a1a20], rood: ['Rood', 100, 0x8a1c1c] } }
};
const GLSL = `
  if (mi == 1 || mi == 11) { K *= mix(.92, 1.05, vn(vR * 7.)); licht += .10; }
  if (mi == 9) K = uC[0] * .45;

  if (mi == 3) licht += .22;
  if (mi == 0) { K *= .95 + .10 * vn(vR * 40.); licht += .07; }
  if (mi == 2 || mi == 10) { K = mix(K, min(K * 1.5 + .22, vec3(1.)), .8 * vT * float(mi == 2)); licht += .10 + .16 * float(mi == 10); }`;
const houdingen = {
  wacht: ({ t, w, bw, sin }) => { const a = sin(t * 1.5), k = sin(t * .5); return { op: 0, heup: [.04, .16, .09 + .015 * k], borst: [.06 + .035 * a, -.16 - .05 * k, -.15 - .02 * k], hals: [-.02, 0, .03], hoofd: [-.12 - .03 * a, .02 + .16 * k, .10 + .05 * k], L: [.12 + .03 * a, w + .30 + .03 * a, -.35, -.75], R: [-.22 + .03 * a, w + .22 + .03 * a, -.35, -.62], hv: [.25, -.1, .25, -.1], bL: [-.12, bw + .06, .22, 0], bR: [-.34, bw + .16, .52, 0], kijk: [k * .16, .02] }; },
  ren: ({ fase, snel, w, bw, been, sin, cos, TAU }) => { const a = been(fase, .9), b = been(fase + .5, .9), s = sin(fase * TAU + .55), c = cos(fase * TAU), k = (fase * 2) % 1, lucht = k > .54 ? sin((k - .54) / .46 * Math.PI) : 0; return { op: .05 * lucht, heup: [.26 + snel * .06, -.20 * s, .11 * c], borst: [.24 + snel * .08, .36 * s, -.13 * c], hals: [-.04, -.06 * s, 0], hoofd: [-.42 - snel * .1, -.10 * s, .03 * c], L: [.95 * s - .25, w + .16, -.35, -.80 + .30 * s], R: [-.95 * s - .25, w + .16, -.35, -.80 - .30 * s], hv: [.35, 0, .35, 0], bL: [-a[0], bw * .6, a[1], a[2]], bR: [-b[0], bw * .6, b[1], b[2]] }; },
  // trommelen op zijn borst, links en rechts om de beurt, met af en toe een brul
  juich: ({ t, w, bw, sin, max, lerp }) => { const f = t * 15, brul = max(0, sin(t * 1.5 - 2.4)) ** .6, l = max(0, sin(f)), r = max(0, -sin(f)), h = max(0, sin(f * .5)); const arm = (q) => [lerp(-.62, -2.25, brul), lerp(w + .55 + .30 * q, w + .62, brul), lerp(-1.25, -.2, brul), lerp(-1.78 + .30 * q, -.45, brul)]; return { op: .03 * h * (1 - brul), heup: [-.02, .10 * sin(t * 2), .05 * sin(f * .5)], borst: [-.14 - .16 * brul, .10 * (l - r) * (1 - brul), 0], hals: [-.05, 0, 0], hoofd: [-.12 - .22 * brul, .05 * sin(t * 9), .05 * sin(t * 4)], L: arm(l), R: arm(r), hv: [.5 * (1 - brul), 0, .5 * (1 - brul), 0], bL: [-.36, bw + .14, .52, 0], bR: [-.36, bw + .14, .52, 0] }; },
  hallo: ({ t, w, bw, sin }) => { const z = sin(t * 8); return { op: 0, heup: [.04, .05, .05], borst: [.05, -.06, -.07], hoofd: [-.12, 0, .12], L: [-.12, w + .14, -.35, -.42], R: [-.10, 1.30 + .08 * z, 1.45, -1.35 + .34 * z], hv: [.15, -.1, 0, 0], bL: [-.30, bw + .10, .46, 0], bR: [-.24, bw + .12, .40, 0] }; },
  duw: ({ sinds, w, bw, lerp, zacht }) => { const k = zacht((sinds - .09) / .10), i = zacht(sinds / .09) * (1 - k); return { op: 0, heup: [.12 + .22 * k - .1 * i, 0, 0], borst: [.10 + .26 * k - .25 * i, 0, 0], hoofd: [-.40 * k, 0, 0], L: [lerp(.3, -1.75, k), w + .05, -.1, lerp(-1.6, -.15, k)], R: [lerp(.3, -1.75, k), w + .05, -.1, lerp(-1.6, -.15, k)], hv: [-.9 * k, 0, -.9 * k, 0], bL: [-.70, bw + .06, .80, 0], bR: [.30, bw + .06, .42, .1] }; },
  sip: ({ t, w, bw, sin }) => ({ op: 0, heup: [.14, 0, .03], borst: [.38 + .02 * sin(t * 2), .06, 0], hals: [.10, 0, 0], hoofd: [.22 + .02 * sin(t * 2), -.05 + .06 * sin(t * .9), .08], L: [-.50, w + .05, -.3, -.12], R: [-.54, w + .05, -.3, -.16], hv: [.1, 0, .1, 0], bL: [-.30, bw + .06, .45, 0], bR: [-.22, bw + .06, .40, 0], kijk: [0, -.12] })
};
export const maak = (THREE) => maakFiguur(THREE, LIJF, { id: 'grom', LAK, ONDERDELEN, houdingen, glsl: GLSL, kleurVan: { ogen: [[5, 'uA']], ijs: [[2, 'uA'], [2, 'uB'], [2, 'uC'], [10, 'uA'], [10, 'uB'], [10, 'uC']], riem: [[7, 'uA']] },
  ouder: { baard: 'kaak', baard2: 'baard' }, benen: [.226, .216], wijd: .07, beenWijd: .06, wiegel: 1.9, pas: .8, duikY: .42, grond: [['voet', 0, -.118, -.15], ['voet', 0, -.118, .31], ['knie', 0, -.05, .09]],
  stof: { 0: { k: [0x3f86dc, 0x7cbcf6, 0x2456ac], ruw: .5, lak: .15 }, 1: { soort: 'vacht', k: [0x3f9ae4, 0xffffff], ruw: .82, maat: .45, sterk: .38 }, 2: { soort: 'ijs', k: [0x6cc8f4], ruw: .14, lak: .5, sterk: .7 }, 3: { k: [0xf8efd2, 0xffffff], ruw: .3, lak: .5 }, 4: { k: [0x05060c], ruw: .4 },
    5: { soort: 'oog', k: [0x35c8ff, 0xf2f6fa], ruw: .08, lak: 1 }, 6: { k: [0xa84a78], ruw: .4, lak: .4 }, 7: { soort: 'leer', k: [0x3c1e10, 0x8a5428], ruw: .6 }, 8: { soort: 'metaal', k: [0xb8c4d0], ruw: .28, metaal: .95 }, 9: { k: [0x0c1424], ruw: .3, lak: .7 }, 10: { soort: 'ijs', k: [0x6cc8f4], ruw: .08, lak: .5, gloed: .25, sterk: .9 }, 11: { soort: 'vacht', k: [0x2456ac, 0x3468c4], ruw: .8, maat: .5, sterk: .35 } },
  oog: [.090, 1.728, .212], pupil: [1, .40, .68, .18], lid: .060, kopMaat: 1.40, handMaat: 1.34, krul: { y: .362, z: .02, s: .28, rx: 0 }, hoed: { y: .34, z: 0, s: 1.35, diep: .3 },
  los({ bij, t, krul, zij, waai, S, sin }) {
    bij.baard.rotation.set(krul * .5 + .03 * sin(t * 1.5), 0, zij * .5 + .02 * sin(t * 1.1)); bij.baard2.rotation.set(krul * .8 - waai * .35 + .05 * sin(t * 1.5 - .8), 0, zij * .7);
    if (S === 'lopen') { bij.borst.rotation.x += .16; bij.hoofd.rotation.x -= .14; bij.armL.rotation.z += .10; bij.armR.rotation.z -= .10; }
  } });

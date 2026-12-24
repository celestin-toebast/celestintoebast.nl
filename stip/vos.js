// De vos: slank en snel, met een tas en een enorme pluimstaart. Vorm uit vos-lijf.js (gegenereerd), beweging uit dieren.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), { maakDier } = await haal('./dieren.js');
export const LAK = { oranje: ['Oranje', 0, 0xd4500c, 0xf6ead8, 0x1d1210, 0x0c0a0b, 0x2a1c18], pool: ['Poolvos', 250, 0xdfe6ee, 0xffffff, 0xa8b4c4, 0x141418, 0x3a3a42], zilver: ['Zilvervos', 250, 0x3a3f4a, 0xc8d0da, 0x15171c, 0x0c0c0e, 0x24242a], zand: ['Woestijn', 150, 0xd8a868, 0xfaf0dc, 0x6a4424, 0x1c1412, 0x3a2a20] };
const HALSBAND = { blauw: ['Blauw', 0, 0x1a63d8], geel: ['Geel', 0, 0xf0a400], rood: ['Rood', 0, 0xd01c28], groen: ['Groen', 0, 0x178a48], paars: ['Paars', 0, 0x7a35c8], roze: ['Roze', 0, 0xe85a9a] };
export const ONDERDELEN = {
  huid: { naam: 'Vacht', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, [l[0], l[1], l[2]]])) },
  halsband: { naam: 'Halsband', kleur: true, keuzes: { groen: HALSBAND.groen, ...HALSBAND } },
  broek: { naam: 'Broek', kleur: true, keuzes: { bruin: ['Bruin', 0, 0x5c4230], blauw: ['Blauw', 0, 0x2c4468], zwart: ['Zwart', 100, 0x1c1a20] } },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { goud: ['Goud', 0, 0xf0a010], groen: ['Groen', 100, 0x58c040], blauw: ['Blauw', 100, 0x48a8f0] } }
};
const houdingen = {
  wacht: ({ t, sin }) => { const a = sin(t * 2), k = sin(t * .55); return { op: 0, heup: [.02, .16, .06], borst: [.04 + .016 * a, -.08, -.07], hals: [.04, -.04, 0], hoofd: [-.08 - .012 * a, -.10 + .12 * k, .06], L: [.40, .66, -1.2, -1.28], R: [.08 + .03 * a, .22, -.2, -.40], hv: [.35, 0, .1, .1], bL: [-.10, .08, .14, 0], bR: [-.24, .20, .40, .08], kijk: [k * .16, 0] }; },
  ren: ({ fase, snel, been, sin, cos, TAU }) => { const r = 1.02 + snel * .1, a = been(fase, r), b = been(fase + .5, r), s = sin(fase * TAU + .55), k = (fase * 2) % 1, lucht = k > .54 ? sin((k - .54) / .46 * Math.PI) : 0; return { op: .07 * lucht, heup: [.24 + snel * .08, -.16 * s, .05 * cos(fase * TAU)], borst: [.22 + snel * .08, .20 * s, -.06 * cos(fase * TAU)], hals: [.0, -.04 * s, 0], hoofd: [-.42 - snel * .12, -.06 * s, 0], L: [1.0 + .16 * s, .30, -.1, -.30], R: [1.0 - .16 * s, .30, -.1, -.30], hv: [.25, 0, .25, 0], bL: [-a[0], 0, a[1], a[2]], bR: [-b[0], 0, b[1], b[2]] }; }
};
export const maak = async (THREE, _, opt) => { const f = maakDier(THREE, await haal('./vos-lijf.js'), {
  LAK, ONDERDELEN, houdingen, stof() {}, kleurVan: { broek: 12, ogen: 5 }, vast: { 3: 0xffffff, 6: 0xc8505c, 8: 0xd8a040, 10: 0x4a2a16, 11: 0xd8ccb4 }, vacht: [1., .36, .6], haar: .013, kopHaar: .55, oog: [.0550, 1.876, .0720], neus: [0, 1.822, .24], kopY: 1.70, lid: .0325, halsband: { r: .132, y: 1.585, uit: .035, z: -.03, kant: .16 }, pupil: 1.25, kopMaat: 1.66, nek: -.085, handMaat: 1.05, oren: 'recht', pas: 1, wiegel: .9, wijd: .20, beenWijd: .03, duikY: .34, bek: 0, rand: 0x3a1808,
  staart: { ren: [.42, .06, -.05, -.10, -.1], loop: [.10, 0, -.04, -.06, -.06], wacht: [.06, .02, -.04, -.06, -.08], sip: [-.25, .05, .1, .1, .1], kwispel: .30 }, staartZij: [.34, .16, .10, .04, 0], grond: [['voet', 0, -.105, -.09], ['voet', 0, -.105, .24], ['knie', 0, -.03, .06]], hoed: { y: .235, z: 0, s: .85 }
}, opt); return f; };

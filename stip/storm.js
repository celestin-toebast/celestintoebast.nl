// Storm, de blauwe bliksemdraak: slank en snel, met een gele sjaal en lichtende strepen. De vorm komt uit storm.py, de beweging uit draken.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakDraak }] = await Promise.all([haal('./storm-lijf.js'), haal('./draken.js')]);

// naam, prijs, huid, buik, lichte punt, vinnen, vlieghuid binnen, vlieghuid rand, glans
export const LAK = {
  bliksem: ['Bliksem', 0, 0x0b3fd0, 0xcfe4f6, 0x58c8ff, 0x0a2a9c, 0x0a2580, 0x2f9cff, 0x3f8cff],
  ijs: ['IJs', 150, 0x5fa8dc, 0xf2fbff, 0xe8fbff, 0x3f86c8, 0x3a78b8, 0xc8f0ff, 0xa0e0ff],
  nacht: ['Nacht', 250, 0x141a3a, 0x8c98c8, 0x5a70ff, 0x0c1028, 0x10143c, 0x4050e0, 0x4a5cff],
  paars: ['Onweer', 250, 0x4a1cb0, 0xdcd0f4, 0xb088ff, 0x300f84, 0x2c1070, 0x9c5cff, 0x8c50ff],
  staal: ['Staal', 450, 0x56606e, 0xdfe5ea, 0xc8d8e8, 0x2c343f, 0x2a323e, 0x90a8c0, 0xa8c8e8]
};
export const ONDERDELEN = {
  huid: { naam: 'Kleur', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, [l[0], l[1], l[2]]])) },
  sjaal: { naam: 'Sjaal', kleur: true, keuzes: { geel: ['Geel', 0, 0xffb400], wit: ['Wit', 100, 0xe8e4da], rood: ['Rood', 100, 0xc01420], zwart: ['Zwart', 150, 0x15151c] } },
  gloed: { naam: 'Bliksem', kleur: true, keuzes: { cyaan: ['Cyaan', 0, 0x30d8ff], geel: ['Geel', 100, 0xffd020], wit: ['Wit', 100, 0xe0f0ff], roze: ['Roze', 200, 0xff40b0] } },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { geel: ['Geel', 0, 0xffd020], cyaan: ['Cyaan', 100, 0x30d8ff], rood: ['Rood', 100, 0xff3020] } },
  hoorns: { naam: 'Hoorns', keuzes: { lang: ['Lang', 0, 1], kort: ['Kort', 0, .62], geen: ['Geen', 0, 0] } },
  vleugels: { naam: 'Vleugels', keuzes: { groot: ['Groot', 0, 1], klein: ['Klein', 0, .62], geen: ['Geen', 0, 0] } }
};

const houdingen = {
  // vechthouding: laag door de knieën, voorste hand klaar
  wacht: ({ t, sin }) => { const a = sin(t * 2.1), k = sin(t * .5); return { op: 0, heup: [.06, -.28, 0], borst: [.10 + .016 * a, .12, 0], hals: [.10, .12, 0], hoofd: [-.18 - .012 * a, .20 + .08 * k, .03 * k], L: [-.62 + .03 * a, .32, .15, -1.30], R: [.42 - .02 * a, .42, -.35, -1.45], hv: [-.45, .15, .2, .2], bL: [-.50 - .02 * a, .20, .72 + .03 * a, 0], bR: [.20, .26, .42 + .03 * a, .18], kijk: [k * .14, 0] }; },
  // rennen zoals een ninja: ver voorover, armen naar achter
  ren: ({ fase, snel, been, sin, cos, TAU }) => { const r = 1.02 + snel * .1, a = been(fase, r), b = been(fase + .5, r), s = sin(fase * TAU + .55), k = (fase * 2) % 1, lucht = k > .54 ? sin((k - .54) / .46 * Math.PI) : 0; return { op: .07 * lucht, heup: [.26 + snel * .08, -.16 * s, .05 * cos(fase * TAU)], borst: [.24 + snel * .08, .20 * s, -.06 * cos(fase * TAU)], hals: [.0, -.04 * s, 0], hoofd: [-.46 - snel * .12, -.06 * s, 0], L: [1.05 + .14 * s, .30, -.1, -.28], R: [1.05 - .14 * s, .30, -.1, -.28], hv: [.25, 0, .25, 0], bL: [-a[0], 0, a[1], a[2]], bR: [-b[0], 0, b[1], b[2]] }; }
};
const stof = ({ bij, t, waai, krul, zij, plat, sin }) => { for (const [z, s] of [['L', 1], ['R', -1]]) { const g = (i) => sin(t * (plat || waai > .3 ? 11 : 2.2) - i * 1.1 + s * .8); bij['doek1' + z].rotation.set((plat ? -.1 : .10 + waai * .95) - krul * .3, 0, s * .05 * g(0) + zij * .3); bij['doek2' + z].rotation.set((plat ? 0 : .12 + waai * .30) + .12 * g(1), 0, s * .06 * g(1)); bij['doek3' + z].rotation.set(.10 + .22 * g(2), 0, s * .08 * g(2)); } };

export const maakMech = (THREE) => maakDraak(THREE, LIJF, {
  LAK, ONDERDELEN, houdingen, stof, ouder: { doek1: 'borst' }, dubbel: ['doek1', 'doek2', 'doek3'], kleurVan: { sjaal: 2, gloed: 6, ogen: 5 },
  vast: { 3: 0xdfe8f2, 8: 0xb9c4d2, 10: 0x10131f, 11: 0xd8d2c4 }, vel: [1.12, 1.6, 1, 0], oog: [.060, 1.842, .076], kopY: 1.74, lid: .034, kopMaat: 1.34, handMaat: 1.05, pas: 1, benen: [.42, .425], wiegel: 1, wijd: .20, beenWijd: .04, duikY: .32, vouw: .16, stug: 1,
  staartZij: [.55, .32, .22, .12, .06], grond: [['voet', 0, -.104, -.07], ['voet', 0, -.104, .23], ['knie', 0, -.03, .06]], krul: { y: .186, z: .045, s: .19, rx: .10 }, hoed: { y: .175, z: .0, s: .82 }
});

// Brok, de gouden rotsdraak: loodzwaar en breed, met rotsplaten vol lava, ramshoorns en een knots aan zijn staart. De vorm komt uit brok.py, de beweging uit draken.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakDraak }] = await Promise.all([haal('./brok-lijf.js'), haal('./draken.js')]);

// naam, prijs, huid, buik, lichte punt, rots, vlieghuid binnen, vlieghuid rand, glans
export const LAK = {
  goud: ['Goud', 0, 0xd98200, 0xf6e2b0, 0xffc840, 0x2e2a2c, 0x8a3206, 0xffa020, 0xffb030],
  zand: ['Zand', 150, 0xc8a468, 0xf6ead0, 0xffe8b8, 0x6a5440, 0x8a6238, 0xf0d090, 0xffe0a0],
  koper: ['Koper', 150, 0xb04c18, 0xf0cfa8, 0xff9a58, 0x33241f, 0x6a2008, 0xff8038, 0xff9a60],
  steen: ['Graniet', 250, 0x6c6a68, 0xd8d2c4, 0xc8c4bc, 0x2a2a2e, 0x3a3638, 0xa09890, 0xd0c8c0],
  nacht: ['Vulkaan', 450, 0x2a2224, 0x8c6a54, 0xff6a20, 0x141214, 0x3a0c04, 0xff4a10, 0xff6020]
};
export const ONDERDELEN = {
  huid: { naam: 'Kleur', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, [l[0], l[1], l[2]]])) },
  doek: { naam: 'Doek', kleur: true, keuzes: { petrol: ['Petrol', 0, 0x0b5a5c], rood: ['Rood', 100, 0x8c1218], paars: ['Paars', 100, 0x46166c], zwart: ['Zwart', 150, 0x17151c] } },
  gloed: { naam: 'Lava', kleur: true, keuzes: { lava: ['Lava', 0, 0xff3c00], geel: ['Geel', 100, 0xffc010], groen: ['Groen', 100, 0x50f040], blauw: ['Blauw', 200, 0x20a8ff] } },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { lava: ['Lava', 0, 0xff6a10], groen: ['Groen', 100, 0x70e040], blauw: ['Blauw', 100, 0x40b0ff] } },
  hoorns: { naam: 'Hoorns', keuzes: { groot: ['Groot', 0, 1], klein: ['Klein', 0, .7], geen: ['Geen', 0, 0] } },
  vleugels: { naam: 'Vleugels', keuzes: { groot: ['Groot', 0, 1], klein: ['Klein', 0, .7], geen: ['Geen', 0, 0] } }
};

const houdingen = {
  // breeduit, vuisten klaar, zware ademhaling
  wacht: ({ t, sin, w, bw }) => { const a = sin(t * 1.3), k = sin(t * .4); return { op: 0, heup: [.02, .06 * k, .02 * k], borst: [.10 + .03 * a, -.05 * k, -.02 * k], hals: [.02, 0, 0], hoofd: [-.10 - .02 * a, .14 * k, 0], L: [.10 - .02 * a, w + .20 + .03 * a, -.55, -.95], R: [.14 - .02 * a, w + .20 + .03 * a, -.55, -1.02], hv: [.10, -.10, .10, -.10], bL: [-.14, bw + .05, .24, 0], bR: [-.06, bw + .05, .14, 0], kijk: [k * .12, 0] }; }
};
const stof = ({ bij, t, waai, krul, plat, sin, max, w, S }) => { const v = Math.min(bij.dijL.rotation.x, bij.dijR.rotation.x, 0), k = max(bij.knieL.rotation.x, bij.knieR.rotation.x, 0); if (plat || S === 'salto') { bij.doek1.rotation.set(.05 * sin(t * 11), 0, 0); bij.doek2.rotation.set(.12 * sin(t * 11 - 1), 0, 0); } else { bij.doek1.rotation.set(v * .85 + krul * .1, 0, .04 * sin(w)); bij.doek2.rotation.set(-v * .5 + .05 * sin(t * 2.1) + waai * .2 * sin(t * 12), 0, 0); } };

export const maakMech = (THREE) => maakDraak(THREE, LIJF, {
  LAK, ONDERDELEN, houdingen, stof, kleurVan: { doek: 2, gloed: 6, ogen: 5 },
  vast: { 3: 0xefe0c0, 8: 0xc08a3a, 10: 0x2c1a10, 11: 0xb89a68 }, vel: [.62, 1.0, .1, 1], oog: [.086, 1.696, .158], kopY: 1.56, lid: .036, kopMaat: 1.12, pas: .74, benen: [.32, .27], wiegel: 1.7, wijd: .16, beenWijd: .05, duikY: .40, vouw: .05, stug: .3,
  staartZij: [.50, .34, .24, .14, .06], grond: [['voet', 0, -.128, -.16], ['voet', 0, -.128, .37], ['knie', 0, -.05, .16]], krul: { y: .262, z: .035, s: .21, rx: .05 }, hoed: { y: .235, z: -.02, s: 1.1 }
});

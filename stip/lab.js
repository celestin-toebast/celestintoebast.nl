// De twee labradors: zelfde bouw, elk een eigen vorm (zwart-lijf.js en bruin-lijf.js, gegenereerd) en eigen kleren. De beweging komt uit dieren.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), { maakDier } = await haal('./dieren.js');

// naam, prijs, vacht, lichte vlekken, donkere vlekken, neus, kussentjes
export const LAKKEN = {
  zwart: { zwart: ['Zwart', 0, 0x17161a, 0x4a4648, 0x0b0b0d, 0x0c0b0d, 0x1c181a], blond: ['Blond', 150, 0xd9b073, 0xf4e2bf, 0xb98a4e, 0x2a1c18, 0x4a322a], zilver: ['Zilver', 250, 0x7c7f88, 0xc9ccd2, 0x565962, 0x1c1c20, 0x3a3a40], rood: ['Vosrood', 250, 0x9c4a1a, 0xe0a468, 0x6e2f10, 0x20120e, 0x3a221a] },
  bruin: { bruin: ['Bruin', 0, 0x3e1d10, 0x80563c, 0x281109, 0x2c1712, 0x3c221a], blond: ['Blond', 150, 0xd9b073, 0xf4e2bf, 0xb98a4e, 0x2a1c18, 0x4a322a], zilver: ['Zilver', 250, 0x7c7f88, 0xc9ccd2, 0x565962, 0x1c1c20, 0x3a3a40], rood: ['Vosrood', 250, 0x9c4a1a, 0xe0a468, 0x6e2f10, 0x20120e, 0x3a221a] }
};
const HALSBAND = { blauw: ['Blauw', 0, 0x1a63d8], geel: ['Geel', 0, 0xf0a400], rood: ['Rood', 0, 0xd01c28], groen: ['Groen', 0, 0x178a48], paars: ['Paars', 0, 0x7a35c8], roze: ['Roze', 0, 0xe85a9a] };
const BROEK = { zand: ['Zand', 0, 0xa98a5e], spijker: ['Spijkerstof', 0, 0x2f5688], groen: ['Legergroen', 100, 0x55603a], zwart: ['Zwart', 100, 0x1c1c22] };
const eerst = (k, o) => ({ [k]: o[k], ...o });
const onderdelen = (lak, doek, broek, oog) => ({
  huid: { naam: 'Vacht', kleur: true, keuzes: Object.fromEntries(Object.entries(lak).map(([k, l]) => [k, [l[0], l[1], l[2]]])) },
  halsband: { naam: 'Halsband', kleur: true, keuzes: eerst(doek, HALSBAND) }, broek: { naam: 'Broek', kleur: true, keuzes: eerst(broek, BROEK) },
  ogen: { naam: 'Ogen', kleur: true, keuzes: eerst(oog, { amber: ['Amber', 0, 0xd87a12], bruin: ['Bruin', 0, 0x8a4a1c], blauw: ['Blauw', 100, 0x4aa0e8], groen: ['Groen', 100, 0x6ab04a] }) }
});
const gemeen = { kleurVan: { broek: 12, ogen: 5 }, vast: { 3: 0xffffff, 6: 0xd8606a, 8: 0xc8ccd2, 10: 0x2a1a12, 11: 0xd8ccb4 }, vacht: [1.15, .22, 1.], oog: [.0590, 1.880, .0850], neus: [0, 1.84, .24], kopY: 1.70, lid: .033, halsband: { r: .160, y: 1.590, uit: .045, z: -.03, kant: .16 }, kopMaat: 1.62, kopHaar: .55, nek: -.075, haar: .0055, handMaat: 1.05, oren: 'hang', wiegel: 1.25, wijd: .22, beenWijd: .05, duikY: .36,
  staart: { ren: [-.10, .02, .04, .02, 0], loop: [-.12, -.04, -.04, -.04, -.04], wacht: [.10, .02, 0, -.02, -.04], sip: [-.95, -.15, .05, .1, .1], kwispel: 1.3 }, staartZij: [0, 0, 0, 0, 0], stof() {}, grond: [['voet', 0, -.105, -.09], ['voet', 0, -.105, .26], ['knie', 0, -.03, .06]] };

const HOUDING = {
  // stoer: armen over elkaar kan niet met dikke poten, dus vuisten in de zij
  zwart: ({ t, sin }) => { const a = sin(t * 1.8), k = sin(t * .5); return { op: 0, heup: [.02, -.10, .02], borst: [.02 + .018 * a, .06, 0], hals: [.03, .03, 0], hoofd: [-.05 - .012 * a, .08 + .10 * k, .02 * k], L: [.42, .78 + .01 * a, -1.25, -1.22], R: [.42, .78 + .01 * a, -1.25, -1.22], hv: [.35, 0, .35, 0], bL: [-.14, .10, .16, 0], bR: [.08, .10, .10, 0], kijk: [k * .12, 0] }; },
  // vrolijk: gewicht op één been, ene poot zwaait een beetje
  bruin: ({ t, sin }) => { const a = sin(t * 2.2), k = sin(t * .6); return { op: 0, heup: [.02, .10, .05], borst: [.03 + .018 * a, -.06, -.06], hals: [.02, -.02, 0], hoofd: [-.05 - .012 * a, -.06 + .10 * k, .10 + .04 * k], L: [-.10 + .03 * a, .30, -.2, -.42], R: [-.42 + .05 * a, .46, .2, -1.70 + .10 * a], hv: [.1, .1, -.3, .1], bL: [-.06, .10, .10, 0], bR: [-.20, .16, .34, .06], kijk: [k * .12, 0] }; }
};
export const EIGEN = {
  zwart: { ...gemeen, LAK: LAKKEN.zwart, ONDERDELEN: onderdelen(LAKKEN.zwart, 'blauw', 'zand', 'amber'), houdingen: { wacht: HOUDING.zwart }, pas: .95, rand: 0x1c2436, bek: 0, hoed: { y: .245, z: -.02, s: 1 } },
  bruin: { ...gemeen, LAK: LAKKEN.bruin, ONDERDELEN: onderdelen(LAKKEN.bruin, 'geel', 'spijker', 'bruin'), houdingen: { wacht: HOUDING.bruin }, pas: .88, wiegel: 1.5, rand: 0x24140c, bek: .24, hoed: { y: .245, z: -.02, s: 1 } }
};
export const maak = async (THREE, wie) => { const f = maakDier(THREE, await haal(`./${wie}-lijf.js`), EIGEN[wie]); return f; };

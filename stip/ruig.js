// De ruige: slanke hond met lange zwarte haren. Vorm uit ruig-lijf.js (gegenereerd), beweging uit dieren.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), { maakDier } = await haal('./dieren.js');
export const LAK = { zwart: ['Zwart', 0, 0x141318, 0x3a3638, 0x08080a, 0x0b0a0c, 0x1a1718], grijs: ['Grijs', 150, 0x5c5f66, 0xb8bcc2, 0x34363c, 0x131316, 0x2a2a2e], wit: ['Wit', 250, 0xd9d4c8, 0xffffff, 0xa8a294, 0x1a1618, 0x3a3234], rood: ['Rood', 250, 0x8a3c16, 0xd89a62, 0x5a240c, 0x1c100c, 0x3a221a] };
const HALSBAND = { blauw: ['Blauw', 0, 0x1a63d8], geel: ['Geel', 0, 0xf0a400], rood: ['Rood', 0, 0xd01c28], groen: ['Groen', 0, 0x178a48], paars: ['Paars', 0, 0x7a35c8], roze: ['Roze', 0, 0xe85a9a] };
export const ONDERDELEN = {
  halsband: { naam: 'Halsband', kleur: true, keuzes: { rood: HALSBAND.rood, ...HALSBAND } },
  huid: { naam: 'Vacht', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, [l[0], l[1], l[2]]])) },
  broek: { naam: 'Broek', kleur: true, keuzes: { zee: ['Zeegroen', 0, 0x138a92], rood: ['Rood', 0, 0xb8262a], zwart: ['Zwart', 100, 0x1c1c22], zand: ['Zand', 100, 0xa98a5e] } },
  band: { naam: 'Riem', kleur: true, keuzes: { rood: ['Rood', 0, 0xc02a1c], wit: ['Wit', 0, 0xe8e2d2], geel: ['Geel', 100, 0xf0a800] } },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { bruin: ['Bruin', 0, 0x9a4e18], amber: ['Amber', 100, 0xe08a18], blauw: ['Blauw', 100, 0x4aa0e8] } }
};
const houdingen = { wacht: ({ t, sin }) => { const a = sin(t * 2.4), k = sin(t * .7); return { op: 0, heup: [.05, -.22, 0], borst: [.08 + .02 * a, .10, 0], hals: [.05, .08, 0], hoofd: [-.10 - .014 * a, .14 + .12 * k, .05 * k], L: [-.42 + .03 * a, .34, .1, -1.15], R: [.35 - .02 * a, .40, -.3, -1.05], hv: [-.2, .1, .2, .1], bL: [-.36, .16, .52 + .02 * a, 0], bR: [.16, .20, .30 + .02 * a, .10], kijk: [k * .14, 0] }; } };
export const maak = async (THREE, _, opt) => { const f = maakDier(THREE, await haal('./ruig-lijf.js'), {
  LAK, ONDERDELEN, houdingen, kleurVan: { broek: 12, ogen: 5, band: 10 }, vast: { 2: 0x138a92, 3: 0xffffff, 6: 0xc8505c, 8: 0xc8ccd2, 11: 0xcfc4ae }, vacht: [.85, .42, .9], haar: .026, kopHaar: .20, pootHaar: .12, oog: [.0540, 1.882, .0790], neus: [0, 1.835, .27], kopY: 1.70, lid: .0315, halsband: { r: .168, y: 1.590, uit: .040, z: -.025, kant: .16 }, kopMaat: 1.62, nek: -.075, handMaat: 1.05, oren: 'hang', pas: 1, wiegel: 1, wijd: .20, beenWijd: .04, duikY: .34, bek: .12, rand: 0x1a2438,
  staart: { ren: [.30, -.15, -.35, -.20, -.1], loop: [.05, 0, 0, 0, 0], wacht: [.02, 0, 0, 0, 0], sip: [-1.05, -.3, -.3, -.2, 0], kwispel: .9 }, staartZij: [0, 0, 0, 0, 0], stof() {}, grond: [['voet', 0, -.105, -.09], ['voet', 0, -.105, .25], ['knie', 0, -.03, .06]], hoed: { y: .235, z: -.01, s: .9 }
}, opt); return f; };

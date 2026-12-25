// Inkt, de octopus: geniale uitvinder en ontdekkingsreiziger. Vorm in fig-inkt-lijf.js (gegenereerd), motor in figuur.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-inkt-lijf.js'), haal('./figuur.js')]);
// 0 huid [kleur, buik, punten], 1 zuignap, 2 jas [stof, bies, voering], 3 revers en manchet, 4 koper, 5 oog, 6 leer, 7 kompas, 8 broek, 9 donker, 10 vest, 11 mond, 12 tong, 15 wenkbrauw
export const LAK = {
  paars: ['Paars', 0, 0x8450f0, {}],
  koraal: ['Koraal', 100, 0xff6a4c, { 0: [0xfa5030, 0xffc890, 0xffe060], 1: [0xffe8c8], 15: [0xa82414] }],
  lagune: ['Lagune', 150, 0x18c0b8, { 0: [0x0cb4b0, 0xb8f8d0, 0xf8f860], 1: [0xecfce0], 15: [0x056468] }],
  nacht: ['Nacht', 250, 0x2c48a8, { 0: [0x2440a0, 0x78a0f0, 0x30f0ff], 1: [0xb8dcff], 15: [0x0c1a54] }],
  roze: ['Roze', 200, 0xff78b8, { 0: [0xf858a4, 0xffd0e6, 0x9a6cff], 1: [0xffecf6], 15: [0xa02068] }]
};
export const ONDERDELEN = {
  huid: { naam: 'Kleur', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  jas: { naam: 'Jas', kleur: true, keuzes: { blauw: ['Helderblauw', 0, 0x1a62e8], rood: ['Wijnrood', 100, 0xc01c30], groen: ['Flesgroen', 100, 0x108a54], zwart: ['Zwart', 150, 0x24242e], zand: ['Zand', 150, 0xe0b46c] } },
  voering: { naam: 'Voering', kleur: true, keuzes: { oranje: ['Oranje', 0, 0xff8014], turkoois: ['Turkoois', 50, 0x18c8b0], rood: ['Rood', 50, 0xe02838], goud: ['Goud', 100, 0xf8c030] } },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { goud: ['Goud', 0, 0xf4a80c], groen: ['Groen', 100, 0x58c832], blauw: ['Blauw', 100, 0x30a8f0], rood: ['Rood', 200, 0xf04020] } }
};
// golven van de rugtentakels: [bot, hoe ver, achterstand]; de snor: [bot, stijfheid]
const RUG = [['1', .07, 0], ['2', .11, .9], ['3', .16, 1.8], ['4', .24, 2.7]], SNOR = [['snora', .06, 0], ['snorb', .09, .7], ['snorb2', .20, .7]];
function los({ bij, t, S, ren, waai, krul, zij, fase, plat, sin, max, TAU, w, op = S === 'juich' || S === 'hallo' }) {
  const lucht = S === 'sprong' || S === 'salto' || S === 'val', sip = S === 'sip' ? 1 : 0, snelheid = ren ? 2.4 : op ? 3 : 1.25;
  for (const z of 'LR') {
    const s = z === 'L' ? 1 : -1, f = t * snelheid + (s > 0 ? 0 : 1.1), dij = bij['dij' + z].rotation.x;
    for (const [n, a, d] of RUG) {
      const i = +n, g = sin(f - d), h = sin(f * .73 - d + 1.3);
      bij['tb' + n + z].rotation.set(-krul * .10 + waai * (i < 3 ? .12 : .20) + a * h * .7 + (op ? -.05 : 0), s * (waai * .22 + a * .5 * g) - zij * .12, s * (a * g + (op ? .10 : 0) - sip * .20 - waai * .08 + krul * .10));
      bij['to' + n + z].rotation.set(-krul * .10 + waai * .10 + a * h * .7, s * (waai * .20 + a * .6 * h) - zij * .12, s * (a * g + (op ? .16 : 0) - sip * .05 + waai * .05 + krul * .08));
    }
    // de snor veert na en wappert langs de wangen bij het rennen
    for (const [n, a, d] of SNOR) { const twee = n.endsWith('2'), g = sin(t * 2.1 - d - (twee ? .8 : 0) + s * .3); bij[n + z].rotation.set(-krul * (twee ? .5 : .28) + waai * (twee ? .35 : .18) * (n === 'snora' ? .3 : 1) + a * .35 * g, zij * .3, s * (a * .45 * g + (n === 'snora' ? .05 * g - sip * .30 + (op ? .10 : 0) : 0)) + zij * (twee ? .5 : .3)); }
    // de panden lopen mee met de benen: voor als de knie omhoog komt, achter als het been naar achteren gaat
    const voor = Math.min(0, dij), acht = max(0, dij), wap = sin((ren ? fase * TAU * 2 : t * 1.7) + s * .6);
    bij['jasv1' + z].rotation.set(voor * .92 - .02 + krul * .15, 0, s * (.03 + (lucht ? .15 : 0) + waai * .10) + zij * .1); bij['jasv2' + z].rotation.set(-voor * .35 + waai * .25 + krul * .3 + .03 * wap, 0, s * .02 + zij * .12);
    bij['jasa1' + z].rotation.set(max(acht * .85, waai * .75) + .02 - krul * .30 - (plat ? .1 : 0), 0, s * (.02 + waai * .10) + zij * .1); bij['jasa2' + z].rotation.set(waai * (.45 + .25 * wap) - krul * .40 + .03 * wap, 0, s * .02 + zij * .15);
  }
  bij.kuif.rotation.set(krul * .30 + waai * .10 + .025 * sin(t * 1.9), zij * .35, zij * .15 + .02 * sin(t * 1.3));
}
const GLSL = `
  // weinig en grote ringen: in elk vakje van een scheef rooster zit een bol, de huid snijdt die tot een cirkel
  if (mi == 0) { mat3 dr = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6); float dicht = (1. - vT) * smoothstep(-.02, .10, distance(p, uO) - .19) * (1. - vD); K = mix(K * .94, uA[mi] * 1.12 + .02, smoothstep(1.5, 2.2, vR.y) * dicht);
    vec3 q = dr * vR * 4.6 + 1.3, c = floor(q), f = q - c - .5; float r1 = hs(c + 1.7), R = .26 + .14 * r1; f -= (vec3(hs(c + 3.1), hs(c + 5.3), hs(c + 9.7)) - .5) * (.96 - 2. * R); float d = length(f) / R, rg = smoothstep(.20, .14, abs(d - .76)), st = smoothstep(.34, .28, d);
    float m = max(rg, st) * dicht; K = mix(K, mix(uB[mi], uA[mi], .18), m); licht += .05 + .05 * m + .14 * vD; mr.x += .04; }
  // bies langs de losse panden en een stiksel ernaast
  if (mi == 2 && p.y < .80) { float k1 = clamp((.80 - p.y) / .52, 0., 1.), h = atan(p.x, p.z), m = (h - 1.62 - .03 * k1) * (.18 + .15 * k1); bool v = m < .005; float e = v ? min(-m, p.x - .030 - .15 * pow(k1, .8)) : min(m - .010, p.x - .006 - .055 * pow(k1, 1.5)); e = min(e, p.y - (.37 + (v ? .05 * smoothstep(0., .2, p.x) : -.02)));
    float b = smoothstep(.026, .022, e); K = mix(K, uB[mi], b * (1. - vD)); mr.x -= .25 * b; }
  if (mi == 5) licht += .10;
  if (mi == 7) { vec2 q = (vR.xy - vec2(0., .80)) / .067; float r = length(q), h = atan(q.x, q.y), st = smoothstep(.10, .04, abs(fract(h * 1.9099 + .5) - .5) / 1.9099 * r * 2.) * smoothstep(.72, .76, r) * smoothstep(.95, .91, r); K = mix(uA[mi], vec3(.03, .05, .12), max(st, smoothstep(.03, .01, abs(r - .66)))); float w = .6 + .5 * sin(uTijd * .9) + .12 * sin(uTijd * 5.); vec2 e = vec2(sin(w), cos(w)), m = vec2(dot(q, e), dot(q, vec2(e.y, -e.x))); float nl = smoothstep(.02, -.02, abs(m.y) - .19 * (1. - abs(m.x) / .62)); K = mix(K, m.x > 0. ? uB[mi] : vec3(.03, .05, .14), nl); K = mix(K, vec3(.8, .4, .12), smoothstep(.12, .09, r)); }
`;
export const maak = (THREE) => maakFiguur(THREE, LIJF, {
  id: 'inkt', LAK, ONDERDELEN, los, glsl: GLSL,
  ouder: { tb1: 'borst', tb2: 'tb1', tb3: 'tb2', tb4: 'tb3', to1: 'buik', to2: 'to1', to3: 'to2', to4: 'to3', snora: 'hoofd', snorb: 'hoofd', snorb2: 'snorb', jasv1: 'heup', jasv2: 'jasv1', jasa1: 'heup', jasa2: 'jasa1' },
  dubbel: ['tb1', 'tb2', 'tb3', 'tb4', 'to1', 'to2', 'to3', 'to4', 'snora', 'snorb', 'snorb2', 'jasv1', 'jasv2', 'jasa1', 'jasa2'],
  kleurVan: { jas: [[2, 'uA']], voering: [[3, 'uA'], [2, 'uC']], ogen: [[5, 'uA']] },
  stof: {
    0: { k: [0x7a40f0, 0xd0b4ff, 0x40f0f0], ruw: .38, lak: .4 }, 1: { k: [0xf4e4ff], ruw: .4, lak: .3 }, 2: { soort: 'stof', k: [0x1a62e8, 0xffb040, 0xff8014], ruw: .75, sterk: .3 }, 3: { soort: 'stof', k: [0xff8014], ruw: .7, sterk: .3 },
    4: { soort: 'metaal', k: [0xf08a48, 0xffc070], ruw: .28, metaal: .85, sterk: .4 }, 5: { soort: 'oog', k: [0xffb010, 0xfffcf4], ruw: .06, lak: 1 }, 6: { soort: 'leer', k: [0xa85a28, 0xc87838], ruw: .5, lak: .25, sterk: .4 }, 7: { k: [0xfff4d8, 0xf03020], ruw: .2, lak: 1, gloed: .12 },
    8: { soort: 'stof', k: [0xe8c890], ruw: .8, sterk: .3 }, 9: { k: [0x4a2c20], ruw: .6 }, 10: { soort: 'stof', k: [0xfff0d0], ruw: .8, maat: .8, sterk: .3 }, 11: { k: [0x4a1038], ruw: .5 }, 12: { k: [0xff6c90], ruw: .35, lak: .5, gloed: .12 }, 15: { k: [0x3c1a9c], ruw: .45, lak: .3 }
  },
  oog: [.150, 1.772, .150], pupil: [.80, .36, .66, .16], lid: .104, kopMaat: 1, benen: [.297, .312], duikY: .46, beenWijd: .05, wijd: .10,
  grond: [['voet', 0, -.115, -.135], ['voet', 0, -.115, .285], ['knie', 0, -.03, .06]],
  krul: { y: .765, z: -.04, s: .40, rx: 0 }, hoed: { y: .68, z: -.06, s: 2 },
  houdingen: {
    // eureka: één krul omhoog met een nieuw idee, de andere arm in de zij
    wacht: ({ t, bw, sin }) => { const a = sin(t * 2), k = sin(t * .5), s = sin(t * 1.7); return { op: 0, heup: [-.02, .12, .10], borst: [-.02 + .014 * a, -.10, -.17], hals: [.02, -.04, .03], hoofd: [-.05 - .012 * a, -.04 + .14 * k, .10 + .03 * k], L: [.35 + .03 * a, .58, -.55, -1.30], R: [.35 + .03 * a, 1.55, 0, -1.20 + .10 * s], hv: [.1, .1, -.15 + .15 * s, .1], bL: [-.04, bw + .06, .08, 0], bR: [-.20, bw + .12, .30, .02], kijk: [k * .12, .06] }; },
    sip: ({ t, w, bw, sin }) => ({ op: 0, heup: [.05, 0, .03], borst: [.20 + .02 * sin(t * 2), .06, 0], hals: [.10, 0, 0], hoofd: [.18 + .02 * sin(t * 2), -.05 + .06 * sin(t * .9), .10], L: [-.12, w, -.3, -.25], R: [-.16, w, -.3, -.30], hv: [.2, 0, .2, 0], bL: [-.10, bw, .16, 0], bR: [.03, bw, .10, 0], kijk: [0, -.14] }),
    // armen en tentakels wijd omhoog, naast de grote kop
    juich: ({ t, bw, sin, max, lerp, TAU }) => { const f = (t * 1.35) % 1, j = max(0, sin(f * TAU)), b = max(0, -sin(f * TAU)); return { op: .22 * j, heup: [.06 * b, .25 * sin(t * 2.6), .05], borst: [.08 * b - .14 * j, .15 * sin(t * 4.2), 0], hoofd: [-.16 * j, 0, .08 * sin(t * 4.2)], L: [-.35, lerp(1.7, 2.15, j), 0, lerp(-.8, -.2, j)], R: [-.35, lerp(1.7, 2.15, j), 0, lerp(-.8, -.2, j)], hv: [-.3, 0, -.3, 0], bL: [-.3 * b - .1 * j, bw, .6 * b + .2 * j, .9 * j], bR: [-.3 * b - .15 * j, bw, .6 * b + 1.3 * j, 1.2 * j] }; }
  }
});

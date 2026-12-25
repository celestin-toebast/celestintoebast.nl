// Rif, de haaienvechter: grote kop met een brede scheve grijns, een paar brede strepen op zijn huid, een zwembroek en een ketting van touw en schelp. Vorm in fig-rif-lijf.js (gegenereerd met bron/rif.py).
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-rif-lijf.js'), haal('./figuur.js')]);
// nummers: 0 huid [rug, buik, strepen], 1 broek [stof, golf, schuim], 2 band, 3 tanden, 4 mond, 5 oog, 6 tong, 7 donker, 8 touw, 9 schelp, 10 polsband, 11 metaal, 12 nagels, 13 koord en kralen
export const LAK = {
  staal: ['Haaiblauw', 0, 0x1f8ee0, {}],
  diep: ['Diepzee', 150, 0x2a3fb8, { 0: [0x2a3fb8, 0xdcefff, 0x35d0e8] }],
  tijger: ['Tijgerhaai', 200, 0xf09a2c, { 0: [0xf09a2c, 0xfff2d4, 0x5a2c14] }],
  koraal: ['Koraal', 250, 0xf0503c, { 0: [0xf0503c, 0xffeede, 0x9c1a34] }],
  nacht: ['Nachthaai', 400, 0x3a4058, { 0: [0x3a4058, 0xdfe8f4, 0x7af0ff] }]
};
const kl = (naam, o) => ({ naam, kleur: true, keuzes: o });
export const ONDERDELEN = {
  huid: { naam: 'Kleur', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  broek: kl('Broek', { rood: ['Vuurrood', 0, 0xf23a1c], zwart: ['Zwart', 50, 0x1d2026], geel: ['Zonnegeel', 100, 0xf0a818], paars: ['Paars', 150, 0x5b2f9c], groen: ['Zeegroen', 200, 0x0f8f7c] }),
  ogen: kl('Ogen', { goud: ['Goud', 0, 0xffb300], ijs: ['IJsblauw', 50, 0x58d8ff], groen: ['Groen', 100, 0x7be03a], rood: ['Rood', 200, 0xff4428] }),
  band: kl('Polsband', { turkoois: ['Turkoois', 0, 0x12b5a8], oranje: ['Oranje', 50, 0xf07818], wit: ['Wit', 100, 0xe8e4da], zwart: ['Zwart', 150, 0x202228] })
};
// tekening op de huid: scherpe lijn tussen rug en buik en een paar brede strepen. vT zegt welk deel het is (0 romp, .25 been, .5 staart, .75 kop, 1 arm); lijf en ledematen zijn in bron/rif.py 1 / .9 zo groot, de kop 1 / 1.1 getekend
const GLSL = `
vec3 r0 = vR; if (mi != 5 && !(vT > .7 && vT < .8 && mi == 0)) { p /= .90; r0 /= .90; } else if (mi != 5) { p = (p - vec3(0., 1.44, 0.)) / 1.10 + vec3(0., 1.50, 0.); r0 = vec3(p.x * sign(vR.x), p.yz); }
if (mi == 0) {
  float e = .0012 + length(fwidth(vR)) * .8, s = sign(vR.x), n1 = vn(vR * 7.), wit0 = -.05, st = 9.;
  if (vT < .12) { wit0 = p.y > 1.45 ? p.z - (.020 - .42 * (p.y - 1.62)) : p.z - (.091 - .10 * (1.45 - p.y)); float u = atan(p.x, -p.z) / 1.75; for (int i = 0; i < 3; i++) { float y0 = 1.10 + .145 * float(i); st = min(st, abs(p.y - y0 - .055 * u * u) - .030 * (1. - u)); } }
  else if (vT < .37) { float a = abs(atan(p.x - .164, -p.z)) / 2.3; st = min(abs(p.y - .420 - .03 * a) - .026 * (1. - a), abs(p.y - .315 - .03 * a) - .020 * (1. - a)); wit0 = .030 - p.y; }
  else if (vT < .62) { float c = p.z > -.5 ? .90 + (p.z + .14) * .55 : .70 + (p.z + .5) * .10; wit0 = p.z < -.90 ? -.05 : c - .035 - p.y; for (int i = 0; i < 3; i++) st = min(st, abs(p.z + .27 + .165 * float(i) - .25 * (p.y - c)) - .034 * smoothstep(-.10, .12, p.y - c)); }
  else if (vT < .87) { float m = 1.640 + 1.75 * min(p.x * p.x, .0576) + .055 * clamp(r0.x, -.24, .24); wit0 = mix(1.735 + .35 * (p.z + .06), m + .042, smoothstep(.02, .16, p.z)) - p.y; float u = atan(p.x, p.y - 1.80) / 1.75; for (int i = 0; i < 3; i++) st = min(st, abs(p.z + .015 + .092 * float(i) + .05 * u) - .027 * (1. - u)); st = p.y > 1.78 ? st : 9.; }
  else { float c = .372 + (1.44 - p.y) * .165, a = abs(atan(p.x - c, p.z + .02) - 1.5) / 1.6; wit0 = p.y < .82 ? -.05 : (c - .040 - p.x) - .03 * smoothstep(1.36, 1.46, p.y); st = p.y > 1.18 ? min(abs(p.y - 1.420 + .05 * a) - .032 * (1. - a), abs(p.y - 1.300 + .05 * a) - .027 * (1. - a)) : 9.; }
  float buik = smoothstep(-e, e, wit0); vec3 rug = uA[0] * (.95 + .10 * n1); rug = mix(rug, uC[0], smoothstep(e, -e, st)); K = mix(rug, uB[0], buik);
  if (vT > .7 && vT < .8 && p.x > .1) { float d = 9.; for (int i = 0; i < 3; i++) { float j = float(i), y = p.y - 1.690 + .006 * j; d = min(d, max(abs(p.z + .050 + .050 * j - 2.2 * y * y + .16 * y) - .0085 * sqrt(max(0., 1. - pow(y / .076, 2.))), abs(y) - .076 + .010 * j)); } K = mix(K, uC[0] * .35, smoothstep(.003, -.002, d) * .9); }
  if (vT > .7 && vT < .8 && vR.z > .05) { vec2 q = vec2(r0.x + .150, r0.y - 1.945); float l = max(abs(q.x + .30 * q.y) - .0085 * (1. - pow(abs(q.y) / .085, 2.)), abs(q.y) - .085); K = mix(K, mix(uB[0], vec3(1., .62, .56), .6), smoothstep(e, -e, l) * .9); }   // litteken door zijn opgetrokken wenkbrauw
  bult = vn(vR * 60.) * ver(60.); bultK = .0005; mr.x -= .05 * buik; licht += .06;
}
if (mi == 1) {   // zwembroek: overslaande golven rondom, met schuim en een tweede golf erachter
  float a = atan(vR.z, p.x - .14) / 6.2832 * 4., y = p.y - .505, w = .0014 + length(fwidth(vR)) * .7; vec3 b = uA[1] * (K / max(uA[1], vec3(.02)));
  float g = 9., g2 = 9.; for (int i = 0; i < 2; i++) { float A = i == 0 ? .175 : .165, o = i == 0 ? .0 : .5, l = i == 0 ? .0 : .110, q = clamp((y - l) / A, 0., 1.), u = a + o - .42 * q * q * q, h = l + .012 + A * pow(1. - abs(sin(3.14159 * u)), 1.5), d = (y - h) * .55; if (i == 0) g = d; else g2 = d; }
  K = mix(K, vec3(.03, .42, .50), smoothstep(w, -w, g2)); K = mix(K, uC[1], smoothstep(w, -w, abs(g2) - .0032) * .95);
  K = mix(K, uB[1] * (.85 + .3 * vn(vR * 50.)), smoothstep(w, -w, g)); K = mix(K, uC[1], smoothstep(w, -w, abs(g) - .0062)); if (p.y > .90) K = b * .95;
}
if (mi == 9) { K = mix(uA[9], uB[9], .5 + .5 * sin(vT * 38.)); K = mix(K, uC[9], smoothstep(.45, 1., vT) * .8); }
if (mi == 3) K *= mix(vec3(.86, .74, .55), vec3(1.), smoothstep(.35, .8, vA));
`;
// w = hoe wijd de armen hangen, H = heuphoogte
const HOUD = {
  // gewicht op één been, borst vooruit, een vuist in de zij en de andere hand uitdagend voor zich
  wacht: ({ t, w, bw, sin }) => { const a = sin(t * 1.9), k = sin(t * .5), g = Math.max(0, sin(t * .5 + 1.2)); return { op: 0, heup: [.0, .20, .11], borst: [-.10 + .02 * a, -.16 + .04 * k, -.19], hals: [.04, -.04, .02], hoofd: [.04 - .015 * a, -.05 + .16 * k, .13 + .02 * k], L: [.18, w + .36 + .02 * a, -.45, -.60 - .10 * g], R: [-.30, w + .34 + .02 * a, -.62, -1.15 - .16 * g], hv: [.1, .12, .1, .05], bL: [-.22, bw + .20, .30, 0], bR: [.0, bw + .12, .06, 0], kijk: [.12 * k, 0] }; },
  hallo: ({ t, w, bw, sin }) => { const z = sin(t * 9), p = HOUD.wacht({ t, w, bw, sin }); p.R = [-.05, 1.50, 1.45, -1.50 + .32 * z]; p.hv = [.1, .12, 0, 0]; p.hoofd = [.0, -.08, -.08]; return p; },
  sip: ({ t, w, bw, sin }) => ({ op: 0, heup: [.05, 0, .03], borst: [.20 + .02 * sin(t * 2), .05, 0], hals: [.10, 0, 0], hoofd: [.10 + .02 * sin(t * 2), -.06 + .08 * sin(t * .9), .10], L: [-.12, w * .8, -.3, -.22], R: [-.16, w * .8, -.3, -.28], hv: [.2, 0, .2, 0], bL: [-.10, bw + .06, .16, 0], bR: [.03, bw + .06, .10, 0], kijk: [.05 * sin(t * .9), -.22] }),
  juich: ({ t, w, bw, sin, max, lerp, TAU }) => { const f = (t * 1.3) % 1, j = max(0, sin(f * TAU)), b = max(0, -sin(f * TAU)); return { op: .24 * j, heup: [.08 * b, .22 * sin(t * 2.6), 0], borst: [.12 * b - .20 * j, .10 * sin(t * 4), 0], hals: [-.05 * j, 0, 0], hoofd: [-.12 * j, 0, .08 * sin(t * 4)], L: [-.10, lerp(1.35, 2.05, j), 1.45, lerp(-2.05, -.95, j)], R: [-.10, lerp(1.35, 2.05, j), 1.45, lerp(-2.05, -.95, j)], hv: [0, 0, 0, 0], bL: [-.4 * b - .2 * j, bw + .10, .8 * b + .4 * j, .7 * j], bR: [-.4 * b - .1 * j, bw + .10, .8 * b + 1.1 * j, 1. * j] }; }
};
// hoe ver de vingers dicht zijn per houding: 0 = open, 1 = vuist
const GREEP = { wacht: .55, ren: .95, struikel: .1, juich: 1, hallo: 0, duw: 0, sip: .35, lopen: .6, sprong: .3, salto: .9, duik: .05, vlieg: .8, val: 0 };
export const maak = (THREE) => { let greep = .5; return maakFiguur(THREE, LIJF, {
  id: 'rif', LAK, ONDERDELEN, kleurVan: { broek: [[1, 'uA']], ogen: [[5, 'uA']], band: [[10, 'uA']] }, ouder: { ving: 'hand', ving2: 'ving' }, dubbel: ['ving', 'ving2'],
  stof: { 0: { k: [0x1f8ee0, 0xeaf3fa, 0x0a2f80], ruw: .40, lak: .35 }, 1: { soort: 'stof', k: [0xf23a1c, 0x123a8c, 0xfff3d6], ruw: .8, sterk: .4 }, 2: { soort: 'stof', k: [0xfff6e2], ruw: .85, sterk: .4 }, 3: { k: [0xffffff], ruw: .20, lak: .8 }, 4: { k: [0x4a0b1c], ruw: .5, lak: .4 }, 5: { soort: 'oog', k: [0xffb300, 0xffffff], ruw: .06, lak: 1 }, 6: { k: [0xee6a80], ruw: .4, lak: .6 }, 7: { k: [0x0c1836], ruw: .45 },
    8: { soort: 'stof', k: [0xe0b468], ruw: .9, sterk: .9 }, 9: { k: [0xffe0c8, 0xff8f5c, 0xfff4e6], ruw: .3, lak: .7 }, 10: { soort: 'stof', k: [0x12b5a8], ruw: .7, sterk: .5 }, 11: { soort: 'metaal', k: [0xf0c050], ruw: .3, metaal: .95 }, 12: { k: [0xffffff], ruw: .3, lak: .6 }, 13: { k: [0x12a59a], ruw: .4, lak: .5 } },
  glsl: GLSL, benen: [.335, .322], grond: [['voet', 0, -.129, -.117], ['voet', 0, -.126, .33], ['knie', 0, -.03, .06]], wijd: .16, beenWijd: .03, duikY: .40, oog: [.1320, 1.858, .1650], pupil: [1.12, .40, .74, .22], lid: .076, krul: { y: .575, z: -.02, s: .32, rx: -.05 }, hoed: { y: .50, z: -.05, s: 1.95, diep: .5 }, staartZij: [.30, .28, .26, .24, 0], houdingen: HOUD,
  los({ bij, dt, S, t, sin }) { greep += ((GREEP[S] ?? .4) + (S === 'wacht' ? .40 * Math.max(0, sin(t * .5 + 1.2)) : 0) - greep) * (1 - Math.exp(-dt * 10)); for (const z of 'LR') { const s = z === 'L' ? -1 : 1; bij['ving' + z].rotation.set(0, 0, s * greep * 1.45); bij['ving2' + z].rotation.set(0, 0, s * greep * 1.65); } }
}); };

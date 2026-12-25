// Axa, de axolotl: roze glanshuid, zes geveerde kieuwen die naveren, een open lach, een duikbril om haar hals, een kort jack, een broek met een belletje en stevige laarzen. Vorm in fig-axa-lijf.js (gegenereerd met bron/axa.py).
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-axa-lijf.js'), haal('./figuur.js')]);
// nummers: 0 huid [kleur, buik, sproeten], 1 jack [stof, bies, plaatje], 2 ribboord en biezen, 3 kieuwen [veer, punt, steel], 4 mond, 5 oog, 6 tong, 7 donker, 8 shirt, 9 broek [stof, omslag], 10 leer, 11 goud, 12 laars [leer, zool, neus], 13 glas, 14 vin, 15 rubber
export const LAK = {
  roze: ['Zuurstokroze', 0, 0xff7d9b, {}],
  goud: ['Goudgeel', 100, 0xf5c04a, { 0: [0xf2b43c, 0xfff0bd, 0xc8641a], 3: [0xf0641e, 0xffd06a, 0xf0a030], 14: [0xffb040, 0xffe9a0] }],
  wild: ['Wild', 200, 0x86a34a, { 0: [0x86a34a, 0xf0edb0, 0x3f5a24], 3: [0xd8304a, 0xff9a62, 0xa8503c], 14: [0x9ab84a, 0xeef0a0] }],
  blauw: ['Blauwe parel', 300, 0x7fb4f0, { 0: [0x6aa0ea, 0xe4f2ff, 0x2c4fb4], 3: [0x6a30e0, 0xf08cff, 0x5a78e0], 14: [0x70b0ff, 0xd8f0ff] }],
  nacht: ['Sterrennacht', 450, 0x5a46b4, { 0: [0x5a46b4, 0xb8a4f4, 0x7af0ff], 3: [0x10c8d8, 0xc8fff4, 0x5a60c8], 14: [0x3a6ad8, 0x9af4ff] }]
};
const kl = (naam, o) => ({ naam, kleur: true, keuzes: o });
export const ONDERDELEN = {
  huid: { naam: 'Kleur', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  jack: kl('Jack', { turkoois: ['Turkoois', 0, 0x0cb4b0], oranje: ['Oranje', 50, 0xf0701c], paars: ['Paars', 100, 0x6a35b8], geel: ['Regengeel', 150, 0xf4bc18], zwart: ['Zwart', 200, 0x22242c] }),
  laarzen: kl('Laarzen', { geel: ['Geel', 0, 0xf6a91c], rood: ['Rood', 50, 0xd8322c], wit: ['Wit', 100, 0xe9e6de], paars: ['Paars', 150, 0x6a35b8] }),
  ogen: kl('Ogen', { pruim: ['Pruim', 0, 0x9a45d0], zee: ['Zeeblauw', 50, 0x1f8fd0], amber: ['Amber', 100, 0xd8821c], groen: ['Groen', 150, 0x3aa850] })
};
const GLSL = `
vec3 r0 = vR; bool kop_ = mi == 0 && vT > .5; if (kop_) { p = (p - vec3(0., 1.105, -.015)) / 1.28 + vec3(0., 1.21, -.015); r0 = vec3(p.x * sign(vR.x), p.yz); }   // de kop is in bron/axa.py rond een ander punt getekend
if (mi == 0) {   // glanzende, egale huid: lichte buik en kin, blosjes en een paar sproeten
  float n1 = vn(vR * 9.), s = sign(vR.x), e = .0012 + length(fwidth(vR)) * .8; K = uA[0] * (.97 + .06 * n1);
  float licht_ = kop_ ? smoothstep(1.400, 1.300, p.y) * smoothstep(-.08, .10, p.z) : p.y > .9 ? smoothstep(.0, .06, p.z) : p.z < -.09 ? smoothstep(.01, -.05, p.y - (.52 + .20 * smoothstep(-.4, -.1, p.z))) : 0.; K = mix(K, uB[0], licht_ * .8);
  if (kop_) { K = mix(K, mix(uA[0], uC[0], .55), .60 * smoothstep(.070, .015, length((p - vec3(.226, 1.405, .150)) * vec3(1., 1.3, .7))));
    float d = 9.; const vec3 S[3] = vec3[3](vec3(.216, 1.418, .0080), vec3(.240, 1.404, .0065), vec3(.222, 1.392, .0065)); if (p.z > .06) for (int i = 0; i < 3; i++) d = min(d, length(p.xy - S[i].xy) - S[i].z); K = mix(K, uC[0], smoothstep(e, -e, d) * .75);
    for (int i = 0; i < 3; i++) { vec3 m = vec3(.05 * float(i - 1), 1.640 - .012 * abs(float(i - 1)), -.09 - .02 * abs(float(i - 1))); if (p.z < .02) K = mix(K, uC[0], .5 * smoothstep(e, -e, length(r0 - m) - .016)); } }   // drie grote stippen achterop
  bult = vn(vR * 60.) * ver(60.); bultK = .0004; licht += .07; K *= mix(uA[0] * .5 + .5, vec3(1.), smoothstep(.45, 1., vA));
}
if (mi == 3) { vec3 veer = mix(uA[3] * .85, uB[3], smoothstep(.35, 1., vT)); K = mix(veer, uC[3], vD * .8); licht += .16 + .22 * vT * (1. - vD); }
if (mi == 1) {   // jack: stiksels, en achterop een ronde badge met een golf
  float w = .0013 + length(fwidth(vR)) * .7; if (p.y > .86 && p.x < .15 && vR.z < -.03) { vec2 q = vec2(-vR.x, vR.y - .955); float r = length(q), ring = abs(r - .066) - .0045; q.x += .0; float u = q.x / .044, h = -.012 + .030 * pow(1. - abs(sin(1.5708 * (u - .55 * smoothstep(-.02, .03, q.y) + .1))), 1.4); vec3 b = mix(uB[1], uA[1] * .45, smoothstep(w, -w, q.y - h)); b = mix(b, uC[1], smoothstep(w, -w, abs(q.y - h) - .0035)); b = mix(b, uC[1], smoothstep(w, -w, length(q - vec2(-.026, .030)) - .009)); K = mix(K, b, smoothstep(w, -w, r - .066)); K = mix(K, uC[1], smoothstep(w, -w, ring)); }
  if (p.x > .165) { float a = atan(p.x - .22, p.z + .012), b = abs(abs(a - 1.35) - .30) * .062 - .0055; K = mix(K, uC[1], smoothstep(w, -w, b)); }
  float nd = min(abs(p.y - .985 - .10 * p.x), 9.); if (p.x < .16) K *= 1. - .35 * smoothstep(w + .0012, .0, nd) * step(.05, p.x) * step(.0, vR.z); }
if (mi == 8) { float w = .0012 + length(fwidth(vR)) * .7, f = abs(fract(p.y / .036) - .5) * .036; K = mix(K, uB[8] * .95, smoothstep(w, -w, f - .0055)); }
if (mi == 13) { float g1 = vn(vR * 14.); K = mix(uA[13] * .35, uB[13], smoothstep(.35, .75, g1)); float str = smoothstep(.006, .002, abs(fract((r0.x * .8 + r0.y) * 9.) - .4) * .11 - .010); K = mix(K, vec3(1.), str * .55); licht += .10; }
if (mi == 14) {   // de vin: licht naar de rand, met een paar brede aders
  float a1 = atan(p.y - .50, p.z + .45), rad = abs(fract((p.z * .9 + .35 * abs(p.y - .50)) * 13. + .4 * vn(vR * 12.)) - .5); K = mix(uA[14], uB[14], smoothstep(.15, 1., vT)); K = mix(K, uA[3], .42 * smoothstep(.16, .03, rad) * smoothstep(.1, .5, vT)); K = mix(K, uB[14] * 1.05, .6 * smoothstep(.55, 1., vD)); licht += .20; }
if (mi == 5 && uKnip < .5) { vec3 e2 = normalize(p - uO), h2 = normalize(vec3(.02, -.52, 1.)), h3 = normalize(vec3(.40, .12, 1.)), h5 = normalize(vec3(-.12, -.40, 1.)); wit += .55 * smoothstep(.085, .060, acos(clamp(dot(e2, h3), -1., 1.))) + .35 * smoothstep(.060, .040, acos(clamp(dot(e2, h5), -1., 1.))); K += uA[5] * .55 * smoothstep(.62, .20, acos(clamp(dot(e2, h2), -1., 1.))); }
`;
// w = hoe wijd de armen hangen. Alles veert: ze staat nooit helemaal stil
const HOUD = {
  // hand in de zij, op de maat wippen, de andere hand losjes voor zich
  wacht: ({ t, w, bw, sin }) => { const a = sin(t * 5.2), v = .5 + .5 * a, k = sin(t * .7), z = sin(t * 2.6); return { op: 0, heup: [.02, .14, .09 + .05 * z], borst: [-.08 + .02 * a, -.10 + .05 * z, -.14 - .05 * z], hals: [.02, 0, .02 * z], hoofd: [-.02 - .03 * v, -.06 + .14 * k, .10 + .05 * z], L: [.34, .98, -1.10, -1.72], R: [-.20 + .10 * z, w + .46, -.25, -1.10 - .16 * a], hv: [0, 0, .1, 0], bL: [-.10 - .10 * v, bw + .08, .20 + .20 * v, 0], bR: [-.06 - .10 * v, bw + .10, .16 + .20 * v, 0], kijk: [.13 * k, .02] }; },
  hallo: ({ t, w, bw, sin }) => { const z = sin(t * 12), p = HOUD.wacht({ t, w, bw, sin }); p.R = [-.55, 1.42 + .06 * z, 1.45, -1.30 + .36 * z]; p.hv = [0, 0, 0, 0]; p.hoofd = [-.05, -.08, -.14 + .04 * z]; return p; },
  sip: ({ t, w, bw, sin }) => ({ op: 0, heup: [.05, 0, .03], borst: [.20 + .02 * sin(t * 2), .05, 0], hals: [.10, 0, 0], hoofd: [.10 + .02 * sin(t * 2), -.06 + .08 * sin(t * .9), .10], L: [-.12, w * .8, -.3, -.22], R: [-.16, w * .8, -.3, -.28], hv: [.2, 0, .2, 0], bL: [-.10, bw + .02, .16, 0], bR: [.03, bw + .02, .10, 0], kijk: [.05 * sin(t * .9), -.22] }),
  juich: ({ t, w, bw, sin, max, lerp, TAU }) => { const f = (t * 1.7) % 1, j = max(0, sin(f * TAU)), b = max(0, -sin(f * TAU)), z = sin(t * 1.7 * Math.PI); return { op: .34 * j, heup: [.06 * b, .35 * z, .06 * z], borst: [.10 * b - .16 * j, .10 * z, 0], hals: [0, 0, 0], hoofd: [-.14 * j + .05 * b, 0, .10 * z], L: [-.10, lerp(1.15, 2.10, j), 1.3, lerp(-1.75, -.30, j)], R: [-.10, lerp(1.15, 2.10, j), 1.3, lerp(-1.75, -.30, j)], hv: [0, 0, 0, 0], bL: [-.45 * b - .7 * j * max(0, z), bw + .10 + .20 * j, .9 * b + 1.5 * j * max(0, z), .8 * j], bR: [-.45 * b - .7 * j * max(0, -z), bw + .10 + .20 * j, .9 * b + 1.5 * j * max(0, -z), .8 * j] }; }
};
const GREEP = { wacht: .55, ren: .95, struikel: .1, juich: .1, hallo: 0, duw: 0, sip: .35, lopen: .6, sprong: .2, salto: .9, duik: .05, vlieg: .2, val: 0 };
export const maak = (THREE) => { let greep = .5, sl = 0, slV = 0; return maakFiguur(THREE, LIJF, {
  id: 'axa', LAK, ONDERDELEN, kleurVan: { jack: [[1, 'uA']], laarzen: [[12, 'uA']], ogen: [[5, 'uA']] }, ouder: { ving: 'hand', ving2: 'ving', k1: 'hoofd', k1b: 'k1', k2: 'hoofd', k2b: 'k2', k3: 'hoofd', k3b: 'k3', bel: 'heup' }, dubbel: ['ving', 'ving2', 'k1', 'k1b', 'k2', 'k2b', 'k3', 'k3b'],
  stof: { 0: { k: [0xff7d9b, 0xffe2de, 0xe03c6c], ruw: .36, lak: .45 }, 1: { soort: 'stof', k: [0x0cb4b0, 0xffc23a, 0xfff6e4], ruw: .62, sterk: .45, lak: .15 }, 2: { soort: 'stof', k: [0xfff1dc], ruw: .8, sterk: .4 }, 3: { k: [0xe8175f, 0xff8fb0, 0xf4708a], ruw: .4, lak: .4 }, 4: { k: [0x5e0c26], ruw: .5, lak: .3 }, 5: { soort: 'oog', k: [0x9a45d0, 0xffffff], ruw: .06, lak: 1 }, 6: { k: [0xff5f7e], ruw: .4, lak: .6 }, 7: { k: [0x2a0f22], ruw: .45 },
    8: { soort: 'stof', k: [0xf6efe2, 0x1c2b57], ruw: .85, sterk: .5 }, 9: { soort: 'stof', k: [0x2a429a, 0x5a7ee0], ruw: .85 }, 10: { soort: 'leer', k: [0x7a4524], ruw: .55 }, 11: { soort: 'metaal', k: [0xf0b840], ruw: .24, metaal: .95 }, 12: { soort: 'leer', k: [0xf6a91c, 0xf4ede0, 0xd8641a], ruw: .45, lak: .35, sterk: .22 }, 13: { k: [0x1a9fd0, 0xa8f0ff], ruw: .06, lak: 1 }, 14: { k: [0xff6f96, 0xffc4d2], ruw: .35, lak: .4 }, 15: { k: [0x1b2244], ruw: .55, lak: .15 } },
  glsl: GLSL, benen: [0.276, 0.245], grond: [['voet', 0, -.125, -.096], ['voet', 0, -.125, .232], ['knie', 0, -.03, .06]], wijd: .20, beenWijd: .03, duikY: .30, pas: 1, oog: [0.1920, 1.4276, 0.1860], pupil: [1, .48, .78, .16], lid: .096, krul: { y: .540, z: -.02, s: .36, rx: 0 }, hoed: { y: .475, z: -.02, diep: .6, s: 2.05 }, staartZij: [.32, .26, .2, .15, 0], houdingen: HOUD,
  // de kieuwen veren na, het belletje slingert, de vingers gaan open en dicht
  los({ bij, dt, S, t, sin, krul, zij, waai }) { greep += ((GREEP[S] ?? .4) - greep) * (1 - Math.exp(-dt * 10)); const tril = S === 'juich' ? .16 : S === 'sip' ? .02 : .06, af = S === 'sip' ? -.45 : 0; slV += (-160 * (sl - zij * 1.2 - krul * .5) - 5 * slV) * Math.min(dt, .03); sl += slV * Math.min(dt, .03); sl = Math.max(-.8, Math.min(.8, sl)); bij.bel.rotation.set(krul * .5 - bij.heup.rotation.x, 0, sl);
    for (const z of 'LR') { const s = z === 'L' ? 1 : -1; bij['ving' + z].rotation.set(0, 0, -s * greep * 1.35); bij['ving2' + z].rotation.set(0, 0, -s * greep * 1.5); for (let i = 1; i <= 3; i++) { const g = tril * sin(t * 2.7 - i * .8 + s * .4), b = (i === 3 ? -1 : 1) * krul * .55; bij['k' + i + z].rotation.set(0, s * (waai * .75 + g * .5), s * (b + g + af + zij * s * .3)); bij['k' + i + 'b' + z].rotation.set(0, s * (waai * .55 + tril * .8 * sin(t * 2.7 - i * .8 - .9)), s * (b * 1.3 + tril * 1.2 * sin(t * 2.7 - i * .8 - .9) + af * .8 + zij * s * .4)); } } }
}); };

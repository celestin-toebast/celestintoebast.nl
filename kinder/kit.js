// Bouwdoos van de kinderwereld: zachte vormen, dieren, fruit, bomen, geluid en stem. Alles is van dezelfde 'klei'.
const V = new URL(import.meta.url).search;
export const { THREE, maakStip, maakPodium } = await import('../stip/stip3d.js' + V);
export const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, zacht = (k) => { k = klem(k); return k * k * (3 - 2 * k); };
export const toeval = (i) => { const x = Math.sin(i * 127.1 + 11.3) * 43758.5; return x - Math.floor(x); }, kies = (l) => l[Math.floor(Math.random() * l.length)];
export const schud = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const V3 = THREE.Vector3;

// kleuren met hun naam, zoals een kind ze leert
export const KLEUR = { rood: ['rode', 0xf0353c], geel: ['gele', 0xffc928], blauw: ['blauwe', 0x2f86f0], groen: ['groene', 0x3dbb5a], oranje: ['oranje', 0xff8a1f], paars: ['paarse', 0x9358e0], roze: ['roze', 0xff86b8] };

/* ---------- vormen samenvoegen tot één mesh met kleuren per punt ---------- */
export const klei = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58 });
const glad = {};                                                              // gedeelde basisvormen
let GROF = false; const vorm = (n, f) => glad[n] || (glad[n] = f());
// wat ver weg staat (de wei, bomen achter het veld) krijgt minder driehoekjes: grof(() => bouwen)
export const grof = (f) => { GROF = true; try { return f(); } finally { GROF = false; } };
const bolG = () => (GROF ? vorm('bolg', () => new THREE.SphereGeometry(1, 16, 11)) : vorm('bol', () => new THREE.SphereGeometry(1, 24, 16))), kleinG = () => (GROF ? vorm('kleing', () => new THREE.SphereGeometry(1, 9, 7)) : vorm('klein', () => new THREE.SphereGeometry(1, 14, 10))), mini = () => (GROF ? vorm('minig', () => new THREE.SphereGeometry(1, 6, 4)) : vorm('mini', () => new THREE.SphereGeometry(1, 8, 6)));
const T = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), N3 = new THREE.Matrix3(), v = new V3(), kl = new THREE.Color();
export function bouwer() {
  const pos = [], nor = [], col = [], idx = [];
  const b = {
    leg(geo, kleur, p = [0, 0, 0], s = 1, d = [0, 0, 0], kleur2) {
      const z = Array.isArray(s) ? s : [s, s, s], P = geo.attributes.position, N = geo.attributes.normal, n0 = pos.length / 3; if (!geo.boundingBox) geo.computeBoundingBox(); const bb = geo.boundingBox, A = new THREE.Color(kleur), B = new THREE.Color(kleur2 ?? kleur);
      T.compose(v.set(...p).clone(), Q.setFromEuler(E.set(...d)), new V3(...z)); N3.getNormalMatrix(T);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = (v.y - bb.min.y) / Math.max(1e-6, bb.max.y - bb.min.y); v.applyMatrix4(T); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); nor.push(v.x, v.y, v.z); kl.copy(B).lerp(A, k); col.push(kl.r, kl.g, kl.b); }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) idx.push(n0 + geo.index.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(n0 + i);
      return b;
    },
    bol: (k, p, s, d, k2) => b.leg(Math.max(...[].concat(s)) < .21 ? kleinG() : bolG(), k, p, s, d, k2), bolletje: (k, p, s, d) => b.leg(Math.max(...[].concat(s)) < .07 ? mini() : kleinG(), k, p, s, d),
    cil: (k, p, r, h, d, r2 = r) => b.leg(vorm(`c${r}|${r2}|${h}`, () => new THREE.CylinderGeometry(r2, r, h, r > 1.2 ? 64 : r > .3 ? 36 : 16)), k, p, 1, d),
    kegel: (k, p, r, h, d, s) => b.leg(vorm(`k${r}|${h}${GROF}`, () => { const l = [], m = GROF ? 4 : 10; for (let i = 0; i <= m; i++) { const t = i / m; l.push(new THREE.Vector2(Math.max(.0001, r * Math.pow(1 - t, .85) * (t < .12 ? .82 + t * 1.5 : 1)), t * h)); } return new THREE.LatheGeometry([new THREE.Vector2(.0001, 0), ...l], r < .05 ? 5 : GROF ? 12 : 24); }), k, p, s, d),
    pil: (k, p, r, l, d, s) => b.leg(vorm(`p${r}|${l}${GROF}`, () => (GROF ? new THREE.CapsuleGeometry(r, l, 3, 8) : new THREE.CapsuleGeometry(r, l, 8, 18))), k, p, s, d),
    ring: (k, p, r, dik, d, boog = TAU) => b.leg(vorm(`r${r}|${dik}|${boog}${GROF}`, () => new THREE.TorusGeometry(r, dik, dik < .03 ? 6 : GROF ? 6 : 10, dik < .03 ? 18 : GROF ? 22 : 32, boog)), k, p, 1, d),
    doos: (k, p, m, d, rond = .08) => b.leg(vorm('d' + m + rond + GROF, () => doosG(...m, rond)), k, p, 1, d),
    lat: (k, p, l, s, d, k2) => b.leg(new THREE.LatheGeometry(new THREE.SplineCurve(l.map((q) => new THREE.Vector2(...q))).getPoints(l.length * (GROF ? 2 : 3)).map((q) => q.setX(Math.max(.0005, q.x))), GROF ? 18 : 32), k, p, s, d, k2),
    buis: (k, l, dik, p, s, d) => b.leg(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map((q) => new V3(...q))), GROF ? 14 : 24, dik, GROF ? 7 : 12), k, p, s, d),
    klaar(mat = klei) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
  };
  return b;
}
export function doosG(x, y, z, r = .08) {
  r = Math.min(r, x / 2 - .001, y / 2 - .001, z / 2 - .001); const g = new THREE.ExtrudeGeometry(krimp(x / 2 - r, y / 2 - r, r), { depth: Math.max(.001, z - 2 * r), bevelSize: r * .98, bevelThickness: r, bevelSegments: GROF ? 2 : 5, curveSegments: GROF ? 2 : 6 });
  g.translate(0, 0, -Math.max(.001, z - 2 * r) / 2); return g;
}
function krimp(a, h, r) { const s = new THREE.Shape(), q = r * .02; s.absarc(a, h, q, 0, TAU / 4); s.absarc(-a, h, q, TAU / 4, TAU / 2); s.absarc(-a, -h, q, TAU / 2, TAU * .75); s.absarc(a, -h, q, TAU * .75, TAU); return s; }

/* ---------- vlakke vormen voor de vormenpuzzel. straal ongeveer 1 ---------- */
export const VORMEN = { rond: 'rondje', vierkant: 'vierkant', driehoek: 'driehoek', ster: 'ster', hart: 'hartje' };
const vormEn = {};
export function vormShape(n) {
  if (vormEn[n]) return vormEn[n]; const s = new THREE.Shape(), hoeken = (l, r) => { const m = l.length; for (let i = 0; i < m; i++) { const [x, y] = l[i], [a, b] = l[(i + m - 1) % m], [c, d] = l[(i + 1) % m], u = Math.hypot(a - x, b - y), w = Math.hypot(c - x, d - y), p = [x + (a - x) / u * r, y + (b - y) / u * r], q = [x + (c - x) / w * r, y + (d - y) / w * r]; i ? s.lineTo(...p) : s.moveTo(...p); s.quadraticCurveTo(x, y, ...q); } s.closePath(); };
  if (n === 'rond') s.absarc(0, 0, .92, 0, TAU);
  if (n === 'vierkant') hoeken([[-.83, -.83], [.83, -.83], [.83, .83], [-.83, .83]], .2);
  if (n === 'driehoek') hoeken([[-1.05, -.8], [1.05, -.8], [0, 1.02]], .24);
  if (n === 'ster') hoeken(Array.from({ length: 10 }, (_, i) => { const h = TAU * (i / 10 + .25), r = i % 2 ? .56 : 1.1; return [Math.cos(h) * r, Math.sin(h) * r]; }), .14);
  if (n === 'hart') { s.moveTo(0, -.95); s.bezierCurveTo(-.35, -.62, -1.05, -.2, -1.02, .32); s.bezierCurveTo(-1, .95, -.2, 1.02, 0, .45); s.bezierCurveTo(.2, 1.02, 1, .95, 1.02, .32); s.bezierCurveTo(1.05, -.2, .35, -.62, 0, -.95); }
  return (vormEn[n] = s);
}
export const vormGeo = (n, diep = .3) => vorm('v' + n + diep + GROF, () => { const g = new THREE.ExtrudeGeometry(vormShape(n), { depth: diep, bevelSize: .06, bevelThickness: .08, bevelSegments: GROF ? 2 : 5, curveSegments: GROF ? 7 : 20, bevelOffset: -.06 }); g.translate(0, 0, -diep / 2); return g; });

/* ---------- dieren: rond lijf, groot hoofd. Voeten op y = 0, kijken naar +z, ongeveer 1,5 hoog ---------- */
export const DIEREN = { koe: ['de koe', 'Boe!'], schaap: ['het schaap', 'Bèèè!'], varken: ['het varken', 'Knor knor!'], kuiken: ['het kuiken', 'Piep piep!'], eend: ['de eend', 'Kwak kwak!'], hond: ['de hond', 'Woef woef!'], poes: ['de poes', 'Miauw!'], kikker: ['de kikker', 'Kwaak!'], beer: ['de beer', 'Brom!'], konijn: ['het konijn', 'Snuf snuf!'] };
const LAK = { koe: 0xfffaf0, schaap: 0xfff6e6, varken: 0xffa3b5, kuiken: 0xffd23c, eend: 0xffffff, hond: 0xe0a463, poes: 0xff9f45, kikker: 0x62c657, beer: 0xa8693c, konijn: 0xd9d3dc };
export function dier(n) {
  const g = new THREE.Group(), kop = new THREE.Group(), L = bouwer(), H = bouwer(), c = LAK[n], donker = 0x2a1a1e; kop.position.set(0, .72, .06);
  const oog = (x = .17, y = .36, z = .4, r = .062) => { for (const k of [-1, 1]) { H.bolletje(donker, [x * k, y, z], [r, r * 1.25, r * .6]); H.bolletje(0xffffff, [x * k + r * .3, y + r * .5, z + r * .5], r * .36); } }, wang = (x = .3, y = .22, z = .345) => { for (const k of [-1, 1]) H.bolletje(0xff9db0, [x * k, y, z], [.07, .05, .03]); };
  const lach = (y = .2, z = .46, r = .07) => H.ring(donker, [0, y, z], r, .014, [0, 0, Math.PI], Math.PI), pootjes = (k, z = .12) => { for (const x of [-.18, .18]) { L.bol(k, [x, .09, z], [.13, .1, .18]); } }, armpjes = (k) => { for (const s of [-1, 1]) L.pil(k, [.37 * s, .46, .14], .085, .16, [-.5, 0, .55 * s]); };
  L.bol(c, [0, .44, 0], [.4, .42, .36]); H.bol(c, [0, .32, 0], [.47, .43, .42]);
  if (n === 'koe') { const v = 0x4a3230; L.bol(v, [.27, .52, .12], [.17, .19, .22]); L.bol(v, [-.24, .36, -.16], [.2, .2, .2]); L.bol(0xffc3c0, [0, .4, .25], [.24, .24, .14]); H.bol(v, [.24, .44, .16], [.25, .24, .27]); H.bol(0xffb9b4, [0, .14, .35], [.27, .17, .17]); for (const k of [-1, 1]) { H.bolletje(0xc06a70, [.09 * k, .17, .505], [.03, .04, .02]); H.kegel(0xfff0cf, [.2 * k, .68, .02], .07, .2, [0, 0, -.35 * k]); H.bol(k > 0 ? v : c, [.52 * k, .43, 0], [.17, .09, .07], [0, 0, -.25 * k]); } oog(.17, .4, .39); pootjes(v); armpjes(c); H.ring(donker, [0, .1, .505], .06, .013, [0, 0, Math.PI], Math.PI); }
  if (n === 'schaap') { for (let i = 0; i < 34; i++) { const y = 1 - 2 * (i + .5) / 34, r = Math.sqrt(1 - y * y), h = i * 2.4; L.bolletje(c, [Math.cos(h) * r * .36, .46 + y * .36, Math.sin(h) * r * .32], .15); } H.bol(0xe9c9a8, [0, .28, .12], [.36, .35, .34]); for (let i = 0; i < 16; i++) { const h = i * 2.4, r = Math.sqrt(i / 16) * .4; H.bolletje(c, [Math.cos(h) * r, .66 - r * .5, Math.sin(h) * r * .9 - .02], .16); } for (const k of [-1, 1]) H.bol(0xe9c9a8, [.46 * k, .36, .04], [.16, .08, .07], [0, 0, -.45 * k]); for (const x of [-.17, .17]) L.pil(0x6a4b46, [x, .12, .06], .075, .1); oog(.15, .3, .42); wang(.23, .18, .4); lach(.17, .455, .06); }
  if (n === 'varken') { L.bol(0xffc4cf, [0, .42, .14], [.28, .3, .25]); H.pil(0xff7f98, [0, .24, .43], .12, .03, [0, 0, Math.PI / 2], [1, 1.15, .75]); for (const k of [-1, 1]) { H.bolletje(0xb84560, [.06 * k, .24, .515], [.025, .042, .02]); H.kegel(0xff8fa6, [.27 * k, .6, .08], .13, .22, [.5, 0, -.4 * k]); } oog(.2, .39, .385); wang(.32, .22, .32); lach(.115, .425, .055); pootjes(0xff8fa6); armpjes(c); L.ring(0xff8fa6, [0, .45, -.4], .07, .022, [0, 1.2, 0], 5); }
  if (n === 'kuiken' || n === 'eend') { const e = n === 'eend', s = 0xff8a1f; if (e) { H.pil(s, [0, .22, .46], .085, .13, [0, 0, Math.PI / 2], [.75, 1, 1.35]); H.ring(0xd96a10, [0, .235, .5], .08, .012, [Math.PI / 2, 0, 0], Math.PI); L.bol(0xffffff, [0, .5, -.38], [.14, .13, .2], [.6, 0, 0]); } else { H.kegel(s, [0, .25, .38], .1, .17, [Math.PI / 2, 0, 0], [1.1, 1, .8]); for (const i of [-1, 0, 1]) H.pil(0xffbf1f, [.05 * i, .76, -.02], .035, .1, [-.2, 0, -.5 * i]); }
    for (const k of [-1, 1]) { L.bol(e ? 0xf0f3f7 : 0xffbf1f, [.38 * k, .47, 0], [.1, .22, .2], [.2, 0, .3 * k]); L.bol(s, [.16 * k, .035, .16], [.12, .035, .18]); L.cil(s, [.16 * k, .06, .05], .035, .12); } oog(.18, .38, .375); wang(.3, .24, .33); }
  if (n === 'hond') { L.bol(0xfff0d8, [0, .42, .13], [.26, .3, .26]); H.bol(0xfff0d8, [0, .17, .31], [.22, .16, .19]); H.bol(0x8a5430, [.18, .4, .24], [.17, .18, .2]); H.bolletje(donker, [0, .26, .485], [.075, .055, .045]); for (const k of [-1, 1]) H.bol(0x8a5430, [.45 * k, .3, 0], [.12, .28, .17], [0, 0, .28 * k]); H.bol(0xff7a8c, [0, .035, .42], [.06, .09, .03], [-.3, 0, 0]); oog(.17, .4, .41); pootjes(0xfff0d8); armpjes(c); L.pil(c, [0, .58, -.42], .07, .24, [-.7, 0, 0]); L.ring(0x2f86f0, [0, .74, .03], .25, .05, [Math.PI / 2, 0, 0]); }
  if (n === 'poes') { L.bol(0xfff0d8, [0, .42, .13], [.25, .3, .26]); H.bol(0xfff0d8, [0, .17, .33], [.19, .13, .13]); H.bolletje(0xff7a8c, [0, .245, .455], [.045, .032, .03]); for (const k of [-1, 1]) { H.kegel(c, [.27 * k, .6, 0], .16, .3, [0, 0, -.25 * k], [1, 1, .7]); H.kegel(0xffb7bd, [.265 * k, .62, .06], .09, .2, [0, 0, -.25 * k], [1, 1, .5]); for (const i of [0, 1]) H.cil(0xffffff, [.35 * k, .2 - .07 * i, .36], .008, .26, [0, 0, Math.PI / 2 + (.12 - .24 * i) * k]); } for (const i of [-1, 0, 1]) H.pil(0xd9701c, [.09 * i, .69 - .03 * Math.abs(i), .16], .026, .12, [-1.1, 0, 0]); oog(.18, .37, .39); lach(.155, .455, .045); pootjes(0xfff0d8); armpjes(c); L.buis(c, [[0, .3, -.3], [.12, .32, -.55], [.3, .55, -.6], [.28, .82, -.55]], .065); }
  if (n === 'kikker') { L.bol(0xd3f0a8, [0, .4, .13], [.28, .32, .26]); for (const k of [-1, 1]) { H.bol(c, [.22 * k, .68, .12], .165); H.bol(0xffffff, [.22 * k, .7, .2], .115); H.bolletje(donker, [.215 * k, .7, .3], [.06, .07, .03]); H.bolletje(0xffffff, [.235 * k, .73, .33], .02); L.bol(c, [.36 * k, .16, .02], [.18, .16, .26], [0, .4 * k, 0]); L.bol(0x4aad45, [.26 * k, .04, .28], [.15, .04, .16]); } H.ring(0x2c6a2c, [0, .33, .4], .2, .018, [0, 0, Math.PI], Math.PI); wang(.33, .28, .3); armpjes(c); }
  if (n === 'beer') { L.bol(0xe6bb88, [0, .42, .14], [.26, .29, .25]); H.bol(0xe6bb88, [0, .19, .32], [.2, .15, .16]); H.bolletje(donker, [0, .265, .465], [.065, .045, .04]); for (const k of [-1, 1]) { H.bol(c, [.34 * k, .63, 0], [.15, .15, .1]); H.bol(0xe6bb88, [.34 * k, .63, .06], [.085, .085, .06]); } oog(.18, .39, .39); lach(.16, .475, .05); pootjes(0x8a5430); armpjes(c); }
  if (n === 'konijn') { L.bol(0xffffff, [0, .42, .13], [.26, .3, .26]); L.bol(0xffffff, [0, .32, -.37], .13); H.bol(0xffffff, [0, .16, .33], [.17, .12, .13]); H.bolletje(0xff7a8c, [0, .235, .455], [.045, .032, .03]); for (const k of [-1, 1]) { H.pil(c, [.17 * k, .92, -.03], .1, .36, [-.08, 0, -.16 * k], [1, 1, .6]); H.pil(0xffb7c4, [.17 * k, .92, .02], .055, .3, [-.08, 0, -.16 * k], [1, 1, .5]); } H.doos(0xffffff, [0, .085, .43], [.08, .09, .03], [0, 0, 0], .012); oog(.17, .36, .4); wang(.28, .22, .36); pootjes(0xffffff); armpjes(c); }
  kop.add(H.klaar()); g.add(L.klaar(), kop); g.userData = { kop, soort: n }; return g;
}

/* ---------- eten: midden op 0, ongeveer 1 groot ---------- */
export const ETEN = { appel: ['een appel', 'de appel'], banaan: ['een banaan', 'de banaan'], peer: ['een peer', 'de peer'], sinaasappel: ['een sinaasappel', 'de sinaasappel'], aardbei: ['een aardbei', 'de aardbei'], druiven: ['druiven', 'de druiven'], wortel: ['een wortel', 'de wortel'] };
export function eten(n) {
  const b = bouwer(), blad = (x, y, d) => b.bol(0x4db74f, [x, y, 0], [.17, .035, .09], [0, .3, d]);
  if (n === 'appel') { b.lat(0xf23a3f, [0, 0, 0], [[.001, -.4], [.14, -.44], [.32, -.36], [.46, -.12], [.5, .1], [.42, .32], [.25, .41], [.1, .36], [.001, .28]], 1, [0, 0, 0], 0xd31f2c); b.pil(0x7a4a28, [.02, .44, 0], .03, .18, [0, 0, -.15]); blad(.19, .5, .35); b.bol(0xff8d88, [-.24, .16, .38], [.08, .12, .03], [0, -.5, .3]); }
  if (n === 'banaan') { const p = [], m = 22; for (let i = 0; i <= m; i++) { const h = lerp(-2.65, -.5, i / m); p.push([Math.cos(h) * .62, Math.sin(h) * .62 + .36]); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new V3(q[0], q[1], 0))), 40, 1, 16), P = g.attributes.position; for (let i = 0; i <= 40; i++) { const t = i / 40, d = .17 * Math.pow(Math.sin(Math.PI * klem(t * .9 + .06)), .55), h = lerp(-2.65, -.5, t), cx = Math.cos(h) * .62, cy = Math.sin(h) * .62 + .36; for (let j = 0; j <= 16; j++) { const q = i * 17 + j; P.setXYZ(q, cx + (P.getX(q) - cx) * d, cy + (P.getY(q) - cy) * d, P.getZ(q) * d); } } g.computeVertexNormals(); b.leg(g, 0xffd62e); b.pil(0x8a6a24, [.56, .09, 0], .05, .1, [0, 0, -.45]); b.bolletje(0x6b4a1c, [-.55, .07, 0], .065); }
  if (n === 'peer') { b.lat(0x9ed94a, [0, 0, 0], [[.001, -.46], [.2, -.46], [.38, -.34], [.43, -.14], [.35, .06], [.24, .24], [.2, .38], [.12, .47], [.001, .48]], 1, [0, 0, 0], 0x7cc23a); b.pil(0x7a4a28, [.01, .53, 0], .028, .14, [0, 0, -.2]); blad(.17, .57, .3); b.bol(0xd6f59a, [-.2, -.08, .33], [.06, .12, .03], [0, -.5, .2]); }
  if (n === 'sinaasappel') { b.bol(0xff9320, [0, 0, 0], [.46, .44, .46], [0, 0, 0], 0xf97a10); b.cil(0x4b8a35, [0, .43, 0], .05, .03); blad(.16, .47, .2); blad(-.14, .46, -.25); b.bol(0xffc27a, [-.2, .18, .36], [.07, .1, .03], [0, -.5, .4]); }
  if (n === 'aardbei') { b.lat(0xf5333f, [0, 0, 0], [[.001, -.5], [.1, -.47], [.26, -.26], [.39, .02], [.41, .22], [.3, .36], [.001, .38]], 1); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const h = TAU * (i + r % 2 / 2) / 9, y = [-.26, -.07, .11, .27][r], d = [.27, .365, .415, .39][r]; b.bolletje(0xffe08a, [Math.sin(h) * d, y, Math.cos(h) * d], [.022, .035, .022]); } for (let i = 0; i < 6; i++) b.bol(0x4db74f, [Math.sin(i / 6 * TAU) * .17, .4, Math.cos(i / 6 * TAU) * .17], [.07, .03, .17], [.3, i / 6 * TAU, 0]); b.pil(0x4db74f, [0, .48, 0], .03, .1); }
  if (n === 'druiven') { [[4, .24, .27], [5, .06, .29], [4, -.13, .22], [3, -.29, .13], [1, -.44, 0]].forEach(([m, y, r], q) => { for (let i = 0; i < m; i++) { const h = TAU * i / m + q * .6 + .4; b.bol(0x9a55e0, [Math.sin(h) * r, y, Math.cos(h) * r], .165, [0, 0, 0], 0x7a35c4); } }); b.bol(0x9a55e0, [0, .3, 0], .16); b.pil(0x7a4a28, [0, .48, 0], .03, .16); blad(.17, .46, .2); blad(-.17, .45, -.2); }
  if (n === 'wortel') { b.lat(0xff8420, [0, 0, 0], [[.001, -.58], [.07, -.52], [.17, -.2], [.25, .1], [.27, .26], [.2, .34], [.001, .35]], 1); for (const [y, r] of [[-.2, .165], [.0, .222], [.17, .258]]) b.ring(0xe56c10, [0, y, 0], r, .012, [Math.PI / 2, 0, 0], 2.2); for (const i of [-1, 0, 1]) b.pil(0x4db74f, [.1 * i, .5, 0], .055, .26, [0, 0, -.35 * i]); }
  return b.klaar();
}

/* ---------- landschap ---------- */
export function boom(b, x, y, z, s = 1, soort = 0) {
  const g = soort === 1 ? [0xffb3cf, 0xf48bb4] : soort === 2 ? [0xb7e04e, 0x7fc23f] : [0x7bd156, 0x3f9f48]; b.leg(vorm('stam', () => new THREE.CylinderGeometry(.13, .22, 1.1, 18)), 0x9a6238, [x, y + .5 * s, z], s, [0, 0, 0], 0x7a4a2a);
  for (const [a, h, c, r] of [[0, 1.75, 0, .72], [-.5, 1.4, .1, .5], [.5, 1.45, 0, .52], [.05, 1.35, .42, .5], [0, 1.4, -.4, .5]]) b.bol(g[0], [x + a * s, y + h * s, z + c * s], r * s, [0, 0, 0], g[1]);
}
export const struik = (b, x, y, z, s = 1, k = [0x6ecb52, 0x369244]) => { for (const [a, h, c, r] of [[0, .5, 0, .62], [-.55, .34, .06, .46], [.55, .36, .04, .47], [-.25, .3, .32, .42], [.3, .28, .32, .4]]) b.bol(k[0], [x + a * s, y + h * s, z + c * s], r * s, [0, 0, 0], k[1]); };
export function bloem(b, x, y, z, k, s = 1) { b.cil(0x4aa845, [x, y + .16 * s, z], .02, .34); for (let i = 0; i < 6; i++) { const h = i / 6 * TAU; b.bolletje(k, [x + Math.cos(h) * .085 * s, y + (.35 + Math.sin(h) * .085) * s, z + .01], [.06 * s, .06 * s, .032 * s]); } b.bolletje(0xffd84a, [x, y + .35 * s, z + .03 * s], [.05 * s, .05 * s, .035 * s]); }
export const wolk = () => { const b = bouwer(); for (const [x, y, r] of [[0, 0, .7], [-.75, -.12, .5], [.75, -.1, .55], [-.35, .28, .5], [.4, .3, .48], [1.25, -.22, .33], [-1.22, -.24, .32]]) b.bol(0xffffff, [x, y, 0], [r, r * .92, r * .75], [0, 0, 0], 0xdcecfb); const m = b.klaar(wit()); m.castShadow = false; m.receiveShadow = false; return m; };
let witM; const wit = () => witM || (witM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: .22 }));
export function zonnetje() { const b = bouwer(), g = new THREE.Group(); b.bol(0xffdf4d, [0, 0, 0], [1, 1, .6], [0, 0, 0], 0xffb52a); for (const k of [-1, 1]) { b.bolletje(0x5a3010, [.3 * k, .16, .55], [.09, .13, .06]); b.bolletje(0xffffff, [.3 * k + .03, .21, .6], .035); b.bolletje(0xff8f6a, [.52 * k, -.1, .5], [.13, .09, .04]); } b.ring(0x5a3010, [0, -.06, .57], .24, .035, [0, 0, Math.PI], Math.PI); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, emissive: 0xffb020, emissiveIntensity: .3 }), hart = b.klaar(m), s = bouwer(); for (let i = 0; i < 12; i++) { const h = i / 12 * TAU; s.pil(i % 2 ? 0xffc62e : 0xffa726, [Math.cos(h) * 1.38, Math.sin(h) * 1.38, -.05], .1, i % 2 ? .2 : .3, [0, 0, h - TAU / 4]); } const stralen = s.klaar(m); for (const o of [hart, stralen]) { o.castShadow = o.receiveShadow = false; g.add(o); } g.userData.stralen = stralen; return g; }

// hemel: verloop van boven naar beneden
export function hemel(boven, midden, onder) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, boven); g.addColorStop(.55, midden); g.addColorStop(1, onder); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/* ---------- snippers en sterretjes ---------- */
export function maakVonken(scene, n = 180) {
  const m = new THREE.InstancedMesh(vorm('vonk', () => new THREE.ExtrudeGeometry(vormShape('ster'), { depth: .3, bevelEnabled: false, curveSegments: 1 })), new THREE.MeshStandardMaterial({ roughness: .5, emissive: 0xffffff, emissiveIntensity: .12 }), n), l = Array.from({ length: n }, () => ({ t: 0, d: 0, p: new V3(), v: new V3(), r: new V3(), s: 0, z: 9 })), o = new THREE.Object3D(); let i = 0; m.frustumCulled = false; m.castShadow = false;
  for (let j = 0; j < n; j++) { m.setMatrixAt(j, o.matrix.makeScale(0, 0, 0)); m.setColorAt(j, kl.set(0xffffff)); } scene.add(m); const FEL = [0xff4d5e, 0xffc928, 0x3f9bff, 0x4fce66, 0xff86d0, 0xff9a2e];
  return {
    strooi(aantal, p, { kleur = FEL, kracht = 5, op = 4, maat = .13, duur = 1.3, spreid = .3, zw = 9 } = {}) { const k = [].concat(kleur); for (let j = 0; j < aantal; j++) { const q = l[i], h = Math.random() * TAU, r = Math.random(); q.t = 0; q.d = duur * (.7 + Math.random() * .6); q.p.set(p.x + (Math.random() - .5) * spreid * 2, p.y + (Math.random() - .5) * spreid, p.z + (Math.random() - .5) * spreid); q.v.set(Math.cos(h) * kracht * r, op * (.4 + Math.random() * .8), Math.sin(h) * kracht * r * .6); q.r.set(Math.random() * 6, Math.random() * 6, 0); q.s = maat * (.6 + Math.random() * .8); q.z = zw; m.setColorAt(i, kl.set(k[j % k.length])); i = (i + 1) % n; } m.instanceColor.needsUpdate = true; },
    stap(dt) { m.visible = l.some((q) => q.d > 0); if (!m.visible) return; for (let j = 0; j < n; j++) { const q = l[j]; if (q.t >= q.d) { if (q.d) { q.d = 0; m.setMatrixAt(j, o.matrix.makeScale(0, 0, 0)); } continue; } q.t += dt; q.v.y -= q.z * dt; q.v.multiplyScalar(Math.exp(-dt * 1.2)); q.p.addScaledVector(q.v, dt); o.position.copy(q.p); o.rotation.set(q.r.x + q.t * 4, q.r.y + q.t * 5, q.t * 3); o.scale.setScalar(q.s * zacht((1 - q.t / q.d) * 3)); o.updateMatrix(); m.setMatrixAt(j, o.matrix); } m.instanceMatrix.needsUpdate = true; }
  };
}

/* ---------- geluid: zacht en kort, nooit schel ---------- */
export function maakGeluid() {
  let c = null, uit = null, aan = true, zand, n = 0, tot = [];
  // hooguit twintig tonen tegelijk: tien vingers op het glas mag geen gekraak geven
  const vol = (d) => { const t = c.currentTime; tot = tot.filter((x) => x > t); if (tot.length > 20) return true; tot.push(t + d); return false; };
  const env = (t, d, h, a = .012) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(h, t + a); if (a > .01) g.gain.setValueAtTime(h, t + Math.max(a, d * .45)); g.gain.exponentialRampToValueAtTime(.0001, t + d); return g; };
  const toon = (f, d = .15, { s = 'sine', h = .12, na = 0, naar = f, filter, q = 1, tril = 0, trilF = 7, a } = {}) => { n++; if (!aan || !c || vol(na + d)) return; const t = c.currentTime + na, o = c.createOscillator(), g = env(t, d, h, a); o.type = s; const l = [].concat(f === naar ? [f] : [f], naar); l.forEach((x, i) => i ? o.frequency.exponentialRampToValueAtTime(x, t + d * i / (l.length - 1)) : o.frequency.setValueAtTime(x, t)); let k = o; if (filter) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q; const fl = [].concat(filter); fl.forEach((x, i) => i ? b.frequency.exponentialRampToValueAtTime(x, t + d * i / (fl.length - 1)) : b.frequency.setValueAtTime(x, t)); o.connect(b); k = b; } if (tril) { const w = c.createOscillator(), z = c.createGain(), y = c.createGain(); w.frequency.value = trilF; z.gain.value = tril; y.gain.value = 1 - tril; w.connect(z).connect(y.gain); k.connect(y); k = y; w.start(t); w.stop(t + d + .05); } k.connect(g).connect(uit); o.start(t); o.stop(t + d + .05); };
  const ruis = (d, f, h, na = 0) => { n++; if (!aan || !c || vol(na + d)) return; const t = c.currentTime + na; if (!zand) { zand = c.createBuffer(1, c.sampleRate, c.sampleRate); const q = zand.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; } const b = c.createBufferSource(), l = c.createBiquadFilter(); b.buffer = zand; l.type = 'lowpass'; l.frequency.value = f; b.connect(l).connect(env(t, d, h)).connect(uit); b.start(t); b.stop(t + d + .05); };
  const LADDER = [523, 587, 659, 784, 880, 1047, 1175, 1319], bel = (f, na = 0, h = .1) => { toon(f, .5, { h, na }); toon(f * 2, .3, { h: h * .35, na }); };
  const STEM = {
    koe: () => toon(150, 1.1, { s: 'sawtooth', naar: [175, 120], filter: [300, 620, 420], q: 2, h: .5 }), schaap: () => toon(330, .9, { s: 'sawtooth', naar: [350, 300], filter: 1100, q: 2, tril: .45, trilF: 9, h: .4 }),
    varken: () => [0, .3].forEach((na) => { toon(95, .2, { s: 'sawtooth', naar: 140, filter: 520, q: 2, h: .5, na, tril: .5, trilF: 34 }); ruis(.18, 900, .06, na); }), kuiken: () => [0, .17, .34].forEach((na) => toon(2100, .09, { naar: 2900, h: .07, na })),
    eend: () => [0, .28].forEach((na) => toon(300, .2, { s: 'sawtooth', naar: 230, filter: [1300, 900], q: 4, h: .55, na })), hond: () => [0, .33].forEach((na) => { toon(330, .17, { s: 'sawtooth', naar: 150, filter: [900, 450], q: 1.5, h: .5, na }); ruis(.08, 1200, .08, na); }),
    poes: () => toon(480, .8, { s: 'sawtooth', naar: [820, 760, 420], filter: [900, 2000, 1000], q: 3, h: .3 }), kikker: () => [0, .3].forEach((na) => toon(170, .22, { s: 'square', naar: 230, filter: 800, q: 3, tril: .5, trilF: 42, h: .35, na })),
    beer: () => toon(90, .7, { s: 'sawtooth', naar: [105, 75], filter: 320, q: 1.5, h: .6, tril: .3, trilF: 22 }), konijn: () => [0, .12, .24].forEach((na) => ruis(.07, 2600, .06, na))
  };
  return {
    wek() { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; if (!c) { c = new (window.AudioContext || window.webkitAudioContext)(); uit = c.createDynamicsCompressor(); const m = c.createGain(); m.gain.value = .8; uit.connect(m).connect(c.destination); } if (c.state !== 'running') c.resume(); } catch (e) { c = null; } },
    get teller() { return n; }, zet(x) { aan = x; }, dier: (n) => (STEM[n] || STEM.konijn)(), plop: (i = 0) => { toon(380 + 50 * (i % 6), .09, { naar: 1000, h: .16 }); bel(LADDER[i % 8], .04, .07); }, tik: () => toon(620, .08, { naar: 820, s: 'triangle', h: .1 }), hup: () => toon(320, .16, { naar: 640, s: 'triangle', h: .1 }),
    goed: () => [523, 659, 784].forEach((f, i) => bel(f, i * .09)), feest: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => bel(f, i * .13, .11)), mis: () => toon(300, .22, { naar: 240, s: 'triangle', h: .07 }), klik: () => { ruis(.06, 1500, .15); toon(500, .12, { naar: 700, s: 'triangle', h: .12 }); }, hap: () => [0, .16, .32].forEach((na) => ruis(.09, 1700, .13, na)), ritsel: () => [0, .08, .17].forEach((na) => ruis(.1, 3200, .05, na)), blaas: () => ruis(.8, 1100, .16), noot: (i) => bel(LADDER[klem(i, 0, 7)], 0, .12), blaasje: () => toon(300, .22, { naar: 720, h: .07 }), prik: () => toon(700 + 300 * Math.random(), .07, { naar: 1200, h: .05 }),
    staaf: (i, na = 0) => { const f = [523.3, 587.3, 659.3, 698.5, 784, 880, 987.8, 1046.5][klem(i, 0, 7)]; toon(f, .75, { h: .16, na, a: .004 }); toon(f * 4, .12, { h: .035, na }); }, schrob: () => ruis(.12, 2200 + 900 * Math.random(), .05), douche: () => ruis(.3, 5200, .045), spet: () => { ruis(.16, 1800, .08); toon(500, .1, { naar: 900, h: .06 }); }, wiegen: () => [784, 659, 523, 659, 587, 440, 523].forEach((f, i) => bel(f, i * .42, .06))
  };
}

/* ---------- stem: de Nederlandse stem van het toestel zelf, zonder internet ---------- */
export function maakStem() {
  let aan = true, stem = null, wacht = 0, laatst = 0, nu = null; const S = window.speechSynthesis;
  const zoek = () => { if (!S) return; const l = S.getVoices().filter((q) => /^nl[-_]?/i.test(q.lang)); stem = l.find((q) => /nl[-_]nl/i.test(q.lang) && /premium|enhanced|verbeterd|ellen|claire/i.test(q.name)) || l.find((q) => /nl[-_]nl/i.test(q.lang)) || l[0] || null; };
  const spreek = (tekst, hard = 1) => { try { S.cancel(); const u = nu = new SpeechSynthesisUtterance(tekst); u.lang = 'nl-NL'; u.volume = hard; if (stem) u.voice = stem; u.rate = .92; u.pitch = 1.2; S.speak(u); } catch (e) { /* zonder stem speelt het ook */ } };
  const stil = () => { clearTimeout(wacht); wacht = 0; if (S) S.cancel(); };
  zoek(); if (S && S.addEventListener) S.addEventListener('voiceschanged', zoek);
  // kan = er is echt een Nederlandse stem en hij staat aan. Zo niet, dan laten de spelletjes met een plaatje zien wat ze bedoelen
  return { zet(x) { aan = x; if (!x) stil(); }, stil, get kan() { if (!stem) zoek(); return aan && !!stem; }, laatste: '', wek() { if (S && aan) spreek(' ', 0); },
    // bij wild tikken niet elke zin afkappen: hooguit eens per halve seconde een nieuwe, en dan de laatste
    zeg(tekst) { this.laatste = tekst; if (!aan || !S) return; if (!stem) zoek(); if (!stem && S.getVoices().length) return; clearTimeout(wacht); const t = performance.now(), over = laatst + 450 - t; if (over <= 0) { laatst = t; spreek(tekst); } else wacht = setTimeout(() => { laatst = performance.now(); spreek(tekst); }, over); } };
}

/* ---------- zeepbel, taart en opruimen ---------- */
export function bel(straal = .6, kleur = null) {
  const m = new THREE.Mesh(vorm('zeepbel', () => new THREE.SphereGeometry(1, 32, 24)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: new THREE.Color(kleur ?? 0xffffff) }, vol: { value: kleur == null ? 0 : 1 } },
    vertexShader: 'varying vec3 n, w; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); w = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec3 n, w; uniform vec3 k; uniform float vol; void main(){ float f = 1. - clamp(dot(normalize(n), normalize(w)), 0., 1.), rand = pow(f, 2.2); vec3 regen = .62 + .38 * cos(6.28 * (f * 1.2 + n.y * .35 + vec3(0., .33, .67)));
      float glans = smoothstep(.93, .97, dot(normalize(n), normalize(vec3(-.45, .6, .66)))) + .5 * smoothstep(.975, .985, dot(normalize(n), normalize(vec3(.5, -.5, .7)))); vec3 c = mix(regen, k * (.8 + .35 * n.y), vol * .85); gl_FragColor = vec4(mix(c, vec3(1.), glans), clamp(mix(.10, .5, vol) + rand * .8 + glans, 0., .96));
      #include <colorspace_fragment>
    }` })); m.scale.setScalar(straal); m.renderOrder = 3; m.userData.vlak = true; const g = new THREE.Group(); g.add(m); return g;
}
export function taart(b, x, y, z, s) {
  b.cil(0xffe2b8, [x, y + .32 * s, z], 1 * s, .64 * s); b.cil(0xff9fc0, [x, y + .33 * s, z], 1.015 * s, .1 * s); b.lat(0xffffff, [x, y + .58 * s, z], [[.001, -.08], [1.0, -.08], [1.05, 0], [1.0, .1], [.86, .14], [.001, .14]], s); for (let i = 0; i < 14; i++) { const h = i / 14 * TAU; b.bol(0xffffff, [x + Math.cos(h) * s, y + (.5 - .1 * toeval(i)) * s, z + Math.sin(h) * s], [.1 * s, (.14 + .1 * toeval(i + 3)) * s, .1 * s]); }
  b.cil(0xffc4d8, [x, y + .94 * s, z], .7 * s, .5 * s); b.lat(0xffffff, [x, y + 1.15 * s, z], [[.001, -.06], [.7, -.06], [.74, 0], [.7, .07], [.6, .1], [.001, .1]], s); for (let i = 0; i < 10; i++) { const h = i / 10 * TAU + .2; b.bol(0xf0353c, [x + Math.cos(h) * .86 * s, y + .78 * s, z + Math.sin(h) * .86 * s], .085 * s); } for (let i = 0; i < 26; i++) { const h = toeval(i) * TAU; b.pil([0x2f86f0, 0xffc928, 0x3dbb5a, 0xf0353c][i % 4], [x + Math.cos(h) * .705 * s, y + (.78 + .28 * toeval(i + 7)) * s, z + Math.sin(h) * .705 * s], .018 * s, .06 * s, [toeval(i) * 3, h, 1]); }
}
// badkuip: rand op 1.28 * s, water op .95 * s, 1.7 * s breed naar elke kant
export function kuip(b, x, y, z, s) {
  for (const [a, c] of [[-1, -.45], [1, -.45], [-1, .45], [1, .45]]) b.bol(0xffc93c, [x + a * s, y + .12 * s, z + c * s], [.17 * s, .16 * s, .17 * s]);
  b.lat(0xffffff, [x, y + .16 * s, z], [[.001, 0], [.72, 0], [.98, .2], [1.09, .6], [1.13, 1.0], [1.24, 1.06], [1.26, 1.13], [1.18, 1.18], [1.06, 1.12], [1.0, .8], [.98, .74]], [1.36 * s, s, .82 * s], [0, 0, 0], 0xf3d9e4);
  b.leg(vorm('sop' + GROF, () => new THREE.CylinderGeometry(1, 1, .02, GROF ? 24 : 48)), 0x7fd0f7, [x, y + .95 * s, z], [1.39 * s, s, .84 * s]);
  for (let i = 0; i < 30; i++) { const h = i / 30 * TAU, q = .82 + .1 * toeval(i); b.bol(0xffffff, [x + Math.cos(h) * 1.36 * q * s, y + (.98 + .05 * toeval(i + 4)) * s, z + Math.sin(h) * .82 * q * s], (.12 + .1 * toeval(i + 9)) * s, [0, 0, 0], 0xd9f0fb); }
}
export const isGedeeld = (o) => o === klei || o === witM || Object.values(glad).includes(o);

/* ---------- krijtjes om mee te tekenen en te schrijven ---------- */
export const KRIJTNAAM = { '#f0353c': 'rood', '#ff8a1f': 'oranje', '#ffc928': 'geel', '#3dbb5a': 'groen', '#2f86f0': 'blauw', '#9358e0': 'paars', regenboog: 'regenboog!' }, KRIJT = Object.keys(KRIJTNAAM);
export const krijt = (k) => `<svg viewBox="0 0 60 84" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="rb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f0353c"/><stop offset=".25" stop-color="#ffb01f"/><stop offset=".5" stop-color="#3dbb5a"/><stop offset=".75" stop-color="#2f86f0"/><stop offset="1" stop-color="#9358e0"/></linearGradient></defs><path d="M20 24 26 5q4-6 8 0l6 19z" fill="${k === 'regenboog' ? '#f0353c' : k}"/><rect x="9" y="22" width="42" height="62" rx="9" fill="${k === 'regenboog' ? 'url(#rb)' : k}"/><rect x="9" y="36" width="42" height="34" fill="#fff" opacity=".28"/><rect x="15" y="25" width="6" height="55" rx="3" fill="#fff" opacity=".35"/></svg>`;

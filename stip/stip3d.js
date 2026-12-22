// Stip in 3D: het figuur, zijn emoties en zijn bewegingen.
// Gebruik: const stip = maakStip(); scene.add(stip.groep); stip.zet('blij'); stip.stap(dt) per beeld.
import * as THREE from './three-0.170.min.js';

const ROOD = 0xef2b32, WIT = 0xffffff, DONKER = 0x1a0d10, GEEL = 0xf5b83d, BLAUW = 0x8fd0ff;
const TAU = Math.PI * 2;
const sin = (t, n = 1) => Math.sin(TAU * t * n);           // t loopt van 0 tot 1
const lerp = (a, b, k) => a + (b - a) * k;
const zacht = k => k * k * (3 - 2 * k);
const puls = (t, mid, br) => { const d = Math.abs(t - mid) / br; return d < 1 ? zacht(1 - d) : 0; };

/* ---------- mond: één vlak dat tussen vormen overvloeit ---------- */
// w breedte, s lach (+) of frons (-), d lijndikte, b open naar boven, o open naar onder
const MONDEN = {
  rust:   { w: .17, s: .075, d: .042, b: 0, o: 0, y: -.17 },
  lach:   { w: .25, s: .06, d: .04, b: 0, o: .21, y: -.2 },
  juich:  { w: .28, s: .05, d: .04, b: 0, o: .3, y: -.19 },
  oh:     { w: .1, s: 0, d: .03, b: .13, o: .13, y: -.25 },
  sip:    { w: .17, s: -.1, d: .042, b: 0, o: 0, y: -.24 },
  denk:   { w: .1, s: .012, d: .042, b: 0, o: 0, y: -.2, x: .07 },
  slaap:  { w: .055, s: 0, d: .03, b: .04, o: .045, y: -.21 }
};
const MONDNAMEN = Object.keys(MONDEN);
const opBol = (x, y, r) => { const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)); return [x * r, y * r, z * r]; };

function mondVorm(m, tong) {
  const NU = 40, NV = 10, uit = [];
  for (let i = 0; i <= NU; i++) {
    const u = Math.sin((i / NU - .5) * Math.PI), rond = Math.sqrt(Math.max(0, 1 - u * u));
    const kap = Math.sqrt(Math.max(0, 1 - u ** 8));
    const f = tong ? .62 : 1, uu = u * f, lijn = m.y + m.s * (uu * uu - .4);
    const onderRand = lijn - m.d / 2 * (tong ? 1 : kap) - m.o * Math.sqrt(1 - uu * uu);
    let boven = lijn + m.d / 2 * kap + m.b * rond, onder = onderRand;
    if (tong) { onder = onderRand + .012; boven = onder + (m.o > .1 && m.w > .2 ? m.o * .5 * rond : 0); }
    for (let j = 0; j <= NV; j++) uit.push(...opBol((m.x || 0) + m.w * uu, lerp(boven, onder, j / NV), tong ? 1.017 : 1.01));
  }
  return uit;
}
function mondMesh(kleur, tong) {
  const NU = 40, NV = 10, idx = [], g = new THREE.BufferGeometry();
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j, b = a + NV + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const eerste = mondVorm(MONDEN.rust, tong);
  g.setAttribute('position', new THREE.Float32BufferAttribute(eerste, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(eerste.map(v => v / 1.01), 3));
  g.setIndex(idx);
  g.morphAttributes.position = MONDNAMEN.map(n => { const a = new THREE.Float32BufferAttribute(mondVorm(MONDEN[n], tong), 3); a.name = n; return a; });
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: kleur, roughness: tong ? .45 : .8, side: THREE.DoubleSide }));
  m.name = tong ? 'tong' : 'mond';
  return m;
}

/* ---------- haarlok: buis met ribbels die uitloopt in een punt ---------- */
function lokVorm(punten, dikte, ribbels, draai) {
  const pad = new THREE.CatmullRomCurve3(punten.map(p => new THREE.Vector3(...p)), false, 'centripetal');
  const N = 110, M = 40, fr = pad.computeFrenetFrames(N, false), pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = pad.getPointAt(t);
    const r = dikte * (.72 + .28 * Math.sin(Math.min(1, t * 2.2) * Math.PI / 2)) * Math.pow(1 - t ** 2.4, .8) + .003;
    for (let j = 0; j < M; j++) {
      const h = j / M * TAU, gleuf = 1 - .24 * Math.pow(Math.abs(Math.sin((h + t * draai) * ribbels / 2)), 6) * Math.min(1, (1 - t) * 4);
      const v = fr.normals[i].clone().multiplyScalar(Math.cos(h)).addScaledVector(fr.binormals[i], Math.sin(h));
      pos.push(...c.clone().addScaledVector(v, r * gleuf).toArray());
      if (i < N) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, b, a + M, b, b + M, a + M); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/* ---------- houdingen ---------- */
// Elke emotie geeft voor t (0..1 binnen één ronde) de afwijkingen van deze basishouding.
const BASIS = {
  y: 0, rx: 0, ry: 0, rz: 0, rek: 0,            // lijf
  kx: 0, ky: 0,                                  // kijkrichting
  lidB: 0, lidO: 0, lidS: 0,                     // ooglid boven, onder, schuin
  wy: 0, wr: 0, wa: 0,                           // wenkbrauw hoogte, draai, verschil links/rechts
  lx: -1.22, ly: .82, lz: .3, lr: 0,             // linkerhand (voor de kijker links)
  rx2: 1.22, ry2: .82, rz2: .3, rr: 0,           // rechterhand
  vl: 0, vr: 0,                                  // voeten omhoog
  krul: 0, volgt: 1, mond: { rust: 1 }
};
const knip = (t, ...m) => Math.max(...m.map(x => puls(t, x, .028)));

export const EMOTIES = {
  rustig: { naam: 'Rustig', duur: 4.8, houding: t => ({
    y: .02 * sin(t, 2), rek: .014 * sin(t, 2), rz: .02 * sin(t), lidB: knip(t, .3, .82, .89),
    ly: .82 + .03 * sin(t - .06, 2), ry2: .82 + .03 * sin(t - .06, 2) }) },
  hallo: { naam: 'Hallo', duur: 2.4, houding: t => ({
    y: .035 * Math.abs(sin(t, 1)), rz: -.09 + .03 * sin(t, 2), ry: .1, lidO: .22, lidB: knip(t, .6), wy: .05,
    rx2: 1.2 + .12 * sin(t, 4), ry2: 1.78, rz2: .35, rr: -.45 * sin(t, 4) - .1, ly: .8, mond: { lach: 1 } }) },
  blij: { naam: 'Blij', duur: 1.6, houding: t => ({
    y: .1 * Math.abs(sin(t)), rek: .05 * Math.cos(TAU * t * 2) * -1, rz: .11 * sin(t), lidO: .8, volgt: .4, wy: .08,
    ly: 1.02 + .14 * sin(t), ry2: 1.02 - .14 * sin(t), lx: -1.27, rx2: 1.27, lr: .3, rr: -.3,
    vl: .1 * Math.max(0, sin(t)), vr: .1 * Math.max(0, -sin(t)), mond: { lach: 1 } }) },
  luistert: { naam: 'Luistert', duur: 3.6, houding: t => ({
    rz: -.17 + .015 * sin(t, 2), ry: -.22, rx: .06, y: .012 * sin(t, 2), kx: .35, ky: .12, volgt: .3, wy: .09, wa: .03, lidB: knip(t, .45) - .12,
    rx2: 1.13, ry2: 1.42 + .015 * sin(t, 2), rz2: .3, rr: .5, ly: .74, mond: { rust: 1 } }) },
  denkt: { naam: 'Denkt na', duur: 3.2, houding: t => ({
    rz: .1 + .02 * sin(t), ry: .16, y: .01 * sin(t, 2), kx: -.42 + .08 * sin(t), ky: .55, volgt: 0, lidB: .1 + knip(t, .7), wy: .03, wa: .09, wr: .08,
    rx2: .3, ry2: .72 + .022 * sin(t, 2), rz2: 1.13, rr: .5, lx: -1.1, ly: .7, lz: .45, krul: .12 * sin(t), mond: { denk: 1 } }) },
  gelukt: { naam: 'Gelukt!', duur: 1.4, houding: t => {
    const v = Math.max(0, (t - .16) / .62), lucht = v < 1 ? 4 * v * (1 - v) : 0, buk = puls(t, .08, .12) + puls(t, .86, .12);
    return { y: .62 * lucht, rek: .1 * lucht - .15 * buk, rz: .06 * sin(t), lidO: .72, volgt: .4, wy: .12,
      ly: 1.5 + .35 * lucht - .25 * buk, ry2: 1.5 + .35 * lucht - .25 * buk, lx: -1.25, rx2: 1.25, lr: .5, rr: -.5,
      vl: .55 * lucht, vr: .55 * lucht, mond: { juich: 1 } }; } },
  verrast: { naam: 'Verrast', duur: 2.2, houding: t => {
    const p = Math.exp(-t * 9) * Math.cos(t * 26);
    return { y: .06 + .1 * Math.max(0, p), rek: .05 + .07 * p, rx: -.08, lidB: -.3 + knip(t, .62), wy: .15 + .015 * sin(t, 3),
      lx: -.98, rx2: .98, ly: .98 + .012 * sin(t, 6), ry2: .98 - .012 * sin(t, 6), lz: .8, rz2: .8, lr: -.4, rr: .4, mond: { oh: 1 } }; } },
  oeps: { naam: 'Oeps', duur: 3.6, houding: t => ({
    y: -.03 + .008 * sin(t, 2), rek: -.045, rx: .13, rz: .05 * sin(t), kx: .22 * sin(t), ky: -.3, volgt: .25,
    lidB: .4 + .6 * knip(t, .5), lidS: .38, wy: .02, wr: -.42, lx: -.42, rx2: .42, ly: .5, ry2: .5, lz: 1.08, rz2: 1.08, lr: -.6, rr: .6,
    krul: -.35, mond: { sip: 1 } }) },
  slaapt: { naam: 'Slaapt', duur: 4.4, houding: t => ({
    y: -.04 + .02 * sin(t), rek: -.05 + .04 * sin(t), rx: .1, rz: .13 + .015 * sin(t), lidB: 1, volgt: 0, wy: -.03, wr: -.12,
    ly: .52 + .02 * sin(t), ry2: .52 + .02 * sin(t), lx: -1.1, rx2: 1.1, lz: .5, rz2: .5, krul: -.25 + .05 * sin(t), mond: { slaap: .75 + .25 * sin(t), rust: .25 - .25 * sin(t) } }) },
  kietel: { naam: 'Kietel', duur: .9, eenmalig: true, houding: t => {
    const a = 1 - t * .6;
    return { y: .1 * a * Math.abs(sin(t, 1.5)), rek: .07 * a * sin(t, 3), rz: .15 * a * sin(t, 3), lidO: .4, lidB: .5, wy: .08,
      lx: -1.02, rx2: 1.02, ly: .9 + .1 * sin(t, 4), ry2: .9 - .1 * sin(t, 4), lz: .7, rz2: .7, vl: .1 * Math.max(0, sin(t, 3)), vr: .1 * Math.max(0, -sin(t, 3)), mond: { juich: 1 } }; } }
};

function volledig(h) {
  const p = { ...BASIS, ...h };
  p.mond = Object.fromEntries(MONDNAMEN.map(n => [n, (h.mond || BASIS.mond)[n] || 0]));
  return p;
}
function meng(a, b, k) {
  const p = {};
  for (const n in BASIS) if (n !== 'mond') p[n] = lerp(a[n], b[n], k);
  p.mond = Object.fromEntries(MONDNAMEN.map(n => [n, lerp(a.mond[n], b.mond[n], k)]));
  return p;
}

/* ---------- het figuur ---------- */
export function maakStip() {
  const rood = new THREE.MeshPhysicalMaterial({ color: ROOD, roughness: .42, clearcoat: .55, clearcoatRoughness: .28, sheen: .4, sheenColor: 0xff8a7a, sheenRoughness: .5 });
  const lidrood = rood.clone(); lidrood.side = THREE.DoubleSide;
  const wit = new THREE.MeshPhysicalMaterial({ color: WIT, roughness: .38, clearcoat: .4, clearcoatRoughness: .3 });
  const oogwit = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .16, clearcoat: 1, clearcoatRoughness: .05 });
  const donker = new THREE.MeshPhysicalMaterial({ color: DONKER, roughness: .25, clearcoat: .8 });
  const glans = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const wang = new THREE.MeshStandardMaterial({ color: 0xff7f78, roughness: .6, transparent: true, opacity: .5 });

  const maak = (geo, mat, naam, ouder, pos, schaal) => {
    const m = new THREE.Mesh(geo, mat); m.name = naam; ouder.add(m);
    if (pos) m.position.set(...pos); if (schaal) m.scale.set(...schaal); return m;
  };
  const groepje = (naam, ouder, pos) => { const g = new THREE.Group(); g.name = naam; if (pos) g.position.set(...pos); ouder.add(g); return g; };
  const bol = new THREE.SphereGeometry(1, 48, 36);
  const groep = new THREE.Group(); groep.name = 'Stip';

  // lijf; het draaipunt ligt onderaan, zodat hij kantelt en indeukt vanaf zijn voeten
  const lijf = groepje('lijf', groep, [0, .2, 0]);
  const hart = groepje('hart', lijf, [0, .97, 0]);
  maak(new THREE.SphereGeometry(1, 96, 72), rood, 'bol', hart);

  // ogen
  const ogen = [-1, 1].map(k => {
    const x = .3 * k, y = .22, z = Math.sqrt(1 - x * x - y * y) - .045, n = k < 0 ? 'L' : 'R';
    const oog = groepje('oog' + n, hart, [x, y, z]); oog.rotation.set(-.12, .2 * k, 0);
    const vorm = groepje('oogvorm' + n, oog); vorm.scale.set(.232, .3, .15);
    maak(bol, oogwit, 'oogwit' + n, vorm);
    const kijk = groepje('kijk' + n, vorm);
    const kapje = (r, h) => { const g = new THREE.SphereGeometry(r, 40, 16, 0, TAU, 0, h); g.rotateX(Math.PI / 2); return g; };
    maak(kapje(1.018, .6), donker, 'pupil' + n, kijk);
    const g1 = maak(kapje(1.045, .17), glans, 'glans' + n, kijk); g1.rotation.set(-.24, .2, 0);
    const g2 = maak(kapje(1.045, .08), glans, 'glansje' + n, kijk); g2.rotation.set(.24, -.2, 0);
    const lid = (naam, boven) => {
      const p = groepje(naam + n, vorm);
      const g = new THREE.SphereGeometry(boven ? 1.11 : 1.08, 40, 20, 0, TAU, 0, Math.PI / 2); if (!boven) g.rotateX(Math.PI);
      maak(g, lidrood, naam + 'schil' + n, p); return p;
    };
    const wenk = groepje('wenk' + n, hart);
    const boven = lid('lidboven', true), onder = lid('lidonder', false);
    // wimperrand: alleen te zien als het oog dicht is
    const rg = new THREE.TorusGeometry(1.1, .062, 10, 48, Math.PI * .86); rg.rotateZ(Math.PI * .07); rg.rotateX(Math.PI / 2);
    const wimper = maak(rg, donker, 'wimper' + n, boven);
    const wm = maak(new THREE.CapsuleGeometry(.033, .17, 8, 16), donker, 'wenkbrauw' + n, wenk); wm.rotation.z = Math.PI / 2;
    return { k, kijk, boven, onder, wimper, wenk };
  });

  const mond = mondMesh(0x4a070d, false), tong = mondMesh(0xff7d7d, true); hart.add(mond, tong);
  for (const k of [-1, 1]) {
    const g = new THREE.CircleGeometry(1, 32), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...opBol(.56 * k + p.getX(i) * .115, -.09 + p.getY(i) * .075, 1.006));
    g.computeVertexNormals(); maak(g, wang, 'wang' + (k < 0 ? 'L' : 'R'), hart);
  }

  // haar: één lok in de vorm van de s uit het logo, met kleine plukjes bij de aanzet
  const krul = groepje('krul', hart, [0, .97, 0]);
  const haar = new THREE.MeshPhysicalMaterial({ color: WIT, roughness: .62, sheen: .6, sheenColor: 0xffffff, sheenRoughness: .4 });
  const lok = (naam, punten, dikte, ribbels, draai) => maak(lokVorm(punten, dikte, ribbels, draai), haar, naam, krul);
  lok('lok', [[-.2, -.1, 0], [-.04, 0, .03], [.15, .07, .05], [.21, .2, .04], [.08, .32, .01], [-.1, .41, -.02], [-.19, .55, 0], [-.1, .7, .05], [.07, .75, .08], [.2, .67, .09], [.19, .55, .09], [.1, .54, .09]], .135, 5, 2.2);
  lok('sliert', [[-.12, -.06, .06], [.08, .05, .12], [.25, .13, .1], [.31, .27, .06], [.24, .37, .05]], .06, 3, 1);
  lok('plukL', [[-.06, -.06, .04], [-.2, .03, .07], [-.33, .06, .07], [-.41, .15, .05]], .085, 4, 1);
  lok('plukR', [[.1, -.06, -.04], [.25, .0, -.04], [.38, .01, -.02], [.45, .09, 0]], .075, 4, -1);

  // handen en voeten: losse stippen
  const handen = [-1, 1].map(k => {
    const h = groepje(k < 0 ? 'handL' : 'handR', groep);
    maak(bol, rood, 'palm', h, null, [.165, .19, .135]);
    const d = maak(bol, rood, 'duim', h, [-.135 * k, .075, .03], [.062, .095, .062]); d.rotation.z = .6 * k; return h;
  });
  const voeten = [-1, 1].map(k => {
    const v = groepje(k < 0 ? 'voetL' : 'voetR', groep, [.4 * k, 0, .12]); v.rotation.y = .22 * k;
    const g = new THREE.SphereGeometry(1, 48, 32), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -.45) p.setY(i, -.45 + (p.getY(i) + .45) * .12);
    g.computeVertexNormals(); maak(g, rood, 'schoen', v, [0, .11, 0], [.26, .2, .35]); return v;
  });

  // losse stippen rond hem heen: denkwolkje, confetti, zweetdruppel, zzz
  const extra = groepje('extra', groep);
  const kleur = c => new THREE.MeshStandardMaterial({ color: c, roughness: .4 });
  const kl = [kleur(WIT), kleur(GEEL), kleur(ROOD)], stippen = [];
  for (let i = 0; i < 15; i++) stippen.push(maak(bol, kl[i % 3], 'confetti' + i, extra, null, [0, 0, 0]));
  const wolk = [0, 1, 2].map(i => maak(bol, wit, 'denkstip' + i, extra, null, [0, 0, 0]));
  const dg = new THREE.LatheGeometry([[0, 1.9], [.12, 1.55], [.4, .85], [.75, .2], [.8, -.25], [.55, -.7], [0, -.9]].map(p => new THREE.Vector2(...p)), 28);
  const druppel = maak(dg, new THREE.MeshPhysicalMaterial({ color: BLAUW, roughness: .1, clearcoat: 1, side: THREE.DoubleSide }), 'druppel', hart, null, [0, 0, 0]);
  const zz = [0, 1, 2].map(i => {
    const z = groepje('z' + i, extra), pt = [[-.5, .5], [.5, .5], [-.5, -.5], [.5, -.5]];
    for (let j = 0; j < 3; j++) {
      const a = new THREE.Vector3(...pt[j], 0), b = new THREE.Vector3(...pt[j + 1], 0), l = a.distanceTo(b);
      const m = maak(new THREE.CapsuleGeometry(.13, l, 6, 12), wit, 'zdeel', z, a.clone().add(b).multiplyScalar(.5).toArray());
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    }
    z.scale.setScalar(0); return z;
  });

  /* ---------- toestand ---------- */
  let nu = 'rustig', straks = null, t = 0, meng01 = 1, van = volledig({}), p = van, tijd = 0, vorigeHoek = 0, vorigeY = 0;
  const veer = { h: 0, v: 0 }, blik = { x: 0, y: 0 }, doel = { x: 0, y: 0 }, sterkte = {};

  function toepassen(dt) {
    const e = EMOTIES[nu];
    p = meng(van, volledig(e.houding((t / e.duur) % 1)), zacht(Math.min(1, meng01)));
    const s = 1 + p.rek, b = 1 / Math.sqrt(s);
    lijf.position.y = .2 + p.y; lijf.rotation.set(p.rx, p.ry, p.rz); lijf.scale.set(b * 1.03, s * .97, b * .98);

    const q = 1 - Math.exp(-dt * 9); blik.x += (doel.x - blik.x) * q; blik.y += (doel.y - blik.y) * q;
    const kx = THREE.MathUtils.clamp(p.kx + blik.x * p.volgt, -.6, .6), ky = THREE.MathUtils.clamp(p.ky + blik.y * p.volgt, -.5, .55);
    for (const o of ogen) {
      o.kijk.rotation.set(-ky * .8, kx * .85, 0);
      // -1.75 = ooglid weg achter het oog, .5 = dicht
      o.wimper.scale.setScalar(THREE.MathUtils.clamp((p.lidB - .6) * 4, .001, 1));
      o.boven.rotation.set(lerp(-1.6, .5, Math.min(1, p.lidB)), 0, -p.lidS * o.k, 'ZXY');
      o.onder.rotation.set(lerp(1.6, .1, Math.min(1, Math.max(p.lidO, p.lidB))), 0, 0);
      const wx = .3 * o.k, wy = .61 + p.wy + p.wa * o.k, r = opBol(wx, Math.min(.86, wy), 1.03);
      o.wenk.position.set(...r); o.wenk.rotation.set(-Math.asin(r[1] / 1.03) * .9, .3 * o.k, (-.12 + p.wr) * o.k);
    }
    MONDNAMEN.forEach((n, i) => { mond.morphTargetInfluences[i] = tong.morphTargetInfluences[i] = p.mond[n]; });

    handen[0].position.set(p.lx, p.ly + p.y * .75, p.lz); handen[0].rotation.set(0, .3, p.lr);
    handen[1].position.set(p.rx2, p.ry2 + p.y * .75, p.rz2); handen[1].rotation.set(0, -.3, p.rr);
    voeten[0].position.y = p.vl; voeten[1].position.y = p.vr;
    voeten[0].rotation.x = p.vl * .7; voeten[1].rotation.x = p.vr * .7;

    // de krul zwiept na als een veertje
    if (dt > 0) {
      const kracht = -(p.rz - vorigeHoek) / dt * .9, op = (p.y - vorigeY) / dt * .35;
      veer.v += (-150 * (veer.h - p.krul) - 9 * veer.v + kracht * 26 + op * 14) * dt; veer.h += veer.v * dt;
      veer.h = THREE.MathUtils.clamp(veer.h, -.7, .7);
    }
    vorigeHoek = p.rz; vorigeY = p.y; krul.rotation.z = -.08 + veer.h; krul.rotation.x = veer.h * .25;

    // extra's komen en gaan zacht
    for (const n of ['denkt', 'gelukt', 'oeps', 'slaapt']) { const d = nu === n ? 1 : 0; sterkte[n] = lerp(sterkte[n] || 0, d, dt > 0 ? 1 - Math.exp(-dt * (d ? 6 : 14)) : 1); }
    const f = (t / e.duur) % 1;
    wolk.forEach((m, i) => { m.position.set([.98, 1.22, 1.54][i], [2.02, 2.3, 2.56][i] + .03 * sin(f - i * .12, 2), .1);
      m.scale.setScalar(sterkte.denkt * [.055, .09, .14][i] * (1 + .22 * sin(f - i * .16, 2))); });
    stippen.forEach((m, i) => { const v = (f - .2 + 1) % 1, h = i / 15 * TAU + i, r = (.9 + (i * 7 % 5) * .13) * (1 - Math.pow(1 - v, 2.6));
      m.position.set(Math.cos(h) * r * 1.5, 1.75 + Math.abs(Math.sin(h * 1.3)) * r * 1.1 - v * v * 1.1, Math.sin(h) * r * .5 - .25);
      m.scale.setScalar(sterkte.gelukt * (.045 + (i % 4) * .013) * Math.min(1, v * 8) * (1 - v ** 3)); });
    { const v = f, y = .5 - .3 * v * v; druppel.position.set(...opBol(.63, y, 1.04)); druppel.rotation.z = -.25;
      druppel.scale.setScalar(sterkte.oeps * .085 * Math.min(1, v * 6) * Math.min(1, (1 - v) * 6)); }
    zz.forEach((z, i) => { const v = (f + i / 3) % 1; z.position.set(.62 + v * .75 + .06 * sin(v, 1.5), 2.05 + v * .85, .25); z.rotation.z = -.15 + .15 * sin(v, 1.2);
      z.scale.setScalar(sterkte.slaapt * (.09 + .13 * v) * Math.min(1, v * 5) * Math.min(1, (1 - v) * 4)); });
  }

  const api = {
    groep,
    get emotie() { return nu; },
    get hoogte() { return p.y; },
    zet(naam, direct) {
      if (!EMOTIES[naam]) return;
      van = p; if (EMOTIES[naam].eenmalig) { if (!EMOTIES[nu].eenmalig) straks = nu; } else straks = null;
      nu = naam; t = 0; meng01 = direct ? 1 : 0;
    },
    kijkNaar(x, y) { doel.x = x; doel.y = y; },          // -1..1
    stap(dt) {
      dt = Math.min(dt, .05); t += dt; meng01 += dt / .32;
      if (EMOTIES[nu].eenmalig && t >= EMOTIES[nu].duur) api.zet(straks || 'rustig');
      toepassen(dt);
    }
  };
  api.zet('rustig', true); toepassen(0);
  return api;
}

/* ---------- licht en podium ---------- */
export function maakPodium(renderer) {
  const scene = new THREE.Scene();
  // studio van lichtvlakken: geeft zachte glans zonder los bestand
  const st = new THREE.Scene(); st.background = new THREE.Color(0x15161a);
  const vlak = (kleur, kracht, pos, maat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...maat), new THREE.MeshBasicMaterial({ color: new THREE.Color(kleur).multiplyScalar(kracht), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); st.add(m); };
  vlak(0xfff4e8, 9, [-4, 5, 5], [4, 4]); vlak(0xffffff, 3.5, [5, 2, 4], [2, 5]); vlak(0xffd9d0, 6, [0, 4, -6], [8, 3]); vlak(0x55586a, 1, [0, -5, 0], [12, 12]);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(st, .03).texture; pm.dispose(); scene.environmentIntensity = .75;
  const zon = new THREE.DirectionalLight(0xfff2e6, 2.1); zon.position.set(-3, 5.5, 4.5); zon.castShadow = true;
  zon.shadow.mapSize.set(1024, 1024); zon.shadow.radius = 9; zon.shadow.blurSamples = 20; zon.shadow.bias = -.0006; zon.shadow.normalBias = .03;
  Object.assign(zon.shadow.camera, { left: -2.5, right: 2.5, top: 3.4, bottom: -2, near: 1, far: 14 });
  const rand = new THREE.DirectionalLight(0xffb9a8, 1.6); rand.position.set(3.5, 3, -4);
  scene.add(zon, rand);
  const vloer = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.ShadowMaterial({ opacity: .32 })); vloer.rotation.x = -Math.PI / 2; vloer.receiveShadow = true; scene.add(vloer);
  return { scene, zon, vloer };
}
export { THREE };

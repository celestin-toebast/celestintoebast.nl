// Stip als poppetje voor het eiland en de spelletjes: zijn eigen pluizige hoofd op een lijf met armen en benen, even groot als de draken.
// Zelfde aansluiting en dezelfde botnamen als spel-mech.js. Voeten op y = 0, hij kijkt naar +z.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url));
const { maakStip, vacht, EMOTIES } = await haal('./stip3d.js'), { maakPas } = await haal('./pas.js');
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, zacht = (k) => { k = klem(k); return k * k * (3 - 2 * k); };
const MAAT = .92, D = .40, S = .405, PAS = maakPas(D, S);

export const ONDERDELEN = {
  trui: { naam: 'Trui', kleur: true, keuzes: { creme: ['Crème', 0, 0xf1e6d2], nacht: ['Nacht', 0, 0x20242f], blauw: ['Blauw', 100, 0x2f6fd6], groen: ['Groen', 100, 0x2c7a4b], geel: ['Geel', 150, 0xf0b02c], paars: ['Paars', 200, 0x6a3fa8] } },
  broek: { naam: 'Broek', kleur: true, keuzes: { spijker: ['Spijkerbroek', 0, 0x2b4a78], zwart: ['Zwart', 0, 0x1d2029], zand: ['Zand', 100, 0xa98a5c], groen: ['Groen', 100, 0x24523a], grijs: ['Grijs', 100, 0x767c88] } },
  schoenen: { naam: 'Schoenen', kleur: true, keuzes: { blauw: ['Blauw', 0, 0x2f6fd6], wit: ['Wit', 0, 0xf2f2ee], rood: ['Rood', 100, 0xd8232a], zwart: ['Zwart', 100, 0x1b1c22], geel: ['Geel', 150, 0xffc02e] } },
  riem: { naam: 'Gereedschapsriem', keuzes: { aan: ['Aan', 0, 1], uit: ['Uit', 0, 0] } }
};
// de witte krul: plek en maat in het hoofdbot, het plein zet hem erop
export const KRUL = { y: .685, z: -.01, s: .37, rx: 0 };

// zijn gezicht in de spelletjes; de rest van het lijf doen de botten
const oogje = (t, ...m) => Math.max(...m.map((x) => klem(1 - Math.abs(t - x) / .022)));
const GEZICHT = { rustig: { duur: 7, houding: (t) => ({ lidB: oogje(t, .2, .52, .56, .88), mond: { rust: .55, lach: .45 }, volgt: 1 }) }, ren: { duur: 5, houding: (t) => ({ lidB: oogje(t, .3, .8), wy: .02, mond: { lach: .7, hijg: .3 } }) }, blij: { duur: 2, houding: () => ({ lidO: 1, wy: .09, mond: { juich: 1 } }) }, schrik: { duur: 2, houding: () => ({ wy: .15, pup: .65, mond: { oh: 1 } }) }, sip: { duur: 4, houding: (t) => ({ lidB: .26 + .74 * oogje(t, .5), lidS: .3, ky: -.3, wy: .03, wr: -.45, pup: 1.15, mond: { sip: 1 } }) }, fel: { duur: 3, houding: () => ({ lidB: .12, wy: -.05, wr: .3, mond: { denk: 1 } }) } };
for (const k in GEZICHT) EMOTIES['lijf-' + k] = { naam: k, soort: 'gevoel', ...GEZICHT[k] };
const KIJK = { wacht: 'rustig', lopen: 'rustig', ren: 'ren', vlieg: 'ren', salto: 'blij', sprong: 'ren', juich: 'blij', sip: 'sip', val: 'schrik', struikel: 'schrik', duw: 'fel', duik: 'fel', hallo: 'blij' };

export function maakLijf(THREE) {
  const V3 = THREE.Vector3, pak = new THREE.Group(), wortel = new THREE.Group(), weg = new Set(), bij = {}, plek = {}, botten = []; wortel.scale.setScalar(MAAT); pak.add(wortel);
  const bot = (naam, ouder, x, y, z) => { const b = new THREE.Bone(), o = ouder ? plek[ouder] : [0, 0, 0]; b.name = naam; plek[naam] = [x, y, z]; b.position.set(x - o[0], y - o[1], z - o[2]); (ouder ? bij[ouder] : wortel).add(b); bij[naam] = b; botten.push(b); };
  bot('heup', '', 0, .90, 0); bot('buik', 'heup', 0, .99, 0); bot('borst', 'buik', 0, 1.13, 0); bot('hoofd', 'borst', 0, 1.36, .01); bot('kaak', 'hoofd', 0, 1.5, .1);
  for (const [z, k] of [['L', 1], ['R', -1]]) { bot('arm' + z, 'borst', .232 * k, 1.285, 0); bot('elle' + z, 'arm' + z, .232 * k, 1.045, 0); bot('hand' + z, 'elle' + z, .232 * k, .815, 0); bot('dij' + z, 'heup', .098 * k, .90, 0); bot('knie' + z, 'dij' + z, .098 * k, .90 - D, 0); bot('voet' + z, 'knie' + z, .098 * k, .90 - D - S, 0); }
  const nr = (n) => botten.indexOf(bij[n]);

  /* ---------- stof ---------- */
  const M = {}, stof = (n, color, roughness = .8, meer = {}) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness, ...meer }); weg.add(m); return (M[n] = m); };
  stof('trui', 0xf1e6d2, .92, { sheen: .5, sheenRoughness: .6, sheenColor: 0xffffff }); stof('broek', 0x2b4a78, .85); stof('schoen', 0x2f6fd6, .55); stof('zool', 0xffffff, .6); stof('geel', 0xffc02e, .5); stof('vel', 0xd8202a, .85, { sheen: .6, sheenColor: 0xff6a5a, sheenRoughness: .5 }); stof('leer', 0xa8642f, .6); stof('leerD', 0x6e3c1a, .7); stof('goud', 0xffc84a, .28, { metalness: .75 }); stof('rood', 0xc01a22, .9); stof('staal', 0xb9c3cc, .3, { metalness: .8 });
  stof('oor', 0x8c0f18, .95);
  // stof met plooien bij elk gewricht, geribde boorden en stiksels. vS is de plek in rust, dus alles beweegt mee met het lijf
  const naai = (m, naam, hoogte, kleur) => { m.customProgramCacheKey = () => 'naai-' + naam; m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vS; float bij(float x, float m, float b){ float d = (x - m) / b; return exp(-d * d); }
      float ruis(vec3 p){ return sin(p.x + 1.7 * sin(p.y * .8)) * sin(p.y * 1.1 + 1.9 * sin(p.z * .7)) * sin(p.z * .9 + 1.4 * sin(p.x * .9)); }
      float plooi(vec3 p, float schuin){ float q = p.y * 95. + schuin * (p.x * 30. + p.z * 34.) + 2.2 * ruis(p * 14.); return pow(.5 + .5 * sin(q), 1.6) * (.6 + .4 * ruis(p * 23. + 4.)); }
      float draad(float x, float br){ float w = fwidth(x) + 1e-5; return 1. - smoothstep(br, br + w * 1.5, abs(x)); }
      ${hoogte}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 p = vS; ${kleur} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ float h = hoog(vS); vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 gr = sign(dt) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(dt) * normal - gr); }`); }; };
  // romp, mouwen en losse stukken (capuchon, buidel) zijn van dezelfde stof
  for (const n of ['mouw', 'stuk']) { M[n] = M.trui.clone(); weg.add(M[n]); }
  const brei = `float ver = clamp(1.6 - fwidth(p.y) * 900., 0., 1.); diffuseColor.rgb *= 1. - .10 * ver * (.5 + .5 * sin(p.y * 620.)) * (.5 + .5 * sin((p.x + p.z) * 700.));`, boord = (y, mid, n) => `float zoom = 1. - smoothstep(${y}, ${y} + .008, p.y); vec2 a = vec2(p.x${mid}, p.z); float h = atan(a.x, a.y), ver = clamp(1.4 - length(vec2(dFdx(p.x), dFdy(p.x))) * ${n * 7}., 0., 1.); float rib = .0030 * zoom * ver * sin(h * ${n}.);`;
  naai(M.trui, 'trui', `float hoog(vec3 p){ ${boord('.868', '', 44)} float k = .8 * bij(p.y, .915, .05) + .35 * bij(p.y, 1.08, .09) + .5 * smoothstep(.12, .2, abs(p.x)) * bij(p.y, 1.17, .07); return .0065 * k * plooi(p, 1.) * (1. - zoom) + rib; }`, brei);
  naai(M.mouw, 'mouw', `float hoog(vec3 p){ ${boord('.876', ' - sign(p.x) * .232', 16)} float k = bij(p.y, 1.045, .07) + .8 * bij(p.y, .925, .04) + .5 * bij(p.y, 1.2, .05); return .0065 * k * plooi(p, .6) * (1. - zoom) + rib; }`, brei);
  naai(M.stuk, 'stuk', 'float hoog(vec3 p){ return .0012 * ruis(p * 60.); }', brei);
  naai(M.broek, 'broek', `float hoog(vec3 p){ float k = 1.1 * bij(p.y, .50, .055) + .9 * bij(p.y, .20, .05) + .7 * bij(p.y, .84, .05); return .008 * k * plooi(p, .8) - .003 * bij(p.z, 0., .005) * smoothstep(.13, .16, abs(p.x)); }`,
    `float ax = abs(p.x) - .098, ver = clamp(1.6 - fwidth(p.y) * 900., 0., 1.); diffuseColor.rgb *= 1. - .16 * ver * (.5 + .5 * sin((p.y + p.x + p.z) * 640.)); float slijt = bij(p.y, .72, .13) * smoothstep(.02, .09, p.z) + .8 * bij(p.y, .5, .05) * smoothstep(.03, .08, p.z); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.7 + .02, slijt * .5);
     float st = smoothstep(.02, .04, ax) * (draad(p.z - .012, .0016) + draad(p.z + .012, .0016)) * step(.3, fract(p.y * 55.)) + draad(p.y - .172, .0016) * step(.3, fract(atan(ax, p.z) * 9.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .30, .07), clamp(st, 0., 1.) * .85);`);

  const maak = (geo, mat, ouder, pos, schaal, rot) => { weg.add(geo); const m = new THREE.Mesh(geo, mat); ouder.add(m); if (pos) m.position.set(...pos); if (schaal) m.scale.set(...[].concat(schaal, schaal, schaal).slice(0, 3)); if (rot) m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; return m; };
  // een buis rond een rechte lijn omlaag, met plooien; de gewichten lopen vloeiend over bij elk gewricht
  const skelet = [], huid = (geo, mat) => { weg.add(geo); const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; wortel.add(m); skelet.push(m); return m; };
  function buis(mat, x0, profiel, keten, { M: rond = 28, plat = 1, bol = 0 } = {}) {
    const pos = [], si = [], sw = [], idx = [], stap = 7, r = new THREE.CatmullRomCurve3(profiel.map(([y, d, z = 0]) => new V3(d, y, z)), false, 'centripetal'), N = (profiel.length - 1) * stap, pt = new V3();
    for (let i = 0; i <= N; i++) { r.getPoint(i / N, pt); let a = 0; while (a < keten.length - 1 && pt.y < keten[a + 1][1] + .055) a++; let w = 0, b = a; if (a > 0) { const k = zacht((keten[a][1] + .055 - pt.y) / .11); b = a - 1; w = 1 - k; }
      for (let j = 0; j < rond; j++) { const h = j / rond * TAU; pos.push(x0 + sin(h) * pt.x, pt.y, pt.z + cos(h) * pt.x * plat * (1 + bol * Math.max(0, cos(h)))); si.push(nr(keten[a][0]), nr(keten[b][0]), 0, 0); sw.push(1 - w, w, 0, 0); if (i < N) { const p = i * rond + j, q = i * rond + (j + 1) % rond; idx.push(p, p + rond, q, q, p + rond, q + rond); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); return huid(g, mat);
  }

  /* ---------- kleren ---------- */
  // trui met boord, een buidel en een capuchon in de nek
  buis(M.trui, 0, [[1.375, .001], [1.372, .075], [1.352, .125], [1.315, .200], [1.25, .236], [1.14, .230], [1.03, .214], [.955, .222], [.900, .230], [.872, .214], [.832, .212], [.824, .194], [.834, .12]], [['borst', 2], ['buik', 1.13], ['heup', .99]], { M: 44, plat: .80, bol: .06 });
  for (const [z, k] of [['L', 1], ['R', -1]]) {
    buis(M.mouw, .232 * k, [[1.352, .001], [1.35, .045], [1.325, .080], [1.27, .092], [1.18, .083], [1.09, .074], [1.045, .077], [1.0, .073], [.93, .071], [.888, .078], [.872, .066], [.846, .064], [.838, .05]], [['arm' + z, 1.285], ['elle' + z, 1.045]]);
    buis(M.broek, .098 * k, [[.955, .03], [.940, .078], [.88, .098], [.80, .107], [.68, .097], [.56, .087], [.50, .090], [.44, .084], [.30, .078], [.215, .080], [.175, .086], [.150, .078], [.146, .05]], [['dij' + z, .90], ['knie' + z, .90 - D]], { plat: 1.06 });
    maak(new THREE.TorusGeometry(.078, .013, 8, 28), M.broek, bij['knie' + z], [0, .165 - .5, 0], [1, 1.06, 1.3], [Math.PI / 2, 0, 0]);   // omslag
  }
  maak(new THREE.SphereGeometry(1, 28, 20), M.broek, bij.heup, [0, .005, -.004], [.186, .10, .152]);
  { const c = new THREE.TorusGeometry(.13, .052, 14, 36), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = klem(-y / .13); p.setY(i, y * (1 + .22 * k)); p.setZ(i, p.getZ(i) * (1 + .9 * k)); } c.computeVertexNormals(); maak(c, M.stuk, bij.borst, [0, .222, -.012], [1.05, .92, 1], [-Math.PI / 2 - .16, 0, 0]).rotation.z = 0;   // capuchon: dik in de nek
    for (const k of [-1, 1]) { maak(new THREE.CapsuleGeometry(.0065, .10, 4, 8), M.rood, bij.borst, [.052 * k, .140, .186], null, [-.10, 0, .05 * k]); maak(new THREE.SphereGeometry(.011, 10, 8), M.goud, bij.borst, [.055 * k, .082, .196]); } }
  // het logo op zijn borst: witte of donkere s met een rode punt
  let logo; { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; weg.add(t); logo = (kleur) => { x.clearRect(0, 0, 128, 128); x.strokeStyle = kleur; x.lineWidth = 17; x.lineCap = 'round'; x.beginPath(); x.moveTo(78, 40); x.bezierCurveTo(66, 26, 30, 28, 32, 47); x.bezierCurveTo(34, 66, 80, 58, 80, 80); x.bezierCurveTo(80, 100, 42, 102, 29, 86); x.stroke(); x.fillStyle = '#e0202a'; x.beginPath(); x.arc(105, 92, 11, 0, 7); x.fill(); t.needsUpdate = true; };
    const g = new THREE.PlaneGeometry(.12, .12, 10, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -.19 * (1 - Math.sqrt(1 - (p.getX(i) * 1.25 / .23) ** 2)) / 1.25); g.computeVertexNormals(); const m = maak(g, stof('logo', 0xffffff, .9, { map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), bij.borst, [0, .012, .2015], 1.25, [-.02, 0, 0]); m.castShadow = false; }
  // buidel op de buik: een vlak dat net boven de trui ligt, met schuine zijkanten en een stiksel
  { const N = 24, H = 6, pos = [], idx = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= H; j++) { const w = lerp(.128, .085, zacht(j / H)), x = (i / N * 2 - 1) * w, y = .93 + .115 * j / H, r = .003 + .007 * Math.min(1, 5 * Math.min(i / N, 1 - i / N, j / H + .05, 1 - j / H)); pos.push(x, y - .99, .1885 * Math.sqrt(1 - (x / .222) ** 2) + r); if (i < N && j < H) { const a = i * (H + 1) + j, b = a + H + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); maak(g, M.stuk, bij.buik); }
  // gereedschapsriem
  const riem = new THREE.Group(); bij.heup.add(riem); riem.position.y = -.088; maak(new THREE.TorusGeometry(.212, .019, 8, 48), M.leer, riem, null, [1, .80, 1.7], [Math.PI / 2, 0, 0]); maak(new THREE.TorusGeometry(.026, .007, 8, 4), M.goud, riem, [0, 0, .192], [1.3, 1.1, 1], [0, 0, Math.PI / 4]);
  { const t = new THREE.Group(); t.position.set(.165, -.045, .085); t.rotation.y = 1.05; riem.add(t); maak(new THREE.CapsuleGeometry(.040, .04, 6, 16), M.leer, t, null, [1.15, 1, .6]); maak(new THREE.SphereGeometry(1, 16, 12), M.leerD, t, [0, .025, .006], [.05, .028, .03]); maak(new THREE.SphereGeometry(.007, 8, 6), M.goud, t, [0, .008, .034]);
    const h = new THREE.Group(); h.position.set(-.19, -.05, .03); h.rotation.set(.1, 0, -.1); riem.add(h); maak(new THREE.CylinderGeometry(.011, .013, .19, 10), M.leerD, h, [0, -.03, 0]); maak(new THREE.BoxGeometry(.034, .034, .095), M.staal, h, [0, .07, 0]); }
  // schoenen: zelfde als op het beginscherm
  const voetGeo = new THREE.SphereGeometry(1, 32, 22); { const p = voetGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -.45) p.setY(i, -.45 + (p.getY(i) + .45) * .12); voetGeo.computeVertexNormals(); } const zool = new THREE.CapsuleGeometry(.215, .28, 8, 24).rotateX(Math.PI / 2);
  for (const [z, k] of [['L', 1], ['R', -1]]) { const g = new THREE.Group(); g.position.set(0, -.095, .045); g.scale.setScalar(.44); g.rotation.y = .10 * k; bij['voet' + z].add(g);
    maak(voetGeo, M.schoen, g, [0, .15, 0], [.25, .24, .37]); maak(zool, M.zool, g, [0, .055, .01], [1.16, .3, 1.1]); maak(zool, M.geel, g, [0, .012, .01], [1.1, .16, 1.06]); for (const i of [0, 1, 2]) maak(new THREE.CapsuleGeometry(.014, .13, 4, 8), M.zool, g, [0, .345 - i * .035, .06 + i * .065], null, [0, 0, Math.PI / 2]); maak(new THREE.CylinderGeometry(.15, .17, .16, 20), M.zool, g, [0, .36, -.11]); }
  // pluizige handen met drie vingers en een duim
  const vachten = [];
  for (const [z, k] of [['L', 1], ['R', -1]]) { const h = new THREE.Group(); bij['hand' + z].add(h); h.scale.setScalar(1.28); const pg = new THREE.SphereGeometry(1, 22, 16).scale(.052, .058, .046); maak(pg, M.vel, h, [0, -.035, .004]); const v = vacht(pg, { lagen: 6, lengte: .013, dicht: 170 }); v.position.set(0, -.035, .004); h.add(v); vachten.push(v); weg.add(v.geometry); weg.add(v.material);
    for (const i of [-1, 0, 1]) maak(new THREE.CapsuleGeometry(.0215, .020, 6, 14), M.vel, h, [-.020 * k, -.076, .002 + i * .033], null, [i * -.12, 0, -.75 * k]); maak(new THREE.CapsuleGeometry(.0215, .024, 6, 14), M.vel, h, [-.026 * k, -.040, .046], null, [-.35, 0, -.5 * k]); }

  /* ---------- zijn hoofd: het bolletje zelf, zonder riem, handen en voeten ---------- */
  const s = maakStip({ lagen: 12 }), { alles, lijf, hart, krul, riem: oud } = s.delen, over = new Set(); s.groep.traverse((o) => { if (o.geometry) over.add(o.geometry); [].concat(o.material || []).forEach((m) => over.add(m)); });
  for (const o of [...alles.children]) if (o !== lijf) alles.remove(o); krul.removeFromParent(); oud.removeFromParent(); s.delen.hoofd.zonderRiem(); const kop = new THREE.Group(); kop.position.y = .325; kop.scale.set(.350, .372, .350); bij.hoofd.add(kop); kop.add(s.groep);
  // oren en een hals: daarmee wordt het bolletje een poppetje
  maak(new THREE.CylinderGeometry(.085, .10, .12, 24), M.vel, bij.hoofd, [0, -.02, -.005]);
  const oren = [1, -1].map((k) => { const o = new THREE.Group(); o.position.set(.372 * k, .33, -.02); o.rotation.set(0, -.55 * k, -.12 * k); bij.hoofd.add(o); const g = new THREE.SphereGeometry(1, 20, 16).scale(.040, .080, .062); maak(g, M.vel, o); const p = vacht(g, { lagen: 6, lengte: .022, dicht: 120 }); o.add(p); vachten.push(p); weg.add(p.geometry); weg.add(p.material); maak(new THREE.SphereGeometry(1, 16, 12), M.oor, o, [.020 * k, -.002, .022], [.026, .050, .034]); return o; }); const recht = () => { alles.position.set(0, 0, 0); alles.rotation.set(0, 0, 0); lijf.position.set(0, 0, 0); lijf.rotation.set(0, 0, 0); lijf.scale.set(1, .97, 1); hart.position.set(0, 0, 0); };
  let gezicht = 'rustig'; s.zet('lijf-rustig', true); recht();

  /* ---------- beweging ---------- */
  // Een houding: hoogte (op = los van de grond, y = vast), heup, borst en hoofd [voorover, draai, zij], armen [zwaai, wijd, draai, elleboog], benen [bovenbeen, wijd, knie, voet t.o.v. de grond]. Links is +x.
  let t = 0, fase = 0, tempo_ = 0, sinds = 0;
  const HOUD = {
    ren: () => { const k = klem((tempo_ - 2.5) / 5), a = PAS.been(true, tempo_, fase), b = PAS.been(true, tempo_, fase + .5), s = cos(fase * TAU - .2), lucht = Math.max(0, sin((fase * 2 % 1 - .62) / .38 * Math.PI)), z = lerp(.62, .95, k);
      return { op: .05 * k * lucht, heup: [.05 + .07 * k, -.16 * s, .035 * sin(fase * TAU)], borst: [.05 + .09 * k, .34 * s, -.04 * sin(fase * TAU)], hoofd: [-.08 - .12 * k, -.16 * s, .02 * sin(fase * TAU)], L: [z * s + .05, .16, -.2, -1.45 + .3 * s], R: [-z * s + .05, .16, -.2, -1.45 - .3 * s], bL: [a[0], .01, a[1], a[2]], bR: [b[0], .01, b[1], b[2]] }; },
    lopen: () => { const a = PAS.been(false, tempo_, fase), b = PAS.been(false, tempo_, fase + .5), s = cos(fase * TAU - .15), w = sin(fase * TAU); return { op: 0, heup: [.02, -.12 * s, .045 * w], borst: [0, .20 * s, -.05 * w], hoofd: [0, -.08 * s, .035 * w], L: [.46 * s, .13, 0, -.38 + .14 * s], R: [-.46 * s, .13, 0, -.38 - .14 * s], bL: [a[0], .02, a[1], a[2]], bR: [b[0], .02, b[1], b[2]] }; },
    struikel: () => { const p = HOUD.ren(); p.heup[0] += .15; p.borst[0] += .25; p.hoofd[0] -= .2; p.L = [-1.1 + .5 * sin(t * 22), .9, 0, -.5]; p.R = [-.7 - .5 * sin(t * 22), 1, 0, -.5]; return p; },
    sprong: () => ({ y: .95, heup: [.08, .1, 0], borst: [.08, -.1, 0], hoofd: [-.12, 0, 0], L: [.5, .6, 0, -.8], R: [-2.2, .35, -.2, -.5], bL: [-1.25, .08, 1.6, .5], bR: [.34, .05, .9, .9] }),
    salto: () => ({ y: 1, heup: [.35, 0, 0], borst: [.55, 0, 0], hoofd: [.2, 0, 0], L: [-1.1, .1, -.3, -1.2], R: [-1.1, .1, -.3, -1.2], bL: [-1.9, .06, 2.2, .5], bR: [-1.9, .06, 2.2, .5] }),
    duik: () => ({ y: .42, heup: [1.44, 0, .06 * sin(t * 6)], borst: [-.12, 0, 0], hoofd: [-.62, .06 * sin(t * 5), 0], L: [-2.9, .1, 0, -.1], R: [-2.9, .1, 0, -.1], bL: [1.5 + .06 * sin(t * 15), .05, .12, 2.6], bR: [1.5 - .06 * sin(t * 15), .05, .12, 2.6] }),
    // zweven als een superheld: één vuist vooruit
    vlieg: () => ({ y: .95 + .04 * sin(t * 5), heup: [1.18, 0, .06 * sin(t * 2)], borst: [-.12, .1, 0], hoofd: [-.82, .05 * sin(t * 1.7), 0], L: [.22, .2, 0, -.3], R: [-2.85, .05, 0, -.12], bL: [1.3 + .07 * sin(t * 6), .06, .16, 2.3], bR: [1.12 - .07 * sin(t * 6), .06, .5, 2.3] }),
    duw: () => { const k = zacht((sinds - .09) / .10), i = zacht(sinds / .09) * (1 - k); return { op: 0, heup: [.10 + .16 * k - .10 * i, 0, 0], borst: [.10 + .2 * k - .22 * i, 0, 0], hoofd: [-.24 * k, 0, 0], L: [lerp(.55, -1.62, k), .12, -.12, lerp(-1.95, -.12, k)], R: [lerp(.55, -1.62, k), .12, -.12, lerp(-1.95, -.12, k)], bL: [-.62, .10, .74, 0], bR: [.42, .10, .26, .1] }; },
    // rustig: gewicht op één been, ademt en kijkt rond
    wacht: () => { const a = sin(t * 1.9), k = zacht(.5 + .9 * sin(t * .55)) - .5; return { op: 0, heup: [0, .05 * k, .05 * k], borst: [-.03 + .018 * a, .10 * k, -.05 * k], hoofd: [.03 - .015 * a, .42 * k, .05 * sin(t * .8)], L: [.10 + .02 * a, .30 + .02 * a, 0, -.52], R: [.06 - .02 * a, .30 + .02 * a, 0, -.46], bL: [-.07, .13, .12, 0], bR: [.04, .13, .08, 0] }; },
    hallo: () => { const w = sin(t * 11); return { op: 0, heup: [0, 0, .04], borst: [-.04, .06, -.05], hoofd: [-.04, 0, .1], L: [.05, .22, 0, -.35], R: [-.35, 2.35, 0, -.5 + .35 * w], bL: [-.05, .09, .10, 0], bR: [.03, .09, .07, 0] }; },
    val: () => ({ y: .92, heup: [.2, 0, 0], borst: [.2, .2 * sin(t * 9), 0], hoofd: [-.15, 0, .15 * sin(t * 11)], L: [-1.6 + .6 * sin(t * 15), 1, 0, -.5], R: [-1.2 - .6 * sin(t * 13), 1, 0, -.5], bL: [-.9 + .45 * sin(t * 14), .2, .9, .6], bR: [.2 - .45 * sin(t * 14), .2, .9, .8] }),
    sip: () => ({ op: 0, heup: [.06, 0, 0], borst: [.24 + .02 * sin(t * 2), 0, 0], hoofd: [.26 + .02 * sin(t * 2), .08 * sin(t * .9), .05], L: [-.10, .06, 0, -.12], R: [-.10, .06, 0, -.12], bL: [-.12, .05, .2, 0], bR: [-.04, .05, .14, 0] }),
    juich: () => { const f = (t * 1.5) % 1, j = Math.max(0, sin(f * TAU)), b = Math.max(0, -sin(f * TAU)); return { op: .28 * j, heup: [.1 * b, .1 * sin(t * 3), 0], borst: [.1 * b - .1 * j, .15 * sin(t * 4.7), 0], hoofd: [-.12 * j, 0, .06 * sin(t * 4.7)], L: [lerp(-.5, -.3, j), lerp(.9, 2.45, j), 0, lerp(-1.7, -.35, j)], R: [lerp(-.5, -.3, j), lerp(.9, 2.45, j), 0, lerp(-1.7, -.35, j)], bL: [-.3 * b - .8 * j, .1, .6 * b + 1.5 * j, .6 * j], bR: [-.3 * b - .1 * j, .12, .6 * b + .3 * j, .7 * j] }; }
  };
  const plat = (h) => [h.op || 0, ...h.heup, ...h.borst, ...h.hoofd, ...h.L, ...h.R, ...h.bL, ...h.bR];
  function zetBot(q) {
    bij.heup.rotation.set(q[1], q[2], q[3]); bij.buik.rotation.set(q[4] * .45, q[5] * .4, q[6] * .5); bij.borst.rotation.set(q[4] * .55, q[5] * .6, q[6] * .5); bij.hoofd.rotation.set(q[7], q[8], q[9]);
    for (const [k, i, s] of [['L', 10, 1], ['R', 14, -1]]) { bij['arm' + k].rotation.set(q[i], q[i + 2] * s, q[i + 1] * s); bij['elle' + k].rotation.set(q[i + 3], 0, 0); bij['hand' + k].rotation.set(-.15, 0, 0); }
    for (const [k, i, s] of [['L', 18, 1], ['R', 22, -1]]) { bij['dij' + k].rotation.set(q[i] - q[1], 0, q[i + 1] * s); bij['knie' + k].rotation.set(q[i + 2], 0, 0); bij['voet' + k].rotation.set(klem(q[i + 3] - q[i] - q[i + 2], -.85, 1.05), 0, -q[i + 1] * s); }
  }
  const v = new V3(), m4 = new THREE.Matrix4(), GROND = [['voetL', -.095, -.105], ['voetL', -.095, .185], ['voetR', -.095, -.095], ['voetR', -.095, .185], ['knieL', -.05, .08], ['knieR', -.05, .08], ['heup', -.1, -.12]];
  function grond() { bij.heup.position.y = 0; let l = 9; for (const [b, y, z] of GROND) { m4.identity(); for (let o = bij[b]; o !== wortel; o = o.parent) { o.updateMatrix(); m4.premultiply(o.matrix); } l = Math.min(l, v.set(0, y, z).applyMatrix4(m4).y); } return -l; }
  let p = null, van = null, meng = 1, was = '', hoog = .9, hoogVan = .9; const stijl = { trui: 'creme', broek: 'spijker', schoenen: 'blauw', riem: 'aan' }, skel = new THREE.Skeleton(botten); wortel.updateMatrixWorld(true); botten.forEach((b) => b.updateMatrixWorld(true)); skel.calculateInverses(); skelet.forEach((m) => { m.updateMatrixWorld(true); m.bind(skel, m.matrixWorld); });

  const api = {
    pak, romp: bij.borst, raketten: [], houdingen: Object.keys(HOUD), hoed: { y: .60, z: -.03, s: 2.15 }, krul: KRUL, onderdelen: ONDERDELEN, draag(groep, id) { return api.pas({ [groep]: id }); },
    pas(o = {}) { for (const k in o) if (ONDERDELEN[k] && ONDERDELEN[k].keuzes[o[k]]) stijl[k] = o[k]; const w = (k) => ONDERDELEN[k].keuzes[stijl[k]][2]; for (const n of ['trui', 'mouw', 'stuk']) M[n].color.set(w('trui')); M.broek.color.set(w('broek')); M.schoen.color.set(w('schoenen')); riem.visible = !!w('riem'); logo(['creme', 'geel'].includes(stijl.trui) ? '#20242f' : '#ffffff'); return { ...stijl }; },
    kleur() {}, upgrades() {}, kijkNaar: s.kijkNaar,
    stap(dt, modus = 'wacht', tempo = 0) {
      t += dt; sinds += dt; const S = HOUD[modus] ? modus : 'wacht', loopt = S === 'ren' || S === 'lopen' || S === 'struikel'; if (loopt) { tempo_ += (tempo / MAAT - tempo_) * (was === S ? 1 - Math.exp(-dt * 14) : 1); fase = (fase + dt * PAS.tempo(S !== 'lopen', tempo_)) % 1; }
      if (S !== was) { sinds = 0; van = p; hoogVan = hoog; meng = p ? 0 : 1; if (S === 'wacht') t = 0; was = S; const g = KIJK[S]; if (g !== gezicht) { gezicht = g; s.zet('lijf-' + g); } } meng = Math.min(1, meng + dt / (S === 'duik' || S === 'sprong' ? .11 : loopt ? .14 : .22));
      const h = HOUD[S](), k = zacht(meng), q = plat(h); p = van && k < 1 ? q.map((a, i) => lerp(van[i], a, k)) : q; zetBot(p); const doel = h.y !== undefined ? h.y : grond() + p[0]; hoog = lerp(hoogVan, doel, van ? k : 1); bij.heup.position.y = hoog; if (meng >= 1) hoogVan = hoog;
      s.stap(dt); recht();
    },
    opruimen() { [...weg, ...over].forEach((x) => x.dispose()); skel.dispose(); }
  };
  api.pas({}); api.stap(0); return api;
}

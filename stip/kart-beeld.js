// Drakenkart in beeld: de karts met hun rijders, wat er op de baan ligt en de camera's. Voor de telefoon (plein-kart.js) en de tv (tv-kart.js, tot vier beelden tegelijk).
// De baan zelf komt uit plein-race.js (maakBaan, bouwBaan), de regels uit kart-regels.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url));
const [{ maakBaan, bouwBaan, draakVormen }, { BANEN, RIJDERS, AANTAL }, { RACEPLEK }] = await Promise.all(['./plein-race.js', './kart-regels.js', './plein-wereld.js'].map(haal));
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, na = (k, dt) => 1 - Math.exp(-dt * k), hoekjes = (a) => Math.atan2(Math.sin(a), Math.cos(a)), zacht = (a, b, x) => { const k = klem((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const DRIFTK = [0xffe0b0, 0x3fb0ff, 0xff9a20, 0xc860ff];
const WIEL = [[.68, .28, .84, .28, .2], [-.68, .28, .84, .28, .2], [.72, .34, -.74, .34, .28], [-.72, .34, -.74, .34, .28]];   // x, y, z, straal, breedte

/* ---------- de kart: een laag drakenbootje op wielen, met horens als bumper en lampions als koplampen ---------- */
function kartVormen(THREE, S) {
  const K = S.K, v = S.bouwer(), l = S.bouwer(), weg = [], G = (g) => { weg.push(g); return g; }, W = 0xffffff;
  // romp uit doorsneden: [z, halve breedte, onderkant, bovenkant]
  const romp = (st, m = 20, e = .62) => G(S.strook(st.map(([z, w, a, b]) => Array.from({ length: m }, (_, j) => { const h = -j / m * TAU, c = Math.cos(h), s = Math.sin(h); return [Math.sign(c) * Math.abs(c) ** e * w, (a + b) / 2 + Math.sign(s) * Math.abs(s) ** e * (b - a) / 2, z]; })), true));
  const buis = (pt, r0, r1 = r0, seg = 14, rond = 9) => { const c = new THREE.CatmullRomCurve3(pt.map((q) => new THREE.Vector3(...q))), g = G(new THREE.TubeGeometry(c, seg, 1, rond)), P = g.attributes.position, m = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { const t = Math.floor(i / (rond + 1)) / seg, r = lerp(r0, r1, t); c.getPointAt(Math.min(t, 1), m); P.setXYZ(i, m.x + (P.getX(i) - m.x) * r, m.y + (P.getY(i) - m.y) * r, m.z + (P.getZ(i) - m.z) * r); } return g; };
  l.leg('lak', romp([[-1.12, .02, .36, .4], [-1.1, .34, .28, .5], [-.98, .46, .22, .56], [-.7, .5, .18, .5], [-.3, .5, .17, .4], [.12, .5, .17, .42], [.34, .48, .17, .62], [.52, .45, .18, .66], [.8, .38, .2, .58], [1.08, .3, .22, .5], [1.3, .22, .25, .44], [1.4, .12, .29, .4], [1.42, .02, .33, .36]]), W, undefined, 1, null, 1, 0xb0b0b0);
  for (const k of [-1, 1]) {
    l.leg('lak', romp([[-.5, .02, .3, .34], [-.46, .11, .2, .44], [-.2, .15, .17, .48], [.2, .14, .17, .46], [.46, .1, .19, .4], [.54, .02, .28, .32]], 14), W, [k * .6, 0, 0], 1, null, 1, 0xa0a0a0);
    v.leg('goud', romp([[-.42, .012, .32, .36], [-.38, .02, .3, .38], [.38, .02, .29, .37], [.42, .012, .31, .35]], 8), K.goud, [k * .745, 0, 0]);
    // spatborden als vinnen
    for (const [x, y, z, r, b] of WIEL.filter((q) => q[0] * k > 0)) { const g = G(new THREE.TorusGeometry(r + .085, .05, 7, 14, 2.1)); l.leg('lak', g, W, [x, y, z], [1, 1, b * 11 + .4], [0, -Math.PI / 2, 0, 'YXZ'], 1.05); }
    // horens, koplampen, uitlaten
    v.leg('goud', buis([[k * .16, .34, 1.26], [k * .36, .32, 1.36], [k * .52, .4, 1.46], [k * .56, .56, 1.5]], .06, .012), K.goud);
    v.leg('licht', S.vormen.kraal, 0xffb060, [k * .27, .5, 1.02], [.095, .105, .07], null, 2.6); v.leg('goud', S.vormen.ring, K.goud, [k * .27, .5, 1.03], [.1, .11, .1], [.12, 0, 0]);
    v.leg('ijzer', buis([[k * .22, .4, -.86], [k * .24, .46, -1.12], [k * .25, .66, -1.3]], .075, .095), 0x8d93ab); v.leg('goud', S.vormen.ring, K.goud, [k * .25, .66, -1.3], .098, [.9, 0, 0]); v.leg('licht', S.vormen.kraal, 0xff6a20, [k * .25, .645, -1.29], [.08, .08, .03], [-.75, 0, 0], 1.2);
    // staartvleugel op twee stelen
    v.leg('ijzer', buis([[k * .34, .48, -.9], [k * .36, .66, -1.04], [k * .36, .76, -1.16]], .032, .026, 8, 6), 0x5a5f78); v.leg('goud', S.vormen.kraal, K.goud, [k * .7, .9, -1.2], .055);
    v.leg('ijzer', S.vormen.staaf, 0x5a5f78, [k * .4, .28, .84], [.045, .5, .045], [0, 0, Math.PI / 2]); v.leg('ijzer', S.vormen.staaf, 0x5a5f78, [k * .4, .34, -.74], [.055, .5, .055], [0, 0, Math.PI / 2]);
  }
  l.leg('lak', S.balk(1.38, .06, .32, .028, .1), W, [0, .79, -1.2], 1, [-.16, 0, 0], 1.05); v.leg('goud', S.balk(1.42, .03, .05, .012, .1), K.goud, [0, .83, -1.36], 1);
  // rij stekels over de neus, zoals op een drakenrug
  for (let i = 0; i < 4; i++) v.leg('goud', S.vormen.kegel, K.goud, [0, .7 - i * .055, .56 + i * .17], [.035, .17 - i * .022, .07], [.5, 0, 0]);
  // stoel, stuur en vloer
  v.leg('stof', S.doos(.66, .66, .16, .075), K.stof, [0, .72, -.72], 1, [-.2, 0, 0]); v.leg('stof', S.doos(.62, .14, .56, .06), K.stof, [0, .44, -.42]); v.leg('goud', S.vormen.kraal, K.goud, [.26, 1.02, -.79], .05); v.leg('goud', S.vormen.kraal, K.goud, [-.26, 1.02, -.79], .05);
  v.leg('ijzer', buis([[0, .52, .42], [0, .78, .16]], .03, .03, 4, 6), 0x5a5f78);
  // wiel: as langs x, straal 1, breedte 1
  const w = S.bouwer(), band = G(new THREE.LatheGeometry([[.62, -.5], [.9, -.5], [.98, -.42], [1, -.2], [1, .2], [.98, .42], [.9, .5], [.62, .5]].map((q) => new THREE.Vector2(...q)), 22).rotateZ(-Math.PI / 2)), velg = G(new THREE.LatheGeometry([[0, .36], [.16, .4], [.2, .3], [.55, .3], [.64, .48], [.66, .4], [.62, 0]].map((q) => new THREE.Vector2(...q)), 18).rotateZ(-Math.PI / 2));
  w.leg('glad', band, 0x1d1a26); for (let i = 0; i < 14; i++) { const h = i / 14 * TAU; for (const k of [-1, 1]) w.leg('glad', S.vormen.kraal, 0x2c2838, [k * .24, Math.cos(h + k * .1) * .985, Math.sin(h + k * .1) * .985], [.2, .05, .09], [h, 0, 0]); }
  for (const k of [0, Math.PI]) { w.leg('glad', velg, 0xf2b84a, [0, 0, 0], 1, [0, k, 0]); for (let i = 0; i < 5; i++) { const h = i / 5 * TAU; w.leg('glad', S.vormen.kraal, 0x7a2018, [k ? -.31 : .31, Math.cos(h) * .38, Math.sin(h) * .38], [.05, .13, .09], [h, 0, 0]); } }
  const uit = { vast: v.klaar().children, lak: l.klaar().children[0], wiel: w.klaar().children[0], stuur: (() => { const s = S.bouwer(); s.leg('hout', S.vormen.ring, K.houtDonker, [0, 0, 0], .19); s.leg('goud', S.vormen.kraal, K.goud, [0, 0, 0], .05); for (const h of [0, 2.1, 4.2]) s.leg('goud', S.vormen.staaf, K.goud, [Math.sin(h) * .09, Math.cos(h) * .09, 0], [.014, .18, .014], [0, 0, -h]); return s.klaar().children; })() }; weg.forEach((g) => g.dispose()); return uit;
}

/* ---------- de computerrijders: de lichte draak van Drakenrace, vast in zithouding, alle zeven in één tekening ---------- */
let ZIT = null; function zitVorm(THREE) {
  if (ZIT) return ZIT; const D = draakVormen(THREE), stuk = [], o = new THREE.Object3D(), M = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); o.updateMatrix(); return o.matrix.clone(); };
  stuk.push([D.lijf, M(0, 0, 0, -.06)]);
  for (const k of [-1, 1]) { stuk.push([D.arm, M(k * .35, .5, 0, -.78, 0, -k * .34)]); const dij = M(k * .13, -.04, .02, -1.42, 0, k * .16); stuk.push([D.dij, dij]); stuk.push([D.been, dij.clone().multiply(M(0, -.42, .03, .7))]); stuk.push([D.vleugels, M(0, .16, -.02, .12, 0, 0, .62), k]); }
  const uit = {}; for (const [n, m] of [['position', 3], ['normal', 3], ['color', 3], ['verf', 4], ['soort', 1]]) uit[n] = { m, a: [] }; const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [g, m, kant] of stuk) { nm.getNormalMatrix(m); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { if (kant && g.attributes.kant.getX(i) !== kant) continue; v.fromBufferAttribute(P, i); if (kant) { const h = .55 * kant, x = v.x - kant * .1, y = v.y - .42; v.x = Math.cos(h) * x - Math.sin(h) * y + kant * .1; v.y = Math.sin(h) * x + Math.cos(h) * y + .42; } v.applyMatrix4(m); uit.position.a.push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); uit.normal.a.push(v.x, v.y, v.z); for (const n of ['color', 'verf', 'soort']) for (let j = 0; j < uit[n].m; j++) uit[n].a.push(g.attributes[n].array[i * uit[n].m + j]); } }
  ZIT = new THREE.BufferGeometry(); for (const n in uit) ZIT.setAttribute(n, new THREE.Float32BufferAttribute(uit[n].a, uit[n].m)); return ZIT;
}

/* ---------- een gewoon personage in de stoel zetten: na fig.stap() de botten bijstellen ---------- */
function maakZitter(fig) {
  const B = {}; fig.pak.traverse((o) => { if (o.isBone) B[o.name] = o; }); let blij = 0, stuur = 0, kijk = 0; const zet = (n, x, y, z) => { if (B[n]) B[n].rotation.set(x, y, z); };
  return (dt, { st = 0, juich = 0, sip = 0, tol = 0, om = 0, t = 0 }) => {
    fig.stap(dt, juich ? 'juich' : sip ? 'sip' : tol ? 'val' : 'wacht', 0, false); blij += ((juich ? 1 : 0) - blij) * na(7, dt); stuur += (st - stuur) * na(12, dt); kijk += (om - kijk) * na(6, dt);
    const zw = Math.sin(t * 9) * .18 * blij; B.heup.position.y = .56 + .05 * Math.abs(Math.sin(t * 7)) * blij; zet('heup', -.08, 0, 0); zet('buik', .03, stuur * -.1, stuur * .05); zet('borst', .06 + .2 * sip, stuur * -.12, stuur * .06); zet('hals', .05, stuur * -.1, 0); zet('hoofd', -.02 + .3 * sip, stuur * -.3 + kijk, stuur * -.08);
    for (const [z, k] of [['L', 1], ['R', -1]]) { const d = stuur * k; zet('arm' + z, lerp(-1.0 + d * .16, -2.75 + zw * k, blij), lerp(-.32 * k, 0, blij), lerp(-.14 * k, .4 * k, blij)); zet('elle' + z, lerp(-.72 - d * .2, -.35, blij), 0, lerp(-.35 * k, 0, blij)); zet('kap' + z, -.4, 0, .06 * k); zet('hand' + z, -.1, 0, 0); zet('dij' + z, -1.36, 0, .17 * k); zet('knie' + z, .72, 0, 0); zet('voet' + z, .12, 0, 0); zet('vleugel' + z, -.12, k * .8, k * (.12 + .05 * Math.sin(t * 5))); }
    [.62, .1, -.35, -.35, -.2].forEach((x, i) => zet('staart' + (i + 1), x, .16 * Math.sin(t * 3.4 - i * .8) - stuur * .12, 0)); zet('doek1', -1.15, 0, 0); zet('doek2', .7, 0, 0); for (const z of ['L', 'R']) { zet('sleep1' + z, -.5, 0, z === 'L' ? .5 : -.5); zet('sleep2' + z, .3, 0, 0); }
  };
}

/* ---------- het beeld. beelden = hoeveel camera's er tegelijk kijken ---------- */
export function maakKartBeeld({ THREE, S, scene, wereld, rustig = false }) {
  const V3 = THREE.Vector3, R0 = RACEPLEK, K = S.K, weg = [], vast = (x) => { weg.push(x); return x; }, uT = { value: 0 }, groep = new THREE.Group(); groep.position.set(R0.x, R0.y, R0.z); scene.add(groep);
  const zee = scene.children.find((o) => o.isMesh && o.geometry.type === 'CircleGeometry' && o.geometry.parameters.radius > 150), zeeWas = zee && [zee.position.x, zee.position.z]; if (zee) { zee.position.x = R0.x; zee.position.z = R0.z; }
  const o3 = new THREE.Object3D(), kl = new THREE.Color(), nul = new THREE.Matrix4().makeScale(0, 0, 0), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), b0 = {}, b1 = {}; o3.rotation.order = 'YXZ';
  const inst = (g, m, n, sch = false) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = sch; q.receiveShadow = sch; weg.push(q, g); groep.add(q); for (let i = 0; i < n; i++) q.setMatrixAt(i, nul); return q; };

  /* karts */
  const vorm = kartVormen(THREE, S), lakM = S.mat('lak', { vertexColors: true, roughness: .26 }), delen = vorm.vast.map((m) => inst(m.geometry, m.material, AANTAL, m.name !== 'licht')), lakI = inst(vorm.lak.geometry, lakM, AANTAL, true), wielI = inst(vorm.wiel.geometry, vorm.wiel.material, AANTAL * 4, true), stuurI = vorm.stuur.map((m) => inst(m.geometry, m.material, AANTAL)); weg.push(lakM);
  // ronde schaduw onder elke kart, want niet elk scherm rekent echte schaduw uit
  const schT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), v = q.createRadialGradient(32, 32, 6, 32, 32, 32); v.addColorStop(0, 'rgba(6,4,20,.75)'); v.addColorStop(.55, 'rgba(6,4,20,.45)'); v.addColorStop(1, 'rgba(6,4,20,0)'); q.fillStyle = v; q.fillRect(0, 0, 64, 64); return vast(new THREE.CanvasTexture(c)); })(), vlekI = inst(new THREE.PlaneGeometry(2.5, 3.7).rotateX(-Math.PI / 2), vast(new THREE.MeshBasicMaterial({ map: schT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), AANTAL); vlekI.renderOrder = 1;
  // rijders van de computer
  const NB = RIJDERS.length, uK = { value: RIJDERS.flatMap((q) => [0xffffff, q.huid, q.buik, q.broek]).map((k) => new THREE.Color(k)) }, botM = vast(S.mat('glad', { vertexColors: true, side: THREE.DoubleSide, roughness: .5, onBeforeCompile(s) { s.uniforms.uK = uK; s.uniforms.uT = uT; const kop = `attribute vec4 verf; attribute float soort, nr; uniform float uT; uniform vec3 uK[${NB * 4}];\n`;
    s.vertexShader = kop + s.vertexShader.replace('#include <color_vertex>', 'int ki = int(nr + .5) * 4; vColor = color * (verf.x * uK[ki] + verf.y * uK[ki + 1] + verf.z * uK[ki + 2] + verf.w * uK[ki + 3]);').replace('#include <begin_vertex>', '#include <begin_vertex>\nif (soort > -.5 && abs(soort - mod(nr, 5.)) > .5) transformed *= 0.; { float sw = clamp((-.2 - position.z) / .9, 0., 1.); transformed.x += sw * sw * .22 * sin(uT * 4. + nr * 2. - sw * 2.); transformed.y += sw * .22; }'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += max(vColor - 1., 0.) * 1.4 + vColor * .05;'); } }));
  const zit = zitVorm(THREE), botG = new THREE.BufferGeometry(); for (const n in zit.attributes) botG.setAttribute(n, zit.attributes[n]); botG.setAttribute('nr', new THREE.InstancedBufferAttribute(Float32Array.from({ length: NB }, (_, i) => i), 1)); const botI = inst(botG, botM, NB);

  /* wat er op de baan ligt */
  const lasSamen = (delen) => { const p = [], n = [], c = [], v = new V3(), nm = new THREE.Matrix3(); for (const [g, k, f, pos, s = 1, r = [0, 0, 0]] of delen) { o3.position.set(...pos); o3.scale.set(...[].concat(s, s, s).slice(0, 3)); o3.rotation.set(...r); o3.updateMatrix(); nm.getNormalMatrix(o3.matrix); kl.set(k).multiplyScalar(f); const I = g.index, P = g.attributes.position; for (let i = 0; i < (I ? I.count : P.count); i++) { const j = I ? I.getX(i) : i; v.fromBufferAttribute(P, j).applyMatrix4(o3.matrix); p.push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, j).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); c.push(kl.r, kl.g, kl.b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const bolG = vast(new THREE.SphereGeometry(1, 11, 7)), rolG = vast(new THREE.CylinderGeometry(1, 1, 1, 10)), ringG = vast(new THREE.TorusGeometry(1, .09, 4, 12)), ruitG = vast(new THREE.OctahedronGeometry(1)), gloeiM = vast(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const lampI = inst(lasSamen([[bolG, 0xff6e22, 1.75, [0, 0, 0], [.31, .37, .31]], ...[-.16, 0, .16].map((h) => [ringG, 0xffa040, 1.3, [0, h, 0], [.315 * Math.sqrt(1 - (h / .37) ** 2), .315 * Math.sqrt(1 - (h / .37) ** 2), .2], [Math.PI / 2, 0, 0]]), [rolG, 0x3a1c14, 1, [0, .37, 0], [.14, .08, .14]], [rolG, 0x3a1c14, 1, [0, -.37, 0], [.14, .08, .14]], [rolG, 0xffc23a, 1.2, [0, -.55, 0], [.03, .28, .03]]]), gloeiM, 150);
  // voorwerpen zitten in een drakenei met een gouden band en edelstenen
  const eiG = vast(new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => { const h = i / 12 * Math.PI; return new THREE.Vector2(Math.max(.001, Math.sin(h) * .56 * (1 - .16 * Math.cos(Math.PI - h))), -Math.cos(h) * .74); }), 20)), eiM = vast(S.mat('lak', { vertexColors: true, roughness: .2, emissive: 0x24508a, emissiveIntensity: .55 }));
  const kistI = inst(lasSamen([[eiG, 0x3f9ad8, 1.25, [0, 0, 0]], [ringG, K.goud, 1.3, [0, .02, 0], [.57, .57, .8], [Math.PI / 2, 0, 0]], ...[-1, 1].map((k) => [ringG, K.goud, 1.2, [0, k * .3 + .02, 0], [.49 - k * .02, .49 - k * .02, .5], [Math.PI / 2, 0, 0]]), ...Array.from({ length: 8 }, (_, i) => { const h = i / 8 * TAU; return [ruitG, i % 2 ? 0xff5a7a : 0xffd860, 2.2, [Math.sin(h) * .59, .02, Math.cos(h) * .59], [.07, .11, .07], [0, h, 0]]; })]), eiM, 20, true);
  const honM = vast(new THREE.MeshStandardMaterial({ color: 0xffa312, roughness: .12, metalness: .1, emissive: 0xc85a00, emissiveIntensity: .55 })), honI = inst(lasSamen([[bolG, 0xffffff, 1, [0, 0, 0], [1.25, .16, 1.05]], [bolG, 0xffffff, 1, [.75, 0, .55], [.5, .13, .5]], [bolG, 0xffffff, 1, [-.8, 0, -.45], [.55, .12, .45]], [bolG, 0xffffff, 1, [.1, .1, -.1], [.5, .17, .45]]]), honM, 10);
  const balI = inst(new THREE.IcosahedronGeometry(.42, 2), vast(new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffa040).multiplyScalar(3) })), 8);
  const belM = (kleur) => vast(new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n, e, p; void main(){ vec4 q = modelViewMatrix * instanceMatrix * vec4(position, 1.); p = position; n = normalize(normalMatrix * mat3(instanceMatrix) * normal); e = normalize(-q.xyz); gl_Position = projectionMatrix * q; }', fragmentShader: `varying vec3 n, e, p; uniform float uT; void main(){ float f = pow(1. - abs(dot(normalize(n), normalize(e))), 2.2), r = .5 + .5 * sin(p.y * 16. - uT * 5.); gl_FragColor = vec4(${kleur} * (f * 1.25 + .012 + .035 * r), 1.); }` })), belG = new THREE.SphereGeometry(1, 24, 16), schI = inst(belG, belM('vec3(.2, .65, 1.5)'), AANTAL), goudI = inst(belG, belM('vec3(1.9, 1.05, .15)'), AANTAL);
  const streepMat = vast(new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform float uT; void main(){ float x = abs(u.x - .5) * 2., p = fract(u.y * 2.6 + x * .75 - uT * 2.), a = smoothstep(.0, .08, p) * smoothstep(.56, .46, p), r = smoothstep(1., .9, x) * smoothstep(.8, .9, x); vec3 c = mix(vec3(.05, .5, 1.3), vec3(.2, 1.1, 1.7), p) * a * smoothstep(.95, .85, x) + vec3(.1, .7, 1.4) * r; gl_FragColor = vec4(c * smoothstep(0., .04, u.y) * smoothstep(1., .96, u.y), 1.); }' }));
  // pijlborden langs scherpe bochten
  const pijlT = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#ffd48a'; q.fillRect(0, 0, 128, 96); q.fillStyle = '#7a1518'; q.fillRect(7, 7, 114, 82); q.strokeStyle = '#ffe2a8'; q.lineWidth = 15; q.lineJoin = 'miter'; for (const x of [30, 64]) { q.beginPath(); q.moveTo(x, 20); q.lineTo(x + 28, 48); q.lineTo(x, 76); q.stroke(); } const t = vast(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })(), pijlM = vast(new THREE.MeshBasicMaterial({ map: pijlT, side: THREE.DoubleSide })), pijlI = inst(new THREE.PlaneGeometry(2, 1.5), pijlM, 60), paalI = inst(S.doos(.14, 1.7, .14, .03).clone(), S.mat('hout', { color: K.houtDonker }), 60);
  // strepen in beeld bij een turbo, per camera
  const lijnU = { a: { value: 0 }, uT, v: { value: 1 } }, lijnen = new THREE.Mesh(vast(new THREE.PlaneGeometry(2, 2)), vast(new THREE.ShaderMaterial({ uniforms: lijnU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){ u = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform float a, uT, v; float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); } void main(){ vec2 p = (u - vec2(0., .06)) * vec2(v, 1.); float r = length(p), h = atan(p.y, p.x) * 44., i = floor(h), t = h1(vec2(i, 3.)), s = smoothstep(.5, 0., abs(fract(h) - .5)) * step(.7, t), l = fract(r * .6 - uT * (1.6 + t * 1.8) + t * 7.); gl_FragColor = vec4(vec3(.75, .88, 1.) * s * smoothstep(.55, 1., l) * smoothstep(.42, 1.1, r) * a * .34, 1.); }' }))); lijnen.frustumCulled = false; lijnen.renderOrder = 20; lijnen.visible = false; groep.add(lijnen);
  const lavaL = new THREE.PointLight(0xff7a38, 0, 26, 1.6); groep.add(lavaL);

  /* ---------- baan en race wisselen ---------- */
  let baan = null, baanNr = -1, bouw = null, streepM = null, beelden = 1, race = null, tijd = 0, stoelen = [], oogT = 0;
  function laadBaan(n) {
    if (n === baanNr) return baan; if (bouw) { groep.remove(bouw.groep); bouw.uit(); } baanNr = n; baan = maakBaan(BANEN[n]); bouw = bouwBaan(THREE, S, baan, scene, uT); groep.add(bouw.groep);
    let a = 0; for (let i = 0; i < baan.N && a < 60; i++) { const k = baan.kr[i]; if (Math.abs(k) < .034 || i % 6 || 'xg'.includes(baan.soort[i])) continue; const z = -Math.sign(k), p = bouw.plek(i, z * (baan.w[i] + 1.15), .95); o3.position.set(...p); o3.rotation.set(0, baan.hoek[i] + Math.PI - z * .5, 0); o3.scale.set(-z, 1, 1); o3.updateMatrix(); pijlI.setMatrixAt(a, o3.matrix); o3.position.y -= .75; o3.scale.setScalar(1); o3.updateMatrix(); o3.translateZ(-.09); o3.updateMatrix(); paalI.setMatrixAt(a++, o3.matrix); } pijlI.count = paalI.count = a; pijlI.instanceMatrix.needsUpdate = paalI.instanceMatrix.needsUpdate = true; return baan;
  }
  function stroken() { if (streepM) { groep.remove(streepM); streepM.geometry.dispose(); } const p = [], u = [], id = []; for (const k of race.strepen) { const b = p.length / 3, n = Math.ceil(k.l); for (let i = 0; i <= n; i++) for (const z of [-1, 1]) { const q = baan.plek(k.s + i, k.d + z * 1.9, .045); p.push(q.px, q.py, q.pz); u.push((z + 1) / 2, i / n); } for (let i = 0; i < n; i++) { const A = b + i * 2; id.push(A, A + 1, A + 2, A + 1, A + 3, A + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); streepM = new THREE.Mesh(g, streepMat); streepM.renderOrder = 1; groep.add(streepM); }
  // figs = per speler het personage (blijft van wie hem gaf), lakken = kleur van de kart per speler
  function zetRace(r, figs = [], lakken = []) {
    race = r; beelden = Math.max(1, figs.length); stroken(); leeg(); stoelen = figs.map((f, i) => { const g = new THREE.Group(), was = f.pak.parent; g.matrixAutoUpdate = false; groep.add(g); const pos = f.pak.position.clone(), sc = f.pak.scale.clone(); f.pak.position.set(0, 0, -.3); f.pak.scale.setScalar(.86 * sc.x); g.add(f.pak);
      // wie je van ver ziet is een lichtere versie; alleen je eigen kart krijgt alle details
      const licht = []; if (figs.length > 1) f.pak.traverse((o) => { if (o.isSkinnedMesh && o.geometry.userData.grof) { const [a, b] = o.geometry.userData.grof; o.onBeforeRender = (_r, _s, c) => { if (c.userData.nr === i || c.isPerspectiveCamera && Math.hypot(c.position.x - R0.x - race.renners[i].wx, c.position.z - R0.z - race.renners[i].wz) < 13) o.geometry.setDrawRange(0, a); else o.geometry.setDrawRange(a, b); }; licht.push(o); } });
      return { g, f, zit: maakZitter(f), terug() { licht.forEach((o) => { o.onBeforeRender = () => {}; o.geometry.setDrawRange(0, o.geometry.userData.grof[0]); }); f.pak.position.copy(pos); f.pak.scale.copy(sc); if (was) was.add(f.pak); groep.remove(g); } }; });
    for (const q of race.renners) { lakI.setColorAt(q.nr, kl.set(q.mens ? lakken[q.nr] ?? 0xe0332c : q.wie.lak)); Object.assign(q, { rol: 0, dr: 0, wiel: 0, sch: 1, draai: 0, spat: 0, hel: 0 }); } lakI.instanceColor.needsUpdate = true; tijd = 0; kijkers.length = 0;
  }
  function leeg() { stoelen.forEach((s) => s.terug()); stoelen = []; }

  /* ---------- per beeld ---------- */
  const vonk = (n, q, h, o, dx = 0, dz = 0) => { const p = baan.plek(q.s, q.d, 0, b1); wereld.vonk(n, R0.x + p.px + dx, R0.y + q.y + h, R0.z + p.pz + dz, o); }, dicht = (q, ver = 60) => race.spelers.some((p) => Math.abs(p.s - q.s) < ver);
  function zetInst(I, lijst, f) { let n = 0; for (const k of lijst) { if (n >= I.instanceMatrix.count) break; if (f(k)) { o3.updateMatrix(); I.setMatrixAt(n++, o3.matrix); } } I.count = n; I.visible = n > 0; I.instanceMatrix.needsUpdate = true; }
  const op = (p, y, rx, ry, rz, s = 1) => { o3.position.set(p.px, y, p.pz); o3.rotation.set(rx, ry, rz); typeof s === 'number' ? o3.scale.setScalar(s) : o3.scale.set(...s); return true; };
  function karts(dt) {
    let bn = 0; for (const q of race.renners) {
      const p = baan.plek(q.s, q.d, 0, b0), st = klem(q.stuur, -1, 1), los = q.val > 0 || q.vlucht > 0; q.dr += (q.drift * .52 - q.dr) * na(10, dt); q.rol += ((q.drift ? -q.drift * .07 : -st * .055) - q.rol) * na(9, dt); q.sch += ((q.klein > 0 ? .55 : 1) - q.sch) * na(9, dt); q.wiel += q.v * dt / .3; q.hel += ((q.grond ? -Math.atan(p.helling) : q.vlucht > 0 ? -.1 : klem(-q.vy * .035, -.32, .4)) - q.hel) * na(q.grond ? 16 : 8, dt);
      const yaw = p.hoek - q.h - q.dr + (q.tol > 0 ? q.tol * 13 : 0), sal = q.salto > 0 ? -(1 - q.salto) * TAU : 0, tril = race.klok < 0 ? .012 * Math.sin(tijd * 60 + q.nr) : q.turbo > 0 ? .012 * Math.sin(tijd * 70) : 0, inveer = q.grond ? 0 : .03; q.yaw = yaw; q.wx = p.px; q.wz = p.pz;
      // draaien om het midden van de kart (.5 hoog), zo blijft een salto in de lucht mooi rond
      o3.position.set(p.px, q.y + .5 * q.sch + tril + inveer, p.pz); o3.rotation.set(q.hel + sal, yaw, q.rol + (q.grond ? Math.atan(p.kant) : 0)); o3.scale.setScalar(q.sch); o3.updateMatrix(); m1.copy(o3.matrix); m2.makeTranslation(0, -.5, 0); m1.multiply(m2);
      if (q.val > 0 && q.val < .25) m1.makeScale(0, 0, 0); const knip = q.veilig > 0 && q.tol <= 0 && !los && Math.sin(tijd * 34) < -.2; for (const I of delen) I.setMatrixAt(q.nr, knip ? nul : m1); lakI.setMatrixAt(q.nr, knip ? nul : m1);
      WIEL.forEach(([x, y, z, r, b], i) => { const v = i < 2 ? -st * .42 - (q.drift ? -q.drift * .5 : 0) : 0; o3.position.set(x, y - (q.grond ? 0 : .05), z); o3.rotation.set(0, v, 0); o3.scale.set(b, r, r); o3.rotation.x = q.wiel * (i < 2 ? 1.08 : .9); o3.updateMatrix(); m2.multiplyMatrices(m1, o3.matrix); wielI.setMatrixAt(q.nr * 4 + i, knip ? nul : m2); });
      o3.position.set(0, .8, .14); o3.rotation.set(-.78, 0, 0); o3.scale.setScalar(1); o3.updateMatrix(); m2.multiplyMatrices(m1, o3.matrix); o3.position.set(0, 0, 0); o3.rotation.set(0, 0, st * 1.1); o3.updateMatrix(); m2.multiply(o3.matrix); for (const I of stuurI) I.setMatrixAt(q.nr, knip ? nul : m2);
      // vlek op de grond eronder
      const gat = p.soort === 'x', af = q.y - p.py; op(p, p.py + .035, -Math.atan(p.helling), yaw, Math.atan(p.kant), gat || af < -.5 ? 0 : q.sch * klem(1 - af / 6, .35, 1)); o3.updateMatrix(); vlekI.setMatrixAt(q.nr, o3.matrix);
      if (q.mens) { const s = stoelen[q.nr]; if (s) { s.g.matrix.copy(m1); s.g.visible = !knip; s.g.matrixWorldNeedsUpdate = true; const eind = q.klaar > 0; s.zit(dt, { st, juich: eind && q.plaats <= 3 || q.vlucht > 0 || q.saltoGoed ? 1 : 0, sip: eind && q.plaats > 5 ? 1 : 0, tol: q.tol > 0 || q.val > 0, om: 0, t: tijd + q.nr }); } }
      else { o3.position.set(0, .56, -.32); o3.rotation.set(0, 0, st * -.1); o3.scale.setScalar(.92); o3.updateMatrix(); m2.multiplyMatrices(m1, o3.matrix); botG.attributes.nr.setX(bn, q.nr - race.spelers.length); botI.setMatrixAt(bn++, knip ? nul : m2); }
      spatten(q, dt, yaw);
    }
    botI.count = bn; for (const I of [...delen, lakI, wielI, ...stuurI, vlekI, botI]) I.instanceMatrix.needsUpdate = true; botG.attributes.nr.needsUpdate = true;
  }
  function spatten(q, dt, yaw) {
    if ((q.spat -= dt) > 0 || q.val > 0 || race.klok < -2 || !dicht(q)) return; q.spat = .026 * (q.mens ? 1 : 2) * Math.max(1, beelden * .6); const ax = Math.sin(yaw), az = Math.cos(yaw), wiel = (k, h, o) => vonk(1, q, h, o, -ax * .8 + az * k * .75, -az * .8 - ax * k * .75);
    if (q.drift && q.grond) for (const k of [-1, 1]) wiel(k, .12, { kleur: DRIFTK[q.trap], kracht: q.trap ? 3.4 : 1, spreid: q.trap ? 2.6 : 1, op: q.trap ? 2.8 : .8, zw: q.trap ? 8 : 1, maat: q.trap ? .08 : .12, duur: .28 });
    if (q.turbo > 0 || race.klok < 0 && q.gas) for (const k of [-1, 1]) vonk(1, q, .66 * q.sch, { kleur: Math.random() < .5 ? 0xff5a14 : 0xffb030, kracht: 2.8, spreid: .6, op: .5, zw: -1, maat: .075, duur: .2 }, -ax * 1.4 + az * k * .25, -az * 1.4 - ax * k * .25);
    if (q.vlucht > 0) vonk(2, q, .6, { kleur: Math.random() < .5 ? 0xffc020 : 0xfff0a0, kracht: 3, spreid: 1.6, op: 1, zw: 1, maat: .13, duur: .5 }, -ax, -az);
    if (q.rook > 0 && !(q.mens && beelden === 1)) vonk(2, q, 1.2, { kleur: 0x5a5470, kracht: .7, spreid: 1.6, op: 1, zw: -1, maat: .13, duur: .5 });
  }
  function dingen() {
    zetInst(lampI, race.lampions, (k) => k.t <= 0 && (baan.plek(k.s, k.d, 0, b0), op(b0, b0.py + k.y + Math.sin(tijd * 2.6 + k.s) * .08, 0, tijd * 1.8 + k.s, .1 * Math.sin(tijd * 2 + k.s))));
    zetInst(kistI, race.kisten, (k) => k.t <= 0 && (baan.plek(k.s, k.d, 0, b0), op(b0, b0.py + 1.1 + Math.sin(tijd * 2.2 + k.d) * .1, .2, tijd * 1.5 + k.d, .16, klem(1 + k.t * 4 + 1) || 1)));
    zetInst(honI, race.honing, (k) => { const p = baan.plek(k.s, k.d, .05, b0); return op(p, p.py, -p.helling, p.hoek, Math.atan(p.kant), klem((.7 - k.jong) * 5, .3, 1)); });
    zetInst(balI, race.ballen, (k) => { const p = baan.plek(k.s, k.d, 0, b0); if (Math.random() < .6) wereld.vonk(1, R0.x + p.px, R0.y + k.y + .85, R0.z + p.pz, { kleur: Math.random() < .5 ? 0xff5a10 : 0xffb030, kracht: 2.6, spreid: 1, op: .6, zw: -1, maat: .2, duur: .4 }); return op(p, k.y + .85, tijd * 9, 0, 0, 1 + .15 * Math.sin(tijd * 40)); });
    zetInst(schI, race.renners, (q) => q.schild > 0 && !(q.schild < 1.5 && Math.sin(tijd * 26) < 0) && op(baan.plek(q.s, q.d, 0, b0), q.y + .75 * q.sch, 0, q.yaw, 0, [1.35 * q.sch, 1.25 * q.sch, 1.8 * q.sch]));
    zetInst(goudI, race.renners, (q) => q.vlucht > 0 && op(baan.plek(q.s, q.d, 0, b0), q.y + .75, 0, q.yaw, 0, [1.5, 1.35, 2.2]));
  }
  // vonken bij wat er gebeurt. Geluid en tekst doet wie het beeld gebruikt
  function meld(wat, q, g) {
    if (!q || !dicht(q, 45)) return; const V_ = (n, h, o) => vonk(Math.ceil(n / Math.sqrt(beelden)), q, h, o);
    if (wat === 'turbo') V_(16, .4, { kleur: g === 'drift1' || g === 'strook' ? 0x40b8ff : g === 'drift3' ? 0xc860ff : 0xff9020, kracht: 3, spreid: 5, op: 2, zw: 2, maat: .08, duur: .35 });
    else if (wat === 'land') V_(9, .1, { kleur: 0xe8d8c8, spreid: 3.4, op: 1, zw: 3, maat: .08 }); else if (wat === 'rand') V_(9, .3, { kleur: 0xffc050, kracht: 3, spreid: 3, op: 3, maat: .06 }); else if (wat === 'bots') V_(7, .5, { kleur: 0xffe0a0, kracht: 2.5, spreid: 4, op: 2, maat: .06 });
    else if (wat === 'kist') V_(16, 1.1, { kleur: Math.random() < .5 ? 0x60c0ff : 0xffd860, kracht: 2.6, spreid: 5, op: 4, maat: .1 }); else if (wat === 'lampion') { if (q.mens) V_(6, 1, { kleur: 0xffa030, kracht: 3, spreid: 3, op: 3, maat: .06, duur: .4 }); }
    else if (wat === 'raak') V_(24, .8, { kleur: g.soort === 'honing' ? 0xffb020 : g.soort === 'gouden' ? 0xffe060 : 0xff6a20, kracht: 3, spreid: 6, op: 5, maat: .12 }); else if (wat === 'boem') V_(20, .8, { kleur: 0xffa040, kracht: 3, spreid: 7, op: 4, maat: .16, duur: .5 });
    else if (wat === 'schildweg') V_(18, .8, { kleur: 0x50b0ff, kracht: 3, spreid: 6, op: 3, maat: .08 }); else if (wat === 'gekrompen') V_(18, 1.4, { kleur: 0xfff06a, kracht: 3.4, spreid: 3, op: 5, maat: .1, duur: .5 }); else if (wat === 'berookt') V_(26, .9, { kleur: 0x6a6484, kracht: .8, spreid: 3, op: 2, zw: -1, maat: .15, duur: .8 }); else if (wat === 'terug') V_(20, 0, { kleur: 0xffffff, spreid: 4, op: 2, zw: 2, maat: .13 });
    else if (wat === 'gebruik' && g === 'wind') for (let i = 0; i < 20; i++) { const p = baan.plek(q.s + i * 1.7, (Math.random() - .5) * 9, 0, b1); wereld.vonk(1, R0.x + p.px, R0.y + p.py + .5 + Math.random() * 2, R0.z + p.pz, { kleur: 0xc8f4ff, kracht: 1.6, spreid: 5, op: 1, zw: 0, maat: .12, duur: .7 }); }
    else if (wat === 'klaar') V_(40, 2, { kleur: 0xffd060, kracht: 3, spreid: 7, op: 7, maat: .1, duur: 1 });
  }
  function stap(dt) { tijd += dt; uT.value += dt; oogT += dt; if (!race) return; dingen(); karts(dt); }

  /* ---------- camera's. i = welke speler, uit = eigen toestand per camera ---------- */
  const kijkers = [], wil = new V3(), kijk = new V3(), nu = new V3(), nuK = new V3(); let menuUit = false;
  const kijker = (i) => kijkers[i] || (kijkers[i] = { cy: null, camK: 0, schok: 0, grot: 0, lijn: 0, eind: 0 }), schok = (i, x) => { const k = kijker(i); k.schok = Math.max(k.schok, x); };
  function volg(i, dt, cam, breed = true) {
    const q = race.renners[i], k = kijker(i), p = baan.bij(q.s, b0), hk = p.hoek - q.h * .62 - q.drift * .1; k.schok = Math.max(0, k.schok - dt * 2.6); if (k.cy === null || !dt) k.cy = hk; k.cy += hoekjes(hk - k.cy) * na(7.5, dt); let a = k.cy, ver = breed ? 5.9 : 7.3, h = breed ? 2.75 : 3.7, vk = breed ? 8 : 7; k.grot += ((p.soort === 'g' ? 1 : 0) - k.grot) * (dt ? na(3, dt) : 1); h -= k.grot * .6;
    const start = race.klok < 0 ? zacht(-.7, -3.3, race.klok) : 0; if (start) { a += start * 2.6; ver -= start * 1.6; h -= start * 1.5; vk *= 1 - start; } k.eind = q.klaar ? k.eind + dt : 0; if (q.klaar) { const e = zacht(0, 1.2, k.eind); a += e * (Math.PI * .82 + k.eind * .16); ver -= e * 1.2; h -= e * 1.4; vk *= 1 - e; }
    const T = q.turbo > 0 || q.vlucht > 0 ? 1 : 0; ver += T * .5; const gy = R0.y + (q.val > 0 || !q.grond ? Math.max(q.y, p.y - 1) : p.y - q.d * p.kant), pp = baan.plek(q.s, q.d, 0, b0), hx = R0.x + pp.px, hz = R0.z + pp.pz; k.camK += (gy - k.camK) * (dt && Math.abs(gy - k.camK) < 9 ? na(q.grond ? 11 : 5, dt) : 1);
    wil.set(hx - Math.sin(a) * ver, k.camK + h, hz - Math.cos(a) * ver); kijk.set(hx + Math.sin(a) * vk, k.camK + 1 + p.helling * 4 - (q.klaar ? (breed ? .8 : 1.5) * zacht(0, 1.2, k.eind) : 0), hz + Math.cos(a) * vk); const sc = rustig ? 0 : k.schok * k.schok * .2; cam.position.copy(wil); cam.position.x += Math.sin(tijd * 91) * sc; cam.position.y += Math.sin(tijd * 77 + 1) * sc; cam.lookAt(kijk); if (!rustig) cam.rotateZ(-klem(q.stuur, -1, 1) * .02 - q.drift * .028);
    k.lijn += ((T && !q.klaar ? 1 : 0) - k.lijn) * na(8, dt); k.mx = hx; k.my = gy; k.mz = hz; menuUit = false; return (breed ? 57 : 69) + T * 9 - (q.klaar ? 10 : 0);
  }
  // rondvlucht over de baan, voor het menu
  function rond(dt, cam, breed) { const s = oogT * 13 + 20, p = baan.plek(s, 0, 0, b0); wil.set(R0.x + p.px + Math.cos(p.hoek) * 13, R0.y + p.py + 10, R0.z + p.pz - Math.sin(p.hoek) * 13); const v = baan.plek(s + 30, 0, 0, b1); kijk.set(R0.x + v.px, R0.y + v.py - (breed ? 2 : 10), R0.z + v.pz); if (dt && menuUit && nu.distanceTo(wil) < 40) { nu.lerp(wil, na(3, dt)); nuK.lerp(kijk, na(3, dt)); } else { nu.copy(wil); nuK.copy(kijk); } menuUit = true; cam.position.copy(nu); cam.lookAt(nuK); lijnen.visible = false; return breed ? 52 : 64; }
  // vlak voor het tekenen van camera i
  function voor(i, vorm_ = 1) { const k = kijker(i); lijnU.a.value = k.lijn; lijnU.v.value = vorm_; lijnen.visible = !rustig && k.lijn > .03; const p = baan.bij(race.renners[i].s, b0), g = p.soort === 'g'; baan.plek(race.renners[i].s + 8, 0, 4.6, b0); lavaL.position.set(b0.px, b0.py, b0.pz); lavaL.intensity = g && beelden === 1 ? 95 : 0; }

  return { groep, laadBaan, zetRace, leeg, stap, meld, volg, rond, voor, schok, kijker, R0, get baan() { return baan; }, get race() { return race; },
    opruimen() { leeg(); scene.remove(groep); if (bouw) bouw.uit(); if (streepM) streepM.geometry.dispose(); lavaL.dispose(); weg.forEach((x) => x.dispose()); if (zee) { zee.position.x = zeeWas[0]; zee.position.z = zeeWas[1]; } } };
}

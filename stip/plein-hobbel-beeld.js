// Holderdebolder in beeld: de banen, de hindernissen, de voertuigen en het figuur dat eraf kan vallen. De natuurkunde staat in plein-hobbel-regels.js.
// De baan ligt voorbij het eiland en loopt naar rechts (+x). z = diepte: de rijbaan is z = 0, erachter staan bomen en palen, ervoor is de rand.
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, na = (k, dt) => 1 - Math.exp(-dt * k), hoekjes = (a) => Math.atan2(Math.sin(a), Math.cos(a)), toeval = (i) => { const x = Math.sin(i * 127.1 + 11.3) * 43758.5; return x - Math.floor(x); };
const ROZE = 0xff6fa8, GEEL = 0xffc928, ROOD = 0xe0352c, WIT = 0xf6f1e8, BLAUW = 0x2f86e8, SNAVEL = 0xff7a1c, KARTON = 0xc98f56, STUK = 38;

export function maakHobbelBeeld({ THREE, S, scene, wereld, rustig, wiekLang }) {
  const K = S.K, V = S.vormen, HP = new THREE.Vector3(0, 12, -330), o3 = new THREE.Object3D(), kl = new THREE.Color(), kleur = (h, f = 1) => { kl.set(h).multiplyScalar(f); return [kl.r, kl.g, kl.b]; };
  const groep = new THREE.Group(); scene.add(groep); let G = null, B = null, tijd = 0;
  const vonk = (n, x, y, meer) => wereld.vonk(n, HP.x + x, HP.y + y, HP.z + (meer.z || 0), meer);
  const maak = (f, schaduw = true) => { const b = S.bouwer(); f(b); return b.klaar(schaduw); }, wegG = (g) => { g.removeFromParent(); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); };
  // vorm met eigen kleuren samenvoegen tot één meetkundig lichaam, voor instanced dingen
  const plat = (f) => { const g = maak(f), m = g.children[0]; return m.geometry; }, MAT = { glad: S.mat('glad', { vertexColors: true }), hout: S.mat('hout', { vertexColors: true }) };

  /* ---------- de grond: een strook langs de lijn, met pad, gras en rots eronder ---------- */
  const PROFIEL = [[-5.4, -3.2, 'rots'], [-5.3, -.25, 'rots'], [-5, 0, 'gras'], [-3, .05, 'gras'], [-1.45, .02, 'gras'], [-1.3, 0, 'pad'], [0, 0, 'pad'], [1.3, 0, 'pad'], [1.45, .02, 'gras'], [1.85, -.05, 'gras'], [2.08, -.24, 'gras'], [2.06, -.52, 'diep']];
  const ROTS = [[1.98, -.42, 1.1], [2.0, -1.0, .95], [1.7, -1.7, .75], [1.35, -2.6, .55], [.4, -3.9, .34]], PAD = 0xc79a68;
  function grond(b, lijn, zaad) {
    // het stuk in blokken van een meter of twee, anders zie je lange driehoeken
    const p = [lijn[0]]; for (let i = 1; i < lijn.length; i++) { const a = lijn[i - 1], c = lijn[i], n = Math.ceil((c[0] - a[0]) / 1.4); for (let j = 1; j <= n; j++) p.push([lerp(a[0], c[0], j / n), lerp(a[1], c[1], j / n), c[2]]); }
    const gras = kleur(K.gras, 1.05), top = kleur(K.grasTop, .95), pad = kleur(PAD), diep = kleur(K.gras, .4), T = PROFIEL.slice(2).reverse();   // van voor naar achter, dan wijzen de vlakken naar buiten
   
    const rij = p.map(([x, y]) => T.map(([z, h, s]) => [x, y + h + (s === 'diep' ? -.3 * toeval(Math.round(x * 3)) : 0), z])), g = S.strook(rij, false, (i, j) => { const [z, , s] = T[j], v = .86 + .28 * toeval(i * 7 + j * 3 + zaad); return (s === 'pad' ? pad : s === 'diep' ? diep : z > 1.4 ? top : gras).map((q) => q * v); }); b.leg('gras', g, 0xffffff); g.dispose();
    const n = p.length - 1, k0 = kleur(K.aarde, 1.1), k1 = kleur(K.rotsLicht), k2 = kleur(K.rots, .55), eind = (i) => Math.min(1, Math.min(i, n - i) / 4 + .45), rr = p.map(([x, y], i) => ROTS.map(([z, h], j) => { const r = toeval(Math.floor(x / 1.7) * 5 + j * 13 + zaad), e = eind(i); return [x + (j && i && i < n ? (toeval(i * 3 + j) - .5) * .5 : 0), y + h * (j ? e * (.8 + .5 * r) : 1), z + (j ? (r - .5) * .55 : 0)]; }));
    const g2 = S.strook(rr.map((q) => [...q].reverse()), false, (i, jj) => { const j = ROTS.length - 1 - jj, f = .7 + .6 * toeval(i * 11 + j * 7 + zaad); return (j === 0 ? k0 : j < 3 ? k1 : k2).map((q) => q * f); }); b.leg('rots', g2, 0xffffff); g2.dispose();
    // de kopse kanten
    for (const e of [0, n]) { const [x, y] = p[e], uit = [[-5, 0], ...[-2.5, 0, 1.6, 2.02].map((z) => [z, 0]), ...rr[e].map((q) => [q[2], q[1] - y]), [-4.4, -2.6]], c = [-1, -1], r = uit.map(([z, h]) => [[x, y + c[1], c[0]], [x, y + h - .02, z]]); r.push(r[0]); if (e) r.reverse(); const g3 = S.strook(r, false, (i, j) => j ? k0 : k2.map((q) => q * 1.3)); b.leg('rots', g3, 0xffffff); g3.dispose(); }
  }

  /* ---------- losse vormen ---------- */
  const eendVorm = (b, soort = 'glad') => { b.leg(soort, V.bol, GEEL, [0, .1, 0], [.42, .3, .32]); b.leg(soort, V.kegel, GEEL, [-.4, .27, 0], [.16, .3, .16], [0, 0, .9]); b.leg(soort, V.bol, GEEL, [.2, .5, 0], .25); b.leg(soort, V.bol, SNAVEL, [.45, .47, 0], [.14, .055, .12]); for (const z of [-1, 1]) { b.leg(soort, V.bol, 0x17131c, [.34, .57, .15 * z], .045); b.leg(soort, V.bol, 0xf0b01c, [-.08, .16, .28 * z], [.24, .16, .08]); } };
  const vlagG = new THREE.PlaneGeometry(1.15, .7, 8, 1).translate(.575, 0, 0), eendG = plat((b) => eendVorm(b)), doosG = plat((b) => { b.leg('glad', S.doos(.93, .93, .93, .05), KARTON); b.leg('glad', S.doos(.2, .945, .945, .02), 0xe8cfa0); for (const [x, y, h] of [[-.27, .26, .3], [.27, .26, .3]]) b.leg('glad', S.doos(.07, .2, .95, .02), 0x6b4526, [x, y, 0], 1, [0, 0, 0]); });
  // strandbal in banen, en een reuzengehaktbal
  const balG = new THREE.SphereGeometry(1, 24, 16); { const p = balG.attributes.position, c = [], q = [ROOD, WIT, BLAUW, WIT, GEEL, WIT]; for (let i = 0; i < p.count; i++) { const h = Math.floor((Math.atan2(p.getY(i), p.getX(i)) / TAU + 1.0001) * 6) % 6; c.push(...kleur(Math.abs(p.getZ(i)) > .95 ? WIT : q[h])); } balG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const gehaktG = S.rots(5, 4).clone(); { const p = gehaktG.attributes.position, c = []; let m = 0; for (let i = 0; i < p.count; i++) m = Math.max(m, Math.hypot(p.getX(i), p.getY(i), p.getZ(i))); for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)), f = lerp(l, m, .6) / l / m; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); c.push(...kleur(0x8a4a26, .7 + .7 * toeval(Math.floor(i / 9)))); } gehaktG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const plankG = plat((b) => b.leg('glad', S.doos(.7, .1, 2.3, .03), 0xffffff)), pudG = new THREE.CylinderGeometry(1, 1, 1, 40, 5).translate(0, .5, 0), pudM = S.mat('glad', { color: ROZE, roughness: .18, emissive: 0xc02058, emissiveIntensity: .35 });
  { const p = pudG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), h = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)), f = (1 - .16 * y) * (1 + .035 * Math.cos(h * 14)); if (r > .01) { p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } } pudG.computeVertexNormals(); }
  const losG = [vlagG, balG, gehaktG, pudG], losM = [], stofM = (k) => { const m = new THREE.MeshStandardMaterial({ color: k, roughness: .8, side: THREE.DoubleSide }); losM.push(m); return m; };
  const vlagM = [stofM(0xe9e4ee), stofM(ROOD)]; vlagM[1].emissive.set(0x8a1008); vlagM[1].emissiveIntensity = .6;

  /* ---------- een baan opbouwen ---------- */
  function laad(baan) {
    leeg(); B = baan; HP.set(-baan.eind / 2, 14 - baan.bodem - 9, -330); groep.position.copy(HP); G = { brokken: [], inst: [], dingen: [], vlaggen: [], eenden: [] }; const z0 = baan.zaad, per = new Map(), bij = (x) => { const i = Math.floor(x / STUK); if (!per.has(i)) per.set(i, S.bouwer()); return per.get(i); };
    for (const lijn of baan.stukken) { let van = 0; for (let i = 1; i < lijn.length; i++) if (i === lijn.length - 1 || Math.floor(lijn[i][0] / STUK) !== Math.floor(lijn[van][0] / STUK)) { grond(bij((lijn[van][0] + lijn[i][0]) / 2), lijn.slice(van, i + 1), z0 + van); van = i; } }
    // bomen, struiken en lantaarns achter de baan
    const vrij = (x) => baan.dingen.every((d) => !['hamer', 'molen'].includes(d.soort) || Math.abs(d.x - x) > 2.6), BLAD = [K.blad, K.bladHerfst, K.blad, K.bladGroen];
    for (let x = -6, i = 0; x < baan.eind + 8; x += 4.2 + toeval(i + z0) * 3.6, i++) { const y = baan.hoogte(x), y2 = baan.hoogte(x + .8), b = bij(x); if (y < -90 || Math.abs(y2 - y) > .4 || !vrij(x)) continue; const r = toeval(i * 3 + z0); if (r < .36) b.boom(x, y - .05, -3.7, .85 + r, i + z0, BLAD[i % 4]); else if (r < .62) b.lantaarn(x, y, -2.3, 1.05, .3); else b.bos(x, y + .22, -3 - r, .5 + r * .5, i + z0, K.bladGroen, .7, 14); if (r > .5) b.bos(x + 1.3, y - .1, 1.75, .26, i + 60, K.grasTop, .7, 6); }
    // eilandjes in de verte
    for (let i = 0; i < 5; i++) { const x = baan.eind * (i + .4) / 5, b = bij(x), s = 3 + toeval(i + z0) * 3, y = -5 + toeval(i * 5 + z0) * 11, z = -22 - toeval(i * 7 + z0) * 16; b.eiland(x, y, z, s, { diep: 5 + s, seg: 16, zaad: i + z0, groen: .3 }); b.boom(x, y, z, 1.5, i + z0 + 9, BLAD[(i + 1) % 4]); }
    const inst = (g, m, l, sch = true) => { if (!l.length) return null; const q = new THREE.InstancedMesh(g, m, l.length); q.frustumCulled = false; q.castShadow = sch; q.receiveShadow = true; groep.add(q); G.inst.push(q); return q; };
    for (const d of baan.dingen) {
      const b = bij(d.x + (d.l || 0) / 2);
      if (d.soort === 'turbo') for (let i = 0; i < d.l / 1.0; i++) for (const q of [-1, 1]) b.leg('licht', S.doos(.2, .05, .95, .02), GEEL, [d.x + .5 + i, d.y + .02, q * .36], 1, [0, q * .85, 0], 1.7);
      if (d.soort === 'hamer') { const y = d.y + d.lang + .55 + d.r * .4; b.leg('hout', S.doos(.36, y - d.y + .5, .36, .06), K.hout, [d.x, (y + d.y) / 2 + .1, -2.1], 1, null, 1, K.houtDonker); b.leg('lak', S.doos(.42, .42, 3.2, .08), K.lak, [d.x, y + .1, -.7]); b.leg('goud', V.bol, K.goud, [d.x, y + .1, .95], .2); b.leg('hout', S.doos(.2, 1.9, .2, .04), K.hout, [d.x, y - .7, -1.55], 1, [-.75, 0, 0]);
        d.g = maak((c) => { c.leg('hout', V.staaf, K.hout, [0, -d.lang / 2, 0], [.09, d.lang, .09]); c.leg('glad', V.bol, ROOD, [0, -d.lang, 0], [d.r, d.r * .94, d.r]); c.leg('glad', V.ring, WIT, [0, -d.lang, 0], [d.r * .99, d.r * .99, d.r * 1.4], [Math.PI / 2, 0, 0]); c.leg('glad', V.rol, WIT, [0, -d.lang + d.r * .93, 0], [.24, .12, .24]); for (const s of [-1, 1]) c.leg('glad', S.doos(.13, .34, .05, .02), 0xffffff, [.13 * s, -d.lang, d.r * .98], 1, [0, 0, .5 * s]); }); d.g.position.set(d.x, y, 0); groep.add(d.g); G.dingen.push(d); }
      if (d.soort === 'molen') { const y = d.y + d.lang + 1.25; b.leg('steen', S.zuil, K.steen, [d.x, d.y - .1, -2.6], [.85, y - d.y + .8, .85], null, 1, K.steenDonker); b.dak([d.x, y + .55, -2.6], { vorm: 'schild', b: 2.6, d: 2.6, h: 1.2, krul: .25, rijen: 3 }); b.leg('hout', V.rol, K.houtDonker, [d.x, y, -1.1], [.16, 2.4, .16], [Math.PI / 2, 0, 0]);
        d.g = maak((c) => { c.leg('goud', V.bol, K.goud, [0, 0, 0], .3); for (let i = 0; i < 4; i++) { const h = i * TAU / 4, l = wiekLang(d, i), p = (r, u = 0) => [Math.cos(h) * r - Math.sin(h) * u, Math.sin(h) * r + Math.cos(h) * u, 0]; c.leg('hout', S.doos(l, .17, .17, .04), K.hout, p(l / 2), 1, [0, 0, h]); c.leg('stof', S.doos(l * .62, .62, .05, .02), i % 2 ? WIT : ROOD, p(l * .62, .34), 1, [0, 0, h]); c.leg('glad', V.bol, GEEL, p(l), .22); } }); d.g.position.set(d.x, y, 0); groep.add(d.g); G.dingen.push(d); }
      if (d.soort === 'wip') { b.leg('steen', V.kegel, K.steen, [d.x, d.y + .28, 0], [.6, .6, 1.2], null, 1, K.steenDonker); d.g = maak((c) => { c.leg('hout', S.doos(d.half * 2, .13, 2.1, .04), K.hout, [0, 0, 0]); for (const s of [-1, 1]) for (const e of [-1, 0, 1]) c.leg('lak', S.doos(.16, .15, 2.14, .03), K.lak, [s * d.half * .9 - e * .0, 0, 0]); c.leg('goud', V.rol, K.goud, [0, -.05, 0], [.13, 2.3, .13], [Math.PI / 2, 0, 0]); }); groep.add(d.g); G.dingen.push(d); }
      if (d.soort === 'pudding') { d.g = new THREE.Mesh(pudG, pudM); d.g.castShadow = d.g.receiveShadow = true; d.g.position.set(d.x + d.l / 2, d.y - .42, 0); groep.add(d.g); G.dingen.push(d); b.leg('glad', V.rol, WIT, [d.x + d.l / 2, d.y + .015, 0], [d.l / 2 + .3, .05, 1.85]); }
      if (d.soort === 'wind') { const x = d.x + d.l / 2, y = d.y - 5.2; b.eiland(x, y, 0, 2.6, { diep: 3, seg: 16, zaad: d.nr, groen: .3 }); b.leg('hout', V.rol, K.hout, [x, y + .5, 0], [1.5, 1, 1.5], null, 1, K.houtDonker); b.leg('goud', V.ring, K.goud, [x, y + 1, 0], [1.5, 1.5, 1.6], [Math.PI / 2, 0, 0]); d.g = maak((c) => { for (let i = 0; i < 4; i++) c.leg('lak', S.doos(1.4, .07, .5, .03), i % 2 ? BLAUW : WIT, [Math.cos(i * TAU / 4) * .7, 0, Math.sin(i * TAU / 4) * .7], 1, [.45, -i * TAU / 4, 0]); c.leg('goud', V.bol, K.goud, [0, .05, 0], .2); }, false); d.g.position.set(x, y + 1.08, 0); groep.add(d.g); G.dingen.push(d); }
      if (d.soort === 'brug') for (const [x, y] of [[d.x, d.y], [d.x + d.l, d.y + d.dh]]) for (const z of [-1.25, 1.25]) { b.leg('lak', S.zuil, K.lak, [x, y - .2, z], [.12, 1.1, .12], null, 1, K.lakDonker); b.leg('goud', V.bol, K.goud, [x, y + .95, z], .15); }
    }
    G.krat = baan.dingen.filter((d) => d.soort === 'krat'); G.bal = baan.dingen.filter((d) => d.soort === 'bal'); G.rol = baan.dingen.filter((d) => d.soort === 'rol'); G.plank = baan.dingen.filter((d) => d.soort === 'brug').flatMap((d) => Array.from({ length: Math.round(d.l / .75) }, (_, i) => [d, i]));
    G.kratM = inst(doosG, MAT.glad, G.krat); G.balM = inst(balG, MAT.glad, G.bal); G.rolM = inst(gehaktG, MAT.glad, G.rol); G.plankM = inst(plankG, MAT.glad, G.plank); G.eendM = inst(eendG, MAT.glad, baan.eenden, false); if (G.plankM) G.plank.forEach((q, i) => G.plankM.setColorAt(i, kl.set([0xc08a58, 0xa9744a, 0xd09a66][i % 3]))); G.eendT = baan.eenden.map(() => 0);
    // vlaggen om opnieuw te beginnen
    baan.vlaggen.forEach(([x, y], i) => { if (!i) return; const b = bij(x); b.leg('hout', V.staaf, WIT, [x, y + 1.6, -1.6], [.06, 3.3, .06]); b.leg('goud', V.bol, K.goud, [x, y + 3.3, -1.6], .12); b.leg('steen', V.rol, K.steen, [x, y + .08, -1.6], [.35, .2, .35]); const m = new THREE.Mesh(vlagG, vlagM[0]); m.position.set(x + .05, y + 2.8, -1.6); m.castShadow = true; groep.add(m); G.vlaggen[i] = m; });
    // de finish: een reuzentaart
    const tx = baan.eind + 3.4, ty = baan.eindY; G.taart = maak((b) => { const laag = (y, r, h, k, top) => { b.leg('glad', V.rol, k, [0, y + h / 2, 0], [r, h, r]); b.leg('glad', V.rol, top, [0, y + h, 0], [r * 1.03, .22, r * 1.03]); const n = Math.round(r * 7); for (let i = 0; i < n; i++) { const a = i / n * TAU, l = .2 + .4 * toeval(i + y * 9); b.leg('glad', V.bol, top, [Math.cos(a) * r, y + h - l * .55, Math.sin(a) * r], [.2, l, .2]); b.leg('glad', V.bol, WIT, [Math.cos(a) * r * 1.02, y + .1, Math.sin(a) * r * 1.02], .2); } };
      laag(0, 2.5, 1.5, 0xf3cf94, ROZE); laag(1.6, 1.75, 1.2, 0x8a4c2c, WIT); laag(2.9, 1.05, .95, 0xf3cf94, 0x7fd4ff); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.leg('glad', V.bol, ROOD, [Math.cos(a) * 2.12, 1.78, Math.sin(a) * 2.12], .19); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3, x = Math.cos(a) * .62, z = Math.sin(a) * .62; b.leg('glad', V.staaf, [BLAUW, GEEL, WIT, ROOD, 0x3fae52][i], [x, 4.25, z], [.07, .6, .07]); b.leg('licht', V.bol, 0xffa030, [x, 4.68, z], [.08, .15, .08], null, 2.4); } });
    G.taart.position.set(tx, ty, -.2); G.taart.userData.k = 0; G.taart.userData.v = 0; groep.add(G.taart); { const b = bij(tx); b.leg('glad', V.rol, WIT, [tx, ty + .02, -.2], [3.1, .08, 3.0]); }
    for (const b of per.values()) { const g = b.klaar(); groep.add(g); G.brokken.push(g); }
  }
  function leeg() { if (!G) return; for (const g of [...groep.children]) { groep.remove(g); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && ![eendG, doosG, plankG, ...losG].includes(o.geometry)) o.geometry.dispose(); }); } G = null; }

  /* ---------- voertuigen ---------- */
  const uDoos = (l, h, d, k, y = 0) => (b) => b.leg('glad', S.doos(l, h, d, .06), k, [0, y, 0]);
  const VORM = {
    kuip(b) {   // email van buiten, water en schuim van binnen
      const P = [[0, .16], [.62, .16], [.82, .3], [.93, .62], [1.02, .98], [1.1, 1.02], [1.1, 1.1], [1.0, 1.1], [.9, .95], [.84, .84], [0, .84]], n = 36, rij = P.map(([r, y]) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), f = Math.pow(Math.pow(Math.abs(c), 3) + Math.pow(Math.abs(s), 3), -1 / 3); return [c * f * r * 1.14, y + (y > .9 ? .16 * Math.pow(Math.abs(c), 3) : 0), s * f * r * .64]; })), g = S.strook(rij, true, (i) => i < 2 ? kleur(0xd8d2dc) : i > 8 ? kleur(0x8fe0ff) : kleur(WIT)); b.leg('glad', g, 0xffffff); g.dispose();
      for (let i = 0; i < 26; i++) b.leg('glad', V.bol, 0xffffff, [(toeval(i) - .5) * 1.9, .86 + toeval(i + 9) * .1, (i % 2 ? 1 : -1) * (.3 + toeval(i + 5) * .2)], .1 + toeval(i + 3) * .1);
      for (const x of [-.62, .62]) for (const z of [-.42, .42]) b.leg('goud', V.bol, K.goud, [x, .3, z], [.13, .2, .1]);
      b.leg('goud', V.staaf, K.goud, [-1.2, 1.4, 0], [.04, 1.3, .04]); b.leg('goud', V.staaf, K.goud, [-1.02, 2.05, 0], [.035, .4, .035], [0, 0, 1.2]); b.leg('goud', V.kegel, K.goud, [-.82, 2.05, 0], [.17, .2, .17]); b.leg('lak', V.lus, ROOD, [-1.2, 1.3, .1], [.13, .13, .2]);
    },
    bed(b) {
      b.leg('hout', S.doos(2.5, .16, 1.34, .05), 0xa56a3c, [0, .62, 0]); b.leg('glad', S.doos(2.36, .3, 1.24, .12), WIT, [0, .84, 0]); for (let i = 0; i < 6; i++) b.leg('stof', S.doos(.2, .31, 1.26, .05), BLAUW, [-.95 + i * .38, .842, 0]);
      b.leg('hout', S.doos(.13, 1.1, 1.44, .05), 0xa56a3c, [-1.25, 1.05, 0]); b.leg('hout', S.doos(.13, .72, 1.44, .05), 0xa56a3c, [1.25, .84, 0]); for (const [x, y] of [[-1.25, 1.66], [1.25, 1.26]]) for (const z of [-.66, .66]) b.leg('goud', V.bol, K.goud, [x, y, z], .1); b.leg('stof', V.bol, 0xffffff, [-1.0, 1.24, 0], [.17, .3, .5], [0, 0, .25]);
      b.leg('stof', S.doos(1.0, .12, 1.4, .05), ROOD, [.66, 1.0, 0]); for (const z of [-.71, .71]) b.leg('stof', S.doos(1.0, .34, .05, .02), ROOD, [.66, .84, z]); for (const x of [.35, .66, .97]) for (const z of [-.3, .3]) b.leg('glad', V.bol, GEEL, [x, 1.055, z], [.09, .03, .09]);
      for (const x of [-.95, .95]) for (const z of [-.45, .45]) for (let i = 0; i < 4; i++) b.leg('ijzer', V.lus, 0xc8d0dc, [x, .3 + i * .07, z], [.13, .13, .22], [Math.PI / 2 + .15, 0, 0]);
    },
    eend(b) {
      b.leg('glad', V.bol, GEEL, [0, .72, 0], [1.2, .5, .72]); b.leg('glad', V.kegel, GEEL, [-1.16, 1.05, 0], [.34, .7, .4], [0, 0, .85]); b.leg('glad', S.zuil, GEEL, [.72, .9, 0], [.3, .85, .3], [0, 0, -.18]); b.leg('glad', V.bol, GEEL, [.94, 1.86, 0], .46);
      b.leg('glad', V.bol, SNAVEL, [1.4, 1.82, 0], [.27, .1, .25]); b.leg('glad', V.bol, SNAVEL, [1.36, 1.72, 0], [.2, .07, .2]); for (const z of [-1, 1]) { b.leg('glad', V.bol, 0xffffff, [1.17, 2.0, .24 * z], [.13, .16, .13]); b.leg('glad', V.bol, 0x17131c, [1.26, 2.0, .29 * z], [.07, .1, .07]); } b.leg('stof', V.ring, ROOD, [.78, 1.4, 0], [.33, .33, .9], [Math.PI / 2, -.18, 0]); b.leg('lak', S.doos(.55, .12, .6, .05), ROOD, [-.24, 1.16, 0]); b.leg('goud', V.staaf, K.goud, [.38, 1.3, 0], [.035, .5, .035], [0, 0, .35]); b.leg('hout', V.staaf, K.houtDonker, [.3, 1.52, 0], [.05, .62, .05], [Math.PI / 2, 0, 0]);
    }
  };
  function voertuig(id, spec) {
    const g = new THREE.Group(), bak = maak(VORM[id]), r = spec.wiel[0][2], d = id === 'eend' ? .55 : .52; g.add(bak);
    const wielen = spec.wiel.map(() => { const w = maak((b) => { for (const z of [-d, d]) { b.leg('stof', V.rol, 0x2a2733, [0, 0, z], [r, .15, r], [Math.PI / 2, 0, 0]); b.leg('glad', V.rol, id === 'bed' ? ROOD : id === 'eend' ? SNAVEL : 0x9fdcff, [0, 0, z], [r * .66, .17, r * .66], [Math.PI / 2, 0, 0]); b.leg('goud', V.bol, K.goud, [0, 0, z * 1.14], r * .24); for (let i = 0; i < 3; i++) b.leg('glad', S.doos(r * 1.24, r * .16, .185, .01), WIT, [0, 0, z], 1, [0, 0, i * Math.PI / 3]); } b.leg('ijzer', V.staaf, 0x8a90a0, [0, 0, 0], [.045, d * 2, .045], [Math.PI / 2, 0, 0]); }); groep.parent.add(w); return w; });
    const vleugels = id === 'eend' ? [-1, 1].map((z) => { const w = maak((b) => { for (let i = 0; i < 3; i++) b.leg('glad', V.bol, i ? 0xf7b41c : GEEL, [-.12 - i * .2, -.02 * i, (.36 + i * .12) * z], [.42 - i * .05, .07, .46 - i * .06], [0, z * .25 * i, 0]); }); w.position.set(-.05, .92, .52 * z); bak.add(w); return w; }) : []; scene.add(g); let fl = 0, sch = 0, schV = 0;
    return { g, id, wielen, zet(x, y, hoek, wp, dt, { straal = 0, schok = 0 } = {}) {   // x, y = midden tussen de onderste hoeken
      schV += (-sch * 260 - schV * 13) * dt; sch = klem(sch + schV * dt - schok * .012, -.2, .2); g.position.set(HP.x + x, HP.y + y, HP.z); g.rotation.z = hoek; bak.position.y = -spec.hoek[0][1]; bak.scale.set(1 - sch * .4, 1 + sch, 1 - sch * .4); wp.forEach((p, i) => { wielen[i].position.set(HP.x + p.x, HP.y + p.y, HP.z); wielen[i].rotation.z = p.h; });
      fl += dt * (straal > 0 ? 34 : 3); vleugels.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * (straal > 0 ? .5 * Math.sin(fl) + .15 : .75 - .06 * Math.sin(fl)); }); },
      zie(v) { g.visible = v; wielen.forEach((w) => { w.visible = v; }); }, weg() { wegG(g); wielen.forEach(wegG); } };
  }

  /* ---------- het figuur: de deeltjes van de rijder sturen de botten ---------- */
  const v3 = new THREE.Vector3(), NEK = .1;
  function figuur(houder, tol, fig) {
    const b = {}; for (const n of ['heup', 'buik', 'borst', 'hals', 'hoofd', 'armL', 'armR', 'elleL', 'elleR', 'dijL', 'dijR', 'knieL', 'knieR', 'voetL', 'voetR']) b[n] = fig.pak.getObjectByName(n); let dr = 0; const vor = {};
    const hk = (a, c) => Math.atan2(c.x - a.x, c.y - a.y), om = (a, c) => Math.atan2(-(c.x - a.x), -(c.y - a.y)), zet = (n, x, dt, k = 22) => { if (!b[n]) return; const oud = vor[n] ?? x; vor[n] = oud + hoekjes(x - oud) * (dt ? na(k, dt) : 1); };
    return { zet(p, dt, houding = 'wacht', los = false, bek = false) {
      tol.position.y = .95; tol.rotation.set(0, 0, 0); tol.scale.setScalar(1); fig.stap(dt, houding, 0, bek); const romp = hk(p.heup, p.borst), kop = hk(p.borst, p.hoofd); zet('romp', romp, dt, 40);
      const T = (vor.romp = (vor.romp ?? romp) + hoekjes(romp - (vor.romp ?? romp)) * (dt ? na(45, dt) : 1)); b.heup.rotation.set(T, 0, 0); if (b.buik) b.buik.rotation.set(0, 0, 0); b.borst.rotation.set(0, 0, 0); if (b.hals) b.hals.rotation.set(0, 0, 0); b.hoofd.rotation.set(klem(hoekjes(kop - T), -.7, .7) - (los ? 0 : NEK), 0, 0);
      for (const z of 'LR') { const s = z === 'L' ? 1 : -1, a = om(p.borst, p['elle' + z]), e = om(p['elle' + z], p['hand' + z]), d = om(p.heup, p['knie' + z]), k = om(p['knie' + z], p['voet' + z]); if (b['arm' + z]) b['arm' + z].rotation.set(hoekjes(a - T), 0, (los ? .35 : .12) * s); if (b['elle' + z]) b['elle' + z].rotation.set(klem(hoekjes(e - a), -2.4, .25), 0, 0); b['dij' + z].rotation.set(hoekjes(d - T), 0, (los ? .16 : .1) * s); b['knie' + z].rotation.set(klem(hoekjes(k - d), -.2, 2.4), 0, 0); b['voet' + z].rotation.set(los ? .3 : 0, 0, 0); }
      dr += ((los ? 1 : 0) - dr) * na(3, dt); houder.rotation.set(0, Math.PI / 2 - dr * .45, 0); houder.position.set(0, 0, 0); houder.updateMatrixWorld(true); b.heup.getWorldPosition(v3); houder.position.set(HP.x + p.heup.x - v3.x, HP.y + p.heup.y - v3.y, HP.z - v3.z + dr * .15); }, spring() { dr = 0; for (const k in vor) delete vor[k]; } };
  }

  /* ---------- sterretjes om het hoofd na een klap ---------- */
  const ster = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.11, 0), S.gloei(GEEL, 1.8), 5); ster.frustumCulled = false; ster.visible = false; scene.add(ster);
  function sterren(p, aan) { ster.visible = aan; if (!aan) return; for (let i = 0; i < 5; i++) { const a = tijd * 5 + i / 5 * TAU; o3.position.set(HP.x + p.x + Math.cos(a) * .55, HP.y + p.y + .42 + .06 * Math.sin(a * 2), HP.z + Math.sin(a) * .55); o3.rotation.set(0, a, 0); o3.scale.setScalar(1); o3.updateMatrix(); ster.setMatrixAt(i, o3.matrix); } ster.instanceMatrix.needsUpdate = true; }

  const zetI = (m, i, x, y, z, rz, s = 1, ry = 0) => { o3.position.set(x, y, z); o3.rotation.set(0, ry, rz); o3.scale.setScalar(s); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); };
  function stap(dt, rit) {
    tijd += dt; if (!G) return; const eind = (m) => { if (m) m.instanceMatrix.needsUpdate = true; };
    G.krat.forEach((d, i) => { const [a, b] = d.deel, m = d.deel[4]; zetI(G.kratM, i, m.x, m.y, 0, Math.atan2(b.y - a.y, b.x - a.x)); }); eind(G.kratM); G.bal.forEach((d, i) => { const p = d.deel[0]; zetI(G.balM, i, p.x, p.y, 0, p.h, p.r); }); eind(G.balM); G.rol.forEach((d, i) => { const p = d.deel[0]; zetI(G.rolM, i, p.x, p.y, 0, p.h, p.aan ? p.r : 0); }); eind(G.rolM);
    G.plank.forEach(([d, j], i) => { const a = d.deel[j], b = d.deel[j + 1]; zetI(G.plankM, i, (a.x + b.x) / 2, (a.y + b.y) / 2, 0, Math.atan2(b.y - a.y, b.x - a.x)); }); eind(G.plankM);
    B.eenden.forEach((e, i) => { const weg = rit.teller.eenden[i]; G.eendT[i] = weg ? Math.min(1, G.eendT[i] + dt * 2.5) : 0; const t = G.eendT[i]; zetI(G.eendM, i, e[0], e[1] + .12 * Math.sin(tijd * 2.4 + i) + t * 1.4, 0, 0, weg ? Math.max(0, 1.15 * (1 - t)) : 1.15, tijd * 1.3 + t * 12); }); eind(G.eendM);
    G.vlaggen.forEach((m, i) => { const aan = rit.teller.vlag >= i; m.material = vlagM[aan ? 1 : 0]; m.rotation.y = .12 * Math.sin(tijd * 3 + i); m.scale.y = 1 + .05 * Math.sin(tijd * 7 + i); });
    for (const d of G.dingen) { if (d.soort === 'hamer') d.g.rotation.z = d.a || 0; else if (d.soort === 'molen') d.g.rotation.z = d.a || 0; else if (d.soort === 'wip') { const [a, b, c] = d.deel; d.g.position.set(c.x, c.y, 0); d.g.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); } else if (d.soort === 'pudding') { const w = d.wiebel * Math.sin((1 - d.wiebel) * 26) * .5 + .02 * Math.sin(tijd * 3 + d.nr); d.g.scale.set((d.l / 2) * (1 - w * .3), .5 * (1 + w) + .02, 1.6 * (1 - w * .3)); }
      else if (d.soort === 'wind') { d.g.rotation.y = tijd * 14; const x = rit.midden()[0]; if (Math.abs(x - d.x) < 26 && Math.random() < dt * 40) vonk(1, d.x + Math.random() * d.l, d.y - 3.5 + Math.random() * 3, { kleur: 0xd8f0ff, kracht: 1.1, spreid: .3, op: 9, zw: 0, maat: .075, duur: 1, z: (Math.random() - .5) * 2.4 }); } }
    const t = G.taart.userData; t.v += (-t.k * 130 - t.v * 5) * dt; t.k += t.v * dt; G.taart.scale.set(1 - t.k * .5, 1 + t.k, 1 - t.k * .5);
  }
  function taartKlap(x, y) { G.taart.userData.v = -3.2; for (const [k, n] of [[0xffffff, 40], [ROZE, 26], [0xf3cf94, 20]]) vonk(rustig ? n >> 1 : n, x + 1, y + .6, { kleur: k, spreid: 5, op: 8, zw: 13, maat: .22, duur: 1.3 }); }

  return { HP, laad, voertuig, figuur, stap, vonk, sterren, taartKlap, groep, opruimen() { leeg(); scene.remove(groep, ster); ster.geometry.dispose(); ster.dispose(); losG.forEach((g) => g.dispose()); losM.forEach((m) => m.dispose()); [eendG, doosG, plankG].forEach((g) => g.dispose()); } };
}

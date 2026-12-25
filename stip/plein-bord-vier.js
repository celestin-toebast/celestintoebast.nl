// Vier op een rij: een stenen podium met een groot rek van 7 bij 6. De draak vliegt boven de kolom en laat zijn munt vallen.
// Een zet is { k: kolom }. Rood is altijd een vlam, blauw een ster, dus je ziet het verschil ook zonder kleur.
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, na = (k, dt) => 1 - Math.exp(-dt * k);
const N = 7, M = 6, CEL = .94, VOET = 2.75, TOP = VOET + M * CEL, X = (k) => (k - 3) * CEL, Y = (r) => VOET + (r + .5) * CEL;

/* ---------- de computer: kijkt een aantal zetten vooruit. lijnen = alle 69 rijtjes van vier ---------- */
const LIJN = [], BIJ = Array.from({ length: N * M }, () => []);
for (let k = 0; k < N; k++) for (let r = 0; r < M; r++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const l = [0, 1, 2, 3].map((i) => [k + a * i, r + b * i]); if (l.every(([x, y]) => x < N && y >= 0 && y < M)) { l.forEach(([x, y]) => BIJ[x + y * N].push(LIJN.length)); LIJN.push(l.map(([x, y]) => x + y * N)); } }
const PUNT = [0, 1, 6, 34, 1e5], VOLG = [3, 2, 4, 1, 5, 0, 6];
export function maakBord() {
  const cel = new Int8Array(N * M).fill(-1), hoog = new Int8Array(N), tel = [new Int8Array(LIJN.length), new Int8Array(LIJN.length)]; let som = 0, aantal = 0;
  const waarde = (i) => tel[0][i] && tel[1][i] ? 0 : PUNT[tel[0][i]] - PUNT[tel[1][i]];
  const d = { cel, hoog, get aantal() { return aantal; }, vrij: (k) => k >= 0 && k < N && hoog[k] < M,
    leg(k, w) { const c = k + hoog[k]++ * N; cel[c] = w; aantal++; let win = false; for (const i of BIJ[c]) { som -= waarde(i); if (++tel[w][i] === 4) win = true; som += waarde(i); } return win; },
    af(k) { const c = k + --hoog[k] * N, w = cel[c]; cel[c] = -1; aantal--; for (const i of BIJ[c]) { som -= waarde(i); tel[w][i]--; som += waarde(i); } },
    rij(w) { const i = tel[w].indexOf(4); return i < 0 ? null : LIJN[i]; }, lijnen: (w) => LIJN.filter((_, i) => tel[w][i] === 4),
    zoek(w, diep, a, b) { if (aantal === N * M) return 0; if (!diep) return w ? -som : som; let best = -1e9; for (const k of VOLG) { if (hoog[k] >= M) continue; const s = d.leg(k, w) ? 1e6 + diep : -d.zoek(1 - w, diep - 1, -b, -a); d.af(k); if (s > best) best = s; if (s > a) a = s; if (a >= b) break; } return best; },
    // slim 0 kijkt één zet vooruit en vergist zich vaak, 2 kijkt zeven zetten vooruit
    // denkt na in stukjes: één kolom per keer, zodat het beeld niet hapert
    *denk(w, slim) { const l = VOLG.filter((k) => hoog[k] < M), diep = [1, 3, 7][slim], fout = [.3, .08, 0][slim], ruw = [26, 6, 1.5][slim], punten = []; let top = -1e9; for (const k of l) { const s = d.leg(k, w) ? 1e7 : -d.zoek(1 - w, diep, -1e9, top > -1e8 ? ruw - top : 1e9); d.af(k); top = Math.max(top, s); punten.push(s + Math.random() * ruw); yield; } if (Math.random() < fout && !punten.some((s) => s > 1e6)) return l[Math.floor(Math.random() * l.length)]; return l[punten.indexOf(Math.max(...punten))]; },
    kies(w, slim) { const g = d.denk(w, slim); for (;;) { const q = g.next(); if (q.done) return q.value; } }
  }; return d;
}

// andersom: rood wordt blauw
export const wissel = (f) => ({ z: f.z.map(([k, w]) => [k, 1 - w]) });

export function maak(B) {
  const { THREE, S, K, groep, vast, sp, geluid, WIE } = B, o3 = new THREE.Object3D(), kl = new THREE.Color(), V = S.vormen;
  /* ---------- decor: een klein eiland met een podium, bomen, lantaarns en een poortdak op de achtergrond ---------- */
  { const b = S.bouwer(), L = b.leg; b.eiland(0, 0, -1.5, 9.2, { diep: 9, seg: 34, zaad: 5 });
    const schijf = (r, h) => S.draai([[0, 0], [r, 0], [r, h - .08], [r - .08, h], [0, h]], 44); L('steen', schijf(6.6, .14), K.steenDonker, [0, 0, -.4]); L('tegel', schijf(6.2, .2), K.steen, [0, 0, -.4], 1, null, .8); L('goud', V.ring, K.goud, [0, .2, -.4], [5.7, 5.7, .25], [Math.PI / 2, 0, 0], .7);
    // podium in twee lagen met een trap in het midden
    L('steen', S.doos(8.4, 1.1, 3.4, .12), K.steen, [0, .55, -.5], 1, null, .75, K.steenDonker); L('steen', S.doos(7.9, .9, 2.4, .1), K.steen, [0, 1.5, -.7], 1, null, .85, K.steenDonker); L('goud', S.doos(7.96, .07, 2.46, .02), K.goud, [0, 1.86, -.7]); L('goud', S.doos(8.46, .07, 3.46, .02), K.goud, [0, 1.0, -.5], 1, null, .8);
    for (let i = 0; i < 6; i++) L('tegel', S.doos(2.1, .2, .42, .04), K.steenLicht, [0, .1 + i * .19, 2.4 - i * .28], 1, null, .8);
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const x = k * (1.55 + i * 1.02); L('steen', S.doos(.86, .6, .08, .03), K.steenLicht, [x, .52, 1.2], 1, null, .7); L('goud', V.lus, K.goud, [x, .52, 1.25], [.17, .17, .3]); L('goud', V.kraal, K.goud, [x, .52, 1.26], [.07, .07, .04]); }
    // twee sokkels voor de spelers, met een ring in hun kleur
    for (const k of [0, 1]) { const x = k ? 2.35 : -2.35; L('steen', S.draai([[0, 0], [1.02, 0], [1.02, .1], [.9, .16], [.88, .4], [.98, .46], [.98, .56], [0, .56]], 30), K.steenLicht, [x, .1, 2.9], 1, null, .8, K.steenDonker); L('licht', V.ring, WIE[k], [x, .67, 2.9], [.8, .8, .32], [Math.PI / 2, 0, 0], 1.5); }
    // het rek: palen van rode lak met een lantaarn erop, balk onder
    const br = N * CEL / 2 + .32; L('hout', S.doos(br * 2 + 1.1, .42, 1.0, .08), K.houtDonker, [0, VOET - .45, 0]); L('lak', S.doos(br * 2 + .7, .3, .84, .07), K.lak, [0, VOET - .16, 0], 1, null, 1.1, K.lakDonker); L('goud', S.doos(br * 2 + .74, .05, .88, .02), K.goud, [0, VOET - .03, 0]);
    for (const k of [-1, 1]) { const x = k * (br + .06); L('lak', V.rol, K.lak, [x, VOET + M * CEL / 2, 0], [.22, M * CEL + .3, .22], null, 1.15, K.lakDonker); for (const y of [.1, .5, .97]) L('goud', V.rol, K.goud, [x, VOET + y * M * CEL, 0], [.265, .13, .265]); L('goud', S.draai([[0, 0], [.3, 0], [.34, .08], [.2, .16], [0, .16]], 16), K.goud, [x, TOP + .1, 0]); b.lampion(x, TOP + .58, 0, 1.15, 0xff8a3a, 1.8); L('goud', V.kegel, K.goud, [x, TOP + 1.08, 0], [.08, .26, .08]); L('hout', S.doos(.3, .5, 1.5, .08), K.houtDonker, [x, VOET - .4, 0]); }
    // achter het podium: bomen, rotsen, lantaarns en een oud poortdak
    b.boom(-5.6, 0, -4.6, 2.1, 3, K.blad); b.boom(5.9, 0, -4.9, 2.0, 8, K.bladHerfst); b.boom(-7.2, 0, .6, 1.25, 5, 0xe23a2c); b.boom(7.3, 0, .2, 1.2, 1, K.blad); for (const [x, z, s, i] of [[-4.4, -5.2, 1.1, 2], [4.6, -5.8, 1.3, 4], [-7.6, -3, 1, 6], [7.5, -2.8, .9, 7], [-6, 3.6, .5, 1], [6.1, 3.4, .55, 3]]) { L('rots', S.rots(i, 3), K.rotsLicht, [x, s * .2, z], [s * 1.2, s, s], [0, i, 0], .9, K.rots); b.bos(x + s, .1, z + .4, .55, i, 0x3d7a48, .6, 12); }
    for (const [x, z, s] of [[-5.2, 1.9, 1.1], [5.2, 1.9, 1.1], [-3.6, 5.1, .9], [3.6, 5.1, .9]]) b.lantaarn(x, .1, z, s, .4); for (let i = 0; i < 16; i++) b.bos(Math.cos(i * .41 + 2.6) * 8, .05, -1.5 + Math.sin(i * .41 + 2.6) * 7.8, .5 + (i % 3) * .14, i + 20, i % 4 ? 0x33703f : 0xc85a86, .6, 12);
    B.decor(b); }
  const licht = new THREE.PointLight(0xffb878, 18, 12, 1.6); licht.position.set(0, 1.6, 6.5); groep.add(licht);

  /* ---------- het rek: twee platen met gaten, gouden randen ---------- */
  { const sh = new THREE.Shape(), b = N * CEL / 2 + .1, q = .12, h = M * CEL + .06; sh.moveTo(-b + q, 0); sh.lineTo(b - q, 0); sh.quadraticCurveTo(b, 0, b, q); sh.lineTo(b, h - q); sh.quadraticCurveTo(b, h, b - q, h); sh.lineTo(-b + q, h); sh.quadraticCurveTo(-b, h, -b, h - q); sh.lineTo(-b, q); sh.quadraticCurveTo(-b, 0, -b + q, 0); for (let k = 0; k < N; k++) for (let r = 0; r < M; r++) { const p = new THREE.Path(); p.absarc(X(k), (r + .5) * CEL, .375, 0, TAU, true); sh.holes.push(p); }
    const rg = new THREE.TorusGeometry(1, .08, 5, 26), g = new THREE.ExtrudeGeometry(sh, { depth: .07, bevelSize: .022, bevelThickness: .022, bevelSegments: 2, curveSegments: 14 }), v = B.vormen((L) => { L('lak', g, 0x2a55b8, [0, VOET, .19], 1, null, .8, 0x18306e); L('lak', g, 0x1a2f66, [0, VOET, -.26]); L('lak', S.doos(N * CEL + .1, M * CEL, .04, .015), 0x10173c, [0, VOET + M * CEL / 2, -.3], 1, null, .7); for (let k = 0; k < N; k++) for (let r = 0; r < M; r++) L('goud', rg, K.goud, [X(k), Y(r), .285], [.385, .385, .42]); }); g.dispose(); rg.dispose(); for (const s in v) { const m = new THREE.Mesh(v[s], B.mat(s, s === 'lak' ? { roughness: .3 } : {})); m.castShadow = s === 'lak'; m.receiveShadow = true; groep.add(m); } }

  /* ---------- munten: gewone vorm met een gloeiend teken ---------- */
  const vlam = new THREE.Shape(); vlam.moveTo(0, .22); vlam.bezierCurveTo(.03, .1, .17, .06, .16, -.07); vlam.bezierCurveTo(.15, -.18, .06, -.22, 0, -.22); vlam.bezierCurveTo(-.08, -.22, -.17, -.16, -.16, -.05); vlam.bezierCurveTo(-.155, .02, -.1, .05, -.09, .12); vlam.bezierCurveTo(-.04, .09, 0, .12, 0, .22);
  const ster = new THREE.Shape(); for (let i = 0; i < 8; i++) { const h = i / 8 * TAU + TAU / 4, a = i % 2 ? .085 : .235; ster[i ? 'lineTo' : 'moveTo'](Math.cos(h) * a, Math.sin(h) * a); } ster.closePath();
  const muntG = S.draai([[0, -.13], [.3, -.13], [.37, -.11], [.4, -.06], [.4, .06], [.37, .11], [.33, .135], [.29, .12], [.27, .085], [0, .085]], 30), munt = [0, 1].map((w) => { const e = new THREE.ExtrudeGeometry(w ? ster : vlam, { depth: .03, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 6 }), v = B.vormen((L) => { L('lak', muntG, w ? 0x1670d8 : 0xe23412, [0, 0, 0], 1, [Math.PI / 2, 0, 0], 1.15); L('licht', e, w ? 0xbfeaff : 0xffd070, [0, 0, .09], [1.38, 1.38, 1], null, 1.25); }); e.dispose(); return [B.inst(v.lak, B.mat('lak', { roughness: .28, emissive: w ? 0x0b3f9a : 0xa01c04, emissiveIntensity: .55 }), 22, true), B.inst(v.licht, B.mat('licht'), 22)]; }), WIT = new THREE.Color(1, 1, 1); munt.flat().forEach((m) => { for (let i = 0; i < 22; i++) m.setColorAt(i, WIT); m.frustumCulled = false; });
  // ze leven: ogen die knipperen en kijken naar waar het gebeurt
  const oogV = B.vormen((L) => { for (const x of [-1, 1]) L('licht', V.kraal, 0xffffff, [x * .092, 0, 0], [.078, .096, .02]); }).licht, pupV = B.vormen((L) => { for (const x of [-1, 1]) { L('licht', V.kraal, 0x140a24, [x * .092, 0, 0], [.044, .056, .012]); L('licht', V.kraal, 0xffffff, [x * .092 + .016, .022, .012], [.014, .017, .006]); } }).licht, ogen = [oogV, pupV].map((v) => { const m = B.inst(v, B.mat('licht'), 44); for (let i = 0; i < 44; i++) m.setColorAt(i, WIT); return m; }); let kijkX = 0, kijkY = 0;
  // waar de munt terechtkomt: een lichtbaan in de kolom en een ring op de plek
  const baanM = vast(new THREE.ShaderMaterial({ uniforms: { k: { value: new THREE.Color() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform vec3 k; void main(){ float r = smoothstep(0., .18, u.x) * smoothstep(1., .82, u.x); gl_FragColor = vec4(k * r * (.10 + .34 * u.y), 1.); }' })), baan = new THREE.Mesh(vast(new THREE.PlaneGeometry(CEL * .9, 1).translate(0, .5, 0)), baanM), ringM = vast(new THREE.MeshBasicMaterial({ color: 0xffffff })), ring = new THREE.Mesh(vast(new THREE.TorusGeometry(.385, .04, 8, 36)), ringM); baan.position.z = .36; ring.position.z = .33; groep.add(baan, ring);

  /* ---------- verloop ---------- */
  let bord = maakBord(), fase = 'rust', mun = [], kolom = 3, inHand = null, klok = 0, plan = -1, denkt = null, winst = null, laatste = null, uitleg = !(B.ctx.spaar.bord || {}).vierGezien, tik0 = 0;
  const SOK = (i) => [i ? 2.35 : -2.35, .66, 2.9], LUCHT = TOP + 1.35;
  const klaarzetten = () => { bord = maakBord(); mun = []; inHand = null; winst = laatste = null; fase = 'rust'; plan = -1; denkt = null; kolom = 3; sp.forEach((q, i) => { q.zweef = false; B.zet0(q, ...SOK(i % 2), i ? -.35 : .35); }); };
  const leg = (k, w) => { const r = bord.hoog[k], win = bord.leg(k, w), m = { k, r, w, y: LUCHT - .3, v: 0, klaar: false, sch: 0 }; mun.push(m); laatste = m; return win; };
  function beurt(i) { fase = 'op'; B.beurtVoor(i); kolom = bord.vrij(kolom) ? kolom : VOLG.find((k) => bord.vrij(k)); const q = sp[i]; q.zweef = true; B.naar(q, X(kolom), LUCHT, .1, .55, 1.6, () => { q.kijk = 0; inHand = { w: i }; fase = 'kies'; klok = 0; plan = -1; denkt = sp[i].bot ? bord.denk(i, B.opzet.slim) : null; B.rust(); }); B.zin(B.aan(i) ? uitleg ? 'Sleep over het rek en laat los.' : B.wieZin(i) : `${B.naam(i)} denkt na.`); }
  const mikK = (nx, ny) => { const p = B.straal(nx, ny, [0, 0, 1], .3); return p ? klem(Math.round(p.x / CEL + 3), 0, N - 1) : -1; };
  const wijs = (nx, ny) => { if (!B.aan(B.beurt) || fase !== 'kies' && fase !== 'op') return; const k = mikK(nx, ny); if (k >= 0 && k !== kolom) { kolom = k; geluid.tik(); } };
  B.vang({ zweef: true, neer: wijs, schuif: wijs, los: (nx, ny) => { wijs(nx, ny); if (fase === 'kies' && B.aan(B.beurt)) laat(kolom); } });
  function laat(k) { if (!bord.vrij(k)) { B.schud(.25); geluid.au(); B.zin('Deze kolom is vol. Kies een andere.'); return; } if (uitleg) { uitleg = false; B.ctx.bewaar({ bord: { ...(B.ctx.spaar.bord || {}), vierGezien: true } }); } B.zet({ k }); }

  const api = {
    get wacht() { return fase === 'kies'; }, knop: '', kijk: [0, 3, 0],
    voorbeeld() { klaarzetten(); [3, 3, 2, 4, 2, 2, 4, 5, 1, 3].forEach((k, i) => { leg(k, i % 2); }); mun.forEach((m) => { m.y = Y(m.r); m.klaar = true; }); laatste = null; },
    begin(eerst) { klaarzetten(); beurt(eerst); },
    foto: () => ({ z: mun.map((m) => [m.k, m.w]) }), herstel(f, i) { klaarzetten(); for (const [k, w] of f.z) if (bord.vrij(k)) { leg(k, w ? 1 : 0); laatste.y = Y(laatste.r); laatste.klaar = true; } uitleg = false; beurt(i); },
    doe(w, z) { const k = z.k; if (fase !== 'kies' || !Number.isInteger(k) || !bord.vrij(k)) return false; kolom = k; fase = 'val'; const q = sp[w], gooi = () => { inHand = null; const win = leg(k, w); geluid.weg(); q.pose = ''; if (win) winst = bord.lijnen(w).flat(); }; if (Math.abs(q.x - X(k)) > .1) { q.spring = { ax: q.x, ay: q.y, az: q.z, bx: X(k), by: LUCHT, bz: .1, t: 0, d: .12 + .05 * Math.abs(q.x - X(k)), hoog: 0, recht: true, klaar: gooi }; } else gooi(); },
    stap(dt, inv) {
      const i = B.beurt, q = sp[i];
      if (fase === 'kies') { klok += dt; if (sp[i].bot) { if (denkt) { const q = denkt.next(); if (q.done) { plan = q.value; denkt = null; } } const t = .55 + .07 * Math.abs((plan < 0 ? 3 : plan) - 3); if (klok < t) { const w = klok / t, zoek = w < .55 || plan < 0 ? 3 + Math.round(Math.sin(klok * 7) * 1.6) : plan; if (zoek !== kolom && bord.vrij(zoek)) kolom = zoek; } else if (plan >= 0) B.zet({ k: plan }); } else if (B.aan(i)) { tik0 -= dt; if (Math.abs(inv.x) > .5) { if (tik0 <= 0) { kolom = klem(kolom + Math.sign(inv.x), 0, N - 1); geluid.tik(); tik0 = .2; } } else tik0 = 0; if (inv.tik) laat(kolom); } }
      if (fase === 'kies' && !q.spring) { q.x += (X(kolom) - q.x) * na(14, dt); q.yaw += klem((X(kolom) - q.x) * 1.6, -.9, .9) * dt * 10; }
      // vallen en stuiteren
      for (const m of mun) { m.sch = Math.max(0, m.sch - dt * 3); if (m.klaar) continue; m.v -= 34 * dt; m.y += m.v * dt; const d = Y(m.r); if (m.y <= d) { m.y = d; const h = -m.v; geluid.trom(klem(h / 16)); if (h > 9) { B.schud(.35); B.vonk(12, X(m.k), d - .3, .4, { kleur: WIE[m.w], kracht: 2.2, spreid: 2.6, op: 2.4, maat: .06 }); for (const n of mun) if (n.k === m.k) n.sch = .6; } if (h < 2.2) { m.klaar = true; m.v = 0; na1(m); } else m.v = h * .32; } }
      if (winst) winstT += dt;
      // tekenen
      const nu = [0, 0], valt = mun.find((m) => !m.klaar), kx = valt ? X(valt.k) : fase === 'einde' || !q ? 0 : q.x, ky = valt ? valt.y : fase === 'einde' || !q ? 3 : q.y; kijkX += (kx - kijkX) * na(8, dt); kijkY += (ky - kijkY) * na(8, dt); let no = 0;
      const kijkt = (x, y, z, s, f, n, blij, ry = 0) => { const dx = fase === 'einde' ? 0 : kijkX - x, dy = fase === 'einde' ? 0 : kijkY - y, l = Math.max(1.2, Math.hypot(dx, dy)), b = (B.tijd * .31 + n * .377) % 1, dicht = b < .035 ? .12 : blij ? .55 + .45 * Math.abs(Math.sin(winstT * 9 + n)) : 1; o3.position.set(x + Math.sin(ry) * .15, y + .01, z + .15 * Math.cos(ry)); o3.rotation.set(0, ry, 0); o3.scale.set(s, s * dicht, s); o3.updateMatrix(); ogen[0].setMatrixAt(no, o3.matrix); o3.position.x += dx / l * .032; o3.position.y += dy / l * .036; o3.position.z += .018; o3.updateMatrix(); ogen[1].setMatrixAt(no, o3.matrix); ogen[0].setColorAt(no, kl.setScalar(Math.min(f, 1.1))); ogen[1].setColorAt(no++, kl); };
      const zet = (m, x, y, z, s, f, ry = 0) => { const n = nu[m]++; o3.position.set(x, y, z); o3.rotation.set(0, ry, 0); o3.scale.setScalar(s); o3.updateMatrix(); munt[m][0].setMatrixAt(n, o3.matrix); munt[m][1].setMatrixAt(n, o3.matrix); munt[m][0].setColorAt(n, kl.setScalar(Math.min(f, 1.5))); munt[m][1].setColorAt(n, kl.setScalar(f)); };
      for (const [n, m] of mun.entries()) { const inW = winst && winst.includes(m.k + m.r * N) && winstT > .15, g = !winst || winstT < .15 ? (m === laatste && m.klaar ? 1.25 + .25 * Math.sin(B.tijd * 5) : 1) : inW ? 1.9 + .7 * Math.sin(winstT * 9) : .34; const y = m.y + .02 * Math.sin(m.sch * 30) * m.sch + (inW ? .05 * Math.abs(Math.sin(winstT * 6 + n)) : 0), z = inW ? .10 * klem(winstT * 3) : 0, s = inW ? 1 + .05 * Math.sin(winstT * 9) : 1; zet(m.w, X(m.k), y, z, s, g); kijkt(X(m.k), y, z, s, winst && !inW ? g : 1, n, inW); }
      if (inHand) { const y = q.y - .42 + .05 * Math.sin(B.tijd * 3), ry = Math.sin(B.tijd * 2) * .25; zet(inHand.w, q.x, y, .1, 1, 1.3, ry); kijkt(q.x, y, .1, 1, 1, 43, false, ry); }
      for (const m of ogen) { m.count = no; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
      munt.forEach((p, i) => p.forEach((m) => { m.count = nu[i]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }));
      const toon = (fase === 'kies' || fase === 'op') && i >= 0 && B.aan(i) && bord.vrij(kolom); baan.visible = ring.visible = toon; if (toon) { const r = bord.hoog[kolom]; baan.position.set(X(kolom), VOET + r * CEL, .36); baan.scale.y = (M - r) * CEL; baanM.uniforms.k.value.set(WIE[i]); ring.position.set(X(kolom), Y(r), .34); ringM.color.set(WIE[i]).multiplyScalar(2 + .7 * Math.sin(B.tijd * 6)); }
      if (fase === 'einde' && winst && Math.random() < dt * 5) B.vonk(14, (Math.random() - .5) * 6, TOP + 1 + Math.random() * 1.5, .6, { kleur: [WIE[B.beurt] || 0xffd040, 0xffd040, 0xffffff][Math.floor(Math.random() * 3)], kracht: 2.2, spreid: 2.4, op: 2, zw: 3.5, maat: .08, duur: 1.4 });
    },
    beeld: () => ({ naam: 'rek' + !!B.opzet, punten: [[-2.6, 0, 3.4], [2.6, 0, 3.4], [-3.8, TOP, .3], [3.8, TOP, .3], [0, TOP + 3.2, 0]], laag: .075, fov: 36, boven: B.opzet ? 156 : 96, onder: B.opzet ? 14 : B.breed ? 10 : B.hoogte * .46, zij: 4 }),
    staat: () => ({ fase, kolom, hoog: [...bord.hoog], aantal: bord.aantal, cel: [...bord.cel] }), bot: (w, s) => bord.kies(w, s),
    opruimen() { groep.remove(licht); sp.forEach((q) => { q.zweef = false; }); }
  };
  let winstT = 0;
  function na1(m) { if (fase !== 'val') return; const w = m.w, q = sp[w]; q.zweef = false; q.pose = ''; fase = 'neer'; if (winst) { fase = 'einde'; winstT = 0; geluid.dreun(); B.schud(.7); B.naar(q, ...SOK(w), .6, 1.2, () => { q.kijk = 0; }); B.einde(w, B.opzet.samen || w ? 'Vier op een rij.' : `Vier op een rij in ${Math.ceil(bord.aantal / 2)} zetten.`, 3000); return; }
    B.naar(q, ...SOK(w), .55, 1.2, () => { q.kijk = w ? -.35 : .35; }); if (bord.aantal === N * M) { fase = 'einde'; B.einde(-1, 'Het rek is vol.'); return; } beurt(1 - w); }
  return api;
}

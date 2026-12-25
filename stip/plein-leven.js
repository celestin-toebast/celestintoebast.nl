// Leven op het speelplein: de Plukkies (kleine bewoners met ogen en een eigen wil), springtrommels, klokbloemen, zonnepitten en op elk eilandje elke dag een verstopte schat.
// Alles staat in een paar InstancedMeshes, zodat het hele stel maar zo'n tien tekenopdrachten kost. Wat je vandaag al had, staat in stip:plein (`schat`, op datum).
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), toeval = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); }, hoekjes = (a) => Math.atan2(Math.sin(a), Math.cos(a)), kans = (a, b) => a + Math.random() * (b - a);
export const SCHAT = 10, PITTEN = 5, TROMMEL = { r: .95, h: .5, kracht: 15.5 };                // sleutels per schat, pitten boven een trommel
const KLEUR = { plein: [0xffb52e, 0xff7aa8, 0x6fd3ff], racen: [0xff9a3c, 0xffc83a], vechten: [0xff6a7e, 0xff9ab0], bouwen: [0x54d88c, 0xb4e64a], quiz: [0x6db4ff, 0xb08cff] };

export function maakLeven(THREE, { wereld, scene, grond, W, geluid, spaar, bewaar, verdien, roep, feest, dag }) {
  const { S } = wereld, K = S.K, groep = new THREE.Group(), weg = [], o3 = new THREE.Object3D(), kl = new THREE.Color(), M = new THREE.Matrix4(), huid = S.mat('huid', { vertexColors: true }), goud = S.mat('huid', { vertexColors: true, metalness: .35, emissive: 0xff9a10, emissiveIntensity: .28 }); huid.roughness = .62; goud.roughness = .3; scene.add(groep); wereld.thuis.push(groep);
  const ALLE = [], vorm = (doe) => { const b = S.bouwer(); doe((g, kleur, p, s, r, onder = null) => b.leg('huid', g, kleur, p, s, r, 1, onder)); const m = b.klaar(false).children[0]; return m.geometry; };
  const veel = (geo, n, mat = huid, schaduw = false) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = schaduw; o3.position.set(0, -500, 0); o3.scale.setScalar(0); o3.updateMatrix(); for (let i = 0; i < n; i++) { m.setMatrixAt(i, o3.matrix); m.setColorAt(i, kl.set(0xffffff)); } m.count = 0; ALLE.push(m); groep.add(m); weg.push(m); return m; };
  // elk beeld opnieuw vullen: alleen wat dichtbij genoeg en voor de camera staat, komt in het rijtje. kleur = null laat de vorm zijn eigen kleuren
  const zet = (m, kleur, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => { o3.position.set(x, y, z); o3.rotation.set(rx, ry, rz, 'YXZ'); o3.scale.set(sx, sy, sz); o3.updateMatrix(); if (kleur !== null) m.setColorAt(m.count, kleur); m.setMatrixAt(m.count++, o3.matrix); };
  const oogV = new THREE.Vector3(), kijkV = new THREE.Vector3(), inBeeld = (x, y, z, ver = 46) => { const a = x - oogV.x, b = y - oogV.y, c = z - oogV.z; return a * a + b * b + c * c < ver * ver && a * kijkV.x + b * kijkV.y + c * kijkV.z > -2; };
  const eenm = (doe) => { const g = doe(); weg.push(g); return g; }, klein = eenm(() => new THREE.SphereGeometry(1, 9, 7)), mini = eenm(() => new THREE.SphereGeometry(1, 7, 5));   // mini = zo klein in beeld dat je de hoekjes niet ziet

  /* ---------- de Plukkies: een rond lijfje met twee ogen. Soort 0 heeft een blaadje op zijn kop, soort 1 lange oren ---------- */
  const romp = eenm(() => new THREE.LatheGeometry([[0, .03], [.2, .04], [.32, .16], [.35, .32], [.31, .47], [.2, .6], [0, .65]].map((q) => new THREE.Vector2(...q)).reduce((l, q, i, a) => { if (i) for (const f of [.5, 1]) l.push(a[i - 1].clone().lerp(q, f)); else l.push(q); return l; }, []), 14));
  const lijf = (oren) => vorm((leg) => {
    leg(romp, 0xffffff, [0, 0, 0], 1, null, 0xd8d0dc); leg(klein, 0xfff6e6, [0, .25, .14], [.235, .2, .235]);
    for (const k of [-1, 1]) { leg(mini, 0xf0c8b0, [k * .14, .045, .07], [.11, .06, .15]); leg(mini, 0xffffff, [k * .33, .28, .05], [.07, .13, .09], [0, 0, k * .6]); leg(mini, 0xff9aa8, [k * .215, .335, .262], [.05, .032, .022], [0, k * .6, 0]); }
    leg(mini, 0x5a2a2a, [0, .325, .335], [.042, .026, .02]); leg(mini, 0xfff6e6, [0, .18, -.33], .09);
    if (oren) for (const k of [-1, 1]) { leg(mini, 0xffffff, [k * .15, .78, -.02], [.075, .25, .06], [0, 0, k * -.22]); leg(mini, 0xffd0d8, [k * .153, .78, .025], [.042, .18, .03], [0, 0, k * -.22]); }
    else { leg(S.vormen.staaf, 0x8a9a50, [0, .7, 0], [.018, .16, .018]); for (const k of [-1, 1]) leg(mini, 0xa8e85a, [k * .1, .8, 0], [.13, .028, .07], [0, 0, k * .45], 0x6cc044); }
  });
  const oog = vorm((leg) => { for (const k of [-1, 1]) { leg(klein, 0xffffff, [k * .115, 0, 0], [.088, .105, .05]); leg(mini, 0x241a2e, [k * .108, -.006, .036], [.05, .066, .024]); leg(mini, 0xffffff, [k * .108 + .02, .026, .056], .017); } });
  const P1 = [], voeg = (x, z, k, wijk) => { const i = P1.length; P1.push({ i, soort: i % 2, wijk, k, hx: x, hz: z, x, z, y: grond.hoogte(x, z), g: 0, vx: 0, vz: 0, vy: 0, yaw: toeval(i) * TAU, s: .82 + toeval(i + 9) * .42, q: 0, vq: 0, kn: 1 + toeval(i) * 3, wacht: 1 + toeval(i + 4) * 3, groet: 0, bang: 0, blij: 0, hop: 0, doel: null, plat: 0 }); };
  [[-3.2, 9.6], [7.6, -3.6], [-9.3, -3.4], [4.6, -8.8], [8.4, 7.2], [-15.2, -1.2]].forEach(([x, z], i) => voeg(x, z, KLEUR.plein[i % 3], 'plein'));
  const plek = (e, hoek, r) => [e.x + Math.sin(e.h + hoek) * r, e.z - Math.cos(e.h + hoek) * r], EIL = W.EILANDJES.map((e, n) => {
    for (const [i, [h, r]] of [[.55, 4.2], [-.8, 5], [Math.PI + .75, 6.2]].entries()) voeg(...plek(e, h + n * .2, r), KLEUR[e.id][i % 2], e.id);
    const [tx, tz] = plek(e, 2.38, 6.3), dagN = [...(dag + e.id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7), [sx, sz] = plek(e, [-.72, -.36, 0, .36, .72, 1.08, -1.08][dagN % 7], 9.85); return { e, id: e.id, tx, tz, y: e.y, klap: 0, vk: 0, sx, sz, open: 0, ot: 0, pit: new Array(PITTEN).fill(0), nPit: 0, uit: 0 };
  });
  W.ROTSEN.slice(0, 5).forEach(([x, z], i) => { if (i !== 1) voeg(x + .9, z + .6, KLEUR.plein[i % 3], 'rots'); });
  const N = P1.length, lijven = [0, 1].map((s) => veel(lijf(s), N, huid, true)), ogen = veel(oog, N); P1.forEach((p) => { p.kl = new THREE.Color(p.k); }); for (const m of lijven) { m.onBeforeShadow = () => m.geometry.setDrawRange(0, romp.index.count); m.onAfterShadow = () => m.geometry.setDrawRange(0, Infinity); }   // de schaduw is alleen het ronde lijfje

  /* ---------- springtrommels: land erop en je vliegt omhoog, langs de zonnepitten ---------- */
  const tromG = vorm((leg) => { leg(S.draai([[0, 0], [.84, 0], [.97, .1], [1, .26], [.95, .43], [.86, .48]], 18), K.lak, [0, 0, 0], 1, null, K.lakDonker); leg(S.draai([[.83, .47], [.93, .47], [.95, .52], [.88, .56], [.83, .53]], 20), K.goud); leg(S.draai([[.86, .5], [.6, .53], [0, .54]], 18), 0xfff0d2); leg(S.draai([[.52, .545], [.34, .555], [.33, .54]], 18), 0xff7a3c); leg(klein, 0xff7a3c, [0, .535, 0], [.16, .02, .16]); for (let i = 0; i < 10; i++) { const h = i / 10 * TAU; leg(klein, K.goud, [Math.cos(h) * .985, .33, Math.sin(h) * .985], .05); } });
  const trommels = veel(tromG, EIL.length);
  const pitG = vorm((leg) => { const p = []; for (let i = 0; i < 16; i++) { const h = i / 16 * TAU, r = i % 2 ? .34 : .22; p.push(new THREE.Vector2(Math.cos(h) * r, Math.sin(h) * r)); } const g = new THREE.ExtrudeGeometry(new THREE.Shape(p), { depth: .05, bevelEnabled: true, bevelSize: .03, bevelThickness: .035, bevelSegments: 2, steps: 1 }).translate(0, 0, -.025); weg.push(g); leg(g, 0xffc02a); leg(klein, 0xfff0a0, [0, 0, 0], [.15, .15, .1]); });
  const pitten = veel(pitG, EIL.length * PITTEN, goud);

  /* ---------- klokbloemen rond het plein: spring er van onderen tegenaan. Alle vijf op één dag geeft een liedje en sleutels ---------- */
  const klokG = vorm((leg) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [.05, 1.3, 0], [-.12, 2.5, 0], [-.45, 3.02, 0], [-.72, 2.9, 0]].map((q) => new THREE.Vector3(...q))), 18, .055, 7); weg.push(g); leg(g, 0x5cba48, [0, 0, 0], 1, null, 0x3f8e40); for (const k of [-1, 1]) leg(klein, 0x76d450, [k * .3, .35, .05], [.34, .05, .14], [0, 0, k * .7]); });
  const kopG = vorm((leg) => { leg(S.draai([[0, .06], [.13, .05], [.22, -.05], [.27, -.25], [.34, -.42], [.47, -.52], [.44, -.53], [.3, -.42], [.2, -.2], [0, -.1]].reverse(), 18), 0xffffff, [0, 0, 0], 1, null, 0xfff2d0); leg(S.draai([[.45, -.5], [.49, -.52], [.45, -.55], [.42, -.52]], 18), 0xffd24a); leg(klein, 0xffd24a, [0, -.5, 0], .1); leg(klein, 0x5cba48, [0, .06, 0], [.15, .07, .15]); });
  const TOON = [0, 4, 7, 9, 12], KL = [62, -114, 118, -62, -88].map((gr, i) => { const h = gr / 360 * TAU, x = Math.sin(h) * 10.35, z = -Math.cos(h) * 10.35, ry = Math.atan2(z, -x) + Math.PI, y = grond.hoogte(x, z), dx = -Math.cos(ry) * .72, dz = Math.sin(ry) * .72; wereld.botsers.push({ x, z, r: .12 }); return { x, z, y, ry, kx: x + dx, kz: z + dz, a: 0, va: 0, rust: 0, k: [0xff7ab0, 0x7ac8ff, 0xffd04a, 0xb98cff, 0xff9a5a][i] }; }), stelen = veel(klokG, KL.length), koppen = veel(kopG, KL.length); KL.forEach((b) => { b.kl = new THREE.Color(b.k); });

  /* ---------- de schat: een bergje aarde dat glinstert, met een kist eronder ---------- */
  const bergG = vorm((leg) => { for (const [x, z, s] of [[0, 0, .5], [.36, .12, .3], [-.32, .2, .28], [.05, -.33, .3], [-.2, -.2, .27]]) leg(klein, 0xa86a3e, [x, 0, z], [s, s * .5, s], [0, x * 9, 0], 0x7a4428); for (const h of [0, 1]) leg(S.doos(.62, .1, .16, .03), 0xffd24a, [0, .29, 0], 1, [.12, h ? .8 : -.8, 0]); });
  const kistG = vorm((leg) => { leg(S.doos(.96, .46, .66, .07), 0xb4652e, [0, .24, 0], 1, null, 0x8a4622); for (const k of [-1, 1]) leg(S.doos(.12, .5, .7, .03), K.goud, [k * .34, .24, 0]); for (let i = 0; i < 15; i++) leg(klein, 0xffcf3a, [(i % 5 - 2) * .16, .47 + (i % 3) * .035, ((i * 7) % 5 - 2) * .1], .1); });
  const dekG = vorm((leg) => { leg(S.doos(.98, .22, .68, .1), 0xc4743a, [0, .1, .33]); for (const k of [-1, 1]) leg(S.doos(.12, .25, .71, .03), K.goud, [k * .34, .1, .33]); leg(S.doos(.2, .22, .08, .03), 0xffe27a, [0, .02, .68]); });
  const bergen = veel(bergG, EIL.length), kisten = veel(kistG, EIL.length, huid, true), deksels = veel(dekG, EIL.length, huid, true);

  /* ---------- wat vandaag al gedaan is ---------- */
  let nu = spaar.schat && spaar.schat.dag === dag ? spaar.schat : { dag, open: [], pit: [], klok: [], lied: 0 }; const leg = (d) => { nu = { ...nu, ...d }; bewaar({ schat: nu }); }; for (const q of EIL) if ((nu.open || []).includes(q.id)) q.open = q.ot = 9;
  const uitroep = (t, op) => roep(op || t, op ? 2200 : 1300), beloon = (n, t) => { const op = verdien(n); uitroep(`${t} +${n}`, op && op.split('!')[0] + '!'); };
  const juich = (wijk, sec) => { for (const p of P1) if (p.wijk === wijk) p.blij = sec; };

  let t = 0, piepStil = 0, stof = 0;
  function bewoner(p, dt, P, v) {
    const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz), dicht = d < 5 && Math.abs(P.y - p.y) < 4, grondig = p.g <= 0; p.groet -= dt; p.bang -= dt; p.blij -= dt; p.plat = Math.max(0, p.plat - dt);
    // erop landen: hij veert plat en jij springt door
    if (!P.grond && P.vy < 0 && d < .62 && P.y > p.y + .1 && P.y < p.y + .75 * p.s + .15) { P.vy = 10.5; P.slag = 2; P.lucht = 0; p.plat = .5; p.vq = -9; p.blij = 1.2; p.groet = 5; geluid.boing(); geluid.piep(p.i, 1); wereld.vonk(12, p.x, p.y + .7, p.z, { kleur: p.k, kracht: 1.4, spreid: 3, op: 3, zw: 7, maat: .08 }); }
    if (dicht) {
      if (v > 5 && d < 1.7 && grondig && p.bang <= 0) { const a = Math.atan2(-dx, -dz) + (p.i % 2 ? .7 : -.7); p.vx = Math.sin(a) * 3.4; p.vz = Math.cos(a) * 3.4; p.vy = 5; p.g = .01; p.bang = 1.6; p.vq = 5; if (piepStil <= 0) { geluid.piep(p.i, 2); piepStil = .25; } }
      else if (p.groet <= 0) { p.groet = 9 + toeval(p.i) * 5; p.hop = 2; if (piepStil <= 0) { geluid.piep(p.i); piepStil = .5; } wereld.vonk(5, p.x, p.y + .9 * p.s, p.z, { kleur: 0xff7aa8, kracht: 1.5, spreid: .9, op: 1.6, zw: 1, maat: .07, duur: .9 }); }
    }
    if (p.blij > 0 && grondig) p.hop = Math.max(p.hop, 1);
    // kijken: naar jou, en wie bij een schat woont, kijkt af en toe die kant op
    let kijk = p.yaw; const q = p.wijk !== 'plein' && p.i % 3 === 0 && EIL.find((e) => e.id === p.wijk), wijs = q && !q.open && dicht && d > 1.6 && Math.sin(t * .9 + p.i) > .1; if (wijs) kijk = Math.atan2(q.sx - p.x, q.sz - p.z); else if (dicht) kijk = Math.atan2(dx, dz);
    if (!dicht || wijs) { if ((p.wacht -= dt) <= 0) { p.wacht = kans(1.5, 5); if (wijs) p.hop = 1; else { const h = kans(0, TAU), a = kans(.3, 1.7), x = p.hx + Math.cos(h) * a, z = p.hz + Math.sin(h) * a, y = grond.hoogte(x, z); if (Math.abs(y - p.y) < .35 && !wereld.botsers.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + .4)) { p.doel = [x, z]; } } } } else p.doel = null;
    if (p.doel && grondig) { const ax = p.doel[0] - p.x, az = p.doel[1] - p.z, a = Math.hypot(ax, az); kijk = Math.atan2(ax, az); if (a < .15) p.doel = null; else { const s = Math.min(1.5, a * 3); p.vx = ax / a * s; p.vz = az / a * s; p.vy = 2.3; p.g = .01; p.vq = 2.5; } }
    else if (p.hop > 0 && grondig) { p.hop--; p.vx = p.vz = 0; p.vy = p.blij > 0 ? 4.4 : 3.4; p.g = .01; p.vq = 3.5; }
    p.yaw += hoekjes(kijk - p.yaw) * (1 - Math.exp(-dt * 9));
    if (p.g > 0) { p.vy -= 17 * dt; const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt, y = grond.hoogte(nx, nz); if (Math.abs(y - p.y) < .5) { p.x = nx; p.z = nz; p.g += y < p.y ? p.y - y : 0; p.y = y; } else p.vx = p.vz = 0; p.g += p.vy * dt; if (p.g <= 0) { p.g = 0; p.vx = p.vz = 0; p.vq -= 3.2; } }
    // veren: een massa aan een veertje, in vaste stapjes zodat een haperend beeld hem niet laat ontploffen
    for (let k = 0; k < 2; k++) { p.vq += (-p.q * 210 - p.vq * 9) * dt / 2; p.q = klem(p.q + p.vq * dt / 2, -.6, .45); } if ((p.kn -= dt) < -.12) p.kn = kans(1.4, 4.5);
    if (!inBeeld(p.x, p.y, p.z)) return;
    const adem = .018 * Math.sin(t * 2.6 + p.i * 1.7), sy = p.s * (1 + p.q + adem), sx = p.s * (1 - p.q * .5 - adem * .6), y = p.y + p.g, wieg = p.blij > 0 ? .16 * Math.sin(t * 11 + p.i) : .04 * Math.sin(t * 1.7 + p.i); zet(lijven[p.soort], p.kl, p.x, y, p.z, p.yaw, sx, sy, sx, 0, wieg);
    // de ogen zitten op het lijf en schuiven een beetje mee met waar hij naar kijkt
    M.copy(o3.matrix); const blik = klem(hoekjes(kijk - p.yaw) * .1, -.05, .05), open = p.kn < 0 || p.plat > .15 ? .12 : p.bang > 0 ? 1.25 : 1; o3.position.set(blik, .45, .262); o3.rotation.set(-.24, 0, 0); o3.scale.set(1, open, 1); o3.updateMatrix(); ogen.setMatrixAt(ogen.count++, o3.matrix.premultiply(M));
  }

  return {
    get stand() { return { ...nu, eilanden: EIL.map((q) => ({ id: q.id, trom: [q.tx, q.tz], schat: [q.sx, q.sz], open: !!q.open, pit: q.nPit })), klok: KL.map((b) => [b.kx, b.kz]), plukkies: P1.map((p) => [p.x, p.y, p.z, p.g]) }; },
    // P = de speler (plek en snelheid, wordt hier aangepast als hij op iets veert), speelt = loop je zelf rond
    stap(dt, P, speelt, cam) {
      if (!groep.visible) return; for (const m of ALLE) m.count = 0; cam.getWorldPosition(oogV); cam.getWorldDirection(kijkV); t += dt; piepStil -= dt; const v = Math.hypot(P.vx, P.vz);
      if (!speelt) P = { x: P.x, y: P.y, z: P.z, vx: 0, vy: 0, vz: 0, grond: true };
      for (const p of P1) bewoner(p, dt, P, speelt ? v : 0);
      EIL.forEach((q, i) => {
        // trommel
        const d = Math.hypot(P.x - q.tx, P.z - q.tz), top = q.y + TROMMEL.h; if (speelt && d < TROMMEL.r + .35) { if (!P.grond && P.vy <= 0 && P.y < top + .15 && P.y > top - .6 && d < TROMMEL.r + .15) { P.y = top; P.vy = TROMMEL.kracht; P.slag = 2; P.lucht = 0; P.coyote = 0; P.veer = .3; q.vk = -7; geluid.boing(1); geluid.trom(1); wereld.vonk(18, q.tx, top + .1, q.tz, { kleur: 0xffd98a, kracht: 1.6, spreid: 4, op: 2.5, zw: 6, maat: .09 }); for (const p of P1) if (p.wijk === q.id) p.hop = 1; } else if (P.grond || P.y < top - .55) { const a = Math.max(d, .01), m = TROMMEL.r + .35; P.x = q.tx + (P.x - q.tx) / a * m; P.z = q.tz + (P.z - q.tz) / a * m; } }
        for (let k = 0; k < 2; k++) { q.vk += (-q.klap * 260 - q.vk * 8) * dt / 2; q.klap = klem(q.klap + q.vk * dt / 2, -.5, .4); } const zie = inBeeld(q.tx, q.y + 2, q.tz, 60); if (zie) zet(trommels, null, q.tx, q.y - .02, q.tz, .4, 1 - q.klap * .25, 1 + q.klap, 1 - q.klap * .25);
        // zonnepitten: ze komen na een tijdje terug, maar geven één keer per dag sleutels
        if (q.nPit === PITTEN || (q.nPit && P.grond)) { if ((q.uit += dt) > (q.nPit === PITTEN ? 6 : 2)) { q.pit.fill(0); q.nPit = 0; q.uit = 0; } } else q.uit = 0;
        for (let k = 0; k < PITTEN; k++) { const h = t * .7 + k * 1.1, x = q.tx + Math.cos(h) * .34, z = q.tz + Math.sin(h) * .34, y = q.y + 2.05 + k * .8 + .06 * Math.sin(t * 3 + k); if (!q.pit[k] && speelt && !P.grond && d < 1.35 && Math.abs(P.y + .95 - y) < .75) { q.pit[k] = 1; q.nPit++; geluid.sleutel(q.nPit * 2 - 2); wereld.vonk(9, x, y, z, { kleur: 0xffd24a, kracht: 3, spreid: 2.4, op: 2, maat: .06 }); if (q.nPit === PITTEN) { juich(q.id, 2.5); if (!(nu.pit || []).includes(q.id)) { leg({ pit: [...(nu.pit || []), q.id] }); beloon(5, 'Alle pitten!'); } else geluid.turbo(); } } if (zie && !q.pit[k]) zet(pitten, null, x, y, z, t * 2 + k); }
        // schat
        const ds = Math.hypot(P.x - q.sx, P.z - q.sz), bijS = Math.abs(P.y - q.y) < 1.6; if (!q.open && speelt && bijS) { if (ds < 9 && (stof -= dt) <= 0) { stof = ds < 4 ? .16 : .34; wereld.vonk(1, q.sx + kans(-.4, .4), q.y + .4, q.sz + kans(-.4, .4), { kleur: 0xffe07a, kracht: 2.6, spreid: .35, op: 1.5, zw: .5, maat: .07, duur: 1.1 }); }
          if (ds < 1.25 && P.grond) { q.open = 1; q.ot = 0; const open = [...(nu.open || []), q.id]; leg({ open }); geluid.plof(false); geluid.record(); juich(q.id, 5); wereld.vonk(22, q.sx, q.y + .3, q.sz, { kleur: 0xb07a4a, spreid: 4, op: 4, zw: 11, maat: .13 }); beloon(SCHAT, open.length === EIL.length ? 'Alle schatten!' : `Schat ${open.length} van ${EIL.length}!`); if (open.length === EIL.length) feest(8); } }
        if (q.open && q.ot < 4) { const was = q.ot; q.ot += dt; if (was < .5 && q.ot >= .5) wereld.vonk(34, q.sx, q.y + .8, q.sz, { kleur: 0xffc040, kracht: 3, spreid: 2.6, op: 7, maat: .09, duur: 1 }); }
        if (inBeeld(q.sx, q.y, q.sz)) { const ry = Math.atan2(q.e.x - q.sx, q.e.z - q.sz), f = q.open ? klem(q.ot / .45) : 0, s = q.open ? (f < 1 ? 1.12 * Math.sin(f * 1.9) : 1.06 - .06 * klem((q.ot - .45) / .2)) : 0, op = klem((q.ot - .35) / .35), hop = q.open ? Math.max(0, Math.sin(klem(q.ot / .6) * Math.PI)) * .7 : 0, c = Math.cos(ry), z0 = -.33 * s; if (!q.open) zet(bergen, null, q.sx, q.y + .02, q.sz, ry, 1 + .03 * Math.sin(t * 4), 1 + .07 * Math.sin(t * 5 + i)); else zet(kisten, null, q.sx, q.y + hop, q.sz, ry, s); if (q.open) zet(deksels, null, q.sx + Math.sin(ry) * z0, q.y + hop + .47 * s, q.sz + c * z0, ry, s, s, s, -1.75 * op * (1 + .18 * Math.sin(klem(q.ot - .7, 0, 1.4) * 14) * (1 - klem((q.ot - .7) / 1.4)))); }
      });
      // klokbloemen
      KL.forEach((b, i) => { b.rust -= dt; const d = Math.hypot(P.x - b.kx, P.z - b.kz); if (speelt && !P.grond && b.rust <= 0 && d < .85 && P.y + 1.85 > b.y + 2.3 && P.y < b.y + 2.6) { b.rust = .5; b.va = 7; if (P.vy > 0) P.vy *= .35; const eerder = nu.klok || []; geluid.bel(TOON[i]); wereld.vonk(16, b.kx, b.y + 2.4, b.kz, { kleur: b.k, kracht: 1.6, spreid: 2.6, op: 2.6, zw: 5, maat: .1, duur: .9 }); if (!eerder.includes(i)) { leg({ klok: [...eerder, i] }); if (nu.klok.length === KL.length) { TOON.concat(12, 16).forEach((n, k) => geluid.bel(n, .3 + k * .16)); KL.forEach((q) => { q.va = 6; }); juich('plein', 5); feest(5); beloon(5, 'Alle klokken!'); } else roep(`Klok ${nu.klok.length} van ${KL.length}`, 1000); } }
        b.va += (-b.a * 90 - b.va * 2.6) * dt; b.a = klem(b.a + b.va * dt, -.9, .9); const aan = (nu.klok || []).includes(i); if (!inBeeld(b.kx, b.y + 2, b.kz)) return; zet(stelen, null, b.x, b.y - .05, b.z, b.ry); zet(koppen, kl.copy(b.kl).multiplyScalar(aan ? 1.35 : .95), b.kx, b.y + 2.92, b.kz, b.ry, 1, 1, 1, 0, b.a + .05 * Math.sin(t * 1.4 + i)); });
      for (const m of ALLE) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } for (const m of [koppen, ...lijven]) m.instanceColor.needsUpdate = true;
    },
    // tijdens een spel staan ze stil en ver weg: dan tekent de telefoon ze niet
    rust() { for (const m of ALLE) { m.count = 0; m.visible = false; } },
    opruimen() { scene.remove(groep); weg.forEach((x) => x.dispose()); }
  };
}

// Stip Sprint: een renspel met drie banen. app.js roept alleen start() aan, de rest regelt dit bestand zelf.
// Veeg opzij = andere baan, omhoog = springen, omlaag = duiken. Sleutels spaar je voor de winkel.
// start() geeft { stap, teken, veeg, tik, staat, sluit } terug, zodat het spel ook zonder beeldlus te testen is.
const V = new URL(import.meta.url).search;
const { THREE, EMOTIES, maakStip, maakPodium } = await import(new URL('./stip3d.js' + V, import.meta.url));

const SLEUTEL = 'stip:spel', TAU = Math.PI * 2;
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const lees = () => { try { return JSON.parse(localStorage.getItem(SLEUTEL)) || {}; } catch (e) { return {}; } };
const bewaar = (d) => { try { localStorage.setItem(SLEUTEL, JSON.stringify(Object.assign(lees(), d))); } catch (e) { /* privémodus: niet bewaren */ } };

const SCHAAL = .62, BAAN = 1.95, SPRONG = 11.6, ZWAAR = 36, DUIK = .62, ZICHT = 78;   // maten in meters, Stip is ongeveer 1,7 hoog
const snelheid = (af) => 10.5 + 10.5 * (1 - Math.exp(-af / 1700));

/* ---------- winkel ---------- */
const PRIJS = [40, 100, 220, 450, 800];
const DUUR = (niveau) => 5 + 1.4 * niveau;
export const UPGRADES = {
  koffie: { naam: 'Koffie', wat: (n) => `Turbo duurt ${DUUR(n).toFixed(1).replace('.', ',')} seconden` },
  magneet: { naam: 'Magneet', wat: (n) => `Trekt ${DUUR(n).toFixed(1).replace('.', ',')} seconden sleutels aan` },
  dubbel: { naam: 'Ster', wat: (n) => `Dubbele punten, ${DUUR(n).toFixed(1).replace('.', ',')} seconden` },
  helm: { naam: 'Bouwhelm', wat: (n) => `Vangt ${1 + Math.floor(n / 2)} ${n < 2 ? 'botsing' : 'botsingen'} op` + (n % 2 ? ', half op weg naar meer' : '') },
  geluk: { naam: 'Geluk', wat: (n) => n ? `${n * 12}% vaker iets speciaals` : 'Vaker iets speciaals op straat' }
};
const KLEDING = { hoofdband: ['Hoofdband', 0], zonnebril: ['Zonnebril', 120], laarzen: ['Regenlaarzen', 180], elfmuts: ['Elfenmuts', 260], slaapmuts: ['Slaapmuts', 400] };

/* ---------- houdingen voor het spel ---------- */
const nu = new Date(), WINTER = nu.getMonth() === 11 || nu.getMonth() < 2;
const ren = EMOTIES.hardlopen.houding, sin = (t, n = 1) => Math.sin(TAU * t * n);
const SPEL = {
  spelren: { naam: 'Rent', duur: .56, extra: ['stof'], houding: (t) => ({ ...ren(t), om: 0 }) },
  spelsprong: { naam: 'Springt', duur: 1, houding: (t) => ({ om: 0, y: .1, rek: .08, rx: -.06, wy: .1, volgt: 0, lidO: .4, krul: -.25, mond: { juich: 1 },
    Lx: 1.12, Ly: 1.5, Lz: .35, Lp: -.1, Lr: -.3 + .1 * sin(t, 3), Lg: .1, Rx: 1.12, Ry: 1.5, Rz: .35, Rp: -.1, Rr: -.3 - .1 * sin(t, 3), Rg: .1, zl: .3, yl: .28, pl: .5, zr: -.25, yr: .14, pr: -.5 }) },
  spelduik: { naam: 'Duikt', duur: .3, extra: ['stof'], houding: (t) => ({ om: 0, y: -.04, rek: -.46 + .02 * sin(t), rx: .12, rz: .05 * sin(t), wy: -.05, volgt: 0, lidB: .3, krul: .5, lok: .45, mond: { oh: 1 },
    Lx: 1.35, Ly: .36, Lz: -.25, Lp: 2.2, Lr: -.5, Lg: .3, Rx: 1.35, Ry: .36, Rz: -.25, Rp: 2.2, Rr: -.5, Rg: .3, zl: .4, yl: .05, pl: .35, zr: .4, yr: .05, pr: .35 }) },
  spelbots: { ...EMOTIES.oeps, extra: ['druppel'] }, spelrecord: { ...EMOTIES.gelukt, extra: ['confetti'] }, spelwacht: { ...EMOTIES.hallo }
};
for (const n in SPEL) EMOTIES[n] = { ...SPEL[n], soort: 'gevoel', attr: [] };
function kleed(stuk, helm) {
  const voet = stuk === 'laarzen' ? 'laarzen' : 'schoenen', hoofd = helm ? ['bouwhelm'] : stuk === 'laarzen' ? ['hoofdband'] : [stuk];
  for (const n in SPEL) EMOTIES[n].attr = [voet, ...hoofd, ...(SPEL[n].extra || [])];
}

/* ---------- geluid: korte piepjes, volgt de stille stand van de iPhone ---------- */
function maakGeluid() {
  let ctx = null, stil = !!lees().stil;
  const toon = (f0, f1, duur, soort = 'sine', hard = .12, na = 0) => {
    if (stil || !ctx) return;
    const t = ctx.currentTime + na, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = soort; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + duur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(hard, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + duur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + duur + .02);
  };
  return {
    wek() { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch (e) { ctx = null; } },
    get stil() { return stil; }, wissel() { stil = !stil; bewaar({ stil }); return stil; },
    sprong: () => toon(300, 620, .14, 'triangle'), sleutel: (n) => { const f = 880 * Math.pow(2, Math.min(n, 7) / 12); toon(f, f, .07, 'sine', .1); toon(f * 1.5, f * 1.5, .12, 'sine', .1, .06); },
    turbo: () => [392, 523, 659, 784].forEach((f, i) => toon(f, f, .12, 'triangle', .12, i * .07)), weg: () => toon(200, 90, .12, 'square', .05),
    bots: () => { toon(240, 60, .35, 'sawtooth', .1); }, record: () => [523, 659, 784, 1047].forEach((f, i) => toon(f, f, .18, 'triangle', .13, .25 + i * .12)),
    duik: () => toon(420, 170, .16, 'triangle', .1), stap: () => toon(240, 330, .06, 'sine', .05), au: () => toon(160, 80, .18, 'square', .07), koop: () => [659, 988].forEach((f, i) => toon(f, f, .14, 'triangle', .13, i * .09)),
    // eigen deuntje: een loopje van 32 tellen, per tel aangeroepen
    maat(n) { const b = [0, 0, 7, 0, 5, 5, 9, 5, 0, 0, 7, 0, 7, 7, 10, 7], m = [12, -1, 16, 19, -1, 16, 21, -1, 19, -1, 16, 12, 14, -1, 11, -1, 12, -1, 16, 19, -1, 24, 21, -1, 19, 21, 19, 16, 14, 11, 12, -1], hz = (k) => 131 * Math.pow(2, k / 12);
      if (n % 2 === 0) { const f = hz(b[(n >> 1) % 16]); toon(f, f * .98, .2, 'triangle', .07); } const k = m[n % 32]; if (k >= 0) toon(hz(k + 12), hz(k + 12), .1, 'sine', .028); },
    dicht() { if (ctx) ctx.close().catch(() => {}); ctx = null; }
  };
}

/* ---------- de wereld: Stip rent van de camera af, dus afstand d = min z ---------- */
function maakWereld(scene) {
  const mat = (color, meer = {}) => new THREE.MeshLambertMaterial({ color, ...meer }), wit = () => mat(0xffffff);
  const M = { wit: wit(), karton: mat(0xc9935a), tape: mat(0xe9d3a4), rood: mat(0xe5383b), oranje: mat(0xff7a1f), staal: mat(0xaab4bd), blauw: mat(0x2f6fd6), hout: mat(0xc08a4e), geel: mat(0xffc93c, { emissive: 0x8a5e00 }), koffie: mat(0x4a2a17), donker: mat(0x2b2f3a), groen: mat(0x2c8f63), ruit: mat(0x9fd0ea), lamp: new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), glim: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .25, depthWrite: false }) };
  const G = { bol: new THREE.SphereGeometry(1, 18, 12), doos: new THREE.BoxGeometry(1, 1, 1), rol: new THREE.CylinderGeometry(1, 1, 1, 20), kegel: new THREE.ConeGeometry(1, 1, 20), ring: new THREE.TorusGeometry(1, .3, 8, 20), boog: new THREE.TorusGeometry(1, .34, 10, 20, Math.PI), kap: new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2) };
  { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(0, 1); s.lineTo(.5, 0); s.closePath(); G.dak = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); G.dak.translate(0, 0, -.5); }
  { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const h = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(h) * r, Math.sin(h) * r); } s.closePath(); G.ster = new THREE.ExtrudeGeometry(s, { depth: .3, bevelSize: .06, bevelThickness: .06, bevelSegments: 2 }); G.ster.translate(0, 0, -.15); }
  const zet = (geo, m, ouder, p, s, r) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...[].concat(s, s, s).slice(0, 3)); if (r) o.rotation.set(...r); ouder.add(o); return o; };

  const gras = mat(WINTER ? 0xe8f0f7 : 0x7cc466), weg = mat(WINTER ? 0x7d8593 : 0x747b88), stoep = mat(WINTER ? 0xd5dbe6 : 0xd9c6a5), streep = mat(0xf4f1e6);
  const vlak = (m, x, b, y) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(b, 220), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, -90); scene.add(o); };
  vlak(gras, 0, 160, -.03); vlak(stoep, 0, 9.4, -.015); vlak(weg, 0, BAAN * 3 + .3, 0); for (const k of [-1, 1]) vlak(streep, k * (BAAN * 1.5 + .1), .1, .01);

  // decor schuift mee en komt vooraan weer terug. Elk onderdeel is één InstancedMesh, dus weinig tekenwerk.
  const decor = [], ACHTER = 14;
  function rij(geo, m, lengte, stuks, traag = 1) {     // stuks: [{ x, y, d, s:[..], r, kleur }]
    const mesh = new THREE.InstancedMesh(geo, m, stuks.length), o = new THREE.Object3D(), k = new THREE.Color();
    stuks.forEach((p, i) => { o.position.set(p.x, p.y, 0); o.scale.set(...p.s); o.rotation.set(0, p.r || 0, 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (p.kleur !== undefined) mesh.setColorAt(i, k.set(p.kleur)); });
    mesh.frustumCulled = false; scene.add(mesh); decor.push({ mesh, lengte, stuks, traag });
  }
  const toeval = (i) => { const x = Math.sin(i * 127.1 + 11.3) * 43758.5; return x - Math.floor(x); };
  const HUIS = [0xf2c9a1, 0xe58f7b, 0xf6e3b4, 0xa9cfe0, 0xd98c5f, 0xc4dbb0, 0xf3b6a5], n = 20, br = 5, L = n * br;
  const huizen = [], daken = [], ramen = [], deuren = [], schoor = [], steiger = [], plank = [];
  for (const k of [-1, 1]) for (let i = 0; i < n; i++) {
    const q = i + (k > 0 ? 40 : 0), h = 3.2 + toeval(q) * 1.7, d = i * br, x = k * 8.6, voor = x - k * 2.02;
    if (toeval(q + 5) < .12) continue;                  // af en toe een open plek
    const bouw = toeval(q + 77) < .22;                  // en af en toe een huis in aanbouw, met steiger
    huizen.push({ x, y: h / 2, d, s: [4, h, 4.5], kleur: bouw ? 0xc9806a : HUIS[(i * 3 + (k > 0 ? 2 : 0)) % 7] });
    if (bouw) { for (const a of [-2, 0, 2]) steiger.push({ x: voor - k * .7, y: 2.4, d: d + a, s: [.05, 4.8, .05] }); for (const y of [1.6, 3.2]) plank.push({ x: voor - k * .4, y, d, s: [.8, .08, 4.6] }); }
    else { daken.push({ x, y: h, d, s: [4.8, 2, 4.4], r: Math.PI / 2, kleur: WINTER ? 0xf7fbff : [0xa8483a, 0x5b6270, 0x8d4f35][q % 3] }); schoor.push({ x: x + k * .6, y: h + 1.4, d: d - 1.1, s: [.5, 1.3, .5] }); }
    for (const a of [-1.1, 1.1]) for (const y of [1.15, 2.6]) if (!(a > 0 && y < 2) && y < h - .4) ramen.push({ x: voor, y, d: d + a, s: [.06, .85, 1] });
    deuren.push({ x: voor, y: .8, d: d + 1.1, s: [.08, 1.6, .85], kleur: [0x2f6fd6, 0xd81f26, 0x1f8f55, 0x33363d][q % 4] });
  }
  const ruit = mat(0xffffff, { emissive: 0xffc861, emissiveIntensity: 0 });
  rij(G.doos, wit(), L, huizen); rij(G.dak, wit(), L, daken); rij(G.doos, ruit, L, ramen); rij(G.doos, wit(), L, deuren); rij(G.doos, mat(0x8d5a48), L, schoor); rij(G.rol, M.staal, L, steiger); rij(G.doos, M.hout, L, plank);
  const stam = [], kruin = [], paal = [], lampje = [], arm = [], strepen = [], Lb = 96;
  for (const k of [-1, 1]) {
    for (let i = 0; i < 8; i++) { const q = i + (k > 0 ? 20 : 0), d = i * 12 + toeval(q) * 4, s = .75 + toeval(q + 9) * .35, x = k * 5.2; stam.push({ x, y: .7 * s, d, s: [.12, 1.4 * s, .12] }); kruin.push({ x, y: 2 * s, d, s: [.8 * s, 1.1 * s, .8 * s], kleur: WINTER ? 0xdfeaf2 : [0x4fa64a, 0x3f9550, 0x6db84c][q % 3] }); }
    for (let i = 0; i < 4; i++) { const d = i * 24 + 8 + (k > 0 ? 12 : 0); paal.push({ x: k * 3.9, y: 2, d, s: [.06, 4, .06] }); arm.push({ x: k * 3.6, y: 4, d, s: [.7, .07, .07] }); lampje.push({ x: k * 3.3, y: 3.92, d, s: [.2, .1, .16] }); }
    for (let i = 0; i < 24; i++) strepen.push({ x: k * BAAN / 2, y: .008, d: i * 4, s: [.09, .01, 1.7] });
  }
  const licht = mat(0xffffff, { emissive: 0xffd27a, emissiveIntensity: .15 });
  rij(G.rol, mat(0x7a5236), Lb, stam); rij(G.bol, wit(), Lb, kruin); rij(G.rol, M.donker, Lb, paal); rij(G.doos, M.donker, Lb, arm); rij(G.bol, licht, Lb, lampje); rij(G.doos, streep, Lb, strepen);
  const wolken = []; for (let i = 0; i < 30; i++) { const g = Math.floor(i / 3), k = g % 2 ? 1 : -1; wolken.push({ x: k * (4 + toeval(g) * 22) + (i % 3) * 2.6, y: 19 + toeval(g + 4) * 12 + (i % 3 === 1 ? .8 : 0), d: g * 12, s: i % 3 === 1 ? [3, 1.8, 1.5] : [2.2, 1.2, 1.3] }); }
  const wolk = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, fog: false }); rij(G.bol, wolk, 120, wolken, .12);
  const zonM = new THREE.MeshBasicMaterial({ color: 0xffe08a, fog: false }); zet(G.bol, zonM, scene, [9, 30, -110], 5);

  const vlok = () => { const c = document.createElement('canvas'); c.width = c.height = 32; const k = c.getContext('2d'); k.fillStyle = '#fff'; k.beginPath(); k.arc(16, 16, 14, 0, TAU); k.fill(); return new THREE.CanvasTexture(c); };
  let sneeuw = null; const N = 160;
  if (WINTER) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); sneeuw = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, map: vlok(), size: .15, transparent: true, opacity: .9, depthWrite: false })); sneeuw.frustumCulled = false; scene.add(sneeuw); }

  // dag, avond, nacht, ochtend: de lucht verandert terwijl je loopt
  const LUCHT = [[0x9ad6f7, 0xffffff, 1.5, 0, 0xffe08a], [0xffb98a, 0xffd9b8, 1.15, .7, 0xff8a4c], [0x27315f, 0x8fa4e8, .85, 1.5, 0xf4f1dc], [0xf6b9c0, 0xffe3dc, 1.15, .5, 0xffc9a0]].map(([l, h, k, r, z]) => ({ l: new THREE.Color(l), h: new THREE.Color(h), k, r, z: new THREE.Color(z) }));
  const uur = nu.getHours(), begin = uur < 6 || uur >= 21 ? 2 : uur < 9 ? 3 : uur >= 17 ? 1 : 0;
  const hemel = new THREE.HemisphereLight(0xffffff, 0xb8a58e, 1.5); scene.add(hemel); scene.background = new THREE.Color(); scene.fog = new THREE.Fog(0xffffff, 34, ZICHT - 2);
  function lucht(af) {
    const f = begin + af / 700, a = LUCHT[Math.floor(f) % 4], b = LUCHT[(Math.floor(f) + 1) % 4], k = klem((f % 1 - .6) / .4), r = lerp(a.r, b.r, k);
    scene.background.lerpColors(a.l, b.l, k); scene.fog.color.copy(scene.background); hemel.color.lerpColors(a.h, b.h, k); hemel.intensity = lerp(a.k, b.k, k);
    ruit.emissiveIntensity = r * .75; ruit.color.set(0xcfe6f2).multiplyScalar(1 - r * .4); licht.emissiveIntensity = .15 + r; zonM.color.lerpColors(a.z, b.z, k); wolk.opacity = .85 - r * .4;
  }
  function schuif(af, tijd) {
    for (const p of decor) { const m = p.mesh.instanceMatrix, o = af * p.traag; for (let i = 0; i < p.stuks.length; i++) m.array[i * 16 + 14] = ACHTER - (((p.stuks[i].d - o + ACHTER) % p.lengte) + p.lengte) % p.lengte; m.needsUpdate = true; }
    if (sneeuw) { const p = sneeuw.geometry.attributes.position; for (let i = 0; i < N; i++) p.setXYZ(i, toeval(i) * 18 - 9, 9 - ((tijd * (1.1 + toeval(i + 50)) + toeval(i + 100) * 9) % 9), 6 - (((toeval(i + 150) * 26 - af * .8) % 26) + 26) % 26); p.needsUpdate = true; }
    lucht(af);
  }

  // Dingen op straat. l = lengte. wijze: 'spring' (eroverheen), 'duik' (eronderdoor), 'wijk' (andere baan) of 'pak'
  const bel = (g, kl) => { const b = zet(G.bol, new THREE.MeshBasicMaterial({ color: kl, transparent: true, opacity: .28, depthWrite: false }), g, [0, 0, 0], .72); return b; };
  const zweef = (g, s) => { g.userData.leef = (t) => { s.rotation.y = t * 2.2; s.position.y = .07 * Math.sin(t * 5); }; };
  const SOORT = {
    dozen: { wijze: 'spring', l: .9, tot: .8, maak: (g) => { for (const [x, h, r] of [[-.42, .85, .08], [.45, .7, -.12]]) { zet(G.doos, M.karton, g, [x, h / 2, 0], [.82, h, .8], [0, r, 0]); zet(G.doos, M.tape, g, [x, h / 2 + .005, 0], [.16, h, .815], [0, r, 0]); } } },
    kegels: { wijze: 'spring', l: .6, tot: .75, maak: (g) => { for (const x of [-.55, 0, .55]) { zet(G.kegel, M.oranje, g, [x, .48, 0], [.24, .94, .24]); zet(G.rol, M.wit, g, [x, .45, 0], [.155, .14, .155]); zet(G.doos, M.oranje, g, [x, .04, 0], [.52, .08, .52]); } } },
    hek: { wijze: 'spring', l: .3, tot: .85, maak: (g) => { for (const x of [-.75, .75]) { zet(G.doos, M.wit, g, [x, .5, 0], [.12, 1, .12]); zet(G.doos, M.staal, g, [x, .04, 0], [.14, .08, .6]); } for (let i = 0; i < 5; i++) zet(G.doos, i % 2 ? M.wit : M.rood, g, [-.7 + i * .35, .72, .02], [.35, .32, .1]); } },
    balk: { wijze: 'duik', l: .4, maak: (g) => { for (const x of [-.88, .88]) zet(G.rol, M.staal, g, [x, 1.35, 0], [.06, 2.7, .06]); zet(G.doos, M.hout, g, [0, 2.62, 0], [1.9, .1, .7]); for (let i = 0; i < 6; i++) zet(G.doos, i % 2 ? M.donker : M.geel, g, [-.79 + i * .316, 1.62, .02], [.317, .55, .14]); zet(G.doos, M.staal, g, [0, 2.2, 0], [1.8, .06, .06]); } },
    was: { wijze: 'duik', l: .4, maak: (g) => { for (const x of [-.9, .9]) zet(G.rol, M.hout, g, [x, 1.25, 0], [.06, 2.5, .06]); zet(G.doos, M.wit, g, [0, 2.4, 0], [1.8, .03, .03]); for (const [x, m] of [[-.52, M.rood], [0, M.wit], [.52, M.blauw]]) { zet(G.doos, m, g, [x, 1.95, 0], [.4, .9, .05]); zet(G.doos, m, g, [x, 2.2, 0], [.5, .24, .05]); } } },
    bus: { wijze: 'wijk', l: 5.4, maak: (g) => { zet(G.doos, M.rood, g, [0, 1.55, -.55], [1.66, 2.3, 4.2]); zet(G.doos, M.wit, g, [0, 1.75, -.55], [1.68, .4, 4.21]); zet(G.doos, M.wit, g, [0, 1.02, 2.05], [1.6, 1.3, 1.1]); zet(G.doos, M.ruit, g, [0, 1.3, 2.6], [1.4, .55, .06]); zet(G.doos, M.donker, g, [0, .45, 2.62], [1.6, .22, .08]); for (const x of [-.55, .55]) zet(G.bol, M.lamp, g, [x, .72, 2.6], [.15, .15, .08]); for (const x of [-.78, .78]) for (const z of [-1.8, 1.7]) zet(G.rol, M.donker, g, [x, .38, z], [.38, .22, .38], [0, 0, Math.PI / 2]); } },
    container: { wijze: 'wijk', l: 3.4, maak: (g) => { zet(G.doos, M.groen, g, [0, .95, 0], [1.7, 1.7, 3.4]); for (const y of [.25, 1.78]) zet(G.doos, M.donker, g, [0, y, 0], [1.76, .12, 3.46]); for (let i = 0; i < 4; i++) zet(G.doos, M.donker, g, [-.6 + i * .4, 1, 1.71], [.06, 1.4, .05]); for (const [x, z, s] of [[-.4, .8, .45], [.3, .2, .55], [-.1, -.9, .5], [.4, 1.1, .35]]) zet(G.doos, z > .5 ? M.karton : M.hout, g, [x, 1.95, z], s, [.3, x * 3, .2]); } },
    stenen: { wijze: 'wijk', l: 1.3, maak: (g) => { zet(G.doos, M.hout, g, [0, .1, 0], [1.6, .16, 1.25]); for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) zet(G.doos, (x + y) % 2 ? M.rood : M.oranje, g, [-.5 + x * .5, .38 + y * .4, 0], [.48, .38, 1.15]); } },
    sleutel: { wijze: 'pak', maak: (g) => { const s = new THREE.Group(); g.add(s); zet(G.ring, M.geel, s, [0, .2, 0], [.17, .17, .2]); zet(G.doos, M.geel, s, [0, -.14, 0], [.09, .42, .09]); zet(G.doos, M.geel, s, [.1, -.31, 0], [.16, .08, .09]); zet(G.doos, M.geel, s, [.08, -.17, 0], [.12, .08, .09]); g.userData.leef = (t) => { s.rotation.y = t * 3.2; }; } },
    koffie: { wijze: 'pak', maak: (g) => { const s = new THREE.Group(); g.add(s); bel(g, 0xffb46a); zet(G.rol, M.wit, s, [0, 0, 0], [.27, .46, .27]); zet(G.rol, M.koffie, s, [0, .225, 0], [.22, .03, .22]); zet(G.ring, M.wit, s, [.3, 0, 0], [.13, .13, .16]); zet(G.rol, M.rood, s, [0, -.02, 0], [.275, .12, .275]); zweef(g, s); } },
    magneet: { wijze: 'pak', maak: (g) => { const s = new THREE.Group(); g.add(s); bel(g, 0xff7b80); zet(G.boog, M.rood, s, [0, .06, 0], [.27, .27, .3]); for (const x of [-.27, .27]) { zet(G.rol, M.rood, s, [x, -.03, 0], [.092, .2, .092]); zet(G.rol, M.staal, s, [x, -.2, 0], [.094, .16, .094]); } zweef(g, s); } },
    helm: { wijze: 'pak', maak: (g) => { const s = new THREE.Group(); g.add(s); bel(g, 0xffe27a); zet(G.kap, M.geel, s, [0, -.08, 0], [.38, .34, .4]); zet(G.rol, M.geel, s, [0, -.08, .06], [.44, .05, .5]); zet(G.doos, M.wit, s, [0, .1, 0], [.09, .36, .6]); zweef(g, s); } },
    dubbel: { wijze: 'pak', maak: (g) => { const s = new THREE.Group(); g.add(s); bel(g, 0xb9a4ff); zet(G.ster, M.geel, s, [0, 0, 0], .36); zweef(g, s); } }
  };
  const vrij = {};
  function haal(soort) { const l = vrij[soort] = vrij[soort] || []; let g = l.pop(); if (!g) { g = new THREE.Group(); SOORT[soort].maak(g); scene.add(g); } g.visible = true; g.rotation.set(0, 0, 0); return g; }
  function terug(d) { d.g.visible = false; vrij[d.soort].push(d.g); }
  const schaduw = zet(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0x101820, transparent: true, opacity: .3, depthWrite: false }), scene, [0, .03, 0], 1, [-Math.PI / 2, 0, 0]);
  return { SOORT, haal, terug, schuif, schaduw };
}

/* ---------- het spel ---------- */
const X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const LUID = (stil) => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>' + (stil ? '<path d="m16 9.5 5 5M21 9.5l-5 5"/>' : '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>') + '</svg>';
const SLEUTELTJE = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.8-8.8M16 7l3 3"/></svg>';
const ZIN = { dozen: 'Au, een verhuisdoos!', kegels: 'Kegels omver, Stip ook.', hek: 'Dat hek was net te hoog.', balk: 'Bukken had gekund!', was: 'Verstrikt in de was.', bus: 'Tuut tuut, de verhuisbus!', container: 'Boem, een container.', stenen: 'Stenen winnen altijd.' };
const NAAM = { koffie: 'Koffie-turbo!', magneet: 'Magneet!', helm: 'Bouwhelm op!', dubbel: 'Dubbele punten!' };

export function start({ ouder = document.body, klaar, lus = true } = {}) {
  const el = document.createElement('div'); el.className = 'spel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Stip Sprint');
  el.innerHTML = `<div class="spel-top"><div><b class="spel-punten">0</b><span class="spel-sleutels">${SLEUTELTJE}<i>0</i></span><div class="spel-kracht"></div></div><div class="spel-knop"><button type="button" data-geluid aria-label="Geluid aan of uit"></button><button type="button" data-dicht aria-label="Spel sluiten">${X}</button></div></div>
    <div class="spel-roep" aria-hidden="true"></div>
    <div class="spel-vak" aria-live="polite"><h2></h2><p></p><div class="spel-winkel" hidden></div><div class="spel-acts"><button type="button" class="btn big" data-winkel></button><button type="button" class="btn primary big" data-speel></button></div></div>`;
  const $ = (s) => el.querySelector(s), stilM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });   // lukt dit niet, dan vangt app.js de fout
  r.toneMapping = THREE.NeutralToneMapping; el.prepend(r.domElement); ouder.append(el);
  const { scene, zon, vloer } = maakPodium(r); zon.castShadow = false; scene.remove(vloer);
  const wereld = maakWereld(scene), stip = maakStip({ lagen: 10 }); stip.groep.scale.setScalar(SCHAAL); scene.add(stip.groep);
  const cam = new THREE.PerspectiveCamera(60, 1, .1, 160), geluid = maakGeluid();

  let ratio = Math.min(devicePixelRatio, 2), breed = false;
  function maat() { const b = el.clientWidth || 1, h = el.clientHeight || 1; breed = b > h; r.setPixelRatio(ratio); r.setSize(b, h, false); cam.aspect = b / h; cam.fov = breed ? 46 : 64; cam.updateProjectionMatrix(); }

  let spaar = lees(); spaar = { record: spaar.record || 0, sleutels: spaar.sleutels || 0, niveau: spaar.niveau || {}, kleding: spaar.kleding || ['hoofdband'], aan: spaar.aan || 'hoofdband', geleerd: !!spaar.geleerd };
  const niveau = (n) => klem(spaar.niveau[n] || 0, 0, PRIJS.length);
  let fase = 'wacht', winkel = false, af = 0, score = 0, tijd = 0, x = 0, baan = 0, vorigeBaan = 0, y = 0, vy = 0, duik = 0, wil = '', wilKlok = 0, pakte = 0, helm = 0, veilig = 0, strompel = 0, volgende = 0, speciaalBij = 0, sinds = 0, schud = 0, dingen = [], houding = '', reeks = 0, reeksTijd = -9, mijl = 500, roepKlok = 0, veiligeBaan = 0, les = -1, draai = 0, tel = 0, telKlok = 0;
  const kracht = { koffie: 0, magneet: 0, dubbel: 0 }, vol = {};
  const pose = (n, opnieuw) => { if (n !== houding || opnieuw) { houding = n; stip.zet(n); } };
  const tekst = (s, t) => { const e = $(s); if (e.textContent !== t) e.textContent = t; };
  function roep(t, ms = 1400) { const e = $('.spel-roep'); e.textContent = t; e.classList.remove('aan'); void e.offsetWidth; e.style.animationDuration = ms + 'ms'; e.classList.add('aan'); clearTimeout(roepKlok); roepKlok = setTimeout(() => e.classList.remove('aan'), ms); }
  const saldo = () => tekst('.spel-sleutels i', String(fase === 'loop' || fase === 'pauze' ? pakte : spaar.sleutels));

  /* vensters en winkel */
  let menu = ['', '', ''];
  function paneel(...m) { if (m.length) menu = m; $('.spel-vak').hidden = false; el.classList.toggle('winkelt', winkel); tekst('.spel-vak h2', winkel ? 'Winkel' : menu[0]); tekst('.spel-vak p', winkel ? `Je hebt ${spaar.sleutels} sleutels.` : menu[1]); tekst('[data-speel]', menu[2]); $('[data-winkel]').textContent = winkel ? 'Terug' : 'Winkel'; $('[data-winkel]').hidden = fase === 'pauze'; $('.spel-winkel').hidden = !winkel; if (winkel) toonWinkel(); saldo(); }
  function toonWinkel() {
    const knop = (soort, id, t, uit, aan) => `<button type="button" data-${soort}="${id}" ${uit ? 'disabled' : ''} class="${aan ? 'aan' : ''}">${t}</button>`, prijs = (p) => `${SLEUTELTJE}${p}`;
    const vak = $('.spel-winkel'), hoog = vak.scrollTop;
    vak.innerHTML = '<h3>Upgrades</h3>' + Object.entries(UPGRADES).map(([id, u]) => { const n = niveau(id), p = PRIJS[n]; return `<div class="spel-rij"><div><b>${u.naam}</b><span>${u.wat(n)}</span><i class="spel-stip" aria-label="Niveau ${n} van ${PRIJS.length}">${PRIJS.map((_, i) => `<u class="${i < n ? 'vol' : ''}"></u>`).join('')}</i></div>${p === undefined ? '<em>Vol</em>' : knop('koop', id, prijs(p), spaar.sleutels < p)}</div>`; }).join('')
      + '<h3>Kleding</h3>' + Object.entries(KLEDING).map(([id, [naam, p]]) => { const heeft = spaar.kleding.includes(id); return `<div class="spel-rij"><div><b>${naam}</b></div>${spaar.aan === id ? '<em>Aan</em>' : heeft ? knop('kleed', id, 'Aandoen') : knop('kleed', id, prijs(p), spaar.sleutels < p)}</div>`; }).join('');
    vak.scrollTop = hoog;
  }
  function koop(p) { if (spaar.sleutels < p) return false; spaar.sleutels -= p; if (p) geluid.koop(); return true; }
  $('.spel-winkel').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; geluid.wek(); const u = b.dataset.koop, k = b.dataset.kleed;
    if (u && koop(PRIJS[niveau(u)])) spaar.niveau = { ...spaar.niveau, [u]: niveau(u) + 1 };
    if (k && (spaar.kleding.includes(k) || koop(KLEDING[k][1]))) { if (!spaar.kleding.includes(k)) spaar.kleding = [...spaar.kleding, k]; spaar.aan = k; kleed(k, false); pose('spelwacht', true); }
    bewaar(spaar); paneel();
  };

  function begin() {
    dingen.forEach(wereld.terug); dingen = []; af = score = x = baan = vorigeBaan = y = vy = duik = pakte = helm = veilig = strompel = reeks = veiligeBaan = 0; wil = ''; tel = 0; for (const k in kracht) kracht[k] = 0; volgende = 6; speciaalBij = 150 + Math.random() * 120; mijl = 500; les = spaar.geleerd ? -1 : 0;
    fase = 'loop'; winkel = false; el.classList.remove('winkelt'); $('.spel-vak').hidden = true; kleed(spaar.aan, false); pose('spelren', true); saldo();
    if (les === 0) roep('Veeg opzij', 3200);
  }
  function einde(soort) {
    fase = 'einde'; sinds = 0; $('.spel-roep').classList.remove('aan'); schud = stilM ? 0 : .35; for (const k in kracht) kracht[k] = 0; duik = 0; geluid.bots(); const p = Math.floor(score), oud = spaar.record, nieuw = p > oud;
    spaar.sleutels += pakte; if (nieuw) { spaar.record = p; geluid.record(); } bewaar(spaar);
    pose(nieuw ? 'spelrecord' : 'spelbots');
    paneel(nieuw ? 'Nieuw record: ' + p : p + ' punten', (nieuw ? '' : ZIN[soort] + ' ') + `${Math.floor(af)} meter en ${pakte} ${pakte === 1 ? 'sleutel' : 'sleutels'}.` + (nieuw ? '' : ` Record: ${oud}.`), 'Nog een keer');
  }
  function pauze() { if (fase !== 'loop') return; fase = 'pauze'; paneel('Even pauze', 'Stip wacht op je.', 'Verder'); }
  function tik() {                                      // de grote knop, of spatie
    if (winkel) { winkel = false; }
    if (fase === 'pauze') { fase = 'loop'; $('.spel-vak').hidden = true; return; }
    if (fase === 'wacht' || (fase === 'einde' && sinds > .5)) begin();
  }

  /* bediening */
  const bezet = (b) => dingen.some((d) => d.baan === b && d.def.wijze === 'wijk' && !d.weg && d.d < .5 && d.d + d.def.l > -.5);
  function veeg(kant) {
    if (fase !== 'loop') return;
    if (kant === 'links' || kant === 'rechts') {
      const b = baan + (kant === 'links' ? -1 : 1); if (b < -1 || b > 1) return;
      if (bezet(b) && !(kracht.koffie > 0) && veilig <= 0) {   // tegen de zijkant: één keer struikelen mag, twee keer kort achter elkaar niet
        if (strompel > 0) return raak(dingen.find((d) => d.baan === b && d.def.wijze === 'wijk')); strompel = 4; schud = stilM ? 0 : .2; geluid.au(); roep('Oei!', 700); x += (b - baan) * .5; return;
      }
      vorigeBaan = baan; baan = b; geluid.stap();
    } else if (kant === 'op') { if (y <= 0) { vy = SPRONG; y = .001; duik = 0; wil = ''; geluid.sprong(); pose('spelsprong'); } else { wil = 'op'; wilKlok = .16; } }
    else if (y > 0) { vy = Math.min(vy, -21); wil = 'neer'; wilKlok = .5; } else { duik = DUIK; wil = ''; geluid.duik(); pose('spelduik'); }
  }

  /* straat vullen */
  const zetNeer = (soort, b, d, hoog = 0, rijdt = 0) => { const g = wereld.haal(soort), def = wereld.SOORT[soort]; dingen.push({ soort, g, def, baan: b, x: b * BAAN, y: hoog, d, rijdt, weg: 0 }); };
  const kies = (l) => l[Math.floor(Math.random() * l.length)];
  function nieuw(v) {                                   // één rij: er is altijd minstens één baan waar je door kunt
    const D = ZICHT; let lengte = 0;
    if (les >= 0) {
      const l = les++; for (const b of [-1, 0, 1]) { if (l === 0 && b) continue; if (l < 3) zetNeer(['stenen', 'dozen', 'balk'][l], b, D); }
      if (l >= 3) { les = -1; spaar.geleerd = true; bewaar({ geleerd: true }); } volgende = v * 2.1; return;
    }
    const dicht = [-1, 0, 1].map((b) => dingen.some((d) => d.rijdt && d.baan === b && d.d > D - 8));   // hier komt nog een bus aan: baan vrijhouden
    if (Math.random() < .5) { const n = klem(veiligeBaan + kies([-1, 1]), -1, 1); veiligeBaan = n; } const vrij = veiligeBaan, druk = klem(af / 1400);
    let boog = false;
    for (const b of [-1, 0, 1]) {
      if (dicht[b + 1]) continue; const k = Math.random();
      if (b === vrij) { if (k < .34 + .2 * druk) { const s = kies(['dozen', 'kegels', 'hek', 'balk', 'was']); zetNeer(s, b, D); boog = wereld.SOORT[s].wijze === 'spring' ? 'over' : 'onder'; } }
      else if (k < .42 + .2 * druk) { const s = kies(af > 200 ? ['stenen', 'container', 'container', 'bus'] : ['stenen', 'container']), rijdt = s === 'bus' && af > 450 && Math.random() < .5 ? .55 : 0; zetNeer(s, b, D * (1 + rijdt), 0, rijdt); if (!rijdt) lengte = Math.max(lengte, wereld.SOORT[s].l); }
      else if (k < .74 + .12 * druk) zetNeer(kies(['dozen', 'kegels', 'hek', 'balk', 'was']), b, D);
    }
    // sleutels wijzen de weg, soms ligt er iets speciaals
    if (af > speciaalBij && !boog) { speciaalBij = af + (210 + Math.random() * 170) / (1 + niveau('geluk') * .12); zetNeer(kies(['koffie', 'magneet', 'helm', 'dubbel']), vrij, D + lengte / 2, .95); }
    else if (boog === 'over') { const s = v * .1; for (let i = -2; i <= 2; i++) zetNeer('sleutel', vrij, D + .3 + i * s, 2.35 - .27 * i * i); }
    else if (Math.random() < .8) for (let i = 0; i < 5; i++) zetNeer('sleutel', vrij, D + (boog ? 1.6 : -1) + i * 1.5, .7);
    volgende = lengte + v * lerp(1.12, .86, klem(af / 2600)) + Math.random() * v * .35;
  }

  function raak(d) {
    if (kracht.koffie > 0) { d.weg = .001; geluid.weg(); score += 25; return; }
    if (veilig > 0) return;
    if (helm > 0) { helm--; veilig = 1.3; d.weg = .001; geluid.weg(); geluid.au(); schud = stilM ? 0 : .2; roep(helm ? 'Helm houdt nog!' : 'Gered door je helm!'); if (!helm) { kleed(spaar.aan, false); pose(houding, true); } return; }
    einde(d.soort);
  }
  function pak(d) {
    if (d.soort === 'sleutel') { pakte++; score += kracht.dubbel > 0 ? 20 : 10; reeks = tijd - reeksTijd < .6 ? reeks + 1 : 0; reeksTijd = tijd; geluid.sleutel(reeks); saldo(); return; }
    geluid.turbo(); roep(NAAM[d.soort]);
    if (d.soort === 'helm') { helm = 1 + Math.floor(niveau('helm') / 2); kleed(spaar.aan, true); pose(houding, true); } else kracht[d.soort] = vol[d.soort] = DUUR(niveau(d.soort));
  }

  function stapje(dt) {                                 // één klein rekenstapje, zodat snel lopen nooit door een doos heen gaat
    const v = tempo(); af += v * dt; score += v * dt * (kracht.dubbel > 0 ? 2 : 1);
    if (y > 0) { vy -= ZWAAR * dt; y += vy * dt; if (y <= 0) { y = vy = 0; if (wil) { const w = wil; wil = ''; veeg(w); } if (y <= 0 && !duik) pose('spelren'); } }
    if (duik > 0) { duik -= dt; if (duik <= 0) { duik = 0; if (y <= 0) pose('spelren'); } }
    if (wilKlok > 0 && (wilKlok -= dt) <= 0) wil = '';
    const doel = baan * BAAN, sx = 15.5 * dt; x = Math.abs(doel - x) <= sx ? doel : x + Math.sign(doel - x) * sx;
    for (const k in kracht) if (kracht[k] > 0 && (kracht[k] -= dt) <= 0) { kracht[k] = 0; if (k === 'koffie') veilig = 1.2; }
    if (veilig > 0) veilig -= dt; if (strompel > 0) strompel -= dt;
    if ((volgende -= v * dt) <= 0) nieuw(v);
    for (let i = dingen.length - 1; i >= 0; i--) {
      const d = dingen[i], p = d.def.wijze === 'pak'; d.d -= v * (1 + d.rijdt) * dt;
      if (d.weg) d.weg += dt;
      if (p && d.soort === 'sleutel' && kracht.magneet > 0 && d.d < 11 && d.d > -1) { const k = 1 - Math.exp(-dt * 13); d.x += (x - d.x) * k; d.y += (y + .8 - d.y) * k; }
      if (d.d + (d.def.l || 0) < -9 || d.weg > 1.2) { wereld.terug(d); dingen.splice(i, 1); continue; }
      if (d.weg) continue;
      if (p) { if (Math.abs(d.d) < .6 && Math.abs(d.x - x) < .95 && d.y > y - .35 && d.y < y + (duik ? 1.2 : 2.1)) { wereld.terug(d); dingen.splice(i, 1); pak(d); } continue; }
      if (d.d > .32 || d.d + d.def.l < -.32 || Math.abs(d.x - x) > BAAN / 2) continue;
      const w = d.def.wijze; if (w === 'spring' && y > d.def.tot - .12) continue; if (w === 'duik' && duik > 0 && y < .3) continue;
      raak(d); if (fase !== 'loop') return;
    }
    if (les > 0 && les < 4) { const n = dingen.find((d) => d.def.wijze !== 'pak' && d.d > 0 && !d.gezegd && d.d < v * 1.7); if (n) { dingen.forEach((d) => { if (Math.abs(d.d - n.d) < 1) d.gezegd = true; }); roep(n.def.wijze === 'spring' ? 'Veeg omhoog' : n.def.wijze === 'duik' ? 'Veeg omlaag' : 'Veeg opzij', 1500); } }
    if (af >= mijl) { roep(mijl + ' meter!'); mijl += 500; }
  }
  const tempo = () => snelheid(af) * (kracht.koffie > 0 ? 1.45 : 1);

  const balkjes = {};
  function toonKracht() {
    for (const [k, naam] of [['koffie', 'Turbo'], ['magneet', 'Magneet'], ['dubbel', 'x2'], ['helm', 'Helm']]) {
      const w = k === 'helm' ? helm : kracht[k]; let b = balkjes[k];
      if (!b) { b = balkjes[k] = document.createElement('div'); b.innerHTML = `<span></span><i><u></u></i>`; b.hidden = true; $('.spel-kracht').append(b); }
      if (b.hidden === w > 0) b.hidden = !(w > 0); if (w > 0) { const t = k === 'helm' && helm > 1 ? naam + ' ×' + helm : naam; if (b.firstChild.textContent !== t) b.firstChild.textContent = t; b.lastChild.firstChild.style.transform = `scaleX(${k === 'helm' ? 1 : w / vol[k]})`; }
    }
  }

  function stap(dt) {
    dt = Math.min(dt, .05); if (fase === 'pauze') return; tijd += dt;
    if (fase === 'loop') {
      const n = Math.max(1, Math.ceil(dt / .009)); for (let i = 0; i < n && fase === 'loop'; i++) stapje(dt / n);
      telKlok -= dt; if (telKlok <= 0) { geluid.maat(tel++); telKlok = Math.max(0, telKlok + 15 / (126 + 26 * klem(af / 2500)) * 2 / (kracht.koffie > 0 ? 1.25 : 1)); }
      tekst('.spel-punten', String(Math.floor(score)));
    } else { sinds += dt; if (y > 0) { vy -= ZWAAR * dt; y = Math.max(0, y + vy * dt); } }
    schud = Math.max(0, schud - dt); toonKracht();
    wereld.schuif(af, tijd);
    for (const d of dingen) { const g = d.g, m = d.d + (d.def.l || 0) / 2; if (d.weg) { g.position.set(d.x + (d.x >= x ? 1 : -1) * d.weg * 7, d.y + d.weg * 11 - d.weg * d.weg * 10, -m - d.weg * 26); g.rotation.set(-d.weg * 7, 0, d.weg * 5); } else g.position.set(d.x, d.y, -m); if (g.userData.leef) g.userData.leef(tijd - d.d * .06); }
    // in het menu kijkt hij je aan, tijdens het rennen van je af
    const rent = fase === 'loop'; draai += ((rent ? Math.PI : 0) - draai) * (1 - Math.exp(-dt * 9));
    const g = stip.groep; g.position.set(x, y, 0); g.rotation.set(0, draai - (rent ? klem((baan * BAAN - x) * .35, -.5, .5) : 0), rent ? klem((x - baan * BAAN) * .12, -.2, .2) : 0); g.visible = !(rent && veilig > 0 && Math.floor(tijd * 12) % 2);
    const k = .75 * (1 - klem(y / 5) * .6) * (duik ? 1.2 : 1); wereld.schaduw.position.x = x; wereld.schaduw.scale.set(k, k * .8, 1);
    stip.stap(dt * (rent ? klem(tempo() / 13, .85, 1.7) : 1));
  }
  let zoom = 1;
  function teken(dt = 0) {                              // camera: dichtbij in het menu, hoger en verder weg tijdens het rennen
    zoom = dt ? zoom + ((fase === 'loop' || fase === 'pauze' ? 0 : 1) - zoom) * (1 - Math.exp(-dt * 5)) : (fase === 'loop' || fase === 'pauze' ? 0 : 1);
    const s = schud * .5, w = winkel ? 1 : 0, laag = breed ? .55 : 1;
    cam.position.set(lerp(x * .72, x, zoom) + Math.sin(tijd * 71) * s, lerp(4.5 + y * .25, 2, zoom) + Math.sin(tijd * 57) * s, lerp(7.4, 5.6, zoom)); cam.lookAt(lerp(x * .78, x, zoom), lerp(1.5 + y * .2, w ? -.9 * laag : -.05 * laag, zoom), lerp(-5, 0, zoom)); r.render(scene, cam);
  }

  /* beeldlus. Haalt de telefoon het niet, dan eerst minder scherp tekenen */
  let raf = 0, vorig = 0, traag = 0;
  function beeld(t) {
    raf = requestAnimationFrame(beeld); const dt = (t - vorig) / 1000; vorig = t; if (dt <= 0) return;
    if (dt < .2) { traag = traag * .97 + dt * .03; if (traag > .024 && ratio > 1) { ratio = Math.max(1, ratio - .5); traag = 0; maat(); } }
    stap(dt); teken(Math.min(dt, .05));
  }
  const TOETS = { ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'op', ArrowDown: 'neer' };
  function toets(e) { if (e.key === 'Escape') return winkel ? (winkel = false, paneel()) : sluit(); if (fase !== 'loop') { if (e.key === ' ' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); geluid.wek(); tik(); } return; } const k = TOETS[e.key] || (e.key === ' ' && 'op'); if (k) { e.preventDefault(); if (!e.repeat) veeg(k); } }
  const zicht = () => { if (document.visibilityState !== 'visible') pauze(); };
  let dicht = false;
  function sluit() {
    if (dicht) return; dicht = true; cancelAnimationFrame(raf); clearTimeout(roepKlok);
    if (fase === 'loop' || fase === 'pauze') { spaar.sleutels += pakte; spaar.record = Math.max(spaar.record, Math.floor(score)); bewaar(spaar); }   // stoppen kost je geen sleutels
    removeEventListener('resize', maat); removeEventListener('keydown', toets); document.removeEventListener('visibilitychange', zicht);
    geluid.dicht(); el.remove();
    const weg = new Set(); scene.traverse((o) => { if (o.geometry) weg.add(o.geometry); if (o.material) { weg.add(o.material); if (o.material.map) weg.add(o.material.map); } if (o.isInstancedMesh) weg.add(o); }); if (scene.environment) weg.add(scene.environment); weg.forEach((o) => o.dispose());
    r.dispose(); r.forceContextLoss();                  // iOS geeft maar een paar 3D-schermen tegelijk
    if (klaar) klaar();
  }
  const gl = $('[data-geluid]'); gl.innerHTML = LUID(geluid.stil);
  gl.onclick = () => { gl.innerHTML = LUID(geluid.wissel()); geluid.wek(); gl.blur(); };
  $('[data-dicht]').onclick = sluit; $('[data-speel]').onclick = (e) => { geluid.wek(); e.currentTarget.blur(); tik(); }; $('[data-winkel]').onclick = () => { geluid.wek(); winkel = !winkel; paneel(); };
  // vegen: reageert al tijdens de beweging, en je kunt in één beweging doorvegen
  let van = null;
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('button,.spel-vak')) return; e.preventDefault(); van = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointermove', (e) => { if (!van || e.pointerId !== van.id) return; const dx = e.clientX - van.x, dy = e.clientY - van.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return; van.x = e.clientX; van.y = e.clientY; const k = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'links' : 'rechts') : dy < 0 ? 'op' : 'neer'; if (k === van.laatst && tijd - van.t < .22) return; van.laatst = k; van.t = tijd; veeg(k); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { van = null; });
  el.addEventListener('touchmove', (e) => { if (!e.target.closest('.spel-winkel')) e.preventDefault(); }, { passive: false }); el.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('resize', maat); addEventListener('keydown', toets); document.addEventListener('visibilitychange', zicht);
  r.domElement.addEventListener('webglcontextlost', () => sluit(), { once: true });

  maat(); kleed(spaar.aan, false); houding = 'spelwacht'; stip.zet('spelwacht', true);
  paneel('Stip Sprint', 'Veeg opzij, omhoog om te springen en omlaag om te duiken.' + (spaar.record ? ` Record: ${spaar.record}.` : ''), 'Spelen');
  stap(.001); teken(); if (lus) { vorig = performance.now(); raf = requestAnimationFrame(beeld); }
  return { stap, teken, tik, veeg, sluit, staat: () => ({ fase, af, y, vy, duik, baan, helm, veilig, kracht: { ...kracht }, score, pakte, les, v: tempo(), dingen: dingen.map((d) => ({ soort: d.soort, wijze: d.def.wijze, d: d.d, l: d.def.l || 0, baan: d.baan, rijdt: d.rijdt, weg: !!d.weg })) }) };
}

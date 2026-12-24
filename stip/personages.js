// Nieuwe reeks (figuur()): beweging en stoffen in figuur.js, per personage fig-<id>.js en de vorm in fig-<id>-lijf.js.
// Alle personages voor het speelplein en de spelletjes. Een nieuw personage is één regel in PERSONAGES.
// laad(THREE) geeft een figuur terug: { pak, stap(dt, houding, snelheid, turbo), opruimen } met voeten op y = 0 en het gezicht naar +z.
// Dieren (editie: 'dieren') dragen in plaats van de krul de halsband van Stip (halsband.js): naam(tekst) zet de naam erop, band = de kleur ervan.
// Elk ander personage draagt de witte krul van Stip: geef hem een bot dat 'hoofd' heet en krul: { y, z, s, rx } (plek en maat in dat bot), het plein doet de rest.
// vrij = hoe je hem vrijspeelt: { wijk, keer } (zo vaak spelen op dat eilandje) of { niveau }. Zonder vrij heeft iedereen hem meteen. gloed = de kleur van zijn uitstraling (aura.js).
// Mag, hoeft niet: kleur(id) met LAK, onderdelen + draag(groep, id), en een bot dat 'hoofd' heet (dan kan er iets op zijn hoofd).
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url));

// het pluizige bolletje van het beginscherm. Zo komt Stip binnen; daarna verandert hij in een personage
export async function maakBolletje(THREE) {
  const { maakStip } = await haal('./stip3d.js'), s = maakStip({ lagen: 11 }), pak = new THREE.Group(), kantel = new THREE.Group(); s.groep.scale.setScalar(.62); kantel.add(s.groep); pak.add(kantel);
  const DOE = { hallo: 'hallo', wacht: 'rustig', lopen: 'hardlopen', ren: 'hardlopen', sprong: 'verrast', vlieg: 'hardlopen', duw: 'verrast', juich: 'blij', sip: 'oeps', val: 'verrast' }; let was = '', hoek = 0;
  s.zet('rustig', true);
  return { pak, stap(dt, houding = 'wacht') { const e = DOE[houding] || 'rustig'; if (e !== was) { was = e; s.zet(e); } hoek += ((houding === 'vlieg' ? 1.05 : houding === 'duw' ? .4 : 0) - hoek) * (1 - Math.exp(-dt * 9)); kantel.rotation.x = hoek; kantel.position.y = hoek * .55; s.stap(dt); }, opruimen() { const w = new Set(); s.groep.traverse((o) => { if (o.geometry) w.add(o.geometry); [].concat(o.material || []).forEach((m) => w.add(m)); }); w.forEach((x) => x.dispose()); } };
}

const figuur = (id) => async (THREE) => (await haal(`./fig-${id}.js`)).maak(THREE);
export const PERSONAGES = {
  draak: { gloed: 0xff5a2a, naam: 'Draken-Stip', wat: 'Sterk, met vleugels', async laad(THREE) { const m = await haal('./spel-mech.js'), f = m.maakMech(THREE); f.lak = m.LAK; f.hoed = { y: .235, z: .0, s: 1 }; f.krul = m.KRUL; return f; } },
  jade: { gloed: 0x3dff9a, vrij: { wijk: 'racen', keer: 3 }, naam: 'Jade', wat: 'Sierlijk, met gouden ogen', async laad(THREE) { return (await haal('./jade.js')).maakMech(THREE); } },
  storm: { gloed: 0x3aa0ff, vrij: { wijk: 'vechten', keer: 3 }, naam: 'Storm', wat: 'Razendsnel, vol bliksem', async laad(THREE) { return (await haal('./storm.js')).maakMech(THREE); } },
  brok: { gloed: 0xffa61f, vrij: { wijk: 'bouwen', keer: 3 }, naam: 'Brok', wat: 'Loodzwaar, met lava', async laad(THREE) { return (await haal('./brok.js')).maakMech(THREE); } },
  zwart: { gloed: 0x3a7dff, editie: 'dieren', band: '#1a63d8', naam: 'Zwarte labrador', wat: 'Stoer, met blauwe halsband', async laad(THREE) { return (await haal('./lab.js')).maak(THREE, 'zwart'); } },
  bruin: { gloed: 0xffc23a, vrij: { wijk: 'quiz', keer: 3 }, editie: 'dieren', band: '#f0a400', naam: 'Bruine labrador', wat: 'Altijd vrolijk, met gele halsband', async laad(THREE) { return (await haal('./lab.js')).maak(THREE, 'bruin'); } },
  ruig: { gloed: 0xff3a4a, vrij: { niveau: 5 }, editie: 'dieren', band: '#d01c28', naam: 'Ruige hond', wat: 'Wilde vacht, gek op water', async laad(THREE) { return (await haal('./ruig.js')).maak(THREE); } },
  vos: { gloed: 0x35d97a, vrij: { niveau: 8 }, editie: 'dieren', band: '#178a48', naam: 'Vos', wat: 'Slim en snel', async laad(THREE) { return (await haal('./vos.js')).maak(THREE); } },
  kwaak: { gloed: 0x7ed63a, vrij: { niveau: 3 }, naam: 'Kwaak', wat: 'Wijs en laag, springt het hoogst', laad: figuur('kwaak') },
  axa: { gloed: 0xff5f9a, vrij: { niveau: 4 }, naam: 'Axa', wat: 'Snel en vrolijk, met zes kieuwen', laad: figuur('axa') },
  nevel: { gloed: 0xff7a08, vrij: { niveau: 6 }, naam: 'Nevel', wat: 'Zweeft, met een warme lantaarn', laad: figuur('nevel') },
  rif: { gloed: 0x35d0e8, vrij: { niveau: 7 }, naam: 'Rif', wat: 'Sterk, met een brede haaiengrijns', laad: figuur('rif') },
  nefri: { gloed: 0x18e0d0, vrij: { niveau: 9 }, naam: 'Nefri', wat: 'Trots en lenig, een echte koningin', laad: figuur('nefri') },
  grom: { gloed: 0x6cc8f4, vrij: { niveau: 10 }, naam: 'Grom', wat: 'Loodzwaar, met hoorns van ijs', laad: figuur('grom') },
  feno: { gloed: 0xff8a1e, vrij: { niveau: 12 }, naam: 'Feno', wat: 'Trots en vurig, met grote vleugels', laad: figuur('feno') },
  zork: { gloed: 0x20e0ff, vrij: { wijk: 'racen', keer: 6 }, naam: 'Zork', wat: 'Brutaal, met drie ogen', laad: figuur('zork') },
  beuk: { gloed: 0xe01410, vrij: { wijk: 'vechten', keer: 6 }, naam: 'Beuk', wat: 'Kampioen met een harde stoot', laad: figuur('beuk') },
  eik: { gloed: 0x8cf010, vrij: { wijk: 'bouwen', keer: 6 }, naam: 'Eik', wat: 'Reuzensterk, met licht in zijn borst', laad: figuur('eik') },
  inkt: { gloed: 0x8450f0, vrij: { wijk: 'quiz', keer: 6 }, naam: 'Inkt', wat: 'Slimme uitvinder met acht armen', laad: figuur('inkt') },
  knook: { gloed: 0x18e8d8, vrij: { wijk: 'racen', keer: 10 }, naam: 'Knook', wat: 'Losse botten, grote grijns', laad: figuur('knook') },
  bolletje: { gloed: 0x8fd8ff, naam: 'Stip', wat: 'Zijn eigen hoofd, met armen en benen', async laad(THREE) { return (await haal('./stip-lijf.js')).maakLijf(THREE); } }
};

// Een editie is een wereld met eigen personages. Nu alleen draken; later bijvoorbeeld honden. spelers = wie je bent op de tv, op volgorde van binnenkomst, met de kleur van je naambord.
export const EDITIES = {
  draken: { naam: 'Draken', spelers: [
    { wie: 'draak', stijl: { huid: 'stip' }, kleur: '#e0332c' }, { wie: 'jade', kleur: '#3fae52' }, { wie: 'storm', kleur: '#2f7cf0' }, { wie: 'brok', kleur: '#e8a02a' }
  ] }
};

/* ---------- voor op het hoofd ---------- */
export const HOOFD = { geen: ['Niets', 0], kerstmuts: ['Kerstmuts', 0], kroon: ['Kroon', 150], hoed: ['Hoge hoed', 80], koptelefoon: ['Koptelefoon', 60], ster: ['Zwevende ster', 200] };
export function maakHoed(THREE, naam) {
  const g = new THREE.Group(), S = (color, roughness = .6, meer = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...meer }), zet = (geo, m, p, s = 1, rot) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...[].concat(s, s, s).slice(0, 3)); if (rot) o.rotation.set(...rot); o.castShadow = true; g.add(o); return o; };
  const goud = () => S(0xffc040, .25, { metalness: .8, emissive: 0x7a4400, emissiveIntensity: .5 }), wit = () => S(0xffffff, .95);
  if (naam === 'kerstmuts') { const p = [], r = []; for (let i = 0; i <= 8; i++) { const k = i / 8; p.push(new THREE.Vector3(.16 * k * k, .02 + .27 * Math.sin(k * 1.9), -.05 * k)); r.push(.128 * (1 - k * .82)); } const c = new THREE.CatmullRomCurve3(p), t = new THREE.TubeGeometry(c, 20, 1, 18), q = t.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < q.count; i++) { const a = Math.floor(i / 19) / 20; c.getPointAt(a, v); const f = .13 * (1 - a * .8); q.setXYZ(i, v.x + (q.getX(i) - v.x) * f, v.y + (q.getY(i) - v.y) * f, v.z + (q.getZ(i) - v.z) * f); } t.computeVertexNormals(); zet(t, S(0xd8141e, .8, { side: THREE.DoubleSide }), [0, 0, 0]); zet(new THREE.TorusGeometry(.128, .042, 10, 26), wit(), [0, .02, 0], 1, [Math.PI / 2, 0, 0]); zet(new THREE.SphereGeometry(.058, 14, 10), wit(), p[8].toArray()); }
  if (naam === 'kroon') { const s = 7; zet(new THREE.CylinderGeometry(.14, .125, .09, 28, 1, true), S(0xffc040, .25, { metalness: .8, side: THREE.DoubleSide, emissive: 0x7a4400, emissiveIntensity: .5 }), [0, .05, 0]); for (let i = 0; i < s; i++) { const h = i / s * Math.PI * 2; zet(new THREE.ConeGeometry(.045, .14, 4), goud(), [Math.sin(h) * .138, .15, Math.cos(h) * .138]); zet(new THREE.SphereGeometry(.02, 10, 8), S([0xff2040, 0x20c0ff, 0x40ff90][i % 3], .15, { emissive: [0xff2040, 0x20c0ff, 0x40ff90][i % 3], emissiveIntensity: .7 }), [Math.sin(h) * .138, .055, Math.cos(h) * .138]); } }
  if (naam === 'hoed') { const z = S(0x17151d, .45); zet(new THREE.CylinderGeometry(.13, .115, .26, 28), z, [0, .15, 0]); zet(new THREE.CylinderGeometry(.215, .215, .018, 32), z, [0, .02, 0]); zet(new THREE.CylinderGeometry(.121, .118, .05, 28), S(0xc01830, .5), [0, .055, 0]); }
  if (naam === 'koptelefoon') { const z = S(0x1d2029, .4), l = S(0x20e0ff, .3, { emissive: 0x20c0ff, emissiveIntensity: 1.6 }); zet(new THREE.TorusGeometry(.2, .022, 10, 30, Math.PI), z, [0, -.1, 0]); for (const k of [-1, 1]) { zet(new THREE.CylinderGeometry(.075, .075, .06, 22), z, [k * .205, -.12, 0], 1, [0, 0, Math.PI / 2]); zet(new THREE.TorusGeometry(.055, .01, 8, 24), l, [k * .238, -.12, 0], 1, [0, Math.PI / 2, 0]); } }
  if (naam === 'ster') { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const h = i / 10 * Math.PI * 2 + Math.PI / 2, a = i % 2 ? .06 : .135; s[i ? 'lineTo' : 'moveTo'](Math.cos(h) * a, Math.sin(h) * a); } s.closePath(); const o = zet(new THREE.ExtrudeGeometry(s, { depth: .03, bevelSize: .014, bevelThickness: .014, bevelSegments: 2 }).translate(0, 0, -.015), S(0xffc93c, .3, { emissive: 0xffa000, emissiveIntensity: 1.3 }), [0, .3, 0]); g.userData.stap = (t) => { o.rotation.y = t * 1.8; o.position.y = .3 + .03 * Math.sin(t * 2.4); }; }
  g.userData.weg = () => g.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
  return g;
}

/* ---------- wat hij achter zich laat ---------- */
export const SPOOR = { geen: ['Niets', 0], stof: ['Stofwolkjes', 0, [0xd8c4b0], .8, 3], vuur: ['Vuur', 100, [0xff5a10, 0xffa020, 0xffd040], 2.6, -2.5], bloesem: ['Bloesem', 60, [0xff8fb0, 0xffc0d4], 1, 1], ijs: ['IJskristal', 100, [0x7fe0ff, 0xd8f8ff], 2, 1.5], regenboog: ['Regenboog', 220, [0xff3b30, 0xff9a00, 0xffe040, 0x30e070, 0x30a0ff, 0xa050ff], 1.8, 0] };

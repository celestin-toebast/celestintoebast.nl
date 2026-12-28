// Het tv-scherm: het eiland op de tv, met 1 tot 4 telefoons als bediening. tv/index.html roept start() aan.
// tv-lijn.js = verbinding, tv-quiz.js, tv-trivia.js, tv-show.js, tv-teken.js en tv-kart.js en tv-flits.js = de spellen (tv-flits-mee.js = Halsoverkop op de telefoon), tv-podium.js = het erepodium, tv-mee.js = wat er op de telefoon staat. Nieuw spel = een regel in SPELLEN plus een bestand.
// Een spel is maak(t) -> { stap(dt), doe(speler, keuze), lijn(speler, stuk), wissel() }. t = de regie hieronder.
// Mag ook: teken() (tekent zelf het hele beeld, geeft true als dat gelukt is), midden (plek van het licht), rtc(speler, sein), wek() en sluit().
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url));
const [{ THREE, maakPodium, maakKrul }, W, { PERSONAGES, EDITIES, maakBolletje, maakHoed }, { maakVerandering }, { POORTEN, maakGeluid, lichteSchaduw }, { maakZaal, linkMee, tvCode }, { kan }, { qrSvg }, { maakErepodium, podiumPlek }] = await Promise.all(['./stip3d.js', './plein-wereld.js', './personages.js', './plein-wordt.js', './plein.js', './tv-lijn.js', './samen.js', './qr.js', './tv-podium.js'].map(haal));
await new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./tv.css' + V, import.meta.url); l.onload = l.onerror = ok; document.head.append(l); });

export const SPELLEN = [
  { id: 'show', naam: 'De Stipshow', wat: 'Lange quizavond met Stip als presentator, kies je categorie', min: 1, laad: async () => (await haal('./tv-show.js')).show },
  { id: 'flits', naam: 'Halsoverkop', wat: 'Tien malle opdrachten van een paar tellen', min: 2, laad: async () => (await haal('./tv-flits.js')).flits },
  { id: 'trivia', naam: 'Drakentrivia', wat: 'Quizshow in vijf rondes, met inzetten en een finale', min: 1, laad: async () => (await haal('./tv-trivia.js')).trivia },
  { id: 'quiz', naam: 'Drakenquiz', wat: 'Twaalf vragen, iedereen antwoordt tegelijk', min: 1, laad: async () => (await haal('./tv-quiz.js')).quiz },
  { id: 'teken', naam: 'Teken en raad', wat: 'Eén tekent op de telefoon, de rest raadt', min: 2, laad: async () => (await haal('./tv-teken.js')).teken },
  { id: 'kart', naam: 'Drakenkart', wat: 'Racen met auto’s en motoren, je telefoon is het stuur', min: 1, laad: async () => (await haal('./tv-kart.js')).kart }
];
const EDITIE = EDITIES.draken, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), na = (k, dt) => 1 - Math.exp(-dt * k), Z = 6.4;
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function start({ ouder = document.body, lus = true, code = tvCode() } = {}) {
  if (!kan()) throw new Error('geen verbinding ingesteld');
  const el = document.createElement('div'); el.className = 'tv'; el.innerHTML = '<div class="tv-vlak"></div><div class="tv-namen"></div><div class="tv-roep" aria-live="polite"></div><div class="tv-lijn" hidden>Verbinding zoeken…</div><div class="tv-laad">Het eiland komt eraan…</div>'; EDITIE.spelers.forEach((q, i) => el.style.setProperty('--k' + i, q.kleur)); ouder.append(el);
  const $ = (s) => el.querySelector(s), kalm = matchMedia('(prefers-reduced-motion: reduce)').matches; await new Promise((ok) => setTimeout(ok, 30));
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; el.prepend(r.domElement);
  const { scene, zon, vloer } = maakPodium(r); scene.remove(vloer); const cam = new THREE.PerspectiveCamera(46, 16 / 9, .15, 420), geluid = maakGeluid(), wereld = W.maakWereld(THREE, { r, scene, cam, zon, poorten: POORTEN, grond: W.maakGrond(POORTEN) });
  wereld.sleutels.forEach((s) => { s.visible = false; }); wereld.voet.visible = false;

  /* ---------- de spelers op het eiland. Iedereen komt binnen als Stip en wordt dan een draak in zijn eigen kleur ---------- */
  const figuren = new Map(), midden = new THREE.Vector3(0, 1, Z), v = new THREE.Vector3(), toneel = new THREE.Group(); scene.add(toneel);   // toneel = de vloer waar iedereen op staat, het podium na de kartrace staat ergens anders
  const vonkjes = (n, x, y, z, o) => { v.set(x, y, z).applyMatrix4(toneel.matrixWorld); wereld.vonk(n, v.x, v.y, v.z, o); };
  // ex = wat een spel met een figuur mag doen: verschuiven, opblazen (s = breed, sy = hoog), tollen, kantelen
  const ruw = () => ({ x: 0, y: 0, z: 0, s: 1, sy: 1, draai: 0, kantel: 0, rol: 0 });
  async function komt(sp) {
    const f = { sp, houder: new THREE.Group(), tol: new THREE.Group(), x: 0, doe: 'wacht', tot: 0, weg: false, wordt: null, naar: null, vloer: 0, hy: 0, vy: 0, rx: 0, plat: 0, pv: 0, zin: 3 + Math.random() * 5, ex: ruw() }; figuren.set(sp, f); f.tol.position.y = .95; f.houder.add(f.tol); f.x = f.houder.position.x = plek(sp); f.houder.position.z = Z; toneel.add(f.houder); namen(); if (!schermSpel) lobby();
    const [b, d] = await Promise.all([maakBolletje(THREE), PERSONAGES[EDITIE.spelers[sp.nr].wie].laad(THREE)]); lichteSchaduw(d); if (EDITIE.spelers[sp.nr].stijl) d.pas(EDITIE.spelers[sp.nr].stijl, true); const k = maakKrul(); k.position.set(0, d.krul.y, d.krul.z); k.scale.setScalar(d.krul.s); k.userData.rx = d.krul.rx || 0; d.pak.getObjectByName('hoofd').add(k); f.krul = k; f.fig = d;
    for (const q of [b, d]) { q.pak.position.y = -.95; f.tol.add(q.pak); } b.stap(0, 'hallo'); d.pak.visible = false; geluid.sprong(); f.wordt = maakVerandering(THREE, { soort: 'aan', van: b, naar: d, tol: f.tol, vonk: wereld.vonk, plek: () => f.houder.getWorldPosition(new THREE.Vector3()), geluid, kalm }); f.klaar = () => { f.tol.remove(b.pak); b.opruimen(); };
  }
  const rij = () => [...figuren.values()].filter((f) => !f.weg).sort((a, b) => a.sp.nr - b.sp.nr), plek = (sp) => { const l = rij().map((f) => f.sp); if (!l.includes(sp)) l.push(sp); return (l.indexOf(sp) - (l.length - 1) / 2) * (schermSpel ? 2.35 : 1.78); };
  function gaat(sp) { const f = figuren.get(sp); if (!f || f.weg) return; f.weg = true; if (f.geleend) { figuren.delete(sp); namen(); return; } geluid.weg(); if (kroonOp === f) zetKroon(null); vonkjes(30, f.houder.position.x, 1, Z, { kleur: 0xffb040, spreid: 5, op: 3, maat: .09 }); f.houder.removeFromParent(); if (f.wordt) { f.wordt.klaar(); f.klaar(); } if (f.fig) { f.krul.userData.weg(); f.fig.opruimen(); } figuren.delete(sp); namen(); }
  function figStap(f, dt) {
    if (f.geleend) { if (f.krul) f.krul.userData.stap(dt); return; }   // zit in een kart, het spel beweegt hem
    f.x += ((f.naar === null ? plek(f.sp) : f.naar) - f.x) * na(4, dt); f.tot -= dt;
    // springen met inveren, en af en toe uit zichzelf iets doen in de lobby
    if (f.vy || f.hy > 0) { f.vy -= 19 * dt; f.hy += f.vy * dt; if (f.rx) f.rx = Math.min(Math.PI * 2, f.rx + dt * 11); if (f.hy <= 0) { f.hy = f.vy = f.rx = 0; f.pv = 4.2; if (f.doe === 'sprong' || f.doe === 'salto') f.tot = 0; geluid.land(); } }
    f.pv += (-f.plat * 240 - f.pv * 13) * dt; f.plat = klem(f.plat + f.pv * dt, -.3, .4); if (!schermSpel && f.fig && !f.wordt && f.sp.aan && (f.zin -= dt) <= 0) { f.zin = 5 + Math.random() * 7; gebaar(f.sp, ['juich', 'spring', 'juich', 'salto'][Math.floor(Math.random() * 4)], true); }
    const e = f.ex; f.houder.position.set(f.x + e.x, f.vloer + f.hy + e.y, Z + e.z); f.houder.scale.set(e.s * (1 + f.plat * .6), e.sy * (1 - f.plat), e.s * (1 + f.plat * .6)); if (!f.wordt) f.tol.rotation.set(f.rx + e.kantel, e.draai, e.rol); if (f.tot <= 0 && f.doe !== 'wacht') f.doe = 'wacht';
    if (f.wordt) { const af = f.wordt.stap(dt); f.tol.rotation.y = Math.min(f.wordt.draai, Math.PI * 10); f.tol.position.y = .95 + f.wordt.y; if (af) { f.wordt.klaar(); f.wordt = null; f.klaar(); f.tol.rotation.y = 0; f.tol.position.y = .95; } }
    else if (f.fig) f.fig.stap(dt, f.sp.aan ? f.doe : 'sip', 0); if (f.krul) f.krul.userData.stap(dt);
  }
  function gebaar(sp, soort, zacht = false) {
    const f = figuren.get(sp); if (!f || !f.fig || f.wordt || f.geleend || f.hy > 0 || f.bezet) return; if (soort === 'juich') { f.doe = 'juich'; f.tot = 1.7; if (!zacht) geluid.koop(); return; } if (soort !== 'spring' && soort !== 'salto') return;
    f.vy = soort === 'salto' ? 6.6 : 5.6; f.hy = .01; f.doe = soort === 'salto' ? 'salto' : 'sprong'; f.tot = 2; if (soort === 'salto') f.rx = .01; if (!zacht) geluid[soort === 'salto' ? 'salto' : 'sprong']();
  }
  // wie voorstaat draagt de kroon
  let kroon = null, kroonOp = null; function zetKroon(f) { if (f && (!f.fig || f.wordt)) f = null; if (f === kroonOp) return; if (kroon) kroon.removeFromParent(); kroonOp = f; if (!f) return; if (!kroon) kroon = maakHoed(THREE, 'kroon'); const h = f.fig.hoed || { y: .2, z: 0, s: 1 }; kroon.position.set(0, h.y, h.z); kroon.scale.setScalar(h.s * 1.15); f.fig.pak.getObjectByName('hoofd').add(kroon); f.pv = 3; geluid.sleutel(7); }
  const kop = () => { const l = zaal.aan().sort((a, b) => b.punten - a.punten); return l.length > 1 && l[0].punten > l[1].punten ? l[0] : null; };
  function namen() {
    const n = $('.tv-namen'); for (const f of rij()) { if (!f.bord) { f.bord = document.createElement('div'); f.bord.className = 'tv-naam k' + f.sp.nr; f.bord.innerHTML = '<div class="tv-wolk" hidden></div><b></b><span></span>'; n.append(f.bord); f.bord.querySelector('b').textContent = f.sp.naam; } f.bord.classList.toggle('slaapt', !f.sp.aan); f.bord.querySelector('span').textContent = f.merk || (schermSpel ? `${f.sp.punten} punten` : f.sp === baas() ? 'Kiest het spel' : 'Doet mee'); f.bord.classList.toggle('klaar', !!f.merk); f.bord.classList.toggle('voor', kroonOp === f); }
    for (const b of [...n.children]) if (![...figuren.values()].some((f) => f.bord === b)) b.remove();
  }

  /* ---------- de regie die een spel krijgt ---------- */
  let schermSpel = null, spelNu = null, laadt = false, roepKlok = 0, ere = null, standT = null;
  const vlak = $('.tv-vlak'), baas = () => zaal.aan().sort((a, b) => a.nr - b.nr)[0];
  const t = {
    THREE, geluid, spelers: () => zaal.aan().sort((a, b) => a.nr - b.nr), iedereen: () => [...zaal.spelers].sort((a, b) => a.nr - b.nr), zet: (sp, stand) => zaal.zet(sp, stand), allen: (f) => t.spelers().forEach((sp, i) => zaal.zet(sp, f(sp, i))),
    vlak(html, soort = '') { vlak.className = 'tv-vlak ' + soort; vlak.innerHTML = html; return vlak; }, $: (s) => vlak.querySelector(s),
    doe(sp, houding, tijd = 2) { const f = figuren.get(sp); if (f) { f.doe = houding; f.tot = tijd; } },
    merk(sp, tekst = '') { const f = figuren.get(sp); if (f) { f.merk = tekst; namen(); } }, merkWeg() { figuren.forEach((f) => { f.merk = ''; }); namen(); },
    // figuur van een speler, om er in een spel iets mee te doen (ex hierboven). vrij() zet alles weer recht
    fig: (sp) => figuren.get(sp), vonkBij(sp, n = 20, o = {}, hoog = 1) { const f = figuren.get(sp); if (f) vonkjes(n, f.houder.position.x, f.houder.position.y + hoog, Z + .3, { kleur: 0xffc040, kracht: 3, spreid: 4, op: 4, maat: .08, ...o }); }, toneel, Z, S: wereld.S,
    vrij() { figuren.forEach((f) => { Object.assign(f.ex, ruw()); f.bezet = false; }); }, gebaar, kroon() { const k = kop(); zetKroon(k ? figuren.get(k) : null); namen(); }, stand: (kop, onder) => tussenstand(kop, onder), standKlaar: () => !standT || standT.t > 4.2, erepodium: (o) => erepodium(o), podiumWeg: () => eindWeg(),
    punten(sp, p) { sp.punten += p; namen(); const f = figuren.get(sp); if (!p || !f || !f.bord) return; const e = document.createElement('em'); e.textContent = (p > 0 ? '+' : '−') + Math.abs(p); if (p < 0) e.className = 'min'; f.bord.append(e); setTimeout(() => e.remove(), 1500); },
    wolk(sp, tekst, tijd = 2600) { const f = figuren.get(sp); if (!f || !f.bord) return; const w = f.bord.querySelector('.tv-wolk'); w.textContent = tekst; w.hidden = false; clearTimeout(f.wk); f.wk = setTimeout(() => { w.hidden = true; }, tijd); },
    vonk(sp) { const f = figuren.get(sp); if (f) vonkjes(34, f.houder.position.x, 1.6 + f.houder.position.y, Z, { kleur: 0xffc040, kracht: 3, spreid: 4, op: 4, maat: .08 }); },
    roep(tekst, ms = 1500) { const e = $('.tv-roep'); e.textContent = tekst; e.classList.remove('aan'); void e.offsetWidth; e.style.animationDuration = ms + 'ms'; e.classList.add('aan'); clearTimeout(roepKlok); roepKlok = setTimeout(() => e.classList.remove('aan'), ms); },
    klaar: () => uitslag(), lobby: () => lobby(),
    // voor spellen met een eigen 3D-beeld. leen = het figuur van een speler meenemen, terug = weer op zijn plek zetten
    podium: { r, scene, wereld, el, kalm, code, lus, kleur: (nr) => EDITIE.spelers[nr].kleur, sein: (sp, i) => zaal.sein(sp, i), schaduw(aan) { const k = aan && kw > 0; if (zon.castShadow !== k) zon.castShadow = k; },
      klaar: (sp) => { const f = figuren.get(sp); return !!f && !!f.fig && !f.wordt; }, leen(sp) { const f = figuren.get(sp); if (!f || !f.fig) return null; if (f.wordt) { f.wordt.klaar(); f.wordt = null; f.klaar(); f.fig.pak.visible = true; f.tol.rotation.y = 0; f.tol.position.y = .95; } f.geleend = true; return f; },
      terug(f) { f.geleend = false; if (f.weg) { f.houder.removeFromParent(); f.krul.userData.weg(); f.fig.opruimen(); } } },
  };

  /* ---------- lobby, een spel starten en de uitslag ---------- */
  const link = linkMee(code), qr = qrSvg(link); let gastheer = null;
  function lobby() {
    if (spelNu && spelNu.sluit) spelNu.sluit(); schermSpel = null; spelNu = null; eindWeg(); t.vrij(); zetKroon(null); t.merkWeg(); const l = zaal.aan(), b = baas();
    if (!vlak.classList.contains('lobby')) t.vlak(`<div class="tv-kaart tv-lobby"><h1>Doe mee!</h1><div class="tv-qr">${qr}</div><p>Scan de code met de camera van je telefoon.</p></div><div class="tv-kiest"><h2></h2><p></p></div>`, 'lobby');
    t.$('.tv-kiest h2').textContent = l.length ? `${b.naam} kiest een spel` : 'Wie speelt er mee?'; t.$('.tv-kiest p').textContent = l.length > 3 ? 'De ploeg is compleet!' : l.length === 1 ? 'Er kunnen nog drie spelers bij.' : l.length ? `Er ${l.length === 3 ? 'kan nog één speler' : 'kunnen nog twee spelers'} bij.` : 'Met één tot vier telefoons.';
    menu(); gastvrij();
  }
  // zolang er niemand is, staat het bolletje te zwaaien
  function gastvrij() { const wil = !figuren.size; if (wil && !gastheer) { const g = gastheer = { hou: new THREE.Group(), b: null, t: 0 }; toneel.add(g.hou); maakBolletje(THREE).then((b) => { if (gastheer !== g) return b.opruimen(); g.b = b; b.pak.scale.setScalar(1.5); g.hou.add(b.pak); }); } else if (!wil && gastheer) { gastheer.hou.removeFromParent(); if (gastheer.b) gastheer.b.opruimen(); gastheer = null; } }
  function menu() { const b = baas(), l = zaal.aan(); t.allen((sp) => sp === b ? { s: 'menu', kop: 'Kies een spel', gebaar: 1, spellen: SPELLEN.map((q) => ({ id: q.id, naam: q.naam, wat: l.length < q.min ? `Vanaf ${q.min} spelers` : q.wat, kan: l.length >= q.min })).sort((x, y) => y.kan - x.kan) } : { s: 'wacht', kop: 'Je doet mee!', tekst: `${b.naam} kiest het spel. Laat je draak alvast iets doen.` }); }
  async function speel(id) {
    const q = SPELLEN.find((x) => x.id === id); if (!q || laadt || zaal.aan().length < q.min) return; laadt = true; schermSpel = q; eindWeg(); zaal.spelers.filter((sp) => !sp.aan).forEach((sp) => zaal.haalWeg(sp)); zaal.spelers.forEach((sp) => { sp.punten = sp.vorig = 0; }); zetKroon(null); t.vrij(); t.merkWeg(); t.allen(() => ({ s: 'wacht', kop: q.naam, tekst: 'Kijk op de tv.', laad: id }));
    t.vlak(`<div class="tv-kaart tv-kies"><h1>${esc(q.naam)}</h1><p>${esc(q.wat)}</p></div>`);
    try { const maak = await q.laad(); geluid.poort(); if (zaal.aan().length < q.min) lobby(); else { t.vlak(''); spelNu = maak(t); } } catch (e) { console.warn(e); lobby(); } finally { laadt = false; }
  }

  /* ---------- tussenstand: eerst hoe het was, dan schuift iedereen naar zijn nieuwe plek ---------- */
  function tussenstand(titel = 'Tussenstand', onder = '') {
    const l = t.iedereen(), op = (g) => [...l].sort((a, b) => g(b) - g(a) || a.nr - b.nr), oud = op((sp) => sp.vorig || 0), nieuw = op((sp) => sp.punten), top = Math.max(1, ...l.map((sp) => sp.punten));
    t.vlak(`<div class="tv-kaart tv-stand" style="--n:${l.length}"><h1>${esc(titel)}</h1><div class="tv-rijen">${l.map((sp) => `<div class="k${sp.nr}"><i></i><b>${esc(sp.naam)}</b><em></em><span></span></div>`).join('')}</div><p>${esc(onder)}</p></div>`, 'stand');
    const rijen = [...vlak.querySelectorAll('.tv-rijen>div')].map((el, i) => ({ el, sp: l[i], van: l[i].vorig || 0, naar: l[i].punten, a: oud.indexOf(l[i]), b: nieuw.indexOf(l[i]) })); standT = { t: 0, rijen, top, fase: 0 }; rijen.forEach((q) => zetRij(q, 0, q.a)); l.forEach((sp) => { sp.vorig = sp.punten; });
  }
  const zetRij = (q, k, nr) => { const p = Math.round(q.van + (q.naar - q.van) * k); q.el.querySelector('span').textContent = p; q.el.querySelector('i').style.transform = `scaleX(${(p / standT.top).toFixed(3)})`; q.el.style.transform = `translateY(${nr * 100}%)`; q.el.querySelector('em').textContent = nr < q.a ? `+${q.a - nr}` : ''; };
  function standStap(dt) {
    const s = standT; if (!s.rijen[0] || !s.rijen[0].el.isConnected) { standT = null; return; } s.t += dt; const k = klem((s.t - .7) / 1.3), z = k * k * (3 - 2 * k); if (s.fase < 2) s.rijen.forEach((q) => zetRij(q, z, s.fase ? q.b : q.a)); if (s.t < 2 && s.t > .7 && Math.floor(s.t * 14) !== Math.floor((s.t - dt) * 14)) geluid.trom(k);
    if (!s.fase && s.t > 1.5) { s.fase = 1; if (s.rijen.some((q) => q.b !== q.a)) geluid.turbo(); } if (s.fase === 1 && k === 1) { s.fase = 2; s.rijen.forEach((q) => { zetRij(q, 1, q.b); if (q.b < q.a) gebaar(q.sp, 'salto'); else if (!q.b) t.doe(q.sp, 'juich', 2); }); t.kroon(); }
  }

  /* ---------- het podium. rij = [{ sp, plaats, tekst }] met de winnaar vooraan, plek = { x, y, z, h } als het niet op het eiland is ---------- */
  function erepodium({ rij: l, kop: titel, plek: p, af }) {
    if (ere) ere.weg(); standT = null; t.vrij(); el.querySelectorAll('.tv-wolk').forEach((w) => { w.hidden = true; }); l = l.map((q) => ({ ...q, f: figuren.get(q.sp) })).filter((q) => q.f); if (!l.length) return af && af();
    if (p) { toneel.rotation.y = p.h; toneel.position.set(p.x - Math.sin(p.h) * Z, p.y, p.z - Math.cos(p.h) * Z); } else { toneel.position.set(0, 0, 0); toneel.rotation.y = 0; } toneel.updateMatrixWorld(); zetKroon(null); t.merkWeg();
    l.forEach((q, i) => { q.f.naar = podiumPlek(i, l.length); q.kleur = EDITIE.spelers[q.sp.nr].kleur; q.f.merk = ' '; }); figuren.forEach((f) => { if (!l.some((q) => q.f === f)) f.naar = 9; }); namen();
    t.vlak(`<div class="tv-uit"><h1>${l.length > 1 ? 'En de winnaar is…' : 'Klaar!'}</h1></div>`, 'eind');
    ere = maakErepodium(THREE, { S: wereld.S, toneel, Z, l, geluid,
      gestopt(i) { const q = l[i]; q.f.merk = q.tekst; namen(); q.f.pv = 3.5; if (q.plaats > 1) t.doe(q.sp, q.plaats === l.at(-1).plaats && l.length > 2 ? 'sip' : 'juich', q.plaats === 2 ? 2 : 60); },
      af() { const e = t.$('.tv-uit'); if (e) { e.innerHTML = `<h1 class="goud">${esc(titel)}</h1>`; } geluid.record(); l.filter((q) => q.plaats === 1).forEach((q) => { t.doe(q.sp, 'juich', 1e6); t.vonk(q.sp); }); const w = l.filter((q) => q.plaats === 1); if (w.length === 1 && l.length > 1) { zetKroon(w[0].f); namen(); } if (af) af(); } });
  }
  function eindWeg() { standT = null; if (ere) { ere.weg(); ere = null; } toneel.position.set(0, 0, 0); toneel.rotation.y = 0; toneel.updateMatrixWorld(); figuren.forEach((f) => { f.naar = null; f.vloer = 0; f.tot = 0; }); }

  let eind = null; const uitslagTel = () => { const b = baas(); if (eind) t.allen((sp) => { const p = eind.plaats.get(sp); return { s: 'uitslag', kop: !p ? 'Je doet mee!' : !eind.samen ? 'Klaar!' : p === 1 ? 'Gewonnen!' : `Je bent ${p}e`, tekst: p ? `${sp.punten} punten` : 'Met het volgende spel speel je mee.', sfeer: p === 1 && eind.samen ? 'goed' : '', knoppen: sp === b ? [[eind.id, 'Nog een keer'], ['lobby', 'Ander spel']] : [], onder: sp === b ? '' : `${b.naam} kiest wat jullie nu doen.` }; }); };
  function uitslag() {
    if (spelNu && spelNu.sluit) spelNu.sluit(); spelNu = null; eind = null; const q = schermSpel, l = t.iedereen().filter((sp) => sp.aan || sp.punten > 0).sort((a, b) => b.punten - a.punten); if (!l.length) return lobby(); const plaats = new Map(l.map((sp) => [sp, 1 + l.filter((x) => x.punten > sp.punten).length])), eerst = l.filter((sp) => plaats.get(sp) === 1);
    t.allen(() => ({ s: 'wacht', kop: l.length > 1 ? 'Wie wint er?' : 'Klaar!', tekst: 'Kijk op de tv.', stil: 1 }));
    erepodium({ rij: l.map((sp) => ({ sp, plaats: plaats.get(sp), tekst: `${sp.punten} punten` })), kop: l.length < 2 ? `${l[0].punten} punten` : eerst.length > 1 ? 'Gelijkspel!' : `${eerst[0].naam} wint!`, af() { eind = { id: q.id, plaats, samen: l.length > 1 }; uitslagTel(); } });
  }
  const zaal = maakZaal(code, { kleur: (nr) => EDITIE.spelers[nr].kleur,
    baas, bezig: () => !!spelNu || laadt, gebaar(sp, e) { if (!spelNu || !spelNu.stil) gebaar(sp, e); }, stop(sp) { if (sp === baas() && spelNu) { geluid.weg(); lobby(); } },
    nieuw(sp) { komt(sp); if (schermSpel && !spelNu && !laadt && eind) uitslagTel(); if (spelNu) { zaal.zet(sp, { s: 'wacht', kop: 'Je doet mee!', tekst: 'Zo komt de volgende ronde.' }); spelNu.wissel(sp, true); } },
    terug(sp) { namen(); if (spelNu) return spelNu.wissel(sp, true); if (!schermSpel) lobby(); else if (!laadt) uitslagTel(); },
    weg(sp) { namen(); if (spelNu) spelNu.wissel(sp, false); else if (!schermSpel) lobby(); else if (!laadt && zaal.aan().length) uitslagTel(); }, op: gaat,
    doe(sp, d) { if (spelNu) return spelNu.doe(sp, d); if (sp !== baas() || laadt || (schermSpel && !eind)) return; if (d.id === 'lobby') lobby(); else speel(d.id); }, lijn(sp, d) { if (spelNu && spelNu.lijn) spelNu.lijn(sp, d); }, rtc(sp, i) { if (spelNu && spelNu.rtc) spelNu.rtc(sp, i); },
    stand(w) { $('.tv-lijn').hidden = w === 'open'; }
  });
  lobby();

  /* ---------- beeld ---------- */
  let kw = 3, raf = 0, vorig = 0, traag = .016, beelden = 0, tijd = 0, dicht = false, sfeer = 0, sfeerN = 0; const ratio = () => Math.min(devicePixelRatio, [1, 1, 1.25, 1.5][kw]);
  function maat() { const b = el.clientWidth || 1, h = el.clientHeight || 1; r.setPixelRatio(ratio()); r.setSize(b, h, false); wereld.maat(b, h, ratio()); cam.aspect = b / h; if (cam.view) cam.clearViewOffset(); schuif = 0; cam.updateProjectionMatrix(); }
  function stap(dt) {
    dt = Math.min(dt, .05); tijd += dt; if (ere) ere.stap(dt); if (standT) standStap(dt); figuren.forEach((f) => figStap(f, dt)); if (gastheer && gastheer.b) { gastheer.t += dt; gastheer.b.stap(dt, gastheer.t % 6 < 3.4 ? 'hallo' : 'wacht'); } if (spelNu) spelNu.stap(dt); wereld.stap(dt, spelNu && spelNu.midden || midden);
    if ((sfeer -= dt) <= 0) { sfeer = .62; if (!spelNu && (sfeerN * 7) % 5 < 3) geluid.sfeer(sfeerN); sfeerN++; }
  }
  // de camera schuift rustig naar het beeld dat nu past: links de code en rechts de ploeg, een spel, of het podium
  const oog = [0, 2, 7.6, 2.34, 0], nuO = [...oog]; let vorigT = 0, lookT = 0, schuif = 0;   // laatste getal = zoveel van het beeld schuift alles naar rechts
  function kader() {
    const doel = ere ? [0, 2.2, ere.klaar ? 7.9 : 7.7, 2.5, 0] : !schermSpel ? [0, 1.95, 7.7, 2.2, .183] : oog, dt = klem(tijd - vorigT, 0, .1), k = tijd - vorigT > .8 || !vorigT ? 1 : na(3, dt); vorigT = tijd; for (let i = 0; i < 5; i++) nuO[i] += (doel[i] - nuO[i]) * k; lookT = kalm ? 0 : Math.sin(tijd * .13);
    cam.position.set(nuO[0] + lookT * .4, nuO[1], Z + nuO[2]).applyMatrix4(toneel.matrixWorld); v.set(lookT * .1, nuO[3], Z).applyMatrix4(toneel.matrixWorld); cam.lookAt(v); cam.fov = 46; const b = el.clientWidth || 1, h = el.clientHeight || 1; if (Math.abs(nuO[4] - schuif) > .0004 || nuO[4] < .001 && schuif) { schuif = nuO[4] < .001 ? 0 : nuO[4]; if (schuif) cam.setViewOffset(b, h, -schuif * b, 0, b, h); else cam.clearViewOffset(); } cam.updateMatrixWorld(); wereld.teken(0);
  }
  function teken() {
    if (dicht || spelNu && spelNu.teken && spelNu.teken()) return; kader();
    const b = el.clientWidth, h = el.clientHeight, bordY = ere ? -.38 : -.12; figuren.forEach((f) => { if (!f.bord) return; v.set(f.x, bordY, Z).applyMatrix4(toneel.matrixWorld).project(cam); f.bord.style.transform = `translate(-50%,0) translate(${(v.x * .5 + .5) * b}px,${Math.min((.5 - v.y * .5) * h, h * .885)}px)`; });
  }
  function beeld(nu) { if (dicht) return; raf = requestAnimationFrame(beeld); const dt = (nu - vorig) / 1000; vorig = nu; if (dt <= 0) return; if (dt < .2 && ++beelden > 60) { traag = traag * .96 + dt * .04; if (traag > .0245 && kw > 0) { kw--; beelden = 0; traag = .016; wereld.kwaliteit(kw); maat(); } } stap(dt); teken(); }
  addEventListener('resize', maat); maat(); stap(.001); teken(); $('.tv-laad').classList.add('weg'); if (lus) raf = requestAnimationFrame((n) => { vorig = n; beeld(n + .01); });
  return { code, stap, teken, t, zaal, wek: () => { geluid.wek(); if (spelNu && spelNu.wek) spelNu.wek(); }, get spel() { return spelNu; }, staat: () => ({ spel: schermSpel && schermSpel.id, bezig: !!spelNu, binnen: spelNu && spelNu.staat ? spelNu.staat() : null, spelers: zaal.spelers.map((q) => ({ naam: q.naam, nr: q.nr, aan: q.aan, punten: q.punten, s: q.stand.s })) }), info: () => r.info.render, sluit() { dicht = true; eindWeg(); if (spelNu && spelNu.sluit) spelNu.sluit(); cancelAnimationFrame(raf); removeEventListener('resize', maat); zaal.sluit(); wereld.opruimen(); r.dispose(); el.remove(); } };
}

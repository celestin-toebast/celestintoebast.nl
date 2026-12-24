// Het tv-scherm: het eiland op de tv, met 1 tot 4 telefoons als bediening. tv/index.html roept start() aan.
// tv-lijn.js = verbinding, tv-quiz.js, tv-teken.js en tv-kart.js = de spellen, tv-mee.js = wat er op de telefoon staat. Nieuw spel = een regel in SPELLEN plus een bestand.
// Een spel is maak(t) -> { stap(dt), doe(speler, keuze), lijn(speler, stuk), wissel() }. t = de regie hieronder.
// Mag ook: teken() (tekent zelf het hele beeld, geeft true als dat gelukt is), midden (plek van het licht), rtc(speler, sein), wek() en sluit().
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url));
const [{ THREE, maakPodium, maakKrul }, W, { PERSONAGES, EDITIES, maakBolletje }, { maakVerandering }, { POORTEN, maakGeluid, lichteSchaduw }, { maakZaal, linkMee, PLEKKEN }, { kan, nieuweCode }, { qrSvg }] = await Promise.all(['./stip3d.js', './plein-wereld.js', './personages.js', './plein-wordt.js', './plein.js', './tv-lijn.js', './samen.js', './qr.js'].map(haal));
await new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./tv.css' + V, import.meta.url); l.onload = l.onerror = ok; document.head.append(l); });

export const SPELLEN = [
  { id: 'quiz', naam: 'Drakenquiz', wat: 'Twaalf vragen, iedereen antwoordt tegelijk', min: 1, laad: async () => (await haal('./tv-quiz.js')).quiz },
  { id: 'teken', naam: 'Teken en raad', wat: 'Eén tekent op de telefoon, de rest raadt', min: 2, laad: async () => (await haal('./tv-teken.js')).teken },
  { id: 'kart', naam: 'Drakenkart', wat: 'Racen met auto’s en motoren, je telefoon is het stuur', min: 1, laad: async () => (await haal('./tv-kart.js')).kart }
];
const EDITIE = EDITIES.draken, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), na = (k, dt) => 1 - Math.exp(-dt * k), Z = 6.4;
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function start({ ouder = document.body, lus = true, code = nieuweCode() } = {}) {
  if (!kan()) throw new Error('geen verbinding ingesteld');
  const el = document.createElement('div'); el.className = 'tv'; el.innerHTML = '<div class="tv-vlak"></div><div class="tv-namen"></div><div class="tv-roep" aria-live="polite"></div><div class="tv-lijn" hidden>Verbinding zoeken…</div><div class="tv-laad">Het eiland komt eraan…</div>'; EDITIE.spelers.forEach((q, i) => el.style.setProperty('--k' + i, q.kleur)); ouder.append(el);
  const $ = (s) => el.querySelector(s), kalm = matchMedia('(prefers-reduced-motion: reduce)').matches; await new Promise((ok) => setTimeout(ok, 30));
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; el.prepend(r.domElement);
  const { scene, zon, vloer } = maakPodium(r); scene.remove(vloer); const cam = new THREE.PerspectiveCamera(46, 16 / 9, .15, 420), geluid = maakGeluid(), wereld = W.maakWereld(THREE, { r, scene, cam, zon, poorten: POORTEN, grond: W.maakGrond(POORTEN) });
  wereld.sleutels.forEach((s) => { s.visible = false; }); wereld.voet.visible = false;

  /* ---------- de spelers op het eiland. Iedereen komt binnen als Stip en wordt dan een draak in zijn eigen kleur ---------- */
  const figuren = new Map(), midden = new THREE.Vector3(0, 1, Z), v = new THREE.Vector3();
  async function komt(sp) {
    const f = { sp, houder: new THREE.Group(), tol: new THREE.Group(), x: 0, doe: 'wacht', tot: 0, weg: false, wordt: null }; figuren.set(sp, f); f.tol.position.y = .95; f.houder.add(f.tol); f.x = f.houder.position.x = plek(sp); f.houder.position.z = Z; scene.add(f.houder); namen(); if (!schermSpel) lobby();
    const [b, d] = await Promise.all([maakBolletje(THREE), PERSONAGES[EDITIE.spelers[sp.nr].wie].laad(THREE)]); lichteSchaduw(d); if (EDITIE.spelers[sp.nr].stijl) d.pas(EDITIE.spelers[sp.nr].stijl, true); const k = maakKrul(); k.position.set(0, d.krul.y, d.krul.z); k.scale.setScalar(d.krul.s); k.userData.rx = d.krul.rx || 0; d.pak.getObjectByName('hoofd').add(k); f.krul = k; f.fig = d;
    for (const q of [b, d]) { q.pak.position.y = -.95; f.tol.add(q.pak); } b.stap(0, 'hallo'); d.pak.visible = false; geluid.sprong(); f.wordt = maakVerandering(THREE, { soort: 'aan', van: b, naar: d, tol: f.tol, vonk: wereld.vonk, plek: () => f.houder.position, geluid, kalm }); f.klaar = () => { f.tol.remove(b.pak); b.opruimen(); };
  }
  const rij = () => [...figuren.values()].filter((f) => !f.weg).sort((a, b) => a.sp.nr - b.sp.nr), plek = (sp) => { const l = rij().map((f) => f.sp); if (!l.includes(sp)) l.push(sp); return (l.indexOf(sp) - (l.length - 1) / 2) * 2.35; };
  function gaat(sp) { const f = figuren.get(sp); if (!f || f.weg) return; f.weg = true; if (f.geleend) { figuren.delete(sp); namen(); return; } geluid.weg(); wereld.vonk(30, f.houder.position.x, 1, Z, { kleur: 0xffb040, spreid: 5, op: 3, maat: .09 }); scene.remove(f.houder); if (f.wordt) { f.wordt.klaar(); f.klaar(); } if (f.fig) { f.krul.userData.weg(); f.fig.opruimen(); } figuren.delete(sp); namen(); }
  function figStap(f, dt) {
    if (f.geleend) { if (f.krul) f.krul.userData.stap(dt); return; }   // zit in een kart, het spel beweegt hem
    f.x += (plek(f.sp) - f.x) * na(4, dt); f.houder.position.x = f.x; f.tot -= dt; if (f.tot <= 0 && f.doe !== 'wacht') f.doe = 'wacht';
    if (f.wordt) { const af = f.wordt.stap(dt); f.tol.rotation.y = Math.min(f.wordt.draai, Math.PI * 10); f.tol.position.y = .95 + f.wordt.y; if (af) { f.wordt.klaar(); f.wordt = null; f.klaar(); f.tol.rotation.y = 0; f.tol.position.y = .95; } }
    else if (f.fig) f.fig.stap(dt, f.sp.aan ? f.doe : 'sip', 0); if (f.krul) f.krul.userData.stap(dt);
  }
  function namen() {
    const n = $('.tv-namen'); for (const f of rij()) { if (!f.bord) { f.bord = document.createElement('div'); f.bord.className = 'tv-naam k' + f.sp.nr; f.bord.innerHTML = '<div class="tv-wolk" hidden></div><b></b><span></span>'; n.append(f.bord); f.bord.querySelector('b').textContent = f.sp.naam; } f.bord.classList.toggle('slaapt', !f.sp.aan); f.bord.querySelector('span').textContent = f.merk || (schermSpel ? `${f.sp.punten} punten` : f.sp === baas() ? 'Kiest het spel' : 'Doet mee'); f.bord.classList.toggle('klaar', !!f.merk); }
    for (const b of [...n.children]) if (![...figuren.values()].some((f) => f.bord === b)) b.remove();
  }

  /* ---------- de regie die een spel krijgt ---------- */
  let schermSpel = null, spelNu = null, laadt = false, roepKlok = 0;
  const vlak = $('.tv-vlak'), baas = () => zaal.aan().sort((a, b) => a.nr - b.nr)[0];
  const t = {
    THREE, geluid, spelers: () => zaal.aan().sort((a, b) => a.nr - b.nr), iedereen: () => [...zaal.spelers].sort((a, b) => a.nr - b.nr), zet: (sp, stand) => zaal.zet(sp, stand), allen: (f) => t.spelers().forEach((sp, i) => zaal.zet(sp, f(sp, i))),
    vlak(html, soort = '') { vlak.className = 'tv-vlak ' + soort; vlak.innerHTML = html; return vlak; }, $: (s) => vlak.querySelector(s),
    doe(sp, houding, tijd = 2) { const f = figuren.get(sp); if (f) { f.doe = houding; f.tot = tijd; } },
    merk(sp, tekst = '') { const f = figuren.get(sp); if (f) { f.merk = tekst; namen(); } }, merkWeg() { figuren.forEach((f) => { f.merk = ''; }); namen(); },
    punten(sp, p) { sp.punten += p; namen(); const f = figuren.get(sp); if (!p || !f || !f.bord) return; const e = document.createElement('em'); e.textContent = '+' + p; f.bord.append(e); setTimeout(() => e.remove(), 1500); },
    wolk(sp, tekst, tijd = 2600) { const f = figuren.get(sp); if (!f || !f.bord) return; const w = f.bord.querySelector('.tv-wolk'); w.textContent = tekst; w.hidden = false; clearTimeout(f.wk); f.wk = setTimeout(() => { w.hidden = true; }, tijd); },
    vonk(sp) { const f = figuren.get(sp); if (f) wereld.vonk(34, f.houder.position.x, 1.6, Z, { kleur: 0xffc040, kracht: 3, spreid: 4, op: 4, maat: .08 }); },
    roep(tekst, ms = 1500) { const e = $('.tv-roep'); e.textContent = tekst; e.classList.remove('aan'); void e.offsetWidth; e.style.animationDuration = ms + 'ms'; e.classList.add('aan'); clearTimeout(roepKlok); roepKlok = setTimeout(() => e.classList.remove('aan'), ms); },
    klaar: () => uitslag(), lobby: () => lobby(),
    // voor spellen met een eigen 3D-beeld. leen = het figuur van een speler meenemen, terug = weer op zijn plek zetten
    podium: { r, scene, wereld, el, kalm, code, lus, kleur: (nr) => EDITIE.spelers[nr].kleur, sein: (sp, i) => zaal.sein(sp, i), schaduw(aan) { const k = aan && kw > 0; if (zon.castShadow !== k) zon.castShadow = k; },
      klaar: (sp) => { const f = figuren.get(sp); return !!f && !!f.fig && !f.wordt; }, leen(sp) { const f = figuren.get(sp); if (!f || !f.fig) return null; if (f.wordt) { f.wordt.klaar(); f.wordt = null; f.klaar(); f.fig.pak.visible = true; f.tol.rotation.y = 0; f.tol.position.y = .95; } f.geleend = true; return f; },
      terug(f) { f.geleend = false; if (f.weg) { scene.remove(f.houder); f.krul.userData.weg(); f.fig.opruimen(); } } },
  };

  /* ---------- lobby, een spel starten en de uitslag ---------- */
  const link = linkMee(code), qr = qrSvg(link);
  function lobby() {
    if (spelNu && spelNu.sluit) spelNu.sluit(); schermSpel = null; spelNu = null; cam.fov = 46; cam.updateProjectionMatrix(); t.merkWeg(); const l = zaal.aan(), b = baas();
    t.vlak(`<div class="tv-kaart tv-lobby"><div class="tv-qr">${qr}</div><div><h1>Pak je telefoon</h1><p>Scan de code met de camera en vul je naam in. Inloggen hoeft niet.</p><p class="tv-wie">${!l.length ? 'Nog niemand doet mee.' : `<b>${esc(b.naam)}</b> kiest het spel op de telefoon.`}</p></div></div>`, 'lobby');
    menu();
  }
  function menu() { const b = baas(), l = zaal.aan(); t.allen((sp) => sp === b ? { s: 'menu', kop: 'Kies een spel', spellen: SPELLEN.map((q) => ({ id: q.id, naam: q.naam, wat: l.length < q.min ? `Vanaf ${q.min} spelers` : q.wat, kan: l.length >= q.min })) } : { s: 'wacht', kop: 'Je doet mee!', tekst: `${b.naam} kiest het spel.` }); }
  async function speel(id) {
    const q = SPELLEN.find((x) => x.id === id); if (!q || laadt || zaal.aan().length < q.min) return; laadt = true; zaal.spelers.filter((sp) => !sp.aan).forEach((sp) => zaal.haalWeg(sp)); zaal.spelers.forEach((sp) => { sp.punten = 0; }); schermSpel = q; t.merkWeg(); t.allen(() => ({ s: 'wacht', kop: q.naam, tekst: 'Kijk op de tv.' }));
    try { const maak = await q.laad(); geluid.poort(); if (zaal.aan().length < q.min) lobby(); else { t.vlak(''); spelNu = maak(t); } } catch (e) { console.warn(e); lobby(); } finally { laadt = false; }
  }
  function uitslag() {
    spelNu = null; const q = schermSpel, l = t.iedereen().sort((a, b) => b.punten - a.punten), top = l[0] ? l[0].punten : 0, eerst = l.filter((sp) => sp.punten === top), b = baas(); t.merkWeg(); geluid.record();
    t.vlak(`<div class="tv-kaart tv-eind"><h1>${l.length < 2 ? `${top} punten` : eerst.length > 1 ? 'Gelijkspel!' : `${esc(eerst[0].naam)} wint!`}</h1>${l.length < 2 ? '' : `<ol>${l.map((sp) => `<li class="k${sp.nr}"><i></i><b>${esc(sp.naam)}</b><span>${sp.punten}</span></li>`).join('')}</ol>`}</div>`, 'eind');
    l.forEach((sp) => { t.doe(sp, eerst.includes(sp) ? 'juich' : 'wacht', 8); if (eerst.includes(sp)) t.vonk(sp); });
    const plekVan = (sp) => 1 + l.filter((x) => x.punten > sp.punten).length; t.allen((sp) => ({ s: 'uitslag', kop: l.length < 2 ? 'Klaar!' : eerst.includes(sp) ? 'Gewonnen!' : `Je bent ${plekVan(sp)}e`, tekst: `${sp.punten} punten`, knoppen: sp === b ? [[q.id, 'Nog een keer'], ['lobby', 'Ander spel']] : [], onder: sp === b ? '' : `${b ? b.naam : 'De ander'} kiest wat jullie nu doen.` }));
  }
  const zaal = maakZaal(code, { kleur: (nr) => EDITIE.spelers[nr].kleur,
    nieuw(sp) { komt(sp); if (spelNu) { zaal.zet(sp, { s: 'wacht', kop: 'Je doet mee!', tekst: 'Zo komt de volgende ronde.' }); spelNu.wissel(sp, true); } },
    terug(sp) { namen(); if (spelNu) return spelNu.wissel(sp, true); if (!schermSpel) lobby(); else uitslag(); },
    weg(sp) { namen(); if (spelNu) spelNu.wissel(sp, false); else if (!schermSpel) lobby(); else if (zaal.aan().length) uitslag(); }, op: gaat,
    doe(sp, d) { if (spelNu) return spelNu.doe(sp, d); if (sp !== baas()) return; if (d.id === 'lobby') lobby(); else speel(d.id); }, lijn(sp, d) { if (spelNu && spelNu.lijn) spelNu.lijn(sp, d); }, rtc(sp, i) { if (spelNu && spelNu.rtc) spelNu.rtc(sp, i); },
    stand(w) { $('.tv-lijn').hidden = w === 'open'; }
  });
  lobby();

  /* ---------- beeld ---------- */
  let kw = 3, raf = 0, vorig = 0, traag = .016, beelden = 0, tijd = 0, dicht = false, sfeer = 0, sfeerN = 0; const ratio = () => Math.min(devicePixelRatio, [1, 1, 1.25, 1.5][kw]);
  function maat() { const b = el.clientWidth || 1, h = el.clientHeight || 1; r.setPixelRatio(ratio()); r.setSize(b, h, false); wereld.maat(b, h, ratio()); cam.aspect = b / h; cam.updateProjectionMatrix(); }
  function stap(dt) {
    dt = Math.min(dt, .05); tijd += dt; figuren.forEach((f) => figStap(f, dt)); if (spelNu) spelNu.stap(dt); wereld.stap(dt, spelNu && spelNu.midden || midden);
    if ((sfeer -= dt) <= 0) { sfeer = .62; if (!spelNu && (sfeerN * 7) % 5 < 3) geluid.sfeer(sfeerN); sfeerN++; }
  }
  function teken() {
    if (dicht || spelNu && spelNu.teken && spelNu.teken()) return; const s = kalm ? 0 : Math.sin(tijd * .13); cam.position.set(s * .4, 2.0, Z + 7.6); cam.lookAt(s * .1, 2.34, Z); cam.updateMatrixWorld(); wereld.teken(0);
    const b = el.clientWidth, h = el.clientHeight; figuren.forEach((f) => { if (!f.bord) return; v.set(f.houder.position.x, -.12, Z).project(cam); f.bord.style.transform = `translate(-50%,0) translate(${(v.x * .5 + .5) * b}px,${(.5 - v.y * .5) * h}px)`; });
  }
  function beeld(nu) { if (dicht) return; raf = requestAnimationFrame(beeld); const dt = (nu - vorig) / 1000; vorig = nu; if (dt <= 0) return; if (dt < .2 && ++beelden > 60) { traag = traag * .96 + dt * .04; if (traag > .0245 && kw > 0) { kw--; beelden = 0; traag = .016; wereld.kwaliteit(kw); maat(); } } stap(dt); teken(); }
  addEventListener('resize', maat); maat(); stap(.001); teken(); $('.tv-laad').classList.add('weg'); if (lus) raf = requestAnimationFrame((n) => { vorig = n; beeld(n + .01); });
  return { code, stap, teken, t, zaal, wek: () => { geluid.wek(); if (spelNu && spelNu.wek) spelNu.wek(); }, get spel() { return spelNu; }, staat: () => ({ spel: schermSpel && schermSpel.id, bezig: !!spelNu, binnen: spelNu && spelNu.staat ? spelNu.staat() : null, spelers: zaal.spelers.map((q) => ({ naam: q.naam, nr: q.nr, aan: q.aan, punten: q.punten, s: q.stand.s })) }), info: () => r.info.render, sluit() { dicht = true; if (spelNu && spelNu.sluit) spelNu.sluit(); cancelAnimationFrame(raf); removeEventListener('resize', maat); zaal.sluit(); wereld.opruimen(); r.dispose(); el.remove(); } };
}

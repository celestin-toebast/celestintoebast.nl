// Drakenkart op de tv: 1 tot 4 spelers, ieder een eigen stuk van het scherm, de telefoon is het stuur. Computerspelers vullen aan tot acht karts.
// Regels, beeld en scherm zijn dezelfde als op de telefoon (kart-regels.js, kart-beeld.js, kart-scherm.js). Sturen gaat via tv-snel.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url));
const [{ BANEN, KLASSEN, PUNTEN, RONDEN, maakKartRace }, { maakKartBeeld }, { STIJL, tijdLang, maakHud, maakKaart, geluidBij, maakMotor }, { snelTv }, { esc }, { WAGENS, WAGENLIJST }] = await Promise.all(['./kart-regels.js', './kart-beeld.js', './kart-scherm.js', './tv-snel.js', './tv.js', './kart-wagens.js'].map(haal));
const HULP = .62, kleurVan = (k) => typeof k === 'string' ? k : '#' + k.toString(16).padStart(6, '0'), wachtEven = (ms) => new Promise((ok) => setTimeout(ok, ms));
// de stukken van het scherm: [links, onder, breedte, hoogte] als deel van het geheel
const VAKKEN = [[], [[0, 0, 1, 1]], [[0, 0, .5, 1], [.5, 0, .5, 1]], [[0, .5, .5, .5], [.5, .5, .5, .5], [0, 0, .5, .5]], [[0, .5, .5, .5], [.5, .5, .5, .5], [0, 0, .5, .5], [.5, 0, .5, .5]]], LETTER = [0, 2.9, 2.5, 2, 2];

export function kart(t) {
  const { THREE } = t, P = t.podium, laag = document.createElement('div'), motor = maakMotor(t.geluid), om = new THREE.Vector3(), plekken = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], cams = [0, 1, 2, 3].map((i) => { const c = new THREE.PerspectiveCamera(58, 1, .15, 420); c.userData.nr = i; return c; });
  laag.className = 'tv-race'; laag.innerHTML = `<style>${STIJL}</style>`; P.el.append(laag); P.el.classList.add('racet'); motor.wek();
  let podiumT = 0, kb = null, fase = 'laden', race = null, rij = [], huds = [], kaart = null, lijst = null, keus = { baan: 0, klasse: 1, beker: false }, nr = 0, stand = new Map(), eind = 0, klaarT = 0, geluidje = () => {}, dood = false, tel = 0, stapT = 0;
  const invoer = new Map(), leegIn = () => ({ stuur: 0, drift: false, truc: false, ding: false, t: 0, n: null }), snel = snelTv({ code: P.code, sein: P.sein, binnen(sp, d) { const i = invoer.get(sp) || leegIn(); invoer.set(sp, i); i.stuur = Math.max(-1, Math.min(1, d[1] / 100 || 0)); i.drift = !!d[2]; if (i.n) { if (d[3] !== i.n[0]) i.truc = true; if (d[4] !== i.n[1]) i.ding = true; } i.n = [d[3], d[4]]; i.t = performance.now(); } });
  const baas = () => t.spelers()[0], baanNr = () => keus.beker ? nr : keus.baan, laatste = () => !keus.beker || nr >= BANEN.length - 1, naam = (q) => q.mens ? rij[q.nr].sp.naam : q.wie.naam;

  /* ---------- kiezen op de telefoon van de baas ---------- */
  const kaartje = (kop, tekst) => t.vlak(`<div class="tv-kaart tv-kies"><h1>${kop}</h1><p>${tekst}</p></div>`);
  function kies(stap = 'baan') {
    if (!kb) return; fase = stap; const b = baas(); if (!b) return; if (stap === 'baan') keus = { ...keus, beker: false }; const kop = stap === 'baan' ? 'Welke baan?' : 'Hoe snel?';
    kaartje('Drakenkart', `<b>${esc(b.naam)}</b> kiest ${stap === 'baan' ? 'de baan' : 'de snelheid'} op de telefoon.`);
    const l = stap === 'baan' ? [...BANEN.map((q, i) => ({ id: 'b' + i, naam: q.naam, wat: q.wat, kan: true })), { id: 'beker', naam: 'Beker', wat: 'Alle drie de banen, met punten', kan: true }] : KLASSEN.map((q, i) => ({ id: 'k' + i, naam: q.naam, wat: q.wat, kan: true }));
    t.allen((sp) => sp === b ? { s: 'menu', kop, spellen: l } : { s: 'wacht', kop: 'Zo racen!', tekst: `${b.naam} kiest de baan en de snelheid. Houd je telefoon straks als een stuur vast, dwars of rechtop.` });
  }

  // iedereen kiest op de eigen telefoon een auto of motor. Is iedereen klaar, dan begint de race; na een halve minuut ook
  const wagens = new Map(), klaarMet = new Set(); let kiesT = 0;
  function garage() {
    if (!t.spelers().length) return kies(); fase = 'wagen'; kiesT = 30; klaarMet.clear(); garageStand(); t.allen(garageTel);
  }
  const garageTel = (sp) => klaarMet.has(sp) ? { s: 'wacht', kop: WAGENS[wagens.get(sp)].naam, tekst: 'Goede keuze! Zodra iedereen klaar is, begint de race.' } : { s: 'menu', kop: 'Kies je voertuig', spellen: WAGENLIJST.map((id) => ({ id, naam: WAGENS[id].naam, wat: WAGENS[id].wat, kan: true })) };
  const garageStand = () => kaartje('Kies je voertuig', t.spelers().filter((sp) => sp.aan).map((sp) => `<b>${esc(sp.naam)}</b>: ${klaarMet.has(sp) ? WAGENS[wagens.get(sp)].naam : 'kiest nog'}`).join('<br>'));
  function garageKlaar() { if (fase === 'wagen' && t.spelers().every((sp) => klaarMet.has(sp) || !sp.aan)) start(); }

  /* ---------- een race ---------- */
  function leeg() { huds.forEach((h) => h.weg()); huds = []; laag.querySelectorAll('.tv-rvak,.tv-rkaart,.tv-rlijst').forEach((e) => e.remove()); kaart = lijst = null; if (kb) kb.leeg(); rij.forEach((r) => P.terug(r.f)); rij = []; race = null; }
  async function start() {
    fase = 'zet'; const mijn = ++tel; t.vlak(''); leeg(); t.allen(() => ({ s: 'stuur', kop: BANEN[baanNr()].naam })); kaartje(BANEN[baanNr()].naam, `${BANEN[baanNr()].wat}. ${keus.beker ? `Race ${nr + 1} van 3.` : `${RONDEN} rondes.`}`); kb.laadBaan(baanNr());
    // wie net binnen is, is misschien nog bolletje: even wachten tot de draak er is
    const spelers = t.spelers(); for (let i = 0; i < 60 && spelers.some((sp) => !P.klaar(sp)); i++) { await wachtEven(100); if (dood || mijn !== tel) return; } await wachtEven(P.lus ? 1900 : 0); if (dood || mijn !== tel) return;
    rij = spelers.map((sp) => ({ sp, f: P.leen(sp) })).filter((r) => r.f); if (!rij.length) return kies(); const n = rij.length, kleuren = rij.map((r) => P.kleur(r.sp.nr));
    race = maakKartRace(kb.baan, { mensen: n, wagens: rij.map((r) => wagens.get(r.sp)), klasse: keus.klasse, hulp: HULP, meld }); kb.zetRace(race, rij.map((r) => r.f.fig), kleuren.map((k) => new THREE.Color(k).getHex())); for (const q of race.renners) { const b = kb.baan.bij(q.s, {}); q.y = b.y - q.d * b.kant; }
    geluidje = geluidBij(t.geluid, (q) => q.mens && !q.robot && n < 3 || q.mens && !q.nr, (q) => race.spelers.some((p) => Math.abs(p.s - q.s) < 28)); t.vlak('');
    rij.forEach((r, i) => { const [x, y, b, h] = VAKKEN[n][i], v = document.createElement('div'); v.className = 'tv-rvak'; v.style.cssText = `left:${x * 100}%;bottom:${y * 100}%;width:${b * 100}%;height:${h * 100}%;--k:${kleuren[i]}`; v.classList.toggle('rechts', x > 0); v.innerHTML = n > 1 ? '<span class="tv-rnaam"></span>' : ''; if (n > 1) v.firstChild.textContent = r.sp.naam; laag.append(v); const hud = maakHud({ el: v, race, nr: i, naam }); hud.el.style.fontSize = LETTER[n] + 'vh'; if (n === 4 && i > 1) hud.el.style.setProperty(i === 2 ? '--kr' : '--kl', '9vh'); huds.push(hud); if (!r.sp.aan) race.laatRijden(i, true); });
    const kr = document.createElement('div'); kr.className = `tv-rkaart n${n}`; kr.innerHTML = '<svg class="ka-krt"></svg>'; laag.append(kr); kaart = maakKaart(kr.firstChild, kb.baan, race, kleuren);
    if (n === 3) { lijst = document.createElement('ol'); lijst.className = 'tv-rlijst'; laag.append(lijst); } invoer.forEach((i) => { i.truc = i.ding = false; }); laatstD.clear(); fase = 'race'; eind = klaarT = 0; motor.wek();
  }
  function meld(wat, q, g) { geluidje(wat, q, g); kb.meld(wat, q, g); huds.forEach((h) => h.meld(wat, q, g)); if (q && q.mens) { if (wat === 'raak') kb.schok(q.nr, 1); if (wat === 'turbo' || wat === 'rand') kb.schok(q.nr, .45); if (wat === 'land') kb.schok(q.nr, g ? .4 : .15); if (wat === 'bots') kb.schok(q.nr, .35); if (wat === 'klaar') race.laatRijden(q.nr, true); const r = rij[q.nr]; if (r && 'raak turbo rand klaar gekrompen'.includes(wat)) { r.tril = wat === 'raak' || wat === 'gekrompen' ? 2 : 1; } } }

  function uitslag() {
    fase = 'stand'; const volg = race.plaatsen(), n = race.spelers.length; if (nr === 0 || !keus.beker) stand = new Map(); const sleutel = (q) => q.mens ? rij[q.nr].sp : q.wie.naam; volg.forEach((q, i) => { stand.set(sleutel(q), (stand.get(sleutel(q)) || 0) + PUNTEN[i]); });
    const l = keus.beker ? [...volg].sort((a, b) => stand.get(sleutel(b)) - stand.get(sleutel(a))) : volg, regel = (q, i) => `<li class="${q.mens ? 'mens' : ''}" style="--k:${kleurVan(q.mens ? P.kleur(rij[q.nr].sp.nr) : q.wie.lak)}"><em>${i + 1}</em><i></i><b>${esc(naam(q))}</b><span>${keus.beker ? `${stand.get(sleutel(q))}<small>+${PUNTEN[volg.indexOf(q)]}</small>` : q.klaar ? tijdLang(q.klaar) : ''}</span></li>`;
    const af = laatste(), kop = af ? `${esc(naam(l[0]))} wint${keus.beker ? ' de beker' : ''}!` : `Stand na race ${nr + 1}`; t.vlak(`<div class="tv-kaart tv-reind"><h1>${kop}</h1><ol>${l.map(regel).join('')}</ol></div>`, 'reind'); t.geluid.record(); huds.forEach((h) => { h.el.style.opacity = 0; }); laag.querySelectorAll('.tv-rkaart,.tv-rlijst,.tv-rnaam').forEach((e) => e.remove()); kaart = lijst = null; plekNu = new Map(l.filter((q) => q.mens).map((q) => [rij[q.nr].sp, l.indexOf(q) + 1])); podiumT = af ? 5 : 0; standTel();
  }
  // na de laatste race: eerst even de lijst, dan het podium naast de baan. Alleen de mensen staan erop, met hun plek van alle acht erbij
  function podium() {
    podiumT = 0; const l = [...plekNu].sort((a, b) => a[1] - b[1]).filter(([sp]) => rij.some((r) => r.sp === sp)); if (!l.length) return;
    // een plek kort na de streep waar geen kart staat, ook niet tussen de camera en het podium
    let waar = 26, ruim = -1; for (let s = 26; s < 63; s += 4) { const m = Math.min(12, ...race.renners.flatMap((q) => [0, 6].map((n) => { const b = kb.baan.plek(s + n, 0, 0, {}); return Math.hypot(b.px - q.wx, b.pz - q.wz); }))); if (m > ruim + .5) { ruim = m; waar = s; } } leeg(); huldig = t.toneel.visible = true; const p = kb.baan.plek(waar, 0, 0, {});
    t.erepodium({ rij: l.map(([sp, n], i) => ({ sp, plaats: i + 1, tekst: `${n}e van 8` })), kop: l.length > 1 ? `${l[0][0].naam} wint!` : l[0][1] === 1 ? 'Gewonnen!' : `${l[0][1]}e plaats!`, plek: { x: kb.R0.x + p.px, y: kb.R0.y + p.py, z: kb.R0.z + p.pz, h: p.hoek } }); om.set(kb.R0.x + p.px, kb.R0.y + p.py + 1, kb.R0.z + p.pz); P.el.classList.remove('racet');
  }
  const vanPodium = () => { podiumT = 0; if (!huldig) return; huldig = t.toneel.visible = false; t.podiumWeg(); P.el.classList.add('racet'); };
  let plekNu = new Map(), huldig = false;
  function standTel() { const b = baas(), af = laatste(); t.allen((sp) => ({ s: 'uitslag', kop: !plekNu.has(sp) ? 'Zo doe je mee' : plekNu.get(sp) === 1 ? 'Gewonnen!' : `Je bent ${plekNu.get(sp)}e`, tekst: keus.beker && stand.has(sp) ? `${stand.get(sp)} punten` : '', knoppen: sp === b ? (af ? [['nog', 'Nog een keer'], ['wagen', 'Ander voertuig'], ['anders', 'Andere baan'], ['lobby', 'Ander spel']] : [['verder', 'Volgende race']]) : [], onder: sp === b ? '' : `${b ? b.naam : 'De ander'} kiest wat jullie nu doen.` })); }

  /* ---------- wat de telefoon laat zien tijdens het rijden ---------- */
  const laatstD = new Map(); function naarTelefoon() {
    const nu = performance.now(); rij.forEach((r, i) => { if (!r.sp.aan) return; const q = race.renners[i], kan = !q.grond && !q.hupje && !q.saltoGoed && !q.val && !q.vlucht && race.klok > 0, d = { p: q.plaats, d: q.ding || '', t: q.trap, s: kan ? 1 : 0, g: race.klok < 0 ? 1 : 0, e: q.klaar ? 1 : 0 }, s = JSON.stringify(d), w = laatstD.get(r.sp) || { s: '', t: 0 }; if (s === w.s && !r.tril && nu - w.t < 500) return; if (snel.stuur(r.sp, r.tril ? { ...d, v: r.tril } : d)) { laatstD.set(r.sp, { s, t: nu }); r.tril = 0; } });
  }

  // het bouwen van de karts duurt even: eerst de kaart laten zien
  kaartje('Drakenkart', 'De karts worden klaargezet…'); setTimeout(() => { if (dood) return; kb = maakKartBeeld({ THREE, S: P.wereld.S, scene: P.scene, wereld: P.wereld, rustig: P.kalm }); kb.laadBaan(0); kies(); }, 60);
  return {
    get midden() { return kb ? om : null; }, snel, get race() { return race; }, wek: () => motor.wek(), rtc: (sp, i) => snel.rtc(sp, i), kies: (o) => Object.assign(keus, o), begin: () => start(),
    stap(dt) {
      if (!kb) return; if (fase === 'wagen' && (kiesT -= dt) < 0) start(); if (race) {
        const nu = performance.now(), inv = rij.map((r) => { const i = invoer.get(r.sp); if (!i) return leegIn(); const u = { stuur: nu - i.t > 1500 && P.lus ? 0 : i.stuur, drift: i.drift, truc: i.truc, ding: i.ding }; i.truc = i.ding = false; return u; }); race.stap(dt, inv);
        huds.forEach((h) => h.stap(dt)); if (kaart) kaart(dt); if (lijst && (klaarT -= dt) < 0) { klaarT = .25; lijst.innerHTML = race.plaatsen().map((q, i) => `<li class="${q.mens ? 'mens' : ''}" style="--k:${q.mens ? P.kleur(rij[q.nr].sp.nr) : kleurVan(q.wie.lak)}"><em>${i + 1}</em><i></i>${esc(naam(q))}</li>`).join(''); }
        if (fase === 'race') { naarTelefoon(); const k = race.spelers.filter((q) => q.klaar).length; if (k) { eind += dt; if (k === race.spelers.length && eind > 1e3 || k === race.spelers.length && race.klok - Math.max(...race.spelers.map((q) => q.klaar)) > 3.5 || eind > 30) uitslag(); } }
        kb.stap(dt); race.spelers.forEach((q, i) => plekken[i].set(kb.R0.x + q.wx, kb.R0.y + q.y, kb.R0.z + q.wz)); om.copy(plekken[0]);
      } else { kb.stap(dt); if (!huldig) om.copy(kb.R0); }
      if (podiumT > 0 && fase === 'stand' && (podiumT -= dt) <= 0) podium();
      motor.stap(race && fase === 'race' ? race.spelers : [], { muziek: !!race && race.klok > 0, snel: fase === 'race' && race.spelers.some((q) => q.ronde >= RONDEN) }); stapT = dt;
    },
    teken() {
      const W = P.el.clientWidth || 1, H = P.el.clientHeight || 1, dt = stapT, zet = (c, f, a) => { if (Math.abs(c.fov - f) > .01 || c.aspect !== a) { c.fov = f; c.aspect = a; c.updateProjectionMatrix(); } c.updateMatrixWorld(); }; stapT = 0; if (!kb) return false; if (huldig) { P.schaduw(true); return false; }
      if (!race) { zet(cams[0], kb.rond(dt, cams[0], true), W / H); P.schaduw(true); P.wereld.teken(0, [{ cam: cams[0], x: 0, y: 0, b: 1, h: 1, voor: () => { om.copy(cams[0].position); } }]); return true; }
      const n = race.spelers.length; P.schaduw(n < 3); P.wereld.teken(0, VAKKEN[n].map(([x, y, b, h], i) => { const c = cams[i], a = W * b / (H * h); let f = kb.volg(i, dt, c, a > 1.2); if (a <= 1.2) f -= 7; zet(c, f, a); return { cam: c, x, y, b, h, voor() { kb.voor(i, a); if (n < 3) P.wereld.zonOp(plekken[i]); } }; })); return true;
    },
    doe(sp, d) {
      if (fase === 'wagen' && WAGENS[d.id] && !klaarMet.has(sp)) { wagens.set(sp, d.id); klaarMet.add(sp); garageStand(); t.zet(sp, garageTel(sp)); return garageKlaar(); }
      if (sp !== baas() || !d.id) return; if (fase === 'baan') { if (d.id === 'beker') keus.beker = true; else if (/^b[0-2]$/.test(d.id)) { keus.beker = false; keus.baan = +d.id[1]; kb.laadBaan(keus.baan); } else return; nr = 0; return kies('klasse'); }
      if (fase === 'klasse' && /^k[0-2]$/.test(d.id)) { keus.klasse = +d.id[1]; return garage(); } if (fase !== 'stand') return; vanPodium(); if (d.id === 'verder' && !laatste()) { nr++; start(); } if (d.id === 'nog') { nr = 0; start(); } if (d.id === 'wagen') { nr = 0; leeg(); garage(); } if (d.id === 'anders') { leeg(); kies(); } if (d.id === 'lobby') t.lobby();
    },
    wagens, wissel(sp, er) {
      const i = rij.findIndex((r) => r.sp === sp); if (race && i >= 0 && fase === 'race' && !race.renners[i].klaar) race.laatRijden(i, !er); if (!er) invoer.delete(sp);
      if (fase === 'baan' || fase === 'klasse') return kies(fase); if (fase === 'wagen') { if (er) t.zet(sp, garageTel(sp)); garageStand(); return t.spelers().some((q) => q.aan) ? garageKlaar() : undefined; } if (fase === 'stand') return standTel(); if (er && (i >= 0 || fase === 'zet')) t.zet(sp, { s: 'stuur', kop: BANEN[baanNr()].naam }); else if (er) t.zet(sp, { s: 'wacht', kop: 'Je doet mee!', tekst: 'De race is al bezig. De volgende rijd je mee.' });
    },
    staat: () => ({ fase, keus: { ...keus }, nr, klok: race && race.klok, soort: t.spelers().map((sp) => snel.soort(sp)), rij: race && race.spelers.map((q) => ({ s: q.s | 0, plaats: q.plaats, klaar: q.klaar, stuur: q.stuur, robot: q.robot, ding: q.ding, v: q.v | 0 })) }),
    sluit() { if (dood) return; dood = true; huldig = false; leeg(); motor.dicht(); snel.sluit(); if (kb) kb.opruimen(); laag.remove(); P.el.classList.remove('racet'); P.schaduw(true); }
  };
}

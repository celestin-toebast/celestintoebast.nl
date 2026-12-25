// Het casino: een zaal met een blackjacktafel en een roulettewiel, en de deur naar de pokertafel. Alleen speelfiches, nooit echt geld, en je kunt er geen sleutels mee vergokken.
// Dit bestand: de zaal, de keuzeschermen, de camera en wat de tafels delen (H). De spellen staan in plein-blackjack.js, plein-roulette.js en plein-poker.js, de rekenregels in plein-casino-regels.js.
// Een tafel geeft terug: bouw(b), les, quiz en tafel (generatoren), spiek(), beeld() = waar de camera heen moet, staat(), labelsZet(), leeg() en eventueel stap(dt).
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url));
const [{ maakBolletje }, { klem, lerp, na, geld, CSS, FICHE, maakKit, maakScherm, maakDraad }, BJ, RL] = await Promise.all(['./personages.js', './plein-casino-kit.js', './plein-blackjack.js', './plein-roulette.js'].map(haal));
const PLEK = { x: -150, y: 9, z: 150 }, BEURS = 1000, MIN = 10;   // plek in de wereld, startbedrag, kleinste inzet
const ZAAL = { p: [.1, 1.15, -.2], w: 2.75, h: 1.9, hel: .42, onder: 'meet' };
const ICOON = { bj: '<rect x="3" y="6" width="10" height="14" rx="2"/><path d="m9.500 3.500 9 2.400a1.700 1.700 0 0 1 1.200 2.100l-2.700 9.500"/><path d="M8 10.500 6 13l2 2.500L10 13z"/>', rl: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.500"/><path d="M12 3v5.500M12 15.500V21M3 12h5.500M15.500 12H21"/>', poker: '<ellipse cx="12" cy="7" rx="8" ry="3.500"/><path d="M4 7v5c0 1.900 3.600 3.500 8 3.500s8-1.600 8-3.500V7M4 12v5c0 1.900 3.600 3.500 8 3.500s8-1.600 8-3.500v-5"/>' };
const EIGEN = `.cs-spel{display:grid;gap:8px;margin:12px 0 10px}.plein .cs-spel button{display:flex;align-items:center;gap:14px;text-align:left;min-height:64px;padding:8px 16px;border-radius:18px;background:#ffffff14;border:2px solid #ffffff2b}.cs-spel svg{flex:none;width:32px;height:32px;fill:none;stroke:#ffd34a;stroke-width:1.700;stroke-linejoin:round;stroke-linecap:round}.cs-spel b{display:block;font-size:18px;line-height:1.2;color:#fff6e6}.cs-spel span span{display:block;font-size:15px;line-height:1.3;color:#d3d7f2}
.cs-rij{display:flex;align-items:center;gap:7px}.plein .cs-f{--k:#2f7fd8;width:48px;height:48px;min-height:0;padding:0;border-radius:50%;flex:none;background:radial-gradient(circle,var(--k) 54%,#fff6e6 55% 61%,var(--k) 62%);box-shadow:0 3px 8px #0007;color:#fff;font-weight:800;font-size:15px}.plein .cs-f[aria-pressed=true]{outline:3px solid #ffd34a;outline-offset:2px}.plein .cs-f:disabled{opacity:.3}.cs-rij .pl-ja,.cs-rij .pl-nee{flex:1;padding:0 6px}.plein .cs-rij button:disabled{opacity:.35}
.plein .cs-uit{display:block;margin:4px auto -8px;min-height:44px;padding:0 14px;background:none;color:#bcc3ea;font-size:14px;font-weight:600;text-decoration:underline;text-underline-offset:3px}
.cs-ant{display:grid;gap:8px;margin-top:12px}.plein .cs-ant button{min-height:50px;padding:8px 14px;border-radius:15px;background:#ffffff14;border:2px solid #ffffff2b;font-weight:700;font-size:16px;line-height:1.25}.plein .cs-ant .goed{border-color:#7dffb0;background:#1f9e6266}.plein .cs-ant .fout{border-color:#ff9d8f;background:#a2342b66}
.cs-b{margin:11px 0}.cs-b b{display:flex;justify-content:space-between;gap:10px;font-size:16px;color:#fff6e6}.cs-b b i{font-style:normal;color:#ffd34a}.cs-b u{display:block;height:10px;margin-top:5px;border-radius:5px;background:linear-gradient(90deg,#ffc93c,#ff7a4a)}.cs-t{margin:9px 0 0;font-size:16px;line-height:1.4;color:#d3d7f2}.cs-t b{color:#ffd34a}
.cs-doek{position:absolute;inset:0;background:#0b0a1c;opacity:0;transition:opacity .22s;pointer-events:none;z-index:3}.cs-doek.aan{opacity:1}
@media (min-aspect-ratio:1/1){.plein .cs-spel button{min-height:52px;padding:5px 14px}.cs-spel{margin:8px 0;gap:6px}.cs-spel svg{width:26px;height:26px}.plein .cs-uit{margin:0 auto -6px}.plein .cs-ant button{min-height:44px;padding:5px 12px;font-size:15px}.cs-ant{gap:6px;margin-top:8px}}`;
let weg0 = { naar: '', t: -1e9 };   // waar je zat toen het spel sloot: 'Nog een keer' opent meteen dezelfde tafel

// Samen op twee telefoons. De gastheer (ik = 0) kiest de tafel, deelt en rekent; de ander krijgt alleen wat hij mag zien. r = de hoeveelste keer er een tafel gekozen is, zo raken berichten van de vorige tafel nooit in de war.
// Valt er iemand weg, dan speelt de ander alleen door. Wie zelf te lang weg was, hoort dat met 'los' en speelt ook alleen verder.
function maakMaat(ctx, { naar, los }) {
  const lijn = ctx.samen, ik = lijn.ik ? 1 : 0, g = new ctx.THREE.Group(), schaal = new ctx.THREE.Group(); let r = 0, straks = [], klop = 3, uit = [], had = 0, waarNu = 'zaal', fig = null, dood = false, doe = 'wacht', doeT = 0; g.add(schaal); g.visible = false;
  const m = { ik, g, naam: String((lijn.namen || [])[1 - ik] || '').replace(/[<>&"']/g, '').trim().slice(0, 12) || 'De ander', weg: false, post: [], stuur(o) { if (m.weg) return; const b = { ...o, r, n: uit.length + 1 }; uit.push([b, Date.now()]); lijn.stuur(b); },
    // het oudste bericht van een soort, en haalt het weg
    krijg(t, test) { const i = m.post.findIndex((b) => b.t === t && (!test || test(b))); return i < 0 ? null : m.post.splice(i, 1)[0]; }, heeft: (t) => m.post.some((b) => b.t === t),
    kies(waar) { if (!m.weg) { r++; uit = []; had = 0; waarNu = waar; lijn.stuur({ t: 'naar', waar, r }); } m.post.length = 0; naar(waar); },
    stop() { if (!m.weg) { lijn.stuur({ t: 'los' }); weg(); } }, zeg(d, s = 2) { doe = d; doeT = s; }, stap(dt) { if (!m.weg && (klop -= dt) < 0) { klop = 3; lijn.stuur({ t: 'hier', r, had }); } if (fig && g.visible) { if ((doeT -= dt) < 0) doe = 'wacht'; fig.stap(dt, doe, 0); } },
    opruimen() { dood = true; m.weg = true; if (fig) { schaal.remove(fig.pak); fig.opruimen(); fig = null; } g.removeFromParent(); } };
  function weg() { if (m.weg) return; m.weg = true; m.post.length = 0; g.visible = false; if (fig) { schaal.remove(fig.pak); fig.opruimen(); fig = null; } los(); }
  lijn.op((b) => { if (!b || typeof b.t !== 'string' || dood) return; if (m.weg) { if (b.t !== 'los') lijn.stuur({ t: 'los' }); return; } if (b.t === 'los') return weg();
    // elke paar tellen zegt ieder tot waar hij alles heeft. Is er iets zoekgeraakt, dan gaat dat opnieuw
    if (b.t === 'hier') { if (b.r === r) uit.forEach((q) => { if (q[0].n > b.had && Date.now() - q[1] > 2000) { q[1] = Date.now(); lijn.stuur(q[0]); } }); else if (!ik && b.r < r) lijn.stuur({ t: 'naar', waar: waarNu, r }); return; }
    if (b.t === 'naar') { if (ik && Number.isFinite(b.r) && b.r > r) { r = b.r; uit = []; had = 0; m.post = []; const l = straks; straks = []; l.forEach(neem); naar(String(b.waar)); } return; } neem(b); });
  // op volgorde en nooit dubbel
  function neem(b) { if (b.r === r) { if (b.n === had + 1) { had++; m.post.push(b); for (const i of straks.keys()) if (straks[i].r === r && straks[i].n === had + 1) { neem(straks.splice(i, 1)[0]); break; } } else if (b.n > had && straks.length < 60) straks.push(b); } else if (b.r > r && straks.length < 60) straks.push(b); }
  // de ander zit erbij als zijn eigen personage. Grote figuren worden iets kleiner, zodat hoorns en vleugels in beeld blijven
  ctx.tweede().then((f) => { if (dood || m.weg) return f.opruimen(); fig = f; f.pak.position.set(0, 0, 0); f.pak.rotation.set(0, 0, 0); f.pak.visible = true; schaal.scale.setScalar(1); schaal.add(f.pak); f.stap(.02, 'wacht', 0); const oud = g.parent; if (oud) oud.remove(g); const p = g.position.clone(), h = g.rotation.y; g.position.set(0, 0, 0); g.rotation.y = 0; g.updateMatrixWorld(true); const d = new ctx.THREE.Box3().setFromObject(schaal), hoog = d.max.y, br = d.max.x - d.min.x; schaal.scale.setScalar(Math.min(1.05, 2 / Math.max(1, hoog), 1.9 / Math.max(.5, br))); g.position.copy(p); g.rotation.y = h; if (oud) oud.add(g); g.visible = true; }).catch((e) => console.warn('Casino:', e.message));
  lijn.weg(weg); return m;
}

export async function casino(ctx) {
  const doek = document.createElement('div'); doek.className = 'cs-doek'; const terugNaar = !ctx.samen && performance.now() - weg0.t < 3000 ? weg0.naar : ''; let nu = null, dicht = false, wisselt = true, wacht = '', naam = terugNaar === 'poker' ? 'poker' : 'zaal', laatst = null, beeldh = 50;
  const maat = ctx.samen ? maakMaat(ctx, { naar: (w) => ga(w), los: () => { if (nu && nu.weg && !wisselt) nu.weg(); } }) : null, eigenCtx = { ...ctx, maat, casino: () => kies('zaal') }, kies = (w) => maat ? maat.kies(w) : ga(w);
  async function maak(naar, van = '') { return naar === 'poker' ? (await haal('./plein-poker.js')).poker(eigenCtx) : zaal(ctx, { naarPoker: () => kies('poker'), doek, van, maat, open: naar === 'zaal' ? '' : naar }); }
  const ga = (w) => { if (dicht) return; if (wisselt) wacht = w; else if (w !== 'poker' && naam === 'zaal' && nu) nu.open(w); else wissel(w); };
  // tussen de zaal en de pokertafel: even zwart, oude zaal weg, nieuwe erin. Zo staat er altijd maar één zaal
  async function wissel(naar) { if (wisselt) return; wisselt = true; ctx.geluid.poort(); doek.classList.add('aan'); await new Promise((r) => setTimeout(r, 240)); if (dicht) return; const oud = nu; nu = null; oud.opruimen(); const alleen = maat && maat.weg, n = await maak(naar); if (dicht) return n.opruimen(); nu = n; naam = naar === 'poker' ? 'poker' : 'zaal'; ctx.eigen().append(doek); nu.stap(.001); nu.camera(0); requestAnimationFrame(() => doek.classList.remove('aan')); erIn(alleen); }
  // kwam er tijdens het klaarzetten iets binnen, dan nu alsnog
  function erIn(alleen) { wisselt = false; if (maat && maat.weg && !alleen) nu.weg(); const w = wacht; wacht = ''; if (w) ga(w); }
  nu = await maak(naam, terugNaar); ctx.eigen().append(doek); erIn(false);
  return { stick: false, knop: '', eigenStand: true, staat: () => ({ waar: naam, ...(maat ? { maatWeg: maat.weg } : {}), ...(nu ? nu.staat() : {}) }), stap(dt, i) { if (maat) maat.stap(dt); if (nu) laatst = nu.stap(dt, i); return laatst; }, camera(dt) { if (nu) beeldh = nu.camera(dt); return beeldh; }, get deel() { return nu; }, maat,
    opruimen() { dicht = true; if (!maat) weg0 = { naar: naam === 'poker' ? 'poker' : nu && nu.tafel ? nu.tafel() : '', t: performance.now() }; if (maat) maat.opruimen(); if (nu) nu.opruimen(); nu = null; doek.remove(); } };
}

async function zaal(ctx, { naarPoker, doek, van, maat, open = '' }) {
  const { THREE, cam, wereld, geluid, S, spaar, bewaar } = ctx, { K } = S, O = PLEK, stil = matchMedia('(prefers-reduced-motion: reduce)').matches, V3 = THREE.Vector3, kit = maakKit(ctx, O, { nk: 30, nf: 260 }), stip = kit.lichteStip(await maakBolletje(THREE));
  const el = document.createElement('div'); el.className = 'pl-eigen pk'; ctx.eigen().innerHTML = `<style>${CSS}${EIGEN}${BJ.CSS}${RL.CSS}</style>`; ctx.eigen().append(el, doek);
  el.innerHTML = `<div class="pk-labels" hidden></div><div class="pk-info" hidden></div><button type="button" class="pk-boek" aria-label="Spiekbriefje" hidden><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 9a3 3 0 1 1 4.200 2.700c-.8.400-1.200 1-1.200 1.900v.4M12 17.800v.1"/><circle cx="12" cy="12" r="9.500"/></svg></button><div class="pk-on"></div><div class="pk-over"></div>`;
  const $ = (s) => el.querySelector(s), on = $('.pk-on'), over = $('.pk-over'), labels = $('.pk-labels'), ui = maakScherm(geluid, on, over), { knop, leeg, blok, venster, sluitVenster, bericht } = ui, draad = maakDraad(), va = new V3();
  let tijd = 0, tafel = null, bezig = false, eind = false, stipDoe = 'hallo', stipKlok = 3; const stipG = new THREE.Group(); stipG.add(stip.pak); kit.groep.add(stipG);

  /* ---------- wat de tafels delen ---------- */
  const samen = () => !!maat && !maat.weg, H = { ctx, maat, samen, THREE, S, K, kit, ui, geluid, spaar, bewaar, stil, labels, get fiches() { return spaar.casinoFiches ?? BEURS; }, set fiches(n) { bewaar({ casinoFiches: Math.max(0, Math.round(n)) }); },
    stipZegt(d, s = 2) { stipDoe = d; stipKlok = s; }, vonk: (x, y, z, veel = 1) => { for (const kleur of [0xffc040, 0xff5a8a, 0x5ce89a, 0x5ab4ff]) wereld.vonk(8 * veel, O.x + x, O.y + y, O.z + z, { kleur, kracht: 3, spreid: 3.2, op: 4, maat: .065 }); }, vensterOpen: () => !!over.firstChild, get tijd() { return tijd; }, breedOn: (v) => on.classList.toggle('breed', v),
    info(html) { const i = $('.pk-info'); i.hidden = !html; if (html && i.innerHTML !== html) i.innerHTML = html; },
    // zet een label op een punt in de zaal, dy pixels lager. rechts = 1: het punt is de rechterkant van het label, anders het midden
    plak(e, x, y, z, dy = 0, rechts = .5) { va.set(O.x + x, O.y + y, O.z + z).project(cam); const b = e.offsetWidth, W = cam.aspect > 1 ? el.clientWidth * .58 : el.clientWidth; e.style.transform = `translate(${Math.round(klem((va.x * .5 + .5) * el.clientWidth - b * rechts, 6, W - b - 6))}px,${Math.round((.5 - va.y * .5) * el.clientHeight + dy)}px)`; },
    fiche(n, doe) { const b = knop(String(n), doe, 'cs-f'); b.style.setProperty('--k', `#${FICHE.find((f) => f[0] === n)[1].toString(16).padStart(6, '0')}`); b.setAttribute('aria-label', `Fiche van ${n}`); return b; },
    fichesRij(plus, wis, over2) { const r = blok('cs-rij', ''); r.style.marginTop = '9px'; for (const n of [10, 50, 100, 500]) { const b = H.fiche(n, () => plus(n)); b.disabled = n > over2; r.append(b); } r.append(knop('Wis', wis, 'pl-nee')); return r; },
    *lees(kop, tekst, stap = '', t = 'Verder') { let ok = false; bericht(kop, tekst, [[t, () => { ok = true; }]], stap); yield () => ok; leeg(); },
    *alsBlut() { if (H.fiches >= MIN) return; const n = (spaar.casinoBlut || 0) + 1; H.info(''); H.stipZegt('sip', 2); yield* H.lees('Je fiches zijn op', ['Dat hoort erbij: op den duur wint het huis. In een echt casino is dit het moment om naar huis te gaan.', `Hier kost het niets. Stip geeft je ${geld(BEURS)} nieuwe speelfiches.${n > 1 ? ` Dat is nu ${n} keer gebeurd.` : ''}`], '', 'Nieuwe fiches'); bewaar({ casinoBlut: n }); H.fiches = BEURS; geluid.koop(); },
    naLes(id, kop, goed, vanN) { const eerste = !spaar[id + 'Geleerd']; bewaar({ [id + 'Geleerd']: true }); klaar(kop, `Je had ${goed} van de ${vanN} vragen goed. Aan tafel blijft Stip je helpen.`, (eerste ? 20 : 5) + goed); },
    naQuiz(goed, vanN) { klaar(`${goed} van de ${vanN} goed`, goed === vanN ? 'Alles goed, knap!' : 'Met het vraagteken rechtsboven kun je spieken.', 5 + goed); },
    // sleutels krijg je voor het spelen, niet voor winst. Zo valt er niets te vergokken
    vanTafel({ beurten, begin, extra, spel }) { const op = maat && maat.krijg('op'); if (op && op.k > beurten) beurten = op.k | 0; if (beurten < 8) return samen() ? maat.ik ? lobby() : maat.kies('zaal') : maat ? lobby() : tafelMenu(tafel); klaar(H.fiches > begin ? 'Stoppen met winst, slim!' : 'Mooi gespeeld', `Je speelde ${beurten} ${spel} en ging van ${geld(begin)} naar ${geld(H.fiches)} fiches. ${extra}`, 12); }
  };
  function klaar(kop, tekst, sleutels) { eind = true; leeg(); sluitVenster(); labels.hidden = true; H.info(''); $('.pk-boek').hidden = true; geluid.record(); H.stipZegt('juich', 5); ctx.klaar({ kop, tekst, sleutels, gewonnen: true, wacht: 250 }); }
  const T = [BJ.blackjack(H), RL.roulette(H)];

  /* ---------- de zaal ---------- */
  kit.paviljoen((b) => { for (const t of T) t.bouw(b); const L = b.leg;
    // paaltjes met een rood koord bij de ingang
    for (const k of [-1, 1]) { const p = [[k * 2.6, 4.7], [k * 3.8, 3.9]]; for (const [x, z] of p) { L('goud', S.draai([[0, 0], [.17, 0], [.16, .05], [.035, .08], [.03, .86], [.07, .9], [.05, .97], [0, 1]], 18), K.goud, [x, -.05, z]); } const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(p[0][0], .82, p[0][1]), new V3((p[0][0] + p[1][0]) / 2, .42, (p[0][1] + p[1][1]) / 2), new V3(p[1][0], .82, p[1][1])), 14, .035, 7); L('stof', g, K.stof); g.dispose(); } });
  const licht = [new THREE.PointLight(0xffc48a, 15, 9, 1.5), new THREE.PointLight(0xffb070, 15, 9, 1.5)]; T.forEach((t, i) => { licht[i].position.set(t.midden.x, 4.2, t.midden.z + .5); kit.groep.add(licht[i]); });
  const gasten = [['uil', -.55, -2.9, 0], ['vos', 3.45, -3.1, 0], ['beer', -3.2, -3.6, Math.PI + .3], ['kikker', 3.55, -1.35, 0]].map(([id, x, z, h], i) => { const g = kit.maakGast(id, i); g.g.position.set(x, -.02, z); g.x = x; g.z = z; g.h = h || Math.atan2(T[1].midden.x - x, T[1].midden.z - z); g.g.rotation.y = g.h; return g; });

  /* ---------- keuzeschermen ---------- */
  function op() { draad.stop(); H.breedOn(false); leeg(); T.forEach((t) => t.leeg()); labels.hidden = true; H.info(''); $('.pk-boek').hidden = true; bezig = false; }
  function lobby() {
    op(); tafel = null; H.stipZegt('hallo', 2.5); if (samen() && maat.ik) return venster('', `<h2>Samen in het casino</h2><p>${maat.naam} kiest een tafel. Jij hebt ${geld(H.fiches)} speelfiches. Het gaat nooit om echt geld.</p>`); const rij = blok('cs-spel', ''), opties = [['bj', 'Blackjack', T[0].zinnen, () => kiesTafel(T[0])], ['rl', 'Roulette', T[1].zinnen, () => kiesTafel(T[1])], ['poker', 'Poker', 'Win de fiches van de anderen.', naarPoker]];
    for (const [id, n, w, f] of opties) rij.append(knop(`<svg viewBox="0 0 24 24" aria-hidden="true">${ICOON[id]}</svg><span><b>${n}</b><span>${w}</span></span>`, f, '')); const d = venster('', `<h2>${samen() ? `Samen met ${maat.naam}` : 'Casino'}</h2><p>${samen() ? 'Jij kiest de tafel. ' : ''}Je hebt ${geld(H.fiches)} speelfiches. Het gaat nooit om echt geld.</p>`); d.append(rij); if (!samen()) d.append(knop('Hoe speel je het slimst?', slim, 'pl-nee'));
  }
  const kiesTafel = (t) => samen() ? maat.kies(t.id) : tafelMenu(t), naarTafel = (w) => { if (eind) return; const t = T.find((q) => q.id === w); if (!t || !samen()) return lobby(); op(); tafel = t; begin(t.tafel()); };
  function tafelMenu(t) { op(); tafel = t; H.stipZegt('hallo', 2.5); const nieuw = !spaar[t.id + 'Geleerd']; venster('pk-menu', `<h2>${t.naam}</h2><p>${t.zinnen} Je hebt ${geld(H.fiches)} speelfiches.</p>`, [knop(nieuw ? 'Eerst leren' : 'De les', () => begin(t.les()), nieuw ? 'pl-ja' : 'pl-nee'), knop(t.quizNaam, () => begin(t.quiz()), 'pl-nee')], [knop('Aan tafel', () => begin(t.tafel()), nieuw ? 'pl-nee' : 'pl-ja')], [knop('Terug', lobby, 'pl-nee')]); }
  const begin = (g) => { sluitVenster(); bezig = true; $('.pk-boek').hidden = false; draad.start(g); };
  $('.pk-boek').onclick = () => { geluid.wek(); if (over.firstChild) { if (over.querySelector('.pk-vol')) return; sluitVenster(); } else if (tafel) tafel.spiek(); };
  function slim() {
    const max = 5.6, balk = (n, v, t) => `<div class="cs-b"><b>${n}<i>${t}</i></b><u style="width:${Math.max(3, v / max * 100)}%"></u></div>`;
    venster('pk-vol', `<h2>Hoe speel je het slimst?</h2><div class="pl-lijst"><p class="cs-t">Zoveel verlies je gemiddeld van elke 100 fiches die je inzet:</p>${balk('Blackjack, steeds de beste zet', .45, '0,50')}${balk('Roulette, elke inzet', 2.7, '2,70')}${balk('Blackjack, spelen zoals Stip', 5.6, 'ruim 5')}<p class="cs-t"><b>Blackjack:</b> hier maakt goed spelen echt uit. Leer de vijf regels uit de les en je verliest bijna niets.</p><p class="cs-t"><b>Roulette:</b> er is geen beste zet en geen systeem. Zet weinig in, dan speel je lang.</p><p class="cs-t"><b>Poker:</b> je speelt tegen de anderen, niet tegen het huis. Wie beter speelt, wint op den duur. In een echt casino gaat er wel een klein deel van de pot naar het huis.</p><p class="cs-t"><b>En altijd:</b> kies vooraf hoeveel je wilt verspelen, stop als dat op is en probeer verlies nooit terug te winnen. Op den duur wint het huis.</p></div>`, [knop('Terug', lobby)]);
  }

  /* ---------- camera: elke tafel zegt welk stuk in beeld moet, hier past dat in de ruimte die de knoppen vrijlaten ---------- */
  const F = 50, TAN = Math.tan(F / 2 / 180 * Math.PI), C = { x: 0, y: 1, z: 0, ver: 12, hel: .5, xn: 0, yn: 0, vast: false }, oog = new V3(), doel = new V3(), kq = new THREE.Quaternion(), blackQ = kq.setFromEuler(new THREE.Euler(-T[0].beeld().hel, 0, 0)); T[0].kijkNaar(blackQ);
  function camera(dt) {
    const B = tafel ? tafel.beeld() : ZAAL, W = el.clientWidth || 1, HH = el.clientHeight || 1, a = cam.aspect, ligt = a > 1, paneel = Math.max(0, ...[...on.children, ...over.children].map((e) => HH - e.getBoundingClientRect().top + el.getBoundingClientRect().top)), onder = !bezig || B.onder === 'meet' ? Math.max(paneel, 120) + 6 : B.onder + 22, boven = bezig ? 74 : 56;
    const vb = ligt ? (on.classList.contains('breed') ? .38 : .56) : 1, vh = ligt ? (HH - 30) / HH : klem((HH - boven - onder) / HH, .2, 1), xn = ligt ? vb - 1 : 0, yn = ligt ? -.02 : 1 - (boven * 2 / HH + vh), ver = Math.max(B.w / (TAN * a * vb), B.h / (TAN * vh));
    const k = !dt || stil || !C.vast ? 1 : na(3.4, dt); C.vast = true; for (const [s, v] of [['x', B.p[0]], ['y', B.p[1]], ['z', B.p[2]], ['ver', ver], ['hel', B.hel], ['xn', xn], ['yn', yn]]) C[s] = lerp(C[s], v, k);
    const s = Math.sin(C.hel), c = Math.cos(C.hel), zw = stil || bezig ? 0 : .1, dy = C.yn * C.ver * TAN, dx = C.xn * C.ver * TAN * a; doel.set(C.x - dx, C.y - c * dy, C.z + s * dy); oog.set(doel.x + Math.sin(tijd * .4) * zw, doel.y + s * C.ver + Math.sin(tijd * .53) * zw * .4, doel.z + c * C.ver);
    cam.position.set(O.x + oog.x, O.y + oog.y, O.z + oog.z); cam.lookAt(O.x + doel.x, O.y + doel.y, O.z + doel.z); cam.updateMatrixWorld(); if (cam.fov !== F) { cam.fov = F; cam.updateProjectionMatrix(); } if (tafel && !labels.hidden) tafel.labelsZet(); return F;
  }

  /* ---------- Stip loopt met je mee van tafel naar tafel ---------- */
  const plekS = new V3(), vanS = new V3(), naarS = new V3(...T[0].stip); let stipT = 1; plekS.copy(naarS); const kijk = new V3(), h2 = ctx.houder; ctx.fig.pak.rotation.y = 0;
  if (van === 'bj' || van === 'rl') { tafelMenu(T[van === 'rl' ? 1 : 0]); naarS.set(...tafel.stip); plekS.copy(naarS); } else if (open) naarTafel(open); else lobby(); if (maat) kit.groep.add(maat.g);
  return {
    tafel: () => tafel ? tafel.id : '', open: naarTafel,
    // de ander is weg: aan tafel lost de tafel het zelf op, anders gewoon de zaal voor jou alleen
    weg() { if (eind) return; ctx.roep(`${maat.naam} is weg`, 1500); if (!bezig) lobby(); },
    staat: () => ({ tafel: tafel ? tafel.id : '', bezig, wacht: draad.wacht, fiches: H.fiches, ...(tafel ? tafel.staat() : {}) }), get H() { return H; },
    stap(dt) {
      tijd += dt; draad.stap(dt); const p = (tafel || T[0]).stip; if (naarS.x !== p[0]) { vanS.copy(plekS); naarS.set(...p); stipT = 0; } if (stipT < 1) { stipT = Math.min(1, stipT + dt / (stil ? .01 : .9)); plekS.lerpVectors(vanS, naarS, stipT); plekS.y += Math.sin(stipT * Math.PI) * 1.3; } stipG.position.copy(plekS); if ((stipKlok -= dt) < 0) stipDoe = 'wacht'; stip.stap(dt, stipDoe, 0);
      h2.visible = !tafel; h2.position.set(O.x + (cam.aspect > 1 ? 2.1 : 1.5), O.y - .02, O.z + 2.7); h2.rotation.y = -.25; ctx.fig.stap(dt, 'wacht', 0);
      gasten.forEach((g, i) => { g.g.visible = !(i === 0 && samen() && tafel === T[1]); g.g.position.y = -.02 + Math.sin(tijd * 2 + g.f) * .008; const kyaw = klem(Math.sin(tijd * .35 + g.f * 2) * .5, -.5, .5); g.yaw += (kyaw - g.yaw) * na(3, dt); g.kop.rotation.set(tafel === T[1] ? .25 : .04, g.yaw, Math.sin(tijd * 1.1 + g.f) * .05); if (g.ogen) { g.knip -= dt; if (g.knip < -.13) g.knip = 2 + (Math.sin(tijd * 77 + g.f) + 1) * 2; g.ogen.scale.y = g.knip < 0 ? .12 : 1; } });
      if (maat) { const p = tafel ? tafel.maat : cam.aspect > 1 ? [3.3, 2.5, -.3] : [.45, 2.2, -.1]; maat.g.position.set(p[0], -.02, p[1]); maat.g.rotation.y = p[2]; }
      T.forEach((t) => t.stap && t.stap(dt)); kit.kaartStap(dt, 1, tijd); kit.ficheStap(dt, 1); licht.forEach((l, i) => { l.intensity = 15 + .8 * Math.sin(tijd * 1.3 + i); });
      return kijk.set(O.x, O.y, O.z - .5);
    },
    camera,
    opruimen() { draad.stop(); kit.groep.remove(...licht); stip.opruimen(); kit.opruimen(); h2.visible = true; }
  };
}

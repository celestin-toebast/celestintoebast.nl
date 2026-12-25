// Pokercasino: Texas Hold'em met speelfiches tegen vier dieren, elk met een eigen speelstijl. Stip deelt de kaarten en legt uit. Nooit om echt geld.
// Drie dingen om te doen: de les (een vaste oefenhand plus een korte quiz), 'Wie wint?' (alleen de quiz) en een tafel tot er één alle fiches heeft.
// De regels en de bots staan in plein-poker-regels.js. Dat rekent in één keer en geeft gebeurtenissen terug; hier worden die een voor een afgespeeld (draad = een generator, yield getal = wachten, yield functie = wachten tot die waar is).
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [R, { maakBolletje }, { TAU, klem, lerp, na, hoekjes, glad, hoofd, geld, CSS, kaartje, maakKit, maakScherm }] = await Promise.all([haal('./plein-poker-regels.js'), haal('./personages.js'), haal('./plein-casino-kit.js')]), { HANDEN, BOTS } = R;
const PLEK = { x: -150, y: 9, z: 150 };   // eigen plek, los van het eiland
const KWAD = ['Makkelijk', 'Gewoon', 'Moeilijk'], START = 1000;

/* ---------- tafel en stoelen, gemeten vanaf het midden van de tafel. z loopt naar jou toe ---------- */
const TA = 1.5, TB = 2.1, BLAD = 1, STOEL = [[-1.87, -.78], [-1.24, -2.24], [1.24, -2.24], [1.87, -.78]], WAAR = { 0: [], 1: [1], 2: [1, 2], 3: [0, 1, 3], 4: [0, 1, 2, 3] };

export async function poker(ctx) {
  const { THREE, cam, wereld, geluid, S, spaar, bewaar } = ctx, M = ctx.maat || null, samen = () => !!M && !M.weg, { K } = S, O = PLEK, stilM = matchMedia('(prefers-reduced-motion: reduce)').matches, V3 = THREE.Vector3, kit = maakKit(ctx, O, { BLAD, hef: (i) => i < 5 ? .1 : .04 });
  const { groep, weg, vast, KR, doekje, soortje, LT, paviljoen, maakGast, E, OPEN, DICHT, kaarten, leg, wissel, hopen, vluchten, hoop, schuif, vers } = kit, stip = kit.lichteStip(await maakBolletje(THREE));
  const el = document.createElement('div'); el.className = 'pl-eigen pk'; ctx.eigen().innerHTML = `<style>${CSS}</style>`; ctx.eigen().append(el);
  el.innerHTML = `<div class="pk-labels" hidden></div><div class="pk-info" hidden></div><button type="button" class="pk-boek" aria-label="Volgorde van de handen" hidden><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="10" height="15" rx="2"/><path d="m14.500 5.500 5.300 1.600a1.500 1.500 0 0 1 1 1.900l-3 9.700"/></svg></button><div class="pk-on"></div><div class="pk-over"></div>`;
  const $ = (s) => el.querySelector(s), on = $('.pk-on'), over = $('.pk-over'), labels = $('.pk-labels'), va = new V3(), { knop, leeg, blok, zet, venster, sluitVenster, bericht, rust } = maakScherm(geluid, on, over);
  const ovaal = (pr) => kit.ovaal(TA, TB, pr);

  /* ---------- decor: het paviljoen met de pokertafel en een roulette ---------- */
  let wiel; paviljoen((b) => { const L = b.leg, ring = (g, s, k, kr = 1, on2 = null) => { L(s, g, k, [0, 0, 0], 1, null, kr, on2); g.dispose(); };
    // pokertafel: poot, rand met kussen en een gouden bies
    L('lak', S.draai([[0, 0], [1.05, 0], [1.08, .1], [.8, .2], [.5, .34], [.46, .66], [.8, .84], [0, .84]], 36), K.lak, [0, 0, 0], [1, 1, 1.25], null, 1, K.lakDonker); L('goud', S.vormen.ring, K.goud, [0, .13, 0], [1.06, 1.33, .6], [Math.PI / 2, 0, 0]);
    ring(ovaal([[-.02, BLAD - .02], [0, BLAD + .015], [.03, BLAD + .02], [.05, BLAD - .02]]), 'goud', K.goud, 1.1); ring(ovaal([[.03, BLAD - .02], [.06, BLAD + .05], [.12, BLAD + .085], [.2, BLAD + .09], [.28, BLAD + .06], [.33, BLAD], [.32, BLAD - .08], [.27, BLAD - .12]]), 'lak', 0x4a2024, 1.15, 0x2a1018); ring(ovaal([[.27, BLAD - .1], [.3, BLAD - .13], [.29, BLAD - .19], [.24, BLAD - .21]]), 'goud', K.goud); ring(ovaal([[.25, BLAD - .19], [.1, BLAD - .33], [-.5, BLAD - .4]]), 'lak', K.lak, 1, K.lakDonker);
    // krukken voor de gasten
    for (const [x, z] of [...STOEL, [0, -2.72]]) { L('goud', S.draai([[0, 0], [.34, 0], [.34, .04], [.08, .09], [.05, .5], [0, .5]], 20), K.goud, [x, -.02, z]); L('stof', S.draai([[0, 0], [.36, .0], [.42, .07], [.4, .16], [0, .19]], 24), K.stof, [x, .46, z]); }
  });
  // laken met opdruk
  { const t = doekje(768, 1024, (q) => { const v = q.createRadialGradient(384, 470, 60, 384, 512, 560); v.addColorStop(0, '#1f7a55'); v.addColorStop(.7, '#125a40'); v.addColorStop(1, '#0a3b2c'); q.fillStyle = v; q.fillRect(0, 0, 768, 1024); q.strokeStyle = '#e8b65a'; q.lineWidth = 5; q.beginPath(); q.ellipse(384, 512, 318, 446, 0, 0, TAU); q.stroke(); q.lineWidth = 2; q.beginPath(); q.ellipse(384, 512, 304, 430, 0, 0, TAU); q.stroke(); q.fillStyle = '#e8b65a'; q.textAlign = 'center'; q.font = `800 40px ${LT}`; q.globalAlpha = .85; q.fillText('TEXAS HOLD’EM', 384, 176); q.globalAlpha = .5; [0, 1, 2, 3].forEach((s) => soortje(q, s, 384 + (s - 1.5) * 58, 208, 34)); }), g = vast(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2)), m = new THREE.Mesh(g, vast(S.mat('stof', { map: t }))); m.scale.set(TA, 1, TB); m.position.y = BLAD; m.receiveShadow = true; groep.add(m); }
  // roulette, draait rustig door
  { const b = S.bouwer(); b.leg('lak', S.draai([[0, 0], [.62, 0], [.6, .1], [.2, .2], [.16, .7], [.75, .82], [.8, .95], [.74, .98], [0, .9]], 32), K.lak, [0, 0, 0], 1, null, 1, K.lakDonker); const vlakG = new THREE.CircleGeometry(1, 4, 0, TAU / 18).rotateX(-Math.PI / 2); for (let i = 0; i < 18; i++) b.leg('glad', vlakG, i ? i % 2 ? 0xb01c28 : 0x15121f : 0x1c8a4c, [0, .985, 0], .7, [0, i / 18 * TAU, 0]); vlakG.dispose(); b.leg('goud', S.vormen.ring, K.goud, [0, .99, 0], [.72, .72, .5], [Math.PI / 2, 0, 0]); b.leg('goud', S.vormen.ring, K.goud, [0, .99, 0], [.42, .42, .3], [Math.PI / 2, 0, 0]); b.leg('goud', S.draai([[0, 0], [.16, 0], [.05, .08], [.04, .2], [.07, .24], [0, .3]], 16), K.goud, [0, .98, 0]); b.leg('glad', KR, 0xffffff, [.56, 1.02, 0], .045); wiel = b.klaar(false); wiel.children.forEach((m) => weg.push(m.geometry)); wiel.position.set(-3.9, -.05, -2.9); groep.add(wiel); }
  const licht = new THREE.PointLight(0xffc48a, 15, 11, 1.5), licht2 = new THREE.PointLight(0xff8a5a, 16, 12, 1.6); licht.position.set(0, 4.3, .6); licht2.position.set(0, 3.2, -4.6); groep.add(licht, licht2);

  /* ---------- de dieren aan tafel ---------- */
  const gasten = BOTS.map((bot, i) => ({ bot, ...maakGast(bot.id, i) })), mens = M && { bot: { naam: M.naam, wat: '', les: '' }, mens: true, g: M.g, f: 2, blij: 0, sip: 0, denk: 0, tik: 0, x: 0, z: 0, h: 0 }; if (M) groep.add(M.g);
  const stipG = new THREE.Group(); stipG.add(stip.pak); stipG.position.set(0, .62, -2.72); groep.add(stipG); let stipDoe = 'hallo', stipKlok = 3;
  const stipZegt = (d, s = 2) => { stipDoe = d; stipKlok = s; };

  /* ---------- plekken voor de kaarten ---------- */
  const STAPEL = { p: new V3(.16, BLAD + .03, -1.86), q: DICHT, s: .62 }, kijkQ = new THREE.Quaternion();
  const plekBord = (i) => ({ p: new V3((i - 2) * .545, BLAD + .012, .16), q: OPEN, s: 1 }), plekMijn = (j) => ({ p: new V3(-.1 + (j - .5) * .62, BLAD + .3 + j * .012, 1.42), q: kijkQ.clone().multiply(E(0, 0, (j ? -1 : 1) * .06)), s: 1.22 });
  const binnen = (g, a) => { const l = Math.hypot(g.x, g.z + .1); return new V3(g.x - g.x / l * a, 0, g.z - g.z / l * a * 1.05); }, plekBot = (g, j) => { const p = binnen(g, .72), h = g.h; return { p: new V3(p.x + Math.cos(h) * (j - .5) * .2, BLAD + .012 + j * .004, p.z - Math.sin(h) * (j - .5) * .2), q: E(0, h + (j - .5) * .16).multiply(DICHT), s: .5 }; };
  const plekToon = (g, j) => { const zij = Math.abs(g.x) > 1.6, s = Math.sign(g.x); return { p: new V3(s * (zij ? .7 : .6) + (j - .5) * .44, BLAD + .3 + j * .01, zij ? -.52 : -1.3), q: kijkQ.clone().multiply(E(0, 0, (j ? -1 : 1) * .05)), s: .86 }; }, WEG = { p: new V3(-.16, BLAD + .02, -1.86), q: DICHT, s: .5 };

  const knopje = new THREE.Mesh(vast(new THREE.CylinderGeometry(.13, .13, .035, 28)), [vast(new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: .5 })), vast(new THREE.MeshStandardMaterial({ map: doekje(128, 128, (q) => { q.fillStyle = '#fff6e4'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#14112a'; q.font = `800 84px ${LT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.translate(64, 68); q.rotate(-Math.PI / 2); q.fillText('D', 0, 0); }), roughness: .5 })), vast(new THREE.MeshStandardMaterial({ color: 0xf4ead8 }))]); knopje.position.set(0, BLAD + .02, -1.2); knopje.visible = false; knopje.rotation.y = -Math.PI / 2; groep.add(knopje); const knopNaar = new V3(0, BLAD + .02, -1.2);

  /* ---------- toestand ---------- */
  let tafel = null, wie = [], fase = 'menu', niveau = klem(spaar.pokerNiv ?? 0, 0, 2) | 0, aantal = klem(spaar.pokerAantal ?? 3, 2, 4) | 0, coach = spaar.pokerCoach !== false, draad = null, wacht = 0, tot = null, tempo = 1, keuze = null, tijd = 0, zien = null, potH = null, mijnH = null, dichtBij = 0, voorbij = false, adv = null, les = false, aanBeurt = -1, winnaars = [], camT = 1;
  const start = (g) => { draad = g; wacht = 0; tot = null; }, spoel = () => tempo > 1;
  const ME = { x: .98, z: 1.36 }, MIJNINZET = { x: 0, z: .78 }, POT = { x: 0, z: -.84 };

  function boek(mijn = null) { const s = mijn && mijn.length >= 5 ? R.soortVan(R.score(mijn)) : -1; geluid.stap(); const d = venster('pk-vol', `<h2>Welke hand is het hoogst?</h2><p style="margin-bottom:6px">Van hoog naar laag. Je beste vijf kaarten tellen.</p><div class="pl-lijst">${HANDEN.map((h, i) => `<div class="pk-hand${i === s ? ' mijn' : ''}"><div><b>${h.naam}</b><i>${i === s ? 'Dit heb jij nu' : h.engels}</i><span class="w">${h.wat}</span></div><div class="pk-rij">${h.kaarten.map((k, j) => kaartje(k, j < h.telt ? '' : 'dof')).join('')}</div></div>`).reverse().join('')}</div>`, [knop('Sluiten', sluitVenster)]); const m = d.querySelector('.mijn'); if (m) m.scrollIntoView({ block: 'center' }); }
  $('.pk-boek').onclick = () => { geluid.wek(); if (over.firstChild) sluitVenster(); else boek(zien && zien.k0 ? [...zien.k0, ...zien.bord] : null); };

  /* ---------- menu ---------- */
  function menu() {
    fase = 'menu'; vanSamen = false; leeg(); labels.hidden = $('.pk-info').hidden = $('.pk-boek').hidden = true; if (samen()) return samenMenu(); const nieuw = !spaar.pokerGeleerd, oud = spaar.pokerTafel, geldig = oud && Array.isArray(oud.fiches) && oud.fiches.length >= 2 && oud.fiches.length <= 5 && oud.fiches[0] > 0;
    const keus = (naam, l, nu) => `<label>${naam}</label><div class="pk-kies" data-g="${naam}">${l.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === nu}">${t}</button>`).join('')}</div>`;
    const rijen = [[knop(nieuw ? 'Eerst leren' : 'De les', () => begin(leerles()), nieuw ? 'pl-ja' : 'pl-nee'), knop('Wie wint?', () => begin(quizles(8)), 'pl-nee')], [knop('Nieuwe tafel', () => nieuweTafel(), nieuw || geldig ? 'pl-nee' : 'pl-ja')]]; if (geldig) rijen[1].push(knop('Speel verder', () => nieuweTafel(oud), 'pl-ja')); if (ctx.casino) rijen.push([knop('Terug naar het casino', ctx.casino, 'pl-nee')]);
    const d = venster('pk-menu', `<h2>Pokercasino</h2><p>Texas Hold’em met speelfiches. ${nieuw ? 'Stip leert het je in een paar minuten.' : 'Win alle fiches van de tafel.'}</p>${keus('Hoe goed zijn de anderen?', KWAD.map((t, i) => [i, t]), niveau)}${keus('Tegen hoeveel spelers?', [[2, '2'], [3, '3'], [4, '4']], aantal)}`, ...rijen);
    d.querySelectorAll('.pk-kies').forEach((g, i) => { g.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; geluid.wek(); geluid.tik(); if (i) aantal = +b.dataset.v; else niveau = +b.dataset.v; g.querySelectorAll('button').forEach((q) => q.setAttribute('aria-pressed', q === b)); if (i) zitten(kiesBots(aantal)); }; });
  }
  // wie zit waar: de ander zit bij allebei achteraan, waar je hem goed ziet. Zelfde kring, gezien vanaf je eigen stoel
  const plekGast = (bots) => bots.length > 1 ? 2 : 1, rijBaas = (b) => { const l = [...b]; l.splice(plekGast(b) - 1, 0, 'mens'); return l; }, rijGast = (b) => { const w = plekGast(b); return [...b.slice(w - 1), 'mens', ...b.slice(0, w - 1)]; };
  // samen: de gastheer kiest hoe de tafel eruitziet, de ander wacht even
  function samenMenu() {
    zitten(M.ik ? rijGast(kiesBots(erbij)) : rijBaas(kiesBots(erbij))); if (M.ik) { venster('', `<h2>Poker</h2><p>${M.naam} maakt de tafel klaar. Je begint met ${geld(START)} fiches, net als iedereen.</p>`); start(meespelen()); return; }
    const keus = (naam, l, nu, d = false) => `<label>${naam}</label><div class="pk-kies" style="grid-template-columns:repeat(${l.length},1fr)">${l.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === nu}"${d ? ' disabled' : ''}>${t}</button>`).join('')}</div>`;
    const d = venster('pk-menu', `<h2>Poker met ${M.naam}</h2><p>Iedereen begint met ${geld(START)} fiches. Je ziet alleen je eigen kaarten.</p>${keus('Wie doen er nog meer mee?', [[0, 'Niemand'], [1, '1 dier'], [2, '2'], [3, '3']], erbij)}${keus('Hoe goed zijn de dieren?', KWAD.map((t, i) => [i, t]), niveau)}`, [knop('Terug', ctx.casino, 'pl-nee'), knop('Beginnen', samenBegin, 'pl-ja')]);
    d.querySelectorAll('.pk-kies').forEach((g, i) => { g.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; geluid.wek(); geluid.tik(); if (i) niveau = +b.dataset.v; else erbij = +b.dataset.v; g.querySelectorAll('button').forEach((q) => q.setAttribute('aria-pressed', q === b)); if (!i) zitten(rijBaas(kiesBots(erbij))); }; });
  }
  function samenBegin() { const bots = kiesBots(erbij), n = bots.length + 2, fich = Array(n).fill(START), dealer = Math.floor(Math.random() * n); bewaar({ pokerNiv: niveau, pokerErbij: erbij }); vanSamen = true; les = false; M.stuur({ t: 'start', bots, niveau, dealer }); zitten(rijBaas(bots)); sluitVenster(); dek(fich, { dealer }); camT = 0; fase = 'spel'; start(speelTafel(bots)); }
  let erbij = klem(spaar.pokerErbij ?? 2, 0, 3) | 0, vanSamen = false, berichtNr = 0, kijkMee = false, vast0 = null;   // vast0 = stand aan het begin van de hand, als de gastheer wegvalt
  const kiesBots = (n) => [0, 1, 2, 3].slice(0, n), begin = (g) => { sluitVenster(); camT = 0; fase = 'spel'; start(g); };
  // zet de dieren op hun stoel. wie[i] = gast van speler i (0 = jij)
  function zitten(l) { wie = [null]; gasten.forEach((g) => { g.g.visible = false; }); const pl = WAAR[l.length]; if (mens) M.g.visible = false; l.forEach((b, i) => { const g = b === 'mens' ? mens : gasten[b], [x, z] = STOEL[pl[i]]; g.x = x; g.z = z; g.h = Math.atan2(-x, -z + (Math.abs(x) > 1.6 ? .9 : .2)); g.g.position.set(x, 0, z); g.g.rotation.y = g.h; g.g.visible = !g.mens || samen(); g.blij = g.sip = 0; wie.push(g); }); }

  /* ---------- een tafel klaarzetten ---------- */
  function dek(fich, meer = {}) {
    kaarten.forEach((c) => { c.aan = false; }); hopen.length = vluchten.length = 0; wissel.clear(); tafel = R.maakTafel(fich, meer); zien = { fiches: [...fich], inzet: fich.map(() => 0), pot: 0, bord: [], k0: null, toon: fich.map(() => false) }; winnaars = []; aanBeurt = -1;
    mijnH = fich.map((f, i) => { if (!i) return { st: hoop(ME.x, ME.z, f), inz: hoop(MIJNINZET.x, MIJNINZET.z) }; const g = wie[i], a = binnen(g, .52), b = binnen(g, 1.12), zij = Math.abs(g.x) > 1.6; return { st: hoop(a.x + (zij ? .06 * Math.sign(g.x) : Math.sign(g.x) * .34), a.z + (zij ? .42 : .02), f), inz: hoop(b.x, zij ? b.z - .02 : b.z + .08) }; }); potH = hoop(POT.x, POT.z);
    labels.innerHTML = fich.map((_, i) => `<div class="pk-tag"><span></span><b></b></div><div class="pk-zegt"></div>`).join('') + '<div class="pk-pot" hidden></div>'; labels.hidden = false; tags = [...labels.querySelectorAll('.pk-tag')]; zegt = [...labels.querySelectorAll('.pk-zegt')].map((e) => ({ e, t: 0 })); fich.forEach((_, i) => { tags[i].firstChild.textContent = i ? wie[i].bot.naam : 'Jij'; }); $('.pk-boek').hidden = false; toonStand();
  }
  let tags = [], zegt = [];
  function toonStand() { if (!zien) return; zien.fiches.forEach((f, i) => { const b = tags[i].lastChild, t = f || !zien.weg || !zien.weg[i] ? geld(f) : 'Af'; if (b.textContent !== t) b.textContent = t; const c = `pk-tag${i === aanBeurt ? ' nu' : ''}${zien.uit && zien.uit[i] ? ' uit' : ''}${winnaars.includes(i) ? ' wint' : ''}`; if (tags[i].className !== c) tags[i].className = c; }); const p = labels.querySelector('.pk-pot'); p.hidden = !zien.pot; p.textContent = `Pot ${geld(zien.pot)}`; $('.pk-info').innerHTML = les ? 'Oefenhand' : `Hand ${tafel.hand}<br>Blinds <b>${(tafel.groot ? [tafel.klein, tafel.groot] : R.blindsVan(tafel.hand)).join(' / ')}</b>`; $('.pk-info').hidden = !tafel.hand; }
  const zeg = (i, t, soort = '') => { const z = zegt[i]; z.e.textContent = t; z.e.className = `pk-zegt aan ${soort}`; z.t = 2.2; };
  const kaartVan = (i, j) => kaarten[5 + i * 2 + j];

  /* ---------- gebeurtenissen afspelen ---------- */
  function* speelAf(ev) {
    for (const e of ev) {
      const H = e.i !== undefined ? mijnH[e.i] : null, g = e.i ? wie[e.i] : null;
      const inleg = (n) => { zien.fiches[e.i] -= n; H.st.n = zien.fiches[e.i]; vers(); geluid.tik(); schuif(n, H.st, H.inz, .34, () => { H.inz.n += n; zien.inzet[e.i] += n; zien.pot += n; geluid.stap(); toonStand(); }); if (g) g.tik = 1; };
      if (e.wat === 'begin') { zien.uit = tafel.sp.map((p) => p.weg); zien.weg = [...zien.uit]; zien.pot = 0; zien.bord = []; zien.k0 = null; zien.toon.fill(false); winnaars = []; knopje.visible = true; const w0 = wie[e.dealer], zd = w0 && Math.sign(w0.x); if (!w0) knopNaar.set(-.95, BLAD + .02, 1.2); else if (Math.abs(w0.x) > 1.6) knopNaar.set(zd * 1.02, BLAD + .02, -1.12); else knopNaar.set(zd * .5, BLAD + .02, -1.62); toonStand(); yield .35; }
      else if (e.wat === 'blind') { inleg(e.n); zeg(e.i, `${e.klein ? 'Kleine' : 'Grote'} blind ${e.n}`); yield les ? .7 : .4; }
      else if (e.wat === 'kaart') { const c = kaartVan(e.i, e.n); Object.assign(c, { aan: true, k: e.k ?? 52, gloei: 0, dof: 1, na: false }); c.p.copy(STAPEL.p); c.q.copy(STAPEL.q); c.s = STAPEL.s; leg(c, e.i ? plekBot(g, e.n) : plekMijn(e.n), .4, .5); if (!e.i) (zien.k0 = zien.k0 || []).push(e.k); geluid.stap(); yield .11; }
      else if (e.wat === 'pas') { zeg(e.i, 'Past', 'pas'); zien.uit[e.i] = true; for (const j of [0, 1]) leg(kaartVan(e.i, j), WEG, .4, .3, j * .06); for (const j of [0, 1]) kaartVan(e.i, j).na = true; geluid.stap(); if (g) g.sip = .5; toonStand(); yield .5; }
      else if (e.wat === 'check') { zeg(e.i, 'Checkt'); geluid.trom(.1); if (g) g.tik = 1; yield .5; }
      else if (e.wat === 'mee') { inleg(e.n); zeg(e.i, e.allin ? `All-in ${geld(e.n)}` : `Gaat mee ${geld(e.n)}`, e.allin ? 'op' : ''); yield .55; }
      else if (e.wat === 'verhoog') { inleg(e.n); zeg(e.i, e.allin ? `All-in ${geld(e.naar)}` : e.eerst ? `Zet ${geld(e.naar)} in` : `Verhoogt naar ${geld(e.naar)}`, 'op'); if (e.allin) { geluid.dreun(); ctx.roep('All-in!', 900); } yield .7; }
      else if (e.wat === 'terug') { schuif(e.n, H.inz, H.st, .35, () => { H.st.n += e.n; vers(); }); H.inz.n -= e.n; zien.pot -= e.n; zien.fiches[e.i] += e.n; toonStand(); yield .4; }
      else if (e.wat === 'veeg') { yield .25; mijnH.forEach((h) => { const n = h.inz.n; if (n) { h.inz.n = 0; schuif(n, h.inz, POT, .38, () => { potH.n += n; }); } }); vers(); zien.inzet.fill(0); geluid.land(); yield .5; }
      else if (e.wat === 'bord') { for (const k of e.k) { const n = zien.bord.length, c = kaarten[n]; zien.bord.push(k); Object.assign(c, { aan: true, k, gloei: 0, dof: 1 }); c.p.copy(STAPEL.p); c.q.copy(STAPEL.q); c.s = STAPEL.s; leg(c, plekBord(n), .45, .55); geluid.stap(); yield .2; } stipZegt('wacht', 1); yield .45; }
      else if (e.wat === 'open') { ctx.roep('Kaarten open', 1100); yield* toonKaarten(e.wie, e.k); yield .8; }
      else if (e.wat === 'toon') { yield* toonKaarten(e.wie, e.k); yield .3; }
      else if (e.wat === 'einde') yield* einde(e);
    }
  }
  function* toonKaarten(l, kk) { for (const i of l) { if (zien.toon[i]) continue; zien.toon[i] = true; if (i) { if (kk) for (const j of [0, 1]) kaartVan(i, j).k = kk[l.indexOf(i)][j]; for (const j of [0, 1]) leg(kaartVan(i, j), plekToon(wie[i], j), .42, .25, j * .07); geluid.stap(); yield .3; } } }
  function* einde(e) {
    aanBeurt = -1; const mijn = [...tafel.sp[0].k, ...tafel.bord]; if (!e.gepast) { const w = e.winnaars[0], v = new Set(R.besteVijf([...tafel.sp[w].k, ...tafel.bord])); kaarten.forEach((c, n) => { if (!c.aan) return; const van = n < 5 ? -1 : (n - 5) >> 1, mee = v.has(c.k) || (van >= 0 && e.winnaars.includes(van)); c.dof = mee ? 1 : .55; c.gloei = v.has(c.k) ? 1 : 0; }); geluid.sleutel(5); yield .7; }
    winnaars = [...e.winnaars]; const n = potH.n; potH.n = 0; vers(); e.krijgt.forEach((q, i) => { if (q) schuif(q, POT, mijnH[i].st, .55, () => { mijnH[i].st.n += q; zien.fiches[i] += q; vers(); toonStand(); }); }); void n; zien.pot = 0; toonStand(); geluid.land();
    wie.forEach((g, i) => { if (!g || zien.weg[i]) return; if (e.krijgt[i]) g.blij = 1.6; else if (!zien.uit[i]) g.sip = 1.4; }); if (e.krijgt[0]) { geluid.turbo(); stipZegt('juich', 2.4); wereld.vonk(26, O.x, O.y + 1.5, O.z + 1, { kleur: 0xffc040, kracht: 3, spreid: 3, op: 4, maat: .06 }); } else if (!e.gepast && !tafel.sp[0].uit) { stipZegt('sip', 1.6); geluid.weg(); } yield .8; laatste = { e, mijn };
  }
  let laatste = null;

  /* ---------- jouw beurt ---------- */
  const TIP = { pas: 'pas', check: 'mee', mee: 'mee', verhoog: 'op' };
  function beurt(alleen = null, uitleg = null) {
    const m = R.mag(tafel); adv = adv || R.advies(tafel, 0); keuze = null; const tip = alleen ? TIP[alleen] : coach ? TIP[adv.doe] : '', rij = blok('pk-kn', ''), kies = (k) => { if (keuze) return; keuze = k; leeg(); };
    const allin = m.mee >= tafel.sp[0].fiches && m.mee > 0, kn = [['pas', `Passen<small>fold</small>`, () => kies({ soort: 'pas' })], ['mee', m.check ? 'Check<small>gratis</small>' : allin ? `All-in<small>${geld(m.mee)}</small>` : `Meegaan<small>call ${geld(m.mee)}</small>`, () => kies({ soort: m.check ? 'check' : 'mee' })], ['op', tafel.hoogste ? 'Verhogen<small>raise</small>' : 'Inzetten<small>bet</small>', () => { if (alleen) return kies({ soort: 'verhoog', naar: les.naar }); verhoog(m, kies); }]].map(([s, t, f]) => { const b = knop(t, f, s + (s === tip ? ' tip' : '')); if (alleen && s !== tip || s === 'op' && !m.verhoog || s === 'pas' && m.check) b.disabled = true; return b; }); rij.append(...kn);
    if (uitleg) { zet(blok('pk-stip', `<div class="pk-kop"><b>${uitleg[0]}</b></div><p>${uitleg[1]}</p>`), rij); return; }
    const [nu, straks] = adv.heb.split('. '), d = blok('pk-stip', coach ? `<div class="pk-kop"><b>${hoofd(nu)}</b><span class="pk-kans ${adv.kans > .5 ? 'hoog' : adv.kans < .2 ? 'laag' : ''}">kans ± ${adv.rond}%</span></div>` : `<div class="pk-kop" style="margin:0"><b>${hoofd(nu)}</b></div>`), r = blok('pk-meer', `<p>${coach ? (straks ? straks + '. ' : '') + adv.tekst : 'Jij bent aan de beurt.'}</p>`); r.append(knop(coach ? 'Hulp uit' : 'Help me', () => { coach = !coach; bewaar({ pokerCoach: coach }); beurt(); }, '')); d.append(r); zet(d, rij);
  }
  function verhoog(m, kies) {
    const p = R.potVan(tafel) + m.mee, stapje = R.EENHEID, rond = (n) => klem(Math.round(n / stapje) * stapje, m.min, m.max); let naar = rond(coach && adv.doe === 'verhoog' ? adv.naar : m.min); const inzet = !tafel.hoogste;
    const d = blok('pk-stip', `<div class="pk-kop"><b>${inzet ? 'Hoeveel zet je in?' : 'Verhogen naar hoeveel?'}</b><span class="pk-kans">jij hebt ${geld(tafel.sp[0].fiches)}</span></div><div class="pk-hoe"></div><div class="pk-stel"></div>`), hoe = d.querySelector('.pk-hoe'), stel = d.querySelector('.pk-stel'), sl = document.createElement('input'); Object.assign(sl, { type: 'range', min: m.min, max: m.max, step: stapje, value: naar }); sl.setAttribute('aria-label', 'Bedrag');
    const ja = knop('', () => kies({ soort: 'verhoog', naar }), 'op'), toon = () => { sl.value = naar; ja.innerHTML = `${naar >= m.max ? 'All-in' : inzet ? 'Zet in' : 'Verhoog'}<small>${inzet ? '' : 'naar '}${geld(naar)}</small>`; }, naarN = (n) => { naar = rond(n); toon(); };
    for (const [t, n] of [['Laagst', m.min], ['Halve pot', tafel.hoogste + p / 2], ['Hele pot', tafel.hoogste + p], ['Alles', m.max]]) hoe.append(knop(`${t}<small>${geld(rond(n))}</small>`, () => naarN(n), '')); sl.oninput = () => { naar = rond(+sl.value); toon(); }; const st = Math.max(stapje, tafel.groot / 2); stel.append(knop('−', () => naarN(naar - st), ''), sl, knop('+', () => naarN(naar + st), '')); const rij = blok('pk-kn', ''); rij.style.gridTemplateColumns = '1fr 2fr'; rij.append(knop('Terug', () => beurt(), ''), ja); toon(); zet(d, rij);
  }
  const wachten = () => { if (!tafel.sp[0].uit) { const t = zien.k0 && zien.k0.length === 2 ? hoofd(R.heb(zien.k0, zien.bord).split('. ')[0]) : ''; rust(aanBeurt > 0 ? `${wie[aanBeurt].bot.naam} denkt na` : 'Stip deelt', t ? `Jij hebt: ${t[0].toLowerCase()}${t.slice(1)}` : ''); } else rust(kijkMee ? 'Je kijkt mee' : 'Jij doet even niet mee', 'Kijk hoe de anderen spelen.', spoel() || vanSamen && samen() && !tafel.sp[mensI()].uit ? null : ['Doorspoelen', () => { tempo = snelT = 5; wachten(); }]); };

  /* ---------- samen ---------- */
  // de gastheer vertelt de ander wat er gebeurde, zonder de kaarten die hij niet mag zien
  const deel = (ev) => { if (vanSamen && samen() && !M.ik) M.stuur({ t: 'ev', nr: ++berichtNr, ...R.zicht(tafel, ev, wie.indexOf(mens)) }); }, vrij = () => gasten.findIndex((g) => !wie.includes(g)), mensI = () => wie.indexOf(mens);
  // op de telefoon van de ander: afspelen wat de gastheer stuurt, en je eigen keuze terugsturen
  function* meespelen() {
    let m = null; yield () => (m = M.krijg('start')); const bots = (Array.isArray(m.bots) ? m.bots : []).filter((b) => b >= 0 && b < 4).slice(0, 3), n = bots.length + 2; niveau = klem(m.niveau | 0, 0, 2); vanSamen = true; les = false; kijkMee = false; const rij = rijGast(bots); zitten(rij); sluitVenster(); const dealer = (m.dealer - plekGast(bots) + n) % n; dek(Array(n).fill(START), { dealer }); vast0 = { fiches: Array(n).fill(START), dealer, hand: 0, rij }; camT = 0; fase = 'spel'; stipZegt('hallo', 2.5); rust('Welkom aan tafel', 'Win alle fiches. De blinds gaan elke zes handen omhoog.');
    for (;;) {
      m = null; yield () => (m = M.krijg('ev')); if (!m.foto || !Array.isArray(m.ev)) continue; if (m.ev[0].wat === 'begin') { snelT = 1; veegKaarten(); yield .35; const was = tafel.groot; tafel = m.foto; if (was && tafel.groot > was) ctx.roep(`Blinds ${tafel.klein} / ${tafel.groot}`, 1300); } else tafel = m.foto; tempo = Math.max(snelT, M.heeft('ev') ? 3 : 1);   // loopt dit beeld achter, dan even sneller
      if (!tafel.sp[0].uit) wachten(); yield* speelAf(m.ev);
      if (tafel.fase === 'klaar') { yield* afloop(); vast0 = { ...vast0, fiches: tafel.sp.map((p) => p.fiches), dealer: tafel.dealer, hand: tafel.hand }; if (yield* naHand()) return; }
      else if (tafel.aan === 0) { aanBeurt = 0; adv = R.advies(tafel, 0); toonStand(); geluid.sleutel(0); beurt(); yield () => keuze; const k = keuze; if (k.soort === 'pas') setTimeoutLoos = true; aanBeurt = -1; M.stuur({ t: 'keus', nr: m.nr, soort: k.soort, naar: k.naar }); wachten(); }
      else { aanBeurt = tafel.aan; toonStand(); wachten(); }
    }
  }
  const veegKaarten = () => kaarten.forEach((c) => { if (c.aan) { leg(c, WEG, .3, .15); c.na = true; c.gloei = 0; c.dof = 1; } });
  // wie doet er nog mee? Geeft true als de tafel klaar is
  function* naHand() {
    const over2 = tafel.sp.flatMap((p, i) => p.fiches > 0 ? [i] : []), af = zien.weg; zien.weg = tafel.sp.map((p) => p.fiches <= 0); toonStand(); wie.forEach((g, i) => { if (g && zien.weg[i]) g.sip = 9; });
    const mi = samen() ? mensI() : -1, zijNog = mi > 0 && !zien.weg[mi]; if (mi > 0 && zien.weg[mi] && !(af && af[mi]) && over2.length > 1 && tafel.sp[0].fiches) ctx.roep(`${M.naam} ligt eruit`, 1500);
    if (over2.length === 1 || !tafel.sp[0].fiches && !zijNog) { yield* klaar(tafel.sp[0].fiches ? 1 : plaats0 || over2.length + 1, over2.length === 1 ? over2[0] : 0); return true; }
    if (!tafel.sp[0].fiches && !kijkMee) { plaats0 = over2.length + 1; kijkMee = true; let ok = ''; bericht('Je fiches zijn op', [`Je wordt ${plaats0}e. ${M.naam} speelt nog. Je kunt meekijken.`], [['Stoppen', () => { ok = 'stop'; }, 'pl-nee'], ['Meekijken', () => { ok = 'kijk'; }]]); const t0 = tijd; yield () => ok || !samen() || tijd - t0 > 20; leeg(); if (ok === 'stop') { stopt = true; M.stop(); yield* klaar(plaats0); return true; } }
    return false;
  }
  let plaats0 = 0, snelT = 1, stopt = false;
  // de ander is weg. De gastheer laat een dier op zijn plek verder spelen. Viel de gastheer weg, dan begint deze hand opnieuw en deel je zelf
  function maatWeg() {
    if (fase === 'einde' || stopt) return; if (fase === 'menu' || !vanSamen) { ctx.roep(`${M.naam} is weg`, 1500); draad = null; return menu(); }
    const i = mensI(), g = gasten[vrij()]; if (!M.ik) { ctx.roep(`${M.naam} is weg`, 1500); if (i < 0) return; neemPlek(i, g); if (!zien.weg || !zien.weg[i]) zeg(i, 'Ik speel verder!'); return; }
    if (!vast0.fiches[0]) return start(klaar(plaats0 || 2)); start(alleenVerder());
  }
  function neemPlek(i, g) { const m = wie[i]; Object.assign(g, { x: m.x, z: m.z, h: m.h, blij: 0, sip: 0, denk: m.denk }); wie[i] = g; g.g.position.set(g.x, 0, g.z); g.g.rotation.y = g.h; g.g.visible = !(zien.weg && zien.weg[i]) || !!tafel.sp[i].fiches; if (tags[i]) tags[i].firstChild.textContent = g.bot.naam; }
  function* alleenVerder() {
    leeg(); sluitVenster(); aanBeurt = -1; const nieuw = vrij(), l = vast0.rij.map((b) => b === 'mens' ? nieuw : b); let ok = false; bericht(`${M.naam} is weg`, [`${BOTS[nieuw].naam} neemt de plek over. Deze hand telt niet: iedereen krijgt zijn inzet terug.`], [['Verder spelen', () => { ok = true; }]]); yield () => ok; leeg(); zitten(l); dek(vast0.fiches, { dealer: vast0.dealer, hand: vast0.hand }); tempo = 1; yield* speelTafel(l, true);
  }

  /* ---------- een hele tafel ---------- */
  function nieuweTafel(oud = null) { const l = oud ? oud.bots : kiesBots(aantal); if (oud) niveau = klem(oud.niveau, 0, 2); les = false; vanSamen = false; bewaar({ pokerNiv: niveau, pokerAantal: aantal, pokerTafel: null }); zitten(l); sluitVenster(); dek(oud ? oud.fiches : [START, ...l.map(() => START)], oud ? { dealer: oud.dealer, hand: oud.hand } : { dealer: Math.floor(Math.random() * (l.length + 1)) }); camT = 0; fase = 'spel'; start(speelTafel(l)); }
  function* speelTafel(l, midden = false) {
    const eersteKeer = !spaar.pokerPotjes && !vanSamen; kijkMee = false; plaats0 = 0; if (!midden) { bewaar({ pokerPotjes: (spaar.pokerPotjes || 0) + 1 }); stipZegt('hallo', 2.5); rust('Welkom aan tafel', 'Win alle fiches. De blinds gaan elke zes handen omhoog.'); yield 1.6; }
    if (eersteKeer && !midden) { let ok = false; bericht('Wie zitten er aan tafel?', l.map((b) => `<b>${BOTS[b].naam}:</b> ${BOTS[b].wat}`), [['Delen maar', () => { ok = true; }]]); yield () => ok; }
    for (let hand = 0; ; hand++) {
      tempo = 1; veegKaarten(); yield .35; const was = tafel.hand ? R.blindsVan(tafel.hand)[1] : 0, ev = R.nieuweHand(tafel); deel(ev); if (hand && tafel.groot > was) ctx.roep(`Blinds ${tafel.klein} / ${tafel.groot}`, 1300); wachten(); yield* speelAf(ev); yield* ronde();
      yield* afloop(); if (yield* naHand()) return;
      if (!vanSamen) bewaar({ pokerTafel: { bots: l, fiches: tafel.sp.map((p) => p.fiches), dealer: tafel.dealer, hand: tafel.hand, niveau } });
    }
  }
  function* ronde(script = null) {
    while (tafel.fase !== 'klaar') { const i = tafel.aan; aanBeurt = i; adv = null; toonStand(); let k;
      if (script) k = yield* script(i); else if (!i) { adv = R.advies(tafel, 0); geluid.sleutel(0); beurt(); yield () => keuze; k = keuze; } else if (wie[i].mens) { wachten(); wie[i].denk = 1; let m = null; yield () => (m = M.krijg('keus', (b) => b.nr === berichtNr)) || !wie[i].mens; wie[i].denk = 0; k = m ? { soort: ['pas', 'check', 'mee', 'verhoog'].includes(m.soort) ? m.soort : 'pas', naar: Number.isFinite(m.naar) ? m.naar : 0 } : R.botKeuze(tafel, wie[i].bot, niveau); } else { wachten(); wie[i].denk = 1; k = R.botKeuze(tafel, wie[i].bot, niveau); yield .55 + Math.random() * .7 + (k.soort === 'verhoog' ? .4 : 0); wie[i].denk = 0; }
      if (!i && k.soort === 'pas') setTimeoutLoos = true; aanBeurt = -1; const ev = R.doe(tafel, k); deel(ev); if (!i) wachten(); yield* speelAf(ev); }
  }
  let setTimeoutLoos = false;
  // na de hand: wie won en waarom
  function* afloop() {
    const { e, mijn } = laatste, naam = (i) => i ? wie[i].bot.naam : 'Jij', w = e.winnaars, ik = w.includes(0), bod = tafel.bord, k = (i) => [...tafel.sp[i].k, ...bod]; let ok = false; const tekst = []; let kop;
    if (w.length > 1) kop = `${w.map(naam).join(' en ')} delen de pot`; else kop = ik ? `Jij wint ${geld(e.krijgt[0])}` : `${naam(w[0])} wint ${geld(e.krijgt[w[0]])}`;
    if (e.gepast) tekst.push(ik ? 'Iedereen past. Je hoeft je kaarten dan niet te laten zien.' : setTimeoutLoos ? 'De anderen pasten ook.' : 'Alle anderen pasten.');
    else { const ander = e.sc.map((s, i) => [s, i]).filter(([s, i]) => s >= 0 && !w.includes(i)).sort((a, b) => b[0] - a[0])[0]; tekst.push(`${ik ? 'Jij hebt' : naam(w[0]) + ' heeft'} <b>${R.zin(k(w[0]))}</b>.`); if (!tafel.sp[0].uit && !ik) tekst.push(`Jij hebt ${R.zin(k(0))}. ${R.waarom(k(w[0]), k(0))}`); else if (ander && w.length < 2) tekst.push(`${naam(ander[1])} heeft ${R.zin(k(ander[1]))}. ${R.waarom(k(w[0]), k(ander[1]))}`); else if (w.length > 1) tekst.push('Hun beste vijf kaarten zijn precies even goed.'); if (tafel.sp[0].uit && coach && bod.length === 5 && R.score(mijn) > Math.max(...e.sc)) tekst.push('Jij had deze gewonnen. Passen was toch niet dom: dat kon je niet weten.'); }
    if (coach && !ik && w[0] && wie[w[0]].bot.les && Math.random() < .3) tekst.push(wie[w[0]].bot.les); setTimeoutLoos = false; bericht(kop, tekst, [['Volgende hand', () => { ok = true; }]]); toonStand();
    // samen: verder als jullie allebei zover zijn, of na een halve minuut
    const zijn = samen() && vanSamen && mensI() > 0 && tafel.sp[mensI()].fiches > 0, t0 = tijd, h = tafel.hand; yield () => ok || vanSamen && samen() && (tijd - t0 > (kijkMee ? 6 : 30) || M.ik && M.heeft('ev')); leeg(); if (!vanSamen || !samen()) return; if (M.ik) { M.stuur({ t: 'verder', h }); return rust(`Wachten op ${M.naam}`); } if (!zijn) return; rust(`Wachten op ${M.naam}`); yield () => !samen() || M.krijg('verder', (b) => b.h === h) || tijd - t0 > 31;
  }
  function* klaar(plaats, wint = 0) {
    const metZijn = vanSamen && wint > 0 && wie[wint] ? wie[wint].bot.naam : ''; if (vanSamen && samen()) { M.zeg(metZijn === M.naam ? 'juich' : 'sip', 6); } bewaar({ ...(vanSamen ? {} : { pokerTafel: null }), ...(plaats === 1 ? { poker: (spaar.poker || 0) + 1 } : {}) }); labels.hidden = $('.pk-info').hidden = $('.pk-boek').hidden = true; leeg(); fase = 'einde'; camT = 0; voorbij = plaats === 1; if (voorbij) { geluid.record(); ctx.roep('Gewonnen!', 1800); stipZegt('juich', 9); } else stipZegt('hallo', 3); yield 1.4;
    const n = [40, 25, 18, 14, 12][plaats - 1] + (plaats === 1 ? niveau * 10 : 0); ctx.klaar({ kop: plaats === 1 ? 'Alle fiches zijn van jou!' : `Je wordt ${plaats}e`, tekst: plaats === 1 ? `Je wint van iedereen aan de tafel (${KWAD[niveau].toLowerCase()}).` : metZijn ? `${metZijn} wint alle fiches van de tafel.` : 'Je fiches zijn op. Dat hoort bij poker.', sleutels: n, gewonnen: plaats === 1, wacht: 300 });
  }

  /* ---------- de les: een vaste oefenhand, daarna de quiz ---------- */
  function* leerles() {
    les = { naar: 60 }; zitten([0, 1]); dek([START, START, START], { dealer: 2 }); stipZegt('hallo', 3); const lees = function* (kop, tekst, stap, t = 'Verder') { let ok = false; bericht(kop, tekst, [[t, () => { ok = true; }]], stap); yield () => ok; leeg(); };
    yield 1; yield* lees('Zo win je bij poker', ['In het midden komt een <b>pot</b> met fiches. Wie de hand wint, krijgt de pot.', 'Je wint als jij de beste kaarten hebt, of als alle anderen stoppen.'], 'Les, deel 1 van 3');
    const K2 = R.kaart, vol = ['8r', 'Ks', 'Kh', '5k', 'Qs', '9h', '3s', 'Kr', '7h', '2k', 'Jr', '4s', 'Ar', '9k'].map(K2), ev = R.nieuweHand(tafel, vol), eersteKaart = ev.findIndex((q) => q.wat === 'kaart'); rust('Stip deelt'); yield* speelAf(ev.slice(0, eersteKaart));
    yield* lees('Twee spelers moeten iets inzetten', ['Dat heten de <b>kleine blind</b> (10) en de <b>grote blind</b> (20). Zo zit er altijd iets in de pot.', 'De witte knop met de D schuift elke hand door. De twee spelers erna betalen.'], 'Les, deel 1 van 3'); yield* speelAf(ev.slice(eersteKaart));
    yield* lees('Dit zijn jouw kaarten', ['Iedereen krijgt er twee. Alleen jij ziet die van jou: een <b>heer</b> (K) en een <b>negen</b>.', 'J is de boer, Q de vrouw, K de heer en A de aas. De aas is het hoogst.'], 'Les, deel 1 van 3');
    const STAPJES = [['mee', 'Meegaan', 'Je kaarten zijn best goed. Tik op Meegaan en betaal 20, net zoveel als de grote blind.'], ['verhoog', 'Je hebt nu een paar heren!', 'Jouw heer en de heer op tafel. Dat is sterk, dus zet 60 in. De anderen moeten dan betalen of stoppen.'], ['check', 'Niets nieuws', 'Uil checkt: hij zet niets in. Jij mag dat ook doen. Check is gratis.'], ['mee', 'Twee paar: heren en negens', 'Uil zet 100 in. Jouw hand is nog sterker geworden, dus ga mee.']]; let beurtNr = 0; const uil = [{ soort: 'check' }, { soort: 'check' }, { soort: 'mee' }, { soort: 'check' }, { soort: 'verhoog', naar: 100 }]; let u = 0, kik = 0, f = 0, eigen = 0;
    yield* ronde(function* (i) {
      if (tafel.fase !== f && typeof tafel.fase === 'number') { f = tafel.fase; if (f === 1) yield* lees('De flop', ['Er liggen nu drie kaarten open. <b>Die zijn van iedereen.</b> Er komen er straks nog twee bij.', 'Van jouw twee kaarten en de vijf op tafel tellen de beste vijf.'], 'Les, deel 2 van 3'); if (f === 2) yield* lees('Kikker is gestopt', ['Hij paste. Dan ben je alleen kwijt wat je al had ingezet. <b>Vaak passen is heel gewoon</b>, ook voor goede spelers.', 'De vierde kaart heet de turn.'], 'Les, deel 2 van 3'); if (f === 3) yield* lees('De river', ['Dit is de laatste kaart. Hierna mag iedereen nog één keer inzetten.'], 'Les, deel 2 van 3'); }
      if (i) { wachten(); wie[i].denk = 1; yield .9; wie[i].denk = 0; return i === 2 ? uil[u++] : [{ soort: 'mee' }, { soort: 'check' }, { soort: 'pas' }][kik++]; }
      const [s, k, t] = STAPJES[eigen++]; beurtNr++; beurt(s, [k, t]); yield () => keuze; return keuze;
    });
    yield* lees('Jij wint de pot!', [`Jij hebt <b>twee paar</b>, Uil heeft alleen een paar heren. ${R.waarom([...tafel.sp[0].k, ...tafel.bord], [...tafel.sp[2].k, ...tafel.bord])}`, 'De kaarten met een gouden rand zijn jouw beste vijf.'], 'Les, deel 2 van 3'); void beurtNr;
    labels.hidden = true; $('.pk-info').hidden = true; let ok = false; boek(); const v = over.querySelector('.pl-acts button'); v.textContent = 'Ik snap het'; v.onclick = () => { geluid.wek(); ok = true; sluitVenster(); }; yield () => ok || !over.firstChild; yield* quiz(5, 'Les, deel 3 van 3'); bewaar({ pokerGeleerd: true }); yield* naQuiz(true);
  }
  function* quizles(n) { les = {}; zitten(kiesBots(aantal)); $('.pk-boek').hidden = false; zien = null; yield .4; yield* quiz(n, 'Wie wint?'); yield* naQuiz(false); }
  function* naQuiz(isLes) { leeg(); $('.pk-boek').hidden = true; fase = 'einde'; camT = 0; voorbij = quizGoed * 2 >= quizVan; geluid.record(); stipZegt('juich', 6); yield .8; const eerste = isLes && !spaar.pokerLes; if (isLes) bewaar({ pokerLes: true }); ctx.klaar({ kop: isLes ? 'Je kunt pokeren!' : `${quizGoed} van de ${quizVan} goed`, tekst: isLes ? `Je had ${quizGoed} van de ${quizVan} vragen goed. Kies nu een makkelijke tafel. Stip blijft helpen.` : quizGoed === quizVan ? 'Alles goed, knap!' : 'Met de knop met de kaarten kun je spieken.', sleutels: (eerste ? 20 : 5) + quizGoed, gewonnen: true, wacht: 200 }); }
  let quizGoed = 0, quizVan = 0; let vraag = null;
  // twee handen en een tafel. Loopt op: eerst een duidelijk verschil, later dezelfde soort hand
  function maakVraag(nr, n, al) { for (let p = 0; ; p++) { const d = R.schud(), bord = d.slice(0, 5), a = d.slice(5, 7), b = d.slice(7, 9), x = R.score([...a, ...bord]), y = R.score([...b, ...bord]), sx = R.soortVan(x), sy = R.soortVan(y), top = Math.max(sx, sy); if (p > 4000) return { bord, a, b, x, y, top }; if (x === y && (nr < n - 2 || Math.random() < .7) || R.soortVan(R.score(bord)) > 1) continue; if (nr < n / 2 ? sx === sy : Math.random() < .5 && sx !== sy) continue; if (top < 1 + (nr > 1 ? 1 : 0) || al.has(top) && Math.random() < .93) continue; return { bord, a, b, x, y, top }; } }
  function* quiz(n, kop) {
    quizGoed = 0; quizVan = n; const al = new Set(); for (let nr = 0; nr < n; nr++) { const q = vraag = maakVraag(nr, n, al); al.add(q.top); const goed = q.x === q.y ? 2 : q.x > q.y ? 0 : 1; q.goed = goed; let gekozen = -1, ok = false;
      const toon = () => { const w = goed === 1 ? q.b : q.a, v = new Set(R.besteVijf([...w, ...q.bord])), na4 = gekozen >= 0, kk = (k) => kaartje(k, na4 && goed < 2 ? v.has(k) ? 'top' : 'dof' : '', 52), d = blok('pk-na pk-quiz', `<span class="pk-stap">${kop} · ${nr + 1} van ${n}</span><h2>${!na4 ? 'Welke hand wint?' : gekozen === goed ? 'Goed!' : 'Helaas'}</h2><small>Op tafel</small><div class="pk-rij">${q.bord.map(kk).join('')}</div>`), t = blok('pk-twee', ''); [q.a, q.b].forEach((h, i) => { const b = knop(`<div class="pk-rij">${h.map(kk).join('')}</div><span>${na4 ? hoofd(R.zin([...h, ...q.bord])) : i ? 'Rechts' : 'Links'}</span>`, () => kies(i), na4 && (goed === i || goed === 2) ? 'goed' : gekozen === i ? 'fout' : ''); b.disabled = na4; t.append(b); }); d.append(t); const a = blok('pl-acts', ''); if (na4) { d.append(blok('', `<p>${R.waarom([...q.a, ...q.bord], [...q.b, ...q.bord])}</p>`)); a.append(knop(nr + 1 < n ? 'Volgende' : 'Klaar', () => { ok = true; })); } else a.append(knop('Gelijk, ze delen', () => kies(2), 'pl-nee')); d.append(a); zet(d); }, kies = (i) => { if (gekozen >= 0) return; gekozen = i; if (i === goed) { quizGoed++; geluid.koop(); stipZegt('juich', 1.4); } else { geluid.weg(); stipZegt('sip', 1.4); } toon(); };
      toon(); yield () => ok; } leeg(); vraag = null;
  }

  /* ---------- camera ---------- */
  const oogA = new V3(), kijkA = new V3(), oogB = new V3(), kijkB = new V3(), mc = new THREE.Matrix4(), OP = new V3(0, 1, 0), oogN = new V3(), kijkN = new V3();
  function stand(f) { // geeft plek en kijkpunt: spel = boven de tafel, anders de poster met de speler vooraan
    const a = cam.aspect, br = a > 1; if (f === 'spel') { if (br) { oogB.set(1.55, 5.3, 4.75); kijkB.set(1.55, .55, -.5); return 50; } const l = klem(a / .462, .8, 1.06), ver = 8.75 / l; kijkB.set(0, .55, .12); oogB.set(0, kijkB.y + ver * .775, kijkB.z + ver * .632); return 50; }
    if (br) { oogB.set(2.1, 1.9, 8.6); kijkB.set(2.1, 1.75, 0); return 46; } oogB.set(0, 3.3, 10); kijkB.set(0, .35, 0); return 48; }
  stand('spel'); mc.lookAt(oogB, kijkB, OP); kijkQ.setFromRotationMatrix(mc);
  let beeldh = 48, vanF = 48, wasBreed = null; const plekVan = new V3();
  zitten(kiesBots(aantal)); menu();
  const LAB = [];
  // een punt op de tafel naar schermpunten
  const scherm = (x, y, z) => { va.set(O.x + x, O.y + y, O.z + z).project(cam); return [(va.x * .5 + .5) * el.clientWidth, (.5 - va.y * .5) * el.clientHeight]; };
  const plak = (e, x, y, marge = 6) => { const b = e.offsetWidth, W = cam.aspect > 1 ? el.clientWidth * .58 : el.clientWidth; e.style.transform = `translate(${Math.round(klem(x - b / 2, marge, W - b - marge))}px,${Math.round(y)}px)`; };
  function labelsZet() { if (labels.hidden || fase !== 'spel') return; tags.forEach((t, i) => { const g = wie[i]; let x, y; if (i) { [x, y] = scherm(g.x, 1.22, g.z); y -= Math.abs(g.x) > 1.6 ? 26 : 28; } else { [x, y] = scherm(ME.x, 1, ME.z + .28); } plak(t, x, y); const z = zegt[i]; if (z.t > 0) { if (i) plak(z.e, x, y + 54); else { const [a, b] = scherm(-.1, 1.75, 1.35); plak(z.e, a, b - 20); } } }); const p = labels.querySelector('.pk-pot'); if (!p.hidden) { const [x, y] = scherm(POT.x, 1, POT.z + .16); plak(p, x, y); } }

  const kijk = new V3(), h2 = ctx.houder; h2.visible = true; ctx.fig.pak.rotation.y = 0;
  return {
    weg: maatWeg, stick: false, knop: '', eigenStand: true,
    staat: () => ({ fase, niveau, aantal, hand: tafel && tafel.hand, aan: tafel && tafel.aan, tafelfase: tafel && tafel.fase, fiches: tafel && tafel.sp.map((p) => p.fiches), wacht: !!tot, vraag: vraag && vraag.goed, advies: adv && adv.doe, tempo, ...(M ? { nr: berichtNr, kijkMee, namen: wie.map((g) => g && g.bot.naam), k0: zien && zien.k0, zien: zien && zien.fiches, dichte: zien && kaarten.slice(7, 5 + 2 * wie.length).map((c) => c.aan ? c.k : -1) } : {}) }),
    stap(dt) {
      tijd += dt; let rest = dt * tempo, n = 0; while (draad && n++ < 40) { if (tot) { if (!tot()) break; tot = null; } if (wacht > 0) { const q = Math.min(wacht, rest); wacht -= q; rest -= q; if (wacht > 1e-6) break; } const r = draad.next(); if (r.done) draad = null; else if (typeof r.value === 'number') wacht = r.value; else tot = r.value; }
      camT = Math.min(1, camT + dt / (stilM ? .01 : 1.5));
      // speler: op de poster vooraan, tijdens het spel buiten beeld
      const poster = fase !== 'spel'; h2.visible = poster ? camT > .35 || fase === 'menu' : camT < .3; h2.position.set(O.x + (cam.aspect > 1 ? .6 : 0), O.y - .02, O.z + 3.55); h2.rotation.y = 0; ctx.fig.stap(dt, fase === 'einde' && voorbij ? 'juich' : 'wacht', 0);
      // dieren
      if (mens && M.g.visible) { const g = mens, aan = wie[aanBeurt] === g; if (g.blij > 0 && g.blij > 1.5) M.zeg('juich', 1.5); else if (g.sip > 1.3 && g.sip < 2) M.zeg('sip', 1.3); g.blij = Math.max(0, g.blij - dt); g.sip = Math.max(0, g.sip - dt); g.tik = Math.max(0, g.tik - dt * 3); g.g.position.y = -.02; g.g.rotation.x = Math.sin(g.tik * Math.PI) * .08 + (aan ? .03 + .02 * Math.sin(tijd * 2.6) : 0); }
      gasten.forEach((g) => { if (!g.g.visible) return; const i = wie.indexOf(g), aan = i === aanBeurt; g.blij = Math.max(0, g.blij - dt); g.sip = Math.max(0, g.sip - dt); g.tik = Math.max(0, g.tik - dt * 3); const hop = g.blij > 0 ? Math.abs(Math.sin(tijd * 9 + g.f)) * .13 * Math.min(1, g.blij * 2) : 0, adem = Math.sin(tijd * 2 + g.f) * .008; g.g.position.y = -.02 + hop + adem; g.g.rotation.x = Math.sin(g.tik * Math.PI) * .13; g.g.scale.set(1 - hop * .15, 1 + hop * .25 - (g.sip > 0 ? .03 : 0), 1);
        let dx = 0, dz = 2.6; if (fase === 'spel' && aanBeurt > 0 && !aan) { dx = wie[aanBeurt].x; dz = wie[aanBeurt].z; } else if (aan) { dx = 0; dz = 0; } const naar = klem(hoekjes(Math.atan2(dx - g.x, dz - g.z) - g.h), -1, 1); g.yaw += (naar - g.yaw) * na(5, dt); const nk = (g.sip > 0 ? .42 : 0) + (aan ? .2 + .07 * Math.sin(tijd * 2.6) : 0) - (g.blij > 0 ? .2 : 0); g.nk += (nk - g.nk) * na(7, dt); g.kop.rotation.set(g.nk, g.yaw, Math.sin(tijd * 1.1 + g.f) * .04 + (aan ? Math.sin(tijd * 1.7) * .1 : 0)); g.kop.position.y = g.ky - g.nk * .08; if (g.ogen) { g.knip -= dt; if (g.knip < -.13) g.knip = 2 + (Math.sin(tijd * 77 + g.f) + 1) * 2; g.ogen.scale.y = g.knip < 0 ? .12 : g.blij > 0 ? .55 : aan ? .8 : 1; } });
      if ((stipKlok -= dt) < 0) stipDoe = 'wacht'; stip.stap(dt, stipDoe, 0); wiel.rotation.y = tijd * .5;
      // kaarten
      kit.kaartStap(dt, tempo, tijd);
      // fiches
      kit.ficheStap(dt, tempo); knopje.position.lerp(knopNaar, na(6, dt));
      zegt.forEach((z) => { if (z.t > 0 && (z.t -= dt * Math.min(tempo, 2)) <= 0) z.e.classList.remove('aan'); }); licht.intensity = 15 + .8 * Math.sin(tijd * 1.3); if (voorbij && fase === 'einde' && Math.random() < dt * 2.5) wereld.vonk(18, O.x + (Math.random() - .5) * 5, O.y + 3.6, O.z + 1 + Math.random() * 2, { kleur: [0xffd040, 0xff5a8a, 0x5ce89a][Math.floor(Math.random() * 3)], kracht: 2.2, spreid: 2.4, op: 2, zw: 3.5, maat: .07, duur: 1.6 });
      return kijk.set(O.x, O.y, O.z - .5);
    },
    camera(dt) {
      const f = stand(fase === 'spel' ? 'spel' : 'poster'), k = glad(camT); if (!dt || camT <= .02 && oogA.distanceTo(oogB) > .1) { oogA.copy(dt ? oogN : oogB); kijkA.copy(dt ? kijkN : kijkB); vanF = dt ? beeldh : f; } oogN.lerpVectors(oogA, oogB, k); if (!stilM && camT < 1) oogN.y += Math.sin(k * Math.PI) * .8; kijkN.lerpVectors(kijkA, kijkB, k); beeldh = lerp(vanF, f, k); if (camT >= 1) { oogA.copy(oogB); kijkA.copy(kijkB); vanF = f; }
      const zw = stilM || fase === 'spel' ? 0 : .12; cam.position.set(O.x + oogN.x + Math.sin(tijd * .4) * zw, O.y + oogN.y + Math.sin(tijd * .53) * zw * .4, O.z + oogN.z); cam.lookAt(O.x + kijkN.x, O.y + kijkN.y, O.z + kijkN.z); cam.updateMatrixWorld(); if (cam.fov !== beeldh) { cam.fov = beeldh; cam.updateProjectionMatrix(); } labelsZet();
      if (wasBreed !== cam.aspect > 1) { wasBreed = cam.aspect > 1; mc.lookAt(oogB, kijkB, OP); if (fase === 'spel') { kijkQ.setFromRotationMatrix(mc); kaarten.forEach((c, i) => { if (c.aan && !c.van && i >= 5 && i < 7) c.q.copy(plekMijn(i - 5).q); }); } } return beeldh;
    },
    opruimen() { draad = null; groep.remove(licht, licht2); stip.opruimen(); kit.opruimen(); h2.visible = true; }
  };
}

// De Stipshow op de tv: een lange quizavond met Stip als presentator en alleen categorieën. Voor 1 tot 4 telefoons, zonder 3D, dus ook voor de lichte versie (tv-licht.js).
// Een bord heeft twaalf categorieën. Om de beurt kiest iemand er een, iedereen antwoordt. Is het bord leeg, dan volgt de tussenstand en een pauze. Elk bord is moeilijker, het laatste telt dubbel.
// Wat Stip zegt staat in ZIN. Hij praat met de stem van de tv of van de telefoon van wie kiest (veld 'zeg', zie tv-mee.js), maar alles is ook te lezen.
// De stand wordt na elke vraag bewaard: stopt de show, dan kun je hem binnen twaalf uur weer oppakken.
const V = new URL(import.meta.url).search, { SOORTEN, MEER, code } = await import(new URL('./plein-vragen.js' + V, import.meta.url)), { esc } = await import(new URL('./tv.js' + V, import.meta.url));
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), hussel = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, wacht = (kop, tekst, meer) => ({ s: 'wacht', kop, tekst, ...meer });
const ALLES = { ...SOORTEN, ...MEER }, KEUZE = Object.keys(ALLES), TIJD = 20, BEWAAR = 'stip:tvshow', LENGTE = [['3', 'Korte show', '36 vragen, ongeveer een kwartier'], ['5', 'Hele avond', '60 vragen, ongeveer 25 minuten'], ['10', 'Marathon', '120 vragen, ongeveer 50 minuten']];
const lijst = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1];

/* ---------- de teksten van Stip. {n} = naam of namen, {m} = nog een naam, {x} = getal ---------- */
const ZIN = {
  hoi: ['Hallo en welkom bij de Stipshow! Ik ben Stip, en ik weet alle antwoorden. Dat is makkelijk, want ze staan op mijn kaartje.', 'Welkom bij de Stipshow! Ga lekker zitten, leg de chips klaar, want dit gaat even duren.', 'Dames, heren en draken: dit is de Stipshow! Mijn naam is Stip en ik ben vandaag jullie presentator.'],
  spelers: ['Vandaag spelen {n} tegen elkaar. Veel succes!', 'Geef een groot applaus voor {n}!'], alleen: ['Vandaag speelt {n} helemaal alleen. Dan sta je in elk geval bovenaan.', 'Geef een groot applaus voor {n}!'],
  uitleg: ['Zo werkt het: kies een categorie op het bord, dan stel ik de vraag. Snel antwoorden levert meer punten op.'],
  terug: ['Daar zijn jullie weer! We gaan verder waar we gebleven waren.'],
  kies: ['{n}, kies een categorie.', '{n}, jij mag. Wat wordt het?', 'Het bord is van {n}.', '{n}, waar weet jij veel van?', 'Zeg het maar, {n}.', '{n}, welke categorie durf je aan?'], laatste: ['Er is nog één categorie over. Die krijg je er gratis bij.'], traag: ['Ik kies wel even. {n} zit nog te denken.'],
  allen: ['Allemaal goed! Is dit bord soms te makkelijk?', 'Iedereen goed. Daar word ik blij van!', 'Kijk eens aan, de hele bank weet het!', 'Allemaal raak. Ik moet strenger worden.'],
  een: ['Alleen {n} wist het!', '{n} pakt hem als enige!', 'Goed zo, {n}! De rest zat ernaast.', 'Punten voor {n}, en verder voor niemand.'],
  deel: ['Goed gedaan, {n}!', 'Punten voor {n}!', '{n} hadden hem goed.', 'Knap van {n}!'],
  geen: ['Niemand! Die onthouden we voor de volgende keer.', 'Oei, allemaal fout. Dat was een lastige.', 'Geen punten. Ik zeg niks. Of nou ja: au.', 'Niemand goed. Gelukkig heb ik het antwoord hier.'],
  goed1: ['Goed zo, {n}!', 'Ja, dat klopt!', 'Helemaal goed!', 'Netjes, {n}!', 'Raak! Ga zo door.'], fout1: ['Helaas, deze was mis.', 'Net niet. De volgende pak je!', 'Jammer, {n}. Weer wat geleerd.', 'Die was lastig.'],
  reeks: ['{n} heeft er {x} op rij goed!', '{x} op rij voor {n}. Houd dat maar eens tegen!', 'Pas op voor {n}: al {x} op rij!'], flits: ['Wat was {n} snel!', '{n} zat er bovenop!', 'Zag je dat? {n} was er als eerste bij.'], voor: ['En daarmee neemt {n} de leiding!', '{n} staat nu bovenaan!', 'We hebben een nieuwe koploper: {n}!'], gelijk: ['Het staat gelijk! Spannend!'],
  pauze: ['Dat was bord {x}. Tijd om te rekken, te drinken of snel naar de wc te gaan.', 'Bord {x} is leeg! Wie haalt er wat lekkers?', 'Einde van bord {x}. Even ademhalen.'],
  stand: ['{n} staat voor met {x} punten verschil op {m}.', '{n} gaat aan kop, maar {m} is nog niet verslagen: het verschil is {x} punten.'],
  bord: ['Een nieuw bord, met nieuwe vragen. Ik heb ze iets moeilijker gemaakt.', 'Daar is het volgende bord! Twaalf categorieën, twaalf kansen.', 'Het bord is weer vol. Wie begint?'],
  finale: ['Dit is het laatste bord. Alle punten tellen dubbel, dus alles kan nog!'],
  uit: ['Dat was de laatste vraag! Bedankt voor het spelen. Ik ga mijn stem laten rusten.', 'Het bord is leeg en mijn kaartjes zijn op. Tijd voor de uitslag!']
};
const OVER = { dieren: 'Alles met poten, vleugels of vinnen.', nederland: 'Lekker dicht bij huis.', wereld: 'Pak je koffer maar.', eten: 'Nu krijg ik trek.', sport: 'Vanaf de bank telt ook.', film: 'Licht uit, geluid aan.', weten: 'Zet je slimme hoofd op.', allerlei: 'Dit kan alle kanten op.', vroeger: 'We gaan terug in de tijd.', ruimte: 'Drie, twee, een, start!', lichaam: 'Je hebt het antwoord bij je.', taal: 'Spreekwoorden en gezegden.' };

// een stem die Nederlands kan. Een oude tv heeft die vaak niet
const stem = () => { try { return speechSynthesis.getVoices().filter((s) => /^nl/i.test(s.lang)).sort((a, b) => /NL$/i.test(b.lang) - /NL$/i.test(a.lang))[0] || null; } catch (e) { return null; } };

stem();   // Chrome haalt de stemmen pas op als je er een keer om vraagt

export function show(t) {
  let fase = 'menu', klok = 0, vol = 1, laatste = 99, borden = 5, bord = 0, over = [], beurt = 0, kiezer = null, nu = null, vraagNr = 0, straks = null, zegNr = Date.now() % 1e6, zeg = null, praat = stem() ? 'tv' : 'tel', kop = null, oud = {}, regel = '';
  const wie = new Map(), van = (sp) => { if (!wie.has(sp)) wie.set(sp, { reeks: 0, top: 0, goed: 0, snelst: 99, uit: null }); return wie.get(sp); }, baas = () => t.spelers()[0], meer = () => t.spelers().length > 1, totaal = () => borden * KEUZE.length, dubbel = () => bord === borden;
  let gezien = []; try { gezien = JSON.parse(localStorage.getItem('stip:tv')) || []; } catch (e) { gezien = []; }
  let klaar = null; try { const k = JSON.parse(localStorage.getItem(BEWAAR)); if (k && Date.now() - k.om < 432e5 && Array.isArray(k.over) && k.bord <= k.borden) klaar = k; } catch (e) { klaar = null; }
  const bewaar = () => { t.iedereen().forEach((sp) => { oud[sp.naam] = sp.punten; }); try { localStorage.setItem(BEWAAR, JSON.stringify({ om: Date.now(), borden, bord, over, beurt, vraagNr, punten: oud })); } catch (e) { /* niet bewaren */ } }, vergeet = () => { try { localStorage.removeItem(BEWAAR); } catch (e) { /* niets */ } };
  const krijgOud = (sp) => { if (!wie.has(sp)) { van(sp); if (oud[sp.naam]) { sp.punten = sp.vorig = oud[sp.naam]; t.kroon(); } } };

  /* ---------- Stip praat ---------- */
  const zak = {}, zin = (k, o = {}) => { if (!zak[k] || !zak[k].length) zak[k] = hussel(ZIN[k]); return zak[k].pop().replace(/\{(\w)\}/g, (_, x) => o[x]); };
  // geeft terug hoe lang hij erover doet, in seconden
  function spreek(tekst) {
    zeg = { k: ++zegNr, t: tekst }; const duur = 1 + tekst.length * .068; if (praat !== 'tv') return duur;
    try { const s = stem(); speechSynthesis.cancel(); if (s) { const u = new SpeechSynthesisUtterance(tekst); u.voice = s; u.lang = s.lang; speechSynthesis.speak(u); } } catch (e) { /* dan alleen tekst */ } return duur;
  }
  const stil = () => { zeg = null; try { speechSynthesis.cancel(); } catch (e) { /* geen stem */ } };
  const kaart = (tekst, klein = '') => `<div class="tv-kaart tv-host"><img alt="" src="../icons/stip.png"><div><p>${klein}</p><h2>${esc(tekst)}</h2></div></div>`;
  // Stip vertelt iets over het hele scherm, regel voor regel, en daarna gaat de show verder
  function vertel(regels, klein, dan) { regels = [...regels]; const een = () => { const r = regels.shift(); if (!r) return dan(); const d = spreek(r); ga('vertel', d + .7); straks = een; t.vlak(kaart(r, klein), 'host'); allen(); }; een(); }

  /* ---------- wat staat er op een telefoon ---------- */
  function scherm(sp) {
    if (fase === 'menu') return sp !== baas() ? wacht('De Stipshow', `${baas().naam} kiest hoe lang de show duurt.`) : { s: 'menu', kop: 'De Stipshow', spellen: [...(klaar ? [{ id: 'verder', naam: 'Verder spelen', wat: `Bord ${klaar.bord} van ${klaar.borden}, vraag ${klaar.vraagNr} van ${klaar.borden * KEUZE.length} gehad`, kan: true }] : []), ...LENGTE.map(([id, naam, wat]) => ({ id, naam, wat, kan: true })), { id: 'stem', naam: 'Stem van Stip', wat: `Nu: ${{ tv: 'uit de tv', tel: 'uit deze telefoon', uit: 'uit, alleen tekst' }[praat]}. Tik om te wisselen.`, kan: true }] };
    if (fase === 'bord') return sp === kiezer ? { s: 'keus', kop: 'Kies een categorie', opties: over.map((k) => ALLES[k][0]), geheim: true, vak: over.length > 5 ? 1 : 0 } : wacht(`${kiezer.naam} kiest`, 'Straks krijgen jullie allemaal dezelfde vraag.', { stil: 1 });
    if (fase === 'lees') return wacht(ALLES[nu.soort][0], 'Lees de vraag op de tv.', { stil: 1 });
    if (fase === 'open') { const a = nu.antw.get(sp); return a ? wacht('Genoteerd', nu.opties[a.w], { stil: 1 }) : { s: 'keus', kop: nu.vraag, opties: nu.opties }; }
    if (fase === 'pauze') return sp === baas() ? { s: 'uitslag', kop: 'Pauze', tekst: 'Klaar voor het volgende bord?', knoppen: [['door', 'Verder met de show'], ['stop', 'Later verder spelen']] } : wacht('Pauze', `${baas().naam} start het volgende bord.`);
    return fase === 'toon' && van(sp).uit || wacht('De Stipshow', 'Kijk op de tv.', { stil: 1 });
  }
  // de stem komt uit één telefoon: die van wie het spel kiest
  const huidig = (sp) => praat === 'tel' && zeg && sp === baas() ? { ...scherm(sp), zeg } : scherm(sp), allen = () => t.allen(huidig), ga = (f, sec = 0) => { fase = f; klok = vol = sec; laatste = 99; };

  /* ---------- het programma ---------- */
  function begin(verder) {
    if (verder) { ({ borden, bord, over, beurt, vraagNr } = klaar); over = over.filter((k) => ALLES[k]); oud = klaar.punten || {}; t.iedereen().forEach(krijgOud); t.merkWeg(); t.geluid.poort(); return vertel([zin('terug')], 'De Stipshow', kies); }
    vergeet(); bord = 0; vraagNr = 0; t.iedereen().forEach(van); t.geluid.poort(); const n = t.spelers().map((sp) => sp.naam);
    vertel([zin('hoi'), zin(meer() ? 'spelers' : 'alleen', { n: lijst(n) }), ZIN.uitleg[0]], 'De Stipshow', nieuwBord);
  }
  function nieuwBord() { bord++; over = [...KEUZE]; if (bord === 1) return kies(); vertel([dubbel() ? zin('finale') : zin('bord')], dubbel() ? 'Finalebord' : `Bord ${bord} van ${borden}`, kies); }
  function kies() {
    if (!over.length) return bordLeeg(); const l = t.spelers(); if (!l.length) { ga('vertel', .5); straks = kies; return; }
    kiezer = l[beurt++ % l.length]; t.merkWeg(); t.merk(kiezer, 'Kiest'); const z = over.length === 1 ? zin('laatste') : zin('kies', { n: kiezer.naam }); ga('bord', over.length === 1 ? spreek(z) + .4 : 25); if (over.length > 1) spreek(z); bordBeeld(z); allen();
  }
  function bordBeeld(z) { regel = z; t.vlak(`<div class="tv-kaart tv-bord"><div class="tv-kop"><span class="tv-zegt"><img alt="" src="../icons/stip.png">${esc(z)}</span><span>${dubbel() ? '<b class="tv-dubbel">Dubbele punten</b>' : `Bord ${bord} van ${borden}`}</span></div><div class="tv-vakken">${KEUZE.map((k, i) => `<div class="o${i % 4}${over.includes(k) ? '' : ' op'}"><b>${esc(ALLES[k][0])}</b></div>`).join('')}</div></div>`, 'bord'); }
  function pakVraag(k) {
    // hoe verder in de show, hoe moeilijker. Liever een ander niveau dan een vraag die al is geweest
    const p = borden > 1 ? (bord - 1) / (borden - 1) : 1, niv = p < .3 ? 1 : p < .75 ? 2 : 3, plek = new Map(gezien.map((c, i) => [c, i])), op = (q) => { const x = plek.get(code(q[1])); return x === undefined ? Math.abs(q[0] - niv) - 9 : x; };
    const q = hussel(ALLES[k][1]).sort((a, b) => op(a) - op(b))[0], c = code(q[1]), o = hussel(q.slice(2)); gezien = [...gezien.filter((x) => x !== c), c].slice(-600); try { localStorage.setItem('stip:tv', JSON.stringify(gezien)); } catch (e) { /* niet bewaren */ }
    return { soort: k, niv: q[0], vraag: q[1], opties: o, goed: o.indexOf(q[2]), antw: new Map() };
  }
  function gekozen(k) { over = over.filter((x) => x !== k); vraagNr++; nu = pakVraag(k); t.merkWeg(); t.geluid.koop(); vertel([OVER[k]], ALLES[k][0], vraag); }
  function vraag() {
    const d = spreek(nu.vraag.replace(/…/g, ', puntje puntje puntje')); ga('lees', praat === 'uit' ? 2.6 : klem(d, 2.6, 7));
    t.vlak(`<div class="tv-kaart tv-vraag"><div class="tv-kop"><span class="tv-zegt">${esc(ALLES[nu.soort][0])}</span><span>${dubbel() ? '<b class="tv-dubbel">Dubbele punten</b> ' : ''}Vraag ${vraagNr} van ${totaal()}</span></div><h2>${esc(nu.vraag)}</h2><div class="tv-balk"><i></i></div><div class="tv-opties n4">${nu.opties.map((o, i) => `<div class="o${i}"><u>${'ABCD'[i]}</u><b>${esc(o)}</b></div>`).join('')}</div></div>`, 'vraag lees'); t.geluid.klap2(); allen();
  }
  function open() { ga('open', TIJD); t.$('.tv-vraag').parentElement.classList.remove('lees'); allen(); }
  function onthul() {
    const l = t.spelers(), goed = l.filter((sp) => nu.antw.has(sp) && nu.antw.get(sp).w === nu.goed), b = t.$('.tv-balk'); if (b) b.style.visibility = 'hidden'; t.merkWeg();
    [...t.$('.tv-opties').children].forEach((o, i) => { o.classList.add(i === nu.goed ? 'goed' : 'fout'); const er = l.filter((sp) => nu.antw.has(sp) && nu.antw.get(sp).w === i); if (!er.length) return; const p = document.createElement('p'); er.forEach((sp) => { const s = document.createElement('i'); s.className = 'k' + sp.nr; s.textContent = sp.naam; p.append(s); }); o.append(p); });
    l.forEach((sp) => {
      const m = van(sp), a = nu.antw.get(sp), ok = goed.includes(sp); let p = 0; if (ok) { m.reeks++; m.goed++; m.top = Math.max(m.top, m.reeks); m.snelst = Math.min(m.snelst, a.na); p = (100 + Math.round(a.op * 10) * 5) * (dubbel() ? 2 : 1); t.punten(sp, p); t.vonk(sp); } else m.reeks = 0;
      t.doe(sp, ok ? 'juich' : 'sip', 3.4); m.uit = wacht(ok ? 'Goed!' : a ? 'Helaas' : 'Te laat', `Het was: ${nu.opties[nu.goed]}. ${p ? `+${p} punten` : 'Geen punten'}.`, { sfeer: ok ? 'goed' : 'fout', stil: 1 });
    });
    regel = commentaar(l, goed); const d = spreek(goed.length === l.length ? regel : `Het was: ${nu.opties[nu.goed]}. ${regel}`); ga('toon', klem(d + .8, 4.2, 9)); const z = t.$('.tv-zegt'); z.innerHTML = `<img alt="" src="../icons/stip.png">${esc(regel)}`; z.classList.add('praat');
    t.kroon(); allen(); bewaar(); if (goed.length) t.geluid.record(); else t.geluid.bots();
  }
  // één opmerking per vraag, de bijzonderste eerst
  function commentaar(l, goed) {
    const n = lijst(goed.map((sp) => sp.naam)), rang = l.slice().sort((a, b) => b.punten - a.punten), eerst = rang[0], reeks = goed.filter((sp) => van(sp).reeks > 2 && van(sp).reeks % 2).sort((a, b) => van(b).reeks - van(a).reeks)[0], vorige = kop; let gelijk = false;
    if (l.length > 1) { gelijk = rang[0].punten === rang[1].punten; if (!gelijk) kop = eerst; }
    if (l.length > 1 && !gelijk && vorige && vorige !== eerst) return zin('voor', { n: eerst.naam }); if (reeks) return zin('reeks', { n: reeks.naam, x: van(reeks).reeks }); if (gelijk && eerst.punten && vraagNr > 3) return zin('gelijk');
    if (l.length < 2) return zin(goed.length ? 'goed1' : 'fout1', { n: l[0] ? l[0].naam : '' }); if (!goed.length) return zin('geen'); if (goed.length === 1) return zin('een', { n });
    const vlug = goed.slice().sort((a, b) => nu.antw.get(a).na - nu.antw.get(b).na); if (nu.antw.get(vlug[0]).na < 2.5 && nu.antw.get(vlug[1]).na - nu.antw.get(vlug[0]).na > 1) return zin('flits', { n: vlug[0].naam });
    return goed.length === l.length ? zin('allen') : zin('deel', { n });
  }
  function bordLeeg() {
    t.merkWeg(); if (bord >= borden) { vergeet(); return vertel([zin('uit')], 'De Stipshow', weetjes); }
    const pauze = () => { const l = t.spelers().slice().sort((a, b) => b.punten - a.punten), v = l.length > 1 && l[0].punten - l[1].punten, r = zin('pauze', { x: bord }) + (v ? ' ' + zin('stand', { n: l[0].naam, m: l[1].naam, x: v }) : ''); spreek(r); ga('pauze'); t.vlak(kaart(r, 'Pauze'), 'host'); allen(); };
    if (!meer()) return pauze(); ga('stand'); stil(); allen(); straks = pauze; t.stand(`Na bord ${bord}`, bord === borden - 1 ? 'Hierna komt het laatste bord, met dubbele punten.' : `Nog ${borden - bord} borden te gaan.`);
  }
  function weetjes() {
    const l = t.spelers(), beste = (f, laag) => { const x = Math[laag ? 'min' : 'max'](...l.map((sp) => f(van(sp)))); return [l.filter((sp) => f(van(sp)) === x), x]; }, regels = [['Meeste vragen goed', beste((m) => m.goed), (x) => `${x} goed`, 1], ['Langste reeks', beste((m) => m.top), (x) => `${x} op rij`, 2], ['Snelste goede antwoord', beste((m) => m.snelst, true), (x) => `${x.toFixed(1).replace('.', ',')} seconden`, 0]].filter(([, [, x], , min]) => x >= min && x < 99);
    if (!regels.length) { fase = 'af'; return t.klaar(); } stil(); ga('weetjes', 7); t.geluid.turbo(); allen();
    t.vlak(`<div class="tv-kaart tv-weetjes"><h1>${l.length > 1 ? 'Wie was de beste in' : 'Zo ging het'}</h1>${regels.map(([n, [w, x], f]) => `<div><span>${n}</span><b>${l.length > 1 ? esc(lijst(w.map((sp) => sp.naam))) : ''}</b><em>${f(x)}</em></div>`).join('')}</div>`, 'weetjes');
  }
  function menuBeeld() { t.vlak(kaart('Twaalf categorieën, honderden vragen, en ik ben jullie presentator!', `De Stipshow. ${esc(baas() ? baas().naam : '')} kiest hoe lang we spelen.`), 'host'); allen(); }
  menuBeeld();

  return {
    stap(dt) {
      if (fase === 'menu' || fase === 'pauze' || fase === 'af' || !t.spelers().length) return;   // is iedereen weg, dan wacht de show
      klok -= dt; const s = Math.ceil(klok);
      if (fase === 'vertel' && klok <= 0) straks(); else if (fase === 'bord' && klok <= 0) { const k = over[Math.floor(Math.random() * over.length)]; if (over.length > 1) { const z = zin('traag', { n: kiezer.naam }); vertel([z], 'Tijd om', () => gekozen(k)); } else gekozen(k); }
      else if (fase === 'lees' && klok <= 0) open();
      else if (fase === 'open') { if (s !== laatste) { laatste = s; if (s <= 5 && s > 0) t.geluid.tik(); } const b = t.$('.tv-balk i'); if (b) b.style.transform = `scaleX(${klem(klok / vol)})`; if (klok <= -.6 || t.spelers().every((sp) => nu.antw.has(sp))) onthul(); }
      else if (fase === 'toon' && klok <= 0) kies(); else if (fase === 'stand' && t.standKlaar()) straks(); else if (fase === 'weetjes' && klok <= 0) { fase = 'af'; t.klaar(); }
    },
    doe(sp, d) {
      if (fase === 'menu') { if (sp !== baas()) return; if (d.id === 'stem') { const l = stem() ? ['tv', 'tel', 'uit'] : ['tel', 'uit']; praat = l[(l.indexOf(praat) + 1) % l.length]; stil(); if (praat !== 'uit') spreek('Hoi, ik ben Stip!'); return allen(); } if (d.id === 'verder' && klaar) return begin(true); if (LENGTE.some((q) => q[0] === d.id)) { borden = +d.id; begin(false); } return; }
      if (fase === 'pauze') { if (sp === baas() && d.id === 'door') nieuwBord(); else if (sp === baas() && d.id === 'stop') { bewaar(); t.lobby(); } return; }
      const w = Number(d.w); if (fase === 'bord') { if (sp === kiezer && over[w]) gekozen(over[w]); return; }
      if (fase !== 'open' || nu.antw.has(sp) || !nu.opties[w]) return; nu.antw.set(sp, { w, op: klem(klok / vol), na: Math.max(.1, vol - klok) }); t.merk(sp, 'Klaar'); t.geluid.koop(); t.doe(sp, 'sprong', .5); t.zet(sp, huidig(sp));
    },
    wissel(sp, er) {
      if (!t.spelers().length) return; if (er && fase !== 'menu') krijgOud(sp); if (fase === 'menu') return menuBeeld(); if (fase === 'pauze') return allen();
      if (fase === 'bord' && sp === kiezer && !er) { beurt--; return kies(); } if (er) t.zet(sp, huidig(sp));
    },
    sluit: stil,
    staat: () => ({ fase, bord, borden, over: over.length, vraagNr, soort: nu && nu.soort, vraag: nu && nu.vraag, niv: nu && nu.niv, goed: nu && nu.goed, kiezer: kiezer && kiezer.nr, klok, regel, praat })
  };
}

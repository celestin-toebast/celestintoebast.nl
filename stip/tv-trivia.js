// Drakentrivia op de tv: de quizshow in vijf rondes uit plein-trivia.js, met 1 tot 4 telefoons als knoppen. Iedereen antwoordt tegelijk. Zonder 3D, dus ook voor de lichte versie (tv-licht.js).
// Rondes: om de beurt een onderwerp kiezen, waar of niet waar op tijd (ieder in zijn eigen tempo op de telefoon), schatten, inzetten, finale. Een potje is een lijst stappen (prog), volgende() pakt steeds de volgende.
// huidig(sp) zegt wat er nu op de telefoon van een speler hoort te staan. Zo komt wie later meedoet of terugkomt vanzelf goed.
const V = new URL(import.meta.url).search, { SOORTEN, WAAR, SCHAT, code } = await import(new URL('./plein-vragen.js' + V, import.meta.url)), { esc } = await import(new URL('./tv.js' + V, import.meta.url));
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), hussel = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, getal = (x, q) => (q.een === 'jaar' ? String(x) : x.toLocaleString('nl-NL')) + (q.een && q.een !== 'jaar' ? ' ' + q.een : '');
const TIJD = 20, SNEL = 25, NIV = ['', 'makkelijk', 'gewoon', 'moeilijk'], HULP = [['half', '50/50'], ['tijd', '+10 sec'], ['zaal', 'Publiek']], wacht = (kop, tekst, meer) => ({ s: 'wacht', kop, tekst, ...meer });

export function trivia(t) {
  let fase = 'duur', klok = 0, vol = 1, laatste = 99, kort = false, soort = 'alles', prog = [], nr = -1, st = null, ronde = 0, vraagNr = 0, vraagTot = 0, nu = null, kiezer = null, kan = [], beurt = 0, rij = [], voorraad = [], extra = false;
  const S3 = Object.keys(SOORTEN), wie = new Map(), leeg = () => ({ reeks: 0, top: 0, goed: 0, tot: 0, snelst: 99, waar: 0, uit: null, hulp: { half: 1, tijd: 1, zaal: 1 } }), van = (sp) => { if (!wie.has(sp)) wie.set(sp, leeg()); return wie.get(sp); }, baas = () => t.spelers()[0], meer = () => t.spelers().length > 1;
  // vragen die op deze tv al zijn geweest komen achteraan (zelfde lijst als de Drakenquiz)
  let gezien = []; try { gezien = JSON.parse(localStorage.getItem('stip:tv')) || []; } catch (e) { gezien = []; }
  function pak(lijst, tekst) { const plek = new Map(gezien.map((c, i) => [c, i])), op = (q) => { const p = plek.get(code(tekst(q))); return p === undefined ? -1 : p; }, q = hussel(lijst).sort((a, b) => op(a) - op(b))[0], c = code(tekst(q)); gezien = [...gezien.filter((x) => x !== c), c].slice(-600); try { localStorage.setItem('stip:tv', JSON.stringify(gezien)); } catch (e) { /* niet bewaren */ } return q; }
  const zend = (sp) => t.zet(sp, huidig(sp)), allen = () => t.allen(huidig), ga = (f, sec = 0) => { fase = f; klok = vol = sec; laatste = 99; };

  /* ---------- wat staat er op een telefoon ---------- */
  function huidig(sp) {
    const m = van(sp);
    if (fase === 'duur' || fase === 'soort') return sp !== baas() ? wacht('Drakentrivia', `${baas().naam} kiest hoe jullie spelen.`) : fase === 'duur' ? { s: 'menu', kop: 'Hoe lang?', spellen: [{ id: 'heel', naam: 'Hele show', wat: 'Vijf rondes, ongeveer acht minuten', kan: true }, { id: 'kort', naam: 'Kort potje', wat: 'Vier rondes, ongeveer vier minuten', kan: true }] } : { s: 'menu', kop: 'Waarover?', spellen: [{ id: 'alles', naam: 'Alles door elkaar', wat: 'Om de beurt kiezen jullie een onderwerp', kan: true }, ...S3.map((k) => ({ id: k, naam: SOORTEN[k][0], wat: 'Alleen vragen hierover', kan: true }))] };
    if (fase === 'ronde') return wacht(st.naam, st.uitleg, { stil: 1 });
    if (fase === 'kies') return sp === kiezer ? { s: 'keus', kop: 'Kies een onderwerp', opties: kan.map((k) => SOORTEN[k][0]), geheim: true } : wacht(`${kiezer.naam} kiest`, 'Straks krijgen jullie allemaal dezelfde vraag.');
    if (fase === 'inzet') return m.inzet ? wacht('Genoteerd', `Je zet ${m.inzet} punten in.`, { stil: 1 }) : { s: 'keus', kop: `${SOORTEN[nu.soort][0]}, ${NIV[nu.niv]}. Wat zet je in?`, opties: inzetten(sp).map((p, i) => `${['Voorzichtig', 'Dapper', 'Alles op alles'][i]}: ${p}`), geheim: true };
    if (fase === 'lees') return wacht(nu.schat ? 'Schatten' : `Vraag ${vraagNr}`, 'Lees de vraag op de tv.', { stil: 1 });
    if (fase === 'open') { const a = nu.antw.get(sp); if (a) return wacht('Genoteerd', nu.schat ? getal(a.w, nu.q) : nu.opties[a.w], { stil: 1 }); if (nu.schat) return { s: 'schuif', kop: nu.vraag, min: nu.q.min, max: nu.q.max, stap: nu.q.stap, een: nu.q.een }; return { s: 'keus', kop: nu.vraag, opties: nu.opties, hulp: HULP.map(([h, n]) => [h, n, m.hulp[h]]), weg: nu.weg.get(sp), deel: nu.deel.get(sp) }; }
    if (fase === 'snel') return { s: 'keus', kop: rij[m.pos % rij.length][1], opties: ['Waar', 'Niet waar'], sfeer: m.net };
    return m.uit || wacht('Drakentrivia', 'Kijk op de tv.', { stil: 1 });
  }

  /* ---------- het programma ---------- */
  function begin() {
    const R = (naam, uitleg) => ({ t: 'ronde', naam, uitleg }), vr = (niv, o) => ({ t: 'vraag', niv, ...o }), F = meer() ? 'Dubbele punten. Wie achter staat, krijgt drie keer zoveel!' : 'Dubbele punten!', alles = soort === 'alles';
    prog = [alles ? R(meer() ? 'Om de beurt kiezen' : 'Opwarmen', meer() ? 'Eén kiest het onderwerp, iedereen antwoordt.' : 'Kies je onderwerp. Snel is meer punten.') : R('Opwarmen', 'Kies het goede antwoord. Snel is meer punten.'), ...(kort ? [1, 1, 2, 2] : [1, 1, 2, 2, 2, 2]).map((n) => vr(n, { kies: alles })),
      R('Waar of niet waar', `${SNEL} seconden op je eigen telefoon. Goed is 50 punten, fout kost er 25.`), { t: 'snel' }, { t: 'stand' }, R('Schatten', meer() ? 'Wie het dichtst zit, krijgt 200 punten.' : 'Hoe dichterbij, hoe meer punten.'), { t: 'schat' }, ...(kort ? [] : [{ t: 'schat' }, R('Inzetten', 'Goed? Dan win je je inzet. Fout? Dan ben je hem kwijt.'), vr(2, { kies: alles, inzet: 1 }), vr(2, { kies: alles, inzet: 1 }), { t: 'stand', onder: 'Nu komt de finale!' }]), R('De finale', F), ...(kort ? [2, 3] : [2, 2, 3, 3]).map((n) => vr(n, { fin: 1 }))];
    vraagTot = prog.filter((q) => q.t === 'vraag').length; volgende();
  }
  function volgende() {
    t.merkWeg(); st = prog[++nr];
    if (!st) { const l = t.iedereen().sort((a, b) => b.punten - a.punten); if (meer() && l[0].punten === l[1].punten && !extra) { extra = true; prog.push({ t: 'ronde', naam: 'Gelijk!', uitleg: 'Eén schatting beslist wie er wint.' }, { t: 'schat' }); st = prog[nr]; } else return weetjes(); }
    if (st.t === 'ronde') { ga('ronde', 4.2); ronde++; t.vlak(`<div class="tv-kaart tv-kies tv-show"><p>${extra ? 'Verlenging' : `Ronde ${ronde}`}</p><h1>${esc(st.naam)}</h1><p>${esc(st.uitleg)}</p></div>`, 'kies'); t.geluid.poort(); return allen(); }
    if (st.t === 'stand') { if (!meer()) return volgende(); wie.forEach((m) => { m.uit = null; }); ga('stand'); allen(); return t.stand('Tussenstand', st.onder || ''); }
    if (st.t === 'snel') return snelBegin();
    if (st.t === 'schat') { const q = pak(SCHAT, (x) => x.v); nu = { schat: 1, vraag: q.v, q, antw: new Map() }; return lees(); }
    if (st.kies) return kiesSoort(); st.inzet ? inzet(soort) : vraag(soort);
  }
  const uitVoorraad = () => { if (!voorraad.length) voorraad = hussel(S3); return voorraad.pop(); };
  function kiesSoort() { const l = t.spelers(); if (!l.length) return st.inzet ? inzet() : vraag(); kiezer = l[beurt++ % l.length]; kan = [uitVoorraad(), uitVoorraad(), uitVoorraad()]; if (new Set(kan).size < 3) kan = hussel(S3).slice(0, 3); ga('kies', 15); t.vlak(`<div class="tv-kaart tv-kies tv-show"><p>${esc(meer() ? kiezer.naam + ' kiest een onderwerp' : 'Kies een onderwerp')}</p><h1>${kan.map((k) => esc(SOORTEN[k][0])).join('<br>')}</h1></div>`, 'kies'); t.merk(kiezer, 'Kiest'); allen(); }
  const gekozen = (k) => { t.merkWeg(); st.inzet ? inzet(k) : vraag(k); };
  const inzetten = (sp) => [100, 250, klem(Math.round(sp.punten / 50) * 50, 400, 1000)];
  function maakVraag(k = soort) { if (!SOORTEN[k]) k = uitVoorraad(); let l = SOORTEN[k][1].filter((x) => x[0] === st.niv); if (!l.length) l = SOORTEN[k][1]; const q = pak(l, (x) => x[1]), o = hussel(q.slice(2)); nu = { soort: k, niv: q[0], vraag: q[1], opties: o, goed: o.indexOf(q[2]), antw: new Map(), weg: new Map(), deel: new Map() }; }
  function inzet(k) { maakVraag(k); wie.forEach((m) => { m.inzet = 0; }); ga('inzet', 15); t.vlak(`<div class="tv-kaart tv-kies tv-show"><p>De volgende vraag gaat over</p><h1>${esc(SOORTEN[nu.soort][0])}</h1><p>Niveau: ${NIV[nu.niv]}. Wat zet je in?</p></div>`, 'kies'); allen(); }
  function vraag(k) { if (!st.inzet) maakVraag(k); vraagNr++; const l = t.spelers().slice().sort((a, b) => a.punten - b.punten); nu.maal = new Map(l.map((sp, i) => [sp, !st.fin ? 1 : l.length > 1 && !i && sp.punten < l[1].punten ? 3 : 2])); lees(); }
  function lees() {
    ga('lees', 2.4); const drie = !nu.schat && st.fin && [...nu.maal].filter((q) => q[1] === 3).map((q) => q[0])[0], x = nu.schat ? '' : st.fin ? `<b class="tv-dubbel">${drie ? `${esc(drie.naam)} krijgt ×3` : 'Dubbele punten'}</b> ` : '';
    t.vlak(`<div class="tv-kaart tv-vraag"><div class="tv-kop"><span>${nu.schat ? 'Schat zo goed mogelijk' : esc(SOORTEN[nu.soort][0])}</span><span>${x}${nu.schat ? '' : `Vraag ${vraagNr} van ${vraagTot}`}</span></div><h2>${esc(nu.vraag)}</h2><div class="tv-balk"><i></i></div>${nu.schat ? `<div class="tv-meet"><span>${esc(getal(nu.q.min, nu.q))}</span><div class="tv-streep"></div><span>${esc(getal(nu.q.max, nu.q))}</span></div>` : `<div class="tv-opties n4">${nu.opties.map((o, i) => `<div class="o${i}"><u>${'ABCD'[i]}</u><b>${esc(o)}</b></div>`).join('')}</div>`}</div>`, 'vraag lees');
    t.geluid.klap2(); if (st.inzet) t.spelers().forEach((sp) => t.merk(sp, `Inzet ${van(sp).inzet || 100}`)); allen();
  }
  function open() { ga('open', nu.schat ? 30 : st.fin ? 15 : TIJD); t.$('.tv-vraag').parentElement.classList.remove('lees'); allen(); }

  /* ---------- hulplijnen, elk één keer per speler ---------- */
  function hulp(sp, h) {
    const m = van(sp); if (nu.schat || !m.hulp[h] || nu.antw.has(sp)) return; m.hulp[h] = 0; t.geluid.turbo(); const over = [0, 1, 2, 3].filter((i) => !(nu.weg.get(sp) || []).includes(i));
    if (h === 'half') { nu.weg.set(sp, hussel(over.filter((i) => i !== nu.goed)).slice(0, 2)); nu.deel.delete(sp); t.wolk(sp, '50/50'); }
    else if (h === 'tijd') { klok += 10; vol = Math.max(vol, klok); laatste = 99; t.wolk(sp, '+10 seconden'); }
    else { const weet = Math.random() < [0, .92, .82, .68][nu.niv], top = weet ? nu.goed : over[Math.floor(Math.random() * over.length)], deel = over.map((i) => i === top ? 2.6 + Math.random() * 1.4 : .3 + Math.random()), som = deel.reduce((a, b) => a + b), uit = [0, 0, 0, 0]; let nog = 100; over.forEach((i, j) => { uit[i] = j === over.length - 1 ? nog : Math.round(deel[j] / som * 100); nog -= uit[i]; }); nu.deel.set(sp, uit); t.wolk(sp, 'Vraagt het publiek'); }
    zend(sp);
  }

  /* ---------- onthullen ---------- */
  const punten = (sp, p) => { p = Math.max(-sp.punten, p); t.punten(sp, p); return p; }, telt = (p) => p > 0 ? `+${p} punten` : p < 0 ? `${-p} punten kwijt` : 'Geen punten';
  function klaarMet(sp, goed, kop, tekst) { const m = van(sp); m.uit = wacht(kop, tekst, { sfeer: goed ? 'goed' : 'fout', stil: 1 }); t.doe(sp, goed ? 'juich' : 'sip', 3.4); if (goed) t.vonk(sp); }
  function onthul() {
    const l = t.spelers(), b = t.$('.tv-balk'); let raak = false; if (b) b.style.visibility = 'hidden'; ga('toon', nu.schat ? 6 : 4.6); t.merkWeg();
    if (nu.schat) {
      const q = nu.q, streep = t.$('.tv-streep'), er = l.filter((sp) => nu.antw.has(sp)), af = (sp) => Math.abs(nu.antw.get(sp).w - q.a), plek = (w) => klem((w - q.min) / (q.max - q.min)) * 100 + '%', best = Math.min(...er.map(af)), hang = (soort, w, klas, tekst) => { const e = document.createElement(soort); e.className = klas; e.style.left = plek(w); e.textContent = tekst; streep.append(e); };
      er.forEach((sp) => hang('i', nu.antw.get(sp).w, 'k' + sp.nr, '')); hang('b', q.a, '', getal(q.a, q));
      l.forEach((sp) => { const het = `Het was ${getal(q.a, q)}`; if (!nu.antw.has(sp)) return klaarMet(sp, false, 'Te laat', `${het}.`); const fout = af(sp), won = l.length > 1 ? fout === best : fout / (q.max - q.min) < .12, p = punten(sp, (l.length > 1 ? (won ? 200 : 0) : Math.max(0, Math.round((1 - fout / (q.max - q.min) * 3.2) * 20) * 10)) + (fout ? 0 : 200)); raak = raak || won; klaarMet(sp, won, !fout ? 'Precies goed!' : won && l.length > 1 ? 'Het dichtst bij!' : `Je zei ${getal(nu.antw.get(sp).w, q)}`, `${het}. ${telt(p)}.`); t.merk(sp, getal(nu.antw.get(sp).w, q)); });
    } else {
      [...t.$('.tv-opties').children].forEach((o, i) => { o.classList.add(i === nu.goed ? 'goed' : 'fout'); const er = l.filter((sp) => nu.antw.has(sp) && nu.antw.get(sp).w === i); if (!er.length) return; const p = document.createElement('p'); er.forEach((sp) => { const s = document.createElement('i'); s.className = 'k' + sp.nr; s.textContent = sp.naam; p.append(s); }); o.append(p); });
      l.forEach((sp) => {
        const m = van(sp), a = nu.antw.get(sp), ok = !!a && a.w === nu.goed; m.tot++; let p;
        if (ok) { m.reeks++; m.goed++; m.top = Math.max(m.top, m.reeks); m.snelst = Math.min(m.snelst, a.na); p = punten(sp, st.inzet ? m.inzet || 100 : (100 + Math.round(a.op * 10) * 5 + Math.min(m.reeks - 1, 5) * 10) * (nu.maal.get(sp) || 1)); raak = true; if (m.reeks > 2) t.wolk(sp, `${m.reeks} op rij!`); }
        else { m.reeks = 0; p = st.inzet ? punten(sp, -(m.inzet || 100)) : 0; } klaarMet(sp, ok, ok ? 'Goed!' : a ? 'Helaas' : 'Te laat', `Het was: ${nu.opties[nu.goed]}. ${telt(p)}.`);
      });
    }
    allen(); t.kroon(); if (raak) t.geluid.record(); else t.geluid.bots();
  }

  /* ---------- waar of niet waar: iedereen dezelfde zinnen, in zijn eigen tempo ---------- */
  function snelBegin() { rij = []; for (let i = 0; i < 45; i++) rij.push(pak(WAAR.filter((x) => !rij.includes(x)), (x) => x[1])); t.iedereen().forEach(snelNul); ga('snel', SNEL); snelBeeld(); t.geluid.turbo(); allen(); }
  const snelNul = (sp) => { Object.assign(van(sp), { pos: 0, ja: 0, nee: 0, net: '' }); };
  function snelBeeld() { const l = t.spelers(); t.vlak(`<div class="tv-kaart tv-sprint"><div class="tv-klok">${Math.ceil(Math.max(0, klok))}</div>${l.map((sp) => `<div class="k${sp.nr}"><i></i><b>${esc(sp.naam)}</b><span></span></div>`).join('')}<p>Lees de zinnen op je telefoon</p></div>`, 'sprint'); l.forEach(snelRij); }
  function snelRij(sp) { const r = vlak().querySelector(`.tv-sprint>.k${sp.nr}`), m = van(sp); if (!r) return; r.querySelector('i').style.transform = `scaleX(${klem(m.ja / 20, .02, 1)})`; r.querySelector('span').textContent = `${m.ja} goed`; }
  const vlak = () => t.$('.tv-kaart').parentElement;
  function snelKies(sp, w) { const m = van(sp), ok = rij[m.pos % rij.length][0] === (w === 0); m.pos++; m.net = ok ? 'goed' : 'fout'; if (ok) { m.ja++; t.geluid.stap(); t.doe(sp, 'sprong', .4); } else { m.nee++; t.doe(sp, 'sip', .6); } snelRij(sp); zend(sp); }
  function snelKlaar() { ga('toon', 5); const l = t.spelers(), top = Math.max(...l.map((sp) => van(sp).ja)); l.forEach((sp) => { const m = van(sp); m.waar = m.ja; const p = punten(sp, m.ja * 50 - m.nee * 25); klaarMet(sp, m.ja > 0 && m.ja === top, `${m.ja} goed`, `${m.nee} fout. ${telt(p)}.`); }); t.$('.tv-klok').textContent = 'Tijd!'; t.$('p').textContent = ''; allen(); t.kroon(); t.geluid.record(); }

  /* ---------- het einde: eerst wie waar goed in was, dan het podium ---------- */
  function weetjes() {
    const l = t.spelers(), beste = (f, laag) => { const x = Math[laag ? 'min' : 'max'](...l.map((sp) => f(van(sp)))); return [l.filter((sp) => f(van(sp)) === x), x]; }, regels = [['Meeste vragen goed', beste((m) => m.goed), (x) => `${x} van ${vraagTot}`, 1], ['Langste reeks', beste((m) => m.top), (x) => `${x} op rij`, 2], ['Snelste goede antwoord', beste((m) => m.snelst, true), (x) => `${x.toFixed(1).replace('.', ',')} seconden`, 0], ['Waar of niet waar', beste((m) => m.waar), (x) => `${x} goed`, 1]].filter(([, [, x], , min]) => x >= min && x < 99);
    if (!l.length || !regels.length) { fase = 'af'; return t.klaar(); } wie.forEach((m) => { m.uit = null; }); ga('weetjes', 7);
    t.vlak(`<div class="tv-kaart tv-weetjes"><h1>${l.length > 1 ? 'Wie was de beste in' : 'Zo ging het'}</h1>${regels.map(([n, [w, x], f]) => `<div><span>${n}</span><b>${l.length > 1 ? esc(w.map((sp) => sp.naam).join(' en ')) : ''}</b><em>${f(x)}</em></div>`).join('')}</div>`, 'weetjes'); t.geluid.turbo(); allen();
  }

  function menuBeeld() { t.vlak(`<div class="tv-kaart tv-kies tv-show"><h1>Drakentrivia</h1><p>${esc(baas() ? baas().naam : '')} kiest ${fase === 'duur' ? 'hoe lang jullie spelen' : 'het onderwerp'}.</p></div>`, 'kies'); allen(); }
  menuBeeld();
  return {
    stap(dt) {
      if (fase === 'duur' || fase === 'soort' || fase === 'af') return; klok -= dt; const s = Math.ceil(klok);
      if (fase === 'open' || fase === 'snel') { if (s !== laatste) { laatste = s; if (s <= 5 && s > 0) t.geluid.tik(); if (fase === 'snel') { const k = t.$('.tv-klok'); k.textContent = Math.max(0, s); k.classList.toggle('kort', s <= 5); } } }
      if (fase === 'ronde' && klok <= 0) volgende(); else if (fase === 'kies' && klok <= 0) gekozen(kan[0]);
      else if (fase === 'inzet' && (klok <= 0 || t.spelers().length && t.spelers().every((sp) => van(sp).inzet))) { t.merkWeg(); t.iedereen().forEach((sp) => { van(sp).inzet = van(sp).inzet || 100; }); vraag(); }
      else if (fase === 'lees' && klok <= 0) open();
      else if (fase === 'open') { const b = t.$('.tv-balk i'); if (b) b.style.transform = `scaleX(${klem(klok / vol)})`; const l = t.spelers(); if (klok <= -.6 || l.length && l.every((sp) => nu.antw.has(sp))) onthul(); }
      else if (fase === 'snel' && klok <= 0) { if (t.spelers().length) snelKlaar(); else volgende(); }
      else if (fase === 'toon' && klok <= 0 || fase === 'stand' && t.standKlaar()) volgende(); else if (fase === 'weetjes' && klok <= 0) { fase = 'af'; t.klaar(); }
    },
    doe(sp, d) {
      const w = Number(d.w);
      if (fase === 'duur') { if (sp === baas() && (d.id === 'heel' || d.id === 'kort')) { kort = d.id === 'kort'; fase = 'soort'; menuBeeld(); } return; }
      if (fase === 'soort') { if (sp === baas() && (d.id === 'alles' || S3.includes(d.id))) { soort = d.id; begin(); } return; }
      if (fase === 'kies') { if (sp === kiezer && kan[w]) { t.geluid.koop(); gekozen(kan[w]); } return; }
      if (fase === 'inzet') { const p = inzetten(sp)[w]; if (p && !van(sp).inzet) { van(sp).inzet = p; t.merk(sp, 'Klaar'); t.geluid.koop(); zend(sp); } return; }
      if (fase === 'snel') { if (van(sp).pos === undefined) snelNul(sp); if (w === 0 || w === 1) snelKies(sp, w); return; }
      if (fase !== 'open' || nu.antw.has(sp)) return; if (d.h) return hulp(sp, String(d.h)); if (!Number.isFinite(w) || !nu.schat && (!nu.opties[w] || (nu.weg.get(sp) || []).includes(w))) return;
      nu.antw.set(sp, { w: nu.schat ? klem(w, nu.q.min, nu.q.max) : w, op: klem(klok / vol), na: Math.max(.1, vol - klok) }); t.merk(sp, 'Klaar'); t.geluid.koop(); t.doe(sp, 'sprong', .5); zend(sp);
    },
    wissel(sp, er) {
      if (!t.spelers().length) return; if (fase === 'duur' || fase === 'soort') return menuBeeld(); if (fase === 'kies' && sp === kiezer && !er) return gekozen(kan[0]);
      if (fase === 'snel') { if (er && van(sp).pos === undefined) snelNul(sp); snelBeeld(); } if (er) zend(sp);
    },
    staat: () => ({ fase, nr, stap: st && st.t, ronde, soort: nu && (nu.schat ? 'schat' : 'v'), goed: nu && nu.goed, a: nu && nu.q && nu.q.a, kiezer: kiezer && kiezer.nr, rij: rij.map((x) => +x[0]), klok, fin: !!(st && st.fin) })
  };
}

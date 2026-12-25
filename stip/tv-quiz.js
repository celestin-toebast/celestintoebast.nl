// Drakenquiz op de tv: twaalf vragen, iedereen antwoordt tegelijk op zijn eigen telefoon. Goed is 100 punten, plus maximaal 100 voor snelheid.
const V = new URL(import.meta.url).search, { SOORTEN, WAAR, SCHAT, code } = await import(new URL('./plein-vragen.js' + V, import.meta.url)), { esc } = await import(new URL('./tv.js' + V, import.meta.url));
const hussel = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, klem = (x, a, b) => Math.min(b, Math.max(a, x)), getal = (x, q) => (q.een === 'jaar' ? String(x) : x.toLocaleString('nl-NL')) + (q.een && q.een !== 'jaar' ? ' ' + q.een : '');
const ROOSTER = ['v1', 'v1', 'waar', 'v2', 'v2', 'schat', 'v2', 'waar', 'v2', 'v3', 'schat', 'v3'], LEES = 2.6, TIJD = { v: 16, waar: 10, schat: 25 }, TOON = 5;

export function quiz(t) {
  // vragen die op deze tv al zijn geweest komen achteraan
  let gezien = []; try { gezien = JSON.parse(localStorage.getItem('stip:tv')) || []; } catch (e) { gezien = []; } const plek = new Map(gezien.map((c, i) => [c, i]));
  const kies = (l, tekst) => { const q = hussel(l).sort((a, b) => (plek.has(code(tekst(a))) ? plek.get(code(tekst(a))) : -1) - (plek.has(code(tekst(b))) ? plek.get(code(tekst(b))) : -1))[0], c = code(tekst(q)); plek.delete(c); plek.set(c, plek.size + 1e4 + nr); gezien = [...gezien.filter((x) => x !== c), c].slice(-600); try { localStorage.setItem('stip:tv', JSON.stringify(gezien)); } catch (e) { /* niet bewaren */ } return q; };
  let nr = -1, fase = '', klok = 0, vol = 1, nu = null, antw = new Map(), laatste = 99, soorten = hussel(Object.keys(SOORTEN));
  const DUBBEL = ROOSTER.length - 2;
  function volgende() {
    // na vraag 4 en 8 de tussenstand, de laatste twee vragen tellen dubbel
    if (t.spelers().length > 1 && (nr === 3 || nr === 7) && fase === 'toon') { fase = 'stand'; t.merkWeg(); t.allen(() => ({ s: 'wacht', kop: 'Tussenstand', tekst: 'Kijk op de tv.' })); return t.stand('Tussenstand', nr === 7 ? 'Straks tellen de laatste twee vragen dubbel.' : ''); }
    if (++nr >= ROOSTER.length) { fase = 'af'; return t.klaar(); } const s = ROOSTER[nr]; antw = new Map(); laatste = 99; t.merkWeg(); fase = 'lees'; klok = LEES;
    if (s[0] === 'v') { const k = soorten[nr % soorten.length], q = kies(SOORTEN[k][1].filter((x) => x[0] === +s[1]), (x) => x[1]), o = hussel(q.slice(2)); nu = { soort: 'v', kop: SOORTEN[k][0], vraag: q[1], opties: o, goed: o.indexOf(q[2]) }; }
    else if (s === 'waar') { const q = kies(WAAR, (x) => x[1]); nu = { soort: 'waar', kop: 'Waar of niet waar', vraag: q[1], opties: ['Waar', 'Niet waar'], goed: q[0] ? 0 : 1 }; }
    else { const q = kies(SCHAT, (x) => x.v); nu = { soort: 'schat', kop: 'Schat zo goed mogelijk', vraag: q.v, q }; }
    t.vlak(`<div class="tv-kaart tv-vraag"><div class="tv-kop"><span>${esc(nu.kop)}</span><span>${nr >= DUBBEL ? '<b class="tv-dubbel">Dubbele punten!</b> ' : ''}Vraag ${nr + 1} van ${ROOSTER.length}</span></div><h2>${esc(nu.vraag)}</h2><div class="tv-balk"><i></i></div>${nu.opties ? `<div class="tv-opties n${nu.opties.length}">${nu.opties.map((o, i) => `<div class="o${i}"><u>${'ABCD'[i]}</u><b>${esc(o)}</b></div>`).join('')}</div>` : `<div class="tv-meet"><span>${esc(getal(nu.q.min, nu.q))}</span><div class="tv-streep"></div><span>${esc(getal(nu.q.max, nu.q))}</span></div>`}</div>`, 'vraag lees'); t.geluid.klap2();
    t.allen(() => ({ s: 'wacht', kop: `Vraag ${nr + 1}`, tekst: 'Lees de vraag op de tv.' }));
  }
  const invoer = () => nu.opties ? { s: 'keus', kop: nu.vraag, opties: nu.opties } : { s: 'schuif', kop: nu.vraag, min: nu.q.min, max: nu.q.max, stap: nu.q.stap, een: nu.q.een };
  function open() { fase = 'open'; klok = vol = TIJD[nu.soort]; t.$('.tv-vraag').parentElement.classList.remove('lees'); t.allen(invoer); }
  function onthul() {
    fase = 'toon'; klok = TOON; const l = t.spelers(); let iemand = false; const b = t.$('.tv-balk'); if (b) b.style.visibility = 'hidden';
    if (nu.opties) { vlakken().forEach((o, i) => { o.classList.add(i === nu.goed ? 'goed' : 'fout'); const wie = l.filter((sp) => antw.has(sp) && antw.get(sp).w === i); if (wie.length) { const p = document.createElement('p'); wie.forEach((sp) => { const s = document.createElement('i'); s.className = 'k' + sp.nr; s.textContent = sp.naam; p.append(s); }); o.append(p); } }); for (const sp of l) { const a = antw.get(sp), ok = !!a && a.w === nu.goed; geef(sp, ok ? 100 + Math.round(10 * a.op / vol) * 10 : 0, a ? (ok ? 'Goed!' : 'Helaas') : 'Te laat', `Het was: ${nu.opties[nu.goed]}`); iemand = iemand || ok; } }
    else {
      const q = nu.q, streep = t.$('.tv-streep'), af = (w) => Math.abs(w - q.a), p = (w) => klem((w - q.min) / (q.max - q.min), 0, 1) * 100, best = Math.min(...l.filter((sp) => antw.has(sp)).map((sp) => af(antw.get(sp).w)));
      l.filter((sp) => antw.has(sp)).forEach((sp) => { const m = document.createElement('i'); m.className = 'k' + sp.nr; m.style.left = p(antw.get(sp).w) + '%'; m.title = sp.naam; streep.append(m); }); const g = document.createElement('b'); g.style.left = p(q.a) + '%'; g.textContent = getal(q.a, q); streep.append(g);
      for (const sp of l) { const a = antw.get(sp); if (!a) { geef(sp, 0, 'Te laat', `Het was ${getal(q.a, q)}`); continue; } const fout = af(a.w) / (q.max - q.min), pt = Math.max(0, Math.round((1 - fout * 3.2) * 12) * 10) + (af(a.w) === best && l.length > 1 ? 50 : 0) + (a.w === q.a ? 50 : 0); geef(sp, pt, a.w === q.a ? 'Precies goed!' : af(a.w) === best && l.length > 1 ? 'Het dichtst bij!' : 'Je zei ' + getal(a.w, q), `Het was ${getal(q.a, q)}`); t.merk(sp, getal(a.w, q)); iemand = iemand || pt > 60; }
    }
    t.kroon(); if (iemand) t.geluid.record(); else t.geluid.bots();
  }
  const vlakken = () => [...document.querySelectorAll('.tv-opties>div')];
  function geef(sp, p, kop, tekst) { if (nr >= DUBBEL) p *= 2; t.merk(sp, ''); t.punten(sp, p); t.doe(sp, p > 60 ? 'juich' : 'sip', 3.4); if (p > 60) t.vonk(sp); t.zet(sp, { s: 'wacht', sfeer: p > 60 ? 'goed' : 'fout', kop, tekst: `${tekst}. ${p ? `+${p} punten` : 'Geen punten'}` }); }
  volgende();
  return {
    stap(dt) {
      klok -= dt; if (fase === 'lees' && klok <= 0) open(); else if (fase === 'open') { const b = t.$('.tv-balk i'); b.style.transform = `scaleX(${klem(klok / vol, 0, 1)})`; const s = Math.ceil(klok); if (s !== laatste && s <= 4 && s > 0) t.geluid.tik(); laatste = s; const l = t.spelers(); if (klok <= -.6 || (l.length && l.every((sp) => antw.has(sp)))) onthul(); } else if (fase === 'toon' && klok <= 0 || fase === 'stand' && t.standKlaar()) volgende();
    },
    doe(sp, d) { if (fase !== 'open' || antw.has(sp)) return; const w = Number(d.w); if (!Number.isFinite(w) || (nu.opties && !nu.opties[w])) return; antw.set(sp, { w: nu.opties ? w : klem(w, nu.q.min, nu.q.max), op: klem(klok, 0, vol) }); t.merk(sp, 'Klaar'); t.geluid.koop(); t.doe(sp, 'sprong', .5); t.zet(sp, { s: 'wacht', kop: 'Genoteerd', tekst: nu.opties ? nu.opties[w] : getal(w, nu.q) }); },
    wissel(sp, er) { if (er && fase === 'open' && !antw.has(sp)) t.zet(sp, invoer()); },
    staat: () => ({ fase, nr, soort: nu.soort, goed: nu.goed, a: nu.q && nu.q.a, klok })
  };
}

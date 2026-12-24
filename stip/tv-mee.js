// De telefoon als bediening van het tv-scherm. Geen 3D, dus meteen klaar. De tv zegt met een 'stand' wat hier te zien is (zie tv-lijn.js).
const V = new URL(import.meta.url).search, { maakMee } = await import(new URL('./tv-lijn.js' + V, import.meta.url));
const maak = (soort, klas, tekst) => { const e = document.createElement(soort); if (klas) e.className = klas; if (tekst !== undefined) e.textContent = tekst; if (soort === 'button') e.type = 'button'; return e; };
const klem = (x, a, b) => Math.min(b, Math.max(a, x));

export function start({ ouder = document.body, code, naam }) {
  const el = maak('main', 'mee'), melding = maak('p', 'mee-lijn', 'Verbinding zoeken…'), vlak = maak('section', 'mee-vlak'), eigen = maak('header', 'mee-ik', naam); melding.setAttribute('role', 'status'); el.append(eigen, melding, vlak); ouder.append(el); let stop = null, slot = null;
  const kop = (h, t) => { const l = [maak('h1', '', h)]; if (t) l.push(maak('p', '', t)); return l; }, knop = (t, klas, doe) => { const b = maak('button', klas, t); b.onclick = doe; return b; };
  const kies = (b, d) => { vlak.querySelectorAll('button').forEach((x) => { x.disabled = true; }); b.classList.add('mijn'); mee.doe(d); };
  // het scherm mag niet uitgaan terwijl je naar de tv kijkt
  const wakker = async () => { try { if (navigator.wakeLock && document.visibilityState === 'visible' && (!slot || slot.released)) slot = await navigator.wakeLock.request('screen'); } catch (e) { /* mag niet altijd */ } }; wakker(); document.addEventListener('visibilitychange', wakker); el.addEventListener('pointerdown', wakker);

  const STANDEN = {
    wacht: (d) => kop(d.kop, d.tekst),
    menu: (d) => [...kop(d.kop), ...d.spellen.map((q) => { const b = maak('button', 'mee-spel'); b.append(maak('b', '', q.naam), maak('span', '', q.wat)); b.disabled = !q.kan; b.onclick = () => kies(b, { id: q.id }); return b; })],
    keus: (d) => { const r = maak('div', 'mee-opties' + (d.geheim ? ' geheim' : '')); d.opties.forEach((o, i) => { const b = maak('button', 'o' + i); if (!d.geheim) b.append(maak('u', '', 'ABCD'[i])); b.append(maak('b', '', o)); b.onclick = () => kies(b, { w: i }); r.append(b); }); return [maak('h1', 'klein', d.kop), r]; },
    schuif(d) {
      const toon = (x) => (d.een === 'jaar' ? String(x) : x.toLocaleString('nl-NL')) + (d.een && d.een !== 'jaar' ? ' ' + d.een : ''), vast = (x) => klem(+(d.min + Math.round((x - d.min) / d.stap) * d.stap).toFixed(4), d.min, d.max), w = maak('output', 'mee-getal'), s = maak('input'); s.type = 'range'; s.min = d.min; s.max = d.max; s.step = d.stap; s.value = vast((d.min + d.max) / 2); s.setAttribute('aria-label', d.kop); const zet = () => { w.textContent = toon(+s.value); }; s.oninput = zet; zet();
      const stap = (n) => { s.value = vast(+s.value + n * d.stap); zet(); }, rij = maak('div', 'mee-rij'), min = knop('−', 'mee-stap', () => stap(-1)), plus = knop('+', 'mee-stap', () => stap(1)); min.setAttribute('aria-label', 'Eén minder'); plus.setAttribute('aria-label', 'Eén meer'); rij.append(min, s, plus);
      const ok = knop('Vastzetten', 'mee-ja', () => { s.disabled = true; kies(ok, { w: +s.value }); }); return [maak('h1', 'klein', d.kop), w, rij, ok];
    },
    raad(d) {
      const f = maak('form', 'mee-raad'), i = maak('input'), l = maak('ul'); i.maxLength = 24; i.autocomplete = 'off'; i.autocapitalize = 'none'; i.spellcheck = false; i.enterKeyHint = 'send'; i.placeholder = 'Typ je antwoord'; i.setAttribute('aria-label', d.kop); const b = maak('button', 'mee-ja', 'Raad'); b.type = 'submit'; f.append(i, b);
      f.onsubmit = (e) => { e.preventDefault(); const g = i.value.trim(); if (!g) return; mee.doe({ g }); l.prepend(maak('li', '', g)); while (l.children.length > 4) l.lastChild.remove(); i.value = ''; i.focus(); }; return [maak('h1', 'klein', d.kop), f, l];
    },
    teken(d) {
      const doek = maak('canvas'), hou = maak('div', 'mee-doek'), kl = maak('div', 'mee-kleur'), c = doek.getContext('2d'); doek.width = doek.height = 900; hou.append(doek); let halen = [], k = 0, nu = null, id = null, klok = 0;
      const lijn = (h, van) => { const p = h.p; c.strokeStyle = c.fillStyle = d.kleuren[h.k]; c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'; c.beginPath(); if (p.length < 4) { c.arc(p[0] * .9, p[1] * .9, 6.5, 0, 7); c.fill(); return; } const i0 = Math.max(0, van - 2); c.moveTo(p[i0] * .9, p[i0 + 1] * .9); for (let i = i0 + 2; i < p.length; i += 2) c.lineTo(p[i] * .9, p[i + 1] * .9); c.stroke(); };
      const alles = () => { c.fillStyle = '#fff8ea'; c.fillRect(0, 0, 900, 900); halen.forEach((h) => lijn(h, 0)); }, plek = (e) => { const b = doek.getBoundingClientRect(); return [Math.round(klem((e.clientX - b.left) / b.width, 0, 1) * 1000), Math.round(klem((e.clientY - b.top) / b.height, 0, 1) * 1000)]; };
      // stukjes van de lijn gaan 12 keer per seconde weg, en de hele lijn nog een keer als je loslaat (voor als er iets zoekraakte)
      const stuur = () => { if (nu && nu.weg < nu.p.length) { mee.teken({ h: halen.length - 1, k: nu.k, p: nu.p.slice(nu.weg) }); nu.weg = nu.p.length; } }; klok = setInterval(stuur, 80); stop = () => clearInterval(klok);
      doek.onpointerdown = (e) => { if (id !== null) return; e.preventDefault(); id = e.pointerId; try { doek.setPointerCapture(id); } catch (f) { /* al los */ } nu = { k, p: plek(e), weg: 0 }; halen.push(nu); lijn(nu, 0); };
      doek.onpointermove = (e) => { if (e.pointerId !== id || !nu) return; const van = nu.p.length; for (const q of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) { const [x, y] = plek(q), l = nu.p.length; if (l < 1500 && Math.hypot(x - nu.p[l - 2], y - nu.p[l - 1]) > 5) nu.p.push(x, y); } if (nu.p.length > van) lijn(nu, van); };
      doek.onpointerup = doek.onpointercancel = (e) => { if (e.pointerId !== id) return; stuur(); mee.teken({ h: halen.length - 1, k: nu.k, p: nu.p, heel: true }); id = nu = null; };
      d.kleuren.forEach((q, i) => { const b = knop('', '', () => { k = i; [...kl.children].forEach((x, j) => x.setAttribute('aria-pressed', j === i)); }); b.style.background = q; b.setAttribute('aria-pressed', i === 0); b.setAttribute('aria-label', 'Kleur ' + (i + 1)); kl.append(b); });
      const rij = maak('div', 'mee-rij'); rij.append(knop('Stap terug', 'mee-nee', () => { if (nu || !halen.length) return; halen.pop(); alles(); mee.doe({ t: 'terug' }); }), knop('Alles wissen', 'mee-nee', () => { if (nu) return; halen = []; alles(); mee.doe({ t: 'wis' }); })); alles(); return [maak('h1', 'klein', 'Teken: ' + d.woord), hou, kl, rij];
    },
    uitslag: (d) => { const l = kop(d.kop, d.tekst); (d.knoppen || []).forEach(([id, t], i) => { const b = knop(t, i ? 'mee-nee' : 'mee-ja', () => kies(b, { id })); l.push(b); }); if (d.onder) l.push(maak('p', 'mee-onder', d.onder)); return l; }
  };
  function stand(d) { if (stop) { stop(); stop = null; } const f = STANDEN[d.s] || STANDEN.wacht; el.style.setProperty('--k', d.kleur || '#aab6ff'); el.className = `mee s-${STANDEN[d.s] ? d.s : 'wacht'} ${d.sfeer === 'goed' || d.sfeer === 'fout' ? d.sfeer : ''}`; vlak.replaceChildren(...f(d)); const i = vlak.querySelector('.mee-raad input'); if (i) i.focus(); }
  const mee = maakMee(code, naam, { stand, lijn(w) { melding.hidden = w === 'open'; melding.textContent = w === 'vol' ? 'Er doen al vier spelers mee.' : w === 'tvweg' ? 'De tv is weg. Staat het tv-scherm nog open?' : 'Verbinding zoeken…'; } });
  stand({ s: 'wacht', kop: 'Bijna klaar', tekst: 'Zoeken naar de tv.' });
  return { sluit() { mee.sluit(); el.remove(); } };
}

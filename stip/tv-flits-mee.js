// Halsoverkop op de telefoon: per opdracht één ding om te doen (tikken, vasthouden, vegen, kiezen). Alles wat op tijd moet, wordt hier gemeten, dus een trage lijn maakt niet uit.
// De tv stuurt { o: opdracht, nr, kop, hoe, doe: 0 = titel of 1 = nu, g: gegevens }. Terug gaat { o: nr, v, ms } als het klaar is, en onderweg hooguit drie keer per seconde een tussenstand via 'lijn'.
const maak = (klas, tekst, soort = 'div') => { const e = document.createElement(soort); e.className = klas; if (tekst !== undefined) e.textContent = tekst; if (soort === 'button') e.type = 'button'; return e; };
export const PIJL = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8 90 50H67v40H33V50H10z" fill="currentColor" stroke="#1a1030" stroke-width="5" stroke-linejoin="round"/></svg>', RICHT = ['omhoog', 'rechts', 'omlaag', 'links'];
const HAND = { blaas: 'tik', los: 'vast', klok: 'tik', wakker: 'tik', dans: 'tik', veeg: 'veeg', krab: 'krab', telbal: 'tik', durf: 'tik', touw: 'tik' }, tril = (n) => { if (navigator.vibrate) navigator.vibrate(n); };
const hup = (e, k = 'hup') => { e.classList.remove(k); void e.offsetWidth; e.classList.add(k); };
// het springtouw: in de lucht blijf je ZWEEF tellen, en een tikje te laat mag ook nog
export const ZWEEF = .6, LAAT = .14;

export function flitsMee(hou, d, mee) {
  if (!d.doe) { const i = maak('fl-hand ' + (HAND[d.o] || 'tik')); i.append(maak('')); hou.append(i, maak('', d.kop, 'h1'), maak('fl-hoe', d.hoe, 'p')); return { sluit() {} }; }
  const g = d.g || {}, t0 = performance.now(), T = () => (performance.now() - t0) / 1000, weg = [], bij = (el, soort, f) => { el.addEventListener(soort, f); weg.push(() => el.removeEventListener(soort, f)); };
  let af = false, raf = 0, stap = null, einde = null, nieuw = null; const zend = (o) => { nieuw = o; }, nu = (o) => { nieuw = null; mee.teken({ o: d.nr, ...o }); };
  const klok = setInterval(() => { if (nieuw && !af) nu(nieuw); }, 330);
  function klaar(o, kop = 'Klaar!', tekst = 'Kijk op de tv.') { if (af) return; af = true; mee.doe({ o: d.nr, ...o }); hou.classList.add('af'); hou.replaceChildren(maak('', kop, 'h1'), maak('fl-hoe', tekst, 'p')); }
  const pad = (tekst, onder) => { const p = maak('fl-pad'), b = maak('', tekst, 'b'), s = maak('', onder || '', 'span'); p.append(b, s); p.setAttribute('role', 'button'); p.setAttribute('aria-label', tekst); hou.append(maak('klein', d.hoe, 'h1'), p); return { p, b, s }; };
  const knoppen = (l, klas, doe) => { const r = maak('fl-knoppen ' + klas); l.forEach(([html, naam], i) => { const b = maak('o' + i, undefined, 'button'); b.innerHTML = html; b.setAttribute('aria-label', naam); bij(b, 'pointerdown', (e) => { e.preventDefault(); if (!af) { hup(b); tril(12); doe(i, b); } }); bij(b, 'click', (e) => { if (!e.detail && !af) doe(i, b); }); r.append(b); }); hou.append(r); return r; };
  // vegen: roept f(richting) zodra je duim ver genoeg is, één keer per veeg
  const veeg = (el, f) => { let id = null, x = 0, y = 0; bij(el, 'pointerdown', (e) => { if (id !== null) return; e.preventDefault(); id = e.pointerId; x = e.clientX; y = e.clientY; try { el.setPointerCapture(id); } catch (q) { /* al los */ } }); bij(el, 'pointermove', (e) => { if (e.pointerId !== id) return; const a = e.clientX - x, b = e.clientY - y; if (Math.hypot(a, b) < 34) return; id = -1; f(Math.abs(a) > Math.abs(b) ? (a > 0 ? 1 : 3) : (b > 0 ? 2 : 0)); }); for (const s of ['pointerup', 'pointercancel']) bij(el, s, () => { id = null; }); };

  const DOE = {
    blaas() { const { p, b, s } = pad('Tik!', ''); let n = 0; bij(p, 'pointerdown', (e) => { e.preventDefault(); n++; b.textContent = n; hup(p); tril(8); zend({ v: n }); }); stap = (t) => { s.textContent = Math.max(0, g.duur - t).toFixed(1).replace('.', ','); }; einde = () => klaar({ v: n }, `${n} keer!`); },
    krab() {
      const { p, b, s } = pad('Krab!', 'Wrijf heen en weer'), plek = new Map(); let m = 0;
      bij(p, 'pointerdown', (e) => { e.preventDefault(); plek.set(e.pointerId, [e.clientX, e.clientY]); try { p.setPointerCapture(e.pointerId); } catch (q) { /* al los */ } }); bij(p, 'pointermove', (e) => { const q = plek.get(e.pointerId); if (!q) return; m += Math.min(160, Math.hypot(e.clientX - q[0], e.clientY - q[1])); q[0] = e.clientX; q[1] = e.clientY; const v = Math.round(m / 60); b.textContent = v; p.style.setProperty('--r', (Math.sin(m / 40) * 5).toFixed(1) + 'deg'); zend({ v }); });
      for (const q of ['pointerup', 'pointercancel']) bij(p, q, (e) => plek.delete(e.pointerId)); stap = (t) => { s.textContent = m ? Math.max(0, g.duur - t).toFixed(1).replace('.', ',') : 'Wrijf heen en weer'; }; einde = () => klaar({ v: Math.round(m / 60) }, 'Aah, lekker!');
    },
    los() {
      const { p, b, s } = pad('Houd vast', 'Laat los vlak voor de balk'), i = maak('fl-vul'); p.prepend(i); let van = -1; const h = () => van < 0 ? 0 : ((T() - van) / g.t) ** 1.5;
      bij(p, 'pointerdown', (e) => { e.preventDefault(); if (van >= 0) return; van = T(); try { p.setPointerCapture(e.pointerId); } catch (q) { /* al los */ } p.classList.add('in'); b.textContent = 'Hoger…'; nu({ a: 1 }); });
      const los = () => { if (van < 0) return; const v = Math.round(h() * 1000); klaar({ v: v >= 1000 ? 0 : v, a: v >= 1000 ? 1 : 0 }, v >= 1000 ? 'Bonk!' : `${Math.floor(v / 10)}%`, v >= 1000 ? 'Dat was te hoog.' : v > 900 ? 'Wat een lef!' : 'Kijk op de tv.'); }; bij(p, 'pointerup', los); bij(p, 'pointercancel', los); stap = () => { const v = h(); i.style.transform = `scaleY(${Math.min(1, v)})`; if (v > .75) s.textContent = 'Nu loslaten?'; if (v >= 1) { tril(150); los(); } }; einde = () => (van < 0 ? klaar({ v: 0 }, 'Te laat', 'Je bleef op de grond.') : los());
    },
    klok() { const { p, b, s } = pad('Stop!', 'Tel mee in je hoofd'); bij(p, 'pointerdown', (e) => { e.preventDefault(); const t = T(); if (t < .4) return; tril(20); klaar({ v: Math.round(Math.abs(t - g.n) * 1000), ms: Math.round(t * 1000) }, 'Gestopt!', 'Zo zie je hoe dichtbij je was.'); }); stap = (t) => { s.textContent = t < 1 ? 'Daar gaan we' : t < 2 ? '1' : t < 2.7 ? '2' : 'Tel zelf verder'; }; einde = () => klaar({ v: -1 }, 'Te laat', `Je moest op ${g.n} tellen stoppen.`); },
    wakker() {
      const { p, b, s } = pad('Slaap…', 'Tik zodra het geel wordt'); let was = ''; p.classList.add('nacht'); const fop = (t) => g.fop.find((q) => t >= q.t && t < q.t + .75);
      stap = (t) => { const f = fop(t), w = t >= g.w ? 'Nu!' : f ? f.w : 'Slaap…'; if (w === was) return; was = b.textContent = w; p.classList.toggle('fop', !!f && t < g.w); p.classList.toggle('geel', t >= g.w); if (t >= g.w) { s.textContent = ''; tril(40); } };
      bij(p, 'pointerdown', (e) => { e.preventDefault(); const t = T(); if (t < g.w) return klaar({ v: -1 }, 'Te vroeg!', 'Je draak is gaan slaapwandelen.'); const ms = Math.round((t - g.w) * 1000); klaar({ v: ms }, `${(ms / 1000).toFixed(2).replace('.', ',')} tel`, ms < 330 ? 'Supersnel!' : 'Kijk op de tv.'); }); einde = () => klaar({ v: -1 }, 'Nog in slaap', 'Je draak snurkt lekker door.');
    },
    dans() {
      const st = maak('fl-stip'); g.rij.forEach(() => st.append(maak(''))); hou.append(maak('klein', 'Doe het na!', 'h1'), st); let n = 0; const start = T();
      const r = knoppen(RICHT.map((q, i) => [PIJL, q]), 'kruis', (i) => { if (i !== g.rij[n]) { tril(150); nu({ k: i, m: n + 1 }); return klaar({ v: n, ms: Math.round((T() - start) * 1000) }, 'Oeps!', n ? `Je had er ${n} goed.` : 'Die eerste was het niet.'); } st.children[n++].classList.add('aan'); nu({ k: i, m: n }); if (n === g.rij.length) klaar({ v: n, ms: Math.round((T() - start) * 1000) }, 'Perfect!'); }); r.setAttribute('role', 'group'); einde = () => klaar({ v: n, ms: Math.round(g.duur * 1000) }, 'Tijd is om');
    },
    veeg() {
      const v = maak('fl-pad'), p = maak('fl-pijl'); let n = 0, dicht = 0; p.innerHTML = PIJL; v.append(p); hou.append(maak('klein', d.hoe, 'h1'), v); const st = maak('fl-stip'); g.rij.forEach(() => st.append(maak(''))); hou.append(st); const zet = () => { p.style.setProperty('--h', g.rij[n] * 90 + 'deg'); hup(p); }; zet(); v.setAttribute('aria-label', d.hoe);
      veeg(v, (r) => { if (af || T() < dicht) return; if (r !== (g.rij[n] + (g.om ? 2 : 0)) % 4) { dicht = T() + .45; hup(v, 'mis'); tril(90); return; } st.children[n++].classList.add('aan'); tril(12); if (n === g.rij.length) return klaar({ v: n, ms: Math.round(T() * 1000) }, 'Alles weg!'); zend({ v: n, k: r }); zet(); }); einde = () => klaar({ v: n, ms: Math.round(g.duur * 1000) }, 'Tijd is om');
    },
    telbal() { hou.append(maak('klein', 'Hoeveel gouden ballen?', 'h1')); knoppen(g.opties.map((q) => [`<b>${+q}</b>`, String(q)]), 'vier', (i) => klaar({ v: g.opties[i], ms: Math.round(T() * 1000) }, `Jij zegt ${g.opties[i]}`)); einde = () => klaar({ v: -1 }, 'Te laat'); },
    durf() { hou.append(maak('klein', d.hoe, 'h1')); knoppen(g.punten.map((q) => [`<b>${+q}</b><span>punten</span>`, q + ' punten']), 'drie', (i) => klaar({ v: i }, `Jij pakt ${g.punten[i]}`, 'Niets zeggen!')); einde = () => klaar({ v: -1 }, 'Niet gekozen'); },
    touw() {
      const { p, b, s } = pad('Spring!', 'Tik als het touw komt'), ring = maak('fl-ring'); p.append(ring); let sprong = -9, n = 0, wil = false; const spring = () => { sprong = T(); hup(p); tril(10); nu({ j: 1 }); };
      // net te vroeg getikt terwijl je nog landt: dan spring je zodra je weer staat
      bij(p, 'pointerdown', (e) => { e.preventDefault(); if (T() - sprong < ZWEEF + .08) wil = T(); else spring(); });
      stap = (t) => { if (wil && t - sprong >= ZWEEF + .08) { if (t - wil < .16) spring(); wil = false; } const q = g.op[n]; if (q === undefined) return klaar({ v: n }, 'Niet te stoppen!'); const r = Math.min(1, Math.max(0, q - t)); ring.style.transform = `scale(${1 + r * 1.3})`; ring.style.opacity = r < 1 ? 1 - r * .8 : 0; if (t < q + LAAT) return; if (sprong > q - ZWEEF && sprong < q + LAAT) { n++; b.textContent = n; s.textContent = ''; } else { tril(150); klaar({ v: n, a: 1 }, 'Boem!', n ? `${n} keer gesprongen.` : 'Het touw had je meteen.'); } }; einde = () => klaar({ v: n });
    }
  };
  if (!DOE[d.o]) return { sluit() { clearInterval(klok); } };
  DOE[d.o](); const beeld = () => { if (af) return; raf = requestAnimationFrame(beeld); const t = T(); if (stap) stap(t); if (!af && t >= g.duur) einde(); }; beeld(); const uur = setTimeout(() => { if (!af) einde(); }, g.duur * 1000 + 400);   // ook als de telefoon geen beelden meer tekent
  return { sluit() { af = true; cancelAnimationFrame(raf); clearInterval(klok); clearTimeout(uur); weg.forEach((f) => f()); } };
}

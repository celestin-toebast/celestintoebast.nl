// DUO CHAOS, teksteditie: negen rondes tekst voor twee spelers op één telefoon. Hoort bij Drakentrivia (plein-trivia.js); de teksten staan in plein-duo-tekst.js.
// Het spel is de quizmaster. Bij praatrondes telt de ander mee, en bij ruzie beslist de quizmaster (toeval).
// Elke ronde is hoogstens 10 punten per speler, de finale 20. Na elke ronde wordt de stand bewaard, zodat je later verder kunt.
const V = new URL(import.meta.url).search, T = await import(new URL('./plein-duo-tekst.js' + V, import.meta.url));

export const DUO_CSS = `.duo{position:absolute;inset:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;pointer-events:auto;background:linear-gradient(#1b1f52,#0f1338 45%);padding:calc(70px + env(safe-area-inset-top)) var(--r) calc(var(--o) + 12px) var(--l);display:flex;flex-direction:column}
.duo-in{width:min(560px,100%);margin:0 auto;flex:1;display:flex;flex-direction:column}
.duo-stand{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:20px}.duo-stand span{display:flex;justify-content:space-between;gap:10px;padding:9px 14px;border-radius:14px;background:#ffffff12;box-shadow:inset 0 0 0 2px transparent}.duo-stand span.nu{box-shadow:inset 0 0 0 2px var(--w)}.duo-stand b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--w)}.duo-stand i{font-style:normal;font-weight:800;font-variant-numeric:tabular-nums}
.duo-waar{display:flex;justify-content:space-between;gap:12px;margin:0;color:#bcc3ea;font-weight:600;font-size:15px}.duo-waar span:last-child{font-variant-numeric:tabular-nums;color:#ffd34a;flex:none}.duo-waar .kort{color:#ff9d8f!important}
.duo h2{margin:6px 0 10px;font-size:27px;line-height:1.22;font-weight:800;letter-spacing:-.02em;text-wrap:balance;overflow-wrap:break-word}.duo h2.groot{font-size:38px;line-height:1.08}.duo h2.emo{font-size:52px;line-height:1.3;letter-spacing:.04em}
.duo p.t{margin:0 0 12px;color:#d6daf5;font-size:18px;line-height:1.45}.duo p.t.goed{color:#7dffb0}.duo p.t.fout{color:#ffa89b}.duo p.t b{color:#fff}
.duo ul{list-style:none;margin:0 0 14px;padding:0}.duo li{padding:11px 0;border-top:1px solid #aab6ff29;font-size:18px;line-height:1.4}.duo li:first-child{border-top:0}
.duo-kn{margin-top:auto;padding-top:14px;display:grid;gap:9px}.duo-kn .breed{grid-column:1/-1}.plein .duo button{min-height:54px}
.plein .duo .duo-a{display:flex;align-items:center;gap:12px;text-align:left;padding:9px 14px;border-radius:15px;background:#ffffff14;box-shadow:inset 0 0 0 2px #ffffff24;font-weight:600;font-size:18px;line-height:1.25}.duo-a b{flex:none;color:#ffd34a;font-weight:800}.plein .duo .duo-a.goed{background:#1a8552;box-shadow:inset 0 0 0 2px #b9ffd6}.duo-a.goed b{color:#fff}.plein .duo .duo-a.fout{background:#8a2a24;box-shadow:inset 0 0 0 2px #ff9d8f}.duo-a.fout b{color:#fff}.plein .duo .duo-a.stil{opacity:.5}.plein .duo .duo-a[aria-pressed=true]{background:#ffc93c2e;box-shadow:inset 0 0 0 2px #ffc93c}
.duo-tel{font-size:88px;line-height:1.05;font-weight:800;font-variant-numeric:tabular-nums;margin:6px 0}.plein .duo .duo-plus{min-height:120px;font-size:30px}
.duo-inv{display:flex;align-items:center;gap:12px;margin:4px 0 6px}.duo-inv input{flex:1;min-width:0;height:60px;padding:0 16px;border-radius:15px;border:2px solid #ffc93c;background:#ffffff14;color:#fff;font:800 28px/1 inherit;font-family:inherit;user-select:text;-webkit-user-select:text}.duo-inv span{font-size:18px;color:#d6daf5}
.duo-tab{width:100%;border-collapse:collapse;font-size:16px;margin:0 0 6px}.duo-tab th{font-weight:700;color:var(--w);text-align:right;padding:6px 0 6px 10px;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.duo-tab td{padding:7px 0;border-top:1px solid #aab6ff29}.duo-tab td+td{text-align:right;font-weight:700;font-variant-numeric:tabular-nums;padding-left:10px}.duo-tab tr.som td{font-size:20px;font-weight:800;color:#ffd34a}
@media (min-aspect-ratio:1/1){.duo{padding-top:calc(16px + env(safe-area-inset-top))}.duo-in{width:min(640px,calc(100% - 230px))}.duo-stand{margin-bottom:12px}.duo h2{font-size:22px;margin:4px 0 8px}.duo h2.groot{font-size:28px}.duo h2.emo{font-size:40px}.duo-kn.twee{grid-template-columns:1fr 1fr}.duo-tel{font-size:54px}.plein .duo .duo-plus{min-height:70px}.plein .duo button{min-height:48px}}`;

const ABCD = 'ABCD', kies = (l) => l[Math.floor(Math.random() * l.length)];

export function duo({ el, ctx, pak, naam, HEX, SOORTEN, SCHAT, veilig, hussel, getal, einde }) {
  const punten = [0, 0], perRonde = []; let r = -1, beurt = 0, nr = 0, sinds = 0, klok = null, rp = [0, 0], fase = '', goedNu = -1, bezig = true; const { geluid } = ctx, $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];

  /* ---------- schermen ---------- */
  // knoppen: [tekst, wat, klasse]; soort 'twee' zet ze naast elkaar als de telefoon ligt
  function scherm({ waar = '', rechts = '', kop = '', groot = '', html = '', knoppen = [], soort = '', wie = -1, tijd = 0, laat = null }) {
    el.innerHTML = `<div class="duo pl-vang pl-rol"><div class="duo-in"><div class="duo-stand">${[0, 1].map((i) => `<span style="--w:${HEX[i]}"${i === wie ? ' class="nu"' : ''}><b>${veilig(naam(i))}</b><i>${punten[i] + rp[i]}</i></span>`).join('')}</div>${waar || rechts || tijd ? `<p class="duo-waar"><span>${veilig(waar)}</span><span data-tijd>${tijd ? tijd + ' s' : veilig(rechts)}</span></p>` : ''}${kop ? `<h2 class="${groot}">${veilig(kop)}</h2>` : ''}<div data-mid>${html}</div><div class="duo-kn ${soort}"></div></div></div>`;
    klok = tijd ? { rest: tijd, laat, laatste: tijd } : null; zetKnoppen(knoppen, soort);
  }
  function zetKnoppen(knoppen, soort = '') { const k = $('.duo-kn'); k.className = 'duo-kn ' + soort; k.replaceChildren(...knoppen.map(([t, doe, c]) => { const b = document.createElement('button'); b.type = 'button'; b.className = c || 'pl-ja'; b.innerHTML = c && c.startsWith('duo-a') ? t : veilig(t); b.onclick = () => { geluid.wek(); doe(b); }; return b; })); }
  const zin = (t, c = '') => `<p class="t ${c}">${veilig(t)}</p>`, bij = (i, p) => { rp[i] += p; $$('.duo-stand i').forEach((e, j) => { e.textContent = punten[j] + rp[j]; }); }, punt = (n) => n === 1 ? '1 punt' : `${n} punten`;
  const ander = () => 1 - beurt, kopje = () => `Vraag ${Math.floor(nr / 2) + 1} voor ${naam(beurt)}`;

  /* ---------- meerkeuze: kennis, raadsels, geluiden, emoji en finale ---------- */
  function meerkeuze({ vraag, groot, waar = kopje(), antwoorden, waard, uitleg, tijd, hints }) {
    fase = 'vraag'; const l = hussel(antwoorden), goed = l.indexOf(antwoorden[0]); goedNu = goed; let hint = 1, dicht = false; const waardNu = () => hints ? [5, 3, 1][hint - 1] : waard;
    const lijst = () => `<ul>${hints.slice(0, hint).map((h) => `<li>${veilig(h)}</li>`).join('')}</ul>`;
    const klaar = (a) => {
      if (dicht) return; dicht = true; klok = null; sinds = performance.now(); fase = 'antwoord'; const ok = a === goed, p = ok ? waardNu() : 0; $$('.duo-a').forEach((b, i) => { b.disabled = true; b.classList.add(i === goed ? 'goed' : i === a ? 'fout' : 'stil'); }); const h = $('[data-hint]'); if (h) h.remove(); const t = $('[data-tijd]'); if (t) t.textContent = '';
      if (p) { bij(beurt, p); geluid.record(); } else geluid.bots(); $('[data-mid]').insertAdjacentHTML('beforeend', `${zin(`${kies(ok ? T.PRAAT.goed : a < 0 ? T.PRAAT.laat : T.PRAAT.fout)} ${ok ? `${punt(p)} voor ${naam(beurt)}.` : `Het is ${ABCD[goed]}: ${antwoorden[0]}.`}`, ok ? 'goed' : 'fout')}${uitleg ? zin(uitleg) : ''}`);
      const v = document.createElement('button'); v.type = 'button'; v.className = 'pl-ja breed'; v.textContent = 'Volgende'; v.onclick = volgende; $('.duo-kn').append(v); v.scrollIntoView({ block: 'end' });
    };
    scherm({ waar, wie: beurt, kop: vraag, groot, tijd, laat: () => klaar(-1), rechts: tijd ? '' : punt(waardNu()), html: hints ? lijst() : '', soort: 'twee', knoppen: l.map((a, i) => [`<b>${ABCD[i]}.</b><span>${veilig(a)}</span>`, () => klaar(i), 'duo-a']) });
    if (hints) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-nee'; b.dataset.hint = ''; const zet = () => { b.textContent = `Nog een hint (dan ${punt([5, 3, 1][hint])})`; }; zet(); b.style.width = '100%'; b.onclick = () => { if (dicht) return; hint++; geluid.tik(); $('[data-mid] ul').outerHTML = lijst(); $('[data-tijd]').textContent = punt(waardNu()); if (hint > 2) b.remove(); else zet(); }; $('[data-mid]').append(b); }
  }
  const kennis = () => { if (!ctx.spaar.duoEerder && !perRonde.length && nr === 0) { ctx.bewaar({ duoEerder: true }); return T.KENNIS[0]; } return pak(T.KENNIS, (q) => q[0]); };
  const gewoon = (niv) => { const k = kies(Object.keys(SOORTEN)), q = pak(SOORTEN[k][1], (x) => x[1], (x) => x[0] === niv); return { vraag: q[1], antwoorden: q.slice(2, 6) }; };

  /* ---------- schatten ---------- */
  function schat() {
    fase = 'schat'; const jaren = SCHAT.filter((q) => q.een === 'jaar'), jaar = Math.random() < .35, q = jaar ? pak(jaren, (x) => x.v) : (([v, a, een]) => ({ v, a: +a, een }))(pak(T.SCHATTEN, (x) => x[0])); goedNu = q.a;
    const klaar = () => {
      if (fase !== 'schat') return; const ruw = $('.duo-inv input').value.replace(/\D/g, ''); if (!ruw && klok && klok.rest > 0) return $('.duo-inv input').focus(); fase = 'antwoord'; klok = null; $('[data-tijd]').textContent = ''; const g = ruw ? +ruw : null, af = g === null ? 1e9 : Math.abs(g - q.a), f = af / q.a;
      const p = jaar ? (af <= 1 ? 5 : af <= 5 ? 4 : af <= 15 ? 3 : af <= 40 ? 2 : af <= 100 ? 1 : 0) : f <= .02 ? 5 : f <= .1 ? 4 : f <= .25 ? 3 : f <= .5 ? 2 : f <= .75 ? 1 : 0; if (p) { bij(beurt, p); geluid.record(); } else geluid.bots(); if (document.activeElement) document.activeElement.blur();
      $('[data-mid]').innerHTML = `${zin(g === null ? 'Geen antwoord ingevuld.' : `${naam(beurt)} zegt ${getal(g, jaar)}.`)}${zin(`Het goede antwoord is ${getal(q.a, jaar)}${jaar ? '' : ' ' + q.een}.`)}${zin(!af ? `Precies goed! ${punt(p)}.` : p ? `${p > 3 ? 'Heel dichtbij!' : p > 1 ? 'Aardig in de buurt.' : 'Net niet voor niets.'} ${punt(p)}.` : 'Te ver ernaast. Geen punten.', p ? 'goed' : 'fout')}`; zetKnoppen([['Volgende', volgende]]);
    };
    scherm({ waar: kopje(), wie: beurt, kop: q.v, tijd: 45, laat: klaar, html: `<div class="duo-inv"><input inputmode="numeric" maxlength="9" autocomplete="off" enterkeyhint="done" aria-label="Jouw schatting"><span>${jaar ? '' : veilig(q.een)}</span></div>${zin('Hoe dichterbij, hoe meer punten. Precies goed is 5.')}`, knoppen: [['Dit is mijn gok', klaar]] }); $('.duo-inv input').onkeydown = (e) => { if (e.key === 'Enter') klaar(); };
  }

  /* ---------- 30 seconden: praten, de ander telt ---------- */
  function noem() {
    fase = 'klaar'; const wat = pak(T.NOEM, (x) => x); scherm({ waar: 'Klaar?', wie: beurt, kop: `Geef de telefoon aan ${naam(ander())}`, html: zin(`${naam(beurt)} noemt straks zoveel mogelijk dingen. ${naam(ander())} leest het onderwerp voor en tikt bij elk goed antwoord op de knop.`), knoppen: [['Start de tijd', () => {
      fase = 'noem'; let n = 0; const stop = () => { if (fase !== 'noem') return; fase = 'antwoord'; geluid.record(); bij(beurt, n); scherm({ waar: 'De tijd is om', wie: beurt, kop: `${naam(beurt)} haalt ${punt(n)}`, html: zin(n > 9 ? 'Het hoogste aantal. Indrukwekkend.' : n > 5 ? 'Netjes gedaan.' : n ? 'Onder druk wordt alles moeilijk.' : 'Stilte kan ook mooi zijn.'), knoppen: [['Volgende', volgende]] }); };
      const zet = (d) => { n = Math.max(0, Math.min(10, n + d)); $('.duo-tel').textContent = n; if (d > 0) geluid.sleutel(n); if (n > 9) stop(); };
      scherm({ waar: `${naam(beurt)}, noem zoveel mogelijk`, wie: beurt, kop: wat[0].toUpperCase() + wat.slice(1), tijd: 30, laat: stop, html: '<div class="duo-tel" aria-live="polite">0</div>', knoppen: [['Goed antwoord', () => zet(1), 'pl-ja duo-plus'], ['Eentje terug', () => zet(-1), 'pl-nee']] }); geluid.turbo();
    }]] });
  }

  /* ---------- verdedig de onzin en de gekke opdracht: de ander beoordeelt, of de quizmaster ---------- */
  // vast = woorden van 2 punten, of anders regels = [[tekst, punten], ...]; daarna 1 tot 4 punten voor de stijl
  function jury(vast, regels, stijl) {
    fase = 'jury'; let basis = vast.length ? 0 : null; const aan = new Set(); const klaar = (s, door) => { const p = (vast.length ? aan.size * 2 : basis) + s; fase = 'antwoord'; bij(beurt, p); geluid.record(); scherm({ waar: 'De uitslag', wie: beurt, kop: `${punt(p)} voor ${naam(beurt)}`, html: door ? zin(`${kies(T.PRAAT.jury)} ${punt(s)} voor de stijl.`) : zin(s > 3 ? 'De jury is om.' : s > 1 ? 'De jury knikt voorzichtig.' : 'De jury blijft streng.'), knoppen: [['Volgende', volgende]] }); };
    const stap2 = () => { fase = 'stijl'; scherm({ waar: `${naam(ander())} beoordeelt`, wie: beurt, kop: stijl, html: zin('Komen jullie er niet uit? Laat dan de quizmaster beslissen.'), knoppen: [...[['Geweldig', 4], ['Best goed', 3], ['Gaat wel', 2], ['Niet echt', 1]].map(([t, s]) => [`<b>${s}</b><span>${t}</span>`, () => klaar(s, false), 'duo-a']), ['Quizmaster beslist', () => klaar(2 + Math.floor(Math.random() * 3), true), 'pl-nee breed']], soort: 'twee' }); };
    if (vast.length) scherm({ waar: `${naam(ander())} beoordeelt`, wie: beurt, kop: 'Welke woorden zaten erin?', html: zin('Elk woord is 2 punten. Tik ze aan.'), knoppen: [...vast.map((w) => [`<span>${veilig(w)}</span>`, (b) => { const a = !aan.has(w); if (a) aan.add(w); else aan.delete(w); b.setAttribute('aria-pressed', a); geluid.tik(); }, 'duo-a']), ['Verder', stap2]] });
    else scherm({ waar: `${naam(ander())} beoordeelt`, wie: beurt, kop: `Is het ${naam(beurt)} gelukt?`, knoppen: regels.map(([t, p]) => [`<b>${p}</b><span>${t}</span>`, () => { basis = p; stap2(); }, 'duo-a']) });
  }
  function praat(titel, wat, uitleg, woorden, tijd, door) { fase = 'klaar'; const extra = woorden.length ? `<ul>${woorden.map((w) => `<li>${veilig(w)}</li>`).join('')}</ul>` : ''; scherm({ waar: titel, wie: beurt, kop: wat, html: zin(uitleg) + extra, knoppen: [['Start de tijd', () => { fase = 'praat'; geluid.turbo(); scherm({ waar: `${naam(beurt)} aan het woord`, wie: beurt, kop: wat, html: extra, tijd, laat: door, knoppen: [['Klaar', door]] }); }]] }); }
  const onzin = () => { const q = pak(T.ONZIN, (x) => x[0]); praat(`${naam(beurt)} verdedigt`, q[0], 'Je bent het hier helemaal mee eens. Overtuig de ander in 45 seconden, en gebruik deze drie woorden:', q.slice(1), 45, () => { if (fase === 'praat') { geluid.record(); jury(q.slice(1), [], `Hoe overtuigend was ${naam(beurt)}?`); } }); };
  const opdracht = () => praat(`Opdracht voor ${naam(beurt)}`, pak(T.OPDRACHT, (x) => x), 'Je hebt hoogstens een minuut. Gelukt is 6 punten, en voor de stijl kun je er nog 4 bij krijgen.', [], 60, () => { if (fase === 'praat') { geluid.record(); jury([], [['Helemaal gelukt', 6], ['Half gelukt', 3], ['Niet gelukt', 0]], 'Hoe goed was de uitvoering?'); } });
  const emoji = () => { const soort = ['Film', 'Liedje', 'Spreekwoord'][(Math.floor(nr / 2) + beurt) % 3], l = T.EMOJI.filter((x) => x[0] === soort), q = pak(l, (x) => x[1]); meerkeuze({ vraag: q[1], groot: 'emo', waar: `${soort} voor ${naam(beurt)}`, antwoorden: [q[2], ...hussel(l.filter((x) => x !== q)).slice(0, 3).map((x) => x[2])], waard: 2, tijd: 30 }); };

  const RONDES = [
    ['Kennisbom', 'Algemene kennis en bizarre weetjes. Elke goede vraag is 2 punten.', 5, () => { if (nr < 2 || Math.random() < .7) { const q = kennis(); meerkeuze({ vraag: q[0], antwoorden: q.slice(1, 5), uitleg: q[5], waard: 2, tijd: 30 }); } else meerkeuze({ ...gewoon(2), waard: 2, tijd: 30 }); }],
    ['Raad maar raak', 'Schat het getal. Hoe dichterbij, hoe meer punten.', 2, schat],
    ['Wat zie je?', 'Raadsels en denkvragen. Lees goed, want er zitten valstrikken in. Goed is 5 punten.', 2, () => { const q = pak(T.RAADSELS, (x) => x[0]); meerkeuze({ vraag: q[0], antwoorden: q.slice(1, 5), uitleg: q[5], waard: 5, tijd: 60 }); }],
    ['30 seconden', 'Noem zoveel mogelijk dingen. Elk goed antwoord is 1 punt, met een maximum van 10.', 1, noem],
    ['Wat hoor ik?', 'Je leest een geluid. Raad je het met één hint, dan krijg je 5 punten. Elke extra hint kost punten.', 2, () => { const q = pak(T.GELUID, (x) => x[0] + x[4]); meerkeuze({ vraag: 'Wat hoor ik?', antwoorden: q.slice(0, 4), hints: q.slice(4, 7) }); }],
    ['Verdedig de onzin', 'Verdedig een onzinnige stelling alsof je leven ervan afhangt.', 1, onzin],
    ['Emoji-paniek', 'Welke film, welk liedje of welk spreekwoord is dit? Elke goede is 2 punten.', 5, emoji],
    ['De gekke opdracht', 'Doe wat er staat. Schaamte levert geen punten op.', 1, opdracht],
    ['De grote finale', 'Moeilijke vragen met dubbele punten. Elke goede vraag is 4 punten.', 5, () => meerkeuze({ ...gewoon(3), waard: 4, tijd: 30 })],
  ];

  /* ---------- verloop ---------- */
  // de knop Volgende komt op de plek van een antwoord: een dubbele tik mag niet doorschieten
  function volgende() { if (performance.now() - sinds < 350) return; geluid.stap(); if (++nr >= RONDES[r][2] * 2) return tussenstand(); beurt = (r + nr) % 2; RONDES[r][3](); }
  function ronde(n) { r = n; nr = -1; rp = [0, 0]; fase = 'ronde'; goedNu = -1; geluid.poort(); const [t, u] = RONDES[r]; scherm({ waar: `Ronde ${r + 1} van 9`, kop: t, groot: 'groot', html: `${zin(u)}${zin(`${naam(r % 2)} begint.`)}`, knoppen: [['Beginnen', volgende]] }); }
  const tabel = () => `<table class="duo-tab"><thead><tr><td style="border:0"></td>${[0, 1].map((i) => `<th scope="col" style="--w:${HEX[i]}">${veilig(naam(i))}</th>`).join('')}</tr></thead><tbody>${perRonde.map((p, i) => `<tr><td>${RONDES[i][0]}</td><td>${p[0]}</td><td>${p[1]}</td></tr>`).join('')}<tr class="som"><td>Totaal</td><td>${punten[0]}</td><td>${punten[1]}</td></tr></tbody></table>`;
  function tussenstand() {
    perRonde.push(rp); punten[0] += rp[0]; punten[1] += rp[1]; rp = [0, 0]; const v = punten[0] - punten[1], w = v > 0 ? 0 : 1; geluid.record();
    if (r === 8) { bezig = false; fase = 'einde'; ctx.bewaar({ duo: null }); scherm({ waar: 'Einduitslag', kop: v ? `${naam(w)} wint!` : 'Gelijkspel!', groot: 'groot', html: tabel(), knoppen: [['Klaar', () => einde(punten)]] }); return; }
    fase = 'tussenstand'; ctx.bewaar({ duo: perRonde.map((p) => [...p]) }); scherm({ waar: `Tussenstand na ronde ${r + 1}`, kop: v ? `${naam(w)} staat ${punt(Math.abs(v))} voor` : 'Jullie staan gelijk', html: tabel(), knoppen: [[`Naar ronde ${r + 2}`, () => ronde(r + 1)]] });
  }
  function begin(oud) {
    perRonde.length = 0; punten.fill(0); if (oud) { oud.forEach((p) => { perRonde.push(p); punten[0] += p[0]; punten[1] += p[1]; }); return ronde(oud.length); }
    ctx.bewaar({ duo: null }); fase = 'regels'; scherm({ kop: 'DUO CHAOS', groot: 'groot', html: `${zin('Jullie spelen tegen elkaar. Ik ben de quizmaster.')}<ul><li>Negen rondes, om de beurt een vraag.</li><li>Per ronde hoogstens 10 punten, in de finale 20.</li><li>Geen Google en geen hulp van buitenaf.</li><li>Bij discussie beslist de quizmaster.</li></ul>`, knoppen: [['Start ronde 1', () => ronde(0)]] });
  }
  return {
    begin, staat: () => ({ fase, ronde: r + 1, nr, beurt, goed: goedNu, punten: [punten[0] + rp[0], punten[1] + rp[1]], perRonde, bezig, rest: klok ? klok.rest : 0 }),
    stap(dt) { if (!klok) return; klok.rest -= Math.min(dt, .25); const s = Math.max(0, Math.ceil(klok.rest)); if (s !== klok.laatste) { klok.laatste = s; const t = $('[data-tijd]'); if (t) { t.textContent = s + ' s'; t.classList.toggle('kort', s <= 5); } if (s <= 5 && s > 0) geluid.tik(); } if (klok.rest <= 0) { const nu = klok; nu.laat(); if (klok === nu) klok = null; } },
  };
}

// de bewaarde stand, als die klopt
export const bewaard = (d) => Array.isArray(d) && d.length > 0 && d.length < 9 && d.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => n >= 0 && n <= 10)) ? d : null;

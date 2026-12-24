// DUO CHAOS, teksteditie: negen rondes tekst voor twee spelers op één telefoon. Hoort bij Drakentrivia (plein-trivia.js); de teksten staan in plein-duo-tekst.js.
// Het spel is de quizmaster. Bij praatrondes telt de ander mee, en bij ruzie beslist de quizmaster (toeval).
// Elke ronde is hoogstens 10 punten per speler, de finale 20. Na elke ronde wordt de stand bewaard, zodat je later verder kunt.
const V = new URL(import.meta.url).search, T = await import(new URL('./plein-duo-tekst.js' + V, import.meta.url));

// Alleen letters en kleur. Elke ronde heeft een eigen kleur (--k, met --d en --e als donkere achtergrond); wie aan de beurt is, licht op in zijn eigen kleur.
export const DUO_CSS = `.duo{--k:#ffd34a;--d:#2b2a6b;--e:#0d1030;position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;pointer-events:auto;background:radial-gradient(120% 60% at 50% 0,var(--d),var(--e) 100%) var(--e);padding:calc(70px + env(safe-area-inset-top)) var(--r) calc(var(--o) + 12px) var(--l);display:flex;flex-direction:column}
.duo-in{width:min(560px,100%);margin:0 auto;flex:1;display:flex;flex-direction:column}
.duo-stand{display:grid;grid-template-columns:1fr 1fr;gap:9px}.duo-stand span{position:relative;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 14px;border-radius:16px;background:#0004;color:var(--w)}.duo-stand span.nu{background:var(--w);color:#10122e}.duo-stand b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}.duo-stand i{font-style:normal;font-weight:800;font-size:22px;line-height:1.2;font-variant-numeric:tabular-nums}.duo-stand em{position:absolute;right:12px;top:100%;font-style:normal;font-weight:800;font-size:34px;line-height:1;color:var(--w);pointer-events:none;opacity:0;animation:duo-op 1.3s ease-out}
.duo-baan{display:grid;grid-template-columns:repeat(9,1fr);gap:5px;margin:12px 0 0}.duo-baan i{height:5px;border-radius:3px;background:#ffffff26}.duo-baan i.af{background:#ffffff8c}.duo-baan i.nu{background:var(--k)}
.duo-kop{padding-top:22px}.duo-waar{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0;color:var(--k);font-weight:700;font-size:16px}.duo-waar span:last-child{font-variant-numeric:tabular-nums;flex:none}.duo-waar .duo-sec{font-size:26px;line-height:1;font-weight:800;color:#fff}.duo-waar .kort{color:#ff9d8f!important}
.duo-balk{height:6px;border-radius:3px;background:#ffffff1f;margin:10px 0 0;overflow:hidden}.duo-balk i{display:block;height:100%;border-radius:3px;background:var(--k);transform-origin:0 50%}.duo-balk.kort i{background:#ff9d8f}
.duo h2{margin:14px 0 14px;font-size:30px;line-height:1.18;font-weight:800;letter-spacing:-.025em;text-wrap:balance;overflow-wrap:break-word}.duo h2.kort{font-size:37px;line-height:1.1}.duo h2.lang{font-size:25px;line-height:1.26;letter-spacing:-.015em}.duo h2.groot{font-size:clamp(44px,13.4vw,64px);line-height:.98;letter-spacing:-.045em;color:var(--k);margin:4px 0 18px}.duo h2.emo{font-size:62px;line-height:1.3;letter-spacing:.06em;text-align:center;margin:26px 0}
.duo p.t{margin:0 0 12px;color:#e3e5f7;font-size:19px;line-height:1.42;text-wrap:pretty}.duo p.t.goed{color:#7dffb0;font-weight:700}.duo p.t.fout{color:#ffb0a4;font-weight:700}.duo p.t b{color:#fff}
.duo ul{list-style:none;margin:0 0 14px;padding:0}.duo li{padding:12px 0;border-top:1px solid #ffffff24;font-size:19px;line-height:1.38}.duo li:first-child{border-top:0}.duo ul.los{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}.duo ul.los li{border:0;padding:8px 16px;border-radius:14px;background:var(--k);color:#10122e;font-weight:800;font-size:22px}
.duo-nr{display:flex;align-items:flex-end;justify-content:space-between;font-weight:800;color:transparent;-webkit-text-stroke:3px var(--k);font-size:clamp(150px,52vw,250px);line-height:.8;letter-spacing:-.06em;margin:26px 0 22px -6px;font-variant-numeric:lining-nums}
.duo-kn{margin-top:auto;padding-top:16px;display:grid;gap:9px}.duo-kn .breed{grid-column:1/-1}.plein .duo button{min-height:56px;border-radius:17px}.plein .duo button.pl-ja{background:var(--k);color:#10122e;font-weight:800;font-size:19px}.plein .duo button:active{transform:scale(.98)}
.plein .duo .duo-a{display:flex;align-items:center;gap:13px;text-align:left;padding:9px 14px 9px 10px;background:#ffffff17;box-shadow:none;font-weight:650;font-size:19px;line-height:1.22;color:#fff}.duo-a b{flex:none;width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:#0004;color:var(--k);font-weight:800}.duo-a span:first-child{padding-left:6px}.plein .duo .duo-a.goed{background:#23a566;opacity:1}.plein .duo .duo-a.fout{background:#a8352c;opacity:1}.duo-a.goed b,.duo-a.fout b{color:#fff}.plein .duo .duo-a.stil{opacity:.42}.plein .duo .duo-a[aria-pressed=true]{background:var(--k);color:#10122e}
.duo-tel{font-size:clamp(120px,42vw,190px);line-height:.95;font-weight:800;letter-spacing:-.05em;color:var(--k);font-variant-numeric:tabular-nums;margin:4px 0}.duo-tel.tik{animation:duo-tik .22s ease-out}.plein .duo .duo-plus{min-height:120px;font-size:30px}
.duo-inv{display:flex;align-items:baseline;gap:12px;margin:10px 0 16px;border-bottom:4px solid var(--k)}.duo-inv input{flex:1;min-width:0;height:78px;padding:0;border:0;border-radius:0;background:none;color:#fff;font:800 56px/1 inherit;font-family:inherit;letter-spacing:-.03em;font-variant-numeric:tabular-nums;outline:none;caret-color:var(--k);user-select:text;-webkit-user-select:text}.duo-inv:focus-within{border-bottom-color:#fff}.duo-inv span{font-size:20px;font-weight:700;color:var(--k)}
.duo-uit{font-size:clamp(56px,19vw,92px);line-height:1;font-weight:800;letter-spacing:-.045em;color:var(--k);font-variant-numeric:tabular-nums;margin:2px 0 2px}.duo-uit small{display:inline-block;font-size:22px;letter-spacing:0;font-weight:700}
.duo-duel{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:12px 0 4px}.duo-duel div{min-width:0;color:var(--w)}.duo-duel div+div{text-align:right}.duo-duel b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:19px}.duo-duel i{display:block;font-style:normal;font-weight:800;font-size:clamp(76px,25vw,124px);line-height:.95;letter-spacing:-.055em;font-variant-numeric:tabular-nums}.duo.vol .duo-stand{display:none}.duo.vol .duo-kop{padding-top:14px}.duo.vol h2{margin:6px 0 4px}
.duo-tab{width:100%;border-collapse:collapse;font-size:17px;margin:8px 0 6px}.duo-tab td,.duo-tab th{padding:5px 0}.duo-tab td{border-top:1px solid #ffffff24;width:52px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--w)}.duo-tab tr:first-child td,.duo-tab tr:first-child th{border-top:0}.duo-tab th{border-top:1px solid #ffffff24;font-weight:600;text-align:center;color:#e3e5f7}.duo-tab td:last-child{text-align:right}.duo-tab td.min{opacity:.55}
.duo h2.wint{color:var(--k)}.duo h2.wint span{display:inline-block;animation:duo-hop 1.6s ease-in-out infinite;animation-delay:calc(var(--i)*70ms)}
.duo.vers .duo-kop>*,.duo.vers .duo-kn>*{animation:duo-in .34s cubic-bezier(.2,.8,.3,1) backwards}.duo.vers .duo-kn>:nth-child(2){animation-delay:45ms}.duo.vers .duo-kn>:nth-child(3){animation-delay:90ms}.duo.vers .duo-kn>:nth-child(4){animation-delay:135ms}
@keyframes duo-in{from{opacity:0;transform:translateY(14px)}}@keyframes duo-op{0%{opacity:0;transform:translateY(-20px) scale(.6)}20%{opacity:1;transform:translateY(8px) scale(1.15)}70%{opacity:1;transform:translateY(8px)}to{opacity:0;transform:translateY(-10px)}}@keyframes duo-tik{40%{transform:scale(1.12)}}@keyframes duo-hop{0%,40%,to{transform:none}20%{transform:translateY(-.14em)}}
@media (max-height:700px) and (max-aspect-ratio:1/1){.duo h2{font-size:25px;margin:10px 0}.duo h2.kort{font-size:30px}.duo h2.lang{font-size:21px}.duo-kop{padding-top:14px}.duo p.t,.duo li,.plein .duo .duo-a{font-size:17px}.plein .duo button{min-height:50px}.duo-nr{font-size:130px;margin:14px 0 14px -4px}.duo h2.groot{font-size:42px}.duo-tab{font-size:15px}.duo-tab td,.duo-tab th{padding:5px 0}.duo-duel i{font-size:68px}.duo-tel{font-size:110px}}
@media (min-aspect-ratio:1/1){.duo{padding-top:calc(14px + env(safe-area-inset-top))}.duo-in{width:min(640px,calc(100% - 230px))}.duo-stand span{padding:4px 14px}.duo-baan{margin-top:8px}.duo-kop{padding-top:10px;position:relative}.duo h2{font-size:23px;margin:8px 0}.duo h2.kort{font-size:28px}.duo h2.lang{font-size:20px}.duo h2.groot{font-size:44px;margin:4px 0 10px}.duo h2.emo{font-size:46px;margin:4px 0;line-height:1.2}.duo p.t,.duo li{font-size:17px}.duo li{padding:6px 0}.duo-kn{padding-top:10px}.duo-kn.twee{grid-template-columns:1fr 1fr}.duo-nr{float:right;font-size:150px;margin:0 0 0 24px}.duo-tel{font-size:84px}.plein .duo .duo-plus{min-height:70px}.plein .duo button{min-height:48px}.duo-inv input{height:52px;font-size:38px}.duo-uit{font-size:52px}.duo-duel i{font-size:66px}.duo-tab{font-size:15px}.duo-tab td,.duo-tab th{padding:4px 0}}
@media (prefers-reduced-motion:reduce){.duo *{animation:none!important}}`;

// per ronde: kleur, achtergrond boven, achtergrond onder
const TINT = [['#ffa25e', '#5e2416', '#1f0d14'], ['#6fd0ff', '#0f4569', '#081a30'], ['#c4a9ff', '#432a80', '#170f35'], ['#ffe04d', '#5a4300', '#1d1708'], ['#64e6c4', '#0b4f4b', '#061f26'], ['#ff9cc4', '#6a1d4a', '#260b22'], ['#a5b8ff', '#26348c', '#0d1238'], ['#b9ec62', '#2f4f12', '#111f10'], ['#ffc93c', '#7a1f2c', '#240a16']];
const ABCD = 'ABCD', kies = (l) => l[Math.floor(Math.random() * l.length)];

export function duo({ el, ctx, pak, naam, HEX, SOORTEN, SCHAT, veilig, hussel, getal, einde }) {
  const punten = [0, 0], perRonde = []; let r = -1, beurt = 0, nr = 0, sinds = 0, klok = null, rp = [0, 0], fase = '', goedNu = -1, bezig = true; const { geluid } = ctx, $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];

  /* ---------- schermen ---------- */
  // knoppen: [tekst, wat, klasse]; soort 'twee' zet ze naast elkaar als de telefoon ligt
  // vol: de stand staat al groot in het scherm zelf, dan boven niet nog een keer
  function scherm({ waar = '', rechts = '', kop = '', groot = '', html = '', knoppen = [], soort = '', wie = -1, tijd = 0, laat = null, boven = '', vol = false }) {
    const t = TINT[r], maat = groot || (kop.length < 42 ? 'kort' : kop.length > 105 ? 'lang' : ''), titel = groot.includes('wint') ? [...kop].map((c, i) => c === ' ' ? ' ' : `<span style="--i:${i}">${veilig(c)}</span>`).join('') : veilig(kop);
    el.innerHTML = `<div class="duo pl-vang pl-rol vers${vol ? ' vol' : ''}"${t ? ` style="--k:${t[0]};--d:${t[1]};--e:${t[2]}"` : ''}><div class="duo-in"><div class="duo-stand">${[0, 1].map((i) => `<span style="--w:${HEX[i]}"${i === wie ? ' class="nu"' : ''}><b>${veilig(naam(i))}</b><i>${punten[i] + rp[i]}</i></span>`).join('')}</div>${r < 0 ? '' : `<div class="duo-baan" role="img" aria-label="Ronde ${r + 1} van 9">${TINT.map((_, i) => `<i${i < r ? ' class="af"' : i === r ? ' class="nu"' : ''}></i>`).join('')}</div>`}<div class="duo-kop">${boven}${waar || rechts || tijd ? `<p class="duo-waar"><span>${veilig(waar)}</span><span data-tijd${tijd ? ' class="duo-sec"' : ''}>${tijd || veilig(rechts)}</span></p>` : ''}${tijd ? '<div class="duo-balk"><i></i></div>' : ''}${kop ? `<h2 class="${maat}"${groot.includes('wint') ? ` aria-label="${veilig(kop)}"` : ''}>${titel}</h2>` : ''}<div data-mid>${html}</div></div><div class="duo-kn ${soort}"></div></div></div>`;
    klok = tijd ? { rest: tijd, laat, laatste: tijd, tijd } : null; zetKnoppen(knoppen, soort);
  }
  const tijdWeg = () => { klok = null; const t = $('[data-tijd]'), b = $('.duo-balk'); if (t) t.textContent = ''; if (b) b.remove(); };
  function zetKnoppen(knoppen, soort = '') { const k = $('.duo-kn'); k.className = 'duo-kn ' + soort; k.replaceChildren(...knoppen.map(([t, doe, c]) => { const b = document.createElement('button'); b.type = 'button'; b.className = c || 'pl-ja'; b.innerHTML = c && c.startsWith('duo-a') ? t : veilig(t); b.onclick = () => { geluid.wek(); doe(b); }; return b; })); }
  const zin = (t, c = '') => `<p class="t ${c}">${veilig(t)}</p>`, bij = (i, p) => { rp[i] += p; $$('.duo-stand i').forEach((e, j) => { e.textContent = punten[j] + rp[j]; }); const s = $$('.duo-stand span')[i]; if (s && p) s.insertAdjacentHTML('beforeend', `<em aria-hidden="true">+${p}</em>`); }, punt = (n) => n === 1 ? '1 punt' : `${n} punten`;
  const ander = () => 1 - beurt, kopje = () => `Vraag ${Math.floor(nr / 2) + 1} voor ${naam(beurt)}`;

  /* ---------- meerkeuze: kennis, raadsels, geluiden, emoji en finale ---------- */
  function meerkeuze({ vraag, groot, waar = kopje(), antwoorden, waard, uitleg, tijd, hints }) {
    fase = 'vraag'; const l = hussel(antwoorden), goed = l.indexOf(antwoorden[0]); goedNu = goed; let hint = 1, dicht = false; const waardNu = () => hints ? [5, 3, 1][hint - 1] : waard;
    const lijst = () => `<ul>${hints.slice(0, hint).map((h) => `<li>${veilig(h)}</li>`).join('')}</ul>`;
    const klaar = (a) => {
      if (dicht) return; dicht = true; tijdWeg(); $('.duo').classList.remove('vers'); sinds = performance.now(); fase = 'antwoord'; const ok = a === goed, p = ok ? waardNu() : 0; $$('.duo-a').forEach((b, i) => { b.disabled = true; b.classList.add(i === goed ? 'goed' : i === a ? 'fout' : 'stil'); }); const h = $('[data-hint]'); if (h) h.remove();
      if (p) { bij(beurt, p); geluid.record(); } else geluid.bots(); $('[data-mid]').insertAdjacentHTML('beforeend', `${zin(`${kies(ok ? T.PRAAT.goed : a < 0 ? T.PRAAT.laat : T.PRAAT.fout)} ${ok ? `${punt(p)} voor ${naam(beurt)}.` : `Het is ${ABCD[goed]}: ${antwoorden[0]}.`}`, ok ? 'goed' : 'fout')}${uitleg ? zin(uitleg) : ''}`);
      const v = document.createElement('button'); v.type = 'button'; v.className = 'pl-ja breed'; v.textContent = 'Volgende'; v.onclick = volgende; $('.duo-kn').append(v); $('.duo').scrollTop = 1e5;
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
      if (fase !== 'schat') return; const ruw = $('.duo-inv input').value.replace(/\D/g, ''); if (!ruw && klok && klok.rest > 0) return $('.duo-inv input').focus(); fase = 'antwoord'; tijdWeg(); const g = ruw ? +ruw : null, af = g === null ? 1e9 : Math.abs(g - q.a), f = af / q.a;
      const p = jaar ? (af <= 1 ? 5 : af <= 5 ? 4 : af <= 15 ? 3 : af <= 40 ? 2 : af <= 100 ? 1 : 0) : f <= .02 ? 5 : f <= .1 ? 4 : f <= .25 ? 3 : f <= .5 ? 2 : f <= .75 ? 1 : 0; if (p) { bij(beurt, p); geluid.record(); } else geluid.bots(); if (document.activeElement) document.activeElement.blur();
      $('[data-mid]').innerHTML = `${zin(g === null ? 'Geen antwoord ingevuld.' : `${naam(beurt)} zegt ${getal(g, jaar)}.`)}<p class="t">Het goede antwoord:</p><div class="duo-uit">${getal(q.a, jaar)}${jaar ? '' : ` <small>${veilig(q.een)}</small>`}</div>${zin(!af ? `Precies goed! ${punt(p)}.` : p ? `${p > 3 ? 'Heel dichtbij!' : p > 1 ? 'Aardig in de buurt.' : 'Net niet voor niets.'} ${punt(p)}.` : 'Te ver ernaast. Geen punten.', p ? 'goed' : 'fout')}`; zetKnoppen([['Volgende', volgende]]);
    };
    scherm({ waar: kopje(), wie: beurt, kop: q.v, tijd: 45, laat: klaar, html: `<div class="duo-inv"><input inputmode="numeric" maxlength="9" autocomplete="off" enterkeyhint="done" aria-label="Jouw schatting"><span>${jaar ? '' : veilig(q.een)}</span></div>${zin('Hoe dichterbij, hoe meer punten. Precies goed is 5.')}`, knoppen: [['Dit is mijn gok', klaar]] }); $('.duo-inv input').onkeydown = (e) => { if (e.key === 'Enter') klaar(); };
  }

  /* ---------- 30 seconden: praten, de ander telt ---------- */
  function noem() {
    fase = 'klaar'; const wat = pak(T.NOEM, (x) => x); scherm({ waar: 'Klaar?', wie: beurt, kop: `Geef de telefoon aan ${naam(ander())}`, html: zin(`${naam(beurt)} noemt straks zoveel mogelijk dingen. ${naam(ander())} leest het onderwerp voor en tikt bij elk goed antwoord op de knop.`), knoppen: [['Start de tijd', () => {
      fase = 'noem'; let n = 0; const stop = () => { if (fase !== 'noem') return; fase = 'antwoord'; geluid.record(); bij(beurt, n); scherm({ waar: 'De tijd is om', wie: beurt, kop: `${naam(beurt)} haalt ${punt(n)}`, html: zin(n > 9 ? 'Het hoogste aantal. Indrukwekkend.' : n > 5 ? 'Netjes gedaan.' : n ? 'Onder druk wordt alles moeilijk.' : 'Stilte kan ook mooi zijn.'), knoppen: [['Volgende', volgende]] }); };
      const zet = (d) => { n = Math.max(0, Math.min(10, n + d)); const t = $('.duo-tel'); t.textContent = n; t.classList.remove('tik'); void t.offsetWidth; if (d > 0) t.classList.add('tik'); if (d > 0) geluid.sleutel(n); if (n > 9) stop(); };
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
  function praat(titel, wat, uitleg, woorden, tijd, door) { fase = 'klaar'; const extra = woorden.length ? `<ul class="los">${woorden.map((w) => `<li>${veilig(w)}</li>`).join('')}</ul>` : ''; scherm({ waar: titel, wie: beurt, kop: wat, html: zin(uitleg) + extra, knoppen: [['Start de tijd', () => { fase = 'praat'; geluid.turbo(); scherm({ waar: `${naam(beurt)} aan het woord`, wie: beurt, kop: wat, html: extra, tijd, laat: door, knoppen: [['Klaar', door]] }); }]] }); }
  const onzin = () => { const q = pak(T.ONZIN, (x) => x[0]); praat(`${naam(beurt)} verdedigt`, q[0], 'Je bent het hier helemaal mee eens. Overtuig de ander in 45 seconden, en gebruik deze drie woorden:', q.slice(1), 45, () => { if (fase === 'praat') { geluid.record(); jury(q.slice(1), [], `Hoe overtuigend was ${naam(beurt)}?`); } }); };
  const opdracht = () => praat(`Opdracht voor ${naam(beurt)}`, pak(T.OPDRACHT, (x) => x), 'Je hebt hoogstens een minuut. Gelukt is 6 punten, en voor de stijl kun je er nog 4 bij krijgen.', [], 60, () => { if (fase === 'praat') { geluid.record(); jury([], [['Helemaal gelukt', 6], ['Half gelukt', 3], ['Niet gelukt', 0]], 'Hoe goed was de uitvoering?'); } });
  const emoji = () => { const soort = ['Film', 'Liedje', 'Gezegde'][(Math.floor(nr / 2) + beurt) % 3], l = T.EMOJI.filter((x) => x[0] === soort), q = pak(l, (x) => x[1]); meerkeuze({ vraag: q[1], groot: 'emo', waar: `${soort} voor ${naam(beurt)}`, antwoorden: [q[2], ...hussel(l.filter((x) => x !== q)).slice(0, 3).map((x) => x[2])], waard: 2, tijd: 30 }); };

  const RONDES = [
    ['Kennisbom', 'Algemene kennis en bizarre weetjes. Elke goede vraag is 2 punten.', 5, () => { if (nr < 2 || Math.random() < .7) { const q = kennis(); meerkeuze({ vraag: q[0], antwoorden: q.slice(1, 5), uitleg: q[5], waard: 2, tijd: 30 }); } else meerkeuze({ ...gewoon(2), waard: 2, tijd: 30 }); }],
    ['Raad maar raak', 'Schat het getal. Hoe dichterbij, hoe meer punten.', 2, schat],
    ['Wat zie je?', 'Raadsels en denkvragen. Lees goed, want er zitten valstrikken in. Goed is 5 punten.', 2, () => { const q = pak(T.RAADSELS, (x) => x[0]); meerkeuze({ vraag: q[0], antwoorden: q.slice(1, 5), uitleg: q[5], waard: 5, tijd: 60 }); }],
    ['30 seconden', 'Noem zoveel mogelijk dingen. Elk goed antwoord is 1 punt, met een maximum van 10.', 1, noem],
    ['Wat hoor ik?', 'Je leest een geluid. Raad je het met één hint, dan krijg je 5 punten. Elke extra hint kost punten.', 2, () => { const q = pak(T.GELUID, (x) => x[0] + x[4]); meerkeuze({ vraag: 'Wat hoor ik?', antwoorden: q.slice(0, 4), hints: q.slice(4, 7) }); }],
    ['Verdedig de onzin', 'Verdedig een onzinnige stelling alsof je leven ervan afhangt.', 1, onzin],
    ['Emoji-paniek', 'Welke film, welk liedje of welk gezegde is dit? Elke goede is 2 punten.', 5, emoji],
    ['De gekke opdracht', 'Doe wat er staat. Schaamte levert geen punten op.', 1, opdracht],
    ['De grote finale', 'Moeilijke vragen met dubbele punten. Elke goede vraag is 4 punten.', 5, () => meerkeuze({ ...gewoon(3), waard: 4, tijd: 30 })],
  ];

  /* ---------- verloop ---------- */
  // de knop Volgende komt op de plek van een antwoord: een dubbele tik mag niet doorschieten
  function volgende() { if (performance.now() - sinds < 350) return; geluid.stap(); if (++nr >= RONDES[r][2] * 2) return tussenstand(); beurt = (r + nr) % 2; RONDES[r][3](); }
  function ronde(n) { r = n; nr = -1; rp = [0, 0]; fase = 'ronde'; goedNu = -1; geluid.poort(); const [t, u] = RONDES[r]; scherm({ boven: `<div class="duo-nr" aria-hidden="true">${r + 1}</div>`, waar: `Ronde ${r + 1} van 9`, rechts: `Hoogstens ${r === 8 ? 20 : 10} punten`, kop: t, groot: 'groot', html: `${zin(u)}${zin(`${naam(r % 2)} begint.`)}`, knoppen: [['Beginnen', volgende]] }); }
  const duel = () => `<div class="duo-duel">${[0, 1].map((i) => `<div style="--w:${HEX[i]}"><b>${veilig(naam(i))}</b><i>${punten[i]}</i></div>`).join('')}</div>`;
  const tabel = () => `<table class="duo-tab"><tbody>${perRonde.map((p, i) => `<tr><td${p[0] < p[1] ? ' class="min"' : ''} style="--w:${HEX[0]}">${p[0]}</td><th scope="row">${RONDES[i][0]}</th><td${p[1] < p[0] ? ' class="min"' : ''} style="--w:${HEX[1]}">${p[1]}</td></tr>`).join('')}</tbody></table>`;
  function tussenstand() {
    perRonde.push(rp); punten[0] += rp[0]; punten[1] += rp[1]; rp = [0, 0]; const v = punten[0] - punten[1], w = v > 0 ? 0 : 1; geluid.record();
    if (r === 8) { bezig = false; fase = 'einde'; ctx.bewaar({ duo: null }); scherm({ waar: 'Einduitslag', kop: v ? `${naam(w)} wint!` : 'Gelijkspel!', groot: 'groot wint', vol: true, html: duel() + tabel(), knoppen: [['Klaar', () => einde(punten)]] }); return; }
    fase = 'tussenstand'; ctx.bewaar({ duo: perRonde.map((p) => [...p]) }); scherm({ waar: `Tussenstand na ronde ${r + 1}`, kop: v ? `${naam(w)} staat ${punt(Math.abs(v))} voor` : 'Jullie staan gelijk', vol: true, html: duel() + tabel(), knoppen: [[`Naar ronde ${r + 2}`, () => ronde(r + 1)]] });
  }
  function begin(oud) {
    perRonde.length = 0; punten.fill(0); if (oud) { oud.forEach((p) => { perRonde.push(p); punten[0] += p[0]; punten[1] += p[1]; }); return ronde(oud.length); }
    ctx.bewaar({ duo: null }); fase = 'regels'; r = -1; scherm({ kop: 'DUO CHAOS', groot: 'groot', html: `${zin('Jullie spelen tegen elkaar. Ik ben de quizmaster.')}<ul><li>Negen rondes, om de beurt een vraag.</li><li>Per ronde hoogstens 10 punten, in de finale 20.</li><li>Geen Google en geen hulp van buitenaf.</li><li>Bij discussie beslist de quizmaster.</li></ul>`, knoppen: [['Start ronde 1', () => ronde(0)]] });
  }
  return {
    begin, staat: () => ({ fase, ronde: r + 1, nr, beurt, goed: goedNu, punten: [punten[0] + rp[0], punten[1] + rp[1]], perRonde, bezig, rest: klok ? klok.rest : 0 }),
    stap(dt) { if (!klok) return; klok.rest -= Math.min(dt, .25); const s = Math.max(0, Math.ceil(klok.rest)); if (s !== klok.laatste) { klok.laatste = s; const t = $('[data-tijd]'); if (t) { t.textContent = s; t.classList.toggle('kort', s <= 5); } const b = $('.duo-balk'); if (b) b.classList.toggle('kort', s <= 5); if (s <= 5 && s > 0) geluid.tik(); } const b = $('.duo-balk i'); if (b) b.style.transform = `scaleX(${Math.max(0, klok.rest / klok.tijd)})`; if (klok.rest <= 0) { const nu = klok; nu.laat(); if (klok === nu) klok = null; } },
  };
}

// de bewaarde stand, als die klopt
export const bewaard = (d) => Array.isArray(d) && d.length > 0 && d.length < 9 && d.every((p) => Array.isArray(p) && p.length === 2 && p.every((n) => n >= 0 && n <= 10)) ? d : null;

// Drakenkart: alles wat over het beeld heen staat en wat je hoort. Gedeeld door de telefoon (plein-kart.js) en de tv (tv-kart.js).
// maakHud = plaats, ronde, voorwerp en kreten voor één speler, maakKaart = het kaartje van de baan, maakMotor = motorgeluid en muziek.
const V = new URL(import.meta.url).search, [{ RONDEN, TRAP }, { icoon }] = await Promise.all(['./kart-regels.js', './kart-teken.js'].map((f) => import(new URL(f + V, import.meta.url)))); export { icoon };
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), hex = (k) => typeof k === 'string' ? k : '#' + k.toString(16).padStart(6, '0');

export const tijd = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, tijdLang = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;

export const STIJL = `.ka{position:absolute;inset:0;overflow:hidden;color:#fff;font-size:16px;pointer-events:none;font-variant-numeric:tabular-nums;--kt:0px;--kl:0px;--kr:0px}
.ka-pl{position:absolute;left:calc(var(--kl) + .9em);top:calc(var(--kt) + .6em);display:flex;align-items:flex-end;font-weight:800;line-height:.9;transform-origin:0 0;text-shadow:0 .1em .6em #000a}.ka-pl b{font-size:4.1em;letter-spacing:-.05em}.ka-pl i{font-style:normal;font-size:1.4em;margin:0 0 .25em .15em}.ka-pl.op{animation:ka-op .38s ease-out}.ka-pl.neer{animation:ka-neer .38s ease-out}@keyframes ka-op{0%{transform:scale(1.5);color:#8dffb0}}@keyframes ka-neer{0%{transform:scale(.7);color:#ff8a7a}}
.ka-lamp{position:absolute;left:calc(var(--kl) + 1em);top:calc(var(--kt) + 5em);display:flex;align-items:center;gap:.4em;font-weight:700;color:#ffd99a;text-shadow:0 .1em .5em #000a}.ka-lamp u{width:.8em;height:1em;border-radius:50%;background:#ff8a30;box-shadow:0 0 .55em #ff8a30}
.ka-rd{position:absolute;left:0;right:0;top:calc(var(--kt) + .8em);text-align:center;font-weight:700;color:#ffd99a;text-shadow:0 .1em .5em #000a}.ka-rd b{display:block;color:#fff;font-size:1.35em;font-weight:800;line-height:1.1}
.ka-ding{position:absolute;right:calc(var(--kr) + .9em);top:calc(var(--kt) + .8em);width:4.4em;height:4.4em;border-radius:1.4em;background:#1b1322d9;border:.18em solid #ffd34a;display:grid;place-items:center}.ka-ding svg{width:2.9em;height:2.9em}.ka-ding.leeg{border:.12em dashed #ffffff4d;background:#1b132266;opacity:.55}.ka-ding.nieuw{animation:ka-nieuw .45s ease-out}@keyframes ka-nieuw{0%{transform:scale(.4) rotate(-25deg)}60%{transform:scale(1.18)}}
.ka-roep{position:absolute;left:0;right:0;top:27%;text-align:center;font-size:2.8em;font-weight:900;font-style:italic;letter-spacing:-.01em;line-height:1.05;color:#ffe9a8;-webkit-text-stroke:.17em #2a0f2e;paint-order:stroke fill;text-shadow:0 .1em 0 #2a0f2e,0 .2em .5em #0009;opacity:0}.ka-roep.aan{animation:ka-roep var(--d,1s) both}@keyframes ka-roep{0%{opacity:0;transform:scale(.6)}14%{opacity:1;transform:scale(1.08)}24%{transform:none}80%{opacity:1}100%{opacity:0;transform:translateY(-.3em)}}.ka-roep.tel{font-size:5.4em}.ka-roep.weg{font-size:4em;top:36%}
.ka-let{position:absolute;left:50%;bottom:1.2em;margin-left:-1.75em;width:3.5em;height:3.5em;border-radius:50%;background:#e8283ce6;border:.18em solid #fff;display:grid;place-items:center;animation:ka-klop .16s infinite alternate}.ka-let svg{width:2.2em;height:2.2em}@keyframes ka-klop{to{transform:scale(1.1)}}
.ka-gloed{position:absolute;inset:0;opacity:0;box-shadow:inset 0 0 5em #ff7828}.ka-rook{position:absolute;inset:-8%;opacity:0;transition:opacity .35s;background:radial-gradient(circle at 24% 60%,#4b4662f5 0 11%,#4b466200 25%),radial-gradient(circle at 73% 52%,#5a5474f2 0 12%,#5a547400 27%),radial-gradient(circle at 48% 73%,#3f3a55f5 0 13%,#3f3a5500 28%),radial-gradient(circle at 57% 33%,#575070eb 0 9%,#57507000 22%),radial-gradient(circle at 12% 28%,#4b4662e0 0 10%,#4b466200 24%),radial-gradient(circle at 90% 78%,#4b4662e6 0 11%,#4b466200 25%);animation:ka-wolk 2.2s infinite alternate ease-in-out}@keyframes ka-wolk{to{transform:translate(2.5%,-3%) scale(1.07)}}
.ka-drift{position:absolute;left:50%;bottom:12%;width:7em;margin-left:-3.5em;height:.5em;border-radius:1em;background:#0007;overflow:hidden;opacity:0}.ka-drift i{display:block;height:100%;width:100%;transform-origin:0 0;border-radius:1em;background:#fff}
.ka-krt{filter:drop-shadow(0 2px 5px #0008);overflow:visible}
@media (prefers-reduced-motion:reduce){.ka-pl.op,.ka-pl.neer,.ka-ding.nieuw,.ka-let,.ka-rook{animation:none!important}}`;

/* ---------- het kaartje van de baan ---------- */
export function maakKaart(svg, baan, race, kleuren) {
  const n = race.spelers.length, xs = Math.min(...baan.x), xe = Math.max(...baan.x), zs = Math.min(...baan.z), ze = Math.max(...baan.z), kant = Math.max(xe - xs, ze - zs) + 44; svg.setAttribute('viewBox', `${((xs + xe) / 2 - kant / 2).toFixed(0)} ${((zs + ze) / 2 - kant / 2).toFixed(0)} ${kant.toFixed(0)} ${kant.toFixed(0)}`);
  let d = ''; for (let i = 0; i < baan.N; i += 8) d += `${i ? 'L' : 'M'}${baan.x[i].toFixed(0)} ${baan.z[i].toFixed(0)}`; const a = baan.plek(0, -11, 0, {}), b = baan.plek(0, 11, 0, {}), rij = [...race.renners].reverse();
  svg.innerHTML = `<path d="${d}Z" fill="none" stroke="#1b1322" stroke-width="22" stroke-linejoin="round"/><path d="${d}Z" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="11" stroke-linejoin="round"/><path d="M${a.px.toFixed(0)} ${a.pz.toFixed(0)}L${b.px.toFixed(0)} ${b.pz.toFixed(0)}" stroke="#e2452a" stroke-width="8"/>` + rij.map((q) => `<circle r="${q.mens ? 14 : 8.5}" fill="${q.mens ? hex(kleuren[q.nr]) : hex(q.wie.lak)}" stroke="${q.mens ? '#fff' : '#1b1322'}" stroke-width="${q.mens ? 5 : 3.5}"/>`).join('');
  const stip = [...svg.querySelectorAll('circle')], p = {}; let t = 0; return (dt) => { if ((t -= dt) > 0) return; t = .06; rij.forEach((q, i) => { baan.bij(q.s, p); stip[i].setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.z.toFixed(1)})`); }); };
}

/* ---------- het scherm van één speler. naam(q) = hoe je iemand noemt ---------- */
export function maakHud({ el, race, nr, vak = true, naam = (q) => q.wie ? q.wie.naam : 'Speler' }) {
  const h = document.createElement('div'); h.className = 'ka'; h.innerHTML = `<div class="ka-rook"></div><div class="ka-gloed"></div><div class="ka-pl"><b></b><i>e</i></div><div class="ka-lamp"><u></u><span>0</span></div><div class="ka-rd"><b></b><span></span></div>${vak ? '<div class="ka-ding leeg"></div><div class="ka-drift"><i></i></div>' : ''}<div class="ka-let" hidden></div><div class="ka-roep"></div>`; el.append(h);
  const $ = (s) => h.querySelector(s), q = race.renners[nr], zeg = (e, t) => { if (e.textContent !== t) e.textContent = t; }, pl = $('.ka-pl'), plB = $('.ka-pl b'), lamp = $('.ka-lamp span'), rdB = $('.ka-rd b'), rdS = $('.ka-rd span'), ding = $('.ka-ding'), let_ = $('.ka-let'), roepE = $('.ka-roep'), rook = $('.ka-rook'), gloed = $('.ka-gloed'), dr = $('.ka-drift'), drI = $('.ka-drift i'); let was = null, wit = 0, eindigt = false;
  const roep = (t, ms = 900, soort = '') => { roepE.textContent = t; roepE.style.fontSize = t.length > 12 ? '2.1em' : ''; roepE.className = 'ka-roep ' + soort; roepE.style.setProperty('--d', ms + 'ms'); void roepE.offsetWidth; roepE.classList.add('aan'); };
  return { el: h, roep,
    stap(dt) {
      zeg(plB, String(q.plaats)); zeg(lamp, String(q.lamp)); zeg(rdB, `${Math.min(q.ronde, RONDEN)} / ${RONDEN}`); zeg(rdS, tijd(q.klaar || Math.max(0, race.klok))); wit = Math.max(0, wit - dt * 1.8); gloed.style.opacity = wit.toFixed(2); rook.style.opacity = q.rook > .35 ? .82 : 0;
      if (ding && q.ding !== was) { was = q.ding; ding.className = 'ka-ding' + (was ? ' nieuw' : ' leeg'); ding.innerHTML = was ? icoon(was) : ''; }
      if (dr) { dr.style.opacity = q.drift ? 1 : 0; if (q.drift) { drI.style.transform = `scaleX(${klem(q.laad / TRAP[2]).toFixed(3)})`; drI.style.background = ['#fff', '#4fb8ff', '#ff9a30', '#cf6cff'][q.trap]; } }
      const komt = !q.klaar && race.ballen.some((k) => k.van !== q && k.doel === q && q.s - k.s < 40); if (let_.hidden === komt) { let_.hidden = !komt; let_.innerHTML = komt ? icoon('vuurbal') : ''; }
      if (q.klaar && !eindigt) { eindigt = true; h.querySelectorAll('.ka-pl,.ka-lamp,.ka-rd,.ka-ding').forEach((e) => { e.style.visibility = 'hidden'; }); }
    },
    meld(wat, o, g) {
      if (wat === 'tel') { if (g > 0) roep(String(g), 850, 'tel'); return; } if (wat === 'start') return roep('Rijden!', 800, 'weg');
      if (o !== q) { if (wat === 'raak' && g.van === q) roep(`${naam(o)} geraakt!`, 1000); return; }
      if (wat === 'tevroeg') roep('Te vroeg gas!', 900); else if (wat === 'turbo') { if (g === 'start') roep('Topstart!'); if (g === 'zuig') roep('Windzuiging!', 700); if (g === 'salto') roep('Salto!', 700); } else if (wat === 'raak') { wit = 1; roep(g.soort === 'honing' ? 'Plakkerig!' : 'Au!', 700); }
      else if (wat === 'schildweg') roep('Schild!', 600); else if (wat === 'geblazen') roep('Tegenwind!', 700); else if (wat === 'berookt') roep('Rook!', 700); else if (wat === 'gekrompen') roep('Gekrompen!', 900); else if (wat === 'val') roep('Oeps!', 800);
      else if (wat === 'voorbij' || wat === 'ingehaald') { pl.className = 'ka-pl'; void pl.offsetWidth; pl.className = `ka-pl ${wat === 'voorbij' ? 'op' : 'neer'}`; if (wat === 'voorbij' && g === 1) roep('Eerste!'); } else if (wat === 'ronde') roep(g === RONDEN ? 'Laatste ronde!' : `Ronde ${g}`, 1200); else if (wat === 'klaar') roep(q.plaats === 1 ? 'Gewonnen!' : `${q.plaats}e plaats`, 2600);
    },
    weg: () => h.remove() };
}

/* ---------- korte geluiden bij wat er gebeurt. eigen(q) = zit deze speler hier voor het scherm, dichtbij(q) = hoorbaar ---------- */
export function geluidBij(geluid, eigen, dichtbij) {
  const reeks = new Map(); return (wat, q, g) => {
    if (wat === 'tel') return g > 0 && geluid.trom(.6); if (wat === 'start') return geluid.turbo(); if (!q) return; const ik = eigen(q);
    if (ik) { if (wat === 'turbo') geluid.turbo(); if (wat === 'trap') geluid.sleutel(g * 4 - 4); if (wat === 'drift' || wat === 'sprong') geluid.sprong(); if (wat === 'salto') geluid.salto(); if (wat === 'land') geluid.land(); if (wat === 'rand') geluid.au(); if (wat === 'kist') geluid.tik(); if (wat === 'ding') geluid.koop(); if (wat === 'val' || wat === 'geblazen' || wat === 'berookt') geluid.weg(); if (wat === 'gekrompen') geluid.bots(); if (wat === 'schildweg' || wat === 'voorbij') geluid.klap2(); if (wat === 'raak') geluid.dreun(); if (wat === 'ronde') geluid.koop(); if (wat === 'klaar') geluid.record();
      if (wat === 'lampion') { const nu = performance.now(), r = reeks.get(q) || { n: 0, t: 0 }; r.n = nu - r.t < 1000 ? Math.min(14, r.n + 1) : 0; r.t = nu; reeks.set(q, r); geluid.sleutel(r.n); } }
    else if (wat === 'raak' && g.van && eigen(g.van)) geluid.record();
    if (wat === 'bots' && (ik || g && eigen(g))) geluid.land(); if (wat === 'boem' && dichtbij(q)) geluid.plof(false); if (wat === 'gebruik') { if (g === 'schild' && ik) geluid.poort(); if (g === 'honing' && ik) geluid.stap(); if (g === 'vuurbal' && dichtbij(q)) geluid.vuur(); if (g === 'wind' && dichtbij(q)) geluid.vlam(); if (g === 'donder') geluid.plof(true); if (g === 'gouden' && dichtbij(q)) geluid.record(); if (g === 'rook' && dichtbij(q)) geluid.weg(); }
  };
}

/* ---------- motor en muziek. Eigen deuntje: acht maten, pentatonisch, trom en snaren ---------- */
const MEL = [0, , 3, 5, 7, , 5, 3, 5, , 0, 3, , 3, 5, , 7, , 10, 12, 10, , 7, 5, 7, , 5, 3, , 0, , , 0, , 3, 5, 7, , 10, 7, 12, , 10, 7, , 5, 7, , 3, , 5, 7, 5, , 3, 0, 3, , 0, -2, , 0, , ,], BAS = [0, 0, -4, -4, -2, -2, -5, 0];
export function maakMotor(geluid) {
  let ac = null, uit = null, muz = null, mot = [], stap8 = 0, volgend = 0, dicht = false, zand = null;
  function wek() { if (dicht) return; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); bouw(ac); } if (ac.state !== 'running') ac.resume(); } catch (e) { ac = null; } }
  function bouw(a) { ac = a; uit = a.createGain(); uit.gain.value = 0; const druk = a.createDynamicsCompressor(); uit.connect(druk).connect(a.destination); muz = a.createGain(); muz.gain.value = .5; muz.connect(uit); zand = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = zand.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  function motor(i, n) { if (mot[i]) return mot[i]; const o1 = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), z = ac.createBufferSource(), zf = ac.createBiquadFilter(), zg = ac.createGain(); o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0; o1.connect(f); o2.connect(f); f.connect(g).connect(p).connect(uit); z.buffer = zand; z.loop = true; zf.type = 'bandpass'; zf.frequency.value = 1500; zf.Q.value = 3; zg.gain.value = 0; z.connect(zf).connect(zg).connect(p); if (p.pan) p.pan.value = n > 1 ? (i % 2 ? .4 : -.4) : 0; o1.start(); o2.start(); z.start(); return (mot[i] = { o1, o2, f, g, zg, zf }); }
  const noot = (f, t, duur, soort, hard) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = soort; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(hard, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + duur); o.connect(g).connect(muz); o.start(t); o.stop(t + duur + .02); };
  const tik = (t, hoog, duur, hard) => { const b = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); b.buffer = zand; f.type = 'highpass'; f.frequency.value = hoog; g.gain.setValueAtTime(hard, t); g.gain.exponentialRampToValueAtTime(.0001, t + duur); b.connect(f).connect(g).connect(muz); b.start(t, Math.random() * .5, duur); };
  const trom = (t, hard) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(44, t + .16); g.gain.setValueAtTime(hard, t); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(g).connect(muz); o.start(t); o.stop(t + .22); };
  function maatje(t, i, snel) { const G = 220, f = (n) => G * 2 ** (n / 12), m = i % 64, bas = BAS[m >> 3], a = MEL[m]; if (a !== undefined) { noot(f(a) * 2, t, .24, 'triangle', .1); noot(f(a) * 4, t, .1, 'sine', .03); } if (i % 2 === 0) noot(f(bas) / 4 * (i % 8 === 6 ? 1.5 : 1), t, .2, 'triangle', .2); if (i % 8 === 0 || i % 8 === 5) trom(t, .34); if (i % 8 === 4) { trom(t, .2); tik(t, 1800, .1, .09); } tik(t, 6500, .035, i % 2 ? .025 : .04); if (snel && i % 8 === 7) tik(t, 1800, .06, .07); }
  // lijst = de renners die hier voor het scherm zitten
  function stap(lijst, { muziek = true, snel = false } = {}) {
    if (!ac || !uit || ac.state !== 'running') return; const nu = ac.currentTime; uit.gain.setTargetAtTime(geluid.stil ? 0 : .8, nu, .06); if (geluid.stil) { volgend = 0; return; }
    lijst.forEach((q, i) => { const m = motor(i, lijst.length), v = klem(q.v / 38), gang = v * 3.4 % 1, fr = 48 + v * 62 + gang * 34 + (q.turbo > 0 ? 30 : 0) + (q.gas ? 40 : 0); m.o1.frequency.setTargetAtTime(fr * (1 + i * .03), nu, .05); m.o2.frequency.setTargetAtTime(fr * .502, nu, .05); m.f.frequency.setTargetAtTime(260 + v * 700 + (q.turbo > 0 ? 700 : 0), nu, .08); m.g.gain.setTargetAtTime((q.val > 0 ? 0 : q.klaar ? .012 : .034) / Math.sqrt(lijst.length), nu, .1); m.zg.gain.setTargetAtTime(q.drift && q.grond ? .035 / Math.sqrt(lijst.length) : 0, nu, .05); m.zf.frequency.setTargetAtTime(1300 + q.trap * 450, nu, .1); });
    for (let i = lijst.length; i < mot.length; i++) if (mot[i]) { mot[i].g.gain.setTargetAtTime(0, nu, .1); mot[i].zg.gain.setTargetAtTime(0, nu, .1); }
    if (!muziek) { volgend = 0; return; } const d = 60 / (snel ? 158 : 138) / 2; if (volgend < nu) { volgend = nu + .08; } while (volgend < nu + .22) { maatje(volgend, stap8++, snel); volgend += d; }
  }
  // voor een proefopname (kant-en-klaar AudioContext erin)
  return { wek, stap, opname(a, n = 64, snel = false) { bouw(a); uit.gain.value = .8; for (let i = 0; i < n; i++) maatje(.05 + i * 60 / 138 / 2, i, snel); }, dicht() { dicht = true; if (ac && ac.close) ac.close().catch(() => {}); ac = null; mot = []; } };
}

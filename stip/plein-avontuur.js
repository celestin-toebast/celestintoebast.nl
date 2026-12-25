// De Grote Tocht: twaalf levels door vier werelden, van opzij gezien. Tochten, puzzels, ontsnappingen en races, alleen of samen met twee tot vier telefoons (ctx.samen met `op`, `weg` en `figuur` per speler).
// plein-avontuur-levels.js = de levels als tekst, plein-avontuur-regels.js = de regels zonder beeld, plein-avontuur-beeld.js = de werelden. Hier: menu, camera, geluid, sterren en de lijn met de anderen.
// Samen rekent elke telefoon zijn eigen speler uit en stuurt steeds zijn hele stand (plek, wat er gepakt en geopend is), dus een zoekgeraakt bericht geeft niets. De gastheer (de laagste speler die er nog is) heeft de klok, de achtervolger en het einde.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [{ LEVELS, DT, HOOG, LOOP, maakLevel }, { WERELDEN }, { maakBeeld, PLEK, KLEUR }] = await Promise.all(['./plein-avontuur-regels.js', './plein-avontuur-levels.js', './plein-avontuur-beeld.js'].map(haal));
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), na = (k, dt) => 1 - Math.exp(-dt * k), veilig = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), klok = (t) => t < 60 ? t.toFixed(1).replace('.', ',') : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, r2 = (q) => Math.round(q * 100) / 100, getal = (q, m) => Number.isFinite(q) ? klem(q, -m, m) : 0;
const MAAT = .8, TINT = ['#ffc23a', '#59d8ff', '#ff8ac0', '#8ae06a'], FEEST = [0xff4f6a, 0xffc23a, 0x3fb8ff, 0x6ddb5a, 0xc77bff], ic = (d, s = 26) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="currentColor" aria-hidden="true">${d}</svg>`;
const STER = '<path d="m12 2.5 2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.6 6.8-.8z"/>', LICHT = '<path d="M12 2c1 4 5.5 6.5 5.5 11.5a5.5 5.5 0 0 1-11 0C6.5 8.5 11 6 12 2z"/>', PAUZE = '<path d="M6 5h4.2v14H6zM13.8 5H18v14h-4.2z"/>', SLOT = '<path d="M7 10V8a5 5 0 0 1 10 0v2h1.5v10h-13V10zm2.5 0h5V8a2.5 2.5 0 0 0-5 0z"/>';
const SOORT = { tocht: ['Tocht', '<path d="M4 20 10 8l3.5 6 2-3L20 20z"/>'], puzzel: ['Puzzel', '<path d="M4 8h4.500a2.5 2.5 0 1 1 5 0H18v4.500a2.5 2.5 0 1 0 0 5V20H4z"/>'], ontsnap: ['Ontsnap', '<path d="M4 4h9v4h-2V6H6v12h5v-2h2v4H4zm11 3 6 5-6 5v-3.5H9v-3h6z"/>'], race: ['Race', '<path d="M5 3h2v2h12l-3 4.500 3 4.500H7v7H5z"/>'] };
const rijtje = (bits, s) => [0, 1, 2].map((i) => `<i class="${bits >> i & 1 ? 'aan' : ''}">${ic(STER, s)}</i>`).join(''), tel = (b) => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), wie = (l) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} en ${l.at(-1)}`;
const CSS = `.av{position:absolute;inset:0;pointer-events:none}.av i{display:inline-grid;font-style:normal;color:#ffffff40}.av .ster i.aan{color:#ffcf4a}
.av-top{position:absolute;left:var(--r);top:calc(64px + env(safe-area-inset-top));min-height:40px;padding:6px 14px;border-radius:20px;background:#12153cd9;box-shadow:inset 0 0 0 1px #ffd48a4d;display:flex;align-items:center;gap:10px;font-weight:800;font-size:17px;white-space:nowrap;font-variant-numeric:tabular-nums}.av-top span{display:flex;align-items:center;gap:3px}.av-top .licht{color:#ffd97a}.av-top small{font-size:14px;font-weight:700;color:#dfe4ff}
.plein .av button.av-pauze{position:absolute;right:var(--r);top:calc(64px + env(safe-area-inset-top));width:44px;height:44px;border-radius:50%;padding:0;background:#12153cd9;box-shadow:inset 0 0 0 1px #ffd48a4d;display:grid;place-items:center}
.av-zin{position:absolute;left:14px;right:14px;top:calc(118px + env(safe-area-inset-top));margin:0 auto;width:fit-content;max-width:350px;padding:9px 16px;border-radius:16px;background:#12153ce6;text-align:center;font-weight:600;font-size:16px;line-height:1.35;text-wrap:balance;transition:opacity .4s}.av-zin.weg{opacity:0}.av-zin b{display:block;color:#ffd97a}
.av-tel{position:absolute;left:0;right:0;top:27%;text-align:center;font-weight:900;font-size:104px;line-height:1;color:#fff;text-shadow:0 5px 0 #d84a2a,0 9px 26px #0009}
.av-naam{position:absolute;left:0;top:0;padding:2px 9px;border-radius:10px;font-weight:800;font-size:13px;white-space:nowrap;background:#12153cd9;color:var(--k);will-change:transform}.av-naam.rand{outline:2px solid var(--k)}
.plein .av button.av-knop{position:absolute;right:calc(var(--r) + 108px);bottom:calc(var(--o) + 26px);width:72px;height:72px;border-radius:50%;padding:0 4px;background:#1b1f55e6;border:2px solid #ffd48a80;font-weight:800;font-size:14px;line-height:1.1;touch-action:none}
.av-lijst{display:grid;gap:12px;margin-top:12px}.av-w{display:grid;grid-template-columns:1fr 1fr 1fr;gap:7px}.av-w h3{grid-column:1/-1;margin:0;font-size:16px;text-align:left;color:var(--k)}.plein .av-w button{position:relative;min-height:86px;padding:8px 4px 6px;border-radius:16px;border:2px solid transparent;background:color-mix(in srgb,var(--k) 30%,#1c2058);display:grid;justify-items:center;align-content:space-between;gap:3px;font-weight:700;font-size:13px;line-height:1.15;text-wrap:balance}.plein .av-w button:disabled{opacity:.42}.plein .av-w button.nu{border-color:#ffc93c}.av-w button>svg{color:var(--k)}.av-w .ster{display:flex}
.av-eind{text-align:center}.av-eind .ster{display:flex;justify-content:center;gap:4px;margin:10px 0 4px}.av-eind .ster i.aan{animation:av-pop .5s cubic-bezier(.2,1.8,.4,1) backwards}.av-eind .ster i:nth-child(2){animation-delay:.18s!important}.av-eind .ster i:nth-child(3){animation-delay:.36s!important}@keyframes av-pop{from{transform:scale(0) rotate(-60deg)}}
.av-uit{list-style:none;margin:8px 0;padding:0;display:grid;gap:6px;font-weight:700;font-size:17px;text-align:left}.av-uit li{display:flex;gap:10px;padding:8px 14px;border-radius:13px;background:#ffffff14;font-variant-numeric:tabular-nums}.av-uit li b{flex:1;color:var(--k);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.av .pl-vak{max-height:calc(100% - 84px - env(safe-area-inset-top));overflow-y:auto;touch-action:pan-y}.av .pl-acts{flex-wrap:wrap;margin-top:14px}.plein .av .pl-acts button{padding:0 8px}
@media (min-aspect-ratio:1/1){.av-top{left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%)}.av-zin{top:calc(64px + env(safe-area-inset-top))}.av-tel{font-size:80px;top:20%}.av .pl-vak{width:min(680px,calc(100% - 232px));max-height:calc(100% - 28px)}.av-lijst{grid-template-columns:1fr 1fr}.plein .av-w button{min-height:76px}}
@media (prefers-reduced-motion:reduce){.av-eind .ster i.aan{animation:none}}`;

export async function groteTocht(ctx) {
  const { THREE, S, scene, cam, wereld, geluid, houder, tol, fig, spaar } = ctx, rustig = matchMedia('(prefers-reduced-motion: reduce)').matches, lijn = ctx.samen || null, N = lijn ? lijn.aantal : 1, ik = lijn ? lijn.ik : 0, namen = lijn ? lijn.namen.map((n) => String(n || 'Speler').slice(0, 12)) : ['Jij'], weg = Array(N).fill(false), host = () => weg.findIndex((q) => !q) === ik, alleen = () => weg.filter((q) => !q).length < 2;
  const el = ctx.eigen(); el.innerHTML = `<style>${CSS}</style><div class="av"><div class="av-spel" hidden><div class="av-top"></div><div class="av-zin weg" role="status"></div><div class="av-tel" hidden></div>${namen.map((n, i) => `<span class="av-naam" hidden style="--k:${TINT[i]}">${veilig(n)}</span>`).join('')}<button type="button" class="av-pauze" aria-label="Pauze">${ic(PAUZE, 22)}</button><button type="button" class="av-knop" hidden></button></div><div class="av-kast"></div></div>`;
  const $ = (s) => el.querySelector(s), veld = $('.av-spel'), kast = $('.av-kast'), topE = $('.av-top'), telE = $('.av-tel'), knop = $('.av-knop'), borden = [...el.querySelectorAll('.av-naam')], B = maakBeeld({ THREE, S, scene, wereld, rustig }), om = new THREE.Vector3(), t1 = new THREE.Vector3();
  const stand = () => { const s = spaar.avontuur || {}; return { open: s.open || 0, ster: Array.isArray(s.ster) ? s.ster : [], tijd: Array.isArray(s.tijd) ? s.tijd : [] }; };

  /* ---------- de figuren: pops[i] hoort bij speler i, bij alleen spelen is 1 de helper in de puzzels ---------- */
  const maakPop = (h, t, f) => { h.scale.setScalar(MAAT); return { h, t, f, plet: 0, salto: 0, yaw: Math.PI / 2, doe: 'wacht' }; }, pops = []; let dood = false; pops[ik] = maakPop(houder, tol, fig);
  async function erbij(i) { const f = (lijn && await lijn.figuur(i)) || await ctx.tweede(), h = new THREE.Group(), t = new THREE.Group(); if (dood) return f.opruimen(); t.position.y = .95; f.pak.position.y = -.95; f.pak.rotation.y = 0; t.add(f.pak); h.add(t); h.visible = false; scene.add(h); pops[i] = maakPop(h, t, f); }
  await Promise.all((lijn ? namen.map((_, i) => i) : [0, 1]).filter((i) => i !== ik).map(erbij));

  /* ---------- toestand ---------- */
  let g = null, fase = 'menu', rust = 0, ronde = 0, nu = ik, over = false, sleutels = 0, zinT = 0, eindT = 0, feestT = 0, schok = 0, topS = '', tikOver = false, uit = null, sfeer = 0, sfeerN = 0, noot = 0, nootT = 0, telWas = 9, raceT = 0, haalT = 0, pauze = false, knopS = ''; const c = { x: 0, y: 0, kijk: 0, eerst: true };
  const vonk = (n, x, y, o) => wereld.vonk(rustig ? Math.ceil(n / 2) : n, PLEK.x + x, PLEK.y + y, PLEK.z + .3, o), zie = (x) => Math.abs(x - c.x) < 14, mijn = () => g.w.fig[nu], eigen = (f) => !f.ver;
  const HAP = {
    sprong: (f) => { if (f.i === nu) geluid.sprong(); pops[f.i].plet = -.8; }, land: (f) => { pops[f.i].plet = .6; if (f.i === nu) { geluid.land(); vonk(4, f.x, f.y + .05, { kleur: 0xffffff, spreid: 1.6, op: .8, maat: .07, duur: .3 }); } },
    au: (f) => { pops[f.i].plet = .8; if (zie(f.x)) { geluid.au(); vonk(12, f.x, f.y + .7, { kleur: 0xffffff, spreid: 3, op: 3, maat: .1 }); } if (f.i === nu) schok = .5; }, terug: (f) => { if (f.i === nu) geluid.piep(3, 0); vonk(10, f.x, f.y + .6, { kleur: 0xffe07a, spreid: 2, op: 2 }); },
    lampion: (f) => { if (f.i === nu) { geluid.piep(3, 2); zeg('', 'Zweef naar een ander toe. Raakt die je aan, dan doe je weer mee.', 4); } }, vrij: (f) => { geluid.koop(); vonk(18, f.x, f.y + .8, { kleur: 0xffa04a, spreid: 3.4, op: 3, maat: .1 }); if (f.i === nu) $('.av-zin').classList.add('weg'); },
    veer: (v) => { if (zie(v.x)) { geluid.boing(1); B.veer(v); vonk(8, v.x, v.y + .5, { kleur: 0xffffff, spreid: 2.6, op: 3 }); } const f = g.w.fig.find((q) => eigen(q) && q.vy > 15 && Math.abs(q.x - v.x) < .8); if (f) { pops[f.i].plet = -1.6; pops[f.i].salto = 1; } },
    plet: (d) => { geluid.plof(false); geluid.piep(d.i, 2); schok = Math.max(schok, .16); vonk(12, d.x, d.y + .4, { kleur: 0xfff0b0, spreid: 3.4, op: 2.6, maat: .1, duur: .5 }); },
    licht: (d) => { if (!zie(d.x)) return; geluid.sleutel([0, 2, 4, 7, 9, 12, 14, 16][noot = nootT > 0 ? Math.min(7, noot + 1) : 0]); nootT = .9; vonk(5, d.x, d.y + .5, { kleur: 0xffe07a, spreid: 1.8, op: 1.8, maat: .06, duur: .4 }); },
    ster: (d) => { geluid.record(); vonk(22, d.x, d.y + .6, { kleur: 0xffd23a, spreid: 4, op: 4, maat: .1, duur: .9 }); const n = som(g.w.ster), T = g.sterren.length; ctx.roep(n === T ? 'Alle sterren!' : `Ster ${n} van ${T}`, 1100); },
    vlag: (d) => { geluid.bel(4); geluid.bel(9, .12); vonk(14, d.x, d.y + 2, { kleur: FEEST[g.w.vlag % 5], spreid: 3, op: 3 }); }, plaat: (d) => { if (zie(d.x)) geluid.tik(); }, hendel: (d) => { geluid.tik(); geluid.bel(5); vonk(8, d.x, d.y + 1, { kleur: 0xffe07a, spreid: 2, op: 2 }); }, sleutel: (d) => { geluid.koop(); vonk(16, d.x, d.y + .8, { kleur: 0xffd23a, spreid: 3, op: 3 }); ctx.roep('Sleutel gevonden!', 1000); },
    poort: () => { geluid.dreun(); schok = Math.max(schok, .12); }, kleur: () => { geluid.bel(g.w.kleur % 2 ? 9 : 5); B.wissel(); }, brok: (d) => { if (zie(d.x)) geluid.tik(); }, turbo: (f) => { if (f.i === nu) geluid.turbo(); },
    finish: (f) => { if (f.i === nu) geluid.record(); vonk(26, f.x, f.y + 1.5, { kleur: 0xffd23a, spreid: 4, op: 5, maat: .11, duur: 1.1 }); const p = plaats(f.i); ctx.roep(N < 2 || alleen() ? klok(f.eind) : f.i === ik ? `Je bent ${p}e!` : `${namen[f.i]} is ${p}e`, 1700); }
  };
  const som = (a) => a.reduce((n, q) => n + (q ? 1 : 0), 0), meld = (s, d) => { if (g && HAP[s]) HAP[s](d); };
  // volgorde in de race: wie binnen is op tijd, daarna wie het verst is
  const rang = () => g.w.fig.filter((f) => !f.weg || f.eind).sort((a, b) => (a.eind || 1e9) - (b.eind || 1e9) || b.x - a.x), plaats = (i) => rang().findIndex((f) => f.i === i) + 1;
  const zeg = (kop, t, duur = 6) => { const z = $('.av-zin'); z.innerHTML = kop ? `<b>${kop}</b>${t}` : t; z.classList.remove('weg'); zinT = duur; };
  function top() {
    const w = g.w; let s; if (g.race) { const t = mijn().eind || Math.max(0, w.t); s = `${N > 1 && !alleen() ? `<span>${plaats(ik)}e<small>van ${rang().length}</small></span>` : ''}<small>${klok(Math.floor(t * 10) / 10)}</small>`; } else s = `<span class="ster">${rijtje(w.ster.reduce((n, q, i) => n | (q ? 1 << i : 0), 0), 19)}</span>${g.lichtjes.length ? `<span class="licht">${ic(LICHT, 16)}${som(w.licht)}</span>` : ''}`; if (s !== topS) { topS = s; topE.innerHTML = s; }
    const n = g.race && w.t < 0 ? Math.ceil(-w.t) : 0; if (telE.hidden === n > 0) telE.hidden = !n; if (n && n !== telWas && n < 4) { telE.textContent = n; geluid.tik(); } if (!n && telWas > 0 && telWas < 9 && g.race) { geluid.turbo(); ctx.roep('Rennen!', 800); } telWas = g.race && w.t < 1 ? n : 9;
    const f = mijn(), k = wissel() ? 'Wissel' : lijn && !alleen() && f.staat === 0 && !f.eind && g.w.fig.some((q) => q !== f && g.levend(q) && Math.hypot(q.x - f.x, q.y - f.y) > 11) && !g.race && !g.puzzel ? 'Haal me op' : ''; if (k !== knopS) { knopS = k; knop.textContent = k; knop.hidden = !k; }
  }
  const wissel = () => g.puzzel && g.w.fig.filter((f) => !f.ver && !f.weg).length > 1;
  function zet(nr) {
    const n = LEVELS[nr].soort === 'puzzel' ? Math.max(2, N) : N; g = maakLevel(nr, n, meld, { samen: N > 1 }); g.w.fig.forEach((f, i) => { if (lijn && i !== ik) f.ver = true; if (lijn && weg[i]) { if (g.puzzel && alleen() && i === weg.findIndex((q, j) => q && j !== ik)) f.ver = false; else f.weg = true; } });
    nu = ik; B.bouw(g); ander.forEach((a) => Object.assign(a, { s: null, i: -1, t: 9 })); rust = 0; topS = knopS = ''; knop.hidden = true; raceT = haalT = 0; telWas = 9; Object.assign(c, { eerst: true, kijk: 0 }); pops.forEach((p) => { Object.assign(p, { plet: 0, salto: 0, yaw: 1.2 }); p.h.visible = false; });
  }
  function begin(nr, n = ronde + 1) { ronde = n; zet(nr); fase = 'spel'; pauze = false; tikOver = false; kast.innerHTML = ''; veld.hidden = false; top(); const l = LEVELS[nr]; zeg(l.naam, (N < 2 || alleen()) && g.puzzel ? `${l.zin} Met Wissel speel je de ander.` : l.zin, 6.5); if (lijn && host()) lijn.stuur({ k: 'start', nr, n }); }

  /* ---------- menu, pauze en uitslag ---------- */
  const baas = () => namen[weg.findIndex((q) => !q)];
  function menu() {
    fase = 'menu'; veld.hidden = true; const s = stand(), op = Math.min(s.open, LEVELS.length - 1); if (!host()) { kast.innerHTML = `<div class="pl-vak"><h2>De Grote Tocht</h2><p style="margin-bottom:0">${veilig(baas())} kiest een level.</p></div>`; return; }
    kast.innerHTML = `<div class="pl-vak"><h2>De Grote Tocht</h2><p style="margin-bottom:0">${lijn && !alleen() ? `Samen met ${veilig(wie(namen.filter((_, i) => i !== ik && !weg[i])))} door vier werelden.` : 'Reis door vier werelden naar de gouden poort.'}</p><div class="av-lijst">${WERELDEN.map((w, k) => `<div class="av-w" style="--k:#${w.kleur.toString(16)}"><h3>${w.naam}</h3>${LEVELS.map((l, i) => l.wereld !== k ? '' : `<button type="button" data-lv="${i}" aria-label="${l.naam}, ${SOORT[l.soort][0]}, ${tel(s.ster[i] || 0)} van 3 sterren" class="${i === op ? 'nu' : ''}" ${i > s.open ? 'disabled' : ''}>${ic(i > s.open ? SLOT : SOORT[l.soort][1], 22)}<span>${l.naam}</span><span class="ster">${rijtje((1 << tel(s.ster[i] || 0)) - 1, 14)}</span></button>`).join('')}</div>`).join('')}</div></div>`; const n = kast.querySelector('.nu'), v = kast.firstChild; if (n) v.scrollTop = Math.max(0, n.offsetTop - v.clientHeight * .5);
  }
  function eind(res) {
    if (fase !== 'spel') return; fase = 'eind'; eindT = 2.4; feestT = 0; pauze = false; kast.innerHTML = ''; g.eind(); const nr = g.nr, l = LEVELS[nr], s = stand(), w = g.w, f = w.fig[ik]; if (Array.isArray(res)) res.forEach((t, i) => { if (w.fig[i] && Number.isFinite(t) && t > 0 && !w.fig[i].eind) w.fig[i].eind = t; });
    const nieuwe = g.race ? (f.eind ? l.tijden.reduce((n, t, i) => n | (f.eind <= t ? 1 << i : 0), 0) : 0) : w.ster.reduce((n, q, i) => n | (q ? 1 << i : 0), 0), oud = s.ster[nr] || 0, alles = oud | nieuwe, gehaald = !g.race || !!f.eind || w.fig.some((q) => q.eind), eerste = gehaald && nr >= s.open, vul = (a, v) => { const r = [...a]; for (let i = 0; i <= nr; i++) r[i] = r[i] || 0; r[nr] = v; return r; };
    const prijs = (eerste ? 12 : 4) + (tel(alles) - tel(oud)) * 4 + Math.floor(som(w.licht) / 15); sleutels += prijs; const t = g.race ? f.eind : w.t; uit = { ster: nieuwe, prijs, beste: g.race && f.eind && s.tijd[nr] && f.eind < s.tijd[nr] };
    ctx.bewaar({ avontuur: { ...(spaar.avontuur || {}), open: gehaald ? Math.max(s.open, nr + 1) : s.open, ster: vul(s.ster, alles), tijd: vul(s.tijd, t ? r2(Math.min(s.tijd[nr] || 1e4, t)) : s.tijd[nr] || 0) } }); geluid.record();
  }
  function uitslag() {
    fase = 'uitslag'; veld.hidden = true; const nr = g.nr, l = LEVELS[nr], laatste = nr === LEVELS.length - 1, samen = lijn && !alleen(), won = g.race && samen && plaats(ik) === 1; geluid.koop();
    const kop = laatste && !g.race ? 'De tocht is klaar!' : g.race ? won ? 'Jij wint!' : samen ? `${veilig(namen[rang()[0].i])} wint!` : laatste ? 'De hele tocht gehaald!' : 'Gehaald!' : uit.ster === 7 ? 'Alle sterren!' : 'Gehaald!';
    const lijstje = g.race ? samen ? `<ol class="av-uit">${rang().map((f, i) => `<li style="--k:${TINT[f.i]}">${i + 1}<b>${veilig(namen[f.i])}</b>${f.eind ? klok(f.eind) : 'niet binnen'}</li>`).join('')}</ol>` : `<p>${klok(mijn().eind)}${uit.beste ? ', je beste tijd!' : ''}</p>` : `<p>${som(g.w.ster)} van ${g.sterren.length} sterren${g.lichtjes.length ? ` en ${som(g.w.licht)} van ${g.lichtjes.length} lichtjes` : ''}</p>`, volgende = g.race ? uit.ster === 7 ? '' : `Volgende ster onder ${klok(l.tijden[[0, 1, 2].find((i) => !(uit.ster >> i & 1))])}. ` : '';
    kast.innerHTML = `<div class="pl-vak av-eind"><h2>${kop}</h2><div class="ster">${rijtje(g.race ? uit.ster : (1 << tel(uit.ster)) - 1, 44)}</div>${lijstje}<p>${volgende}${host() ? `Je krijgt ${uit.prijs} sleutels.` : `${veilig(baas())} kiest het volgende level.`}</p><div class="pl-acts"><button type="button" class="pl-nee" data-stop>Stoppen</button>${host() ? `<button type="button" class="pl-nee" data-lijst>Levels</button><button type="button" class="pl-${laatste ? 'ja' : 'nee'}" data-weer>Nog eens</button>${laatste ? '' : '<button type="button" class="pl-ja" style="flex-basis:100%" data-door>Verder</button>'}` : ''}</div></div>`;
  }
  function pauzeer() {
    if (fase !== 'spel') return; pauze = true; kast.innerHTML = `<div class="pl-vak av-eind"><h2>${LEVELS[g.nr].naam}</h2><p>${lijn && !alleen() ? 'De anderen spelen door.' : LEVELS[g.nr].zin}</p><div class="pl-acts"><button type="button" class="pl-nee" data-weer>Opnieuw</button>${host() ? '<button type="button" class="pl-nee" data-lijst>Levels</button>' : ''}<button type="button" class="pl-ja" style="flex-basis:100%" data-speel>Verder spelen</button></div></div>`;
  }
  function stop(kop, tekst) { if (over) return; over = true; fase = 'over'; veld.hidden = true; kast.innerHTML = ''; ctx.klaar({ kop, tekst, sleutels, gewonnen: true, wacht: 100 }); }
  kast.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; geluid.wek(); geluid.stap(); if (d.lv !== undefined) { geluid.poort(); begin(+d.lv); } else if (d.speel !== undefined) { pauze = false; kast.innerHTML = ''; } else if (d.weer !== undefined) { if (host()) begin(g.nr); else { lijn.stuur({ k: 'weer', n: ronde }); pauze = false; kast.innerHTML = ''; } }
    else if (d.stop !== undefined) { if (lijn) lijn.stuur({ k: 'weg' }); stop('Mooie tocht!', 'Je sterren zijn bewaard.'); } else if (d.lijst !== undefined) { if (lijn) lijn.stuur({ k: 'lijst' }); zet(Math.min(stand().open, LEVELS.length - 1)); menu(); } else if (d.door !== undefined) { geluid.poort(); begin(g.nr + 1); }
  });
  $('.av-pauze').addEventListener('click', pauzeer); knop.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (fase !== 'spel') return; geluid.tik(); if (knopS === 'Wissel') { const l = g.w.fig.filter((f) => !f.ver && !f.weg); nu = l[(l.findIndex((f) => f.i === nu) + 1) % l.length].i; const f = mijn(); vonk(10, f.x, f.y + 1.6, { kleur: 0xffe07a, spreid: 1.6, op: 1.6 }); } else if (knopS) g.word(mijn()); });

  /* ---------- de lijn met de anderen ---------- */
  const ander = Array.from({ length: Math.max(2, N) }, () => ({ s: null, i: -1, t: 9 })); let zendT = 0, zendN = 0, startT = 0, eindZeg = 0;
  const pak = (a) => { const l = []; a.forEach((v, i) => { l[i >> 4] = (l[i >> 4] || 0) | (v ? 1 << (i & 15) : 0); }); return l; }, los = (l, i) => Array.isArray(l) && l[i >> 4] >> (i & 15) & 1, blijft = (d, v) => d.soort === 'duo' ? v > 1 : d.soort !== 'plaat' && v;
  function zend(dt) {
    if ((zendT -= dt) > 0) return; const w = g.w, m = { k: 'p', n: ronde, i: ++zendN, t: r2(w.t), f: g.w.fig.filter(eigen).map((f) => [f.i, r2(f.x), r2(f.y), r2(f.vx), r2(f.vy), f.kijk, f.staat, f.grond ? 1 : 0, f.lift, f.op, f.terug, r2(f.eind), f.wind ? 1 : 0]), l: pak(w.licht), s: pak(w.ster), d: pak(w.dood), a: pak(g.dingen.map((d, i) => blijft(d, w.aan[i]))), v: w.vlag, c: w.kleur }; if (host() && g.lv.jacht) m.j = [r2(w.jacht), r2(w.jachtT)];
    if (lijn.snel(m)) zendT = 1 / 30; else { zendT = N > 2 ? 1 / 6 : 1 / 8; lijn.stuur(m); }
  }
  const bitsBij = (l, a, melding, dingen) => { for (let i = 0; i < a.length; i++) if (!a[i] && los(l, i)) { a[i] = 1; meld(melding, dingen[i]); } };
  function neem(b) { const w = g.w; bitsBij(b.l, w.licht, 'licht', g.lichtjes); bitsBij(b.s, w.ster, 'ster', g.sterren); }
  function binnen(b, van) {
    if (dood || over || !b || typeof b !== 'object' || !(van >= 0) || weg[van]) return; const baasNu = weg.findIndex((q) => !q) === van;
    if (b.k === 'start' && baasNu) { if (b.n === ronde || !LEVELS[b.nr]) return; geluid.poort(); begin(b.nr, b.n); }
    else if (b.k === 'weer' && host() && (fase === 'spel') && b.n === ronde) { begin(g.nr); zeg(LEVELS[g.nr].naam, `${veilig(namen[van])} wil opnieuw beginnen.`, 3); }
    else if (b.k === 'lijst' && baasNu) { zet(g.nr); menu(); }
    else if (b.k === 'eind' && baasNu && b.n === ronde && fase === 'spel') { neem(b); eind(b.r); }
    else if (b.k === 'weg') isWeg(van);
    else if (b.k === 'p' && g && b.n === ronde && Array.isArray(b.f) && b.i > ander[van].i) {
      if (fase !== 'spel') { if (host() && fase !== 'menu' && performance.now() - eindZeg > 900) zegEind(); return; }
      const w = g.w, a = ander[van]; a.i = b.i; a.t = 0; a.klok = getal(b.t, 1e6);
      for (const q of b.f) { if (!Array.isArray(q)) continue; const f = w.fig[q[0]]; if (!f || !f.ver || (q[0] !== van && !weg[q[0]])) continue; const o = ander[q[0]], s = { x: getal(q[1], 999), y: getal(q[2], 999), vx: getal(q[3], 30), vy: getal(q[4], 30) }; if (!o.s) { f.x = s.x; f.y = s.y; } o.s = s; o.t = 0; const was = f.staat; f.kijk = q[5] < 0 ? -1 : 1; f.staat = [0, 1, 2].includes(q[6]) ? q[6] : 0; f.grond = !!q[7]; f.lift = Number.isInteger(q[8]) && w.lift[q[8]] ? q[8] : -1; f.op = Number.isInteger(q[9]) && w.fig[q[9]] && q[9] !== f.i ? q[9] : -1; f.terug = getal(q[10], 1e4) | 0; f.wind = !!q[12]; if (f.lift >= 0) s.dx = s.x - w.lift[f.lift].x; if (!f.eind && q[11] > 0) { f.eind = getal(q[11], 1e4); meld('finish', f); } if (f.staat === 1 && was !== 1) meld('au', f); if (was === 2 && !f.staat) meld('vrij', f); }
      neem(b); g.monsters.forEach((m, i) => { if (!w.dood[i] && los(b.d, i)) { w.dood[i] = 1; const [x, y] = g.monsterPlek(m); if (zie(x)) meld('plet', { x, y, i }); } }); g.dingen.forEach((d, i) => { if (los(b.a, i) && !blijft(d, w.aan[i])) { w.aan[i] = d.soort === 'duo' ? 2 : 1; meld(d.soort === 'duo' ? 'plaat' : d.soort, d); } });
      if (Number.isInteger(b.v) && b.v > w.vlag && g.vlaggen[b.v]) { w.vlag = b.v; meld('vlag', g.vlaggen[b.v]); } if (Number.isInteger(b.c) && b.c > w.kleur && b.c < 1e5) { w.kleur = b.c; w.kleurT = w.t; meld('kleur', {}); } if (baasNu && Array.isArray(b.j)) { const j = getal(b.j[0], 1e3) + (b.j[1] > 1 ? g.lv.jacht.v * .05 : 0); w.jacht = Math.abs(j - w.jacht) > 3 ? j : w.jacht + (j - w.jacht) * .3; w.jachtT = getal(b.j[1], 1e5); }
    }
  }
  function zegEind() { eindZeg = performance.now(); lijn.stuur({ k: 'eind', n: ronde, l: pak(g.w.licht), s: pak(g.w.ster), r: g.w.fig.map((f) => r2(f.eind)) }); }
  // iemand valt weg: de rest speelt door. In een puzzel met nog één speler neemt die de ander over met Wissel
  function isWeg(i) {
    if (dood || over || weg[i] || i === ik || !(i >= 0) || i >= N) return; const washost = host(); weg[i] = true; if (borden[i]) borden[i].hidden = true; if (g) { const f = g.w.fig[i]; if (f) { if (g.puzzel && alleen() && fase === 'spel') { f.ver = false; if (!g.vrij(f, f.y)) [f.x, f.y] = f.veilig; } else f.weg = true; } }
    ctx.roep(`${namen[i]} is gestopt`, 1600); if (fase === 'menu' || fase === 'uitslag' && host() && !washost) { if (fase === 'menu') menu(); else uitslag(); }
  }
  // een ander loopt hier door op zijn laatste snelheid en schuift zacht naar de plek die hij doorgaf
  function anderStap(dt) {
    g.w.fig.forEach((f, i) => {
      const a = ander[i]; if (!f.ver || f.weg || !a) return; a.t += dt; const s = a.s; if (!s) return; const l = g.w.lift[f.lift], o = g.w.fig[f.op]; if (a.t < .3 && !f.staat) { s.x += s.vx * dt; if (!f.grond) { s.vy = Math.max(-17, s.vy - 30 * dt); s.y += s.vy * dt; } } if (f.lift >= 0) { s.dx += s.vx * dt * (a.t < .3 ? 1 : 0); s.x = l.x + s.dx; s.y = l.y; } if (o) s.y = o.y + HOOG;
      const ver = Math.abs(s.x - f.x) + Math.abs(s.y - f.y) > 7, k = ver ? 1 : na(16, dt); f.x += (s.x - f.x) * k; f.y += (s.y - f.y) * (f.lift >= 0 || o ? Math.max(k, .6) : k); f.vx = s.vx; f.vy = f.grond ? 0 : s.vy; if (f.grond && !f.staat && f.lift < 0 && f.op < 0) g.brokken.forEach((b, j) => { if (!g.w.brok[j] && Math.abs(b.x - f.x) < .8 && Math.abs(b.y + 1 - s.y) < .06) g.w.brok[j] = .001; });
    });
  }
  if (lijn) { lijn.op(binnen); lijn.weg(isWeg); }

  /* ---------- per beeld ---------- */
  function speel(dt, inv) {
    const mag = fase === 'spel' || fase === 'eind', bezig = fase === 'spel', w = g.w, stil = pauze && (!lijn || alleen()), baasT = weg.findIndex((q) => !q); if (stil) return; rust = Math.min(rust + dt, .1); if (bezig && inv.tik && !pauze) tikOver = true;
    // gelijk lopen met de klok van de gastheer: hooguit een stapje meer of minder
    if (lijn && !host() && bezig && dt > 0) { const a = ander[baasT]; if (a && a.i >= 0 && a.t < .5) { const af = a.klok + a.t + .05 - w.t; if (Math.abs(af) > .6) w.t += af; else if (af > .04) rust += Math.min(DT * .5, dt * .2); else if (af < -.04) rust -= Math.min(DT * .5, dt * .2); } }
    if (lijn && bezig && !host() && g.lv.jacht && w.jachtT > 1) w.jacht += g.lv.jacht.v * dt;   // de achtervolger loopt hier alvast door, de gastheer zet hem steeds weer goed
    if (lijn && bezig) anderStap(dt); while (mag && rust >= DT) { rust -= DT; const l = []; if (bezig && !pauze) l[nu] = { x: inv.x, tik: tikOver, vast: inv.vast }; g.stap(l, { jacht: host() }); tikOver = false; }
    nootT -= dt; if (lijn && bezig) { zend(dt); if (host() && (startT += dt) > 1.5) { startT = 0; if (ander.some((a, i) => i < N && i !== ik && !weg[i] && a.i < 0)) lijn.stuur({ k: 'start', nr: g.nr, n: ronde }); } }
    if (bezig) {
      top(); if (zinT > 0 && (zinT -= dt) <= 0) $('.av-zin').classList.add('weg');
      if (host()) { if (g.race) { const l = w.fig.filter((f) => !f.weg), er = l.filter((f) => f.eind); if (er.length) raceT += dt; if (er.length && (er.length === l.length ? raceT > 1.3 && w.t > Math.max(...er.map((f) => f.eind)) + 1.2 : raceT > 25)) { if (lijn) zegEind(); eind(); } } else if (g.samen > .5) { if (lijn) zegEind(); eind(); } }
      // de een is er al en de ander niet: even zeggen
      if (!g.race && w.fig.length > 1 && zinT <= 0 && (haalT -= dt) <= 0) { const er = (f) => Math.abs(f.x - g.doel.x) < 2.2 && Math.abs(f.y - g.doel.y) < 1.2; if (er(mijn()) && w.fig.some((f) => !f.weg && !er(f) && f.staat !== 2)) { haalT = 9; zeg('', wissel() ? 'Breng de ander ook naar de poort.' : 'Wacht bij de poort op de rest.', 3); } }
    }
    if (fase === 'eind') { if ((feestT -= dt) <= 0) { feestT = .2; vonk(12, g.doel.x + (Math.random() - .5) * 6, g.doel.y + 3 + Math.random() * 2, { kleur: FEEST[Math.floor(Math.random() * 5)], spreid: 3.4, op: 4, maat: .11, duur: 1.2 }); } if ((eindT -= dt) <= 0) uitslag(); }
  }
  function figuren(dt) {
    const klaar = fase === 'eind' || fase === 'uitslag'; pops.forEach((p, i) => {
      const f = g.w.fig[i], L = B.lampions[i]; if (!f || f.weg || f.ver && !ander[i].s && fase === 'spel') { p.h.visible = false; if (L) L.visible = false; return; }
      p.h.visible = true; const lamp = f.staat === 2, v = Math.abs(f.vx), op = f.grond || f.lift >= 0 || f.op >= 0, doe = klaar && op || f.eind && v < .5 ? 'juich' : lamp ? 'val' : f.staat ? 'struikel' : f.wind ? 'vlieg' : op ? v > 4 ? 'ren' : v > .4 ? 'lopen' : 'wacht' : 'sprong', yaw = klaar || lamp ? 0 : f.kijk * (v > .4 || !op ? 1.4 : .85), m = MAAT * (lamp ? .72 : 1); p.doe = doe; p.yaw += (yaw - p.yaw) * na(13, dt); p.plet += (0 - p.plet) * na(9, dt); const q = p.plet * .13; p.h.position.set(PLEK.x + f.x, PLEK.y + f.y + (lamp ? .15 : 0), PLEK.z + (N > 1 && !lamp ? (i - (N - 1) / 2) * -.12 : 0)); p.h.rotation.y = p.yaw; p.h.scale.set(m * (1 + q), m * (1 - q), m * (1 + q));
      if (p.salto > 0) p.salto = Math.max(0, p.salto - dt * 1.7); const k = 1 - p.salto; p.t.rotation.x = p.salto > 0 ? k * k * (3 - 2 * k) * Math.PI * 2 : 0; p.f.stap(dt, p.salto > .05 ? 'salto' : doe, v / MAAT, f.turbo > 0); if (L) { L.visible = lamp; if (lamp) { L.position.set(f.x, f.y + .75, 0); L.rotation.z = Math.sin(B.tijd.value * 2 + i) * .1; } }
      if (f.turbo > 0 && op && Math.random() < dt * 40) vonk(1, f.x - f.kijk * .3, f.y + .15, { kleur: 0xffa03a, kracht: 2, spreid: .7, op: 1, zw: 0, maat: .12, duur: .35 }); else if (i === nu && doe === 'ren' && Math.random() < dt * 8) vonk(1, f.x, f.y + .08, { kleur: 0xffffff, spreid: .5, op: .7, zw: 1, maat: .08, duur: .35 });
    }); for (let i = pops.length; i < 4; i++) if (B.lampions[i]) B.lampions[i].visible = false;
  }
  function naambord() {
    const b = el.clientWidth || 1, h = el.clientHeight || 1, al = []; borden.forEach((e, i) => { const f = g.w.fig[i], aan = fase === 'spel' && N > 1 && i !== ik && f && !f.weg && !!ander[i].s; if (e.hidden === aan) e.hidden = !aan; if (!aan) return; t1.set(PLEK.x + f.x, PLEK.y + f.y + 1.75, PLEK.z).project(cam); const x = (t1.x + 1) * b / 2, y = (1 - t1.y) * h / 2, nx = klem(x, 40, b - 40), ny0 = klem(y, 170, h - 150); let ny = ny0; while (al.some(([p, q]) => Math.abs(p - nx) < 84 && Math.abs(q - ny) < 23)) ny -= 24; al.push([nx, ny]); e.classList.toggle('rand', Math.abs(nx - x) > 8 || Math.abs(ny0 - y) > 20); e.style.transform = `translate(${nx.toFixed(1)}px,${ny.toFixed(1)}px) translate(-50%,-100%)`; });
  }

  zet(Math.min(stand().open, LEVELS.length - 1)); menu(); let half = 6;
  return {
    get stick() { return fase === 'spel'; }, get knop() { return fase === 'spel' && !pauze ? 'Spring' : ''; }, eigenStand: true, vloer: -99,
    stap(dt, inv) {
      schok = Math.max(0, schok - dt * 2.4); const st = el.parentElement && el.parentElement.querySelector('.pl-stick'); if (dt > 0 && st && st.hidden === (fase === 'spel')) st.hidden = fase !== 'spel';
      speel(dt, inv); figuren(dt); B.stap(dt, c.x, c.y, half + 1.5); if ((sfeer -= dt) <= 0) { sfeer = .5; if ((sfeerN * 5) % 8 < 5) geluid.sfeer(sfeerN); sfeerN++; } return om.set(PLEK.x + c.x, PLEK.y + c.y, PLEK.z - 1);
    },
    camera(dt) {
      // van opzij, een klein beetje van boven. Staand past er 10,6 meter in de breedte, liggend 11 in de hoogte
      const f = mijn(), b = el.clientWidth || 1, h = el.clientHeight || 1, ligt = b > h, D = 27, hoogte = ligt ? 11 : 10.6 * h / b, breed = hoogte * b / h, k = (s) => dt && !c.eerst ? na(s, dt) : 1, menuT = fase === 'menu' ? 1 : 0, eindig = fase === 'eind' || fase === 'uitslag'; half = breed / 2;
      c.kijk += (klem(f.vx / LOOP, -1.4, 1.4) * (ligt ? 2.4 : 1.7) - c.kijk) * k(1.8); const rand = half - .4, vrijX = (x) => g.B < 2 * rand ? g.B / 2 : klem(x, rand, g.B - rand), wx = vrijX(f.x + (menuT || eindig ? 0 : c.kijk)), laag = ligt ? 3.6 : 3.4, wy = Math.max(f.y + (g.lv.jacht && g.lv.jacht.as === 'y' ? 1.2 : .6), laag); c.x += (wx - c.x) * k(Math.abs(wx - c.x) > 9 ? 3 : 7); c.y += (wy - c.y) * k(f.lift >= 0 ? 6 : 4.2); c.eerst = false;
      const t = B.tijd.value, s = rustig ? 0 : schok * schok * .3, dx = Math.sin(t * 71) * s, dy = Math.sin(t * 89) * s, af = hoogte * (ligt ? .0 : -.03); cam.position.set(PLEK.x + c.x + dx, PLEK.y + c.y + af + 4.6 + dy, PLEK.z + D); t1.set(PLEK.x + c.x + dx, PLEK.y + c.y + af + (ligt ? .8 : 0) + dy, PLEK.z); cam.lookAt(t1); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); naambord(); return Math.atan(hoogte / 2 / Math.hypot(D, 4.6)) * 360 / Math.PI;
    },
    staat: () => ({ fase, nr: g.nr, ronde, nu, x: r2(mijn().x), y: r2(mijn().y), t: r2(g.w.t), ster: som(g.w.ster), licht: som(g.w.licht), jacht: r2(g.w.jacht), figs: g.w.fig.map((f) => [r2(f.x), r2(f.y), f.staat, f.weg ? 1 : 0, f.ver ? 1 : 0, r2(f.eind)]) }), g: () => g, begin, beeldG: B.G,
    opruimen() { dood = true; B.opruimen(); houder.visible = true; houder.scale.setScalar(1); tol.rotation.set(0, 0, 0); pops.forEach((p, i) => { if (i === ik) return; scene.remove(p.h); p.f.opruimen(); }); }
  };
}

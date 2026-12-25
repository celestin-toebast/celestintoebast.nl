// Vonk en Vloed: samen een zwevende toren beklimmen, de een met vuur en de ander met water. Met twee telefoons, of alleen en dan wissel je van figuur.
// plein-vonk-regels.js = levels en regels zonder beeld, plein-vonk-beeld.js = de toren. Hier: menu, bediening, camera, geluid en de lijn met de ander.
// Over de lijn gaat steeds de hele toestand (waar je bent en wat er aan staat). Raakt er iets zoek, dan maakt het volgende bericht het goed. Elke telefoon rekent zijn eigen figuur uit.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url));
const [{ LEVELS, DT, ZW, HOOG, LOOP, maakLevel }, { PLEK, KLEUR, Z, maakBeeld }, { PERSONAGES }, { maakKrul }, { lichteSchaduw }] = await Promise.all(['./plein-vonk-regels.js', './plein-vonk-beeld.js', './personages.js', './stip3d.js', './plein.js'].map(haal));
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, na = (k, dt) => 1 - Math.exp(-dt * k), veilig = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NAAM = ['Vonk', 'Vloed'], MAAT = .8, ic = (d, s = 26) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="currentColor" aria-hidden="true">${d}</svg>`;
const VLAM = '<path d="M12.6 2c.6 3.4-1 4.9-2.7 6.9C8.3 10.8 6 12.7 6 16a6 6 0 0 0 12 .2c0-2.7-1.3-4.3-2.3-5.9-.5 1.3-1.2 2-2.2 2.5.8-3.7.7-7.7-.9-10.8z"/>', DRUP = '<path d="M12 2.5S5.5 10 5.5 15a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z"/>', STER = '<path d="m12 2.5 2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.6 6.8-.8z"/>', OPNIEUW = '<path d="M12 5V1.8L7 6l5 4.2V7a5.5 5.5 0 1 1-5.5 5.5h-2A7.5 7.5 0 1 0 12 5z"/>';
const sterren = (n, s = 16) => [0, 1, 2].map((i) => `<i class="${i < n ? 'aan' : ''}">${ic(STER, s)}</i>`).join('');
const CSS = `.vv{position:absolute;inset:0;pointer-events:none}.vv-top{position:absolute;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);height:40px;padding:0 14px;border-radius:20px;background:#12153cd9;box-shadow:inset 0 0 0 1px #ffd48a4d;display:flex;align-items:center;gap:3px}.vv i{color:#ffffff38;display:inline-grid;font-style:normal}.vv i.aan{color:#ffcf4a}
.vv-zin{position:absolute;left:14px;right:14px;top:calc(116px + env(safe-area-inset-top));margin:0 auto;width:fit-content;max-width:350px;padding:9px 16px;border-radius:16px;background:#12153ce6;text-align:center;font-weight:600;font-size:16px;line-height:1.35;text-wrap:balance;transition:opacity .5s}.vv-zin.weg{opacity:0}.vv-zin b{display:block;color:#ffd97a}
.plein .vv button.vv-blaas{position:absolute;right:calc(var(--r) + 12px);bottom:calc(var(--o) + 128px);width:80px;height:80px;border-radius:50%;padding:0;background:radial-gradient(circle at 38% 26%,#ff9a4a,#d8480f 65%,#8a2408);border:3px solid #ffd9a0;font-weight:800;font-size:14px;line-height:1.1;display:grid;place-content:center;justify-items:center;touch-action:none;color:#fff;text-shadow:0 1px 3px #0008}.plein .vv button.vv-blaas.w{background:radial-gradient(circle at 38% 26%,#6ad0ff,#1a7ad8 65%,#0b3f8a);border-color:#c8efff}.plein .vv button.vv-blaas.in{transform:scale(.92)}.vv-blaas.kan{animation:vv-kan .7s infinite alternate}@keyframes vv-kan{to{box-shadow:0 0 0 8px #ffffff40}}
.plein .vv button.vv-wissel{position:absolute;right:calc(var(--r) + 108px);bottom:calc(var(--o) + 92px);width:66px;height:66px;border-radius:50%;padding:0;background:#1b1f55e6;border:2px solid #ffd48a80;font-weight:700;font-size:13px;touch-action:none}
@media (min-aspect-ratio:1/1){.vv .vv-zin{top:calc(62px + env(safe-area-inset-top))}}
.plein .vv button.vv-weer{position:absolute;right:var(--r);top:calc(64px + env(safe-area-inset-top));width:44px;height:44px;border-radius:50%;padding:0;background:#12153cd9;box-shadow:inset 0 0 0 1px #ffd48a4d;display:grid;place-items:center}
.vv-naam{position:absolute;left:0;top:0;padding:2px 9px;border-radius:10px;font-weight:700;font-size:13px;white-space:nowrap;background:#8a2a08e0}.vv-naam.w{background:#0b4a9ae0}.vv-naam.rand{outline:2px solid #ffffffb0}
.vv-menu .vv-rol{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px}.vv-rol div,.plein .vv-menu .vv-rol button{min-height:58px;padding:6px 10px;border-radius:16px;background:#ffffff12;border:2px solid transparent;display:flex;align-items:center;gap:9px;text-align:left;font-weight:700;line-height:1.2}.vv-rol small{display:block;font-weight:500;font-size:13px;color:#bcc3ea}.vv-rol .v svg{color:#ff8a3c}.vv-rol .w svg{color:#5ac0ff}.vv-rol [aria-pressed=true]{border-color:#ffc93c!important;background:#ffc93c24!important}
.vv-lv{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.plein .vv-lv button{min-height:78px;padding:7px 4px;border-radius:16px;background:#8f9cff24;border:2px solid transparent;font-weight:700;font-size:clamp(12px,3.5vw,14px);line-height:1.15;display:grid;justify-items:center;align-content:center;gap:4px}.plein .vv-lv button:disabled{opacity:.38}.plein .vv-lv button.nu{border-color:#ffc93c}.vv-lv b{font-size:19px}.vv-lv span{display:flex}.vv-eind{text-align:center}.vv-eind .rij{display:flex;justify-content:center;gap:8px;margin:12px 0 16px}
.vv .pl-vak{max-height:calc(100% - 84px - env(safe-area-inset-top));overflow-y:auto;touch-action:pan-y}
@media (min-aspect-ratio:1/1){.plein .vv button.vv-blaas{bottom:calc(var(--o) + 26px);right:calc(var(--r) + 108px)}.plein .vv button.vv-wissel{right:calc(var(--r) + 20px);bottom:calc(var(--o) + 126px)}.vv-lv{grid-template-columns:repeat(6,1fr)}.vv .pl-vak{width:min(620px,calc(100% - 28px));max-height:calc(100% - 72px)}.vv-menu .vv-rol{margin-bottom:8px}}
@media (prefers-reduced-motion:reduce){.vv-blaas.kan{animation:none;box-shadow:0 0 0 6px #ffffff40}}`;

export async function vonkEnVloed(ctx) {
  const { THREE, S, scene, cam, wereld, geluid, houder, tol, fig, spaar } = ctx, rustig = matchMedia('(prefers-reduced-motion: reduce)').matches, lijn = ctx.samen || null, host = !lijn || lijn.ik === 0, dieren = !!ctx.dieren;
  const el = ctx.eigen(); el.innerHTML = `<style>${CSS}</style><div class="vv"><div class="vv-spel" hidden><div class="vv-top"></div><div class="vv-zin weg" role="status"></div><span class="vv-naam"></span><span class="vv-naam w"></span><button type="button" class="vv-weer" aria-label="Level opnieuw">${ic(OPNIEUW, 22)}</button><button type="button" class="vv-wissel">Wissel</button><button type="button" class="vv-blaas"></button></div><div class="vv-kast"></div></div>`;
  const $ = (s) => el.querySelector(s), veld = $('.vv-spel'), kast = $('.vv-kast'), blaasB = $('.vv-blaas'), wisselB = $('.vv-wissel'), borden = [...el.querySelectorAll('.vv-naam')], om = new THREE.Vector3(), t1 = new THREE.Vector3();
  const beeld = maakBeeld({ THREE, S, scene, rustig }), stand = () => ({ open: 0, ster: [], ...(spaar.vonk || {}) });

  /* ---------- de twee figuren. Speel je zelf al als een van de twee, dan doet je eigen figuur mee ---------- */
  const WIE = dieren ? ['vos', 'ruig'] : ['draak', 'jade'], HUID = dieren ? [null, null] : ['stip', 'zee'], pop = [];
  for (let i = 0; i < 2; i++) { const eigen = spaar.wie === WIE[i]; let h = houder, f = fig, krul = null; if (!eigen) { f = lichteSchaduw(await PERSONAGES[WIE[i]].laad(THREE)); h = new THREE.Group(); h.add(f.pak); if (f.krul) { krul = maakKrul(); krul.position.set(0, f.krul.y, f.krul.z); krul.scale.setScalar(f.krul.s); krul.userData.rx = f.krul.rx || 0; f.pak.getObjectByName('hoofd').add(krul); } scene.add(h); } if (HUID[i] && f.pas) f.pas({ huid: HUID[i] }, true); h.scale.setScalar(MAAT); pop.push({ h, f, krul, eigen, yaw: i ? -1.2 : 1.2, plet: 0, doe: 'wacht' }); }
  if (!pop.some((p) => p.eigen)) houder.visible = false;

  /* ---------- toestand ---------- */
  let g = null, fase = 'menu', rol = 0, mijn = 0, rust = 0, ronde = 0, dood = false, buiten = false, sleutels = 0, zinT = 0, eindT = 0, over = false, cx = 6, cy = 8, zicht = 20, eerst = true, sfeer = 0, sfeerN = 0, schok = 0, feestT = 0; const naam = (i) => lijn ? veilig(String(lijn.namen[i === rol ? 0 : 1] || NAAM[i]).slice(0, 12)) : NAAM[i];   // rol = welk figuur speler 0 is

  function meld(s, q) {
    if (s === 'sprong') { geluid.sprong(); pop[q.i].plet = -1; } else if (s === 'land') { geluid.land(); pop[q.i].plet = 1; beeld.deel(2, q.x, q.y + .1, 0, .6, { n: 4, spreid: 1.2, maat: .05 }); }
    else if (s === 'au') { geluid.au(); schok = q.i === mijn ? .6 : 0; beeld.deel(2, q.x, q.y + .7, 0, 1.6, { n: 14, spreid: 1.8, maat: .13, duur: .7 }); } else if (s === 'terug') { geluid.klap2(); beeld.deel(q.i, q.x, q.y + .7, 0, 1, { n: 14, spreid: 2, maat: .08 }); }
    else if (s === 'ster') { geluid.sleutel(g.sterren.filter((x) => x.aan).length * 4); beeld.deel(0, q.x, q.y + .5, 0, 1, { n: 10, spreid: 2.4, maat: .07 }); top(); } else if (s === 'plaat') { if (q.aan) geluid.tik(); } else if (s === 'poort') { geluid.dreun(); schok = .25; }
    else if (s === 'boks') { geluid.boing(); pop[q.i].plet = -1.6; pop[1 - q.i].plet = 2; schok = Math.max(schok, .2); beeld.deel(4, q.x, q.y + .1, 0, 1, { n: 10, spreid: 2.6, zw: 5, maat: .07 }); if (q.i === mijn) ctx.roep('Hop!', 600); }
    else if (s === 'kraak') { if (dichtbij(q)) geluid.tik(); beeld.deel(3, q.x, q.y + .1, 0, -.4, { n: 4, spreid: .7, zw: 8, maat: .06 }); } else if (s === 'brak') { if (dichtbij(q)) geluid.plof(false); beeld.deel(3, q.x, q.y + .5, 0, .6, { n: 9, spreid: 1.9, zw: 12, maat: .13, duur: .6 }); }
    else if (s === 'schot') { q.knal = true; geluid.plof(true); schok = Math.max(schok, .45); beeld.deel(2, q.x, q.y + 1.3, 0, 3, { n: 16, spreid: 2, maat: .2, duur: .8 }); beeld.deel(4, q.x, q.y + 1.4, 0, 6, { n: 12, spreid: 2.6, zw: 9, maat: .07, duur: .9 }); }
    else if (s === 'uit') { if (q.soort === 'lava') { geluid.klap2(); beeld.deel(0, q.x, q.y + .6, 0, 1.4, { n: 10, spreid: 1.6, maat: .09 }); } else if (q.soort === 'damp') beeld.deel(2, q.x, q.y + 6.5, 0, .5, { n: 16, spreid: 1.6, maat: .2 }); }
    else if (s === 'vol') geluid.klap2(); else if (s === 'aan') { if (q.soort === 'smelt') geluid.plof(false); else if (q.soort === 'ketel') geluid.vlam(); else if (q.soort === 'kanon') { geluid.vuur(); geluid.trom(1); } else if (q.soort === 'lava') { geluid.plof(false); beeld.deel(2, q.x, q.y + .7, 0, 1.4, { n: 16, spreid: 1.4, maat: .1, duur: .7 }); } else if (q.soort === 'damp') { geluid.boing(1); beeld.deel(2, q.x, q.y + .8, 0, 1.6, { n: 18, spreid: 1.4, maat: .18, duur: .7 }); } else geluid.turbo(); }
  }
  const dichtbij = (q) => Math.abs(q.y - g.fig[mijn].y) < 9;
  const top = () => { $('.vv-top').innerHTML = `<b style="margin-right:7px">${g.nr + 1}</b>${sterren(g.sterren.filter((s) => s.aan).length)}`; };
  const zeg = (kop, t, duur = 6) => { const z = $('.vv-zin'); z.innerHTML = kop ? `<b>${kop}</b>${t}` : t; z.classList.remove('weg'); zinT = duur; };
  function knoppen() { blaasB.innerHTML = `${ic(mijn ? DRUP : VLAM, 34)}${mijn ? 'Water' : 'Vuur'}`; blaasB.classList.toggle('w', !!mijn); wisselB.hidden = !!lijn; }
  function begin(nr, n = ronde + 1) { ronde = n; mijn = lijn ? (lijn.ik === 0 ? rol : 1 - rol) : 0; g = maakLevel(nr, meld); if (lijn) g.fig[1 - mijn].ver = true; beeld.bouw(g); fase = 'spel'; eindT = 0; rust = 0; eerst = true; ander.n = -1; kast.innerHTML = ''; veld.hidden = false; top(); knoppen(); zeg(LEVELS[nr].naam, LEVELS[nr].zin, 7); borden.forEach((b, i) => { b.innerHTML = naam(i); }); if (lijn && host) lijn.stuur({ k: 'start', nr, rol, n }); }

  /* ---------- menu en uitslag ---------- */
  const rolKnop = (i, t) => `<button type="button" class="${i ? 'w' : 'v'}" data-rol="${i}" aria-pressed="${rol === i}">${ic(i ? DRUP : VLAM)}<span>${NAAM[i]}<small>${t}</small></span></button>`;
  function menu() {
    fase = 'menu'; veld.hidden = true; const s = stand(); if (!host) { kast.innerHTML = `<div class="pl-vak"><h2>Vonk en Vloed</h2><p style="margin-bottom:0">${veilig(lijn.namen[0])} kiest een level.</p></div>`; return; }
    const uitleg = lijn ? `<div class="vv-rol">${rolKnop(0, rol === 0 ? 'Jij' : veilig(lijn.namen[1]))}${rolKnop(1, rol === 1 ? 'Jij' : veilig(lijn.namen[1]))}</div>` : `<div class="vv-rol"><div class="v">${ic(VLAM)}<span>Vonk<small>Kan door vuur en lava</small></span></div><div class="w">${ic(DRUP)}<span>Vloed<small>Kan door water</small></span></div></div>`;
    kast.innerHTML = `<div class="pl-vak vv-menu"><h2>Vonk en Vloed</h2><p>${lijn ? 'Klim samen naar de grote lantaarn. Kies wie je bent en dan een level.' : 'Breng ze allebei naar de grote lantaarn. Met Wissel kies je wie je bestuurt.'}</p>${uitleg}<div class="vv-lv">${LEVELS.map((l, i) => `<button type="button" data-lv="${i}" class="${i === Math.min(s.open, LEVELS.length - 1) ? 'nu' : ''}" ${i > s.open ? 'disabled' : ''}><b>${i + 1}</b>${l.naam}<span>${sterren(s.ster[i] || 0, 13)}</span></button>`).join('')}</div></div>`; const nu = $('.vv-lv .nu'), vak = nu && nu.closest('.pl-vak'); if (nu) vak.scrollTop = Math.max(0, nu.offsetTop - vak.clientHeight * .6);
  }
  function eind() {
    if (fase !== 'spel') return; g.eind(); fase = 'eind'; eindT = 2; geluid.record(); const n = g.sterren.filter((s) => s.aan).length, s = stand(), ster = [...s.ster]; for (let i = 0; i <= g.nr; i++) ster[i] = ster[i] || 0; const beter = n - ster[g.nr], nieuw = g.nr >= s.open; ster[g.nr] = Math.max(ster[g.nr], n); sleutels += (nieuw ? 12 : 5) + Math.max(0, beter) * 4; ctx.bewaar({ vonk: { ...s, ster, open: Math.max(s.open, g.nr + 1) } });
    ctx.roep('De lantaarn brandt!', 1700); feestT = 0;
  }
  function uitslag() { fase = 'uitslag'; veld.hidden = true; const n = g.sterren.filter((s) => s.aan).length, laatste = g.nr === LEVELS.length - 1;
    kast.innerHTML = `<div class="pl-vak vv-eind"><h2>${laatste ? 'De hele toren brandt!' : 'Gehaald!'}</h2><div class="rij">${sterren(n, 44)}</div><p>${n === 3 ? 'Alle sterren gevonden.' : `Er ${3 - n === 1 ? 'is' : 'zijn'} nog ${3 - n} ${3 - n === 1 ? 'ster' : 'sterren'} te vinden.`}${host ? '' : ` ${veilig(lijn.namen[0])} kiest het volgende level.`}</p><div class="pl-acts"><button type="button" class="pl-nee" data-stop>Stoppen</button>${host ? `<button type="button" class="pl-ja" data-door>${laatste ? 'Levels' : 'Volgend level'}</button>` : ''}</div></div>`; }
  function stop(kop, tekst) { if (over) return; over = true; fase = 'over'; veld.hidden = true; kast.innerHTML = ''; ctx.klaar({ kop, tekst, sleutels, gewonnen: true, wacht: 100 }); }
  kast.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; geluid.wek(); geluid.stap(); if (d.rol !== undefined) { rol = +d.rol; menu(); } else if (d.lv !== undefined) { geluid.poort(); begin(+d.lv); } else if (d.stop !== undefined) { if (lijn) lijn.stuur({ k: 'stop' }); stop('Goed gedaan!', 'Jullie sterren zijn bewaard.'); } else if (d.door !== undefined) { if (g.nr === LEVELS.length - 1) menu(); else begin(g.nr + 1); } });

  /* ---------- knoppen ---------- */
  let wilBlaas = false; const wissel = () => { if (!lijn && fase === 'spel') { mijn = 1 - mijn; knoppen(); geluid.stap(); beeld.deel(mijn, g.fig[mijn].x, g.fig[mijn].y + 1, 0, 1.4, { n: 8, spreid: 1.4 }); } };
  blaasB.addEventListener('pointerdown', (e) => { e.preventDefault(); geluid.wek(); wilBlaas = true; blaasB.classList.add('in'); }); wisselB.addEventListener('pointerdown', (e) => { e.preventDefault(); geluid.wek(); wissel(); });
  for (const [b, f] of [[blaasB, () => { wilBlaas = true; }], [wisselB, wissel]]) b.addEventListener('click', (e) => { if (e.detail === 0) f(); });   // toetsenbord of voorleeshulp
  $('.vv-weer').addEventListener('click', () => { if (fase !== 'spel') return; if (host) begin(g.nr); else { lijn.stuur({ k: 'weer', n: ronde }); zeg('', 'Het level begint zo opnieuw.', 2); } });
  const los = () => blaasB.classList.remove('in'), kd = (e) => { if (e.repeat || fase !== 'spel' || e.target.closest && e.target.closest('input')) return; const k = e.key.toLowerCase(); if (k === 'e' || k === 'shift') wilBlaas = true; else if (k === 'q') wissel(); }; addEventListener('pointerup', los); addEventListener('pointercancel', los); addEventListener('keydown', kd);

  /* ---------- de lijn met de ander ---------- */
  const ander = { n: -1, s: null, t: 9 }; let zendT = 0, zendN = 0, startT = 0, eindZeg = 0; const r2 = (q) => Math.round(q * 100) / 100, getal = (q, m) => Number.isFinite(q) ? klem(q, -m, m) : 0;
  const toestand = () => { const f = g.fig[mijn]; return { k: 'p', n: ronde, i: ++zendN, f: [r2(f.x), r2(f.y), r2(f.vx), r2(f.vy), f.kijk, +f.grond, f.lift, f.dood > 0 ? 1 : 0, f.blaas > .3 ? 1 : 0, +f.stoom, +f.nat], d: g.dingen.map((d) => g.duur[d.soort] ? (d.aan ? r2(d.t) : 0) : d.soort === 'plaat' || d.soort === 'brokkel' ? 0 : +d.aan + (d.vol ? 2 : 0)) }; };
  function zend(dt) { if ((zendT -= dt) > 0) return; const s = toestand(); if (lijn.snel && lijn.snel(s) !== false) { zendT = 1 / 30; return; } zendT = 1 / 8; lijn.stuur(s); }
  function binnen(b) {
    if (dood || over || !b || typeof b !== 'object') return;
    if (b.k === 'start' && !host) { if (b.n === ronde || !LEVELS[b.nr]) return; rol = b.rol ? 1 : 0; geluid.poort(); begin(b.nr, b.n); }
    else if (b.k === 'weer' && host && fase === 'spel' && b.n === ronde) begin(g.nr);
    else if (b.k === 'eind' && !host && b.n === ronde) { (b.s || []).forEach((id) => { const d = g.dingen[id]; if (d && d.soort === 'ster') g.raak(d, 0); }); eind(); }
    else if (b.k === 'stop') stop('Goed gedaan!', 'De ander is gestopt. Jullie sterren zijn bewaard.');
    else if (b.k === 'p' && g && b.n === ronde && Array.isArray(b.f) && Array.isArray(b.d) && (b.i > ander.n)) {
      if (fase !== 'spel') { if (host && performance.now() - eindZeg > 900) { eindZeg = performance.now(); zegEind(); } return; }
      ander.n = b.i; ander.t = 0; const v = b.f, f = g.fig[1 - mijn], nieuw = !ander.s || ander.s.ronde !== ronde, s = ander.s = { ronde, x: getal(v[0], 40), y: getal(v[1], 60), vx: getal(v[2], 9), vy: getal(v[3], 20), kijk: v[4] < 0 ? -1 : 1, grond: !!v[5], lift: g.liften[v[6]] ? v[6] : -1, dood: !!v[7], stoom: !!v[9], nat: !!v[10] };
      f.kijk = s.kijk; f.vx = s.vx; f.vy = s.vy; f.grond = s.grond; f.lift = s.lift; f.stoom = s.stoom; f.nat = s.nat; if (s.dood && !f.dood) { f.dood = .9; meld('au', f); } else if (!s.dood && f.dood) { f.dood = 0; f.x = s.x; f.y = s.y; meld('terug', f); } if (nieuw || Math.hypot(s.x - f.x, s.y - f.y) > 4) { f.x = s.x; f.y = s.y; }
      if (v[8] && f.blaas <= 0) { f.blaas = .5; const d = g.doel(f); f.mik = d ? mikVan(d, f) : null; straal(f); }
      g.dingen.forEach((d, i) => { const q = b.d[i]; if (!q) return; if (g.duur[d.soort]) { if (q > d.t + .6) { g.raak(d, 1 - mijn); d.t = Math.min(q, g.duur[d.soort]); } } else if (d.soort === 'ketel') { if (q & 2 && !d.vol) g.raak(d, 1); if (q & 1 && !d.aan) g.raak(d, 0); } else if (d.soort !== 'plaat' && d.soort !== 'brokkel' && q & 1 && !d.aan) g.raak(d, 1 - mijn); });
    }
  }
  const zegEind = () => lijn.stuur({ k: 'eind', n: ronde, s: g.sterren.filter((s) => s.aan).map((s) => s.id) });
  // de ander loopt hier door op zijn laatste snelheid en schuift zacht naar de plek die hij doorgaf
  function anderStap(dt) { const s = ander.s, f = g.fig[1 - mijn]; ander.t += dt; f.blaas = Math.max(0, f.blaas - dt); if (!s || s.ronde !== ronde || f.dood) return; if (ander.t < .22) { const nx = s.x + s.vx * dt; if (g.vrij(f, s.y + .06, nx)) s.x = nx; if (!s.grond) { s.vy -= s.stoom ? 0 : (s.nat ? 6 : ZW) * dt; const ny = s.y + s.vy * dt; if (g.vrij(f, ny, s.x)) s.y = ny; else s.vy = 0; } } if (s.lift >= 0) s.y = g.liften[s.lift].y; f.x += (s.x - f.x) * na(16, dt); f.y += (s.y - f.y) * na(s.lift >= 0 ? 40 : 18, dt); if (Math.abs(f.y - s.y) < .02) f.y = s.y; if (ander.t > .4) f.vx = 0; }
  if (lijn) { lijn.op(binnen); if (lijn.weg) lijn.weg(() => { if (!dood) stop('De ander is weg', 'Jullie sterren zijn bewaard.'); }); }

  /* ---------- blazen ---------- */
  const mikVan = (d, f) => { const [x, y] = g.midden(d, f); return [x, y + (d.soort === 'smelt' || d.b ? 0 : .15)]; };
  function straal(f) { const x = f.x + f.kijk * .35, y = f.y + 1.02, m = f.mik || [f.x + f.kijk * 2.6, y], d = Math.hypot(m[0] - x, m[1] - y) || 1, v = 7.5; for (let i = 0; i < 16; i++) { const k = i / 16; beeld.deel(f.i, x + (m[0] - x) * k * .5, y + (m[1] - y) * k * .5, (m[0] - x) / d * v, (m[1] - y) / d * v + (f.i ? .8 : 0), { spreid: .9, zw: f.i ? 5 : -2, maat: .1, duur: d / v * 1.1 }); } if (f.i) { geluid.klap2(); } else geluid.vuur(); }

  /* ---------- per beeld ---------- */
  function figuren(dt) { for (const [i, p] of pop.entries()) { const f = g.fig[i], wil = f.kijk * 1.22; if (f.schot) { if (f.grond && f.vy <= 0 && (f.schotT = (f.schotT || 0) + dt) > .2) f.schot = f.schotT = 0; else if (!f.grond) { f.schotT = 0; beeld.deel(2, f.x, f.y, 0, -.6, { spreid: .4, maat: .13, duur: .6 }); } } p.yaw += (wil - p.yaw) * na(14, dt); p.plet += (0 - p.plet) * na(9, dt); p.h.visible = !(f.dood > 0); p.h.position.set(PLEK.x + f.x, PLEK.y + f.y, PLEK.z + Z + (i ? .12 : -.12)); p.h.rotation.y = fase === 'eind' ? p.yaw * .25 : p.yaw; const q = p.plet * .12; p.h.scale.set(MAAT * (1 + q), MAAT * (1 - q), MAAT * (1 + q));
    const v = Math.abs(f.vx), doe = fase === 'eind' || fase === 'uitslag' ? 'juich' : f.blaas > .12 ? 'duw' : (f.stoom || f.nat || f.schot) && !f.grond ? 'vlieg' : !f.grond ? 'sprong' : v > 2.6 ? 'ren' : v > .4 ? 'lopen' : 'wacht'; p.f.stap(dt, doe, v / MAAT, f.blaas > .1); if (p.krul) p.krul.userData.stap(dt);
    const z = beeld.zweem[i]; z.position.set(f.x, f.y + .7, Z - .5); z.visible = p.h.visible; if (p.h.visible && Math.random() < dt * (i ? 6 : 11)) beeld.deel(i, f.x + (Math.random() - .5) * .5, f.y + .3 + Math.random() * .9, 0, i ? .3 : 1.1, { spreid: .3, zw: i ? 3 : -1, maat: .045, duur: .5 }); } }
  function speel(dt, inv) {
    const f = g.fig[mijn], mag = fase === 'spel'; rust = Math.min(rust + dt, .1); let eersteStap = true; if (wilBlaas && mag) { g.blaas(f); if (f.blaas > .45) straal(f); } wilBlaas = false;
    if (inv.tik && mag) tikOver = true; while (rust >= DT) { rust -= DT; const l = [{}, {}]; if (mag) l[mijn] = { x: inv.x, tik: tikOver }; tikOver = false; g.stap(l); eersteStap = false; } if (lijn && mag) anderStap(dt);
    if (mag && host && g.samen > .5) { eind(); if (lijn) zegEind(); }
    if (lijn && mag) { zend(dt); if (host && (!ander.s || ander.s.ronde !== ronde) && (startT += dt) > 1.5) { startT = 0; lijn.stuur({ k: 'start', nr: g.nr, rol, n: ronde }); } }
    const d = mag && !f.dood ? g.doel(f) : null; beeld.wijs(mijn, d ? mikVan(d, f) : null, dt); beeld.wijs(1 - mijn, null, dt); if (blaasB.classList.contains('kan') === !d) blaasB.classList.toggle('kan', !!d);
    if (zinT > 0 && (zinT -= dt) <= 0) $('.vv-zin').classList.add('weg'); if (fase === 'eind') { if ((feestT -= dt) <= 0) { feestT = .28; const x = g.lantaarn.x + (Math.random() - .5) * 3; beeld.deel(4, x, g.lantaarn.y + .4, 0, 6.5, { n: rustig ? 6 : 16, spreid: 3, zw: 9, maat: .085, duur: 1.3 }); } if ((eindT -= dt) <= 0) uitslag(); }
  }
  let tikOver = false;
  function naambord() { const b = el.clientWidth || 1, h = el.clientHeight || 1, dicht = Math.abs(g.fig[0].x - g.fig[1].x) < 1.7 && Math.abs(g.fig[0].y - g.fig[1].y) < 1; borden.forEach((e, i) => { const f = g.fig[i], aan = fase === 'spel' && !f.dood && (!!lijn || i !== mijn || zinT > 0); if (e.hidden === aan) e.hidden = !aan; if (!aan) return; t1.set(PLEK.x + f.x, PLEK.y + f.y + 1.62, PLEK.z + Z).project(cam); const x = (t1.x + 1) / 2 * b, y = (1 - t1.y) / 2 * h, nx = klem(x, 36, b - 36), ny = klem(y - (i !== mijn && dicht ? 24 : 0), 150, h - 40), rand = Math.abs(ny - y) > 30 || Math.abs(nx - x) > 8; e.classList.toggle('rand', rand); e.style.transform = `translate(${nx.toFixed(1)}px,${ny.toFixed(1)}px) translate(-50%,-100%)`; }); }

  begin0(); function begin0() { const nr = Math.min(stand().open, LEVELS.length - 1); g = maakLevel(nr, () => {}); beeld.bouw(g); menu(); }
  return {
    get stick() { return fase === 'spel'; }, get knop() { return fase === 'spel' ? 'Spring' : ''; }, eigenStand: true, vloer: -99,
    stap(dt, inv) {
      schok = Math.max(0, schok - dt * 2.4); if (dt > 0) { const st = el.parentElement && el.parentElement.querySelector('.pl-stick'); if (st && st.hidden === (fase === 'spel')) st.hidden = fase !== 'spel'; }
      speel(dt, inv); figuren(dt); beeld.stap(dt); if ((sfeer -= dt) <= 0) { sfeer = .56; if ((sfeerN * 5) % 7 < 4) geluid.sfeer(sfeerN); sfeerN++; } return om.set(PLEK.x + cx, PLEK.y + cy, PLEK.z);
    },
    camera(dt) {
      // allebei in beeld: opzij in het midden van de twee, omhoog en omlaag net genoeg meeschuiven, en liggend zo nodig wat verder weg
      const b = el.clientWidth || 1, h = el.clientHeight || 1, ligt = b > h, fov = 42, tan = Math.tan(fov * Math.PI / 360), f = g.fig[mijn], o = g.fig[1 - mijn], wijd = Math.abs(f.y - o.y), basis = ligt ? 12.5 : Math.min(22, 9.3 * h / b), k = dt && !eerst ? 1 : 0; eerst = false;
      zicht += (klem(Math.max((wijd + 3.4) / .72, (Math.min(9, Math.abs(f.x - o.x)) + 2.6) * h / b), basis, ligt ? 19 : basis * 1.24) - zicht) * (k ? na(2.2, dt) : 1); const hoog = zicht, breed = hoog * b / h, d = hoog / 2 / tan, onder = ligt ? 1 : hoog * .25, op = hoog * (ligt ? .34 : .3), neer = hoog * (ligt ? .4 : .24);
      const past = wijd < op + neer - 1.5, ruimte = Math.max(0, (g.B + .6 - breed) / 2), wx = g.B / 2 + klem((past ? (f.x + o.x) / 2 : f.x * .8 + g.B * .1) - g.B / 2, -ruimte, ruimte), lo = hoog / 2 - onder, hi = g.H + 1.6 - hoog / 2 + (ligt ? 1 : 2.2), eigen = f.y + .7 + hoog * .06, bij = klem(eigen, o.y + 1.5 - op, Math.max(o.y + 1.5 - op, o.y + neer)), wy = klem(klem(bij, f.y + 1.5 - op, f.y + neer), lo, Math.max(lo, hi)); cx += (wx - cx) * (k ? na(4, dt) : 1); cy += (wy - cy) * (k ? na(4.5, dt) : 1);
      const s = rustig ? 0 : schok * schok * .35, t = beeld.tijd.value; cam.position.set(PLEK.x + cx + Math.sin(t * 71) * s, PLEK.y + cy + 1.1 + Math.sin(t * 89) * s, PLEK.z + d); t1.set(PLEK.x + cx, PLEK.y + cy, PLEK.z); cam.lookAt(t1); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); naambord(); return fov;
    },
    staat: () => ({ fase, nr: g.nr, mijn, ronde, ander: ander.t, fig: g.fig.map((f) => [r2(f.x), r2(f.y), f.oeps]), aan: g.dingen.map((d) => +d.aan), ster: g.sterren.filter((s) => s.aan).length }), g: () => g, begin, blaas: () => { wilBlaas = true; }, wissel,
    opruimen() { dood = true; removeEventListener('pointerup', los); removeEventListener('pointercancel', los); removeEventListener('keydown', kd); beeld.opruimen(); for (const p of pop) { if (p.eigen) { p.h.scale.setScalar(1); p.h.visible = true; } else { scene.remove(p.h); if (p.krul) p.krul.userData.weg(); p.f.opruimen(); } } houder.visible = true; houder.scale.setScalar(1); }
  };
}

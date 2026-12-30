// Sterrensprong: spring over zwevende eilandjes naar de grote ster. Vijftien levels in drie werelden, alleen of samen op twee telefoons (ctx.samen).
// plein-spring-regels.js = levels en regels zonder beeld, plein-spring-beeld.js = de wereld. Hier: menu, camera, geluid, sterren en de lijn met de ander.
// Samen rekent elke telefoon zijn eigen speler uit. Over de lijn gaat steeds de hele stand (plek, munten, schakelaar, tussenpunt), dus een zoekgeraakt bericht geeft niets. De klok van telefoon 0 telt: de ander loopt daar een stapje sneller of langzamer naartoe.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [{ LEVELS, WERELDEN, DT, M, maakSprong }, { maakBeeld, PLEK, KLEUR }] = await Promise.all(['./plein-spring-regels.js', './plein-spring-beeld.js'].map(haal));
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), na = (k, dt) => 1 - Math.exp(-dt * k), draaiNaar = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, veilig = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), klok = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const MAAT = .8, FEEST = [0xff4f6a, 0xffc23a, 0x3fb8ff, 0x6ddb5a, 0xc77bff], ic = (d, s = 26) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="currentColor" aria-hidden="true">${d}</svg>`;
const STER = '<path d="m12 2.5 2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.6 6.8-.8z"/>', HART = '<path d="M12 20.5S3.5 15.4 3.5 9.3A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.5c0 6.1-8.5 11.2-8.5 11.2z"/>', MUNT = '<path d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zm0 4 1.7 3.8 3.8 1.7-3.8 1.7L12 17.5l-1.7-3.8L6.5 12l3.8-1.7z" fill-rule="evenodd"/>', STOF = '<path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z"/>', OPNIEUW = '<path d="M12 5V1.8L7 6l5 4.2V7a5.5 5.5 0 1 1-5.5 5.5h-2A7.5 7.5 0 1 0 12 5z"/>';
const rijtje = (n, van, d, s) => Array.from({ length: van }, (_, i) => `<i class="${i < n ? 'aan' : ''}">${ic(d, s)}</i>`).join('');
const DOEL = ['Naar de ster', 'Alle munten', 'Op tijd'];
const CSS = `.sj{position:absolute;inset:0;pointer-events:none}.sj i{display:inline-grid;font-style:normal;color:#ffffff3d}.sj-top{position:absolute;left:var(--r);top:calc(64px + env(safe-area-inset-top));min-height:40px;padding:6px 14px;border-radius:20px;background:#12153cd9;box-shadow:inset 0 0 0 1px #ffd48a4d;display:grid;gap:3px;font-weight:800;font-size:16px;white-space:nowrap;font-variant-numeric:tabular-nums}.sj-top div{display:flex;align-items:center;gap:3px}.sj .hart i.aan{color:#ff5a72}.sj .munt i.aan{color:#ffcf4a}.sj-top .stof{color:#ffe07a;gap:2px;margin-left:8px}.sj-top time{color:#dfe4ff;margin-left:8px;font-weight:700}.sj-top time.laat{color:#ffffff70}
.sj-zin{position:absolute;left:14px;right:14px;top:calc(140px + env(safe-area-inset-top));margin:0 auto;width:fit-content;max-width:350px;padding:9px 16px;border-radius:16px;background:#12153ce6;text-align:center;font-weight:600;font-size:16px;line-height:1.35;text-wrap:balance;transition:opacity .5s}.sj-zin.weg{opacity:0}.sj-zin b{display:block;color:#ffd97a}
.plein .sj button.sj-weer{position:absolute;right:var(--r);top:calc(64px + env(safe-area-inset-top));width:44px;height:44px;border-radius:50%;padding:0;background:#12153cd9;box-shadow:inset 0 0 0 1px #ffd48a4d;display:grid;place-items:center}
.sj-naam{position:absolute;left:0;top:0;padding:2px 9px;border-radius:10px;font-weight:700;font-size:13px;white-space:nowrap;background:#1a2a7ae0}.sj-naam.rand{outline:2px solid #ffffffb0}.sj-wissel{position:absolute;left:50%;bottom:calc(var(--o) + 8px);transform:translateX(-50%);width:54px;height:54px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:22px;border:4px solid #fff}
.sj h3{margin:12px 0 7px;font-size:15px;text-align:left;color:#ffd97a}.sj-lv{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}.plein .sj-lv button{min-height:62px;padding:5px 2px;border-radius:15px;border:2px solid transparent;font-weight:800;font-size:19px;line-height:1.1;display:grid;justify-items:center;align-content:center;gap:4px;background:linear-gradient(#3a9cff66,#2f74d866)}.plein .sj-lv.nacht button{background:linear-gradient(#8a5aff66,#c8407a55)}.plein .sj-lv.ijs button{background:linear-gradient(#5ae0d066,#2a8ad055)}.plein .sj-lv button:disabled{opacity:.36}.plein .sj-lv button.nu{border-color:#ffc93c}.sj-lv span{display:flex}.sj .ster i.aan{color:#ffcf4a}
.sj-eind{text-align:center}.sj-doel{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0 14px}.sj-doel div{display:grid;justify-items:center;gap:4px;font-size:14px;font-weight:700;line-height:1.2}.sj-doel small{color:#bcc3ea;font-size:13px;font-weight:600}.sj-doel .aan i{color:#ffcf4a;animation:sj-pop .5s cubic-bezier(.2,1.8,.4,1) backwards}.sj-doel div:nth-child(2) i{animation-delay:.18s!important}.sj-doel div:nth-child(3) i{animation-delay:.36s!important}@keyframes sj-pop{from{transform:scale(0) rotate(-60deg)}}
.sj .pl-vak{max-height:calc(100% - 84px - env(safe-area-inset-top));overflow-y:auto;touch-action:pan-y}
@media (min-aspect-ratio:1/1){.sj-top{display:flex;gap:12px;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%)}.sj .sj-zin{top:auto;bottom:calc(var(--o) + 4px)}.sj .pl-vak{width:min(600px,calc(100% - 28px));max-height:calc(100% - 28px)}.sj h3{margin:8px 0 5px}.plein .sj-lv button{min-height:50px;font-size:17px;gap:1px}.sj-doel{margin:4px 0 8px}}
@media (prefers-reduced-motion:reduce){.sj-doel .aan i{animation:none}}`;

export async function sterrensprong(ctx) {
  const { THREE, S, scene, cam, wereld, geluid, houder, tol, fig, spaar } = ctx, rustig = matchMedia('(prefers-reduced-motion: reduce)').matches, lijn = ctx.samen || null, host = !lijn || lijn.ik === 0;
  const el = ctx.eigen(); el.innerHTML = `<style>${CSS}</style><div class="sj"><div class="sj-spel" hidden><div class="sj-top"></div><div class="sj-zin weg" role="status"></div><span class="sj-naam" hidden></span><div class="sj-wissel" hidden></div><button type="button" class="sj-weer" aria-label="Level opnieuw">${ic(OPNIEUW, 22)}</button></div><div class="sj-kast"></div></div>`;
  const $ = (s) => el.querySelector(s), veld = $('.sj-spel'), kast = $('.sj-kast'), bord = $('.sj-naam'), topE = $('.sj-top'), wisselE = $('.sj-wissel'), B = maakBeeld({ THREE, S, scene, wereld, rustig }), om = new THREE.Vector3(), t1 = new THREE.Vector3();
  const stand = () => { const s = spaar.spring || {}; return { open: s.open || 0, ster: Array.isArray(s.ster) ? s.ster : [], doel: Array.isArray(s.doel) ? s.doel : [], tijd: Array.isArray(s.tijd) ? s.tijd : [] }; };

  /* ---------- de figuren ---------- */
  const maakPop = (h, t, f) => { h.scale.setScalar(MAAT); return { h, t, f, plet: 0, salto: 0, yaw: Math.PI, doe: 'wacht' }; }, ikP = maakPop(houder, tol, fig); let maatP = null, dood = false;
  if (lijn) { const f = await ((lijn.figuur && lijn.figuur()) || ctx.tweede()) || await ctx.tweede(), h = new THREE.Group(), t = new THREE.Group(); t.position.y = .95; f.pak.position.y = -.95; f.pak.rotation.y = 0; t.add(f.pak); h.add(t); h.visible = false; scene.add(h); maatP = maakPop(h, t, f); bord.textContent = String(lijn.namen[1] || 'Ander').slice(0, 12); }

  /* ---------- toestand ---------- */
  let g = null, fase = 'menu', rust = 0, ronde = 0, over = false, sleutels = 0, zinT = 0, eindT = 0, feestT = 0, wachtT = 0, schok = 0, noot = 0, nootT = 0, stofToon = 0, stofT = 0, topS = '', tikOver = false, uit = null, sfeer = 0, sfeerN = 0; const weer = [], c = { x: 0, y: 0, z: 0, hoog: 0, ver: 0, eerst: true };
  const vonk = (n, x, y, z, o) => wereld.vonk(rustig ? Math.ceil(n / 2) : n, PLEK.x + x, PLEK.y + y, PLEK.z + z, o), dichtbij = (z) => Math.abs(z - g.p.z) < 16;
  const HAP = {
    sprong: () => { geluid.sprong(); ikP.plet = -.8; }, stuit: () => { geluid.boing(0); ikP.plet = -1; if (g.p.vast) ikP.salto = 1; },
    boing: (d) => { geluid.boing(1); ikP.plet = -1.6; ikP.salto = 1; vonk(12, d.x, d.y + .1, d.z, { kleur: 0xff9ac8, spreid: 3, op: 3, maat: .09 }); },
    fladder: () => { geluid.klap2(); vonk(6, g.p.x, g.p.y + .2, g.p.z, { kleur: 0xffffff, spreid: 1.6, op: -.5, zw: 1, maat: .09, duur: .4 }); }, optil: () => geluid.turbo(), hup: () => { geluid.stap(); ikP.plet = .5; },
    land: (d) => { ikP.plet = klem(-d.v / 12, .2, 1.2); if (d.v < -5) { geluid.land(); vonk(6, g.p.x, g.p.y + .05, g.p.z, { kleur: [0xe8ffd0, 0xc8c0ff, 0xffffff][g.wereld], spreid: 2, op: 1, maat: .07, duur: .35 }); } },
    stof: (d) => { geluid.sleutel([0, 2, 4, 7, 9, 12, 14, 16][stofToon = stofT > 0 ? Math.min(7, stofToon + 1) : 0]); stofT = .9; vonk(4, d.x, d.y, d.z, { kleur: 0xffe07a, spreid: 1.6, op: 1.6, maat: .06, duur: .4 }); },
    hart: () => { geluid.koop(); ctx.roep('Hartje erbij!', 900); vonk(10, g.p.x, g.p.y + 1, g.p.z, { kleur: 0xff5a72, spreid: 2, op: 3 }); },
    munt: (d) => { geluid.bel(12); geluid.bel(19, .1); vonk(16, d.x, d.y, d.z, { kleur: 0xffd23a, spreid: 3, op: 3, maat: .09, duur: .8 }); const n = g.munt(), T = g.munten.length; ctx.roep(n === T ? 'Alle munten!' : d.van ? `${veilig(lijn.namen[1])} vond een munt` : `Munt ${n} van ${T}`, 1000); },
    tp: (d) => { geluid.bel(4); geluid.bel(7, .12); const q = g.plan.P[d.i]; vonk(14, q.x, q.y + 1.8, q.z, { kleur: 0xffa04a, spreid: 3, op: 3 }); },
    stomp: (d) => { geluid.plof(false); geluid.piep(d.i, 2); schok = Math.max(schok, .18); vonk(12, d.x, d.y + .4, d.z, { kleur: 0xfff0b0, spreid: 3.4, op: 2.4, maat: .1, duur: .5 }); }, weer: (d) => { weer[d.i] = g.S.t; },
    au: () => { geluid.au(); schok = .5; ikP.plet = .8; }, bel: (d) => { if (d.waarom === 'val') geluid.weg(); else geluid.piep(3, 2); }, pop: () => { geluid.klap2(); vonk(14, g.p.x, g.p.y + .8, g.p.z, { kleur: 0xc8f0ff, spreid: 3, op: 1, zw: 2, maat: .08 }); },
    wissel: (d) => { geluid.tik(); geluid.bel(g.S.kleur ? 9 : 5); if (!d.terug) schok = Math.max(schok, .15); }, stijg: () => geluid.poort(),
    kraak: (d) => { if (dichtbij(g.S.Z[d.i])) geluid.tik(); }, breek: (d) => { if (dichtbij(d.z)) { geluid.plof(false); vonk(10, d.x, d.y, d.z, { kleur: 0xd8a060, spreid: 2.4, op: 1.6, maat: .12 }); } }, plof: (d) => { if (dichtbij(d.z)) { geluid.klap2(); vonk(16, d.x, d.y, d.z, { kleur: 0xffffff, spreid: 3, op: .6, zw: 0, maat: .2, duur: .6 }); } },
    ster: () => { geluid.record(); ctx.roep(lijn && !g.ander.klaar ? 'Je bent er! Wacht op de ander.' : 'Je hebt de ster!', 1700); }
  };
  const meld = (s, d) => { if (HAP[s]) HAP[s](d); };
  const zeg = (kop, t, duur = 6) => { const z = $('.sj-zin'); z.innerHTML = kop ? `<b>${kop}</b>${t}` : t; z.classList.remove('weg'); zinT = duur; };
  function top() { const l = LEVELS[g.nr], t = Math.floor(g.G.tijd), s = `${g.p.hart},${g.munt()},${g.S.stofN},${t}`; if (s === topS) return; topS = s; topE.innerHTML = `<div class="hart">${rijtje(g.p.hart, M.hart, HART, 18)}<time class="${t > l.tijd ? 'laat' : ''}">${klok(t)}</time></div><div class="munt">${rijtje(g.munt(), g.munten.length, MUNT, 18)}<div class="stof">${ic(STOF, 15)}${g.S.stofN}</div></div>`; }
  function zet(nr) { g = maakSprong(nr, meld); B.bouw(g); ander.s = null; ander.i = -1; weer.length = 0; c.eerst = true; c.hoog = 0; rust = 0; topS = ''; Object.assign(ikP, { plet: 0, salto: 0, yaw: Math.PI }); if (maatP) maatP.h.visible = false; }
  function begin(nr, n = ronde + 1) { ronde = n; zet(nr); fase = 'spel'; wachtT = 0; tikOver = false; kast.innerHTML = ''; veld.hidden = false; top(); zeg(LEVELS[nr].naam, LEVELS[nr].zin, 6.5); if (lijn && host) lijn.stuur({ k: 'start', nr, n }); }

  /* ---------- menu en uitslag ---------- */
  function menu() {
    fase = 'menu'; veld.hidden = true; const s = stand(), nu = Math.min(s.open, LEVELS.length - 1); if (!host) { kast.innerHTML = `<div class="pl-vak"><h2>Sterrensprong</h2><p style="margin-bottom:0">${veilig(lijn.namen[0])} kiest een level.</p></div>`; return; }
    kast.innerHTML = `<div class="pl-vak"><h2>Sterrensprong</h2><p style="margin-bottom:0">Spring over de eilandjes naar de grote ster.${lijn ? ' Val je? Dan breng je een zeepbel naar elkaar toe.' : ''}</p>${WERELDEN.map((w, k) => `<h3>${w.naam}</h3><div class="sj-lv ${['', 'nacht', 'ijs'][k]}">${LEVELS.map((l, i) => l.wereld !== k ? '' : `<button type="button" data-lv="${i}" aria-label="Level ${i + 1}, ${l.naam}, ${s.ster[i] || 0} van 3 sterren" class="${i === nu ? 'nu' : ''}" ${i > s.open ? 'disabled' : ''}>${i + 1}<span class="ster">${rijtje(s.ster[i] || 0, 3, STER, 13)}</span></button>`).join('')}</div>`).join('')}</div>`;
  }
  function eind() {
    if (fase !== 'spel') return; fase = 'eind'; eindT = 2.6; feestT = 0; const nr = g.nr, s = stand(), l = LEVELS[nr], doel = 1 | (g.munt() === g.munten.length ? 2 : 0) | (g.G.tijd <= l.tijd ? 4 : 0), oud = s.doel[nr] || 0, alles = oud | doel, tel = (q) => (q & 1) + (q >> 1 & 1) + (q >> 2 & 1), nieuw = nr >= s.open, vul = (a, v) => { const r = [...a]; for (let i = 0; i <= nr; i++) r[i] = r[i] || 0; r[nr] = v; return r; };
    const prijs = (nieuw ? 10 : 4) + (tel(alles) - tel(oud)) * 4 + Math.floor(g.S.stofN / 15); sleutels += prijs; uit = { doel, prijs, beste: !s.tijd[nr] || g.G.tijd < s.tijd[nr] }; ctx.bewaar({ spring: { ...(spaar.spring || {}), open: Math.max(s.open, nr + 1), doel: vul(s.doel, alles), ster: vul(s.ster, tel(alles)), tijd: vul(s.tijd, Math.round(Math.min(s.tijd[nr] || 1e4, g.G.tijd) * 10) / 10) } });
  }
  function uitslag() {
    fase = 'uitslag'; veld.hidden = true; const laatste = g.nr === LEVELS.length - 1, l = LEVELS[g.nr], T = g.munten.length, wat = [LEVELS[g.nr].naam, `${g.munt()} van ${T}`, `${klok(g.G.tijd)} (${klok(l.tijd)})`]; geluid.koop();
    kast.innerHTML = `<div class="pl-vak sj-eind"><h2>${laatste ? 'De allerhoogste ster!' : uit.doel === 7 ? 'Helemaal perfect!' : 'Gehaald!'}</h2><div class="sj-doel">${DOEL.map((d, i) => `<div class="${uit.doel >> i & 1 ? 'aan' : ''}"><i>${ic(STER, 42)}</i>${d}<small>${wat[i]}</small></div>`).join('')}</div><p>${host ? `Je krijgt ${uit.prijs} sleutels.` : `${veilig(lijn.namen[0])} kiest het volgende level.`}</p><div class="pl-acts"><button type="button" class="pl-nee" data-stop>Stoppen</button>${host ? `<button type="button" class="pl-nee" data-lijst>Levels</button>${laatste ? '' : '<button type="button" class="pl-ja" data-door>Verder</button>'}` : ''}</div></div>`;
  }
  function stop(kop, tekst) { if (over) return; over = true; fase = 'over'; veld.hidden = true; kast.innerHTML = ''; ctx.klaar({ kop, tekst, sleutels, gewonnen: true, wacht: 100 }); }
  kast.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; geluid.wek(); geluid.stap(); if (d.lv !== undefined) { geluid.poort(); begin(+d.lv); } else if (d.stop !== undefined) { if (lijn) lijn.stuur({ k: 'stop' }); stop('Goed gesprongen!', 'Je sterren zijn bewaard.'); } else if (d.lijst !== undefined) { zet(Math.min(stand().open, LEVELS.length - 1)); menu(); } else if (d.door !== undefined) { geluid.poort(); begin(g.nr + 1); } });
  $('.sj-weer').addEventListener('click', () => { if (fase !== 'spel') return; if (host) begin(g.nr); else { lijn.stuur({ k: 'weer', n: ronde }); zeg('', 'Het level begint zo opnieuw.', 2); } });

  /* ---------- de lijn met de ander ---------- */
  const ander = { s: null, i: -1, t: 9, x: 0, y: 0, z: 0 }; let zendT = 0, zendN = 0, startT = 0, eindZeg = 0; const r2 = (q) => Math.round(q * 100) / 100, getal = (q, m) => Number.isFinite(q) ? klem(q, -m, m) : 0, bits = (a) => a.reduce((n, v, i) => n | (v ? 1 << i : 0), 0);
  function zend(dt) {
    if ((zendT -= dt) > 0) return; const { p, S: T } = g, m = { k: 'p', n: ronde, i: ++zendN, t: r2(T.t), f: [p.x, p.y, p.z, p.vx + p.mx, p.vy, p.vz + p.mz, p.yaw].map(r2), op: p.op, b: p.bel ? 1 : 0, w: ikP.doe, e: p.klaar ? 1 : 0, m: bits(T.pak), d: bits(T.mD.map((v) => v >= 0)), c: [T.kN, T.kleur, r2(T.kT)], tp: T.tp };
    if (lijn.snel && lijn.snel(m) !== false) zendT = 1 / 30; else { zendT = 1 / 8; lijn.stuur(m); }
  }
  function binnen(b) {
    if (dood || over || !b || typeof b !== 'object') return;
    if (b.k === 'start' && !host) { if (b.n === ronde || !LEVELS[b.nr]) return; geluid.poort(); begin(b.nr, b.n); }
    else if (b.k === 'weer' && host && fase === 'spel' && b.n === ronde) begin(g.nr);
    else if (b.k === 'eind' && !host && b.n === ronde && fase === 'spel') { neemMunten(b.m); eind(); }
    else if (b.k === 'stop') stop('Goed gesprongen!', 'De ander is gestopt. Je sterren zijn bewaard.');
    else if (b.k === 'p' && g && b.n === ronde && Array.isArray(b.f) && b.i > ander.i) {
      if (fase !== 'spel') { if (host && performance.now() - eindZeg > 900) zegEind(); return; }
      const T = g.S, f = b.f, eerst = !ander.s; ander.i = b.i; ander.t = 0; ander.s = { x: getal(f[0], 99), y: getal(f[1], 999), z: getal(f[2], 999), vx: getal(f[3], 30), vy: getal(f[4], 30), vz: getal(f[5], 30), yaw: getal(f[6], 9), t: getal(b.t, 1e6), doe: ['ren', 'lopen', 'sprong', 'vlieg', 'val', 'juich'].includes(b.w) ? b.w : 'wacht' }; const op = Number.isInteger(b.op) && g.plan.P[b.op] ? b.op : -1;
      if (op >= 0) { ander.s.dx = ander.s.x - g.S.X[op]; ander.s.dz = ander.s.z - g.S.Z[op]; } if (eerst) Object.assign(ander, { x: ander.s.x, y: ander.s.y, z: ander.s.z }); Object.assign(g.ander, { hier: true, op, bel: b.b ? 1 : 0, klaar: b.e ? 1 : 0 });
      neemMunten(b.m); for (let i = 0; i < T.mD.length; i++) if (b.d >> i & 1 && T.mD[i] < 0 && !(T.t - weer[i] < .6)) { T.mD[i] = 0; meld('stomp', { i, x: T.mX[i], y: T.mY[i], z: T.mZ[i] }); }
      if (Array.isArray(b.c) && b.c[0] > T.kN) { T.kN = b.c[0] | 0; T.kT = klem(getal(b.c[2], 20), 0, 20); const k = b.c[1] ? 1 : 0; if (k !== T.kleur) { T.kleur = k; meld('wissel', { terug: true }); } } if (Number.isInteger(b.tp) && b.tp > T.tp && g.plan.P[b.tp] && g.plan.P[b.tp].tp) { T.tp = b.tp; T.tpK = T.kleur; meld('tp', { i: b.tp }); }
    }
  }
  function neemMunten(m) { g.munten.forEach((_, i) => { if (m >> i & 1) g.pak(i, 1); }); }
  function zegEind() { eindZeg = performance.now(); lijn.stuur({ k: 'eind', n: ronde, m: bits(g.S.pak) }); }
  // de ander loopt hier door op zijn laatste snelheid en schuift zacht naar de plek die hij doorgaf. Staat hij op iets dat beweegt, dan gaat hij daarmee mee
  function anderStap(dt) {
    const s = ander.s, a = g.ander; ander.t += dt; if (!s) return; if (ander.t > 6) a.hier = false; if (ander.t < .3) { s.x += s.vx * dt; s.z += s.vz * dt; if (a.op < 0 && !a.bel) { s.vy -= M.zwOp * dt; s.y += s.vy * dt; } } let dy = 18; if (a.op >= 0) { s.y = g.S.Y[a.op]; dy = 40; } const k = na(15, dt), ver = Math.abs(s.x - ander.x) + Math.abs(s.y - ander.y) + Math.abs(s.z - ander.z) > 9 && !a.bel; if (ver) Object.assign(ander, { x: s.x, y: s.y, z: s.z }); else { ander.x += (s.x - ander.x) * k; ander.z += (s.z - ander.z) * k; ander.y += (s.y - ander.y) * na(dy, dt); } a.x = ander.x; a.y = ander.y; a.z = ander.z;
  }
  if (lijn) { lijn.op(binnen); if (lijn.weg) lijn.weg(() => { if (!dood) stop('De ander is weg', 'Je sterren zijn bewaard.'); }); }

  /* ---------- per beeld ---------- */
  function speel(dt, inv) {
    const mag = fase === 'spel', { p } = g; rust = Math.min(rust + dt, .1); if (mag && inv.tik) tikOver = true;
    // gelijk lopen met de klok van telefoon 0: hooguit een stapje meer of minder
    if (lijn && !host && mag && ander.s && ander.t < .5 && dt > 0) { const af = ander.s.t + ander.t + .05 - g.S.t; if (Math.abs(af) > 2.5 && p.op < 0) { g.S.t += af; } else if (af > .06) rust += Math.min(DT * .5, dt * .2); else if (af < -.06) rust -= Math.min(DT * .5, dt * .2); }
    while (rust >= DT) { rust -= DT; g.stap(mag ? { x: inv.x, y: inv.y, tik: tikOver, vast: inv.vast } : {}); tikOver = false; }
    stofT -= dt; if (lijn && mag) { anderStap(dt); zend(dt); if (host && !ander.s && (startT += dt) > 1.5) { startT = 0; lijn.stuur({ k: 'start', nr: g.nr, n: ronde }); } }
    if (mag) { top(); if (zinT > 0 && (zinT -= dt) <= 0) $('.sj-zin').classList.add('weg'); if (p.klaar > .8 && host && (!lijn || g.ander.klaar || !g.ander.hier)) { eind(); if (lijn) zegEind(); } }
    const kT = mag ? Math.ceil(g.S.kT) : 0; if (wisselE.hidden === kT > 0) wisselE.hidden = !kT; if (kT && wisselE.textContent !== String(kT)) { wisselE.textContent = kT; wisselE.style.background = '#' + KLEUR[g.S.kleur].toString(16).padStart(6, '0'); geluid.tik(); }
    if (fase === 'eind') { if ((feestT -= dt) <= 0) { feestT = .22; const q = g.plan.ster; vonk(12, q.x + (Math.random() - .5) * 6, q.y + 3 + Math.random() * 2, q.z - Math.random() * 3, { kleur: FEEST[Math.floor(Math.random() * 5)], spreid: 3.4, op: 4, maat: .11, duur: 1.2 }); } if ((eindT -= dt) <= 0) uitslag(); }
  }
  function toon(P2, x, y, z, yaw, v, doe, bel, dt) {
    P2.doe = doe; P2.yaw = draaiNaar(P2.yaw, yaw, na(14, dt)); P2.plet += (0 - P2.plet) * na(9, dt); const q = P2.plet * .13; P2.h.position.set(PLEK.x + x, PLEK.y + y, PLEK.z + z); P2.h.rotation.y = P2.yaw; P2.h.scale.set(MAAT * (1 + q), MAAT * (1 - q), MAAT * (1 + q));
    if (P2.salto > 0) P2.salto = Math.max(0, P2.salto - dt * 1.7); const k = 1 - P2.salto; P2.t.rotation.x = P2.salto > 0 ? k * k * (3 - 2 * k) * Math.PI * 2 : 0; P2.f.stap(dt, P2.salto > .05 ? 'salto' : doe, v / MAAT, false);
  }
  function figuren(dt) {
    const { p } = g, v = Math.hypot(p.vx, p.vz), klaar = p.klaar || fase === 'eind' || fase === 'uitslag', doe = klaar ? 'juich' : p.bel ? 'val' : p.op >= 0 ? v > 3.4 ? 'ren' : v > .5 ? 'lopen' : 'wacht' : p.flT > 0 || p.zweef > 0 ? 'vlieg' : 'sprong';
    houder.visible = !(p.onk > 0 && !p.bel && Math.sin(p.onk * 38) < -.2); toon(ikP, p.x, p.y, p.z, klaar ? 0 : p.yaw, v, doe, p.bel, dt); if (fase === 'spel' && doe === 'ren' && Math.random() < dt * 9) vonk(1, p.x, p.y + .08, p.z, { kleur: [0xf4ffe0, 0xb8b0f0, 0xffffff][g.wereld], spreid: .5, op: .8, zw: 1, maat: .1, duur: .4 });
    const bol = (m, aan, x, y, z) => { m.visible = !!aan; if (aan) m.position.set(x, y + .75, z); }; bol(B.bellen[0], p.bel > .1, p.x, p.y, p.z); const f = p.op < 0 && !p.bel && fase === 'spel' ? g.vloer(p.x, p.y, p.z) : -1; B.ring.visible = f >= 0 && p.y - g.S.Y[f] > .5; if (B.ring.visible) B.ring.position.set(p.x, g.S.Y[f] + .06, p.z);
    if (maatP) { const s = ander.s, a = g.ander; maatP.h.visible = !!s && a.hier; if (maatP.h.visible) toon(maatP, ander.x, ander.y, ander.z, a.klaar ? 0 : s.yaw, Math.hypot(s.vx, s.vz), s.doe, a.bel, dt); bol(B.bellen[1], maatP.h.visible && a.bel, ander.x, ander.y, ander.z); }
  }
  function naambord() { if (!maatP) return; const aan = fase === 'spel' && maatP.h.visible; bord.hidden = !aan; if (!aan) return; const b = el.clientWidth || 1, h = el.clientHeight || 1; t1.set(PLEK.x + ander.x, PLEK.y + ander.y + 1.75, PLEK.z + ander.z).project(cam); const achter = t1.z > 1, x = (achter ? -t1.x : t1.x) * b / 2 + b / 2, y = achter ? h : (1 - t1.y) / 2 * h, nx = klem(x, 40, b - 40), ny = klem(y, 150, h - 30); bord.classList.toggle('rand', Math.abs(nx - x) > 8 || Math.abs(ny - y) > 20); bord.style.transform = `translate(${nx.toFixed(1)}px,${ny.toFixed(1)}px) translate(-50%,-100%)`; }

  zet(Math.min(stand().open, LEVELS.length - 1)); menu();
  return {
    get stick() { return fase === 'spel'; }, get knop() { return fase === 'spel' ? 'Spring' : ''; }, eigenStand: true,
    get vloer() { const { p } = g, f = p.bel ? -1 : g.vloer(p.x, p.y, p.z); return f >= 0 ? PLEK.y + g.S.Y[f] : -99; },
    stap(dt, inv) {
      schok = Math.max(0, schok - dt * 2.4); const st = el.parentElement && el.parentElement.querySelector('.pl-stick'); if (dt > 0 && st && st.hidden === (fase === 'spel')) st.hidden = fase !== 'spel';
      speel(dt, inv); figuren(dt); B.stap(dt, c.x, c.y, g.p.z); if ((sfeer -= dt) <= 0) { sfeer = .5; if ((sfeerN * 5) % 8 < 5) geluid.sfeer(sfeerN); sfeerN++; } return om.set(PLEK.x + g.p.x, PLEK.y + c.hoog, PLEK.z + g.p.z - 5);
    },
    camera(dt) {
      // achter de speler. De hoogte volgt de vloer en niet elk sprongetje, tenzij hij echt hoog of laag gaat
      const { p } = g, b = el.clientWidth || 1, h = el.clientHeight || 1, ligt = b > h, k = (s) => dt && !c.eerst ? na(s, dt) : 1, v = g.vloer(p.x, p.y, p.z), onder = p.op >= 0 ? p.y : v >= 0 ? g.S.Y[v] : c.hoog, wil = klem(onder, p.y - (ligt ? 2 : 2.8), p.y + .8), kijkt = fase !== 'spel', eind = p.klaar > .2 || fase === 'eind' || fase === 'uitslag';
      c.hoog += (wil - c.hoog) * k(p.op >= 0 ? 6 : Math.abs(wil - c.hoog) > 1.5 ? 7 : 3.5); c.x += (p.x * .82 - c.x) * k(5); c.z += (p.z - c.z) * k(12); c.ver += ((eind ? 1 : 0) - c.ver) * k(2.4); c.eerst = false; const t = B.tijd.value, s = rustig ? 0 : schok * schok * .3, d = (ligt ? 8.6 : 10.4) - 3.2 * c.ver, op = (ligt ? 4.3 : 5.9) - 3.2 * c.ver, draai = kijkt && !eind ? Math.sin(t * .25) * .35 : 0;
      cam.position.set(PLEK.x + c.x + Math.sin(draai) * d + Math.sin(t * 71) * s, PLEK.y + c.hoog + op + Math.sin(t * 89) * s, PLEK.z + c.z + Math.cos(draai) * d); t1.set(PLEK.x + c.x + (p.x - c.x) * .3, PLEK.y + c.hoog + (ligt ? 1.2 : .7) + c.ver * .9, PLEK.z + c.z - 3.6 * (1 - c.ver)); cam.lookAt(t1); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); naambord(); return ligt ? 52 : 60;
    },
    staat: () => ({ fase, nr: g.nr, ronde, x: r2(g.p.x), y: r2(g.p.y), z: r2(g.p.z), op: g.p.op, tijd: r2(g.G.tijd), t: r2(g.S.t), vallen: g.p.vallen, munt: g.munt(), stof: g.S.stofN, klaar: r2(g.p.klaar), ander: r2(ander.t), az: r2(ander.z) }), g: () => g, begin,
    opruimen() { dood = true; B.opruimen(); houder.visible = true; houder.scale.setScalar(1); tol.rotation.set(0, 0, 0); if (maatP) { scene.remove(maatP.h); maatP.f.opruimen(); } }
  };
}

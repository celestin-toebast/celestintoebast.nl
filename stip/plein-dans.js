// Drakendans: dansen op de maat. Stenen rollen over drie banen naar je toe: tikken, vasthouden en vegen. Alleen of samen op twee telefoons.
// plein-dans-regels.js = nummers, pasjes, timing en punten; plein-dans-muziek.js = de muziek en de klok; plein-dans-beeld.js = dansvloer, publiek en dansen. Hier: menu, ijken, vingers, score, camera en de lijn met de ander.
// De klok van het geluid is de baas, niet de tijd tussen twee beelden. L = zo veel later hoor je het geluid en komt je tik binnen (ijktest); bij = wat het spel onderweg nog bijstelt.
// Samen: iedereen danst op zijn eigen telefoon en stuurt steeds zijn hele stand, dus een zoekgeraakt bericht is niet erg. De eerste speler kiest het nummer en spreekt het begin af; ieder kiest zijn eigen niveau, de punten lopen voor elk niveau tot 100.000.
const Q = new URL(import.meta.url).search, haal = (f) => import(new URL(f + Q, import.meta.url));
const [{ NUMMERS, NIVEAUS, KIJK, STER, partituur, maakPasjes, maakRonde, beurten, keerVan, ijk, midden }, { maakKlank, maakSpeler }, { PLEK, BX, DANS, DANSEN, maakDansBeeld, maakDanser }] = await Promise.all(['./plein-dans-regels.js', './plein-dans-muziek.js', './plein-dans-beeld.js'].map(haal));
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, na = (k, dt) => 1 - Math.exp(-dt * k), kiesUit = (l) => l[Math.floor(Math.random() * l.length)], veilig = (t) => String(t || 'De ander').replace(/[&<>"']/g, '').slice(0, 12), getal = (n) => Math.round(n).toLocaleString('nl-NL'), hex = (k) => '#' + k.toString(16).padStart(6, '0');
const STERP = '<path fill="currentColor" d="m12 2.500 2.900 6.200 6.800.8-5 4.600 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.600 6.800-.8z"/>', svg = (d, s) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${d}</svg>`, sterren = (n, s = 15) => [0, 1, 2].map((i) => `<i class="${i < n ? 'aan' : ''}">${svg(STERP, s)}</i>`).join(''), SLOT = '<rect x="5" y="11" width="14" height="9" rx="2.500" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.400"/>';
const NODIG = [0, 0, 0, 2, 4, 6, 8], WOORD = { super: 'Super!', goed: 'Goed!', net: 'Net', mis: 'Mis' }, PLAAGT = { confetti: 'confetti', mist: 'een mistbank', wiebel: 'wiebelbanen', reus: 'reuzenstenen' }, PLAAG = [10, 18, 30], LET = { tik: ['Tik!', 'Tik als de steen in de ring is.'], houd: ['Vasthouden!', 'Laat pas los aan het eind van het lint.'], veeg: ['Vegen!', 'Veeg met je vinger de kant van de pijl op.'] };
const CSS = `.dn{position:absolute;inset:0;pointer-events:none;overflow:hidden}.dn i{font-style:normal;display:inline-grid;color:#ffffff3d}.dn i.aan{color:#ffcf4a}.dn .pl-vang{position:absolute;inset:0;pointer-events:auto;touch-action:none}
.dn-top{position:absolute;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);height:44px;min-width:128px;padding:4px 14px 0;border-radius:22px;background:#12153ce0;box-shadow:inset 0 0 0 1px #ffd48a4d;text-align:center;font-weight:800;font-size:20px;line-height:1.2;font-variant-numeric:tabular-nums}
.dn-lat{position:absolute;left:14px;right:14px;bottom:8px;height:5px;border-radius:3px;background:#ffffff2e}.dn-lat u{position:absolute;left:0;top:0;bottom:0;width:100%;border-radius:3px;background:linear-gradient(90deg,#ff7fb4,#ffd23a);transform-origin:0 50%}.dn-lat i{position:absolute;top:50%;transform:translate(-50%,-50%);transition:transform .3s;color:#8a90c8!important}.dn-lat i.aan{color:#ffe04a!important;transform:translate(-50%,-50%) scale(1.5)}
.dn-reeks{position:absolute;right:var(--r);top:calc(66px + env(safe-area-inset-top));display:grid;justify-items:end;gap:4px;font-weight:800;font-size:19px;text-shadow:var(--rand);white-space:nowrap;transition:opacity .2s}.dn-reeks b{padding:0 9px;border-radius:12px;background:#ff4f9a;text-shadow:none;font-size:17px;line-height:25px}.dn-reeks b.k3{background:linear-gradient(90deg,#ff4f9a,#ffb021,#22b8ff)}.dn-reeks.pop{animation:dn-pop .2s}@keyframes dn-pop{40%{scale:1.22}}
.dn-kw{position:absolute;left:0;top:0;font-weight:800;font-size:25px;letter-spacing:-.02em;text-shadow:var(--rand);opacity:0;white-space:nowrap;will-change:transform,opacity}.dn-kw.aan{animation:dn-op .55s ease-out}@keyframes dn-op{0%{opacity:0;translate:-50% 8px;scale:.6}15%{opacity:1;translate:-50% 0;scale:1.18}35%{scale:1}65%{opacity:1}100%{opacity:0;translate:-50% -30px}}
.dn-ander{position:absolute;left:var(--l);top:calc(64px + env(safe-area-inset-top));padding:5px 12px 6px;border-radius:16px;background:#12153ce0;box-shadow:inset 0 0 0 1px #62c8ff80;font-weight:700;font-size:13px;line-height:1.25;max-width:32%;overflow:hidden}.dn-ander b{display:block;font-size:16px;font-weight:800;font-variant-numeric:tabular-nums}.dn-ander.voor{box-shadow:inset 0 0 0 2px #ff9a80}.dn-ander span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dn-zin{position:absolute;left:14px;right:14px;bottom:calc(var(--o) + 4px);width:fit-content;max-width:330px;margin:0 auto;padding:7px 16px;border-radius:18px;background:#12153cf0;box-shadow:inset 0 0 0 1px #ffd48a4d;text-align:center;font-weight:600;font-size:15px;line-height:1.3;transition:opacity .3s}.dn-zin b{display:block;font-size:19px;color:#ffd97a}.dn-zin.weg{opacity:0}
.dn-mist{position:absolute;left:-20%;right:-20%;top:47%;height:19%;opacity:0;transition:opacity .5s;background:radial-gradient(closest-side at 22% 55%,#ddd4ffe0 40%,#ddd4ff00),radial-gradient(closest-side at 50% 45%,#cfe6ffe0 42%,#cfe6ff00),radial-gradient(closest-side at 78% 58%,#ddd4ffe0 40%,#ddd4ff00);background-size:48% 100%;background-repeat:repeat-x;filter:drop-shadow(0 6px 8px #20306040)}.dn-mist.aan{opacity:.94;animation:dn-drijf 5s linear infinite}@keyframes dn-drijf{to{background-position:240px 0}}
.dn-snip{position:absolute;top:-5%;width:15px;height:22px;border-radius:4px;animation:dn-val linear forwards}@keyframes dn-val{to{transform:translate(var(--dx),115vh) rotate(var(--r)) rotateX(720deg)}}
.dn .pl-vak{max-height:min(66%,560px)}.dn-lijst{overflow-y:auto;min-height:0;margin:10px -6px 12px;padding:2px 6px;display:grid;gap:7px;touch-action:pan-y;overscroll-behavior:contain}.plein .dn-lijst button{display:flex;align-items:center;gap:12px;text-align:left;min-height:56px;padding:6px 12px 6px 8px;border-radius:17px;background:#8f9cff21;border:2px solid transparent;font-weight:700;font-size:17px;line-height:1.2;touch-action:pan-y}.dn-lijst button>u{flex:none;width:42px;height:42px;border-radius:13px;background:radial-gradient(circle at 50% 28%,#ffffff80,#fff0 65%),var(--k);display:grid;place-items:center;text-decoration:none;color:#fff}.dn-lijst button>span{flex:1;min-width:0}.dn-lijst small{display:block;font-weight:500;font-size:13px;color:#bcc3ea}.plein .dn-lijst button[aria-pressed=true]{border-color:#ffc866;background:#ffc86626}.plein .dn-lijst button:disabled{opacity:.55}
.dn-niv{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:12px}.plein .dn-niv button{min-height:52px;padding:5px 2px;border-radius:15px;background:#8f9cff21;border:2px solid transparent;font-weight:700;font-size:15px;line-height:1.2}.plein .dn-niv button[aria-pressed=true]{border-color:#ffc866;background:#ffc86626}.dn-niv div{display:flex;justify-content:center;margin-top:2px}.dn .pl-ja:disabled{opacity:.7}.plein .dn .smal{flex:0 0 auto}
.dn-eind{text-align:center}.dn-eind .rij{display:flex;justify-content:center;gap:8px;margin:8px 0 2px}.dn-eind .rij i.aan{animation:dn-ster .5s cubic-bezier(.3,1.7,.5,1) backwards}.dn-eind .rij i:nth-child(2){animation-delay:.3s}.dn-eind .rij i:nth-child(3){animation-delay:.6s}@keyframes dn-ster{from{scale:0;rotate:-90deg}}.dn-eind h3{margin:0;font-size:34px;line-height:1.15;font-weight:800;color:#ffe08a;font-variant-numeric:tabular-nums}.dn-eind .tel{display:flex;justify-content:center;gap:7px;margin:8px 0 0}.dn-eind .tel span{flex:1;max-width:84px;padding:5px 2px;border-radius:12px;background:#8f9cff21;font-size:13px;color:#bcc3ea}.dn-eind .tel b{display:block;font-size:19px;color:#fff;font-variant-numeric:tabular-nums}
.dn-duel{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0 0}.dn-duel div{padding:8px;border-radius:16px;background:#8f9cff21;font-weight:700}.dn-duel div.w{box-shadow:inset 0 0 0 2px #ffc866;background:#ffc86626}.dn-duel b{display:block;font-size:23px;font-weight:800;font-variant-numeric:tabular-nums}
.dn-bol{position:absolute;left:50%;top:62%;width:190px;height:190px;margin:-95px;border-radius:50%;background:radial-gradient(circle at 40% 28%,#ffe08a,#ff9a2a 62%,#e8701a);box-shadow:0 10px 0 #a8480a,0 18px 30px #05082080;display:grid;place-items:center;color:#4a1c00;font-weight:800;font-size:46px;font-variant-numeric:tabular-nums}.dn-bol.in{transform:scale(.92)}
.dn-eind .pl-acts button{white-space:nowrap;padding-left:8px;padding-right:8px;flex:1 1 auto}@media (min-aspect-ratio:1/1){.dn .pl-vak{left:auto;right:var(--r);transform:none;width:min(430px,50%);max-height:calc(100% - 20px)}.dn-zin{left:var(--l);right:auto;max-width:220px;margin:0}.dn-top{left:32%}.dn-kw{font-size:16px}.dn-bol{top:66%;width:150px;height:150px;margin:-75px}}
@media (max-height:680px) and (max-aspect-ratio:1/1){.dn .pl-vak{max-height:72%;padding:14px 16px}}@media (prefers-reduced-motion:reduce){.dn-mist.aan,.dn-reeks.pop,.dn-eind .rij i.aan{animation:none}}`;
const NOOT = '<path fill="currentColor" d="M9 17.500V5.200l11-2.200v11.800a3.200 3.200 0 1 1-2-3V7.200L11 8.600v9.200a3.200 3.200 0 1 1-2-3z"/>';
const bakK = new Map();   // laatste twee uitgerekende nummers, zodat 'nog een keer' meteen begint

export async function drakendans(ctx) {
  const { THREE, S, scene, cam, wereld, geluid, houder, fig, spaar } = ctx, rustig = matchMedia('(prefers-reduced-motion: reduce)').matches; let lijn = ctx.samen || null, dood = false; const mij = lijn ? lijn.ik : 0; let baas = !mij;
  const el = ctx.eigen(); el.innerHTML = `<style>${CSS}</style><div class="dn"><div class="dn-spel" hidden><div class="pl-vang"></div><div class="dn-mist"></div><div class="dn-top"><span>0</span><div class="dn-lat"><u></u>${STER.map((s) => `<i style="left:${s * 100}%">${svg(STERP, 11)}</i>`).join('')}</div></div><div class="dn-reeks" style="opacity:0"><span></span><b hidden></b></div><div class="dn-ander" hidden><span></span><b></b><em style="font-style:normal"></em></div>${[0, 1, 2].map(() => '<div class="dn-kw" aria-hidden="true"></div>').join('')}<div class="dn-zin weg" role="status"></div></div><div class="dn-snippers"></div><div class="dn-kast"></div></div>`;
  const $ = (q) => el.querySelector(q), veld = $('.dn-spel'), vang = $('.pl-vang'), kast = $('.dn-kast'), kwE = [...el.querySelectorAll('.dn-kw')], latI = [...el.querySelectorAll('.dn-lat i')], zeg = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const beeld = maakDansBeeld({ THREE, S, scene, wereld, rustig }), sp = maakSpeler({ stil: () => geluid.stil }), om = new THREE.Vector3(), t1 = new THREE.Vector3();

  /* ---------- wat er bewaard wordt: per nummer sterren, punten en hoe je beste keer verliep ---------- */
  const baan = (id) => { const q = (spaar.dansBaan || {})[id] || {}; return { s: [0, 1, 2].map((i) => (q.s || [])[i] || 0), p: [0, 1, 2].map((i) => (q.p || [])[i] || 0), c: q.c || {}, v: [0, 1, 2].map((i) => (q.v || [])[i] || 0) }; }, totaal = () => NUMMERS.reduce((a, n) => a + baan(n.id).s.reduce((x, y) => x + y, 0), 0), open = (i) => !!lijn || totaal() >= NODIG[i] || baan(NUMMERS[i].id).p.some(Boolean);
  const keus = { nr: 0, niv: 0, ...(spaar.dansKeus || {}) }; if (!NUMMERS[keus.nr] || !open(keus.nr)) keus.nr = 0; if (!NIVEAUS[keus.niv]) keus.niv = 0;
  const IJ = () => spaar.dansIjk || {};

  /* ---------- de dansers ---------- */
  const mijY = PLEK.y + DANS.y; houder.userData.y0 = mijY; const ik = maakDanser(THREE, houder, fig), maatVan = (f, h) => { h.updateWorldMatrix(true, true); const k = f.pak.getObjectByName('hoofd'); return k ? klem(1.84 / Math.max(.6, k.getWorldPosition(om).y - h.getWorldPosition(t1).y + (f.hoed ? f.hoed.y : .23) * k.scale.y), .72, 1.14) : 1; };
  houder.scale.setScalar(1); houder.rotation.set(0, 0, 0); ctx.tol.rotation.set(0, 0, 0); fig.stap(0, 'wacht', 0); const maatIk = maatVan(fig, houder); let ander = null;
  async function maakAnder() { const f = await ctx.tweede(), h = new THREE.Group(), thuis = f.geleend ? null : f.pak.position.clone(); f.pak.position.set(0, 0, 0); f.pak.rotation.set(0, 0, 0); h.add(f.pak); h.userData.y0 = mijY; scene.add(h); f.stap(0, 'wacht', 0); const m = maatVan(f, h); ander = { f, h, m, d: maakDanser(THREE, h, f), thuis, x: .9 }; if (dood) ruimAnder(); }
  function ruimAnder() { if (!ander) return; ander.d.opruimen(); scene.remove(ander.h); if (ander.thuis) ander.f.pak.position.copy(ander.thuis); ander.f.opruimen(); ander = null; }
  if (lijn) await maakAnder();

  /* ---------- toestand ---------- */
  let fase = 'menu', nr = keus.nr, niv = keus.niv, ronde = 0, P = null, R = null, pasjes = null, L = 0, basis = 0, bij = 0, fouten = [], tijd = 0, t = -2, schok = 0, eindT = 0, kijkF = 0, zinT = 0, geleerd = new Set(), vingers = new Map(), pauzeT = 0, curve = [], schim = null, schimT = 0, prijs = null, robot = null, laatT = -9, dofT = 0, meldT = 0, voorT = 0, voorW = 0, klaarA = false, ijkS = null;
  const nummer = () => NUMMERS[nr], sfeer = () => R ? R.sfeer : .3;

  /* ---------- muziek klaarzetten ---------- */
  let bezig = null; const klankVan = (i) => bakK.get(NUMMERS[i].id);
  function reken(i) { const n = NUMMERS[i]; if (bakK.has(n.id)) return Promise.resolve(bakK.get(n.id)); if (bezig && bezig.i === i) return bezig.p; if (bezig) bezig.stop = true; const q = bezig = { i, stop: false }; q.p = maakKlank(partituur(n), { pomp: n.pomp, stop: () => q.stop || dood, hap: fase === 'laad' ? 14 : 7 }).then((k) => { if (bezig === q) bezig = null; if (!k) return null; bakK.set(n.id, k); while (bakK.size > 2) bakK.delete(bakK.keys().next().value); if (!dood && fase === 'menu' && nr === i) proef(); return k; }); return q.p; }
  // een stukje refrein in het menu
  function proef() { const k = klankVan(nr); if (!k || fase !== 'menu') return; const p = partituur(nummer()), d = p.delen.find((q) => q.vol) || p.delen[1]; proefVan = d.t; proefTot = d.t + d.n * p.st * p.s16; sp.speel(sp.ac ? k : null, proefVan, .1); }
  let proefVan = 0, proefTot = 9;

  /* ---------- menu ---------- */
  function menu() {
    fase = 'menu'; veld.hidden = true; schoon(); P = partituur(nummer()); R = null; ik.klaar(''); if (ander) ander.d.klaar(''); toonMenu(); if (klankVan(nr)) proef(); else { sp.stop(); reken(nr); }
  }
  function toonMenu() {
    if (dood || fase !== 'menu') return; const sc = $('.dn-lijst') ? $('.dn-lijst').scrollTop : null, b = baan(nummer().id), som = totaal(), wie = lijn && veilig(lijn.namen[1 - mij]);
    kast.innerHTML = `<div class="pl-vak"><h2>Drakendans</h2>${lijn && !baas ? `<p style="margin-bottom:12px">${wie} kiest het nummer: <b style="color:#ffd97a">${nummer().naam}</b>. Kies jij je eigen niveau.</p>` : `<div class="dn-lijst">${NUMMERS.map((n, i) => { const o = open(i), q = baan(n.id); return `<button type="button" data-nr="${i}" style="--k:${hex(n.kleur)}" aria-pressed="${i === nr}" ${o ? '' : 'disabled'}><u>${svg(o ? NOOT : SLOT, 24)}</u><span>${n.naam}<small>${o ? `${n.stijl}${q.v.some(Boolean) ? ', alles raak!' : ''}` : `Nog ${NODIG[i] - som} ${NODIG[i] - som === 1 ? 'ster' : 'sterren'}`}</small></span>${sterren(Math.max(...q.s))}</button>`; }).join('')}</div>`}<div class="dn-niv">${NIVEAUS.map((n, i) => `<button type="button" data-niv="${i}" aria-pressed="${i === niv}">${n}<div>${sterren(b.s[i], 14)}</div></button>`).join('')}</div><div class="pl-acts">${geluid.stil ? '' : `<button type="button" class="pl-nee${IJ().g === undefined ? '' : ' smal'}" data-ijk>Geluid ijken</button>`}<button type="button" class="pl-ja" data-start ${lijn && !baas ? 'disabled' : ''}>${lijn ? baas ? 'Samen dansen' : 'Zo beginnen we' : 'Dansen'}</button></div></div>`;
    const l = $('.dn-lijst'); if (l) { if (sc !== null) l.scrollTop = sc; else { const n = l.querySelector('[aria-pressed=true]'); if (n) l.scrollTop = Math.max(0, n.offsetTop - l.offsetTop - 64); } }
  }
  kast.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; geluid.wek(); sp.wek(); if (d.start === undefined) geluid.stap();
    if (d.nr !== undefined) { if (+d.nr !== nr) { nr = +d.nr; sp.stop(); menu(); zend(9); } else if (!sp.loopt || !sp.bron) proef(); } else if (d.niv !== undefined) { niv = +d.niv; toonMenu(); } else if (d.ijk !== undefined) ijken(() => menu());
    else if (d.start !== undefined || d.weer !== undefined) { if (lijn && !baas) { wilWeer = ronde; b.textContent = 'Wachten…'; b.disabled = true; zend(9); return; } if (IJ().g === undefined && !geluid.stil && !robot) ijken(begin); else begin(); } else if (d.menu !== undefined) menu(); else if (d.volgende !== undefined) { nr = +d.volgende; begin(); } else if (d.verder !== undefined) verder(); else if (d.stopijk !== undefined) ijkKlaar(null, true);
  });
  // pointerdown is op de iPhone niet altijd genoeg om geluid te mogen maken, loslaten wel
  const wekken = () => sp.wek(); el.addEventListener('pointerdown', wekken); addEventListener('pointerup', wekken); addEventListener('touchend', wekken); wekken();

  /* ---------- ijken: tik mee met de klik. Zo weet het spel hoeveel later jij het geluid hoort (met oortjes vaak veel later) ---------- */
  function ijken(daarna) {
    sp.stop(); fase = 'ijk'; veld.hidden = true; ijkS = { daarna, slagen: [], tikken: [], n: 0, volg: performance.now() / 1000 + 1.1, wacht: 0, zonder: 0 };
    kast.innerHTML = `<div class="pl-vang" data-vlak></div><div class="dn-zin" style="top:15%;bottom:auto"><b>Tik mee op de maat</b>Luister naar de klik en tik precies mee. Zo loopt het spel gelijk met jouw telefoon.</div><div class="dn-bol">8</div><div style="position:absolute;left:0;right:0;bottom:calc(var(--o) + 12px);display:grid;place-items:center"><button type="button" class="pl-nee" style="background:#12153ce0" data-stopijk>Overslaan</button></div>`;
    kast.querySelector('[data-vlak]').addEventListener('pointerdown', (e) => { if (!ijkS) return; e.preventDefault(); sp.wek(); const nu = performance.now(), et = e.timeStamp > nu - 120 && e.timeStamp <= nu ? e.timeStamp : nu; ijkS.tikken.push(et / 1000); ijkS.puls = 1; const v = $('.dn-bol'); v.classList.add('in'); setTimeout(() => v.classList.remove('in'), 90); zeg(v, String(Math.max(0, 8 - ijkS.tikken.length))); if (ijkS.tikken.length >= 8) { const u = ijk(ijkS.tikken.slice(1), ijkS.slagen); ijkKlaar(u, false); } });
  }
  function ijkStap() { const s = ijkS, nu = performance.now() / 1000; while (s.volg < nu + .5) { const w = s.volg - nu; if (sp.klik(w, s.n % 4 === 0, .6) !== null) { s.slagen.push(s.volg); s.n++; s.zonder = 0; } else if (++s.zonder > 2 || !sp.ac) return ijkKlaar(null, true); s.volg += .6; } if (s.slagen.length > 60) ijkKlaar(null, true); }
  function ijkKlaar(u, over) { const s = ijkS; if (!s) return; if (u === null && !over && !s.opnieuw) { s.opnieuw = true; s.tikken = []; zeg($('.dn-bol'), '8'); $('.dn-zin').innerHTML = '<b>Nog een keer</b>Dat was lastig te volgen. Luister eerst even en tik dan mee.'; return; } ijkS = null; if (u !== null) { ctx.bewaar({ dansIjk: { ...IJ(), g: Math.round(u * 1000) / 1000 } }); geluid.koop(); } kast.innerHTML = ''; s.daarna(); }

  /* ---------- een dans ---------- */
  let wilWeer = -1;
  function begin(n = ronde + 1) {
    if (dood) return; ronde = n; nr = klem(nr, 0, NUMMERS.length - 1); fase = 'laad'; klaarA = false; sp.stop(); schoon(); kast.innerHTML = ''; veld.hidden = false; $('.dn-ander').hidden = !lijn; ctx.bewaar({ dansKeus: { nr, niv } }); ik.klaar(''); if (ander) { ander.d.klaar(''); } P = partituur(nummer()); pasjes = maakPasjes(nummer(), niv); R = maakRonde(pasjes, meld); beeld.kleur(nummer().kleur); t = -9;
    fouten = []; bij = 0; curve = []; prijs = null; eindT = 0; laatT = -9; plaagNr = plaagS = 0; plaag = null; startOp = 0; voorT = voorW = 0; const c = baan(nummer().id).c[niv]; schim = !lijn && Array.isArray(c) && c.length === 24 ? c : null; geleerd = new Set(baan(nummer().id).p[niv] ? ['tik', 'houd', 'veeg'] : []); zeg($('.dn-top span'), '0'); reeksToon(); latI.forEach((e) => e.classList.remove('aan')); $('.dn-lat u').style.transform = 'scaleX(0)'; if (robot) robotKlaar();
    zin(nummer().naam, nummer().stijl, 9); reken(nr).then((k) => { if (dood || ronde !== n || fase !== 'laad') return; klaarA = true; laadT = tijd; if (!lijn) start_(-1.0 - (KIJK[niv] > P.start + .4 ? .8 : 0)); });
  }
  let laadT = 0;
  // van = op welke plek in het nummer we nu zijn (min = het duurt nog even)
  function start_(van) {
    const hoor = sp.hoort || !!sp.ac && !geluid.stil; fase = 'speel'; L = hoor ? IJ().g ?? klem(sp.traag + .035, .02, .25) : 0; basis = hoor ? 0 : IJ().s ?? .045; bij = basis; const nu = van; sp.speel(klankVan(nr) || null, Math.max(0, nu), Math.max(0, -nu)); t = van - L; zinT = Math.min(zinT, 2.2);
  }
  function schoon() { vingers.clear(); for (let i = 0; i < 3; i++) beeld.vinger(i, false); $('.dn-zin').classList.add('weg'); $('.dn-mist').classList.remove('aan'); $('.dn-snippers').innerHTML = ''; plaag = null; }
  const zin = (kop, tekst, duur = 2.6) => { const z = $('.dn-spel .dn-zin'); z.innerHTML = `<b>${kop}</b>${tekst}`; z.classList.remove('weg'); zinT = duur; };
  const j = (ms) => sp.nu(ms) - L - bij;   // het moment van een tik in het nummer

  function reeksToon(pop) { const e = $('.dn-reeks'), k = R ? keerVan(R.reeks) : 1, b = e.lastElementChild; e.style.opacity = R && R.reeks > 3 ? 1 : 0; if (R && R.reeks > 3) zeg(e.firstElementChild, `${R.reeks} op rij`); b.hidden = k < 2; b.className = 'k' + k; zeg(b, `x${k}`); if (pop) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }
  const plekjes = [[0, 0], [0, 0], [0, 0]]; 
  function woord(b, soort) { const e = kwE[b]; e.style.color = { super: '#ffe45a', goed: '#7ff0a0', net: '#bfe4ff', mis: '#ffa8b8' }[soort]; e.style.transform = `translate(${klem(plekjes[b][0], 46, innerWidth - 46).toFixed(0)}px,${(plekjes[b][1] - 62).toFixed(0)}px)`; zeg(e, WOORD[soort]); e.classList.remove('aan'); void e.offsetWidth; e.classList.add('aan'); }
  function meld(wat, q, f) {
    if (fase !== 'speel') return;
    if (wat === 'houdaf') { beeld.raak(q.baan, 1); ik.accent(q.baan); return; } if (wat === 'houdlos') { woord(q.baan, 'net'); zeg(kwE[q.baan], 'Te vroeg'); return; }
    if (wat === 'mis') { woord(q.baan, 'mis'); ik.oeps(); sp.melodie(.3); dofT = .45; if (!geleerd.has('m' + q.soort) && (geleerd.has(q.soort) || ronde < 2)) { geleerd.add('m' + q.soort); if (R.tel.mis < 6 && zinT <= 0 && !baan(nummer().id).p[niv]) zin(...LET[q.soort]); } reeksToon(); return; }
    laatT = tijd; dofT = 0; sp.melodie(1); woord(q.baan, wat); beeld.raak(q.baan, wat === 'super' ? 1 : wat === 'goed' ? .55 : .2); ik.accent(q.baan); hits++; hitB = q.baan; if (q.soort === 'veeg' && L < .12 && sp.hoort) sp.klik(0, true, .08);
    fouten.push(f + bij); if (fouten.length > 16) fouten.shift(); if (fouten.length >= 8) bij = klem(bij + (midden(fouten) - bij) * .12, basis - .07, basis + .07);
    const k = keerVan(R.reeks), k0 = keerVan(R.reeks - 1); reeksToon(k > k0); if (k > k0) { ctx.roep(k === 3 ? 'Drie keer punten!' : 'Dubbele punten!', 900); beeld.vier(k * 8); } else if (R.reeks % 50 === 0) { ctx.roep(`${R.reeks} op rij!`, 1000); beeld.vier(30); }
    if (lijn && R.reeks % PLAAG[niv] === 0 && P.eind - t > 6) { plaagNr++; plaagS = Math.floor(Math.random() * 4); zin('Plagen!', `${veilig(lijn.namen[1 - mij])} krijgt ${Object.values(PLAAGT)[plaagS]}.`, 1.6); zend(9); }
  }
  let hits = 0, hitB = 1;

  /* ---------- vingers ---------- */
  const baanBij = (x) => { let b = 0, d = 1e9; for (let i = 0; i < 3; i++) { const q = Math.abs(plekjes[i][0] - x); if (q < d) { d = q; b = i; } } return b; }, moment = (e) => { const nu = performance.now(); return e.timeStamp > nu - 120 && e.timeStamp <= nu ? e.timeStamp : nu; };
  function druk(id, b, x, y, ms) { if (fase !== 'speel') return; vingers.set(id, { b, x, y, veeg: false }); beeld.vinger(b, true); const q = R.druk(b, j(ms)); if (!q) ik.accent(b); }
  function schuif(id, x, y, ms) { const v = vingers.get(id); if (!v || v.veeg || fase !== 'speel') return; const dx = x - v.x, dy = y - v.y; if (Math.hypot(dx, dy) < 20) return; const ri = Math.abs(dx) > Math.abs(dy) * .9 ? Math.sign(dx) : 0; if (R.veeg(v.b, ri, j(ms))) v.veeg = true; else { v.x = x; v.y = y; } }
  function los(id, ms) { const v = vingers.get(id); if (!v) return; vingers.delete(id); if (![...vingers.values()].some((q) => q.b === v.b)) { beeld.vinger(v.b, false); if (fase === 'speel') R.los(v.b, j(ms)); } }
  const pd = (e) => { e.preventDefault(); const r = vang.getBoundingClientRect(); druk(e.pointerId, baanBij(e.clientX - r.left), e.clientX, e.clientY, moment(e)); }, pm = (e) => { if (vingers.has(e.pointerId)) schuif(e.pointerId, e.clientX, e.clientY, moment(e)); }, pu = (e) => los(e.pointerId, moment(e));
  // toetsenbord: A S D of pijltjes. Bij een pijlsteen veegt hij zelf
  const TOETS = { a: 0, s: 1, d: 2, arrowleft: 0, arrowdown: 1, arrowup: 1, arrowright: 2 }, kd = (e) => { const b = TOETS[e.key.toLowerCase()]; if (b === undefined || e.repeat || fase !== 'speel') return; const ms = moment(e); druk('k' + b, b, 0, 0, ms); if (R.veeg(b, b - 1, j(ms) + .05)) vingers.get('k' + b).veeg = true; }, ku = (e) => { const b = TOETS[e.key.toLowerCase()]; if (b !== undefined) los('k' + b, moment(e)); }, allesLos = () => { for (const id of [...vingers.keys()]) los(id, performance.now()); };
  vang.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu); addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', allesLos);

  /* ---------- even weg: alleen spelen is dan pauze, samen loopt de muziek bij de ander door ---------- */
  function pauze() { if (fase !== 'speel') return; allesLos(); if (lijn) return; pauzeT = Math.max(0, sp.nu()); sp.stop(); fase = 'pauze'; kast.innerHTML = '<div class="pl-vak"><h2>Pauze</h2><p>De muziek wacht op je.</p><div class="pl-acts"><button type="button" class="pl-ja" data-verder>Verder dansen</button></div></div>'; }
  function verder() { if (fase !== 'pauze') return; kast.innerHTML = ''; fase = 'speel'; const van = Math.max(0, pauzeT - P.tel * 4); sp.speel(klankVan(nr) || null, van, .25); if (!klankVan(nr)) { const n = ronde; reken(nr).then((k) => { if (k && n === ronde && fase === 'speel') sp.laad(k); }); } t = van - L; }
  const zicht = () => { if (document.hidden) { if (fase === 'menu') sp.stop(); pauze(); } else { sp.wek(); if (fase === 'menu') proef(); } }; document.addEventListener('visibilitychange', zicht);

  /* ---------- klaar ---------- */
  function eind() {
    if (fase !== 'speel') return; fase = 'eind'; eindT = 0; allesLos(); $('.dn-mist').classList.remove('aan'); const m = R.ster; ctx.roep(R.alles ? 'Alles raak!' : m === 3 ? 'Fantastisch!' : m ? 'Goed gedanst!' : 'Lekker gedanst!', 1700); if (!lijn) { ik.klaar(m ? 'juich' : 'hallo'); beeld.vier(m * 14 + 6); } sp.zachtjes(1.2);
    const n = nummer(), b = baan(n.id), oud = b.s[niv], best = b.p[niv], p = R.punten; prijs = { n: 8 + m * 5 + Math.max(0, m - oud) * 6 + niv * 3 + (R.alles ? 6 : 0), record: p > best && best > 0, eerste: !best, op: '' }; const s = [...b.s], pp = [...b.p], v = [...b.v], c = { ...b.c }; s[niv] = Math.max(oud, m); if (R.alles && !robot?.kaal) v[niv] = 1; if (p > best) { pp[niv] = p; while (curve.length < 24) curve.push(p); c[niv] = curve.slice(0, 24); }
    ctx.bewaar({ dansBaan: { ...(spaar.dansBaan || {}), [n.id]: { s, p: pp, v, c } }, dans: Math.max(spaar.dans || 0, p) });
    // tikte je steeds iets te vroeg of te laat, dan schuift het spel een stukje mee voor de volgende keer
    if (fouten.length >= 8) { const d = bij - basis; if (Math.abs(d) > .008) ctx.bewaar({ dansIjk: { ...IJ(), ...(L ? { g: Math.round(klem(L + d * .7, -.05, .4) * 1000) / 1000 } : { s: Math.round(klem(bij, 0, .12) * 1000) / 1000 }) } }); }
  }
  function uitslag() {
    fase = 'uitslag'; veld.hidden = true; schoon(); const m = R.ster, p = R.punten, a = lijn && zijn.n === ronde ? zijn : null, wie = lijn && veilig(lijn.namen[1 - mij]); let kop = R.alles ? 'Alles raak!' : m === 3 ? 'Een echte danser!' : m === 2 ? 'Heerlijk gedanst!' : m ? 'Goed gedaan!' : 'Nog even oefenen'; const win = a ? Math.sign(p - a.p) : 0;
    if (a) { kop = win > 0 ? 'Jij wint!' : win < 0 ? `${wie} wint!` : 'Gelijk!'; prijs.n += win > 0 ? 12 : win ? 4 : 8; } prijs.op = ctx.verdien(prijs.n); const volg = nr + 1 < NUMMERS.length && open(nr + 1) && m && !lijn && !baan(NUMMERS[nr + 1].id).p[niv], mis = m < 3 ? Math.ceil((STER[m] - R.deel) * R.zwaar) : 0;
    kast.innerHTML = `<div class="pl-vak dn-eind"><h2>${kop}</h2>${a ? `<div class="dn-duel">${[[win >= 0, 'Jij', p, R.beste, m], [win <= 0, wie, a.p, a.b, a.s]].map(([w, naam, x, r, s]) => `<div class="${w ? 'w' : ''}">${naam}<b>${getal(x)}</b><span>${sterren(s, 17)}</span><br>${r} op rij</div>`).join('')}</div>` : `<div class="rij">${sterren(m, 46)}</div><h3>${getal(p)}</h3><div class="tel">${['super', 'goed', 'net', 'mis'].map((k) => `<span><b>${R.tel[k]}</b>${WOORD[k].replace('!', '')}</span>`).join('')}</div>`}<p style="margin:10px 0 14px">${prijs.record ? 'Nieuw record! ' : ''}${a ? '' : `Langste reeks: ${R.beste}. `}${!a && mis > 0 && mis < R.zwaar * .3 ? `Nog ${mis} pasjes tot de volgende ster. ` : ''}Je krijgt ${prijs.n} sleutels.${prijs.op ? ' ' + veiligT(prijs.op) : ''}</p><div class="pl-acts">${baas ? '<button type="button" class="pl-nee" data-menu>Nummers</button>' : ''}<button type="button" class="${volg ? 'pl-nee' : 'pl-ja'}" data-weer>Nog een keer</button>${volg ? `<button type="button" class="pl-ja" data-volgende="${nr + 1}">Volgende</button>` : ''}</div></div>`;
    if (m || a) geluid.record(); else geluid.koop();
  }
  const veiligT = (s) => String(s).replace(/[<>&]/g, '');

  /* ---------- de lijn met de ander ---------- */
  const zijn = { n: -1, p: 0, r: 0, b: 0, s: 0, f: '', kl: false, e: false, h: 0, hb: 1, nr: 0, t: 9, pl: 0, hier: false }; let zendT = 0, plaagNr = 0, plaagS = 0, plaag = null, startOp = 0, verschil = null, beste = 1e9, pingT = 0, gezienP = 0, hitsA = 0; const rond = (x) => Math.round(x * 1000) / 1000;
  const zend = (dt) => { if (!lijn || (zendT -= dt) > 0) return; const o = { k: 'd', n: ronde, f: fase, nr, nv: niv, kl: klaarA, p: R ? R.punten : 0, r: R ? R.reeks : 0, b: R ? R.beste : 0, s: R ? R.ster : 0, e: fase === 'eind' || fase === 'uitslag', h: hits, hb: hitB, pl: plaagNr, ps: plaagS, st: baas ? startOp : 0, w: wilWeer, m: rond(sfeer()) }; if (lijn.snel(o) !== false) zendT = fase === 'speel' ? 1 / 8 : .4; else { lijn.stuur(o); zendT = fase === 'speel' ? .34 : .7; } if (dt === 9) lijn.stuur(o); };
  function binnen(o) {
    if (dood || !lijn || !o || typeof o !== 'object') return; const nu = performance.now();
    if (o.k === 't' && Number.isFinite(o.a)) { const u = { k: 'u', a: o.a, b: nu }; if (lijn.snel(u) === false) lijn.stuur(u); return; } if (o.k === 'u' && Number.isFinite(o.a) && Number.isFinite(o.b)) { const reis = nu - o.a; if (reis >= 0 && reis < beste + 4) { beste = Math.min(beste, reis); verschil = (o.a + nu) / 2 - o.b; } return; }   // verschil = mijn klok min die van de ander
    if (o.k !== 'd' || ![o.n, o.nr, o.p, o.r].every(Number.isFinite) || !NUMMERS[o.nr]) return; const oud = zijn.pl; Object.assign(zijn, { n: o.n, p: klem(o.p, 0, 1e5), r: Math.max(0, o.r), b: Math.max(0, o.b | 0), s: klem(o.s | 0, 0, 3), f: String(o.f), kl: !!o.kl, e: !!o.e, h: o.h | 0, hb: klem(o.hb | 0, 0, 2), nr: o.nr, t: 0, pl: o.pl | 0, hier: true, m: klem(+o.m || 0) });
    if (!baas) { if (o.f === 'menu' && fase === 'uitslag' && o.n >= ronde) { nr = o.nr; menu(); } else if (fase === 'menu' && o.nr !== nr) { nr = o.nr; menu(); } if (o.f !== 'menu' && o.n > ronde && fase !== 'speel') { if (fase === 'ijk') ijkS = null; nr = o.nr; begin(o.n); } if (o.n === ronde && Number.isFinite(o.st)) startOp = o.st; }
    else if (o.w === ronde && fase === 'uitslag' && ronde > 0) begin();
    if (o.n === ronde && fase === 'speel' && zijn.pl > gezienP) { gezienP = zijn.pl; if (P.eind - t > 4 && t > P.start) plagen(Object.keys(PLAAGT)[klem(o.ps | 0, 0, 3)]); } else if (o.n !== ronde || oud > zijn.pl) gezienP = o.n === ronde ? Math.min(gezienP, zijn.pl) : 0;
  }
  function plagen(soort) {
    plaag = { soort, t: 4.2 }; geluid.piep(3, 1); zin(`${veilig(lijn.namen[1 - mij])} plaagt je!`, { confetti: 'Confetti!', mist: 'Mist op de baan.', wiebel: 'De banen wiebelen.', reus: 'Reuzenstenen!' }[soort], 1.6); if (soort === 'mist') $('.dn-mist').classList.add('aan');
    if (soort === 'confetti') { const v = $('.dn-snippers'), n = rustig ? 14 : 44; v.innerHTML = Array.from({ length: n }, (_, i) => `<div class="dn-snip" style="left:${Math.random() * 100}%;background:${['#ff4f9a', '#ffc21f', '#22b8ff', '#6fd34a', '#fff'][i % 5]};--dx:${Math.random() * 120 - 60}px;--r:${Math.random() * 900 - 450}deg;animation-duration:${1.8 + Math.random() * 1.8}s;animation-delay:${Math.random() * 1.1}s"></div>`).join(''); }
  }
  function anderWeg() { if (!lijn || dood) return; const n = veilig(lijn.namen[1 - mij]); lijn = null; baas = true; $('.dn-ander').hidden = true; if (fase === 'menu') { ctx.roep(`${n} is weg`, 1500); ruimAnder(); menu(); return; } if (fase === 'uitslag') { ruimAnder(); const k = kast.querySelector('[data-weer]'); if (k) { k.disabled = false; k.textContent = 'Nog een keer'; } return; } zin(`${n} is weg`, 'Je danst gewoon door.', 2.6); ruimAnder(); if (fase === 'laad' && klaarA) start_(-1); }
  if (lijn) { lijn.op(binnen); lijn.weg(anderWeg); }
  function lijnStap(dt) {
    if (!lijn) return; zijn.t += dt; zend(dt); if ((pingT -= dt) < 0) { pingT = verschil === null ? .25 : fase === 'speel' ? 4 : 1; const u = { k: 't', a: performance.now() }; if (lijn.snel(u) === false) lijn.stuur(u); }
    if (fase === 'laad' && klaarA && lijn) {
      if (baas) { if (!startOp && (zijn.n === ronde && zijn.kl || tijd - laadT > 12)) { startOp = Math.round(performance.now() + 2600); zend(9); } if (startOp) start_((performance.now() - startOp) / 1000); }
      else if (startOp && (verschil !== null || tijd - laadT > 5)) start_((performance.now() - (startOp + (verschil || 0))) / 1000);
    }
  }

  /* ---------- robot voor de tests: speelt mee met een vaste of willekeurige fout ---------- */
  let robotL = [], robotI = 0; function robotKlaar() { const u = robot; robotL = beurten(pasjes, (q) => u.mis && Math.random() < u.mis ? null : (u.fout || 0) + (u.spreid ? (Math.random() + Math.random() + Math.random() - 1.5) * 1.6 * u.spreid : 0)); robotI = 0; }
  function robotStap(tt) { while (robotI < robotL.length && robotL[robotI].t <= tt) { const g = robotL[robotI++]; R.stap(g.t - .001); g.doe(R); } }

  /* ---------- per beeld ---------- */
  let telW = -1; function speelStap(dt) {
    const nu = sp.nu(); t = nu - L; if (robot) robotStap(t); R.stap(t - bij - .02); if (dofT > 0 && (dofT -= dt) <= 0) sp.melodie(1);
    // zonder geluid telt het beeld af; met geluid hoor je de tikken ook
    const af = P.start - t, n = Math.ceil(af / P.tel); if (af > 0 && n <= 4 && n !== telW) { telW = n; if (n <= 3) ctx.roep(String(n), P.tel * 900); } else if (af <= 0 && telW !== 0) { telW = 0; ctx.roep('Dansen!', 700); }
    for (let i = eersteO; i < R.N.length; i++) { const q = R.N[i]; if (q.t > t + KIJK[niv]) break; eersteO = i + 1; if (!geleerd.has(q.soort)) { geleerd.add(q.soort); zin(...LET[q.soort], 3.2); } }
    zeg($('.dn-top span'), getal(R.punten)); const d = R.deel; $('.dn-lat u').style.transform = `scaleX(${klem(d).toFixed(3)})`; latI.forEach((e, i) => { const aan = d >= STER[i] - 1e-9; if (aan && !e.classList.contains('aan')) { e.classList.add('aan'); geluid.sleutel(4 + i * 3); ctx.roep(i === 2 ? 'Drie sterren!' : i ? 'Twee sterren!' : 'Een ster!', 1000); } });
    const deel = klem((t - P.start) / (P.eind - P.start)); while (curve.length < 24 && deel >= (curve.length + 1) / 24) { curve.push(R.punten); if (schim && curve.length % 6 === 0 && curve.length < 24) { const v = R.punten - schim[curve.length - 1]; if (Math.abs(v) > 300) zin(v > 0 ? `${getal(v)} voor` : `${getal(-v)} achter`, 'op je eigen record', 1.7); } }
    if (lijn) { const e = $('.dn-ander'); zeg(e.children[0], veilig(lijn.namen[1 - mij])); zeg(e.children[1], getal(zijn.n === ronde ? zijn.p : 0)); zeg(e.children[2], zijn.n === ronde && zijn.r > 3 ? `${zijn.r} op rij` : ''); const w = zijn.n === ronde ? Math.sign(R.punten - zijn.p) : 0; e.classList.toggle('voor', w < 0); if (w && w !== voorW) { if ((voorT += dt) > 1.2) { if (voorW) ctx.roep(w > 0 ? 'Jij staat voor!' : `${veilig(lijn.namen[1 - mij])} haalt je in!`, 1000); voorW = w; voorT = 0; } } else voorT = 0; }
    if (t > P.eind + .15 && R.klaar) eind();
  }
  let eersteO = 0;
  function stap(dt) {
    tijd += dt; sp.stap(dt); if (zinT > 0 && (zinT -= dt) <= 0) $('.dn-spel .dn-zin').classList.add('weg'); lijnStap(dt); if (fase === 'laad') { eersteO = 0; telW = -1; if (!klaarA && tijd % 1 < dt) zinT = 2; }
    if (fase === 'ijk') ijkStap(); if (fase === 'menu') { if (sp.loopt) { t = sp.nu() - (IJ().g || 0); if (t > proefTot - .15) proef(); } else t += dt; } else if (fase === 'speel') speelStap(dt);
    else if (fase === 'eind') { eindT += dt; t += dt; if (lijn && !ikKlaar && (zijn.e && zijn.n === ronde || eindT > 3.5)) { ikKlaar = true; const w = zijn.n === ronde ? Math.sign(R.punten - zijn.p) : 1; if (w >= 0) { ik.klaar('juich'); beeld.vier(40); } if (ander) ander.d.klaar(w <= 0 ? 'juich' : 'hallo'); if (w < 0) ik.klaar('hallo'); } if (eindT > (lijn ? ikKlaar ? 1 : 9 : 0) + 2.3 && (!lijn || ikKlaar)) uitslag(); if (Math.random() < dt * 1.5) beeld.vier(8); } else if (fase !== 'pauze') t += dt;
    if (fase !== 'eind' && fase !== 'uitslag') ikKlaar = false;
    if (plaag) { plaag.t -= dt; if (plaag.t <= 0) { if (plaag.soort === 'mist') $('.dn-mist').classList.remove('aan'); plaag = null; } }
    const b = (t - P.start) / P.tel, muziek = fase === 'speel' ? t > 0 : fase === 'menu' || fase === 'eind' || fase === 'uitslag', E = fase === 'menu' ? .55 : fase === 'ijk' ? .25 : fase === 'uitslag' ? .7 : sfeer(), l = DANSEN[nummer().id], maat = P.st / 4;
    // zonder raak pasje danst hij rustiger, op een lange reeks voluit
    const fut = fase === 'speel' ? klem(.35 + R.sfeer * .8) : fase === 'laad' ? .3 : 1, bd = fase === 'ijk' ? 0 : Math.max(-4, b); houder.scale.setScalar(maatIk); houder.position.set(PLEK.x + (lijn ? -.88 : 0), mijY, PLEK.z + DANS.z); ik.stap(dt, l, bd, { maat, fut, bek: fase === 'speel' && R.reeks > 24 });
    if (ander) { if (zijn.h !== hitsA) { hitsA = zijn.h; ander.d.accent(zijn.hb); } ander.h.scale.setScalar(ander.m); ander.h.position.set(PLEK.x + .88, mijY, PLEK.z + DANS.z); ander.d.stap(dt, l, bd, { maat, fut: fase === 'speel' ? klem(.35 + (zijn.m || .3) * .8) : 1 }); }
    beeld.stap(dt, b, E, muziek); const kijk = KIJK[niv], pl = plaag ? klem(plaag.t * 2) * klem((4.2 - plaag.t) * 2) : 0, wb = plaag && plaag.soort === 'wiebel' ? pl : 0, banen = fase === 'speel' || fase === 'pauze' || fase === 'eind';
    if (banen) { let e = 0; while (e < R.N.length && R.N[e].t + R.N[e].duur < t - .4) e++; beeld.stenenZet(R.N, e, t, kijk, { reus: plaag && plaag.soort === 'reus' ? pl : 0, wiebel: wb, b }); } else beeld.stenenZet([], 0, 0, 1); beeld.strepen(banen ? t : -((-t % 100)), kijk, P.tel, P.start, maat);
    return om.set(PLEK.x, PLEK.y, PLEK.z - 4);
  }
  let ikKlaar = false;
  // de camera staat vast: onderin de drie ringen, bovenin de danser. In het menu dichter bij de danser
  function camera(dt) {
    const br = ctx.breed(), spelen = fase === 'speel' || fase === 'laad' || fase === 'pauze' || fase === 'eind'; kijkF = dt ? lerp(kijkF, spelen ? 1 : 0, na(4, dt)) : spelen ? 1 : 0; const a = cam.aspect, k = kijkF * kijkF * (3 - 2 * kijkF), zw = rustig ? 0 : .12 * Math.sin(tijd * .35) * (1 - k);
    // staand: de breedte van de drie banen bepaalt hoe ver de camera weg staat
    const f = br ? 46 : 58, kort = klem((a - .5) * 6), ver = br ? 1 : klem(.49 / a, .8, 1.22) + kort * .22; const x = lerp(br ? 1.9 : 0, 0, k) + zw * 2, y = lerp(br ? 1.9 : 2.0, br ? 3.5 : 3.15 * ver, k), z = lerp(br ? 1.6 : lijn ? 2.7 : 1.9, br ? 3.7 : 2.85 * ver, k), ky = lerp(br ? 1.2 : -.35, br ? .55 : .25 + kort * .3, k), kz = lerp(DANS.z, br ? -2.6 : -2.05, k), kx = lerp(br ? 1.9 : 0, 0, k);
    cam.position.set(PLEK.x + x, PLEK.y + y, PLEK.z + z); cam.lookAt(PLEK.x + kx, PLEK.y + ky, PLEK.z + kz); cam.updateMatrixWorld(); const bw = el.clientWidth || 390, bh = el.clientHeight || 844; cam.fov = f; cam.updateProjectionMatrix();
    for (let i = 0; i < 3; i++) { t1.copy(beeld.plek(i)).project(cam); plekjes[i][0] = (t1.x + 1) / 2 * bw; plekjes[i][1] = (1 - t1.y) / 2 * bh; } return f;
  }
  const api = {
    stick: false, knop: '', eigenStand: true, get vloer() { return mijY; }, stap, camera, menu, begin, pauze, verder, speler: sp, beeld, druk, schuif, los, plekjes, plagen: (s) => plagen(s), get R() { return R; }, get P() { return P; }, get ik() { return ik; },
    kies(o) { if (o.nr !== undefined) nr = o.nr; if (o.niv !== undefined) niv = o.niv; menu(); }, robot(u) { robot = u; if (R && u && fase === 'speel') robotKlaar(); },
    staat: () => ({ fase, nr, niv, ronde, t: rond(t), L, bij: rond(bij), punten: R ? R.punten : 0, reeks: R ? R.reeks : 0, ster: R ? R.ster : 0, sfeer: rond(sfeer()), tel: R ? { ...R.tel } : null, hoort: sp.hoort, ander: lijn ? { ...zijn } : null, verschil, plaag: plaag && plaag.soort, start: startOp }),
    opruimen() { if (dood) return; dood = true; sp.dicht(); for (const [k, f] of [['pointermove', pm], ['pointerup', pu], ['pointercancel', pu], ['keydown', kd], ['keyup', ku], ['blur', allesLos], ['pointerup', wekken], ['touchend', wekken]]) removeEventListener(k, f); el.removeEventListener('pointerdown', wekken); document.removeEventListener('visibilitychange', zicht); ik.opruimen(); houder.scale.setScalar(1); houder.rotation.set(0, 0, 0); ruimAnder(); beeld.opruimen(); }
  };
  P = partituur(nummer()); menu(); return api;
}

// Eilandgolf: minigolf op zwevende banen. Trek de bal naar achteren en laat los. Twee rondes van negen banen, alleen tegen je beste ronde,
// om de beurt op één telefoon, of samen op twee telefoons (ctx.samen). Banen en bal staan in plein-golf-regels.js, het beeld in plein-golf-beeld.js.
const V = new URL(import.meta.url).search, M = await import(new URL('./plein-golf-regels.js' + V, import.meta.url)), { maakBeeld, BALKLEUR, PLEK } = await import(new URL('./plein-golf-beeld.js' + V, import.meta.url));
const { BANEN, DT, R, VMAX, VMIN, MAX_SLAG, maakBal, maakPotje, rond, laagOp, uitslag } = M, RONDE = [['Dagronde', 'Rustig beginnen'], ['Avondronde', 'Een stuk lastiger']];
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, na = (k, dt) => 1 - Math.exp(-dt * k), zacht = (k) => { k = klem(k); return k * k * (3 - 2 * k); };
const veilig = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), stand = (d) => d ? (d > 0 ? '+' : '−') + Math.abs(d) : 'par', FEEST = [0xff4f6a, 0xffc23a, 0x3fb8ff, 0x6ddb5a, 0xc77bff], heel = (x, a, b) => Number.isFinite(x) ? klem(x, a, b) : a;
const HEX = BALKLEUR.map((k) => '#' + k.toString(16).padStart(6, '0'));
// hoe hard bij hoe ver je trekt (0 tot 1): een kort tikje is fijner te doseren
const snelheid = (k) => VMIN + (VMAX - VMIN) * k * (.5 + .5 * k);

export async function eilandgolf(ctx) {
  const { THREE, S, scene, cam, wereld, houder, tol, fig, geluid } = ctx, V3 = THREE.Vector3, el = ctx.eigen(), lijn = ctx.samen || null, ik = lijn && lijn.ik ? 1 : 0, rustig = matchMedia('(prefers-reduced-motion: reduce)').matches, B = maakBeeld({ THREE, S, scene, wereld }), weg = [];
  const bew = () => { const g = ctx.spaar.golfBaan || {}; return { beste: Array.isArray(g.beste) ? g.beste : [], hio: Array.isArray(g.hio) ? g.hio : [], bezig: g.bezig || null }; }, schrijf = (d) => ctx.bewaar({ golfBaan: { ...bew(), ...d } });

  /* ---------- scherm ---------- */
  el.insertAdjacentHTML('beforeend', `<style>.go-vang{position:absolute;inset:0;pointer-events:auto;touch-action:none}.go-zin{position:absolute;left:14px;right:14px;bottom:calc(var(--o) + 18px);margin:0 auto;width:fit-content;max-width:min(360px,calc(100% - 28px));padding:9px 16px;border-radius:16px;background:#101338c4;font-size:16px;font-weight:700;line-height:1.3;text-align:center;pointer-events:none;transition:opacity .2s}.go-zin.uit{opacity:0}.go-kaart{width:100%;border-collapse:separate;border-spacing:3px;margin:12px 0 14px;table-layout:fixed;font-variant-numeric:tabular-nums}.go-kaart th,.go-kaart td{padding:0;height:27px;text-align:center;font-size:15px;font-weight:800;border-radius:8px}.go-kaart th{color:#bcc3ea;font-size:13px;font-weight:600;height:18px}.go-kaart td{background:#8f9cff21}.go-kaart td.nu{box-shadow:inset 0 0 0 2px #fff}.go-kaart .een{background:#ffc83a;color:#2a1600}.go-kaart .on{background:#35b86a}.go-kaart .bo{background:#d8603a}.go-kaart .som{background:none;color:#ffd97a;font-size:17px}.go-wie{display:flex;align-items:center;gap:7px;font-weight:700;font-size:15px}.go-wie i{width:14px;height:14px;border-radius:50%}.go-keus{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 14px}.plein .go-keus button{min-height:92px;padding:12px 10px;border-radius:18px;text-align:left;font-weight:800;font-size:18px;line-height:1.2;box-shadow:inset 0 0 0 2px #ffffff40}.go-keus button span{display:block;margin-top:4px;font-size:14px;font-weight:600;line-height:1.3}.go-keus button:nth-child(1){background:linear-gradient(#3aa0ff,#2f74d8)}.go-keus button:nth-child(2){background:linear-gradient(#8a4ae0,#c8407a)}.go-keus button[aria-pressed=true]{box-shadow:inset 0 0 0 4px #ffd34a}.go-kast .pl-vak p{margin:6px 0 12px}.pl-stand span{white-space:nowrap}.go-hio{position:absolute;left:0;right:0;top:calc(70px + env(safe-area-inset-top));text-align:center;font-size:clamp(40px,13vw,76px);line-height:.98;font-weight:900;letter-spacing:-.03em;color:#ffd83a;pointer-events:none;text-shadow:3px 0 #7a1f8a,-3px 0 #7a1f8a,0 3px #7a1f8a,0 -3px #7a1f8a,2px 2px #7a1f8a,-2px 2px #7a1f8a,2px -2px #7a1f8a,-2px -2px #7a1f8a,0 8px 18px #2a0a4a99;animation:go-hio .7s cubic-bezier(.2,1.8,.4,1)}@keyframes go-hio{from{transform:scale(.2) rotate(-14deg);opacity:0}}@media (min-aspect-ratio:1/1){.go-kast .pl-vak{left:auto;right:var(--r);transform:none;width:min(400px,52%)}.go-hio{top:10px;font-size:54px}.go-keus button{min-height:72px}}@media (prefers-reduced-motion:reduce){.go-hio{animation:none}}</style><div class="go-vang pl-vang" role="application" aria-label="Trek de bal naar achteren en laat los. Ergens anders slepen draait de camera."></div><div class="go-hio" hidden></div><div class="go-zin uit" role="status"></div><div class="go-kast"></div>`);
  const $ = (s) => el.querySelector(s), vang = $('.go-vang'), kast = $('.go-kast'), zinE = $('.go-zin'), hioE = $('.go-hio'); let zinT = ''; const zin = (t) => { if (t === zinT) return; zinT = t; if (t) zinE.textContent = t; zinE.classList.toggle('uit', !t); };

  /* ---------- spelers: elk op een eigen wolkje ---------- */
  fig.pak.rotation.y = 0; const maakPop = (f, g, t) => { const w = B.wolkG.clone(); scene.add(w); return { f, g, t, w, naam: 'Jij', doe: 'wacht', doeT: 0, x: 0, y: 0, z: 0, wx: 0, wy: 0, wz: 0, hop: 0, nieuw: true }; }, sp = [maakPop(fig, houder, tol)]; let f2 = null, huis2 = null, dood = false;
  async function tweede() { f2 = await ((lijn && lijn.figuur) ? lijn.figuur() : ctx.tweede()) || await ctx.tweede(); if (dood) { f2.opruimen(); f2 = null; return; } huis2 = new THREE.Group(); const t = new THREE.Group(); t.position.y = .95; f2.pak.position.y = -.95; f2.pak.rotation.y = 0; t.add(f2.pak); huis2.add(t); scene.add(huis2); const q = maakPop(f2, huis2, t); if (ik) sp.unshift(q); else sp.push(q); const n = lijn ? lijn.namen : (ctx.spaar.namen || []); sp.forEach((s, i) => { s.naam = String((n || [])[i] || ['Geel', 'Blauw'][i]).slice(0, 12); }); }
  const balB = [], vlek = []; const ring = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); weg.push(ring.geometry, ring.material); ring.visible = false; ring.renderOrder = 3; B.G.add(ring);

  /* ---------- toestand ---------- */
  let fase = 'menu', faseT = 0, tijd = 0, r = 0, P = null, baan = BANEN[0][0], bal = [], Kf = 0, rest = 0, wie = 0, log = new Map(), over = false, vinger = null, mik = null, cy = 0, cyD = null, cp = .5, schok = 0, zak = [0, 0], laatste = null, gevierd = 0, uitS = 0, erin = false, wacht = 0, binnen = false, kiest = 0, gedaan = 0, nieuwRecord = false, stopT = 0;
  const T = () => baan.T, duo = () => sp.length > 1, kijkt = () => !!lijn && P && P.beurt !== ik, b0 = () => bal[wie].b, naam = (s) => lijn && s === ik ? 'Jij' : sp[s].naam, zet = (f) => { fase = f; faseT = 0; };
  const proef = { bal: null, baan: null };
  function vooruit(s, k, vx, vz, meter = 6) {   // het begin van de baan, met dezelfde som als de echte slag
    if (proef.baan !== baan) { proef.baan = baan; proef.bal = maakBal(baan); } const p = proef.bal, b = bal[s].b, l = []; p.zet(b.x, b.y, b.z); p.sla(k, vx, vz); let af = 0, x = b.x, z = b.z; for (let i = 0; i < 260 && af < meter && l.length < 24; i++) { p.stap(); if (p.b.st !== 'rol') break; const d = Math.hypot(p.b.x - x, p.b.z - z); if (d > .3) { af += d; x = p.b.x; z = p.b.z; l.push([x, p.b.y, z]); } } return l;
  }

  /* ---------- het menu ---------- */
  function menu() {
    zet('menu'); r = kiest; B.zetBaan(baan = BANEN[r][0], r); nieuweBal(); const best = bew().beste, bz = !lijn && bew().bezig, kan = bz && BANEN[bz.r] && bz.nr > 0 && bz.nr < 9 && Array.isArray(bz.slagen); if (lijn && ik) { zin(`${sp[0].naam} kiest een ronde`); return; }
    kast.innerHTML = `<div class="pl-vak"><h2>Eilandgolf</h2><p>Trek de bal naar achteren en laat los. Haal de vlag in zo min mogelijk slagen.</p><div class="go-keus">${RONDE.map(([n, w], i) => `<button type="button" data-r="${i}" aria-pressed="${i === r}">${n}<span>${best[i] ? `Beste: ${best[i].som} slagen` : w}</span></button>`).join('')}</div><div class="pl-acts">${lijn ? '<button type="button" class="pl-ja" data-n="1">Spelen</button>' : `<button type="button" class="pl-nee" data-n="2">Met z’n tweeën</button>${kan ? '<button type="button" class="pl-nee" data-n="1">Opnieuw</button>' : '<button type="button" class="pl-ja" data-n="1">Spelen</button>'}`}</div>${kan ? `<div class="pl-acts" style="margin-top:10px"><button type="button" class="pl-ja" data-n="3">Verder met baan ${bz.nr + 1}, ${RONDE[bz.r][0].toLowerCase()}</button></div>` : ''}</div>`;
    kast.onclick = async (e) => { const q = e.target.closest('button'); if (!q || fase !== 'menu') return; geluid.wek(); if (q.dataset.r) { geluid.stap(); if (+q.dataset.r === r) return; kiest = +q.dataset.r; return menu(); } geluid.poort(); kast.onclick = null; const n = q.dataset.n; if (n === '2') { q.textContent = 'Even klaarzetten…'; await tweede(); if (dood) return; } kast.innerHTML = ''; if (n === '3') begin(bz.r, bz); else begin(r); };
  }
  function begin(n, verder = null) { r = n; P = maakPotje(BANEN[r], sp.length); if (verder) { P.nr = verder.nr; P.slagen[0] = BANEN[r].map((_, i) => i < verder.nr ? heel(verder.slagen[i], 1, 8) : 0); } kast.innerHTML = ''; zin(''); nieuweBaan(); if (lijn) stuur(); }
  function nieuweBal() { bal = sp.map(() => maakBal(baan)); if (sp.length > 1) bal.forEach((q, i) => { const x = baan.tee[0] + (i ? .45 : -.45); q.zet(x, laagOp(baan.lagen[0], x, baan.tee[1])[1], baan.tee[1]); }); while (balB.length < sp.length) { balB.push(B.maakBalBeeld(BALKLEUR[balB.length])); vlek.push(B.maakVlek()); } wie = 0; zak = sp.map(() => 0); balB.forEach((q) => q.voel('blij', 0)); }
  function nieuweBaan() { baan = BANEN[r][P.nr]; B.zetBaan(baan, r); Kf = 0; rest = 0; laatste = null; mik = vinger = null; erin = false; proef.baan = null; nieuweBal(); wie = P.beurt; cy = 0; cyD = null; cp = .5; hioE.hidden = true; kast.innerHTML = ''; sp.forEach((q) => { q.doe = 'wacht'; q.nieuw = true; }); zet('intro'); ctx.roep(baan.naam, 1900); geluid.poort(); }
  function naarMik() { const was = wie; wie = P.beurt; mik = vinger = null; zet('mik'); const b = b0(); cyD = P.slagen[wie][P.nr] ? Math.atan2(baan.cup[0] - b.x, b.z - baan.cup[1]) : 0; if (duo() && (was !== wie || !P.n)) { ctx.roep(lijn ? (wie === ik ? 'Jij bent!' : `${sp[wie].naam} is aan de beurt`) : `${sp[wie].naam} is aan de beurt`, 1200); if (!lijn || wie === ik) geluid.stap(); } sp.forEach((q) => { q.doe = 'wacht'; }); if (duo() && was !== wie) sprongCam = true; }
  let sprongCam = false;

  /* ---------- slaan ---------- */
  function sla(k, vx, vz) { const q = bal[wie]; Kf = k; rest = 0; q.sla(k, vx, vz); balB[wie].plet(-.35); zet('rol'); mik = null; const v = Math.hypot(vx, vz) / VMAX; geluid.klap2(); if (v > .55) geluid.plof(false); wereld.vonk(Math.round(6 + v * 14), PLEK.x + q.b.x, PLEK.y + q.b.y + .1, PLEK.z + q.b.z, { kleur: 0xffffff, spreid: 2 + 2 * v, op: 1.5 + v * 2, maat: .07, duur: .5 }); sp[wie].hop = .5; }
  function eigenSlag(vx, vz) { const k = Math.floor(Kf) % T(), a = rond(vx), c = rond(vz); log.set(P.n, { k, vx: a, vz: c, e: null }); sla(k, a, c); if (lijn) stuur(); }
  // alles wat de bal meemaakt: geluid, gezicht en vonken
  const HAP = { trom: 1, molen: 1, balk: 1, slinger: 1, slak: 1, jong: 1 };
  function meld(w, x) {
    const b = b0(), q = balB[wie], v = (n, o) => wereld.vonk(n, PLEK.x + b.x, PLEK.y + b.y + R, PLEK.z + b.z, o);
    if (w === 'muur') { if (x > 1.4) { q.voel('au', .22); q.plet(klem(x / 14, .1, .6)); } if (x > 5) v(5, { kleur: 0xffe0a0, spreid: 2, op: 1.5, maat: .05, duur: .35 }); geluid.bel(klem(Math.round(x * 1.4), 0, 14) - 12); }
    else if (w === 'trom') { B.raakTrom(x); geluid.trom(.9); geluid.boing(0); q.voel('wauw', .4); q.plet(.5); v(8, { kleur: 0xffc84a, kracht: 1.5, spreid: 3, op: 3, maat: .06 }); }
    else if (w === 'boing') { B.raakKussen(x); geluid.boing(1); q.voel('wauw', 1); q.plet(-.7); v(14, { kleur: 0xff9ac0, kracht: 1.4, spreid: 3, op: 4, maat: .08 }); schok = .2; }
    else if (w === 'hap') { geluid.trom(.3); if (b.st === 'kanon') { B.kanonLaad(); ctx.roep('Drie, twee…', 700); } else geluid.salto(); }
    else if (w === 'boem') { B.kanonSchiet(); geluid.dreun(); geluid.plof(true); schok = .8; q.voel('wauw', 1.4); FEEST.forEach((kleur) => v(6, { kleur, kracht: 1.3, spreid: 4, op: 7, maat: .1, duur: .8 })); ctx.roep('Boem!', 800); }
    else if (w === 'floep') { geluid.salto(); q.voel('juich', .6); q.plet(-.4); v(10, { kleur: 0xc0f0ff, spreid: 3, op: 2 }); }
    else if (w === 'land') { geluid.land(); q.plet(klem(x / 12, .2, .8)); v(6, { kleur: 0xd8ffc0, spreid: 2, op: 1.6, maat: .06, duur: .4 }); }
    else if (w === 'rand') { geluid.tik(); q.voel('bang', .8); ctx.roep('Net te hard!', 900); }
    else if (w === 'slak' || w === 'jong') { B.raakDing(w, b.x, b.z); geluid.piep(w === 'slak' ? 1 : 6, 2); q.voel('au', .4); q.plet(.4); }
    else if (HAP[w]) { geluid.klap2(); geluid.trom(.2); q.voel('au', .4); q.plet(.5); v(8, { kleur: 0xffe0a0, spreid: 3, op: 2, maat: .06 }); }
    else if (w === 'weg') { geluid.weg(); q.voel('bang', 2); }
  }
  function stapBal(dt) {
    rest = Math.min(rest + dt, .1); const q = bal[wie], b = q.b, vlug = lijn && log.has(P.n + 1);   // loopt hij ver achter op de ander, dan rekent hij alles in één keer uit
    const klaar = () => b.st === 'in' || b.st === 'weg' || b.st === 'stil'; let n = 0; while (!klaar() && (vlug ? n++ < 5000 : rest >= DT)) { rest -= DT; b.ev.length = 0; q.stap(); if (!vlug) for (const e of b.ev) meld(e[0], e[1]); } Kf = b.k; if (vlug) rest = 0; if (klaar()) eindSlag();
  }
  function eindSlag() {
    const q = bal[wie], b = q.b, w = log.get(P.n); if (kijkt()) { if (!w || !w.e) { if (faseT > 25) stopSamen('De ander is gestopt'); return; } const [x, y, z, st] = w.e; b.x = x; b.y = y; b.z = z; b.st = ['stil', 'in', 'weg'][st]; } else if (w) w.e = [b.x, b.y, b.z, b.st === 'in' ? 1 : b.st === 'weg' ? 2 : 0];
    uitS = P.nr; laatste = b.st; erin = b.st === 'in'; const s = wie, wat = P.geslagen(erin), n = P.slagen[s][P.nr]; gedaan = wat === 'baan' ? 1 : 0; if (lijn && s === ik) stuur();
    if (erin) { gevierd = n === 1 ? 3.8 : 2; zet('vier'); balB[s].voel('juich', 9); sp[s].doe = 'juich'; sp.forEach((p, i) => { if (i !== s) p.doe = n === 1 ? 'juich' : 'wacht'; }); const x = PLEK.x + baan.cup[0], y = PLEK.y + baan.cupY + .2, z = PLEK.z + baan.cup[1]; geluid.koop(); geluid.trom(.6);
      if (n === 1) { hioE.innerHTML = 'Hole-<br>in-één!'; hioE.hidden = false; geluid.record(); geluid.turbo(); [0, 4, 7, 12, 16, 19, 24].forEach((t, i) => geluid.bel(t, .5 + i * .11)); schok = .7; FEEST.forEach((kleur) => wereld.vonk(16, x, y, z, { kleur, kracht: 1.6, spreid: 5, op: 11, zw: 8, maat: .12, duur: 1.8 })); if (!lijn || s === ik) { const h = bew().hio, id = r * 9 + P.nr; if (!h.includes(id)) schrijf({ hio: [...h, id] }); } }
      else { geluid.sleutel(4); geluid.sleutel(7); ctx.roep(uitslag(n, baan.par), 1700); FEEST.slice(0, n <= baan.par ? 5 : 2).forEach((kleur) => wereld.vonk(8, x, y, z, { kleur, kracht: 1.4, spreid: 3, op: 7, maat: .09, duur: 1 })); }
    } else if (b.st === 'weg') { gevierd = 1.1; zet('weg'); sp[s].doe = 'sip'; ctx.roep(n >= MAX_SLAG ? 'Acht slagen, genoeg!' : 'Oeps, eraf!', 1200); }
    else { const d = Math.hypot(b.x - baan.cup[0], b.z - baan.cup[1]); gevierd = n >= MAX_SLAG ? 1.5 : .55; zet('na'); if (n >= MAX_SLAG) { ctx.roep('Acht slagen, genoeg!', 1500); sp[s].doe = 'sip'; geluid.weg(); } else if (d < 1.5) { ctx.roep('Bijna!', 800); sp[s].doe = 'juich'; balB[s].voel('bang', .8); } }
  }
  function verder() { if (fase === 'weg') { bal[wie].terug(); const b = b0(); wereld.vonk(12, PLEK.x + b.x, PLEK.y + b.y + .3, PLEK.z + b.z, { kleur: 0xffffff, spreid: 2, op: 2 }); geluid.sprong(); balB[wie].plet(-.6); } if (gedaan) { gedaan = 0; kaart(); } else naarMik(); }

  /* ---------- de scorekaart na elke baan ---------- */
  const vakje = (n, par, nu) => `<td class="${n ? n === 1 ? 'een' : n < par ? 'on' : n > par ? 'bo' : '' : ''}${nu ? ' nu' : ''}">${n || ''}</td>`, tabel = () => `<table class="go-kaart"><tr>${P.rij.map((_, i) => `<th>${i + 1}</th>`).join('')}<th></th></tr>${P.slagen.map((s, j) => `${duo() ? `<tr><td colspan="10" style="background:none;height:22px"><span class="go-wie"><i style="background:${HEX[j]}"></i>${veilig(naam(j))}</span></td></tr>` : ''}<tr>${s.map((n, i) => vakje(n, P.rij[i].par, i === P.nr)).join('')}<td class="som">${P.som(j)}</td></tr>`).join('')}</table>`;
  const tegen = (s) => P.slagen[s].reduce((a, n, i) => a + (n && (i < P.nr || P.klaar[s]) ? n - P.rij[i].par : 0), 0);
  function kaart() {
    zet('kaart'); mik = null; hioE.hidden = true; const s = lijn ? ik : 0, n = P.slagen[s][P.nr], klaar = P.nr === 8, mijn = P.som(s), b = bew().beste[r]; let regel = duo() ? (P.som(0) === P.som(1) ? 'Het staat gelijk.' : `${naam(P.som(0) < P.som(1) ? 0 : 1)} ${lijn && (P.som(0) < P.som(1) ? 0 : 1) === ik ? 'staat' : 'staat'} ${Math.abs(P.som(0) - P.som(1))} voor.`) : `Je staat op ${stand(tegen(0))}.`;
    if (!duo() && b && Array.isArray(b.per)) { const d = b.per.slice(0, P.nr + 1).reduce((x, y) => x + y, 0) - mijn; regel = d > 0 ? `Je ligt ${d} voor op je beste ronde.` : d < 0 ? `Je beste ronde ligt ${-d} voor.` : 'Precies gelijk met je beste ronde.'; }
    if (!duo()) schrijf({ bezig: klaar ? null : { r, nr: P.nr + 1, slagen: P.slagen[0] } }); if (klaar) return einde();
    kast.innerHTML = `<div class="pl-vak"><h2>${duo() ? `Baan ${P.nr + 1} klaar` : uitslag(n, baan.par)}</h2><p>${veilig(regel)}</p>${tabel()}<div class="pl-acts"><button type="button" class="pl-ja">Volgende baan</button></div></div>`; kast.onclick = (e) => { if (e.target.closest('button')) { geluid.wek(); volgende(); } }; if (n <= baan.par) geluid.koop();
  }
  function volgende() { if (fase !== 'kaart' || over) return; kast.onclick = null; kast.innerHTML = ''; P.volgende(); nieuweBaan(); if (lijn) stuur(); }
  function einde() {
    over = true; zet('over'); zin(''); const s = lijn ? ik : 0, som = P.som(s), par = P.par(), hio = P.slagen[s].filter((n) => n === 1).length, oud = bew().beste[r];
    if (!duo() || lijn) { if (!oud || som < oud.som) { nieuwRecord = !!oud; const l = [0, 1].map((i) => bew().beste[i] || null); l[r] = { som, per: [...P.slagen[s]] }; schrijf({ beste: l }); } if (!ctx.spaar.golf || som < ctx.spaar.golf) ctx.bewaar({ golf: som }); }
    const munt = Math.round(klem(14 + (par - som) * 1.5 + hio * 5, 8, 40)), H = hio ? ` ${hio === 1 ? 'Eén hole-in-één' : `${hio} keer een hole-in-één`}!` : ''; kast.innerHTML = ''; geluid.record();
    if (!duo()) { sp[0].doe = 'juich'; return ctx.klaar({ kop: nieuwRecord ? 'Nieuw record!' : som <= par ? 'Knap gespeeld!' : 'Ronde klaar!', tekst: `${som} slagen, par is ${par}.${oud && !nieuwRecord ? ` Je beste is ${Math.min(som, oud.som)}.` : ''}${H}`, sleutels: munt, gewonnen: som <= par, wacht: 1200 }); }
    const [a, b] = [P.som(0), P.som(1)], w = a === b ? -1 : a < b ? 0 : 1; sp.forEach((q, i) => { q.doe = w < 0 || i === w ? 'juich' : 'sip'; }); ctx.klaar({ kop: w < 0 ? 'Gelijkspel!' : lijn && w === ik ? 'Jij wint!' : `${sp[w].naam} wint!`, tekst: `${naam(0)}: ${a} slagen, ${naam(1)}: ${b} slagen.${lijn ? H : ''}`, sleutels: Math.min(40, munt + (lijn && w === ik ? 10 : 0)), gewonnen: lijn ? w === ik : true, wacht: 1200 });
  }

  /* ---------- samen op twee telefoons: elke seconde al je slagen van deze en de vorige baan, dus een gemist bericht is niet erg. Wie slaat stuurt ook waar hij uitkwam ---------- */
  let zendT = 0, mikT = 0, gehoord = 0, verMik = null; const vol = (v) => [v.k, v.vx, v.vz, v.e || 0];
  function stuur() { if (!lijn || dood) return; lijn.stuur({ go: 1, r: P && !ik ? r : -1, s: P ? [...log].filter(([n, v]) => v.mijn !== false && n > P.n - 18).map(([n, v]) => [n, ...vol(v)]) : [], m: fase === 'mik' && !kijkt() && P ? [P.n, 0, 0, 0, Math.floor(Kf) % T()] : 0 }); }
  function stuurMik() { const m = { go: 1, m: [P.n, rond(mik ? mik.x : 0), rond(mik ? mik.z : 0), rond(mik ? mik.k : 0), Math.floor(Kf) % T()] }; if (!lijn.snel || !lijn.snel(m)) lijn.stuur(m); }
  function stopSamen(kop) { if (over || dood) return; over = true; zet('over'); kast.innerHTML = ''; zin(''); ctx.klaar({ kop, tekst: P ? `Jij deed ${P.som(ik)} slagen.` : 'Het potje gaat niet door.', sleutels: 5 + (P ? Math.min(10, P.nr * 2) : 0), wacht: 300 }); }
  if (lijn) {
    lijn.op((m) => { if (dood || !m || m.go !== 1) return; gehoord = tijd; if (ik && !P && (m.r === 0 || m.r === 1) && sp.length > 1) begin(m.r);
      if (Array.isArray(m.s)) for (const q of m.s.slice(0, 20)) { if (!Array.isArray(q) || !Number.isInteger(q[0]) || q[0] < 0 || q[0] > 200) continue; const w = log.get(q[0]); if (w && w.mijn !== false) continue; const e = Array.isArray(q[4]) && [0, 1, 2].every((i) => Number.isFinite(q[4][i])) ? [heel(q[4][0], -40, 40), heel(q[4][1], -60, 40), heel(q[4][2], -60, 20), Math.floor(heel(q[4][3], 0, 2))] : null; if (!w) log.set(q[0], { mijn: false, k: Math.floor(heel(q[1], 0, 1e4)), vx: heel(q[2], -14, 14), vz: heel(q[3], -14, 14), e }); else if (e) w.e = e; }
      if (Array.isArray(m.m) && Number.isInteger(m.m[0])) verMik = { n: m.m[0], x: heel(m.m[1], -1, 1), z: heel(m.m[2], -1, 1), k: heel(m.m[3], 0, 1), kl: heel(m.m[4], 0, 1e4), t: tijd }; });
    lijn.weg(() => { if (sp.length > 1) stopSamen('De ander is weg'); else wacht = -1; });
  }

  /* ---------- vinger: vanaf de bal trekken is mikken, ergens anders draait de camera ---------- */
  const straal = new THREE.Raycaster(), vlakB = new THREE.Plane(new V3(0, 1, 0), 0), t1 = new V3(), t2 = new V3(), nx = new THREE.Vector2(), opScherm = (b) => { t1.set(PLEK.x + b.x, PLEK.y + b.y + R, PLEK.z + b.z).project(cam); const q = vang.getBoundingClientRect(); return [q.left + (t1.x + 1) / 2 * q.width, q.top + (1 - t1.y) / 2 * q.height, q]; };
  const mag = () => fase === 'mik' && !kijkt() && !over;
  function richt(e) {
    const v = vinger, b = b0(), [bx, by, q] = opScherm(b), dx = e.clientX - v.x, dy = e.clientY - v.y, l = Math.hypot(dx, dy); if (l < 14) { mik = null; return; }
    // is er die kant op minder plek op het scherm, dan is een kortere trek al genoeg voor volle kracht
    const ux = dx / l, uy = dy / l, ruim = Math.min(ux > 0 ? (q.right - 10 - v.x) / ux : ux < 0 ? (q.left + 10 - v.x) / ux : 1e9, uy > 0 ? (q.bottom - 18 - v.y) / uy : uy < 0 ? (q.top + 18 - v.y) / uy : 1e9), max = klem(ruim, 80, 175), k = klem((l - 10) / (max - 10)); if (l > max * 1.12) { const o = l - max * 1.12; v.x += ux * o; v.y += uy * o; }
    // de richting over de grond, zoals je hem op het scherm ziet
    nx.set((bx + dx - q.left) / q.width * 2 - 1, 1 - (by + dy - q.top) / q.height * 2); straal.setFromCamera(nx, cam); vlakB.constant = -(PLEK.y + b.y + R); let X, Z; if (straal.ray.intersectPlane(vlakB, t2)) { X = t2.x - PLEK.x - b.x; Z = t2.z - PLEK.z - b.z; } else { X = straal.ray.direction.x; Z = straal.ray.direction.z; } const d = Math.hypot(X, Z) || 1; const oud = mik ? mik.k : 0; mik = { x: -X / d, z: -Z / d, k }; if (Math.floor(oud * 8) !== Math.floor(k * 8)) geluid.stap();
  }
  vang.addEventListener('pointerdown', (e) => {
    geluid.wek(); e.preventDefault(); if (fase === 'intro' && faseT > .3) { faseT = 9; return; } if (fase === 'vier' && faseT > 1) faseT = 9; if (vinger || !P || over) return; try { vang.setPointerCapture(e.pointerId); } catch (x) { /* mag */ }
    const [x, y] = opScherm(b0()), dicht = Math.hypot(e.clientX - x, e.clientY - y) < 74; vinger = { id: e.pointerId, x: e.clientX, y: e.clientY, wat: mag() && dicht ? 'mik' : 'kijk', ver: 0 }; if (vinger.wat === 'mik') { balB[wie].plet(.25); geluid.stap(); }
  });
  vang.addEventListener('pointermove', (e) => { const v = vinger; if (!v || v.id !== e.pointerId) return; if (v.wat === 'mik') { if (mag()) richt(e); return; } const dx = e.clientX - v.x, dy = e.clientY - v.y; v.x = e.clientX; v.y = e.clientY; v.ver += Math.abs(dx) + Math.abs(dy); cy -= dx * .0065; cyD = null; cp = klem(cp + dy * .004, .28, 1.15); });
  const los = (e, slaat) => { const v = vinger; if (!v || v.id !== e.pointerId) return; vinger = null; if (v.wat !== 'mik') return; const m = mik; mik = null; if (!slaat || !m || !mag()) { if (slaat && !m && mag()) ctx.roep('Trek verder', 700); return; } const s = snelheid(m.k); eigenSlag(m.x * s, m.z * s); };
  vang.addEventListener('pointerup', (e) => los(e, true)); for (const n of ['pointercancel', 'lostpointercapture']) vang.addEventListener(n, (e) => los(e, false));

  /* ---------- waar je personage staat: naast de baan, een stukje vooruit, zo dat hij in beeld is en niets verbergt ---------- */
  const vrij = (x, z) => { let d = 9; for (const l of baan.lagen) d = Math.min(d, laagOp(l, x, z)[0]); for (const m of baan.beweegt || []) d = Math.min(d, Math.hypot(x - m.x, z - m.z) - (m.soort === 'slinger' ? 3 : 2.2)); return d; };
  function zoekPlek(s) {
    const q = sp[s], kant = s ? 1 : -1, bij = fase === 'vier' || fase === 'kaart' || fase === 'over' || fase === 'menu', b = bij && fase !== 'menu' ? { x: baan.cup[0], y: baan.cupY, z: baan.cup[1] } : b0(), sx = Math.sin(cy), cz = -Math.cos(cy); if (bij) { const f = fase === 'menu' ? 1.5 : 1.9, o = fase === 'menu' ? (duo() ? 1.1 : 1.0) : duo() ? 1.25 : 1; q.wx = b.x + sx * f - cz * kant * o; q.wz = b.z + cz * f + sx * kant * o; q.wy = b.y + .32; return; }
    const as = Math.tan((ctx.breed() ? 21 : 28) * Math.PI / 180) * vang.clientWidth / (vang.clientHeight || 1); let best = null, bw = 1e9;
    for (const k of [kant, -kant]) for (const f of [7.5, 9, 6, 10.5, 4.6]) { const br = as * (f * .93 + 7.3) - .95; for (const o of [1.9, 2.3, 2.7, 3.2, 3.8]) { const x = b.x + sx * f - cz * k * o, z = b.z + cz * f + sx * k * o, v = vrij(x, z), w = (v < .5 ? (.7 - v) * 7 : v < .95 ? .4 : 0) + Math.max(0, o - br) * 4 + Math.abs(f - 7) * .16 + (k !== kant ? duo() ? 5 : .5 : 0) + Math.hypot(x - q.wx, z - q.wz) * .03; if (w < bw) { bw = w; best = [x, z, v]; } } }
    q.wx = best[0]; q.wz = best[1]; q.wy = laagOp(baan.lagen[bal[wie].b.laag] || baan.lagen[0], b.x, b.z)[1] + (best[2] < .95 ? .55 : .15);
  }
  let plekT = 0;
  function toonSpelers(dt) {
    const doelP = fase === 'vier' || fase === 'kaart' || fase === 'over' ? null : b0(); if ((plekT -= dt) <= 0 || sp[0].nieuw) { plekT = .25; if (fase !== 'rol' && fase !== 'weg') sp.forEach((_, i) => zoekPlek(i)); }
    sp.forEach((q, i) => { if (q.nieuw) { q.nieuw = false; q.x = q.wx; q.y = q.wy; q.z = q.wz; } const k = na(4.2, dt), ox = q.x, oz = q.z; q.x += (q.wx - q.x) * k; q.y += (q.wy - q.y) * k; q.z += (q.wz - q.z) * k; const v = Math.hypot(q.x - ox, q.z - oz) / Math.max(dt, .001), y = q.y + .07 * Math.sin(tijd * 1.7 + i * 2) + klem(v * .05, 0, .3); q.hop = Math.max(0, q.hop - dt); q.doeT += dt;
      q.w.position.set(PLEK.x + q.x, PLEK.y + y, PLEK.z + q.z); q.w.rotation.set(klem((q.z - oz) / Math.max(dt, .001) * .03, -.25, .25), 0, klem(-(q.x - ox) / Math.max(dt, .001) * .03, -.25, .25)); q.g.position.set(PLEK.x + q.x, PLEK.y + y + .26, PLEK.z + q.z); q.g.visible = true;
      const hx = doelP ? doelP.x - q.x : cam.position.x - PLEK.x - q.x, hz = doelP ? doelP.z - q.z : cam.position.z - PLEK.z - q.z, h = Math.atan2(hx, hz); let d = h - q.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); q.g.rotation.y += d * na(7, dt || 1); q.g.scale.setScalar(.92); q.f.stap(dt, fase === 'over' || fase === 'kaart' ? q.doe : q.doe, 0, q.doe === 'juich'); });
  }

  /* ---------- camera ---------- */
  const cp3 = new V3(), ck3 = new V3(), wp = new V3(), wk = new V3(), om = new V3(); let hoekC = 54, eersteCam = true;
  function camera(dt) {
    const br = ctx.breed(), b = b0(), snap = !dt || eersteCam; if (cyD !== null && !(vinger && vinger.wat === 'mik')) { let d = cyD - cy; d = Math.atan2(Math.sin(d), Math.cos(d)); cy += d * (snap ? 1 : na(3.2, dt)); if (Math.abs(d) < .004) cyD = null; }
    let f = br ? 42 : 56, k = 7, sx = Math.sin(cy), cz = -Math.cos(cy);
    if (fase === 'intro') { // van de vlag terug naar de bal
      const n = baan.cup[1] - baan.tee[1], q = zacht((faseT - .5) / 1.7), cx = lerp(baan.cup[0], b.x, q), z = lerp(baan.cup[1], b.z, q), y = lerp(baan.cupY, b.y, q), ver = lerp(6.4, br ? 6.2 : 6.6, q), h = Math.sin(q * Math.PI) * klem(-n * .22, 1, 5); wp.set(cx, y + lerp(3.4, 3.65, q) + h, z + ver + h); wk.set(cx, y + .2, z - lerp(0, br ? 3 : 3.2, q)); k = 12; }
    else if (fase === 'vier' || fase === 'kaart' || fase === 'over') { const a = cy + (rustig ? .3 : .3 + .16 * faseT) * (fase === 'kaart' ? 0 : 1), hio = P && P.slagen[wie] && !hioE.hidden, ver = br ? 5.6 : hio ? 7.4 : 7, vak = fase === 'kaart' || fase === 'over'; wp.set(baan.cup[0] - Math.sin(a) * ver, baan.cupY + 2.6, baan.cup[1] + Math.cos(a) * ver); wk.set(baan.cup[0] + sx * .5, baan.cupY + (vak && !br ? -1.35 : hio && !br ? 1.35 : .85), baan.cup[1] + cz * .5); if (vak && br) { wk.x += Math.cos(cy) * 1.7; wk.z += Math.sin(cy) * 1.7; } k = 3; f = br ? 44 : 50; }
    else if (fase === 'menu') { const a = .28 * Math.sin(tijd * .25); wp.set(b.x + Math.sin(a) * 5.4, b.y + 2.1, b.z + 5.4 * Math.cos(a)); wk.set(b.x + (br ? 1.5 : 0), b.y + (br ? .8 : -.55), b.z - 1.2); k = 4; f = br ? 42 : 52; }
    else { const vlucht = fase === 'rol' && (!b.raakt || b.st === 'kanon') && b.y > 1.5, v = klem(Math.hypot(b.vx, b.vz) / 13), ver = (br ? 6.4 : 7.2) + v * .8 + (vlucht ? 2 : 0), voor = fase === 'weg' ? 0 : 3.1, yb = fase === 'weg' ? Math.max(b.y, -2) : b.y; wp.set(b.x - sx * ver * Math.cos(cp), yb + ver * Math.sin(cp) + .7, b.z - cz * ver * Math.cos(cp)); wk.set(b.x + sx * voor, yb + .15, b.z + cz * voor); k = fase === 'rol' ? 7 : 5; if (vlucht) f += 6; if (sprongCam) k = 3.2; if (fase === 'rol' || faseT > 1) sprongCam = false; }
    if (snap) { cp3.copy(wp); ck3.copy(wk); hoekC = f; eersteCam = false; } else { cp3.lerp(wp, na(k, dt)); ck3.lerp(wk, na(k * 1.15, dt)); hoekC += (f - hoekC) * na(4, dt); } schok = Math.max(0, schok - dt * 2.2); const s = rustig ? 0 : schok * schok * .16; cam.position.set(PLEK.x + cp3.x + Math.sin(tijd * 83) * s, PLEK.y + cp3.y + Math.sin(tijd * 67) * s, PLEK.z + cp3.z); t1.set(PLEK.x + ck3.x, PLEK.y + ck3.y, PLEK.z + ck3.z); cam.lookAt(t1); return hoekC;
  }

  const kleinT = () => { if (!P || fase === 'over' || !hioE.hidden) return ['', '']; const n = P.slagen[wie][P.nr]; return fase === 'kaart' ? ['', ''] : [fase === 'intro' ? `Par ${baan.par}` : `Slag ${Math.min(MAX_SLAG, fase === 'mik' ? n + 1 : Math.max(1, fase === 'rol' ? n + 1 : n))}`, duo() ? `Baan ${P.nr + 1} · ${naam(0)} ${P.som(0)} · ${naam(1)} ${P.som(1)}` : `Baan ${P.nr + 1} van 9 · par ${baan.par}${P.nr ? ` · totaal ${stand(tegen(0))}` : ''}`]; };
  const spel = {
    stick: false, knop: '', vloer: -99,
    stap(dt) {
      tijd += dt; faseT += dt; if (!binnen && tijd > .01) { binnen = true; wereld.eiland(false); } const beweegt = baan.beweegt || baan.schijf || (baan.kanon && baan.kanon[0].naar.length > 1);
      if (fase !== 'rol') Kf += dt / DT;
      if (fase === 'intro' && faseT > 2.5) naarMik();
      else if (fase === 'mik') { if (kijkt()) { const w = log.get(P.n), kT = w ? w.k : verMik && verMik.n === P.n ? verMik.kl + (tijd - verMik.t) / DT : null; let d = 0; if (kT !== null && beweegt) { d = ((kT - Kf) % T() + T()) % T(); if (d > T() / 2) d -= T(); Kf += klem(d, -dt / DT * .8, dt / DT * 3); } if (w && (Math.abs(d) < 3 || (stopT += dt) > 1.4 || log.has(P.n + 1))) { stopT = 0; sla(w.k, w.vx, w.vz); } } }
      else if (fase === 'rol') stapBal(dt);
      else if ((fase === 'vier' || fase === 'weg' || fase === 'na') && faseT > gevierd) verder();
      else if (fase === 'kaart' && lijn && faseT > 6) volgende();
      if (fase === 'vier') { zak[wie] = faseT < .5 ? zacht(faseT * 4.5) : lerp(1, .2 + .09 * Math.sin(tijd * 9), zacht((faseT - .5) * 4)); { const b = b0(), k = na(16, dt); b.x += (baan.cup[0] - b.x) * k; b.z += (baan.cup[1] - b.z) * k; } if (faseT - dt < .5 && faseT >= .5) { geluid.piep(9, 1); balB[wie].voel('blij', 1); balB[wie].plet(-.6); }   // hij piept nog even boven de rand uit
      if (gevierd > 3 && Math.random() < dt * 26) { const a = Math.random() * 7, l = 1 + Math.random() * 3; wereld.vonk(3, PLEK.x + baan.cup[0] + Math.cos(a) * l, PLEK.y + baan.cupY + 4.6, PLEK.z + baan.cup[1] + Math.sin(a) * l, { kleur: FEEST[Math.floor(Math.random() * 5)], kracht: 1.3, spreid: 1, op: .4, zw: 2.2, maat: .1, duur: 2 }); } }
      if (lijn && !over) { if ((zendT -= dt) <= 0) { zendT = 1; stuur(); } if (fase === 'mik' && !kijkt() && P && (mikT -= dt) <= 0) { mikT = mik ? .14 : .5; stuurMik(); } if (tijd - gehoord > 30) stopSamen('De ander is gestopt'); }
      const b = b0(), m = kijkt() && fase === 'mik' && verMik && verMik.n === P.n && verMik.k > .02 ? verMik : mik; { let l = null, tr = null; if (m && fase === 'mik') { const v = snelheid(m.k); l = vooruit(wie, Math.floor(Kf), rond(m.x * v), rond(m.z * v), 2.2 + 4.2 * m.k); const t = .5 + 1.5 * m.k; tr = [-m.x * t, -m.z * t]; } B.mikBeeld(b, l, tr, m ? m.k : 0); }
      { const aan = mag() && !mik; ring.visible = aan; if (aan) { const f = (tijd * .9) % 1; ring.position.set(b.x, b.y + .06, b.z); ring.scale.setScalar(lerp(.26, .56, f)); ring.material.opacity = (1 - f) * .95; } }
      zin(!P ? (lijn && ik && fase === 'menu' ? `${sp[0].naam} kiest een ronde` : '') : fase === 'intro' ? baan.wat : fase === 'mik' ? (kijkt() ? `${sp[wie].naam} mikt` : mik ? '' : P.slagen[wie][P.nr] ? (P.nr < 2 && !P.som(wie) ? 'Trek de bal naar achteren' : '') : P.nr === 0 ? 'Trek de bal naar achteren en laat los' : baan.wat) : '');
      ctx.hud(...kleinT()); toonSpelers(dt); oog.copy(cam.position); B.stap(dt, Kf, cam, b); laatK = Kf;
      balB.forEach((q, i) => { const a = bal[i]; if (!a) return; const w = a.b, erinB = P && w.st === 'in'; q.g.visible = !erinB || i === wie;  q.stap(dt, w, cam, i === wie && fase !== 'mik' ? { x: baan.cup[0], z: baan.cup[1] } : mik && i === wie ? { x: w.x + mik.x, z: w.z + mik.z } : { x: baan.cup[0], z: baan.cup[1] }, i === wie && m && fase === 'mik' ? [m.x, m.z, m.k] : null, erinB ? Math.max(zak[i], .001) : 0);
        let h = -1e9; for (const l of baan.lagen) { const [d, y] = laagOp(l, w.x, w.z); if (d < 0 && y <= w.y + .15 && y > h) h = y; } const v = vlek[i]; v.visible = h > -99 && !erinB && q.g.visible; v.position.set(w.x, h + .035, w.z); v.scale.setScalar(lerp(.62, 1.1, klem((w.y - h) / 5))); });
      return om.set(PLEK.x + (fase === 'vier' ? baan.cup[0] : b.x), PLEK.y + Math.max(b.y, 0), PLEK.z + (fase === 'vier' ? baan.cup[1] : b.z) - 3);
    },
    camera,
    // voor de tests
    schiet(h, k) { if (!mag()) return false; const s = snelheid(k); eigenSlag(Math.sin(h) * s, -Math.cos(h) * s); return true; }, slaPrecies(vx, vz) { eigenSlag(vx, vz); }, zetK(k) { Kf = k; }, sneller() { faseT = 99; }, naarBaan(nr, n = r) { if (n !== r || !P) begin(n); P.nr = nr; P.klaar.fill(false); nieuweBaan(); }, zetBal(x, z, y) { bal[wie].zet(x, y ?? laagOp(baan.lagen.find((l) => laagOp(l, x, z)[0] < 0) || baan.lagen[0], x, z)[1], z); }, doeKaart: volgende, G: B.G, cam, PLEK,
    staat: () => ({ fase, r, nr: P ? P.nr : -1, beurt: P ? P.beurt : 0, n: P ? P.n : 0, slagen: P ? P.slagen.map((s) => s.join('')) : [], x: b0().x, y: b0().y, z: b0().z, st: b0().st, K: Math.floor(Kf), kijkt: kijkt(), over, mik, cy, laatste, namen: sp.map((q) => q.naam), scherm: opScherm(b0()).slice(0, 2) }),
    opruimen() { dood = true; if (lijn && P) stuur0(); sp.forEach((q) => scene.remove(q.w)); houder.scale.setScalar(1); if (huis2) scene.remove(huis2); if (f2) f2.opruimen(); weg.forEach((x) => x.dispose()); B.opruimen(); }
  };
  const oog = new V3(); let laatK = 0; const stuur0 = () => {};
  if (lijn) { B.zetBaan(baan, 0); nieuweBal(); await tweede(); if (!dood) { if (wacht < 0) setTimeout(() => stopSamen('De ander is weg'), 400); menu(); } } else menu();
  return spel;
}

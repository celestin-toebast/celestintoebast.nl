// Holderdebolder: met een badkuip, springbed, reuzeneend of rolschaats over een hindernisbaan, tot in de taart. Vlieg je eraf, dan rol je zelf verder.
// Natuurkunde, voertuigen en banen: plein-hobbel-regels.js. Alles wat je ziet: plein-hobbel-beeld.js. Dit bestand: menu, knoppen, camera, score en samen racen.
// Samen (ctx.samen): ieder rijdt zelf, de ander zie je meerijden. De eerste speler kiest de baan. Berichten: { t: 'start' | 'p' | 'klaar' }.
const Q = new URL(import.meta.url).search, haal = (f) => import(new URL(f + Q, import.meta.url));
const [{ BANEN, WAGENS, WAGENLIJST, LIJF, maakBaan, maakRit, wiekLang }, { maakHobbelBeeld }] = await Promise.all(['./plein-hobbel-regels.js', './plein-hobbel-beeld.js'].map(haal));
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, na = (k, dt) => 1 - Math.exp(-dt * k), kiesUit = (l) => l[Math.floor(Math.random() * l.length)];
const EEND = '<svg viewBox="0 0 26 22" width="26" height="22" aria-hidden="true"><path d="M3 9c3 2 6 1 8-1-1-4 1-7 5-7 3 0 5 2 5 5l4 1-4 2c0 2-1 3-2 4 1 5-3 8-8 8C5 21 1 16 3 9z" fill="currentColor"/></svg>', STER = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 2l3 6.6 7 .8-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.8z" fill="currentColor"/></svg>';
const KREET = ['Boem!', 'Kadoing!', 'Holderdebolder!', 'Klabats!', 'Oeps!', 'Bonk!', 'Daar ga je!'];
const CSS = `.hb{position:absolute;inset:0;pointer-events:none}.plein .hb button{pointer-events:auto;touch-action:none}
.hb-stand{position:absolute;left:50%;top:calc(66px + env(safe-area-inset-top));transform:translateX(-50%);width:min(260px,62%);display:grid;gap:7px;justify-items:center;text-shadow:0 2px 8px #0009;font-weight:700}
.hb-baan{position:relative;width:100%;height:8px;border-radius:4px;background:#0b0e3099;box-shadow:inset 0 0 0 1px #ffd48a4d}.hb-baan i{position:absolute;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#ffffff80}.hb-baan i.aan{background:#ff6a5a}.hb-baan b,.hb-baan u{position:absolute;top:50%;width:16px;height:16px;margin:-8px;border-radius:50%;background:#ffd34a;border:2px solid #2a1600}.hb-baan u{background:#7fd4ff}
.hb-rij{display:flex;gap:14px;align-items:center;font-variant-numeric:tabular-nums}.hb-rij span{display:flex;gap:3px;color:#ffffff40}.hb-rij span svg.aan{color:#ffd34a}
.plein .hb-ped{position:absolute;bottom:calc(var(--o) + 22px);width:104px;height:104px;border-radius:30px;border:3px solid #f0c064;font-weight:800;font-size:19px;box-shadow:inset 0 2px 5px #ffffff59,0 6px 18px #05082080;text-shadow:0 1px 3px #0008;padding:0}.plein .hb-gas{right:calc(var(--r) + 6px);background:linear-gradient(#5fc46a,#1f7a3c)}.plein .hb-rem{left:calc(var(--l) + 6px);background:linear-gradient(#f0603c,#9a1c1c)}.plein .hb button.in{transform:scale(.93);filter:brightness(.85)}
.plein .hb-truc{position:absolute;right:calc(var(--r) + 14px);bottom:calc(var(--o) + 146px);width:88px;height:88px;border-radius:50%;background:radial-gradient(circle at 38% 26%,#5a9cf5,#2450b8 62%,#17337e);font-weight:800;font-size:16px;padding:0;box-shadow:0 6px 18px #05082080}.plein .hb-truc svg{position:absolute;left:50%;top:50%;width:102px;height:102px;max-width:none;margin:-51px;transform:rotate(-90deg);pointer-events:none}.plein .hb-truc.leeg{filter:saturate(.4) brightness(.7)}.plein .hb-truc.los{background:radial-gradient(circle at 38% 26%,#ffdc8c,#f0ac3c);color:#2a1600}
.hb-dek{position:absolute;inset:0;background:#0f1338;opacity:0;transition:opacity .2s}.hb-dek.aan{opacity:1}
.hb-menu h3{margin:12px 0 6px;font-size:14px;font-weight:700;color:#bcc3ea}.hb-ban{display:grid;grid-auto-rows:max-content;gap:6px;overflow-y:auto;min-height:0;touch-action:pan-y}.plein .hb-ban button,.plein .hb-wag button{border:2px solid transparent;background:#8f9cff21;border-radius:14px;min-height:44px;padding:3px 12px;font-weight:700;text-align:left}.plein .hb-ban button{display:flex;align-items:center;gap:8px;touch-action:pan-y}.hb-ban button small,.hb-wag small{display:block;font-weight:500;font-size:13px;line-height:1.3;color:#bcc3ea}.hb-ban button>span{flex:1}.hb-ban em{display:flex;color:#ffffff33;font-style:normal}.hb-ban em svg.aan{color:#ffd34a}
.plein .hb-menu button[aria-pressed=true]{border-color:#ffc866;background:#ffc86626}.plein .hb-menu button:disabled{opacity:.42}.hb-wag{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}.plein .hb-wag button{text-align:center;padding:6px 4px;font-size:15px}.hb-menu p{margin:8px 0 14px!important;min-height:2.8em}.hb-menu>*:not(.hb-ban){flex:none}
@media (min-aspect-ratio:1/1){.hb-stand{top:calc(14px + env(safe-area-inset-top))}.plein .hb-ped{width:92px;height:92px}.plein .hb-truc{right:calc(var(--r) + 116px);bottom:calc(var(--o) + 24px);width:84px;height:84px}.pl-vak.hb-menu{left:auto;right:var(--r);transform:none;width:min(430px,52%);max-height:calc(100% - 20px);padding:14px 18px}.hb-ban{grid-template-columns:repeat(3,1fr)}.plein .hb-ban button{flex-direction:column;align-items:flex-start;justify-content:center;gap:3px;min-height:50px;padding:3px 10px;font-size:15px}.hb-ban button>span{flex:none}.hb-ban button small{display:none}.hb-wag{grid-template-columns:repeat(4,1fr)}.plein .hb-wag button{font-size:13px;padding:4px 2px}.hb-menu h3{margin:7px 0 4px}.hb-menu p{min-height:0;margin:6px 0 10px!important}}`;
let meteen = null;   // 'Volgende baan' slaat het menu over

export async function holderdebolder(ctx) {
  const { THREE, S, scene, cam, wereld, houder, tol, fig, geluid, spaar } = ctx, el = ctx.eigen(), rustig = matchMedia('(prefers-reduced-motion: reduce)').matches, lijn = ctx.samen || null; fig.pak.rotation.y = 0;
  const bd = maakHobbelBeeld({ THREE, S, scene, wereld, rustig, wiekLang }), HP = bd.HP, ik = bd.figuur(houder, tol, fig), sterren = { ...(spaar.hobbelSter || {}) }, keus = { baan: 0, wagen: 'kuip', ...(spaar.hobbelKeus || {}) }; if (!WAGENS[keus.wagen]) keus.wagen = 'kuip'; if (!BANEN[keus.baan]) keus.baan = 0;
  let fase = 'menu', baan = null, rit = null, wagen = null, dood = false, traag = 0, schok = 0, eindT = 0, uitgeteld = false, af = 0, wacht = false, terugT = 0, tijd = 0; const bak = new Map(), om = new THREE.Vector3(), open = (i) => !!lijn || !!spaar.hobbelOpen || i < 2 || !!sterren[i - 1];
  el.innerHTML = `<style>${CSS}</style><div class="hb"><div class="hb-dek"></div><div class="hb-spel" hidden><div class="hb-stand"><div class="hb-baan"></div><div class="hb-rij"><span aria-label="Badeendjes"></span><div class="hb-brok"></div></div></div><button type="button" class="hb-ped hb-rem">Rem</button><button type="button" class="hb-ped hb-gas">Gas</button><button type="button" class="hb-truc"><svg viewBox="0 0 102 102"><circle cx="51" cy="51" r="47" fill="none" stroke="#ffd34a" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 400"/></svg><span></span></button></div></div><div class="pl-vak hb-menu"></div>`;
  const $ = (q) => el.querySelector(q), M = $('.hb-menu'), veld = $('.hb-spel'), trucB = $('.hb-truc'), boog = $('.hb-truc circle'), zeg = (q, t) => { const e = $(q); if (e.textContent !== t) e.textContent = t; };

  /* ---------- knoppen: elke vinger onthoudt welke knop hij vasthoudt ---------- */
  const vinger = new Map(); let tikT = false; const vast = (k) => [...vinger.values()].includes(k);
  const druk = (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); geluid.wek(); const k = b.classList.contains('hb-gas') ? 'gas' : b.classList.contains('hb-rem') ? 'rem' : 'truc'; vinger.set(e.pointerId, k); if (k === 'truc') tikT = true; toon(); }, los = (e) => { if (vinger.delete(e.pointerId)) toon(); }, leeg = () => { vinger.clear(); toon(); }, toon = () => { $('.hb-gas').classList.toggle('in', vast('gas')); $('.hb-rem').classList.toggle('in', vast('rem')); trucB.classList.toggle('in', vast('truc')); };
  veld.addEventListener('pointerdown', druk); addEventListener('pointerup', los); addEventListener('pointercancel', los); addEventListener('blur', leeg);

  /* ---------- menu ---------- */
  const ster3 = (n) => `<em aria-label="${n} van 3 sterren">${[1, 2, 3].map((i) => STER.replace('<svg', `<svg class="${i <= n ? 'aan' : ''}"`)).join('')}</em>`;
  function menu() {
    fase = 'menu'; veld.hidden = true; M.hidden = false; const w = WAGENS[keus.wagen], gast = lijn && lijn.ik;
    M.innerHTML = `<h2>Holderdebolder</h2>${gast ? `<p>${veilig(lijn.namen[0])} kiest de baan. Kies jij alvast je voertuig.</p>` : `<h3>Baan</h3><div class="hb-ban">${BANEN.map((b, i) => `<button type="button" data-baan="${i}" aria-pressed="${i === keus.baan}" ${open(i) ? '' : 'disabled'}><span>${b.naam}${i === keus.baan ? `<small>${b.wat}</small>` : open(i) ? '' : '<small>Haal eerst de vorige taart</small>'}</span>${ster3(sterren[i] || 0)}</button>`).join('')}</div>`}<h3>Voertuig</h3><div class="hb-wag">${WAGENLIJST.map((k) => `<button type="button" data-wagen="${k}" aria-pressed="${k === keus.wagen}">${WAGENS[k].naam}</button>`).join('')}</div><p>${w.wat}. De knop ${w.knop} ${w.uitleg}.</p><div class="pl-acts">${gast ? '' : `<button type="button" class="pl-ja" data-start>${lijn ? 'Samen racen' : 'Rijden'}</button>`}</div>`;
  }
  const veilig = (t) => String(t || 'De ander').replace(/[<>&"]/g, '');
  M.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; geluid.wek(); geluid.stap(); const d = b.dataset; if (d.start !== undefined) { if (lijn) lijn.stuur({ t: 'start', baan: keus.baan }); return start(); } if (d.wagen) { keus.wagen = d.wagen; zetWagen(); if (lijn) stuurKaart(); } if (d.baan !== undefined && +d.baan !== keus.baan) { keus.baan = +d.baan; klaarzetten(); } const sc = $('.hb-ban') && $('.hb-ban').scrollTop; menu(); if ($('.hb-ban')) $('.hb-ban').scrollTop = sc; });

  /* ---------- een rit ---------- */
  function zetWagen() { if (wagen) wagen.weg(); wagen = bd.voertuig(keus.wagen, WAGENS[keus.wagen]); nieuweRit(); }
  function nieuweRit() { rit = maakRit({ baan, wagen: keus.wagen, meld }); rit.zet(0); ik.spring(); camEerst = true; }
  function klaarzetten() { if (!bak.has(keus.baan)) bak.set(keus.baan, maakBaan(BANEN[keus.baan])); baan = bak.get(keus.baan); bd.laad(baan); for (const d of baan.dingen) Object.assign(d, { wiebel: 0, t: 0 }); zetWagen(); }
  function start() {
    ctx.bewaar({ hobbelKeus: { ...keus } }); nieuweRit(); fase = 'rit'; vastBij = keren = 0; uitgeteld = false; wacht = false; eindT = 0; leeg(); tikT = false; M.hidden = true; veld.hidden = false; af = 1.6; ctx.roep('Klaar?', 900); trucB.lastElementChild.textContent = WAGENS[keus.wagen].knop; const L = baan.eind;
    $('.hb-baan').innerHTML = baan.vlaggen.slice(1).map(([x]) => `<i style="left:${x / L * 100}%"></i>`).join('') + (lijn ? '<u></u>' : '') + '<b></b>'; $('.hb-rij span').innerHTML = baan.eenden.map(() => EEND).join(''); stand();
  }
  function stand() { $('.hb-rij span').querySelectorAll('svg').forEach((s, i) => s.classList.toggle('aan', rit.teller.eenden[i])); zeg('.hb-brok', `Brokken: ${rit.teller.brokken}`); $('.hb-baan').querySelectorAll('i').forEach((s, i) => s.classList.toggle('aan', rit.teller.vlag > i)); }
  const EENDEN = ['Badeend!', 'Nog een eend!', 'Alle eenden!'];
  function meld(wat, o) {
    if (fase === 'menu') return; const v = bd.vonk;
    if (wat === 'eraf') { traag = rustig ? 0 : .5; schok = klem(o.kracht / 12, .4, 1); ctx.roep(kiesUit(KREET), 1100); geluid.dreun(); geluid.bots(); v(14, o.x, o.y + .4, { kleur: 0xffd34a, kracht: 2, spreid: 4, op: 4, maat: .1 }); v(8, o.x, o.y, { kleur: 0xe8dcc8, spreid: 3, op: 2, zw: 2, maat: .2 }); stand(); }
    if (wat === 'bons') { geluid.land(); if (o.kracht > 6) { geluid.au(); schok = Math.max(schok, .4); } v(5, o.x, o.y, { kleur: 0xe8dcc8, spreid: 2, op: 1.5, zw: 2, maat: .14 }); }
    if (wat === 'tik' && o.kracht > 3 && tijd > tikNa) { tikNa = tijd + .09; geluid.tik(); if (o.kracht > 6) geluid.plof(false); v(3, o.x, o.y, { kleur: o.soort === 'krat' ? 0xc98f56 : 0xffffff, spreid: 2, op: 2, maat: o.soort === 'sneeuw' ? .2 : .1 }); }
    if (wat === 'boing') { geluid.salto(); geluid.sprong(); if (o.groep < 3) v(12, o.x, o.y, { kleur: 0xff8fc0, spreid: 3, op: 4, maat: .13 }); }
    if (wat === 'veer') { geluid.boing(1); geluid.turbo(); schok = Math.max(schok, .3); if (o.groep < 3) ctx.roep(kiesUit(['Hoei!', 'Joehoe!', 'Daar gaan we!']), 900); for (const k of [0xffd34a, 0xff6fa8, 0x7fd4ff]) v(8, o.x, o.y + .3, { kleur: k, kracht: 1.6, spreid: 4, op: 5, maat: .11 }); }
    if (wat === 'land') { geluid.land(); schok = Math.max(schok, klem((o.kracht - 5) / 14, 0, .5)); v(8, o.x, o.y - .5, { kleur: 0xe8dcc8, spreid: 3, op: 1.5, zw: 2, maat: .16 }); }
    if (wat === 'salto') { geluid.turbo(); ctx.roep(o.n > 1 ? `${o.n} salto’s!` : 'Salto!', 1000); v(20, o.x, o.y, { kleur: 0xffd34a, kracht: 3, spreid: 5, op: 5, maat: .09 }); }
    if (wat === 'truc') { if (keus.wagen === 'bed') { geluid.salto(); schok = Math.max(schok, .12); } else if (keus.wagen === 'kuip') geluid.vuur(); else if (keus.wagen === 'schaats') { geluid.trom(1); if (rit.S.raak) { schok = Math.max(schok, .35); geluid.plof(false); ctx.roep('Pats!', 600); v(14, o.x + 2.6, o.y + .4, { kleur: 0xffd34a, kracht: 2.4, spreid: 4, op: 3, maat: .11 }); } } else { geluid.klap2(); } }
    if (wat === 'eend') { geluid.sleutel(rit.teller.eenden.filter(Boolean).length * 3); ctx.roep(EENDEN[rit.teller.eenden.filter(Boolean).length - 1], 900); v(18, o.x, o.y + .3, { kleur: 0xffd34a, kracht: 2.4, spreid: 3, op: 4, maat: .08 }); stand(); }
    if (wat === 'vlag') { geluid.koop(); v(14, o.x, o.y + 2.8, { kleur: 0xff5a4a, kracht: 1.6, spreid: 3, op: 3, maat: .1, z: -1.5 }); stand(); }
    if (wat === 'plof') { geluid.weg(); v(26, o.x, o.y + 2, { kleur: 0xffffff, spreid: 4, op: 6, zw: 4, maat: .3 }); if (!terugT) ctx.roep('Naar beneden!', 900); stand(); }
    if (wat === 'rol') { ctx.roep('Pas op, een gehaktbal!', 1400); geluid.dreun(); }
    if (wat === 'pof') { geluid.plof(true); v(20, o.x, o.y, { kleur: 0x9a5a30, spreid: 4, op: 4, maat: .2 }); }
    if (wat === 'spartel') geluid.klap2();
    if (wat === 'taart') { fase = 'einde'; eindT = 0; bd.taartKlap(o.x, o.y); schok = .8; geluid.plof(true); geluid.record(); ctx.roep(o.los ? 'Kopje onder!' : 'Taart!', 1500); veld.hidden = true; leeg(); if (lijn) { mijnTijd = rit.teller.klok; lijn.stuur({ t: 'klaar', tijd: mijnTijd }); } }
  }
  let tikNa = 0;

  function uitslag() {
    uitgeteld = true; const T = rit.teller, e = T.eenden.filter(Boolean).length, alle = e === T.eenden.length, netjes = T.brokken <= BANEN[keus.baan].brokken, n = 1 + alle + netjes, eerder = sterren[keus.baan] || 0; if (n > eerder) sterren[keus.baan] = n;
    ctx.bewaar({ hobbelSter: { ...sterren }, hobbel: Object.values(sterren).reduce((a, b) => a + b, 0), hobbelVlucht: Math.max(spaar.hobbelVlucht || 0, Math.round(T.verst)) }); const geld = 10 + e * 4 + (netjes ? 6 : 0) + keus.baan * 3 + Math.min(6, T.salto * 2), volgende = keus.baan + 1;
    if (lijn) { const won = zijnTijd === null || mijnTijd !== null && mijnTijd <= zijnTijd, wie = veilig(lijn.namen[1 - lijn.ik]); return ctx.klaar({ kop: won ? 'Jij was het eerst bij de taart!' : `${wie} was eerder bij de taart`, tekst: `Jouw tijd: ${sec(mijnTijd)}. ${zijnTijd !== null ? `${wie}: ${sec(zijnTijd)}.` : ''} Je maakte ${T.brokken} ${T.brokken === 1 ? 'brok' : 'brokken'}.`, sleutels: geld + (won ? 8 : 0), gewonnen: won, wacht: 300 }); }
    const over = [!alle && `Er zijn ${T.eenden.length} badeendjes, je vond er ${e}.`, !netjes && `Met ${BANEN[keus.baan].brokken} brokken of minder krijg je een ster erbij.`].filter(Boolean)[0];
    ctx.klaar({ kop: `${n} van de 3 sterren`, tekst: `${T.brokken} ${T.brokken === 1 ? 'brok' : 'brokken'}${T.verst > 5 ? `, je verste vlucht was ${Math.round(T.verst)} meter` : ''}. ${over || 'Perfect gereden!'}`, sleutels: geld, gewonnen: n === 3, wacht: 300, ...(BANEN[volgende] ? { ook: ['Volgende baan', () => { meteen = volgende; }] } : {}) });
  }
  const sec = (t) => t === null ? 'niet gehaald' : `${t.toFixed(1).replace('.', ',')} s`;

  /* ---------- samen: de ander rijdt mee ---------- */
  let ander = null, mijnTijd = null, zijnTijd = null, zendT = 0, wegA = false;
  const stuurKaart = () => lijn.stuur({ t: 'wagen', w: keus.wagen });
  async function maakAnder() {
    // lijn.figuur() is het poppetje van de ander zoals het op het eiland loopt: dat gaat na het spel terug naar zijn plek
    const leen = lijn.figuur && await lijn.figuur(), f = leen || await ctx.tweede(), thuis = leen && [f.pak.parent, f.pak.position.clone(), f.pak.quaternion.clone(), f.pak.scale.clone()]; const inleveren = () => { if (!leen) return f.opruimen(); if (thuis[0]) thuis[0].add(f.pak); f.pak.position.copy(thuis[1]); f.pak.quaternion.copy(thuis[2]); f.pak.scale.copy(thuis[3]); }; if (dood) return inleveren(); const h = new THREE.Group(), t = new THREE.Group(); f.pak.position.y = -.95; t.add(f.pak); h.add(t); scene.add(h); h.visible = false; ander = { inleveren, h, fig: bd.figuur(h, t, f), wagen: null, w: '', wp: null, D: null, nu: null, punten: Object.fromEntries(Object.keys(LIJF).map((k) => [k, { x: 0, y: 0 }])) }; anderWagen(anderW);
  }
  let anderW = 'kuip'; function anderWagen(w) { anderW = WAGENS[w] ? w : 'kuip'; if (!ander || ander.w === anderW) return; if (ander.wagen) ander.wagen.weg(); ander.w = anderW; ander.wagen = bd.voertuig(anderW, WAGENS[anderW]); ander.wagen.zie(false); ander.wp = WAGENS[anderW].wiel.map(() => ({ x: 0, y: 0, h: 0 })); }
  function binnen(m) { if (!m || dood) return; if (m.t === 'wagen') anderWagen(m.w); // een bericht kan zoekraken, daarom staan baan (b) en eindtijd (k) ook in elke 'p'
    const nr = m.t === 'start' ? m.baan : m.t === 'p' ? m.b : null, klaarT = m.t === 'klaar' ? m.tijd : m.t === 'p' ? m.k : null;
    if (nr !== null && lijn.ik && fase === 'menu' && Object.hasOwn(BANEN, nr)) { if (nr !== keus.baan) { keus.baan = nr; klaarzetten(); } start(); } if (Number.isFinite(klaarT) && zijnTijd === null && fase !== 'menu') { zijnTijd = klaarT; if (mijnTijd === null) ctx.roep(`${veilig(lijn.namen[1 - lijn.ik])} is binnen!`, 1500); } if (m.t === 'p' && ander && [m.x, m.y, m.h, m.rx, m.ry, m.rh].every(Number.isFinite)) { ander.D = m; if (!ander.nu) ander.nu = { ...m }; } }
  function anderStap(dt) {
    if (!ander || !ander.wagen || !ander.nu) return; const D = ander.D, n = ander.nu, k = na(9, dt), spec = WAGENS[ander.w], ver = Math.abs(D.x - n.x) > 9; for (const q of ['x', 'y', 'rx', 'ry']) n[q] = ver ? D[q] : lerp(n[q] + (q === 'x' ? D.vx || 0 : 0) * dt, D[q], k); for (const q of ['h', 'rh']) n[q] += Math.atan2(Math.sin(D[q] - n[q]), Math.cos(D[q] - n[q])) * k;
    const zie = !wegA && fase !== 'menu', c = Math.cos(n.h), s = Math.sin(n.h); ander.h.visible = zie; ander.wagen.zie(zie); if (!zie) return; const y0 = spec.hoek[0][1]; spec.wiel.forEach(([a, b, r], i) => { const p = ander.wp[i]; p.x = n.x + a * c - (b - y0) * s; p.y = n.y + a * s + (b - y0) * c; p.h -= (D.vx || 0) * dt / r; });
    const los = !D.z, h = los ? n.rh : n.h, ch = Math.cos(h), sh = Math.sin(h); for (const q in LIJF) { const [a, b] = LIJF[q], z = los && /elle|hand|knie|voet/.test(q) ? .2 * Math.sin(tijd * 13 + q.length + (q.endsWith('L') ? 0 : 2)) : 0, p = ander.punten[q], bx = los ? n.rx : n.x + spec.zit[0] * c - (spec.zit[1] - y0) * s, by = los ? n.ry : n.y + spec.zit[0] * s + (spec.zit[1] - y0) * c; p.x = bx + a * ch - (b + z) * sh; p.y = by + a * sh + (b + z) * ch; }
    // iets naar achteren, zodat je jezelf altijd ziet
    ander.wagen.zet(n.x, n.y, n.h, ander.wp, dt, { straal: D.g ? 1 : 0 }); ander.wagen.g.position.z -= 1.0; ander.wagen.wielen.forEach((w) => { w.position.z -= 1.0; }); ander.fig.zet(ander.punten, dt, los ? 'val' : 'wacht', los); ander.h.position.z -= 1.0; const u = $('.hb-baan u'); if (u) u.style.left = klem(n.x / baan.eind) * 100 + '%';
  }
  function zend(dt) { if ((zendT -= dt) > 0) return; const snel = lijn.snel && lijn.direct; zendT = snel ? 1 / 20 : 1 / 6; const [mx, my] = midHoek(), L = rit.lijf, v = rit.snelheid(), r = (x) => Math.round(x * 100) / 100, o = { t: 'p', b: keus.baan, k: mijnTijd, x: r(mx), y: r(my), h: r(rit.S.hoek), z: rit.S.zit ? 1 : 0, g: rit.S.straal > 0 ? 1 : 0, vx: r(v[0]), rx: r(L.heup.x), ry: r(L.heup.y), rh: r(Math.atan2(L.borst.y - L.heup.y, L.borst.x - L.heup.x) - Math.PI / 2) }; if (!snel || lijn.snel(o) === false) lijn.stuur(o); }
  if (lijn) { await maakAnder(); lijn.op(binnen); lijn.weg(() => { wegA = true; if (fase === 'menu' && lijn.ik) ctx.roep('De ander is weg', 1500); }); stuurKaart(); }

  /* ---------- per beeld ---------- */
  const midHoek = () => { const [a, b] = rit.hoeken; return [(a.x + b.x) / 2, (a.y + b.y) / 2]; }; let camEerst = true, kijkX = 0, volgX = 0, volgY = 0, laadWas = -1;
  // zes keer achter elkaar op hetzelfde stuk gevallen: dan verder bij de volgende vlag, zodat niemand vast blijft zitten
  let vastBij = 0, keren = 0; function terugzetten() { const T = rit.teller; if (T.vlag !== vastBij) { vastBij = T.vlag; keren = 0; } if (++keren >= 6 && T.vlag + 1 < baan.vlaggen.length) { T.vlag++; keren = 0; ctx.roep('We gaan een stukje verder!', 1600); stand(); } rit.zet(); ik.spring(); camEerst = true; }
  function opnieuw() { terugT = .26; $('.hb-dek').classList.add('aan'); }
  function teken(dt, houding, bek) {
    const [mx, my] = midHoek(), S_ = rit.S; wagen.zet(mx, my, S_.hoek, rit.wielen, dt, { straal: S_.straal, schok: S_.klap > 3 ? S_.klap : 0 }); ik.zet(rit.lijf, dt, houding, !S_.zit, bek);
    if (S_.straal > 0 && fase !== 'menu') { const [ux, uy] = rit.richting(); if (keus.wagen === 'kuip') bd.vonk(3, mx - ux * 1.3, my + .6 - uy, { kleur: 0x9fe4ff, kracht: 1.3, spreid: 1.6, op: 1, zw: 6, maat: .16, duur: .5 }); else if (keus.wagen === 'eend') bd.vonk(1, mx, my + .4, { kleur: 0xffd34a, spreid: 2, op: -1, zw: 2, maat: .12 }); }
    bd.stap(dt, rit); bd.sterren(rit.lijf.hoofd, !S_.zit && fase === 'rit' && S_.uitT > .4 && !terugT);
  }
  function stap(dt, i) {
    tijd += dt; const echt = dt; if (traag > 0) { traag -= dt; dt *= .32; } schok = Math.max(0, schok - echt * 2.2);
    const gas = vast('gas') || i.x > .3, rem = vast('rem') || i.x < -.3, tik = tikT || i.tik; tikT = false; let houding = 'wacht', bek = false;
    if (fase === 'menu') { rit.stap(dt, { gas: 0, rem: 0 }); }
    else if (fase === 'rit') {
      if (af > 0) { af -= echt; rit.stap(dt, { gas: 0, rem: 0 }); rit.teller.klok = 0; if (af <= 0) { ctx.roep('Rijden!', 800); geluid.poort(); } }
      else { rit.stap(dt, { gas: gas ? 1 : 0, rem: rem ? 1 : 0, tik, spartel: gas ? 1 : rem ? -1 : 0 }); const S_ = rit.S; if (!S_.zit && S_.fase === 'rij' && tik && S_.uitT > .35 && !terugT) opnieuw(); if (S_.fase === 'weg' && S_.uitT > .85 && !terugT) { if (S_.vlucht > 6) ctx.roep(`${Math.round(S_.vlucht)} meter gevlogen!`, 1300); opnieuw(); } }
      if (terugT > 0 && (terugT -= echt) <= 0) { terugT = 0; terugzetten(); traag = 0; $('.hb-dek').classList.remove('aan'); }
      if (fase === 'rit') { const S_ = rit.S; houding = S_.zit ? 'wacht' : 'val'; bek = !S_.zit || S_.lucht > .4; $('.hb-baan b').style.left = klem(rit.midden()[0] / baan.eind) * 100 + '%'; const l = S_.zit ? S_.laad : 1, st = Math.round(l * 40) + (S_.zit ? 0 : 100); if (st !== laadWas) { laadWas = st; boog.setAttribute('stroke-dasharray', `${(l * 295).toFixed(0)} 400`); trucB.classList.toggle('leeg', l < 1); trucB.classList.toggle('los', !S_.zit); trucB.lastElementChild.textContent = S_.zit ? WAGENS[keus.wagen].knop : 'Opnieuw'; } }
      if (lijn && zijnTijd !== null && fase === 'rit' && !wegA) { eindT += echt; if (eindT > 25) { fase = 'einde'; eindT = 3; veld.hidden = true; } }
    } else { eindT += echt; rit.stap(dt, { gas: 0, rem: 0 }); houding = eindT > .7 ? 'juich' : 'val'; bek = true; if (!uitgeteld && eindT > 2.4 && (!lijn || wegA || zijnTijd !== null || eindT > 28)) uitslag(); else if (lijn && !uitgeteld && !wacht && eindT > 2.4) { wacht = true; ctx.roep(`Wachten op ${veilig(lijn.namen[1 - lijn.ik])}`, 2500); } }
    teken(dt, houding, bek); if (lijn) { anderStap(echt); if (fase !== 'menu') zend(echt); }
    const [x, y] = rit.midden(); om.set(HP.x + x, HP.y + y, HP.z); return om;
  }
  const doel = new THREE.Vector3();
  function camera(dt) {
    const br = ctx.breed(), m = fase === 'menu', [x, y] = rit.midden(), [vx] = rit.snelheid(), k = camEerst || !dt ? 1 : na(7, dt); camEerst = false; kijkX = lerp(kijkX, m ? 0 : 1 + klem(vx * .12, -1.2, 1.2), k === 1 ? 1 : na(2.2, dt)); volgX = lerp(volgX, x, k === 1 ? 1 : na(14, dt)); const bodem = baan.hoogte(x), wy = bodem > -90 ? Math.max(y, lerp(y, bodem + .9, .35)) : y; volgY = lerp(volgY, wy, k === 1 ? 1 : na(5, dt));
    const yaw = m ? (br ? -.25 : .15) + (rustig ? 0 : .12 * Math.sin(tijd * .4)) : br ? .3 : .72, D = m ? (br ? 8 : 12.5) : (br ? 11.5 : 16.5) + klem((y - Math.max(bodem, y - 6)) * .35, 0, 2.5), h = m ? 1.6 : br ? 2.8 : 4.4, dy = m ? (br ? .4 : -3.5) : br ? .5 : -.7, dx = m && br ? 1.9 : 0, s = rustig ? 0 : schok * schok * .35;
    doel.set(HP.x + volgX + kijkX + dx, HP.y + volgY + dy, HP.z); cam.position.set(doel.x - Math.sin(yaw) * D + Math.sin(tijd * 71) * s, doel.y + h + Math.sin(tijd * 57) * s, doel.z + Math.cos(yaw) * D); cam.lookAt(doel); return br ? 44 : 52;
  }
  const api = { stick: false, knop: '', eigenStand: true, vloer: -99, stap, camera, start, menu, get rit() { return rit; }, kies(o) { Object.assign(keus, o); klaarzetten(); menu(); }, druk: (k, aan = true) => { if (k === 'truc') tikT = aan; else aan ? vinger.set(k, k) : vinger.delete(k); },
    staat: () => ({ fase, keus: { ...keus }, x: rit.midden()[0], y: rit.midden()[1], eind: baan.eind, zit: rit.S.zit, rit: rit.S.fase, ...rit.teller, ander: ander && ander.nu && ander.nu.x, zijnTijd, mijnTijd }),
    opruimen() { if (dood) return; dood = true; removeEventListener('pointerup', los); removeEventListener('pointercancel', los); removeEventListener('blur', leeg); if (wagen) wagen.weg(); if (ander) { if (ander.wagen) ander.wagen.weg(); scene.remove(ander.h); ander.inleveren(); } bd.opruimen(); }
  };
  if (meteen !== null && !lijn) { keus.baan = meteen; meteen = null; klaarzetten(); start(); } else { meteen = null; klaarzetten(); menu(); } return api;
}

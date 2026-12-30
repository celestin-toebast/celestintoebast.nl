// Eindbazen, de regels zonder beeld: samen (of alleen) een reuzendraak verslaan op een rond plein.
// Een gevecht heeft drie rondes. In elke ronde: 1. pak lichtbollen en gooi ze tegen het schild, 2. sta samen op de twee platen, 3. de draak ligt om: sla zo vaak je kunt.
// Elke telefoon rekent zijn eigen speler uit en beslist zelf of die geraakt wordt. Speler 0 (de gastheer) houdt het gevecht bij: schild, wonden, bollen en welke aanval er komt.
// Een aanval is één berichtje met een zaad; beide telefoons bouwen daaruit dezelfde rij gevaren. Nieuwe aanval = een regel in AANVAL, nieuwe baas = een regel in BAZEN.
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, na = (k, dt) => 1 - Math.exp(-dt * k);
export const RAND = 9, PLATEN = [[-5.2, 1.2], [5.2, 1.2]], PLAAT_R = 1.35, KOP = { x: 0, z: -11.5 }, NEER = { x: 0, z: -7.2, r: 3.7 }, HELP = 2;   // KOP = waar het vuur vandaan komt, NEER = waar de kop ligt als hij om is
export const BAZEN = [
  { id: 'gloei', naam: 'Gloeibek', wat: 'Lavadraak. Spuwt vuur en laat stenen regenen', kleur: 0xff6a1e, licht: 0xffb040, rondes: [['regen', 'vuur'], ['vuur', 'poot', 'regen'], ['vuur', 'poot', 'balk', 'regen']], tempo: 1 },
  { id: 'vries', naam: 'Vrieskaak', wat: 'IJsdraak. Laat het zo hard vriezen dat je moet schuilen', kleur: 0x5cc8ff, licht: 0xc8f2ff, rondes: [['poot', 'baan'], ['schuil', 'poot', 'regen'], ['schuil', 'poot', 'regen', 'vuur']], tempo: 1 },
  { id: 'donder', naam: 'Donderkroon', wat: 'Stormdraak. Zijn bliksem zoekt je op, dus blijf uit elkaar', kleur: 0xb06aff, licht: 0xffe86a, rondes: [['volg', 'baan'], ['volg', 'balk', 'poot'], ['volg', 'schuil', 'vuur', 'balk', 'regen']], tempo: .84 },
  { id: 'doorn', naam: 'Doornrug', wat: 'Woudraak. Laat doorns uit de grond schieten, dus blijf in beweging', kleur: 0x4fb83a, licht: 0xd4ff6a, rondes: [['wortel', 'spiraal'], ['wortel', 'tij', 'poot'], ['wortel', 'tij', 'spiraal', 'balk', 'poot']], tempo: .84 }
];
export const maakKans = (z) => () => { z = (z + 0x6d2b79f5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- gevaren. van = begin van de waarschuwing, raak = vanaf dan doet het pijn, tot = klaar (seconden na het begin van de aanval) ----------
   cirkel: x, z, r. strook: vanuit x, z in richting h, b = halve breedte, l = lengte. ring: groeit met snelheid v, spring erover. balk: draait om het midden, spring erover.
   schuil: alles buiten de cirkel doet pijn. volg: een cirkel die speler `wie` volgt en vlak voor de klap stilstaat */
// k = toeval, d = plek van een speler, r = ronde, q = hoe lang een waarschuwing duurt (kleiner = moeilijker), duo
export const AANVAL = {
  regen(k, d, r, q, duo) { const l = [], n = 7 + r * 2; for (let i = 0; i < n; i++) { const o = d[i % d.length], mik = i % 3 === 0, h = k() * TAU, a = Math.sqrt(k()) * (RAND - 1), t = i * .24; l.push({ v: 'cirkel', x: mik ? o[0] : Math.cos(h) * a, z: mik ? o[1] : Math.sin(h) * a, r: 1.5, van: t, raak: t + 1.25 * q, tot: t + 1.25 * q + .4 }); } return l; },
  vuur(k, d, r, q) { const o = d[Math.floor(k() * d.length)], h = Math.atan2(o[0] - KOP.x, o[1] - KOP.z), l = [], n = r ? 3 : 1; for (let i = 0; i < n; i++) l.push({ v: 'strook', x: KOP.x, z: KOP.z, h: h + (i - (n - 1) / 2) * .52, b: 1.35, l: 21, van: 0, raak: 1.3 * q, tot: 1.3 * q + .9 }); if (r > 1) for (const s of [-1, 1]) l.push({ v: 'strook', x: KOP.x, z: KOP.z, h: h + s * .26, b: 1.1, l: 21, van: 1.3 * q + .5, raak: 2.7 * q + .5, tot: 2.7 * q + 1.2 }); return l; },
  poot(k, d, r, q, duo) { const l = [], n = r > 1 ? 2 : 1; for (let i = 0; i < n; i++) { const o = d[i % d.length], t = i * 1.5 * q, x = o[0], z = o[1]; l.push({ v: 'cirkel', x, z, r: 2.7, van: t, raak: t + 1.2 * q, tot: t + 1.2 * q + .4, poot: x < 0 ? 0 : 1 }); if (r) l.push({ v: 'ring', x, z, snel: 7, van: t + 1.2 * q, raak: t + 1.2 * q, tot: t + 1.2 * q + 2.6 }); } return l; },
  balk(k, d, r, q) { const s = k() < .5 ? -1 : 1, v = (r > 1 ? 1.75 : 1.45) / q, h = k() * TAU; return [{ v: 'balk', h, om: s * v, van: 0, raak: 1.3, tot: 1.3 + TAU * (r > 1 ? 1.1 : .8) / v }]; },
  baan(k, d, r, q) { const l = [], schuin = r > 0 && k() < .5 ? .6 : 0, eerst = k() < .5 ? 0 : 1; for (let g = 0; g < 2 + (r > 1 ? 1 : 0); g++) for (let i = -2; i <= 2; i++) { const x = (i + ((g + eerst) % 2) * .5) * 4.4; if (Math.abs(x) > 9.5) continue; const t = g * 1.7 * q, c = Math.cos(schuin), s = Math.sin(schuin); l.push({ v: 'strook', x: x * c - s * 11, z: -x * s - c * 11, h: schuin, b: 1.05, l: 22, van: t, raak: t + 1.3 * q, tot: t + 1.3 * q + .45, recht: 1 }); } return l; },
  schuil(k, d, r, q) { const h = k() * TAU, a = 2 + k() * 4; return [{ v: 'schuil', x: Math.cos(h) * a, z: Math.sin(h) * a * .8 + .6, r: 2.3, van: 0, raak: 2.5 * q, tot: 2.5 * q + .8 }]; },
  volg(k, d, r, q, duo) { const l = []; for (let g = 0; g < 2 + (r > 0 ? 1 : 0); g++) for (let i = 0; i < d.length; i++) { const t = g * 1.25; l.push({ v: 'volg', wie: i, x: d[i][0], z: d[i][1], r: 1.9, van: t, vast: t + 1.0, raak: t + 1.0 + .62 * q, tot: t + 1.0 + .62 * q + .35 }); } return l; },
  // wortels: rechte lijnen dwars door de plek waar je staat, elke keer uit een andere hoek
  wortel(k, d, r, q) { const l = [], n = 3 + r; for (let i = 0; i < n; i++) { const o = d[i % d.length], h = k() * TAU, t = i * .75 * q, x = klem(o[0] + (k() - .5) * 3 * (i ? 1 : 0), -7, 7), z = klem(o[1] + (k() - .5) * 3 * (i ? 1 : 0), -7, 7); l.push({ v: 'strook', x: x - Math.sin(h) * 11, z: z - Math.cos(h) * 11, h, b: 1.05, l: 22, van: t, raak: t + 1.25 * q, tot: t + 1.25 * q + .45, recht: 1, doorn: 1 }); } return l; },
  // spiraal: van het midden naar buiten. In ronde drie met twee armen
  spiraal(k, d, r, q) { const l = [], arm = r > 1 ? 2 : 1, n = 15, h0 = k() * TAU, s = k() < .5 ? -1 : 1; for (let a = 0; a < arm; a++) for (let i = 0; i < n; i++) { const h = h0 + a * Math.PI + s * i * .55, w = .8 + i * .52, t = i * .15; l.push({ v: 'cirkel', x: Math.sin(h) * w, z: Math.cos(h) * w, r: 1.45, van: t, raak: t + 1.25 * q, tot: t + 1.25 * q + .4 }); } return l; },
  // tij: eerst uit het midden, dan juist erin, of andersom
  tij(k, d, r, q) { const l = [], n = r > 1 ? 3 : 2; let in_ = k() < .5, t = 0; for (let i = 0; i < n; i++) { const w = (i ? 1.9 : 2.1) * q; l.push(in_ ? { v: 'cirkel', x: 0, z: 0, r: 4.6, van: t, raak: t + w, tot: t + w + .5, doorn: 1 } : { v: 'schuil', x: 0, z: 0, r: 4.2, van: t, raak: t + w, tot: t + w + .5, doorn: 1 }); t += w + .15; in_ = !in_; } return l; }
};
export const bouwAanval = (s, zaad, doel, ronde, tempo) => AANVAL[s](maakKans(zaad), doel, ronde, tempo, doel.length > 1);
// doet gevaar g op tijd t pijn op plek x, z, y hoog?
export function raakt(g, t, x, z, y) {
  if (t < g.raak || t > g.tot) return false; const u = t - g.raak;
  if (g.v === 'cirkel' || g.v === 'volg') return u < .16 && y < 1.6 && Math.hypot(x - g.x, z - g.z) < g.r + .1;
  if (g.v === 'strook') { const s = Math.sin(g.h), c = Math.cos(g.h), dx = x - g.x, dz = z - g.z, langs = dx * s + dz * c; return langs > 0 && langs < g.l && Math.abs(dx * c - dz * s) < g.b + .05; }
  if (g.v === 'ring') return y < .45 && Math.abs(Math.hypot(x - g.x, z - g.z) - u * g.snel) < .3 && u > .12;
  if (g.v === 'balk') { if (y > .55) return false; const h = g.h + g.om * u, l = x * Math.sin(h) + z * Math.cos(h); return l > .4 && Math.abs(x * Math.cos(h) - z * Math.sin(h)) < .38; }
  if (g.v === 'schuil') return u < .3 && Math.hypot(x - g.x, z - g.z) > g.r;
  return false;
}

/* ---------- het gevecht. meld(soort, ...) voor beeld en geluid, stuur(bericht) voor de ander ---------- */
export function maakGevecht({ nr, stoer = false, duo = false, ik = 0, zaad = 1, meld = () => {}, stuur = () => {} }) {
  const baas = BAZEN[nr], kans = maakKans(zaad), HART = duo ? 5 : 6, tempo = baas.tempo * (stoer ? .78 : 1); let host = !duo || ik === 0;
  const speler = (i) => ({ i, x: duo ? (i ? 2 : -2) : 0, z: 5, y: 0, vx: 0, vz: 0, vy: 0, yaw: Math.PI, hart: HART, neer: false, heel: 0, draagt: false, grond: true, veilig: 0, help: 0, klap: 9, gooi: 9 });
  const P = duo ? [speler(0), speler(1)] : [speler(0)], mij = P[duo ? ik : 0]; let hem = duo ? P[1 - ik] : null; const ver = { x: hem ? hem.x : 0, z: 5, y: 0, r: Math.PI, t: 0 };
  const schildMax = () => Math.round((duo ? 12 : 7) + g.ronde * (duo ? 2 : 1)), wondMax = () => (duo ? 30 : 16) + g.ronde * (duo ? 4 : 2);
  const g = { nr, baas, stoer, HART, P, mij, get hem() { return hem; }, get host() { return host; }, get duo() { return duo; }, fase: 'begin', t: 0, ronde: 0, schild: 0, wond: 0, bollen: [], hart: null, plaat: [0, 0], samen: 0, aanval: null, gevaren: [], at: 0, tijd: 0 };
  let nBol = 1, bolT = 0, rust = 2, vorige = '', nA = 0, zendT = 0, vol = 0, slaT = 0; const weg = new Set(), later = [];
  g.schild = schildMax(); g.wond = wondMax(); g.schildMax = g.schild; g.wondMax = g.wond;
  const zeg = (o) => { if (hem) stuur(o); };
  const stand = () => ({ k: 'f', f: g.fase, t: Math.round(g.t * 100) / 100, r: g.ronde, s: g.schild, w: g.wond, b: g.bollen.map((b) => [b.id, b.x, b.z]), h: g.hart && [g.hart.id, g.hart.x, g.hart.z], p: g.plaat.map((x) => x > 0 ? 1 : 0) }), zend = () => { zendT = .9; zeg(stand()); };
  function fase(f) { const was = g.fase; g.fase = f; g.t = 0; if (f === 'schild') { g.plaat = [0, 0]; g.samen = 0; } if (f === 'duizelig' || f === 'gewonnen' || f === 'verloren' || f === 'brul') { g.gevaren = []; g.aanval = null; } if (f === 'duizelig' || f === 'gewonnen') { mij.draagt = false; g.bollen = []; } meld('fase', f, was); if (host) zend(); }
  const plekVrij = () => { for (let i = 0; i < 30; i++) { const h = kans() * TAU, a = 2 + Math.sqrt(kans()) * 5.6, x = Math.round(Math.cos(h) * a * 100) / 100, z = Math.round(Math.sin(h) * a * 100) / 100; if (P.every((p) => Math.hypot(p.x - x, p.z - z) > 3) && g.bollen.every((b) => Math.hypot(b.x - x, b.z - z) > 3)) return { x, z }; } return { x: 0, z: 3 }; };

  /* ---------- wat de gastheer beslist ---------- */
  const doel = () => P.map((p) => [Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100]);
  function kiesAanval() { const l = baas.rondes[g.ronde].filter((s) => s !== vorige), s = l[Math.floor(kans() * l.length)] || vorige, z = Math.floor(kans() * 1e9), d = doel(); vorige = s; nA++; zeg({ k: 'a', n: nA, s, z, d }); start(s, z, d); }
  function start(s, z, d) { g.aanval = s; g.at = 0; g.gevaren = bouwAanval(s, z, d, g.ronde, tempo); g.gevaren.forEach((q) => { q.klaar = false; }); g.lang = Math.max(...g.gevaren.map((q) => q.tot)); meld('aanval', s, g.gevaren); }
  function geraaktSchild(i) { if (g.fase !== 'schild') return; g.schild = Math.max(0, g.schild - 1); meld('schild', i, g.schild); if (!g.schild) fase('platen'); else zend(); }
  function gewond(i) { if (g.fase !== 'duizelig') return; g.wond = Math.max(0, g.wond - 1); meld('wond', i, g.wond); if (g.wond) { zendT = Math.min(zendT, .2); return; } g.ronde++; if (g.ronde > 2) { g.ronde = 2; return fase('gewonnen'); } g.wond = g.wondMax = wondMax(); g.schild = g.schildMax = schildMax(); hartje(); fase('brul'); }
  const hartje = () => { if (P.some((p) => p.hart < HART)) g.hart = { id: nBol++, ...plekVrij() }; };
  function regie(dt) {
    if (g.fase === 'begin' && g.t > 2.6) fase('schild'); if (g.fase === 'brul' && g.t > 2.4) { rust = .6; fase('schild'); }
    if (g.fase === 'schild' || g.fase === 'platen') {
      if (!g.aanval && (rust -= dt) <= 0) kiesAanval();
      if (g.fase === 'schild') { if (g.bollen.length < (duo ? 3 : 2) && (bolT -= dt) <= 0) { bolT = duo ? .9 : 1.3; g.bollen.push({ id: nBol++, ...plekVrij() }); zend(); } }
      else {
        const op = PLATEN.map(([x, z]) => P.find((p) => !p.neer && Math.hypot(p.x - x, p.z - z) < PLAAT_R)), was = g.plaat.map((x) => x > 0);
        // met zijn tweeën tegelijk erop, alleen blijft een plaat vijf tellen branden
        g.plaat = g.plaat.map((x, i) => op[i] ? (duo ? .25 : 5) : Math.max(0, x - dt)); if (g.plaat.some((x, i) => (x > 0) !== was[i])) { meld('plaat', g.plaat); zend(); }
        g.samen = g.plaat[0] > 0 && g.plaat[1] > 0 ? g.samen + dt : 0; if (g.samen > (duo ? .55 : .1)) fase('duizelig');
      }
    }
    if (g.fase === 'duizelig' && g.t > 8) { g.schild = g.schildMax = Math.ceil(schildMax() / 2); hartje(); rust = 1; fase('schild'); }
    if (P.every((p) => p.neer) && g.fase !== 'verloren' && g.fase !== 'gewonnen') fase('verloren');
    if ((zendT -= dt) <= 0) zend();
  }

  /* ---------- mijn eigen speler ---------- */
  function au(x = 0, z = 1) { if (mij.veilig > 0 || mij.neer || g.fase === 'gewonnen' || g.fase === 'verloren') return; mij.hart--; mij.veilig = 1.6; mij.vx = x * 7; mij.vz = z * 7; if (mij.hart <= 0) { mij.hart = 0; mij.neer = true; mij.draagt = false; mij.heel = 0; meld('neer', mij); } else meld('au', mij); vol = 0; }
  g.doet = () => mij.neer ? '' : g.fase === 'duizelig' && bijKop() ? 'sla' : mij.draagt && g.fase === 'schild' ? 'gooi' : 'spring'; const bijKop = () => Math.hypot(mij.x - NEER.x, mij.z - NEER.z) < NEER.r;
  function tik() {
    const d = g.doet(); if (d === 'sla') { if (slaT > 0) return; slaT = .2; mij.klap = 0; meld('sla', mij); zeg({ k: 'sla' }); if (host) gewond(mij.i); }
    else if (d === 'gooi') { mij.draagt = false; mij.gooi = 0; mij.yaw = Math.atan2(KOP.x - mij.x, KOP.z - mij.z); meld('gooi', mij); zeg({ k: 'gooi' }); if (host) later.push({ t: .55, f: () => geraaktSchild(mij.i) }); }
    else if (d === 'spring' && mij.grond) { mij.vy = 8.8; mij.grond = false; meld('sprong', mij); }
  }
  function loop(dt, inv) {
    const p = mij, l = Math.hypot(inv.x, inv.z), mag = !p.neer && g.fase !== 'verloren'; const wx = mag ? inv.x * 7.2 : 0, wz = mag ? inv.z * 7.2 : 0, k = na(p.grond ? 13 : 7, dt); p.vx += (wx - p.vx) * k; p.vz += (wz - p.vz) * k; p.x += p.vx * dt; p.z += p.vz * dt;
    const a = Math.hypot(p.x, p.z), m = RAND - .55; if (a > m) { p.x *= m / a; p.z *= m / a; } if (g.fase === 'duizelig') { const dx = p.x - NEER.x, dz = p.z - NEER.z - .2, q = Math.hypot(dx / 1.9, dz / 2.2); if (q < 1 && q > .01) { p.x = NEER.x + dx / q; p.z = NEER.z + .2 + dz / q; } }   // niet door de kop heen lopen
    if (!p.grond) { p.vy -= 24 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; p.grond = true; meld('land', p); } }
    if (l > .12 && mag && p.klap > .25 && p.gooi > .3) p.yaw += Math.atan2(Math.sin(Math.atan2(inv.x, inv.z) - p.yaw), Math.cos(Math.atan2(inv.x, inv.z) - p.yaw)) * na(14, dt); if (p.klap < .25) p.yaw = Math.atan2(NEER.x - p.x, NEER.z - p.z);
    p.veilig -= dt; slaT -= dt; if (inv.tik && mag) tik();
    if (p.neer) { // de ander helpt je overeind: hij staat naast je
      const bij = hem && !hem.neer && Math.hypot(hem.x - p.x, hem.z - p.z) < 1.9; const was = p.heel; p.heel = klem(p.heel + (bij ? dt : -dt * .5), 0, HELP); if (bij && !was) meld('hulp', p); if (p.heel >= HELP) { p.neer = false; p.heel = 0; p.hart = 2; p.veilig = 2.2; meld('op', p); } return; }
    for (const q of g.gevaren) if (raakt(q, g.at, p.x, p.z, p.y)) { const ox = q.v === 'strook' ? Math.cos(q.h) * Math.sign((p.x - q.x) * Math.cos(q.h) - (p.z - q.z) * Math.sin(q.h) || 1) : p.x - (q.x || 0), oz = q.v === 'strook' ? -Math.sin(q.h) * Math.sign((p.x - q.x) * Math.cos(q.h) - (p.z - q.z) * Math.sin(q.h) || 1) : p.z - (q.z || 0), s = q.v === 'schuil' ? -.3 : 1, o = Math.hypot(ox, oz) || 1; au(ox / o * s, oz / o * s); }
    if (p.y < 1.4) { if (!p.draagt && g.fase === 'schild') { const b = g.bollen.find((b) => Math.hypot(b.x - p.x, b.z - p.z) < 1.15); if (b) { p.draagt = true; pak(b.id); zeg({ k: 'pak', id: b.id }); meld('pak', p, b); } } if (g.hart && p.hart < HART && Math.hypot(g.hart.x - p.x, g.hart.z - p.z) < 1.15) { p.hart++; const b = g.hart; pak(b.id); zeg({ k: 'pak', id: b.id }); meld('hart', p, b); } }
  }
  function pak(id) { weg.add(id); g.bollen = g.bollen.filter((b) => b.id !== id); if (g.hart && g.hart.id === id) g.hart = null; }

  /* ---------- de ander ---------- */
  const getal = (x, m) => Number.isFinite(x) ? klem(x, -m, m) : 0;
  g.plek = () => { const r = (x) => Math.round(x * 100) / 100; return { k: 'p', x: r(mij.x), z: r(mij.z), y: r(mij.y), r: r(mij.yaw), h: mij.hart, o: mij.neer ? 1 : 0, d: mij.draagt ? 1 : 0, e: r(mij.heel), v: r(Math.hypot(mij.vx, mij.vz)) }; };
  g.binnen = (b) => {
    if (!hem || !b) return;
    if (b.k === 'p') { const eerst = !ver.er; Object.assign(ver, { er: true, x: getal(b.x, 12), z: getal(b.z, 12), y: getal(b.y, 5), r: getal(b.r, 1e3), v: getal(b.v, 12), t: 0 }); if (eerst || Math.hypot(ver.x - hem.x, ver.z - hem.z) > 5) { hem.x = ver.x; hem.z = ver.z; } const was = hem.neer, wasH = hem.hart; hem.hart = klem(Math.floor(getal(b.h, 9)), 0, 9); hem.neer = !!b.o; hem.draagt = !!b.d; hem.heel = getal(b.e, HELP); if (hem.neer !== was) meld(was ? 'op' : 'neer', hem); else if (hem.hart < wasH) meld('au', hem); }
    else if (b.k === 'a' && !host && AANVAL[b.s] && Array.isArray(b.d)) { if (g.fase === 'schild' || g.fase === 'platen') start(b.s, b.z | 0, b.d.slice(0, 2).map((q) => [getal(q[0], 12), getal(q[1], 12)])); }
    else if (b.k === 'gooi') { hem.gooi = 0; meld('gooi', hem); if (host) later.push({ t: .55, f: () => geraaktSchild(hem ? hem.i : 0) }); }
    else if (b.k === 'sla') { hem.klap = 0; meld('sla', hem); if (host) gewond(hem.i); }
    else if (b.k === 'pak') { pak(b.id); meld('weg', hem, b.id); }
    else if (b.k === 'f' && !host) {
      const s0 = g.schild, w0 = g.wond, r0 = g.ronde; g.ronde = klem(b.r | 0, 0, 2); g.schild = getal(b.s, 99); g.wond = getal(b.w, 99); if (g.ronde !== r0) { g.schildMax = g.schild; g.wondMax = g.wond; } if (g.schild > g.schildMax || b.f === 'schild' && g.fase === 'duizelig') g.schildMax = g.schild; g.bollen = (b.b || []).filter((q) => !weg.has(q[0])).map(([id, x, z]) => ({ id, x, z })); g.hart = b.h && !weg.has(b.h[0]) ? { id: b.h[0], x: b.h[1], z: b.h[2] } : null; const p0 = g.plaat.join(); g.plaat = [b.p[0], b.p[1]]; if (p0 !== g.plaat.join()) meld('plaat', g.plaat);
      if (b.f !== g.fase) fase(b.f); if (g.schild < s0 && g.ronde === r0) meld('schild', -1, g.schild); if (g.wond < w0 && g.ronde === r0) meld('wond', -1, g.wond); g.t = Math.max(g.t, getal(b.t, 999));
    }
  };
  // de ander is weg: ik ga alleen verder, met minder werk
  g.alleen = () => { if (!hem) return; P.splice(P.indexOf(hem), 1); hem = null; duo = false; host = true; if (g.schild > 6) g.schild = 6; if (g.wond > 14) g.wond = 14; g.schildMax = Math.max(g.schild, 1); g.wondMax = Math.max(g.wond, 1); mij.hart = Math.max(mij.hart, 2); mij.neer = false; rust = 1.5; };

  g.stap = (dt, inv) => {
    g.t += dt; g.tijd += dt; for (const p of P) { p.klap += dt; p.gooi += dt; }
    if (g.aanval) { g.at += dt; for (const q of g.gevaren) { if (q.v === 'volg' && g.at >= q.van && g.at < q.vast) { const p = P[Math.min(q.wie, P.length - 1)]; q.x += (p.x - q.x) * na(9, dt); q.z += (p.z - q.z) * na(9, dt); } if (!q.klaar && g.at >= q.raak) { q.klaar = true; meld('klap', q); } } if (g.at > g.lang) { g.aanval = null; g.gevaren = []; rust = lerp(1.15, .55, g.ronde / 2) * (stoer ? .7 : 1) * (g.fase === 'platen' ? 1.3 : 1); } }
    loop(dt, inv); if (hem) { ver.t += dt; const k = na(14, dt); hem.x += (ver.x - hem.x) * k; hem.z += (ver.z - hem.z) * k; hem.y += (ver.y - hem.y) * na(20, dt); hem.grond = hem.y < .05; hem.v = ver.v; hem.yaw += Math.atan2(Math.sin(ver.r - hem.yaw), Math.cos(ver.r - hem.yaw)) * k; }
    for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) later.splice(i, 1)[0].f();
    if (host) regie(dt);
  };
  return g;
}

/* ---------- een speler van de computer, voor de tests: ziet gevaar na `traag` seconden en kiest de veiligste plek ---------- */
export function maakRobot(g, { traag = .3, slordig = 0, kans = Math.random } = {}) {
  let denk = 0, wil = [0, 0], spring = false, tikT = 0; return (dt) => {
    const p = g.mij, uit = { x: 0, z: 0, tik: false }; if (p.neer) return uit;
    if ((denk -= dt) <= 0) { denk = .12; let best = -1e9; const doelen = g.hem && g.hem.neer ? [[g.hem.x, g.hem.z]] : g.fase === 'duizelig' ? [[NEER.x + (p.i ? 2 : -2), NEER.z + 2.6]] : g.fase === 'platen' ? [PLATEN[g.hem ? p.i : g.plaat[0] > 0 ? 1 : 0]] : !p.draagt && g.bollen.length ? [...g.bollen].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 1).map((b) => [b.x, b.z]) : [[0, 2]];
      const opties = [[p.x, p.z]]; for (let i = 0; i < 16; i++) for (const a of [1.5, 3.2]) opties.push([p.x + Math.sin(i / 16 * TAU) * a, p.z + Math.cos(i / 16 * TAU) * a]); for (const d of doelen) opties.push(d);
      for (const [x, z] of opties) { if (Math.hypot(x, z) > RAND - .6) continue; let s = -Math.min(...doelen.map((d) => Math.hypot(d[0] - x, d[1] - z))) * .6 - Math.hypot(x - p.x, z - p.z) * .05 + (kans() - .5) * slordig; for (const q of g.gevaren) { if (g.at < q.van + traag || g.at > q.tot || q.v === 'ring' || q.v === 'balk') continue; const over = q.raak - g.at; if (over > 1.6) continue; const w = Math.hypot(x - q.x, z - q.z), t = Math.hypot(x - p.x, z - p.z) / 6.6; if (q.v === 'schuil' ? w > q.r - .3 : raakt({ ...q, raak: 0, tot: 1 }, .01, x, z, 0) || (q.v !== 'strook' && w < q.r + .35)) s -= 40 / (1 + Math.max(0, over)) ; if (over > 0 && t > over && q.v !== 'schuil') s -= 4; } if (s > best) { best = s; wil = [x, z]; } } }
    const dx = wil[0] - p.x, dz = wil[1] - p.z, a = Math.hypot(dx, dz); if (a > .25) { const m = Math.min(1, a * 1.6); uit.x = dx / a * m; uit.z = dz / a * m; }
    for (const q of g.gevaren) { const u = g.at + .22 - q.raak; if (u < 0 || !p.grond || kans() < slordig * .02) continue; if (q.v === 'ring' && Math.abs(Math.hypot(p.x - q.x, p.z - q.z) - u * q.snel) < .7) uit.tik = !p.draagt || g.doet() === 'spring'; if (q.v === 'balk') { const h = q.h + q.om * u, l = p.x * Math.sin(h) + p.z * Math.cos(h); if (l > 0 && Math.abs(p.x * Math.cos(h) - p.z * Math.sin(h)) < 1.0 + .0 * l) uit.tik = true; } }
    if (!uit.tik && g.doet() !== 'spring' && (tikT -= dt) <= 0) { tikT = .27; uit.tik = true; } return uit;
  };
}

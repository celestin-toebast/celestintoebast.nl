// Drakenkart, de regels: drie banen, karts, driften, voorwerpen en computerspelers. Geen beeld, dus ook los te testen.
// Gebruikt maakBaan van Drakenrace (plein-race.js). Iedereen rijdt in baanmaten: s = meters langs de baan, d = meters naar rechts van het midden, h = hoeveel hij naar rechts kijkt.
// Renner 0 tot en met mensen - 1 zijn spelers, de rest rijdt vanzelf. Per speler één invoer: { stuur, drift (vast), truc (tik), ding (tik) }.
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, na = (k, dt) => 1 - Math.exp(-dt * k);
const { WAGENS } = await import(new URL('./kart-wagens.js' + new URL(import.meta.url).search, import.meta.url));
const toeval = (i) => { const x = Math.sin(i * 127.1 + 11.3) * 43758.5; return x - Math.floor(x); };

/* ---------- de banen. Punt: [x, hoogte, z, soort tot het volgende punt, halve breedte]. s = steen, b = houten brug, g = grot, x = gat om over te springen, o = steen zonder rand ---------- */
export const BANEN = [
  { naam: 'Lampionbaai', wat: 'Breed en vlot, met één sprong', sfeer: 'bloesem', weg: 'zand', stoep: [0xd8402c, 0xf4e6d0], kleur: 0xff8fb4, blad: 0xf06a9a, blad2: 0xffb0c8, punten: [
    [96, 1, 30, 's', 7.6], [96, 1, -16, 's', 7.4], [78, 2, -62, 's', 7.2], [36, 4, -84, 's', 7], [-8, 6, -74, 'b', 6.2], [-46, 7, -52, 's', 7], [-60, 7, -14, 's', 7], [-34, 7, 12, 's', 7], [2, 7.6, 14, 's', 7], [21, 7.4, 15, 'x', 7], [36, 5, 18, 's', 7.4], [54, 3.4, 44, 's', 7], [38, 2.4, 78, 's', 7], [-4, 2, 82, 'g', 6.6], [-46, 1, 66, 's', 7], [-88, 0, 62, 's', 7], [-112, 0, 92, 's', 7], [-88, 0, 124, 's', 7], [-34, 1, 126, 'b', 6.4], [20, 1, 122, 's', 7.2], [70, 1, 114, 's', 7.4], [94, 1, 78, 's', 7.6]] },
  { naam: 'Smidsvuur', wat: 'Lava, grotten en scherpe bochten', sfeer: 'vuur', weg: 'basalt', stoep: [0x2a2229, 0xf08a1c], lamp: 0xff5a1c, lamp2: 0xe0280c, K: { lak: 0x7a1c18, lakDonker: 0x2c1218, dak: 0x2a2430, dakRand: 0x5a4a58 }, kleur: 0xff6a2a, blad: 0xf0762e, blad2: 0xffb040, punten: [
    [-96, 2, 20, 's', 7], [-96, 2, -30, 's', 7], [-78, 3, -74, 's', 6.8], [-36, 5, -96, 's', 6.8], [6, 6, -80, 'g', 6.4], [16, 7, -42, 'g', 6.4], [52, 8, -28, 's', 6.8], [84, 9, -54, 's', 6.8], [116, 10, -34, 's', 6.8], [112, 11, 8, 's', 6.8], [82, 11.4, 30, 's', 6.8], [66, 11.2, 40, 'x', 6.8], [51, 8.8, 50, 's', 7.2], [20, 6.4, 62, 's', 6.8], [-4, 5, 36, 's', 6.6], [-32, 4, 18, 'g', 6.4], [-56, 3, 46, 'g', 6.4], [-32, 2, 80, 's', 6.8], [6, 2, 110, 's', 6.8], [-26, 2, 134, 'b', 6.2], [-76, 2, 122, 's', 6.8], [-98, 2, 72, 's', 7]] },
  { naam: 'Kristalpas', wat: 'Hoog, glad en vol sprongen', sfeer: 'sneeuw', weg: 'ijs', stoep: [0x1f6ad0, 0xf2f7ff], lamp: 0xffb45a, lamp2: 0xff7a2c, K: { lak: 0x1f5a9c, lakDonker: 0x12305c, dak: 0x4a7ab0, dakRand: 0xb8d4f0, goud: 0xd8dcec }, kleur: 0x8fb4ff, blad: 0x9fc4ff, blad2: 0xe4edfb, punten: [
    [-20, 4, 112, 's', 7], [30, 4, 112, 's', 7], [72, 5, 98, 's', 6.8], [92, 7, 60, 'b', 6.2], [80, 9, 20, 's', 6.8], [44, 11, 8, 's', 6.8], [34, 13, -26, 's', 6.8], [64, 15, -54, 's', 6.8], [50, 17, -92, 's', 6.8], [6, 18.6, -102, 's', 6.8], [-13, 18.4, -98, 'x', 6.8], [-29, 15.8, -92, 's', 7.2], [-54, 14, -66, 'g', 6.4], [-38, 13, -30, 'g', 6.4], [-20, 12, 2, 's', 6.8], [-46, 10.5, 30, 'o', 7], [-82, 9, 22, 's', 6.8], [-104, 8.6, -4, 's', 6.8], [-130, 8, 18, 's', 6.8], [-131, 7.6, 40, 'x', 6.8], [-126, 5, 56, 's', 7.2], [-104, 4, 92, 's', 6.8], [-64, 4, 110, 's', 7]] }
];
// dezelfde banen met alle bochten andersom, voor de Spiegelbeker
export const SPIEGEL = BANEN.map((q) => ({ ...q, bron: q, punten: q.punten.map(([x, ...r]) => [-x, ...r]) }));
export const KLASSEN = [{ naam: 'Rustig', top: 22.5, wat: 'Om te leren' }, { naam: 'Snel', top: 26.5, wat: 'Zoals het hoort' }, { naam: 'Razend', top: 30.5, wat: 'Voor kenners' }];
export const RONDEN = 3, AANTAL = 8, PUNTEN = [10, 8, 6, 5, 4, 3, 2, 1];
// de computerspelers: voertuig (alleen voor het oog, ze rijden allemaal even goed), lak van de kart, huid, buik en broek van de draak
export const RIJDERS = [
  { naam: 'Vonk', wagen: 'racemotor', lak: 0xff8a1e, huid: 0xff8a1e, buik: 0xffe0a0, broek: 0x5a2a6e, durf: 1, vals: .5 }, { naam: 'Nevel', wagen: 'racer', lak: 0x35b8e8, huid: 0x35b8e8, buik: 0xe2f6ff, broek: 0x27356e, durf: .6, vals: .3 }, { naam: 'Mos', wagen: 'truck', lak: 0x8a5a2a, huid: 0x6fae42, buik: 0xf0f2b0, broek: 0x6b4030, durf: .3, vals: .2 }, { naam: 'Pruim', wagen: 'kart', lak: 0xa35cf0, huid: 0xa35cf0, buik: 0xffd6f0, broek: 0x1f4f5c, durf: .8, vals: .9 },
  { naam: 'Zilver', wagen: 'kart', lak: 0xc9d2ea, huid: 0xb4bfda, buik: 0xffffff, broek: 0xa3211c, durf: .5, vals: .6 }, { naam: 'Roos', wagen: 'cross', lak: 0xff6fa8, huid: 0xf47aa8, buik: 0xffe6f0, broek: 0x4a2a6a, durf: .7, vals: .4 }, { naam: 'Roet', wagen: 'chopper', lak: 0x3a3650, huid: 0x4d4866, buik: 0xffa060, broek: 0x8a1c20, durf: .9, vals: .8 }];
const STUUR = 1.5, ZW = 27;                                              // draaisnelheid en zwaartekracht
export const TRAP = [.55, 1.25, 2.1], TURBO = [0, .75, 1.3, 2];          // zo lang driften voor blauw, oranje en paars, en hoeveel turbo dat geeft

// Samen op twee telefoons (kart-samen.js): elke telefoon rekent zijn eigen speler uit, en één van de twee ook de computerspelers. ver = de nummers die de andere telefoon uitrekent, ruil = speler 0 en 1 staan
// daar andersom, zend(gebeurtenis) = wat de ander moet weten. Of je geraakt wordt beslist altijd je eigen telefoon.
// mensen = aantal spelers, wagens = per speler zijn voertuig (kart-wagens.js), hulp = hoeveel de bocht vanzelf meestuurt per speler (op tv meer, want daar zit vertraging in)
export function maakKartRace(baan, { mensen = 1, wagens = [], klasse = 1, hulp = .45, toevallig = Math.random, meld = () => {}, ver = [], ruil = false, zend = () => {} } = {}) {
  const R = toevallig, L = baan.L, b = {}, b2 = {}, VMAX = KLASSEN[klasse].top, moeilijk = klasse / 2, einde = L * RONDEN, wikkel = (a) => a - L * Math.round(a / L), veilig = (s) => 'sbgo'.includes(baan.soort[baan.idx(s)]), hussel = (l) => l.map((x) => [R(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const daar = (nr) => ruil && nr < 2 ? 1 - nr : nr;   // zijn nummer op de andere telefoon
  // de computer staat vooraan, de spelers achteraan in willekeurige volgorde
  const start = [...hussel(Array.from({ length: AANTAL - mensen }, (_, i) => mensen + i)), ...hussel(Array.from({ length: mensen }, (_, i) => i))].map((nr) => daar(nr));
  const renners = Array.from({ length: AANTAL }, (_, nr) => { const g = start.indexOf(nr), mens = nr < mensen; return { nr, mens, robot: !mens, ver: ver.includes(nr), net: null, stil: 0, worp: 0, wie: mens ? null : RIJDERS[nr - mensen], wagen: mens ? (WAGENS[wagens[nr]] ? wagens[nr] : 'kart') : RIJDERS[nr - mensen].wagen, rijd: mens && WAGENS[wagens[nr]] || WAGENS.kart, s: -5 - g * 3.1, d: (g % 2 ? 1 : -1) * 2.5, h: 0, v: 0, y: 0, vy: 0, grond: true, lucht: 0, hupje: false, salto: 0, saltoGoed: false, drift: 0, laad: 0, trap: 0, wilDrift: false, magDrift: true, stuur: 0, turbo: 0, tol: 0, sloom: 0, klein: 0, rook: 0, vlucht: 0, schild: 0, veilig: 0, ding: null, dingT: 0, lamp: 0, totaal: 0, val: 0, slip: 0, duw: 0, stoot: 0, bots: 0, plaats: g + 1, klaar: 0, ronde: 1, kracht: 1, basis: 1, kunde: .6, fout: 0, foutT: 4 + R() * 9, foutS: 0, suf: 0, eigen: (R() - .5) * 2.4, eigenT: 0, gas: 0, tijden: [], beste: 0 }; });
  const spelers = renners.slice(0, mensen), bots = renners.slice(mensen);
  hussel(bots).forEach((q, i) => { const k = 1 - i / Math.max(1, bots.length - 1); q.basis = lerp(lerp(.85, .935, k), lerp(.885, .955, k), moeilijk); q.kunde = klem(lerp(.18, .95, moeilijk) + (k - .5) * .2); });

  /* wat er op de baan ligt */
  const lampions = [], kisten = [], strepen = [], ballen = [], honing = []; { const vrij = (s, l) => { for (let k = -4; k < l; k += 2) if (baan.soort[baan.idx(s + k)] === 'x') return false; return true; };
    [.12, .36, .6, .84].forEach((f) => { let s = f * L; while (!vrij(s, 14) || Math.abs(baan.kr[baan.idx(s)]) > .025) s += 4; for (let i = -2; i <= 2; i++) kisten.push({ s: s % L, d: i * baan.w[baan.idx(s)] * .36, t: 0 }); });
    const bij = (s, a) => kisten.some((k) => Math.abs(wikkel(k.s - s)) < a) || strepen.some((k) => Math.abs(wikkel(k.s - s)) < a);
    for (const g of baan.gaten) strepen.push({ s: (g.van - 24) * baan.stap, d: 0, l: 7 }); let n = 0; for (let s = L * .05; s < L && n < 5; s += 9) if (vrij(s, 16) && Math.abs(baan.kr[baan.idx(s + 4)]) < .012 && !bij(s, 60)) { strepen.push({ s, d: (n % 2 ? -1 : 1) * baan.w[baan.idx(s)] * .42, l: 7 }); n++; }
    let r = 0; for (let s = 30; s < L - 20; s += 34, r++) { if (!vrij(s, 14) || bij(s + 5, 14)) continue; const w = baan.w[baan.idx(s)] - 1.8; for (let k = 0; k < 5; k++) { const q = s + k * 2.7, l = baan.lijn[baan.idx(q)], d = r % 3 === 0 ? l : r % 3 === 1 ? klem(-l * .8 + Math.sin(k * .8) * 1.4, -w, w) : (toeval(r) > .5 ? 1 : -1) * w * .75; lampions.push({ s: q, d: klem(d, -w, w), y: .95, t: 0 }); } }
    for (const g of baan.gaten) for (let k = 0; k < 5; k++) lampions.push({ s: (g.van + (g.tot - g.van) * (k + .5) / 5) * baan.stap, d: 0, y: 2.6 + Math.sin((k + .8) / 5 * Math.PI) * 1.5, lucht: true, t: 0 }); }
  let klok = -3.6, aantalKlaar = 0;

  const turbo = (q, t, soort) => { if (q.turbo < t) q.turbo = t; meld('turbo', q, soort); }, los = (q) => { q.drift = q.laad = q.trap = 0; };
  // geeft true als het raak was
  function raak(q, van, soort) { if (q.ver || q.veilig > 0 || q.val > 0 || q.vlucht > 0 || q.klaar) return false; if (q.schild > 0) { q.schild = 0; q.veilig = .6; meld('schildweg', q); return false; } q.tol = q.mens ? .95 : 1.15; q.veilig = q.tol + 1.6; los(q); q.turbo = 0; const weg = Math.min(q.lamp, 3); q.lamp -= weg; meld('raak', q, { van, soort, weg }); zend(['raak', daar(q.nr), daar(van.nr), soort]); return true; }
  // hoe verder achteraan, hoe sterker het voorwerp
  function pakDing(q) { const p = (q.plaats - 1) / (AANTAL - 1), r = R(), K = p === 0 ? [['honing', .5], ['schild', .9], ['peper', 1]] : p < .4 ? [['vuurbal', .32], ['honing', .5], ['schild', .66], ['peper', .84], ['rook', 1]] : p < .8 ? [['vuurbal', .26], ['peper', .52], ['wind', .7], ['rook', .86], ['schild', .93], ['donder', 1]] : [['vuurbal', .16], ['peper', .46], ['wind', .6], ['donder', .74], ['gouden', 1]]; q.ding = K.find((k) => r < k[1])[0]; q.dingT = q.mens ? .75 : 1 + R() * 5; meld('ding', q, q.ding); }
  function gebruik(q) {
    const w = q.ding; if (!w || q.ver || q.dingT > 0 && q.mens || q.tol > 0 || q.val > 0 || q.vlucht > 0 || q.klaar) return false; q.ding = null; const id = daar(q.nr) * 1000 + ++q.worp; werp(q, w, id); zend(['gebruik', daar(q.nr), w, id]); return true;
  }
  // wat een voorwerp doet. oud = zo lang geleden gebeurde het op de andere telefoon
  function werp(q, w, id, oud = 0) {
    meld('gebruik', q, w);
    const voor = (ver) => renners.filter((o) => { const a = o.s - q.s; return o !== q && a > 0 && a < ver && !o.klaar; }), tref = (o, doe) => { if (o.schild > 0) { o.schild = 0; meld('schildweg', o); } else if (o.veilig <= 0 && !o.val && !o.vlucht) doe(); };
    if (w === 'peper') turbo(q, 1.8, 'peper'); if (w === 'schild') q.schild = 9;
    if (w === 'vuurbal') ballen.push({ id, s: q.s + 1.8 + 19 * oud, d: q.d, v: Math.max(q.v, 20) + 19, t: 3.2, van: q, y: q.y, doel: null });
    if (w === 'honing') { honing.push({ id, s: q.s - 2.2, d: q.d, t: 40, van: q, jong: .7 }); if (honing.length > 10) honing.shift(); }
    if (w === 'wind') { turbo(q, .8, 'wind'); voor(36).forEach((o) => tref(o, () => { o.sloom = 1.5; o.duw += (o.d >= q.d ? 1 : -1) * 5; meld('geblazen', o, q); })); }
    if (w === 'rook') voor(1e9).forEach((o) => tref(o, () => { o.rook = 4.2; meld('berookt', o, q); }));
    if (w === 'donder') voor(1e9).forEach((o) => tref(o, () => { o.klein = 3.6 + 1.2 * R(); o.ding = null; los(o); o.turbo = 0; meld('gekrompen', o, q); }));
    if (w === 'gouden') { q.vlucht = 5.2; q.turbo = 0; los(q); q.tol = 0; }
  }

  /* één kart vooruit. Voor iedereen dezelfde regels */
  function terug(q) { let s = q.sVal; while (!veilig(s) || !veilig(s + 3) || !veilig(s - 3)) s += 2; baan.bij(s, b); los(q); Object.assign(q, { s, d: 0, h: 0, v: 14, y: b.y + 4, vy: 0, grond: false, lucht: 0, val: 0, veilig: 2, turbo: 0, saltoGoed: false, salto: 0, tol: 0, hupje: false }); meld('terug', q); }
  function vlieg(q, dt) {   // gouden vlucht: een stuk vanzelf en snel over de baan, wie je raakt tolt
    q.vlucht -= dt; const eind = q.vlucht <= 0; q.v += (VMAX * 1.62 - q.v) * na(4, dt); baan.bij(q.s, b); q.s += q.v / (1 - klem(q.d * b.kr, -.6, .6)) * dt; q.d += (b.lijn * .7 - q.d) * na(2.6, dt); q.h += -q.h * na(6, dt); baan.bij(q.s, b); q.grond = false; q.vy = 0; q.lucht = 0; q.hupje = true;
    const i = baan.idx(q.s); let gy = b.y; if (b.soort === 'x') { const g = baan.gaten.find((x) => i >= x.van && i < x.tot); if (g) gy = lerp(baan.y[baan.W(g.van - 1)], baan.y[baan.W(g.tot)], (i - g.van) / (g.tot - g.van)); } q.y += (gy + 1.1 - q.y) * na(9, dt); if (eind) { if (b.soort === 'x') { q.vlucht = .05; return; } q.vlucht = 0; q.veilig = 1; turbo(q, .6, 'gouden'); }
  }
  function beweeg(q, dt) {
    q.dingT -= dt; for (const k of ['schild', 'veilig', 'sloom', 'rook', 'klein']) q[k] = Math.max(0, q[k] - dt); q.turbo = Math.max(0, q.turbo - dt * (q.drift ? .8 : 1));
    if (q.val > 0) { q.val -= dt; q.vy -= ZW * dt; q.y += q.vy * dt; q.s += q.v * .5 * dt; if (q.val <= 0) terug(q); return; } if (q.vlucht > 0) return vlieg(q, dt);
    baan.bij(q.s, b); let st = klem(q.stuur, -1, 1); if (q.tol > 0) { q.tol -= dt; st = 0; }
    // driften: vasthouden terwijl je stuurt. De kart maakt een hupje en gaat dwars
    if (!q.wilDrift) q.magDrift = true; if (q.wilDrift && q.magDrift && q.grond && !q.drift && Math.abs(st) > .22 && q.v > 12 && q.tol <= 0) { q.drift = Math.sign(st); q.laad = 0; q.trap = 0; q.vy = 3.2; q.grond = false; q.lucht = 0; q.hupje = true; q.magDrift = false; meld('drift', q); }
    if (q.drift) { q.laad += dt * (q.rijd.laad || 1) * (.72 + .5 * klem(st * q.drift, -.4, 1)); const t = TRAP.filter((x) => q.laad > x).length; if (t > q.trap) { q.trap = t; meld('trap', q, t); } if (!q.wilDrift || q.v < 8 || q.tol > 0) { const t2 = q.trap; los(q); if (t2 && q.tol <= 0) turbo(q, TURBO[t2] * (q.robot ? lerp(.1, .55, q.kunde) : 1), 'drift' + t2); } }
    if (q.grond) for (const k of strepen) { const a = wikkel(q.s - k.s); if (a > 0 && a < k.l && Math.abs(q.d - k.d) < 2 && q.turbo < .8) turbo(q, 1.05, 'strook'); }
    const mee = q.robot ? .45 : hulp, tempo = VMAX / 26.5, W = q.rijd, draai = W.draai * (q.drift ? q.drift * (.92 + .74 * st * q.drift) * 1.12 * (q.grond ? 1 : .6) : st * STUUR * (q.grond ? 1 : .3)) * lerp(1, tempo, .8);
    let doel = VMAX * W.top * q.kracht * (1 + q.lamp * .003) * (1 - (q.drift ? .025 : .085 * st * st)) - b.helling * 7; if (q.turbo > 0) doel = Math.max(doel, VMAX * lerp(q.kracht, 1, .5)) + 8 * tempo; if (q.sloom > 0) doel *= .62; if (q.klein > 0) doel *= .74; if (q.rook > 0 && q.robot) doel *= .9; if (q.tol > 0) doel = 6; if (q.klaar) doel = q.mens ? 15 : 18;
    q.v += (doel - q.v) * na(q.v < doel ? (q.turbo > 0 ? 5 : (q.robot ? 1.15 : 1.4) * W.trek) : q.tol > 0 ? 2.8 : q.sloom > 0 ? 3 : 1.5, dt);
    const ds = q.v * Math.cos(q.h) / (1 - klem(q.d * b.kr, -.6, .6)) * dt; q.h += draai * dt - b.kr * ds * (1 - (q.drift ? .1 : mee)); if (!q.drift && Math.abs(st) < .12) q.h -= q.h * na(2.4 + (q.robot ? 0 : (hulp - .45) * 6), dt);
    q.h = klem(q.h, -.95, .95); q.duw *= Math.exp(-dt * 5); q.d += (q.v * Math.sin(q.h) - (q.drift ? q.drift * 2.2 : 0) + q.duw) * dt; q.s += ds; baan.bij(q.s, b);
    // een stoeprand houdt je tegen, zonder rand val je eraf
    const rand = b.w - .95; if (Math.abs(q.d) > rand && b.soort !== 'x') { if (b.soort !== 'o') { const z = Math.sign(q.d); q.d = z * rand; if (q.h * z > .05) { if (q.h * z > .16 && q.stoot <= 0) { q.stoot = .5; q.v *= 1 - Math.min(.1, q.h * z * .2); meld('rand', q, z); } q.h = -z * .06; } q.duw = 0; } else if (Math.abs(q.d) > b.w + .3 && q.y < b.y + .6) valt(q); } q.stoot -= dt;
    // hoogte
    const gat = b.soort === 'x', gy = gat ? -99 : b.y - q.d * b.kant; if (q.grond) { const vrijY = q.y + q.vy * dt - ZW * .5 * dt * dt; if (gat || vrijY > gy + .03 && q.vy > 3) { q.grond = false; q.lucht = 0; q.hupje = !gat; if (gat) { q.vy = Math.max(q.vy, 7.6); meld('sprong', q); } q.y += q.vy * dt; } else { q.vy = klem((gy - q.y) / dt, -14, 12) * .3 + (q.vy || 0) * .7; q.y = gy; } }
    else { q.lucht += dt; q.vy -= ZW * dt; q.y += q.vy * dt; if (gat && q.hupje) { q.hupje = false; q.vy = Math.max(q.vy, 7.6); meld('sprong', q); } if (q.salto > 0) q.salto = Math.max(0, q.salto - dt / .52); if (!gat && q.y <= gy && q.y > gy - 2.4) { q.y = gy; const hard = q.vy < -5; q.vy = 0; q.grond = true; if (q.saltoGoed && q.salto < .25) turbo(q, 1, 'salto'); q.saltoGoed = false; q.salto = 0; if (!q.hupje || hard) meld('land', q, hard); } else if (q.y < b.y - 3.4) valt(q); }
  }
  function valt(q) { if (q.val > 0) return; q.val = .85; q.sVal = q.s; q.grond = false; q.vy = Math.min(q.vy, 1); los(q); meld('val', q); }
  const truc = (q) => { if (!q.grond && !q.hupje && q.salto <= 0 && !q.saltoGoed && q.lucht > .04 && !q.val && !q.vlucht) { q.salto = 1; q.saltoGoed = true; meld('salto', q); return true; } return false; };

  /* ---------- de computer. Rijdt ook voor een speler die klaar is of weg is ---------- */
  function denk(q, dt) {
    const kunde = q.kunde; baan.bij(q.s, b2); const kijk = 8 + q.v * .28;
    q.foutT -= dt; if (q.foutT <= 0) { q.foutT = lerp(5, 17, kunde) * (.6 + R() * .8); q.fout = lerp(.75, .35, kunde); q.foutS = R() < .6 ? (R() < .5 ? -1 : 1) * lerp(.8, .4, kunde) : 0; q.suf = q.foutS ? 0 : 1; } q.fout = Math.max(0, q.fout - dt);
    q.eigenT -= dt; if (q.eigenT <= 0) { q.eigenT = 2 + R() * 3; q.eigen = (R() - .5) * lerp(4.6, 1.6, kunde); }
    let doel = baan.bij(q.s + kijk, b).lijn + q.eigen; const w = b.w - 1.6;
    if (!q.ding) for (const k of kisten) { const a = wikkel(k.s - q.s); if (a > 3 && a < 26 && k.t <= 0 && Math.abs(k.d - q.d) < 3) { doel = k.d; break; } }
    for (const k of strepen) { const a = wikkel(k.s - q.s); if (a > 2 && a < 24 && kunde > .35 + .4 * toeval(q.nr + Math.floor(q.s / L) * 7 + k.s)) doel = k.d; }
    for (const k of honing) { const a = wikkel(k.s - q.s); if (a > 1 && a < 17 && Math.abs(k.d - doel) < 1.9 && toeval(k.d * 9 + q.nr) < .35 + kunde * .6) doel = k.d + (k.d > 0 ? -2.7 : 2.7); }
    for (const o of renners) { if (o === q || o.val > 0) continue; const a = o.s - q.s; if (a > .5 && a < 12 && o.v < q.v + 1 && Math.abs(o.d - q.d) < 2 && (a < 8 || q.turbo > 0)) doel = o.d + (o.d > doel || o.d > w - 1.5 ? -2.7 : 2.7); }
    doel = klem(doel, -w, w); for (let k = 4; k < 24; k += 4) if (baan.soort[baan.idx(q.s + k)] === 'x') doel *= .5;
    const mee = 1 - (q.drift ? .1 : q.robot ? .45 : hulp), T = lerp(1, VMAX / 26.5, .8), nodig = (b2.kr * q.v * mee + (Math.atan((doel - q.d) / kijk) * 1.5 - q.h) * 3.6) / T; let vooruit = 0; for (let k = 2; k < 26; k += 3) vooruit += baan.kr[baan.idx(q.s + k)] / 8;
    if (!q.drift) { q.stuur = klem(nodig / STUUR, -1, 1); q.wilDrift = q.grond && kunde > .4 && Math.abs(vooruit) > .026 && Math.sign(vooruit) === Math.sign(q.stuur) && Math.abs(q.stuur) > .3 && R() < dt * lerp(1, 7, kunde); }
    else { q.stuur = klem((nodig / 1.12 * q.drift - .92) / .74 * q.drift, -1, 1); q.wilDrift = !(nodig * q.drift < .16 && q.laad > .15 || q.trap >= (kunde > .85 ? 3 : kunde > .6 ? 2 : 1) || Math.abs(q.d) > b2.w - 1.3 && q.d * q.drift > 0); }
    if (q.klaar) q.wilDrift = false; if ((q.fout > 0 || q.rook > 0) && !q.drift) q.stuur = klem(q.stuur + (q.rook > 0 ? .5 * Math.sin(q.rook * 5 + q.nr) : q.foutS), -1, 1);
    if (!q.grond && !q.hupje && q.lucht > .12 && !q.saltoGoed && R() < dt * lerp(.5, 6, kunde)) truc(q);
    if (q.ding && q.dingT <= 0) { const voor = renners.find((o) => o !== q && o.s > q.s + 4 && o.s < q.s + 38 && !o.val), achter = renners.some((o) => o !== q && o.s < q.s - 2 && o.s > q.s - 16), nu = { vuurbal: voor && Math.abs(b2.kr) < .02 && (!voor.mens || R() < .3 + .7 * (q.wie ? q.wie.vals : 1)), honing: achter, schild: ballen.some((k) => k.doel === q) || q.dingT < -5, wind: voor, peper: Math.abs(vooruit) < .014, rook: q.dingT < -1.5, donder: q.dingT < -3, gouden: true }[q.ding]; if (nu || q.dingT < -12) gebruik(q); }
    if (q.mens) return;
    // lichte bijstelling ten opzichte van de beste speler: ver voor hem iets rustiger, ver achter hem iets sneller
    const v0 = Math.max(...spelers.map((p) => p.s)) - q.s, bij = v0 < -12 ? -klem((-v0 - 12) / 70) * lerp(.08, .035, moeilijk) : v0 > 12 ? klem((v0 - 12) / 60) * lerp(.02, .045, moeilijk) : 0; q.kracht = q.basis + bij - (q.fout > 0 && q.suf ? .16 : 0);
  }

  function botsen(dt) {
    for (let i = 0; i < AANTAL; i++) for (let j = i + 1; j < AANTAL; j++) { const p = renners[i], q = renners[j]; if (p.val > 0 || q.val > 0 || Math.abs(p.y - q.y) > 1.7) continue; const a = q.s - p.s, e = q.d - p.d; if (Math.abs(a) > 2.2 || Math.abs(e) > 1.6) continue;
      if (p.vlucht > 0 || q.vlucht > 0) { if (p.vlucht > 0) raak(q, p, 'gouden'); if (q.vlucht > 0) raak(p, q, 'gouden'); continue; }
      const t = a * a / 4.8 + e * e / 2.5; if (t >= 1) continue; const z = e >= 0 ? 1 : -1, m = (1 - Math.sqrt(t)) * .5, zwaar = (o) => o.rijd.zwaar * (1 + (o.turbo > 0 ? 1.4 : 0)) * (o.klein > 0 ? .4 : 1), pk = zwaar(p), qk = zwaar(q); if (!p.ver) p.d -= z * m; if (!q.ver) q.d += z * m;
      if (!(p.bots > 0 && q.bots > 0)) { if (!p.ver) p.duw -= z * klem(3.2 * qk / pk, 0, 8); if (!q.ver) q.duw += z * klem(3.2 * pk / qk, 0, 8); if (Math.abs(a) > 1.2) { const dv = a > 0 ? p.v - q.v : q.v - p.v; if (dv > 0) { const [ach, vo] = a > 0 ? [p, q] : [q, p]; if (!ach.ver) ach.v -= dv * .35; if (!vo.ver) vo.v += dv * .35; } } p.bots = q.bots = .4; meld('bots', p, q); } }
    for (const q of renners) q.bots -= dt;
  }
  function spullen(dt) {
    for (const k of kisten) k.t -= dt; for (const k of lampions) k.t -= dt;
    for (const q of renners) { if (q.val > 0 || q.klaar || q.vlucht > 0) continue; const gy = baan.y[baan.idx(q.s)];
      for (const k of kisten) if (k.t <= 0 && Math.abs(wikkel(k.s - q.s)) < 1.5 && Math.abs(k.d - q.d) < 1.5 && q.y < gy + 1.4) { k.t = 2.2; meld('kist', q, k); if (!q.ding && !q.ver) pakDing(q); }
      for (const k of lampions) if (k.t <= 0 && Math.abs(wikkel(k.s - q.s)) < 1.2 && Math.abs(k.d - q.d) < (q.mens ? 1.5 : 1) && (k.lucht ? Math.abs(q.y - baan.y[baan.idx(k.s)] - k.y + .9) < 2.2 : Math.abs(q.y - baan.y[baan.idx(k.s)]) < 1.6)) { k.t = q.mens ? 9 : 5; if (!q.ver) { q.lamp = Math.min(10, q.lamp + 1); q.totaal++; } meld('lampion', q, k); }
      if (q.ver) continue; for (let i = honing.length - 1; i >= 0; i--) { const k = honing[i]; if ((k.van !== q || k.jong <= 0) && q.grond && Math.abs(wikkel(k.s - q.s)) < 1.5 && Math.abs(k.d - q.d) < 1.5) { honing.splice(i, 1); zend(['weg', k.id]); raak(q, k.van, 'honing'); } }
      // in de wind van een ander: even sparen, dan een duwtje
      const ach = renners.some((o) => { const a = o.s - q.s; return o !== q && a > 2.6 && a < 13 && Math.abs(o.d - q.d) < 1.5 && !o.val; }); q.slip = ach && q.v > 17 && q.turbo <= 0 ? q.slip + dt : Math.max(0, q.slip - dt * 2); if (q.slip > 1.05) { q.slip = 0; turbo(q, .7, 'zuig'); } }
    for (const k of honing) { k.t -= dt; k.jong -= dt; } while (honing.length && honing[0].t <= 0) honing.shift();
    for (let i = ballen.length - 1; i >= 0; i--) { const k = ballen[i]; k.t -= dt; k.s += k.v * dt; baan.bij(k.s, b); let best = null, af = 34; for (const o of renners) { const a = o.s - k.s; if (o !== k.van && !o.val && !o.klaar && !o.vlucht && a > -1 && a < af) { af = a; best = o; } } k.doel = best; const wil = best ? best.d : b.lijn; k.d = klem(k.d + klem(wil - k.d, -1, 1) * Math.min(1, dt * 5.5) * 1.7, -b.w + .6, b.w - .6); k.y = lerp(k.y, (b.soort === 'x' ? k.y : b.y - k.d * b.kant), na(9, dt)); if (best && Math.abs(af) < 1.7 && Math.abs(best.d - k.d) < 1.5) { if (best.ver) { k.s = best.s; k.bij = (k.bij || 0) + dt; if (k.bij > .8) { ballen.splice(i, 1); meld('uit', null, k); } continue; } ballen.splice(i, 1); zend(['weg', k.id]); raak(best, k.van, 'vuurbal'); meld('boem', best, k); } else if (k.t <= 0) { ballen.splice(i, 1); meld('uit', null, k); } }
  }
  /* ---------- een renner die de andere telefoon uitrekent ---------- */
  // Tussen twee berichten rijdt hij door zoals hij reed (q.net); het verschil met wat we lieten zien (q.af) smelt weg, zodat hij nooit verspringt. Blijft het stil, dan stuurt de computer hem zolang.
  const TIJDEN = ['turbo', 'tol', 'klein', 'rook', 'schild', 'veilig', 'vlucht', 'val', 'salto'];
  function rijdDoor(n, q, dt) {
    baan.bij(n.s, b); if (n.val > 0) { n.s += n.v * .5 * dt; n.vy -= ZW * dt; n.y += n.vy * dt; return; } n.s += n.v * Math.cos(n.h) / (1 - klem(n.d * b.kr, -.6, .6)) * dt; n.d = klem(n.d + (n.v * Math.sin(n.h) - n.drift * 2.2) * dt, -b.w + .95, b.w - .95); baan.bij(n.s, b); const gy = b.y - n.d * b.kant;
    if (n.vlucht > 0) { if (b.soort !== 'x') n.y += (gy + 1.1 - n.y) * na(9, dt); return; } if (n.grond && b.soort === 'x') { n.grond = false; n.vy = Math.max(n.vy, 7.6); } if (n.grond) n.y = gy; else { n.vy -= ZW * dt; n.y += n.vy * dt; if (b.soort !== 'x' && n.y <= gy && n.vy < 0) { n.y = gy; n.grond = true; } }
  }
  function volgVer(q, dt) {
    const n = q.net; q.stil += dt; if (!n || q.stil > 1.2) { denk(q, dt); return beweeg(q, dt); } rijdDoor(n, q, dt); for (const k of TIJDEN) q[k] = Math.max(0, q[k] - (k === 'salto' ? dt / .52 : dt)); const f = Math.exp(-dt * 7), a = q.af; for (const k of ['s', 'd', 'h', 'y']) { a[k] *= f; q[k] = n[k] + a[k]; }
    q.v = n.v; q.vy = n.vy; if (n.grond && !q.grond && !q.hupje) meld('land', q, false); q.grond = n.grond; q.lucht = n.grond ? 0 : q.lucht + dt; if (q.drift) q.laad += dt;
  }
  const rond = (x, k) => Math.round(x * k), VLAG = ['grond', 'hupje', 'saltoGoed'];
  const pakIn = (q) => [daar(q.nr), rond(q.s, 100), rond(q.d, 100), rond(q.h, 1000), rond(q.v, 10), rond(q.y, 100), rond(q.vy, 10), rond(q.stuur, 10), q.drift, q.trap, VLAG.reduce((p, k, i) => p + (q[k] ? 1 << i : 0), 0), q.lamp, q.ronde, rond(q.klaar, 1000), ...TIJDEN.map((k) => rond(Math.max(0, q[k]), 20))];
  // bericht over een renner, zoals hij was toen de klok op kl stond
  function nieuws(p, kl) {
    if (!Array.isArray(p) || p.length !== 14 + TIJDEN.length || !p.every(Number.isFinite)) return; const q = renners[daar(p[0])]; if (!q || !q.ver || klok < 0) return; const stil = q.stil > 1.2 || !q.net, was = q.turbo, n = q.net = { s: p[1] / 100, d: p[2] / 100, h: p[3] / 1000, v: klem(p[4] / 10, -5, 80), y: p[5] / 100, vy: p[6] / 10, drift: Math.sign(p[8]), grond: !!(p[10] & 1), val: p[14 + 7] / 20, vlucht: p[14 + 6] / 20 };
    TIJDEN.forEach((k, i) => { q[k] = p[14 + i] / 20; }); q.stuur = klem(p[7] / 10, -1, 1); if (q.drift !== n.drift) q.laad = 0; q.drift = n.drift; q.trap = klem(p[9] | 0, 0, 3); q.hupje = !!(p[10] & 2); q.saltoGoed = !!(p[10] & 4); q.lamp = klem(p[11] | 0, 0, 10); q.ronde = klem(p[12] | 0, 1, RONDEN);
    for (let t = klem(klok - kl, 0, .7); t > 0; t -= .025) rijdDoor(n, q, Math.min(t, .025)); q.stil = 0; q.af = { s: q.s - n.s, d: q.d - n.d, h: q.h - n.h, y: q.y - n.y }; if (Math.abs(q.af.s) > (stil ? 30 : 12) || Math.abs(q.af.y) > 6) q.af = { s: 0, d: 0, h: 0, y: 0 };
    if (q.turbo > was + .4) meld('turbo', q, q.trap ? 'drift' + q.trap : 'ver'); if (p[13] > 0 && !q.klaar) { q.klaar = p[13] / 1000; q.ronde = RONDEN; aantalKlaar++; meld('klaar', q); }
  }
  // gebeurtenis van de andere telefoon, oud = seconden geleden
  function gebeurd(g, oud = 0) {
    if (!Array.isArray(g)) return; const [wat, a, c, d] = g; if (wat === 'weg') { for (const l of [ballen, honing]) { const i = l.findIndex((k) => k.id === a); if (i >= 0) { const k = l[i]; l.splice(i, 1); if (l === ballen) meld('boem', k.doel || k.van, k); } } return; }
    const q = renners[daar(a)]; if (!q || !q.ver) return; if (wat === 'gebruik' && Number.isFinite(d) && ['peper', 'schild', 'vuurbal', 'honing', 'wind', 'rook', 'donder', 'gouden'].includes(c)) werp(q, c, d, klem(oud, 0, 1)); if (wat === 'raak' && renners[daar(c)]) { q.tol = Math.max(q.tol, .6); los(q); meld('raak', q, { van: renners[daar(c)], soort: ['honing', 'gouden'].includes(d) ? d : 'vuurbal', weg: 0 }); }
  }
  function plaatsen() { const rij = [...renners].sort((p, q) => (p.klaar && q.klaar ? p.klaar - q.klaar : p.klaar ? -1 : q.klaar ? 1 : q.s - p.s)); rij.forEach((q, i) => { if (q.plaats !== i + 1) { const was = q.plaats; q.plaats = i + 1; if (q.mens && klok > 1.5 && !q.klaar) meld(i + 1 < was ? 'voorbij' : 'ingehaald', q, i + 1); } }); return rij; }
  // wat iemand op de knop drukte vóór 'Rijden!': precies goed is een topstart
  function vertrek() { meld('start'); for (const q of renners) { q.v = 7; if (q.ver) continue; if (q.robot) { if (R() < q.kunde * .45) turbo(q, .5, 'start'); } else if (q.gas && q.gas > -1.15) turbo(q, 1.1, 'start'); else if (q.gas) { q.sloom = .6; meld('tevroeg', q); } } }

  return { renners, spelers, baan, klasse, lampions, kisten, strepen, ballen, honing, gebruik, raak, truc, einde, plaatsen, get klok() { return klok; }, get aantalKlaar() { return aantalKlaar; },
    // een speler valt weg (of is klaar): de computer neemt het stuur over
    pakIn, nieuws, gebeurd,
    // de andere telefoon is weg: hier alles uitrekenen
    overnemen() { for (const q of renners) if (q.ver) { q.ver = false; q.net = null; if (q.mens) { q.robot = true; q.kunde = .55; } } },
    laatRijden(nr, aan) { const q = renners[nr]; q.robot = aan || !q.mens; if (aan) q.kunde = .55; },
    stap(dt, invoer = []) {
      const t0 = klok; klok += dt;
      if (klok < 0) { for (const q of renners) { baan.bij(q.s, b); q.y = b.y - q.d * b.kant; const i = q.mens && invoer[q.nr]; if (i) { q.stuur = klem(i.stuur, -1, 1); if (!i.drift) q.gas = 0; else if (!q.gas) q.gas = klok; } } if (Math.ceil(-t0) !== Math.ceil(-klok) && klok > -3) meld('tel', null, Math.ceil(-klok)); return; }
      if (t0 < 0) vertrek(); const m = Math.max(1, Math.ceil(dt / .0125)), e = dt / m;
      for (let i = 0; i < m; i++) { for (const q of renners) { if (q.ver) { volgVer(q, e); continue; } const v = q.mens && !q.robot && !q.klaar && invoer[q.nr]; if (v) { q.stuur += klem(klem(v.stuur, -1, 1) - q.stuur, -e * 11, e * 11); q.wilDrift = !!v.drift; if (!i && v.truc) truc(q); if (!i && v.ding) gebruik(q); } else denk(q, e); beweeg(q, e); } botsen(e); spullen(e); }
      for (const q of renners) { if (q.ver) continue; const r = Math.floor(q.s / L) + 1; if (r > q.ronde && !q.klaar) { q.ronde = Math.min(r, RONDEN); const t = klok - q.tijden.reduce((p, x) => p + x, 0); q.tijden.push(t); if (!q.beste || t < q.beste) q.beste = t; if (r > RONDEN) { q.klaar = klok; q.schild = 0; aantalKlaar++; meld('klaar', q); } else meld('ronde', q, r); } }
      plaatsen();
    } };
}

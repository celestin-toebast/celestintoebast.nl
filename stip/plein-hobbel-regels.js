// Holderdebolder: de natuurkunde, de voertuigen en de banen, zonder beeld. Alles in het platte vlak: x = vooruit, y = omhoog, in meters.
// Alles bestaat uit ronde deeltjes met stangen ertussen. Per beeld een paar kleine stapjes: bewegen, stangen herstellen, botsen, snelheid terugrekenen.
// Nieuwe baan = een regel in BANEN (zie maakBaan voor de bouwstenen). Nieuw voertuig = een regel in WAGENS plus een vorm in plein-hobbel-beeld.js.
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2, zacht = (k) => k * k * (3 - 2 * k), toeval = (i) => { const x = Math.sin(i * 127.1 + 11.3) * 43758.5; return x - Math.floor(x); };
const G = 15, STAPJES = 7;

/* ---------- voertuigen. hoek = de vier hoeken van de bak [x, y, gewicht], wiel = [x, y, straal], zit = waar de rijder zit ---------- */
export const WAGENS = {
  kuip: { naam: 'Badkuip', wat: 'Met sop en een straal warm water', knop: 'Straal', uitleg: 'spuit je vooruit', top: 11.5, trek: 9, laad: 2.6, hoek: [[-.95, .42, 9], [.95, .42, 9], [-1.1, 1.02, 2], [1.1, 1.02, 2]], wiel: [[-.78, .3, .3], [.78, .3, .3]], veer: .00016, zit: [-.3, .76] },
  bed: { naam: 'Springbed', wat: 'Met grote veren onder het matras', knop: 'Boing', uitleg: 'laat je springen', top: 10.5, trek: 8.5, laad: 1.5, hoek: [[-1.15, .62, 9], [1.15, .62, 9], [-1.2, 1.12, 2], [1.2, 1.12, 2]], wiel: [[-.95, .26, .26], [.95, .26, .26]], veer: .0005, zit: [-.42, 1.02] },
  eend: { naam: 'Reuzeneend', wat: 'Op wieltjes, en hij kan een beetje fladderen', knop: 'Fladder', uitleg: 'houdt je in de lucht', top: 10.5, trek: 8.5, laad: 1.1, hoek: [[-.85, .45, 9], [.85, .45, 9], [-1.05, 1.0, 2], [1.05, 1.05, 2]], wiel: [[-.68, .32, .32], [.68, .32, .32]], veer: .0002, zit: [-.2, 1.0] },
  schaats: { naam: 'Rolschaats', wat: 'Een reuzenschoen met een bokshandschoen op de neus', knop: 'Stoot', uitleg: 'mept alles voor je weg, ook een hamer', top: 10.8, trek: 9, laad: 1.4, hoek: [[-1.0, .46, 9], [1.0, .46, 9], [-1.1, 1.0, 2], [1.1, .95, 2]], wiel: [[-.74, .3, .3], [.74, .3, .3]], veer: .0002, zit: [-.38, .98] }
};
// om en om een lange en een korte wiek: onder de korte kun je door
export const wiekLang = (d, i) => d.lang * (i % 2 ? .52 : 1);
export const WAGENLIJST = Object.keys(WAGENS);
// de rijder, t.o.v. zijn heup als hij zit: [x, y, straal, gewicht]
export const LIJF = { heup: [0, 0, .17, 3], borst: [-.14, .5, .19, 3], hoofd: [-.08, .9, .24, 1.6], elleL: [.1, .28, .08, .5], elleR: [.12, .27, .08, .5], handL: [.36, .42, .09, .4], handR: [.38, .41, .09, .4], knieL: [.38, .2, .1, .8], knieR: [.4, .19, .1, .8], voetL: [.72, -.02, .1, .6], voetR: [.74, -.03, .1, .6] };
const BOTTEN = [['heup', 'borst'], ['borst', 'hoofd'], ['borst', 'elleL'], ['elleL', 'handL'], ['borst', 'elleR'], ['elleR', 'handR'], ['heup', 'knieL'], ['knieL', 'voetL'], ['heup', 'knieR'], ['knieR', 'voetR']];

/* ---------- banen ---------- */
// Een baan wordt van links naar rechts gelegd. Elke bouwsteen schuift de pen op.
export function maakBaan(spec) {
  const stukken = [], dingen = [], eenden = [], vlaggen = [], decor = []; let x = -9, y = 0, lijn = [[x, y, '']], zaad = spec.zaad || 1;
  const punt = (nx, ny, soort = '') => { x = nx; y = ny; lijn.push([x, y, soort]); }, buig = (l, f, soort) => { const x0 = x, y0 = y, n = Math.max(2, Math.ceil(l / .55)); for (let i = 1; i <= n; i++) punt(x0 + l * i / n, y0 + f(i / n), soort); };
  const einde = () => { if (lijn.length > 1) stukken.push(lijn); lijn = []; }, begin = () => { lijn = [[x, y, '']]; }, ding = (soort, meer) => { const d = { soort, x, y, nr: dingen.length, ...meer }; dingen.push(d); return d; };
  const L = {
    vlak(l) { punt(x + l, y); return L; }, op(l, h) { buig(l, (k) => h * zacht(k)); return L; }, bult(l, h) { buig(l, (k) => h * Math.pow(Math.sin(k * Math.PI), 2)); return L; }, golf(n, l, h) { buig(n * l, (k) => h * (1 - Math.cos(k * n * TAU)) / 2); return L; },
    schans(l, h) { buig(l, (k) => h * k * k); return L; },
    gat(l, dh = 0) { einde(); ding('gat', { l }); x += l; y += dh; begin(); return L; },
    wind(l, h = 9, dh = 0) { einde(); ding('wind', { l, h }); x += l; y += dh; begin(); return L; },          // blaast je omhoog
    brug(l, dh = 0) { einde(); ding('brug', { l, dh }); x += l; y += dh; begin(); return L; },
    pudding(l = 3) { punt(x + .02, y); ding('pudding', { l }); punt(x + l, y, 'pudding'); return L; },
    turbo(l = 4) { ding('turbo', { l }); punt(x + l, y, 'turbo'); return L; },
    kratten(n = 3, soort = 'krat') { for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) ding(soort, { x: x + 1 + (i + r / 2) * .96, y: y + .46 + r * .94 }); return L.vlak(n * .96 + 1.4); },
    toren(n = 4) { for (let r = 0; r < n; r++) ding('krat', { x: x + 1, y: y + .46 + r * .94 }); return L.vlak(2.4); },
    ballen(n = 3) { for (let i = 0; i < n; i++) ding('bal', { x: x + 1 + i * 1.5, y: y + .62, r: .6 }); return L.vlak(n * 1.5 + 1); },
    rolbal(terug = 14, r = 1.25) { ding('rol', { r, terug }); return L; },                                       // komt achter je aan zodra je hier voorbij bent
    hamer(tempo = 1.9, fase = 0) { ding('hamer', { x: x + 3, tempo, fase, lang: 3.6, r: .68 }); return L.vlak(6); },
    molen(tempo = .9) { ding('molen', { x: x + 4, tempo, lang: 3 }); return L.vlak(8); },
    wip() { ding('wip', { x: x + 2.9, half: 2.5 }); return L.vlak(5.8); },
    ijs(l, dh = 0) { ding('ijs', { l, dh }); const n = Math.max(1, Math.round(l / 2)), x0 = x, y0 = y; for (let i = 1; i <= n; i++) punt(x0 + l * i / n, y0 + dh * zacht(i / n), 'ijs'); return L; },   // glad: trekt traag op en remt bijna niet
    pop(n = 1) { for (let i = 0; i < n; i++) { let h = y; [.52, .4, .3].forEach((r, bol) => { ding('sneeuw', { x: x + 1.2 + i * 1.6, y: h + r, r, bol }); h += r * 1.88; }); } return L.vlak(n * 1.6 + 1.2); },   // sneeuwpop: valt uit elkaar
    veer(vx = 11, vy = 12) { punt(x + .02, y); ding('veer', { l: 2.2, vx, vy }); punt(x + 2.2, y, 'veer'); return L; },   // schiet je altijd even ver: 2 * vy / 15 * vx meter
    eend(dx, h) { eenden.push([x + dx, y + h]); return L; }, vlag() { vlaggen.push([x, y]); return L.vlak(4); }, bord(t) { decor.push({ x, y, tekst: t }); return L; }
  };
  spec.leg(L.vlak(16)); const eind = x + 6; L.vlak(16); einde();
  const segs = []; for (const s of stukken) { for (let i = 1; i < s.length; i++) segs.push({ ax: s[i - 1][0], ay: s[i - 1][1], bx: s[i][0], by: s[i][1], soort: s[i][2] }); const a = s[0], b = s[s.length - 1]; segs.push({ ax: a[0], ay: a[1] - 6, bx: a[0], by: a[1], soort: 'kant' }, { ax: b[0], ay: b[1], bx: b[0], by: b[1] - 6, soort: 'kant' }); }
  // vakjes van 2 m, zodat elk deeltje maar een paar stukjes grond hoeft te bekijken
  const vak = new Map(); segs.forEach((s) => { for (let i = Math.floor(Math.min(s.ax, s.bx) / 2 - .6); i <= Math.floor(Math.max(s.ax, s.bx) / 2 + .6); i++) { if (!vak.has(i)) vak.set(i, []); vak.get(i).push(s); } }); const LEEG = [];
  const hoogte = (q) => { for (const s of vak.get(Math.floor(q / 2)) || LEEG) if (s.soort !== 'kant' && q >= s.ax && q <= s.bx) return s.ay + (s.by - s.ay) * (q - s.ax) / (s.bx - s.ax || 1); return -99; };
  const laag = Math.min(...segs.map((s) => Math.min(s.ay, s.by) + (s.soort === 'kant' ? 6 : 0)));
  return { spec, zaad, stukken, segs, dingen, eenden, vlaggen: [[0, 0], ...vlaggen], decor, eind, eindY: y, bodem: laag - 9, bij: (q) => vak.get(Math.floor(q / 2)) || LEEG, hoogte };
}

export const BANEN = [
  { naam: 'Heuveltjes', wat: 'Rustig beginnen, met één grote sprong', zaad: 3, brokken: 3, leg: (L) => L.eend(4, 1).vlak(5).golf(3, 9, 1.1).vlak(6).kratten(2).vlak(6).op(12, 3).schans(7, 1.5).eend(3, 1.7).gat(6, -1.4).vlak(12).vlag().op(12, -3).turbo(4).vlak(4).bult(10, 1.8).kratten(3).vlak(7).brug(9).vlak(8).vlag().bult(9, 1.3).pudding(3.2).eend(2.5, 5.2).vlak(12).golf(2, 8, 1).toren(4).vlak(9) },
  { naam: 'Puddingpark', wat: 'Alles stuitert, jij ook', zaad: 8, brokken: 4, leg: (L) => L.vlak(2).pudding(3).eend(2, 4.2).vlak(13).op(9, 2).pudding(3).gat(4.6, .2).vlak(9).ballen(3).vlak(3).vlag().op(14, -5).schans(6, 1.7).eend(5, 2.4).gat(8, -2.5).vlak(15).vlag().pudding(3).vlak(9).wip().vlak(4).kratten(3).vlak(6).op(9, 3).pudding(3).wind(13, 8, 2).vlak(11).vlag().golf(3, 7, 1.2).eend(-3.5, 3.4).ballen(4).vlak(8) },
  { naam: 'Hamerlaan', wat: 'Wacht op het goede moment', zaad: 14, brokken: 5, leg: (L) => L.vlak(2).hamer(1.3).vlag().vlak(4).eend(3, 1).hamer(1.5, 1.5).vlak(5).toren(5).vlak(8).vlag().bult(10, 2).molen(.9).vlak(7).brug(11, 1.5).vlak(8).vlag().op(16, -5).rolbal(17).vlak(3).golf(2, 8, 1).eend(-4, 3.2).schans(6, 1.6).gat(7, -1.2).op(9, -2).vlak(7).vlag().hamer(1.5).vlak(2).hamer(1.5, 1.6).vlak(5).molen(-1).vlak(4).eend(2, 3.6).pudding(3).vlak(12) },
  { naam: 'Wolkenrit', wat: 'Hoge sprongen en wiebelende bruggen', zaad: 21, brokken: 6, leg: (L) => L.op(10, -3).turbo(4).schans(7, 2.2).eend(6, 2.4).gat(14, -1).vlak(14).vlag().brug(12, 2).vlak(5).brug(12, -1).vlak(9).wip().vlak(5).wind(14, 9, 3).eend(-6, 4.2).vlak(12).vlag().op(18, -5).schans(7, 1.5).gat(12, -3).op(12, -3).vlak(9).vlag().kratten(4).vlak(14).pudding(3).gat(5, .3).vlak(9).hamer(1.7).vlak(4).wind(12, 8, 1).eend(-6, 5).vlak(11) },
  { naam: 'Holderdebolder', wat: 'Alles tegelijk. Succes!', zaad: 33, brokken: 8, leg: (L) => L.rolbal(8, 1.4).op(16, -4).turbo(4).bult(9, 1.6).kratten(3).vlak(7).hamer(1.45).vlak(4).eend(2, 1).vlag().wip().vlak(3).pudding(3).gat(5, .3).vlak(8).molen(1).vlak(5).vlag().brug(13, -2).vlak(4).ballen(4).op(12, -4).rolbal(13).turbo(4).schans(7, 2.2).eend(4.5, 2.4).gat(8, -2).op(11, -3).vlak(8).vlag().hamer(1.5).vlak(3).hamer(1.5, 1.2).vlak(4).toren(6).vlak(8).wind(15, 9, 4).vlak(10).vlag().molen(-1.1).vlak(4).pudding(3).eend(2, 5.4).vlak(13).op(16, -6).turbo(5).schans(8, 2.6).gat(16, -2).op(12, -3).vlak(10) },
  { naam: 'Glibberberg', wat: 'IJs! Remmen helpt bijna niet', zaad: 41, brokken: 6, sfeer: 'winter', leg: (L) => L.eend(4, 1).vlak(4).ijs(9).pop().vlak(5).op(11, 3).vlak(3).ijs(12, -3).pop(2).vlak(4).schans(6, 1.4).eend(4, 2.3).gat(7, -2).vlak(12).vlag().ijs(8).vlak(5).hamer(1.2).vlak(5).ijs(8, 1).vlak(3).pop().vlak(4).bult(9, 1.4).vlak(4).vlag().op(12, -4).ijs(14, -3).schans(6, 1.7).gat(9, -2).vlak(13).pudding(3).vlak(11).vlag().ijs(10).vlak(6).molen(.8).vlak(4).brug(10).vlak(6).ijs(10, -2).pop(3).eend(-2.6, 3).schans(6, 1.4).gat(6, -1).vlak(12) },
  { naam: 'Lanceerkermis', wat: 'Springveren schieten je de lucht in', zaad: 52, brokken: 7, sfeer: 'kermis', leg: (L) => L.eend(5, 1).vlak(7).veer(9, 11).vlak(16).ballen(2).vlak(4).veer().gat(10, 1).vlak(13).vlag().kratten(3).vlak(6).wip().vlak(3).veer(12, 12).eend(7, 5.4).gat(12, 1).vlak(14).vlag().hamer(1.3).vlak(6).op(10, -3).pudding(3).vlak(12).veer(10, 12).wind(13, 9, 3).vlak(14).vlag().molen(.9).vlak(6).turbo(4).veer(13.5, 12).eend(8, 5.2).gat(15, -1).vlak(15).ballen(4).vlak(5).veer(10, 12).vlak(18) },
  { naam: 'Zandkastelen', wat: 'Duinen, strandballen en kastelen om doorheen te rijden', zaad: 63, brokken: 7, sfeer: 'strand', leg: (L) => L.eend(4, 1).vlak(4).golf(2, 9, 1.4).vlak(4).kratten(4).vlak(7).ballen(3).vlak(3).vlag().op(11, 3).turbo(4).schans(6, 1.5).eend(4, 2.4).gat(8, -2.6).vlak(14).toren(5).vlak(7).vlag().pudding(3).eend(2.5, 5).vlak(12).brug(10).vlak(4).bult(9, 1.5).vlak(2).ballen(2).vlak(6).vlag().golf(3, 8, 1.3).vlak(5).veer(10, 11).eend(7, 4.6).vlak(17).kratten(3).vlak(2).toren(4).vlak(7).vlag().op(10, 2).rolbal(16).vlak(3).op(14, -5).turbo(4).schans(7, 2).gat(11, -1.5).vlak(14).molen(.9).vlak(4).eend(1, 1).vlak(8) },
  { naam: 'Bladerstorm', wat: 'De wind tilt je op. Land op je wielen!', zaad: 77, brokken: 9, sfeer: 'herfst', leg: (L) => L.op(9, 2).wind(13, 8, 2).eend(-5, 4.6).vlak(12).ballen(2).vlak(4).op(14, -5).schans(6, 1.6).gat(7.5, -2).vlak(15).vlag().wip().vlak(4).hamer(1.4).vlak(5).brug(12, 2).vlak(4).brug(10, -1).vlak(6).vlag().pudding(3).vlak(12).wind(14, 9, 3).eend(-6, 5.2).vlak(13).kratten(4).vlak(8).vlag().op(12, -4).ijs(8).pop(2).vlak(5).molen(1).vlak(5).hamer(1.5, 1).vlak(6).vlag().veer(12, 12).eend(8, 5).gat(12, 1).vlak(14).op(10, -3).rolbal(14).turbo(4).schans(7, 2.3).eend(6, 2.8).gat(13, -2).vlak(16).vlag().wind(12, 8, 1).vlak(12).toren(6).vlak(9) }
];

/* ---------- een rit ---------- */
export function maakRit({ baan, wagen = 'kuip', meld = () => {} }) {
  const spec = WAGENS[wagen], D = [], staven = [], platen = [], los = []; let tijd = 0;
  const deel = (x, y, r, m, groep, meer = {}) => { const p = { x, y, ox: x, oy: y, vx: 0, vy: 0, w: m ? 1 / m : 0, r, groep, h: 0, o: 0, iw: m && r ? 2 / (m * r * r) : 0, wrijf: .6, raakt: 9, aan: true, ...meer }; D.push(p); return p; };
  const staaf = (a, b, slap = 0, demp = 0, meer = {}) => { const s = { a, b, l: Math.hypot(a.x - b.x, a.y - b.y), slap, demp, aan: true, ...meer }; staven.push(s); return s; };

  /* voertuig en rijder */
  const hoeken = spec.hoek.map(([x, y, m]) => deel(x, y, .13, m, 1, { wrijf: .35 })), wielen = spec.wiel.map(([x, y, r]) => deel(x, y, r, 2.4, 1, { wrijf: 1.25, wiel: true })), lijf = {};
  for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) staaf(hoeken[i], hoeken[j]);
  const wielVast = wielen.map((w, i) => [staaf(w, hoeken[i], spec.veer, 7), staaf(w, hoeken[1 - i], spec.veer * .25, 7), staaf(w, hoeken[2 + i], spec.veer, 7)]);
  for (const k in LIJF) { const [x, y, r, m] = LIJF[k]; lijf[k] = deel(spec.zit[0] + x, spec.zit[1] + y, r, m, 2, { wrijf: .45, lijf: k }); }
  for (const [a, b] of BOTTEN) staaf(lijf[a], lijf[b]);
  staaf(lijf.heup, lijf.hoofd, .0006, 3); for (const z of 'LR') { staaf(lijf.heup, lijf['voet' + z], 0, 0, { min: .34, max: .8 }); staaf(lijf.borst, lijf['hand' + z], 0, 0, { min: .16, max: .57 }); staaf(lijf.borst, lijf['knie' + z], 0, 0, { min: .3, max: .98 }); }
  const zitVast = []; for (const [k, slap] of [['heup', 0], ['borst', .0009], ['hoofd', .004], ['handL', .0006], ['handR', .0006], ['voetL', .0006], ['voetR', .0006], ['knieL', .003], ['knieR', .003]]) for (const h of k === 'heup' ? hoeken : [hoeken[0], hoeken[1], hoeken[3]]) zitVast.push(staaf(lijf[k], h, slap, 2));
  const vorm = D.map((p) => [p.x, p.y]), mijn = D.length, WAGEN = [...hoeken, ...wielen], RIJDER = Object.values(lijf), ALLES = [...WAGEN, ...RIJDER];

  /* dingen op de baan. bezig = pas meerekenen als je in de buurt bent */
  const maakDing = {
    krat(d) { const h = .32, g = 10 + d.nr, l = [[-h, -h], [h, -h], [-h, h], [h, h]].map(([a, b]) => deel(d.x + a, d.y + b, .14, .32, g)); for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) staaf(l[i], l[j], 0, 0, { ding: d }); const m = deel(d.x, d.y, .4, .4, g); l.forEach((p) => staaf(p, m, 0, 0, { ding: d })); return [...l, m]; },
    sneeuw(d) { return [deel(d.x, d.y, d.r, .5, 10 + d.nr, { veert: .15 })]; },
    bal(d) { return [deel(d.x, d.y, d.r, .9, 10 + d.nr, { veert: .55 })]; },
    rol(d) { return [deel(d.x - d.terug, baan.hoogte(d.x - d.terug) + d.r + 5, d.r, 9, 10 + d.nr, { veert: .25, aan: false, rol: true })]; },
    hamer(d) { d.py = d.y + d.lang + .55 + d.r * .4; return [deel(d.x, d.py - d.lang, d.r, 0, 10 + d.nr, { hard: true, veert: .5 })]; },
    molen(d) { d.py = d.y + d.lang + 1.25; const l = [deel(d.x, d.py, .16, 0, 10 + d.nr)]; for (let i = 0; i < 4; i++) { const p = deel(d.x, d.py, .2, 0, 10 + d.nr, { hard: true }); l.push(p); platen.push({ a: l[0], b: p, r: .1, groep: 10 + d.nr, ding: d, wrijf: .4 }); } return l; },
    wip(d) { const g = 10 + d.nr, c = deel(d.x, d.y + .62, .05, 0, g), a = deel(d.x - d.half, d.y + .16, .07, 3, g), b = deel(d.x + d.half, d.y + 1.08, .07, 2.4, g), u = deel(d.x + .07, d.y + .1, 0, 2, g, { geest: true }); for (const [p, q] of [[a, b], [a, c], [b, c], [a, u], [b, u], [u, c]]) staaf(p, q, 0, 0, { ding: d }); platen.push({ a, b: c, r: .07, groep: g, ding: d, wrijf: .9 }, { a: c, b, r: .07, groep: g, ding: d, wrijf: .9 }); return [a, b, c, u]; },
    brug(d) { const n = Math.round(d.l / .75), g = 10 + d.nr, l = []; for (let i = 0; i <= n; i++) l.push(deel(d.x + d.l * i / n, d.y + d.dh * i / n - .1 - .5 * Math.sin(i / n * Math.PI), .09, i && i < n ? 2.2 : 0, g, { geest: true, demp: 1.6 })); for (let i = 1; i <= n; i++) { const s = staaf(l[i - 1], l[i], .00001, 0, { ding: d }); s.l *= 1.012; platen.push({ a: l[i - 1], b: l[i], r: .09, groep: g, ding: d, wrijf: 1 }); } return l; }
  };
  for (const d of baan.dingen) { d.deel = maakDing[d.soort] ? maakDing[d.soort](d) : []; d.t = 0; d.wiebel = 0; d.wakker = false; d.begin = d.deel.map((p) => [p.x, p.y]); }
  const teller = { brokken: 0, eenden: baan.eenden.map(() => false), vlag: 0, salto: 0, verst: 0, klok: 0 };
  const S = { fase: 'rij', zit: true, uitT: 0, stilT: 0, laad: 1, straal: 0, klap: 0, lucht: 0, draai: 0, ondersteboven: 0, hoek: 0, vlucht: 0, uitX: 0, klaarT: 0, boing: 0, knalT: 9, wielLos: false };

  // op zijn wielen zetten bij de laatste vlag
  function zet(i = teller.vlag) { const [fx, fy] = baan.vlaggen[i]; D.slice(0, mijn).forEach((p, j) => { p.x = p.ox = vorm[j][0] + fx + 1; p.y = p.oy = vorm[j][1] + fy + .05; p.vx = p.vy = p.o = p.h = 0; p.raakt = 9; }); zitVast.forEach((s) => { s.aan = true; }); wielVast.flat().forEach((s) => { s.aan = true; }); for (const d of baan.dingen) { d.deel.forEach((p, j) => { [p.x, p.y] = d.begin[j]; p.ox = p.x; p.oy = p.y; p.vx = p.vy = p.o = p.h = 0; if (p.rol) p.aan = false; }); d.wakker = false; d.mep = d.mk = 0; } Object.assign(S, { fase: 'rij', zit: true, uitT: 0, stilT: 0, laad: 1, straal: 0, lucht: 0, draai: 0, ondersteboven: 0, hoek: 0, vlucht: 0, knalT: 9, wielLos: false }); }
  const stoot = (l, vx, vy) => { for (const p of l) { p.vx += vx; p.vy += vy; } }, midden = (l, k) => l.reduce((a, p) => a + p[k] / p.w, 0) / l.reduce((a, p) => a + 1 / p.w, 0);
  function draaiStoot(da) { const cx = midden(ALLES, 'x'), cy = midden(ALLES, 'y'); for (const p of S.zit ? ALLES : WAGEN) { p.vx -= (p.y - cy) * da; p.vy += (p.x - cx) * da; } }
  // eraf: de rijder laat los en vliegt door
  function eraf(kracht, wat) { if (!S.zit || S.fase !== 'rij') return; S.zit = false; S.uitT = 0; S.stilT = 0; S.uitX = lijf.heup.x; S.vlucht = 0; teller.brokken++; zitVast.forEach((s) => { s.aan = false; }); const k = klem(kracht / 12, .3, 1.1); straks.push(() => { stoot(RIJDER, 1.2 * k, 3.6 * k); lijf.hoofd.vx += 2 * k; lijf.voetL.vy += 2.5 * k; lijf.voetR.vy += 1.2 * k; }); if (kracht > 9) { const i = kracht > 12 ? 1 : Math.floor(toeval(teller.brokken + baan.zaad) * 2); S.wielLos = true; wielVast[i].forEach((s) => { s.aan = false; }); straks.push(() => { wielen[i].vy += 5; wielen[i].vx += 2; }); } meld('eraf', { kracht, wat, x: lijf.heup.x, y: lijf.heup.y }); }

  /* botsen. n wijst naar p toe; diep = hoe ver erin. q = tegenpartij als functie van gewicht */
  let nuH = 1 / 420, straks = [];   // duwtjes die pas na het terugrekenen van de snelheid mogen
  const raak = (p, nx, ny, diep, vx, vy, wrijf, veer, deel = 1) => {   // snelheden pas na het herstellen: hier alleen onthouden. 
    p.x += nx * diep; p.y += ny * diep; los.push([p, nx, ny, diep, vx, vy, wrijf, veer, deel]);   // deel = welk stuk van de klap voor hem is, de rest is voor de ander
  };
  // hoeveel hij per stapje terug mag: wat hij erin kwam plus een beetje. Zonder deze rem ontploft een stapel kratten
  const rem = (diep, vn, extra) => Math.min(diep, (Math.max(0, vn) + extra) * nuH);
  function klap(p, vn, harder) {   // vn = hoe hard hij ergens tegenaan kwam
    if (vn > 2.2) S.klap = Math.max(S.klap, vn); if (!S.zit) { if (p.groep === 2 && vn > 3.5 && S.knalT > .16) { S.knalT = 0; meld('bons', { kracht: vn, x: p.x, y: p.y }); } return; }
    if (p.groep === 2) { if ((p.lijf === 'hoofd' && vn > (harder ? 2 : 3.2)) || (p.lijf === 'borst' && vn > (harder ? 3 : 5)) || (harder && vn > 4.5)) eraf(vn + 3, 'hoofd'); }
    else if (p.groep === 1 && vn > (harder ? 7.5 : p.wiel ? 16.5 : 12.5)) eraf(vn, 'klap');
  }
  function grond(p) {
    if (p.geest || !p.w || !p.aan || !p.r) return; for (const s of baan.bij(p.x)) { const ex = s.bx - s.ax, ey = s.by - s.ay, k = klem(((p.x - s.ax) * ex + (p.y - s.ay) * ey) / (ex * ex + ey * ey || 1)), dx = p.x - s.ax - ex * k, dy = p.y - s.ay - ey * k, a = dx * dx + dy * dy; if (a >= p.r * p.r) continue; const l = Math.sqrt(a) || 1e-6, L = Math.hypot(ex, ey) || 1; let nx = dx / l, ny = dy / l, diep = p.r - l; if (nx * -ey + ny * ex < 0 && s.soort !== 'kant' && k > 0 && k < 1) { nx = -ey / L; ny = ex / L; diep = p.r + l; }
      const vn = -(p.vx * nx + p.vy * ny); if (s.soort === 'pudding' && ny > .5 && p.groep) { pudding(p, s, vn); } if (s.soort === 'veer' && ny > .5 && p.groep < 3) lanceer(p, s); if (s.soort === 'ijs' && p.wiel) S.ijs = .1; klap(p, vn, false); raak(p, nx, ny, rem(diep, vn, 4), 0, 0, s.soort === 'ijs' ? p.wrijf * .12 : p.wrijf, p.veert || (p.groep === 2 ? .28 : 0)); if (s.soort === 'turbo' && p.wiel && S.zit) S.turbo = .12; if (ny > .3) p.raakt = 0; }
  }
  function lanceer(p) {   // het hele voertuig krijgt precies dezelfde vaart mee, dan is elke sprong met alles te halen
    if (S.boing > 0) return; const d = baan.dingen.find((q) => q.soort === 'veer' && p.x > q.x - .8 && p.x < q.x + q.l + .8); if (!d) return; S.boing = .5; S.los = .6; d.wiebel = 1; const l = S.zit ? ALLES : p.groep === 2 ? RIJDER : WAGEN; straks.push(() => { stoot(l, d.vx - midden(l, 'vx'), d.vy - midden(l, 'vy')); if (S.zit) draaiStoot(-S.draaiV); }); meld('veer', { x: p.x, y: p.y, groep: p.groep });
  }
  // bokshandschoen: alles wat los staat vliegt weg, een hamer blijft even hangen
  function stootWeg(mx, my) { let n = 0; for (const d of actief) { const p = d.deel[0]; if (!p) continue; const dx = (d.soort === 'hamer' ? d.x : p.x) - mx; if (dx < -.4 || dx > (d.soort === 'hamer' ? 6 : 5.3)) continue; if (d.soort === 'hamer') { d.mep = 2.1; n++; } else if (['krat', 'bal', 'sneeuw', 'rol'].includes(d.soort) && Math.abs(p.y - my) < 3.4) { n++; const k = 1 - dx / 9; for (const q of d.deel) { q.vx += (d.soort === 'rol' ? 9 : 13) * k; q.vy += (4 + 3 * toeval(d.nr)) * k; } } } stoot(ALLES, 1.2, 0); return n; }
  function pudding(p, s, vn) {   // één grote veer voor het hele voertuig, dan blijft het netjes recht
    if (S.boing > 0 && p.groep < 3) return; const l = p.groep < 3 ? (p.groep === 2 && !S.zit ? RIJDER : S.zit ? ALLES : WAGEN) : [p], v = p.groep < 3 ? midden(l, 'vy') : p.vy; const doel = klem(9.6 + Math.max(0, -v - 3) * .35, 9.6, 12.5); if (p.groep < 3) S.boing = .3; straks.push(() => stoot(l, 0, doel - midden(l, 'vy'))); const d = baan.dingen.find((q) => q.soort === 'pudding' && p.x > q.x - 1 && p.x < q.x + q.l + 1); if (d) d.wiebel = 1; meld('boing', { x: p.x, y: p.y, groep: p.groep });
  }
  const d3 = (q) => (baan.dingen[q.groep - 10] || {}).soort || 'krat';
  function tweeRond(p, q) {
    if (S.los > 0 && p.groep < 3 && !q.hard) return;   // net gelanceerd: losse kratten houden je niet tegen
    const R = p.r + q.r, dx = p.x - q.x, dy = p.y - q.y; if (Math.abs(dx) > R || Math.abs(dy) > R) return; const a = dx * dx + dy * dy, w = p.w + q.w; if (a >= R * R || !w) return; const l = Math.sqrt(a) || 1e-6, nx = dx / l, ny = dy / l, vn = -((p.vx - q.vx) * nx + (p.vy - q.vy) * ny), diep = rem(R - l, vn, 1.2), hard = q.hard || q.rol; klap(p, hard ? vn : vn * klem((1 / (q.w || 1e-3)) / 5, .12, 1), hard); if (q.groep < 3) klap(q, vn * .4, false);
    const vx = p.vx, vy = p.vy, qx = q.vx, qy = q.vy; if (p.w) raak(p, nx, ny, diep * p.w / w, qx, qy, .4, (q.veert || 0) * .8, p.w / w); if (q.w) raak(q, -nx, -ny, diep * q.w / w, vx, vy, .4, .1, q.w / w); if (vn > 1.5 && q.groep > 9) meld('tik', { kracht: vn, x: q.x, y: q.y, soort: d3(q) });
  }
  function opPlaat(p, s) {
    if (p.geest || !p.w || p.groep === s.groep) return; const { a, b } = s, R0 = p.r + s.r; if (p.x < Math.min(a.x, b.x) - R0 || p.x > Math.max(a.x, b.x) + R0 || p.y < Math.min(a.y, b.y) - R0 || p.y > Math.max(a.y, b.y) + R0) return; const ex = b.x - a.x, ey = b.y - a.y, k = klem(((p.x - a.x) * ex + (p.y - a.y) * ey) / (ex * ex + ey * ey || 1)), dx = p.x - a.x - ex * k, dy = p.y - a.y - ey * k, R = p.r + s.r, l2 = dx * dx + dy * dy; if (l2 >= R * R) return; const l = Math.sqrt(l2) || 1e-6, nx = dx / l, ny = dy / l, diep = R - l, wa = a.w * (1 - k), wb = b.w * k, w = p.w + wa * (1 - k) + wb * k; if (!w) return; const vx = a.vx * (1 - k) + b.vx * k, vy = a.vy * (1 - k) + b.vy * k, vn = -((p.vx - vx) * nx + (p.vy - vy) * ny), f = rem(diep, vn, 2.5) / w; klap(p, vn, a.hard || b.hard);
    a.x -= nx * f * wa; a.y -= ny * f * wa; b.x -= nx * f * wb; b.y -= ny * f * wb; raak(p, nx, ny, f * p.w, vx, vy, Math.min(p.wrijf, 1) * s.wrijf, 0, p.w / w); if (ny > .3) p.raakt = 0;
  }

  function stapje(h, inv) {
    tijd += h; nuH = h; const vooruit = S.zit && S.fase === 'rij' ? inv.gas - inv.rem : 0, opGrond = wielen.some((p) => p.raakt < .07);
    // wat vanzelf beweegt
    for (const d of actief) { if (d.soort === 'hamer') { d.mk = klem((d.mk || 0) + (d.mep > 0 ? 7 : -1.6) * h); if (d.mep > 0) d.mep -= h; const mk = zacht(d.mk), a = 1.4 * Math.sin(tijd * d.tempo + d.fase) * (1 - mk) + 1.75 * mk, p = d.deel[0]; d.a = a; p.ox = p.x; p.oy = p.y; p.x = d.x + Math.sin(a) * d.lang; p.y = d.py - Math.cos(a) * d.lang; p.vx = (p.x - p.ox) / h; p.vy = (p.y - p.oy) / h; } else if (d.soort === 'molen') { d.a = tijd * d.tempo; for (let i = 0; i < 4; i++) { const p = d.deel[i + 1], a = d.a + i * TAU / 4, l = wiekLang(d, i); p.x = d.x + Math.cos(a) * l; p.y = d.py + Math.sin(a) * l; p.vx = -Math.sin(a) * l * d.tempo; p.vy = Math.cos(a) * l * d.tempo; } } }
    // motor: duwt het hele voertuig vooruit zolang er wielen op de grond staan, de wielen draaien mee
    { const [ux, uy] = richting(), v = midden(ALLES, 'vx') * ux + midden(ALLES, 'vy') * uy, wens = vooruit > 0 ? spec.top * (S.straal > 0 && wagen === 'kuip' ? 1.5 : S.turbo > 0 ? 1.6 : 1) : vooruit < 0 ? -4.2 : 0, k = (vooruit ? spec.trek * (vooruit < 0 && v > .5 ? 1.5 : 1) * (S.turbo > 0 ? 1.8 : 1) : .7) * (S.ijs > 0 ? (vooruit > 0 ? .75 : .22) : 1) * h;
      if (S.zit) for (const p of wielen) if (p.raakt < .05) { const f = klem(wens - v, vooruit > 0 ? 0 : -k, vooruit < 0 ? 0 : k) * .5; stoot(ALLES, ux * f, uy * f); } else if (vooruit) p.o += (-wens / p.r - p.o) * Math.min(1, 4 * h); }
    if (S.turbo > 0 && opGrond && S.zit) stoot(ALLES, 9 * h, 0); if (S.straal > 0) { const u = richting(); if (wagen === 'kuip') stoot(S.zit ? ALLES : WAGEN, u[0] * 13 * h, u[1] * 13 * h); if (wagen === 'eend') stoot(ALLES, 1.5 * h, Math.max(0, 26 - Math.max(0, midden(ALLES, 'vy')) * 6) * h); }
    // in de lucht: gas tilt de neus op, rem duwt hem omlaag. Doe je niets, of houd je het gas gewoon vast, dan zoekt hij zelf de grond op
    if (S.zit && !opGrond && S.fase === 'rij') { const o = S.draaiV, wil = vooruit > 0 && S.vers ? 4.2 : vooruit < 0 && S.vers ? -4.2 : klem((S.land - S.hoek) * 3, -2.2, 2.2); draaiStoot(klem(wil - o, -9 * h, 9 * h) * (S.lucht > .12 ? 1 : .15)); } else if (S.zit && opGrond && Math.abs(S.hoek) > .5 && vooruit > 0 && S.hoek > .5) draaiStoot(-7 * h);
    if (S.fase === 'taart') { const k = Math.exp(-h * 4.2); for (const p of ALLES) { p.vx *= k; } }
    for (const p of bewegend) { if (p.w) { p.vy -= G * h; if (p.demp) { p.vx *= 1 - p.demp * h; p.vy *= 1 - p.demp * h; } p.ox = p.x; p.oy = p.y; p.x += p.vx * h; p.y += p.vy * h; } p.h += p.o * h; p.raakt += h; }
    for (const s of stang) { if (!s.aan) continue; const { a, b } = s, dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1e-6, w = a.w + b.w; let doel = s.l; if (s.max) { if (l > s.max) doel = s.max; else if (l < s.min) doel = s.min; else continue; } if (!w) continue; const f = (l - doel) / (w + s.slap / (h * h)) / l; a.x += dx * f * a.w; a.y += dy * f * a.w; b.x -= dx * f * b.w; b.y -= dy * f * b.w; }
    los.length = 0; for (const p of bewegend) grond(p); for (const s of plaat) for (const p of bewegend) opPlaat(p, s);
    for (let i = 0; i < rond.length; i++) { const q = rond[i]; for (const p of ALLES) tweeRond(p, q); for (let j = 0; j < i; j++) if (rond[j].groep !== q.groep) tweeRond(rond[j], q); }
    for (const p of bewegend) if (p.w) { p.nvx = p.vx; p.nvy = p.vy; p.vx = (p.x - p.ox) / h; p.vy = (p.y - p.oy) / h; const v = Math.hypot(p.vx, p.vy); const m = p.groep < 3 ? 26 : 13; if (v > m) { p.vx *= m / v; p.vy *= m / v; } }
    for (const [p, nx, ny, diep, qx, qy, wrijf, veer, deel] of los) { const vx = p.vx - qx, vy = p.vy - qy, tx = -ny, ty = nx, was = (p.nvx - qx) * nx + (p.nvy - qy) * ny, vn = vx * nx + vy * ny, wens = was < -1.2 ? -was * veer : 0; const j = (wens - vn) * deel; if (j > 0 || vn > Math.max(wens, .6)) { p.vx += nx * j; p.vy += ny * j; }
      const vt = p.vx * tx + p.vy * ty - (qx * tx + qy * ty) - p.o * p.r * 1, max = wrijf * Math.max(diep / h, -was * .5, 0), rol = p.iw ? p.w / (p.w + p.iw * p.r * p.r) : 1, f = klem(-vt * rol * deel, -max, max); p.vx += tx * f; p.vy += ty * f; if (p.iw) p.o -= f / p.w * p.r * p.iw; if (!p.wiel && !(p.r > .5)) p.o *= .98; }
    for (const s of stang) if (s.demp && s.aan) { const { a, b } = s, dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1e-6, nx = dx / l, ny = dy / l, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, f = v * Math.min(.5, s.demp * h * 4) / (a.w + b.w); a.vx += nx * f * a.w; a.vy += ny * f * a.w; b.vx -= nx * f * b.w; b.vy -= ny * f * b.w; }
    if (straks.length) { for (const f of straks) f(); straks = []; }
    // slappe knieën en ellebogen krijgen wat demping, anders blijft hij eindeloos trillen
    if (!S.zit) for (const p of RIJDER) { p.vx *= 1 - .25 * h; p.vy *= 1 - .1 * h; if (p.raakt < .05) p.vx *= 1 - 1.4 * h; }
    const [ux, uy] = richting(), nu = Math.atan2(uy, ux); S.draaiV = Math.atan2(Math.sin(nu - S.hoek), Math.cos(nu - S.hoek)) / h; S.hoek = nu;
  }
  const richting = () => { const dx = hoeken[1].x - hoeken[0].x, dy = hoeken[1].y - hoeken[0].y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };

  let actief = [], bewegend = [], stang = [], plaat = [], rond = [], naast = 0; S.draaiV = 0; S.turbo = 0; S.ijs = 0; S.los = 0;
  function kies(x) {   // alleen rekenen aan wat dichtbij is
    actief = baan.dingen.filter((d) => d.deel.length && (Math.abs((d.deel[0].rol && d.deel[0].aan ? d.deel[0].x : d.x + (d.l || 0) / 2) - x) < 22 + (d.l || 0) / 2)); for (const d of baan.dingen) if (d.soort === 'rol' && !d.wakker && x > d.x) { d.wakker = true; d.deel[0].aan = true; d.deel[0].vx = 7; meld('rol', d); }
    const l = actief.flatMap((d) => d.deel).filter((p) => p.aan); bewegend = [...D.slice(0, mijn), ...l]; rond = l.filter((p) => !p.geest && p.r > .1); plaat = platen.filter((s) => actief.includes(s.ding)); stang = staven.filter((s) => !s.ding || actief.includes(s.ding));
  }
  kies(0);
  const api = { D, hoeken, wielen, lijf, S, teller, baan, spec, wagen, richting, zet, midden: () => S.zit || S.fase === 'taart' ? [midden(ALLES, 'x'), midden(ALLES, 'y')] : [lijf.heup.x, lijf.heup.y], snelheid: () => S.zit ? [midden(ALLES, 'vx'), midden(ALLES, 'vy')] : [midden(RIJDER, 'vx'), midden(RIJDER, 'vy')], get tijd() { return tijd; }, eraf,
    // inv = { gas, rem, doe (vast), tik (net ingedrukt) }
    stap(dt, inv) {
      dt = Math.min(dt, .034); const [mx, my] = api.midden(); if (--naast <= 0) { naast = 6; kies(mx); } S.klap = 0; S.boing -= dt; S.knalT += dt; S.turbo -= dt; S.ijs -= dt; S.los -= dt; if (S.fase === 'rij') teller.klok += dt;
      const lucht = !wielen.some((p) => p.raakt < .07) && !hoeken.some((p) => p.raakt < .07); if (!lucht) S.vers = false; else if (!inv.gas && !inv.rem) S.vers = true;
      { const a = baan.hoogte(mx + 2), b = baan.hoogte(mx + 4); S.land = a > -90 && b > -90 ? klem(Math.atan2(b - a, 2), -.6, .6) : 0; }
      for (const d of actief) if (d.soort === 'rol' && d.deel[0].aan) { const p = d.deel[0]; d.t = Math.abs(p.vx) < 1.2 ? d.t + dt : 0; if (d.t > .7 || p.x > d.x + 48) { p.aan = false; naast = 0; meld('pof', { x: p.x, y: p.y }); } } S.straal -= dt; S.laad = Math.min(1, S.laad + dt / spec.laad);
      if (S.zit && S.fase === 'rij' && inv.tik && S.laad >= 1) { S.laad = 0; if (wagen === 'kuip') S.straal = .8; else if (wagen === 'eend') { S.straal = .42; } else if (wagen === 'schaats') { S.straal = .4; S.raak = stootWeg(mx, my); } else { if (wielen.some((p) => p.raakt < .16)) { const [ux, uy] = richting(); stoot(ALLES, -uy * 4, Math.max(0, 8.2 - Math.max(0, midden(ALLES, 'vy')) * .5) * Math.max(.5, ux)); } else { S.laad = .8; } } if (S.laad < .5) meld('truc', { x: mx, y: my }); }
      // van je voertuig af: met de pedalen spartel je verder
      if (!S.zit && S.fase === 'rij' && inv.spartel && RIJDER.some((p) => p.raakt < .1) && S.spartel <= 0) { S.spartel = .42; S.stilT = 0; stoot(RIJDER, inv.spartel * 2.6, 3.4); lijf.hoofd.vy += 1.5; lijf['voet' + (teller.klok * 10 & 1 ? 'L' : 'R')].vy += 3; meld('spartel', { x: mx, y: my }); } S.spartel = (S.spartel || 0) - dt;
      const n = Math.max(STAPJES, Math.ceil(dt * 420)); for (let i = 0; i < n; i++) stapje(dt / n, inv);
      for (const d of actief) if (d.soort === 'wind') continue; for (const d of baan.dingen) { if (d.soort === 'wind') { for (const l of S.zit ? [ALLES] : [RIJDER]) { const x = midden(l, 'x'), y = midden(l, 'y'), vy = midden(l, 'vy'); if (x > d.x - .4 && x < d.x + d.l + .4 && y < d.y + d.h && y > d.y - 7) stoot(l, (x < d.x + d.l * .75 ? 5 : 0) * dt, (G + klem((d.y + d.h * .62 - y) * 5 - vy * 3.4, -12, 22)) * dt); } } if (d.wiebel > 0) d.wiebel = Math.max(0, d.wiebel - dt * 1.1); }
      // salto's tellen
      if (lucht && S.zit) { S.lucht += dt; S.draai += S.draaiV * dt; } else { if (S.zit && S.lucht > .35) { const k = Math.round(Math.abs(S.draai) / TAU + .12); if (k > 0) { teller.salto += k; S.laad = 1; meld('salto', { n: k, x: mx, y: my }); } else if (S.lucht > .5) meld('land', { x: mx, y: my, kracht: S.klap }); } S.lucht = 0; S.draai = 0; }
      if (S.zit && Math.abs(S.hoek) > 2 && !lucht) { S.ondersteboven += dt; if (S.ondersteboven > .35) eraf(5, 'om'); } else S.ondersteboven = 0;
      if (S.fase === 'rij') {
        const [x, y] = api.midden(); baan.eenden.forEach((e, i) => { if (!teller.eenden[i] && Math.hypot(e[0] - x, e[1] - y) < 1.5) { teller.eenden[i] = true; meld('eend', { i, x: e[0], y: e[1] }); } }); if (S.zit) for (let i = teller.vlag + 1; i < baan.vlaggen.length; i++) if (x > baan.vlaggen[i][0] && y > baan.vlaggen[i][1] - 1) { teller.vlag = i; meld('vlag', { i, x: baan.vlaggen[i][0], y: baan.vlaggen[i][1] }); }
        if (x > baan.eind && y > baan.eindY - 2) { S.fase = 'taart'; S.klaarT = 0; meld('taart', { x, y, los: !S.zit }); }
        else if (y < baan.bodem || (y < -90)) { if (S.zit) { teller.brokken++; S.zit = false; zitVast.forEach((s) => { s.aan = false; }); } S.fase = 'weg'; S.uitT = 0; meld('plof', { x, y }); }
        else if (!S.zit) { S.uitT += dt; S.vlucht = Math.max(S.vlucht, Math.abs(lijf.heup.x - S.uitX)); teller.verst = Math.max(teller.verst, S.vlucht); const [vx, vy] = api.snelheid(); S.stilT = Math.hypot(vx, vy) < .7 ? S.stilT + dt : 0; if (S.stilT > 1.3 || S.uitT > 12) { S.fase = 'weg'; S.uitT = .4; } }
      } else { S.klaarT += dt; S.uitT += dt; }
      for (const p of ALLES) if (!(Math.abs(p.x) < 1e5)) { S.kapot = true; zet(); break; }
    }
  }; return api;
}

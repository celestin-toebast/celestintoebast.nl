// Drakenknal, de regels zonder beeld: landschap dat kapot kan, wapens, vliegen, schade en de computerspeler. plein-knal.js tekent het.
// Twee telefoons rekenen elk schot zelf uit en moeten op hetzelfde uitkomen. Daarom hier in alles wat meetelt: een vaste tijdstap en alleen + - * / en sqrt (sin, cos en hypot mogen per toestel verschillen).
// Maten in meters: x naar rechts, y omhoog. Een draak staat met zijn voeten op (x, y).
export const B = 48, ONDER = -4, HOOG = 24, CEL = .25, NX = B / CEL + 1, NY = (HOOG - ONDER) / CEL + 1, DT = 1 / 60, G0 = 14, LEVEN = 100, TIJD = 45;
const klem = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, rond = (v) => Math.round(v * 1024) / 1024, wortel = Math.sqrt, afst = (x, y) => wortel(x * x + y * y), zacht = (k) => { k = klem(k); return k * k * (3 - 2 * k); };
export const loting = (z) => { let a = z >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// aantal = hoe vaak per potje, 0 = altijd. v = snelheid bij volle kracht, r = straal van de krater, s = schade in het midden, duw = wegvliegen
export const WAPENS = {
  vuur: { naam: 'Vuurbal', wat: 'Ontploft als hij iets raakt', aantal: 0, v: 25, r: 1.9, s: 45, duw: 9, wind: 1 },
  ei: { naam: 'Stuiterei', wat: 'Stuitert en knalt na 3 tellen', aantal: 0, v: 21, r: 2.3, s: 50, duw: 11, wind: .25, lont: 3 },
  staart: { naam: 'Staartzwiep', wat: 'Sla een buurman ver weg', aantal: 0, s: 20, duw: 15, ver: 2.6 },
  ster: { naam: 'Sterrenregen', wat: 'Valt uit elkaar in vijf sterren', aantal: 2, v: 25, r: 1.3, s: 22, duw: 6, wind: 1 },
  boor: { naam: 'Kristalboor', wat: 'Boort door de grond en knalt dan', aantal: 2, v: 26, r: 2.3, s: 55, duw: 10, wind: .5, boort: .3 },
  onweer: { naam: 'Donderwolk', wat: 'Wijs aan waar de bliksem inslaat', aantal: 1, r: 1.6, s: 30, duw: 8 },
  rots: { naam: 'Rotszaad', wat: 'Laat een rots groeien waar hij landt', aantal: 1, v: 23, r: 2.3, s: 0, duw: 0, wind: 1 },
  wervel: { naam: 'Wervelwind', wat: 'Tilt iedereen op en gooit ze weg', aantal: 1, v: 23, r: 4.6, s: 8, duw: 9, wind: 1 },
  bubbel: { naam: 'Luchtbel', wat: 'Houdt één knal tegen. Daarna schiet je', aantal: 1 },
  vleugel: { naam: 'Vleugelslag', wat: 'Vlieg naar een betere plek en schiet daarna', aantal: 2, v: 17 }
};
// na deze mag je in dezelfde beurt nog schieten
export const DOOR = ['vleugel', 'bubbel'];
// wat er in een cadeau kan zitten: een hart, of een extra worp van een van deze
const EXTRA = ['ster', 'boor', 'onweer', 'rots', 'wervel', 'bubbel', 'vleugel'], HART = 30;
const VAT = { r: 2.2, s: 40, duw: 10 }, SPLINTER = { r: WAPENS.ster.r, s: WAPENS.ster.s, duw: WAPENS.ster.duw };

/* ---------- landschap: per punt hoe diep het in de grond zit (boven 0 = grond, onder 0 = lucht) ---------- */
export const KAARTEN = ['Twee toppen', 'Holle berg', 'Losse eilanden', 'Het dal', 'De lange brug', 'Drie torens', 'De maanberg'];
const MAAN = 6;   // op de maanberg valt alles langzaam
export function maakLand(zaad) {
  const R = loting(zaad), soort = Math.floor(R() * KAARTEN.length), d = new Float32Array(NX * NY), golf = Array.from({ length: 40 }, () => R() * 2 - 1);
  const ruis = (x, maat, k) => { const q = x / maat + k * 7, i = Math.floor(q), f = zacht(q - i), a = golf[((i % 40) + 40) % 40], b = golf[(((i + 1) % 40) + 40) % 40]; return a + (b - a) * f; }, bult = (x, m, b) => zacht(1 - Math.abs(x - m) / b);
  const m1 = 10 + R() * 4, m2 = 34 + R() * 4, h1 = 6 + R() * 3, h2 = 6 + R() * 3, H = new Float32Array(NX);
  for (let i = 0; i < NX; i++) { const x = i * CEL; let h = 3.4 + 1.3 * ruis(x, 6.5, 1) + .55 * ruis(x, 2.6, 2);
    if (soort === 0) h += h1 * bult(x, m1, 9) + h2 * bult(x, m2, 9); if (soort === 1) h += 8.6 * bult(x, 24, 17) + 1.5 * bult(x, 24, 8); if (soort === 2) h += 4 * bult(x, 8, 9) + 4 * bult(x, 40, 9) + 5 * bult(x, 24, 7) - 11 * (bult(x, 15.8, 3.4) + bult(x, 32.2, 3.4)); if (soort === 3) h += 8.5 * (bult(x, 5, 12) + bult(x, 43, 12)) + 1.8 * bult(x, 24, 5);
    if (soort === 4) h += 7.2 * (bult(x, 5, 13) + bult(x, 43, 13)) - 13 * bult(x, 24, 13.5); if (soort === 5) h += 8.4 * bult(x, 24, 6.5) + 6 * (bult(x, 8, 7) + bult(x, 40, 7)) - 1.4 * (bult(x, 16, 4) + bult(x, 32, 4)); if (soort === MAAN) h += 6.4 * bult(x, 24, 12) + 2.4 * (bult(x, 8, 7) + bult(x, 40, 7)) - 2.6 * (bult(x, 15.5, 3.2) + bult(x, 32.5, 3.2));
    H[i] = Math.min(h, (x - 1.2) * 3.4 - 3, (B - 1.2 - x) * 3.4 - 3); }
  for (let i = 0; i < NX; i++) { const st = (H[Math.min(NX - 1, i + 1)] - H[Math.max(0, i - 1)]) / (2 * CEL), n = 1 / wortel(1 + st * st); for (let j = 0; j < NY; j++) d[i + j * NX] = klem((H[i] - (ONDER + j * CEL)) * n, -2, 2); }
  const bol = (cx, cy, rx, ry, erbij) => { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = (i * CEL - cx) / rx, y = (ONDER + j * CEL - cy) / ry, r = wortel(x * x + y * y), q = (1 - r) * Math.min(rx, ry), k = i + j * NX; d[k] = erbij ? Math.max(d[k], klem(q, -2, 2)) : Math.min(d[k], klem(-q, -2, 2)); } };
  if (soort === 1) { bol(24 + R() * 3 - 1.5, 5.2, 8.6, 2.5, false); bol(13 + R() * 2, 4.6, 2.6, 1.5, false); }
  if (soort === 4) for (let x = 11; x <= 37; x += .5) { const u = (x - 24) / 13; bol(x, 9.2 - 1.6 * (1 - u * u), 1.1, .62, true); }   // de brug hangt een beetje door
  if (soort === MAAN) for (const [x, w] of [[9, 1.7], [24, 2.4], [38.5, 1.7]]) bol(x + R() - .5, H[Math.round(x / CEL)] + .5, w, 1.1, false);   // ronde kuilen
  const los = soort === 4 ? 0 : soort === 2 ? 3 : 1 + Math.floor(R() * 2); for (let k = 0; k < los; k++) { const x = soort === 2 ? [15.8, 32.2, 24][k] : 14 + R() * 20, i = Math.round(x / CEL); bol(x, Math.min(18, Math.max(H[i], 5) + 5 + R() * 2.5), 2.4 + R() * 1.2, .8 + R() * .3, true); }
  for (let k = 0; k < d.length; k++) d[k] = rond(d[k]);
  return { d, soort };
}

export function maakPotje({ zaad = 1, per = 2 } = {}) {
  const { d, soort } = maakLand(zaad), ZW = soort === MAAN ? G0 * .5 : G0, R = loting(zaad ^ 0x51f15e), gebeurt = [], kogels = [], wacht = [], wervels = [], cadeaus = []; let landNr = 1, gezien = 0;   // elke keer dat het land verandert. Wie ligt of staat wordt alleen dan opnieuw bekeken (ok = bekeken bij dit nummer), zodat langer stilstaan niets uitmaakt
  const diep = (x, y) => { const u = x / CEL, v = (y - ONDER) / CEL; if (u < 0 || u > NX - 1.001 || v > NY - 1.001) return -2; const i = Math.floor(u), j = v < 0 ? 0 : Math.floor(v), a = u - i, b = v < 0 ? 0 : v - j, k = i + j * NX; return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + NX] * (1 - a) + d[k + NX + 1] * a) * b; };
  const naarBuiten = (x, y) => { const e = .2, a = diep(x - e, y) - diep(x + e, y), b = diep(x, y - e) - diep(x, y + e), l = afst(a, b); return l < 1e-6 ? [0, 1] : [a / l, b / l]; };
  // hoogste grond tussen y0 en y1 (van boven naar beneden), of null
  const vloer = (x, y0, y1) => { let y = y0, a = diep(x, y); while (y > y1) { const z = Math.max(y1, y - .1), b = diep(x, z); if (a <= 0 && b > 0) return z + (y - z) * b / (b - a); y = z; a = b; } return null; };

  /* ---------- wie staat waar: om en om, verdeeld over het hele landschap ---------- */
  const draken = [], vaten = [], plekken = [], N = per * 2;
  { const goed = (x) => { const y = vloer(x, HOOG - .3, .8); if (y === null || y < 1.2) return null; const l = vloer(x - .5, y + 1.2, y - 1), r = vloer(x + .5, y + 1.2, y - 1); return l === null || r === null || Math.abs(l - r) > 1.1 ? null : y; }, zoek = (x) => { for (let k = 0; k < 60; k++) { const q = x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .3; if (q < 3 || q > B - 3 || plekken.some((p) => Math.abs(p[0] - q) < 1.8)) continue; const y = goed(q); if (y !== null) return [q, y]; } return null; };
    const om = R() < .5 ? 0 : 1; for (let i = 0; i < N; i++) { const p = zoek(5 + (B - 10) * (i + .5) / N + (R() - .5) * 2.4) || [5 + i * 6, 12]; plekken.push(p); const team = (i + om) % 2; draken.push({ team, x: p[0], y: p[1], vx: 0, vy: 0, hp: LEVEN, kant: p[0] < B / 2 ? 1 : -1, los: p[1] === 12, uit: false, stil: 0, bel: false }); }
    draken.sort((a, b) => a.team - b.team || a.x - b.x); for (let i = 0; i < 3; i++) { const p = zoek(8 + R() * (B - 16)); if (p) { plekken.push(p); vaten.push({ x: p[0], y: p[1], vy: 0, weg: false }); } } }
  draken.forEach((q, i) => { q.nr = i; });

  const P = { d, soort, zaad, per, draken, vaten, kogels, wervels, cadeaus, gebeurt, zw: ZW, zee: 0, wind: 0, beurt: 0, aan: 0, team: 0, tijd: 0, voorraad: [0, 1].map(() => Object.fromEntries(Object.entries(WAPENS).map(([k, w]) => [k, w.aantal || Infinity]))), volgend: [0, 0], diep, naarBuiten, vloer };
  const meld = (t, o = {}) => gebeurt.push({ t, ...o }), leeft = (q) => !q.uit; P.leven = (t) => draken.reduce((a, q) => a + (q.team === t && !q.uit ? q.hp : 0), 0);
  P.over = () => { const a = draken.some((q) => q.team === 0 && leeft(q)), b = draken.some((q) => q.team === 1 && leeft(q)); return a && b ? null : a ? 0 : b ? 1 : -1; };

  /* ---------- knallen ---------- */
  const lijfAf = (q, x, y) => { const v = klem(y, q.y + .45, q.y + 1.35); return afst(q.x - x, v - y); };
  P.schade = (q, x, y, w) => { const a = lijfAf(q, x, y) - .35, k = klem(1 - a / (w.r * 1.45)); return k <= 0 ? 0 : Math.round(w.s * Math.min(1, k * 1.25)); };
  function graaf(x, y, r) { landNr++; const i0 = Math.max(0, Math.floor((x - r - 2) / CEL)), i1 = Math.min(NX - 1, Math.ceil((x + r + 2) / CEL)), j0 = Math.max(0, Math.floor((y - r - 2 - ONDER) / CEL)), j1 = Math.min(NY - 1, Math.ceil((y + r + 2 - ONDER) / CEL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = afst(i * CEL - x, ONDER + j * CEL - y) - r, k = i + j * NX; if (q < d[k]) d[k] = rond(Math.max(q, -2)); } }
  // een rots erbij. Wie op die plek staat, wordt opgetild
  function groei(x, y, r) {
    landNr++;     x = klem(x, r + 1.5, B - r - 1.5); y = klem(y, P.zee + .4, HOOG - 6 - r); const h = r * 1.25; for (let j = Math.max(0, Math.floor((y - h - 2 - ONDER) / CEL)); j <= Math.min(NY - 1, Math.ceil((y + h + 2 - ONDER) / CEL)); j++) for (let i = Math.max(0, Math.floor((x - r - 2) / CEL)); i <= Math.min(NX - 1, Math.ceil((x + r + 2) / CEL)); i++) { const a = (i * CEL - x) / r, b = (ONDER + j * CEL - y) / h, q = klem((1 - wortel(a * a + b * b)) * r, -2, 2), k = i + j * NX; if (q > d[k]) d[k] = rond(q); }
    const til = (q, hoog) => { if (diep(q.x, q.y + hoog) <= 0 && diep(q.x, q.y + .3) <= 0) return; const z = vloer(q.x, Math.min(HOOG - .3, y + h + 1.5), q.y - .5); if (z !== null && z > q.y) q.y = z; };
    for (const q of draken) if (!q.uit) { til(q, 1.2); q.stil = 0; } for (const v of vaten) if (!v.weg) til(v, .6); for (const c of cadeaus) if (!c.weg) til(c, .4); meld('groei', { x, y, r });
  }
  function pijn(q, n) { if (q.uit || n <= 0) return; if (q.bel) { q.bel = false; meld('bel', { i: q.nr, stuk: true }); return; } q.hp = Math.max(0, q.hp - n); meld('raak', { i: q.nr, n }); }
  function knal(x, y, w, soort) {
    graaf(x, y, w.r); meld('knal', { x, y, r: w.r, soort });
    for (const q of draken) { if (q.uit) continue; const n = P.schade(q, x, y, w); if (!n) continue; const k = Math.min(1, n / w.s + .15), dx = q.x - x, dy = q.y + .9 - y + .7, l = afst(dx, dy) || 1; if (q.bel) { pijn(q, n); continue; } pijn(q, n); q.vx += dx / l * w.duw * k; q.vy += Math.max(dy / l * w.duw * k, 2.5 * k); q.los = true; q.stil = 0; }
    for (const v of vaten) if (!v.weg && afst(v.x - x, v.y + .5 - y) < w.r + .7) { v.weg = true; wacht.push({ t: .18, doe: () => knal(v.x, v.y + .5, VAT, 'vat') }); }
    for (const c of cadeaus) if (!c.weg && afst(c.x - x, c.y + .4 - y) < w.r + .3) { c.weg = true; meld('cadeauWeg', { x: c.x, y: c.y }); }
  }
  // wervelwind: tilt anderhalve tel lang iedereen op en gooit ze dan weg, met de richting van de worp mee
  function wervel(dt) {
    for (let i = 0; i < wervels.length;) { const k = wervels[i], w = WAPENS.wervel; k.t += dt; const klaar = k.t > 1.5; for (const q of draken) { if (q.uit || afst(q.x - k.x, q.y + .9 - k.y) > w.r) continue; if (!k.wie.includes(q.nr)) { k.wie.push(q.nr); if (q.bel) { pijn(q, 1); k.vrij.push(q.nr); } } if (k.vrij.includes(q.nr)) continue; q.los = true; q.vliegt = false; q.stil = 0; if (klaar) { pijn(q, w.s); q.vx = k.kant * w.duw; q.vy = 6.5; } else { q.vx += ((k.x - q.x) * 26 - q.vx * 5 + (q.y + .9 - k.y - 1) * 9) * dt; q.vy += ((k.y + 1.6 - q.y) * 26 - q.vy * 5 + ZW) * dt; } } if (klaar) { wervels.splice(i, 1); meld('wervelUit', { x: k.x, y: k.y }); } else i++; }
  }
  // een cadeau pakken: een hart of een extra worp. Geeft true als het lukt
  P.pak = (c, q) => { if (!c || c.weg || !q || q.uit || q.hp <= 0) return false; c.weg = true; if (c.w === 'hart') q.hp = Math.min(LEVEN, q.hp + HART); else P.voorraad[q.team][c.w]++; meld('pak', { i: q.nr, c: cadeaus.indexOf(c), w: c.w, n: HART, x: c.x, y: c.y }); return true; };
  function cadeautjes(dt) { for (const c of cadeaus) { if (c.weg) continue; if (c.valt || c.ok !== landNr && diep(c.x, c.y - .05) <= 0) { const y0 = c.y; c.valt = true; c.y -= (c.y > HOOG - 1 ? 9 : 7.5) * dt; const y = vloer(c.x, y0 + .1, c.y - .05); if (y !== null) { c.y = y; c.valt = false; meld('cadeauLand', { x: c.x, y }); } if (c.y < P.zee - 1) { c.weg = true; continue; } } for (const q of draken) if (afst(q.x - c.x, q.y - c.y) < 1.15 && P.pak(c, q)) break; c.ok = landNr; } }

  /* ---------- schieten. z = { w: wapen, vx, vy } of { w: 'onweer', x }. De draak die aan de beurt is schiet ---------- */
  P.mond = (q, kant = q.kant) => [q.x + kant * .55, q.y + 1.35];
  P.schiet = (z) => {
    const q = draken[P.aan], w = WAPENS[z.w]; if (!w || q.uit || !(P.voorraad[q.team][z.w] > 0)) return false; if (z.w === 'bubbel' ? q.bel : z.w === 'onweer' ? !Number.isFinite(z.x) : !(Number.isFinite(z.vx) && Number.isFinite(z.vy) && afst(z.vx, z.vy) < 40)) return false;
    P.voorraad[q.team][z.w]--; q.ok = landNr; if (z.vx && Math.abs(z.vx) > .01) q.kant = z.vx < 0 ? -1 : 1; meld('schot', { w: z.w, i: q.nr });
    if (z.w === 'bubbel') { q.bel = true; meld('bel', { i: q.nr }); }
    else if (z.w === 'vleugel') { q.vx = z.vx; q.vy = z.vy; q.los = true; q.stil = 0; q.vliegt = true; q.y += .05; }
    else if (z.w === 'staart') wacht.push({ t: .2, doe: () => { const l = afst(z.vx, z.vy) || 1; for (const p of draken) if (p !== q && !p.uit && afst(p.x - q.x, p.y - q.y) < w.ver && (p.x - q.x) * q.kant > -.4) { pijn(p, w.s); p.vx = z.vx / l * w.duw; p.vy = Math.max(3, z.vy / l * w.duw); p.los = true; p.stil = 0; meld('klap', { x: p.x, y: p.y + 1 }); } for (const v of vaten) if (!v.weg && afst(v.x - q.x, v.y - q.y) < w.ver && (v.x - q.x) * q.kant > 0) { v.weg = true; knal(v.x, v.y + .5, VAT, 'vat'); } } });
    else if (z.w === 'onweer') { const x = klem(z.x, 1, B - 1); meld('wolk', { x }); [0, -1.7, 1.7].forEach((a, i) => wacht.push({ t: 1.1 + i * .32, doe: () => { const y = Math.max(vloer(x + a, HOOG - .3, ONDER) ?? P.zee, P.zee); let doel = y; for (const p of draken) if (!p.uit && Math.abs(p.x - x - a) < .6 && p.y + .9 > doel) doel = p.y + .9; meld('bliksem', { x: x + a, y: doel }); knal(x + a, doel, w, 'bliksem'); } })); }
    else { const [mx, my] = P.mond(q); kogels.push({ w: z.w, x: mx, y: my, vx: z.vx, vy: z.vy, t: 0, van: q.nr, grond: 0, n: 0 }); }
    return true;
  };
  const raaktDraak = (k) => draken.find((q) => !q.uit && !(q.nr === k.van && k.t < .35) && lijfAf(q, k.x, k.y) < .62), raaktVat = (k) => vaten.find((v) => !v.weg && afst(v.x - k.x, v.y + .5 - k.y) < .7);
  // één tijdstap van een kogel. Geeft 'weg' (uit beeld), 'knal' of niets. Alleen botsen met het land als kaal = true (voor het vooruit kijken)
  function vlieg(k, kaal) {
    const w = WAPENS[k.w === 'splinter' ? 'ster' : k.w]; k.t += DT; if (!k.grond) { k.vx += P.wind * w.wind * DT; k.vy -= ZW * DT; }
    for (let s = 0; s < 2; s++) { k.x += k.vx * DT / 2; k.y += k.vy * DT / 2; if (k.y < P.zee - .6 || k.x < -14 || k.x > B + 14) return 'weg'; const g = diep(k.x, k.y);
      if (k.w === 'ei') { if (g > -.22) { const [nx, ny] = naarBuiten(k.x, k.y), h = k.vx * nx + k.vy * ny; k.x += nx * (g + .22); k.y += ny * (g + .22); if (h < 0) { const tx = k.vx - nx * h, ty = k.vy - ny * h; k.vx = tx * .8 - nx * h * .52; k.vy = ty * .8 - ny * h * .52; if (!kaal && h < -1.5) meld('stuit', { x: k.x, y: k.y, h: -h }); } } }
      else if (k.w === 'boor') { if (g > 0 && !k.grond) { k.grond = DT; const l = afst(k.vx, k.vy) || 1; k.vx = k.vx / l * 13; k.vy = k.vy / l * 13; if (!kaal) meld('boor', { x: k.x, y: k.y }); } if (!kaal && raaktDraak(k)) return 'knal'; }
      else if (g > 0 || (!kaal && (raaktDraak(k) || (k.w !== 'rots' && k.w !== 'wervel' && raaktVat(k))))) return 'knal'; }
    if (k.grond) { k.grond += DT; if (!kaal && (k.n = (k.n + 1) % 3) === 0) { graaf(k.x, k.y, .55); meld('gang', { x: k.x, y: k.y }); } if (k.grond > w.boort) return 'knal'; }
    if (k.w === 'ei' && k.t > w.lont) return 'knal'; if (k.w === 'ster' && k.vy < -1.5 && k.t > .3) return 'splits'; return '';
  }
  const splinters = (k) => [-2, -1, 0, 1, 2].map((a) => ({ w: 'splinter', x: k.x, y: k.y, vx: k.vx * .75 + a * 1.9, vy: 2.6 - (a < 0 ? -a : a) * .5, t: 0, van: k.van, grond: 0, n: 0 }));

  /* ---------- draken in de lucht ---------- */
  function val(q) {
    q.stil += DT; q.vy -= ZW * DT; if (q.vliegt && q.vy < 0) q.vy = Math.max(q.vy, -7); q.vx *= .999;
    for (let s = 0; s < 2; s++) { q.x += q.vx * DT / 2; q.y += q.vy * DT / 2; if (weg(q)) return;
      for (const h of [.42, 1.3]) { const g = diep(q.x, q.y + h); if (g <= -.4) continue; const [nx, ny] = naarBuiten(q.x, q.y + h), v = q.vx * nx + q.vy * ny; if (g < 0 && ![.25, .45, .65, .8].some((a) => diep(q.x - nx * a, q.y + h - ny * a) > 0)) continue;   // een dun restje dat er bijna niet meer is
        q.x += nx * (g + .4); q.y += ny * (g + .4); if (v >= 0) continue; const tx = q.vx - nx * v, ty = q.vy - ny * v; if (v < -13 && !q.vliegt) pijn(q, Math.round((-v - 13) * 3)); if (v < -4) meld('plof', { x: q.x, y: q.y, h: -v }); const st = q.vliegt ? 0 : v < -5 ? .32 : 0; q.vx = tx * (h < 1 ? .72 : .95) - nx * v * st; q.vy = ty * (h < 1 ? .72 : .95) - ny * v * st;
        if (h < 1 && (ny > .45 && afst(q.vx, q.vy) < 2.6 || q.stil > 3 && ny > .1)) return land(q); } }
    if (q.stil > 9) land(q);
  }
  function land(q) { let y = null; for (const a of [0, -.3, .3, -.55, .55]) { y = vloer(q.x + a, q.y + 1.2, q.y - 1.2); if (y !== null) { q.x += a; break; } } if (y === null && q.stil < 9) return; if (y !== null) q.y = y; q.vx = q.vy = 0; q.los = q.vliegt = false; q.stil = 0; q.ok = landNr; }
  function weg(q) { if (q.y > P.zee - .9 && q.x > -10 && q.x < B + 10) return false; q.uit = true; q.hp = 0; q.los = false; meld('zee', { i: q.nr, x: q.x, y: P.zee }); return true; }

  /* ---------- lopen en springen van wie aan de beurt is (alleen op het eigen toestel) ---------- */
  P.loop = (q, kant) => { if (q.los || q.uit || !kant) return false; q.kant = kant; q.ok = 0; const nx = q.x + kant * 3.4 * DT, op = vloer(nx, q.y + .55, q.y - .5); if (op !== null && op - q.y > .13) return false; if (op === null) { if (diep(nx + kant * .2, q.y + .5) > 0) return false; q.x = nx; q.vx = kant * 2.4; q.vy = 0; q.los = true; q.stil = 0; return true; } if (diep(nx + kant * .15, q.y + 1.3) > 0) return false; q.x = nx; q.y = op; return true; };
  P.spring = (q) => { if (q.los || q.uit) return false; q.vx = q.kant * 4.3; q.vy = 7.6; q.y += .05; q.los = true; q.stil = 0; return true; };

  /* ---------- de tijd: één vaste stap ---------- */
  P.stap = () => {
    P.tijd += DT; gezien = landNr; if (wervels.length) wervel(DT); if (cadeaus.length) cadeautjes(DT); for (let i = wacht.length - 1; i >= 0; i--) wacht[i].t -= DT; for (let i = 0; i < wacht.length;) if (wacht[i].t <= 0) { const w = wacht.splice(i, 1)[0]; w.doe(); } else i++;
    for (let i = 0; i < kogels.length;) { const k = kogels[i], u = vlieg(k); if (!u) { i++; continue; } kogels.splice(i, 1); if (u === 'splits') { meld('splits', { x: k.x, y: k.y }); kogels.push(...splinters(k)); } else if (u === 'knal' && k.w === 'rots') groei(k.x, k.y + .5, WAPENS.rots.r); else if (u === 'knal' && k.w === 'wervel') { wervels.push({ x: klem(k.x, 1, B - 1), y: Math.max(k.y, P.zee) + 1.4, kant: k.vx < 0 ? -1 : 1, t: 0, wie: [], vrij: [] }); meld('wervel', { x: k.x, y: k.y }); } else if (u === 'knal') knal(k.x, k.y, k.w === 'splinter' ? SPLINTER : WAPENS[k.w], k.w); else meld('plons', { x: k.x, y: P.zee, ver: k.y > P.zee }); }
    for (const q of draken) { if (q.uit) continue; if (!q.los && q.ok !== landNr) { q.ok = landNr; if (diep(q.x, q.y - .18) <= 0) { const y = vloer(q.x, q.y + .3, q.y - .5); if (y !== null) q.y = y; else { q.los = true; q.stil = 0; } } } if (q.los) val(q); else weg(q); }
    for (const v of vaten) { if (v.weg || (v.ok === landNr && !v.vy)) continue; v.ok = landNr; if (diep(v.x, v.y - .05) > 0) { v.vy = 0; continue; } v.vy -= ZW * DT; v.y += v.vy * DT; const y = vloer(v.x, v.y - v.vy * DT + .1, v.y - .05); if (y !== null) { v.y = y; v.vy = 0; } if (v.y < P.zee - 1) v.weg = true; }
  };
  P.rustig = () => gezien === landNr && !kogels.length && !wacht.length && !wervels.length && cadeaus.every((c) => c.weg || !c.valt) && draken.every((q) => q.uit || !q.los) && vaten.every((v) => v.weg || !v.vy);
  // wie geen leven meer heeft, gaat met een laatste knalletje weg. Geeft true als er iets gebeurde
  P.opruim = () => { const q = draken.find((p) => !p.uit && p.hp <= 0); if (!q) return false; q.uit = true; meld('uit', { i: q.nr, x: q.x, y: q.y }); knal(q.x, q.y + .5, { r: 1.1, s: 12, duw: 6 }, 'uit'); return true; };

  /* ---------- beurten ---------- */
  P.volgende = () => {
    if (P.beurt) P.team = 1 - P.team; P.beurt++; const w = loting(zaad * 31 + P.beurt * 977); w(); P.wind = Math.round((w() * 2 - 1) * (soort === MAAN ? 20 : 50)) / 10; if (P.beurt > per * 8) { P.zee += 1; meld('stijgt', { y: P.zee }); }
    // vanaf de derde beurt valt er af en toe een cadeau uit de lucht
    if (P.beurt > 2 && w() < .45 && cadeaus.filter((c) => !c.weg).length < 2) { const x = 4 + w() * (B - 8), i = w(), y = vloer(x, HOOG - .3, P.zee + .5); if (y !== null && !draken.some((q) => !q.uit && Math.abs(q.x - x) < 2)) { cadeaus.push({ x, y: Math.min(HOOG + 3, y + 13), w: i < .45 ? 'hart' : EXTRA[Math.floor(w() * EXTRA.length)], valt: true, weg: false }); meld('cadeau', { x, y }); } }
    const l = draken.filter((q) => q.team === P.team), n = P.volgend[P.team]; for (let i = 0; i < l.length; i++) { const q = l[(n + i) % l.length]; if (!q.uit) { P.aan = q.nr; P.volgend[P.team] = (n + i + 1) % l.length; break; } }
  };
  P.begin = (team) => { P.team = team; };
  // alles wat na een beurt vastligt, zodat de tweede telefoon precies gelijk loopt. Het land gaat niet mee, daar is het controlegetal voor
  P.stand = () => ({ d: draken.map((q) => [q.x, q.y, q.hp, q.uit ? 1 : 0, q.kant, q.bel ? 1 : 0]), v: vaten.map((v) => [v.x, v.y, v.weg ? 1 : 0]), c: cadeaus.map((c) => [c.x, c.y, c.weg ? 1 : 0]), u: P.voorraad.map((v) => Object.keys(WAPENS).map((k) => v[k] === Infinity ? -1 : v[k])) });
  P.herstel = (s) => {
    const rij = (l, n) => Array.isArray(l) && l.length === n && l.every((r) => Array.isArray(r) && r.every(Number.isFinite)); if (!s || !rij(s.d, draken.length)) return false;
    s.d.forEach((r, i) => { const q = draken[i]; q.x = klem(r[0], -20, B + 20); q.y = klem(r[1], -20, 60); q.hp = klem(Math.round(r[2]), 0, LEVEN); q.uit = !!r[3]; q.kant = r[4] < 0 ? -1 : 1; q.bel = !!r[5]; q.los = q.vliegt = false; q.vx = q.vy = q.stil = 0; q.ok = landNr; });
    if (rij(s.v, vaten.length)) s.v.forEach((r, i) => { const v = vaten[i]; v.x = klem(r[0], 0, B); v.y = klem(r[1], -20, 60); v.weg = !!r[2]; v.vy = 0; v.ok = landNr; }); if (rij(s.c, cadeaus.length)) s.c.forEach((r, i) => { const c = cadeaus[i]; c.y = klem(r[1], -20, 60); c.weg = !!r[2]; c.valt = false; c.ok = landNr; });
    if (rij(s.u, 2)) s.u.forEach((r, t) => Object.keys(WAPENS).forEach((k, i) => { if (P.voorraad[t][k] !== Infinity && Number.isInteger(r[i])) P.voorraad[t][k] = klem(r[i], 0, 20); })); return true;
  };
  // hoe de draak aan de beurt erbij staat na het lopen (dat rekent alleen zijn eigen telefoon uit)
  P.plek = (q) => ({ x: q.x, y: q.y, kant: q.kant, hp: q.hp, bel: q.bel ? 1 : 0, uit: q.uit ? 1 : 0 });
  P.zet = (q, m) => { if (!m || ![m.x, m.y, m.hp].every(Number.isFinite)) return false; q.x = klem(m.x, -20, B + 20); q.y = klem(m.y, -20, 60); q.kant = m.kant < 0 ? -1 : 1; q.hp = klem(Math.round(m.hp), 0, LEVEN); q.bel = !!m.bel; q.uit = !!m.uit; q.los = q.vliegt = false; q.vx = q.vy = q.stil = 0; q.ok = landNr; return true; };
  // het controlegetal: hetzelfde land geeft hetzelfde getal. Verschilt het, dan stuurt de een zijn hele land (landUit) en neemt de ander dat over (landIn)
  P.controle = () => { let h = 0x811c9dc5; for (let k = 0; k < d.length; k++) h = Math.imul(h ^ Math.round(d[k] * 1024), 0x01000193); return h >>> 0; };
  P.landUit = () => { const l = []; for (let k = 0; k < d.length;) { const v = Math.round(d[k] * 1024); let n = 1; while (k + n < d.length && Math.round(d[k + n] * 1024) === v) n++; l.push(v, n); k += n; } return l; };
  P.landIn = (l) => { if (!Array.isArray(l) || l.length % 2 || l.length > d.length * 2 || !l.every(Number.isInteger)) return false; let som = 0; for (let i = 1; i < l.length; i += 2) { if (l[i] < 1) return false; som += l[i]; } if (som !== d.length) return false; let k = 0; for (let i = 0; i < l.length; i += 2) { const v = klem(l[i] / 1024, -2, 2); for (let n = 0; n < l[i + 1]; n++) d[k++] = v; } return true; };

  /* ---------- vooruit kijken, voor de stippellijn en de computer ---------- */
  P.baan = (q, z, tel = 60) => { const [mx, my] = P.mond(q, z.vx < 0 ? -1 : 1), k = { w: z.w, x: mx, y: my, vx: z.vx, vy: z.vy, t: 0, van: q.nr, grond: 0, n: 0 }, l = []; if (z.w === 'vleugel') { k.w = 'vuur'; k.x = q.x; k.y = q.y + .6; } const wind = P.wind; if (z.w === 'vleugel') P.wind = 0; for (let i = 0; i < tel; i++) { const u = vlieg(k, true); if (u) break; l.push([k.x, k.y]); } P.wind = wind; return l; };
  function inslag(z, q) { let l = [{ w: z.w, x: P.mond(q, z.vx < 0 ? -1 : 1)[0], y: P.mond(q)[1], vx: z.vx, vy: z.vy, t: 0, van: q.nr, grond: 0, n: 0 }]; const uit = []; for (let i = 0; i < 420 && l.length; i++) { const nieuw = []; for (const k of l) { const u = vlieg(k, true); if (u === 'splits') nieuw.push(...splinters(k)); else if (u === 'knal') uit.push([k.x, k.y]); else if (!u) { if (z.w !== 'ei' && draken.some((p) => !p.uit && p !== q && lijfAf(p, k.x, k.y) < .6) && !(k.w === 'boor' && !k.grond && k.t < .1)) uit.push([k.x, k.y]); else nieuw.push(k); } } l = nieuw; } return uit; }
  const waarde = (knallen, w, q) => { let s = 0; for (const p of draken) { if (p.uit) continue; let n = 0; for (const [x, y] of knallen) { n += P.schade(p, x, y, w); for (const v of vaten) if (!v.weg && afst(v.x - x, v.y + .5 - y) < w.r + .7) n += P.schade(p, v.x, v.y + .5, VAT); } n = Math.min(n, p.hp + 5); if (p.team === q.team) s -= n * (p === q ? 1.7 : 1.4); else s += n + (n >= p.hp ? 30 : 0) + (n && (p.x < 5 || p.x > B - 5) ? 8 : 0); } return s; };
  const gevoel = {};
  // De computer probeert veel worpen en kiest de beste. Een generator, zodat het denken over een paar beelden verdeeld kan worden
  P.denk = function* (slim, R2 = Math.random) {
    const q = draken[P.aan], voor = P.voorraad[q.team], best = { s: -1e9, z: null }, kijk = (z, w) => { const s = waarde(inslag(z, q), w, q) + R2() * [12, 4, 1.5][slim]; if (s > best.s) { best.s = s; best.z = z; best.h = z.h; best.k = z.k; } };
    if (slim && voor.bubbel > 0 && !q.bel && q.hp <= 60 && R2() < .5) { best.s = 99; best.z = { w: 'bubbel' }; return best; }
    const TELT = { ster: SPLINTER, wervel: { r: 2.6, s: 26 } }, telt = (n) => TELT[n] || WAPENS[n], soorten = ['vuur', 'ei', ...(slim ? ['ster', 'boor', 'wervel'] : [])].filter((n) => voor[n] > 0), maak = (n, h, k) => ({ w: n, h, k, vx: Math.cos(h) * k * WAPENS[n].v, vy: Math.sin(h) * k * WAPENS[n].v }), straf = { ster: 6, boor: 6, wervel: 10, onweer: 14 };
    for (const n of soorten) { const was = best.s, wz = best.z; best.s -= -(straf[n] || 0); for (let a = 0; a < 26; a++) { const h = -.5 + a / 25 * 4.14; for (let k = 4; k <= 12; k++) kijk(maak(n, h, k / 12), telt(n)); yield; } if (best.z === wz) best.s = was; else best.s -= straf[n] || 0; }
    if (best.z) { const z0 = best.z, n = z0.w; for (let a = -4; a <= 4; a++) { for (let k = -3; k <= 3; k++) kijk(maak(n, z0.h + a * .035, klem(z0.k + k * .022, .2, 1)), telt(n)); yield; } }
    if (slim && voor.onweer > 0) for (const p of draken) if (!p.uit && p.team !== q.team && (vloer(p.x, HOOG - .3, p.y - .5) ?? 99) < p.y + .3) { const s = waarde([[p.x, p.y + .9], [p.x - 1.7, p.y], [p.x + 1.7, p.y]], WAPENS.onweer, q) - straf.onweer; if (s > best.s) { best.s = s; best.z = { w: 'onweer', x: p.x + (R2() - .5) * [2, 1, .3][slim] }; } }
    const buur = draken.find((p) => !p.uit && p.team !== q.team && afst(p.x - q.x, p.y - q.y) < 2.3); if (buur) { const k = buur.x < q.x ? -1 : 1, rand = k < 0 ? q.x : B - q.x, s = 24 + (rand < 13 ? 45 : 0); if (s > best.s) { best.s = s; best.z = { w: 'staart', vx: k * 9, vy: 9 }; } }
    // Missen als een mens: de eerste worp vanaf een plek zit er flink naast, vooral in kracht en met veel wind. Daarna stuurt hij bij, vaak net iets te ver de andere kant op
    if (best.z && best.z.h !== undefined) {
      const z = best.z, g = gevoel[q.nr], zelfde = g && afst(g.x - q.x, g.y - q.y) < 1.6, keer = zelfde ? g.keer + 1 : 0, kant = zelfde ? (R2() < .7 ? -g.kant : g.kant) : R2() < .5 ? -1 : 1, scherp = [.6, .42, .32][slim], over = Math.max(1.7 * Math.pow(scherp, keer), .22) * (1 + Math.abs(P.wind) * .09), hoeveel = () => .45 + R2() * .75;
      let fk = kant * hoeveel() * [.2, .14, .085][slim] * over, fh = (R2() < .5 ? -1 : 1) * hoeveel() * [.11, .07, .038][slim] * over, w = z; gevoel[q.nr] = { x: q.x, y: q.y, keer, kant };
      for (let i = 0; i < 4; i++) { w = maak(z.w, z.h + fh, klem(z.k * (1 + fk), .15, 1)); let zelf = 0; for (const [x, y] of inslag(w, q)) for (const p of draken) if (!p.uit && p.team === q.team) zelf += P.schade(p, x, y, telt(z.w)); if (zelf < 12) break; fk *= -.5; fh *= -.5; } best.z = w;   // hij schiet niet op zichzelf
    }
    return best;
  };
  return P;
}

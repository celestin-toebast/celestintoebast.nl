// Drakenknal, de regels zonder beeld: landschap dat kapot kan, wapens, vliegen, schade en de computerspeler. plein-knal.js tekent het.
// Twee telefoons rekenen elk schot zelf uit en moeten op hetzelfde uitkomen. Daarom hier in alles wat meetelt: een vaste tijdstap en alleen + - * / en sqrt (sin, cos en hypot mogen per toestel verschillen).
// Maten in meters: x naar rechts, y omhoog. Een draak staat met zijn voeten op (x, y).
export const B = 48, ONDER = -4, HOOG = 24, CEL = .25, NX = B / CEL + 1, NY = (HOOG - ONDER) / CEL + 1, DT = 1 / 60, ZW = 14, LEVEN = 100, TIJD = 45;
const klem = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, wortel = Math.sqrt, afst = (x, y) => wortel(x * x + y * y), zacht = (k) => { k = klem(k); return k * k * (3 - 2 * k); };
export const loting = (z) => { let a = z >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// aantal = hoe vaak per potje, 0 = altijd. v = snelheid bij volle kracht, r = straal van de krater, s = schade in het midden, duw = wegvliegen
export const WAPENS = {
  vuur: { naam: 'Vuurbal', wat: 'Ontploft als hij iets raakt', aantal: 0, v: 25, r: 1.9, s: 45, duw: 9, wind: 1 },
  ei: { naam: 'Stuiterei', wat: 'Stuitert en knalt na 3 tellen', aantal: 0, v: 21, r: 2.3, s: 50, duw: 11, wind: .25, lont: 3 },
  staart: { naam: 'Staartzwiep', wat: 'Sla een buurman ver weg', aantal: 0, s: 20, duw: 15, ver: 2.6 },
  ster: { naam: 'Sterrenregen', wat: 'Valt uit elkaar in vijf sterren', aantal: 2, v: 25, r: 1.3, s: 22, duw: 6, wind: 1 },
  boor: { naam: 'Kristalboor', wat: 'Boort door de grond en knalt dan', aantal: 2, v: 26, r: 2.3, s: 55, duw: 10, wind: .5, boort: .3 },
  onweer: { naam: 'Donderwolk', wat: 'Wijs aan waar de bliksem inslaat', aantal: 1, r: 1.6, s: 30, duw: 8 },
  vleugel: { naam: 'Vleugelslag', wat: 'Vlieg naar een betere plek en schiet daarna', aantal: 2, v: 17 }
};
const VAT = { r: 2.2, s: 40, duw: 10 }, SPLINTER = { r: WAPENS.ster.r, s: WAPENS.ster.s, duw: WAPENS.ster.duw };

/* ---------- landschap: per punt hoe diep het in de grond zit (boven 0 = grond, onder 0 = lucht) ---------- */
export const KAARTEN = ['Twee toppen', 'Holle berg', 'Losse eilanden', 'Het dal'];
export function maakLand(zaad) {
  const R = loting(zaad), soort = Math.floor(R() * KAARTEN.length), d = new Float32Array(NX * NY), golf = Array.from({ length: 40 }, () => R() * 2 - 1);
  const ruis = (x, maat, k) => { const q = x / maat + k * 7, i = Math.floor(q), f = zacht(q - i), a = golf[((i % 40) + 40) % 40], b = golf[(((i + 1) % 40) + 40) % 40]; return a + (b - a) * f; }, bult = (x, m, b) => zacht(1 - Math.abs(x - m) / b);
  const m1 = 10 + R() * 4, m2 = 34 + R() * 4, h1 = 6 + R() * 3, h2 = 6 + R() * 3, H = new Float32Array(NX);
  for (let i = 0; i < NX; i++) { const x = i * CEL; let h = 3.4 + 1.3 * ruis(x, 6.5, 1) + .55 * ruis(x, 2.6, 2);
    if (soort === 0) h += h1 * bult(x, m1, 9) + h2 * bult(x, m2, 9); if (soort === 1) h += 8.6 * bult(x, 24, 17) + 1.5 * bult(x, 24, 8); if (soort === 2) h += 4 * bult(x, 8, 9) + 4 * bult(x, 40, 9) + 5 * bult(x, 24, 7) - 11 * (bult(x, 15.8, 3.4) + bult(x, 32.2, 3.4)); if (soort === 3) h += 8.5 * (bult(x, 5, 12) + bult(x, 43, 12)) + 1.8 * bult(x, 24, 5);
    H[i] = Math.min(h, (x - 1.2) * 3.4 - 3, (B - 1.2 - x) * 3.4 - 3); }
  for (let i = 0; i < NX; i++) { const st = (H[Math.min(NX - 1, i + 1)] - H[Math.max(0, i - 1)]) / (2 * CEL), n = 1 / wortel(1 + st * st); for (let j = 0; j < NY; j++) d[i + j * NX] = klem((H[i] - (ONDER + j * CEL)) * n, -2, 2); }
  const bol = (cx, cy, rx, ry, erbij) => { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = (i * CEL - cx) / rx, y = (ONDER + j * CEL - cy) / ry, r = wortel(x * x + y * y), q = (1 - r) * Math.min(rx, ry), k = i + j * NX; d[k] = erbij ? Math.max(d[k], klem(q, -2, 2)) : Math.min(d[k], klem(-q, -2, 2)); } };
  if (soort === 1) { bol(24 + R() * 3 - 1.5, 5.2, 8.6, 2.5, false); bol(13 + R() * 2, 4.6, 2.6, 1.5, false); }
  const los = soort === 2 ? 3 : 1 + Math.floor(R() * 2); for (let k = 0; k < los; k++) { const x = soort === 2 ? [15.8, 32.2, 24][k] : 14 + R() * 20, i = Math.round(x / CEL); bol(x, Math.min(18, Math.max(H[i], 5) + 5 + R() * 2.5), 2.4 + R() * 1.2, .8 + R() * .3, true); }
  return { d, soort };
}

export function maakPotje({ zaad = 1, per = 2 } = {}) {
  const { d, soort } = maakLand(zaad), R = loting(zaad ^ 0x51f15e), gebeurt = [], kogels = [], wacht = [];
  const diep = (x, y) => { const u = x / CEL, v = (y - ONDER) / CEL; if (u < 0 || u > NX - 1.001 || v > NY - 1.001) return -2; const i = Math.floor(u), j = v < 0 ? 0 : Math.floor(v), a = u - i, b = v < 0 ? 0 : v - j, k = i + j * NX; return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + NX] * (1 - a) + d[k + NX + 1] * a) * b; };
  const naarBuiten = (x, y) => { const e = .2, a = diep(x - e, y) - diep(x + e, y), b = diep(x, y - e) - diep(x, y + e), l = afst(a, b); return l < 1e-6 ? [0, 1] : [a / l, b / l]; };
  // hoogste grond tussen y0 en y1 (van boven naar beneden), of null
  const vloer = (x, y0, y1) => { let y = y0, a = diep(x, y); while (y > y1) { const z = Math.max(y1, y - .1), b = diep(x, z); if (a <= 0 && b > 0) return z + (y - z) * b / (b - a); y = z; a = b; } return null; };

  /* ---------- wie staat waar: om en om, verdeeld over het hele landschap ---------- */
  const draken = [], vaten = [], plekken = [], N = per * 2;
  { const goed = (x) => { const y = vloer(x, HOOG - .3, .8); if (y === null || y < 1.2) return null; const l = vloer(x - .5, y + 1.2, y - 1), r = vloer(x + .5, y + 1.2, y - 1); return l === null || r === null || Math.abs(l - r) > 1.1 ? null : y; }, zoek = (x) => { for (let k = 0; k < 60; k++) { const q = x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .3; if (q < 3 || q > B - 3 || plekken.some((p) => Math.abs(p[0] - q) < 1.8)) continue; const y = goed(q); if (y !== null) return [q, y]; } return null; };
    const om = R() < .5 ? 0 : 1; for (let i = 0; i < N; i++) { const p = zoek(5 + (B - 10) * (i + .5) / N + (R() - .5) * 2.4) || [5 + i * 6, 12]; plekken.push(p); const team = (i + om) % 2; draken.push({ team, x: p[0], y: p[1], vx: 0, vy: 0, hp: LEVEN, kant: p[0] < B / 2 ? 1 : -1, los: p[1] === 12, uit: false, stil: 0 }); }
    draken.sort((a, b) => a.team - b.team || a.x - b.x); for (let i = 0; i < 3; i++) { const p = zoek(8 + R() * (B - 16)); if (p) { plekken.push(p); vaten.push({ x: p[0], y: p[1], vy: 0, weg: false }); } } }
  draken.forEach((q, i) => { q.nr = i; });

  const P = { d, soort, zaad, per, draken, vaten, kogels, gebeurt, zee: 0, wind: 0, beurt: 0, aan: 0, team: 0, tijd: 0, voorraad: [0, 1].map(() => Object.fromEntries(Object.entries(WAPENS).map(([k, w]) => [k, w.aantal || Infinity]))), volgend: [0, 0], diep, naarBuiten, vloer };
  const meld = (t, o = {}) => gebeurt.push({ t, ...o }), leeft = (q) => !q.uit; P.leven = (t) => draken.reduce((a, q) => a + (q.team === t && !q.uit ? q.hp : 0), 0);
  P.over = () => { const a = draken.some((q) => q.team === 0 && leeft(q)), b = draken.some((q) => q.team === 1 && leeft(q)); return a && b ? null : a ? 0 : b ? 1 : -1; };

  /* ---------- knallen ---------- */
  const lijfAf = (q, x, y) => { const v = klem(y, q.y + .45, q.y + 1.35); return afst(q.x - x, v - y); };
  P.schade = (q, x, y, w) => { const a = lijfAf(q, x, y) - .35, k = klem(1 - a / (w.r * 1.45)); return k <= 0 ? 0 : Math.round(w.s * Math.min(1, k * 1.25)); };
  function graaf(x, y, r) { const i0 = Math.max(0, Math.floor((x - r - 2) / CEL)), i1 = Math.min(NX - 1, Math.ceil((x + r + 2) / CEL)), j0 = Math.max(0, Math.floor((y - r - 2 - ONDER) / CEL)), j1 = Math.min(NY - 1, Math.ceil((y + r + 2 - ONDER) / CEL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = afst(i * CEL - x, ONDER + j * CEL - y) - r, k = i + j * NX; if (q < d[k]) d[k] = Math.max(q, -2); } }
  function pijn(q, n) { if (q.uit || n <= 0) return; q.hp = Math.max(0, q.hp - n); meld('raak', { i: q.nr, n }); }
  function knal(x, y, w, soort) {
    graaf(x, y, w.r); meld('knal', { x, y, r: w.r, soort });
    for (const q of draken) { if (q.uit) continue; const n = P.schade(q, x, y, w); if (!n) continue; const k = Math.min(1, n / w.s + .15), dx = q.x - x, dy = q.y + .9 - y + .7, l = afst(dx, dy) || 1; pijn(q, n); q.vx += dx / l * w.duw * k; q.vy += Math.max(dy / l * w.duw * k, 2.5 * k); q.los = true; q.stil = 0; }
    for (const v of vaten) if (!v.weg && afst(v.x - x, v.y + .5 - y) < w.r + .7) { v.weg = true; wacht.push({ t: .18, doe: () => knal(v.x, v.y + .5, VAT, 'vat') }); }
  }

  /* ---------- schieten. z = { w: wapen, vx, vy } of { w: 'onweer', x }. De draak die aan de beurt is schiet ---------- */
  P.mond = (q, kant = q.kant) => [q.x + kant * .55, q.y + 1.35];
  P.schiet = (z) => {
    const q = draken[P.aan], w = WAPENS[z.w]; if (!w || q.uit || !(P.voorraad[q.team][z.w] > 0)) return false; if (z.w === 'onweer' ? !Number.isFinite(z.x) : !(Number.isFinite(z.vx) && Number.isFinite(z.vy) && afst(z.vx, z.vy) < 40)) return false;
    P.voorraad[q.team][z.w]--; if (z.w !== 'onweer' && Math.abs(z.vx) > .01) q.kant = z.vx < 0 ? -1 : 1; meld('schot', { w: z.w, i: q.nr });
    if (z.w === 'vleugel') { q.vx = z.vx; q.vy = z.vy; q.los = true; q.stil = 0; q.vliegt = true; q.y += .05; }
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
      else if (g > 0 || (!kaal && (raaktDraak(k) || raaktVat(k)))) return 'knal'; }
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
  function land(q) { let y = null; for (const a of [0, -.3, .3, -.55, .55]) { y = vloer(q.x + a, q.y + 1.2, q.y - 1.2); if (y !== null) { q.x += a; break; } } if (y === null && q.stil < 9) return; if (y !== null) q.y = y; q.vx = q.vy = 0; q.los = q.vliegt = false; q.stil = 0; }
  function weg(q) { if (q.y > P.zee - .9 && q.x > -10 && q.x < B + 10) return false; q.uit = true; q.hp = 0; q.los = false; meld('zee', { i: q.nr, x: q.x, y: P.zee }); return true; }

  /* ---------- lopen en springen van wie aan de beurt is (alleen op het eigen toestel) ---------- */
  P.loop = (q, kant) => { if (q.los || q.uit || !kant) return false; q.kant = kant; const nx = q.x + kant * 3.4 * DT, op = vloer(nx, q.y + .55, q.y - .5); if (op !== null && op - q.y > .13) return false; if (op === null) { if (diep(nx + kant * .2, q.y + .5) > 0) return false; q.x = nx; q.vx = kant * 2.4; q.vy = 0; q.los = true; q.stil = 0; return true; } if (diep(nx + kant * .15, q.y + 1.3) > 0) return false; q.x = nx; q.y = op; return true; };
  P.spring = (q) => { if (q.los || q.uit) return false; q.vx = q.kant * 4.3; q.vy = 7.6; q.y += .05; q.los = true; q.stil = 0; return true; };

  /* ---------- de tijd: één vaste stap ---------- */
  P.stap = () => {
    P.tijd += DT; for (let i = wacht.length - 1; i >= 0; i--) wacht[i].t -= DT; for (let i = 0; i < wacht.length;) if (wacht[i].t <= 0) { const w = wacht.splice(i, 1)[0]; w.doe(); } else i++;
    for (let i = 0; i < kogels.length;) { const k = kogels[i], u = vlieg(k); if (!u) { i++; continue; } kogels.splice(i, 1); if (u === 'splits') { meld('splits', { x: k.x, y: k.y }); kogels.push(...splinters(k)); } else if (u === 'knal') knal(k.x, k.y, k.w === 'splinter' ? SPLINTER : WAPENS[k.w], k.w); else meld('plons', { x: k.x, y: P.zee, ver: k.y > P.zee }); }
    for (const q of draken) { if (q.uit) continue; if (!q.los && diep(q.x, q.y - .18) <= 0) { const y = vloer(q.x, q.y + .3, q.y - .5); if (y !== null) q.y = y; else { q.los = true; q.stil = 0; } } if (q.los) val(q); else weg(q); }
    for (const v of vaten) { if (v.weg) continue; if (diep(v.x, v.y - .05) > 0) { v.vy = 0; continue; } v.vy -= ZW * DT; v.y += v.vy * DT; const y = vloer(v.x, v.y - v.vy * DT + .1, v.y - .05); if (y !== null) { v.y = y; v.vy = 0; } if (v.y < P.zee - 1) v.weg = true; }
  };
  P.rustig = () => !kogels.length && !wacht.length && draken.every((q) => q.uit || !q.los) && vaten.every((v) => v.weg || !v.vy);
  // wie geen leven meer heeft, gaat met een laatste knalletje weg. Geeft true als er iets gebeurde
  P.opruim = () => { const q = draken.find((p) => !p.uit && p.hp <= 0); if (!q) return false; q.uit = true; meld('uit', { i: q.nr, x: q.x, y: q.y }); knal(q.x, q.y + .5, { r: 1.1, s: 12, duw: 6 }, 'uit'); return true; };

  /* ---------- beurten ---------- */
  P.volgende = () => {
    if (P.beurt) P.team = 1 - P.team; P.beurt++; const w = loting(zaad * 31 + P.beurt * 977); w(); P.wind = Math.round((w() * 2 - 1) * 50) / 10; if (P.beurt > per * 8) { P.zee += 1; meld('stijgt', { y: P.zee }); }
    const l = draken.filter((q) => q.team === P.team), n = P.volgend[P.team]; for (let i = 0; i < l.length; i++) { const q = l[(n + i) % l.length]; if (!q.uit) { P.aan = q.nr; P.volgend[P.team] = (n + i + 1) % l.length; break; } }
  };
  P.begin = (team) => { P.team = team; };
  // alles wat na een beurt vastligt, zodat de tweede telefoon precies gelijk loopt
  P.stand = () => ({ d: draken.map((q) => [q.x, q.y, q.hp, q.uit ? 1 : 0, q.kant]), v: vaten.map((v) => [v.x, v.y, v.weg ? 1 : 0]) });
  P.herstel = (s) => { if (!s || !Array.isArray(s.d) || s.d.length !== draken.length || !s.d.every((r) => Array.isArray(r) && r.every(Number.isFinite))) return; s.d.forEach((r, i) => { const q = draken[i]; q.x = klem(r[0], -20, B + 20); q.y = klem(r[1], -20, 60); q.hp = klem(Math.round(r[2]), 0, LEVEN); q.uit = !!r[3]; q.kant = r[4] < 0 ? -1 : 1; q.los = q.vliegt = false; q.vx = q.vy = 0; }); if (Array.isArray(s.v)) s.v.forEach((r, i) => { if (vaten[i] && Array.isArray(r)) vaten[i].weg = !!r[2]; }); };

  /* ---------- vooruit kijken, voor de stippellijn en de computer ---------- */
  P.baan = (q, z, tel = 60) => { const [mx, my] = P.mond(q, z.vx < 0 ? -1 : 1), k = { w: z.w, x: mx, y: my, vx: z.vx, vy: z.vy, t: 0, van: q.nr, grond: 0, n: 0 }, l = []; if (z.w === 'vleugel') { k.w = 'vuur'; k.x = q.x; k.y = q.y + .6; } const wind = P.wind; if (z.w === 'vleugel') P.wind = 0; for (let i = 0; i < tel; i++) { const u = vlieg(k, true); if (u) break; l.push([k.x, k.y]); } P.wind = wind; return l; };
  function inslag(z, q) { let l = [{ w: z.w, x: P.mond(q, z.vx < 0 ? -1 : 1)[0], y: P.mond(q)[1], vx: z.vx, vy: z.vy, t: 0, van: q.nr, grond: 0, n: 0 }]; const uit = []; for (let i = 0; i < 420 && l.length; i++) { const nieuw = []; for (const k of l) { const u = vlieg(k, true); if (u === 'splits') nieuw.push(...splinters(k)); else if (u === 'knal') uit.push([k.x, k.y]); else if (!u) { if (z.w !== 'ei' && draken.some((p) => !p.uit && p !== q && lijfAf(p, k.x, k.y) < .6) && !(k.w === 'boor' && !k.grond && k.t < .1)) uit.push([k.x, k.y]); else nieuw.push(k); } } l = nieuw; } return uit; }
  const waarde = (knallen, w, q) => { let s = 0; for (const p of draken) { if (p.uit) continue; let n = 0; for (const [x, y] of knallen) { n += P.schade(p, x, y, w); for (const v of vaten) if (!v.weg && afst(v.x - x, v.y + .5 - y) < w.r + .7) n += P.schade(p, v.x, v.y + .5, VAT); } n = Math.min(n, p.hp + 5); if (p.team === q.team) s -= n * (p === q ? 1.7 : 1.4); else s += n + (n >= p.hp ? 30 : 0) + (n && (p.x < 5 || p.x > B - 5) ? 8 : 0); } return s; };
  // De computer probeert veel worpen en kiest de beste. Een generator, zodat het denken over een paar beelden verdeeld kan worden
  P.denk = function* (slim, R2 = Math.random) {
    const q = draken[P.aan], voor = P.voorraad[q.team], best = { s: -1e9, z: null }, kijk = (z, w) => { const s = waarde(inslag(z, q), w, q) + R2() * 1.5; if (s > best.s) { best.s = s; best.z = z; best.h = z.h; best.k = z.k; } };
    const soorten = ['vuur', 'ei', ...(slim ? ['ster', 'boor'] : [])].filter((n) => voor[n] > 0), maak = (n, h, k) => ({ w: n, h, k, vx: Math.cos(h) * k * WAPENS[n].v, vy: Math.sin(h) * k * WAPENS[n].v }), straf = { ster: 6, boor: 6, onweer: 14 };
    for (const n of soorten) { const was = best.s, wz = best.z; best.s -= -(straf[n] || 0); for (let a = 0; a < 26; a++) { const h = -.5 + a / 25 * 4.14; for (let k = 4; k <= 12; k++) kijk(maak(n, h, k / 12), n === 'ster' ? SPLINTER : WAPENS[n]); yield; } if (best.z === wz) best.s = was; else best.s -= straf[n] || 0; }
    if (best.z) { const z0 = best.z, n = z0.w; for (let a = -4; a <= 4; a++) { for (let k = -3; k <= 3; k++) kijk(maak(n, z0.h + a * .035, klem(z0.k + k * .022, .2, 1)), n === 'ster' ? SPLINTER : WAPENS[n]); yield; } }
    if (slim && voor.onweer > 0) for (const p of draken) if (!p.uit && p.team !== q.team && (vloer(p.x, HOOG - .3, p.y - .5) ?? 99) < p.y + .3) { const s = waarde([[p.x, p.y + .9], [p.x - 1.7, p.y], [p.x + 1.7, p.y]], WAPENS.onweer, q) - straf.onweer; if (s > best.s) { best.s = s; best.z = { w: 'onweer', x: p.x + (R2() - .5) * [2, 1, .3][slim] }; } }
    const buur = draken.find((p) => !p.uit && p.team !== q.team && afst(p.x - q.x, p.y - q.y) < 2.3); if (buur) { const k = buur.x < q.x ? -1 : 1, rand = k < 0 ? q.x : B - q.x, s = 24 + (rand < 13 ? 45 : 0); if (s > best.s) { best.s = s; best.z = { w: 'staart', vx: k * 9, vy: 9 }; } }
    if (best.z && best.z.h !== undefined) { const f = [.17, .06, .012][slim], g = () => (R2() + R2() + R2()) / 1.5 - 1, z = best.z; best.z = maak(z.w, z.h + g() * f, klem(z.k * (1 + g() * f * .8), .15, 1)); }
    return best;
  };
  return P;
}

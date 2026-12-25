// Eilandgolf: de banen en de bal, zonder beeld. Vaste stapjes en alleen + - * / en sqrt, zodat twee telefoons precies dezelfde bal zien.
// Een baan bestaat uit lagen (een brug over een andere baan heen is een eigen laag). Een laag is een paar ronde vormen aan elkaar; de rand komt daar vanzelf uit.
// Vormen: [ 'c', x, z, straal ], [ 'k', x0, z0, x1, z1, straal ] = lang met ronde uiteinden, [ 'r', x, z, halve breedte, halve diepte, hoekstraal ]. Je speelt naar -z.
// Hoogte van een stuk: een getal, of [ 'z' of 'x', van, tot, hoogte bij van, hoogte bij tot ]. Nieuwe baan = een regel in BANEN; daarna /golf-zoeker draaien (zit in de tests).
export const DT = 1 / 120, R = .22, CUP = .42, MUUR = .42, G = 13, VMAX = 13, VMIN = 1.2, MAX_SLAG = 8, LANG = 120 * 12;
const W = Math.sqrt, klem = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, abs = (x) => x < 0 ? -x : x;

// sinus van een deel van een rondje (0 tot 1), met een vaste som: overal precies gelijk
export function sn(f) { f -= Math.floor(f); let k = 1; if (f > .5) { f -= .5; k = -1; } if (f > .25) f = .5 - f; const x = f * 6.283185307179586, q = x * x; return k * x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110))))); }
export const cs = (f) => sn(f + .25);

/* ---------- vormen: afstand tot de rand, binnen is min ---------- */
export function ver(v, x, z) {
  if (v[0] === 'c') { const a = x - v[1], b = z - v[2]; return W(a * a + b * b) - v[3]; }
  if (v[0] === 'k') { const a = v[3] - v[1], b = v[4] - v[2], u = klem(((x - v[1]) * a + (z - v[2]) * b) / (a * a + b * b)), p = x - v[1] - a * u, q = z - v[2] - b * u; return W(p * p + q * q) - v[5]; }
  const a = abs(x - v[1]) - v[3] + v[5], b = abs(z - v[2]) - v[4] + v[5], m = a > b ? a : b, p = a > 0 ? a : 0, q = b > 0 ? b : 0; return W(p * p + q * q) + (m < 0 ? m : 0) - v[5];
}
const zacht = (k) => { k = klem(k); return k * k * (3 - 2 * k); };
// afstand en hoogte van een laag. Het stuk waar je het diepst in zit bepaalt de hoogte
const uit = [0, 0];
export function laagOp(l, x, z) {
  let d = 1e9, s = null; for (const q of l.st) { const a = ver(q.v, x, z); if (a < d) { d = a; s = q; } }
  let h = typeof s.h === 'number' ? s.h : s.h[3] + (s.h[4] - s.h[3]) * zacht(((s.h[0] === 'x' ? x : z) - s.h[1]) / (s.h[2] - s.h[1]));
  if (l.bult) for (const [bx, bz, br, bh] of l.bult) { const a = x - bx, b = z - bz, q = 1 - (a * a + b * b) / (br * br); if (q > 0) h += bh * q * q; }
  if (l.rug) for (const [bz, br, bh] of l.rug) { const b = z - bz, q = 1 - b * b / (br * br); if (q > 0) h += bh * q * q; }
  uit[0] = d; uit[1] = h; return uit;
}
export const open = (l, x, z) => !!l.open && l.open.some((v) => ver(v, x, z) < 0);

/* ---------- dingen die bewegen: elk een paar worsten [x, y, z, x, y, z, dikte] op tel k ---------- */
export function worsten(m, k, T) {
  const f = k / T * (m.keer || 1) + (m.fase || 0);
  if (m.soort === 'molen') { const l = []; for (let i = 0; i < 4; i++) { const a = f + i / 4, c = cs(a), s = sn(a); l.push([m.x + c * .5, m.y + s * .5, m.z, m.x + c * m.lang, m.y + s * m.lang, m.z, .16]); } return l; }
  if (m.soort === 'balk') { const c = cs(f), s = sn(f); return [[m.x - c * m.lang, m.y + .3, m.z - s * m.lang, m.x + c * m.lang, m.y + .3, m.z + s * m.lang, .2]]; }
  if (m.soort === 'slinger') { const a = m.uit * sn(f), x = m.x + a, y = m.y + m.r + .05 + a * a / (2 * m.touw); return [[x, y, m.z - .01, x, y, m.z + .01, m.r]]; }
  if (m.soort === 'slak') { const q = sn(f), op = m.op * zacht(q * 1.6 + .2); return [[m.x - m.lang, m.y + m.r + op, m.z, m.x + m.lang, m.y + m.r + op, m.z, m.r]]; }
  if (m.soort === 'jong') { const a = m.uit * sn(f), x = m.x + a; return [[x - .38, m.y + .4, m.z, x + .38, m.y + .4, m.z, .42]]; }
  return [];
}
// waar een bal niet stil mag blijven liggen, want daar komt nog iets langs
function veegt(m, x, z) { const a = abs(x - m.x), b = abs(z - m.z); if (m.soort === 'balk') return a * a + b * b < (m.lang + .5) * (m.lang + .5); if (m.soort === 'molen') return b < .38 && a < 1.3; if (m.soort === 'slinger') return b < m.r + R && a < m.uit + m.r; if (m.soort === 'slak') return b < m.r + R && a < m.lang + m.r; if (m.soort === 'jong') return b < .64 && a < m.uit + 1.02; return false; }

/* ---------- de bal ---------- */
export function maakBal(baan) {
  const b = { x: baan.tee[0], y: 0, z: baan.tee[1], vx: 0, vy: 0, vz: 0, k: 0, n: 0, st: 'stil', raakt: true, wacht: 0, in: null, laag: 0, ev: [], stil: 0, vin: 0, ux: 0, cool: 0 };
  const T = baan.T, lagen = baan.lagen; laagOp(lagen[0], b.x, b.z); b.y = uit[1]; let goed = [b.x, b.y, b.z], wk = -1e9, wn = [], wv = [];
  const meld = (w, x = 0) => { if (b.ev.length < 40) b.ev.push([w, x]); };
  function beweeg() { const k = b.k; if (wk === k) return; wv = wk === k - 1 ? wn : (baan.beweegt || []).map((m) => worsten(m, k - 1, T)); wn = (baan.beweegt || []).map((m) => worsten(m, k, T)); wk = k; }
  // stuiten tegen iets met richting nx, nz (naar de bal toe) en eigen snelheid
  function stuit(nx, nz, e, ux, uz, wat) { const vn = (b.vx - ux) * nx + (b.vz - uz) * nz; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vz -= (1 + e) * vn * nz; if (vn < -.7) meld(wat, -vn); } }
  const richting = (f, x, z) => { const e = .01, a = f(x + e, z) - f(x - e, z), c = f(x, z + e) - f(x, z - e), l = W(a * a + c * c); return l > 1e-6 ? [a / l, c / l] : [0, 1]; };
  function wanden() {
    for (const l of lagen) { laagOp(l, b.x, b.z); const d = uit[0], h = uit[1]; if (d <= -R || d > .4 || b.y < h - .15 || b.y > h + MUUR || open(l, b.x, b.z)) continue; const [nx, nz] = richting((x, z) => laagOp(l, x, z)[0], b.x, b.z); const m = d + R > .14 ? .14 : d + R; b.x -= nx * m; b.z -= nz * m; stuit(-nx, -nz, .74, 0, 0, 'muur'); }
    if (baan.blok) for (const q of baan.blok) { const y0 = q.y || 0; if (b.y > y0 + q.hoog || b.y < y0 - .6) continue; const d = ver(q.v, b.x, b.z); if (d >= R) continue; const [nx, nz] = richting((x, z) => ver(q.v, x, z), b.x, b.z); b.x += nx * (R - d); b.z += nz * (R - d); stuit(nx, nz, .74, 0, 0, 'muur'); }
    if (baan.trom) for (let i = 0; i < baan.trom.length; i++) { const [x, z, r, y = 0] = baan.trom[i], a = b.x - x, c = b.z - z, l = W(a * a + c * c); if (l >= r + R || b.y > y + .8 || b.y < y - .5) continue; const nx = l > 1e-6 ? a / l : 0, nz = l > 1e-6 ? c / l : 1; b.x = x + nx * (r + R); b.z = z + nz * (r + R); const vn = b.vx * nx + b.vz * nz; if (vn < 0) { const uitv = -vn * .8 + 1.6; b.vx += (uitv - vn) * nx; b.vz += (uitv - vn) * nz; meld('trom', i); } }
  }
  function stap() {
    b.k++; b.n++; if (b.cool > 0) b.cool--;
    if (b.st === 'kanon' || b.st === 'tunnel') {
      if (--b.wacht > 0) return; const q = b.in;
      if (b.st === 'kanon') { const n = q.naar.length, r = q.naar[Math.floor((b.k % T) / T * n)], f = .86 + .022 * b.vin; b.x = q.x; b.z = q.z; b.y = (q.y || 0) + 1; b.vx = r[0] * f + b.ux * .13; b.vy = r[1]; b.vz = r[2] * f; meld('boem', 1); }
      else { const v = 1.6 + .62 * b.vin; b.x = q.naar[0]; b.z = q.naar[1]; b.y = q.y1 || 0; b.vx = q.dir[0] * v; b.vz = q.dir[1] * v; b.vy = 0; meld('floep', 1); }
      b.st = 'rol'; b.cool = 40; b.raakt = false; b.in = null; return;
    }
    // op de grond: wrijving, stroming, schijf, en de put trekt een beetje
    if (b.raakt) {
      let a = 1.5, drag = .34, ux = 0, uz = 0, px = 0, pz = 0;
      if (baan.vak) for (const q of baan.vak) if (abs(b.y - (q.y || 0)) < .7 || q.y === null) if (ver(q.v, b.x, b.z) < 0) { if (q.soort === 'zand') { a = 5; drag = 1.4; } else if (q.soort === 'ijs') { a = .35; drag = .08; } else if (q.soort === 'stroom') { px = q.d[0]; pz = q.d[1]; } }
      if (baan.schijf) for (const q of baan.schijf) { const x = b.x - q.x, z = b.z - q.z, l = W(x * x + z * z); if (l < q.r) { const w = q.keer * 6.283185307179586 / (T * DT); ux = -z * w; uz = x * w; a = 1.8; drag = .5; const s = l > .05 ? 1.6 / l : 0; px = l > .05 ? x * s : 1.6; pz = l > .05 ? z * s : 0; } }
      { const x = baan.cup[0] - b.x, z = baan.cup[1] - b.z, l = W(x * x + z * z), v = b.vx * b.vx + b.vz * b.vz; if (l < 1 && l > .01 && v < 9 && abs(b.y - baan.cupY) < .3) { px += x / l * 1.35; pz += z / l * 1.35; } }
      b.vx += px * DT; b.vz += pz * DT; const x = b.vx - ux, z = b.vz - uz, v = W(x * x + z * z); if (v > 1e-9) { const f = klem(1 - (a + drag * v) * DT / v); b.vx = ux + x * f; b.vz = uz + z * f; }
    }
    { const v = W(b.vx * b.vx + b.vz * b.vz); if (v > 15) { b.vx *= 15 / v; b.vz *= 15 / v; } }
    b.x += b.vx * DT; b.z += b.vz * DT; b.vy -= G * DT; b.y += b.vy * DT;
    // de bovenste laag die onder de bal ligt draagt hem
    let h = -1e9, L = null; for (let i = 0; i < lagen.length; i++) { laagOp(lagen[i], b.x, b.z); if (uit[0] <= 0 && uit[1] <= b.y + .2 && uit[1] > h) { h = uit[1]; L = lagen[i]; b.laag = i; } }
    const was = b.raakt; b.raakt = false;
    if (L && (b.y <= h || (was && b.y - h < .035 && b.vy < 1))) {
      const e = .02, a = (laagOp(L, b.x + e, b.z)[1] - laagOp(L, b.x - e, b.z)[1]) / (2 * e), c = (laagOp(L, b.x, b.z + e)[1] - laagOp(L, b.x, b.z - e)[1]) / (2 * e), l = 1 / W(a * a + c * c + 1), nx = -a * l, nz = -c * l, vn = b.vx * nx + b.vy * l + b.vz * nz;
      if (vn < 0) { const hard = !was && vn < -1.8, f = hard ? 1.42 : 1; b.vx -= f * vn * nx; b.vy -= f * vn * l; b.vz -= f * vn * nz; if (hard) meld('land', -vn); } b.y = h; b.raakt = true;
    }
    wanden(); beweeg();
    for (let i = 0; i < wn.length; i++) for (let j = 0; j < wn[i].length; j++) {
      const q = wn[i][j], o = wv[i][j], ax = q[3] - q[0], ay = q[4] - q[1], az = q[5] - q[2], py = b.y + R, u = klem(((b.x - q[0]) * ax + (py - q[1]) * ay + (b.z - q[2]) * az) / (ax * ax + ay * ay + az * az)), X = q[0] + ax * u, Y = q[1] + ay * u, Z = q[2] + az * u, dx = b.x - X, dy = py - Y, dz = b.z - Z, d = W(dx * dx + dy * dy + dz * dz), D = R + q[6]; if (d >= D) continue;
      let nx = dx, nz = dz, l = W(nx * nx + nz * nz); if (l < .06) { nx = 0; nz = b.vz > 0 ? -1 : 1; l = 1; } nx /= l; nz /= l; const m = klem(W(D * D - dy * dy > 0 ? D * D - dy * dy : 0) - W(dx * dx + dz * dz), 0, .12); b.x += nx * m; b.z += nz * m;
      const vx = (X - (o[0] + (o[3] - o[0]) * u)) / DT, vz = (Z - (o[2] + (o[5] - o[2]) * u)) / DT; stuit(nx, nz, .6, klem(vx, -5, 5), klem(vz, -5, 5), baan.beweegt[i].soort); wanden();
    }
    if (b.raakt && !b.cool) {
      if (baan.kussen) for (let i = 0; i < baan.kussen.length; i++) { const q = baan.kussen[i], x = b.x - q.x, z = b.z - q.z; if (x * x + z * z < q.r * q.r && abs(b.y - (q.y || 0)) < .4) { b.vy = q.op; const v = b.vx * q.d[0] + b.vz * q.d[1]; if (v < q.min) { b.vx += (q.min - v) * q.d[0]; b.vz += (q.min - v) * q.d[1]; } b.raakt = false; b.cool = 12; meld('boing', i); } }
      for (const s of ['kanon', 'tunnel']) if (baan[s]) for (const q of baan[s]) { const x = b.x - q.x, z = b.z - q.z; if (x * x + z * z < q.r * q.r && abs(b.y - (q.y || 0)) < .5) { b.vin = W(b.vx * b.vx + b.vz * b.vz); b.ux = b.vx; b.st = s; b.in = q; b.wacht = s === 'kanon' ? 100 : 55; b.vx = b.vy = b.vz = 0; b.x = q.x; b.z = q.z; meld('hap', 1); return; } }
    }
    if (b.raakt && abs(b.y - baan.cupY) < .3) { const x = b.x - baan.cup[0], z = b.z - baan.cup[1], d = x * x + z * z, v = b.vx * b.vx + b.vz * b.vz; if (d < CUP * CUP) { if (v < 20 || (d < .075 && v < 64)) { b.st = 'in'; b.vx = b.vy = b.vz = 0; meld('in', W(v)); return; } if (!b.cool) { b.vy = 1.5; b.raakt = false; b.cool = 20; meld('rand', W(v)); } } }
    if (b.y < (baan.water ?? -7)) { b.st = 'weg'; meld(baan.water === undefined ? 'weg' : 'plons', 1); return; }
    // stil: even wachten tot hij echt ligt, en niet waar nog iets langskomt
    if (b.raakt && b.vx * b.vx + b.vz * b.vz < .0036) { b.stil++; if (b.stil > T || (b.stil > 12 && !(baan.beweegt || []).some((m) => abs(b.y - (m.vloer || 0)) < 1 && veegt(m, b.x, b.z)))) b.st = 'stil'; } else b.stil = 0;
    if (b.n > LANG) { b.st = 'stil'; b.lang = true; }
    if (b.st === 'stil') { b.vx = b.vy = b.vz = 0; meld('stil'); }
  }
  return {
    b, stap, ligt: () => goed,
    // slaan op tel k. Alles is afgerond, dus de ander rekent met dezelfde getallen
    sla(k, vx, vz) { goed = [b.x, b.y, b.z]; b.k = k; wk = -1e9; b.vx = vx; b.vz = vz; b.vy = 0; b.st = 'rol'; b.n = b.stil = b.cool = 0; b.raakt = true; b.lang = false; b.ev.length = 0; },
    terug() { [b.x, b.y, b.z] = goed; b.vx = b.vy = b.vz = 0; b.st = 'stil'; b.raakt = true; },
    zet(x, y, z) { b.x = x; b.y = y; b.z = z; b.vx = b.vy = b.vz = 0; b.st = 'stil'; b.raakt = true; goed = [x, y, z]; }
  };
}
// afronden voor het bericht: snelheid op 1/256
export const rond = (v) => Math.round(v * 256) / 256;
export function kracht(x, z) { const l = W(x * x + z * z); return l > 1e-6 ? [x / l, z / l, l] : [0, -1, 0]; }

/* ---------- de achttien banen ---------- */
const k = (x0, z0, x1, z1, r, h = 0) => ({ v: ['k', x0, z0, x1, z1, r], h }), c = (x, z, r, h = 0) => ({ v: ['c', x, z, r], h }), r = (x, z, b, d, q, h = 0) => ({ v: ['r', x, z, b, d, q], h });
const molen = (x, z, keer = 1, y = 0) => ({ soort: 'molen', x, y: y + 2.75, z, lang: 2.5, keer, vloer: y });
// de poort van een molen: twee muurtjes met een opening ertussen
const poort = (x, z, half = .8, breed = 1.9, y = 0) => [-1, 1].map((q) => ({ v: ['r', x + q * (half + breed / 2), z, breed / 2, .75, .16], hoog: 3, y, soort: 'molen' }));
export const BANEN = [[
  { naam: 'Eerste tik', wat: 'Trek de bal naar achteren en laat los', par: 2, tee: [0, 0], cup: [.5, -11], lagen: [{ st: [k(0, 0, 0, -9, 1.7), c(0, -11, 2.5)] }] },
  { naam: 'Om de hoek', wat: 'De rand helpt je de bocht om', par: 2, tee: [0, 0], cup: [7.6, -10], lagen: [{ st: [k(0, 0, 0, -9.6, 1.7), k(0, -9.6, 7, -9.6, 1.9), c(7.4, -9.8, 2.3)] }], blok: [{ v: ['k', -1.7, -9.2, .9, -11.8, .22], hoog: .6, soort: 'band' }] },
  { naam: 'De eerste molen', wat: 'Wacht tot de wieken voorbij zijn', par: 2, T: 480, tee: [0, 0], cup: [0, -13.6], lagen: [{ st: [k(0, 0, 0, -12, 1.8), c(0, -13, 2.6)] }], blok: poort(0, -7.6), beweegt: [molen(0, -6.55)] },
  { naam: 'Kamelenrug', wat: 'Genoeg vaart, dan kom je eroverheen', par: 2, tee: [0, 0], cup: [0, -15.4], lagen: [{ st: [k(0, 0, 0, -14, 1.8), c(0, -15, 2.7)], rug: [[-5, 2.1, .75], [-9.8, 2.4, 1.15]] }] },
  { naam: 'Smalle brug', wat: 'Geen randen. Recht erover!', par: 2, tee: [0, 0], cup: [.9, -16], lagen: [{ st: [k(0, 0, 0, -3, 2), { ...r(0, -7.9, .85, 4.6, .3), brug: true }, c(0, -15, 3)], open: [['r', 0, -8.1, 1.7, 3.25, .1]] }] },
  { naam: 'Draaischijf', wat: 'De schijf neemt je bal mee', par: 3, T: 480, tee: [0, 0], cup: [6.6, -7.2], lagen: [{ st: [k(0, 0, 0, -7, 1.6), c(0, -7.2, 3.4), k(0, -7.2, 6, -7.2, 1.7), c(6.4, -7.2, 2.1)] }], schijf: [{ x: 0, z: -7.2, r: 2.5, keer: 1 }] },
  { naam: 'Springkussen', wat: 'Boing! Zo spring je over het gat', par: 2, tee: [0, 0], cup: [-1, -18.2], lagen: [{ st: [k(0, 0, 0, -6.4, 1.8)], open: [['r', 0, -8, 1.9, 1.15, .1]] }, { st: [c(0, -16.6, 3.5, .5)], open: [['r', 0, -12.6, 2.4, 1.4, .1]] }], kussen: [{ x: 0, z: -6.6, r: 1.05, op: 7.6, min: 7.6, d: [0, -1] }] },
  { naam: 'Slaapslak', wat: 'Ademt hij in? Dan past je bal eronder', par: 2, T: 540, tee: [0, 0], cup: [0, -14], lagen: [{ st: [k(0, 0, 0, -13, 2), c(0, -13.6, 2.8)] }], beweegt: [{ soort: 'slak', x: 0, y: 0, z: -7.4, lang: 1.7, r: .85, op: .95, keer: 1 }] },
  { naam: 'Het grote kanon', wat: 'Rol in het kanon. Hoe harder, hoe verder', par: 2, tee: [0, 0], cup: [5.25, -23.7], lagen: [{ st: [k(0, 0, 0, -5, 1.9), c(0, -7.4, 2.4)] }, { st: [c(4, -21.4, 4.6, 1.2)], bult: [[5.6, -20.4, 2, .5]] }], kanon: [{ x: 0, z: -7.6, r: .95, naar: [[2.35, 9.6, -7.6]] }] }
], [
  { naam: 'Waterval', wat: 'Laat je meevoeren met de stroom', par: 2, tee: [0, 0], cup: [2.2, -17.8], hoog: 3, lagen: [{ st: [k(0, 0, 0, -3, 1.8, 3), r(0, -5.6, 1.8, 3.4, .3, ['z', -3.6, -7, 3, 1.6]), r(1, -9.6, 2.8, 1.9, 1.2, 1.6), r(2, -12.6, 1.8, 2.8, .3, ['z', -11, -14, 1.6, 0]), c(1.6, -17, 3.4)] }], vak: [{ v: ['r', 0, -5.3, 1.15, 2.2, .5], soort: 'stroom', d: [0, -3], y: null }, { v: ['r', 1.2, -9.5, 2.1, .95, .6], soort: 'stroom', d: [2.4, -.4], y: null }, { v: ['r', 2, -12.6, 1.1, 2, .5], soort: 'stroom', d: [0, -3], y: null }] },
  { naam: 'Drie bekken', wat: 'Eén bek brengt je vlak bij de put', par: 2, tee: [0, 0], cup: [2.6, -16.6], lagen: [{ st: [k(0, 0, 0, -3, 1.9), r(0, -5.8, 3.5, 2.2, 1.3)] }, { st: [r(0, -15, 4.4, 3.5, 1.6)], bult: [[-1.4, -15.4, 1.5, .5]] }], blok: [{ v: ['r', -1.17, -6.9, .16, .75, .15], hoog: .8 }, { v: ['r', 1.17, -6.9, .16, .75, .15], hoog: .8 }], tunnel: [{ x: -2.3, z: -7.3, r: .6, naar: [2.6, -12.4], dir: [0, -1] }, { x: 0, z: -7.3, r: .6, naar: [-3.4, -13.2], dir: [0, -1] }, { x: 2.3, z: -7.3, r: .6, naar: [-.3, -12.4], dir: [.6, -.8] }] },
  { naam: 'Dubbele molen', wat: 'Twee molens, elk een andere kant op', par: 3, T: 480, tee: [0, 0], cup: [0, -18.4], lagen: [{ st: [k(0, 0, 0, -17, 1.8), c(0, -18, 2.6)] }], blok: [...poort(0, -6.6), ...poort(0, -13.2)], beweegt: [molen(0, -5.55), { ...molen(0, -12.15, -1), fase: .1 }] },
  { naam: 'Trommelbos', wat: 'Elke trom kaatst je harder terug', par: 3, tee: [0, 0], cup: [.5, -14.4], lagen: [{ st: [k(0, 0, 0, -3, 1.7), r(0, -8.6, 3.9, 4.9, 1.8), c(0, -14, 2.4)] }], trom: [[0, -5.8, .6], [-2.1, -7.7, .5], [2.1, -7.7, .5], [0, -9.6, .55], [-2.2, -11.2, .45], [2.2, -11.2, .45]] },
  { naam: 'Schijvendans', wat: 'Drie schijven, om en om', par: 3, T: 720, tee: [0, 0], cup: [.8, -17.1], lagen: [{ st: [k(0, 0, 0, -4, 1.7), c(0, -5.4, 2.7), c(.9, -9.6, 2.7), c(0, -13.8, 2.7), c(0, -17.4, 2.7)] }], schijf: [{ x: -1, z: -5.4, r: 1.35, keer: 1 }, { x: 1.5, z: -9.6, r: 1.35, keer: -1 }, { x: -1, z: -13.8, r: 1.35, keer: 1 }] },
  { naam: 'Slingerbrug', wat: 'Glip langs de zwaaiende lampions', par: 3, T: 360, tee: [0, 0], cup: [-.8, -18.4], lagen: [{ st: [k(0, 0, 0, -3, 2), { ...r(0, -9, 1.2, 6, .3), brug: true }, c(0, -17.4, 3)], open: [['r', 0, -9.2, 2.1, 4.5, .1]] }], beweegt: [{ soort: 'slinger', x: 0, y: 0, z: -7, r: .55, uit: 1.9, touw: 3.4, keer: 1 }, { soort: 'slinger', x: 0, y: 0, z: -11.6, r: .55, uit: 1.9, touw: 3.4, keer: 1, fase: .3 }] },
  { naam: 'Slakkenfamilie', wat: 'De kleintjes kunnen niet slapen', par: 3, T: 600, tee: [0, 0], cup: [0, -18.6], lagen: [{ st: [k(0, 0, 0, -17, 2.2), c(0, -18, 2.8)] }], beweegt: [{ soort: 'jong', x: 0, y: 0, z: -5, uit: 1.35, keer: 1 }, { soort: 'slak', x: 0, y: 0, z: -9.6, lang: 1.9, r: .85, op: .95, keer: 1, fase: .15 }, { soort: 'jong', x: 0, y: 0, z: -13.8, uit: 1.35, keer: 2, fase: .5 }] },
  { naam: 'Draaikanon', wat: 'Wacht tot het kanon goed staat', par: 3, T: 540, tee: [0, 0], cup: [0, -23.6], lagen: [{ st: [k(0, 0, 0, -5, 1.9), c(0, -7.2, 2.4)] }, { st: [c(0, -22, 3.3, 1), c(-8.4, -16, 2.4, 1), k(-8.4, -16, -1.6, -21, 1.15, 1), c(8.4, -16, 2.4, 1), k(8.4, -16, 1.6, -21, 1.15, 1)] }], kanon: [{ x: 0, z: -7.4, r: .95, naar: [[-7, 9, -6.9], [0, 9.4, -9.2], [7, 9, -6.9]] }] },
  { naam: 'Drakenberg', wat: 'Omhoog, door de molen en springen maar', par: 3, T: 480, tee: [0, 0], cup: [0, -28.4], lagen: [{ st: [k(0, 0, 0, -2.6, 1.9), r(0, -5.4, 1.9, 3.8, .3, ['z', -3, -7.4, 0, 1.3]), k(0, -9, 0, -14, 1.9, 1.3)], open: [['r', 0, -15.7, 2, 1.2, .1]] }, { st: [c(0, -25.8, 4.2, 2)], bult: [[-2, -25, 1.8, .55]], open: [['r', 0, -21, 2.6, 1.6, .1]] }], blok: poort(0, -10.8, 1, 1.9, 1.3), beweegt: [molen(0, -9.75, 1, 1.3)], kussen: [{ x: 0, z: -14.5, y: 1.3, r: 1.1, op: 8.4, min: 7.8, d: [0, -1] }] }
]];
for (const ronde of BANEN) for (const q of ronde) { q.T = q.T || 480; let y = 0; for (const l of q.lagen) { const [d, h] = laagOp(l, ...q.cup); if (d < 0) y = h; } q.cupY = y; }

// punten: hoe een score heet
export const uitslag = (n, par) => n === 1 ? 'Hole-in-één!' : n - par <= -2 ? 'Fantastisch!' : n - par === -1 ? 'Eén onder par!' : n === par ? 'Netjes, par!' : n - par === 1 ? 'Eén erboven' : 'Volgende keer beter';
// alles klaar voor een potje: om de beurt, per baan iedereen tot hij erin ligt. Wie het verst van de put ligt hoeft niet eerst: de beurten gaan gewoon om en om
export function maakPotje(rij, spelers) {
  const P = { rij, spelers, nr: 0, beurt: 0, slagen: Array.from({ length: spelers }, () => rij.map(() => 0)), klaar: Array.from({ length: spelers }, () => false), over: false, n: 0 };
  P.som = (s) => P.slagen[s].reduce((a, b) => a + b, 0); P.par = () => rij.reduce((a, q) => a + q.par, 0);
  // na een slag: ligt hij erin? Geeft 'baan' als iedereen klaar is met deze baan
  P.geslagen = (erin) => { const s = P.beurt; P.n++; const m = ++P.slagen[s][P.nr]; if (erin || m >= MAX_SLAG) P.klaar[s] = true; if (P.klaar.every(Boolean)) return 'baan'; do P.beurt = (P.beurt + 1) % spelers; while (P.klaar[P.beurt]); return 'verder'; };
  P.volgende = () => { P.nr++; if (P.nr >= rij.length) { P.over = true; return; } P.klaar.fill(false); P.beurt = P.nr % spelers; };
  return P;
}

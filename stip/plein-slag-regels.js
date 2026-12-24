// Vliegles, de regels zonder beeld: de baan, de klap en de vlucht. Alles in vaste stapjes en met een zaad,
// zodat twee telefoons met dezelfde klap en dezelfde vleugelslagen precies dezelfde vlucht zien.
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const STAP = 1 / 120, SLAGEN = 3, SLAAN_Y = 1.1, MIS = .8, SPRONGEN = 6, VLEUGEL = 3, BREED = 1.15, G_VEER = 9.5, TROM_Y = .62;

// eigen dobbelsteen: zelfde zaad, zelfde rij
export function dobbel(zaad) { let a = zaad >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// de baan: dingen op de grond (trom, hoop, ijs) en in de lucht (ring, vis, sleutel), op volgorde van afstand
export function maakLes(zaad, lang = 1500) {
  const r = dobbel(zaad), l = []; let s = 24, vorig = '', droog = 0;
  while (s < lang) {
    const ver = klem(s / 500), k = r(); let soort = k < .30 ? 'trom' : k < .30 + .16 + .16 * ver ? 'hoop' : 'ijs'; if (soort === vorig && soort !== 'ijs') soort = 'ijs'; if (++droog > 3) soort = 'trom'; if (soort === 'trom') droog = 0; vorig = soort;
    const len = soort === 'ijs' ? 8 + r() * 9 : 0; l.push({ soort, s, len, y: 0 }); if (soort === 'ijs') s += len;
    const q = r(), sm = s + 4 + r() * 6;
    if (q < .34) l.push({ soort: 'ring', s: sm, y: 3.2 + r() * (4 + 5 * ver), len: 0 });
    else if (q < .56) l.push({ soort: 'vis', s: sm, y: 2.4 + r() * 5, len: 0 });
    else if (q < .86) { const y = 2.2 + r() * 5; for (let i = 0; i < 4; i++) l.push({ soort: 'sleutel', s: sm + i * 1.9, y: y + Math.sin((i + .5) / 4 * 3.14159) * .8, len: 0 }); }
    s += 13 + r() * 9;
  }
  l.sort((a, b) => a.s - b.s).forEach((q, i) => { q.nr = i; }); return l;
}

// de pinguïn op de trom: elke sprong hoger. Tijd sinds het begin van de sprong -> hoogte
export const sprongTop = (n) => 1.75 + n * .52, sprongDuur = (n) => 2 * Math.sqrt(2 * (sprongTop(n) - TROM_Y) / G_VEER);
export const sprongY = (n, t) => TROM_Y + Math.sqrt(2 * (sprongTop(n) - TROM_Y) * G_VEER) * t - G_VEER / 2 * t * t;

// de klap: d = hoeveel hij boven (+) of onder (-) de ring zit, n = de hoeveelste sprong. Te hoog = steil omhoog, te laag = vlak
export function klap(d, n) {
  const a = Math.abs(d); if (a > MIS) return null; const goed = 1 - Math.pow(a / MIS, 1.5) * .62, hoek = klem(.66 + d * .85, .12, 1.32), v = (17.5 + n * 2.1) * goed;
  return { hoek, v, soort: a < .15 ? 'perfect' : a < .36 ? 'goed' : d > 0 ? 'hoog' : 'laag', n };
}

export function maakVlucht(les, { hoek, v }) {
  const p = { s: 0, y: SLAAN_Y, vx: Math.cos(hoek) * v, vy: Math.sin(hoek) * v, vleugel: VLEUGEL, sleutels: 0, stap: 0, klaar: false, plat: false, vast: false, top: 0, in: 0, gehad: new Set(), stil: 0 }, G = 12.5;
  // meld(wat, ding): voor beeld en geluid
  p.zet = (flap, meld = () => {}) => {
    if (p.klaar) return; p.stap++; const dt = STAP;
    if (flap && p.vleugel > 0 && !p.plat) { p.vleugel--; p.vy = Math.max(p.vy * .35, 0) + 7.2; p.vx += 1.3; meld('flap'); }
    if (!p.plat) { p.vy -= G * dt; p.vx -= p.vx * .035 * dt; } const s0 = p.s; p.s += p.vx * dt; p.y += p.vy * dt; if (p.y > p.top) p.top = p.y;
    while (p.in < les.length && les[p.in].s + les[p.in].len < p.s - 3) p.in++;
    let ijs = false;
    for (let i = p.in; i < les.length && les[i].s < p.s + 3; i++) {
      const q = les[i]; if (q.soort === 'ijs') { if (p.s > q.s && p.s < q.s + q.len) ijs = true; continue; } if (p.gehad.has(i)) continue;
      const ds = Math.abs(q.s - p.s), dy = Math.abs(q.y - p.y - .4);
      if (q.soort === 'ring') { if (s0 <= q.s && p.s > q.s && dy < 1.7) { p.gehad.add(i); p.vx = Math.min(p.vx + 7, 46); p.vy = Math.max(p.vy, 0) + 3.2; meld('ring', q); } }
      else if (q.soort === 'vis' || q.soort === 'sleutel') { if (ds < 1.25 && dy < 1.35) { p.gehad.add(i); if (q.soort === 'vis') p.vleugel = Math.min(5, p.vleugel + 1); else p.sleutels++; meld(q.soort, q); } }
      else if (q.soort === 'trom') { if (ds < 1.45 && p.y < .9 && (p.vy < 0 || p.plat)) { p.gehad.add(i); p.y = .9; p.plat = false; p.vy = klem(Math.abs(p.vy) * .9, 0, 12) * .5 + 7.6; p.vx = Math.min(p.vx * 1.02 + 2.6, 46); meld('trom', q); } }
      else if (q.soort === 'hoop' && ds < 1.25 && p.y < 1.15) { p.gehad.add(i); if (p.vx > 19) { p.vx *= .5; p.vy = Math.max(p.vy, 0) + 3; p.plat = false; p.y = Math.max(p.y, .4); meld('door', q); } else { p.s = q.s; p.y = .55; p.vx = p.vy = 0; p.vast = p.klaar = true; meld('vast', q); return; } }
    }
    if (p.plat) { p.vx -= (ijs ? 1.1 : 7.5) * dt; p.y = 0; if (p.vx < .25) { p.vx = 0; p.klaar = true; meld('stil'); } }
    else if (p.y <= 0) { p.y = 0; const hard = -p.vy; p.vx *= ijs ? .93 : .74; if (hard > 3.4 && p.vx > 2) { p.vy = hard * (ijs ? .5 : .42); meld('stuit', hard); } else { p.vy = 0; p.plat = true; meld('plat', hard); } }
  };
  return p;
}

// Vliegles, de regels zonder beeld: de baan, de klap en de vlucht. Alles in vaste stapjes en met een zaad,
// zodat twee telefoons met dezelfde klap en dezelfde vleugelslagen precies dezelfde vlucht zien.
// Math.sin, cos en pow mogen per toestel verschillen in de laatste cijfers, dus die komen hier niet voor.
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// sinus voor 0 tot pi, alleen met keer en plus
const sin = (x) => { if (x > 1.5707963267948966) x = 3.141592653589793 - x; const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110))))); }, cos = (x) => sin(1.5707963267948966 - x);
export const STAP = 1 / 120, SLAGEN = 3, SLAAN_Y = 1.1, MIS = .8, SPRONGEN = 6, VLEUGEL = 3, BREED = 1.15, G_VEER = 9.5, TROM_Y = .62, RAKET = 110, LAADT = 84;   // zo veel stapjes duurt een vuurpijl, en zo lang zit hij in het kanon

// eigen dobbelsteen: zelfde zaad, zelfde rij
export function dobbel(zaad) { let a = zaad >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// de baan: dingen op de grond (trom, hoop, ijs, wind, kanon) en in de lucht (ring, vis, sleutel, ballon, raket), op volgorde van afstand.
// Hoe verder, hoe meer er bijkomt. NIEUW = vanaf hoeveel meter je iets voor het eerst tegenkomt; daar staat het precies op je pad
export const NIEUW = { hoop: 45, wind: 70, ballon: 130, raket: 210, kanon: 300 };
export function maakLes(zaad, lang = 1500) {
  const r = dobbel(zaad), l = [], eerst = {}; let s = 24, vorig = '', droog = 0;
  while (s < lang) {
    const ver = klem(s / 500), k = r(); let soort = k < .30 ? 'trom' : k < .30 + .16 + .16 * ver ? 'hoop' : 'ijs'; if (soort === vorig && soort !== 'ijs') soort = 'ijs'; if (soort === 'hoop' && s < NIEUW.hoop) soort = 'trom'; for (const n of ['wind', 'kanon']) if (s > NIEUW[n] && (!eerst[n] || (r() < (n === 'wind' ? .12 : .05) && vorig !== n))) { eerst[n] = 1; soort = n; break; } if (soort !== 'wind' && soort !== 'kanon' && ++droog > 3) soort = 'trom'; if (soort === 'trom') droog = 0; vorig = soort;
    const len = soort === 'ijs' ? 8 + r() * 9 : soort === 'wind' ? 6 : 0; l.push({ soort, s, len, y: 0 }); s += len;
    const q = r(), sm = s + 4 + r() * 6, nieuw = ['ballon', 'raket'].find((n) => s > NIEUW[n] && !eerst[n]), los = nieuw || (s > NIEUW.ballon && r() < .2 ? s > NIEUW.raket && r() < .25 ? 'raket' : 'ballon' : '');
    if (los) { eerst[los] = 1; l.push({ soort: los, s: sm, y: 2 + r() * 3.5, len: 0 }); }
    else if (q < .34) l.push({ soort: 'ring', s: sm, y: 3.2 + r() * (4 + 5 * ver), len: 0 });
    else if (q < .56) l.push({ soort: 'vis', s: sm, y: 2.4 + r() * 5, len: 0 });
    else if (q < .86) { const y = 2.2 + r() * 5; for (let i = 0; i < 4; i++) l.push({ soort: 'sleutel', s: sm + i * 1.9, y: y + sin((i + .5) / 4 * 3.14159) * .8, len: 0 }); }
    s += 13 + r() * 9;
  }
  l.sort((a, b) => a.s - b.s).forEach((q, i) => { q.nr = i; }); return l;
}

// de pinguïn op de trom: elke sprong hoger. Tijd sinds het begin van de sprong -> hoogte
export const sprongTop = (n) => 1.75 + n * .52, sprongDuur = (n) => 2 * Math.sqrt(2 * (sprongTop(n) - TROM_Y) / G_VEER);
export const sprongY = (n, t) => TROM_Y + Math.sqrt(2 * (sprongTop(n) - TROM_Y) * G_VEER) * t - G_VEER / 2 * t * t;

// de klap: d = hoeveel hij boven (+) of onder (-) de ring zit, n = de hoeveelste sprong. Te hoog = steil omhoog, te laag = vlak
export function klap(d, n) {
  const a = Math.abs(d); if (a > MIS) return null; const goed = 1 - a / MIS * Math.sqrt(a / MIS) * .62, hoek = klem(.66 + d * .85, .12, 1.32), v = (17.5 + n * 2.1) * goed;
  return { hoek, v, soort: a < .15 ? 'perfect' : a < .36 ? 'goed' : d > 0 ? 'hoog' : 'laag', n };
}

export function maakVlucht(les, { hoek, v }) {
  const p = { s: 0, y: SLAAN_Y, vx: cos(hoek) * v, vy: sin(hoek) * v, raket: 0, laadt: 0, tel: { trom: 0, ring: 0, vis: 0, sleutel: 0, wind: 0, ballon: 0, raket: 0, kanon: 0 }, vleugel: VLEUGEL, sleutels: 0, stap: 0, klaar: false, plat: false, vast: false, top: 0, in: 0, gehad: new Set(), stil: 0 }, G = 12.5;
  // meld(wat, ding): voor beeld en geluid
  p.zet = (flap, meld = () => {}) => {
    if (p.klaar) return; p.stap++; const dt = STAP;
    // in het sneeuwkanon: even wachten en dan met een boog eruit
    if (p.laadt > 0) { if (--p.laadt === 0) { p.vx = 24; p.vy = 12; p.y = 1.9; p.plat = false; meld('schiet'); } return; }
    if (flap && p.vleugel > 0 && !p.plat) { p.vleugel--; p.vy = Math.max(p.vy * .35, 0) + 7.2; p.vx += 1.3; meld('flap'); }
    if (p.raket > 0) { p.raket--; p.plat = false; p.vx += (30 - p.vx) * 3 * dt; p.vy += ((p.y < 5 ? 3 : 0) - p.vy) * 5 * dt; if (!p.raket) { p.vy = 4; meld('raketop'); } }
    else if (!p.plat) { p.vy -= G * dt; p.vx -= p.vx * .035 * dt; } const s0 = p.s; p.s += p.vx * dt; p.y += p.vy * dt; if (p.y > p.top) p.top = p.y;
    while (p.in < les.length && les[p.in].s + les[p.in].len < p.s - 3) p.in++;
    let ijs = false;
    for (let i = p.in; i < les.length && les[i].s < p.s + 3; i++) {
      const q = les[i]; if (q.soort === 'ijs') { if (p.s > q.s && p.s < q.s + q.len) ijs = true; continue; } if (q.soort === 'wind') { if (p.s > q.s && p.s < q.s + q.len && p.y < 7) { p.plat = false; p.y = Math.max(p.y, .03); if (p.vy < 6.5) p.vy += 46 * dt; if (p.vx < 9) p.vx += 14 * dt; if (!p.gehad.has(i)) { p.gehad.add(i); p.tel.wind++; meld('wind', q); } } continue; } if (p.gehad.has(i)) continue;
      const ds = Math.abs(q.s - p.s), dy = Math.abs(q.y - p.y - .4);
      if (q.soort === 'ring') { if (s0 <= q.s && p.s > q.s && dy < 1.7) { p.gehad.add(i); p.vx = Math.min(p.vx + 7, 46); p.vy = Math.max(p.vy, 0) + 3.2; p.tel.ring++; meld('ring', q); } }
      else if (q.soort === 'vis' || q.soort === 'sleutel') { if (ds < 1.25 && dy < 1.35) { p.gehad.add(i); if (q.soort === 'vis') p.vleugel = Math.min(5, p.vleugel + 1); else p.sleutels++; p.tel[q.soort]++; meld(q.soort, q); } }
      else if (q.soort === 'ballon') { if (ds < 1.6 && dy < 1.7) { p.gehad.add(i); p.vy = Math.max(p.vy, 0) * .4 + 6.5; p.vx = Math.min(p.vx + 1, 46); p.tel.ballon++; meld('ballon', q); } }
      else if (q.soort === 'raket') { if (ds < 1.5 && dy < 1.6) { p.gehad.add(i); p.raket = RAKET; p.tel.raket++; meld('raket', q); } }
      else if (q.soort === 'kanon') { if (ds < 1.5 && p.y < 2.1 && !p.raket) { p.gehad.add(i); p.s = q.s; p.y = 1.1; p.vx = p.vy = 0; p.laadt = LAADT; p.tel.kanon++; meld('kanon', q); return; } }
      else if (q.soort === 'trom') { if (ds < 1.45 && p.y < .9 && (p.vy < 0 || p.plat)) { p.gehad.add(i); p.y = .9; p.plat = false; p.vy = klem(Math.abs(p.vy) * .9, 0, 12) * .5 + 7.6; p.vx = Math.min(p.vx * 1.02 + 2.6, 46); p.tel.trom++; meld('trom', q); } }
      else if (q.soort === 'hoop' && ds < 1.25 && p.y < 1.15) { p.gehad.add(i); if (p.vx > 19) { p.vx *= .5; p.vy = Math.max(p.vy, 0) + 3; p.plat = false; p.y = Math.max(p.y, .4); meld('door', q); } else { p.s = q.s; p.y = .55; p.vx = p.vy = 0; p.vast = p.klaar = true; meld('vast', q); return; } }
    }
    if (p.plat) { p.vx -= (ijs ? 1.1 : 7.5) * dt; p.y = 0; if (p.vx < .25) { p.vx = 0; p.klaar = true; meld('stil'); } }
    else if (p.y <= 0) { p.y = 0; const hard = -p.vy; p.vx *= ijs ? .93 : .74; if (hard > 3.4 && p.vx > 2) { p.vy = hard * (ijs ? .5 : .42); meld('stuit', hard); } else { p.vy = 0; p.plat = true; meld('plat', hard); } }
  };
  return p;
}

// Doelen: steeds een opdracht tegelijk, van makkelijk naar moeilijk. t = alles bij elkaar in dit potje: geraakte dingen, ver = verste slag, som = alle slagen samen, perfect = perfecte klappen
export const DOELEN = [
  ['Vlieg 50 meter ver', (t) => t.ver >= 50], ['Spring 2 keer op een trom', (t) => t.trom >= 2], ['Vlieg door een ring', (t) => t.ring >= 1], ['Sla hem precies midden in de ring', (t) => t.perfect >= 1],
  ['Laat de wind je optillen', (t) => t.wind >= 1], ['Vlieg 150 meter ver', (t) => t.ver >= 150], ['Pak 3 vissen in één potje', (t) => t.vis >= 3], ['Stuiter op 2 trossen ballonnen', (t) => t.ballon >= 2],
  ['Pak 12 sleutels in één potje', (t) => t.sleutel >= 12], ['Vlieg met een vuurpijl mee', (t) => t.raket >= 1], ['Vlieg 3 slagen samen 500 meter', (t) => t.som >= 500], ['Laat je afschieten door het kanon', (t) => t.kanon >= 1],
  ['Sla 2 keer perfect in één potje', (t) => t.perfect >= 2], ['Vlieg 350 meter ver', (t) => t.ver >= 350], ['Vlieg 3 slagen samen 1000 meter', (t) => t.som >= 1000], ['Vlieg 600 meter ver', (t) => t.ver >= 600]
];

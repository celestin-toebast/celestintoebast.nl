// Schrijfletters: aan elkaar, zoals op Nederlandse basisscholen. Vormen zelf getekend, met het vrije schoolschrift Playwrite Nederland als voorbeeld.
// Maten: kleine letters van 50 tot 100 (de lijn), lussen tot 3, staarten tot 142. Alles rechtop getekend en daarna schuin gezet.
// Per letter: b = waar de verbinding aankomt en in welke richting [x, y, dx, dy], los = begin als er geen letter voor staat,
// d = de letter zelf, uit = waar hij eindigt en welke kant op, na = puntje of streepje dat pas komt als het woord af is.
const ROND = 'C32 50 37 53 40 57 C36 52 31 50 24 50 C8 50 0 62 0 76', BR = [24, 50, 1, 0], KOM = ROND + ' C0 92 6 100 17 100 C30 100 42 84 42 58 L42 50', UIT = 'C42 96 46 100 52 100';
const BO = [10, 50, 1, 0], BOOG = 'C16 50 18 54 18 62', LU = [4, 72, .55, -.85], LUS = 'C16 52 24 32 24 18 C24 8 21 3 15 3 C6 3 0 16 0 34', TOP = [0, 50, .5, -1];
const STAART = (x) => `L${x} 118 C${x} 134 ${x - 6} 142 ${x - 16} 142 C${x - 28} 142 ${x - 34} 134 ${x - 32} 126 C${x - 28} 114 ${x - 8} 108 ${x + 8} 94`, KUIP = 'L0 84 C0 94 6 100 14 100 C28 100 36 84 36 50';
const F = {
  a: { b: BR, d: `${KOM} L42 88 ${UIT}`, uit: [52, 100] },
  b: { b: LU, d: `${LUS} L0 84 C0 94 5 100 14 100 C30 100 36 78 31 54 C32 62 38 63 44 60`, uit: [44, 60, 1, -.1] },
  c: { b: BR, d: `${ROND} C0 92 9 100 22 100 C31 100 38 96 43 89`, uit: [43, 89, 1, -1.1] },
  d: { b: BR, d: `${KOM} L42 4 L42 88 ${UIT}`, uit: [52, 100] },
  e: { b: [6, 84, 1, -.4], d: 'C24 77 39 70 39 60 C39 53 33 50 25 50 C8 50 0 62 0 76 C0 92 9 100 22 100 C31 100 38 96 43 89', uit: [43, 89, 1, -1.1] },
  f: { b: LU, d: `${LUS} L0 124 C0 136 3 142 9 142 C19 142 20 124 16 111 C14 104 11 99 6 96 C12 100 18 100 24 98`, uit: [24, 98, 1, -.4] },
  g: { b: BR, d: `${KOM} ${STAART(42)}`, uit: [50, 94, 1, -.9] },
  h: { b: LU, d: `${LUS} L0 100 C0 74 12 50 24 50 C32 50 34 56 34 64 L34 88 C34 96 38 100 44 100`, uit: [44, 100] },
  i: { b: TOP, d: 'L0 88 C0 96 4 100 10 100', uit: [10, 100], na: 'M0 27 L0 28' },
  j: { b: TOP, d: STAART(0), uit: [8, 94, 1, -.9], na: 'M0 27 L0 28' },
  k: { b: LU, d: `${LUS} L0 100 C0 70 12 50 25 50 C38 50 37 68 24 73 C18 75 10 76 4 76 C16 76 20 83 24 90 C27 97 31 100 38 100`, uit: [38, 100] },
  l: { b: LU, d: `${LUS} L0 84 C0 95 6 100 13 100`, uit: [13, 100] },
  m: { b: BO, d: `${BOOG} L18 100 C18 74 28 50 39 50 C47 50 49 56 49 64 L49 100 C49 74 59 50 70 50 C78 50 80 56 80 64 L80 88 C80 96 84 100 90 100`, uit: [90, 100] },
  n: { b: BO, d: `${BOOG} L18 100 C18 74 30 50 42 50 C50 50 52 56 52 64 L52 88 C52 96 56 100 62 100`, uit: [62, 100] },
  o: { b: BR, d: `${ROND} C0 92 8 100 19 100 C34 100 43 88 43 74 C43 60 36 50 25 50 C31 58 40 61 50 58`, uit: [50, 58, 1, -.2] },
  p: { b: TOP, d: 'L0 142 L0 84 C1 64 12 50 24 50 C32 50 34 56 34 64 L34 88 C34 96 38 100 44 100', uit: [44, 100] },
  q: { b: BR, d: `${KOM} L42 142`, uit: null },
  r: { b: [2, 45, .4, -1], d: 'C2 55 9 58 17 55 C24 53 27 55 27 63 L27 88 C27 96 31 100 37 100', uit: [37, 100] },
  s: { b: [15, 45, .5, -1], d: 'C16 60 31 70 31 84 C31 95 23 100 14 100 C8 100 2 98 -2 94 C4 99 14 101 24 100 C30 100 36 97 40 92', uit: [40, 92, 1, -1] },
  t: { b: [0, 24, .22, -1], d: 'L0 88 C0 96 4 100 10 100', uit: [10, 100], na: 'M-12 50 L15 50' },
  u: { b: TOP, d: `${KUIP} L36 88 C36 96 40 100 46 100`, uit: [46, 100] },
  v: { b: BO, d: `${BOOG} L18 84 C18 94 22 100 31 100 C47 100 54 78 49 52 C50 61 56 62 63 59`, uit: [63, 59, 1, -.2] },
  w: { b: TOP, d: 'L0 84 C0 94 5 100 13 100 C25 100 31 88 31 52 L31 84 C31 94 36 100 45 100 C60 100 66 78 61 52 C62 61 68 62 75 59', uit: [75, 59, 1, -.2] },
  x: { b: BO, d: 'C19 50 21 58 25 75 C29 92 32 100 40 100', uit: [40, 100], na: 'M47 51 L4 99' },
  y: { b: TOP, d: `${KUIP} ${STAART(36)}`, uit: [44, 94, 1, -.9] },
  z: { b: [0, 52, .5, -.8], d: 'L36 52 L0 99 C8 94 18 100 31 100', uit: [31, 100] }
};
// tussenruimte tot de volgende letter, en begin zonder letter ervoor
const RUIMTE = { a: 2, c: 2, d: 2, g: 2, o: 2, q: 2, e: 2, x: 4, t: 6, s: 2, r: 4, i: 6, u: 6, w: 6, p: 6, j: 6, y: 6, z: 2, b: 5, h: 5, k: 5, l: 5, f: 5 };
const BEGIN = (l) => { const [x, y] = F[l].b; return 'acdgoq'.includes(l) ? null : 'mnvx'.includes(l) ? `M0 62 C2 54 5 50 ${x} ${y}` : l === 'e' ? `M-10 88 C-5 88 1 86 ${x} ${y}` : l === 'z' ? `M${x} ${y}` : 'bhklf'.includes(l) ? `M-20 98 C-10 95 -2 84 ${x} ${y}` : `M${x - 18} 84 C${x - 12} 78 ${x - 5} 64 ${x} ${y}`; };
const pad = document.createElementNS('http://www.w3.org/2000/svg', 'path'), schuin = (x, y) => [x + (100 - y) * .22, y];
const punten = (d, x0) => { pad.setAttribute('d', d); const n = pad.getTotalLength(), m = Math.max(1, Math.round(n)); return Array.from({ length: m + 1 }, (_, i) => { const p = pad.getPointAtLength(n * i / m); return schuin(p.x + x0, p.y); }); };
const bewaard = {};
// geeft { halen: in schrijfvolgorde, deel: per letter de stukjes lijn (om in te kleuren) }. hoofd(l) = halen van een hoofdletter
export function aanElkaar(woord, hoofd) {
  if (bewaard[woord]) return bewaard[woord]; const halen = [], deel = []; let lijn = null, na = [], x = 0, uit = null;
  const klaar = () => { if (lijn) halen.push(lijn); halen.push(...na); lijn = null; na = []; uit = null; };
  [...woord].forEach((l, i) => { const f = F[l];
    if (!f) { klaar(); const h = hoofd(l), a = Math.min(...h.flat().map((p) => p[0])), b = Math.max(...h.flat().map((p) => p[0])), s = h.map((r) => r.map(([u, v]) => schuin(u - a + x, v))); halen.push(...s); deel.push(s); x += b - a + ('FPTVWY'.includes(l) ? 4 : 18); return; }
    let d; if (uit) { const [ux, uy, da = 1, db = 0] = uit, [bx, by, dx, dy] = f.b; x = ux + (uy < 98 && uy > 80 ? 9 : 16) + (RUIMTE[l] || 0) + (l === 's' || l === 't' ? 4 : 0); const px = x + bx, k = Math.hypot(px - ux, by - uy) * .42, n = Math.hypot(dx, dy); d = `M${ux} ${uy} C${ux + da * k} ${uy + db * k} ${px - dx / n * k} ${by - dy / n * k} ${px} ${by}`; } else if (i) x += 4;
    const eerst = !uit, van = d ? punten(d, 0) : (BEGIN(l) ? punten(BEGIN(l), x) : []); let body = punten(`M${f.b[0]} ${f.b[1]} ${f.d}`, x); if (eerst && !van.length) body = body.slice(17);
    const stuk = [...van.slice(0, -1), ...body]; if (!lijn) lijn = []; else lijn.pop(); lijn.push(...stuk); const mijn = [stuk]; if (f.na) { const p = punten(f.na, x); na.push(p); mijn.push(p); } deel.push(mijn);
    if (f.uit) uit = [f.uit[0] + x, ...f.uit.slice(1)]; else { x += 58; klaar(); } });
  // een laatste zwiepje omhoog
  if (uit && lijn) { const [ux, uy, da = 1, db = 0] = uit, z = punten(`M${ux} ${uy} C${ux + 6 * da} ${uy + 6 * db} ${ux + 11} ${uy - 5} ${ux + 13} ${uy - 13}`, 0); lijn.push(...z.slice(1)); deel.at(-1)[0].push(...z.slice(1)); }
  klaar(); return bewaard[woord] = { halen, deel };
}

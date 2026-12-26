// Kleine QR-maker voor korte links (tot 84 tekens, foutcorrectie M). qr(tekst) geeft een vierkant van 0 en 1, qrSvg(tekst) een plaatje.
const SOORT = [null, [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]]];   // per versie: [correctie per blok, gegevens per blok]
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 285; }
const maal = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
function correctie(blok, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const h = new Array(g.length + 1).fill(0); g.forEach((c, j) => { h[j] ^= c; h[j + 1] ^= maal(c, EXP[i]); }); g = h; }
  const r = [...blok, ...new Array(n).fill(0)]; for (let i = 0; i < blok.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= maal(c, f); }); } return r.slice(blok.length);
}
const MASKER = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => ((y >> 1) + Math.floor(x / 3)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

export function qr(tekst) {
  const data = [...new TextEncoder().encode(tekst)], versie = SOORT.findIndex((s) => s && s[1].reduce((a, b) => a + b) >= data.length + 2); if (versie < 0) throw new Error('Te lang voor deze QR-code');
  const [ec, blokken] = SOORT[versie], ruimte = blokken.reduce((a, b) => a + b), N = 17 + versie * 4;
  let bits = '0100' + data.length.toString(2).padStart(8, '0') + data.map((d) => d.toString(2).padStart(8, '0')).join('') + '0000'; bits = bits.slice(0, ruimte * 8); while (bits.length % 8) bits += '0';
  const bytes = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; bytes.length < ruimte; i++) bytes.push(i % 2 ? 17 : 236);
  let p = 0; const D = blokken.map((n) => bytes.slice(p, p += n)), E = D.map((b) => correctie(b, ec)), rij = []; for (let i = 0; i < Math.max(...blokken); i++) D.forEach((b) => { if (i < b.length) rij.push(b[i]); }); for (let i = 0; i < ec; i++) E.forEach((b) => rij.push(b[i]));
  const stroom = rij.map((b) => b.toString(2).padStart(8, '0')).join('');
  const vast = Array.from({ length: N }, () => new Array(N).fill(false)), basis = Array.from({ length: N }, () => new Array(N).fill(0)), zet = (x, y, v) => { if (x < 0 || y < 0 || x >= N || y >= N) return; basis[y][x] = v ? 1 : 0; vast[y][x] = true; };
  for (let i = 0; i < N; i++) { zet(i, 6, i % 2 === 0); zet(6, i, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const a = Math.max(Math.abs(x), Math.abs(y)); zet(cx + x, cy + y, a !== 2 && a !== 4); }
  if (versie > 1) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) zet(N - 7 + x, N - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  const vorm = (m) => { let r = m; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; const f = (m << 10 | r) ^ 0x5412, bit = (i) => f >> i & 1; for (let i = 0; i <= 5; i++) zet(8, i, bit(i)); zet(8, 7, bit(6)); zet(8, 8, bit(7)); zet(7, 8, bit(8)); for (let i = 9; i < 15; i++) zet(14 - i, 8, bit(i)); for (let i = 0; i < 8; i++) zet(N - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) zet(8, N - 15 + i, bit(i)); zet(8, N - 8, 1); };
  vorm(0); const maak = (m) => {   // de twee bits voor niveau M zijn 00, dus het vormgetal is het masker zelf
    vorm(m); const q = basis.map((r) => [...r]); let i = 0; for (let k = N - 1; k >= 1; k -= 2) { if (k === 6) k = 5; for (let v = 0; v < N; v++) for (let j = 0; j < 2; j++) { const x = k - j, y = (k + 1 & 2) === 0 ? N - 1 - v : v; if (!vast[y][x]) { q[y][x] = (i < stroom.length ? +stroom[i] : 0) ^ (MASKER[m](x, y) === 0 ? 1 : 0); i++; } } } return q; };
  const straf = (q) => { let s = 0, vol = 0; for (const a of [q, q[0].map((_, x) => q.map((r) => r[x]))]) for (const r of a) { let n = 1; for (let i = 1; i <= N; i++) { if (r[i] === r[i - 1]) n++; else { if (n >= 5) s += n - 2; n = 1; } } const t = r.join(''); for (const z of ['10111010000', '00001011101']) for (let i = t.indexOf(z); i >= 0; i = t.indexOf(z, i + 1)) s += 40; } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { vol += q[y][x]; if (x && y && q[y][x] === q[y][x - 1] && q[y][x] === q[y - 1][x] && q[y][x] === q[y - 1][x - 1]) s += 3; } return s + Math.floor(Math.abs(vol / N / N - .5) * 20) * 10; };
  let best = null, laagst = Infinity; for (let m = 0; m < 8; m++) { const q = maak(m), s = straf(q); if (s < laagst) { laagst = s; best = q; } } return best;
}
export function qrSvg(tekst) { const q = qr(tekst), N = q.length; let d = ''; q.forEach((r, y) => r.forEach((v, x) => { if (v) d += `M${x} ${y}h1v1h-1z`; })); return `<svg viewBox="-4 -4 ${N + 8} ${N + 8}" shape-rendering="crispEdges" role="img" aria-label="QR-code om mee te doen"><rect x="-4" y="-4" width="${N + 8}" height="${N + 8}" fill="#fff"/><path d="${d}" fill="#0f1338"/></svg>`; }

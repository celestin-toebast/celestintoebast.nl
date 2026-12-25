// Kikkerdam: dammen op een vijver van 8 bij 8, met acht kikkers elk. De kikkers springen over de donkere velden, dat zijn waterlelies.
// De regels van het gewone dammen: slaan moet, en met zo veel mogelijk tegelijk. Wie de overkant haalt krijgt een kroon en mag zo ver springen als hij wil.
// Een zet is { p: [van, ..., naar] }: alle velden waar de kikker landt. Vak = kolom + rij * 8, speler 0 begint op rij 0 en gaat omhoog.
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, na = (k, dt) => 1 - Math.exp(-dt * k), toeval = (i) => { const x = Math.sin(i * 127.1 + 11.3) * 43758.5; return x - Math.floor(x); };
const N = 8, RIJEN = 2, STIL = 20;

/* ---------- de regels: 1 = kikker van speler 0, 2 = met kroon, -1 en -2 = van speler 1 ---------- */
const RICHT = [[1, 1], [-1, 1], [1, -1], [-1, -1]], OP = (k, r) => k >= 0 && r >= 0 && k < N && r < N;
// per veld en richting de rij velden tot de rand
const STRAAL = Array.from({ length: N * N }, (_, v) => RICHT.map(([a, b]) => { const l = []; for (let k = v % N + a, r = (v / N | 0) + b; OP(k, r); k += a, r += b) l.push(k + r * N); return l; }));
export const isLelie = (v) => (v % N + (v / N | 0)) % 2 === 0;
export function beginStand() { const c = new Int8Array(N * N); for (let v = 0; v < N * N; v++) if (isLelie(v)) { const r = v / N | 0; if (r < RIJEN) c[v] = 1; else if (r >= N - RIJEN) c[v] = -1; } return c; }
// alle zetten van speler w: [{ p: [velden], weg: [geslagen velden] }]. Is er iets te slaan, dan alleen de langste slagen
export function zetten(c, w) {
  const t = w ? -1 : 1, slag = []; let langst = 0;
  const spring = (v, dam, p, weg) => { let door = false; for (const lijn of STRAAL[v]) { let i = 0; if (dam) while (i < lijn.length && !c[lijn[i]]) i++; const o = lijn[i]; if (o === undefined || c[o] * t >= 0 || weg.includes(o)) continue; for (let j = i + 1; j < lijn.length && !c[lijn[j]]; j++) { door = true; spring(lijn[j], dam, [...p, lijn[j]], [...weg, o]); if (!dam) break; } } if (!door && weg.length && weg.length >= langst) { if (weg.length > langst) { langst = weg.length; slag.length = 0; } slag.push({ p, weg }); } };
  for (let v = 0; v < N * N; v++) if (c[v] * t > 0) { const oud = c[v]; c[v] = 0; spring(v, oud === 2 || oud === -2, [v], []); c[v] = oud; } if (slag.length) return slag;
  const uit = []; for (let v = 0; v < N * N; v++) if (c[v] * t > 0) { const dam = c[v] === 2 || c[v] === -2; for (let d = 0; d < 4; d++) { if (!dam && (d < 2) !== (t > 0)) continue; for (const o of STRAAL[v][d]) { if (c[o]) break; uit.push({ p: [v, o], weg: [] }); if (!dam) break; } } } return uit;
}
export const overkant = (v, w) => (v / N | 0) === (w ? 0 : N - 1);
// voert een zet uit en geeft terug hoe je hem ongedaan maakt
export function doeZet(c, z, w) { const van = z.p[0], naar = z.p[z.p.length - 1], s = c[van], weg = z.weg.map((v) => c[v]); c[van] = 0; z.weg.forEach((v) => { c[v] = 0; }); c[naar] = overkant(naar, w) ? (w ? -2 : 2) : s; return () => { c[naar] = 0; c[van] = s; z.weg.forEach((v, i) => { c[v] = weg[i]; }); }; }
export const telKikkers = (c, w) => { let n = 0; for (const q of c) if (w ? q < 0 : q > 0) n++; return n; };
export const punten = (c, w) => { let n = 0; for (const q of c) if (w ? q < 0 : q > 0) n += Math.abs(q) === 2 ? 3 : 1; return n; };

/* ---------- de computer kijkt een paar zetten vooruit ---------- */
function waarde(c) { let s = 0; for (let v = 0; v < N * N; v++) { const q = c[v]; if (!q) continue; const r = v / N | 0, k = v % N, mid = k > 1 && k < 6 ? 2 : 0; s += q === 1 ? 100 + r * 5 + mid + (r === 0 ? 7 : 0) : q === -1 ? -100 - (7 - r) * 5 - mid - (r === 7 ? 7 : 0) : q === 2 ? 290 + mid * 2 : -290 - mid * 2; } return s; }
function zoek(c, w, diep, a, b, tel) { const l = zetten(c, w); if (!l.length) return -1e5 - diep; if ((diep <= 0 && !l[0].weg.length) || tel.n++ > 16000) return w ? -waarde(c) : waarde(c); let best = -1e9; for (const z of l) { const terug = doeZet(c, z, w), s = -zoek(c, 1 - w, diep - 1, -b, -a, tel); terug(); if (s > best) best = s; if (s > a) a = s; if (a >= b) break; } return best; }
// slim 0 ziet alleen zijn eigen zet en is slordig, 2 kijkt zes zetten vooruit
export function kies(c, w, slim) { const l = zetten(c, w); if (l.length < 2) return l[0]; if (Math.random() < [.3, .05, 0][slim]) return l[Math.random() * l.length | 0]; const ruw = [45, 14, 4][slim], diep = [0, 2, 5][slim], tel = { n: 0 }; let best = null, bs = -1e9; for (const z of l) { const g = Math.random() * ruw, terug = doeZet(c, z, w), s = -zoek(c, 1 - w, diep, -1e9, 1e9 > bs ? -(bs - ruw) : 1e9, tel) + g; terug(); if (s > bs) { bs = s; best = z; } } return best; }

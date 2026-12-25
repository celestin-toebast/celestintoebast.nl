// Alle muziek van Drakendans, zelf uitgerekend: geen opnames en geen bestaande liedjes. De partituur komt uit plein-dans-regels.js.
// maakKlank(partituur) rekent een heel nummer uit in kleine hapjes (het scherm blijft lopen) en geeft drie rijen terug: links, rechts en de melodie apart, zodat die even zachter kan als je een pasje mist.
// maakSpeler() = de klok van het spel. Die loopt gelijk met het geluid (Web Audio) en loopt gewoon door als er geen geluid is.
export const SR = 32000, SPEEL_LIJST = () => SPEEL; const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/* ---------- bouwstenen ---------- */
let zaad = 1; const ruis = () => { zaad = (zaad * 1664525 + 1013904223) | 0; return zaad / 2147483648; };
const blep = (f, d) => { if (f < d) { f /= d; return f + f - f * f - 1; } if (f > 1 - d) { f = (f - 1) / d; return f * f + f + f + 1; } return 0; };
const zaag = (f0, fase = 0) => { let p = fase; return (f = f0) => { const d = f / SR; p += d; if (p >= 1) p -= 1; return 2 * p - 1 - blep(p, d); }; }, puls = (f0, b = .5, fase = 0) => { let p = fase; return (f = f0) => { const d = f / SR; p += d; if (p >= 1) p -= 1; let q = p + 1 - b; if (q >= 1) q -= 1; return (p < b ? 1 : -1) + blep(p, d) - blep(q, d); }; };
// filter: laag, midden of hoog, met een scherpte q
const filter = (soort) => { let a = 0, b = 0; return (x, f, q = .7) => { const g = Math.tan(Math.PI * Math.min(f, SR * .45) / SR), k = 1 / q, a1 = 1 / (1 + g * (g + k)), v1 = a1 * (a + g * (x - b)), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return soort === 'laag' ? v2 : soort === 'midden' ? v1 : x - k * v1 - v2; }; };
const rij = (duur, doe) => { const n = Math.ceil(duur * SR), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = doe(i / SR, i); const v = Math.min(n, 160); for (let i = 0; i < v; i++) a[n - 1 - i] *= i / v; return a; };
// omhulling: opkomen, wegzakken naar vol, en loslaten na d
const om = (t, d, op, zak, vol, los) => { const a = t < op ? t / op : vol + (1 - vol) * Math.exp(-(t - op) / zak); return t < d ? a : a * Math.exp(-(t - d) / los); };
// een getokkelde snaar: een plukje ruis dat rondloopt in een lijn zo lang als de toon
function snaar(f, duur, { helder = .5, demp = .996, plek = .22, los = .08, d = 9 } = {}) { const L = SR / f, n = Math.floor(L - .5), fr = L - .5 - n, lijn = new Float32Array(n + 2); let vv = 0; for (let i = 0; i < n + 1; i++) { vv += (ruis() - vv) * helder; lijn[i] = vv; } const pl = Math.max(1, Math.round(n * plek)), t2 = lijn.slice(); for (let i = 0; i <= n; i++) lijn[i] = t2[i] - .8 * t2[(i + pl) % (n + 1)]; const N = n + 2; let w = 0, vorig = 0, top = 0; for (const x of lijn) top = Math.max(top, Math.abs(x)); const maat = .9 / (top || 1);
  return rij(duur, (t) => { const i1 = (w + 1) % N, x = lijn[i1] * (1 - fr) + lijn[w] * fr, y = (x + vorig) * .5 * demp; vorig = x; lijn[(w + n + 1) % N] = y; w = i1; return x * maat * (t > d ? Math.exp(-(t - d) / los) : 1); }); }
const tonen = (l) => (f, d) => rij(l.duur || .8, (t) => { let s = 0; for (const [k, v, u] of l) if (f * k < SR * .45) s += v * Math.sin(TAU * f * k * t) * Math.exp(-t / u); return s * Math.min(1, t / .002); });

/* ---------- de instrumenten: (toonhoogte in hertz, duur) -> geluid, ongeveer tussen -1 en 1 ---------- */
const mar = tonen(Object.assign([[1, .8, .42], [3.93, .28, .09], [9.6, .12, .03]], { duur: 1 })), belT = tonen(Object.assign([[1, .55, .7], [2.76, .25, .28], [5.4, .14, .12], [2, .15, .5]], { duur: 1.6 }));
const SPEEL = {
  marimba: (f, d) => { const a = mar(f, d), k = filter('midden'); for (let i = 0; i < 700; i++) a[i] += k(ruis(), 1500, 1) * .5 * Math.exp(-i / 90); return a; },
  bel: (f) => belT(f),
  uke: (f, d) => snaar(f, Math.min(.9, d + .5), { helder: .35, demp: .992, los: .1, d: d + .2 }),
  koto: (f, d) => snaar(f, Math.min(1.8, d + 1), { helder: .75, demp: .997, plek: .12, los: .25, d: d + .5 }),
  harp: (f, d) => snaar(f, Math.min(1.4, d + .8), { helder: .28, demp: .996, plek: .4, los: .25, d: d + .4 }),
  fluit: (f, d) => { const b = filter('midden'); return rij(d + .12, (t) => { const v = 1 + .006 * klem((t - .18) * 5) * Math.sin(TAU * 5.4 * t), p = TAU * f * (t + (v - 1) * .02), e = om(t, d, .045, .3, .82, .04); return e * (.78 * Math.sin(p) + .16 * Math.sin(2 * p) + .07 * Math.sin(3 * p) + b(ruis(), f * 2, 3) * .16 * (1 + 2 * Math.exp(-t / .04))); }); },
  accordeon: (f, d) => { const a = zaag(f * .9965), b = zaag(f * 1.0035, .4), c = puls(f, .3, .2), l = filter('laag'); return rij(d + .07, (t) => om(t, d, .03, .25, .85, .022) * l((a() + b()) * .34 + c() * .22, 2600 + f, .7)); },
  accordeonkort: (f, d) => { const a = zaag(f * .997), b = zaag(f * 1.003, .3), l = filter('laag'); return rij(.2, (t) => om(t, .09, .012, .2, .8, .03) * l((a() + b()) * .42, 1900, .7)); },
  koper: (f, d) => { const a = zaag(f), b = zaag(f * 1.004, .3), l = filter('laag'), dd = Math.max(.09, d * .92); return rij(dd + .08, (t) => { const e = om(t, dd, .018, .16, .72, .025); return Math.tanh(1.4 * l((a(f * (1 - .02 * Math.exp(-t / .03))) + b()) * .5, 500 + 3600 * e * Math.min(1, t / .03), .9)) * e; }); },
  clav: (f, d) => { const a = puls(f, .18), m = filter('midden'), l = filter('laag'); return rij(.26, (t) => { const x = a(); return (m(x, 1900 * (.5 + .7 * Math.exp(-t / .05)), 1.4) * .9 + l(x, 900, .7) * .35) * om(t, Math.min(.12, d + .03), .003, .09, .2, .03); }); },
  plok: (f, d) => { const a = zaag(f), b = zaag(f * 1.006, .5), l = filter('laag'); return rij(.4, (t) => l((a() + b()) * .5, 350 + 4300 * Math.exp(-t / .07), 1.5) * om(t, .16, .003, .14, .25, .06)); },
  zaag: (f, d) => { const l = [-.011, -.0045, 0, .005, .0105].map((q, i) => zaag(f * (1 + q), i * .21)), s = puls(f / 2, .5), g = filter('laag'), dd = Math.max(.08, d * .94); return rij(dd + .12, (t) => { let x = 0; for (const o of l) x += o(); return g(x * .24 + s() * .12, 5200, .7) * om(t, dd, .006, .3, .8, .045); }); },
  gitaar: (f, d) => { const a = zaag(f), b = zaag(f * 2.003, .3), l = filter('laag'), h = filter('hoog'), dd = Math.max(.1, d * .96); return rij(dd + .1, (t) => { const v = f * (1 + .007 * klem((t - .2) * 4) * Math.sin(TAU * 5.8 * t) - .02 * Math.exp(-t / .018)); return l(Math.tanh(3.4 * h(a(v) * .7 + b(v * 2) * .16, 160, .7)), 3300, .8) * om(t, dd, .005, .5, .8, .035) * .8; }); },
  kracht: (f, d) => { const a = zaag(f), b = zaag(f * 1.003, .4), l = filter('laag'), dd = d * .93; return rij(dd + .06, (t) => l(Math.tanh(2.6 * (a() + b())), 2100, .7) * om(t, dd, .004, .7, .7, .02) * .6); },
  rond: (f, d) => { const a = puls(f, .5), l = filter('laag'); return rij(d + .1, (t) => (Math.sin(TAU * f * t) * .8 + l(a(), 260 + 700 * Math.exp(-t / .06), .8) * .35) * om(t, d * .92, .006, .5, .55, .04)); },
  tuba: (f, d) => { const a = zaag(f), l = filter('laag'); return rij(d * .8 + .1, (t) => (Math.sin(TAU * f * t) * .6 + l(a(), 420, .9) * .55) * om(t, d * .8, .018, .3, .7, .035)); },
  slap: (f, d) => { const a = zaag(f), l = filter('laag'), h = filter('hoog'); return rij(d + .1, (t) => (Math.sin(TAU * f * t) * .6 + Math.tanh(1.5 * l(a(), 300 + 2600 * Math.exp(-t / .055), 2.2)) * .5 + h(ruis(), 2500, .7) * .22 * Math.exp(-t / .006)) * om(t, d * .85, .003, .22, .5, .03)); },
  house: (f, d) => { const a = zaag(f), b = puls(f, .5, .2), l = filter('laag'); return rij(d + .06, (t) => (Math.sin(TAU * f * t) * .55 + l((a() + b()) * .5, 240 + 1500 * Math.exp(-t / .08), 1.8) * .6) * om(t, d * .85, .004, .25, .6, .025)); },
  rock: (f, d) => { const a = zaag(f), l = filter('laag'); return rij(d + .06, (t) => (Math.sin(TAU * f * t) * .5 + Math.tanh(2 * l(a(), 1100, .8)) * .42) * om(t, d * .9, .004, .5, .7, .025)); },
  // slagwerk
  k: () => rij(.3, (t) => Math.sin(TAU * (48 * t + 5.2 * (1 - Math.exp(-t / .026)))) * Math.exp(-t / .11) + ruis() * .25 * Math.exp(-t / .004)),
  s: () => { const h = filter('hoog'), m = filter('midden'); return rij(.24, (t) => { const r = ruis(); return h(r, 1500, .7) * .5 * Math.exp(-t / .06) + m(r, 900, .8) * .3 * Math.exp(-t / .05) + Math.sin(TAU * (185 * t + .9 * (1 - Math.exp(-t / .02)))) * .6 * Math.exp(-t / .055); }); },
  h: () => { const h = filter('hoog'); return rij(.07, (t) => h(ruis(), 7000, .8) * .75 * Math.exp(-t / .016)); }, o: () => { const h = filter('hoog'); return rij(.26, (t) => h(ruis(), 6000, .8) * .7 * Math.exp(-t / .075)); },
  c: () => { const m = filter('midden'); return rij(.26, (t) => m(ruis(), 1500, 1.3) * 1.5 * (t < .028 ? Math.exp(-(t % .0095) / .0035) : Math.exp(-(t - .028) / .055))); },
  r: () => rij(.06, (t) => (Math.sin(TAU * 1750 * t) * .5 + Math.sin(TAU * 480 * t) * .5) * Math.exp(-t / .011)), w: (f) => rij(.1, (t) => (Math.sin(TAU * f * t) + .4 * Math.sin(TAU * f * 2.4 * t)) * .7 * Math.exp(-t / .022)),
  t: () => rij(.3, (t) => Math.sin(TAU * (165 * t + 2.4 * (1 - Math.exp(-t / .03)))) * Math.exp(-t / .09) + ruis() * .12 * Math.exp(-t / .01)), T: () => rij(.36, (t) => Math.sin(TAU * (108 * t + 2 * (1 - Math.exp(-t / .035)))) * Math.exp(-t / .12) + ruis() * .12 * Math.exp(-t / .01)),
  d: () => { const l = filter('laag'); return rij(.6, (t) => Math.sin(TAU * (72 * t + 1.8 * (1 - Math.exp(-t / .04)))) * Math.exp(-t / .2) + l(ruis(), 700, .7) * .9 * Math.exp(-t / .03)); },
  m: () => { const h = filter('hoog'); return rij(.12, (t) => (h(ruis(), 8000, .8) * .45 + (Math.sin(TAU * 6300 * t) + Math.sin(TAU * 7900 * t)) * .12) * Math.exp(-t / .03)); }, x: () => { const h = filter('hoog'); return rij(1.5, (t) => h(ruis(), 4200, .7) * .7 * Math.exp(-t / .42)); },
  stijg: (f, d) => { const m = filter('midden'); return rij(d, (t) => { const k = t / d; return m(ruis(), 500 + 7000 * k * k, 2.5) * k * k * 1.2; }); }
};
// hoe hard staat wat, en hoeveel galm krijgt het
const HARD = { marimba: .9, bel: .62, fluit: .52, accordeon: .5, koper: .62, koto: .95, zaag: .52, gitaar: .46, plok: .7, uke: .3, harp: .34, accordeonkort: .17, clav: .24, kracht: .17, rond: .5, tuba: .5, slap: .46, house: .46, rock: .42, k: .8, s: .42, h: .13, o: .15, c: .46, r: .26, w: .4, t: .45, T: .5, d: .8, m: .15, x: .22, stijg: .22 }, GALM = { marimba: .22, bel: .4, fluit: .3, koto: .3, harp: .3, zaag: .25, plok: .3, gitaar: .22, koper: .18, accordeon: .14, s: .1, c: .2, w: .15, uke: .12, x: .1 };
const TROM = 'kshocrwtTdmx';

/* ---------- een heel nummer uitrekenen ---------- */
const rust = () => new Promise((ok) => setTimeout(ok, 0));
export async function maakKlank(p, { pomp = 0, stop = () => false, hap = 7 } = {}) {
  const N = Math.ceil((p.duur + .6) * SR), L = new Float32Array(N), R = new Float32Array(N), M = new Float32Array(N), G = new Float32Array(N), bak = new Map(); zaad = 7; let t0 = performance.now(); const adem = async () => { if (performance.now() - t0 > hap) { await rust(); t0 = performance.now(); } return stop(); };
  const duk = pomp ? new Float32Array(N).fill(1) : null; if (duk) for (const q of p.noten) if (q.i === 'k') { const a = Math.round(q.t * SR), n = Math.min(N - a, Math.round(.24 * SR)); for (let i = 0; i < n; i++) duk[a + i] = Math.min(duk[a + i], .28 + .72 * Math.pow(i / n, .7)); }
  for (const q of p.noten) {
    const trom = TROM.includes(q.i), f = q.i === 'w' ? (q.m ? 1250 : 940) : hz(q.m), k = trom ? q.i + (q.i === 'w' ? q.m : '') : `${q.i},${q.m},${Math.round(q.d * 1000)}`; let g = bak.get(k); if (!g) { bak.set(k, g = SPEEL[q.i](f, q.d)); if (await adem()) return null; }
    const a = Math.round(q.t * SR), n = Math.min(g.length, N - a), v = q.v * HARD[q.i], w = GALM[q.i] || 0, d = duk && !trom && q.stem === 0 ? duk : null;
    if (q.stem) for (let i = 0; i < n; i++) { const x = g[i] * v; M[a + i] += x; G[a + i] += x * w; } else { const l = v * Math.min(1, 1 - q.pan), r = v * Math.min(1, 1 + q.pan); for (let i = 0; i < n; i++) { const x = d ? g[i] * d[a + i] : g[i]; L[a + i] += x * l; R[a + i] += x * r; G[a + i] += x * v * w; } }
    if (await adem()) return null;
  }
  // galm: vier kammen en twee doorlaters per kant
  for (const [uit, verschil] of [[L, 0], [R, 17]]) { const tmp = new Float32Array(N); for (const [n0, t] of [[1187, .8], [1289, .79], [1423, .775], [1559, .76]]) { const n = n0 + verschil, b = new Float32Array(n); let i = 0, l = 0; for (let j = 0; j < N; j++) { const y = b[i]; l = y * .72 + l * .28; b[i] = G[j] + l * t; if (++i >= n) i = 0; tmp[j] += y * .25; } if (await adem()) return null; } for (const n of [223 + verschil, 73]) { const b = new Float32Array(n); let i = 0; for (let j = 0; j < N; j++) { const y = b[i], x = tmp[j] + y * .5; b[i] = x; tmp[j] = y - x * .5; if (++i >= n) i = 0; } } for (let j = 0; j < N; j++) uit[j] += tmp[j]; if (await adem()) return null; }
  // even hard maken als de andere nummers, pieken zacht afronden, en zorgen dat alles samen onder de 1 blijft
  let som = 0, somM = 0; for (let i = 0; i < N; i += 3) { const x = (L[i] + R[i]) / 2; som += x * x; somM += M[i] * M[i]; } const v = .16 / Math.sqrt(som / (N / 3)), vM = .115 / Math.sqrt(somM / (N / 3)), zacht = (x) => { const a = Math.abs(x); return a < .5 ? x : Math.sign(x) * (.5 + .22 * Math.tanh((a - .5) / .22)); }; let top = 0; if (await adem()) return null;
  for (let i = 0; i < N; i++) { const m = zacht(M[i] * vM); M[i] = m; L[i] = zacht(L[i] * v); R[i] = zacht(R[i] * v); top = Math.max(top, Math.abs(L[i] + m), Math.abs(R[i] + m)); } const k = Math.min(1.15, .92 / top); for (let i = 0; i < N; i++) { L[i] *= k; R[i] *= k; M[i] *= k; }
  return { L, R, M, top: top * k };
}

/* ---------- de speler en de klok. Tijd in seconden vanaf het begin van het nummer. Alles rekent met performance.now, en dat wordt steeds rustig gelijkgezet met de klok van het geluid ---------- */
export function maakSpeler({ stil = () => false } = {}) {
  let ac = null, uitG = null, band = null, meloG = null, bron = null, nul = 0, loopt = false, vanaf = 0, start = 0, klank = null, hand = null, buf = null, scheef = 0, acWas = -1, acT = 0; const pnu = () => performance.now() / 1000;
  const wek = () => { try { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A({ latencyHint: 'interactive' }); uitG = ac.createGain(); band = ac.createGain(); meloG = ac.createGain(); band.connect(uitG); meloG.connect(uitG); uitG.connect(ac.destination); uitG.gain.value = stil() ? 0 : .9; } if (ac.state !== 'running') { const p = ac.resume(); if (p) p.catch(() => {}); } } catch (e) { ac = null; } };
  const hoort = () => !!ac && ac.state === 'running' && !stil(), stopBron = () => { if (bron) for (const b of bron) { try { b.stop(); } catch (e) { /* al klaar */ } b.disconnect(); } bron = null; };
  const naarBuf = (k) => { const a = ac.createBuffer(2, k.L.length, SR), m = ac.createBuffer(1, k.M.length, SR); if (a.copyToChannel) { a.copyToChannel(k.L, 0); a.copyToChannel(k.R, 1); m.copyToChannel(k.M, 0); } else { a.getChannelData(0).set(k.L); a.getChannelData(1).set(k.R); m.getChannelData(0).set(k.M); } return [a, m]; };
  // zet het geluid op de plek waar de klok nu is
  function zetBron() { stopBron(); if (!ac || ac.state !== 'running' || !klank) return; if (!buf || buf.van !== klank) { buf = { van: klank, l: naarBuf(klank) }; } const nu = pnu(), t = nu - nul, a = ac.currentTime, w = Math.max(.03, -t), pos = Math.max(0, t + w); start = a + w - pos; if (pos >= buf.l[0].duration) return; bron = buf.l.map((b, i) => { const s = ac.createBufferSource(); s.buffer = b; s.connect(i ? meloG : band); s.start(a + w, pos); return s; }); scheef = 0; }
  const api = {
    wek, get ac() { return ac; }, get hoort() { return hoort(); }, get loopt() { return loopt; }, get bron() { return !!bron; },
    // na = zo veel seconden van nu begint het nummer op plek `plek`
    speel(k, plek = 0, na = .12) { klank = k; loopt = true; nul = pnu() + na - plek; if (hand !== null) hand = plek - na; meloG && meloG.gain.setValueAtTime(1, ac.currentTime); uitG && uitG.gain.setValueAtTime(stil() ? 0 : .9, ac.currentTime); zetBron(); },
    laad(k) { klank = k; if (loopt) zetBron(); },
    stop() { loopt = false; stopBron(); klank = null; buf = null; }, zachtjes(s = .5) { if (uitG && loopt) { uitG.gain.setTargetAtTime(0, ac.currentTime, s / 3); } },
    // t = een moment van performance.now in milliseconden (van een tik), zonder t: nu
    nu(t) { return hand !== null ? hand : (t === undefined ? pnu() : t / 1000) - nul; },
    // elk beeld: klok gelijkzetten, geluid terughalen als de telefoon het had weggezet
    stap(dt) {
      if (hand !== null) { if (loopt) hand += dt; return; } if (!ac || !loopt) return; uitG.gain.setTargetAtTime(stil() ? 0 : .9, ac.currentTime, .03);
      if (ac.state !== 'running') { if (bron) stopBron(); return; } if (!bron) { if (klank && pnu() - nul < klank.L.length / SR - .5) zetBron(); return; }
      const a = ac.currentTime, nu = pnu(); if (a !== acWas) { acWas = a; acT = nu; } else if (nu - acT > .4) { acT = nu; return; } else return;   // de klok van het geluid verspringt in stapjes: alleen kijken als hij net verzet is
      const f = nu - (a - start) - nul; if (Math.abs(f) > .12) { if (++scheef > 6) { nul += f; scheef = 0; } } else { scheef = 0; nul += f * Math.min(.06, dt * 2.5); }
    },
    melodie(v) { if (meloG) meloG.gain.setTargetAtTime(v, ac.currentTime, v < .9 ? .015 : .05); },
    // korte klik (aftellen, ijken) en een zacht tikje bij een raak pasje. w = zo veel seconden van nu
    klik(w = 0, hoog = false, v = .5) { if (!hoort()) return null; const t = ac.currentTime + w, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hoog ? 1500 : 1050; o.type = 'triangle'; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .002); g.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .08); return t; },
    get traag() { return ac ? (ac.outputLatency || ac.baseLatency || .01) : 0; }, hand(aan = true) { hand = aan ? 0 : null; },
    dicht() { api.stop(); if (ac) ac.close().catch(() => {}); ac = null; }
  };
  return api;
}

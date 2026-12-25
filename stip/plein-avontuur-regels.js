// De Grote Tocht, de regels zonder beeld: lopen, springen, op elkaars hoofd staan, platen, liften, monsters, achtervolging en race. De levels staan in plein-avontuur-levels.js.
// Eén vakje is 1 meter, y omhoog. Rekent in vaste stapjes. Alles wat uit zichzelf beweegt hangt aan de klok w.t, die alle telefoons gelijk houden.
// w = alles wat verandert, als gewone gegevens: zo kan de nakijker (en een ander toestel) het in één keer overnemen.
import { LEVELS } from './plein-avontuur-levels.js';
export { LEVELS };
export const DT = 1 / 60, HOOG = 1.3, BREED = .34, LOOP = 6.4, SPRONG = 12.4, ZW = 27, ZWLOS = 50, VEER = 19, NAT = .55, STRAAL = 3.3, STRAALT = 3.4, SPUIT = 1.2;   // STRAAL = hoogte van een vlammenstraal, elke STRAALT tellen, SPUIT tellen lang
const klem = (x, a, b) => Math.min(b, Math.max(a, x)), VAST = '#JW', AF = { plaat: 1, duo: 1 };
// een golf heen en weer tussen 0 en 1, met zachte uiteinden
export const golf = (t) => { const q = Math.abs(((t % 2) + 2) % 2 - 1); return 1 - q * q * (3 - 2 * q); };

// stukken naast elkaar (of met stapel op elkaar, het eerste onderaan) tot één kaart, rij 0 = bovenaan
export function maakKaart(lv) {
  const st = lv.stukken.map((s) => s.trim().split('\n'));
  if (lv.stapel) return st.slice().reverse().flat();
  const H = Math.max(lv.hoog || 0, ...st.map((s) => s.length)); return Array.from({ length: H }, (_, i) => st.map((s) => { const k = i - (H - s.length); return k < 0 ? '.'.repeat(s[0].length) : s[k]; }).join(''));
}

// meld(soort, ding of figuur): sprong, land, au, terug, lampion, vrij, veer, plet, licht, ster, vlag, plaat, hendel, sleutel, poort, kleur, brok, turbo, finish
export function maakLevel(nr, aantal = 1, meld = () => {}, { samen = false } = {}) {
  const lv = LEVELS[nr], kaart = maakKaart(lv), H = kaart.length, B = kaart[0].length, T = (x, y) => (y < 0 || y >= H || x < 0 || x >= B) ? '.' : kaart[H - 1 - y][x], race = lv.soort === 'race', puzzel = lv.soort === 'puzzel';
  const dingen = [], lichtjes = [], sterren = [], vlaggen = [], monsters = [], liften = [], poorten = [], brokken = [], stralen = [], kleurB = [], wissels = [], veren = [], turbos = [], vak = new Map(), sl = (x, y) => y * 1024 + x; let start = null, doel = null;
  for (let x = 0; x < B; x++) for (let y = 0; y < H; y++) { const c = T(x, y), d = (lv.d || {})[c], q = { x: x + .5, y };
    if (c === 'P') start = q; else if (c === 'X') doel = q; else if (c === 'o') lichtjes.push(q); else if (c === 's') sterren.push(q); else if (c === 'C') vlaggen.push(q); else if (c === 'V') veren.push(q); else if (c === 'T') turbos.push(q);
    else if (c === 'E' || c === 'H') { let a = x, b = x; const ok = (i) => !'#JWRUB'.includes(T(i, y)) && i >= 0 && i < B && '#JWB-'.includes(T(i, y - 1)) && T(i, y) !== '^'; while (ok(a - 1) && x - a < 7) a--; while (ok(b + 1) && b - x < 7) b++; monsters.push({ ...q, soort: c === 'E' ? 'slijm' : 'stekel', a: a + .5, b: b + .5, fase: b > a ? (x - a) / (b - a) : 0, v: c === 'E' ? 1.5 : 1.9 }); }
    else if (c === 'F') monsters.push({ ...q, soort: 'vleer', a: x + .5, b: x + .5, fase: (x * .37) % 1, v: 1 });
    else if (c === 'B') { vak.set(sl(x, y), { brok: brokken.length }); brokken.push(q); } else if (c === 'J') stralen.push({ ...q, na: (x * .43) % 1 * STRAALT }); else if (c === 'R' || c === 'U') { vak.set(sl(x, y), { kleur: c === 'U' ? 1 : 0 }); kleurB.push({ x, y, k: c === 'U' ? 1 : 0 }); } else if (c === 'W') wissels.push(q);
    else if (d && (d[0] === 'poort' || d[0] === 'brug')) { let p = poorten.find((r) => r.sein === d[1] && r.soort === d[0]); if (!p) poorten.push(p = { id: poorten.length, soort: d[0], sein: d[1], vakken: [] }); p.vakken.push([x, y]); vak.set(sl(x, y), { poort: p }); }
    else if (d && d[0] === 'lift') liften.push({ id: liften.length, x, y, b: d[1], dx: d[2], dy: d[3], sein: d[4] || 0, duur: d[5] || 3, na: d[6] || 0 });
    else if (d && d[0] === 'weeg') { const m = liften.find((l) => l.paar === d[2]); liften.push({ id: liften.length, x, y, b: d[1], paar: d[2], r: d[3], ander: m ? m.id : -1 }); if (m) m.ander = liften.length - 1; }
    else if (d) dingen.push({ ...q, id: dingen.length, soort: d[0], sein: d[1] }); }
  const plekN = (i) => [start.x + (race ? 0 : i * .8), start.y], maakF = (i) => { const [x, y] = plekN(i); return { i, x, y, vx: 0, vy: 0, kijk: 1, grond: true, lift: -1, op: -1, coyote: 0, wil: 0, los: true, staat: 0, st: 0, turbo: 0, veer: false, veilig: [x, y], ver: false, weg: false, oeps: 0, terug: 0, eind: 0, wind: false }; };
  // staat van een figuur: 0 = speelt, 1 = net geraakt, 2 = lampion die naar een ander zweeft
  let w = { t: race ? -3.2 : 0, kleur: 0, vlag: -1, fig: Array.from({ length: aantal }, (_, i) => maakF(i)), aan: dingen.map(() => 0), open: poorten.map((p) => p.soort === 'brug' ? 0 : 0), lift: liften.map((l) => ({ x: l.x, y: l.y, vx: 0, vy: 0 })), brok: brokken.map(() => 0), licht: lichtjes.map(() => 0), ster: sterren.map(() => 0), dood: monsters.map(() => 0), jacht: lv.jacht ? lv.jacht.van : 0, jachtT: 0, klaar: false };

  const vast = (x, y) => { if (x < 0 || x >= B) return 1; const c = T(x, y); if (VAST.includes(c)) return 1; const q = vak.get(sl(x, y)); if (!q) return 0; if (q.brok !== undefined) return w.brok[q.brok] < .45 ? 1 : 0; if (q.kleur !== undefined) return w.kleur % 2 === q.kleur ? 1 : 0; return q.poort.soort === 'brug' ? w.open[q.poort.id] : w.open[q.poort.id] ? 0 : 1; };
  const plank = (x, y) => T(x, y) === '-' ? y + 1 : -1, levend = (f) => !f.staat && !f.weg, raakt = (f, x, y) => f.x + BREED > x && f.x - BREED < x + 1 && f.y + HOOG > y && f.y < y + 1;
  const vrij = (f, y) => { for (let ty = Math.floor(y + .01); ty <= Math.floor(y + HOOG - .01); ty++) for (let x = Math.floor(f.x - BREED + .01); x <= Math.floor(f.x + BREED - .01); x++) if (vast(x, ty) && y < ty + .99) return false; return true; };
  // een sein is aan als er iemand op een plaat staat, of als alle hendels en sleutels ervan gepakt zijn. duo = alle platen tegelijk, daarna blijft het aan
  const sein = (n) => { let v = 0, a = 0; for (const d of dingen) if (d.sein === n) { if (d.soort === 'plaat') { if (w.aan[d.id]) return true; } else if (d.soort === 'duo') { v++; a += w.aan[d.id] > 1 ? 1 : 0; } else { v++; a += w.aan[d.id]; } } return v > 0 && a === v; };
  const spuit = (s) => { const f = ((w.t + s.na) % STRAALT + STRAALT) % STRAALT; return f < SPUIT ? 1 : f > STRAALT - .7 ? .5 : 0; };   // .5 = gaat zo
  const monsterPlek = (m) => { if (m.soort === 'vleer') return [m.x + Math.sin(w.t * .9 + m.fase * 6) * .9, m.y + Math.sin(w.t * 1.7 + m.fase * 9) * 1.3]; const l = m.b - m.a; if (l <= 0) return [m.x, m.y]; const p = ((w.t * m.v / l + m.fase) % 2 + 2) % 2; return [m.a + l * (p < 1 ? p : 2 - p), m.y]; };

  function geraakt(f) { if (f.staat || f.weg || w.klaar || f.eind) return; f.staat = 1; f.st = .8; f.vx = f.vy = 0; f.oeps++; f.lift = f.op = -1; f.turbo = 0; meld('au', f); }
  function zetNeer(f, p) { [f.x, f.y] = p; f.vx = f.vy = 0; f.staat = 0; f.grond = false; f.lift = f.op = -1; f.st = 0; }
  const vlagPlek = (f) => { const v = vlaggen[w.vlag]; return v ? [v.x + (f.i - 1) * .3, v.y] : plekN(f.i); }, lampionMag = samen && !race && !puzzel;
  function naAu(f) {
    if (f.staat === 1) { if ((f.st -= DT) > 0) return; if (lampionMag && w.fig.some((q) => q !== f && levend(q))) { f.staat = 2; f.st = 0; meld('lampion', f); return; } const vlag = !(race || puzzel); zetNeer(f, vlag ? vlagPlek(f) : f.veilig); if (vlag) f.terug++; meld('terug', f); return; }
    // lampion: zweeft naar de dichtstbijzijnde speler en komt los als die hem aanraakt
    f.st += DT; let m = null, af = 1e9; for (const q of w.fig) if (q !== f && levend(q)) { const a = Math.hypot(q.x - f.x, q.y - f.y); if (a < af) { af = a; m = q; } } if (!m) { zetNeer(f, vlagPlek(f)); f.terug++; meld('terug', f); return; }
    if (m.grond || f.hang === undefined || Math.abs(m.y - f.hang) > 4) f.hang = m.y;   // blijft hangen als de ander springt, anders vlucht hij weg
    const wx = m.x - m.kijk * .5 + (f.i - 1.5) * .25, wy = f.hang + 2.3 + .2 * Math.sin(w.t * 3 + f.i), d = Math.hypot(wx - f.x, wy - f.y), v = Math.min(d * 3, 5 + d * .5); if (d > .02) { f.x += (wx - f.x) / d * v * DT; f.y += (wy - f.y) / d * v * DT; } f.vx = f.vy = 0; f.kijk = m.kijk;
    if (f.st > .7 && Math.abs(m.x - f.x) < 1.1 && Math.abs(m.y - f.y) < 1.35 && !m.grond) { zetNeer(f, [m.x, m.y]); if (!vrij(f, f.y)) f.y = m.y; f.vy = 6; meld('vrij', f); }
  }
  // zelf een lampion worden, als je de anderen niet bijhoudt
  function word(f) { if (lampionMag && levend(f) && w.fig.some((q) => q !== f && levend(q))) { f.staat = 2; f.st = 0; f.lift = f.op = -1; meld('lampion', f); return true; } return false; }

  function loop(f, inv) {
    if (f.weg) return; if (f.staat) return naAu(f); if (race && w.t < 0) inv = {}; if (f.eind) inv = { x: Math.max(0, 1 - (w.t - f.eind) * 1.5) };
    const x = klem(inv.x || 0, -1, 1), top = f.turbo > 0 ? LOOP * 1.65 : LOOP, wil = Math.abs(x) > .15 ? Math.sign(x) * Math.min(1, .35 + Math.abs(x) * .9) * top : 0, rem = f.grond ? 62 : 36; f.turbo -= DT; f.vx += klem(wil - f.vx, -rem * DT, rem * DT); if (wil) f.kijk = Math.sign(wil);
    f.wil = inv.tik ? .13 : f.wil - DT; f.coyote = f.grond ? .1 : f.coyote - DT; if (f.wil > 0 && f.coyote > 0) { f.vy = SPRONG; f.grond = false; f.lift = f.op = -1; f.coyote = f.wil = 0; f.veer = false; meld('sprong', f); }
    // mee met een lift of met wie er onder je staat
    if (f.lift >= 0) { const l = w.lift[f.lift]; f.x += l.vx * DT; f.y = l.y; if (!vrij(f, f.y)) { f.lift = -1; if (l.vx) f.x -= l.vx * DT; } } if (f.op >= 0) { const o = w.fig[f.op]; f.x += (o.vx + (o.lift >= 0 ? w.lift[o.lift].vx : 0)) * DT; f.y = o.y + HOOG; if (!vrij(f, f.y)) f.op = -1; }
    f.x += f.vx * DT; for (let ty = Math.floor(f.y + .01); ty <= Math.floor(f.y + HOOG - .01); ty++) { const kx = Math.floor(f.x + Math.sign(f.vx) * BREED); if (!f.vx || !vast(kx, ty) || f.y >= ty + .99) continue; f.x = f.vx > 0 ? kx - BREED - .001 : kx + 1 + BREED + .001; f.vx = 0; }
    f.wind = false; if (T(Math.floor(f.x), Math.floor(f.y + .6)) === 'w') { f.wind = true; f.vy = Math.min(f.vy + 70 * DT, Math.max(f.vy, 6.5)); f.lift = f.op = -1; }
    if (f.lift >= 0) { const l = w.lift[f.lift]; if (f.x + BREED > l.x && f.x - BREED < l.x + liften[f.lift].b) { f.vy = 0; f.grond = true; return raak(f); } f.lift = -1; }
    if (f.op >= 0) { const o = w.fig[f.op]; if (levend(o) && Math.abs(o.x - f.x) < BREED * 2.1) { f.vy = 0; f.grond = true; return raak(f); } f.op = -1; }
    const was = f.y, vy0 = f.vy; f.vy = Math.max(-17, f.vy - (f.vy > 0 && !inv.vast && !f.veer ? ZWLOS : ZW) * DT); f.y += f.vy * DT; f.grond = false; const x0 = Math.floor(f.x - BREED + .01), x1 = Math.floor(f.x + BREED - .01);
    if (f.vy > 0) { const ty = Math.floor(f.y + HOOG); for (let tx = x0; tx <= x1; tx++) if (vast(tx, ty)) { f.y = ty - HOOG - .001; f.vy = 0; if (T(tx, ty) === 'W') kleur(tx, ty); break; } }
    else { let op = -9, li = -1, fi = -1; for (let ty = Math.floor(was + .01); ty >= Math.floor(f.y - .01); ty--) for (let tx = x0; tx <= x1; tx++) { const p = plank(tx, ty); if (vast(tx, ty) && f.y <= ty + 1 && was >= ty + .7) op = Math.max(op, ty + 1); if (p > 0 && f.y <= p && was >= p - .02) op = Math.max(op, p); }
      liften.forEach((d, i) => { const l = w.lift[i]; if (f.x + BREED > l.x && f.x - BREED < l.x + d.b && f.y <= l.y && was >= l.y - .12 - Math.max(0, l.vy) * DT * 2 && l.y >= op) { op = l.y; li = i; } });
      if (!race) for (const o of w.fig) if (o !== f && levend(o) && o.op !== f.i && Math.abs(o.x - f.x) < BREED * 1.9 && f.y <= o.y + HOOG && was >= o.y + HOOG - .16 - Math.max(0, o.vy) * DT * 2 && o.y + HOOG >= op) { op = o.y + HOOG; fi = o.i; li = -1; }
      if (op > -9) { f.y = op; f.vy = 0; f.grond = true; f.lift = li; f.op = fi; f.veer = false; if (vy0 < -5) meld('land', f); if (li < 0 && fi < 0) for (let tx = x0; tx <= x1; tx++) { const q = vak.get(sl(tx, op - 1)); if (q && q.brok !== undefined && !w.brok[q.brok]) { w.brok[q.brok] = .001; meld('brok', brokken[q.brok]); } } } }
    raak(f);
  }
  function kleur() { if (w.t - (w.kleurT || -9) < .35) return; w.kleurT = w.t; w.kleur++; meld('kleur', { x: 0, y: 0 }); }
  // alles waar je tegenaan loopt
  function raak(f) {
    const kx = Math.floor(f.x), ky = Math.floor(f.y + .02), c = T(kx, ky); if (f.y < -1.6 || c === '~' && f.y < ky + NAT || c === '^' && f.y < ky + .45) return geraakt(f);
    if (!vrij(f, f.y)) { const op = Math.floor(f.y) + 1; if (op - f.y < 1.01 && vrij(f, op)) f.y = op; else return geraakt(f); }   // een blok dat net op jouw plek verschijnt duwt je omhoog
    for (const s of stralen) if (Math.abs(f.x - s.x) < .62 && f.y < s.y + 1 + STRAAL && f.y + HOOG > s.y + 1 && spuit(s) === 1) return geraakt(f);
    if (lv.jacht && (lv.jacht.as === 'x' ? f.x < w.jacht : f.y + .4 < w.jacht)) return geraakt(f);
    monsters.forEach((m, i) => { if (w.dood[i] || f.staat) return; const [mx, my] = monsterPlek(m), dy = f.y - my; if (Math.abs(f.x - mx) > .74 || dy > .85 || dy < -HOOG + .12) return; if (m.soort !== 'stekel' && f.vy < 0 && dy > .22 || m.soort !== 'stekel' && f.vy < -3 && dy > 0) { w.dood[i] = 1; f.vy = inv0.vast ? 12.4 : 9; f.veer = true; f.grond = false; meld('plet', { x: mx, y: my, i }); } else if (w.t > (f.sterk || 0)) geraakt(f); }); if (f.staat) return;
    for (const v of veren) if (f.vy <= 0 && Math.abs(f.x - v.x) < .7 && f.y < v.y + .5 && f.y > v.y - .1) { f.vy = VEER; f.veer = true; f.grond = false; f.y = v.y + .5; f.lift = f.op = -1; meld('veer', v); }
    for (const v of turbos) if (Math.abs(f.x - v.x) < .6 && Math.abs(f.y - v.y) < .6 && f.turbo < .7) { if (f.turbo <= 0) meld('turbo', f); f.turbo = .95; f.vx = Math.sign(f.vx || 1) * LOOP * 1.65; }
    if (f.grond && f.lift < 0 && f.op < 0 && T(kx, ky - 1) === '#' && Math.abs(f.y - ky) < .02 && ![-1, 0, 1].some((q) => '~^'.includes(T(kx + q, ky)) || T(kx + q, ky - 1) === 'J')) f.veilig = [kx + .5, ky];
    lichtjes.forEach((l, i) => { if (!w.licht[i] && Math.abs(l.x - f.x) < .72 && Math.abs(l.y + .5 - f.y - .65) < 1) { w.licht[i] = 1; meld('licht', l); } }); sterren.forEach((l, i) => { if (!w.ster[i] && Math.abs(l.x - f.x) < .8 && Math.abs(l.y + .5 - f.y - .65) < 1.05) { w.ster[i] = 1; meld('ster', l); } });
    vlaggen.forEach((v, i) => { if (i > w.vlag && Math.abs(v.x - f.x) < 1 && Math.abs(v.y - f.y) < 2) { w.vlag = i; meld('vlag', v); } });
    for (const d of dingen) if (!AF[d.soort] && !w.aan[d.id] && Math.abs(d.x - f.x) < .7 && Math.abs(d.y + .4 - f.y - .6) < 1) { w.aan[d.id] = 1; meld(d.soort, d); }
    if (race && !f.eind && f.x > doel.x) { f.eind = Math.max(.01, w.t); meld('finish', f); }
  }

  let samenT = 0, inv0 = {};
  // de lift staat op de klok (sein 0) of gaat heen zolang zijn sein aan is. Een weegschaal zakt aan de zware kant
  function stapWereld() {
    w.t += DT; for (const d of dingen) if (AF[d.soort]) { const op = w.fig.some((f) => levend(f) && f.grond && Math.abs(f.x - d.x) < .75 && Math.abs(f.y - d.y) < .3) ? 1 : 0; if (w.aan[d.id] > 1) continue; if (op !== w.aan[d.id]) { w.aan[d.id] = op; meld('plaat', d); } }
    for (const d of dingen) if (d.soort === 'duo' && w.aan[d.id] === 1 && dingen.every((q) => q.soort !== 'duo' || q.sein !== d.sein || w.aan[q.id])) dingen.forEach((q) => { if (q.soort === 'duo' && q.sein === d.sein) w.aan[q.id] = 2; });
    for (const p of poorten) { const op = sein(p.sein) ? 1 : 0, dichtGaat = p.soort === 'brug' ? op : !op; if (op !== w.open[p.id] && !(dichtGaat && w.fig.some((f) => levend(f) && p.vakken.some(([x, y]) => raakt(f, x, y))))) { w.open[p.id] = op; meld('poort', p); } }
    liften.forEach((d, i) => { const l = w.lift[i], ox = l.x, oy = l.y; if (d.paar !== undefined) { const g = (k) => w.fig.reduce((a, f) => a + (levend(f) && (f.lift === k || f.op >= 0 && w.fig[f.op].lift === k) ? 1 : 0), 0), s = Math.sign(g(d.ander) - g(i)); l.y += klem(d.y + s * d.r - l.y, -1.9 * DT, 1.9 * DT); } else if (d.sein) { const k = sein(d.sein) ? 1 : 0, lang = Math.hypot(d.dx, d.dy) || 1; l.x += klem(d.x + d.dx * k - l.x, -2.7 * DT * Math.abs(d.dx) / lang, 2.7 * DT * Math.abs(d.dx) / lang); l.y += klem(d.y + d.dy * k - l.y, -2.7 * DT * Math.abs(d.dy) / lang, 2.7 * DT * Math.abs(d.dy) / lang); } else { const k = golf(w.t / d.duur + d.na); l.x = d.x + d.dx * k; l.y = d.y + d.dy * k; } l.vx = (l.x - ox) / DT; l.vy = (l.y - oy) / DT; });
    w.brok.forEach((b, i) => { if (!b) return; b += DT; if (b > 3.4 && !w.fig.some((f) => levend(f) && raakt(f, brokken[i].x - .5, brokken[i].y))) b = 0; w.brok[i] = b; });
  }
  // de achtervolger: iets sneller als hij ver achter raakt. Alleen de gastheer rekent hem uit, de rest krijgt hem door
  let terugWas = 0; function stapJacht() {
    const j = lv.jacht; if (!j || w.klaar) return; const som = w.fig.reduce((a, f) => a + f.terug, 0), as = j.as; if (som !== terugWas) { terugWas = som; const v = vlaggen[w.vlag]; w.jacht = v ? (as === 'x' ? v.x : v.y) - j.gat : j.van; w.jachtT = 0; return; }
    const l = w.fig.filter(levend); if (!l.length) return; if (!w.jachtT && !l.some((f) => as === 'x' ? f.x > start.x + 2.5 : f.y > start.y + 1.5) && w.vlag < 0) return; w.jachtT += DT; if (w.jachtT < 1) return; const af = Math.min(...l.map((f) => as === 'x' ? f.x : f.y)) - w.jacht; w.jacht += j.v * klem(af / j.ruim, 1, 2.2) * DT;
  }
  // inv = per figuur { x, tik, vast }. Een figuur met ver = true wordt door een andere telefoon gestuurd
  function stap(inv, { jacht = true } = {}) {
    if (w.klaar) return; stapWereld(); if (jacht) stapJacht(); w.fig.forEach((f, i) => { if (f.ver) return; inv0 = inv[i] || {}; loop(f, inv0); });
    const mee = w.fig.filter((f) => !f.weg); if (!race) { const er = (f) => doel && levend(f) && f.grond && Math.abs(f.x - doel.x) < 2.2 && Math.abs(f.y - doel.y) < 1.2; samenT = mee.some(er) && mee.every((f) => er(f) || lampionMag && f.staat === 2) ? samenT + DT : 0; }
  }
  return { lv, nr, B, H, T, race, puzzel, start, doel, dingen, lichtjes, sterren, vlaggen, monsters, liften, poorten, brokken, stralen, kleurB, wissels, veren, turbos, vast, vrij, sein, spuit, monsterPlek, levend, stap, word, geraakt, meld, plank, get w() { return w; }, set w(q) { w = q; terugWas = w.fig.reduce((a, f) => a + f.terug, 0); }, get samen() { return samenT; }, eind() { w.klaar = true; } };
}

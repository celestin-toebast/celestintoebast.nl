// Vonk en Vloed, de regels zonder beeld: levels, lopen en springen, en alles wat reageert op vuur, water of gewicht.
// Eén vakje is 1 meter, y omhoog. Figuur 0 = Vonk (vuur), figuur 1 = Vloed (water). Rekent in vaste stapjes, dus overal hetzelfde.
// Vaste tekens: # steen, - houten plank (van onderaf erdoor), L lava, W water, v vlammen, w waterval, I ijs, D doornen, z zaadje, b blad, q lelieblad, K ketel, s ster, X lantaarn, V en O = start.
// Per level in d: letter -> [soort, sein]. fakkel (Vonk) en kom (Vloed) blijven aan, rad (Vloed) even, plaat zolang er iemand op staat. Een poort of lift met hetzelfde sein reageert daarop.
const L = (naam, zin, kaart, d = {}, liften = []) => ({ naam, zin, kaart: kaart.split('\n').filter(Boolean), d, liften });
export const LEVELS = [
  L('De eerste vlam', 'Lava en vlammen zijn voor Vonk, water is voor Vloed. Zet samen de poort open.', `
############
#   s G    #
# X   G    #
#######    #
#     w    #
#  s  w  --#
# k   w    #
########   #
#    v     #
#    v    -#
# f  v     #
#########  #
#   s      #
#         -#
#VO        #
###LL##WW###
############`, { f: ['fakkel', 1], k: ['kom', 1], G: ['poort', 1] }),
  L('IJs en zaadjes', 'Vonk smelt ijs en doornen. Vloed laat zaadjes groeien.', `
############
#       s  #
#  X       #
#####DDDD  #
#          #
#     --   #
#          #
#  --      #
#          #
#-        s#
#  qqq  z  #
##WWWWW##  #
#         b#
#  I       #
#  I     b #
#VOI  s z  #
############`),
  L('De lift', 'Sta op een plaat, dan gaat de lift voor de ander omhoog.', `
############
#          #
#   s      #
#X         #
##WW##LL#  #
#     G    #
#     G   -#
#   c G c  #
#  #########
#          #
#-         #
#    a    s#
########   #
#          #
#          #
# s        #
#          #
#VO a      #
############`, { a: ['plaat', 1], c: ['plaat', 2], G: ['poort', 2] }, [{ x: 8, b: 2, van: 1, naar: 7, sein: 1 }]),
  L('Stoom', 'Vloed vult de ketel, Vonk stookt hem op. De stoom draagt jullie omhoog.', `
############
#          #
#       s  #
#        X #
#   ########
#   #      #
#   #   s  #
#III#      #
#   #   -  #
#          #
#         -#
# K        #
####LL###  #
#          #
#          #
#          #
# s        #
#          #
#-         #
#VO      K #
############`),
  L('Het waterrad', 'Het rad draait maar even. Vloed blaast, en dan samen rennen.', `
############
#    E   s #
#    E     #
#    E   X #
#   ########
#          #
#       s  #
#          #
#          #
#     t    #
#########  #
#   s     -#
#e         #
###LLLL##  #
#      G   #
#      G  -#
#VOr   G   #
############`, { r: ['rad', 1], G: ['poort', 1], e: ['fakkel', 2], E: ['poort', 2], t: ['rad', 3] }, [{ x: 1, b: 3, van: 8, naar: 14, sein: 3 }]),
  L('De grote lantaarn', 'Jullie beginnen apart. Zet de weg voor de ander open.', `
############
#       s  #
#        X #
#   ########
#          #
#          #
#     s    #
#    -     #
#          #
#          #
# K    c   #
###WWLL##  #
#          #
#          #
#          #
#          #
#   c      #
#  #########
#b I    s  #
#  I       #
# bI       #
#  I z     #
#EE######FF#
#    ##    #
#-   ##   -#
#V f ## k O#
############`, { f: ['fakkel', 1], F: ['poort', 1], k: ['kom', 2], E: ['poort', 2], c: ['plaat', 3] }, [{ x: 9, b: 2, van: 10, naar: 16, sein: 3 }])
];

export const VUUR = 0, WATER = 1, DT = 1 / 60, HOOG = 1.3, BREED = .34, BEREIK = 3.3, STOOK = 6, SPRONG = 11.7, ZW = 26, LOOP = 5.4, NAT = .55;   // NAT = hoe hoog lava en water in hun vakje staan
const klem = (x, a, b) => Math.min(b, Math.max(a, x));

// meld(soort, ding of figuur) bij alles wat beeld of geluid nodig heeft: aan, ster, au, terug, sprong, land, blaas, klaar, plaat
export function maakLevel(nr, meld = () => {}) {
  const lv = LEVELS[nr], H = lv.kaart.length, B = lv.kaart[0].length, dingen = [], poorten = [], sterren = [], start = [], T = (x, y) => { const r = lv.kaart[H - 1 - y]; return (r && r[x]) || '#'; }; let lantaarn = null;
  const ding = (soort, x, y, meer = {}) => { const q = { id: dingen.length, soort, x: x + .5, y, aan: false, t: 0, ...meer }; dingen.push(q); return q; }, vak = new Map(), sl = (x, y) => y * 64 + x;
  // ijs en doornen: aaneengesloten vakjes smelten samen
  const groep = (x, y, c, q) => { if (T(x, y) !== c || vak.has(sl(x, y))) return; vak.set(sl(x, y), q); q.vakken.push([x, y]); groep(x + 1, y, c, q); groep(x, y + 1, c, q); groep(x - 1, y, c, q); groep(x, y - 1, c, q); };
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) { const c = T(x, y), d = lv.d[c];
    if (c === 'V') start[0] = [x + .5, y]; else if (c === 'O') start[1] = [x + .5, y]; else if (c === 's') sterren.push(ding('ster', x, y)); else if (c === 'X') lantaarn = { x: x + .5, y };
    else if ((c === 'I' || c === 'D') && !vak.has(sl(x, y))) { const q = ding('smelt', x, y, { doorn: c === 'D', vakken: [] }); groep(x, y, c, q); } else if (c === 'z') ding('zaad', x, y, { bladen: [] });
    else if (c === 'K') { let top = y + 1; while (T(x, top) !== '#') top++; ding('ketel', x, y, { vol: false, top }); }
    else if (d && d[0] === 'poort') { let p = poorten.find((q) => q.sein === d[1]); if (!p) poorten.push(p = { sein: d[1], open: false, vakken: [] }); p.vakken.push([x, y]); vak.set(sl(x, y), p); } else if (d) ding(d[0], x, y, { sein: d[1] }); }
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) if ('bq'.includes(T(x, y))) { const z = dingen.filter((q) => q.soort === 'zaad' && q.y <= y).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0], h = T(x, y) === 'b' ? 1 : .16; z.bladen.push({ x, y: y + h, laag: h < 1 }); vak.set(sl(x, y), { blad: z, h }); }
  const liften = lv.liften.map((l) => ({ ...l, y: l.van, vy: 0 })), fig = start.map(([x, y], i) => ({ i, x, y, vx: 0, vy: 0, kijk: i ? -1 : 1, grond: true, lift: -1, coyote: 0, wil: 0, blaas: 0, dood: 0, lucht: 0, stoom: false, veilig: [x, y], ver: false, oeps: 0 }));
  if (start[1][0] < 6) fig[1].kijk = 1;
  // vast = kom je er niet door. null = vrij
  const vast = (x, y) => { const c = T(x, y); if (c === '#') return 1; if (c === 'L' || c === 'W') return NAT; const q = vak.get(sl(x, y)); if (!q || q.blad) return 0; return q.vakken && !(q.soort ? q.aan : q.open) ? 1 : 0; };
  // hoogte van een plank of blad in dit vakje, waar je van bovenaf op landt
  const plank = (x, y) => { const c = T(x, y); if (c === '-') return y + 1; const q = vak.get(sl(x, y)); return q && q.blad && q.blad.t >= 1 ? y + q.h : -1; };
  const raakt = (f, x, y) => f.x + BREED > x && f.x - BREED < x + 1 && f.y + HOOG > y && f.y < y + 1;
  const sein = (n) => { let vastAan = 0, vastN = 0; for (const d of dingen) if (d.sein === n) { if (d.soort === 'plaat' || d.soort === 'rad') { if (d.aan) return true; } else { vastN++; vastAan += d.aan; } } return vastN > 0 && vastAan === vastN; };

  /* ---------- blazen: raakt vanzelf het dichtstbijzijnde ding dat bij je element past ---------- */
  const past = (f, d) => f.i === VUUR ? (d.soort === 'smelt' || d.soort === 'fakkel') && !d.aan || d.soort === 'ketel' && d.vol && !d.aan : (d.soort === 'zaad' || d.soort === 'kom') && !d.aan || d.soort === 'ketel' && !d.vol || d.soort === 'rad';
  const midden = (d, f) => d.soort === 'smelt' ? d.vakken.map(([x, y]) => [x + .5, y + .5]).sort((a, b) => Math.hypot(a[0] - f.x, a[1] - f.y - .7) - Math.hypot(b[0] - f.x, b[1] - f.y - .7))[0] : [d.x, d.y + .6];
  // geen steen ertussen
  const zicht = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4); for (let i = 1; i < n; i++) { const x = Math.floor(ax + (bx - ax) * i / n), y = Math.floor(ay + (by - ay) * i / n); if (T(x, y) === '#') return false; const q = vak.get(sl(x, y)); if (q && q.sein && !q.open) return false; } return true; };
  function doel(f) { let best = null, af = BEREIK; for (const d of dingen) { if (!past(f, d)) continue; const m = midden(d, f), a = Math.hypot(m[0] - f.x, m[1] - f.y - .7); if (a < af && zicht(f.x, f.y + .7, ...m)) { af = a; best = d; } } return best; }
  // wat = 'vuur' of 'water'. Bij de ketel is water vullen en vuur stoken; opnieuw melden kan geen kwaad
  function raak(d, i) { if (d.soort === 'ketel') { if (i === WATER) { if (d.vol) return; d.vol = true; meld('vol', d); } else { if (!d.vol) d.vol = true; if (d.aan) return; d.aan = true; meld('aan', d); } } else if (d.soort === 'rad') { d.aan = true; d.t = STOOK; meld('aan', d); } else if (!d.aan) { d.aan = true; meld(d.soort === 'ster' ? 'ster' : 'aan', d); } }
  function blaas(f) { if (f.blaas > .15 || f.dood > 0) return null; f.blaas = .5; const d = doel(f); if (d) { const m = midden(d, f); if (Math.abs(m[0] - f.x) > .2) f.kijk = Math.sign(m[0] - f.x); f.mik = m; raak(d, f.i); } else f.mik = null; meld('blaas', f); return d; }

  /* ---------- lopen ---------- */
  function vrij(f, y) { for (let ty = Math.floor(y + .01); ty <= Math.floor(y + HOOG - .01); ty++) for (let x = Math.floor(f.x - BREED + .01); x <= Math.floor(f.x + BREED - .01); x++) { const v = vast(x, ty); if (v && y < ty + v - .01) return false; } return true; }
  function loop(f, inv) {
    if (f.dood > 0) { f.dood -= DT; if (f.dood <= 0) { [f.x, f.y] = f.veilig; f.vx = f.vy = 0; f.lift = -1; f.dood = 0; meld('terug', f); } return; }
    const x = klem(inv.x || 0, -1, 1), wil = Math.abs(x) > .15 ? Math.sign(x) * Math.min(1, .35 + Math.abs(x) * .9) * LOOP : 0; f.vx += klem(wil - f.vx, -(f.grond ? 60 : 38) * DT, (f.grond ? 60 : 38) * DT); if (wil) f.kijk = Math.sign(wil);
    f.wil = inv.tik ? .13 : f.wil - DT; f.coyote = f.grond ? .1 : f.coyote - DT; if (f.wil > 0 && f.coyote > 0) { f.vy = SPRONG; f.grond = false; f.lift = -1; f.coyote = f.wil = 0; meld('sprong', f); }
    // op een lift ga je mee
    if (f.lift >= 0) { f.y = liften[f.lift].y; if (!vrij(f, f.y)) f.lift = -1; }
    f.x += f.vx * DT; for (let ty = Math.floor(f.y + .01); ty <= Math.floor(f.y + HOOG - .01); ty++) { const kx = Math.floor(f.x + Math.sign(f.vx) * BREED), v = vast(kx, ty); if (!f.vx || !v || f.y >= ty + v - .01) continue; const op = ty + v; if (f.grond && op - f.y <= .5 && vrij(f, op)) { f.y = op; continue; } f.x = f.vx > 0 ? kx - BREED - .001 : kx + 1 + BREED + .001; f.vx = 0; }
    f.stoom = false; for (const d of dingen) if (d.soort === 'ketel' && d.aan && Math.abs(f.x - d.x) < .85 && f.y < d.top - 1 && f.y > d.y - .2) { f.stoom = true; f.vy = Math.min(f.vy + 62 * DT, Math.max(f.vy, klem((d.top - 1.5 - f.y) * 4, -1, 6.5))); if (f.vy > .1) f.lift = -1; }
    if (f.lift >= 0) { const l = liften[f.lift]; if (f.x + BREED > l.x && f.x - BREED < l.x + l.b) { f.vy = 0; f.grond = true; f.lucht = 0; return element(f); } f.lift = -1; }
    const was = f.y, vy0 = f.vy; f.vy = Math.max(-15, f.vy - ZW * DT); f.y += f.vy * DT; f.grond = false; const x0 = Math.floor(f.x - BREED + .01), x1 = Math.floor(f.x + BREED - .01);
    if (f.vy > 0) { const ty = Math.floor(f.y + HOOG); for (let tx = x0; tx <= x1; tx++) if (vast(tx, ty)) { f.y = ty - HOOG - .001; f.vy = 0; break; } }
    else { let op = -1, li = -1; for (let ty = Math.floor(was + .01); ty >= Math.floor(f.y - .01); ty--) for (let tx = x0; tx <= x1; tx++) { const v = vast(tx, ty), p = plank(tx, ty); if (v && f.y <= ty + v && was >= ty + v - .3) op = Math.max(op, ty + v); if (p > 0 && f.y <= p && was >= p - .02) op = Math.max(op, p); }
      liften.forEach((l, i) => { if (f.x + BREED > l.x && f.x - BREED < l.x + l.b && f.y <= l.y && was >= l.y - .12 - Math.max(0, l.vy) * DT * 2 && l.y >= op) { op = l.y; li = i; } }); if (op >= 0) { f.y = op; f.vy = 0; f.grond = true; f.lift = li; if (vy0 < -5) meld('land', f); } }
    if (f.grond) f.lucht = 0; else f.lucht += DT; element(f);
  }
  function element(f) {
    const kx = Math.floor(f.x), ky = Math.floor(f.y + .02), kwaad = f.i === VUUR ? 'W' : 'L', wand = f.i === VUUR ? 'w' : 'v'; let au = T(kx, ky) === kwaad && f.y < ky + NAT + .05;
    for (let ty = Math.floor(f.y + .1); ty <= Math.floor(f.y + HOOG - .2); ty++) for (const x of [f.x - .15, f.x + .15]) if (T(Math.floor(x), ty) === wand) au = true;
    if (au) { f.dood = .9; f.oeps++; f.vx = f.vy = 0; return meld('au', f); }
    // veilige plek onthouden: stevige grond, met aan beide kanten geen gevaar
    if (f.grond && f.lift < 0) { const y = Math.round(f.y); if (Math.abs(f.y - y) < .01 && T(kx, y - 1) === '#' && ![-1, 0, 1].some((q) => [kwaad, wand].includes(T(kx + q, y - 1)) || T(kx + q, y) === wand)) f.veilig = [kx + .5, y]; }
    for (const s of sterren) if (!s.aan && Math.abs(s.x - f.x) < .75 && Math.abs(s.y + .5 - f.y - .65) < 1) raak(s, f.i);
  }

  /* ---------- de wereld ---------- */
  let samen = 0, klaar = false, tijd = 0;
  // inv = [{ x, tik }, ...]. Een figuur met ver = true wordt door de andere telefoon gestuurd en hier alleen neergezet
  function stap(inv) {
    if (klaar) return; tijd += DT;
    for (const d of dingen) { if (d.soort === 'plaat') { const op = fig.some((f) => !f.dood && Math.abs(f.x - d.x) < .75 && Math.abs(f.y - d.y) < .3); if (op !== d.aan) { d.aan = op; meld('plaat', d); } } else if (d.soort === 'rad' && d.aan) { d.t -= DT; if (d.t <= 0) { d.aan = false; meld('uit', d); } } else if (d.soort === 'zaad' && d.aan) d.t = Math.min(1, d.t + DT * 1.4); }
    for (const p of poorten) { const op = sein(p.sein); if (op !== p.open && (op || !fig.some((f) => p.vakken.some(([x, y]) => raakt(f, x, y))))) { p.open = op; meld('poort', p); } }
    for (const l of liften) { const doelY = sein(l.sein) ? l.naar : l.van, oud = l.y; l.y += klem(doelY - l.y, -2.6 * DT, 2.6 * DT); l.vy = (l.y - oud) / DT; }
    fig.forEach((f, i) => { f.blaas = Math.max(0, f.blaas - DT); if (!f.ver) loop(f, inv[i] || {}); });
    samen = fig.every((f) => !f.dood && f.grond && Math.abs(f.x - lantaarn.x) < 1.7 && Math.abs(f.y - lantaarn.y) < .5) ? samen + DT : 0;
  }
  return { lv, nr, B, H, T, dingen, poorten, liften, sterren, lantaarn, fig, start, stap, blaas, doel, raak, sein, vrij, get samen() { return samen; }, get tijd() { return tijd; }, get klaar() { return klaar; }, eind() { if (!klaar) { klaar = true; meld('klaar'); } } };
}

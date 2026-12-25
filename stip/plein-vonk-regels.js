// Vonk en Vloed, de regels zonder beeld: levels, lopen en springen, en alles wat reageert op vuur, water of gewicht.
// Eén vakje is 1 meter, y omhoog. Figuur 0 = Vonk (vuur), figuur 1 = Vloed (water). Rekent in vaste stapjes, dus overal hetzelfde.
// Vanaf level 7 brengt elk level iets nieuws: B brokkeltegel, C kanon, en via extra: koel (Vloed maakt lava hard), boks (springen op de ander), damp (Vonk maakt van water een wolk), bad (het water stijgt, met een vlot), stook = hoe lang een rad draait.
// Vaste tekens: # steen, - houten plank (van onderaf erdoor), L lava, W water, v vlammen, w waterval, I ijs, D doornen, z zaadje, b blad, q lelieblad, K ketel, s ster, X lantaarn, V en O = start.
// Per level in d: letter -> [soort, sein]. fakkel (Vonk) en kom (Vloed) blijven aan, rad (Vloed) even, plaat zolang er iemand op staat. Een poort of lift met hetzelfde sein reageert daarop.
const L = (naam, zin, kaart, d = {}, liften = [], extra = {}) => ({ naam, zin, kaart: kaart.split('\n').filter(Boolean), d, liften, ...extra });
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
############`, { f: ['fakkel', 1], F: ['poort', 1], k: ['kom', 2], E: ['poort', 2], c: ['plaat', 3] }, [{ x: 9, b: 2, van: 10, naar: 16, sein: 3 }]),
  L('Zwarte steen', 'Vloed blaast lava koud. Even kun je eroverheen, dan wordt het weer heet.', `
############
#          #
#X   s     #
###LLLLL#  #
#         -#
#    a  Gk #
#  #L#LL####
#-         #
#   s      #
##LLL#LL#  #
#         -#
#VO   s    #
####LLLLL###
############`, { a: ['plaat', 1], k: ['kom', 1], G: ['poort', 1] }, [], { koel: true }),
  L('Brokkeltegels', 'Blijf niet staan: deze tegels breken onder je voeten.', `
############
#   G      #
#   G    s #
#X fG     a#
#####BB  ###
#       -  #
#          #
#    sBB   #
#  BB      #
#          #
##BBBBBB#  #
#          #
#        - #
#VO        #
####BBBBB###
####s    ###
#####LWWW###
############`, { a: ['plaat', 1], f: ['fakkel', 1], G: ['poort', 1] }),
  L('Haasje-over', 'Spring op het hoofd van de ander, dan veer je extra hoog.', `
############
#  s       #
#          #
#      r X #
#     ######
#s v       #
#  v       #
#a v       #
######     #
#          #
#          #
#s       c #
#    #######
#    #######
#    #######
#VO  #######
############`, { c: ['plaat', 1], a: ['plaat', 2], r: ['rad', 3] }, [{ x: 3, b: 2, van: 1, naar: 5, sein: 1 }, { x: 9, b: 2, van: 5, naar: 9, sein: 2 }, { x: 4, b: 2, van: 9, naar: 13, sein: 3 }], { boks: true }),
  L('Wolkjes', 'Vonk maakt van water een wolk. Stap erop, hij stijgt op.', `
############
#          #
#        X #
#       ####
#    ##    #
#s   G     #
#    G     #
#    G     #
##WWW##    #
#         s#
#          #
#          #
#s         #
###     #WW#
# w     ####
# w     ####
#kwVO   ####
#####WWW####
############`, { k: ['kom', 1], G: ['poort', 1] }, [], { damp: true }),
  L('Het kanon', 'Ga in het kanon staan. Vonk steekt de lont aan.', `
############
#s         #
#          #
#   r X    #
#  ######  #
#        ww#
#        ww#
#          #
#          #
#     s  C #
#   ########
#          #
#III       #
#          #
#          #
# C     s  #
####   #####
#          #
#          #
#          #
#          #
#VO  C     #
############`, { r: ['rad', 1] }, [{ x: 1, b: 2, van: 13, naar: 19, sein: 1 }]),
  L('Het grote bad', 'De kraan laat het water stijgen. Vonk blijft op het vlot, Vloed zwemt. Daarna knallen!', `
############
#          #
#          #
#X         #
###LL#WW   #
#          #
#          #
#          #
#s      C  #
#IIIIII#####
#         s#
#          #
#          #
#       t  #
#       ####
#       ####
#s      ####
#       ####
#       ####
#       ####
#rVO    ####
############`, { r: ['rad', 1], t: ['rad', 2] }, [{ x: 2, b: 4, van: 1, naar: 8, naar2: 13, sein: 1, sein2: 2, v: 1.9 }], { bad: 0, stook: 10 })
];

export const VUUR = 0, WATER = 1, DT = 1 / 60, HOOG = 1.3, BREED = .34, BEREIK = 3.3, STOOK = 6, SPRONG = 11.7, ZW = 26, LOOP = 5.4, NAT = .55, KOEL = 4.5, DAMP = 7.5, LONT = 1.4, SCHOT = 19, BOKS = 13.2, HEEL = 2.6;   // NAT = hoe hoog lava en water in hun vakje staan
const klem = (x, a, b) => Math.min(b, Math.max(a, x));

// meld(soort, ding of figuur) bij alles wat beeld of geluid nodig heeft: aan, uit, ster, au, terug, sprong, land, blaas, klaar, plaat, boks, schot, kraak, brak, heel
export function maakLevel(nr, meld = () => {}) {
  const lv = LEVELS[nr], H = lv.kaart.length, B = lv.kaart[0].length, dingen = [], poorten = [], sterren = [], start = [], T = (x, y) => { const r = lv.kaart[H - 1 - y]; return (r && r[x]) || '#'; }; let lantaarn = null;
  const ding = (soort, x, y, meer = {}) => { const q = { id: dingen.length, soort, x: x + .5, y, aan: false, t: 0, ...meer }; dingen.push(q); return q; }, vak = new Map(), sl = (x, y) => y * 64 + x;
  // ijs en doornen: aaneengesloten vakjes smelten samen
  const groep = (x, y, c, q) => { if (T(x, y) !== c || vak.has(sl(x, y))) return; vak.set(sl(x, y), q); q.vakken.push([x, y]); groep(x + 1, y, c, q); groep(x, y + 1, c, q); groep(x - 1, y, c, q); groep(x, y - 1, c, q); };
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) { const c = T(x, y), d = lv.d[c];
    if (c === 'V') start[0] = [x + .5, y]; else if (c === 'O') start[1] = [x + .5, y]; else if (c === 's') sterren.push(ding('ster', x, y)); else if (c === 'X') lantaarn = { x: x + .5, y };
    else if ((c === 'I' || c === 'D') && !vak.has(sl(x, y))) { const q = ding('smelt', x, y, { doorn: c === 'D', vakken: [] }); groep(x, y, c, q); } else if (c === 'z') ding('zaad', x, y, { bladen: [] });
    else if (c === 'B') { const q = ding('brokkel', x, y, { vakken: [[x, y]], kapot: 0 }); vak.set(sl(x, y), q); } else if (c === 'C') ding('kanon', x, y);
    else if ((c === 'L' && lv.koel || c === 'W' && lv.damp) && T(x - 1, y) !== c) { let n = 1; while (T(x + n, y) === c) n++; const q = ding(c === 'L' ? 'lava' : 'damp', x, y, { x: x + n / 2, b: n, x0: x }); for (let i = 0; i < n; i++) vak.set(sl(x + i, y), { plas: q }); }
    else if (c === 'K') { let top = y + 1; while (T(x, top) !== '#') top++; ding('ketel', x, y, { vol: false, top }); }
    else if (d && d[0] === 'poort') { let p = poorten.find((q) => q.sein === d[1]); if (!p) poorten.push(p = { sein: d[1], open: false, vakken: [] }); p.vakken.push([x, y]); vak.set(sl(x, y), p); } else if (d) ding(d[0], x, y, { sein: d[1] }); }
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) if ('bq'.includes(T(x, y))) { const z = dingen.filter((q) => q.soort === 'zaad' && q.y <= y).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0], h = T(x, y) === 'b' ? 1 : .16; z.bladen.push({ x, y: y + h, laag: h < 1 }); vak.set(sl(x, y), { blad: z, h }); }
  const liften = lv.liften.map((l) => ({ ...l, y: l.van, vy: 0 })); for (const d of dingen) if (d.soort === 'damp') liften.push({ x: d.x0, b: d.b, van: d.y + 1, naar: d.y + 6, y: d.y + 1, vy: 0, wolk: d, weg: true });
  const fig = start.map(([x, y], i) => ({ i, x, y, vx: 0, vy: 0, kijk: i ? -1 : 1, grond: true, lift: -1, coyote: 0, wil: 0, blaas: 0, dood: 0, lucht: 0, stoom: false, veilig: [x, y], ver: false, oeps: 0, nat: false, schot: 0 }));
  if (start[1][0] < 6) fig[1].kijk = 1;
  // vast = kom je er niet door. null = vrij
  const vast = (x, y) => { const c = T(x, y); if (c === '#') return 1; if (c === 'L' || c === 'W') return NAT; const q = vak.get(sl(x, y)); if (!q || q.blad || q.plas) return 0; return q.vakken && !(q.soort ? q.aan : q.open) ? 1 : 0; };
  // hoogte van een plank of blad in dit vakje, waar je van bovenaf op landt
  const plank = (x, y) => { const c = T(x, y); if (c === '-') return y + 1; const q = vak.get(sl(x, y)); return q && q.blad && q.blad.t >= 1 ? y + q.h : -1; };
  const raakt = (f, x, y) => f.x + BREED > x && f.x - BREED < x + 1 && f.y + HOOG > y && f.y < y + 1;
  const sein = (n) => { let vastAan = 0, vastN = 0; for (const d of dingen) if (d.sein === n) { if (d.soort === 'plaat' || d.soort === 'rad') { if (d.aan) return true; } else { vastN++; vastAan += d.aan; } } return vastN > 0 && vastAan === vastN; };

  /* ---------- blazen: raakt vanzelf het dichtstbijzijnde ding dat bij je element past ---------- */
  const past = (f, d) => f.i === VUUR ? (d.soort === 'smelt' || d.soort === 'fakkel') && !d.aan || (d.soort === 'ketel' && d.vol || d.soort === 'damp' || d.soort === 'kanon') && !d.aan : (d.soort === 'zaad' || d.soort === 'kom') && !d.aan || d.soort === 'ketel' && !d.vol || d.soort === 'rad' || d.soort === 'lava' && d.t < KOEL - 1;
  const midden = (d, f) => d.soort === 'smelt' ? d.vakken.map(([x, y]) => [x + .5, y + .5]).sort((a, b) => Math.hypot(a[0] - f.x, a[1] - f.y - .7) - Math.hypot(b[0] - f.x, b[1] - f.y - .7))[0] : d.b ? [klem(f.x, d.x0 + .5, d.x0 + d.b - .5), d.y + 1] : [d.x, d.y + .6];
  // geen steen ertussen
  const zicht = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4); for (let i = 1; i < n; i++) { const x = Math.floor(ax + (bx - ax) * i / n), y = Math.floor(ay + (by - ay) * i / n); if (T(x, y) === '#') return false; const q = vak.get(sl(x, y)); if (q && (q.sein && !q.open || q.soort === 'brokkel' && !q.aan)) return false; } return true; };
  function doel(f) { let best = null, af = BEREIK; for (const d of dingen) { if (!past(f, d)) continue; const m = midden(d, f), a = Math.hypot(m[0] - f.x, m[1] - f.y - .7); if (a < af && zicht(f.x, f.y + .7, ...m)) { af = a; best = d; } } return best; }
  const duur = { rad: lv.stook || STOOK, lava: KOEL, damp: DAMP, kanon: LONT };   // deze gaan vanzelf weer uit
  // wat = 'vuur' of 'water'. Bij de ketel is water vullen en vuur stoken; opnieuw melden kan geen kwaad
  function raak(d, i) { if (d.soort === 'ketel') { if (i === WATER) { if (d.vol) return; d.vol = true; meld('vol', d); } else { if (!d.vol) d.vol = true; if (d.aan) return; d.aan = true; meld('aan', d); } } else if (duur[d.soort]) { d.aan = true; d.t = duur[d.soort]; meld('aan', d); } else if (!d.aan) { d.aan = true; meld(d.soort === 'ster' ? 'ster' : 'aan', d); } }
  function blaas(f) { if (f.blaas > .15 || f.dood > 0) return null; f.blaas = .5; const d = doel(f); if (d) { const m = midden(d, f); if (Math.abs(m[0] - f.x) > .2) f.kijk = Math.sign(m[0] - f.x); f.mik = m; raak(d, f.i); } else f.mik = null; meld('blaas', f); return d; }

  /* ---------- lopen ---------- */
  function vrij(f, y, fx = f.x) { for (let ty = Math.floor(y + .01); ty <= Math.floor(y + HOOG - .01); ty++) for (let x = Math.floor(fx - BREED + .01); x <= Math.floor(fx + BREED - .01); x++) { const v = vast(x, ty); if (v && y < ty + v - .01) return false; } return true; }
  function loop(f, inv) {
    if (f.dood > 0) { f.dood -= DT; if (f.dood <= 0) { [f.x, f.y] = f.veilig; if (lv.bad !== undefined && f.i === VUUR && diep(f.x, f.y) > 0) { const l = liften[lv.bad]; f.x = l.x + l.b / 2; f.y = l.y; } f.vx = f.vy = 0; f.lift = -1; f.dood = 0; meld('terug', f); } return; }
    const x = klem(inv.x || 0, -1, 1), wil = Math.abs(x) > .15 ? Math.sign(x) * Math.min(1, .35 + Math.abs(x) * .9) * LOOP : 0; f.vx += klem(wil - f.vx, -(f.grond ? 60 : 38) * DT, (f.grond ? 60 : 38) * DT); if (wil) f.kijk = Math.sign(wil);
    // een tik net te vroeg telt nog mee, en net over een rand mag je nog springen. In diep water zwemt Vloed: elke tik is een slag
    f.nat = f.i === WATER && diep(f.x, f.y) > .75; f.wil = inv.tik ? .17 : f.wil - DT; f.coyote = f.grond || f.nat ? .14 : f.coyote - DT; if (f.wil > 0 && f.coyote > 0) { f.vy = f.nat && !f.grond ? 8.4 : SPRONG; f.grond = false; f.lift = -1; f.coyote = f.wil = 0; meld('sprong', f); }
    // op een lift ga je mee
    if (f.lift >= 0 && liften[f.lift].weg) f.lift = -1; if (f.lift >= 0) { f.y = liften[f.lift].y; if (!vrij(f, f.y)) f.lift = -1; }
    // een voet net op de rand trekt je erop
    f.x += f.vx * DT; for (let ty = Math.floor(f.y + .01); ty <= Math.floor(f.y + HOOG - .01); ty++) { const kx = Math.floor(f.x + Math.sign(f.vx) * BREED), v = vast(kx, ty); if (!f.vx || !v || f.y >= ty + v - .01) continue; const op = ty + v; if (op - f.y <= (f.grond ? .5 : f.vy < 5 && wil * f.vx > 0 ? .28 : 0) && vrij(f, op)) { f.y = op; if (!f.grond) f.vy = Math.max(0, f.vy); continue; } f.x = f.vx > 0 ? kx - BREED - .001 : kx + 1 + BREED + .001; f.vx = 0; }
    f.stoom = false; for (const d of dingen) if (d.soort === 'ketel' && d.aan && Math.abs(f.x - d.x) < .85 && f.y < d.top - 1 && f.y > d.y - .2) { f.stoom = true; f.vy = Math.min(f.vy + 62 * DT, Math.max(f.vy, klem((d.top - 1.5 - f.y) * 4, -1, 6.5))); if (f.vy > .1) f.lift = -1; }
    if (f.lift >= 0) { const l = liften[f.lift]; if (f.x + BREED > l.x && f.x - BREED < l.x + l.b) { f.vy = 0; f.grond = true; f.lucht = 0; return element(f); } f.lift = -1; }
    const was = f.y, vy0 = f.vy; f.vy = f.nat ? Math.max(-3, f.vy - (f.vy < -1 ? 4 : 13) * DT) : Math.max(-15, f.vy - ZW * DT); f.y += f.vy * DT; f.grond = false; const x0 = Math.floor(f.x - BREED + .01), x1 = Math.floor(f.x + BREED - .01);
    if (f.vy > 0) { const ty = Math.floor(f.y + HOOG); for (let tx = x0; tx <= x1; tx++) if (vast(tx, ty)) { const opzij = [.1, .2, .3].flatMap((d) => [d, -d]).find((d) => vrij(f, f.y, f.x + d)); if (opzij) { f.x += opzij; break; } f.y = ty - HOOG - .001; f.vy = 0; const q = vak.get(sl(tx, ty)); if (q && q.soort === 'brokkel' && !q.aan && !(q.t > 0 && q.t < .12)) { q.t = .12; meld('kraak', q); } break; } }   // net met je hoofd tegen een hoek: je glijdt erlangs. Een brokkeltegel stoot je van onderaf stuk
    else { let op = -1, li = -1; for (let ty = Math.floor(was + .01); ty >= Math.floor(f.y - .01); ty--) for (let tx = x0; tx <= x1; tx++) { const v = vast(tx, ty), p = plank(tx, ty); if (v && f.y <= ty + v && was >= ty + v - .3) op = Math.max(op, ty + v); if (p > 0 && f.y <= p && was >= p - .02) op = Math.max(op, p); }
      liften.forEach((l, i) => { if (!l.weg && f.x + BREED > l.x && f.x - BREED < l.x + l.b && f.y <= l.y && was >= l.y - .12 - Math.max(0, l.vy) * DT * 2 && l.y >= op) { op = l.y; li = i; } }); const o = fig[1 - f.i]; if (lv.boks && vy0 < -2 && o.grond && !o.dood && Math.abs(o.x - f.x) < .8 && was >= o.y + HOOG - .25 && f.y <= o.y + HOOG && o.y + HOOG > op) { f.vy = BOKS; f.y = o.y + HOOG; meld('boks', f); return element(f); }
      if (op >= 0) { f.y = op; f.vy = 0; f.grond = true; f.lift = li; if (vy0 < -5) meld('land', f); } }
    if (f.grond) f.lucht = 0; else f.lucht += DT; element(f);
  }
  const koud = (x, y) => { const q = vak.get(sl(x, y)); return !!(q && q.plas && q.plas.aan); };
  // hoe diep sta je in het grote bad? Het water staat net onder het vlot
  const peil = () => lv.bad === undefined ? -9 : liften[lv.bad].y - .12, diep = (x, y) => lv.bad === undefined || liften[lv.bad].y < liften[lv.bad].van + .05 ? 0 : peil() - y;
  function element(f) {
    const kx = Math.floor(f.x), ky = Math.floor(f.y + .02), kwaad = f.i === VUUR ? 'W' : 'L', wand = f.i === VUUR ? 'w' : 'v'; let au = T(kx, ky) === kwaad && f.y < ky + NAT + .05 && !(kwaad === 'L' && koud(kx, ky)); if (f.i === VUUR && f.lift !== lv.bad && diep(f.x, f.y) > .12) au = true;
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
    for (const d of dingen) { if (d.soort === 'plaat') { const op = fig.some((f) => !f.dood && Math.abs(f.x - d.x) < .75 && Math.abs(f.y - d.y) < .3); if (op !== d.aan) { d.aan = op; meld('plaat', d); } } else if (duur[d.soort] && d.aan) { d.t -= DT; if (d.t <= 0) { d.aan = false; d.t = 0; if (d.soort === 'kanon') { for (const f of fig) if (!f.dood && Math.abs(f.x - d.x) < .85 && Math.abs(f.y - d.y) < .6) { if (!f.ver) { f.x = d.x; f.vx = 0; f.vy = SCHOT; f.grond = false; f.lift = -1; f.coyote = 0; } f.schot = 1; } meld('schot', d); } else meld('uit', d); } }
      else if (d.soort === 'brokkel') { if (d.kapot > 0) { d.kapot -= DT; if (d.kapot <= 0) { if (fig.some((f) => raakt(f, d.x - .5, d.y))) d.kapot = .1; else { d.aan = false; d.kapot = 0; meld('heel', d); } } } else if (d.t > 0) { d.t -= DT; if (d.t <= 0) { d.aan = true; d.t = 0; d.kapot = HEEL; meld('brak', d); } } else if (fig.some((f) => !f.dood && f.grond && Math.abs(f.y - d.y - 1) < .06 && Math.abs(f.x - d.x) < .5 + BREED * .6)) { d.t = .75; meld('kraak', d); } } else if (d.soort === 'zaad' && d.aan) d.t = Math.min(1, d.t + DT * 1.4); }
    for (const p of poorten) { const op = sein(p.sein); if (op !== p.open && (op || !fig.some((f) => p.vakken.some(([x, y]) => raakt(f, x, y))))) { p.open = op; meld('poort', p); } }
    for (const [i, l] of liften.entries()) { const oud = l.y; if (l.wolk) { const d = l.wolk; l.weg = !d.aan; l.y = d.aan ? Math.min(l.naar, l.van + Math.max(0, DAMP - d.t - 1.1) * 1.9) : l.van; l.vy = l.weg ? 0 : (l.y - oud) / DT; continue; }
      const doelY = l.sein2 && sein(l.sein2) ? l.naar2 : sein(l.sein) ? l.naar : l.van, v = (l.v || 2.6) * DT; if (doelY > l.y && fig.some((f) => f.lift === i && !f.dood && !vrij(f, l.y + v + .02))) { l.vy = 0; continue; }   // zit je klem onder iets, dan wacht de lift
      l.y += klem(doelY - l.y, -v, v); l.vy = (l.y - oud) / DT; }
    fig.forEach((f, i) => { f.blaas = Math.max(0, f.blaas - DT); if (!f.ver) loop(f, inv[i] || {}); });
    samen = fig.every((f) => !f.dood && f.grond && Math.abs(f.x - lantaarn.x) < 1.7 && Math.abs(f.y - lantaarn.y) < .5) ? samen + DT : 0;
  }
  return { lv, nr, duur, midden, get peil() { return lv.bad === undefined ? null : peil(); }, diep: (f) => diep(f.x, f.y), B, H, T, dingen, poorten, liften, sterren, lantaarn, fig, start, stap, blaas, doel, raak, sein, vrij, get samen() { return samen; }, get tijd() { return tijd; }, get klaar() { return klaar; }, eind() { if (!klaar) { klaar = true; meld('klaar'); } } };
}

// Wokchaos, de regels: keukens, gerechten, bestellingen, koks en het hulpje. Zonder beeld, dus te testen in gewone node.
// Bij samen spelen rekent één telefoon (de gastheer) de keuken uit. De gast draait dezelfde regels mee en krijgt steeds de hele stand (pak / zet), zodat zijn eigen kok meteen reageert.
// Wat iemand vasthoudt of wat ergens ligt is een korte tekst: 'w0' = wortel (0 = heel, 1 = gesneden, 2 = gewokt), 'B' = bord, 'Bk1w1' = bord met eten, 'V2' = twee vuile borden.
export const DT = 1 / 60, STRAAL = .3, LOOP = 3.7, BOB = 11;   // BOB = zo lang blijft een wok goed voordat hij aanbrandt
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ETEN = { k: ['Paksoi', 1], w: ['Wortel', 1], v: ['Vis', 1], p: ['Paprika', 1], n: ['Noedels', 0] };   // [naam, moet je snijden]
export const GERECHT = {
  sla: ['Drakensla', 'k1w1'], nest: ['Noedelnest', 'k2n2'], vuur: ['Vuurvis', 'p2v2'], knisper: ['Knisperkom', 'n2w1'], zee: ['Zeekom', 'k2n2v2'], prik: ['Prikkelnoedels', 'n2p2'], regen: ['Regenboogwok', 'k2p2w2'], feest: ['Feestwok', 'n2p2v2']
};
const stuks = (t) => t.match(/[a-z]\d/g) || [], rij = (l) => [...l].sort().join('');
export const inhoud = (t) => t && t[0] === 'B' ? stuks(t.slice(1)) : [], isEten = (t) => !!t && t[0] !== 'B' && t[0] !== 'V', isBord = (t) => !!t && t[0] === 'B';
const bordKlaar = (t) => isEten(t) && t[1] === '1', wokKlaar = (t) => isEten(t) && (t[1] === '1' || t === 'n0'), teSnijden = (t) => isEten(t) && t[1] === '0' && !!ETEN[t[0]][1];

/* ---------- de keukens. # aanrecht, S snijplank, W wok, A afwas, P schone borden, V vuile borden, U uitgifte, X bak, H schakelaar, k w v p n = kratten, ^ = band, ~ = water, = is water waar de brug over vaart, * = ijs, 1 en 2 = koks ----------
   tijd = duur, tempo = tellen tussen bestellingen, geduld = hoe lang een gast wacht, kaart = [gerecht, vanaf tel], ster = punten voor 1, 2 en 3 sterren */
const K = (naam, zin, tip, plan, o) => ({ naam, zin, tip, plan, tijd: 150, tempo: 15, geduld: 62, gasten: 4, borden: 4, ster: [100, 220, 340], kaart: [['sla', 0]], ...o });
export const KEUKENS = [
  K('Het eerste vuurtje', 'Kijk wat de gasten willen. Snijden, wokken, op een bord en uitserveren!', 'Haal eten uit de wok voordat het aanbrandt.', ['#VUUU##', 'P.....A', '#.....#', 'W.1.2.S', 'W.....S', '#.....#', 'k..#..n', '#w###X#'], { tijd: 120, tempo: 17, geduld: 75, gasten: 3, ster: [100, 260, 420], kaart: [['sla', 0], ['nest', 28]] }),
  K('De lopende band', 'Vis en wortels komen langs op de band. Grijp ze!', 'Je kunt zelf ook dingen op de band zetten.', ['##UUU##', 'P..X..A', '#..^..V', 'W.1^2.S', 'W..^..S', '#..^..#', '#..^..#', '#.....#', '##kn###'], { band: 'wv', ster: [90, 240, 400], kaart: [['sla', 0], ['nest', 10], ['zee', 45]] }),
  K('Over het water', 'Ieder een eigen kant. Gooi het eten naar elkaar toe!', 'Kijk naar de overkant en druk op Gooi.', ['###~UU#', 'S..~..P', 'S..~..V', '#..~#.A', '#1.~.2X', 'k..~#.W', 'w..~..W', 'p..~#.#', '###~#n#'], { gooi: true, ster: [90, 240, 380], kaart: [['sla', 0], ['nest', 12], ['prik', 40]] }),
  K('De vlotbrug', 'De brug vaart heen en weer. Stap op, of gooi eroverheen.', 'Neem in één keer mee wat je nodig hebt.', ['##UUU##', 'V.....A', 'P..#..#', 'W..1..W', '=======', '#.....#', 'S..2..S', 'k.....X', '#vpwn##'], { gooi: true, brug: true, tijd: 160, ster: [110, 300, 500], kaart: [['vuur', 0], ['sla', 12], ['nest', 40]] }),
  K('Gladde poten', 'De vloer is bevroren. Rem op tijd!', 'Op de matten glijd je niet.', ['#VUUUP#', '#**.**A', 'W.***.#', 'W.*#*.S', '#**#**S', '#.*#*.#', 'k*****n', 'v*1*2*p', '##wX###'], { ijs: true, geduld: 74, ster: [50, 210, 380], kaart: [['nest', 0], ['vuur', 10], ['regen', 45]] }),
  K('Stroom weg!', 'Valt de stroom uit? Ren naar de schakelaar!', 'Zonder stroom wordt niets warm, snijden kan wel.', ['#PUUU##', '#.....V', 'S..#..A', 'S.1#2.#', '#..#..W', 'W..#..W', '#.....H', 'k.....v', '#npXw##'], { stroom: [24, 27], ster: [90, 260, 450], kaart: [['nest', 0], ['vuur', 8], ['knisper', 35], ['zee', 60]] }),
  K('De goochelkeuken', 'De kratten zijn betoverd en wisselen van plek!', 'Beginnen ze te trillen? Dan ruilen ze zo.', ['##UUU##', 'V.....A', 'P.....#', 'S.1.2.W', 'S.###.W', '#.....#', 'k.....v', 'w.....p', '##nX###'], { wissel: 17, ster: [100, 280, 480], kaart: [['prik', 0], ['sla', 8], ['zee', 35], ['regen', 60]] }),
  K('Het grote drakenfeest', 'De band, het ijs en de stroom, alles tegelijk. Veel plezier!', 'Rustig blijven. Eén gerecht tegelijk.', ['#UUUU##', 'A..X..P', 'S.*^*.W', 'S.*^*.W', 'S.1^2.W', 'V**^**#', 'k.*^*.H', 'n.....X', '##p#w##'], { ijs: true, geduld: 74, band: 'vwp', stroom: [38, 40], tijd: 180, tempo: 13, ster: [60, 230, 400], kaart: [['nest', 0], ['vuur', 0], ['feest', 30], ['regen', 60], ['knisper', 60]] })
];
export const SNIJ = 1.9, WAS = 1.7, SCHROB = 1.6, STROOM = .9, TERUG = 6;
export const wokTijd = (n) => n ? 4.5 + 2 * (n - 1) : 0;
// hoe staat een wok ervoor: '' leeg, 'kook', 'klaar', 'rook' (bijna te laat), 'zwart'
export const wokStand = (t) => { const n = stuks(t.i).length; if (!n) return ''; const q = t.t - wokTijd(n); return q < 0 ? 'kook' : q < BOB * .5 ? 'klaar' : q < BOB ? 'rook' : 'zwart'; };
export const WERK = { pak: 'Pak', leg: 'Leg neer', snij: 'Snij', wok: 'In de wok', schep: 'Schep op', bord: 'Op bord', serveer: 'Serveer', was: 'Was af', weg: 'Gooi weg', schrob: 'Schrob', stroom: 'Zet aan', gooi: 'Gooi' };

// meld(soort, x, z, wie, meer): alles wat je hoort of ziet gebeuren. gast = deze telefoon rekent alleen mee, de bestellingen en punten komen van de ander
export function maakKeuken(nr, { meld = () => {}, toeval = Math.random, gast = false, alleen = false } = {}) {
  // alleen = één speler die wisselt: gasten komen rustiger, wachten langer, de wok brandt minder snel aan en je hebt minder punten nodig
  const k0 = KEUKENS[nr], k = alleen ? { ...k0, tempo: k0.tempo * 1.5, geduld: k0.geduld * 1.7, ster: k0.ster.map((s) => Math.round(s * .055) * 10) } : k0, B = 7, H = k.plan.length, T = [], koks = [], hier = (x, z) => x < 0 || z < 0 || x >= B || z >= H ? null : T[z * B + x];
  const g = { nr, k, B, H, T, koks, hier, gast, gerecht: GERECHT, klok: 0, over: k.tijd, punten: 0, reeks: 0, klaar: 0, gemist: 0, orders: [], los: [], lucht: [], terug: [], donker: false, uitT: k.stroom ? k.stroom[0] : 1e9, ruilT: k.wissel || 1e9, bandT: 1.2, orderT: 1.2, af: false, nummer: 1 };
  k.plan.forEach((r, z) => [...r].forEach((s, x) => { if (s === '1' || s === '2') { koks[s - 1] = { i: s - 1, x: x + .5, z: z + .5, vx: 0, vz: 0, kijk: 0, h: '', job: -1, jx: 0, jz: 0, ver: false }; s = k.ijs ? '*' : '.'; } T.push({ nr: z * B + x, x, z, s, i: '', t: 0, n: s === 'P' ? k.borden : 0 }); }));
  const vloer = (t) => t.s === '.' || t.s === '*', bandT = T.filter((t) => t.s === '^').sort((a, b) => b.z - a.z), kratten = T.filter((t) => ETEN[t.s]); g.kratten = kratten; g.vloer = vloer;
  const mid = (t) => [t.x + .5, t.z + .5];

  // de brug: 2 vakjes breed, wacht even aan elke kant. Alleen afhankelijk van de klok, dus op beide telefoons gelijk
  const BR = 9, brugZ = k.brug ? k.plan.findIndex((r) => r[0] === '=') : -9; g.brugZ = brugZ;
  const brugOp = (t) => { const q = (t % BR) / BR, z = (a) => { a = klem(a); return a * a * (3 - 2 * a); }; return 1 + 3 * (q < .5 ? z((q - .14) / .36) : 1 - z((q - .64) / .36)); }; g.brug = () => brugOp(g.klok);

  /* ---------- lopen ---------- */
  function duwUit(c, x0, z0, x1, z1) { const px = klem(c.x, x0, x1), pz = klem(c.z, z0, z1), dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz); if (d >= STRAAL) return; if (d > 1e-5) { const q = (STRAAL - d) / d; c.x += dx * q; c.z += dz * q; const n = (c.vx * dx + c.vz * dz) / d; if (n < 0) { c.vx -= n * dx / d; c.vz -= n * dz / d; } return; } const l = [[x0 - STRAAL - c.x, 0], [x1 + STRAAL - c.x, 0], [0, z0 - STRAAL - c.z], [0, z1 + STRAAL - c.z]].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]))[0]; c.x += l[0]; c.z += l[1]; }
  function loop(c, ix, iz, dt) {
    const l = Math.hypot(ix, iz), m = l > 1 ? 1 / l : 1, onder = hier(Math.floor(c.x), Math.floor(c.z)), glad = !!onder && onder.s === '*', grip = 1 - Math.exp(-dt * (glad ? (l > .1 ? 3.1 : 1.5) : 16)); if (l < .12) ix = iz = 0;
    const v = LOOP * (glad ? 1.12 : 1); c.vx += (ix * m * v - c.vx) * grip; c.vz += (iz * m * v - c.vz) * grip; if (l > .18) c.kijk = Math.atan2(ix, iz);
    if (onder && onder.s === '=') c.x += (brugOp(g.klok) - brugOp(g.klok - dt));
    c.x += c.vx * dt; c.z += c.vz * dt;
    for (let n = 0; n < 2; n++) for (let z = Math.floor(c.z) - 1; z <= Math.floor(c.z) + 1; z++) for (let x = Math.floor(c.x) - 1; x <= Math.floor(c.x) + 1; x++) { const t = hier(x, z); if (t && (vloer(t) || t.s === '=')) continue; duwUit(c, x, z, x + 1, z + 1); }
    if (k.brug) { const b = g.brug(); duwUit(c, -1, brugZ + .02, b, brugZ + .98); duwUit(c, b + 2, brugZ + .02, B + 1, brugZ + .98); }
    c.x = klem(c.x, STRAAL, B - STRAAL); c.z = klem(c.z, STRAAL, H - STRAAL);
  }

  /* ---------- wat kan er met wat voor je ligt ---------- */
  const past = (l, t) => l.length < 4 && !l.includes(t);
  function wat(c, t) {
    const h = c.h, s = t.s;
    if (t.vloer) return h ? '' : 'pak';
    if (ETEN[s]) return !h ? 'pak' : h === s + '0' ? 'leg' : '';
    if (s === 'P') return !h ? (t.n ? 'pak' : '') : h === 'B' ? 'leg' : bordKlaar(h) && t.n ? 'bord' : '';
    if (s === 'V') return !h && t.n ? 'pak' : '';
    if (s === 'A') return h && h[0] === 'V' || (!h && t.n) ? 'was' : '';
    if (s === 'U') return inhoud(h).length ? 'serveer' : '';
    if (s === 'X') return isEten(h) || inhoud(h).length ? 'weg' : '';
    if (s === 'H') return g.donker ? 'stroom' : '';
    if (s === 'W') { const q = wokStand(t); if (q === 'zwart') return h ? '' : 'schrob'; if (isBord(h)) return (q === 'klaar' || q === 'rook') && inhoud(h).length + stuks(t.i).length < 5 ? 'schep' : ''; return wokKlaar(h) && stuks(t.i).length < 3 ? 'wok' : ''; }
    if (s === '#' || s === 'S' || s === '^') { if (!h) return t.i ? (s === 'S' && teSnijden(t.i) ? 'snij' : 'pak') : ''; if (!t.i) return s === 'S' ? (teSnijden(h) ? 'snij' : isEten(h) ? 'leg' : '') : 'leg'; if (bordKlaar(h) && isBord(t.i)) return past(inhoud(t.i), h) ? 'bord' : ''; if (isBord(h) && bordKlaar(t.i)) return past(inhoud(h), t.i) ? 'bord' : ''; }
    return '';
  }
  const ver = (c, t) => { const dx = c.x - klem(c.x, t.x, t.x + 1), dz = c.z - klem(c.z, t.z, t.z + 1); return Math.hypot(dx, dz); };
  // wat er voor je ligt en waar je iets mee kunt: dichtbij en in je kijkrichting. Losse dingen op de vloer tellen als een klein vakje
  function kies(c) {
    let best = null, laag = 9; const kx = Math.sin(c.kijk), kz = Math.cos(c.kijk), kijk = (t, x, z, d) => { const l = Math.hypot(x - c.x, z - c.z) || 1, cos = ((x - c.x) * kx + (z - c.z) * kz) / l; if (d > .72 || (cos < .1 && d > .42)) return; const w = wat(c, t); if (!w) return; const p = d + .62 * (1 - cos); if (p < laag) { laag = p; best = { t, w }; } };
    for (let z = Math.floor(c.z) - 1; z <= Math.floor(c.z) + 1; z++) for (let x = Math.floor(c.x) - 1; x <= Math.floor(c.x) + 1; x++) { const t = hier(x, z); if (t && !vloer(t) && t.s !== '~' && t.s !== '=') kijk(t, x + .5, z + .5, ver(c, t)); }
    for (const q of g.los) kijk(q, q.x, q.z, Math.hypot(q.x - c.x, q.z - c.z) * .7);
    if (!best && k.gooi && isEten(c.h)) best = { t: null, w: 'gooi' }; return best;
  }
  g.wat = wat; g.kies = kies; g.ver = ver;
  const zoekOrder = (t) => { const w = rij(inhoud(t)); return g.orders.filter((o) => !o.weg && GERECHT[o.g][1] === w).sort((a, b) => a.t - b.t)[0]; };
  g.zoekOrder = zoekOrder;

  /* ---------- doen ---------- */
  const werk = (c, t) => { c.job = t.nr; c.jx = c.x; c.jz = c.z; };
  function doe(c, t, w) {
    if (g.af) return false; if (w === 'gooi') return gooi(c); if (!t || wat(c, t) !== w) return false; const [x, z] = t.vloer ? [t.x, t.z] : mid(t), h = c.h, zeg = (s, m) => meld(s, x, z, c.i, m); c.job = -1;
    if (t.vloer) { c.h = t.i; g.los.splice(g.los.indexOf(t), 1); zeg('pak'); return true; }
    if (w === 'pak') { if (ETEN[t.s]) c.h = t.s + '0'; else if (t.s === 'P') { t.n--; c.h = 'B'; } else if (t.s === 'V') { c.h = 'V' + t.n; t.n = 0; } else { c.h = t.i; t.i = ''; } zeg('pak'); }
    else if (w === 'leg') { c.h = ''; if (t.s === 'P') t.n++; else if (!ETEN[t.s]) { t.i = h; if (t.s === 'S') t.t = 0; } zeg('leg'); }
    else if (w === 'snij') { if (h) { t.i = h; t.t = 0; c.h = ''; zeg('leg'); } werk(c, t); }
    else if (w === 'wok') { const n = stuks(t.i).length; if (!n) t.t = 0; else t.t = Math.min(t.t, wokTijd(n)); t.i += h; c.h = ''; zeg('wok'); }
    else if (w === 'schep') { c.h = 'B' + rij([...inhoud(h), ...stuks(t.i).map((q) => q[0] + '2')]); t.i = ''; t.t = 0; zeg('schep'); }
    else if (w === 'bord') { if (t.s === 'P') { t.n--; c.h = 'B' + h; } else if (isBord(h)) { c.h = 'B' + rij([...inhoud(h), t.i]); t.i = ''; } else { t.i = 'B' + rij([...inhoud(t.i), h]); c.h = ''; } zeg('bord'); }
    else if (w === 'was') { if (h) { t.n += +h.slice(1); c.h = ''; zeg('leg'); } werk(c, t); }
    else if (w === 'weg') { c.h = isBord(h) ? 'B' : ''; zeg('weg'); }
    else if (w === 'schrob' || w === 'stroom') { if (w === 'schrob' && !(t.n > 0)) t.n = SCHROB; werk(c, t); }
    else if (w === 'serveer') serveer(c, x, z);
    return true;
  }
  function serveer(c, x, z) {
    const o = zoekOrder(c.h); if (!o) { meld('fout', x, z, c.i); return; } c.h = ''; meld('serveer', x, z, c.i, o.plek); if (gast) { o.weg = 'blij'; o.wegT = 1.6; return; }
    const n = inhoud('B' + GERECHT[o.g][1]).length, fooi = Math.round(klem(o.t / o.vol) * 12), extra = Math.min(g.reeks, 5) * 3, p = 14 + n * 8 + fooi + extra; g.punten += p; g.reeks++; g.klaar++; o.weg = 'blij'; o.wegT = 1.6; g.terug.push(TERUG); g.orderT = Math.min(g.orderT, 3.5); meld('punten', x, z, -1, [p, o.plek, g.reeks]);
  }
  // gooien: naar de ander als die zijn handen vrij heeft, anders naar een wok of een leeg aanrecht in die richting, anders op de vloer
  const RAAK = .72;   // zo ver mag je naast mikken (cosinus)
  function mik(c) {
    const kx = Math.sin(c.kijk), kz = Math.cos(c.kijk), h = c.h; let best = null, laag = 99; const kijk = (x, z, naar, min, straf) => { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), cos = (dx * kx + dz * kz) / (d || 1); if (d < min || d > 5.8 || cos < RAAK) return; const p = d * .25 + (1 - cos) * 9 + straf; if (p < laag) { laag = p; best = { x, z, naar }; } };
    for (const a of koks) if (a !== c && !a.h && a.job < 0) kijk(a.x, a.z, 100 + a.i, 1.3, 0);
    for (const t of T) { if (g.lucht.some((l) => l.naar === t.nr)) continue; const [x, z] = mid(t); if (t.s === 'W' && wokKlaar(h) && wokStand(t) !== 'zwart' && stuks(t.i).length < 3) kijk(x, z, t.nr, 1.6, stuks(t.i).length ? .2 : .6); else if ((t.s === '#' || (t.s === 'S' && teSnijden(h))) && !t.i) kijk(x, z, t.nr, 1.6, .9); }
    if (best) return best; for (let d = 3.4; d > .4; d -= .2) { const x = c.x + kx * d, z = c.z + kz * d, t = hier(Math.floor(x), Math.floor(z)); if (t && vloer(t)) return { x, z, naar: -1 }; } return { x: c.x, z: c.z, naar: -1 };
  }
  g.mik = mik;
  function gooi(c) { if (!isEten(c.h) || !k.gooi) return false; const m = mik(c), d = Math.hypot(m.x - c.x, m.z - c.z); g.lucht.push({ i: c.h, x0: c.x, z0: c.z, x1: m.x, z1: m.z, t: 0, d: .28 + d * .085, naar: m.naar, nr: g.nummer++ }); c.h = ''; c.job = -1; meld('gooi', c.x, c.z, c.i); return true; }
  const opVloer = (i, x, z) => { g.los.push({ vloer: true, i, x, z, nr: g.nummer++ }); if (g.los.length > 6) g.los.shift(); };
  function valt(l) {
    if (l.naar >= 100) { const a = koks[l.naar - 100]; if (!a.h) { a.h = l.i; return meld('vang', a.x, a.z, a.i); } return opVloer(l.i, l.x1, l.z1); }
    const t = T[l.naar], x = l.x1, z = l.z1; if (t) { const nep = { h: l.i, x, z }, w = wat(nep, t); if (w === 'wok') { const n = stuks(t.i).length; t.t = n ? Math.min(t.t, wokTijd(n)) : 0; t.i += l.i; return meld('wok', x, z, -2); } if (!t.i && (t.s === '#' || t.s === 'S')) { t.i = l.i; t.t = 0; return meld('leg', x, z, -2); } const v = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => hier(t.x + a, t.z + b)).find((q) => q && vloer(q)); return opVloer(l.i, v ? v.x + .5 : x, v ? v.z + .5 : z); }
    opVloer(l.i, x, z); meld('plof', x, z, -2);
  }

  /* ---------- bestellingen ---------- */
  function wieKomt() { const l = [0, 1, 2, 3, 4, 5].filter((n) => !g.orders.some((o) => o.wie === n)); return l[Math.floor(toeval() * l.length)]; }   // nooit twee keer dezelfde gast
  function bestel() {
    const plek = [1, 2, 0, 3].filter((p) => p < k.gasten && !g.orders.some((o) => o.plek === p))[0]; if (plek === undefined) return; const kan = k.kaart.filter((q) => q[1] <= g.klok), nieuw = kan.find((q) => !g.gehad.has(q[0])), l = kan.filter((q) => !g.orders.some((o) => o.g === q[0])), uit = l.length ? l : kan, ge = (nieuw || uit[Math.floor(toeval() * uit.length)])[0], vol = k.geduld + (inhoud('B' + GERECHT[ge][1]).length - 2) * 9; g.gehad.add(ge);
    g.orders.push({ nr: g.nummer++, g: ge, t: vol, vol, plek, wie: wieKomt(), weg: '', wegT: 0 }); meld('bel', 0, 0, -1, plek);
  }
  g.gehad = new Set();
  function gastenStap(dt) {
    for (const o of g.orders) { if (o.weg) { o.wegT -= dt; continue; } if (g.over > 0) o.t -= dt; if (o.t <= 0 && !gast) { o.weg = 'boos'; o.wegT = 1.4; g.punten = Math.max(0, g.punten - 10); g.reeks = 0; g.gemist++; meld('boos', 0, 0, -1, o.plek); } }
    g.orders = g.orders.filter((o) => !o.weg || o.wegT > 0); if (gast) return;
    if ((g.orderT -= dt) <= 0 && g.over > 12) { const open = g.orders.filter((o) => !o.weg).length; bestel(); g.orderT = open < 1 ? 4 : k.tempo * (g.over < 45 ? .8 : 1); }
  }

  /* ---------- een stapje. inv = [{ x, z }, { x, z }]; een kok met ver = true wordt van buiten neergezet ---------- */
  function stap(inv, dt = DT) {
    if (g.af) return; g.klok += dt; g.over -= dt; if (g.over <= 0) { g.over = 0; if (!gast) { g.af = true; meld('af', 0, 0, -1); } }
    koks.forEach((c, i) => { const q = inv[i]; if (q && !c.ver) loop(c, q.x || 0, q.z || 0, dt); });
    const [a, b] = koks, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < .5 && d > .01) for (const [c, r] of [[a, -1], [b, 1]]) if (!c.ver) { c.vx += r * dx / d * dt * 5; c.vz += r * dz / d * dt * 5; }
    // werk dat tijd kost: doorgaan zolang je blijft staan
    for (const c of koks) { if (c.job < 0) continue; const t = T[c.job], [x, z] = mid(t); if (Math.hypot(c.x - c.jx, c.z - c.jz) > .3 && ver(c, t) > .5 || Math.hypot(c.x - c.jx, c.z - c.jz) > .75) { c.job = -1; continue; } c.kijk = Math.atan2(x - c.x, z - c.z);
      if (t.s === 'S') { if (!teSnijden(t.i)) { c.job = -1; continue; } t.t += dt / SNIJ; if (t.t >= 1) { t.i = t.i[0] + '1'; t.t = 0; c.job = -1; meld('klaar', x, z, c.i); } }
      else if (t.s === 'A') { if (!t.n) { c.job = -1; continue; } t.t += dt / WAS; if (t.t >= 1) { t.t = 0; t.n--; const p = T.find((q) => q.s === 'P'); p.n++; meld('schoon', x, z, c.i, p.nr); if (!t.n) c.job = -1; } }
      else if (t.s === 'W') { t.n -= dt; if (t.n <= 0) { t.n = 0; t.i = ''; t.t = 0; c.job = -1; meld('schoon', x, z, c.i, -1); } }
      else if (t.s === 'H') { if (!g.donker) { c.job = -1; t.t = 0; continue; } t.t += dt / STROOM; if (t.t >= 1) { t.t = 0; g.donker = false; g.uitT = k.stroom[1]; c.job = -1; meld('licht', x, z, c.i); } } }
    for (const t of T) if (t.s === 'W' && t.i && !g.donker) { const was = wokStand(t); t.t += dt * (alleen && was !== 'kook' ? .6 : 1); const nu = wokStand(t); if (nu !== was && nu !== 'kook') meld(nu, t.x + .5, t.z + .5, -2); }
    if (!g.donker && bandT.length) for (let n = bandT.length - 1; n >= 0; n--) { const t = bandT[n]; if (!t.i) continue; const v = bandT[n + 1]; t.t += dt * .62; if (t.t < 1) continue; if (!v) { t.i = ''; t.t = 0; } else if (!v.i) { v.i = t.i; v.t = t.t - 1; t.i = ''; t.t = 0; } else t.t = 1; }
    for (const l of [...g.lucht]) { l.t += dt; if (l.naar >= 100) { const c = koks[l.naar - 100]; l.x1 += (c.x - l.x1) * .2; l.z1 += (c.z - l.z1) * .2; } if (l.t >= l.d) { g.lucht.splice(g.lucht.indexOf(l), 1); valt(l); } }
    gastenStap(dt); if (gast) return;
    for (let i = g.terug.length - 1; i >= 0; i--) if ((g.terug[i] -= dt) <= 0) { g.terug.splice(i, 1); const v = T.find((t) => t.s === 'V'); v.n++; meld('vuil', v.x + .5, v.z + .5, -2); }
    if (k.stroom && !g.donker && g.over > 8 && (g.uitT -= dt) <= 0) { g.donker = true; meld('donker', 0, 0, -1); }
    if (k.wissel && (g.ruilT -= dt) <= 0) { g.ruilT = k.wissel; const s = kratten.map((t) => t.s), n = 1 + Math.floor(toeval() * (s.length - 1)); kratten.forEach((t, i) => { t.s = s[(i + n) % s.length]; }); meld('ruil', 0, 0, -1); }
    if (k.band && !g.donker && (g.bandT -= dt) <= 0) { const t = bandT[0]; if (t.i) g.bandT = .3; else { const nodig = [...k.band].filter((c) => g.orders.some((o) => !o.weg && GERECHT[o.g][1].includes(c))), l = nodig.length && toeval() < .75 ? nodig : [...k.band]; let c = l[Math.floor(toeval() * l.length)]; if (c === g.vorigBand && l.length > 1) c = l[(l.indexOf(c) + 1) % l.length]; g.vorigBand = c; t.i = c + '0'; t.t = 0; g.bandT = 2.4; } }
  }

  /* ---------- de hele stand in een klein bericht, en weer terug ---------- */
  const r2 = (q) => Math.round(q * 100) / 100, r3 = (q) => Math.round(q * 1e3) / 1e3;
  function pak() { return { t: [r2(g.klok), r2(g.over), g.punten, g.reeks, g.klaar, g.gemist, +g.donker, r2(g.ruilT > 1e6 ? 0 : g.ruilT), +g.af], v: T.filter((t) => t.i || t.t || t.n || t.s === 'P').map((t) => [t.nr, t.i, r3(t.t), r2(t.n)]), k: kratten.map((t) => t.s).join(''), o: g.orders.map((o) => [o.nr, o.g, r2(o.t), o.vol, o.plek, o.wie, o.weg, r2(o.wegT)]), l: g.los.map((q) => [q.nr, q.i, r2(q.x), r2(q.z)]), a: g.lucht.map((q) => [q.nr, q.i, r2(q.x0), r2(q.z0), r2(q.x1), r2(q.z1), r2(q.t), r2(q.d), q.naar]), h: koks.map((c) => c.h), j: koks.map((c) => c.job) }; }
  const getal = (q, n = 0) => Number.isFinite(q) ? q : n, ding = (q) => typeof q === 'string' && /^(|[kwvpn][012]|B([kwvpn][012]){0,5}|V\d{1,2}|([kwvpn][012]){1,3})$/.test(q) ? q : '';
  // alles = ook wat er in de keuken ligt en wat iedereen vasthoudt (niet doen zolang de ander jouw laatste tik nog niet kent). ik = eigen kok
  function zet(s, alles = true, ik = -1) {
    if (!s || !Array.isArray(s.t)) return false; const q = s.t; g.klok = getal(q[0]); g.over = getal(q[1]); g.punten = getal(q[2]); g.reeks = getal(q[3]); g.klaar = getal(q[4]); g.gemist = getal(q[5]); g.donker = !!q[6]; if (k.wissel) g.ruilT = getal(q[7]); g.af = !!q[8];
    if (typeof s.k === 'string' && s.k.length === kratten.length && [...s.k].every((c) => ETEN[c])) kratten.forEach((t, i) => { t.s = s.k[i]; });
    g.orders = (s.o || []).filter((o) => GERECHT[o[1]]).map((o) => ({ nr: o[0], g: o[1], t: getal(o[2]), vol: getal(o[3], 60) || 60, plek: klem(getal(o[4]) | 0, 0, 3), wie: getal(o[5]) | 0, weg: o[6] === 'blij' || o[6] === 'boos' ? o[6] : '', wegT: getal(o[7]) }));
    if (!alles) return true;
    for (const t of T) { t.i = ''; t.t = 0; t.n = 0; } for (const v of s.v || []) { const t = T[v[0]]; if (t) { t.i = ding(v[1]); t.t = getal(v[2]); t.n = getal(v[3]); } }
    g.los = (s.l || []).map((l) => ({ vloer: true, nr: l[0], i: ding(l[1]) || 'w0', x: getal(l[2]), z: getal(l[3]) })); g.lucht = (s.a || []).map((l) => ({ nr: l[0], i: ding(l[1]) || 'w0', x0: getal(l[2]), z0: getal(l[3]), x1: getal(l[4]), z1: getal(l[5]), t: getal(l[6]), d: getal(l[7], .4) || .4, naar: getal(l[8], -1) }));
    koks.forEach((c, i) => { c.h = ding((s.h || [])[i]); const j = getal((s.j || [])[i], -1), nieuw = T[j] ? j : -1; if (i !== ik && nieuw !== c.job) { c.job = nieuw; c.jx = c.x; c.jz = c.z; } else if (i === ik && nieuw < 0 && c.job >= 0 && T[c.job].s !== 'S') c.job = -1; }); return true;
  }
  // de ander is weg: deze telefoon rekent voortaan zelf verder
  function wordBaas() { if (!g.gast) return; gast = g.gast = false; g.nummer += 5000; g.orderT = 4; g.uitT = k.stroom ? k.stroom[1] : 1e9; const n = T.reduce((a, t) => a + (t.s === 'P' || t.s === 'V' || t.s === 'A' ? t.n : 0) + (isBord(t.i) ? 1 : t.i[0] === 'V' ? +t.i.slice(1) : 0), 0) + koks.reduce((a, c) => a + (isBord(c.h) ? 1 : c.h[0] === 'V' ? +c.h.slice(1) : 0), 0); for (let i = n; i < k.borden; i++) g.terug.push(3 + i); g.orders.forEach((o) => g.gehad.add(o.g)); }
  return Object.assign(g, { stap, doe, loop, pak, zet, wordBaas, sterren: () => k.ster.filter((s) => g.punten >= s).length });
}

/* ---------- het hulpje: een kok die zelf nadenkt. Ook de ander als die even wegvalt, en de robots in de test ----------
   vlug 0 tot 1 = hoe snel hij bedenkt wat hij gaat doen, fout = kans dat hij even staat te dromen */
export function maakHulp(g, wie, { vlug = .6, fout = 0, toeval = Math.random, anders = false } = {}) {
  const { T, B, H, koks, k } = g, ik = koks[wie], maat = koks[1 - wie], mid = (t) => [t.x + (t.vloer ? 0 : .5), t.z + (t.vloer ? 0 : .5)], loopbaar = (t) => t && (g.vloer(t) || t.s === '=');
  let doel = null, wacht = .6, pad = null, padT = 0, vastT = 0, lx = ik.x, lz = ik.z, zijT = 0, zij = 1; const uit = { x: 0, z: 0 };
  // afstanden vanaf waar hij staat. Water waar de brug vaart telt zwaarder: daar moet je wachten
  const af = new Float32Array(T.length), van = new Int16Array(T.length);
  function veld(c) { af.fill(1e9); van.fill(-1); const s = T[klem(Math.floor(c.z), 0, H - 1) * B + klem(Math.floor(c.x), 0, B - 1)], open = [s.nr]; af[s.nr] = 0; while (open.length) { let m = 0; for (let i = 1; i < open.length; i++) if (af[open[i]] < af[open[m]]) m = i; const n = open.splice(m, 1)[0], t = T[n]; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = g.hier(t.x + dx, t.z + dz); if (!loopbaar(q) || (t.s === '=' && dx) || (q.s === '=' && (q.x < 1 || q.x > 5))) continue; const d = af[n] + (q.s === '=' ? 5 + Math.abs(q.x + .5 - g.brug() - 1) : 1); if (d < af[q.nr] - 1e-6) { af[q.nr] = d; van[q.nr] = n; open.push(q.nr); } } } }
  const naast = (t) => { if (t.vloer) return g.hier(Math.floor(t.x), Math.floor(t.z)); let b = null; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = g.hier(t.x + dx, t.z + dz); if (q && g.vloer(q) && (!b || af[q.nr] < af[b.nr])) b = q; } return b; };
  const kost = (t) => { const n = naast(t); return n ? af[n.nr] : 1e9; }, kan = (t) => kost(t) < 1e8;
  const bezet = (t) => !t.vloer && (maat.job === t.nr || (maat.doelwit === t.nr && maat.h === '') || (Math.hypot(maat.x - t.x - .5, maat.z - t.z - .5) < 1 && !maat.robot && t.s === 'S'));
  const dichtst = (l) => { let b = null; for (const t of l) if (kan(t) && !bezet(t) && (!b || kost(t) < kost(b))) b = t; return b; };
  // verdeel de bestellingen over borden en wokken, en tel wat er nog moet komen
  function plan() {
    const open = g.orders.filter((o) => !o.weg).sort((a, b) => a.t - b.t).slice(0, 3), dingen = [], P = { borden: [], wok: new Map(), bord: new Map(), mist: [], schep: [] };
    for (const t of T) if (t.i && t.s !== 'W') dingen.push({ i: t.i, t }); for (const q of g.los) dingen.push({ i: q.i, t: q }); for (const c of koks) if (c.h) dingen.push({ i: c.h, c }); for (const l of g.lucht) dingen.push({ i: l.i, l });
    const borden = dingen.filter((d) => isBord(d.i)), wokken = T.filter((t) => t.s === 'W'), over = dingen.filter((d) => isEten(d.i)), pakUit = (code) => { const i = over.findIndex((d) => d.i[0] === code[0] && d.i[1] < 2 && (d.i[1] === '1' || true) && !(d.t && d.t.s === '^')); if (i < 0) return false; over.splice(i, 1); return true; }; let vrijW = 0;
    for (const o of open) {
      const nodig = stuks(GERECHT[o.g][1]), w = rij(nodig), kl = borden.find((d) => rij(inhoud(d.i)) === w); if (kl) { borden.splice(borden.indexOf(kl), 1); P.borden.push({ ...kl, o }); continue; }
      const heet = nodig.filter((q) => q[1] === '2').map((q) => q[0]), koud = nodig.filter((q) => q[1] === '1'), deel = borden.filter((d) => inhoud(d.i).length && inhoud(d.i).every((q) => nodig.includes(q))).sort((a, b) => b.i.length - a.i.length)[0]; if (deel) borden.splice(borden.indexOf(deel), 1); const al = deel ? inhoud(deel.i) : [];
      if (heet.length && !al.some((q) => q[1] === '2')) {
        const zit = (t) => stuks(t.i).map((q) => q[0]), kv = wokken.filter((t) => !P.wok.has(t) && wokStand(t) !== 'zwart' && zit(t).every((c) => heet.includes(c)) && new Set(zit(t)).size === zit(t).length).sort((a, b) => b.i.length - a.i.length)[0];
        if (kv) { P.wok.set(kv, { o, heet, koud, wil: heet.filter((c) => !zit(kv).includes(c)) }); for (const c of heet) if (!zit(kv).includes(c) && !pakUit(c)) P.mist.push(c); if (zit(kv).length === heet.length) P.schep.push({ t: kv, deel }); } else continue;
      }
      const wil = koud.filter((q) => !al.includes(q)); if (wil.length) { P.bord.set(o, { deel, wil }); for (const q of wil) if (!pakUit(q)) P.mist.push(q[0]); }
    }
    P.vrij = over; P.leeg = borden.filter((d) => d.i === 'B'); return P;
  }
  const zoek = (s, f = () => true) => T.filter((t) => t.s === s && f(t)), leegA = () => dichtst(zoek('#', (t) => !t.i));
  // ding is hier niet nodig maar wel aan de overkant (of andersom): gooien
  function overgooien(voor) { if (!k.gooi || !isEten(ik.h)) return null; let b = null, laag = 1e9; for (const t of T) { if (!g.vloer(t) || af[t.nr] > 1e8 || af[t.nr] > 7) continue; const c = { i: wie, x: t.x + .5, z: t.z + .5, h: ik.h }; for (const v of voor) { const [x, z] = mid(v); c.kijk = Math.atan2(x - c.x, z - c.z); const m = g.mik(c); if (m.naar < 0) continue; const q = m.naar >= 100 ? T[Math.floor(koks[m.naar - 100].z) * B + Math.floor(koks[m.naar - 100].x)] : T[m.naar]; if (m.naar < 100 && m.naar !== v.nr || m.naar < 100 && kan(q)) continue; if (af[t.nr] < laag) { laag = af[t.nr]; b = { gooi: true, sta: t, kijk: c.kijk }; } } } return b; }
  function denk() {
    veld(ik); const P = plan(), h = ik.h, naar = (t) => t && kan(t) ? { t } : null;
    if (g.donker) { const s = T.find((t) => t.s === 'H'); if (kan(s) && maat.job !== s.nr && (maat.doelwit !== s.nr || kost(s) < 2)) return { t: s }; }
    if (h && h[0] === 'V') return naar(T.find((t) => t.s === 'A')) || naar(leegA());
    if (isBord(h)) {
      const mijn = P.borden.find((d) => d.c === ik); if (mijn) return naar(dichtst(zoek('U')));
      const s = P.schep.filter((q) => (!q.deel || q.deel.c === ik) && wokStand(q.t) !== 'zwart' && kan(q.t)).sort((a, b) => b.t.t - a.t.t)[0], leeg = !inhoud(h).length; if (s && (leeg || s.deel)) return { t: s.t, w: 'schep' };
      for (const [, q] of P.bord) if ((q.deel ? q.deel.c === ik : leeg)) { const t = dichtst(T.filter((t) => (t.s === '#' || t.s === 'S' || t.s === '^') && q.wil.includes(t.i))); if (t) return { t }; }
      const nuttig = leeg || [...P.bord.values()].some((q) => q.deel && q.deel.c === ik) || P.schep.some((q) => q.deel && q.deel.c === ik);
      if (nuttig && !leeg || leeg && P.bord.size) { const t = leegA(); if (t) return { t }; } if (!leeg && !nuttig) return naar(dichtst(zoek('X'))); const st = T.find((t) => t.s === 'P'); return h === 'B' && kan(st) ? { t: st } : naar(leegA());
    }
    if (isEten(h)) {
      const c = h[0]; let verder = [];
      if (teSnijden(h)) { const l = zoek('S', (t) => !t.i), t = dichtst(l); if (t) return { t }; verder = l.filter((t) => !kan(t)); }
      else { const bij = [...P.wok].filter(([t, q]) => q.wil.includes(c)).map(([t]) => t), t = wokKlaar(h) && dichtst(bij); if (t) return { t };
        if (bordKlaar(h)) for (const [, q] of P.bord) if (q.wil.includes(h)) { if (q.deel) { if (q.deel.t && kan(q.deel.t) && !q.deel.t.vloer) return { t: q.deel.t }; } else { const b = P.leeg.find((d) => d.t && !d.t.vloer && kan(d.t)); if (b) return { t: b.t }; const st = T.find((t) => t.s === 'P'); if (kan(st) && st.n) return { t: st }; } }
        verder = bij.filter((t) => !kan(t)); }
      if (k.gooi && !T.filter((t) => t.s === 'W' || t.s === 'P').every(kan) || k.gooi && verder.length) { const o = overgooien([...verder, ...zoek('#', (t) => !t.i && !kan(t))]); if (o) return o; if (!T.filter((t) => t.s === 'W').some(kan)) return null; }
      const nut = P.mist.length || P.wok.size || P.bord.size, a = leegA(); if (a && (nut || !zoek('X').some(kan))) return { t: a }; return naar(dichtst(zoek('X')));
    }
    // lege handen
    const zwart = dichtst(zoek('W', (t) => wokStand(t) === 'zwart')), b1 = P.borden.filter((d) => d.t && kan(d.t) && !bezet(d.t))[0], bordVrij = () => { const st = T.find((t) => t.s === 'P'), l = P.leeg.filter((d) => d.t).map((d) => d.t); if (st.n) l.push(st); return dichtst(l); };
    if (b1) return { t: b1.t }; const bijna = P.schep.filter((q) => (wokStand(q.t) === 'klaar' || wokStand(q.t) === 'rook' || q.t.t > wokTijd(stuks(q.t.i).length) - 1.6) && kan(q.t) && !(isBord(maat.h) && (!q.deel || q.deel.c === maat))); if (bijna.length) { const d = bijna[0].deel, t = d ? (d.t && !bezet(d.t) ? d.t : null) : bordVrij(); if (t && kan(t)) return { t }; }
    if (zwart) return { t: zwart }; const snij = dichtst(zoek('S', (t) => teSnijden(t.i))); if (snij) return { t: snij };
    // iets klaarligt dat ergens heen kan
    const nodigW = new Set([...P.wok.values()].flatMap((q) => q.wil)), nodigB = new Set([...P.bord.values()].flatMap((q) => q.wil)), kanB = [...P.bord.values()].some((q) => q.deel ? q.deel.t && kan(q.deel.t) : P.leeg.some((d) => d.t && kan(d.t)) || (T.find((t) => t.s === 'P').n && kan(T.find((t) => t.s === 'P')))), alW = [...P.wok.keys()].some(kan), hoeft = (i, t) => (wokKlaar(i) && nodigW.has(i[0]) && (alW || k.gooi)) || (bordKlaar(i) && nodigB.has(i) && (kanB || (k.gooi && !T.filter((q) => q.s === 'P').some(kan)))) || (teSnijden(i) && t.s !== '^' && (nodigW.has(i[0]) || nodigB.has(i[0] + '1')) && zoek('S', (q) => !q.i && kan(q)).length);
    const l1 = dichtst([...T.filter((t) => (t.s === '#' || t.s === 'S') && isEten(t.i) && hoeft(t.i, t)), ...g.los.filter((q) => hoeft(q.i, q))]); if (l1) return { t: l1 };
    const A = T.find((t) => t.s === 'A'), V = T.find((t) => t.s === 'V'), PP = T.find((t) => t.s === 'P'), krap = PP.n + P.leeg.length < 2; if (krap && A.n && kan(A) && !bezet(A)) return { t: A }; if (krap && V.n && kan(V) && !bezet(V)) return { t: V };
    if (anders) P.mist.reverse();   // samen: niet allebei naar hetzelfde krat gewezen worden
    for (const c of P.mist) { if (maat.haalt === c && maat.h === '') continue; const vol = !!ETEN[c][1] && !zoek('S', (t) => !t.i && kan(t)).length && !(k.gooi && zoek('S', (t) => !t.i).length); if (vol) continue; const t = dichtst([...T.filter((q) => q.s === c), ...T.filter((q) => q.s === '^' && q.i === c + '0')]); if (t) return { t, haalt: c }; }
    const vies = dichtst(zoek('S', (t) => t.i && !teSnijden(t.i))); if (A.n && kan(A) && !bezet(A)) return { t: A }; if (V.n && kan(V) && !bezet(V)) return { t: V }; if (vies && !zoek('S', (t) => !t.i && kan(t)).length) return { t: vies };
    const rommel = !P.mist.length && zoek('#', (t) => !t.i && kan(t)).length < 2 && dichtst(P.vrij.filter((d) => d.t && d.t.s === '#').map((d) => d.t)); return rommel ? { t: rommel } : null;
  }
  function stuur(x, z, kracht = 1) { const dx = x - ik.x, dz = z - ik.z, d = Math.hypot(dx, dz) || 1, onder = g.hier(Math.floor(ik.x), Math.floor(ik.z)), glad = onder && onder.s === '*'; let wx = dx / d * Math.min(1, d * 5) * kracht, wz = dz / d * Math.min(1, d * 5) * kracht; if (glad) { const v = Math.min(LOOP * 1.12, d * 2.6), ax = dx / d * v, az = dz / d * v; wx = klem((ax + (ax - ik.vx) * 1.4) / LOOP, -1, 1); wz = klem((az + (az - ik.vz) * 1.4) / LOOP, -1, 1); } uit.x = wx; uit.z = wz; }
  return {
    zet(o) { if (o.vlug !== undefined) vlug = o.vlug; }, get doel() { return doel; }, denk,
    // geeft de stick terug; doen gebeurt meteen (of via doe als dat over de lijn moet)
    stap(dt, doe = g.doe) {
      uit.x = uit.z = 0; ik.robot = true; if (ik.job >= 0) { wacht = Math.max(wacht, .1); return uit; } if ((wacht -= dt) > 0) return uit;
      if (!doel || (padT -= dt) <= 0) { doel = denk(); padT = .45; ik.doelwit = doel && doel.t && !doel.t.vloer ? doel.t.nr : -1; ik.haalt = doel ? doel.haalt : ''; if (!doel) { wacht = .25; return uit; } veld(ik); }
      const eind = doel.gooi ? doel.sta : naast(doel.t); if (!eind) { doel = null; return uit; }
      const cel = g.hier(Math.floor(ik.x), Math.floor(ik.z)), [mx, mz] = doel.gooi ? [eind.x + .5, eind.z + .5] : mid(doel.t), dicht = doel.gooi ? Math.hypot(ik.x - mx, ik.z - mz) < .4 : doel.t.vloer ? Math.hypot(ik.x - mx, ik.z - mz) < .6 : cel === eind && g.ver(ik, doel.t) < .52;
      if (dicht && cel.s !== '=') {
        if (Math.hypot(ik.vx, ik.vz) > 3.4 && cel.s === '*') { stuur(eind.x + .5, eind.z + .5); return uit; }
        if (doel.gooi) { ik.kijk = doel.kijk; doe(ik, null, 'gooi'); wacht = .12 + (1 - vlug) * 1.1; doel = null; return uit; }
        ik.kijk = Math.atan2(mx - ik.x, mz - ik.z); const w = g.wat(ik, doel.t); if (!w) { if (doel.t.s === 'W' && wokStand(doel.t) === 'kook') { padT = Math.min(padT, .3); return uit; } doel = null; wacht = .1 + (1 - vlug) * .5; return uit; }
        doe(ik, doel.t, w); doel = null; wacht = .1 + (1 - vlug) * 1.1 * (.6 + toeval() * .8) + (toeval() < fout ? 2.5 : 0); return uit;
      }
      // het pad: terugrekenen vanaf het eind tot het vakje naast hem
      let n = eind.nr, stap1 = n; if (af[n] > 1e8 || !cel) { doel = null; wacht = .2; return uit; } const pad = [n]; while (van[n] >= 0 && pad.length < 99) { n = van[n]; pad.push(n); } pad.reverse(); let hierI = pad.indexOf(cel.nr); if (hierI < 0) { veld(ik); padT = 0; return uit; }
      const v = pad[hierI + 1]; if (v === undefined) { stuur(...(doel.t && !doel.t.vloer ? [klem(mx, eind.x + .3, eind.x + .7), klem(mz, eind.z + .3, eind.z + .7)] : [mx, mz])); }
      else { const q = T[v]; if (q.s === '=') { const b = g.brug(), over = ik.x > b + .32 && ik.x < b + 1.68; if (!over) { stuur(klem(b + 1, 1.5, 5.5), cel.z + .5); } else stuur(ik.x, q.z + .5 + (q.z > cel.z ? 1 : -1)); padT = Math.max(padT, .3); } else if (cel.s === '=') { stuur(ik.x, q.z + .5); padT = Math.max(padT, .3); } else { let r = q; for (let m = hierI + 2; m < pad.length && T[pad[m]].s !== '=' && (T[pad[m]].x === cel.x && q.x === cel.x || T[pad[m]].z === cel.z && q.z === cel.z); m++) r = T[pad[m]]; stuur(r.s === '=' ? q.x + .5 : r.x + .5, r.s === '=' ? q.z + .5 : r.z + .5); } }
      if (cel.s === '=') { const q = T[van[eind.nr] >= 0 ? pad[hierI + 1] : eind.nr]; if (q) stuur(ik.x, q.z + (q.z > cel.z ? .8 : .2)); }
      // loopt hij vast (de ander staat in de weg), dan even opzij
      if (Math.hypot(ik.x - lx, ik.z - lz) > .12) { lx = ik.x; lz = ik.z; vastT = 0; } else if ((vastT += dt) > .8 && cel.s !== '=' && !(v !== undefined && T[v].s === '=')) { zijT = .3; zij = -zij; vastT = 0; padT = 0; } if (zijT > 0) { zijT -= dt; const [a, b] = [uit.x, uit.z]; uit.x = -b * zij; uit.z = a * zij; }
      return uit;
    }
  };
}

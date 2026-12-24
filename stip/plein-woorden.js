// Tekenraden: de woorden, de runen en de keuring van een nagetekende rune. Zonder scherm, dus ook los te testen.
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lijst = (t) => t.trim().split(/\s*,\s*/);

/* ---------- woorden: makkelijk, gewoon, lastig ---------- */
export const WOORDEN = [
  lijst(`zon, maan, ster, boom, bloem, huis, auto, fiets, boot, vis, kat, hond, vogel, slang, spin, slak, muis, konijn, olifant, giraf, schildpad, vlinder, bij, eend, varken, koe, schaap, paard, kikker, krokodil, haai, walvis, octopus, krab, uil, pinguïn, leeuw, egel, banaan, appel, peer, kers, aardbei, druiven, ananas, wortel, paddenstoel, ei, kaas, brood, taart, ijsje, pizza, lolly, hamburger, donut, koekje, beker, fles, vork, lepel, mes, bord, stoel, tafel, bed, lamp, kaars, deur, raam, sleutel, slot, klok, bril, hoed, pet, schoen, sok, broek, trui, jurk, handschoen, sjaal, paraplu, tas, bal, ballon, vlieger, trein, bus, vliegtuig, raket, helikopter, tractor, sneeuwpop, wolk, regen, bliksem, regenboog, berg, eiland, hart, hand, voet, oor, oog, neus, mond, tand, robot, spook, kroon, cadeau, boek, potlood, schaar, hamer, ladder, tent, iglo, kasteel, brug, vlag, trommel, gitaar, bel, dobbelsteen, cactus, palmboom, blad, anker, magneet, kam`),
  lijst(`draak, eenhoorn, zeemeermin, piraat, ridder, heks, tovenaar, clown, astronaut, brandweerman, kapper, kok, dokter, koning, prinses, ninja, mummie, vampier, kangoeroe, kameel, zebra, neushoorn, nijlpaard, aap, eekhoorn, vleermuis, flamingo, papegaai, pauw, kwal, zeepaardje, zeester, dolfijn, inktvis, schorpioen, lieveheersbeestje, sprinkhaan, dinosaurus, ijsbeer, vos, wolf, bever, hert, struisvogel, kameleon, wasbeer, molen, vuurtoren, piramide, vulkaan, waterval, woestijn, zwembad, glijbaan, schommel, wip, achtbaan, reuzenrad, draaimolen, speeltuin, dierentuin, boerderij, tuinhuis, brandweerauto, ambulance, vrachtwagen, graafmachine, onderzeeër, zeilboot, kano, luchtballon, parachute, motor, skateboard, rolstoel, slee, step, kinderwagen, koptelefoon, telefoon, televisie, toetsenbord, fototoestel, stofzuiger, wasmachine, koelkast, magnetron, waterkoker, broodrooster, föhn, tandenborstel, toilet, douche, badkuip, spiegel, kapstok, boekenkast, wekker, zandloper, kompas, verrekijker, vergrootglas, schatkist, schatkaart, zaklamp, kampvuur, slaapzak, rugzak, hangmat, bijl, zaag, schep, gieter, kruiwagen, vogelhuisje, spinnenweb, regenlaars, badeend, teddybeer, legpuzzel, schaakbord, bowlingbal, voetbaldoel, basketbal, tennisracket, hockeystick, schaatsen, medaille, rietje, popcorn, patat, spaghetti, sushi, pannenkoek, gebakken ei, taartpunt, suikerspin, waterijsje, kerstboom, vuurwerk, verjaardag, tulp, zonnebloem, klaver, eikel, dennenappel, bijenkorf, vogelnest, mierenhoop, trompet, viool, piano, drumstel, microfoon`),
  lijst(`file, bruiloft, optocht, wedstrijd, orkest, goochelaar, koorddanser, buikspreker, slaapwandelaar, vuurspuwer, superheld, detective, inbreker, standbeeld, schaduw, echo, droom, nachtmerrie, heimwee, verliefd, jaloers, bang, moe, honger, dorst, jeuk, hik, niezen, kietelen, snurken, gapen, fluisteren, verstoppertje, touwtrekken, haasje-over, handstand, koprol, limbodansen, zwaartekracht, tijdmachine, zonsverduistering, melkweg, vallende ster, zwart gat, noorderlicht, eb en vloed, overstroming, aardbeving, lawine, tornado, windstil, mist, herfst, lente, middernacht, ochtendgymnastiek, fotosynthese, recycling, geheim, geluk, pech, wens, haast, stilte, ruzie, vriendschap, vrede, vrijheid, evenwicht, oneindig, onzichtbaar, reusachtig, spiegelbeeld, voetafdruk, vingerafdruk, wegwijzer, zebrapad, rotonde, snelweg, parkeerplaats, bushalte, douane, paspoort, bagage, kampeervakantie, zeeziek, zonnebrand, muggenbult, blaar, kiespijn, gipsbeen, röntgenfoto, thermometer, stethoscoop, wachtkamer, tandartsstoel, kapsel, snor, sproeten, rimpels, litteken, tatoeage, vlechten, stamboom, dagboek, flessenpost, postduif, liefdesbrief, handtekening, boekenwurm, luchtkasteel, zandkasteel, waterpistool, vogelverschrikker, muizenval, dominostenen, kettingreactie, knikkerbaan, doolhof, valkuil, geheime gang, ophaalbrug, uitkijktoren, wolkenkrabber, roltrap, draaideur, brievenbus, brandslang, stopcontact, kortsluiting, lege batterij, zoekmachine, wachtwoord, ruimtestation, ruimtewandeling, buitenaards wezen, vliegend tapijt, toverstaf, kristallen bol, drakenei, goudpot, drietand, olifant in een porseleinkast, kat in de zak, twee vliegen in één klap, water naar de zee dragen, een blok aan je been, vlinders in je buik, de kat uit de boom kijken`)
];
export const NIVEAUS = [['Makkelijk', [0]], ['Gewoon', [0, 1]], ['Lastig', [1, 2]]];

/* ---------- runen: elke rune is een rij lijnen van punten in een vak van 0 tot 1 (y naar beneden) ---------- */
const boog = (x, y, rx, ry, a, b, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const h = (a + (b - a) * i / n) * TAU; return [x + Math.cos(h) * rx, y + Math.sin(h) * ry]; });
// vloeiende lijn door de punten
const vloei = (p, dicht = false, n = 9) => { const uit = [], L = p.length, P = (i) => dicht ? p[(i + L) % L] : p[klem(i, 0, L - 1)]; for (let i = 0; i < (dicht ? L : L - 1); i++) for (let k = 0; k < n; k++) { const t = k / n, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); uit.push([0, 1].map((q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } uit.push(dicht ? uit[0] : p[L - 1]); return uit; };
const veel = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
// naam, trap (0 = makkelijk, 4 = heel lastig), lijnen, draak = wordt een grote draak
export const RUNEN = [
  ['Zon', 0, [boog(.5, .5, .45, .45, -.25, .75, 40)]],
  ['Berg', 0, [[[.02, .85], [.5, .12], [.98, .85], [.02, .85]]]],
  ['Golf', 0, [veel(40, (t) => [t, .5 - .2 * Math.sin(t * TAU * 1.5)])]],
  ['Bliksem', 0, [[[.66, 0], [.24, .54], [.72, .46], [.32, 1]]]],
  ['Steen', 0, [[[.08, .08], [.92, .08], [.92, .92], [.08, .92], [.08, .08]]]],
  ['Maan', 1, [vloei([[.72, .04], [.36, .12], [.12, .5], [.36, .88], [.72, .96], [.5, .74], [.42, .5], [.5, .26], [.72, .04]])]],
  ['Slakkenhuis', 1, [veel(60, (t) => { const h = t * TAU * 2.25, r = .05 + .43 * t; return [.5 + Math.cos(h) * r, .5 + Math.sin(h) * r]; })]],
  ['Hart', 1, [[...vloei([[.5, .3], [.36, .1], [.12, .14], [.04, .4], [.22, .68], [.5, .95]]), ...vloei([[.5, .95], [.78, .68], [.96, .4], [.88, .14], [.64, .1], [.5, .3]])]]],
  ['Zandloper', 1, [[[.12, .05], [.88, .05], [.12, .95], [.88, .95], [.12, .05]]]],
  ['Vis', 1, [vloei([[.98, .16], [.72, .42], [.4, .74], [.1, .62], [.02, .5], [.1, .38], [.4, .26], [.72, .58], [.98, .84]])]],
  ['Trap', 1, [[[0, 1], [0, .75], [.28, .75], [.28, .5], [.54, .5], [.54, .25], [.8, .25], [.8, 0], [1, 0]]]],
  ['Huis', 1, [[[.12, .98], [.12, .42], [.5, .04], [.88, .42], [.88, .98], [.12, .98]]]],
  ['Druppel', 1, [[...vloei([[.5, .02], [.3, .4], [.16, .68], [.28, .92], [.5, .98], [.72, .92], [.84, .68], [.7, .4], [.5, .02]])]]],
  ['Vuur', 2, [vloei([[.3, .96], [.08, .7], [.2, .42], [.34, .56], [.42, .02], [.7, .36], [.74, .56], [.86, .44], [.94, .72], [.7, .96], [.3, .96]])]],
  ['Ster', 2, [veel(5, (t) => { const h = -TAU / 4 + t * TAU * 2; return [.5 + .5 * Math.cos(h), .52 + .5 * Math.sin(h)]; })]],
  ['Oneindig', 2, [veel(56, (t) => { const h = t * TAU + TAU / 4, q = 1 + Math.sin(h) ** 2; return [.5 + .5 * Math.cos(h) / q, .5 + .92 * Math.sin(h) * Math.cos(h) / q]; })]],
  ['Rune van de wind', 2, [[[.3, 0], [.3, 1]], [[.3, .06], [.86, .3]], [[.3, .4], [.86, .64]]]],
  ['Rune van de reis', 2, [[[.2, 1], [.2, 0], [.78, .24], [.2, .5], [.84, 1]]]],
  ['Rune van het hert', 2, [[[.5, 0], [.5, 1]], [[.08, .06], [.5, .48], [.92, .06]]]],
  ['Rune van thuis', 2, [[[.12, 1], [.86, .34], [.5, 0], [.14, .34], [.88, 1]]]],
  ['Rune van de dag', 2, [[[.06, .06], [.06, .94], [.94, .06], [.94, .94], [.06, .06]]]],
  ['Wolk', 3, [[...boog(.24, .6, .2, .2, .35, .72, 12), ...boog(.5, .38, .26, .28, .54, .96, 16), ...boog(.78, .58, .2, .22, .78, 1.2, 14), [.2, .8]]]],
  ['Poort', 3, [[[0, .1], [1, .1]], [[.1, .34], [.9, .34]], [[.24, .1], [.2, 1]], [[.76, .1], [.8, 1]]]],
  ['Oog', 3, [[...vloei([[0, .5], [.25, .26], [.5, .18], [.75, .26], [1, .5], [.75, .74], [.5, .82], [.25, .74], [0, .5]])], boog(.5, .5, .17, .17, 0, 1, 20)]],
  ['Bloem', 3, [veel(80, (t) => { const h = t * TAU - TAU / 4, r = .33 + .16 * Math.cos(5 * (h + TAU / 4)); return [.5 + Math.cos(h) * r, .5 + Math.sin(h) * r]; })]],
  ['Lantaarn', 3, [[[.5, 0], [.5, .2]], [[.22, .2], [.78, .2], [.96, .5], [.78, .8], [.22, .8], [.04, .5], [.22, .2]], [[.28, .8], [.28, 1]], [[.72, .8], [.72, 1]]]],
  ['Rune van de berk', 3, [[[.2, 0], [.2, 1]], [[.2, .02], [.76, .25], [.2, .48], [.8, .74], [.2, .98]]]],
  ['Slangdraak', 1, [vloei([[.02, .8], [.16, .5], [.32, .66], [.46, .86], [.62, .58], [.52, .26], [.74, .08], [.96, .24]])], 1],
  ['Lusdraak', 2, [vloei([[0, .62], [.24, .78], [.5, .62], [.6, .3], [.42, .12], [.26, .32], [.42, .62], [.7, .7], [.98, .4]])], 1],
  ['Waterdraak', 3, [vloei([[.04, .92], [.4, .96], [.82, .84], [.88, .62], [.5, .56], [.14, .5], [.14, .28], [.5, .24], [.78, .28], [.94, .08]])], 1],
  ['Knoopdraak', 4, [vloei([[0, .86], [.2, .6], [.5, .3], [.8, .14], [.96, .34], [.76, .56], [.44, .52], [.12, .3], [.2, .08], [.42, .16], [.56, .5], [.66, .86], [.98, .9]])], 1],
  ['Keizersdraak', 4, [vloei([[.06, .98], [.02, .7], [.22, .56], [.4, .76], [.62, .92], [.86, .74], [.7, .5], [.4, .42], [.14, .3], [.3, .06], [.56, .16], [.78, .28], [.98, .06]])], 1]
].map(([naam, trap, lijnen, draak]) => ({ naam, trap, lijnen, draak: !!draak }));
export const spiegel = (l, om = false) => l.map((q) => q.map(([x, y]) => (om ? [1 - x, 1 - y] : [1 - x, y])));

/* ---------- keuring: hoe goed lijkt de tekening? ---------- */
export const lengte = (l) => l.reduce((s, q) => { for (let i = 1; i < q.length; i++) s += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); return s; }, 0);
// verdeel n punten gelijk over alle lijnen, met de richting van de lijn erbij: [x, y, rx, ry]
export function herbemonster(l, n = 96) {
  const tot = lengte(l), uit = []; if (!(tot > 0)) return uit; const st = tot / n; let rest = st / 2;
  for (const q of l) for (let i = 1; i < q.length; i++) { const [ax, ay] = q[i - 1], dx = q[i][0] - ax, dy = q[i][1] - ay, d = Math.hypot(dx, dy); if (!d) continue; let t = rest; for (; t < d; t += st) uit.push([ax + dx * t / d, ay + dy * t / d, dx / d, dy / d]); rest = t - d; }
  // richting over een klein stukje middelen, dan telt trillen van de vinger niet mee
  return uit.map((p, i) => { let x = 0, y = 0; for (let k = -2; k <= 2; k++) { const r = uit[i + k]; if (!r || Math.hypot(r[0] - p[0], r[1] - p[1]) > st * 3.2) continue; const s = r[2] * p[2] + r[3] * p[3] < -.2 ? 0 : 1; x += r[2] * s; y += r[3] * s; } const d = Math.hypot(x, y) || 1; return [p[0], p[1], x / d, y / d]; });
}
const midden = (p) => { let x = 0, y = 0, s = 0; for (const q of p) { x += q[0]; y += q[1]; } x /= p.length; y /= p.length; for (const q of p) s += (q[0] - x) ** 2 + (q[1] - y) ** 2; return { x, y, s: Math.sqrt(s / p.length) || 1 }; };
const zoek = (a, b) => a.map((p) => { let k = 0, m = 1e9; for (let i = 0; i < b.length; i++) { const d = (b[i][0] - p[0]) ** 2 + (b[i][1] - p[1]) ** 2; if (d < m) { m = d; k = i; } } return [k, Math.sqrt(m)]; });
// Geeft { pct, naar }: pct = 0 tot 100, naar(x, y) legt een punt van het voorbeeld over de tekening heen.
// Plek en grootte maken niet uit, een beetje scheef mag. Missende stukken, extra gekras en foute hoeken kosten punten.
export function keur(tekening, voorbeeld) {
  const A = herbemonster(tekening), B0 = herbemonster(voorbeeld), leeg = { pct: 0, naar: (x, y) => [x, y] }; if (A.length < 12) return leeg;
  const ma = midden(A), mb = midden(B0), a = A.map((p) => [(p[0] - ma.x) / ma.s, (p[1] - ma.y) / ma.s, p[2], p[3]]), b0 = B0.map((p) => [(p[0] - mb.x) / mb.s, (p[1] - mb.y) / mb.s, p[2], p[3]]);
  let r = 0, s = 1, tx = 0, ty = 0, b = b0, ab, ba; const leg = () => { const c = Math.cos(r) * s, d = Math.sin(r) * s, e = Math.cos(r), f = Math.sin(r); b = b0.map((p) => [p[0] * c - p[1] * d + tx, p[0] * d + p[1] * c + ty, p[2] * e - p[3] * f, p[2] * f + p[3] * e]); };
  for (let k = 0; k < 14; k++) {   // schuif, draai en rek het voorbeeld een klein beetje tot het zo goed mogelijk past
    ab = zoek(a, b); ba = zoek(b, a); const paar = [...ab.map(([j], i) => [b0[j], a[i]]), ...ba.map(([j], i) => [b0[i], a[j]])], n = paar.length; let px = 0, py = 0, qx = 0, qy = 0; for (const [p, q] of paar) { px += p[0]; py += p[1]; qx += q[0]; qy += q[1]; } px /= n; py /= n; qx /= n; qy /= n;
    let c = 0, d = 0, e = 0; for (const [p, q] of paar) { const x = p[0] - px, y = p[1] - py, u = q[0] - qx, v = q[1] - qy; c += x * u + y * v; d += x * v - y * u; e += x * x + y * y; } r = klem(Math.atan2(d, c), -.24, .24); s = klem((c * Math.cos(r) + d * Math.sin(r)) / e, .82, 1.22); tx = qx - s * (px * Math.cos(r) - py * Math.sin(r)); ty = qy - s * (px * Math.sin(r) + py * Math.cos(r)); leg();
  }
  ab = zoek(a, b); ba = zoek(b, a); const kw = (z) => Math.sqrt(z.reduce((t, q) => t + q[1] ** 2, 0) / z.length), top = (z) => z.map((q) => q[1]).sort((x, y) => x - y)[Math.floor(z.length * .93)];
  // richting: vergelijk met het best passende punt vlakbij, zodat kruisingen eerlijk tellen
  const scheef = (p, q) => p.reduce((t, x) => { let m = 1; const d0 = .22 ** 2; for (const y of q) { const d = (x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2; if (d < d0) m = Math.min(m, Math.abs(x[2] * y[3] - x[3] * y[2]) + d * 3); } return t + m; }, 0) / p.length;
  const af = (kw(ab) + kw(ba)) / 2, uit = Math.max(top(ab), top(ba)), hoek = (scheef(a, b) + scheef(b, a)) / 2, lang = Math.abs(Math.log(lengte(tekening) / ma.s / (lengte(voorbeeld) / mb.s * s))), fout = Math.max(0, af - .035) * 1.5 + Math.max(0, uit - .12) * .5 + Math.max(0, hoek - .05) * .85 + Math.max(0, lang - .1) * .7 + Math.abs(r) * .12;
  return { pct: Math.round(100 * Math.exp(-Math.pow(fout / .5, 1.3))), delen: { af, uit, hoek, lang, r }, naar: (x, y) => { const p = (x - mb.x) / mb.s, q = (y - mb.y) / mb.s; return [(p * Math.cos(r) * s - q * Math.sin(r) * s + tx) * ma.s + ma.x, (p * Math.sin(r) * s + q * Math.cos(r) * s + ty) * ma.s + ma.y]; } };
}

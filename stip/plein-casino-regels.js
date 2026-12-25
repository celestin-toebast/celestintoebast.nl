// Blackjack en roulette: regels, kansen en de beste zet. Zonder beeld en zonder geluid, zodat het los na te rekenen is.
// Kaarten zoals in plein-poker-regels.js: k = waarde * 4 + soort, waarde 0 = twee tot en met 12 = aas.
// Blackjack: 6 spellen kaarten, elke hand opnieuw geschud. Het huis past op elke 17, blackjack betaalt 3 op 2, verdubbelen mag op elke eerste twee kaarten, één keer splitsen, op gesplitste azen valt één kaart.

/* ---------- blackjack ---------- */
export const punt = (k) => { const w = k >> 2; return w === 12 ? 11 : Math.min(10, w + 2); };
// totaal van een hand. zacht = er telt een aas mee als 11
export function tel(kaarten) { let t = 0, a = 0; for (const k of kaarten) { const p = punt(k); t += p; if (p === 11) a++; } while (t > 21 && a) { t -= 10; a--; } return { t, zacht: a > 0 }; }
export const isBlackjack = (kaarten) => kaarten.length === 2 && tel(kaarten).t === 21;
export function schudSlof(rnd = Math.random) { const s = []; for (let i = 0; i < 312; i++) s.push(i % 52); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } return s; }

// verwachting per zet, met kaarten die niet opraken (scheelt bij 6 spellen nauwelijks). Uitkomst in inzetten: -1 = alles kwijt
const TREK = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((p) => [p, p === 10 ? 4 / 13 : 1 / 13]), erbij = (t, z, p) => { t += p; if (p === 11) { if (t > 21) t -= 10; else z = true; } if (t > 21 && z) { t -= 10; z = false; } return [t, z]; };
const huisMemo = new Map();
// kansen op de eindstand van het huis: [17, 18, 19, 20, 21, kapot]. Het huis keek al of het blackjack had
export function huisKans(open) {
  if (huisMemo.has(open)) return huisMemo.get(open); const uit = [0, 0, 0, 0, 0, 0], ga = (t, z, kans) => { if (t > 21) uit[5] += kans; else if (t >= 17) uit[t - 17] += kans; else for (const [p, q] of TREK) ga(...erbij(t, z, p), kans * q); };
  const mag = TREK.filter(([p]) => !(open === 11 && p === 10) && !(open === 10 && p === 11)), som = mag.reduce((a, [, q]) => a + q, 0); for (const [p, q] of mag) ga(...erbij(open, open === 11, p), q / som); huisMemo.set(open, uit); return uit;
}
const pasMemo = new Map(), trekMemo = new Map();
const pasEV = (t, open) => { if (t > 21) return { ev: -1, wint: 0 }; const s = t * 100 + open; if (pasMemo.has(s)) return pasMemo.get(s); const h = huisKans(open); let w = h[5], v = 0; for (let i = 0; i < 5; i++) if (t > 17 + i) w += h[i]; else if (t < 17 + i) v += h[i]; const r = { ev: w - v, wint: w }; pasMemo.set(s, r); return r; };
// nog een kaart, en daarna steeds het beste van passen en kaart
function trekEV(t, z, open) { const s = (t * 2 + (z ? 1 : 0)) * 100 + open; if (trekMemo.has(s)) return trekMemo.get(s); let ev = 0, wint = 0; for (const [p, q] of TREK) { const [a, b] = erbij(t, z, p), r = a > 21 ? { ev: -1, wint: 0 } : a === 21 ? pasEV(21, open) : beter(pasEV(a, open), trekEV(a, b, open)); ev += r.ev * q; wint += r.wint * q; } const r = { ev, wint }; trekMemo.set(s, r); return r; }
const beter = (a, b) => a.ev >= b.ev ? a : b;
const dubbelEV = (t, z, open) => { let ev = 0, wint = 0; for (const [p, q] of TREK) { const r = pasEV(erbij(t, z, p)[0], open); ev += 2 * r.ev * q; wint += r.wint * q; } return { ev, wint }; };
function splitsEV(p, open) { let ev = 0, wint = 0; for (const [q, k] of TREK) { const [t, z] = erbij(p, p === 11, q); const r = p === 11 ? pasEV(t, open) : beter(beter(pasEV(t, open), trekEV(t, z, open)), dubbelEV(t, z, open)); ev += 2 * r.ev * k; wint += r.wint * k; } return { ev, wint }; }

export const ZET = { pas: 'Passen', kaart: 'Kaart', dubbel: 'Verdubbelen', splits: 'Splitsen' };
// wat mag er: { pas, kaart, dubbel, splits }
export const mag = (hand, fiches, handen = 1) => ({ pas: true, kaart: true, dubbel: hand.k.length === 2 && fiches >= hand.inzet, splits: hand.k.length === 2 && handen === 1 && punt(hand.k[0]) === punt(hand.k[1]) && fiches >= hand.inzet });
// alle zetten met hun verwachting, beste eerst
export function zetten(kaarten, open, m) {
  const { t, zacht } = tel(kaarten), l = [['pas', pasEV(t, open)], ['kaart', trekEV(t, zacht, open)]]; if (m.dubbel) l.push(['dubbel', dubbelEV(t, zacht, open)]); if (m.splits) l.push(['splits', splitsEV(punt(kaarten[0]), open)]);
  return l.map(([doe, r]) => ({ doe, ...r })).sort((a, b) => b.ev - a.ev);
}
const opNaam = (p) => p === 11 ? 'een aas' : `een ${p}`;
// de beste zet met een korte uitleg in gewone taal
export function raad(kaarten, open, m) {
  const l = zetten(kaarten, open, m), { doe, wint } = l[0], { t, zacht } = tel(kaarten), p = punt(kaarten[0]), kapot = Math.round(huisKans(open)[5] * 100), zwak = open >= 2 && open <= 6, stuk = t <= 11 || zacht ? 0 : Math.round((t - 8) / 13 * 100); let tekst;
  if (doe === 'splits') tekst = p === 11 ? 'Azen splits je altijd. Op elke aas kan een tien vallen, en dan heb je 21.' : p === 8 ? 'Achten splits je altijd. Samen zijn ze 16, de slechtste hand. Los heb je twee keer een betere start.' : zwak ? `Stip staat zwak met ${opNaam(open)}. Splits, dan speel je met meer fiches terwijl jij goed staat.` : `Twee losse handen met ${opNaam(p)} zijn hier beter dan samen ${t}.`;
  else if (doe === 'dubbel') tekst = zacht ? `Stip staat zwak met ${opNaam(open)} en jij kunt met één kaart niet kapot. Verdubbel je inzet.` : `Met ${t} is de kans op een tien groot. Dit is hét moment om te verdubbelen.`;
  else if (doe === 'pas') tekst = t === 21 ? '21 is het hoogste wat er is. Passen dus.' : t >= 17 && !zacht || t >= 19 ? `${t} is sterk genoeg. ${zacht ? 'Laat hem staan.' : `Bij nog een kaart ga je in ${stuk} van de 100 keer kapot.`}` : zacht ? `${t} is hier genoeg. Stip staat niet sterk met ${opNaam(open)}.` : `Pas, ook al is ${t} laag. Stip gaat met ${opNaam(open)} in ${kapot} van de 100 keer zelf kapot.`;
  else tekst = t <= 11 && !zacht ? `Met ${t} kun je niet kapot. Neem altijd een kaart.` : zacht ? 'Neem een kaart. Je kunt niet kapot, want de aas telt dan als 1.' : `Stip staat sterk met ${opNaam(open)}. Met ${t} verlies je meestal als je past, dus neem een kaart.`;
  return { doe, wint, rond: Math.max(1, Math.round(wint * 20) * 5), tekst, zetten: l };
}
// uitslag van één hand: wat krijg je terug (inzet inbegrepen)
export function uitslag(hand, huis, gesplitst = false) { const a = tel(hand.k).t, b = tel(huis).t, bj = !gesplitst && isBlackjack(hand.k), hbj = isBlackjack(huis); if (a > 21) return { soort: 'kapot', terug: 0 }; if (bj && !hbj) return { soort: 'blackjack', terug: hand.inzet * 2.5 }; if (hbj && !bj) return { soort: 'verlies', terug: 0 }; if (b > 21 || a > b) return { soort: 'winst', terug: hand.inzet * 2 }; return a === b ? { soort: 'gelijk', terug: hand.inzet } : { soort: 'verlies', terug: 0 }; }

/* ---------- blackjack met meer spelers aan één tafel ---------- */
// De telefoon die deelt rekent alles uit en geeft gebeurtenissen terug; het beeld speelt die af, op beide telefoons dezelfde. De dichte kaart van het huis staat er pas in als hij omgaat.
// inzet = per speler, fiches = wat ieder daarna nog heeft (voor verdubbelen en splitsen), eerst = wie begint. t.aan = { p, h }: speler en hand die aan de beurt is, null = klaar
export function bjTafel(inzet, fiches, eerst = 0, slof = schudSlof()) {
  const n = inzet.length, t = { sp: inzet.map((b, p) => ({ fiches: fiches[p], handen: [{ k: [], inzet: b, vast: false }] })), huis: [], slof: [...slof], volg: inzet.map((_, i) => (eerst + i) % n), aan: null, klaar: false }, uit = [{ wat: 'begin', inzet: [...inzet] }];
  for (let r = 0; r < 2; r++) { for (const p of t.volg) uit.push(bjGeef(t, p, 0)); const k = t.slof.shift(); t.huis.push(k); uit.push(r ? { wat: 'dicht' } : { wat: 'huis', k }); }
  if (punt(t.huis[0]) >= 10) { uit.push({ wat: 'kijk' }); if (isBlackjack(t.huis)) return { t, uit: uit.concat(bjEinde(t)) }; } return { t, uit: uit.concat(bjVerder(t)) };
}
const bjGeef = (t, p, h) => { const k = t.slof.shift(); t.sp[p].handen[h].k.push(k); return { wat: 'kaart', p, h, k }; };
function bjVerder(t) { for (const p of t.volg) for (let h = 0; h < t.sp[p].handen.length; h++) { const q = t.sp[p].handen[h]; if (!q.vast && tel(q.k).t < 21) { t.aan = { p, h }; return []; } } return bjEinde(t); }
function bjEinde(t) {
  t.aan = null; t.klaar = true; const uit = [{ wat: 'om', k: t.huis[1] }], wacht = t.sp.some((s) => s.handen.some((h) => tel(h.k).t <= 21 && !(s.handen.length === 1 && isBlackjack(h.k)))); if (wacht) while (tel(t.huis).t < 17) { const k = t.slof.shift(); t.huis.push(k); uit.push({ wat: 'huis', k }); }
  uit.push({ wat: 'einde', uit: t.sp.map((s) => s.handen.map((h) => { const u = uitslag(h, t.huis, s.handen.length > 1); s.fiches += u.terug; return u; })) }); return uit;
}
export const bjMag = (t) => { const s = t.sp[t.aan.p]; return mag(s.handen[t.aan.h], s.fiches, s.handen.length); };
// een zet die niet mag telt als passen
export function bjDoe(t, zet) {
  if (!t.aan) return []; const { p, h } = t.aan, s = t.sp[p], q = s.handen[h], m = bjMag(t), uit = [];
  if (zet === 'kaart') uit.push(bjGeef(t, p, h));
  else if (zet === 'dubbel' && m.dubbel) { s.fiches -= q.inzet; uit.push({ wat: 'dubbel', p, h, n: q.inzet }); q.inzet *= 2; q.vast = true; uit.push(bjGeef(t, p, h)); }
  else if (zet === 'splits' && m.splits) { const [x, y] = q.k, vast = punt(x) === 11; s.fiches -= q.inzet; uit.push({ wat: 'splits', p, n: q.inzet }); s.handen = [{ k: [x], inzet: q.inzet, vast }, { k: [y], inzet: q.inzet, vast }]; uit.push(bjGeef(t, p, 0), bjGeef(t, p, 1)); }
  else { q.vast = true; uit.push({ wat: 'pas', p, h }); }
  return uit.concat(bjVerder(t));
}
// speler p is weg: zijn handen blijven staan zoals ze zijn
export function bjWeg(t, p) { for (const h of t.sp[p].handen) h.vast = true; return t.aan && t.aan.p === p ? bjVerder(t) : []; }

/* ---------- roulette: Europees wiel met één nul ---------- */
export const WIEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const RODE = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const kleurVan = (n) => n === 0 ? 'groen' : RODE.has(n) ? 'rood' : 'zwart';
// soorten inzetten. uit = winst per ingezette fiche. Een los nummer heet n0 tot en met n36
export const VAKKEN = { rood: { naam: 'Rood', uit: 1, bij: (n) => RODE.has(n) }, zwart: { naam: 'Zwart', uit: 1, bij: (n) => n > 0 && !RODE.has(n) }, even: { naam: 'Even', uit: 1, bij: (n) => n > 0 && n % 2 === 0 }, oneven: { naam: 'Oneven', uit: 1, bij: (n) => n % 2 === 1 }, laag: { naam: '1 t/m 18', uit: 1, bij: (n) => n > 0 && n < 19 }, hoog: { naam: '19 t/m 36', uit: 1, bij: (n) => n > 18 }, d1: { naam: '1 t/m 12', uit: 2, bij: (n) => n > 0 && n < 13 }, d2: { naam: '13 t/m 24', uit: 2, bij: (n) => n > 12 && n < 25 }, d3: { naam: '25 t/m 36', uit: 2, bij: (n) => n > 24 } };
export const vak = (id) => VAKKEN[id] || { naam: `Nummer ${id.slice(1)}`, uit: 35, bij: (n) => n === +id.slice(1) };
export const telVak = (id) => WIEL.filter(vak(id).bij).length;
export const draai = (rnd = Math.random) => Math.floor(rnd() * 37);
// inzet = { id: bedrag }. terug = inclusief je eigen inzet op de vakken die wonnen
export function rouletteUitslag(inzet, n) { let kwijt = 0, terug = 0; const goed = []; for (const [id, b] of Object.entries(inzet)) { if (!b) continue; kwijt += b; const v = vak(id); if (v.bij(n)) { terug += b * (v.uit + 1); goed.push(id); } } return { ingezet: kwijt, terug, goed }; }
// een avond op rood: elke beurt evenveel, of verdubbelen na verlies. lijn = je fiches na elke beurt
export function avond({ start = 1000, inzet = 10, beurten = 1000, verdubbel = false, rnd = Math.random } = {}) { let f = start, nu = inzet; const lijn = [f]; for (let i = 0; i < beurten; i++) { if (f < inzet) { lijn.push(f); continue; } const b = Math.min(f, nu), w = RODE.has(draai(rnd)); f += w ? b : -b; nu = verdubbel && !w ? nu * 2 : inzet; lijn.push(f); } return lijn; }

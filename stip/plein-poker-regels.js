// Pokercasino, de regels: Texas Hold'em zonder limiet, met bijpotten. Geen beeld en geen DOM, dus los te testen en later ook te gebruiken voor samen spelen.
// Een kaart is een getal van 0 tot 51: waarde = k >> 2 (0 = twee, 12 = aas), soort = k & 3 (0 schoppen, 1 harten, 2 ruiten, 3 klaveren). Fiches zijn altijd een veelvoud van 10.
export const EENHEID = 10, TEKENS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], SOORTEN = ['♠', '♥', '♦', '♣'];
export const EEN = ['twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'boer', 'vrouw', 'heer', 'aas'], MEER = ['tweeën', 'drieën', 'vieren', 'vijven', 'zessen', 'zevens', 'achten', 'negens', 'tienen', 'boeren', 'vrouwen', 'heren', 'azen'];
const KLEUR = ['schoppen', 'harten', 'ruiten', 'klaveren'];
export const RONDEN = ['preflop', 'flop', 'turn', 'river'], BLINDS = [[10, 20], [20, 40], [30, 60], [50, 100], [80, 160], [100, 200], [200, 400], [300, 600], [500, 1000]], HANDEN_PER_NIVEAU = 6;
export const kaart = (t) => TEKENS.indexOf(t.slice(0, -1)) * 4 + 'shrk'.indexOf(t.slice(-1));   // 'Ah' = hartenaas, '10s' = schoppentien

// de soorten handen, van laag naar hoog, met een voorbeeld en wat erbij hoort te liggen
export const HANDEN = [
  ['Hoge kaart', 'high card', 'Niets gelijk. Je hoogste kaart telt.', 'Ah Js 8r 5k 3h', 1], ['Eén paar', 'pair', 'Twee dezelfde waarden.', '10h 10k As 7r 4h', 2], ['Twee paar', 'two pair', 'Twee keer een paar.', 'Ks Kr 5h 5k 9s', 4], ['Drie gelijke', 'three of a kind', 'Drie dezelfde waarden.', '8s 8h 8k Kr 4s', 3], ['Straat', 'straight', 'Vijf op een rij.', '5h 6s 7r 8k 9h', 5],
  ['Kleur', 'flush', 'Vijf van dezelfde soort.', 'Ah Jh 8h 6h 2h', 5], ['Full house', 'full house', 'Drie gelijke en een paar.', 'Qs Qh Qr 9k 9s', 5], ['Vier gelijke', 'four of a kind', 'Vier dezelfde waarden.', '7s 7h 7r 7k As', 4], ['Kleurenstraat', 'straight flush', 'Een straat van één soort.', '6k 7k 8k 9k 10k', 5], ['Royal flush', 'royal flush', 'Tien tot en met aas van één soort. Hoger kan niet.', '10s Js Qs Ks As', 5]
].map(([naam, engels, wat, vb, n]) => ({ naam, engels, wat, kaarten: vb.split(' ').map(kaart), telt: n }));

/* ---------- waarde van een hand ---------- */
const klein = (n) => n === 'Eén paar' ? 'één paar' : n.toLowerCase(), straat = (m) => { for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) return h; return (m & 0x100f) === 0x100f ? 3 : -1; }, N = new Uint8Array(13), M = [0, 0, 0, 0];
// 5 tot 7 kaarten -> getal, hoger wint. Bovenste bits = soort hand (0 tot 9), daarna steeds 4 bits per bijkaart
export function score(k) {
  N.fill(0); M[0] = M[1] = M[2] = M[3] = 0; let alle = 0; for (let i = 0; i < k.length; i++) { const w = k[i] >> 2; N[w]++; M[k[i] & 3] |= 1 << w; alle |= 1 << w; }
  let fl = -1; for (let s = 0; s < 4; s++) { let m = M[s], c = 0; while (m) { m &= m - 1; c++; } if (c >= 5) fl = s; }
  if (fl >= 0) { const s = straat(M[fl]); if (s >= 0) return (s === 12 ? 9 : 8) << 20 | s << 16; }
  let v4 = -1, d1 = -1, d2 = -1, p1 = -1, p2 = -1; for (let w = 12; w >= 0; w--) { const n = N[w]; if (n === 4) v4 = v4 < 0 ? w : v4; else if (n === 3) { if (d1 < 0) d1 = w; else if (d2 < 0) d2 = w; } else if (n === 2) { if (p1 < 0) p1 = w; else if (p2 < 0) p2 = w; } }
  const bij = (m, aantal, plek) => { let u = 0; for (let w = 12; w >= 0 && aantal; w--) if (m >> w & 1) { u |= w << plek; plek -= 4; aantal--; } return u; };
  if (v4 >= 0) return 7 << 20 | v4 << 16 | bij(alle & ~(1 << v4), 1, 12);
  if (d1 >= 0 && (d2 >= 0 || p1 >= 0)) return 6 << 20 | d1 << 16 | Math.max(d2, p1) << 12;
  if (fl >= 0) return 5 << 20 | bij(M[fl], 5, 16);
  const s = straat(alle); if (s >= 0) return 4 << 20 | s << 16;
  if (d1 >= 0) return 3 << 20 | d1 << 16 | bij(alle & ~(1 << d1), 2, 12);
  if (p2 >= 0) return 2 << 20 | p1 << 16 | p2 << 12 | bij(alle & ~(1 << p1 | 1 << p2), 1, 8);
  if (p1 >= 0) return 1 << 20 | p1 << 16 | bij(alle & ~(1 << p1), 3, 12);
  return bij(alle, 5, 16);
}
export const soortVan = (s) => s >> 20, cijfer = (s, i) => s >> (16 - 4 * i) & 15;
// de vijf kaarten die tellen, uit 5 tot 7. Met minder dan vijf: gewoon alles
export function besteVijf(k) { if (k.length <= 5) return [...k]; let top = -1, uit = null; const n = k.length; for (let m = 0; m < 1 << n; m++) { let c = 0; for (let q = m; q; q &= q - 1) c++; if (c !== 5) continue; const v = k.filter((_, i) => m >> i & 1), s = score(v); if (s > top) { top = s; uit = v; } } return uit; }
// alleen de kaarten die de naam van de hand maken (het paar, de drie gelijke), zonder bijkaarten
export function kern(k) { if (k.length < 2) return [...k]; const s = score(k), t = soortVan(s), a = cijfer(s, 0), b = cijfer(s, 1), v = besteVijf(k); if (t >= 4 && t !== 7) return v; return v.filter((q) => q >> 2 === a || t === 2 && q >> 2 === b); }
export function zin(k) {
  const s = score(k), t = soortVan(s), a = cijfer(s, 0), b = cijfer(s, 1);
  return [() => `hoge kaart ${EEN[a]}`, () => `een paar ${MEER[a]}`, () => `twee paar: ${MEER[a]} en ${MEER[b]}`, () => `drie ${MEER[a]}`, () => `een straat tot en met de ${EEN[a]}`, () => { const v = besteVijf(k); return `een kleur, vijf keer ${KLEUR[v[0] & 3]}`; }, () => `een full house: drie ${MEER[a]} en twee ${MEER[b]}`, () => `vier ${MEER[a]}`, () => `een kleurenstraat tot en met de ${EEN[a]}`, () => 'een royal flush'][t]();
}
// waarom a wint van b (allebei 5 tot 7 kaarten), in één zin
export function waarom(a, b) {
  const x = score(a), y = score(b); if (x === y) return 'Precies even goed, dus de pot wordt gedeeld.'; if (x < y) return waarom(b, a); const s = soortVan(x), t = soortVan(y);
  if (s !== t) return `${HANDEN[s].naam} gaat voor ${klein(HANDEN[t].naam)}.`; let i = 0; while (cijfer(x, i) === cijfer(y, i)) i++; const p = cijfer(x, i), q = cijfer(y, i), hoofd = { 1: 1, 2: 2, 3: 1, 6: 2, 7: 1 }[s] || 0;
  if (i < hoofd) return `Allebei ${klein(HANDEN[s].naam)}, maar ${MEER[p]} zijn hoger dan ${MEER[q]}.`; if (s === 4 || s === 8) return `Allebei een straat, maar deze loopt door tot de ${EEN[p]}.`;
  return s === 0 ? `Niemand heeft iets gelijk. De ${EEN[p]} is hoger dan de ${EEN[q]}.` : `Allebei ${s === 5 ? 'een kleur' : 'hetzelfde'}. Dan telt de hoogste andere kaart: ${EEN[p]} gaat voor ${EEN[q]}.`;
}

/* ---------- toeval en kansen ---------- */
export function schud(rnd = Math.random) { const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; }
// hoe goed twee beginkaarten zijn (formule van Chen): azen = 20, slechtste = -1,5
export function begin(a, b) { let h = a >> 2, l = b >> 2; if (h < l) [h, l] = [l, h]; const w = h === 12 ? 10 : h === 11 ? 8 : h === 10 ? 7 : h === 9 ? 6 : (h + 2) / 2; if (h === l) return Math.max(5, w * 2); const g = h - l - 1; return w + ((a & 3) === (b & 3) ? 2 : 0) - (g > 3 ? 5 : [0, 1, 2, 4][g]) + (g < 2 && h < 10 ? 1 : 0); }
// kans om te winnen met kaarten k, geschat door het vaak uit te spelen. anderen = per tegenstander { min, raak }: hoe goed zijn begin minstens lijkt, en hoe vaak hij iets geraakt heeft
const T7 = new Array(7), A7 = new Array(7);
export function kans(k, bord, anderen, keer = 300, rnd = Math.random) {
  const vrij = []; for (let i = 0; i < 52; i++) if (!k.includes(i) && !bord.includes(i)) vrij.push(i); const nb = bord.length; let win = 0; const bs = nb >= 3 ? soortVan(score(bord.concat())) : 0, los = nb >= 3 ? new Array(nb + 2) : null;
  for (let t = 0; t < keer; t++) { let over = vrij.length; const pak = () => { const j = Math.floor(rnd() * over--), q = vrij[j]; vrij[j] = vrij[over]; vrij[over] = q; return q; }, hun = [];
    for (const o of anderen) { let a, b; for (let p = 0; p < 7; p++) { a = pak(); b = pak(); if (p === 6 || (begin(a, b) >= o.min && (!los || rnd() >= o.raak || (() => { for (let i = 0; i < nb; i++) los[i] = bord[i]; los[nb] = a; los[nb + 1] = b; const s = score(los); return soortVan(s) > bs; })()))) break; over += 2; } hun.push(a, b); }
    for (let i = 0; i < 5; i++) T7[i] = i < nb ? bord[i] : pak(); T7[5] = k[0]; T7[6] = k[1]; const mijn = score(T7); let gelijk = 1, goed = true; for (let i = 0; i < hun.length; i += 2) { for (let j = 0; j < 5; j++) A7[j] = T7[j]; A7[5] = hun[i]; A7[6] = hun[i + 1]; const s = score(A7); if (s > mijn) { goed = false; break; } if (s === mijn) gelijk++; } if (goed) win += 1 / gelijk; }
  return win / keer;
}

/* ---------- de tafel ---------- */
// spelers: lijst van fiches. Wie 0 fiches heeft doet niet meer mee
export function maakTafel(fiches, { dealer = -1, hand = 0 } = {}) { return { sp: fiches.map((f) => ({ fiches: f, inzet: 0, totaal: 0, k: [], uit: f <= 0, weg: f <= 0, gedaan: false, dicht: false, min: -9, raak: 0 })), bord: [], stapel: [], dealer, hand, fase: 'klaar', aan: -1, hoogste: 0, stap: 0, klein: 0, groot: 0, verhoogd: 0 }; }
const N_ = (t) => t.sp.length, volgende = (t, i, f) => { for (let n = 1; n <= N_(t); n++) { const j = (i + n) % N_(t); if (f(t.sp[j])) return j; } return -1; };
export const potVan = (t) => t.sp.reduce((a, p) => a + p.totaal, 0), inSpel = (t) => t.sp.filter((p) => !p.uit).length, blindsVan = (hand) => BLINDS[Math.min(BLINDS.length - 1, Math.floor((Math.max(1, hand) - 1) / HANDEN_PER_NIVEAU))];
const leg = (p, n) => { n = Math.min(n, p.fiches); p.fiches -= n; p.inzet += n; p.totaal += n; return n; };
// begint een hand. stapel = vaste volgorde van kaarten (voor de les). Geeft de gebeurtenissen terug, die het beeld afspeelt
export function nieuweHand(t, stapel = schud()) {
  t.hand++; [t.klein, t.groot] = blindsVan(t.hand); t.stapel = [...stapel]; t.bord = []; t.fase = 0; t.verhoogd = 0;
  for (const p of t.sp) Object.assign(p, { inzet: 0, totaal: 0, k: [], weg: p.fiches <= 0, uit: p.fiches <= 0, gedaan: false, dicht: false, min: -9, raak: 0 });
  const leeft = (p) => !p.weg; t.dealer = volgende(t, t.dealer, leeft); const twee = t.sp.filter(leeft).length === 2, sb = twee ? t.dealer : volgende(t, t.dealer, leeft), bb = volgende(t, sb, leeft);
  const uit = [{ wat: 'begin', dealer: t.dealer }, { wat: 'blind', i: sb, n: leg(t.sp[sb], t.klein), klein: true }, { wat: 'blind', i: bb, n: leg(t.sp[bb], t.groot) }];
  for (let r = 0; r < 2; r++) for (let n = 0, i = t.dealer; n < N_(t); n++) { i = (i + 1) % N_(t); if (leeft(t.sp[i])) { const k = t.stapel.shift(); t.sp[i].k.push(k); uit.push({ wat: 'kaart', i, k, n: r }); } }
  t.sb = sb; t.bb = bb; t.hoogste = t.groot; t.stap = t.groot; t.aan = volgende(t, bb, kan); if (t.aan < 0 || rondKlaar(t)) return uit.concat(verder(t)); return uit;
}
const kan = (p) => !p.uit && p.fiches > 0, moetNog = (t, p) => kan(p) && (!p.gedaan || p.inzet < t.hoogste);
// klaar als iedereen gelijk heeft ingelegd, of als er maar één over is die nog kan en die niets meer hoeft te betalen
const rondKlaar = (t) => { if (inSpel(t) < 2) return true; const nog = t.sp.filter((p) => moetNog(t, p)); if (!nog.length) return true; return nog.length === 1 && t.sp.filter(kan).length === 1 && nog[0].inzet >= Math.max(...t.sp.filter((p) => p !== nog[0] && !p.uit).map((p) => p.inzet)); };
// wat mag de speler die aan de beurt is? min en max zijn totalen voor deze ronde ("verhoog naar")
export function mag(t) { const p = t.sp[t.aan], mee = Math.min(p.fiches, Math.max(0, t.hoogste - p.inzet)), max = p.inzet + p.fiches, kanOp = max > t.hoogste && !p.dicht && t.sp.some((q) => q !== p && kan(q)); return { check: mee === 0, mee, verhoog: kanOp, min: Math.min(max, t.hoogste + Math.max(t.stap, t.groot)), max }; }
export function doe(t, { soort, naar = 0 }) {
  const i = t.aan, p = t.sp[i], m = mag(t), uit = [];
  if (soort === 'verhoog' && !m.verhoog) soort = 'mee'; if (soort === 'mee' && m.check) soort = 'check'; if (soort === 'check' && !m.check) soort = 'pas';
  if (soort === 'pas') { p.uit = true; uit.push({ wat: 'pas', i }); }
  else if (soort === 'check') uit.push({ wat: 'check', i });
  else if (soort === 'mee') { const n = leg(p, m.mee); p.min = Math.max(p.min, t.fase ? 3 : m.mee > t.groot ? 6 : 4); if (t.fase) p.raak = Math.max(p.raak, .5); uit.push({ wat: 'mee', i, n, allin: !p.fiches }); }
  else { naar = Math.round(naar / EENHEID) * EENHEID; naar = Math.max(m.min, Math.min(m.max, naar)); const eerst = t.hoogste === 0, sprong = naar - t.hoogste, n = leg(p, naar - p.inzet), vol = sprong >= Math.max(t.stap, t.groot); for (const q of t.sp) if (q !== p && kan(q)) { if (q.gedaan && !vol) q.dicht = true; else if (vol) q.dicht = false; q.gedaan = false; } if (vol) t.stap = sprong; t.hoogste = naar; t.verhoogd++; p.min = Math.max(p.min, t.fase ? 4 : 7); if (t.fase) p.raak = Math.max(p.raak, .75); uit.push({ wat: 'verhoog', i, n, naar, eerst, allin: !p.fiches }); }
  p.gedaan = true; if (rondKlaar(t)) return uit.concat(verder(t)); t.aan = volgende(t, i, (q) => moetNog(t, q)); return uit;
}
// volgende kaarten op tafel, of de afrekening
function verder(t) {
  const uit = []; for (;;) {
    // wat niemand kan meegaan komt terug
    const op = [...t.sp].sort((a, b) => b.inzet - a.inzet), te = op[0].inzet - op[1].inzet; if (te > 0) { op[0].inzet -= te; op[0].totaal -= te; op[0].fiches += te; uit.push({ wat: 'terug', i: t.sp.indexOf(op[0]), n: te }); }
    if (t.sp.some((p) => p.inzet)) uit.push({ wat: 'veeg', pot: potVan(t) }); for (const p of t.sp) { p.inzet = 0; p.gedaan = false; p.dicht = false; } t.hoogste = 0; t.stap = t.groot; t.verhoogd = 0;
    if (inSpel(t) < 2 || t.fase === 3) return uit.concat(afrekenen(t)); const open = t.sp.filter(kan).length < 2; if (open && !t.open) { t.open = true; uit.push({ wat: 'open', wie: t.sp.flatMap((p, i) => p.uit ? [] : [i]) }); }
    t.fase++; t.stapel.shift(); const k = t.stapel.splice(0, t.fase === 1 ? 3 : 1); t.bord.push(...k); uit.push({ wat: 'bord', k, fase: t.fase }); if (!open) { t.aan = volgende(t, t.dealer, kan); return uit; } }
}
// de potten: hoofdpot en bijpotten, met wie erom speelt
export function potten(t) { const uit = []; let vorig = 0; for (const g of [...new Set(t.sp.filter((p) => !p.uit).map((p) => p.totaal))].sort((a, b) => a - b)) { const n = t.sp.reduce((a, p) => a + Math.max(0, Math.min(p.totaal, g) - vorig), 0), wie = t.sp.flatMap((p, i) => !p.uit && p.totaal >= g ? [i] : []); if (n) uit.push({ n, wie }); vorig = g; } const rest = t.sp.reduce((a, p) => a + Math.max(0, p.totaal - vorig), 0); if (rest && uit.length) uit[uit.length - 1].n += rest; return uit; }
const naKnop = (t, i) => (i - t.dealer - 1 + N_(t)) % N_(t);
function afrekenen(t) {
  const uit = [], over = t.sp.flatMap((p, i) => p.uit ? [] : [i]), krijgt = t.sp.map(() => 0); t.open = false; t.aan = -1; t.fase = 'klaar';
  if (over.length === 1) { const n = potVan(t); t.sp[over[0]].fiches += n; krijgt[over[0]] = n; uit.push({ wat: 'einde', gepast: true, krijgt, winnaars: over, pot: n }); }
  else { const sc = t.sp.map((p) => p.uit ? -1 : score([...p.k, ...t.bord])), ps = potten(t), totaal = potVan(t); uit.push({ wat: 'toon', wie: over });
    for (const q of ps) { const top = Math.max(...q.wie.map((i) => sc[i])), w = q.wie.filter((i) => sc[i] === top); q.winnaars = w; const n = Math.floor(q.n / w.length / EENHEID) * EENHEID; let rest = q.n - n * w.length; for (const i of [...w].sort((a, b) => naKnop(t, a) - naKnop(t, b))) { const r = Math.min(rest, EENHEID); rest -= r; krijgt[i] += n + r; } }   // wat niet eerlijk te delen is, gaat per tientje naar wie het eerst na de knop zit
    krijgt.forEach((n, i) => { t.sp[i].fiches += n; }); const best = Math.max(...sc); uit.push({ wat: 'einde', gepast: false, krijgt, winnaars: over.filter((i) => sc[i] === best), potten: ps, pot: totaal, sc }); }
  for (const p of t.sp) p.totaal = p.inzet = 0; return uit;
}

/* ---------- samen op twee telefoons ---------- */
// wat speler w mag zien. Alles is gedraaid zodat hij zelf plek 0 is; van de anderen gaan alleen kaarten mee die open op tafel liggen, en de stapel nooit
export function zicht(t, ev, w) {
  const n = N_(t), d = (i) => i < 0 ? i : (i - w + n) % n, rij = (l) => l.map((_, j) => l[(j + w) % n]), open = new Set(ev.filter((e) => e.wie).flatMap((e) => e.wie));
  const uit = ev.map((e) => { const q = { ...e }; if (e.i !== undefined) q.i = d(e.i); if (e.dealer !== undefined) q.dealer = d(e.dealer); if (e.wat === 'kaart' && e.i !== w) delete q.k; if (e.wie) { q.wie = e.wie.map(d); q.k = e.wie.map((i) => [...t.sp[i].k]); } if (e.krijgt) q.krijgt = rij(e.krijgt); if (e.winnaars) q.winnaars = e.winnaars.map(d); if (e.sc) q.sc = rij(e.sc); if (e.potten) q.potten = e.potten.map((p) => ({ n: p.n, wie: p.wie.map(d), winnaars: p.winnaars.map(d) })); return q; });
  return { ev: uit, foto: { sp: rij(t.sp).map((p, j) => ({ ...p, k: j === 0 || open.has((j + w) % n) ? [...p.k] : [] })), bord: [...t.bord], stapel: [], dealer: d(t.dealer), hand: t.hand, fase: t.fase, aan: d(t.aan), hoogste: t.hoogste, stap: t.stap, klein: t.klein, groot: t.groot, verhoogd: t.verhoogd } };
}

/* ---------- de bots ---------- */
// los = gaat makkelijk mee, fel = verhoogt graag, bluf = doet alsof, slim = rekent goed (0 tot 1)
export const BOTS = [
  { id: 'kikker', naam: 'Kikker', wat: 'Wil alles zien. Gaat bijna altijd mee.', les: 'Bluf niet tegen Kikker, want hij gaat toch mee.', los: .85, fel: .15, bluf: .03, slim: .45 },
  { id: 'uil', naam: 'Uil', wat: 'Voorzichtig. Speelt alleen goede kaarten.', les: 'Als Uil verhoogt, heeft hij meestal echt iets.', los: .1, fel: .45, bluf: .03, slim: .9 },
  { id: 'vos', naam: 'Vos', wat: 'Een bluffer. Doet vaak alsof.', les: 'Vos bluft graag. Geloof hem niet altijd.', los: .45, fel: .7, bluf: .24, slim: .8 },
  { id: 'beer', naam: 'Beer', wat: 'Stoer. Zet graag veel in.', les: 'Beer verhoogt veel. Wacht op goede kaarten en ga dan mee.', los: .6, fel: .85, bluf: .1, slim: .6 }
];
export const anderenVan = (t, i) => t.sp.filter((p, j) => j !== i && !p.uit).map((p) => ({ min: p.min, raak: p.raak }));
// keuze van een bot. niveau 0 = makkelijk, 1 = gewoon, 2 = moeilijk. Kijkt alleen naar zijn eigen kaarten en wat iedereen op tafel ziet
export function botKeuze(t, bot, niveau = 1, rnd = Math.random) {
  const i = t.aan, p = t.sp[i], m = mag(t), pot = potVan(t), and = anderenVan(t, i), slim = Math.min(1, bot.slim * [.55, 1, 1.3][niveau]), weet = slim > .5 ? and : and.map(() => ({ min: -9, raak: 0 })), ruis = (rnd() - .5) * .22 * (1 - slim), e = Math.max(0, Math.min(1, kans(p.k, t.bord, weet, niveau > 1 ? 400 : 220, rnd) + ruis)), eerlijk = 1 / (and.length + 1);
  const los = bot.los + (niveau === 0 ? .15 : niveau === 2 ? -.12 : 0), bluf = bot.bluf * [.4, 1, 1.15][niveau], fel = bot.fel * [.55, 1, 1][niveau], kort = p.fiches + p.inzet < t.groot * 8, max = t.verhoogd >= 3 ? .9 : 1;
  const hoog = (f) => { const doel = t.hoogste + Math.max(t.groot, (pot + m.mee) * f); return m.max - doel < pot * .35 || kort && e > .5 ? m.max : doel; }, maat = t.fase === 0 && t.hoogste <= t.groot ? 0 : .4 + rnd() * .4;
  const zet = (f) => ({ soort: 'verhoog', naar: t.fase === 0 && t.hoogste <= t.groot && !kort ? t.groot * (2 + Math.round(rnd() * 2) / 2 + (fel > .6 ? .5 : 0)) : hoog(f) });
  if (m.check) { if (m.verhoog && e > eerlijk * 1.35 + (1 - eerlijk) * .12 && rnd() < .35 + fel * .6) return zet(maat); if (m.verhoog && t.verhoogd === 0 && and.length < 3 && rnd() < bluf) return zet(.5); return { soort: 'check' }; }
  const prijs = m.mee / (pot + m.mee), druk = Math.min(1, m.mee / Math.max(1, p.fiches + p.inzet)), marge = .1 - los * .2 + druk * (.16 - los * .06);
  if (m.verhoog && e > (t.verhoogd ? Math.max(eerlijk * 1.6, .5 + (t.verhoogd - 1) * .1) : eerlijk * 1.2 + .015) && rnd() < (.25 + fel * .65) * (t.verhoogd >= 3 ? (e > .8 ? .8 : 0) : max)) return zet(maat);
  if (m.verhoog && t.verhoogd < 2 && druk < .25 && and.length < 3 && rnd() < bluf * .5) return zet(.7);
  if (e > prijs + marge || (kort && e > eerlijk * 1.15)) return { soort: 'mee' }; if (t.fase === 0 && m.mee <= t.groot && rnd() < los) return { soort: 'mee' }; return { soort: 'pas' };
}

/* ---------- Stip als coach ---------- */
// wat heb je, hoe groot is de kans en wat zou Stip doen. Gebruikt nooit de kaarten van de anderen
export function advies(t, i, rnd = Math.random) {
  const p = t.sp[i], m = mag(t), and = anderenVan(t, i), e = kans(p.k, t.bord, and, 900, rnd), pot = potVan(t), eerlijk = 1 / (and.length + 1), pc = Math.max(1, Math.min(99, Math.round(e * 100))), rond = Math.min(95, Math.max(5, Math.round(pc / 5) * 5)), uit = { kans: e, rond, heb: heb(p.k, t.bord) };
  if (m.check) { if (m.verhoog && e > Math.min(.8, eerlijk * 1.5 + .06)) return { ...uit, doe: 'verhoog', naar: netjes(t, m, t.fase ? .5 : 0), tekst: 'Je staat er goed voor. Zet iets in, dan wordt de pot groter.' }; return { ...uit, doe: 'check', tekst: t.fase === 3 ? 'Check. Het kost niets om de kaarten te zien.' : 'Check. Dat is gratis en je ziet de volgende kaart.' }; }
  const prijs = m.mee / (pot + m.mee), nodig = Math.max(1, Math.round(prijs * 100)), som = `Meegaan kost ${m.mee}, in de pot zit ${pot}. Je moet dan minstens ${nodig}% kans hebben.`;
  if (m.verhoog && e > Math.max(t.verhoogd ? .55 : .3, eerlijk * (t.verhoogd ? 1.7 : 1.45)) && t.verhoogd < 3) return { ...uit, doe: 'verhoog', naar: netjes(t, m, t.fase ? .6 : 0), nodig, tekst: 'Sterke kaarten. Verhoog, dan betalen de anderen meer.' };
  const druk = m.mee / Math.max(1, p.fiches); if (e > prijs + .03 + (druk > .5 ? .06 : 0)) return { ...uit, doe: 'mee', nodig, tekst: `${som} Die heb je, dus ga mee.` };
  return { ...uit, doe: 'pas', nodig, tekst: `${som} Die heb je niet, dus pas.` };
}
const netjes = (t, m, f) => Math.max(m.min, Math.min(m.max, Math.round((f ? t.hoogste + (potVan(t) + m.mee) * f : Math.max(t.hoogste * 2.5, t.groot * 3)) / EENHEID) * EENHEID));
// wat je nu in handen hebt, in gewone woorden, plus wat er nog kan komen
export function heb(k, bord) {
  if (!bord.length) { const [a, b] = k[0] >> 2 >= k[1] >> 2 ? k : [k[1], k[0]], x = a >> 2, y = b >> 2; return x === y ? `een paar ${MEER[x]}` : `${EEN[x]} en ${EEN[y]}${(a & 3) === (b & 3) ? ', zelfde soort' : ''}`; }
  const al = [...k, ...bord], s = score(al), t = soortVan(s); let extra = ''; if (bord.length < 5 && t < 5) { const c = [0, 0, 0, 0]; al.forEach((q) => c[q & 3]++); const f = c.findIndex((n) => n === 4); if (f >= 0 && k.some((q) => (q & 3) === f)) extra = `. Nog één ${KLEUR[f]} en je hebt een kleur`; else if (t < 4) { let m = 0; al.forEach((q) => { m |= 1 << (q >> 2); }); let n = 0; for (let w = 0; w < 13; w++) if (!(m >> w & 1) && straat(m | 1 << w) >= 0) n++; if (n) extra = '. Nog één goede kaart en je hebt een straat'; } } return zin(al) + extra;
}

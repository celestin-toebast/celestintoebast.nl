// Drakendans zonder beeld en zonder geluid: de nummers als tekst, de partituur (wie speelt wat en wanneer), de danspasjes die daaruit volgen, en timing en punten.
// Nieuw nummer = een regel in NUMMERS. Alle melodieën zijn zelf bedacht: nooit een bestaand liedje overnemen.
// Een maat in een melodie is een woordje: elke letter is een even lang stukje (4/4: 8 of 16 letters, 3/4: 6). a = de grondtoon, b = een trap hoger, h = een octaaf hoger; A tot G liggen een octaaf lager. - = aanhouden, . = stil.
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), GROOT = [0, 2, 4, 5, 7, 9, 11], KLEIN = [0, 2, 3, 5, 7, 8, 10], DORISCH = [0, 2, 3, 5, 7, 9, 10];

/* ---------- begeleiding: per stijl wat drums, bas en akkoorden doen. 16 stukjes per maat (3/4: 12) ---------- */
// drums: k = grote trom, s = kleine trom, h = hihat, o = open hihat, c = klap, r = randtik, t/T = toms, m = tamboerijn, w = woodblock, x = bekken, d = taiko
const DRUM = {
  tel: ['w...w...w...w...'], zacht: ['k.......k.......', '..m...m...m...m.', '....r.......r...'], pop: ['k.....k.k.......', '....s.......s...', 'h.h.h.h.h.h.h.h.'], popvol: ['k.....k.k...k...', '....c.......c..s', 'h.h.h.h.h.h.o.h.', '..m...m...m...m.'],
  polka: ['k...k...k...k...', '..s...s...s...s.'], polkavol: ['k...k...k...k...', '..s...s...s..ss.', 'h.h.h.h.h.h.h.h.', '..m...m...m...m.'],
  funk: ['k..k......k..k..', '....s..r.r..s...', 'h.hhh.hhh.hhh.o.'], funkvol: ['k..k......kk.k..', '....c..r.r..c..s', 'hhhhhhhhhhhhhho.', '..m...m...m...m.'], funkbreek: ['k..k..t.k..T.t..', '....s.......s.ss', 'w..w..w...w.w...'],
  wals: ['k...........', '....r...r...'], walsvol: ['d...........', '....m...m.m.', 'k...........', '....r...r...'],
  house: ['k...k...k...k...', '..o...o...o...o.', '....c.......c...'], housevol: ['k...k...k...k...', '.ho..ho..ho..ho.', '....c.......c..c', 'm.mmm.mmm.mmm.mm'], opbouw: ['k...k...k...k...', 's...s...s...s...'], opbouw2: ['kkkkkkkk........', 'ssssssss........'], pads: ['h...h...h...h...'],
  rock: ['k...k.k...k.k...', '....s.......s...', 'h.h.h.h.h.h.h.h.'], rockvol: ['k...k.k.k.k.k...', '....s.......s.s.', 'x...o.o.o.o.o.o.'], rockriff: ['k.....k.k.......', '....s.......s...'], vul: ['k...k...k...k...', 's.s.ssttt.TTTsss'],
  samba: ['k..kk..kk..kk..k', 'r..r..r...r.r...', 'hhhhhhhhhhhhhhhh'], sambavol: ['k..kk..kk..kk..k', 'r..r..r...r.r...', 'mhhmmhhmmhhmmhhm', '......s.......ss'], sambabreek: ['d..d..d...d.d...', 'w..w..w...w.w...', 't..t.T..t.t.T.T.'], slot: ['k...............', 'x...............'], slot3: ['k...........', 'x...........'], stil: []
};
// bas: 1 = grondtoon, 3, 5, 8 = octaaf, 4 = kwart lager, - = aanhouden
const BAS = { lang: '1---------------', pop: '1-----1-5---5-1-', loop: '1---5---8---5---', polka: '1---4---1---4---', funk: '1..1..8.1.5.8.1.', funk2: '1..1..5.8..8.75.', wals: '1-----------', house: '..1...1...1...1.', house2: '1.11.11.1.11.18.', rock: '1.1.1.1.1.1.1.1.', rock2: '1.1.1.1.1.1.5.8.', samba: '1..14..41..14..4', stoot: '1...............', stoot3: '1...........', stil: '................' };
// akkoorden: x = kort, X = kort en hard, - = aanhouden, . = stil
const BEG = { tokkel: 'x..x..x...x.x...', tokkel2: 'x.x..xx.x.x..xx.', polka: '..x...x...x...x.', funk: '..x..x....x.x..x', funk2: 'x..x..x.x..x..x.', wals: '....x...x...', wals2: 'x.x.x.x.x.x.', house: 'x..x..x...x..x..', liggend: 'X---------------', liggend3: 'X-----------', rock: 'X-------X---X---', rock2: 'X-x-x-x-x-x-x-x-', samba: 'x..x..x...x..x..', stoot: 'X...............', stoot3: 'X...........', stil: '................' };
// welke instrumenten: lead = de melodie, beg = akkoorden, bas, extra = tweede stem, een octaaf of terts erbij
const D = (ak, mel, drum, bas, beg, meer = {}) => ({ ak: ak.split(' '), mel: mel.trim().split(/\s+/), drum, bas, beg, ...meer });

export const NUMMERS = [
  { id: 'lampion', naam: 'Lampionloop', stijl: 'Zonnige pop', kleur: 0xffa23a, bpm: 104, grond: 60, ladder: GROOT, klank: { lead: 'marimba', twee: 'fluit', beg: 'uke', bas: 'rond' }, leert: ['tik'], delen: {
    intro: D('1 5', 'c-e-h-e- g-e-b-e-', 'zacht', 'lang', 'tokkel'),
    a: D('1 5 6 4 1 5 4 5', 'c.e.h-e. g.e.b-.. c.f.h-f. f-e-d-.. c.e.h-e. g.h.i-.. k-j-h-f- g---..e.', 'pop', 'pop', 'tokkel'),
    r: D('4 5 3 6 4 5 1 1', 'h-h.h-i- i-g-e--- g-g.g-h- h-f-c--- f-f.h-k- k-i-g--- h-e-j-i- h-----..', 'popvol', 'loop', 'tokkel2', { vol: 1 }),
    b: D('6 3 4 1 6 3 4 5', 'f-----e- c------- d-----f- e------- h-----g- e------- f-h-k-j- i-------', 'zacht', 'lang', 'liggend', { lead: 'fluit' }),
    eind: D('1 1', 'h-e-c-e- h-------', 'pop slot', 'pop stoot', 'tokkel stoot')
  }, vorm: 'intro a r b r eind' },

  { id: 'polka', naam: 'Plukkiepolka', stijl: 'Dolle polka', kleur: 0x6fd34a, bpm: 132, grond: 67, ladder: GROOT, klank: { lead: 'accordeon', twee: 'fluit', beg: 'accordeonkort', bas: 'tuba' }, leert: ['tik', 'houd'], delen: {
    intro: D('1 5 1 1', 'e-e-e-e- g-g-g-g- h-e-c-e- h---....', 'polka', 'polka', 'polka'),
    a: D('1 1 5 5 5 5 1 1', 'e-ece-c- h-e-c--- d-bdd-b- g-d-b--- b-bcd-f- g-f-d-b- a-ceh-e- h-h-h...', 'polka', 'polka', 'polka'),
    b: D('4 4 1 1 5 5 5 1', 'f-ffh-f- d-f-h--- e-eeh-e- c-e-h--- d-ddg-d- b-d-g--- i-g-f-d- c-a-a---', 'polkavol', 'polka', 'polka', { vol: 1 }),
    t: D('6 6 2 2 5 5 1 1', 'f---h--- j---h--- i---h--- f------- g---i--- k---i--- j-h-e--- h-----..', 'zacht', 'loop', 'polka', { lead: 'fluit' }),
    eind: D('5 1', 'g-i-g-d- h---h...', 'polkavol slot', 'polka stoot', 'polka stoot')
  }, vorm: 'intro a b a t b eind' },

  { id: 'funk', naam: 'Kietelfunk', stijl: 'Vette funk', kleur: 0xff5f8f, bpm: 116, grond: 62, ladder: DORISCH, klank: { lead: 'koper', twee: 'bel', beg: 'clav', bas: 'slap' }, leert: ['tik', 'veeg'], delen: {
    intro: D('1 1 4 4', 'a..a..c.a....... a..a..c.d.c.a... d..d..f.d....... d..d..f.e...e...', 'funk', 'funk', 'funk'),
    a: D('1 1 4 4 1 1 4 5', 'a..c..d.e---d.c. a..c..d.e..gh--- f..f..h.f---d.b. d.f.h...f.d.b.a. h..h..g.h---e.g. h.g.e.d.c---a... d..d..f.h---f.d. e...e.e.e.......', 'funk', 'funk', 'funk'),
    r: D('3 7 4 1 3 7 4 1', 'j---h.g.e---g.h. i---g.e.d---e.g. h---f.d.f---h.i. j.i.h---......e. j---j.k.l---k.j. i---g.i.k---i.g. h.h.f.h.k---i.h. h-------........', 'funkvol', 'funk2', 'funk2', { vol: 1 }),
    breek: D('1 1 4 5', 'a.a.a...c.c.a... d.d.c...a....... f.f.f...h.h.f... e.e.e.e.e...e...', 'funkbreek', 'stoot', 'stoot'),
    eind: D('1', 'h...h...a.......', 'slot', 'stoot', 'stoot')
  }, vorm: 'intro a r a breek r eind' },

  { id: 'wals', naam: 'Bloesemwals', stijl: 'Zwierende wals', kleur: 0xff9ec8, bpm: 150, maat: 3, grond: 62, ladder: GROOT, klank: { lead: 'koto', twee: 'fluit', beg: 'harp', bas: 'rond' }, leert: ['tik', 'houd', 'veeg'], delen: {
    intro: D('1 5 1 5', 'a-c-e- b-e-i- a-c-e- i-----', 'wals', 'wals', 'wals'),
    a: D('1 6 4 1 2 1 5 5 1 6 4 1 4 5 1 1', 'e---f- h---f- f---e- c----- b---c- e---c- b---e- b----- e---f- f---h- h-i-j- l----- h---f- e---i- h----- h-....', 'wals', 'wals', 'wals'),
    b: D('4 5 3 6 4 5 1 1 4 5 3 6 4 5 1 1', 'f-hfh- e-iei- c-ece- f-hfj- jihfh- i-e-b- c-e-h- h----- f-hfh- e-iei- c-ece- f-hfj- h-i-h- i-j-i- h----- h-....', 'walsvol', 'wals', 'wals2', { vol: 1 }),
    eind: D('5 1', 'e-g-i- h-----', 'wals slot3', 'wals stoot3', 'wals stoot3')
  }, vorm: 'intro a b a2 b eind', anders: { a2: ['a', { drum: 'walsvol', lead: 'fluit', beg: 'wals2' }] } },

  { id: 'neon', naam: 'Neonstaart', stijl: 'Stuiterende house', kleur: 0x8a6bff, bpm: 124, grond: 57, ladder: KLEIN, klank: { lead: 'zaag', twee: 'bel', beg: 'plok', bas: 'house' }, pomp: 1, leert: ['tik', 'houd', 'veeg'], delen: {
    intro: D('1 6 3 7', 'h...h...h...h... h...h...f...f... g...g...g...g... g...g...i.......', 'house', 'stil', 'house', { lead: 'plok' }),
    a: D('1 6 3 7 1 6 3 7', 'h.h.e.h...h.j.h. f.f.c.f...f.h.f. g.g.e.g...g.j.g. g.g.d.g.i...g... h.h.e.h...j.k.l. j---h---f---h--- g---e---g---j--- i---------......', 'house', 'house', 'house', { lead: 'plok' }),
    op: D('6 7 1 7', 'f---f---f---f--- g---g---g---g--- h.h.h.h.h.h.h.h. iiiiiiii........', 'opbouw opbouw opbouw opbouw2', 'lang lang lang stoot', 'liggend liggend liggend stoot', { stijg: 1 }),
    drop: D('6 7 1 3 6 7 1 1', 'j..j..h.j..h..f. i..i..g.i..g..d. h..h..e.h..j..l. l...j...g....... j..j..h.j..k..l. k..k..i.k..i..g. h..j..l.o---l.j. h-----------....', 'housevol', 'house2', 'house', { vol: 1 }),
    rust: D('4 1 6 5', 'k-------j---h--- h-------e------- f-------h---j--- i-----------....', 'pads', 'lang', 'liggend', { lead: 'bel' }),
    eind: D('1', 'h...............', 'slot', 'stoot', 'stoot')
  }, vorm: 'intro a op drop rust op drop eind' },

  { id: 'rock', naam: 'Donderrock', stijl: 'Stampende rock', kleur: 0xff4a3a, bpm: 152, grond: 52, ladder: KLEIN, klank: { lead: 'gitaar', twee: 'gitaar', beg: 'kracht', bas: 'rock' }, leert: ['tik', 'houd', 'veeg', 'dubbel'], delen: {
    intro: D('1 1 1 1', 'h.hjk-j- h.hjn-l- h.hjk-j- l-l-l...', 'rockriff', 'rock', 'rock'),
    a: D('1 1 3 4 1 1 6 7', 'h.hjk-j- h-g-e--- j.jkl-j- k-----.. h.hjk-l- n-l-j-h- j-h-f-h- i-k-n---', 'rock', 'rock', 'rock'),
    r: D('6 7 1 3 6 7 1 1', 'o---m-j- n---k-i- l---j-h- j-k-l--- o---o-n- p---n-k- o------- o---....', 'rockvol', 'rock2', 'rock', { vol: 1 }),
    solo: D('1 7 6 7 1 7 6 7', 'o-lno-l- n-knn-k- m-jmm-j- k-ikn-p- onljkjhj ikikn-k- hjhjm-j- iknpn-k-', 'rock rock rock rock rock rock rock vul', 'rock', 'rock2'),
    eind: D('7 1', 'n-k-n-p- o-------', 'vul slot', 'rock stoot', 'rock stoot')
  }, vorm: 'intro a r a solo r eind' },

  { id: 'samba', naam: 'Zonnesamba', stijl: 'Warme samba', kleur: 0x2fd0c0, bpm: 110, grond: 65, ladder: GROOT, klank: { lead: 'marimba', twee: 'koper', beg: 'uke', bas: 'rond' }, leert: ['tik', 'houd', 'veeg', 'dubbel'], delen: {
    intro: D('1 1 5 5', 'c..c..c...c.c... c..c..e...e.e... d..d..d...d.d... e..e..g...i.....', 'samba', 'stoot', 'stil'),
    a: D('1 6 2 5 1 6 2 5', 'c..e..h...e.c... c..f..h...f.c... d..f..i...f.d... e..g..i---...... j..j..h.j..h.e.. h..h..f.h..f.c.. i..i..h.f..d..b. e...e...e.g.i...', 'samba', 'samba', 'samba'),
    r: D('4 5 3 6 2 5 1 1', 'k...k.j.h...f... i...i.h.g...e... j...j.i.e...c... h...h.g.f...h... k..k..i.k..i.f.. l..l..i.l..i.g.. j---h---e---h--- h-------........', 'sambavol', 'samba', 'samba', { vol: 1 }),
    breek: D('1 1 5 5', 'a..a..a...a.a... c..c..c...c.c... b..b..b...b.b... e..e..g..i......', 'sambabreek', 'stil', 'stil'),
    eind: D('1', 'h..h..h.........', 'slot', 'stoot', 'stoot')
  }, vorm: 'intro a r breek a2 r eind', anders: { a2: ['a', { eerste: 4 }] } }
];
export const NIVEAUS = ['Makkelijk', 'Gewoon', 'Moeilijk'], KIJK = [2.1, 1.75, 1.4];   // KIJK = zo veel tellen van tevoren zie je een steen aankomen

/* ---------- partituur: alle noten van een nummer, met tijd in seconden. De eerste maat (bij een wals twee) is aftellen ---------- */
const trap = (n, i) => n.grond + 12 * Math.floor(i / 7) + n.ladder[((i % 7) + 7) % 7], letter = (c) => c >= 'a' ? c.charCodeAt(0) - 97 : c.charCodeAt(0) - 65 - 7;
const bakP = new Map();
export function partituur(n) {
  if (bakP.has(n.id)) return bakP.get(n.id); const M = n.maat || 4, st = M * 4, s16 = 60 / n.bpm / 4, voor = M === 3 ? 2 : 1, noten = [], mel = [], delen = [], maten = []; let maat = voor;
  const T = (m, s) => (m * st + s) * s16, zet = (i, t, d, m, v, stem = 0, pan = 0) => noten.push({ i, t, d, m, v, stem, pan });
  for (let m = 0; m < voor; m++) for (let q = 0; q < M; q++) zet('w', T(m, q * 4), .1, q ? 0 : 1, .8);
  const maatVan = (s, i) => { const l = s.split(' '); return l[Math.min(i, l.length - 1)]; };
  for (const naam of n.vorm.split(' ')) {
    const [bron, meer] = (n.anders || {})[naam] || [naam, {}], b = { ...n.delen[bron], ...meer }, aant = Math.min(b.ak.length, b.eerste || 99); delen.push({ naam: bron, t: T(maat, 0), maat, n: aant, vol: b.vol || 0 });
    let hang = null;
    for (let k = 0; k < aant; k++, maat++) {
      const ak = +b.ak[k] - 1, wortel = trap(n, ak) % 12, akk = [0, 2, 4].map((q) => ((trap(n, ak + q) % 12) + 12) % 12); maten.push({ maat, t: T(maat, 0), deel: naam, vol: b.vol || 0 });
      // melodie
      const w = b.mel[k], stap = st / w.length; [...w].forEach((c, j) => { const t = T(maat, j * stap); if (c === '-') { if (hang) hang.d += stap * s16; return; } hang = null; if (c === '.') return; const i = letter(c); hang = { t, d: stap * s16, m: trap(n, i), i, s: j * stap, maat, sterk: j * stap % 4 === 0, akk: akk.includes(((trap(n, i) % 12) + 12) % 12) }; mel.push(hang); hang.lead = b.lead || n.klank.lead; hang.vol = b.vol || 0; });
      // drums
      const dr = DRUM[maatVan(b.drum, k)]; dr.forEach((r) => { [...r].forEach((c, j) => { if (c !== '.') zet(c, T(maat, j), .2, 0, (j % 4 ? .72 : 1) * (b.vol ? 1 : .9), 0, c === 'h' || c === 'o' ? .25 : c === 'm' ? -.35 : c === 't' ? -.3 : c === 'T' ? .3 : 0); }); });
      if (k === 0 && naam !== 'intro' && b.vol) zet('x', T(maat, 0), 1, 0, .8, 0, -.2);
      if (k === aant - 1 && aant > 3 && !/breek|vul|opbouw|slot|zacht|wals|pads/.test(maatVan(b.drum, k))) ['s', 's', 't', 'T'].forEach((c, j) => zet(c, T(maat, 12 + j), .2, 0, .5 + j * .12, 0, 0));
      // bas: rond de E van een basgitaar
      const bp = BAS[maatVan(b.bas, k)]; let bn = null; const laag = 36 + ((wortel - 0 + 12) % 12) - (wortel > 7 ? 12 : 0); for (let j = 0; j < st; j++) { const c = bp[j] || '.'; if (c === '-') { if (bn) bn.d += s16; } else if (c === '.') bn = null; else { const q = { 1: 0, 3: 4, 4: -5, 5: 7, 7: 10, 8: 12 }[c]; zet(n.klank.bas, T(maat, j), s16, laag + q, j % 4 ? .85 : 1); bn = noten[noten.length - 1]; } }
      // akkoorden, dicht bij elkaar rond de C in het midden
      const gp = BEG[maatVan(b.beg, k)]; let gn = []; const tonen = n.klank.beg === 'kracht' ? [laag + 12, laag + 19, laag + 24] : akk.map((q) => 55 + ((q - 55) % 12 + 12) % 12).sort((x, y) => x - y); for (let j = 0; j < st; j++) { const c = gp[j] || '.'; if (c === '-') gn.forEach((q) => { q.d += s16; }); else if (c === '.') gn = []; else gn = tonen.map((m, q) => { zet(n.klank.beg, T(maat, j) + (/uke|harp|koto/.test(n.klank.beg) ? q * .012 : 0), s16, m, (c === 'X' ? 1 : .8) * (j % 4 ? .85 : 1), 0, (q - 1) * .3); return noten[noten.length - 1]; }); }
      // stijgende ruis bij een opbouw
      if (b.stijg && k === 0) zet('stijg', T(maat, 0), T(aant - 1, 8), 0, 1);
    }
  }
  for (const q of mel) { zet(q.lead, q.t, q.d, q.m, q.sterk ? 1 : .86, 1); if (q.vol) zet(n.klank.twee, q.t, q.d, q.m + (n.id === 'rock' ? 7 : 12), .42, 0, .3); }
  const duur = T(maat, 0) + 1.2; noten.sort((a, b2) => a.t - b2.t); const uit = { noten, mel, delen, maten, duur, s16, st, tel: s16 * 4, voor, start: T(voor, 0), eind: T(maat, 0) }; bakP.set(n.id, uit); return uit;
}

/* ---------- pasjes: uit de melodie. Makkelijk en Gewoon zijn altijd met één duim te doen ---------- */
// noot: { t, baan 0..2, soort 'tik' | 'houd' | 'veeg', duur, ri -1 | 0 | 1 (links, omhoog, rechts) }
export function maakPasjes(n, niv) {
  const p = partituur(n), { mel, tel, s16 } = p, uit = [], kan = (s) => n.leert.includes(s) || niv === 2, ruim = [.8, Math.max(.27, tel * .49), .125][niv], houdMin = [1.9, 1.45, 1.45][niv] * tel, wissel = [.3, .3, .2][niv];
  // hoogte in de zin -> baan: per twee maten verdelen we de tonen over links, midden en rechts, zodat een herhaling ook hetzelfde pasje geeft
  const zinnen = new Map(), zinVan = (q) => Math.floor((q.maat - p.voor) / 2); for (const q of mel) { const z = zinVan(q); if (!zinnen.has(z)) zinnen.set(z, []); zinnen.get(z).push(q.i); } const baanVan = (q) => { const l = zinnen.get(zinVan(q)), a = Math.min(...l), b = Math.max(...l); return b === a ? [1, 0, 1, 2][Math.floor(q.s / 4) % 4] : Math.min(2, Math.floor((q.i - a) / (b - a + .001) * 3)); };
  let bezet = -9, vorig = null;
  mel.forEach((q, j) => {
    const naastTel = q.s % 4, half = q.s % 2, ruimte = niv || (q.maat - p.voor) % 4 !== 2 ? ruim : Math.max(.45, tel * .98);   // Makkelijk: elke derde maat iets drukker
     if (niv === 0 && naastTel) return; if (niv === 1 && half && tel < .75) { const v = mel[j - 1]; if (!v || q.t - v.t < ruimte) return; }
    if (q.t < bezet + ruimte - .004) return; const gat = vorig ? q.t - (vorig.t + vorig.duur) : 9; let baan = baanVan(q);
    if (niv < 2 && vorig && gat < wissel + .3 && Math.abs(baan - vorig.baan) > 1) baan = 1;                               // snel achter elkaar: nooit van links naar rechts springen
    const rij = uit.slice(-3); if (rij.length === 3 && rij.every((r) => r.baan === baan) && gat < 1.2) baan = baan === 1 ? (q.i % 2 ? 2 : 0) : 1;   // niet eindeloos dezelfde baan
    let soort = 'tik', duur = 0; if (kan('houd') && q.d >= houdMin - .01) { soort = 'houd'; duur = Math.min(q.d - Math.min(.12, q.d * .12), 3.2 * tel); }
    const laatst = !mel[j + 1] || mel[j + 1].t - q.t >= tel * 1.45, kop = q.s === 0 && p.delen.some((d) => d.maat === q.maat); if (soort === 'tik' && kan('veeg') && (laatst && (q.maat - p.voor) % 2 || kop) && gat > .2) soort = 'veeg';
    vorig = { t: q.t, baan, soort, duur, ri: soort === 'veeg' ? baan - 1 : 0 }; uit.push(vorig); bezet = q.t + duur;
    // twee tegelijk: alleen op Moeilijk, op de klap van het refrein en bij lange tonen
    if (niv === 2 && soort !== 'houd' && kan('dubbel') && q.sterk && q.vol && q.s === 0) uit.push({ t: q.t, baan: baan === 2 ? 0 : 2, soort: 'tik', duur: 0, ri: 0 });
    if (niv === 2 && duur > tel * 1.4) for (let e = tel; e < duur - tel * .4; e += tel) uit.push({ t: q.t + e, baan: (baan + 1 + (Math.round(e / tel) % 2)) % 3, soort: 'tik', duur: 0, ri: 0 });
  });
  // opvullen: een tussenpasje in het refrein (Moeilijk: overal), en op Moeilijk soms een snelle aanloop
  if (niv) { const vol = (t) => p.maten.findLast((m) => m.t <= t + .01).vol, bij = []; uit.sort((a, b) => a.t - b.t); let af = -9; uit.forEach((q, i) => { const w = uit[i - 1], leeg = w ? q.t - Math.max(af, w.t + w.duur) : 0; if (w && leeg > 0 && q.t - w.t > .01) { const naast = niv === 1 || q.baan !== 1 ? 1 : i % 2 ? 0 : 2; if (leeg >= tel * .95 && leeg < tel * 3 && (niv === 2 || vol(q.t) && tel > .45)) bij.push({ t: q.t - tel / 2, baan: naast, soort: 'tik', duur: 0, ri: 0 }); if (niv === 2 && s16 >= .124 && leeg >= tel * .45 && vol(q.t) && Math.abs((q.t - p.start) / tel % 2) < .02) bij.push({ t: q.t - s16, baan: q.baan, soort: 'tik', duur: 0, ri: 0 }); } af = Math.max(af, q.t + q.duur); }); uit.push(...bij); }
  uit.sort((a, b) => a.t - b.t || a.baan - b.baan); uit.forEach((q, i) => { q.nr = i; }); return uit;
}

/* ---------- timing en punten ---------- */
export const VENSTER = { super: .055, goed: .105, net: .16 }, WAARDE = { super: 1, goed: .7, net: .4, mis: 0 }, KEER = [[24, 3], [8, 2], [0, 1]], STER = [.45, .7, .88], PLAAG = 20;   // PLAAG = zo veel op een rij en je plaagt de ander
export const keerVan = (reeks) => KEER.find(([n]) => reeks >= n)[1], sterVan = (deel) => STER.filter((s) => deel >= s - 1e-9).length;
export function maakRonde(pasjes, meld = () => {}, top = 0) {
  const N = pasjes.map((q) => ({ ...q, st: '', fout: 0, vast: false })), wacht = [null, null, null], vast = [null, null, null], zwaar = N.reduce((a, q) => a + (q.soort === 'houd' ? 2 : 1), 0) || 1; let eerst = 0, ruw = 0, goed = 0;
  const R = { N, reeks: 0, beste: 0, sfeer: .35, tel: { super: 0, goed: 0, net: 0, mis: 0 }, fouten: [], top, zwaar, get punten() { return R.top ? Math.round(ruw / R.top * 1e5) : ruw; }, get deel() { return goed / zwaar; }, get ster() { return sterVan(goed / zwaar); }, get klaar() { return eerst >= N.length && !vast.some(Boolean); }, get alles() { return !R.tel.mis; } };
  const bij = (w) => { ruw += w * keerVan(R.reeks); goed += w; };
  const raak = (q, kw, fout) => { q.st = kw; q.fout = fout; R.tel[kw]++; if (kw === 'mis') { R.reeks = 0; R.sfeer = klem(R.sfeer - .07); } else { R.reeks++; R.beste = Math.max(R.beste, R.reeks); R.sfeer = klem(R.sfeer + { super: .028, goed: .018, net: .006 }[kw]); R.fouten.push(fout); bij(WAARDE[kw]); } if (q.soort === 'houd' && kw !== 'mis') { q.vast = true; q.tot = q.t; vast[q.baan] = q; } while (eerst < N.length && N[eerst].st) eerst++; meld(kw, q, fout); };
  const kw = (f) => { f = Math.abs(f); return f <= VENSTER.super ? 'super' : f <= VENSTER.goed ? 'goed' : 'net'; };
  // een ingehouden steen levert punten op zolang je vasthoudt
  const houdBij = (q, t) => { const e = Math.min(t, q.t + q.duur); if (e > q.tot) { bij((e - q.tot) / q.duur); q.tot = e; } };
  const stop = (q, t) => { houdBij(q, t); vast[q.baan] = null; q.vast = false; const af = q.t + q.duur - q.tot < .16; if (af) { houdBij(q, q.t + q.duur); q.af = true; } meld(af ? 'houdaf' : 'houdlos', q, 0); };
  Object.assign(R, {
    druk(baan, t) { let best = null; for (let i = eerst; i < N.length && N[i].t < t + VENSTER.net; i++) { const q = N[i]; if (q.st || q.baan !== baan || q === wacht[baan]?.q || Math.abs(q.t - t) > VENSTER.net) continue; if (!best || Math.abs(q.t - t) < Math.abs(best.t - t)) best = q; } if (!best) { goed = Math.max(0, goed - .05); ruw = Math.max(0, ruw - .05); return null; } if (best.soort === 'veeg') wacht[baan] = { q: best, t }; else raak(best, kw(t - best.t), t - best.t); return best; },
    // t = nu, ri = welke kant op. De neerzet en de veeg tellen allebei: de beste van de twee
    veeg(baan, ri, t) { const w = wacht[baan]; if (!w) return false; wacht[baan] = null; const a = w.t - w.q.t, b = t - .05 - w.q.t, f = Math.abs(a) < Math.abs(b) ? a : b; raak(w.q, ri === w.q.ri ? kw(f) : 'net', f); return true; },
    los(baan, t) { const w = wacht[baan]; if (w) { wacht[baan] = null; raak(w.q, 'net', w.t - w.q.t); } if (vast[baan]) stop(vast[baan], t); },
    stap(t) { for (const q of vast) if (q) { if (t >= q.t + q.duur) stop(q, t); else houdBij(q, t); } wacht.forEach((w, b) => { if (w && t > w.q.t + VENSTER.net + .12) { wacht[b] = null; raak(w.q, 'net', w.t - w.q.t); } }); for (let i = eerst; i < N.length && N[i].t < t - VENSTER.net; i++) if (!N[i].st && wacht[N[i].baan]?.q !== N[i]) raak(N[i], 'mis', 0); while (eerst < N.length && N[eerst].st) eerst++; }
  });
  if (!top) { const p = maakRonde(pasjes, () => {}, -1); for (const g of beurten(pasjes)) { p.stap(g.t); g.doe(p); } p.stap(1e6); R.top = p.ruw(); } R.ruw = () => ruw; return R;
}
// wat een volmaakte speler doet, op volgorde van tijd. fout(q) = zo veel seconden ernaast
export function beurten(pasjes, fout = () => 0) { const l = []; for (const q of pasjes) { const f = fout(q); if (f === null) continue; l.push({ t: q.t + f, doe: (r) => { r.druk(q.baan, q.t + f); if (q.soort === 'tik') r.los(q.baan, q.t + f); } }); if (q.soort === 'veeg') l.push({ t: q.t + f + .05, doe: (r) => { r.veeg(q.baan, q.ri, q.t + f + .05); r.los(q.baan, q.t + f + .05); } }); if (q.soort === 'houd') l.push({ t: q.t + q.duur + .02, doe: (r) => r.los(q.baan, q.t + q.duur + .02) }); } return l.sort((a, b) => a.t - b.t); }

/* ---------- ijken: hoeveel later komt je tik binnen dan de maat? ---------- */
export const midden = (l) => { const s = [...l].sort((a, b) => a - b), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : 0; };
// tikken en slagen in seconden. Geeft null als het te slordig was
export function ijk(tikken, slagen) { const v = tikken.map((t) => { let b = null; for (const s of slagen) { const d = t - s; if (d > -.18 && d < .42 && (b === null || Math.abs(d - .08) < Math.abs(b - .08))) b = d; } return b; }).filter((x) => x !== null); if (v.length < 5) return null; const m = midden(v), sp = midden(v.map((x) => Math.abs(x - m))); return sp > .055 ? null : klem(m, -.05, .4); }

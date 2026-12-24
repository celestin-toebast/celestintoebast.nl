// Drakenkart op twee telefoons. Elke telefoon rekent zijn eigen speler uit, telefoon 0 (die de vraag stelde) ook de computerspelers en de gemeenschappelijke klok. Zo reageert je eigen stuur altijd meteen.
// Beide kanten sturen steeds hun hele toestand, dus een bericht mag zoekraken. Gebeurtenissen (kart-regels.js, zend) gaan mee tot de ander ze heeft bevestigd.
// Rechtstreeks (ctx.samen.snel) 30 keer per seconde, anders via Supabase (ctx.samen.stuur) hoogstens 8 keer.
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), AFTEL = 3.6;

// samen = ctx.samen, vast = wat ik over mezelf vertel (object, mag steeds veranderen), weg() = de ander is gestopt
export function maakKartSamen({ samen, vast, weg }) {
  const { ik, zaad } = samen, nu = () => Date.now(), logboek = []; let ander = null, dicht = false, race = null, raceNr = 0, begin = 0, volgNr = 0, gehad = 0, gezien = -1, nr = 0, echo = null, laatst = nu(), scheef = 0, proef = [], bevestigd = 0, zendT = 0;
  const gast = ik === 1, klokNu = () => nu() + (gast ? scheef : 0);   // de klok van telefoon 0
  function bericht() {
    const t = nu(), wil = logboek.filter((g) => g[0] > bevestigd).slice(0, 12), b = { k: zaad, n: ++nr, t, b: gehad, i: vast }; if (echo) b.e = [echo[0], t - echo[1]]; if (wil.length) b.g = wil;
    if (race && race.klok > 0) { b.r = raceNr; b.kl = Math.round(race.klok * 1000); b.s = race.renners.filter((q) => !q.ver).map(race.pakIn); } return b;
  }
  function ontvang(b) {
    if (dicht || !b || typeof b !== 'object' || b.k !== zaad) return; if (b.dag) return klaar(); if (!Number.isFinite(b.n) || !Number.isFinite(b.t)) return; laatst = nu(); if (Number.isFinite(b.b)) bevestigd = Math.max(bevestigd, b.b);
    // hoeveel de klok van de ander scheef loopt: het snelste rondje van de laatste twintig zegt het meest
    if (Array.isArray(b.e) && b.e.every(Number.isFinite)) { const rond = laatst - b.e[0] - b.e[1]; if (rond >= 0 && rond < 4000) { proef.push([rond, b.t + rond / 2 - laatst]); if (proef.length > 20) proef.shift(); if (!race || race.klok < 0) scheef = [...proef].sort((p, q) => p[0] - q[0])[0][1]; } }
    if (Array.isArray(b.g)) for (const g of b.g) { if (!Array.isArray(g) || !(g[0] > gehad)) continue; gehad = g[0]; if (race && g[1] === raceNr) race.gebeurd(g[3], race.klok - g[2] / 1000); }
    if (b.n < gezien) return; gezien = b.n; echo = [b.t, laatst]; if (b.i && typeof b.i === 'object') ander = b.i; if (race && b.r === raceNr && Array.isArray(b.s) && Number.isFinite(b.kl)) for (const p of b.s) race.nieuws(p, b.kl / 1000);
  }
  function stuur() { if (dicht) return; const d = !!samen.direct; if (d) { if (samen.snel(bericht()) !== false) return; } if (++zendT % (race ? 4 : 8)) return; samen.stuur(bericht()); }
  const klok = setInterval(() => { stuur(); if (ander && nu() - laatst > 20000 && document.visibilityState === 'visible') klaar(); }, 33);
  function klaar() { if (dicht) return; dicht = true; clearInterval(klok); if (race) race.overnemen(); weg(); }
  samen.op(ontvang); samen.weg(klaar);
  return {
    gast, naam: samen.namen[1 - ik], get ander() { return ander; }, get gelijk() { return !gast || proef.length > 2; }, get weg() { return dicht; }, get direct() { return !!samen.direct; },
    // welke renners de andere telefoon uitrekent, voor race nummer n (maakKartRace). Speler 0 ben ik altijd zelf
    regels: (n) => { let z = (zaad + n * 7919) >>> 0; return { ver: gast ? [1, 2, 3, 4, 5, 6, 7] : [1], ruil: gast, toevallig: () => { z = (Math.imul(z, 1664525) + 1013904223) >>> 0; return z / 4294967296; }, zend: (g) => { if (race) logboek.push([++volgNr, raceNr, Math.round(race.klok * 1000), g]); if (logboek.length > 80) logboek.splice(0, 40); } }; },
    zet(r, n) { race = r; raceNr = n; begin = 0; }, los() { race = null; },
    // telefoon 0 kiest het begin, in zijn eigen klok
    straks: () => nu() + 900, start(t) { begin = t; }, get begonnen() { return !!begin; },
    // zet de race op de gemeenschappelijke klok. Stond deze telefoon even stil, dan rijdt de computer dat stuk voor je
    stap(dt, invoer) {
      if (!race) return; if (dicht) return race.stap(dt, invoer); if (!begin) return; const wil = (klokNu() - begin) / 1000 - AFTEL, achter = wil - race.klok; if (achter <= 0) return; if (achter > 90) return race.stap(dt, invoer);
      if (achter > .4 && race.klok > 0) { const q = race.spelers[0], was = q.robot; q.robot = true; for (let t = achter; t > 0; t -= .05) race.stap(Math.min(t, .05)); q.robot = was; return; }
      const af = achter - dt; race.stap(Math.abs(af) > .03 ? achter : dt + klem(af, -dt * .15, dt * .15), invoer);
    },
    sluit() { if (dicht) return; dicht = true; clearInterval(klok); for (const f of ['snel', 'stuur']) if (samen[f]) samen[f]({ k: zaad, dag: true }); }
  };
}

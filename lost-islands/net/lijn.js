// Samen spelen op twee telefoons. Het spel (scripts/kern/lijn.gd) roept window.lijn aan en krijgt alles terug via window.lijnBinnen(tekst).
// Er wordt niets bewaard: Supabase Realtime geeft berichten alleen door, en op dezelfde wifi praten de telefoons rechtstreeks (WebRTC).
import { maakKamer, nieuweCode, schoneCode, linkVoor, kan } from './kamer.js?v=46fe4060';
import { maakSnel } from './snel.js?v=46fe4060';
import { qr } from './qr.js?v=46fe4060';
const wie = (a) => ({ figuur: a.figuur, kleur: a.kleur, hoed: a.hoed, v: a.v || '' }), WEER = 'lost:weer', zet = (o) => { try { o ? sessionStorage.setItem(WEER, JSON.stringify(o)) : sessionStorage.removeItem(WEER); } catch (e) { /* privémodus */ } };
let kamer = null, snel = null, traag = {}; const naar = (o) => window.lijnBinnen && window.lijnBinnen(JSON.stringify(o));
const weg = () => { if (snel) snel.sluit(); snel = null; if (kamer) kamer.sluit(); kamer = null; };
function begin(code, gast, ik) {
  weg(); kamer = maakKamer({ code, gast, ik }); const k = kamer;
  const erbij = (a) => { if (snel) snel.sluit(); snel = maakSnel({ eerste: !gast, sein: (o) => k.stuur('sein', o), binnen: (i) => naar({ t: 'los', i }) }); naar({ t: 'erbij', ik: gast ? 1 : 0, i: wie(a) }); zet({ code: k.code, gast, om: Date.now() }); };
  k.op('erbij', erbij); k.op('ander', (a) => naar({ t: 'ander', i: wie(a) })); k.op('weg', () => { if (snel) snel.sluit(); snel = null; naar({ t: 'weg' }); });
  k.op('sein', (i) => snel && snel.sein(i)); k.op('b', (i) => naar({ t: 'b', i })); k.op('plek', (i) => naar({ t: 'los', i }));
  k.op('stand', (w) => naar({ t: 'stand', i: w })); naar({ t: 'code', i: k.code }); return k.code;
}
addEventListener('lijnregel', (e) => naar({ t: 'regel', i: e.detail }));
window.lijn = {
  kan: () => !!kan(), maak: (ik) => begin(nieuweCode(), false, JSON.parse(ik)), mee: (code, ik) => { const c = schoneCode(code); if (c) begin(c, true, JSON.parse(ik)); return c; }, stop: () => { weg(); zet(null); },
  ververs: () => { const k = kamer; weg(); if (k) zet({ code: k.code, gast: k.gast, om: Date.now() }); const q = new URLSearchParams(location.search); q.set('v', Date.now()); location.replace(location.pathname + '?' + q); },
  weer: () => { let o = null; try { o = JSON.parse(sessionStorage.getItem(WEER)); } catch (e) { /* privémodus */ } zet(null); return o && Date.now() - o.om < 18e5 ? o.gast ? schoneCode(o.code) : 'maak' : ''; },
  kaart: (ik) => kamer && kamer.ik(JSON.parse(ik)),
  stuur: (t) => kamer && kamer.stuur('b', JSON.parse(t)),
  los: (t) => { if (!kamer) return; const o = JSON.parse(t); if (snel && snel.stuur(o)) return; const nu = performance.now(); if (nu - (traag[o.s] || 0) > 105) { traag[o.s] = nu; kamer.stuur('plek', o); } },   // zonder snelle lijn hooguit 9 keer per tel van elke soort
  direct: () => !!(snel && snel.open), qr: (code) => qr(linkVoor(code)).map((r) => r.join('')).join('/'), uitLink: () => schoneCode(location.hash.slice(1))
};
dispatchEvent(new Event('lijnklaar'));

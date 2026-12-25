// Verbinding tussen het tv-scherm en de telefoons. De tv is de baas: hij bepaalt per telefoon wat daar op het scherm staat (de 'stand').
// Berichten kunnen zoekraken. Daarom meldt een telefoon zich steeds opnieuw met het nummer van zijn stand, en herhaalt hij een keuze tot de tv 'ok' zegt.
const { maakLijn, nieuweCode, schoneCode } = await import(new URL('./samen.js' + new URL(import.meta.url).search, import.meta.url));
const kanaal = (code) => 'stip-tv-' + code, kort = (t, n) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, n);
export const linkMee = (code) => `${location.origin}/mee/#${code}`;
export const PLEKKEN = 4;
// ververst de tv of valt de laptop uit, dan blijft de code gelden en krijgt iedereen zijn eigen kleur terug. Na zes uur niets begint er een nieuwe
const BEWAAR = 'stip:tvkamer', lees = () => { try { const k = JSON.parse(localStorage.getItem(BEWAAR)); return k && schoneCode(k.code) && Date.now() - k.om < 216e5 ? k : null; } catch (e) { return null; } }, schrijf = (k) => { try { localStorage.setItem(BEWAAR, JSON.stringify(k)); } catch (e) { /* privémodus */ } };
export const tvCode = () => { const k = lees() || { code: nieuweCode(), wie: [] }; schrijf({ ...k, om: Date.now() }); return k.code; };
const zelfde = (a, b) => a.toLowerCase() === b.toLowerCase();

/* ---------- op de tv. doen: { nieuw(sp), terug(sp), weg(sp), doe(sp, keuze), lijn(sp, stuk), rtc(sp, sein), stop(sp), gebaar(sp, soort), baas(), bezig() } ---------- */
export function maakZaal(code, doen) {
  const spelers = [], vroeger = (() => { const k = lees(); return k && k.code === code && Array.isArray(k.wie) ? k.wie : []; })(); let teller = Date.now() % 1e9;   // speler: { id, naam, nr, aan, punten, stand, n }
  const naar = (sp, s, i) => lijn.stuur({ v: 'tv', voor: sp.id, s, i }), toon = (sp) => naar(sp, 'stand', { n: sp.n, kleur: doen.kleur(sp.nr), ...sp.stand, ...rol(sp) });
  const rol = (sp) => ({ baas: doen.baas && doen.baas() === sp ? 1 : 0, bezig: doen.bezig && doen.bezig() ? 1 : 0 }), bewaar = () => { const k = lees(); if (k && k.code === code) schrijf({ code, om: Date.now(), wie: spelers.map((q) => ({ id: q.id, nr: q.nr })) }); };
  function binnen(b) {
    if (!b || typeof b.v !== 'string' || b.v === 'tv') return; const i = b.i || {}; let sp = spelers.find((q) => q.id === b.v);
    if (b.s === 'bij') {
      // zelfde naam als iemand die weg is: dat is dezelfde persoon die de code nog een keer scande
      if (!sp && !zelfde(kort(i.naam, 12), 'Speler') && (sp = spelers.find((q) => !q.aan && zelfde(q.naam, kort(i.naam, 12))))) { sp.id = b.v; sp.k = 0; bewaar(); }
      if (!sp) {
        if (spelers.length >= PLEKKEN) { const oud = spelers.find((q) => !q.aan); if (!oud) return naar({ id: b.v }, 'vol', {}); haalWeg(oud); }
        const vrij = [0, 1, 2, 3].filter((n) => !spelers.some((q) => q.nr === n)), was = vroeger.find((q) => q.id === b.v), nr = was && vrij.includes(was.nr) ? was.nr : vrij.find((n) => !vroeger.some((q) => q.nr === n)) ?? vrij[0]; sp = { id: b.v, naam: kort(i.naam, 12) || `Speler ${nr + 1}`, nr, aan: true, punten: 0, stand: { s: 'wacht', kop: 'Je doet mee!', tekst: 'Kijk op de tv.' }, n: ++teller, k: 0, gehoord: Date.now() }; spelers.push(sp); bewaar(); toon(sp); doen.nieuw(sp); return;
      }
      sp.gehoord = Date.now(); if (!sp.aan) { sp.aan = true; doen.terug(sp); leeft(); } if (i.n !== sp.n) toon(sp); return;
    }
    if (!sp) return; sp.gehoord = Date.now();
    if (b.s === 'dag') return slaap(sp);
    if (b.s === 'lijn') return i.n === sp.n ? doen.lijn(sp, i) : undefined;
    if (b.s === 'gebaar') return doen.gebaar && doen.gebaar(sp, String(i.e));
    if (b.s === 'stop') return doen.stop && doen.stop(sp);
    if (b.s === 'rtc') return doen.rtc && doen.rtc(sp, i);   // de telefoon wil een snelle lijn (tv-snel.js)
    if (b.s === 'doe') { naar(sp, 'ok', { k: i.k }); if (!(i.k > sp.k)) return; sp.k = i.k; if (i.n === sp.n) doen.doe(sp, i); }
  }
  const slaap = (sp) => { if (!sp.aan) return; sp.aan = false; doen.weg(sp); leeft(); };
  function haalWeg(sp) { const j = spelers.indexOf(sp); if (j >= 0) spelers.splice(j, 1); slaap(sp); if (doen.op) doen.op(sp); }
  const lijn = maakLijn(kanaal(code), { binnen, stand(w) { if (w === 'open') spelers.forEach(toon); if (doen.stand) doen.stand(w); } });
  function leeft() { const b = doen.baas && doen.baas(); lijn.stuur({ v: 'tv', s: 'leeft', i: { baas: b ? b.id : '', bezig: doen.bezig && doen.bezig() ? 1 : 0 } }); }
  let tikT = Date.now(); const klok = setInterval(() => { const nu = Date.now(), stond = nu - tikT > 6000; tikT = nu; if (stond) spelers.forEach((sp) => { if (sp.aan) sp.gehoord = nu; });   // stond de tv zelf stil, dan is er niemand weg: iedereen krijgt weer even de tijd
    leeft(); if (lijn.open) spelers.forEach((sp) => { if (Date.now() - sp.gehoord > 11000) slaap(sp); }); }, 3000), dag = () => lijn.stuur({ v: 'tv', s: 'dag' }); addEventListener('pagehide', dag);
  return { spelers, aan: () => spelers.filter((q) => q.aan), haalWeg, sein: (sp, i) => naar(sp, 'rtc', i), zet(sp, stand) { sp.stand = stand; sp.n = ++teller; toon(sp); }, sluit() { dag(); clearInterval(klok); removeEventListener('pagehide', dag); lijn.sluit(); } };
}

/* ---------- op de telefoon. doen: { stand(inhoud), lijn('open' | 'zoekt' | 'vol' | 'tvweg'), rtc(sein), rol({ baas, bezig }) } ---------- */
export function maakMee(code, naam, doen) {
  let id = ''; try { id = sessionStorage.getItem('stip:mee') || ''; } catch (e) { /* privémodus */ } if (!id) { id = nieuweCode(8); try { sessionStorage.setItem('stip:mee', id); } catch (e) { /* niet bewaren */ } }
  let n = 0, gehoord = Date.now(), wacht = null, tvWeg = false, vol = false;
  const stuur = (s, i) => lijn.stuur({ v: id, s, i }), meld = () => stuur('bij', { naam, n });
  function binnen(b) {
    if (!b || b.v !== 'tv') return; if (b.voor && b.voor !== id) return; if (b.s === 'dag') { gehoord = 0; return kijk(); }
    gehoord = Date.now(); if (tvWeg) { tvWeg = false; doen.lijn('open'); meld(); }
    if (b.s === 'leeft' && b.i && doen.rol) doen.rol({ baas: b.i.baas === id, bezig: !!b.i.bezig });
    if (b.s === 'ok' && wacht && b.i.k === wacht.k) wacht = null; else if (b.s === 'vol') { vol = true; doen.lijn('vol'); } else if (b.s === 'rtc') { if (doen.rtc) doen.rtc(b.i || {}); } else if (b.s === 'stand' && b.i && b.i.n !== n) { n = b.i.n; wacht = null; if (vol) { vol = false; doen.lijn('open'); } doen.stand(b.i); if (doen.rol) doen.rol({ baas: !!b.i.baas, bezig: !!b.i.bezig }); }
  }
  const kijk = () => { if (!tvWeg && Date.now() - gehoord > 12000) { tvWeg = true; doen.lijn('tvweg'); } };
  const lijn = maakLijn(kanaal(code), { binnen, stand(w) { if (w === 'open') { gehoord = Date.now(); meld(); } if (!tvWeg) doen.lijn(w); } });
  const klok = setInterval(() => { meld(); if (document.visibilityState === 'visible') kijk(); }, 2500), her = setInterval(() => { if (wacht && (++wacht.keer < 8 || wacht.keer % 4 === 0)) stuur('doe', wacht); }, 800);
  const zicht = () => { if (document.visibilityState === 'visible') { gehoord = Date.now(); if (!lijn.wek()) meld(); } }, dag = () => stuur('dag', {}); document.addEventListener('visibilitychange', zicht); addEventListener('pagehide', dag);
  return { doe(d) { wacht = { ...d, n, k: Date.now(), keer: 0 }; stuur('doe', wacht); }, teken(d) { stuur('lijn', { ...d, n }); }, sein: (i) => stuur('rtc', i), stop: () => stuur('stop', {}), gebaar: (e) => stuur('gebaar', { e }), id, sluit() { dag(); clearInterval(klok); clearInterval(her); document.removeEventListener('visibilitychange', zicht); removeEventListener('pagehide', dag); lijn.sluit(); } };
}

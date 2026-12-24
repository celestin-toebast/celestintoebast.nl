// Samen spelen, ieder op een eigen telefoon. Berichten gaan via Supabase Realtime (alleen doorgeven, er wordt niets bewaard).
// De gast logt niet in en krijgt geen toegang tot gegevens in Stip: een kamer is alleen een willekeurige code waar de telefoons naar luisteren.
const C = () => window.MIJN_CONFIG || {}, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const samen = { kamer: null };   // blijft bestaan als het plein plaatsmaakt voor een spel
export const kan = () => !!(C().supabaseUrl && C().supabaseKey && window.WebSocket);
export const nieuweCode = (n = 10) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => LETTERS[x % 32]).join('');
export const schoneCode = (t) => { const c = String(t || '').toUpperCase().replace(/[^A-Z2-9]/g, ''); return c.length === 10 ? c : ''; };
export const linkVoor = (code) => `${location.origin}/samen/#${code}`;

// een lijn naar iedereen op hetzelfde onderwerp. binnen(bericht) bij elk bericht, stand('open' | 'zoekt') bij verbinden en wegvallen. Verbindt vanzelf opnieuw.
export function maakLijn(topic, { binnen, stand }) {
  topic = 'realtime:' + topic; let ws = null, ref = 0, mee = false, weg = false, poging = 0, weer = 0;
  const rauw = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ ref: String(++ref), ...o })); };
  function open() {
    if (weg || ws) return; let w; try { w = new WebSocket(C().supabaseUrl.replace(/^http/, 'ws') + '/realtime/v1/websocket?vsn=1.0.0&apikey=' + encodeURIComponent(C().supabaseKey)); } catch (e) { return opnieuw(); } ws = w;
    w.onopen = () => rauw({ topic, event: 'phx_join', join_ref: '1', payload: { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } } });
    w.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (f) { return; } if (m.topic !== topic) return; if (m.event === 'phx_reply' && !mee) { if (m.payload && m.payload.status === 'ok') { mee = true; poging = 0; stand('open'); } else w.close(); } else if (m.event === 'broadcast') binnen(m.payload && m.payload.payload); else if (m.event === 'phx_error' || m.event === 'phx_close') w.close(); };
    w.onclose = () => { if (ws !== w) return; ws = null; mee = false; opnieuw(); };
  }
  function opnieuw() { if (weg) return; stand('zoekt'); clearTimeout(weer); weer = setTimeout(open, Math.min(6000, 400 * 2 ** poging++)); }
  const hart = setInterval(() => rauw({ topic: 'phoenix', event: 'heartbeat', payload: {} }), 25000); open();
  return {
    get open() { return mee; }, stuur(p) { if (mee) rauw({ topic, event: 'broadcast', join_ref: '1', payload: { type: 'broadcast', event: 'b', payload: p } }); },
    wek() { if (ws) return false; clearTimeout(weer); poging = 0; open(); return true; },   // na het openen van een slapende telefoon niet wachten op de volgende poging
    sluit() { if (weg) return; weg = true; clearInterval(hart); clearTimeout(weer); const w = ws; ws = null; mee = false; if (w) setTimeout(() => w.close(), 150); }
  };
}

export const PLEKKEN = 4;   // zoveel telefoons in één kamer
// Een kamer: één gastheer (gast: false) en maximaal drie gasten. De gastheer deelt de plekken uit, iedereen hoort iedereen.
// anderen = [{ id, nr, naam, wie, ... }] op volgorde. op(soort, doe(inhoud, van)): eigen soorten, en 'erbij', 'ander' (kaart veranderd), 'weg', 'stand'. stuur(soort, inhoud, voor?) met voor = id of lijst van ids.
export function maakKamer({ code, gast = false, ik = {} }) {
  const id = nieuweCode(6), doen = {}, mensen = new Map(), gevraagd = new Map(); let weg = false, nr = gast ? 9 : 0, lijst = {}, baas = gast ? '' : id;   // lijst: id -> plek, van de gastheer
  const meld = (s, x, a) => { if (s === 'racevraag' && !(doen[s] && doen[s].size)) return stuur('racenee', { bezig: true }, a.id);   // deze telefoon zit midden in een spel
    [...(doen[s] || [])].forEach((f) => { try { f(x, a); } catch (e) { console.warn('Samen:', e); } }); };
  const stuur = (soort, inhoud = {}, voor) => lijn.stuur({ v: id, s: soort, i: inhoud, ...(voor ? { voor } : {}) });
  const hallo = (terug) => stuur('hallo', { ...ik, gast, terug, ...(gast ? {} : { lijst }) });
  const zetIn = (v, i) => { const oud = mensen.get(v), kaart = JSON.stringify({ ...i, terug: 0, lijst: 0 }), a = { ...i, kaart, id: v, nr: gast && v !== baas ? lijst[v] : gast ? 0 : lijst[v], gehoord: Date.now() }; delete a.lijst; mensen.set(v, a); if (!oud) meld('erbij', a, a); else if (oud.kaart !== kaart) meld('ander', a, a); };
  function binnen(b) {
    if (!b || typeof b.v !== 'string' || b.v === id) return; const { v, s } = b, i = b.i || {}; if (b.voor && ![].concat(b.voor).includes(id)) return;
    if (s === 'hallo') {
      if (!gast) {
        if (!i.gast) return; const nieuw = !lijst[v]; if (nieuw) { const vrij = [1, 2, 3].slice(0, PLEKKEN - 1).find((n) => !Object.values(lijst).includes(n)); if (!vrij) return stuur('vol', {}, v); lijst = { ...lijst, [v]: vrij }; } if (nieuw || i.terug) hallo(false); zetIn(v, i);
      } else if (!i.gast) {
        baas = v; const l = i.lijst && typeof i.lijst === 'object' ? i.lijst : {}, vreemd = Object.keys(l).some((x) => x !== id && !mensen.has(x)); lijst = l; nr = l[id] || 9; if (l[id]) { zetIn(v, i); for (const x of [...mensen.keys()]) if (x !== v && !l[x]) los(x); } if (vreemd || i.terug || !l[id]) hallo(!!vreemd || !l[id]);
      } else if (lijst[v] && lijst[id]) { zetIn(v, i); if (i.terug) hallo(false); }
      return;
    }
    if (s === 'vol') return meld('stand', 'vol'); if (s === 'wie') return hallo(true);
    const a = mensen.get(v); if (!a) { if (s !== 'dag' && Date.now() - (gevraagd.get(v) || 0) > 1500) { gevraagd.set(v, Date.now()); stuur('wie', {}, v); } return; }   // even weg geweest: opnieuw voorstellen
    a.gehoord = Date.now(); if (s === 'dag') return los(v); if (s !== 'leeft') meld(s, i, a);
  }
  function los(v) { const a = mensen.get(v); if (!a) return; mensen.delete(v); if (!gast) { lijst = { ...lijst }; delete lijst[v]; if (!weg) hallo(false); } meld('weg', a, a); }
  const lijn = maakLijn('stip-samen-' + code, { binnen, stand(w) { meld('stand', w); if (w === 'open') hallo(true); } });
  const zicht = () => { if (document.visibilityState === 'visible') { mensen.forEach((a) => { a.gehoord = Date.now(); }); if (!lijn.wek()) hallo(true); } };
  // stond deze telefoon zelf even stil (een zwaar spel laden), dan telt die tijd niet mee als stilte van de ander
  let tik = Date.now(); const klok = setInterval(() => { const nu = Date.now(); if (nu - tik > 5000) mensen.forEach((a) => { a.gehoord = nu; }); tik = nu; if (gast ? mensen.has(baas) : mensen.size) stuur('leeft'); else hallo(true); if (document.visibilityState === 'visible' && lijn.open) for (const a of [...mensen.values()]) if (Date.now() - a.gehoord > 20000) los(a.id); }, 2500);
  document.addEventListener('visibilitychange', zicht); addEventListener('pagehide', dag); function dag() { stuur('dag'); }
  const rij = () => [...mensen.values()].sort((a, b) => a.nr - b.nr);
  return {
    code, gast, id, stuur, get nr() { return nr; }, get anderen() { return rij(); }, get ander() { return rij()[0] || null; }, wie: (v) => mensen.get(v) || null, get open() { return lijn.open; }, ik(d) { Object.assign(ik, d); if (mensen.size) hallo(false); },
    op(s, f) { (doen[s] = doen[s] || new Set()).add(f); return () => doen[s].delete(f); },
    sluit() { if (weg) return; dag(); weg = true; clearInterval(klok); document.removeEventListener('visibilitychange', zicht); removeEventListener('pagehide', dag); lijn.sluit(); if (samen.kamer && samen.kamer.code === code) samen.kamer = null; }
  };
}

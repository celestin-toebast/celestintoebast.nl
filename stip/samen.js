// Samen spelen, ieder op een eigen telefoon. Berichten gaan via Supabase Realtime (alleen doorgeven, er wordt niets bewaard).
// De gast logt niet in en krijgt geen toegang tot gegevens in Stip: een kamer is alleen een willekeurige code waar twee telefoons naar luisteren.
// maakKamer({ code, gast, ik }) -> { stuur(soort, inhoud), op(soort, doe) -> weer uit, ander, open, sluit }. Eigen soorten: 'erbij', 'weg', 'stand'.
const C = () => window.MIJN_CONFIG || {}, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const samen = { kamer: null };   // blijft bestaan als het plein plaatsmaakt voor een spel
export const kan = () => !!(C().supabaseUrl && C().supabaseKey && window.WebSocket);
export const nieuweCode = (n = 10) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => LETTERS[x % 32]).join('');
export const schoneCode = (t) => { const c = String(t || '').toUpperCase().replace(/[^A-Z2-9]/g, ''); return c.length === 10 ? c : ''; };
export const linkVoor = (code) => `${location.origin}/samen/#${code}`;

export function maakKamer({ code, gast = false, ik = {} }) {
  const id = nieuweCode(6), topic = 'realtime:stip-samen-' + code, doen = {}; let ws = null, ref = 0, mee = false, weg = false, poging = 0, hart = 0, klok = 0, weer = 0, ander = null, gehoord = 0;
  const meld = (s, x) => { if (s === 'racevraag' && !(doen[s] && doen[s].size)) return stuur('racenee', { bezig: true });   // deze telefoon zit midden in een spel
    [...(doen[s] || [])].forEach((f) => { try { f(x); } catch (e) { console.warn('Samen:', e); } }); };
  const rauw = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const stuur = (soort, inhoud = {}) => { if (mee) rauw({ topic, event: 'broadcast', ref: String(++ref), join_ref: '1', payload: { type: 'broadcast', event: 'b', payload: { v: id, s: soort, i: inhoud } } }); };
  const hallo = (terug) => stuur('hallo', { gast, terug, ...ik });
  function binnen(b) {
    if (!b || !b.v || b.v === id) return; const { v, s, i } = b;
    if (s === 'hallo') { if (!i || !!i.gast === gast) return; if (ander && ander.id !== v) { if (Date.now() - gehoord < 9000) return stuur('vol', { voor: v }); los(); } const eerst = !ander; ander = { ...i, id: v }; gehoord = Date.now(); if (i.terug) hallo(false); meld(eerst ? 'erbij' : 'ander', ander); return; }
    if (s === 'vol') { if (i.voor === id) meld('stand', 'vol'); return; }
    if (!ander || ander.id !== v) return; gehoord = Date.now(); if (s === 'dag') return los(); if (s !== 'leeft') meld(s, i);
  }
  function los() { if (!ander) return; const a = ander; ander = null; meld('weg', a); }
  function open() {
    if (weg || ws) return; let w; try { w = new WebSocket(C().supabaseUrl.replace(/^http/, 'ws') + '/realtime/v1/websocket?vsn=1.0.0&apikey=' + encodeURIComponent(C().supabaseKey)); } catch (e) { return opnieuw(); } ws = w;
    w.onopen = () => rauw({ topic, event: 'phx_join', ref: String(++ref), join_ref: '1', payload: { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } } });
    w.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (f) { return; } if (m.topic !== topic) return; if (m.event === 'phx_reply' && !mee) { if (m.payload && m.payload.status === 'ok') { mee = true; poging = 0; meld('stand', 'open'); hallo(true); } else w.close(); } else if (m.event === 'broadcast') binnen(m.payload && m.payload.payload); else if (m.event === 'phx_error' || m.event === 'phx_close') w.close(); };
    w.onclose = () => { if (ws !== w) return; ws = null; mee = false; opnieuw(); };
  }
  function opnieuw() { if (weg) return; meld('stand', 'zoekt'); clearTimeout(weer); weer = setTimeout(open, Math.min(6000, 400 * 2 ** poging++)); }
  const zicht = () => { if (document.visibilityState === 'visible') { if (!ws) { clearTimeout(weer); poging = 0; open(); } else hallo(true); } };
  hart = setInterval(() => rauw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }), 25000);
  klok = setInterval(() => { if (ander) { stuur('leeft'); if (document.visibilityState === 'visible' && Date.now() - gehoord > 12000) los(); } else hallo(true); }, 2500);
  document.addEventListener('visibilitychange', zicht); addEventListener('pagehide', dag); function dag() { stuur('dag'); }
  open();
  return {
    code, gast, stuur, get ander() { return ander; }, get open() { return mee; }, ik(d) { Object.assign(ik, d); if (ander) hallo(false); },
    op(s, f) { (doen[s] = doen[s] || new Set()).add(f); return () => doen[s].delete(f); },
    sluit() { if (weg) return; dag(); weg = true; clearInterval(hart); clearInterval(klok); clearTimeout(weer); document.removeEventListener('visibilitychange', zicht); removeEventListener('pagehide', dag); const w = ws; ws = null; mee = false; if (w) setTimeout(() => w.close(), 150); if (samen.kamer && samen.kamer.code === code) samen.kamer = null; }
  };
}

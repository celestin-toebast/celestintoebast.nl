// Samen spelen, ieder op een eigen telefoon. Berichten gaan via Supabase Realtime (alleen doorgeven, er wordt niets bewaard).
// De gast logt niet in en krijgt geen toegang tot gegevens in Stip: een kamer is alleen een willekeurige code waar de telefoons naar luisteren.
const C = () => window.MIJN_CONFIG || {}, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const samen = { kamer: null };   // blijft bestaan als het plein plaatsmaakt voor een spel
export const kan = () => !!(C().supabaseUrl && C().supabaseKey && window.WebSocket);
export const nieuweCode = (n = 10) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => LETTERS[x % 32]).join('');
export const schoneCode = (t) => { const c = String(t || '').toUpperCase().replace(/[^A-Z2-9]/g, ''); return c.length === 10 ? c : ''; };
export const linkVoor = (code) => `${location.origin}/samen/#${code}`;

// een lijn naar iedereen op hetzelfde onderwerp. binnen(bericht) bij elk bericht, stand('open' | 'zoekt') bij verbinden en wegvallen. Verbindt vanzelf opnieuw.
// Gratis Supabase laat samen ongeveer 100 berichten per seconde toe: één telefoon stuurt er daarom hooguit VEEL per seconde, de rest wacht even (of valt weg bij stuur(p, true))
const VEEL = 30; let antwoordt = false;   // antwoordt = deze server beantwoordt de hartslag, dan is stilte ook echt stilte
export function maakLijn(topic, { binnen, stand }) {
  topic = 'realtime:' + topic; let ws = null, ref = 0, mee = false, weg = false, poging = 0, weer = 0, sinds = 0, gehoord = 0, hartT = 0, vraagT = 0, tikT = Date.now(), leegK = 0; const rij = [], pas = [];
  const rauw = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ ref: String(++ref), ...o })); };
  function open() {
    if (weg || ws) return; sinds = Date.now(); let w; try { w = new WebSocket(C().supabaseUrl.replace(/^http/, 'ws') + '/realtime/v1/websocket?vsn=1.0.0&apikey=' + encodeURIComponent(C().supabaseKey)); } catch (e) { return opnieuw(); } ws = w;
    w.onopen = () => { if (ws === w) rauw({ topic, event: 'phx_join', join_ref: '1', payload: { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } } }); };
    w.onmessage = (e) => { if (ws !== w) return; let m; try { m = JSON.parse(e.data); } catch (f) { return; } gehoord = Date.now(); vraagT = 0; if (m.topic === 'phoenix') antwoordt = true; if (m.topic !== topic) return; if (m.event === 'phx_reply' && !mee) { if (m.payload && m.payload.status === 'ok') { mee = true; poging = 0; stand('open'); } else w.close(); } else if (m.event === 'broadcast') binnen(m.payload && m.payload.payload); else if (m.event === 'phx_error' || m.event === 'phx_close') w.close(); };
    w.onclose = () => { if (ws === w) los(); };
  }
  // de verbinding kan dood zijn zonder dat de telefoon dat merkt (wifi weg, lang geslapen): dan niet wachten tot het systeem hem sluit
  function los() { const w = ws; ws = null; mee = false; vraagT = 0; rij.length = 0; if (w) { w.onclose = null; try { w.close(); } catch (e) { /* al dicht */ } } opnieuw(); }
  function opnieuw() { if (weg) return; stand('zoekt'); clearTimeout(weer); weer = setTimeout(open, Math.min(6000, 400 * 2 ** poging++) * (.8 + Math.random() * .4)); }
  const pols = (al = 0) => { hartT = Date.now(); if (!vraagT || al) vraagT = hartT - al; rauw({ topic: 'phoenix', event: 'heartbeat', payload: {} }); };
  const hart = setInterval(() => {
    const nu = Date.now(), stond = nu - tikT > 6000; tikT = nu; if (!ws) return; if (stond) { sinds = nu; return pols(3000); }
    if (!mee) { if (nu - sinds > 9000) los(); return; } if (vraagT && antwoordt && nu - vraagT > 6000) return los();
    if (nu - hartT > (antwoordt && nu - gehoord > 8000 ? 8000 : 25000)) pols();
  }, 2000);
  const uit = (p) => { pas.push(Date.now()); rauw({ topic, event: 'broadcast', join_ref: '1', payload: { type: 'broadcast', event: 'b', payload: p } }); }, druk = () => { const nu = Date.now(); while (pas.length && nu - pas[0] > 1000) pas.shift(); return pas.length >= VEEL; };
  const leeg = () => { leegK = 0; while (rij.length && !druk()) uit(rij.shift()); if (rij.length) leegK = setTimeout(leeg, 60); };
  const wek = () => { if (ws) { pols(3000); return false; } clearTimeout(weer); poging = 0; open(); return true; }; addEventListener('online', wek); open();   // na het openen van een slapende telefoon niet wachten op de volgende poging
  return {
    get open() { return mee; }, wek, stuur(p, mag = false) { if (!mee) return; if (rij.length || druk()) { if (mag) return; rij.push(p); if (!leegK) leegK = setTimeout(leeg, 60); } else uit(p); },
    sluit() { if (weg) return; while (mee && rij.length) uit(rij.shift()); weg = true; clearInterval(hart); clearTimeout(weer); clearTimeout(leegK); removeEventListener('online', wek); const w = ws; ws = null; mee = false; if (w) setTimeout(() => w.close(), 150); }
  };
}

/* ---------- de code van de gastheer blijft een avond geldig: ververst zijn pagina of sluit hij het plein even, dan komen de anderen vanzelf terug zonder opnieuw te scannen ---------- */
const BEWAAR = 'stip:kamer', leesKamer = () => { try { const k = JSON.parse(localStorage.getItem(BEWAAR)) || {}; return schoneCode(k.code) && Date.now() - k.om < 216e5 ? k : {}; } catch (e) { return {}; } }, zetKamer = (k) => { try { localStorage.setItem(BEWAAR, JSON.stringify(k)); } catch (e) { /* privémodus */ } };
export const kamerNog = () => Date.now() - (leesKamer().met || 0) < 6e5;   // was er net nog iemand bij? Dan kan de gastheer de kamer meteen weer openen
const toestel = () => { try { return sessionStorage.getItem('stip:toestel') || (sessionStorage.setItem('stip:toestel', nieuweCode(8)), sessionStorage.getItem('stip:toestel')); } catch (e) { return ''; } };   // herkent een telefoon die de pagina ververst

// Even kijken of er iemand is, zonder mee te doen (gastpagina). doe({ er, naam, vol }), er = null zolang het niet zeker is
export function kijkKamer(code, doe) {
  const id = nieuweCode(6); let sinds = Date.now(), was = ''; const zeg = (o) => { const t = JSON.stringify(o); if (t !== was) { was = t; doe(o); } };
  const lijn = maakLijn('stip-samen-' + code, { binnen(b) { if (!b || ![].concat(b.voor || []).includes(id) || (b.s !== 'ja' && b.s !== 'wie')) return; sinds = Date.now(); const i = b.i || {}; zeg({ er: true, naam: String(i.naam || '').slice(0, 16), vol: !!i.vol }); }, stand(w) { if (w === 'open') klop(); } });
  const klop = () => lijn.stuur({ v: id, s: 'klop' }), klok = setInterval(() => { klop(); if (Date.now() - sinds > 6000) zeg({ er: lijn.open ? false : null, lijn: lijn.open }); }, 2000);
  return { sluit() { clearInterval(klok); lijn.sluit(); } };
}

// een klein regeltje boven in beeld, in elk spel, alleen als er iets mis is met de verbinding
function maakRegel() { let e = null, was = ''; return (t) => { if (t === was) return; was = t; if (!e) { e = document.createElement('div'); e.setAttribute('role', 'status'); e.style.cssText = 'position:fixed;left:50%;top:calc(70px + env(safe-area-inset-top));transform:translateX(-50%);z-index:9999;pointer-events:none;padding:7px 15px;border-radius:16px;background:#12153ce6;box-shadow:inset 0 0 0 1px #ffd48a66;color:#fff;font:600 15px/1.3 system-ui,sans-serif;white-space:nowrap'; } if (t) { e.textContent = t; if (!e.isConnected) document.body.append(e); } else e.remove(); }; }

export const PLEKKEN = 4;   // zoveel telefoons in één kamer
// Deze soorten mogen zoekraken: er komt vanzelf een nieuwe. Alle andere krijgen een nummer; mist er een, dan vraagt de ander hem opnieuw en blijft de volgorde kloppen
const LOS = new Set(['hallo', 'wie', 'vol', 'dag', 'leeft', 'mis', 'na', 'ja', 'plek', 'ren']), WACHT = 600, BEWAARD = 200;
// Een kamer: één gastheer (gast: false) en maximaal drie gasten. De gastheer deelt de plekken uit, iedereen hoort iedereen.
// anderen = [{ id, nr, naam, wie, ... }] op volgorde. op(soort, doe(inhoud, van)): eigen soorten, en 'erbij', 'ander' (kaart veranderd), 'weg', 'stand'. stuur(soort, inhoud, voor?) met voor = id of lijst van ids.
export function maakKamer({ code, gast = false, ik = {} }) {
  if (!gast) { code = leesKamer().code || code; zetKamer({ code, om: Date.now(), met: leesKamer().met || 0 }); }
  const id = nieuweCode(6), toe = toestel(), doen = {}, mensen = new Map(), gevraagd = new Map(), regel = maakRegel(); let weg = false, nr = gast ? 9 : 0, lijst = {}, baas = gast ? '' : id, baasOm = 0, vol = 0, helloK = 0, stilOm = Date.now(), alleenOm = Date.now(), metOm = 0;   // lijst: id -> plek, van de gastheer
  const meld = (s, x, a) => { if (s === 'racevraag' && !(doen[s] && doen[s].size)) return stuur('racenee', { bezig: true }, a.id);   // deze telefoon zit midden in een spel
    [...(doen[s] || [])].forEach((f) => { try { f(x, a); } catch (e) { console.warn('Samen:', e); } }); };

  /* nummers: uit = wat ik stuurde (voor wie het miste), spoor = per ander tot waar alles binnen is */
  let nu = 0, losN = 0; const uit = new Map(), sporen = new Map(), vroeg = new Map();   // vroeg = eerste nummer van iemand die zich nog moet voorstellen
  const stuur = (soort, inhoud = {}, voor) => { const b = { v: id, s: soort, i: inhoud, ...(voor ? { voor } : {}) }; if (LOS.has(soort)) { b.t = nu; if (soort === 'plek' || soort === 'ren') b.o = ++losN; return lijn.stuur(b, soort === 'plek' || soort === 'ren'); } b.n = ++nu; uit.set(nu, { b: JSON.parse(JSON.stringify(b)), om: Date.now() }); uit.delete(nu - BEWAARD); lijn.stuur(b); };
  const voorMij = (b) => !b.voor || [].concat(b.voor).includes(id);
  function verder(v, q) { while (q.wacht.has(q.op + 1)) { const b = q.wacht.get(++q.op); q.wacht.delete(q.op); q.keer = 0; const a = mensen.get(v); if (a && b.s && voorMij(b)) meld(b.s, b.i || {}, a); if (sporen.get(v) !== q) return; } if (q.top > q.op) { if (!q.gat) q.gat = Date.now(); } else q.gat = 0; }
  const nummer = (v, b) => { const q = sporen.get(v); if (!q) return; if (b.n > q.op && b.n < q.op + 1000) { q.wacht.set(b.n, b); q.top = Math.max(q.top, b.n); } verder(v, q); };
  const tot = (v, t) => { const q = sporen.get(v); if (q && Number.isInteger(t) && t > q.top) { q.top = t; if (!q.gat) q.gat = Date.now(); } };
  function gaten() { const t = Date.now(); sporen.forEach((q, v) => { if (!q.gat || t - q.gat < (q.keer ? 1500 : WACHT) || !lijn.open) return; if (++q.keer > 5) { q.op = q.wacht.size ? Math.min(...q.wacht.keys()) - 1 : q.top; q.keer = 0; q.gat = 0; return verder(v, q); } q.gat = t; stuur('mis', { van: q.op + 1, tot: q.top }, v); }); }
  function nazenden(v, i) { if (!Number.isInteger(i.van) || !Number.isInteger(i.tot)) return; const l = []; let groot = 0; for (let n = i.van; n <= Math.min(i.tot, nu, i.van + BEWAARD) && groot < 6e4; n++) { const q = uit.get(n), b = q && Date.now() - q.om < 3e4 && (!q.b.voor || [].concat(q.b.voor).includes(v)) ? q.b : null, r = b ? [n, b.s, b.i] : [n]; groot += b ? JSON.stringify(r).length : 9; l.push(r); } if (l.length) stuur('na', { l }, v); }

  const hallo = (terug, voor) => { if (!terug && !voor) { clearTimeout(helloK); helloK = 0; } stuur('hallo', { ...ik, gast, terug, toe, ...(gast ? {} : { lijst }) }, voor); }, straks = () => { if (!helloK) helloK = setTimeout(() => { helloK = 0; if (!weg) hallo(false); }, 40); };   // vragen er meer tegelijk, dan één antwoord voor iedereen
  const zetIn = (v, i, t) => { const oud = mensen.get(v), kaart = JSON.stringify({ ...i, terug: 0, lijst: 0 }), a = { ...i, kaart, id: v, nr: gast && v !== baas ? lijst[v] : gast ? 0 : lijst[v], gehoord: Date.now() }; delete a.lijst; mensen.set(v, a); if (!oud) { const w = vroeg.get(v), top = Number.isInteger(t) ? t : 0; vroeg.delete(v); sporen.set(v, { op: w && Date.now() - w.om < 1e4 ? Math.min(top, w.n - 1) : top, top, wacht: new Map(), gat: 0, keer: 0, o: 0 }); meld('erbij', a, a); const q = sporen.get(v); if (q) verder(v, q); } else if (oud.kaart !== kaart) meld('ander', a, a); };
  const dubbel = (v, w) => { if (w) for (const a of [...mensen.values()]) if (a.id !== v && a.toe === w && Date.now() - a.gehoord > 3000) los(a.id); };   // zelfde telefoon, pagina ververst: de oude plek komt vrij
  function binnen(b) {
    if (weg || !b || typeof b.v !== 'string' || b.v === id) return; const { v, s } = b, i = b.i || {}, a = mensen.get(v); if (a) { a.gehoord = Date.now(); a.traag = false; }
    if (Number.isInteger(b.n)) { if (a) return nummer(v, b); if (!vroeg.has(v) || vroeg.get(v).n > b.n) vroeg.set(v, { n: b.n, om: Date.now() }); } else if (a) tot(v, b.t); if (!voorMij(b)) return;
    if (s === 'klop') { if (!gast) stuur('ja', { naam: ik.naam, vol: mensen.size >= PLEKKEN - 1 }, v); return; }
    if (s === 'hallo') {
      if (!gast) {
        if (!i.gast) return; dubbel(v, i.toe); const nieuw = !lijst[v]; if (nieuw) { const vrij = [1, 2, 3].slice(0, PLEKKEN - 1).find((n) => !Object.values(lijst).includes(n)); if (!vrij) return stuur('vol', {}, v); lijst = { ...lijst, [v]: vrij }; } if (nieuw) hallo(false); else if (i.terug) straks(); zetIn(v, i, b.t);
      } else if (!i.gast) {
        if (baas !== v) { const oud = baas; baas = v; baasOm = Date.now(); if (mensen.has(oud)) los(oud); }
        const l = i.lijst && typeof i.lijst === 'object' ? i.lijst : {}, vreemd = Object.keys(l).some((x) => x !== id && !mensen.has(x)); lijst = l; nr = l[id] || 9; if (l[id]) { vol = 0; zetIn(v, i, b.t); if (Date.now() - baasOm > 6000) for (const x of [...mensen.keys()]) if (x !== v && !l[x]) los(x); } if (vreemd || i.terug || !l[id]) hallo(!!vreemd || !l[id]);
      } else if (lijst[v] && lijst[id]) { zetIn(v, i, b.t); if (i.terug) straks(); }
      return;
    }
    if (s === 'vol') { vol = Date.now(); return meld('stand', 'vol'); } if (s === 'wie') return hallo(true, v);
    if (!a) { if (s !== 'dag' && (!gast || lijst[id]) && Date.now() - (gevraagd.get(v) || 0) > 1500) { gevraagd.set(v, Date.now()); stuur('wie', {}, v); } return; }   // even weg geweest: opnieuw voorstellen
    if (s === 'dag') return los(v); if (s === 'mis') return nazenden(v, i); if (s === 'na') { if (Array.isArray(i.l)) i.l.forEach((r) => Array.isArray(r) && Number.isInteger(r[0]) && nummer(v, { n: r[0], s: r[1], i: r[2] })); return; }
    if (Number.isInteger(b.o)) { const q = sporen.get(v); if (q) { if (b.o < q.o) return; q.o = b.o; } } if (s !== 'leeft') meld(s, i, a);   // een oude plek die later binnenkomt telt niet meer
  }
  function los(v) { const a = mensen.get(v); if (!a) return; mensen.delete(v); sporen.delete(v); if (!mensen.size) alleenOm = Date.now(); if (!gast) { lijst = { ...lijst }; delete lijst[v]; if (!weg) straks(); } meld('weg', a, a); }
  const lijn = maakLijn('stip-samen-' + code, { binnen, stand(w) { stilOm = w === 'open' ? 0 : stilOm || Date.now(); meld('stand', w); if (w === 'open') hallo(true); } });
  const zicht = () => { if (document.visibilityState === 'visible') { mensen.forEach((a) => { a.gehoord = Date.now(); }); if (!lijn.wek()) hallo(true); } };
  // stond deze telefoon zelf even stil (een zwaar spel laden), dan telt die tijd niet mee als stilte van de ander
  let tik = Date.now(), slag = 0; const klok = setInterval(() => {
    const t = Date.now(); if (t - tik > 3000) { mensen.forEach((a) => { a.gehoord = t; }); alleenOm = Math.max(alleenOm, t - 5000); if (stilOm) stilOm = t; } tik = t; gaten();
    if (++slag % 5 === 0) { if (gast ? mensen.has(baas) : mensen.size) stuur('leeft'); else if (t - vol > 7000 || slag % 15 === 0) hallo(true); if (document.visibilityState === 'visible' && lijn.open) for (const a of [...mensen.values()]) if (t - a.gehoord > 20000) los(a.id); if (!gast && t - metOm > 9000) { metOm = t; zetKamer({ code, om: t, met: mensen.size ? t : leesKamer().met || 0 }); } }
    const traag = [...mensen.values()].find((a) => t - a.gehoord > 8000), naam = (a) => String(a.naam || 'De ander').slice(0, 16);
    regel(stilOm && t - stilOm > 2500 && (gast || mensen.size) ? 'Verbinding zoeken…' : gast && t - vol < 12000 ? 'Er spelen al vier mensen mee' : gast && !mensen.has(baas) && t - alleenOm > 6000 ? 'Wachten op de ander…' : traag ? `${naam(traag)} is even stil…` : '');
  }, 500);
  document.addEventListener('visibilitychange', zicht); addEventListener('pageshow', zicht); addEventListener('pagehide', dag); function dag() { stuur('dag'); }
  const rij = () => [...mensen.values()].sort((a, b) => a.nr - b.nr);
  return {
    code, gast, id, stuur, get nr() { return nr; }, get anderen() { return rij(); }, get ander() { return rij()[0] || null; }, wie: (v) => mensen.get(v) || null, get open() { return lijn.open; }, ik(d) { Object.assign(ik, d); if (mensen.size) hallo(false); },
    op(s, f) { (doen[s] = doen[s] || new Set()).add(f); return () => doen[s].delete(f); },
    sluit() { if (weg) return; dag(); weg = true; clearInterval(klok); clearTimeout(helloK); regel(''); if (!gast) zetKamer({ code, om: Date.now(), met: 0 }); document.removeEventListener('visibilitychange', zicht); removeEventListener('pageshow', zicht); removeEventListener('pagehide', dag); lijn.sluit(); if (samen.kamer && samen.kamer.code === code) samen.kamer = null; }
  };
}

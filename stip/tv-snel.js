// Snelle lijn tussen telefoon en tv-scherm, voor spellen waarin je stuurt (Drakenkart).
// Eerst rechtstreeks over de wifi (WebRTC, zonder tussenkomst van een server; alleen het afspreken gaat via tv-lijn.js). Lukt dat niet, dan een eigen rustig lijntje via Supabase,
// ongeveer 8 keer per seconde en alleen als er iets verandert: het gratis abonnement mag 100 berichten per seconde doorgeven.
// Berichten mogen zoekraken: beide kanten sturen steeds de hele toestand, met een oplopend nummer.
const V = new URL(import.meta.url).search, { maakLijn } = await import(new URL('./samen.js' + V, import.meta.url));
const OPTIES = { ordered: false, maxRetransmits: 0 }, kan = () => typeof RTCPeerConnection === 'function', reserve = (code, id) => `stip-tv-${code}-${id}`;
// wacht tot alle adressen bekend zijn, dan is er één heen- en één terugbericht nodig
const adressen = (pc) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') return ok(); const k = setTimeout(ok, 1500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(k); ok(); } }); });
const lees = (d) => { try { return JSON.parse(d); } catch (e) { return null; } };

/* ---------- op de tv. sein(sp, i) = bericht via de gewone lijn, binnen(sp, d) = wat er van de telefoon komt ---------- */
export function snelTv({ code, sein, binnen }) {
  const lijnen = new Map(), van = (sp) => { if (!lijnen.has(sp.id)) lijnen.set(sp.id, { sp, pc: null, dc: null, res: null, nr: -1, wieg: 0, los: false }); return lijnen.get(sp.id); };
  const pak = (l, d) => { if (!Array.isArray(d) || typeof d[0] !== 'number') return; if (d[0] <= l.nr && l.nr - d[0] < 1000) return; l.nr = d[0]; binnen(l.sp, d); };
  const dicht = (l) => { if (l.pc) { l.pc.onconnectionstatechange = null; l.pc.close(); } l.pc = l.dc = null; };
  async function rtc(sp, i) {
    const l = van(sp); l.sp = sp;
    if (i.w === 'reserve') { if (!l.res) l.res = maakLijn(reserve(code, sp.id), { binnen: (b) => { if (b && b.v === sp.id) pak(l, b.d); }, stand() {} }); return sein(sp, { w: 'reserve', k: i.k }); }
    if (i.w !== 'vraag' || !kan() || typeof i.sdp !== 'string') return; if (l.k === i.k) { if (l.antwoord) sein(sp, l.antwoord); return; }
    dicht(l); l.k = i.k; l.antwoord = null; const pc = l.pc = new RTCPeerConnection(); pc.ondatachannel = (e) => { l.dc = e.channel; l.nr = -1; e.channel.onmessage = (m) => pak(l, lees(m.data)); };
    pc.onconnectionstatechange = () => { if (pc === l.pc && (pc.connectionState === 'failed' || pc.connectionState === 'closed')) dicht(l); };
    try { await pc.setRemoteDescription({ type: 'offer', sdp: i.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await adressen(pc); if (pc !== l.pc) return; l.antwoord = { w: 'antwoord', k: i.k, sdp: pc.localDescription.sdp }; sein(sp, l.antwoord); } catch (e) { console.warn('Snelle lijn:', e.message); dicht(l); }
  }
  return { rtc,
    // gaat meteen als de rechtstreekse lijn er is; via de reserve hoogstens twee keer per seconde
    stuur(sp, d) { const l = lijnen.get(sp.id); if (!l) return false; if (l.dc && l.dc.readyState === 'open') { l.dc.send(JSON.stringify(d)); return true; } const nu = Date.now(); if (l.res && l.res.open && nu - l.wieg > 480) { l.wieg = nu; l.res.stuur({ v: 'tv', d }); return true; } return false; },
    soort: (sp) => { const l = lijnen.get(sp.id); return !l ? '' : l.dc && l.dc.readyState === 'open' ? 'direct' : l.res && l.res.open ? 'reserve' : ''; },
    sluit() { lijnen.forEach((l) => { dicht(l); if (l.res) l.res.sluit(); }); lijnen.clear(); } };
}

/* ---------- op de telefoon. haal() = de toestand van nu als rij, binnen(d) = bericht van de tv, soort('direct' | 'reserve' | 'zoekt') ---------- */
export function snelMee({ code, id, sein, haal, binnen, soort = () => {} }) {
  let pc = null, dc = null, res = null, k = 0, gehad = 0, sdp = '', nr = 0, dood = false, sinds = Date.now(), was = '', wasT = 0, hoe = ''; const zeg = (s) => { if (s !== hoe) soort(hoe = s); }, open = () => dc && dc.readyState === 'open';
  async function probeer() {
    if (dood || !kan()) return; if (pc) { pc.onconnectionstatechange = null; pc.close(); } const p = pc = new RTCPeerConnection(), c = p.createDataChannel('s', OPTIES); dc = c; sdp = ''; k = Date.now(); sinds = Date.now(); c.onopen = () => zeg('direct'); c.onmessage = (m) => { const d = lees(m.data); if (d) binnen(d); }; c.onclose = () => { if (p === pc && !dood) { sinds = Date.now(); zeg('zoekt'); } };
    p.onconnectionstatechange = () => { if (p === pc && p.connectionState === 'failed') { sinds = 0; zeg(res && res.open ? 'reserve' : 'zoekt'); } };
    try { await p.setLocalDescription(await p.createOffer()); await adressen(p); if (p !== pc || dood) return; sdp = p.localDescription.sdp; vraag(); } catch (e) { console.warn('Snelle lijn:', e.message); }
  }
  const vraag = () => { if (sdp && !open()) sein({ w: 'vraag', k, sdp }); };
  // vast ritme: rechtstreeks 30 keer per seconde, via de reserve 8 keer en alleen bij verandering (of elke seconde een keer)
  let tel = 0; const klok = setInterval(() => {
    const d = haal(); if (!d) return; if (open()) { if (dc.bufferedAmount < 2000) dc.send(JSON.stringify([++nr, ...d])); return; }
    if (!res || !res.open || ++tel % 4) return; const t = JSON.stringify(d), nu = Date.now(); if (t === was && nu - wasT < 1000) return; was = t; wasT = nu; res.stuur({ v: id, d: [++nr, ...d] }); zeg('reserve');
  }, 33);
  // na 4 seconden de reserve erbij; blijft het mis, dan elke 20 seconden weer een rechtstreekse poging
  let gevraagd = 0; const wacht = setInterval(() => { if (dood || open()) return; const t = Date.now() - sinds; if (t < 9000 && t > 1500) vraag(); if (!kan() || t > 4000) { if (!res) res = maakLijn(reserve(code, id), { binnen: (b) => { if (b && b.v === 'tv' && b.d && !open()) binnen(b.d); }, stand() {} }); if (gevraagd < 5 || t % 6000 < 1500) { gevraagd++; sein({ w: 'reserve', k }); } } if (t > 20000 && kan()) probeer(); }, 1500);
  probeer(); if (!kan()) sinds = 0;
  return { rtc(i) { if (i.w === 'antwoord' && i.k === k && pc && gehad !== k) { gehad = k; pc.setRemoteDescription({ type: 'answer', sdp: i.sdp }).catch((e) => console.warn('Snelle lijn:', e.message)); } }, weer() { if (!open()) { sinds = Date.now(); probeer(); } }, get soort() { return hoe; }, sluit() { dood = true; clearInterval(klok); clearInterval(wacht); if (pc) pc.close(); if (res) res.sluit(); } };
}

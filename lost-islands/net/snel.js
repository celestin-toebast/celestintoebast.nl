// Samen spelen, ieder op een eigen telefoon. Twee onderdelen:
// maakSnel = een snelle lijn rechtstreeks tussen twee telefoons (WebRTC over de wifi), voor spellen waarin je tegelijk beweegt. Berichten mogen zoekraken.
// maakDuel = de wedstrijd om een spel heen: samen beginnen, elkaars stand zien, wachten op de ander, uitslag en nog een keer. Voor elke poort met `duel` in POORTEN.

const adressen = (pc) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') return ok(); const k = setTimeout(ok, 1500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(k); ok(); } }); });

// eerste = deze telefoon vraagt aan, sein(o) = bericht via de gewone lijn, binnen(o) = wat er van de ander komt
export function maakSnel({ eerste, sein, binnen }) {
  let pc = null, dc = null, k = 0, dood = false, antwoord = null, keer = 0, klok = 0, gehoord = 0, was = false; const kan = typeof RTCPeerConnection === 'function', aanwezig = () => !!dc && dc.readyState === 'open', open = () => aanwezig() && Date.now() - gehoord < 3000;
  const aan = (c) => { dc = c; gehoord = Date.now(); c.onopen = () => { gehoord = Date.now(); keer = 0; was = true; }; if (c.readyState === 'open') was = true; c.onmessage = (m) => { let d = null; try { d = JSON.parse(m.data); } catch (e) { return; } gehoord = Date.now(); if (d && !d.$p) binnen(d); }; };
  const nieuw = () => { if (pc) pc.close(); dc = null; return pc = new RTCPeerConnection(); };
  // elke tel een tikje: hoort hij 3 tellen niets (wifi weg, ander slaapt), dan gaat alles vanzelf over de gewone lijn. Blijft het stil, dan opnieuw verbinden
  let tikT = Date.now(); const pols = setInterval(() => { const nu = Date.now(); if (nu - tikT > 2500) gehoord = Math.max(gehoord, nu - 1500); tikT = nu; if (aanwezig()) try { dc.send('{"$p":1}'); } catch (e) { /* net dicht */ } if (was && (!aanwezig() || nu - gehoord > 8000)) { was = false; keer = 0; if (eerste) { dc = null; vraag(); } else sein({ w: 'hier' }); } }, 1000);
  async function vraag() {
    if (dood || !kan || aanwezig() || keer++ > 4) return; clearTimeout(klok); klok = setTimeout(vraag, 7000 + keer * 5000); const p = nieuw(), mijn = k = Date.now(); aan(p.createDataChannel('s', { ordered: false, maxRetransmits: 0 }));
    try { await p.setLocalDescription(await p.createOffer()); await adressen(p); if (p === pc && !dood) sein({ w: 'vraag', k: mijn, sdp: p.localDescription.sdp }); } catch (e) { console.warn('Snelle lijn:', e.message); }
  }
  if (eerste) vraag(); else sein({ w: 'hier' });
  return {
    get open() { return open(); }, stuur(o) { if (!open() || dc.bufferedAmount > 8000) return false; try { dc.send(JSON.stringify(o)); return true; } catch (e) { return false; } },
    async sein(i) {
      if (dood || !kan || !i) return; if (i.w === 'hier') { if (eerste && !open()) { dc = null; keer = Math.min(keer, 3); vraag(); } return; }
      if (i.w === 'vraag' && !eerste && typeof i.sdp === 'string') { if (i.k === k) return antwoord && sein(antwoord); k = i.k; antwoord = null; const p = nieuw(); p.ondatachannel = (e) => aan(e.channel); try { await p.setRemoteDescription({ type: 'offer', sdp: i.sdp }); await p.setLocalDescription(await p.createAnswer()); await adressen(p); if (p !== pc || dood) return; antwoord = { w: 'antwoord', k: i.k, sdp: p.localDescription.sdp }; sein(antwoord); } catch (e) { console.warn('Snelle lijn:', e.message); } }
      if (i.w === 'antwoord' && eerste && i.k === k && pc && pc.signalingState === 'have-local-offer') pc.setRemoteDescription({ type: 'answer', sdp: i.sdp }).catch((e) => console.warn('Snelle lijn:', e.message));
    },
    sluit() { dood = true; clearInterval(pols); clearTimeout(klok); if (pc) pc.close(); pc = dc = null; }
  };
}


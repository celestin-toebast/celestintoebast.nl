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

/* regels = { stand(staat) = mijn punten nu, laag = laagste wint, tekst(n) = zo schrijf je het, balk(staat) = wat de ander onderweg ziet als dat iets anders is, eigen = het spel bepaalt zelf wie wint }
   naam = de ander, ik = 0 of 1, stuur(o), venster(kop, tekst, knoppen), verdien(n), opnieuw(zaad), naarPlein() */
let wegVoor = 0;   // de ander ging weg net toen de volgende ronde werd klaargezet (het zaad daarvan)
export function maakDuel({ regels, naam, ik, zaad, stuur, el, venster, verdien, roep, geluid, opnieuw, naarPlein, sluit = () => {}, gewonnen = () => {}, beker = null, bekerEind = null }) {
  const { stand = null, laag = false, tekst = String } = regels, balk = document.createElement('div'); balk.className = 'pl-duel'; balk.hidden = true; balk.innerHTML = '<b></b><span></span>'; el.append(balk); const [nE, sE] = balk.children;
  let hier = false, wacht = 0, begonnen = false, mijn = 0, zijn = null, mijnEind = null, zijnEind = null, u = null, uit = false, weg = false, klok = 0, gestuurd = '', stil = 0, voor = 0, voorT = 0, ikWeer = false, zijWeer = false, nieuwZaad = 0, vroeg = false, stilte = false, dood = false, wegT = 0, meet = 0, balkT = '', zijnT = '';
  const zend = () => { gestuurd = JSON.stringify([mijn, balkT, mijnEind, uit, ikWeer]); klok = .4; stil = 0; stuur({ z: zaad, n: mijn, t: balkT, e: mijnEind, w: ikWeer ? 1 : 0, ...(stilte ? { g: 1 } : {}), ...(nieuwZaad ? { nz: nieuwZaad } : {}), ...(beker && uit && ik === 0 && !weg ? { bk: beker.stand, bw: beker.wie } : {}) }); };
  const laatste = !!beker && beker.nr === beker.lijst.length - 1; let eind = null; const uitslag = () => { eind = bekerEind(ik, naam); toonUit(); };   // toernooi: na het laatste spel eerst samen de uitslag van het geheel
  const beter = (a, b) => laag ? a < b : a > b;
  const knoppen = () => beker && laatste && !eind ? [['De uitslag', uitslag, 'pl-ja']] : weg ? [['Naar het plein', naarPlein, 'pl-ja']] : [['Naar het plein', naarPlein], [ikWeer ? 'Wachten...' : beker ? laatste ? 'Nog een toernooi' : 'Volgend spel' : 'Nog een keer', () => { if (ikWeer) return; ikWeer = true; zend(); weerKijk(); if (uit) toonUit(); }, 'pl-ja']];
  let uitKop = '', uitTekst = ''; const toonUit = () => venster(eind ? eind[0] : uitKop, (eind ? eind[1] : uitTekst + bekerTekst()) + (weg ? uitTekst.includes(naam + ' is gestopt') || uitKop.endsWith(' is weg') ? '' : ` ${naam} is weg.` : zijWeer && !ikWeer ? ` ${naam} ${beker && !eind ? 'staat klaar' : beker ? 'wil nog een toernooi' : 'wil nog een keer'}.` : ikWeer ? ` Wachten op ${naam}.` : ''), knoppen(), eind ? eind[2] : '');
  const bekerTekst = () => beker ? ` In het toernooi staat het ${beker.stand[ik]} tegen ${beker.stand[1 - ik]}.${beker.nr === beker.lijst.length - 2 && !weg ? ' Het laatste spel telt dubbel!' : ''}` : '';
  const weerKijk = () => { if (ikWeer && zijWeer && !nieuwZaad && ik === 0) { nieuwZaad = Math.floor(Math.random() * 4294967295) || 1; zend(); setTimeout(() => { if (!dood && !weg) opnieuw(nieuwZaad); }, 250); } };
  function klaarMee(win, gelijk, waarom = '') {
    if (uit) return; uit = true; vroeg = !u; if (beker) { const p = laatste ? 2 : 1; if (gelijk || win) beker.stand[ik] += p; if (gelijk || !win) beker.stand[1 - ik] += p; beker.wie[beker.nr] = gelijk ? -1 : win ? ik : 1 - ik; } const n = u ? u.sleutels : 5, erbij = win ? 20 : gelijk ? 12 : 6, op = verdien(n + erbij); if (win) { geluid.record(); gewonnen(); } else geluid.koop();
    uitKop = gelijk ? 'Gelijk!' : win ? 'Gewonnen!' : `${naam} wint`; uitTekst = `${waarom || `Jij: ${tekst(mijnEind ?? mijn)}. ${naam}: ${tekst(zijnEind ?? zijn ?? 0)}.`} Je krijgt ${n + erbij} sleutels.${op ? ' ' + op : ''}`; if (mijnEind === null) mijnEind = mijn; zend(); balk.hidden = true; toonUit();
  }
  function kijk() {
    if (uit || regels.eigen) return; if (zijnEind === null) return;
    const zelfde = tekst(mijnEind ?? mijn) === tekst(zijnEind);   // staat er bij allebei hetzelfde, dan is het gelijk, ook als het een honderdste scheelt
    if (mijnEind !== null) return klaarMee(!zelfde && beter(mijnEind, zijnEind), zelfde);
    if (zelfde) return; if (beter(mijn, zijnEind) && !laag) return klaarMee(true, false); if (laag && mijn > zijnEind) return klaarMee(false, false);   // het staat al vast: niet nodeloos doorspelen
  }
  const wachtTekst = () => venster('Jij bent klaar', `Jij: ${tekst(mijnEind)}. ${naam} speelt nog${zijn === null ? '' : `: ${tekst(zijn)}`}.`, [['Naar het plein', naarPlein]]);
  return {
    get vast() { return !begonnen || vroeg; }, get uit() { return uit; }, get begonnen() { return begonnen; }, get weg() { return weg; },
    binnen(b) {
      if (!b) return; if (b.z !== zaad) { if (ikWeer && ik === 1 && !nieuwZaad && Number.isFinite(b.z)) opnieuw(nieuwZaad = b.z); return; } if (weg && !begonnen) { weg = uit = false; wacht = 0; sluit(); } if (weg && uit && stilte) { weg = stilte = false; toonUit(); } if (!hier) { hier = true; zend(); }   // toch weer terug: dan kan het nog een keer
      if (Number.isFinite(b.n)) zijn = b.n; zijnT = String(b.t || '').slice(0, 16); if (Number.isFinite(b.e) && zijnEind === null) { zijnEind = b.e; if (!uit && mijnEind === null && !regels.eigen) roep(`${naam} is klaar: ${tekst(b.e)}`, 1700); }
      if (beker && ik === 1 && uit && !eind && Array.isArray(b.bk) && b.bk.length === 2 && b.bk.every(Number.isFinite) && Array.isArray(b.bw) && String(b.bk) + b.bw !== String(beker.stand) + beker.wie) { beker.stand = b.bk; beker.wie = b.bw; toonUit(); }   // de stand van speler 0 geldt, zo hebben ze altijd allebei dezelfde
      if (b.g && begonnen && !uit) return klaarMee(false, false, `Je telefoon was te lang weg. ${naam} heeft gewonnen.`);   // de ander wachtte op mij en is gestopt met wachten
      if (b.w && !zijWeer) { zijWeer = true; if (uit) toonUit(); weerKijk(); } if (b.nz && ikWeer && ik === 1 && !nieuwZaad) { nieuwZaad = b.nz; return opnieuw(b.nz); }
      if (mijnEind !== null && !uit && !regels.eigen && zijnEind === null) wachtTekst(); kijk();
    },
    // zelf gestopt of verbinding weg, dat weten we hier niet: hoort hij straks toch weer iets, dan is de ander terug (stilte)
    weggegaan() { if (nieuwZaad) wegVoor = nieuwZaad; if (weg) return; weg = true; stilte = begonnen; if (uit) return toonUit(); if (!begonnen) { uit = true; uitKop = `${naam} is weg`; uitTekst = 'De wedstrijd gaat niet door.'; return toonUit(); } if (zijnEind !== null) return; klaarMee(true, false, `${naam} is gestopt. Jij wint.`); },
    // de uitslag van het spel zelf
    klaar(x, staat) { if (uit) return; u = x; if (regels.eigen) { klaarMee(x.gewonnen, !!x.gelijk, x.tekst); return; } if (Number.isFinite(stand(staat))) mijn = stand(staat); mijnEind = mijn; zend(); if (zijnEind === null) { balk.hidden = true; wachtTekst(); } kijk(); },
    stap(dt, staat) {
      if ((klok -= dt) <= 0) { stil += .4; klok = .4; if (JSON.stringify([mijn, balkT, mijnEind, uit, ikWeer]) !== gestuurd || stil > 1.9) zend(); }
      if (wegVoor && wegVoor === zaad) { wegVoor = 0; return this.weggegaan(); }
      if (!begonnen) { balk.hidden = false; nE.textContent = `Wachten op ${naam}`; sE.textContent = ''; wacht += dt; if (hier || wacht > 40) { begonnen = true; if (!hier) return this.weggegaan(); balk.hidden = !stand; } return; }
      if (weg && !uit && regels.eigen && (wegT += dt) > 3) return klaarMee(true, false, `${naam} is gestopt. Jij wint.`);   // de ander was al klaar en is weg: niet blijven hangen
      if (uit || !stand) return; if (mijnEind === null && (meet -= dt) <= 0) { meet = .2; const q = staat(), n = stand(q); if (Number.isFinite(n)) mijn = n; if (regels.balk) balkT = regels.balk(q); } kijk(); if (uit) return;
      const v = zijn === null || laag ? 0 : Math.sign(mijn - zijn); if (v && v !== voor && (voorT += dt) > .8) { if (voor) roep(v > 0 ? 'Jij staat voor!' : `${naam} haalt je in!`, 900); voor = v; voorT = 0; } else if (v === voor) voorT = 0;
      if (nE.textContent !== naam) nE.textContent = naam; const t = zijn === null ? '...' : zijnT || tekst(zijn); if (sE.textContent !== t) sE.textContent = t; balk.classList.toggle('voor', v > 0); balk.classList.toggle('achter', v < 0);
    },
    opruimen() { dood = true; balk.remove(); }
  };
}

/* Om de beurt of tegelijk iets afspreken: meld(k, n, o) = dit deed ik bij stap n, wacht(k, n, f) = ga verder zodra de ander datzelfde meldt.
   Raakt een bericht zoek, dan vraagt de wachter het na een paar tellen nog eens. Alles zonder k gaat naar anders(b). */
export function maakAfspraak(lijn, anders = () => {}) {
  const binnen = {}, gezegd = {}; let wacht = null;
  const kijk = (dt = 0) => { if (!wacht) return; const b = binnen[wacht.s]; if (b) { const { f } = wacht; wacht = null; f(b); } else if ((wacht.t += dt) > 2.5) { wacht.t = 0; lijn.stuur({ nog: wacht.s }); } };
  lijn.op((b) => { if (!b) return; if (b.nog) { if (gezegd[b.nog]) lijn.stuur(gezegd[b.nog]); } else if (b.k) { binnen[`${b.k}:${b.n}`] = b; kijk(); } else anders(b); });
  return { meld(k, n, o = {}) { lijn.stuur(gezegd[`${k}:${n}`] = { ...o, k, n }); }, wacht(k, n, f) { wacht = { s: `${k}:${n}`, f, t: 0 }; kijk(); }, tik: kijk, get bezig() { return !!wacht; } };
}

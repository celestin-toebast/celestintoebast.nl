// Blackjack in het casino: jij tegen Stip, met speelfiches. Met een les, een quiz ('Wat doe jij?'), een spiekbriefje en raad bij elke hand.
// De regels en de beste zet komen uit plein-casino-regels.js. H is wat alle tafels van het casino delen, zie plein-casino.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [R, { TAU, klem, geld, kaartje }] = await Promise.all([haal('./plein-casino-regels.js'), haal('./plein-casino-kit.js')]);
const { punt, tel, ZET } = R, ENG = { pas: 'stand', kaart: 'hit', dubbel: 'double', splits: 'split' }, KORT = { pas: 'Passen', kaart: 'Kaart', dubbel: 'Dubbel', splits: 'Splitsen' };
const MIDDEN = { x: -1.25, z: 1.5 }, A = 1.72, B0 = .95, B = 1.42, BLAD = 1;   // plek van de tafel in de zaal, halve breedte, diepte achter en voor
const REGELS = [['17 of hoger', 'Passen. Alleen met een aas die als 11 telt, mag je bij 17 nog een kaart nemen.'], ['12 tot en met 16', 'Passen als Stip een 2 tot en met 6 heeft, want dan gaat hij vaak kapot. Anders een kaart.'], ['10 of 11', 'Verdubbelen als jij hoger staat dan de kaart van Stip.'], ['Twee azen of twee achten', 'Altijd splitsen. Tienen en vijven splits je nooit.'], ['Verzekering', 'Die bieden ze je aan in een echt casino. Neem hem niet, hij kost je op den duur geld.']];

export const CSS = `.bj-kn{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.bj-kn.vier{grid-template-columns:1fr 1fr}.plein .bj-kn button{min-height:58px;padding:4px 6px;border-radius:17px;border:2px solid #ffffff3d;background:linear-gradient(#3a4090,#20245c);font-weight:800;font-size:18px;line-height:1.1}.bj-kn small{display:block;margin-top:3px;font-size:14px;font-weight:600;opacity:.85}
.plein .bj-kn .pas{background:linear-gradient(#7c2c3c,#4e1828)}.plein .bj-kn .kaart{background:linear-gradient(#24a067,#14673f)}.plein .bj-kn .dubbel{background:linear-gradient(#ffdc8c,#f0ac3c);color:#2a1600;border-color:#fff3cf}.plein .bj-kn button.tip{outline:3px solid #fff;outline-offset:2px}.plein .bj-kn button:disabled{opacity:.3;cursor:default}
.bj-tel{min-width:46px;padding:3px 12px 5px;font-size:21px;font-weight:800;color:#fff6e6}.bj-tel.goud{color:#ffd34a}
.bj-tab{width:100%;border-collapse:separate;border-spacing:2px;table-layout:fixed;font-size:14px;font-weight:800;text-align:center;margin:4px 0 14px}.bj-tab th{padding:3px 0;font-weight:700;color:#d3d7f2}.bj-tab th:first-child{width:19%;text-align:left;white-space:nowrap}.bj-tab td{height:25px;border-radius:5px;color:#fff;padding:0}.bj-tab .P{background:#7c2c3c}.bj-tab .K{background:#1c7d50}.bj-tab .D{background:#f0ac3c;color:#2a1600}.bj-tab .S{background:#4a55c8}
.bj-uit{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0 10px;font-size:14px;font-weight:600;color:#d3d7f2}.bj-uit i{display:inline-block;width:22px;height:22px;line-height:22px;border-radius:5px;text-align:center;font-style:normal;font-weight:800;color:#fff;margin-right:6px}.bj-uit .P{background:#7c2c3c}.bj-uit .K{background:#1c7d50}.bj-uit .D{background:#f0ac3c;color:#2a1600}.bj-uit .S{background:#4a55c8}
.bj-vr{display:flex;justify-content:center;gap:26px;margin:12px 0 15px}.bj-vr small{display:block;margin-bottom:7px;font-size:14px;font-weight:600;color:#c3c8ea}
.bj-r{padding:9px 0;border-top:1px solid #aab6ff29}.bj-r:first-child{border-top:0}.bj-r b{display:block;font-size:16px;color:#ffd34a}.bj-r span{font-size:15px;line-height:1.35;color:#d3d7f2}`;

export function blackjack(H) {
  const { THREE, S, K, kit, ui, geluid, spaar, bewaar } = H, { E, OPEN, DICHT, kaarten, leg, hoop, schuif, vers } = kit, { knop, leeg, blok, zet, venster, sluitVenster, bericht, rust } = ui, V3 = THREE.Vector3, O = MIDDEN;

  /* ---------- tafel ---------- */
  function bouw(b) {
    const L = b.leg, op = [O.x, 0, O.z], ring = (pr, s, k, kr = 1, o2 = null) => { const g = kit.ovaal(A, B, pr, 72, B0); L(s, g, k, op, 1, null, kr, o2); g.dispose(); };
    for (const s of [-1, 1]) L('lak', S.draai([[0, 0], [.52, 0], [.54, .08], [.3, .16], [.2, .34], [.2, .62], [.5, .8], [0, .8]], 28), K.lak, [O.x + s * .72, 0, O.z + .12], 1, null, 1, K.lakDonker);
    ring([[-.02, BLAD - .02], [0, BLAD + .015], [.03, BLAD + .02], [.05, BLAD - .02]], 'goud', K.goud, 1.1); ring([[.03, BLAD - .02], [.06, BLAD + .05], [.12, BLAD + .085], [.2, BLAD + .09], [.27, BLAD + .05], [.3, BLAD - .02], [.27, BLAD - .12]], 'lak', 0x4a2024, 1.15, 0x2a1018); ring([[.27, BLAD - .1], [.29, BLAD - .15], [.22, BLAD - .2], [.05, BLAD - .3], [-.6, BLAD - .34]], 'lak', K.lak, 1, K.lakDonker);
    // slof met kaarten, en het fichebakje van het huis
    L('lak', S.doos(.42, .26, .62, .05), 0x2a1c4e, [O.x + 1.3, BLAD + .13, O.z - .5], 1, [0, .5, 0], 1.2); L('goud', S.doos(.46, .03, .1, .012), K.goud, [O.x + 1.18, BLAD + .25, O.z - .29], 1, [0, .5, 0]); L('glad', S.doos(.32, .05, .16, .015), 0xfff0dc, [O.x + 1.16, BLAD + .045, O.z - .23], 1, [0, .5, 0], 1.1);
    { const h = -.5, c = Math.cos(h), q = Math.sin(h), pl = (dx, y, dz) => [O.x - 1.12 + dx * c + dz * q, y, O.z - .42 - dx * q + dz * c]; L('goud', S.doos(.62, .05, .3, .02), K.goud, pl(0, BLAD + .02, 0), 1, [0, h, 0]); for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) L('glad', S.vormen.rol, [0xd99a1c, 0xc02430, 0x2f7fd8][i], pl((i - 1) * .19, BLAD + .09, (j - 3) * .034), [.075, .028, .075], [Math.PI / 2, 0, -h], j % 3 ? 1.1 : 1.5); }
    for (const x of [-1.15, 0, 1.15]) { const z = O.z + 1.95 - Math.abs(x) * .32; L('goud', S.draai([[0, 0], [.3, 0], [.3, .04], [.07, .08], [.05, .5], [0, .5]], 20), K.goud, [O.x + x, -.02, z]); L('stof', S.draai([[0, 0], [.32, 0], [.37, .07], [.35, .15], [0, .18]], 24), K.stof, [O.x + x, .46, z]); }
    L('goud', S.draai([[0, 0], [.34, 0], [.34, .04], [.08, .09], [.05, .5], [0, .5]], 20), K.goud, [O.x, -.02, O.z - 1.62]); L('stof', S.draai([[0, 0], [.36, 0], [.42, .07], [.4, .16], [0, .19]], 24), K.stof, [O.x, .46, O.z - 1.62]);
  }
  { const br = 1024, ho = 706, sch = br / (2 * A), t = kit.doekje(br, ho, (q) => { const v = q.createRadialGradient(br / 2, ho * .45, 40, br / 2, ho * .5, br * .6); v.addColorStop(0, '#3a2f9a'); v.addColorStop(.65, '#241c6a'); v.addColorStop(1, '#130e42'); q.fillStyle = v; q.fillRect(0, 0, br, ho); q.strokeStyle = q.fillStyle = '#e8b65a'; q.lineWidth = 4; q.textAlign = 'center'; const boog = (tekst, r, y0, f, d) => { q.save(); q.font = `800 ${f}px ${kit.LT}`; const w = [...tekst].map((c) => q.measureText(c).width + d), som = w.reduce((a, x) => a + x, 0); let h = som / 2 / r; q.translate(br / 2, y0); [...tekst].forEach((c, i) => { const a = h - w[i] / 2 / r; q.save(); q.rotate(a); q.fillText(c, 0, r); q.restore(); h -= w[i] / r; }); q.restore(); };
      q.globalAlpha = .9; boog('BLACKJACK BETAALT 3 OP 2', 700, -330, 34, 3); q.globalAlpha = .55; boog('HET HUIS PAST OP 17', 700, -292, 21, 3); q.globalAlpha = .8; q.beginPath(); q.arc(br / 2, B0 * sch + 1.24 * sch, 58, 0, TAU); q.stroke(); q.globalAlpha = .4; for (const s of [-1, 1]) { q.beginPath(); q.arc(br / 2 + s * 1.31 * sch, B0 * sch + .42 * sch, 46, 0, TAU); q.stroke(); } });
    const g = kit.vast(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2)), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), zz = z * (z < 0 ? B0 : B); u.setXY(i, p.getX(i) / 2 + .5, 1 - (zz + B0) / (B + B0)); p.setXYZ(i, p.getX(i) * A, 0, zz); } const m = new THREE.Mesh(g, kit.vast(S.mat('stof', { map: t }))); m.position.set(O.x, BLAD, O.z); m.receiveShadow = true; kit.groep.add(m); }

  /* ---------- kaarten en fiches op tafel ---------- */
  const SLOF = { p: new V3(O.x + 1.16, BLAD + .06, O.z - .26), q: E(0, .5).multiply(DICHT), s: .6 }, WEG = { p: new V3(O.x - 1.35, BLAD + .03, O.z - .45), q: DICHT, s: .5 }, BANK = { x: O.x - 1.1, z: O.z - .4 }, POT = (i, n) => n > 1 ? { x: O.x + (i - .5) * 2.62, z: O.z + .42 } : { x: O.x, z: O.z + 1.26 };
  const op = new V3(); let kijkQ = new THREE.Quaternion(), huis = [], handen = [], open = 0, aan = -1, labels = [], hopen = [], dicht = true, coach = spaar.casinoHulp !== false, keuze = null, telZet = { goed: 0, alles: 0, beurten: 0, begin: 0 }, inzet = klem(spaar.bjInzet || 50, 10, 1000), fout = null, vraag = null, adv = null;
  // plek van kaart j van n in hand i van m (i = -1: het huis)
  function plek(i, j, n, m = handen.length) { if (i < 0) { const st = Math.min(.54, 1.5 / Math.max(1, n - 1)); return { p: new V3(O.x + (j - (n - 1) / 2) * st, BLAD + .012 + j * .004, O.z - .46), q: OPEN, s: .98 }; } const st = Math.min(m > 1 ? .3 : .42, (m > 1 ? .85 : 1.7) / Math.max(1, n - 1)), mid = m > 1 ? (i - .5) * 1.4 : 0; return { p: new V3(O.x + mid + (j - (n - 1) / 2) * st, BLAD + .24 + j * .012, O.z + .86), q: kijkQ.clone().multiply(E(0, 0, -(j - (n - 1) / 2) * .05)), s: m > 1 ? .92 : 1.12 }; }
  const hernoem = (i) => { const l = i < 0 ? huis : handen[i].k; l.forEach((x, j) => leg(x.c, i < 0 && j === 1 && dicht ? { ...plek(i, j, l.length), q: DICHT } : plek(i, j, l.length), .22, .02)); };
  function geef(i, k) { const l = i < 0 ? huis : handen[i].k, c = kaarten.find((x) => !x.aan); Object.assign(c, { aan: true, k, gloei: 0, dof: 1, na: false }); c.p.copy(SLOF.p); c.q.copy(SLOF.q); c.s = SLOF.s; l.push({ k, c }); hernoem(i); leg(c, i < 0 && l.length === 2 && dicht ? { ...plek(i, 1, 2), q: DICHT } : plek(i, l.length - 1, l.length), .38, .45); geluid.stap(); toon(); }
  const van = (i) => (i < 0 ? huis.filter((_, j) => !(j === 1 && dicht)) : handen[i].k).map((x) => x.k);
  function veeg() { for (const c of kaarten) if (c.aan) { leg(c, WEG, .32, .15); c.na = true; c.gloei = 0; c.dof = 1; } huis = []; handen = []; dicht = true; aan = -1; hopen.forEach((h) => { h.n = 0; }); hopen = []; vers(); H.labels.replaceChildren(); labels = []; }
  function maakLabels() { H.labels.hidden = false; H.labels.replaceChildren(); labels = [-1, ...handen.keys()].map((i) => { const e = blok('pk-tag bj-tel', ''); H.labels.append(e); return { i, e }; }); toon(); }
  const zinTel = (l) => { const { t, zacht } = tel(l); return R.isBlackjack(l) ? 'Blackjack' : zacht && t < 21 ? `${t - 10} of ${t}` : `${t}`; };
  function toon() { for (const { i, e } of labels) { const l = van(i); if (i >= handen.length) continue; e.hidden = !l.length; e.textContent = l.length ? zinTel(l) : ''; const h = handen[i]; e.className = `pk-tag bj-tel${i >= 0 && i === aan ? ' nu' : ''}${l.length && tel(l).t > 21 || h && h.kapot ? ' uit' : ''}${h && h.wint ? ' wint' : ''}`; } H.info(`Fiches <b>${geld(H.fiches)}</b>${handen.length ? `<br>Inzet <b>${geld(handen.reduce((a, h) => a + h.inzet, 0))}</b>` : ''}`); }

  /* ---------- één hand spelen. les = { slof, stap: [[zet, kop, tekst], ...] } ---------- */
  function* ronde(bedrag, les = null) {
    veeg(); yield .3; const slof = les ? [...les.slof].reverse() : R.schudSlof(), pak = () => slof.pop(); fout = null; let gesplitst = false, stapNr = 0; const oefen = !!les;
    const betaal = (n) => { if (!oefen) H.fiches -= n; }; handen = [{ k: [], inzet: bedrag }]; hopen = [hoop(POT(0, 1).x, POT(0, 1).z)]; betaal(bedrag); schuif(bedrag, { x: O.x, z: O.z + 1.75 }, POT(0, 1), .35, () => { hopen[0].n = bedrag; vers(); }); geluid.tik(); maakLabels(); rust('Stip deelt', oefen ? 'Oefenhand' : `Inzet ${geld(bedrag)}`); yield .45;
    for (const i of [0, -1, 0, -1]) { geef(i, pak()); yield .32; } open = punt(huis[0].k); yield .3;
    const mijn = R.isBlackjack(van(0)); let hbj = false; if (open >= 10) { rust('Stip kijkt stiekem', 'Heeft hij blackjack? Dan is de hand meteen klaar.'); yield 1.1; hbj = R.isBlackjack(huis.map((x) => x.k)); }
    if (!mijn && !hbj) for (let i = 0; i < handen.length; i++) {
      aan = i; const h = handen[i]; toon();
      while (!h.vast && tel(van(i)).t < 21) {
        const m = R.mag({ k: van(i), inzet: h.inzet }, oefen ? 1e6 : H.fiches, handen.length); adv = R.raad(van(i), open, m); keuze = null; const vast = les ? les.stap[stapNr++] : null; geluid.sleutel(0); beurt(m, vast); yield () => keuze; const z = keuze; if (!oefen) { telZet.alles++; if (z === adv.doe || adv.zetten[0].ev - adv.zetten.find((q) => q.doe === z).ev < .005) telZet.goed++; else fout = fout || { t: zinTel(van(i)), z: adv.doe }; } rust(ZET[z]);
        if (z === 'pas') { h.vast = true; yield .25; }
        else if (z === 'kaart') { geef(i, pak()); yield .6; }
        else if (z === 'dubbel') { betaal(h.inzet); const n = h.inzet, p = POT(i, handen.length); schuif(n, { x: O.x, z: O.z + 1.75 }, p, .35, () => { hopen[i].n += n; vers(); }); h.inzet *= 2; h.vast = true; geluid.tik(); yield .4; geef(i, pak()); yield .7; }
        else { gesplitst = true; const n = h.inzet, [x, y] = h.k, aas = punt(x.k) === 11; betaal(n); handen = [{ k: [x], inzet: n, vast: aas }, { k: [y], inzet: n, vast: aas }]; hopen[0].n = 0; hopen = [0, 1].map((j) => hoop(POT(j, 2).x, POT(j, 2).z, j ? 0 : n)); schuif(n, { x: O.x, z: O.z + 1.75 }, POT(1, 2), .4, () => { hopen[1].n = n; vers(); }); vers(); maakLabels(); hernoem(0); hernoem(1); geluid.tik(); yield .5; geef(0, pak()); yield .45; geef(1, pak()); yield .5; i = -1; break; }
      }
      if (i >= 0 && tel(van(i)).t > 21) { h.kapot = true; toon(); geluid.weg(); H.stipZegt('hallo', 1); yield .5; }
    }
    aan = -1; toon(); const leeft = handen.some((h, i) => tel(van(i)).t <= 21); rust('Stip draait zijn kaart om'); yield .35; dicht = false; leg(huis[1].c, plek(-1, 1, 2), .4, .4); geluid.stap(); toon(); yield .75;
    if (leeft && !mijn) while (tel(van(-1)).t < 17) { rust(`Stip heeft ${zinTel(van(-1))}`, 'Onder de 17 moet hij een kaart nemen.'); yield .45; geef(-1, pak()); yield .75; }
    /* uitbetalen */
    const hk = van(-1), us = handen.map((h, i) => ({ h, ...R.uitslag({ k: van(i), inzet: h.inzet }, hk, gesplitst) })), terug = us.reduce((a, u) => a + u.terug, 0), kwijt = handen.reduce((a, h) => a + h.inzet, 0), netto = terug - kwijt;
    us.forEach((u, i) => { u.h.wint = u.terug > u.h.inzet; const p = POT(i, handen.length), n = hopen[i].n; if (u.h.wint) { schuif(u.terug - u.h.inzet, BANK, p, .45, () => { hopen[i].n += u.terug - u.h.inzet; vers(); }); handen[i].k.forEach((x) => { x.c.gloei = 1; }); } else if (!u.terug) { hopen[i].n = 0; vers(); schuif(n, p, BANK, .45); } }); if (!oefen) { H.fiches += terug; telZet.beurten++; } toon();
    if (netto > 0) { us.some((u) => u.soort === 'blackjack') ? geluid.record() : geluid.turbo(); H.stipZegt('juich', 2); H.vonk(O.x, 1.5, O.z + .6); } else if (netto < 0) { geluid.weg(); H.stipZegt('sip', 1.2); } else geluid.koop(); yield .8;
    return { us, netto, hk };
  }
  const waarom = ({ us, hk }) => { const b = tel(hk).t, een = (u) => { const l = u.h.k.map((x) => x.k), a = tel(l).t; return u.soort === 'kapot' ? `Je hebt ${a}. Boven de 21 ben je kapot, ook als Stip daarna kapot gaat.` : u.soort === 'blackjack' ? 'Een aas en een tien meteen: <b>blackjack</b>. Je krijgt anderhalf keer je inzet erbij.' : u.soort === 'gelijk' ? `Jullie hebben allebei ${a}. Je krijgt je inzet terug.` : u.soort === 'winst' ? b > 21 ? `Stip heeft ${b} en gaat <b>kapot</b>.` : `Jij hebt <b>${a}</b>, Stip heeft ${b}.` : R.isBlackjack(hk) ? 'Stip heeft blackjack.' : `Jij hebt ${a}, Stip heeft <b>${b}</b>.`; }; return us.length > 1 ? us.map((u, i) => `${i ? 'Rechts' : 'Links'}: ${een(u)}`) : [een(us[0])]; };

  function beurt(m, vast) {
    const tip = vast ? vast[0] : coach ? adv.doe : '', l = ['pas', 'kaart', 'dubbel', ...(m.splits ? ['splits'] : [])], rij = blok(`bj-kn${m.splits ? ' vier' : ''}`, ''); for (const z of l) { const b = knop(`${KORT[z]}<small>${ENG[z]}</small>`, () => { if (keuze) return; keuze = z; leeg(); }, `${z}${z === tip ? ' tip' : ''}`); b.disabled = !m[z] || !!vast && z !== tip; rij.append(b); }
    if (vast) return zet(blok('pk-stip', `<div class="pk-kop"><b>${vast[1]}</b></div><p>${vast[2]}</p>`), rij);
    const kop = `Jij hebt ${zinTel(van(aan))}`, d = blok('pk-stip', coach ? `<div class="pk-kop"><b>${kop}</b><span class="pk-kans ${adv.wint > .5 ? 'hoog' : adv.wint < .3 ? 'laag' : ''}">winkans ± ${adv.rond}%</span></div>` : `<div class="pk-kop" style="margin:0"><b>${kop}</b></div>`), r = blok('pk-meer', `<p>${coach ? adv.tekst : `Stip laat ${open === 11 ? 'een aas' : `een ${open}`} zien.`}</p>`); r.append(knop(coach ? 'Hulp uit' : 'Help me', () => { coach = !coach; bewaar({ casinoHulp: coach }); beurt(m, vast); }, '')); d.append(r); zet(d, rij);
  }

  /* ---------- aan tafel ---------- */
  function* kiesInzet() { let ok = null; const max = () => Math.floor(H.fiches / 10) * 10; inzet = klem(inzet, 10, max());
    const teken = () => { const d = blok('pk-stip', `<div class="pk-kop"><b>Hoeveel zet je in?</b><span class="pk-kans">${geld(inzet)}</span></div><p>Je hebt ${geld(H.fiches)} speelfiches.</p>`); d.append(H.fichesRij((n) => { inzet = klem(inzet + n, 10, max()); teken(); }, () => { inzet = 10; teken(); }, H.fiches - inzet)); const a = blok('pl-acts', ''); a.append(knop('Van tafel', () => { ok = 'weg'; }, 'pl-nee'), knop('Delen', () => { ok = 'ja'; })); a.style.marginTop = '10px'; d.append(a); zet(d); }; teken(); yield () => ok; leeg(); bewaar({ bjInzet: inzet }); return ok; }
  function* tafel() {
    Object.assign(telZet, { goed: 0, alles: 0, beurten: 0, begin: H.fiches }); H.stipZegt('hallo', 2); H.info(''); toon(); let vraagInzet = true;
    while (true) {
      yield* H.alsBlut(); if (vraagInzet && (yield* kiesInzet()) === 'weg') break; vraagInzet = false; inzet = Math.min(inzet, Math.floor(H.fiches / 10) * 10); const u = yield* ronde(inzet), n = u.netto; let ok = null; const tekst = waarom(u); if (fout) tekst.push(`Tip voor later: met ${fout.t} was <b>${ZET[fout.z].toLowerCase()}</b> beter.`);
      const kan = H.fiches >= inzet; bericht(n > 0 ? `Jij wint ${geld(n)}` : n < 0 ? `Je verliest ${geld(-n)}` : 'Gelijk', tekst, [['Andere inzet', () => { ok = 'inzet'; }, 'pl-nee'], ...(kan ? [['Nog een hand', () => { ok = 'ja'; }]] : [])]); yield () => ok; leeg(); vraagInzet = ok === 'inzet' || H.fiches < 10;
    }
    veeg(); H.vanTafel({ beurten: telZet.beurten, begin: telZet.begin, extra: telZet.alles ? `De beste zet koos je ${telZet.goed} van de ${telZet.alles} keer.` : '', spel: 'handen' });
  }

  /* ---------- les en quiz ---------- */
  const kk = (l) => l.split(' ').map((x) => '23456789TJQKA'.indexOf(x[0]) * 4 + 'shrk'.indexOf(x[1]));
  function* les() {
    const lees = (kop, tekst, stap, t) => H.lees(kop, tekst, stap, t); H.stipZegt('hallo', 3); yield .4;
    yield* lees('Kom zo dicht mogelijk bij 21', ['Jij speelt tegen Stip. Wie het dichtst bij <b>21</b> komt, wint. Boven de 21 ben je kapot en verlies je meteen.', 'Boer, vrouw en heer tellen als 10. Een aas telt als 1 of 11, net wat jou het beste uitkomt.'], 'Les, deel 1 van 3');
    // volgorde: jij, Stip, jij, Stip dicht, daarna de kaarten die vallen
    yield* ronde(50, { slof: kk('8h Kr 5s 8k 7r'), stap: [['kaart', 'Jij hebt 13, Stip een 10', 'Eén kaart van Stip ligt dicht. Hij staat sterk en 13 is te weinig. Neem een kaart.'], ['pas', 'Mooi, 20!', 'Beter wordt het bijna niet. Tik op Passen, dan is Stip aan de beurt.']] });
    yield* lees('Gewonnen met 20', ['Stip heeft 18. <b>Hij heeft geen keuze:</b> onder de 17 moet hij een kaart nemen, vanaf 17 moet hij stoppen.', 'Daar kun jij slim gebruik van maken.'], 'Les, deel 1 van 3');
    yield* ronde(50, { slof: kk('Th 6k 2r Qs Kh'), stap: [['pas', 'Jij hebt 12, Stip een 6', 'Een 6 is zijn slechtste kaart. Waarschijnlijk moet hij nog iets pakken. Pas, en laat hem maar kapot gaan.']] });
    yield* lees('Stip ging kapot', [`Hij had 16 en moest een kaart nemen. Laat Stip een 5 of 6 zien, dan gaat hij ruim ${Math.floor(R.huisKans(5)[5] * 10) * 10} van de 100 keer kapot.`, '<b>Kijk dus altijd eerst naar zijn kaart,</b> dan pas naar die van jou.'], 'Les, deel 2 van 3');
    yield* ronde(50, { slof: kk('6s 5h 5r Tk Qk 9s'), stap: [['dubbel', 'Jij hebt 11, Stip een 5', 'De kans op een tien is groot. Verdubbel je inzet. Je krijgt dan nog precies één kaart.']] });
    yield* lees('Op het goede moment meer inzetten', ['Verdubbelen en splitsen zijn jouw voordeel op Stip. Bij twee dezelfde kaarten mag je <b>splitsen</b>: dan speel je twee losse handen.', 'Blackjack is een aas en een tien in één keer. Dan krijg je anderhalf keer je inzet.'], 'Les, deel 2 van 3'); veeg(); H.labels.hidden = true;
    let ok = false; venster('pk-vol', `<h2>Vijf regels om te onthouden</h2><div class="pl-lijst">${REGELS.map(([a, b]) => `<div class="bj-r"><b>${a}</b><span>${b}</span></div>`).join('')}</div>`, [knop('Ik snap het', () => { ok = true; sluitVenster(); })]); yield () => ok || !H.vensterOpen(); yield* quiz(5, 'Les, deel 3 van 3'); H.naLes('bj', 'Je kunt blackjack spelen!', quizGoed, quizVan);
  }
  let quizGoed = 0, quizVan = 0;
  function maakVraag(al) { for (;;) { const s = R.schudSlof(), k = s.slice(0, 2), o = s[2], m = R.mag({ k, inzet: 1 }, 9), a = R.raad(k, punt(o), m), t = tel(k).t; if (t === 21 || t < 8 || a.zetten[0].ev - a.zetten[1].ev < .06) continue; const soort = a.doe + (tel(k).zacht ? 'z' : ''); if (al.filter((x) => x[0] === a.doe[0]).length > 1 && Math.random() < .9 || t > 17 && a.doe === 'pas' && Math.random() < .8 || al.includes(soort) && Math.random() < .6) continue; al.push(soort); return { k, o, m, a }; } }
  function* quiz(n, kop) { quizGoed = 0; quizVan = n; const al = []; H.labels.hidden = true; for (let nr = 0; nr < n; nr++) { const q = vraag = maakVraag(al); let gekozen = '', ok = false; q.goed = q.a.doe;
      const teken = () => { const d = blok('pk-na pk-quiz', `<span class="pk-stap">${kop} · ${nr + 1} van ${n}</span><h2>${!gekozen ? 'Wat doe jij?' : gekozen === q.goed ? 'Goed!' : `Beter was: ${ZET[q.goed].toLowerCase()}`}</h2><div class="bj-vr"><div><small>Stip heeft</small>${kaartje(q.o, '', 58)}</div><div><small>Jij hebt ${zinTel(q.k)}</small><div class="pk-rij">${q.k.map((k) => kaartje(k, '', 58)).join('')}</div></div></div>`); if (gekozen) { d.append(blok('', `<p>${q.a.tekst}</p>`)); const a = blok('pl-acts', ''); a.append(knop(nr + 1 < n ? 'Volgende' : 'Klaar', () => { ok = true; })); d.append(a); } else { const r = blok(`bj-kn${q.m.splits ? ' vier' : ''}`, ''); for (const z of ['pas', 'kaart', 'dubbel', ...(q.m.splits ? ['splits'] : [])]) r.append(knop(KORT[z], () => { if (gekozen) return; gekozen = z; if (z === q.goed) { quizGoed++; geluid.koop(); H.stipZegt('juich', 1.4); } else { geluid.weg(); H.stipZegt('sip', 1.4); } teken(); }, z)); d.append(r); } zet(d); }; teken(); yield () => ok; } leeg(); vraag = null; }
  function* quizles() { yield .3; yield* quiz(8, 'Wat doe jij?'); H.naQuiz(quizGoed, quizVan); }

  /* ---------- spiekbriefje: de beste zet voor elke hand, uitgerekend ---------- */
  let briefje = ''; function spiek() {
    if (!briefje) { const LT = { pas: 'P', kaart: 'K', dubbel: 'D', splits: 'S' }, kv = (p) => p === 11 ? 48 : (p - 2) * 4, m = { pas: true, kaart: true, dubbel: true, splits: false }, rij = (naam, k, mm) => `<tr><th>${naam}</th>${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((o) => { const z = LT[R.zetten(k, o, mm)[0].doe]; return `<td class="${z}">${z}</td>`; }).join('')}</tr>`, kop = `<tr><th>Stip:</th>${[2, 3, 4, 5, 6, 7, 8, 9, 10, 'A'].map((x) => `<th>${x}</th>`).join('')}</tr>`, tab = (l) => `<table class="bj-tab">${kop}${l.join('')}</table>`;
      briefje = `<div class="bj-uit"><span><i class="P">P</i>Passen</span><span><i class="K">K</i>Kaart</span><span><i class="D">D</i>Dubbel</span><span><i class="S">S</i>Splitsen</span></div><b>Gewone handen</b>${tab([8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((t) => { const a = t - 2 > 10 ? 10 : t - 2; return rij(t === 17 ? '17 +' : t, [kv(a), kv(t - a) + 1], m); }))}<b>Met een aas</b>${tab([2, 3, 4, 5, 6, 7, 8].map((x) => rij(`A ${x}`, [48, kv(x)], m)))}<b>Twee dezelfde</b>${tab([2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((x) => { const n = x === 11 ? 'A' : x; return rij(`${n} ${n}`, [kv(x), kv(x) + 1], { ...m, splits: true }); }))}`; }
    venster('pk-vol', `<h2>Spiekbriefje</h2><p style="margin-bottom:0">Links jouw hand, boven de open kaart van Stip. Mag dubbel niet meer, neem dan een kaart.</p><div class="pl-lijst">${briefje}</div>`, [knop('Sluiten', sluitVenster)]);
  }

  return {
    id: 'bj', naam: 'Blackjack', bouw, midden: O, stip: [O.x, .62, O.z - 1.62], zinnen: 'Kom dichter bij 21 dan Stip.', quizNaam: 'Wat doe jij?', les, quiz: quizles, tafel, spiek,
    beeld: () => ({ p: [O.x, 1.05, O.z + .02], w: 1.5, h: 1.75, hel: .96, onder: 236 }), kijkNaar(q) { kijkQ = q.clone(); },
    staat: () => ({ handen: handen.map((h) => ({ t: h.k.length ? tel(h.k.map((x) => x.k)).t : 0, inzet: h.inzet })), open, advies: adv && adv.doe, tel: { ...telZet }, vraag: vraag && vraag.goed }),
    labelsZet() { for (const { i, e } of labels) { if (e.hidden || i >= handen.length) continue; const m = handen.length, x = i < 0 ? O.x : O.x + (m > 1 ? (i - .5) * 1.4 : 0); const l = i < 0 ? huis : handen[i].k; if (i < 0) H.plak(e, plek(-1, 0, l.length).p.x - .5, BLAD, O.z - .46, -16, 1); else if (m > 1) { op.set(0, -.42, 0).applyQuaternion(kijkQ); H.plak(e, x, BLAD + .24 + op.y, O.z + .86 + op.z, -12); } else H.plak(e, plek(0, 0, l.length).p.x - .42, BLAD + .24, O.z + .86, -18, 1); } },
    leeg: veeg
  };
}

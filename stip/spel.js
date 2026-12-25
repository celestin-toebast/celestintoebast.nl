// Stip Sprint: een renspel met drie banen. app.js roept alleen start() aan, de rest regelt dit bestand zelf.
// Veeg opzij = andere baan, omhoog = springen (nog eens in de lucht = salto), omlaag = duiken. Sleutels spaar je voor de winkel.
// Dit bestand is het spel zelf. spel-wereld.js is het beeld: omgevingen, dingen op straat, brokstukken en gloed. spel-mech.js is het figuur: Stip als drakenvechter.
// start() geeft { stap, teken, veeg, tik, staat, sluit } terug, zodat het spel ook zonder beeldlus te testen is.
const V = new URL(import.meta.url).search;
const { THREE, maakPodium, maakKrul } = await import(new URL('./stip3d.js' + V, import.meta.url));
const { maakWereld, zoneOp, ZONES, BAAN, ZICHT, DAK } = await import(new URL('./spel-wereld.js' + V, import.meta.url)), { maakMech, LAK, KRUL } = await import(new URL('./spel-mech.js' + V, import.meta.url)), { lichteSchaduw, maakMeter } = await import(new URL('./licht.js' + V, import.meta.url));

const SLEUTEL = 'stip:spel', TAU = Math.PI * 2;
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const lees = () => { try { return JSON.parse(localStorage.getItem(SLEUTEL)) || {}; } catch (e) { return {}; } };
const bewaar = (d) => { try { localStorage.setItem(SLEUTEL, JSON.stringify(Object.assign(lees(), d))); } catch (e) { /* privémodus: niet bewaren */ } };

const SPRONG = 12.6, ZWAAR = 38, DUIK = .5;   // maten in meters, Stip is ongeveer 1,7 hoog
const snelheid = (af) => 14 + 15 * (1 - Math.exp(-af / 1700)) + klem((af - 3000) / 6000) * 3;   // na 3 km loopt het heel langzaam nog iets op

/* ---------- winkel ---------- */
const PRIJS = [40, 100, 220, 450, 800];
const DUUR = (niveau) => 5 + 1.4 * niveau, SEC = (n) => DUUR(n).toFixed(1).replace('.0', '').replace('.', ',');
export const UPGRADES = {
  koffie: { naam: 'Drakenvuur', wat: (n) => `Vliegen en vuurspuwen duurt ${SEC(n)} seconden` },
  magneet: { naam: 'Magneet', wat: (n) => `Trekt ${SEC(n)} seconden sleutels aan` },
  dubbel: { naam: 'Ster', wat: (n) => `Dubbele punten, ${SEC(n)} seconden` },
  schild: { naam: 'Schild', wat: (n) => `Vangt ${1 + Math.floor(n / 2)} ${n < 2 ? 'botsing' : 'botsingen'} op` + (n % 2 ? ', half op weg naar meer' : '') },
  geluk: { naam: 'Geluk', wat: (n) => n ? `${n * 12}% vaker iets speciaals` : 'Vaker iets speciaals op straat' }
};
/* ---------- opdrachten: er staan er altijd drie open. Eentje klaar = sleutels en een nieuwe, drie klaar = een rang hoger, en elke rang geeft 5% meer punten ----------
   [tekst, doelen van makkelijk naar moeilijk, telt door over meer rennen] */
const OPDRACHT = {
  sleutels: ['Pak # sleutels in één ren', [20, 40, 70, 110, 160, 240]], ver: ['Kom # meter ver', [400, 800, 1300, 2000, 3000, 4500]], combo: ['Haal een combo van ×#', [3, 4, 5, 6, 7, 8]],
  salto: ['Maak # salto’s', [6, 15, 25, 40, 60, 90], 1], rakelings: ['Ontwijk # keer rakelings', [5, 12, 20, 35, 50, 80], 1], duik: ['Duik # keer ergens onderdoor', [5, 12, 20, 35, 50, 80], 1],
  dak: ['Ren # meter over daken', [30, 80, 150, 250, 400, 600], 1], speciaal: ['Pak # keer iets speciaals', [2, 4, 6, 9, 12, 16], 1], vuur: ['Blaas # dingen weg met vuur', [4, 10, 18, 30, 45, 60], 1],
  schoon: ['Ren # meter zonder struikelen', [300, 600, 1000, 1500, 2200, 3000]], zonder: ['Ren # meter zonder sleutel', [80, 130, 180, 230, 280, 330]], draak: ['Verjaag de reuzendraak # keer', [1, 1, 2, 3, 4, 5], 1]
};
const MEERSTE_RANG = 10, KANS = 30;                    // KANS = prijs in sleutels om één keer door te mogen
const opdrachtTekst = (o) => o.id === 'draak' && o.doel === 1 ? 'Verjaag de reuzendraak' : OPDRACHT[o.id][0].replace('#', o.doel);
const nu = new Date(), WINTER = nu.getMonth() === 11 || nu.getMonth() < 2;

/* ---------- geluid: korte piepjes, volgt de stille stand van de iPhone ---------- */
function maakGeluid() {
  let ctx = null, stil = !!lees().stil;
  const toon = (f0, f1, duur, soort = 'sine', hard = .12, na = 0) => {
    if (stil || !ctx) return;
    const t = ctx.currentTime + na, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = soort; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + duur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(hard, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + duur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + duur + .02);
  };
  let zand = null;                                      // ruis voor klappen en de hi-hat
  const ruis = (duur, hoog, hard, soort = 'lowpass') => {
    if (stil || !ctx) return; const t = ctx.currentTime;
    if (!zand) { zand = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = zand.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const b = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); b.buffer = zand; f.type = soort; f.frequency.value = hoog; g.gain.setValueAtTime(hard, t); g.gain.exponentialRampToValueAtTime(.0001, t + duur); b.connect(f).connect(g).connect(ctx.destination); b.start(t); b.stop(t + duur);
  };
  return {
    wek() { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch (e) { ctx = null; } },
    get stil() { return stil; }, wissel() { stil = !stil; bewaar({ stil }); return stil; },
    brul: (diep = 1) => { toon(150 * diep, 48 * diep, .9, 'sawtooth', .13); toon(95 * diep, 40 * diep, 1, 'square', .07); ruis(.5, 700, .28); }, vuur: () => ruis(.3, 900, .07, 'bandpass'), klap: (hard = .2) => ruis(.28, 500, hard), dreun: () => { toon(130, 38, .4, 'sine', .3); ruis(.4, 320, .3); }, salto: () => toon(360, 1100, .22, 'triangle', .11), rakelings: (n) => { const f = 700 * Math.pow(2, Math.min(n, 12) / 12); toon(f, f * 1.5, .09, 'sine', .1); }, alarm: () => [0, .3, .6].forEach((t) => toon(620, 420, .2, 'square', .05, t)),
    sprong: () => toon(300, 620, .14, 'triangle'), sleutel: (n) => { const f = 880 * Math.pow(2, Math.min(n, 7) / 12); toon(f, f, .07, 'sine', .1); toon(f * 1.5, f * 1.5, .12, 'sine', .1, .06); },
    turbo: () => [392, 523, 659, 784].forEach((f, i) => toon(f, f, .12, 'triangle', .12, i * .07)), weg: () => toon(200, 90, .12, 'square', .05),
    bots: () => { toon(240, 60, .35, 'sawtooth', .1); }, record: () => [523, 659, 784, 1047].forEach((f, i) => toon(f, f, .18, 'triangle', .13, .25 + i * .12)),
    duik: () => toon(420, 170, .16, 'triangle', .1), stap: () => toon(240, 330, .06, 'sine', .05), au: () => toon(160, 80, .18, 'square', .07), koop: () => [659, 988].forEach((f, i) => toon(f, f, .14, 'triangle', .13, i * .09)),
    // eigen deuntje: een loopje van 32 tellen, per tel aangeroepen
    maat(n) { const b = [0, 0, 7, 0, 5, 5, 9, 5, 0, 0, 7, 0, 7, 7, 10, 7], m = [12, -1, 16, 19, -1, 16, 21, -1, 19, -1, 16, 12, 14, -1, 11, -1, 12, -1, 16, 19, -1, 24, 21, -1, 19, 21, 19, 16, 14, 11, 12, -1], hz = (k) => 131 * Math.pow(2, k / 12);
      const z = [0, 0, -4, -2][(n >> 5) % 4];         // elke 32 tellen een andere grondtoon
      if (n % 4 === 0) toon(120, 42, .13, 'sine', .16); if (n % 8 === 4) ruis(.1, 1800, .05, 'bandpass'); if (n % 2) ruis(.035, 7000, .025, 'highpass');
      const f = hz(b[(n >> 1) % 16] + z); if (n % 4 !== 0) toon(f, f * .99, .1, 'sawtooth', .022); if (n % 2 === 0) toon(f, f * .98, .18, 'triangle', .07);
      const k = m[n % 32]; if (k >= 0 && (n >> 6) % 2 === 0) toon(hz(k + z + 12), hz(k + z + 12), .11, 'square', .012); else if (k >= 0) toon(hz(k + z + 24), hz(k + z + 24), .09, 'sine', .03); },
    dicht() { if (ctx) ctx.close().catch(() => {}); ctx = null; }
  };
}

/* ---------- het spel ---------- */
const X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const LUID = (stil) => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>' + (stil ? '<path d="m16 9.5 5 5M21 9.5l-5 5"/>' : '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>') + '</svg>';
const SLEUTELTJE = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.8-8.8M16 7l3 3"/></svg>';
const ZIN = { dozen: 'Au, een verhuisdoos!', kegels: 'Kegels omver, Stip ook.', hek: 'Dat hek was net te hoog.', ton: 'Omver gerold.', vuurbal: 'Geroosterd door de reuzendraak.', balk: 'Bukken had gekund!', buizen: 'Kling, tegen de buizen.', vracht: 'Toet toet, de verhuiswagen!', container: 'Boem, een container.', oprit: 'De oprit van de verkeerde kant.', stenen: 'Stenen winnen altijd.', kogel: 'De sloopkogel was sneller.' };
const NAAM = { koffie: 'Drakenvuur!', magneet: 'Magneet!', schild: 'Schild aan!', dubbel: 'Dubbele punten!' }, KLEUR = { koffie: 0xff8a30, magneet: 0xff3040, schild: 0x39d8ff, dubbel: 0x8a5cff };
const TROTTOIR = { straat: 0xffffff, bouw: 0xc79a62, tunnel: 0x9aa4b8, stad: 0x9fb8ff, brug: 0xd8e0ea };

// vaste reeks toevalsgetallen: zelfde zaad, zelfde straat
const reeksVan = (z) => () => { z = z + 0x6d2b79f5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const RACE = 90;                                  // seconden

// race: { kamer, zaad, wie } uit samen.js = een wedstrijd met twee tot vier telefoons, wie = de ids van wie meedoet. Zelfde straat, geen upgrades, botsen kost tijd in plaats van het spel
export function start({ ouder = document.body, klaar, lus = true, kwaliteit, race = null, held = null } = {}) {
  const el = document.createElement('div'); el.className = 'spel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Stip Sprint');
  el.innerHTML = `<style>.spel-opdr{display:grid;gap:7px;margin:0 0 14px;text-align:left}.spel-opdr[hidden],.spel-kans[hidden]{display:none}.spel-opdr h3{margin:0;display:flex;justify-content:space-between;font-size:14px;color:#c3c8cf}.spel-opdr h3 em{font-style:normal;color:#ffd34a}.spel-opdr div{position:relative;overflow:hidden;display:flex;justify-content:space-between;gap:10px;padding:8px 11px 11px;border-radius:11px;background:#ffffff14;font-size:14px;font-weight:600;line-height:1.25}.spel-opdr div span:last-child{flex:none;color:#ffd34a;font-variant-numeric:tabular-nums}.spel-opdr u{position:absolute;left:0;bottom:0;width:100%;height:4px;background:#ffc93c;transform-origin:left}.spel-opdr .af{background:#2c7a4a66}.spel-opdr .af u{background:#7ee787}.spel-opdr .af span:last-child{color:#7ee787}
    .spel-kans{width:100%;margin:0 0 10px;background:#ffc93c;color:#241a00;display:flex;align-items:center;justify-content:center;gap:6px}.spel-gehaald{position:absolute;right:max(16px,env(safe-area-inset-right));top:calc(66px + env(safe-area-inset-top));width:max-content;max-width:min(calc(100% - 176px),300px);transform:translateY(-14px);padding:9px 15px;border-radius:16px;background:#1d6b3ff2;font-size:15px;font-weight:700;line-height:1.25;text-align:center;opacity:0;transition:opacity .2s,transform .2s;pointer-events:none}.spel-gehaald.aan{opacity:1;transform:none}.spel-gehaald svg{width:15px;height:15px;vertical-align:-2px;color:#ffd34a}
    @media (max-height:740px){.spel-vak{max-height:74%;padding:14px 18px}.spel-vak p{margin:3px 0 9px}.spel-opdr{gap:5px;margin-bottom:10px}.spel-opdr div{padding:5px 10px 8px;font-size:13px}.spel-vak .btn{min-height:44px;padding-top:9px;padding-bottom:9px}.spel-kans{margin-bottom:8px}}@media (max-height:480px){.spel-vak{max-height:calc(100% - 72px);padding:10px 16px}.spel-vak h2{font-size:21px}.spel-vak p{margin:1px 0 5px}.spel-opdr{gap:4px;margin-bottom:7px}.spel-opdr div{padding:3px 10px 6px}.spel-gehaald{max-width:min(calc(100% - 440px),300px);right:130px;top:14px}}</style><div class="spel-top"><div><b class="spel-punten">0</b><div class="spel-regel"><span class="spel-sleutels">${SLEUTELTJE}<i>0</i></span><span class="spel-combo" hidden></span></div><div class="spel-kracht"></div></div><div class="spel-knop"><button type="button" data-geluid aria-label="Geluid aan of uit"></button><button type="button" data-dicht aria-label="Spel sluiten">${X}</button></div></div>
    <div class="spel-race" hidden><b></b><span></span></div><div class="spel-gehaald" aria-live="polite"></div><div class="spel-roep" aria-hidden="true"></div><div class="spel-plus" aria-hidden="true"></div>
    <div class="spel-vak" aria-live="polite"><h2></h2><p></p><div class="spel-opdr" hidden></div><div class="spel-winkel" hidden></div><button type="button" class="btn big spel-kans" data-kans hidden></button><div class="spel-acts"><button type="button" class="btn big" data-winkel></button><button type="button" class="btn primary big" data-speel></button></div></div>`;
  const $ = (s) => el.querySelector(s), stilM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });   // lukt dit niet, dan vangt app.js de fout
  r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; el.prepend(r.domElement); ouder.append(el);
  const { scene, zon, vloer } = maakPodium(r); scene.remove(vloer);
  const cam = new THREE.PerspectiveCamera(60, 1, .1, 320), geluid = maakGeluid();
  const wereld = maakWereld(THREE, { r, scene, cam, zon, WINTER, uur: nu.getHours() });
  // om hem heen: 'houder' staat op straat, 'tol' draait om zijn midden (salto, vallen)
  const houder = new THREE.Group(), tol = new THREE.Group(), MID = .95, mech = lichteSchaduw(THREE, held || maakMech(THREE, wereld.voeg)); tol.position.y = MID; mech.pak.position.y = -MID; mech.pak.scale.set(1.14, 1.06, 1.14); tol.add(mech.pak); houder.add(tol); scene.add(houder);
  // de reuzendraak: hetzelfde lijf, veel groter en in nachtkleur. Vliegt voor je uit en gooit blauwe vuurballen
  const reus = lichteSchaduw(THREE, maakMech(THREE, wereld.voeg)), baas = new THREE.Group(), bl = [], punt = new THREE.Vector3(); reus.kleur('nacht'); reus.pak.scale.setScalar(5); baas.add(reus.pak); baas.visible = false; scene.add(baas); for (const n of ['vleugelL', 'vleugelR']) bl.push(baas.getObjectByName(n));
  const kop = mech.pak.getObjectByName('hoofd'), kopReus = baas.getObjectByName('hoofd'), kaak = mech.pak.getObjectByName('kaak');
  // de witte krul van Stip, net als op het speelplein
  const krul = maakKrul(), KR = (held && held.krul) || KRUL; krul.position.set(0, KR.y, KR.z); krul.scale.setScalar(KR.s); krul.userData.rx = KR.rx || 0; if (!held || held.krul) kop.add(krul); if (held) held.kleur = () => {};   // held = je personage van het plein, in zijn eigen kleuren; een dier heeft een halsband in plaats van de krul

  const meter = maakMeter({ top: 4, begin: kwaliteit === undefined ? lees().meter : { kw: kwaliteit }, zet: (k) => { kw = k; wereld.kwaliteit(k); maat(); }, bewaar: (m) => bewaar({ meter: m }), klim: () => fase !== 'loop' });
  // tijdens het rennen zie je hem van achteren en in beweging: de fijne tussenversie is dan genoeg (scheelt de helft van zijn driehoeken)
  for (const f of [mech, reus]) f.pak.traverse((o) => { const u = o.geometry && o.geometry.userData; if (!u || !u.ver) return; const eerst = o.onBeforeRender; o.onBeforeRender = function (...a) { eerst.apply(this, a); if (kw < 4 && fase === 'loop' && o.geometry.drawRange.count > u.ver[1]) o.geometry.setDrawRange(...u.ver); }; });
  let kw = meter.kw, breed = false;
  const ratio = () => Math.min(devicePixelRatio, [1, 1.2, 1.4, 1.7, 2][kw]);
  function maat() { const b = el.clientWidth || 1, h = el.clientHeight || 1; breed = b > h; r.setPixelRatio(ratio()); r.setSize(b, h, false); wereld.maat(b, h, ratio()); cam.aspect = b / h; }
  wereld.kwaliteit(kw);

  let spaar = lees(); spaar = { record: spaar.record || 0, sleutels: spaar.sleutels || 0, niveau: spaar.niveau || {}, lakken: spaar.lakken || ['stip'], lak: LAK[spaar.lak] ? spaar.lak : 'stip', geleerd: !!spaar.geleerd, ver: +spaar.ver || 0, opdracht: spaar.opdracht };
  // opdrachten uit de opslag nakijken en aanvullen tot drie
  const heelGetal = (n) => Number.isFinite(+n) && n > 0 ? Math.floor(n) : 0, opd = { gehaald: 0, lijst: [] };
  { const o = spaar.opdracht || {}; opd.gehaald = heelGetal(o.gehaald); for (const q of Array.isArray(o.lijst) ? o.lijst : []) if (q && Object.hasOwn(OPDRACHT, q.id) && heelGetal(q.doel) && opd.lijst.length < 3 && !opd.lijst.some((z) => z.id === q.id)) opd.lijst.push({ id: q.id, doel: heelGetal(q.doel), nu: Math.min(heelGetal(q.nu), heelGetal(q.doel) - 1) }); }
  const rang = () => Math.floor(opd.gehaald / 3), rangMaal = () => race ? 1 : 1 + .05 * Math.min(MEERSTE_RANG, rang()), loon = (o) => 10 + 5 * Math.max(0, OPDRACHT[o.id][1].indexOf(o.doel));
  function vulOpdrachten() {                              // klare opdrachten maken plaats voor nieuwe
    const weg = opd.lijst.filter((o) => o.klaar).map((o) => o.id); opd.lijst = opd.lijst.filter((o) => !o.klaar); const trap = Math.min(5, rang());
    while (opd.lijst.length < 3) { const l = opd.gehaald + opd.lijst.length < 3 ? ['sleutels', 'salto', 'ver'] : Object.keys(OPDRACHT), k = l.filter((id) => !weg.includes(id) && !opd.lijst.some((o) => o.id === id) && (id !== 'draak' || spaar.ver > 900)), id = k[Math.floor(Math.random() * k.length)]; let doel = OPDRACHT[id][1][trap]; if (id === 'ver' && trap < 5 && spaar.ver > doel * 1.5) doel = OPDRACHT[id][1][trap + 1]; opd.lijst.push({ id, doel, nu: 0, vers: opd.gehaald > 0 }); }
    bewaarOpdrachten();
  }
  function bewaarOpdrachten() { if (!race) spaar.opdracht = { gehaald: opd.gehaald, lijst: opd.lijst.filter((o) => !o.klaar).map(({ id, doel, nu }) => ({ id, doel, nu: OPDRACHT[id][2] ? Math.floor(nu) : 0 })) }; }
  vulOpdrachten();
  const niveau = (n) => race ? 0 : klem(spaar.niveau[n] || 0, 0, PRIJS.length);
  let lot = Math.random, rij = 0;
  let fase = 'wacht', winkel = false, af = 0, score = 0, tijd = 0, x = 0, vx = 0, baan = 0, wisselTijd = -9, y = 0, vy = 0, grond = true, coyote = 0, duik = 0, salto = 0, saltos = 0, wil = '', wilKlok = 0, pakte = 0, helm = 0, veilig = 0, strompel = 0, volgende = 0, speciaalBij = 0, sinds = 0, trauma = 0, flits = 0, langzaam = 0, dingen = [], houding = '', reeks = 0, reeksTijd = -9, mijl = 1000, roepKlok = 0, plusKlok = 0, veiligeBaan = 0, vorigeVrij = false, les = -1, draai = 0, tel = 0, telKlok = 0, combo = 0, comboKlok = 0, zone = 0, getoond = true;
  let klaarNu = 0, extra = 0, geteld = 0, gered = false, wachtrij = [], meldKlok = 0, zonder = 0, schoonVan = 0, recordBij = 0, patroon = '', zoneD = 0, recordGezegd = false; let proef = false, proefP = '', nummer = 0, droneBij = 900, drone = null, sq = 0, sqv = 0, val = null, bezetTot = [0, 0, 0];
  const kracht = { koffie: 0, magneet: 0, dubbel: 0 }, vol = {};
  const maal = () => 1 + Math.min(7, Math.floor(combo / 4)), pose = (n) => { houding = n; };
  const tekst = (s, t) => { const e = $(s); if (e.textContent !== t) e.textContent = t; };
  function roep(t, ms = 1400) { const e = $('.spel-roep'); e.textContent = t; e.classList.remove('aan'); void e.offsetWidth; e.style.animationDuration = ms + 'ms'; e.classList.add('aan'); clearTimeout(roepKlok); roepKlok = setTimeout(() => e.classList.remove('aan'), ms); }
  function plus(t) { const e = $('.spel-plus'); e.textContent = t; e.classList.remove('aan'); void e.offsetWidth; e.classList.add('aan'); clearTimeout(plusKlok); plusKlok = setTimeout(() => e.classList.remove('aan'), 700); }
  const saldo = () => tekst('.spel-sleutels i', String(fase === 'loop' || fase === 'pauze' ? pakte : spaar.sleutels));
  const schok = (k) => { if (!stilM) trauma = Math.min(1, trauma + k); };
  function erbij(p, n = 1, t = '') { const oud = maal(), punt = p * maal() * (kracht.dubbel > 0 ? 2 : 1) * rangMaal(); score += punt; combo += n; comboKlok = 5; if (t) plus(`${t} +${Math.round(punt)}`); if (maal() > oud) { geluid.rakelings(maal() + 4); opdracht('combo', maal(), true); } }
  // een opdracht vordert: n erbij, of (tot) de stand is nu n
  function opdracht(id, n = 1, tot = false) {
    if (race || fase !== 'loop') return; for (const o of opd.lijst) { if (o.id !== id || o.klaar) continue; o.nu = Math.min(o.doel, tot ? Math.max(o.nu, n) : o.nu + n); if (o.nu < o.doel) return;
      o.klaar = true; const oud = rang(); opd.gehaald++; extra += loon(o); let t = `${opdrachtTekst(o)} <br>+${loon(o)} ${SLEUTELTJE}`; if (rang() > oud) { extra += 50; t = `Rang ${rang()}!${rang() <= MEERSTE_RANG ? ` ${rang() * 5}% meer punten` : ''} <br>+${loon(o) + 50} ${SLEUTELTJE}`; } wachtrij.push(t); }
  }
  // meldingen komen één voor één
  function melding(dt) { if ((meldKlok -= dt) > 0) return; const e = $('.spel-gehaald'); if (wachtrij.length) { e.innerHTML = '✓ ' + wachtrij.shift(); e.classList.add('aan'); geluid.koop(); meldKlok = 2.4; } else if (meldKlok < -.01 && e.classList.contains('aan')) e.classList.remove('aan'); }

  /* vensters en winkel */
  let menu = ['', '', ''];
  const toonPak = () => mech.upgrades(Object.fromEntries(Object.keys(UPGRADES).map((k) => [k, niveau(k)])), helm);
  function paneel(...m) { if (m.length) menu = m; getoond = true; $('.spel-vak').hidden = false; tekst('.spel-vak h2', winkel ? 'Winkel' : menu[0]); tekst('.spel-vak p', winkel ? `Je hebt ${spaar.sleutels} sleutels.` : menu[1]); tekst('[data-speel]', menu[2]); $('[data-speel]').hidden = !menu[2] && !winkel; $('[data-winkel]').textContent = winkel ? 'Terug' : 'Winkel'; $('[data-winkel]').hidden = fase === 'pauze' || !!race; $('.spel-winkel').hidden = !winkel; if (winkel) toonWinkel(); $('[data-kans]').hidden = winkel || !(fase === 'einde' && kanNog()); toonOpdrachten(); saldo(); }
  const kanNog = () => !race && !gered && af > 150 && spaar.sleutels >= KANS;
  function toonOpdrachten() {
    const vak = $('.spel-opdr'); vak.hidden = !!race || winkel || !spaar.geleerd; if (vak.hidden) return; const n = rang();
    vak.innerHTML = `<h3><span>${fase === 'einde' && klaarNu ? `✓ ${klaarNu} ${klaarNu > 1 ? 'opdrachten' : 'opdracht'} klaar` : 'Opdrachten'}</span><em>Rang ${n}${n ? `, +${Math.min(n, MEERSTE_RANG) * 5}% punten` : ''}</em></h3>` + opd.lijst.map((o) => `<div class="${o.klaar ? 'af' : ''}"><span>${opdrachtTekst(o)}</span><span>${o.klaar ? `✓ +${loon(o)}` : o.vers && !o.nu && fase === 'einde' ? 'Nieuw' : `${Math.floor(o.nu)}/${o.doel}`}</span><u style="transform:scaleX(${klem(o.nu / o.doel)})"></u></div>`).join('');
  }
  function toonWinkel() {
    const knop = (soort, id, t, uit) => `<button type="button" data-${soort}="${id}" ${uit ? 'disabled' : ''}>${t}</button>`, prijs = (p) => `${SLEUTELTJE}${p}`;
    const vak = $('.spel-winkel'), hoog = vak.scrollTop;
    vak.innerHTML = '<h3>Upgrades</h3>' + Object.entries(UPGRADES).map(([id, u]) => { const n = niveau(id), p = PRIJS[n]; return `<div class="spel-rij"><div><b>${u.naam}</b><span>${u.wat(n)}</span><i class="spel-stip" aria-label="Niveau ${n} van ${PRIJS.length}">${PRIJS.map((_, i) => `<u class="${i < n ? 'vol' : ''}"></u>`).join('')}</i></div>${p === undefined ? '<em>Vol</em>' : knop('koop', id, prijs(p), spaar.sleutels < p)}</div>`; }).join('')
      + '<h3>Kleur</h3>' + Object.entries(LAK).map(([id, [naam, p, a, c]]) => { const heeft = spaar.lakken.includes(id), hex = (q) => '#' + q.toString(16).padStart(6, '0'); return `<div class="spel-rij"><u class="spel-lak" style="background:linear-gradient(135deg,${hex(a)} 60%,${hex(c)} 60%)"></u><div><b>${naam}</b></div>${spaar.lak === id ? '<em>Aan</em>' : knop('lak', id, heeft ? 'Kiezen' : prijs(p), !heeft && spaar.sleutels < p)}</div>`; }).join('');
    vak.scrollTop = hoog;
  }
  function koop(p) { if (spaar.sleutels < p) return false; spaar.sleutels -= p; if (p) geluid.koop(); return true; }
  $('.spel-winkel').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; geluid.wek(); const u = b.dataset.koop, l = b.dataset.lak;
    if (u && koop(PRIJS[niveau(u)])) spaar.niveau = { ...spaar.niveau, [u]: niveau(u) + 1 };
    if (l && (spaar.lakken.includes(l) || koop(LAK[l][1]))) { if (!spaar.lakken.includes(l)) spaar.lakken = [...spaar.lakken, l]; spaar.lak = l; mech.kleur(l); }
    bewaar(spaar); toonPak(); paneel();
  };

  function begin() {
    if (race) return raceKlaar();
    leeg();
    roep(les === 0 ? 'Veeg opzij' : ZONES[0][2], les === 0 ? 2600 : 1400);
  }
  function leeg() {
    dingen.forEach(wereld.terug); dingen = []; af = score = x = vx = baan = y = vy = duik = salto = pakte = helm = veilig = strompel = reeks = veiligeBaan = combo = trauma = flits = langzaam = zone = 0; wisselTijd = -9; grond = true; val = null; drone = null; droneBij = 900; bezetTot = [0, 0, 0]; vorigeVrij = false; wil = ''; tel = 0; for (const k in kracht) kracht[k] = 0; extra = geteld = zonder = schoonVan = zoneD = 0; gered = recordGezegd = false; patroon = ''; wachtrij = []; for (const o of opd.lijst) { o.vers = false; if (!OPDRACHT[o.id][2]) o.nu = 0; } recordBij = race || spaar.ver < 200 ? 0 : spaar.ver; volgende = 4; speciaalBij = 170 + Math.random() * 120; mijl = 1000; les = spaar.geleerd ? -1 : 0;
    wereld.ringen.forEach((q) => { q.visible = false; }); tol.quaternion.identity(); fase = 'loop'; winkel = false; $('.spel-vak').hidden = true; toonPak(); pose('spelren'); saldo(); intro = stilM ? 0 : 1; geluid.brul(1.2); schok(.4); wereld.knal(0, .4, .3, .9); rij = 0; if (race) { les = -1; droneBij = Infinity; }
  }
  function einde(d) {
    if (race) return raceVal(d);
    // Stip stuitert terug als een bal, eerst in slow motion
    const v = tempo(); fase = 'einde'; sinds = 0; getoond = false; langzaam = stilM ? 0 : .55; flits = .8; schok(1); drone = null; duik = salto = 0; for (const k in kracht) kracht[k] = 0; geluid.dreun(); geluid.bots(); wereld.knal(x, y + .9, -.5, .8); $('.spel-roep').classList.remove('aan');
    if (d.def.wijze !== 'wijk' && d.def.wijze !== 'kogel') raakWeg(d, v * .7); val = { vx: (Math.random() < .5 ? -1 : 1) * (1.5 + Math.random() * 2) + (d.def.wijze === 'kogel' ? Math.sign(x - d.bx || 1) * 7 : 0), vy: 8.5, vz: 4.5, z: 0, wx: 11, wz: (Math.random() - .5) * 8, klaar: false }; pose('spelval');
    wereld.vonk(26, x, y + .9, -.4, { kleur: 0xffd27a, kracht: 4, spreid: 7, op: 6, maat: .08 }); wereld.vonk(14, x, y + .6, 0, { kleur: 0xffffff, spreid: 4, op: 2, zw: 2, maat: .16 });
    tekst('.spel-punten', String(Math.floor(score)));
    const p = Math.floor(score), oud = spaar.record, nieuw = p > oud; spaar.sleutels += pakte + extra - geteld; geteld = pakte + extra; if (nieuw) spaar.record = p; const verder = Math.floor(af) - spaar.ver; spaar.ver = Math.max(spaar.ver, Math.floor(af)); klaarNu = opd.lijst.filter((o) => o.klaar).length; if (klaarNu) vulOpdrachten(); else bewaarOpdrachten(); bewaar(spaar);
    val.toon = () => { getoond = true; if (nieuw) geluid.record(); pose(nieuw ? 'spelrecord' : 'spelbots'); paneel(nieuw ? 'Nieuw record: ' + p : p + ' punten', (nieuw ? '' : ZIN[d.soort] + ' ') + `${Math.floor(af)} meter en ${geteld} ${geteld === 1 ? 'sleutel' : 'sleutels'}.` + (nieuw ? '' : verder < 0 && verder > -200 ? ` Nog ${-verder} meter tot je verste ren!` : ` Record: ${oud}.`), 'Nog een keer'); };
  }
  // één keer per ren mag je voor sleutels door waar je was
  function nogEenKans() {
    if (fase !== 'einde' || !getoond || !kanNog()) return; spaar.sleutels -= KANS; bewaar(spaar); gered = true; fase = 'loop'; val = null; winkel = false; $('.spel-vak').hidden = true;
    for (let i = dingen.length - 1; i >= 0; i--) if (dingen[i].d < 34 && dingen[i].d + (dingen[i].def.l || 0) > -9) { wereld.terug(dingen[i]); dingen.splice(i, 1); }
    x = baan * BAAN; y = vx = vy = duik = salto = strompel = combo = 0; grond = true; wil = ''; veilig = 2.6; droneBij = Math.max(droneBij, af + 400); tol.rotation.set(0, 0, 0); pose('spelren'); saldo(); geluid.turbo(); geluid.brul(1.2); schok(.4); roep('Verder!', 1100); wereld.schokgolf(0, 1, 0, 1, KLEUR.schild);
  }
  function pauze() { if (fase !== 'loop' || race) return; fase = 'pauze'; paneel('Even pauze', 'Stip wacht op je.', 'Verder'); }
  function tik() {                                      // de grote knop, of spatie
    if (winkel) winkel = false;
    if (fase === 'pauze') { fase = 'loop'; $('.spel-vak').hidden = true; return; }
    if (fase === 'wacht' || (fase === 'einde' && getoond)) begin();
  }

  /* hoogte van de straat: containers, wagens en opritten tellen mee */
  const hoogte = (d) => d.def.helling ? d.def.dak * klem((.1 - d.d) / d.def.l) : d.def.dak;
  function bodem(b = null) { let h = 0; for (const d of dingen) { if (d.def.wijze !== 'wijk' || d.brok) continue; if (b === null ? Math.abs(d.x - x) > BAAN / 2 : d.baan !== b) continue; if (d.d > .25 || d.d + d.def.l < -.25) continue; const k = hoogte(d); if (k <= y + .55 && k > h) h = k; } return h; }
  const bezet = (b) => dingen.find((d) => d.baan === b && d.def.wijze === 'wijk' && !d.brok && d.d < .4 && d.d + d.def.l > -.4 && hoogte(d) > y + .55);

  /* bediening */
  function struikel(k) { strompel = 4; schoonVan = af; combo = 0; schok(.45); geluid.au(); roep('Oei!', 700); wereld.vonk(12, x + k * .8, y + .8, 0, { kleur: 0xffc060, kracht: 4, spreid: 4, op: 3 }); }
  function veeg(richting) {
    if (fase !== 'loop') return;
    if (richting === 'links' || richting === 'rechts') {
      const b = baan + (richting === 'links' ? -1 : 1); if (b < -1 || b > 1) return; const muur = bezet(b);
      if (muur && !(kracht.koffie > 0) && veilig <= 0) {   // tegen de zijkant: één keer struikelen mag, twee keer kort achter elkaar niet
        if (strompel > 0) return raak(muur); vx = (b - baan) * 16; return struikel(b - baan);
      }
      baan = b; wisselTijd = tijd; geluid.stap();
    } else if (richting === 'op') {
      if (grond || coyote > 0) { vy = SPRONG; grond = false; coyote = 0; duik = 0; saltos = 0; wil = ''; sqv += 5; geluid.sprong(); pose('spelsprong'); wereld.vonk(7, x, y + .1, .2, { kleur: 0xffffff, spreid: 2.4, op: 1, zw: 3, maat: .11 }); }
      else if (!saltos && (vy > -5 || y - bodem() > 1.4)) { saltos = 1; opdracht('salto'); salto = .42; vy = Math.max(vy, 0) * .5 + 6.6; geluid.salto(); erbij(25, 2, 'Salto!'); wereld.vonk(12, x, y + .8, .3, { kleur: 0x66d9ff, kracht: 3, spreid: 3, op: 1, zw: 1 }); }
      else { wil = 'op'; wilKlok = .16; }
    } else if (!grond) { vy = Math.min(vy, -24); wil = 'neer'; wilKlok = .5; } else { duik = DUIK; wil = ''; sqv -= 4; geluid.duik(); pose('spelduik'); }
  }

  /* straat vullen */
  function zetNeer(soort, b, d, hoog = 0, rijdt = 0) { const g = wereld.haal(soort), def = wereld.SOORT[soort], q = { soort, g, def, baan: b, x: b * BAAN, y: hoog, d, rijdt, t: lot() * 9, id: ++nummer }; dingen.push(q); return q; }
  const kies = (l) => l[Math.floor(lot() * l.length)], LAAG = ['dozen', 'kegels', 'hek'], HOOG = ['balk', 'buizen'];
  function sleutels(b, d, n, stap, hoog = .75) { for (let i = 0; i < n; i++) zetNeer('sleutel', b, d + i * stap, hoog); }
  function boog(b, d, v, top = 2.6) { const s = v * .085; for (let i = -2; i <= 2; i++) zetNeer('sleutel', b, d + i * s, top - .3 * i * i); }
  // een rij containers om overheen te rennen, met een oprit ervoor
  function trein(b, D, v) {
    let d = D; zetNeer('oprit', b, d); d += 3.55; const n = 2 + Math.floor(lot() * 3); sleutels(b, d + 1, 4, 1.5, DAK + .75);
    for (let i = 0; i < n; i++) { const s = kies(['container', 'container', 'vracht']); zetNeer(s, b, d); d += wereld.SOORT[s].l; if (i < n - 1) { const gat = v * (.16 + lot() * .16); boog(b, d + gat / 2, v, DAK + 2.5); d += gat; } }
    bezetTot[b + 1] = af + d + v * .35;
  }
  function nieuw(v) {                                   // één rij: er is altijd minstens één baan waar je door kunt
    if (race) { lot = reeksVan(race.zaad + 7919 * rij++); v = snelheid(af); }   // per rij een eigen reeks: een klein verschil werkt dan niet door
    const D = ZICHT; let lengte = 0;
    if (les >= 0) {
      const l = les++; for (const b of [-1, 0, 1]) { if (l === 0 && b) continue; if (l < 3) zetNeer(['stenen', 'dozen', 'balk'][l], b, D); }
      if (l >= 3) { les = -1; spaar.geleerd = true; bewaar({ geleerd: true }); } volgende = v * 1.9; return;
    }
    if (drone) { volgende = v * .5; return; }
    if (af > droneBij) { drone = { fase: 'komt', t: 0, n: 0, klok: 3.4, x: 0, doel: 0 }; volgende = v * 1.2; return; }
    const druk = klem(af / 1800), dicht = [-1, 0, 1].map((b) => bezetTot[b + 1] > af + D - 2 || dingen.some((d) => d.rijdt && d.baan === b && d.d > D - 9));   // hier staat of komt al iets groots
    const open = [-1, 0, 1].filter((b) => !dicht[b + 1]); if (!open.length) { volgende = v * .4; return; }
    if (!open.includes(veiligeBaan) || lot() < .62) { const buur = open.filter((b) => Math.abs(b - veiligeBaan) === 1); veiligeBaan = buur.length ? kies(buur) : open.includes(veiligeBaan) ? veiligeBaan : kies(open); }
    const vrij = veiligeBaan, soort = lot();
    // een nieuwe omgeving begint met een paar tellen lucht en een lint van sleutels over de hele straat
    const zd = zoneOp(af + D); if (zd !== zoneD) { zoneD = zd; if (af > 100 && open.length === 3) { const n = 12, stap = v * .13; for (let i = 0; i < n; i++) { const q = zetNeer('sleutel', 0, D + i * stap, .75); q.x = Math.sin(i / (n - 1) * TAU) * BAAN; } volgende = n * stap + v * .35; vorigeVrij = false; return; } }
    if (open.length === 3 && af > 380 && (lot() < .15 + .05 * druk || proefP) && patronen(D, v, druk)) return;
    if (open.length === 3 && af > 160 && soort < .13) { trein(kies(open.filter((b) => b !== vrij)), D, v); volgende = v * .5; return; }
    if (open.length === 3 && af > 420 && soort < .24 + .08 * druk) {          // sloopkogel: zijn plek is zo gekozen dat je veilige baan echt vrij is
      const k = zetNeer('kogel', 0, D), doel = kies([-1, 0, 1].filter((b) => b !== vrij)), W = 2.3; k.w = W; k.fase = Math.asin(doel * BAAN / 2.4) + (lot() < .5 && !doel ? Math.PI : 0) - W * (tijd + D / v); sleutels(vrij, D - 2, 4, 1.5); vorigeVrij = false; volgende = v * lerp(1.05, .85, druk); return;
    }
    let hier = '';
    if (open.length === 3 && soort > 1 - .14 - .1 * druk) {                  // hele breedte dicht: springen of duiken is de enige uitweg
      const hoog = lot() < .5, rolt = !hoog && af > 300 && lot() < .6; for (const b of open) zetNeer(rolt ? 'ton' : kies(hoog ? HOOG : LAAG), b, D * (rolt ? 1.35 : 1), 0, rolt ? .35 : 0); hier = hoog ? 'onder' : 'over';
    } else for (const b of open) {
      const k = lot();
      if (b === vrij) { if (k < .42 + .3 * druk) { const s = kies([...LAAG, ...HOOG]); zetNeer(s, b, D); hier = wereld.SOORT[s].wijze === 'spring' ? 'over' : 'onder'; } }
      else if (k < .5 + .22 * druk) { const s = kies(af > 120 ? ['stenen', 'container', 'container', 'vracht', 'vracht'] : ['stenen', 'container']), rijdt = s === 'vracht' && af > 260 && lot() < .65 ? .5 : 0; zetNeer(s, b, D * (1 + rijdt), 0, rijdt); if (!rijdt) lengte = Math.max(lengte, wereld.SOORT[s].l); }
      else if (k < .9) zetNeer(kies([...LAAG, ...HOOG]), b, D);
    }
    // sleutels wijzen de weg, soms ligt er iets speciaals
    if (af > speciaalBij && !hier) { speciaalBij = af + (260 + lot() * 200) / (1 + niveau('geluk') * .12); zetNeer(kies(['koffie', 'magneet', 'schild', 'dubbel']), vrij, D + lengte / 2, .95); }
    else if (hier === 'over') boog(vrij, D + .3, v); else if (lot() < .75) sleutels(vrij, D + (hier ? 1.8 : -1), 5, 1.6);
    volgende = lengte + v * Math.max(hier && vorigeVrij ? .82 : .66, lerp(1.02, .7, druk) + lot() * .22); vorigeVrij = !!hier;
  }

  /* vaste patronen: herkenbare stukken straat, per omgeving andere. Afstanden in seconden, dus op elke snelheid te halen */
  const PATROON = { straat: ['slalom', 'ritme'], bouw: ['daken', 'gang'], tunnel: ['gang', 'ritme'], stad: ['daken', 'slalom'], brug: ['ritme', 'slalom'] };
  function patronen(D, v, druk) {
    const l = PATROON[ZONES[zoneOp(af + D)][0]].filter((p) => p !== patroon), p = proefP || kies(l); patroon = p; const buur = (b) => kies([-1, 0, 1].filter((q) => Math.abs(q - b) === 1)); let d = D, b = veiligeBaan;
    if (p === 'slalom') {                               // steeds één gat, telkens een baan verder
      const n = 4 + Math.floor(druk * 2.5), s = v * lerp(.78, .62, druk); for (let i = 0; i < n; i++, d += s) { if (i) b = buur(b); for (const q of [-1, 0, 1]) if (q !== b) zetNeer('stenen', q, d); sleutels(b, d - 1, 3, 1.3); }
    } else if (p === 'gang') {                          // tussen twee rijen containers door, met sprongen en duiken
      const s = v * lerp(1.05, .86, druk), n = 3; for (const q of [-1, 1]) for (let k = 0; k * 7.3 < s * (n - .3) + 5; k++) zetNeer('container', q, D + k * 7.3); b = 0; d += s * .55; let hoog = lot() < .5; for (let i = 0; i < n; i++, d += s, hoog = !hoog) { zetNeer(kies(hoog ? HOOG : LAAG), 0, d); if (hoog) sleutels(0, d + 1.8, 3, 1.4); else boog(0, d + .3, v); } d -= s * .5;
    } else if (p === 'daken') {                         // over de daken, en van de ene rij op de andere springen
      const a = kies([-1, 1]); zetNeer('oprit', a, d); d += 3.55; const o = Math.ceil(v * .5 / 7), n = o + Math.ceil(v * .55 / 7), m = o + Math.ceil(v * .6 / 7);   // o = zo lang liggen ze naast elkaar
      for (let i = 0; i < n; i++) zetNeer('container', a, d + i * 7); sleutels(a, d + 1, Math.min(8, n * 4), 1.6, DAK + .75);
      const e = d + (n - o) * 7; for (let i = 0; i < m; i++) zetNeer('container', 0, e + i * 7); sleutels(0, e + o * 7, Math.min(9, (m - o) * 4), 1.6, DAK + .75); if (lot() < .5) zetNeer(kies(LAAG), -a, e + 3); b = -a; d = e + m * 7;
    } else {                                            // ritme: over, onder, over, de hele breedte
      const s = v * lerp(.98, .84, druk); let hoog = lot() < .5; for (let i = 0; i < 3 + Math.floor(druk * 1.9); i++, d += s, hoog = !hoog) { for (const q of [-1, 0, 1]) zetNeer(kies(hoog ? HOOG : LAAG), q, d); if (hoog) sleutels(b, d + 1.8, 3, 1.4); else boog(b, d + .3, v); } d -= s * .15;
    }
    veiligeBaan = b; vorigeVrij = p === 'ritme' || p === 'gang'; volgende = d - D + v * (p === 'daken' ? .75 : .3); return true;
  }

  /* de reuzendraak: vliegt voor je uit en gooit vuurballen. Een blauwe ring laat zien waar */
  function droneStap(dt, v) {
    const q = drone; q.t += dt; q.klok -= dt; q.x += (q.doel * BAAN - q.x) * (1 - Math.exp(-dt * 7));
    if (q.fase === 'komt') { if (!q.riep && q.t > .8) { q.riep = true; roep('De reuzendraak!', 1800); geluid.brul(.6); schok(.5); } if (q.klok <= 0) { q.fase = 'gooit'; q.klok = 0; } }
    else if (q.fase === 'gooit' && q.klok <= 0) {
      const D = v * 1.15, over = 12 + Math.min(10, Math.floor(af / 500)); if (q.n++ >= over) { q.fase = 'weg'; q.klok = 1.6; droneBij = af + 1100 + Math.random() * 500; return; }
      const buur = [-1, 0, 1].filter((b) => Math.abs(b - veiligeBaan) === 1), alles = q.n > 3 && q.n % 4 === 0; if (Math.random() < .75) veiligeBaan = kies(buur);
      for (const b of [-1, 0, 1]) if (alles || b !== veiligeBaan) { const p = zetNeer('vuurbal', b, D, 6.4 + Math.random() * .6); p.valt = 4; p.van = q.x; q.doel = b; } q.stoot = tijd; geluid.vuur();
      if (!alles) sleutels(veiligeBaan, D - 1, 2, 1.6); q.klok = lerp(.98, .76, klem(af / 3000)) + (alles ? .12 : 0);
    } else if (q.fase === 'weg' && q.klok <= 0) { drone = null; pakte += 15; opdracht('sleutels', 15); opdracht('draak'); saldo(); erbij(250, 4, 'Reuzendraak verjaagd!'); geluid.turbo(); geluid.brul(.8); volgende = v * .5; }
  }

  function raakWeg(d, v) { wereld.breek(d, v, Math.sign(d.x - x) || (Math.random() < .5 ? -1 : 1)); d.weg = .001; geluid.klap(.25); wereld.vonk(16, d.x, 1, -.6, { kleur: 0xffb050, kracht: 4, spreid: 6, op: 5, mee: -v * .5 }); }
  function raak(d) {
    if (kracht.koffie > 0) { raakWeg(d, tempo()); opdracht('vuur'); erbij(25, 1); schok(.3); return; }
    if (veilig > 0 || proef) return;
    if (helm > 0) { helm--; schoonVan = af; veilig = 1.3; combo = 0; raakWeg(d, tempo()); geluid.au(); schok(.6); langzaam = stilM ? 0 : .18; roep(helm ? 'Schild houdt nog!' : 'Schild gebroken!'); toonPak(); wereld.schokgolf(x, y + 1, 0, 1, KLEUR.schild); wereld.vonk(34, x, y + 1, 0, { kleur: KLEUR.schild, kracht: 4, spreid: 6, op: 4, maat: .07 }); return; }
    einde(d);
  }
  function pak(d) {
    if (d.soort === 'sleutel') { pakte++; zonder = af; opdracht('sleutels'); reeks = tijd - reeksTijd < .6 ? reeks + 1 : 0; reeksTijd = tijd; geluid.sleutel(reeks); erbij(10, .15); wereld.vonk(6, d.x, d.y, 0, { kleur: 0xffc040, kracht: 4, spreid: 2.4, op: 2.4, maat: .05, duur: .4 }); saldo(); return; }
    opdracht('speciaal'); geluid.turbo(); if (d.soort === 'koffie') { geluid.brul(1.3); schok(.35); } wereld.schokgolf(x, y + .9, 0, .8, KLEUR[d.soort]); roep(NAAM[d.soort]); flits = 0; wereld.vonk(30, d.x, d.y, 0, { kleur: KLEUR[d.soort], kracht: 5, spreid: 6, op: 5, maat: .08 }); sqv += 6;
    if (d.soort === 'schild') { helm = 1 + Math.floor(niveau('schild') / 2); toonPak(); } else kracht[d.soort] = vol[d.soort] = DUUR(niveau(d.soort));
  }

  function recordVoorbij() { recordBij = 0; roep('Verder dan ooit!', 1900); geluid.record(); flits = 0; for (const [i, k] of [0xffc93c, 0xff3b6b, 0x39d8ff, 0x7ee787].entries()) wereld.vonk(16, (i - 1.5) * 1.6, 4.5, -3, { kleur: k, kracht: 2.5, spreid: 4, op: 4, zw: 5, maat: .09, duur: 1.6, mee: -tempo() * .6 }); }
  let dakM = 0, mijlR = 0;
  function stapje(dt) {                                 // één klein rekenstapje, zodat snel lopen nooit door een doos heen gaat
    const v = tempo(); af += v * dt; if (recordBij && af >= recordBij) recordVoorbij(); score += v * dt * maal() * (kracht.dubbel > 0 ? 2 : 1) * rangMaal(); if (grond && y > 1.2) dakM += v * dt;
    // springen, vallen en landen op wat er onder hem staat
    const h = bodem(); if (coyote > 0) coyote -= dt;
    if (grond) { if (h < y - .12) { grond = false; vy = 0; coyote = .09; saltos = 0; if (!duik) pose('spelsprong'); } else y = h; }
    else {
      vy -= ZWAAR * dt; y += vy * dt;
      if (vy <= 0 && y <= h) { const klap = -vy; y = h; vy = 0; grond = true; salto = 0; sqv -= klap * .42; if (klap > 9) { wereld.vonk(9, x, y + .08, .1, { kleur: TROTTOIR[ZONES[zone][0]], spreid: 3.2, op: 1.2, zw: 3, maat: .12, mee: 3 }); schok(klap > 20 ? .28 : .07); if (klap > 20) wereld.schokgolf(x, y + .85, 0, .45, 0xffffff); } if (wil) { const w = wil; wil = ''; veeg(w); } if (grond && !duik) pose('spelren'); }
    }
    if (duik > 0 && (duik -= dt) <= 0) { duik = 0; if (grond) pose('spelren'); } if (salto > 0) salto -= dt;
    if (wilKlok > 0 && (wilKlok -= dt) <= 0) wil = '';
    // opzij: een stevige veer, dus hij schiet los, zwaait en staat meteen stil
    vx += ((baan * BAAN - x) * 620 - vx * 46) * dt; x += vx * dt;
    for (const k in kracht) if (kracht[k] > 0 && (kracht[k] -= dt) <= 0) { kracht[k] = 0; if (k === 'koffie') veilig = 1.2; }
    if (veilig > 0) veilig -= dt; if (strompel > 0) strompel -= dt; if (comboKlok > 0 && (comboKlok -= dt) <= 0) combo = 0;
    if ((volgende -= v * dt) <= 0) { const over = volgende; nieuw(v); if (race) volgende += over; } if (drone) droneStap(dt, v); if (fase !== 'loop') return;
    for (let i = dingen.length - 1; i >= 0; i--) {
      const d = dingen[i], w = d.def.wijze, p = w === 'pak', vor = d.d; d.d -= v * (1 + (d.brok ? 0 : d.rijdt)) * dt; if (d.weg) d.weg += dt;
      if (d.valt !== undefined && !d.weg) { d.valt -= 24 * dt; d.y += d.valt * dt; if (d.y <= 0) { d.y = 0; if (!d.plof) { d.plof = true; geluid.klap(.1); wereld.knal(d.x, .3, -d.d, .45, 1); schok(.12); } d.valt = d.valt < -4 ? d.valt * -.25 : 0; } }
      if (w === 'kogel') d.bx = 2.4 * Math.sin(d.w * tijd + d.fase);
      if (p && d.soort === 'sleutel' && kracht.magneet > 0 && d.d < 13 && d.d > -1) { const k = 1 - Math.exp(-dt * 15); d.x += (x - d.x) * k; d.y += (y + .8 - d.y) * k; }
      if (d.d + (d.def.l || 0) < -9 || d.weg > 1.6) { wereld.terug(d); dingen.splice(i, 1); continue; }
      if (d.weg) continue;
      if (p) { if (Math.abs(d.d) < .65 && Math.abs(d.x - x) < .95 && d.y > y - .4 && d.y < y + (duik ? 1.2 : 2.15)) { wereld.terug(d); dingen.splice(i, 1); pak(d); } continue; }
      // rakelings: net op tijd opzij, of er vlak langs of overheen
      if (vor > 0 && d.d <= 0 && !d.rand) { d.rand = true; const zij = Math.abs(d.x - x); if ((w === 'wijk' && d.baan !== baan && tijd - wisselTijd < .24 && zij < BAAN * 1.3) || (w === 'spring' && zij < 1 && y > .1 && y < d.def.tot + .32) || (w === 'kogel' && y < 2 && Math.abs(d.bx - x) < 2.1)) { geluid.rakelings(combo); opdracht('rakelings'); erbij(15, 1, 'Rakelings!'); } if (w === 'duik' && zij < 1 && duik > 0 && y < .3) opdracht('duik'); }
      if (d.d > .3 || d.d + d.def.l < -.3) continue;
      if (w === 'kogel') { if (y < 2 && Math.abs(d.bx - x) < 1.2) raak(d); if (fase !== 'loop') return; continue; }
      if (Math.abs(d.x - x) > BAAN / 2) continue;
      if (w === 'wijk' && y >= hoogte(d) - .55) continue; if (w === 'spring' && y > d.def.tot - .16) continue; if (w === 'duik' && ((duik > 0 && y < .3) || y > 2.6)) continue;
      if (w === 'wijk' && d.d < -.6 && baan === d.baan && strompel <= 0 && !(kracht.koffie > 0) && veilig <= 0) { const k = d.baan || Math.sign(x - d.x) * -1 || 1; baan = d.baan - k; x = d.x - k * (BAAN / 2 + .02); vx = -k * 9; struikel(k); continue; }   // er van opzij in: terugkaatsen
      raak(d); if (fase !== 'loop') return;
    }
    if (les > 0 && les < 4) { const n = dingen.find((d) => d.def.wijze !== 'pak' && d.d > 0 && !d.gezegd && d.d < v * 1.5); if (n) { dingen.forEach((d) => { if (Math.abs(d.d - n.d) < 1) d.gezegd = true; }); roep(n.def.wijze === 'spring' ? 'Veeg omhoog' : n.def.wijze === 'duik' ? 'Veeg omlaag' : 'Veeg opzij', 1300); } }
    if ((mijlR -= dt) <= 0 && !race) { mijlR = .25; opdracht('ver', af, true); opdracht('zonder', af - zonder, true); opdracht('schoon', af - schoonVan, true); if (dakM > 0) { opdracht('dak', dakM); dakM = 0; } if (recordBij && recordBij - af < 100 && !recordGezegd) { recordGezegd = true; if (!drone) roep('Bijna je record!', 1700); } }
    const z = zoneOp(af); if (z !== zone) { zone = z; if (les < 0 && !drone) roep(ZONES[z][2]); }
    if (af >= mijl) { erbij(100, 0, mijl + ' meter!'); mijl += 1000; }
  }
  const tempo = () => fase !== 'loop' ? 0 : race ? (ra.start ? 0 : ra.om > 0 ? 0 : lerp(15, 24, klem(ra.t / RACE)) * ra.op * (kracht.koffie > 0 ? 1.4 : 1)) : snelheid(af) * (kracht.koffie > 0 ? 1.4 : 1);

  const balkjes = {};
  function toonKracht() {
    for (const [k, naam] of [['koffie', 'Drakenvuur'], ['magneet', 'Magneet'], ['dubbel', 'Dubbel'], ['schild', 'Schild']]) {
      const w = k === 'schild' ? helm : kracht[k]; let b = balkjes[k];
      if (!b) { b = balkjes[k] = document.createElement('div'); b.innerHTML = '<span></span><i><u></u></i>'; b.hidden = true; $('.spel-kracht').append(b); }
      if (b.hidden === w > 0) b.hidden = !(w > 0); if (w > 0) { const t = k === 'schild' && helm > 1 ? naam + ' ×' + helm : naam; if (b.firstChild.textContent !== t) b.firstChild.textContent = t; b.lastChild.firstChild.style.transform = `scaleX(${k === 'schild' ? 1 : w / vol[k]})`; }
    }
    const c = $('.spel-combo'), aan = fase === 'loop' && maal() > 1; if (c.hidden === aan) c.hidden = !aan; if (aan) { tekst('.spel-combo', '×' + maal()); c.style.opacity = comboKlok < 1.5 ? .55 : 1; }
  }

  /* ---------- race: met twee tot vier telefoons. wie[0] vroeg de race aan en geeft de start; valt die weg, dan neemt de volgende het over ---------- */
  const ra = { t: 0, start: false, om: 0, op: 1, ik: false, begonnen: 0, uit: false, klok: 0, telt: -1 }, uitKamer = [], ik = race && race.kamer.id;
  const zeker = (n, m = 1e5) => Number.isFinite(n) ? klem(n, -m, m) : 0, naamVan = (a) => String((a && a.naam) || 'De ander').slice(0, 16), samenIn = (l) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} en ${l.at(-1)}`;
  const tegen = race ? race.wie.filter((id) => id !== ik).map((id) => { const a = race.kamer.wie(id); return { id, a, naam: naamVan(a), D: null, klaar: false, eind: null, weg: !a, g: new THREE.Group(), fig: null, krul: null, bord: null }; }) : [], er = () => tegen.filter((q) => !q.weg), leider = () => race.wie.find((id) => id === ik || tegen.some((q) => q.id === id && !q.weg));
  const wachtOp = (l) => `Wachten op ${samenIn(l.map((q) => q.naam))}.`;
  function raceKlaar() { if (!er().length) return sluit(); ra.ik = true; ra.uit = false; if (fase === 'einde' || fase === 'wacht') wachten(); race.kamer.stuur('klaar', {}, race.wie); raceKijk(); }
  function wachten() { const l = er().filter((q) => !q.klaar); paneel('Even wachten', l.length ? wachtOp(l) : 'De race begint zo.', ''); }
  function raceKijk() { if (!ra.ik || fase === 'loop') return; if (!er().length) return paneel('Je bent alleen over', 'De race is gestopt.', 'Naar het plein'); if (er().some((q) => !q.klaar) || leider() !== ik) return wachten(); const zaad = ra.beurt ? 1 + Math.floor(Math.random() * 1e9) : race.zaad; race.kamer.stuur('af', { zaad }, race.wie); raceStart(zaad); }
  function raceStart(zaad, al = 0) { race.zaad = zaad; tegen.forEach((q) => { q.klaar = false; q.eind = null; q.D = null; }); Object.assign(ra, { beurt: (ra.beurt || 0) + 1, t: 0, start: true, om: 0, op: 1, ik: false, uit: false, telt: 4, begonnen: performance.now() + 3400 - al }); leeg(); $('.spel-race').hidden = false; el.classList.add('racen'); }
  function raceVal(d) { ra.om = .95; ra.op = .45; veilig = 2.7; combo = 0; duik = salto = 0; kracht.koffie = 0; schok(.8); flits = .5; langzaam = stilM ? 0 : .22; geluid.dreun(); geluid.bots(); raakWeg(d, tempo() * .6 + 6); wereld.knal(x, y + .9, -.5, .7); roep('Au!', 800); if (!grond) vy = Math.min(vy, 0); }
  function raceUit() {
    if (ra.uit) return; ra.uit = true; $('.spel-race').hidden = true; fase = 'einde'; getoond = false; sinds = 0; drone = null; val = null; duik = salto = 0; for (const k in kracht) kracht[k] = 0; y = 0; race.kamer.stuur('uit', { a: af }, race.wie); raceUitslag();
  }
  function raceUitslag() {
    if (!ra.uit || getoond) return; if (er().some((q) => q.eind === null)) { paneel('Tijd!', 'De uitslag komt eraan.', ''); getoond = false; return; }
    const m = Math.floor(af), l = tegen.filter((q) => q.eind !== null).map((q) => ({ naam: q.naam, m: Math.floor(q.eind) })), plaats = 1 + l.filter((q) => q.m > m).length, win = plaats === 1, gelijk = win && l.some((q) => q.m === m), bonus = win ? (gelijk ? 25 : 40) : tegen.length > 1 && plaats === 2 ? 25 : 15, weg = tegen.filter((q) => q.eind === null).map((q) => q.naam); spaar.sleutels += pakte + bonus; bewaar({ sleutels: spaar.sleutels }); getoond = true; pose(win ? 'spelrecord' : 'spelbots'); if (win) geluid.record(); geluid.koop();
    const stand = tegen.length < 2 ? `Jij kwam ${m} meter ver${l.length ? `, ${l[0].naam} ${l[0].m} meter` : ''}.` : [{ naam: 'Jij', m }, ...l].sort((a, b) => b.m - a.m).map((q, n) => `${n + 1}. ${q.naam} ${q.m} m`).join(', ') + '.';
    paneel(gelijk ? 'Gelijk!' : win ? 'Gewonnen!' : tegen.length < 2 ? `${l[0].naam} wint` : `Je bent ${plaats}e`, `${stand}${weg.length ? ` ${samenIn(weg)} ${weg.length > 1 ? 'zijn' : 'is'} weg.` : ''} Je krijgt ${pakte + bonus} sleutels.`, er().length ? 'Nog een race' : 'Naar het plein');
  }
  const bordT = new THREE.Vector3();
  function anderen(dt) {                                   // de anderen rennen als geest mee: je botst niet tegen ze
    if (fase === 'loop') {
      if (ra.start) { const s = Math.ceil((ra.begonnen - performance.now()) / 1000 - .4); if (s !== ra.telt) { ra.telt = s; if (s > 0) { roep(String(s), 900); geluid.stap(); } } if (performance.now() >= ra.begonnen) { ra.start = false; roep('Rennen!', 900); geluid.turbo(); } }
      else { ra.t = (performance.now() - ra.begonnen) / 1000; if (ra.om > 0) { ra.om -= dt; if (ra.om <= 0) pose('spelren'); } else ra.op = Math.min(1, ra.op + dt * .45); if (ra.t >= RACE) raceUit(); }
      const w = Math.max(0, Math.ceil(RACE - ra.t)), l = er().filter((q) => q.D).map((q) => q.D.a), voor = l.filter((a) => a > af).length, dv = l.length ? Math.round(af - (voor ? Math.max(...l) : Math.max(...l.filter((a) => a <= af)))) : 0; tekst('.spel-race b', `${Math.floor(w / 60)}:${String(w % 60).padStart(2, '0')}`); tekst('.spel-race span', !l.length ? '' : (l.length > 1 ? `${voor + 1}e, ` : '') + (dv === 0 ? 'gelijk op' : dv > 0 ? `${dv} m voor` : `${-dv} m achter`)); $('.spel-race').classList.toggle('achter', dv < 0);
    }
    if ((ra.klok -= dt) <= 0) { ra.klok = .1; if (fase === 'loop') race.kamer.stuur('ren', { a: Math.round(af * 100) / 100, x: Math.round(x * 100) / 100, y: Math.round((y + hoogte2) * 100) / 100, v: Math.round(tempo() * 10) / 10, h: ra.start ? 'wacht' : ra.om > 0 ? 'val' : kracht.koffie > 0 ? 'vlieg' : duik > 0 ? 'duik' : grond ? 'ren' : salto > 0 ? 'salto' : 'sprong' }, race.wie); else { ra.klok = .6; if (ra.uit) race.kamer.stuur('uit', { a: af }, race.wie); if (ra.ik) race.kamer.stuur('klaar', {}, race.wie); } }
    const bezet = [x]; tegen.forEach((q) => {
      const D = q.D; q.g.visible = false; if (q.bord) q.bord.hidden = true; if (!D || !q.fig || q.weg) return; if (fase === 'loop') D.a += D.v * dt; const diep = af - D.a, i = 1 - Math.exp(-dt * 12); D.zx += (D.x - D.zx) * i; D.zy += (D.y - D.zy) * i; D.zd += (diep - D.zd) * (Math.abs(diep - D.zd) > 12 ? 1 : 1 - Math.exp(-dt * 8)); if (!(D.zd > -ZICHT && D.zd < 1.6) || (fase !== 'loop' && getoond)) return;
      // naast elkaar in dezelfde baan: een stukje opzij, zodat je ze allemaal ziet
      let px = D.zx; if (Math.abs(D.zd) < 1.2) { for (const s of [0, .6, -.6, 1.1, -1.1]) if (bezet.every((b) => Math.abs(b - D.zx - s) > .5)) { px = D.zx + s; break; } bezet.push(px); } q.zij = (q.zij || 0) + (px - D.zx - (q.zij || 0)) * (1 - Math.exp(-dt * 9));
      q.g.visible = true; q.g.position.set(D.zx + q.zij, D.zy, D.zd); q.g.rotation.y = fase === 'loop' ? Math.PI : 0; q.fig.stap(dt, fase === 'loop' ? D.h : 'wacht', D.v, D.h === 'vlieg'); if (q.krul) q.krul.userData.stap(dt);
      if (tegen.length > 1 && D.zd < 1 && D.zd > -45) { bordT.set(q.g.position.x, D.zy + 2.35, D.zd).project(cam); if (Math.abs(bordT.x) < 1 && bordT.z < 1) { q.bord.hidden = false; q.bord.style.transform = `translate(${((bordT.x + 1) / 2 * el.clientWidth).toFixed(1)}px,${((1 - bordT.y) / 2 * el.clientHeight).toFixed(1)}px) translate(-50%,-100%)`; } }
    });
  }
  if (race) {
    const HOUD = ['wacht', 'ren', 'val', 'vlieg', 'duik', 'salto', 'sprong'], bij = (soort, doe) => uitKamer.push(race.kamer.op(soort, (b, a) => { const q = tegen.find((z) => z.id === a.id); if (!q) return; if (soort !== 'weg' && soort !== 'stopt') q.weg = false; doe(b, q); }));
    const figuren = import(new URL('./personages.js' + V, import.meta.url));
    tegen.forEach(async (q) => {
      q.bord = document.createElement('div'); q.bord.className = 'spel-naam'; q.bord.hidden = true; q.bord.textContent = q.naam; $('.spel-race').before(q.bord); scene.add(q.g); q.g.visible = false; const a = q.a || {}, { PERSONAGES } = await figuren, f = lichteSchaduw(THREE, await PERSONAGES[a.wie !== 'bolletje' && Object.hasOwn(PERSONAGES, a.wie) ? a.wie : 'draak'].laad(THREE)); if (dicht) return f.opruimen(); f.pak.scale.set(1.14, 1.06, 1.14);
      const lk = f.lak && (f.lak[a.lak] ? a.lak : 'stip'); if (f.lak) f.kleur(lk); if (f.pas) f.pas({ ...(a.stijl && typeof a.stijl === 'object' ? a.stijl : {}), ...(lk ? { huid: lk } : {}) }, true); if (f.krul) { const c = f.krul; q.krul = maakKrul(); q.krul.position.set(0, c.y, c.z); q.krul.scale.setScalar(c.s); q.krul.userData.rx = c.rx || 0; f.pak.getObjectByName('hoofd').add(q.krul); } q.g.add(f.pak); q.fig = f; if (fase !== 'loop') wereld.warm();
    });
    bij('klaar', (b, q) => { if (fase === 'loop') { if (leider() === ik) race.kamer.stuur('af', { zaad: race.zaad, al: performance.now() - ra.begonnen + 3400 }, q.id); return; } q.klaar = true; raceKijk(); });
    bij('af', (b) => { if (Number.isFinite(b.zaad) && fase !== 'loop' && ra.ik) raceStart(b.zaad, klem(zeker(b.al), 0, RACE * 1000)); });
    bij('ren', (b, q) => { const n = { a: zeker(b.a), x: zeker(b.x, 4), y: zeker(b.y, 12), v: zeker(b.v, 50), h: HOUD.includes(b.h) ? b.h : 'ren' }; q.D = q.D ? Object.assign(q.D, n) : { ...n, zx: n.x, zy: n.y, zd: af - n.a }; });
    bij('uit', (b, q) => { if (fase === 'wacht' || ra.start || (fase === 'loop' && ra.t < RACE - 6)) return; q.eind = zeker(b.a); if (ra.uit) raceUitslag(); });
    for (const w of ['weg', 'stopt']) bij(w, (b, q) => { if (q.weg) return; q.weg = true; if (fase === 'loop') roep(`${q.naam} is weg`, 1500); else if (ra.uit && !getoond) raceUitslag(); else if (ra.ik) raceKijk(); else if (!er().length && ra.uit) $('[data-speel]').textContent = 'Naar het plein'; });
  }

  let spoor = 0, puntKlok = 0, vlamKlok = 0, hoogte2 = 0, spuw = 0, intro = 0;
  function stap(echt) {
    echt = Math.min(echt, .05); if (fase === 'pauze') return;
    let dt = echt; if (langzaam > 0) { langzaam -= echt; dt = echt * .28; } tijd += dt;
    if (fase === 'loop') {
      const n = Math.max(1, Math.ceil(dt / .008)); for (let i = 0; i < n && fase === 'loop'; i++) stapje(dt / n);
      telKlok -= dt; if (telKlok <= 0) { geluid.maat(tel++); telKlok = Math.max(0, telKlok + 15 / (132 + 30 * klem(af / 3000)) / (kracht.koffie > 0 ? 1.2 : 1)); }
      if ((puntKlok -= echt) <= 0) { puntKlok = .08; tekst('.spel-punten', race ? Math.floor(af) + ' m' : String(Math.floor(score))); }   // niet elk beeld: tekst met schaduw is duur
    } else if (val && !val.klaar) {                     // stuiteren als een bal
      sinds += echt; val.vy -= 27 * dt; x += val.vx * dt; y += val.vy * dt; val.z = Math.min(2.4, val.z + val.vz * dt); if (Math.abs(x) > 2.7) { x = Math.sign(x) * 2.7; val.vx *= -.6; }
      if (y < 0) { y = 0; const k = -val.vy; if (k > 2.2) { val.vy = k * .56; val.vx *= .75; val.vz *= .6; val.wx *= .7; val.wz *= .6; sqv -= k * .5; geluid.klap(.02 * k); schok(k * .02); wereld.vonk(6, x, .1, val.z, { spreid: 2.6, op: 1.2, zw: 3, maat: .12 }); } else { val.vy = 0; val.klaar = true; } }
      if (val.klaar || sinds > 2) { val.klaar = true; y = 0; val.toon(); }
    } else sinds += dt;
    melding(echt); wereld.recordBoog(recordBij && fase !== 'wacht' ? recordBij - af : -99); trauma = Math.max(0, trauma - echt * 1.7); flits = Math.max(0, flits - echt * 3); toonKracht();
    const v = tempo(), turbo = kracht.koffie > 0, rent = fase === 'loop'; wereld.schuif(af, tijd, dt, v, turbo);

    let ring = 0; wereld.ringen.forEach((q) => { q.visible = false; });
    wereld.sleutelsTeken(dingen, tijd, fase === 'einde' ? 5 : -1.4); for (const d of dingen) { const g = d.g, m = d.d + (d.def.l || 0) / 2; d.t += dt; if (g.licht) continue; g.position.set(d.x, d.y, -m); g.visible = d.brok || d.d > (d.def.wijze === 'pak' ? -1.4 : fase === 'einde' && getoond ? 1.5 : d.def.wijze === 'duik' ? -2.2 : -99);   // niet vlak voor de camera langs
      if (d.brok) wereld.brokStap(d, dt); const u = g.userData; if (u.leef) u.leef(tijd - d.d * .06); if (u.rol) u.rol(d.t * 15); if (u.zwaai && !d.brok) u.zwaai(d.bx || 0);
      if (d.valt !== undefined && !d.plof && ring < 6) { const q = wereld.ringen[ring++]; q.visible = true; q.position.set(d.x, .05, -m); q.scale.setScalar(1 + d.y * .1); } }
    if (race) { anderen(dt); baas.visible = false; } else baas.visible = !!drone; if (drone) {
      const q = drone, f = q.fase === 'komt' ? 1 - klem(q.t / 1.6) : q.fase === 'weg' ? klem(1 - q.klok / 1.6) : 0, stoot = tijd - (q.stoot ?? -9) < .42, kl = Math.sin(tijd * 5.5); baas.position.set(q.x * .7 + Math.sin(tijd * 1.3) * .5, 3.4 + f * f * 17 + kl * .35, -v * 1.3 - 8 - f * 26); baas.rotation.set(.12 - f * .5, Math.sin(tijd * .9) * .12, (q.x - q.doel * BAAN) * .1);
      reus.stap(dt, stoot ? 'duw' : q.fase === 'komt' && q.t > .8 && q.t < 2.2 ? 'juich' : 'wacht', 0, stoot); bl.forEach((o, i) => { const k = i ? -1 : 1; o.rotation.set(-.1, k * (.25 - .75 * kl), k * .12 * kl); o.scale.setScalar(1.45); });
      if ((vlamKlok -= dt) <= 0) { vlamKlok = .05; kopReus.getWorldPosition(punt); wereld.vlam(stoot ? 5 : 1, punt.x, punt.y + .3, punt.z + 1.4, { vz: stoot ? 16 : 3, vy: stoot ? -5 : 1, spreid: stoot ? 1.6 : .6, maat: stoot ? 2.6 : 1, duur: .5, blauw: 1 }); }
    }
    for (const d of dingen) if (d.soort === 'vuurbal' && !d.brok && Math.random() < dt * 26) wereld.vlam(1, d.x, d.y + .6, -d.d - .4, { vy: 1.6, vz: v * .75, spreid: .4, maat: 1.25, duur: .4, blauw: 1 });

    // in het menu kijkt hij je aan, tijdens het rennen van je af
    const om = 1 - Math.exp(-dt * 10); draai += ((rent || (val && !val.klaar) ? Math.PI : 0) - draai) * om;
    const dq = echt / 4; for (let i = 0; i < 4; i++) { sqv += (-240 * sq - 15 * sqv) * dq; sq = klem(sq + sqv * dq, -.42, .4); }
    hoogte2 += ((turbo && rent ? .85 + .12 * Math.sin(tijd * 4) : 0) - hoogte2) * (1 - Math.exp(-dt * 6)); houder.position.set(x, y + hoogte2, val ? val.z : 0); houder.scale.set(1 - sq * .5, 1 + sq, 1 - sq * .5); houder.visible = !(rent && veilig > 0 && Math.floor(tijd * 14) % 2);
    if (val && !val.klaar) { tol.rotation.x += val.wx * dt; tol.rotation.z += val.wz * dt; } else if (rent) tol.rotation.set(salto > 0 ? -TAU * (1 - salto / .42) : 0, 0, klem(-vx * .03, -.45, .45)); else { const k = Math.exp(-echt * 9); tol.rotation.set(Math.atan2(Math.sin(tol.rotation.x), Math.cos(tol.rotation.x)) * k, 0, Math.atan2(Math.sin(tol.rotation.z), Math.cos(tol.rotation.z)) * k); if (val) val.z *= k; if (Math.abs(x) < 3) x *= fase === 'einde' && getoond ? k : 1; }
    mech.pak.rotation.y = draai - (rent ? klem(vx * .05, -.7, .7) : 0);
    krul.userData.stap(dt);
    mech.stap(dt, rent ? (race && ra.start ? 'wacht' : race && ra.om > 0 ? 'val' : turbo ? 'vlieg' : duik > 0 ? 'duik' : grond ? (strompel > 3.4 ? 'struikel' : 'ren') : salto > 0 ? 'salto' : 'sprong') : fase === 'einde' ? (!getoond ? 'val' : houding === 'spelrecord' ? 'juich' : 'sip') : 'wacht', v, turbo);
    if (turbo && rent) {                                // vuurstraal recht vooruit, die ruimt zijn baan leeg
      houder.updateMatrixWorld(true); kop.getWorldPosition(punt); if ((vlamKlok -= dt) <= 0) { vlamKlok = .018; wereld.vlam(3, punt.x, punt.y - .05, punt.z - .5, { vx: vx * .4, vy: -.6, vz: -34, spreid: 1.1, maat: .75, duur: .42, groei: 3.4 }); } if ((spuw -= dt) <= 0) { spuw = .16; geluid.vuur(); }
      for (const d of dingen) if (d.def.wijze !== 'pak' && !d.weg && d.d > 1 && d.d < 13 && Math.abs((d.def.wijze === 'kogel' ? d.bx : d.x) - x) < 1.1) { d.bx = d.bx || d.x; wereld.knal(d.bx, 1, -d.d, .85); raakWeg(d, v); opdracht('vuur'); erbij(25, 1); schok(.22); }
    } else if (rent) spuw = 0;

    { const h = bodem(), f = klem(1 - (y - h) / 4, .3, 1); wereld.voet.position.set(x, h + .03, val ? val.z : 0); wereld.voet.scale.set(2.1 * f, 1, 1.7 * f); }
    if (!rent && fase !== 'einde' && (gloeiKlok -= dt) <= 0) { gloeiKlok = .07; const h = Math.random() * TAU; wereld.vonk(1, Math.cos(h) * 1.5, .1, Math.sin(h) * 1.2 - .4, { kleur: 0xff7a20, kracht: 5, spreid: .3, op: 1.5, zw: -.5, maat: .022, duur: 2.4 }); }
    // licht en spoor in de kleur van wat hij heeft
    const kl = turbo ? KLEUR.koffie : kracht.dubbel > 0 ? KLEUR.dubbel : kracht.magneet > 0 ? KLEUR.magneet : 0; wereld.bij.position.set(x, y + 1.6, .8); wereld.bij.intensity += ((kl ? 9 : 0) - wereld.bij.intensity) * (1 - Math.exp(-echt * 8)); if (kl) wereld.bij.color.set(kl);
    if (rent && (turbo || kl) && (spoor -= dt) <= 0) { spoor = turbo ? .012 : .04; wereld.vonk(turbo ? 2 : 1, x + (Math.random() - .5) * .7, y + .45 + Math.random() * .4, .8, { kleur: turbo ? (Math.random() < .5 ? 0xff5a10 : 0xffb020) : kl, kracht: 2.2, spreid: .8, op: 1, zw: -2, maat: .055, duur: .4, mee: v * .55 }); }
  }

  let gloeiKlok = 0;
  let zoom = 1, cy = 0, cx = 0, rol = 0, fov = 60;
  function teken(dt = 0) {                              // camera: dichtbij in het menu, laag en vlak achter hem tijdens het rennen
    const kansIn = fase === 'einde' && kanNog(), ver = fase === 'loop' || fase === 'pauze' || (val && !getoond), z = dt ? 1 - Math.exp(-dt * 5) : 1, k = dt ? 1 - Math.exp(-dt * 11) : 1; zoom += ((ver ? 0 : 1) - zoom) * z; cy += (y - cy) * (dt ? 1 - Math.exp(-dt * 6) : 1); cx += (x - cx) * k; rol += (klem(-vx * .0065, -.09, .09) - rol) * k;
    const v = tempo(), snel = klem((v - 14) / 26), doel = (breed ? 48 : 66) + snel * 13; fov += (lerp(doel, breed ? 40 : 58, zoom) - fov) * z; cam.fov = fov; cam.updateProjectionMatrix();
    const s = trauma * trauma, sx = Math.sin(tijd * 83) * s * .35, sy = Math.sin(tijd * 67 + 2) * s * .3, op = Math.max(cy, 0);
    cam.position.set(lerp(cx * .74, cx, zoom) + sx, lerp(3.9 + op * .55, 1.9, zoom) + sy, lerp(6.6 - snel * .7, breed ? 6.4 : 5.2, zoom)); intro = Math.max(0, intro - dt / 1.5); const zw = zoom * (winkel || stilM ? 0 : 1), it = intro * intro * (3 - 2 * intro), dr = Math.sin(tijd * .35);
    cam.position.x += zw * 1.15 * dr + it * 2.2; cam.position.y += zw * (-.5 + .15 * Math.sin(tijd * .5)) - it * 2.9; cam.position.z -= it * 2.2;
    cam.lookAt(lerp(cx * .8, cx, zoom), lerp(1.55 + op * .5, breed ? 1 : winkel ? -.55 : race || !spaar.geleerd ? .2 : kansIn ? -.45 : -.2, zoom) + it * .6, lerp(-6, 0, zoom)); cam.rotateZ(rol + Math.sin(tijd * 59) * s * .05);
    wereld.teken({ snel: stilM ? 0 : fase === 'loop' ? (kracht.koffie > 0 ? 1.5 : 0) + snel * .55 : 0, flits, grijs: fase === 'einde' && !getoond ? .75 : 0, zone: ZONES[zoneOp(af + 4)][0], dt });
  }

  /* beeldlus. Haalt de telefoon het niet, dan stap voor stap minder mooi, en dat onthouden we */
  let raf = 0, vorig = 0;
  function beeld(t) {
    raf = requestAnimationFrame(beeld); const dt = (t - vorig) / 1000; vorig = t; if (dt <= 0) return;
    meter.stap(dt); stap(dt); teken(Math.min(dt, .05));
  }
  const TOETS = { ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'op', ArrowDown: 'neer' };
  function toets(e) { if (e.key === 'Escape') return winkel ? (winkel = false, paneel()) : sluit(); if (fase !== 'loop') { if (e.key === ' ' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); geluid.wek(); tik(); } return; } const k = TOETS[e.key] || (e.key === ' ' && 'op'); if (k) { e.preventDefault(); if (!e.repeat) veeg(k); } }
  const zicht = () => { if (document.visibilityState !== 'visible') pauze(); };
  let dicht = false;
  function sluit() {
    if (dicht) return; dicht = true; cancelAnimationFrame(raf); clearTimeout(roepKlok); clearTimeout(plusKlok);
    if (race) race.kamer.stuur('stopt', {}, race.wie); uitKamer.forEach((f) => f()); if ((fase === 'loop' || fase === 'pauze') && !race) { spaar.sleutels += pakte + extra - geteld; spaar.record = Math.max(spaar.record, Math.floor(score)); spaar.ver = Math.max(spaar.ver, Math.floor(af)); bewaarOpdrachten(); bewaar(spaar); }   // stoppen kost je geen sleutels
    removeEventListener('resize', maat); removeEventListener('keydown', toets); document.removeEventListener('visibilitychange', zicht);
    geluid.dicht(); el.remove();
    const weg = new Set(); scene.traverse((o) => { if (o.geometry) weg.add(o.geometry); if (o.material) weg.add(o.material); if (o.isInstancedMesh) weg.add(o); }); if (scene.environment) weg.add(scene.environment); weg.forEach((o) => o.dispose()); wereld.opruimen(); mech.opruimen(); reus.opruimen(); tegen.forEach((q) => { if (q.krul) q.krul.userData.weg(); if (q.fig) q.fig.opruimen(); });
    r.dispose(); r.forceContextLoss();                  // iOS geeft maar een paar 3D-schermen tegelijk
    if (klaar) klaar();
  }
  const gl = $('[data-geluid]'); gl.innerHTML = LUID(geluid.stil);
  gl.onclick = () => { gl.innerHTML = LUID(geluid.wissel()); geluid.wek(); gl.blur(); };
  $('[data-dicht]').onclick = sluit; $('[data-speel]').onclick = (e) => { geluid.wek(); e.currentTarget.blur(); tik(); }; $('[data-kans]').innerHTML = `Nog één kans ${SLEUTELTJE}${KANS}`; $('[data-kans]').onclick = (e) => { geluid.wek(); e.currentTarget.blur(); nogEenKans(); }; $('[data-winkel]').onclick = () => { geluid.wek(); winkel = !winkel; paneel(); };
  // vegen: reageert al tijdens de beweging, en je kunt in één beweging doorvegen
  let van = null;
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('button,.spel-vak')) return; e.preventDefault(); van = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointermove', (e) => { if (!van || e.pointerId !== van.id) return; const dx = e.clientX - van.x, dy = e.clientY - van.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return; van.x = e.clientX; van.y = e.clientY; const k = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'links' : 'rechts') : dy < 0 ? 'op' : 'neer', t = performance.now(); if (k === van.laatst && t - van.t < 200) return; van.laatst = k; van.t = t; veeg(k); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { van = null; });
  el.addEventListener('touchmove', (e) => { if (!e.target.closest('.spel-winkel')) e.preventDefault(); }, { passive: false }); el.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('resize', maat); addEventListener('keydown', toets); document.addEventListener('visibilitychange', zicht);
  r.domElement.addEventListener('webglcontextlost', () => sluit(), { once: true });

  mech.kleur(spaar.lak); toonPak(); maat();
  if (mech.pas && !held) try { const st = JSON.parse(localStorage.getItem('stip:plein') || '{}').stijl; if (st && st.draak) mech.pas({ ...st.draak, huid: spaar.lak }, true); } catch (e) { /* geen kleedkamer gebruikt */ }
  paneel('Stip Sprint', spaar.record ? `Record: ${spaar.record}.` : 'Veeg opzij, omhoog om te springen en omlaag om te duiken. Nog eens omhoog in de lucht is een salto.', 'Spelen'); if (race) raceKlaar();
  stap(.001); wereld.warm(); teken(); if (lus) { vorig = performance.now(); raf = requestAnimationFrame(beeld); }
  // zet: alleen voor testen, bijvoorbeeld meteen in een andere omgeving beginnen
  return { stap, teken, tik, veeg, sluit, info: () => r.info, kwaliteit: (k) => { kw = k; wereld.kwaliteit(k); maat(); }, zet: (o) => { if (o.af !== undefined) { af = o.af; bezetTot = [0, 0, 0]; mijl = Math.ceil(af / 1000 + .01) * 1000; droneBij = o.drone ? af : Math.max(droneBij, af + 900); } if (o.kracht) kracht[o.kracht] = vol[o.kracht] = 5; if (o.proef !== undefined) proef = o.proef; if (o.patroon) { proefP = o.patroon; } }, staat: () => ({ fase, getoond, af, y, vy, grond, duik, baan, helm, veilig, drone: drone && drone.fase, kracht: { ...kracht }, combo, maal: maal(), score, extra, opd: { gehaald: opd.gehaald, rang: rang(), lijst: opd.lijst.map((o) => ({ ...o })) }, recordBij, gered, pakte, les, race: race && { ...ra, D: tegen[0].D, tegen: tegen.map((q) => ({ naam: q.naam, a: q.D && q.D.a, klaar: q.klaar, eind: q.eind, weg: q.weg, zie: q.g.visible })) }, v: tempo(), dingen: dingen.map((d) => ({ soort: d.soort, wijze: d.def.wijze, d: d.d, l: d.def.l || 0, tot: d.def.tot, dak: d.def.dak, helling: d.def.helling, baan: d.baan, rijdt: d.rijdt, w: d.w, fase: d.fase, weg: !!d.weg, id: d.id, valt: d.valt })), tijd }) };
}

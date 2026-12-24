// Speelplein: rondlopen op het drakeneiland, een poort naar elk spel, en de kleedkamer. app.js roept alleen start({ klaar }) aan.
// plein-wereld.js = het eiland, elk spel heeft een eigen bestand plein-<naam>.js en wordt pas geladen als je het kiest, personages.js = wie je kunt zijn en wat je aan kunt.
// Stip Sprint (spel.js) opent apart: het plein sluit dan eerst, zodat er maar één 3D-scherm tegelijk is.
// Opslag op het toestel: stip:plein (alles van hier) en uit stip:spel alleen sleutels, lak en lakken (gedeeld met Stip Sprint).
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url));
const [{ THREE, maakPodium, maakKrul }, W, { PERSONAGES, HOOFD, SPOOR, maakHoed }, { maakVerandering }] = await Promise.all(['./stip3d.js', './plein-wereld.js', './personages.js', './plein-wordt.js'].map(haal));
await new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./plein.css' + V, import.meta.url); l.onload = l.onerror = ok; document.head.append(l); });

const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, hoekjes = (a) => Math.atan2(Math.sin(a), Math.cos(a)), na = (k, dt) => 1 - Math.exp(-dt * k);
const lees = (s) => { try { return JSON.parse(localStorage.getItem(s)) || {}; } catch (e) { return {}; } }, schrijf = (s, d) => { try { localStorage.setItem(s, JSON.stringify({ ...lees(s), ...d })); } catch (e) { /* privémodus: niet bewaren */ } };

/* ---------- de poorten. graden = richting vanaf het midden, 0 is recht vooruit ---------- */
const poort = (id, naam, wat, graden, kleur, meer = {}) => { const h = graden / 360 * TAU; return { id, naam, wat, kleur, x: Math.sin(h) * W.POORT_AF, z: -Math.cos(h) * W.POORT_AF, draai: -h, ...meer }; };
const spel = (id, naam, wat, graden, kleur, doe, rec) => poort(id, naam, wat, graden, kleur, { laad: async () => (await haal(`./plein-${id}.js`))[doe], rec }), punten = (veld, eenheid = '') => (s) => s[veld] ? `Record: ${s[veld]}${eenheid}` : '';
export const POORTEN = [
  poort('sprint', 'Stip Sprint', 'Ren, spring en duik zo ver je kunt', -15, 0x30c8ff, { rec: () => { const m = Math.floor(lees('stip:spel').record || 0); return m ? `Record: ${m} m` : ''; } }),
  spel('ringen', 'Ringenvlucht', 'Vlieg zo snel mogelijk door alle ringen', -45, 0xffa820, 'ringenvlucht', (s) => s.ringen ? `Record: ${s.ringen.toFixed(1).replace('.', ',')} s` : ''),
  spel('sumo', 'Sumo', 'Duw je tegenstander van het platform', 15, 0xff3a6a, 'sumo', (s) => `Band ${s.band || 1}`),
  spel('trivia', 'Drakentrivia', 'Quiz, alleen of met z’n tweeën', 45, 0x3f8dff, 'trivia', punten('triviaTop', ' punten')),
  spel('vuur', 'Vuurspuwer', 'Schiet de stormgeesten uit de lucht', 75, 0xff5a1f, 'vuurspuwer', punten('vuur')),
  spel('toren', 'Torenbouwer', 'Stapel zo hoog mogelijk, tot in de sterren', -75, 0x2fd07a, 'torenbouwer', punten('toren', ' hoog')),
  spel('schat', 'Schattenjacht', 'Vind de schat voor de tijd op is', 105, 0xffd23a, 'schattenjacht', punten('schat')),
  spel('sneeuw', 'Sneeuwballen', 'Gooi raak en word zelf niet geraakt', 135, 0xbfe8ff, 'sneeuwballen', punten('sneeuw')),
  spel('race', 'Drakenrace', 'Vlieg als eerste over de finish', 165, 0xc44bff, 'drakenrace', (s) => s.race ? `Gewonnen: ${s.race}` : ''),
  spel('teken', 'Tekenraden', 'De één tekent, de ander raadt', -165, 0xff7ad0, 'tekenraden', punten('teken', ' goed')),
  poort('duel', '1 tegen 1', 'Samen spelen, ieder op een eigen telefoon', -135, 0x9a6aff, { dicht: true }),
  poort('kleed', 'Kleedkamer', 'Kies en verander je personage', -105, 0x9fd0ff, { soort: 'kleed' })
];

/* ---------- geluid: korte tonen, volgt de stille stand van de iPhone ---------- */
function maakGeluid() {
  let ctx = null, stil = !!lees('stip:spel').stil, zand = null;
  const toon = (f0, f1, duur, soort = 'sine', hard = .12, na = 0) => { if (stil || !ctx) return; const t = ctx.currentTime + na, o = ctx.createOscillator(), g = ctx.createGain(); o.type = soort; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + duur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(hard, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + duur); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + duur + .02); };
  const ruis = (duur, hoog, hard) => { if (stil || !ctx) return; const t = ctx.currentTime; if (!zand) { zand = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = zand.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const b = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); b.buffer = zand; f.type = 'lowpass'; f.frequency.value = hoog; g.gain.setValueAtTime(hard, t); g.gain.exponentialRampToValueAtTime(.0001, t + duur); b.connect(f).connect(g).connect(ctx.destination); b.start(t); b.stop(t + duur); };
  const rij = (l, d, s, h, st, w = 0) => l.forEach((f, i) => toon(f, f, d, s, h, w + i * st));
  return {
    wek() { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch (e) { ctx = null; } },
    get stil() { return stil; }, wissel() { stil = !stil; schrijf('stip:spel', { stil }); return stil; },
    sprong: () => toon(300, 620, .14, 'triangle'), klap2: () => { ruis(.16, 700, .14); toon(420, 700, .12, 'triangle', .07); }, land: () => ruis(.12, 380, .12), stap: () => toon(240, 330, .07, 'sine', .07), salto: () => toon(360, 1100, .2, 'triangle', .1), sleutel: (n = 0) => { const f = 880 * Math.pow(2, n / 12); toon(f, f, .07, 'sine', .1); toon(f * 1.5, f * 1.5, .12, 'sine', .1, .06); },
    turbo: () => rij([392, 523, 659, 784], .12, 'triangle', .12, .06), record: () => rij([523, 659, 784, 1047], .2, 'triangle', .13, .12, .1), koop: () => rij([659, 988], .14, 'triangle', .13, .09), weg: () => toon(300, 90, .3, 'triangle', .1), bots: () => toon(240, 60, .35, 'sawtooth', .09), au: () => toon(160, 80, .18, 'square', .06), vuur: () => { ruis(.2, 1400, .13); toon(420, 130, .16, 'sawtooth', .035); }, tik: () => toon(900, 700, .06, 'square', .03), plof: (g) => { ruis(g ? .6 : .26, g ? 500 : 900, g ? .32 : .16); toon(g ? 160 : 300, g ? 34 : 80, g ? .55 : .2, 'sine', g ? .3 : .13); }, vlam: () => { ruis(.48, 700, .3); [0, .4, .8, 1.2, 1.6, 2].forEach((w) => toon(110, 60, .5, 'sawtooth', .05, w)); }, dreun: () => { toon(150, 40, .32, 'sine', .3); ruis(.22, 600, .22); }, poort: () => rij([330, 440, 554, 659, 880], .3, 'sine', .08, .05),
    // zachte losse tonen, als een harp in de verte
    trom: (w = 0) => { toon(82 + 46 * w, 44, .24, 'sine', .16 + .14 * w); ruis(.05, 420 + 500 * w, .05 + .05 * w); },
    sfeer(n) { const l = [0, 3, 5, 7, 10, 12, 15, 17], f = 196 * Math.pow(2, l[(n * 5 + (n >> 2) * 3) % 8] / 12); toon(f, f * .998, 1.9, 'triangle', .035); toon(f * 2, f * 2, 1.2, 'sine', .014, .01); if (n % 4 === 0) toon(98, 97.5, 3, 'sine', .04); },
    dicht() { if (ctx) ctx.close().catch(() => {}); ctx = null; }
  };
}

const ic = (d, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const X = ic('<path d="M6 6l12 12M18 6L6 18"/>'), LIJST = ic('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>'), KLEREN = ic('<path d="M9 3.5 3.5 6.5 5.5 11l2-1v10.5h9V10l2 1 2-4.5L15 3.5a3 3 0 0 1-6 0z"/>'), LUID = (stil) => ic('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>' + (stil ? '<path d="m16 9.5 5 5M21 9.5l-5 5"/>' : '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>')), GELD = ic('<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.8-8.8M16 7l3 3"/>', 17);
const hex = (q) => '#' + q.toString(16).padStart(6, '0');

// de draak heeft 90.000 driehoeken. Voor zijn schaduw is een grove versie genoeg: punten die dicht bij elkaar liggen vallen samen
function lichteSchaduw(f) {
  f.pak.traverse((o) => {
    const g = o.geometry, I = g && g.index; if (!o.isSkinnedMesh || !I || I.count < 60000 || Array.isArray(o.material)) return;
    if (!g.userData.grof) { const P = g.attributes.position, vak = new Map(), wie = new Uint32Array(P.count), M = .03; for (let i = 0; i < P.count; i++) { const k = (Math.round(P.getX(i) / M) + 512) * 1048576 + (Math.round(P.getY(i) / M) + 512) * 1024 + Math.round(P.getZ(i) / M) + 512; if (!vak.has(k)) vak.set(k, i); wie[i] = vak.get(k); }
      const uit = [], n = I.count; for (let i = 0; i < n; i += 3) { const a = wie[I.getX(i)], b = wie[I.getX(i + 1)], c = wie[I.getX(i + 2)]; if (a !== b && b !== c && a !== c) uit.push(a, b, c); } const l = new Uint32Array(n + uit.length); l.set(I.array.subarray(0, n)); l.set(uit, n); g.setIndex(new THREE.BufferAttribute(l, 1)); g.setDrawRange(0, n); g.userData.grof = [n, uit.length]; }
    o.onBeforeShadow = () => g.setDrawRange(...g.userData.grof); o.onAfterShadow = () => g.setDrawRange(0, g.userData.grof[0]);
  }); return f;
}

export async function start({ ouder = document.body, klaar, lus = true, intro = lus, kwaliteit, vanaf = null } = {}) {
  const el = document.createElement('div'); el.className = 'plein'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Speelplein');
  el.innerHTML = `<div class="pl-stick"><i></i></div><button type="button" class="pl-spring">Spring</button><div class="pl-eigen"></div><div class="pl-stand" hidden><b></b><span></span></div><div class="pl-hint weg"></div><div class="pl-roep" aria-hidden="true"></div>
    <div class="pl-kaart" hidden><div><b></b><span></span></div><button type="button" class="pl-ja"></button></div>
    <div class="pl-vak pl-groot" hidden><h2></h2><p></p><div class="pl-lijst"></div><div class="pl-acts"></div></div>
    <div class="pl-kleed" hidden><div class="pl-tabs" role="tablist"></div><div class="pl-keuze"></div><div class="pl-voet"><button type="button" class="pl-ja"></button></div></div>
    <div class="pl-top"><div class="pl-saldo"><span class="pl-geld" aria-label="Sleutels">${GELD}<b>0</b></span><span class="pl-niv" role="img"><b></b></span></div><div class="pl-knop"><button type="button" data-lijst aria-label="Alle spelletjes">${LIJST}</button><button type="button" data-kleed aria-label="Kleedkamer">${KLEREN}</button><button type="button" data-geluid aria-label="Geluid aan of uit"></button><button type="button" data-dicht aria-label="Sluiten">${X}</button></div></div>
    <div class="pl-laad" role="status">Het eiland komt eraan…</div>`;
  ouder.append(el); const $ = (s) => el.querySelector(s), stilM = matchMedia('(prefers-reduced-motion: reduce)').matches; await new Promise((ok) => setTimeout(ok, 30));   // eerst het laadscherm tonen
  let r; try { r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { el.remove(); throw e; }
  r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; el.prepend(r.domElement);
  const { scene, zon, vloer } = maakPodium(r); scene.remove(vloer); const cam = new THREE.PerspectiveCamera(58, 1, .15, 420), geluid = maakGeluid(), grond = W.maakGrond(POORTEN), wereld = W.maakWereld(THREE, { r, scene, cam, zon, poorten: POORTEN, grond });
  const houder = new THREE.Group(), tol = new THREE.Group(); tol.position.y = .95; houder.add(tol); scene.add(houder);

  /* ---------- opslag ---------- */
  const spaar = lees('stip:plein'), bewaar = (d) => { Object.assign(spaar, d); schrijf('stip:plein', d); }; if (!PERSONAGES[spaar.wie]) spaar.wie = 'draak';
  const geld = lees('stip:spel'); let sleutels = geld.sleutels || 0; const lakken = new Set(['stip', ...(geld.lakken || [])]); let lak = geld.lak || 'stip';
  const toonGeld = () => { $('.pl-geld b').textContent = sleutels; }, erbij = (n) => { sleutels += n; schrijf('stip:spel', { sleutels }); toonGeld(); };
  // niveau: alles wat je verdient telt mee als ervaring, uitgeven kost geen ervaring. Elk niveau is 25 zwaarder dan het vorige
  const drempel = (n) => 25 * (n - 1) * (n + 2) / 2, niveau = () => { let n = 1; while ((spaar.xp || 0) >= drempel(n + 1)) n++; return n; }, nogNodig = () => drempel(niveau() + 1) - (spaar.xp || 0);
  const toonNiv = () => { const n = niveau(), a = drempel(n), k = ((spaar.xp || 0) - a) / (drempel(n + 1) - a), q = $('.pl-niv'); q.style.setProperty('--k', k); q.setAttribute('aria-label', `Niveau ${n}`); zeg('.pl-niv b', String(n)); };
  // geeft een zin terug als je een niveau stijgt, met sleutels als beloning
  const verdien = (n) => { const was = niveau(); bewaar({ xp: (spaar.xp || 0) + Math.max(0, n) }); const nu = niveau(); let extra = 0; for (let i = was + 1; i <= nu; i++) extra += i * 10; erbij(n + extra); toonNiv(); return extra ? `Niveau ${nu}! Je krijgt er ${extra} sleutels bij.` : ''; };

  /* ---------- het personage en wat hij aan heeft ---------- */
  let fig = null, wie = '', hoed = null, hoedNaam = 'geen', kop = null, krul = null, wissel = 0, spoorNaam = spaar.spoor in SPOOR ? spaar.spoor : 'geen';
  const stijlVan = (w) => ({ ...((spaar.stijl || {})[w] || {}) });
  const ONDER = ['kerstmuts', 'hoed'];   // hieronder past de krul niet
  function zetHoed(n) { if (krul) krul.visible = !ONDER.includes(n); if (hoed) { hoed.removeFromParent(); hoed.userData.weg(); hoed = null; } hoedNaam = n; if (n === 'geen' || !kop || !HOOFD[n]) return; hoed = maakHoed(THREE, n); hoed.position.set(0, fig.hoed.y, fig.hoed.z); hoed.scale.setScalar(fig.hoed.s); kop.add(hoed); }
  const standaard = () => Object.fromEntries(Object.entries(fig.onderdelen || {}).map(([n, o]) => [n, Object.keys(o.keuzes)[0]]));   // zo gaat iets wat je alleen paste ook weer uit
  function kleedAan() { if (!fig) return; if (fig.lak) fig.kleur(fig.lak[lak] ? lak : 'stip'); if (fig.pas) fig.pas({ huid: fig.lak && fig.lak[lak] ? lak : 'stip', ...standaard(), ...stijlVan(wie) }, true); zetHoed((spaar.hoofd in HOOFD && spaar.hoofd) || 'geen'); spoorNaam = spaar.spoor in SPOOR ? spaar.spoor : 'geen'; }
  async function word(n) { const beurt = ++wissel, nieuw = lichteSchaduw(await PERSONAGES[n].laad(THREE)); if (beurt !== wissel || dicht) { nieuw.opruimen(); return; } stopVerandering(); zetHoed('geen'); const oud = fig; fig = nieuw; wie = n; fig.pak.position.y = -.95; tol.add(fig.pak); if (oud && modus === 'kleed' && lus) verander('omkleed', oud, fig, () => { tol.remove(oud.pak); oud.opruimen(); }); else if (oud) { tol.remove(oud.pak); oud.opruimen(); } kop = fig.hoed ? fig.pak.getObjectByName('hoofd') : null; if (krul) { krul.userData.weg(); krul = null; } if (fig.krul) { const q = fig.krul; krul = maakKrul(); krul.position.set(0, q.y, q.z); krul.scale.setScalar(q.s); krul.userData.rx = q.rx || 0; fig.pak.getObjectByName('hoofd').add(krul); } kleedAan(); }
  /* ---------- Stip wordt je personage (plein-wordt.js) ---------- */
  let wordt = null, wordtKlaar = null;
  function verander(soort, van, naar, daarna) { wordtKlaar = daarna; wordt = maakVerandering(THREE, { soort, van, naar, tol, vonk: wereld.vonk, plek: () => P, geluid, kalm: stilM }); }
  function stopVerandering() { if (!wordt) return; const doe = wordtKlaar; wordt.klaar(); wordt = wordtKlaar = null; if (doe) doe(); }
  async function bolletje() { const b = await PERSONAGES.bolletje.laad(THREE); b.pak.position.y = -.95; tol.add(b.pak); return b; }
  // bij aankomst: Stip zwaait, springt op en wordt je personage. Een tik slaat het over
  async function aankomst() { if (wie === 'bolletje') return; const b = await bolletje(); if (dicht) return b.opruimen(); modus = 'wordt'; b.stap(0, 'hallo'); verander('aan', b, fig, () => { tol.remove(b.pak); b.opruimen(); tol.position.y = .95; tol.rotation.set(0, 0, 0); modus = 'loop'; vensterWeg(); if (!dicht) uitleg(); }); }
  // bij het weggaan: terug naar het bolletje. Nog eens tikken sluit meteen
  async function vertrek() { if (modus !== 'loop') return; if (wie === 'bolletje' || !lus) return sluit(); modus = 'wordt'; toonKaart(null); knoppenAan(); P.vx = P.vz = 0; const b = await bolletje(); if (dicht) return b.opruimen(); verander('weg', fig, b, () => { if (dicht) b.opruimen(); else sluit(); }); }
  let spoorKlok = 0; function spoor(dt, x, y, z, veel = 1) { const s = SPOOR[spoorNaam]; if (!s[2] || (spoorKlok -= dt) > 0) return; spoorKlok = .045 / veel; wereld.vonk(1, x + (Math.random() - .5) * .4, y + Math.random() * .3, z + (Math.random() - .5) * .4, { kleur: s[2][Math.floor(Math.random() * s[2].length)], kracht: s[3], zw: s[4], spreid: .7, op: .9, maat: .085, duur: .9 }); }

  /* ---------- toestand ---------- */
  const P = { x: 0, y: 0, z: 9, vx: 0, vz: 0, vy: 0, yaw: Math.PI, grond: true, slag: 0, coyote: 0, lucht: 0 }; let modus = 'loop', spel = null, spelId = '', cy = Math.PI, cp = .2, af = 0, sinds = 9, dicht = false, zwart = 0, zwartNaar = 0, tijd = 0, poortUit = '', bij = null, breed = false, sfeer = 0, sfeerN = 0, zweef = false, loopt = false, kyaw = 0, fov = 58, hint = 0;
  const stick = { x: 0, y: 0, id: null, bx: 0, by: 0 }, draai = { id: null, x: 0, y: 0 }, toets = new Set(); let tik = false, vast = false;
  const spawn = (id) => { const p = POORTEN.find((q) => q.id === id), l = p ? Math.hypot(p.x, p.z) : 1; if (p) { const k = (l - 4.6) / l; Object.assign(P, { x: p.x * k, z: p.z * k, yaw: Math.atan2(-p.x, -p.z) }); } else Object.assign(P, { x: 0, z: 9, yaw: Math.PI }); P.y = Math.max(0, grond.hoogte(P.x, P.z)); P.vx = P.vz = P.vy = 0; P.grond = true; cy = p ? Math.atan2(p.x, p.z) : Math.PI; cp = .2; poortUit = id || ''; };
  spawn(vanaf);

  /* sleutels op het eiland: elke dag opnieuw, op de rotsen zijn ze meer waard */
  const dag = new Date().toLocaleDateString('sv'), gepakt = new Set(spaar.dag === dag ? spaar.gepakt : []), PLEK = [[-7, 5], [7.5, 4], [-3.5, -8], [13, 2.5], [-13.5, 9], [9, 16.5], [-6, 20], [21.5, 5.5], [-22, -7], [4.5, -23]].map((p) => [...p, 5]).concat(W.ROTSEN.map((q) => [q[0], q[1], 15]));
  PLEK.forEach(([x, z], i) => { const s = wereld.sleutels[i]; s.visible = !gepakt.has(i); s.userData.y = grond.hoogte(x, z) + .85; s.position.set(x, s.userData.y, z); });

  /* ---------- meldingen en vensters ---------- */
  let roepKlok = 0; function roep(t, ms = 1200) { const e = $('.pl-roep'); e.textContent = t; e.classList.remove('aan'); void e.offsetWidth; e.style.animationDuration = ms + 'ms'; e.classList.add('aan'); clearTimeout(roepKlok); roepKlok = setTimeout(() => e.classList.remove('aan'), ms); }
  const zeg = (s, t) => { const e = $(s); if (e.textContent !== t) e.textContent = t; }, hud = (a, b) => { zeg('.pl-stand b', a); zeg('.pl-stand span', b); };
  function venster(kop, tekst, knoppen, rijen = '') { $('.pl-groot').hidden = false; zeg('.pl-groot h2', kop); $('.pl-groot>p').textContent = tekst; $('.pl-groot>p').hidden = !tekst; $('.pl-groot .pl-lijst').innerHTML = rijen; $('.pl-groot .pl-lijst').hidden = !rijen; const a = $('.pl-groot .pl-acts'); a.replaceChildren(...knoppen.map(([t, doe, s]) => { const b = document.createElement('button'); b.type = 'button'; b.className = s || 'pl-nee'; b.textContent = t; b.onclick = () => { geluid.wek(); doe(); }; return b; })); knoppenAan(); }
  const vensterWeg = () => { $('.pl-groot').hidden = true; knoppenAan(); };
  const record = (id) => { const p = POORTEN.find((q) => q.id === id); return p && p.rec ? p.rec(spaar) : ''; };
  function knoppenAan() { const v = !$('.pl-groot').hidden, l = modus === 'loop'; const w = modus === 'wordt'; $('.pl-stick').hidden = v || w || modus === 'kleed' || (modus === 'spel' && spel.stick === false); $('.pl-spring').hidden = v || w || modus === 'kleed' || (modus === 'spel' && spel.knop !== undefined && !spel.knop); $('.pl-eigen').hidden = modus !== 'spel' || v && !!spel && !spel.eigenStand; $('[data-lijst]').hidden = $('[data-kleed]').hidden = !l || v; $('.pl-niv').hidden = modus === 'spel' || modus === 'kleed'; zeg('.pl-spring', modus === 'spel' ? (spel.knop || (spelId === 'sumo' ? 'Duw' : 'Sneller')) : 'Spring'); $('.pl-stand').hidden = modus !== 'spel' || !!spel.eigenStand; if (!l || v) toonKaart(null); $('[data-dicht]').setAttribute('aria-label', l ? 'Speelplein sluiten' : 'Terug naar het plein'); }
  function lijst() { modus = 'lijst'; venster('Spelletjes', `Je bent niveau ${niveau()}. Verdien nog ${nogNodig()} sleutels voor niveau ${niveau() + 1}.`, [['Terug', () => { modus = 'loop'; vensterWeg(); }]], POORTEN.filter((p) => p.soort !== 'kleed').map((p) => `<div class="pl-rij"><i style="background:${hex(p.kleur)}"></i><div><b>${p.naam}</b><span>${p.wat}${record(p.id) ? '. ' + record(p.id) : ''}</span></div>${p.dicht ? '<em>Komt nog</em>' : `<button type="button" class="pl-ja" data-speel="${p.id}">Spelen</button>`}</div>`).join('')); }
  let kaart = null; function toonKaart(p) { if (kaart === p) return; kaart = p; const k = $('.pl-kaart'); k.hidden = !p; if (!p) return; zeg('.pl-kaart b', p.naam); zeg('.pl-kaart span', [p.wat, record(p.id)].filter(Boolean).join('. ')); const b = $('.pl-kaart button'); b.hidden = !!p.dicht; b.textContent = p.soort === 'kleed' ? 'Omkleden' : 'Spelen'; if (p.dicht) zeg('.pl-kaart span', p.wat + '. Komt nog.'); }

  /* ---------- een spel in, en weer terug ---------- */
  const door = (doe) => new Promise((ok) => { zwartNaar = 1; const w = async () => { if (dicht) return; try { await doe(); } finally { zwartNaar = 0; ok(); } }; if (lus) setTimeout(w, 260); else { zwart = 1; w(); } });
  async function speel(id) {
    if (modus === 'wissel') return; const p = POORTEN.find((q) => q.id === id); if (!p || p.dicht) return; if (p.soort === 'kleed') return kleedkamer(); modus = 'wissel'; $('.pl-groot').hidden = true; toonKaart(null); geluid.poort();
    if (id === 'sprint') return door(async () => { const { start: sprint } = await haal('./spel.js'); bewaar({ sprintVan: sleutels }); sluit(true); try { sprint({ ouder, klaar: () => start({ ouder, klaar, vanaf: 'sprint' }).catch(() => klaar && klaar()) }); } catch (e) { start({ ouder, klaar, vanaf: 'sprint' }).catch(() => klaar && klaar()); } });
    return door(async () => {
      if (spel) { spel.opruimen(); spel = null; } eigenLeeg(); houder.visible = true; tol.rotation.set(0, 0, 0); kleedAan();
      const ctx = { S: wereld.S, eigen: () => $('.pl-eigen'), THREE, scene, cam, wereld, houder, tol, fig, geluid, spaar, bewaar, roep, hud, spoor, breed: () => breed, tweede: async () => { const f = lichteSchaduw(await PERSONAGES.draak.laad(THREE)); f.pas({ huid: wie === 'draak' && lak === 'nacht' ? 'ijs' : 'nacht', ogen: 'rood', hoorns: 'reus' }, true); return f; },
        klaar: (u) => { const op = verdien(u.sleutels); setTimeout(() => { if (dicht || !spel) return; if (op) geluid.record(); venster(u.kop, `${u.tekst} Je krijgt ${u.sleutels} sleutels.${op ? ' ' + op : ''}`, [['Naar het plein', terug], ['Nog een keer', () => speel(id), 'pl-ja']]); }, lus ? u.wacht || 900 : 0); } };
      spelId = id; const maak = await p.laad(); spel = await maak(ctx); modus = 'spel'; vensterWeg(); spel.stap(.001, { x: 0, y: 0, tik: false }); fov = spel.camera(0);
    });
  }
  const eigenLeeg = () => { const e = $('.pl-eigen'); e.innerHTML = ''; e.className = 'pl-eigen'; e.style.boxShadow = ''; };
  function terug() { if (modus === 'wissel') return; modus = 'wissel'; $('.pl-groot').hidden = true; geluid.poort(); return door(() => { if (spel) spel.opruimen(); spel = null; eigenLeeg(); houder.visible = true; tol.rotation.set(0, 0, 0); kleedAan(); spawn(spelId); modus = 'loop'; vensterWeg(); beeldhoek(0); }); }

  /* ---------- kleedkamer ---------- */
  let tab = 'wie', proef = null;
  function groepen() {
    const g = { wie: { naam: 'Personage', breed: true, keuzes: Object.fromEntries(Object.entries(PERSONAGES).map(([k, p]) => [k, [p.naam, 0, p.wat]])), nu: wie, heeft: () => true, zet: (k) => { bewaar({ wie: k }); word(k).then(toonKleed); } } };
    if (fig.lak) g.huid = { naam: 'Kleur', kleur: true, keuzes: Object.fromEntries(Object.entries(fig.lak).map(([k, l]) => [k, [l[0], l[1], l[2]]])), nu: fig.lak[lak] ? lak : 'stip', heeft: (k) => lakken.has(k), pas: (k) => fig.kleur(k), zet: (k) => { lak = k; lakken.add(k); schrijf('stip:spel', { lak, lakken: [...lakken] }); } };
    for (const [n, o] of Object.entries(fig.onderdelen || {})) { const eerste = Object.keys(o.keuzes)[0], koop = ((spaar.heeft || {})[wie] || []); g[n] = { naam: o.naam, kleur: o.kleur, keuzes: o.keuzes, nu: stijlVan(wie)[n] || eerste, heeft: (k) => koop.includes(n + ':' + k), pas: (k) => fig.draag(n, k), zet: (k) => { bewaar({ stijl: { ...spaar.stijl, [wie]: { ...stijlVan(wie), [n]: k } }, heeft: { ...spaar.heeft, [wie]: [...new Set([...koop, n + ':' + k])] } }); } }; }
    if (kop) g.hoofd = { naam: 'Op het hoofd', keuzes: HOOFD, nu: spaar.hoofd in HOOFD ? spaar.hoofd : 'geen', heeft: (k) => (spaar.hoofden || []).includes(k), pas: zetHoed, zet: (k) => bewaar({ hoofd: k, hoofden: [...new Set([...(spaar.hoofden || []), k])] }) };
    g.spoor = { naam: 'Spoor', keuzes: Object.fromEntries(Object.entries(SPOOR).map(([k, s]) => [k, [s[0], s[1], s[2]]])), nu: spaar.spoor in SPOOR ? spaar.spoor : 'geen', heeft: (k) => (spaar.sporen || []).includes(k), pas: (k) => { spoorNaam = k; }, zet: (k) => bewaar({ spoor: k, sporen: [...new Set([...(spaar.sporen || []), k])] }) };
    return g;
  }
  function toonKleed() {
    if (modus !== 'kleed') return; const g = groepen(); if (!g[tab]) tab = 'wie'; const a = g[tab], k = $('.pl-keuze'), sch = k.scrollLeft, kiest = proef || a.nu;
    if ($('.pl-tabs').dataset.v !== Object.keys(g).join() + tab) { $('.pl-tabs').dataset.v = Object.keys(g).join() + tab; const s = $('.pl-tabs').scrollLeft; $('.pl-tabs').innerHTML = Object.entries(g).map(([id, q]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === tab}">${q.naam}</button>`).join(''); $('.pl-tabs').scrollLeft = s; }
    k.innerHTML = Object.entries(a.keuzes).map(([id, [naam, prijs, w]]) => { const eigen = !prijs || a.heeft(id), kl = a.kleur ? hex(w) : Array.isArray(w) ? `linear-gradient(135deg,${w.map(hex).join(',')}${w.length < 2 ? ',' + hex(w[0]) : ''})` : ''; return `<button type="button" data-k="${id}" class="${a.breed ? 'breed' : ''}" aria-pressed="${id === kiest}">${kl ? `<u style="background:${kl}"></u>` : ''}${naam}${a.breed ? `<small>${w}</small>` : eigen ? (id === a.nu ? '<small>Aan</small>' : '') : `<small class="pr">${GELD}${prijs}</small>`}</button>`; }).join(''); k.scrollLeft = sch;
    const b = $('.pl-voet button'), p = proef && a.keuzes[proef]; b.disabled = !!p && sleutels < p[1]; b.innerHTML = !p ? 'Klaar' : sleutels < p[1] ? `Nog ${p[1] - sleutels} sleutels nodig` : `Koop ${p[0]} voor ${GELD}${p[1]}`; toonGeld();
  }
  function kleedkamer() { if (modus === 'kleed') return; modus = 'kleed'; vensterWeg(); const p = wereld.kleed; Object.assign(P, { x: p.x, z: p.z, y: .2, vx: 0, vz: 0, vy: 0, yaw: Math.atan2(-p.x, -p.z), grond: true }); kyaw = .35; proef = null; tab = tab || 'wie'; $('.pl-kleed').hidden = false; toonKleed(); knoppenAan(); }
  function kleedUit() { proef = null; kleedAan(); modus = 'loop'; $('.pl-kleed').hidden = true; spawn('kleed'); knoppenAan(); }
  $('.pl-tabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; geluid.wek(); if (proef) { proef = null; kleedAan(); } tab = b.dataset.tab; $('.pl-keuze').scrollLeft = 0; toonKleed(); const n = $(`[data-tab="${tab}"]`); n.scrollIntoView({ inline: 'center', block: 'nearest' }); };
  $('.pl-keuze').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; geluid.wek(); geluid.stap(); const g = groepen()[tab], id = b.dataset.k; if (!g.keuzes[id][1] || g.heeft(id)) { proef = null; g.zet(id); if (g.pas) g.pas(id); } else { proef = id; g.pas(id); } toonKleed(); };
  $('.pl-voet button').onclick = () => { geluid.wek(); if (!proef) return kleedUit(); const g = groepen()[tab], prijs = g.keuzes[proef][1]; if (sleutels < prijs) return; erbij(-prijs); g.zet(proef); g.pas(proef); proef = null; geluid.koop(); wereld.vonk(30, P.x, P.y + 1.6, P.z, { kleur: 0xffc040, kracht: 3, spreid: 4, op: 4, maat: .08 }); toonKleed(); };

  /* ---------- lopen, springen en zweven ---------- */
  function invoer() { let x = stick.x, y = stick.y; const t = (...k) => k.some((q) => toets.has(q)); if (t('arrowleft', 'a')) x -= 1; if (t('arrowright', 'd')) x += 1; if (t('arrowup', 'w')) y += 1; if (t('arrowdown', 's')) y -= 1; const l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y }; }
  function spring() { if (P.grond || P.coyote > 0) { P.vy = 9.4; P.grond = false; P.coyote = 0; P.slag = 2; geluid.sprong(); wereld.vonk(7, P.x, P.y + .1, P.z, { kleur: 0xe8d8c8, spreid: 2.2, op: 1, zw: 3, maat: .1 }); } else if (P.slag > 0) { P.slag--; P.vy = 8; geluid.klap2(); wereld.vonk(9, P.x, P.y + .4, P.z, { kleur: 0xffffff, spreid: 3, op: .4, zw: 2, maat: .09 }); } }
  function loop(dt) {
    const i = invoer(), l = Math.hypot(i.x, i.y), max = l > .12 ? lerp(2.6, zweef ? 10 : 7.6, klem((l - .12) / .8)) : 0, s = Math.sin(cy), c = Math.cos(cy); let wx = 0, wz = 0; if (max) { wx = (i.y * s - i.x * c) / l * max; wz = (i.y * c + i.x * s) / l * max; }
    const k = na(P.grond ? 11 : 3.6, dt); P.vx += (wx - P.vx) * k; P.vz += (wz - P.vz) * k; if (tik) spring(); zweef = !P.grond && P.vy < 0 && vast && P.lucht > .25; P.vy -= (zweef ? 9 : 24) * dt; if (zweef) P.vy = Math.max(P.vy, -1.9);
    let nx = P.x + P.vx * dt, nz = P.z + P.vz * dt; if (!P.grond) P.lucht += dt; else P.lucht = 0; P.coyote -= dt;
    if (P.grond && grond.hoogte(nx, nz) < P.y - .8) { if (grond.hoogte(nx, P.z) > P.y - .8) { nz = P.z; P.vz = 0; } else if (grond.hoogte(P.x, nz) > P.y - .8) { nx = P.x; P.vx = 0; } else { nx = P.x; nz = P.z; P.vx = P.vz = 0; } }   // van de rand lopen kan niet, springen wel
    if (P.y > -1 && P.y < 4) for (const b of wereld.botsers) { const dx = nx - b.x, dz = nz - b.z, a = Math.hypot(dx, dz), m = b.r + .42; if (a < m && a > .001) { nx = b.x + dx / a * m; nz = b.z + dz / a * m; } }
    P.x = nx; P.z = nz; const h = grond.hoogte(P.x, P.z);
    if (P.grond) { if (h > P.y - .8) P.y = h; else P.grond = false; } else { P.y += P.vy * dt; if (P.vy <= 0 && h > -90 && P.y <= h && P.y > h - 1.3) { if (P.vy < -5) { geluid.land(); wereld.vonk(8, P.x, h + .1, P.z, { kleur: 0xd8c4b0, spreid: 3, op: 1, zw: 3, maat: .11 }); } P.y = h; P.vy = 0; P.grond = true; } }
    if (P.y < -22) { roep('Oeps!', 900); geluid.weg(); const o = poortUit; spawn(null); P.z = 6.5; poortUit = o; P.y = 7; P.grond = false; wereld.vonk(24, P.x, 7, P.z, { kleur: 0xffffff, spreid: 4, op: 2, zw: 2, maat: .13 }); }
    const v = Math.hypot(P.vx, P.vz); loopt = v > .5; if (l > .12) { const d = hoekjes(Math.atan2(P.vx, P.vz) - P.yaw); P.yaw += d * na(12, dt); }
    houder.position.set(P.x, P.y, P.z); houder.rotation.y = P.yaw; tol.rotation.set(0, 0, 0); fig.stap(dt, !P.grond ? (zweef ? 'vlieg' : 'sprong') : v > 4.2 ? 'ren' : loopt ? 'lopen' : 'wacht', v * (v > 4.2 ? 1.1 : 1), zweef); if (zweef) { houder.position.y -= .1; }
    if (v > 2 || !P.grond) spoor(dt, P.x - Math.sin(P.yaw) * .4, P.y + (zweef ? .9 : .2), P.z - Math.cos(P.yaw) * .4); if (v > 4.2 && P.grond && Math.random() < dt * 9) wereld.vonk(1, P.x, P.y + .08, P.z, { kleur: 0xcbb6a4, spreid: .8, op: .8, zw: 1, maat: .08, duur: .5 });
    // sleutels pakken
    PLEK.forEach(([x, z, w], j) => { const q = wereld.sleutels[j]; if (q.visible && Math.hypot(P.x - x, P.z - z) < 1.15 && Math.abs(P.y + .9 - q.userData.y) < 1.6) { q.visible = false; gepakt.add(j); bewaar({ dag, gepakt: [...gepakt] }); const op = verdien(w); geluid.sleutel(gepakt.size % 8); wereld.vonk(16, x, q.userData.y, z, { kleur: 0xffc040, kracht: 4, spreid: 3, op: 3, maat: .06 }); roep(op ? `Niveau ${niveau()}!` : gepakt.size === PLEK.length ? 'Alle sleutels van vandaag!' : `+${w}`, op ? 1500 : 900); } });
    // poorten
    let dichtst = null, d0 = 4.4; for (const p of POORTEN) { const a = Math.hypot(P.x - p.x, P.z - p.z); if (a < d0) { d0 = a; dichtst = p; } if (p.id === poortUit && a > 5.2) poortUit = ''; }
    bij = dichtst; toonKaart(bij); if (bij && !bij.dicht && bij.id !== poortUit && P.grond && d0 < (bij.soort === 'kleed' ? .9 : .85)) speel(bij.id);
    // de camera draait vanzelf rustig mee
    sinds += dt; if (v > 1.5 && sinds > .9 && i.y > -.35) cy += klem(hoekjes(P.yaw - cy), -1.4, 1.4) * dt * .95 * Math.abs(i.x);
  }

  /* ---------- camera ---------- */
  let dicht2 = 1; const doel = new THREE.Vector3(), plek = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  function beeldhoek(dt) {
    const b = el.clientWidth || 1, h = el.clientHeight || 1; let f = breed ? 48 : 60;
    if (modus === 'spel') { f = spel.camera(dt); cam.clearViewOffset(); }
    else if (modus === 'kleed') { const a = P.yaw + kyaw, ver = breed ? 5.2 : 6.3; doel.set(P.x, P.y + 1.08, P.z); t1.set(P.x + Math.sin(a) * ver, P.y + 1.5, P.z + Math.cos(a) * ver); plek.lerp(t1, dt ? na(6, dt) : 1); cam.position.copy(plek); cam.lookAt(doel); f = 34; const pk = $('.pl-kleed'); if (breed) cam.setViewOffset(b, h, pk.clientWidth / 2, 0, b, h); else cam.setViewOffset(b, h, 0, pk.clientHeight / 2 - 28, b, h); }
    else { cam.clearViewOffset(); let krap = 1; const ver = (breed ? 6.6 : 7.9) * (1 + .25 * klem(-cp + .1)), k = dt ? 1 : 0; t1.set(P.x, P.y + 1.55, P.z); doel.lerp(t1, k ? na(14, dt) : 1); if (doel.distanceTo(t1) > 6) doel.copy(t1); const ch = Math.cos(cp); plek.set(doel.x - Math.sin(cy) * ver * ch, doel.y + .55 + Math.sin(cp) * ver, doel.z - Math.cos(cy) * ver * ch); const g = grond.hoogte(plek.x, plek.z); if (g > -90 && plek.y < g + .5) plek.y = g + .5; for (const [kx, ky, kz, kr = 1.75] of wereld.kruinen) if (Math.hypot(kx - doel.x, kz - doel.z) < ver + 2) { t1.set(kx, ky, kz); const l = plek.distanceTo(doel), f = klem(t1.clone().sub(doel).dot(plek.clone().sub(doel)) / (l * l)), q = plek.clone().sub(doel).multiplyScalar(f).add(doel); if (q.distanceTo(t1) < kr) krap = Math.min(krap, klem((f * l - kr * .8) / l, .38, 1)); } dicht2 += (krap - dicht2) * (dt ? na(krap < dicht2 ? 12 : 3, dt) : 1); plek.sub(doel).multiplyScalar(dicht2).add(doel); if (Math.hypot(plek.x, plek.z) < 4 && plek.y < 4.4) { const a = Math.hypot(plek.x, plek.z) || 1; plek.x *= 4 / a; plek.z *= 4 / a; } cam.position.copy(plek); t1.set(doel.x, doel.y + .45, doel.z);
      if (wordt && wordt.soort === 'aan') { const q = wordt.camera(), h = cy + Math.PI - .1 + .26 * klem(wordt.t / 3), ver2 = (breed ? 4.6 : 5.6) + (stilM ? 0 : .5 * klem(wordt.t - 1.2)); t2.set(P.x + Math.sin(h) * ver2, P.y + 1.5, P.z + Math.cos(h) * ver2); cam.position.lerpVectors(t2, plek, q); t2.set(P.x, P.y + 1.15 + .5 * wordt.y, P.z); t1.lerp(t2, 1 - q); f = lerp(breed ? 38 : 46, f, q); } cam.lookAt(t1); }
    fov += (f - fov) * (dt ? na(5, dt) : 1); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; } cam.updateProjectionMatrix();
  }

  function veranderStap(dt) { if (!wordt) return fig.stap(dt, 'wacht', 0); const af = wordt.stap(dt); tol.rotation.set(0, wordt.draai, 0); tol.position.y = .95 + wordt.y; if (af) { tol.rotation.set(0, 0, 0); tol.position.y = .95; stopVerandering(); } }
  function stap(dt) {
    dt = Math.min(dt, .05); tijd += dt; zwart += klem(zwartNaar - zwart, -dt * 4.5, dt * 4.5); if (!fig) return; let om = houder.position;
    if (modus === 'spel') { om = spel.stap(dt, { ...invoer(), tik, vast }); if (spel.knop !== undefined && $('.pl-groot').hidden) { const k = spel.knop || ''; if ($('.pl-spring').hidden === !!k) $('.pl-spring').hidden = !k; if (k) zeg('.pl-spring', k); } } else if (modus === 'loop') loop(dt); else if (modus === 'wordt') { P.y = Math.max(0, grond.hoogte(P.x, P.z)); houder.position.set(P.x, P.y, P.z); houder.rotation.y = wordt && wordt.soort === 'aan' ? P.yaw + Math.PI : P.yaw; veranderStap(dt); } else { if (modus === 'kleed') { P.y = .18; houder.position.set(P.x, P.y, P.z); houder.rotation.y = P.yaw; tol.rotation.set(0, 0, 0); if (proef && tab === 'spoor' || tab === 'spoor') spoor(dt, P.x, P.y + .3, P.z, 1.5); } if (wordt) veranderStap(dt); else fig.stap(dt, 'wacht', 0); }
    tik = false; if (krul) krul.userData.stap(dt); if (hoed && hoed.userData.stap) hoed.userData.stap(tijd); wereld.stap(dt, om);
    const h = modus === 'spel' ? (spel.vloer !== undefined ? spel.vloer : spelId === 'sumo' ? W.ARENA.y : spelId === 'vuur' ? W.VUURPLEK.y : -99) : modus === 'kleed' ? .19 : grond.hoogte(P.x, P.z), a = houder.position.y - h, v = wereld.voet; v.visible = h > -90 && a > -.3 && a < 9 && modus !== 'wissel'; if (v.visible) { const f = klem(1 - a / 7, .3, 1) * 2; v.position.set(houder.position.x, h + .04, houder.position.z); v.scale.set(f, 1, f); }
    if ((sfeer -= dt) <= 0 && modus !== 'spel') { sfeer = .62; if ((sfeerN * 7) % 5 < 3) geluid.sfeer(sfeerN); sfeerN++; }
    if (hint > 0 && (hint -= dt) <= 0) $('.pl-hint').classList.add('weg');
  }
  const teken = (dt = 0) => { if (dicht || !fig || !(modus === 'spel' ? spel : true)) return; if (modus !== 'wissel' || !dt) beeldhoek(dt); wereld.teken(zwart); };

  /* ---------- beeldlus. Haalt de telefoon het niet, dan stap voor stap minder mooi ---------- */
  let kw = kwaliteit ?? klem(spaar.kw ?? 3, 0, 3), raf = 0, vorig = 0, traag = .016, beelden = 0; const ratio = () => Math.min(devicePixelRatio, [1, 1.4, 1.5, 2][kw]);
  function maat() { const b = el.clientWidth || 1, h = el.clientHeight || 1; breed = b > h; r.setPixelRatio(ratio()); r.setSize(b, h, false); wereld.maat(b, h, ratio()); cam.aspect = b / h; cam.updateProjectionMatrix(); if (stick.id === null) stickRust(); }
  function beeld(t) { raf = requestAnimationFrame(beeld); const dt = (t - vorig) / 1000; vorig = t; if (dt <= 0) return; if (dt < .2 && ++beelden > 50) { traag = traag * .96 + dt * .04; if (traag > .0245 && kw > 0) { kw--; beelden = 0; traag = .016; wereld.kwaliteit(kw); maat(); bewaar({ kw }); } } stap(dt); teken(Math.min(dt, .05)); }

  /* ---------- bediening ---------- */
  const st = $('.pl-stick'), knop = st.firstElementChild, sp = $('.pl-spring');
  function stickRust() { stick.id = null; stick.x = stick.y = 0; st.classList.remove('vast'); st.style.left = `calc(var(--l) + 78px)`; st.style.top = `calc(100% - var(--o) - 78px)`; knop.style.transform = ''; }
  el.addEventListener('pointerdown', (e) => { geluid.wek(); if (e.target.closest('button,input,summary,.pl-vak,.pl-kaart,.pl-vang')) return; if (modus === 'wordt') { if (wordt && wordt.t > .3) stopVerandering(); return; } if (modus === 'kleed') { if (!e.target.closest('.pl-kleed')) { draai.id = e.pointerId; draai.x = e.clientX; } return; } if (!$('.pl-groot').hidden) return; e.preventDefault(); const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (modus === 'spel' && spel.stick === false) { if (spel.tikOp) spel.tikOp(x / b.width * 2 - 1, 1 - y / b.height * 2); return; }
    if (stick.id === null && x < b.width * (modus === 'spel' ? .62 : .5) && y > b.height * .35) { stick.id = e.pointerId; stick.bx = klem(x, 66, b.width); stick.by = klem(y, 0, b.height - 66); st.style.left = stick.bx + 'px'; st.style.top = stick.by + 'px'; st.classList.add('vast'); schuif(x, y); if (hint > 0) hint = Math.min(hint, 2.5); } else if (draai.id === null) { draai.id = e.pointerId; draai.x = e.clientX; draai.y = e.clientY; } });
  function schuif(x, y) { const dx = x - stick.bx, dy = y - stick.by, l = Math.hypot(dx, dy), m = Math.min(l, 48); stick.x = l ? dx / l * m / 48 : 0; stick.y = l ? -dy / l * m / 48 : 0; knop.style.transform = `translate(${stick.x * 48}px,${-stick.y * 48}px)`; }
  addEventListener('pointermove', beweeg); addEventListener('pointerup', los); addEventListener('pointercancel', los);
  function beweeg(e) { if (e.pointerId === stick.id) { const b = el.getBoundingClientRect(); schuif(e.clientX - b.left, e.clientY - b.top); } else if (e.pointerId === draai.id) { const dx = e.clientX - draai.x, dy = e.clientY - draai.y; draai.x = e.clientX; draai.y = e.clientY; if (modus === 'kleed') kyaw -= dx * .011; else { cy -= dx * .0065; cp = klem(cp + dy * .0045, -.28, 1.05); sinds = 0; } } }
  function los(e) { if (e.pointerId === stick.id) stickRust(); if (e.pointerId === draai.id) draai.id = null; if (e.pointerId === sp.dataset.id * 1) { vast = false; sp.classList.remove('in'); delete sp.dataset.id; } }
  sp.addEventListener('pointerdown', (e) => { e.preventDefault(); geluid.wek(); tik = vast = true; sp.dataset.id = e.pointerId; sp.classList.add('in'); });
  sp.addEventListener('click', (e) => { if (e.detail === 0) tik = true; });   // toetsenbord of voorleeshulp
  const kd = (e) => { if (e.target.closest && e.target.closest('input')) return; const k = e.key.toLowerCase(); if (k === 'escape') return $('[data-dicht]').click(); if (e.target.closest && e.target.closest('button') && (k === ' ' || k === 'enter')) return; if (k === ' ') { e.preventDefault(); if (!e.repeat) tik = true; vast = true; } else if (k === 'enter') { if (kaart && !kaart.dicht) speel(kaart.id); } else { if (k.startsWith('arrow')) e.preventDefault(); toets.add(k); } }, ku = (e) => { const k = e.key.toLowerCase(); if (k === ' ') vast = false; toets.delete(k); }, leeg = () => { toets.clear(); vast = false; stickRust(); draai.id = null; };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', leeg); addEventListener('resize', maat);
  el.addEventListener('touchmove', (e) => { if (!e.target.closest('.pl-lijst,.pl-tabs,.pl-keuze,.pl-vak,.pl-rol')) e.preventDefault(); }, { passive: false }); el.addEventListener('contextmenu', (e) => e.preventDefault());
  $('.pl-kaart button').onclick = () => { geluid.wek(); if (kaart) speel(kaart.id); }; $('.pl-groot .pl-lijst').onclick = (e) => { const b = e.target.closest('[data-speel]'); if (b) { geluid.wek(); speel(b.dataset.speel); } };
  $('[data-lijst]').onclick = () => { geluid.wek(); if (modus === 'loop') lijst(); }; $('[data-kleed]').onclick = () => { geluid.wek(); if (modus === 'loop') kleedkamer(); };
  $('[data-geluid]').innerHTML = LUID(geluid.stil); $('[data-geluid]').onclick = (e) => { e.currentTarget.innerHTML = LUID(geluid.wissel()); geluid.wek(); };
  $('[data-dicht]').onclick = () => { if (modus === 'spel') terug(); else if (modus === 'kleed') kleedUit(); else if (modus === 'lijst') { modus = 'loop'; vensterWeg(); } else if (modus === 'loop') vertrek(); else if (modus === 'wordt') sluit(); };

  function sluit(stilletjes = false) {
    if (dicht) return; dicht = true; wissel++; cancelAnimationFrame(raf); clearTimeout(roepKlok); stopVerandering(); removeEventListener('pointermove', beweeg); removeEventListener('pointerup', los); removeEventListener('pointercancel', los); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', leeg); removeEventListener('resize', maat);
    if (spel) spel.opruimen(); geluid.dicht(); el.remove(); const w = new Set(); scene.traverse((o) => { if (o.geometry) w.add(o.geometry); if (o.material) [].concat(o.material).forEach((m) => w.add(m)); if (o.isInstancedMesh) w.add(o); }); if (scene.environment) w.add(scene.environment); w.forEach((o) => o.dispose()); wereld.opruimen(); if (fig) fig.opruimen(); r.dispose(); r.forceContextLoss(); if (!stilletjes && klaar) klaar();   // iOS geeft maar een paar 3D-schermen tegelijk
  }
  r.domElement.addEventListener('webglcontextlost', () => { if (!dicht) sluit(); }, { once: true });

  if (vanaf === 'sprint' && spaar.sprintVan !== undefined) { const n = sleutels - spaar.sprintVan; bewaar({ sprintVan: undefined }); if (n > 0) { sleutels -= n; const op = verdien(n); if (op) setTimeout(() => dicht || roep(`Niveau ${niveau()}!`, 1500), 900); } }
  toonGeld(); toonNiv(); stickRust(); if (kw < 3) wereld.kwaliteit(kw); else zon.castShadow = true;
  try { await word(spaar.wie); } catch (e) { sluit(true); throw e; } if (dicht) return null; if (!vanaf && intro) { fig.pak.visible = true; await aankomst(); if (dicht) return null; }
  maat(); knoppenAan(); stap(.001); if (wordt) { fig.pak.visible = true; teken(); fig.pak.visible = false; } teken(); $('.pl-laad').classList.add('weg');
  function uitleg() { if (spaar.geleerd) return; $('.pl-hint').textContent = 'Sleep links om te lopen, rechts om rond te kijken. Houd Spring vast om te zweven.'; $('.pl-hint').classList.remove('weg'); hint = 9; bewaar({ geleerd: true }); } if (!wordt) uitleg();
  if (lus) { vorig = performance.now(); raf = requestAnimationFrame(beeld); }
  // voor testen zonder beeldlus
  return { get spel() { return spel; }, stap, teken, speel, terug, kleedkamer, sluit, maat, P, cam, zet: (o) => { if (o.cy !== undefined) cy = o.cy; if (o.cp !== undefined) cp = o.cp; if (o.stick) Object.assign(stick, o.stick); if (o.tik) tik = true; if (o.vast !== undefined) vast = o.vast; if (o.kyaw !== undefined) kyaw = o.kyaw; if (o.tab) { tab = o.tab; toonKleed(); } }, staat: () => ({ modus, spelId, sleutels, kaart: kaart && kaart.id, wie, grond: P.grond, zweef, spel: spel && spel.staat() }), band: (b) => { spaar.band = b; return speel('sumo'); }, info: () => r.info };
}

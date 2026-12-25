// Bordspellen: Vier op een rij, Ganzenbord, Zeeslag, Kikkerdam en het kaartspel Drakenstapel, alles achter één poort. Hier staat wat ze delen: het menu, de spelers, de naambordjes, de camera en het einde.
// Elk bordspel is een eigen bestand (plein-bord-<id>.js) met maak(B). Dat geeft { stap(dt, inv), begin(), doe(wie, zet), beeld(), staat(), opruimen(), knop } terug.
// Elke zet is een klein los object en gaat door B.zet(). Met twee telefoons (ctx.samen) gaat hij genummerd over de lijn, en opnieuw tot de ander hem bevestigt.
// Een bord heeft wacht = true zolang het op een zet van B.beurt wacht. doe() controleert elke zet zelf en geeft false als hij niet mag.
// Verder spelen na een onderbreking: elk moment dat er op een zet gewacht wordt roept het bord B.rust(), en foto() geeft dan de stand als gewoon object. herstel(foto, beurt, eigen) zet hem terug, wissel(foto) (los geëxporteerd) draait de twee spelers om.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url));
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, na = (k, dt) => 1 - Math.exp(-dt * k), hoekjes = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const veilig = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const PLEK = { x: -250, y: 10, z: 120 };   // eigen plek, los van het eiland
export const WIE = [0xff5a2a, 0x35a8ff, 0xffc93c], HEX = ['#ff7a55', '#62b8ff', '#ffd35a'];
const SVG = (d) => `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">${d}</svg>`, ST = (x, y, k, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}"/>`;
const SPEL = {
  vier: { naam: 'Vier op een rij', kort: 'Vier op een rij', wat: 'Maak een rij van vier munten: recht, omhoog of schuin.', icoon: SVG('<rect x="3" y="5" width="42" height="38" rx="7" fill="#2b4a94"/>' + [[12, 34, 1], [24, 34, 0], [36, 34, 0], [12, 23, 0], [24, 23, 1], [36, 23, 0], [12, 13, 2], [24, 13, 2], [36, 13, 1]].map(([x, y, k]) => ST(x, y, ['#62b8ff', '#ff7a55', '#141a3d'][k], 4.6)).join('')) },
  gans: { naam: 'Ganzenbord met draken', kort: 'Ganzenbord', wat: 'Wie staat als eerste bij de schat, boven op de berg?', icoon: SVG('<path d="M24 24c0-3 5-3 5 1s-6 7-11 3-3-14 6-15 17 6 15 16-13 14-22 10S4 24 8 14" fill="none" stroke="#ffd35a" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="4.5 7"/>' + ST(24, 24, '#ff7a55', 4.5)) },
  zee: { naam: 'Zeeslag', kort: 'Zeeslag', wat: 'Zoek de drakenboten van de ander en schiet ze tot zinken.', icoon: SVG('<path d="M7 27h34l-6 11H13z" fill="#c23a2a"/><path d="M23 6v19H10C12 17 17 10 23 6zM26 10c6 3 10 9 11 15H26z" fill="#ffd9a0"/><path d="M3 42c4-3 7-3 10.5 0s7 3 10.5 0 7-3 10.5 0 7 3 10.5 0" fill="none" stroke="#62b8ff" stroke-width="3.5" stroke-linecap="round"/>') },
  kaart: { naam: 'Drakenstapel', kort: 'Drakenstapel', wat: 'Kaartspel: leg stapels van 1 tot 12. Wie zijn eigen stapel als eerste kwijt is, wint.', icoon: SVG('<rect x="5" y="9" width="21" height="31" rx="4" fill="#a3211c" stroke="#e8a93c" stroke-width="2" transform="rotate(-12 15 24)"/><rect x="20" y="8" width="22" height="32" rx="4" fill="#fff1d6" stroke="#e8a93c" stroke-width="2" transform="rotate(7 31 24)"/><text x="31" y="31" font-size="19" font-weight="800" text-anchor="middle" fill="#d2461c" font-family="sans-serif" transform="rotate(7 31 24)">7</text>') },
  dam: { naam: 'Kikkerdam', kort: 'Kikkerdam', wat: 'Dammen met kikkers. Spring over de kikkers van de ander, dan zijn ze weg.', icoon: SVG('<path d="M24 29 41 22A19 11 0 1 1 33 19z" fill="#2f9a5a"/><ellipse cx="24" cy="26" rx="13" ry="9" fill="#ff7a55"/><circle cx="17" cy="15" r="6" fill="#ff7a55"/><circle cx="31" cy="15" r="6" fill="#ff7a55"/><circle cx="17" cy="14.5" r="3.8" fill="#fff"/><circle cx="31" cy="14.5" r="3.8" fill="#fff"/><circle cx="17.5" cy="15" r="2" fill="#1a1030"/><circle cx="30.5" cy="15" r="2" fill="#1a1030"/><path d="M17 27c4 3.5 10 3.5 14 0" fill="none" stroke="#7a1c10" stroke-width="2.2" stroke-linecap="round"/>') }
};
const SLIM = ['Makkelijk', 'Gewoon', 'Moeilijk'];

const CSS = `.bo-stand{position:absolute;left:var(--l);right:var(--r);top:calc(64px + env(safe-area-inset-top));display:flex;justify-content:space-between;gap:7px}
.bo-stand span{display:flex;align-items:center;gap:8px;min-width:0;height:40px;padding:0 13px 0 11px;border-radius:20px;background:linear-gradient(#252a62f2,#101338f5);border:2px solid transparent;opacity:.7;transition:opacity .2s,border-color .2s}
.bo-stand span:before{content:"";flex:none;width:12px;height:12px;border-radius:50%;background:var(--w)}.bo-stand span.nu{opacity:1;border-color:var(--w);box-shadow:0 0 16px -3px var(--w)}
.bo-stand b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bo-stand i{flex:none;white-space:nowrap;font-style:normal;font-weight:800;color:#ffd34a;font-variant-numeric:tabular-nums}
.bo-zin{position:absolute;left:14px;right:14px;margin:0 auto;width:fit-content;top:calc(112px + env(safe-area-inset-top));padding:8px 16px;border-radius:16px;background:linear-gradient(#252a62e6,#101338eb);text-align:center;font-weight:700;font-size:16px;line-height:1.3;text-wrap:balance}
.bo-zin:empty{display:none}
.bo-soort{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0 10px}.plein .bo-soort button{min-height:62px;padding:6px 8px;border-radius:18px;background:#ffffff14;border:2px solid transparent;display:flex;align-items:center;gap:9px;text-align:left;font-weight:700;font-size:15px;line-height:1.15}.bo-soort svg{flex:none}
.plein:has(.bo) .pl-groot .pl-acts{flex-wrap:wrap}.plein:has(.bo) .pl-groot .pl-acts button{flex:1 1 40%}.plein:has(.bo) .pl-groot .pl-acts .pl-ja{flex-basis:100%;order:-1}
.bo-rij{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:7px;margin-bottom:9px}.plein .bo-rij button{min-height:46px;padding:3px 6px;border-radius:13px;background:#ffffff14;border:2px solid transparent;font-weight:600;font-size:15px;line-height:1.15}.plein .bo-menu [aria-pressed=true]{border-color:#ffc93c;background:#ffc93c24}
.bo .pl-vak{max-height:calc(100% - 82px - env(safe-area-inset-top));overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}.plein .bo-menu [data-start]{position:sticky;bottom:0;z-index:1}.bo-menu>*{flex:none}.bo-menu>p{min-height:44px;margin:0 0 8px!important;font-size:15px}.bo-naam{display:grid;gap:8px;margin-bottom:12px}.bo-naam label{display:flex;align-items:center;gap:12px}.bo-naam label:before{content:"";flex:none;width:16px;height:16px;border-radius:50%;background:var(--w)}
.bo-naam input{flex:1;min-width:0;height:46px;padding:0 14px;border-radius:14px;border:2px solid var(--w);background:#ffffff14;color:#fff;font:600 17px/1 inherit;font-family:inherit;user-select:text;-webkit-user-select:text}.bo-naam input::placeholder{color:#b5bae0}
.plein .bo-menu .pl-ja,.plein .bo-kaart .pl-ja{width:100%}.bo-kaart{text-align:center}.bo-kaart p{margin:6px 0 14px;color:#d3d7f2}.bo-dicht{position:absolute;inset:0;background:#0b0e2cf5;pointer-events:auto}
.plein .bo-soort button:last-child:nth-child(odd){grid-column:1/-1;justify-content:center}.bo-soort small{display:block;color:#ffd34a;font-size:12px;letter-spacing:1px;line-height:1.2}.bo-rij small{color:#ffd34a;font-size:13px}.bo-twee{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.bo-snel{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:7px 16px;border-radius:16px;background:#101338d9;color:#ffd34a;font-weight:800;opacity:0;transition:opacity .15s}.bo-snel.aan{opacity:1}
@media (max-height:740px){.plein .bo-soort button{min-height:48px}.bo-soort{margin:8px 0 6px}.bo-soort svg{height:30px;width:30px}.bo-menu>p{min-height:0}.bo-rij{margin-bottom:6px}.bo-naam{gap:6px;margin-bottom:8px}.bo-naam input{height:42px}}
@media (min-aspect-ratio:1/1){.bo-stand{top:calc(12px + env(safe-area-inset-top));left:calc(var(--l) + 104px);right:calc(var(--r) + 112px);justify-content:center}.bo-zin{top:calc(60px + env(safe-area-inset-top))}.bo .pl-vak{left:auto;right:var(--r);transform:none;width:min(430px,54%);max-height:calc(100% - 76px);overflow-y:auto;padding:12px 16px;touch-action:pan-y}.bo-soort{margin:8px 0 6px}.plein .bo-soort button{min-height:48px;font-size:14px}.bo-soort svg{height:30px;width:30px}.bo-menu>p{min-height:0;margin:0 0 6px!important}.bo-rij{margin-bottom:6px}.bo-naam{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.bo-naam label{gap:6px}.bo-naam label:before{width:10px;height:10px}.bo-naam input{padding:0 9px;height:42px;font-size:16px}}
@media (min-aspect-ratio:1/1) and (max-height:480px){.bo-menu h2{display:none}.bo-soort{grid-template-columns:repeat(5,minmax(0,1fr));margin-top:0}.plein .bo-soort button:last-child:nth-child(odd){grid-column:auto}.plein .bo-soort button{flex-direction:column;justify-content:center;gap:3px;min-height:64px;padding:5px 2px;font-size:12px;text-align:center}}`;

let laatst = null, begint = 1;   // vorige keuze, zodat 'Nog een keer' meteen begint, en wie er begon

export async function bordspellen(ctx) {
  const { THREE, S, scene, cam, wereld, geluid, houder, tol, fig } = ctx, groep = new THREE.Group(), weg = [], vast = (x) => { weg.push(x); return x; }; groep.position.set(PLEK.x, PLEK.y, PLEK.z); scene.add(groep);
  const el = document.createElement('div'); el.className = 'pl-eigen bo'; el.innerHTML = '<div class="pl-vang" style="position:absolute;inset:0;touch-action:none"></div><div class="bo-stand"></div><div class="bo-zin" role="status"></div><div class="bo-snel" aria-hidden="true">Sneller</div><div class="bo-kast"></div>'; ctx.eigen().innerHTML = `<style>${CSS}</style>`; ctx.eigen().append(el); const $ = (s) => el.querySelector(s), kast = $('.bo-kast');
  const o3 = new THREE.Object3D(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), ray = new THREE.Raycaster(); fig.pak.rotation.y = 0;
  let bord = null, bordId = '', opzet = null, bezig = false, over = false, dood = false, schok = 0, tijd = 0, wachtlijst = [], beurt = -1; const lijn = ctx.samen || null, ik = lijn ? (lijn.ik ? 1 : 0) : 0;

  /* ---------- spelers ---------- */
  const sp = [], speler = (h, t, f, los) => { const q = { h, t, f, los, i: sp.length, naam: '', bot: false, punten: '', x: 0, y: 0, z: 0, yaw: 0, kijk: 0, doe: 'wacht', bek: 0, spring: null, land: 0, zicht: true }; sp.push(q); return q; };
  if (ik) { const f = await ctx.tweede(), h = new THREE.Group(), t = new THREE.Group(); t.position.y = .95; f.pak.position.y = -.95; t.add(f.pak); h.add(t); scene.add(h); speler(h, t, f, true); }
  speler(houder, tol, fig, false);
  async function erbij(n) { while (sp.length < n) { let f; if (sp.length === 1) f = await ctx.tweede(); else { const { PERSONAGES } = await haal('./personages.js'), bol = ctx.spaar.wie === 'bolletje'; f = await PERSONAGES[bol ? 'draak' : 'bolletje'].laad(THREE); if (bol && f.pas) f.pas({ huid: 'goud' }, true); } if (dood) return f.opruimen(); const h = new THREE.Group(), t = new THREE.Group(); t.position.y = .95; f.pak.position.y = -.95; t.add(f.pak); h.add(t); scene.add(h); speler(h, t, f, true); } }
  // spring in een boog naar een plek (hoog = extra hoogte), daarna klaar()
  const naar = (q, x, y, z, d = .5, hoog = 1, klaar = null) => { q.spring = { ax: q.x, ay: q.y, az: q.z, bx: x, by: y, bz: z, t: 0, d, hoog, klaar }; geluid.sprong(); }, zet0 = (q, x, y, z, yaw = 0) => { Object.assign(q, { x, y, z, yaw, kijk: yaw, spring: null, land: 0, doe: 'wacht' }); };
  function spelers(dt) { for (const q of sp) {
    q.h.visible = q.zicht; if (!q.zicht) continue; q.bek = Math.max(0, q.bek - dt);
    if (q.spring) { const s = q.spring; s.t = Math.min(1, s.t + dt / s.d); q.x = lerp(s.ax, s.bx, s.t); q.z = lerp(s.az, s.bz, s.t); q.y = lerp(s.ay, s.by, s.t) + s.hoog * 4 * s.t * (1 - s.t); if (Math.hypot(s.bx - s.ax, s.bz - s.az) > .3 && !s.recht) q.yaw += hoekjes(Math.atan2(s.bx - s.ax, s.bz - s.az) - q.yaw) * na(14, dt); if (s.t >= 1) { q.spring = null; if (!q.zweef) { q.land = 1; geluid.land(); B.vonk(6, q.x, q.y + .08, q.z, { kleur: 0xffe0b0, spreid: 2, op: 1, zw: 4, maat: .07 }); } if (s.klaar) s.klaar(); } }
    else q.yaw += hoekjes(q.kijk - q.yaw) * na(8, dt);
    q.land = Math.max(0, q.land - dt * 5); const pl = Math.sin(q.land * Math.PI) * .13, zw = q.zweef && !q.spring ? .07 * Math.sin(tijd * 3) : 0; q.t.scale.set(1 + pl * .6, 1 - pl, 1 + pl * .6); q.h.position.set(PLEK.x + q.x, PLEK.y + q.y - pl * .9 + zw, PLEK.z + q.z); q.h.rotation.y = q.yaw; q.f.stap(dt, q.spring || q.zweef ? (q.pose || 'sprong') : q.doe, 0, q.bek > 0); } }

  /* ---------- camera: kijkt in een vaste richting en gaat net zo ver weg tot alle punten in het vrije deel van het scherm passen ---------- */
  const cu = { p: new THREE.Vector3(), q: new THREE.Quaternion(), eerst: true, fov: 38 }, mz = new THREE.Matrix4();
  function kader({ punten, laag = .1, draai = 0, fov = 38, boven = 118, onder = 20, zij = 10 }) {
    const b = el.clientWidth || 1, h = el.clientHeight || 1, fy = Math.tan(fov * Math.PI / 360), fx = fy * b / h, ch = Math.cos(laag), F = t1.set(-Math.sin(draai) * ch, -Math.sin(laag), -Math.cos(draai) * ch).clone(), R = new THREE.Vector3(Math.cos(draai), 0, -Math.sin(draai)), U = new THREE.Vector3().crossVectors(R, F), P = punten.map((p) => { t2.set(...p); return [t2.dot(R), t2.dot(U), t2.dot(F)]; });
    if (b > h) boven = Math.min(boven, 62); const L = -1 + 2 * zij / b, Re = 1 - 2 * zij / b, T = 1 - 2 * boven / h, O = -1 + 2 * onder / h, past = (d) => { let a0 = -1e9, a1 = 1e9, b0 = -1e9, b1 = 1e9; for (const [x, y, z] of P) { const w = z + d; if (w < .5) return null; a0 = Math.max(a0, x - Re * fx * w); a1 = Math.min(a1, x - L * fx * w); b0 = Math.max(b0, y - T * fy * w); b1 = Math.min(b1, y - O * fy * w); } return a0 <= a1 && b0 <= b1 ? [(a0 + a1) / 2, (b0 + b1) / 2] : null; };
    let lo = -40, hi = 160; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (past(m)) hi = m; else lo = m; } const m = past(hi) || [0, 0]; return { p: new THREE.Vector3().addScaledVector(R, m[0]).addScaledVector(U, m[1]).addScaledVector(F, -hi), q: new THREE.Quaternion().setFromRotationMatrix(mz.makeBasis(R, U, F.clone().negate())), fov };
  }
  // zelfde uitkomst zolang het scherm en de naam van het beeld niet veranderen
  let kSleutel = '', kUit = null; function doelBeeld() { const w = bord.beeld(tijd); if (w.p) return w; const s = w.naam + '|' + el.clientWidth + 'x' + el.clientHeight; if (s !== kSleutel) { kSleutel = s; kUit = kader(w); kUit.snel = w.snel; } return kUit; }
  function camera(dt) { const d = doelBeeld(), k = dt && !cu.eerst ? na(d.snel || 3.2, dt) : 1; cu.eerst = false; cu.p.lerp(d.p, k); cu.q.slerp(d.q, k); cu.fov += (d.fov - cu.fov) * k; cam.position.copy(cu.p).add(groep.position); cam.position.x += Math.sin(tijd * 83) * schok * schok * .09; cam.position.y += Math.sin(tijd * 67) * schok * schok * .09; cam.quaternion.copy(cu.q); cam.updateMatrixWorld(); if (bord.naCamera) bord.naCamera(cam, cu.fov); return cu.fov; }

  /* ---------- vingers ---------- */
  const vang = $('.pl-vang'); let vinger = null, greep = null, spoelT = 0, duim = false; vang.style.pointerEvents = 'auto';
  // duurt de beurt van een ander of het lopen te lang: tik of houd vast, dan gaat het drie keer zo snel
  const saai = () => bezig && !over && !!bord && bord.spoel !== false && !kast.firstChild && !(bord.wacht && B.aan(beurt));
  const mik = (e) => { const b = vang.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; };
  vang.addEventListener('pointerdown', (e) => { geluid.wek(); if (saai()) { duim = true; spoelT = .5; } if (vinger !== null || !greep || over) return; e.preventDefault(); vinger = e.pointerId; try { vang.setPointerCapture(e.pointerId); } catch (x) { /* mag */ } if (greep.neer) greep.neer(...mik(e)); });
  vang.addEventListener('pointermove', (e) => { if (greep && !over && (e.pointerId === vinger || (vinger === null && e.pointerType === 'mouse' && greep.zweef))) greep.schuif && greep.schuif(...mik(e)); });
  vang.addEventListener('pointerup', (e) => { duim = false; if (e.pointerId !== vinger) return; vinger = null; if (greep && greep.los && !over) greep.los(...mik(e)); }); vang.addEventListener('pointercancel', (e) => { duim = false; if (e.pointerId !== vinger) return; vinger = null; if (greep && greep.weg) greep.weg(); });

  /* ---------- wat de spellen gebruiken ---------- */
  const B = {
    ctx, THREE, S, K: S.K, groep, vast, sp, naar, zet0, kader, el, kast, geluid, WIE, HEX, PLEK, haal,
    get opzet() { return opzet; }, get over() { return over; }, get tijd() { return tijd; }, get beurt() { return beurt; }, get zaad() { return zaad; }, get breed() { return ctx.breed(); }, get hoogte() { return el.clientHeight || 1; },
    vonk: (n, x, y, z, o) => wereld.vonk(n, PLEK.x + x, PLEK.y + y, PLEK.z + z, o), schud: (k) => { schok = Math.max(schok, k); },
    inst: (g, m, n, sch = false) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = sch; q.receiveShadow = sch; q.count = n; groep.add(q); weg.push(q); return q; },
    // decor uit een bouwer: alles wordt bij het opruimen weggegooid
    decor: (b, geenSchaduw = ['rots', 'blad', 'stof']) => { const g = b.klaar(); g.traverse((m) => { if (!m.isMesh) return; if (geenSchaduw.includes(m.name)) m.castShadow = false; weg.push(m.geometry); if (m.isInstancedMesh) weg.push(m); }); groep.add(g); return g; },
    // één vorm per soort uit een bouwer, voor instanced dingen: { lak: geo, licht: geo }
    vormen: (f) => { const b = S.bouwer(); f(b.leg, b); const uit = {}; b.klaar().children.forEach((m) => { uit[m.name] = vast(m.geometry); }); return uit; },
    mat: (soort, meer = {}) => vast(soort === 'licht' ? new THREE.MeshBasicMaterial({ vertexColors: true, ...meer }) : S.mat(soort, { vertexColors: true, ...meer })),
    straal: (nx, ny, n, d) => { ray.setFromCamera({ x: nx, y: ny }, cam); const r = ray.ray, o = r.origin.clone().sub(groep.position), k = r.direction.dot(t1.set(...n)); if (Math.abs(k) < 1e-5) return null; const s = (d - o.dot(t1)) / k; return s > 0 ? o.addScaledVector(r.direction, s) : null; },
    vang: (g) => { greep = g; vinger = null; }, zin: (t) => { const e = $('.bo-zin'); if (e.textContent !== t) e.textContent = t; }, na: (s, f) => { wachtlijst.push([s, f]); },
    naam: (i) => sp[i].naam, ik, lijn, aan: (i) => !sp[i].bot && !sp[i].ver, wieZin: (i) => (!opzet.samen || lijn) && i === ik ? 'Jij bent aan de beurt.' : `${sp[i].naam} is aan de beurt.`,
    beurtVoor: (i) => { beurt = i; stand(); }, stand, rust, zet: (z) => { if (over || !bord) return; if (lijn) stuur({ t: 'zet', z }); voer(z); }, stuur: (d) => lijn && stuur(d),
    // korte kaart onderin met één knop
    kaart: (kop, tekst, knop, doe, dicht = false) => { kast.innerHTML = `${dicht ? '<div class="bo-dicht"></div>' : ''}<div class="pl-vak bo-kaart"><h2>${veilig(kop)}</h2><p>${veilig(tekst)}</p><button type="button" class="pl-ja">${veilig(knop)}</button></div>`; kast.querySelector('button').onclick = () => { geluid.wek(); geluid.tik(); kast.innerHTML = ''; doe(); }; }, vraag,
    // w = nummer van de winnaar, of -1 bij gelijkspel
    einde: (w, tekst, wacht = 2600) => {
      if (over) return; over = true; bewaarPotje(null); beurt = w; B.zin(''); kast.innerHTML = ''; stand(); const ikWin = w === ik, solo = !opzet.samen; if (w >= 0) { laatst.stand[w]++; stand(); } sp.forEach((q, i) => { q.doe = w < 0 ? 'wacht' : i === w ? 'juich' : 'sip'; });
      if (w >= 0 && (ikWin || !solo && !lijn)) geluid.record(); else if (w >= 0) geluid.weg(); const g = { ...(ctx.spaar.bord || {}) }; let ster = ''; if (solo && ikWin) { g[bordId] = (g[bordId] || 0) + 1; const was = (g.ster || {})[bordId] || 0, bit = bordId === 'gans' ? 1 : 1 << opzet.slim; if (!(was & bit)) { g.ster = { ...g.ster, [bordId]: was | bit }; ster = bordId === 'gans' ? ' Je hebt een ster!' : ` Je hebt de ster voor ${SLIM[opzet.slim].toLowerCase()}!`; } ctx.bewaar({ bord: g }); }
      const kop = w < 0 ? 'Gelijkspel!' : solo || lijn ? (ikWin ? 'Gewonnen!' : `${sp[w].naam} wint`) : `${sp[w].naam} wint!`; ctx.roep(kop, 1700);
      const st = laatst.stand.slice(0, opzet.aantal), reeks = st.reduce((a, b) => a + b, 0) > 1 ? ` Stand: ${st.map((n, i) => `${sp[i].naam} ${n}`).join(', ')}.` : '';
      ctx.klaar({ kop, tekst: tekst + ster + reeks, sleutels: solo ? (w < 0 ? 14 : ikWin ? [18, 28, 40][opzet.slim] : 8) : 15, gewonnen: ikWin, wacht, ook: lijn ? null : ['Ander spel', () => { laatst = null; }] });
    }
  };
  // een korte vraag onderin met twee knoppen
  function vraag(kop, tekst, [nee, doeNee], [ja, doeJa]) { kast.innerHTML = `<div class="pl-vak bo-kaart"><h2>${veilig(kop)}</h2><p>${veilig(tekst)}</p><div class="bo-twee"><button type="button" class="pl-nee">${veilig(nee)}</button><button type="button" class="pl-ja">${veilig(ja)}</button></div></div>`; const [a, b] = kast.querySelectorAll('button'), k = (f) => () => { geluid.wek(); geluid.tik(); kast.innerHTML = ''; f(); }; a.onclick = k(doeNee); b.onclick = k(doeJa); }

  /* ---------- een potje dat niet af is bewaren: één tegen de computer of op één telefoon, één met twee telefoons ---------- */
  let gezet = 0, heb = null; const laatje = lijn ? 'lijn' : 'solo', bewaarPotje = (p) => { const l = ctx.spaar.bordPotje || {}; if (p || l[laatje]) ctx.bewaar({ bordPotje: { ...l, [laatje]: p } }); };
  const potje = () => { const p = (ctx.spaar.bordPotje || {})[laatje]; return p && p.o && p.f && Object.hasOwn(SPEL, p.o.spel) && Date.now() - p.om < 12096e5 ? p : null; };
  function voer(z) { if (bord.doe(beurt, z) !== false) gezet++; }
  function rust() { if (over || !gezet || !bord.foto) return; bewaarPotje({ o: opzet, beurt, zaad, ik, stand: laatst.stand, om: Date.now(), f: bord.foto() }); }
  // stond ik toen op de andere plek (nu vraagt de ander), dan draaien de spelers om
  async function recht(p) { if (p.ik === ik) return p; const m = await haal(`./plein-bord-${p.o.spel}.js`); return { ...p, ik, beurt: 1 - p.beurt, stand: [p.stand[1], p.stand[0], 0], f: m.wissel(p.f) }; }
  async function verder() { const p = await recht(potje()); if (dood) return; laatst = { o: p.o, stand: p.stand || [0, 0, 0], t: 0 }; await begin(p.o, p.beurt, p.zaad, p); }
  // twee telefoons: alleen verder als allebei hetzelfde potje nog hebben
  const kanVerder = () => { const p = potje(); return p && (!lijn || ik === 0 && heb && heb.zaad === p.zaad && heb.ik === 1 - p.ik) ? p : null; };
  function opening() { const p = kanVerder(); if (!p) return menu(); vraag(`Verder met ${SPEL[p.o.spel].kort}?`, lijn ? `Jullie potje staat er nog precies zo.` : 'Je potje staat er nog precies zo.', ['Nieuw spel', menu], ['Verder', verder]); }
  function stand() { const e = $('.bo-stand'); if (!opzet || !bezig) { e.innerHTML = ''; return; } e.innerHTML = sp.slice(0, opzet.aantal).map((q, i) => `<span style="--w:${HEX[i]}" class="${i === beurt ? 'nu' : ''}"><b>${veilig(q.naam)}</b>${q.punten !== '' ? `<i>${q.punten}</i>` : ''}</span>`).join(''); }

  /* ---------- twee telefoons: genummerde berichten, opnieuw sturen tot ze bevestigd zijn ---------- */
  let uitN = 0, inN = 0, sein = 0; const uit = [], binnen = [], vroeg = new Map(), stuur = (d) => { const m = { bo: 1, n: ++uitN, d }; uit.push(m); lijn.stuur(m); };
  if (lijn) lijn.op((m) => { if (dood || !m || m.bo !== 1) return; if (Number.isInteger(m.ok)) { while (uit.length && uit[0].n <= m.ok) uit.shift(); return; } if (!Number.isInteger(m.n) || !m.d || typeof m.d !== 'object') return; if (m.n > inN && m.n < inN + 40) vroeg.set(m.n, m.d); while (vroeg.has(inN + 1)) { binnen.push(vroeg.get(++inN)); vroeg.delete(inN); } lijn.stuur({ bo: 1, ok: inN }); });
  if (lijn && lijn.weg) lijn.weg(() => { if (over || dood) return; over = true; kast.innerHTML = ''; B.zin(''); ctx.klaar({ kop: 'De ander is weg', tekst: gezet && potje() ? 'Het potje is bewaard. Speel straks samen verder.' : 'Het potje stopt hier.', sleutels: 5, wacht: 300 }); laatst = null; });
  function verbinding(dt) { if (uit.length && (sein += dt) > 1.2) { sein = 0; uit.slice(0, 6).forEach((m) => lijn.stuur(m)); } if (!uit.length) sein = 0;
    while (binnen.length) { const d = binnen[0]; if (d.t === 'heb') { binnen.shift(); if (!bezig && ik === 0 && !bezet) { heb = { zaad: d.zaad, ik: d.ik }; if (kanVerder()) { kast.onclick = null; opening(); } } continue; } if (d.t === 'keuze') { binnen.shift(); if (!bezig && ik === 1 && Object.hasOwn(SPEL, d.spel)) begin({ spel: d.spel, samen: true, slim: 1, aantal: 2, lang: d.lang === true }, d.eerst === 1 ? 1 : 0, d.zaad >>> 0, d.foto && typeof d.foto === 'object' ? d.foto : null); return; } if (d.t === 'zet') { if (!bezig || !bord || !(bord.wacht && beurt === 1 - ik) && !over) return; binnen.shift(); if (!over && d.z && typeof d.z === 'object') voer(d.z); return; } if (!bezig || !bord) return; binnen.shift(); if (bord.bericht && !over) bord.bericht(d); } }

  /* ---------- een bord neerzetten en beginnen ---------- */
  async function laadBord(id) { if (bordId === id && bord) return; if (bord) { bord.opruimen(); weg.splice(0).forEach((x) => x.dispose()); groep.clear(); } bord = null; sp.forEach((q) => { q.zweef = false; q.pose = ''; }); const m = await haal(`./plein-bord-${id}.js`); if (dood) return; bord = m.maak(B); bordId = id; cu.eerst = true; kSleutel = ''; }
  let zaad = 1, bezet = false;
  async function begin(o, eerst = null, z = null, foto = null) { bezet = true; gezet = 0; zaad = z ?? Math.floor(Math.random() * 4294967295); opzet = o; if (!laatst || laatst.o.spel !== o.spel || laatst.o.samen !== o.samen || laatst.o.aantal !== o.aantal) laatst = { stand: [0, 0, 0] }; laatst.o = o; laatst.t = 0; kast.innerHTML = ''; await erbij(o.aantal); if (dood) return; await laadBord(o.spel); if (dood) return;
    const nm = ctx.spaar.namen || []; sp.forEach((q, i) => { q.bot = !o.samen && i > 0; q.ver = !!lijn && i !== ik; q.naam = lijn ? String((lijn.namen || [])[i] || ['Rood', 'Blauw'][i]).slice(0, 14) : o.samen ? (nm[i] || ['Rood', 'Blauw', 'Pluis'][i]).slice(0, 14) : i ? ['', 'Nacht', 'Pluis'][i] : 'Jij'; q.punten = ''; q.zicht = i < o.aantal; }); bezig = true; begint = eerst ?? (begint + 1) % o.aantal; const eigen = foto && lijn && ik ? await recht(potje() || foto) : null; if (dood) return;
    if (lijn && ik === 0) stuur({ t: 'keuze', spel: o.spel, eerst: begint, lang: !!o.lang, zaad, ...(foto ? { foto: { stand: foto.stand, f: bord.voorAnder ? bord.voorAnder(foto.f) : foto.f } } : {}) });
    if (foto) { gezet = 1; if (Array.isArray(foto.stand)) laatst.stand = [0, 1, 2].map((i) => foto.stand[i] | 0); try { bord.herstel(foto.f, begint, eigen && eigen.zaad === zaad ? eigen.f : null); } catch (e) { console.warn('Bord:', e); over = true; ctx.klaar({ kop: 'Dat potje is weg', tekst: 'Begin gewoon een nieuw potje.', sleutels: 5, wacht: 300 }); } return; }
    if (!lijn) bewaarPotje(null); bord.begin(begint); }

  /* ---------- menu ---------- */
  function menu() {
    const oud = ctx.spaar.bordKeuze || {}, o = { spel: SPEL[oud.spel] ? oud.spel : 'vier', samen: lijn ? true : !!oud.samen, slim: oud.slim ?? 0, aantal: lijn ? 2 : oud.aantal || 2, lang: !!oud.lang }, nm = ctx.spaar.namen || [], namen = [nm[0] || '', nm[1] || '', nm[2] || ''], druk = (k, v, t, aan) => `<button type="button" data-${k}="${v}" aria-pressed="${aan}">${t}</button>`;
    // een ster voor elke sterkte die je versloeg
    const sterren = (k) => { const q = ((ctx.spaar.bord || {}).ster || {})[k] || 0, m = k === 'gans' ? 1 : 3; return lijn || !q ? '' : `<small aria-label="sterren">${Array.from({ length: m }, (_, i) => q >> i & 1 ? '★' : '☆').join('')}</small>`; };
    const toon = () => { const g = o.spel === 'gans', n = g ? o.aantal : 2; kast.innerHTML = `<div class="pl-vak bo-menu"><h2>Bordspellen</h2><div class="bo-soort">${Object.entries(SPEL).map(([k, s]) => druk('spel', k, s.icoon + `<span>${s.kort}${sterren(k)}</span>`, k === o.spel)).join('')}</div><p>${SPEL[o.spel].wat}</p>${lijn ? '' : `<div class="bo-rij">${druk('samen', 0, 'Tegen de computer', !o.samen)}${druk('samen', 1, 'Samen op 1 telefoon', o.samen)}</div>`}${g && !lijn ? `<div class="bo-rij">${[2, 3].map((x) => druk('aantal', x, `Met ${x} spelers`, x === n)).join('')}</div>` : ''}${o.spel === 'kaart' ? `<div class="bo-rij">${druk('lang', 0, 'Kort: 10 kaarten', !o.lang)}${druk('lang', 1, 'Lang: 20 kaarten', o.lang)}</div>` : ''}${lijn ? '' : o.samen ? `<div class="bo-naam">${namen.slice(0, n).map((x, i) => `<label style="--w:${HEX[i]}"><input data-n="${i}" maxlength="14" autocomplete="off" placeholder="Naam speler ${i + 1}" aria-label="Naam speler ${i + 1}" value="${veilig(x)}"></label>`).join('')}</div>` : g ? '' : `<div class="bo-rij">${SLIM.map((x, i) => druk('slim', i, x + (((ctx.spaar.bord || {}).ster || {})[o.spel] >> i & 1 ? '<br><small aria-label="gewonnen">★</small>' : ''), i === o.slim)).join('')}</div>`}<button type="button" class="pl-ja" data-start>Spelen</button></div>`; };
    const lees = () => kast.querySelectorAll('[data-n]').forEach((x) => { namen[+x.dataset.n] = x.value.trim(); }); toon();
    kast.onclick = (e) => { const b = e.target.closest('button'); if (!b || bezig) return; const d = b.dataset; geluid.wek(); lees(); if ('start' in d) { kast.onclick = null; const uit = { ...o, aantal: o.spel === 'gans' ? o.aantal : 2 }; ctx.bewaar({ ...(lijn ? {} : { bordKeuze: { ...o } }), ...(o.samen && !lijn ? { namen: [namen[0], namen[1], ...(namen[2] ? [namen[2]] : [])] } : {}) }); geluid.poort(); b.disabled = true; b.textContent = 'Even klaarzetten…'; laatst = null; begint = lijn ? (lijn.zaad || 0) & 1 : 1; if (uit.spel === bordId) { begin(uit); return; } setTimeout(() => begin(uit), 40); return; } geluid.stap(); if (d.spel) o.spel = d.spel; if (d.samen) o.samen = d.samen === '1'; if (d.slim) o.slim = +d.slim; if (d.lang) o.lang = d.lang === '1'; if (d.aantal) o.aantal = +d.aantal; toon(); };
  }

  let wasSnel = false;
  const spel = {
    stick: false, eigenStand: true, vloer: -99, get bord() { return bord; }, get knop() { return bezig && !over && bord && bord.knop ? bord.knop : ''; },
    stap(dt, inv) { tijd += dt; if (lijn) verbinding(dt); schok = Math.max(0, schok - dt * 2.6); if (wachtlijst.length) { const l = wachtlijst; wachtlijst = []; for (const q of l) { q[0] -= dt; if (q[0] <= 0) q[1](); else wachtlijst.push(q); } } spoelT = Math.max(0, spoelT - dt); const snel = (duim || spoelT > 0) && saai(); if (snel !== wasSnel) { wasSnel = snel; $('.bo-snel').classList.toggle('aan', snel); }
      for (let n = 0; n < (snel ? 3 : 1); n++) { if (n) { if (!saai()) break; tijd += dt; } if (bord) bord.stap(dt, bezig ? n ? { ...inv, tik: false } : inv : { x: 0, y: 0, tik: false }); spelers(dt); } const k = bord && bord.kijk; return t2.set(PLEK.x + (k ? k[0] : 0), PLEK.y + (k ? k[1] : 0), PLEK.z + (k ? k[2] : 0)); },
    camera: (dt) => bord ? camera(dt) : cu.fov,
    staat: () => ({ ...(lijn ? { lijn: [uitN, uit.length, inN, binnen.length] } : {}), bord: bordId, bezig, over, beurt, stand: laatst && laatst.stand, ...(bord ? bord.staat() : {}) }), B, start: begin, menu,
    opruimen() { dood = true; if (lijn) uit.forEach((m) => lijn.stuur(m)); if (laatst) laatst.t = over ? performance.now() : 0; if (bord) bord.opruimen(); scene.remove(groep); sp.forEach((q) => { if (q.los) { scene.remove(q.h); q.f.opruimen(); } }); weg.forEach((x) => x.dispose()); houder.visible = true; tol.scale.setScalar(1); }
  };
  if (lijn && ik) { await erbij(2); await laadBord('vier'); if (!dood) { bord.voorbeeld(); const p = potje(); if (p) stuur({ t: 'heb', zaad: p.zaad, ik: p.ik }); B.zin(`${String((lijn.namen || [])[0] || 'De ander').slice(0, 14)} kiest een spel.`); } }
  else if (laatst && laatst.t && performance.now() - laatst.t < 1500) await begin(laatst.o); else { laatst = null; await erbij(2); await laadBord('vier'); if (!dood) { bord.voorbeeld(); opening(); } }
  return spel;
}

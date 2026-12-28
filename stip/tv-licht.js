// De lichte versie van het tv-scherm, voor de browser in een tv zelf (Samsung, LG en dergelijke). Zonder 3D: het eiland is een plaat en de draken zijn plaatjes.
// Zelfde verbinding, zelfde telefoons en zelfde spellen als tv.js: tv-lijn.js, tv-quiz.js, tv-trivia.js, tv-show.js en tv-teken.js worden hier ongewijzigd gebruikt.
// Oude tv's kennen nieuwe code niet. Daarom laadt de tv dit bestand niet zelf, maar tv/licht/licht.js, gemaakt met tv/licht/bouw.mjs. Na een wijziging hier of in die bestanden: opnieuw bouwen.
import { maakZaal, linkMee, tvCode } from './tv-lijn.js';
import { kan } from './samen.js';
import { qrSvg } from './qr.js';
import { quiz } from './tv-quiz.js';
import { trivia } from './tv-trivia.js';
import { show } from './tv-show.js';
import { teken } from './tv-teken.js';
import groot from './tv.css';
import klein from './tv-licht.css';

if (!String.prototype.padStart) String.prototype.padStart = function (n, c) { let t = String(this); while (t.length < n) t = c + t; return t; };   // voor tv's uit 2018 (qr.js gebruikt dit)
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const SPELLEN = [
  { id: 'show', naam: 'De Stipshow', wat: 'Lange quizavond met Stip als presentator, kies je categorie', min: 1, maak: show },
  { id: 'trivia', naam: 'Drakentrivia', wat: 'Quizshow in vijf rondes, met inzetten en een finale', min: 1, maak: trivia },
  { id: 'quiz', naam: 'Drakenquiz', wat: 'Twaalf vragen, iedereen antwoordt tegelijk', min: 1, maak: quiz },
  { id: 'teken', naam: 'Teken en raad', wat: 'Eén tekent op de telefoon, de rest raadt', min: 2, maak: teken }
];
const KLEUR = ['#e0332c', '#3fae52', '#2f7cf0', '#e8a02a'];   // zelfde volgorde als EDITIES.draken in personages.js
const HOUDING = { juich: 'juich', sprong: 'juich', salto: 'juich', sip: 'sip' }, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const KROON = '<svg viewBox="0 0 60 40" aria-hidden="true"><path d="M4 36 1 8l15 11L30 2l14 17L59 8l-3 28z" fill="#ffd34a" stroke="#7a2a10" stroke-width="3" stroke-linejoin="round"/></svg>';

// korte geluidjes. Lukt geluid niet op deze tv, dan blijft het stil
function maakGeluid() {
  let ctx = null; const toon = (f0, f1, duur, soort = 'triangle', hard = .12, na = 0) => { if (!ctx) return; try { const t = ctx.currentTime + na, o = ctx.createOscillator(), g = ctx.createGain(); o.type = soort; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + duur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(hard, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + duur); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + duur + .02); } catch (e) { ctx = null; } };
  const rij = (l, d, st) => l.forEach((f, i) => toon(f, f, d, 'triangle', .13, i * st));
  return {
    wek() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch (e) { ctx = null; } },
    sprong: () => toon(300, 620, .14), salto: () => toon(360, 1100, .2), klap2: () => toon(420, 700, .12), stap: () => toon(240, 330, .07, 'sine'), tik: () => toon(900, 700, .06, 'square', .03), weg: () => toon(300, 90, .3), bots: () => toon(240, 60, .35, 'sawtooth', .09), trom: () => toon(110, 44, .24, 'sine', .2),
    koop: () => rij([659, 988], .14, .09), turbo: () => rij([392, 523, 659, 784], .12, .06), poort: () => rij([330, 440, 554, 659, 880], .3, .05), record: () => rij([523, 659, 784, 1047], .2, .12), sleutel: (n = 0) => { const f = 880 * Math.pow(2, n / 12); toon(f, f * 1.5, .16, 'sine'); }
  };
}

export function start({ map = 'licht/', code = tvCode() } = {}) {
  if (!kan()) throw new Error('geen verbinding ingesteld');
  const stijl = document.createElement('style'); stijl.textContent = groot + klein; document.head.append(stijl);
  const el = document.createElement('div'); el.className = 'tv licht'; el.innerHTML = '<div class="li-achter"></div><div class="tv-vlak"></div><div class="li-ploeg"></div><div class="tv-lijn" hidden>Verbinding zoeken…</div>'; KLEUR.forEach((k, i) => el.style.setProperty('--k' + i, k)); document.body.append(el);
  const $ = (s) => el.querySelector(s), geluid = maakGeluid(), ploeg = $('.li-ploeg'), vlak = $('.tv-vlak'), plaat = (n) => `${map}${n}.webp`; $('.li-achter').style.backgroundImage = `url(${plaat('eiland')})`;

  /* ---------- de spelers: per speler een draak met zijn naam eronder ---------- */
  const figuren = new Map(), rij = () => [...figuren.values()].sort((a, b) => a.sp.nr - b.sp.nr);
  function hup(f, soort) { f.lijf.classList.remove('spring', 'salto', 'plof'); void f.lijf.offsetWidth; f.lijf.classList.add(soort); }
  function doe(sp, houding, tijd = 2) { const f = figuren.get(sp); if (!f) return; zetHouding(f, HOUDING[houding] || 'wacht'); f.tot = tijd; if (houding === 'juich' || houding === 'sprong' || houding === 'salto') hup(f, houding === 'salto' ? 'salto' : 'spring'); }
  const zetHouding = (f, h) => { f.beelden.forEach((b) => b.classList.toggle('aan', b.dataset.h === h)); };
  function komt(sp) {
    const e = document.createElement('div'); e.className = 'li-fig k' + sp.nr; e.innerHTML = `<div class="li-lijf">${['wacht', 'juich', 'sip'].map((h) => `<img alt="" data-h="${h}" src="${plaat(sp.nr + '-' + h)}">`).join('')}<div class="li-kroon">${KROON}</div></div><div class="tv-naam k${sp.nr}"><div class="tv-wolk" hidden></div><b></b><span></span></div>`;
    const f = { sp, el: e, lijf: e.querySelector('.li-lijf'), beelden: [...e.querySelectorAll('img')], bord: e.querySelector('.tv-naam'), merk: '', tot: 0, wk: 0 }; figuren.set(sp, f); const na = rij()[rij().indexOf(f) + 1]; ploeg.insertBefore(e, na ? na.el : null); zetHouding(f, 'wacht'); hup(f, 'plof'); geluid.sprong(); namen();
  }
  function gaat(sp) { const f = figuren.get(sp); if (!f) return; f.el.remove(); figuren.delete(sp); geluid.weg(); namen(); }
  function namen() {
    figuren.forEach((f) => { f.bord.querySelector('b').textContent = f.sp.naam; f.bord.querySelector('span').textContent = f.merk || (spel ? `${f.sp.punten} punten` : f.sp === baas() ? 'Kiest het spel' : 'Doet mee'); f.el.classList.toggle('slaapt', !f.sp.aan); f.bord.classList.toggle('klaar', !!f.merk); f.bord.classList.toggle('voor', kroonOp === f.sp); f.el.classList.toggle('kroon', kroonOp === f.sp); });
  }
  let kroonOp = null; const zetKroon = (sp) => { if (sp && sp !== kroonOp) geluid.sleutel(7); kroonOp = sp; namen(); };

  /* ---------- de regie die een spel krijgt, zelfde afspraken als in tv.js ---------- */
  let lijnK = 0, lijnStuk = false, spel = null, spelNu = null, eind = null, standT = null, tijd = 0, vorig = 0, uitT = 0;
  const baas = () => zaal.aan().sort((a, b) => a.nr - b.nr)[0];
  const t = {
    geluid, spelers: () => zaal.aan().sort((a, b) => a.nr - b.nr), iedereen: () => [...zaal.spelers].sort((a, b) => a.nr - b.nr), zet: (sp, stand) => zaal.zet(sp, stand), allen: (f) => t.spelers().forEach((sp, i) => zaal.zet(sp, f(sp, i))),
    vlak(html, soort = '') { vlak.className = 'tv-vlak ' + soort; vlak.innerHTML = html; return vlak; }, $: (s) => vlak.querySelector(s), doe, vonk: (sp) => { const f = figuren.get(sp); if (f) hup(f, 'spring'); },
    merk(sp, tekst = '') { const f = figuren.get(sp); if (f) { f.merk = tekst; namen(); } }, merkWeg() { figuren.forEach((f) => { f.merk = ''; }); namen(); },
    kroon() { const l = zaal.aan().sort((a, b) => b.punten - a.punten); zetKroon(l.length > 1 && l[0].punten > l[1].punten ? l[0] : null); },
    stand: (kop, onder) => tussenstand(kop, onder), standKlaar: () => !standT || standT.t > 4.2,
    punten(sp, p) { sp.punten += p; namen(); const f = figuren.get(sp); if (!p || !f) return; const e = document.createElement('em'); e.textContent = (p > 0 ? '+' : '−') + Math.abs(p); if (p < 0) e.className = 'min'; f.bord.append(e); setTimeout(() => e.remove(), 1500); },
    wolk(sp, tekst, ms = 2600) { const f = figuren.get(sp); if (!f) return; const w = f.bord.querySelector('.tv-wolk'); w.textContent = tekst; w.hidden = false; clearTimeout(f.wk); f.wk = setTimeout(() => { w.hidden = true; }, ms); },
    klaar: () => uitslag(), lobby: () => lobby()
  };

  /* ---------- lobby, een spel starten en de uitslag ---------- */
  const link = linkMee(code), qr = qrSvg(link); const kies = (soort) => { el.classList.toggle('in-lobby', soort === 'lobby'); };
  function lobby() {
    if (spelNu && spelNu.sluit) spelNu.sluit(); spel = spelNu = eind = standT = null; uitT = 0; kies('lobby'); figuren.forEach((f) => { f.merk = ''; f.tot = 0; }); zetKroon(null); const l = zaal.aan(), b = baas();
    if (!vlak.classList.contains('lobby')) t.vlak(`<div class="tv-kaart tv-lobby"><h1>Doe mee!</h1><div class="tv-qr">${qr}</div><p>Scan de code met de camera van je telefoon.</p></div><div class="tv-kiest"><h2></h2><p></p><img class="li-stip" alt="" src="${plaat('stip')}"></div>`, 'lobby');
    t.$('.li-stip').hidden = zaal.spelers.length > 0; t.$('.tv-kiest h2').textContent = l.length ? `${b.naam} kiest een spel` : 'Wie speelt er mee?'; t.$('.tv-kiest p').textContent = l.length > 3 ? 'De ploeg is compleet!' : l.length === 1 ? 'Er kunnen nog drie spelers bij.' : l.length ? `Er ${l.length === 3 ? 'kan nog één speler' : 'kunnen nog twee spelers'} bij.` : 'Met één tot vier telefoons.';
    t.allen((sp) => sp === b ? { s: 'menu', kop: 'Kies een spel', gebaar: 1, spellen: SPELLEN.map((q) => ({ id: q.id, naam: q.naam, wat: l.length < q.min ? `Vanaf ${q.min} spelers` : q.wat, kan: l.length >= q.min })) } : { s: 'wacht', kop: 'Je doet mee!', tekst: `${b.naam} kiest het spel. Laat je draak alvast iets doen.` });
  }
  function speel(id) {
    const q = SPELLEN.find((x) => x.id === id); if (!q || zaal.aan().length < q.min) return; eind = null; spel = q; kies('spel'); zaal.spelers.filter((sp) => !sp.aan).forEach((sp) => zaal.haalWeg(sp)); zaal.spelers.forEach((sp) => { sp.punten = sp.vorig = 0; }); zetKroon(null); t.merkWeg(); geluid.poort(); t.vlak('');
    try { spelNu = q.maak(t); } catch (e) { console.warn(e); lobby(); }
  }
  function tussenstand(titel = 'Tussenstand', onder = '') {
    const l = t.iedereen(), op = (g) => [...l].sort((a, b) => g(b) - g(a) || a.nr - b.nr), oud = op((sp) => sp.vorig || 0), nieuw = op((sp) => sp.punten), top = Math.max(1, ...l.map((sp) => sp.punten));
    t.vlak(`<div class="tv-kaart tv-stand"><h1>${esc(titel)}</h1><div class="tv-rijen" style="height:${l.length * 9.2}vh">${l.map((sp) => `<div class="k${sp.nr}"><i></i><b>${esc(sp.naam)}</b><em></em><span></span></div>`).join('')}</div><p>${esc(onder)}</p></div>`, 'stand');
    const rijen = [...vlak.querySelectorAll('.tv-rijen>div')].map((e, i) => ({ el: e, sp: l[i], van: l[i].vorig || 0, naar: l[i].punten, a: oud.indexOf(l[i]), b: nieuw.indexOf(l[i]) })); standT = { t: 0, rijen, top, fase: 0 }; rijen.forEach((q) => zetRij(q, 0, q.a)); l.forEach((sp) => { sp.vorig = sp.punten; });
  }
  const zetRij = (q, k, nr) => { const p = Math.round(q.van + (q.naar - q.van) * k); q.el.querySelector('span').textContent = p; q.el.querySelector('i').style.transform = `scaleX(${(p / standT.top).toFixed(3)})`; q.el.style.transform = `translateY(${nr * 100}%)`; q.el.querySelector('em').textContent = nr < q.a ? `+${q.a - nr}` : ''; };
  function standStap(dt) {
    const s = standT; if (!s.rijen[0] || !s.rijen[0].el.isConnected) { standT = null; return; } s.t += dt; const k = klem((s.t - .7) / 1.3); if (s.fase < 2) s.rijen.forEach((q) => zetRij(q, k, s.fase ? q.b : q.a));
    if (!s.fase && s.t > 1.5) { s.fase = 1; if (s.rijen.some((q) => q.b !== q.a)) geluid.turbo(); } if (s.fase === 1 && k === 1) { s.fase = 2; s.rijen.forEach((q) => { if (q.b < q.a) doe(q.sp, 'salto', 1); else if (!q.b) doe(q.sp, 'juich', 2); }); t.kroon(); }
  }
  const uitslagTel = () => { const b = baas(); if (eind && !uitT && b) t.allen((sp) => { const p = eind.plaats.get(sp); return { s: 'uitslag', kop: !p ? 'Je doet mee!' : !eind.samen ? 'Klaar!' : p === 1 ? 'Gewonnen!' : `Je bent ${p}e`, tekst: p ? `${sp.punten} punten` : 'Met het volgende spel speel je mee.', sfeer: p === 1 && eind.samen ? 'goed' : '', knoppen: sp === b ? [[eind.id, 'Nog een keer'], ['lobby', 'Ander spel']] : [], onder: sp === b ? '' : `${b.naam} kiest wat jullie nu doen.` }; }); };
  function uitslag() {
    spelNu = standT = null; const l = t.iedereen().filter((sp) => sp.aan || sp.punten > 0).sort((a, b) => b.punten - a.punten); if (!l.length) return lobby();
    eind = { id: spel.id, plaats: new Map(l.map((sp) => [sp, 1 + l.filter((x) => x.punten > sp.punten).length])), samen: l.length > 1, l }; uitT = l.length > 1 ? 2.6 : .4; zetKroon(null); t.merkWeg();
    t.allen(() => ({ s: 'wacht', kop: l.length > 1 ? 'Wie wint er?' : 'Klaar!', tekst: 'Kijk op de tv.', stil: 1 })); t.vlak(`<div class="tv-uit"><h1>${l.length > 1 ? 'En de winnaar is…' : 'Klaar!'}</h1></div>`, 'eind'); geluid.trom();
  }
  function onthul() {
    const { l, plaats } = eind, eerst = l.filter((sp) => plaats.get(sp) === 1); t.vlak(`<div class="tv-uit"><h1 class="goud">${esc(l.length < 2 ? `${l[0].punten} punten` : eerst.length > 1 ? 'Gelijkspel!' : `${eerst[0].naam} wint!`)}</h1></div>`, 'eind'); geluid.record();
    l.forEach((sp) => { const p = plaats.get(sp); doe(sp, p === 1 ? 'juich' : 'wacht', 1e6); t.merk(sp, l.length > 1 ? `${p}e: ${sp.punten} punten` : `${sp.punten} punten`); }); if (l.length > 1 && eerst.length === 1) zetKroon(eerst[0]); uitslagTel();
  }

  const zaal = maakZaal(code, { kleur: (nr) => KLEUR[nr], baas, bezig: () => !!spelNu,
    gebaar(sp, e) { if (e === 'juich') { doe(sp, 'juich', 1.7); geluid.koop(); } else if (e === 'spring' || e === 'salto') { doe(sp, e === 'salto' ? 'salto' : 'sprong', .9); geluid[e === 'salto' ? 'salto' : 'sprong'](); } }, stop(sp) { if (sp === baas() && spelNu) { geluid.weg(); lobby(); } },
    nieuw(sp) { komt(sp); if (spelNu) { zaal.zet(sp, { s: 'wacht', kop: 'Je doet mee!', tekst: 'Zo komt de volgende ronde.' }); spelNu.wissel(sp, true); } else if (spel) uitslagTel(); else lobby(); },
    terug(sp) { namen(); if (spelNu) spelNu.wissel(sp, true); else if (spel) uitslagTel(); else lobby(); }, weg(sp) { namen(); if (spelNu) spelNu.wissel(sp, false); else if (spel) uitslagTel(); else lobby(); }, op: gaat,
    doe(sp, d) { if (spelNu) return spelNu.doe(sp, d); if (sp !== baas() || (spel && (!eind || uitT))) return; if (d.id === 'lobby') lobby(); else speel(d.id); }, lijn(sp, d) { if (spelNu && spelNu.lijn) spelNu.lijn(sp, d); }, stand(w) { const l = $('.tv-lijn'); l.hidden = w === 'open'; clearTimeout(lijnK); if (w !== 'open' && !lijnStuk) l.textContent = 'Verbinding zoeken…'; if (w === 'open') lijnStuk = false; else lijnK = setTimeout(() => { lijnStuk = true; l.textContent = `Geen verbinding met de telefoons. Heeft de tv internet? (${(/Chrome\/\d+/.exec(navigator.userAgent) || ['onbekende browser'])[0]})`; }, 12000); }
  });
  lobby();

  function stap(dt) { tijd += dt; figuren.forEach((f) => { if (f.tot > 0 && (f.tot -= dt) <= 0) zetHouding(f, 'wacht'); }); if (standT) standStap(dt); if (uitT && (uitT -= dt) <= 0) { uitT = 0; onthul(); } if (spelNu) spelNu.stap(dt); }
  // de tv mag haperen: de klok telt echte tijd, maar na een lange stilstand springt hij niet ineens door
  const beeld = (nu) => { requestAnimationFrame(beeld); const dt = Math.min(.5, (nu - vorig) / 1000); vorig = nu; if (dt > 0) stap(dt); }; requestAnimationFrame((n) => { vorig = n; beeld(n); });
  return { code, stap, zaal, wek: () => geluid.wek(), staat: () => ({ spel: spel && spel.id, bezig: !!spelNu, binnen: spelNu ? spelNu.staat() : null, spelers: zaal.spelers.map((q) => ({ naam: q.naam, nr: q.nr, aan: q.aan, punten: q.punten, s: q.stand.s })) }) };
}

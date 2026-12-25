// Stip op het scherm Vandaag. app.js roept alleen Stip.plaats(), Stip.doe(), Stip.sta(), Stip.weer() en Stip.pauze() aan.
// Het 3D-deel wordt pas geladen als hij in beeld komt. Tot die tijd, of zonder WebGL, staat er een plaatje.
(function () {
  'use strict';
  const BASIS = document.currentScript.src, V = new URL(BASIS).search;
  const ZEGT = { rustig: 'Waar kan ik mee helpen?', hallo: 'Hoi!', luistert: 'Vertel, ik luister.', vertelt: 'Dit is je dag.', denkt: 'Even nadenken…', gelukt: 'Gelukt!', noteert: 'Goed idee, staat erin!', oeps: 'Oeps, dat ging mis.', kietel: 'Hihi, dat kietelt!',
    slaapt: 'Zzz…', regen: 'Neem je paraplu mee.', zon: 'Lekker weer!', koffie: 'Eerst koffie.', kerst: 'Fijne kerst!' };
  const nacht = () => { const u = new Date().getHours(); return u >= 23 || u < 6; };
  const stil = matchMedia('(prefers-reduced-motion: reduce)');

  const vak = document.createElement('div'); vak.className = 'stipvak';
  vak.innerHTML = '<img src="icons/stip.png' + V + '" alt="" width="140" height="144">';
  const img = vak.firstChild;
  let tekst = null, lib = null, laadt = false, w = null, raf = 0, vorig = 0, inBeeld = false, pauze = false;
  let vast = '', tijdelijk = '', klok = 0, nu = '';

  // Wat hij uit zichzelf doet: nacht gaat voor kerst, kerst voor weer, weer voor koffie.
  let lucht = null;
  function basis() {
    if (vast) return vast;
    const n = new Date(), u = n.getHours(), d = n.getDate(), w = lucht && n - lucht.om < 2 * 3600e3 ? lucht : null;   // weer ouder dan 2 uur telt niet meer
    if (nacht()) return 'slaapt';
    if (n.getMonth() === 11 && d >= 24 && d <= 26) return 'kerst';
    if (w && ((w.code >= 51 && w.code <= 67) || (w.code >= 80 && w.code <= 82) || w.code >= 95)) return 'regen';
    if (u < 10) return 'koffie';
    if (w && w.code <= 1 && w.temp >= 18 && n >= w.op && n < w.onder) return 'zon';
    return 'rustig';
  }
  function kies() {
    const n = tijdelijk || basis();
    if (tekst) tekst.textContent = ZEGT[n] || '';
    if (n === nu || !w) return;
    nu = n; w.stip.zet(n, stil.matches);
    if (stil.matches) { for (let i = 0; i < 24; i++) w.stip.stap(.02); teken(); }
  }
  const teken = () => w && w.r.render(w.scene, w.cam);

  async function laad() {
    if (w || laadt) return; laadt = true;
    try {
      lib = lib || await import(new URL('stip3d.js' + V, BASIS));
      const { maakStip, maakPodium, THREE } = lib;
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(140, 144); r.toneMapping = THREE.NeutralToneMapping;
      const { scene, zon, vloer } = maakPodium(r); zon.castShadow = false; scene.remove(vloer);
      const cam = new THREE.PerspectiveCamera(26, 140 / 144, .1, 60); cam.position.set(0, 2.3, 8.7); cam.lookAt(0, 1.66, 0);
      const stip = maakStip({ lagen: 12 }); scene.add(stip.groep);
      // iOS ruimt 3D soms op in de achtergrond: dan terug naar het plaatje en later opnieuw beginnen
      r.domElement.addEventListener('webglcontextlost', () => { stop(); w = null; nu = ''; r.domElement.remove(); img.hidden = false; }, { once: true });
      w = { r, scene, cam, stip }; nu = ''; kies(); stip.stap(.001); teken();
      vak.append(r.domElement); img.hidden = true;
    } catch (e) { console.warn('Stip 3D start niet:', e); }
    laadt = false; loop();
  }

  const mag = () => w && inBeeld && !pauze && document.visibilityState === 'visible' && !stil.matches;
  function loop() { if (!raf && mag()) { vorig = performance.now(); raf = requestAnimationFrame(beeld); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function beeld(t) {
    raf = 0; if (!mag()) return;
    raf = requestAnimationFrame(beeld);
    if (t - vorig < 30) return;                       // ongeveer 30 beelden per seconde, spaart de batterij
    w.stip.stap((t - vorig) / 1000); vorig = t; teken();
  }
  let poging = 0;
  const zie = new IntersectionObserver((l) => {
    inBeeld = l[l.length - 1].isIntersecting;
    if (!inBeeld) return stop();
    if (!w && poging < 5) { poging++; laad(); } else loop();
  });
  zie.observe(vak);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return stop();
    if (tijdelijk === 'denkt') tijdelijk = '';                // terug uit Claude
    kies(); if (inBeeld && !w && poging < 5) { poging++; laad(); } else loop();
  });

  function doe(n, ms) { tijdelijk = n; nu = ''; clearTimeout(klok); klok = setTimeout(() => { tijdelijk = ''; kies(); }, ms); kies(); }
  function sta(n) { vast = n; if (n) { tijdelijk = ''; clearTimeout(klok); } kies(); }
  vak.addEventListener('click', () => doe('kietel', 1100));
  addEventListener('pointermove', (e) => {
    if (!w || !inBeeld) return;
    const b = vak.getBoundingClientRect(), k = (x) => Math.max(-1, Math.min(1, x));
    w.stip.kijkNaar(k((e.clientX - b.left - b.width / 2) / 200) * .5, k((b.top + b.height / 2 - e.clientY) / 300) * .45);
  }, { passive: true });
  addEventListener('pointerup', () => { if (w) w.stip.kijkNaar(0, 0); }, { passive: true });

  let gegroet = false;
  window.Stip = {
    plaats(el) {
      if (!el) return;
      el.prepend(vak); tekst = el.querySelector('.stipzegt');
      if (!gegroet) { gegroet = true; doe('hallo', 4800); } else kies();
    },
    doe, sta,
    pauze(aan) { pauze = aan; if (aan) stop(); else { kies(); loop(); } },   // tijdens het spelletje staat dit poppetje stil
    // w = antwoord van open-meteo, of null als het weer niet lukt
    weer(w) {
      const c = w && w.current, d = w && w.daily;
      lucht = c && d && d.sunrise ? { code: c.weather_code, temp: c.temperature_2m, op: new Date(d.sunrise[0]), onder: new Date(d.sunset[0]), om: new Date() } : null;
      kies();
    },
    vertelKlaar() { if (vast === 'vertelt') sta(''); },
    luisterKlaar() { if (vast === 'luistert') sta(''); }
  };
})();

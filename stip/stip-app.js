// Stip op het scherm Vandaag. app.js roept alleen Stip.plaats(), Stip.doe() en Stip.sta() aan.
// Het 3D-deel wordt pas geladen als hij in beeld komt. Tot die tijd, of zonder WebGL, staat er een plaatje.
(function () {
  'use strict';
  const BASIS = document.currentScript.src, V = new URL(BASIS).search;
  const ZEGT = { rustig: 'Waar kan ik mee helpen?', hallo: 'Hoi!', luistert: 'Vertel, ik luister.', denkt: 'Even nadenken…', gelukt: 'Gelukt!', oeps: 'Oeps, dat ging mis.', slaapt: 'Zzz…', kietel: 'Hihi, dat kietelt!' };
  const nacht = () => { const u = new Date().getHours(); return u >= 23 || u < 6; };
  const stil = matchMedia('(prefers-reduced-motion: reduce)');

  const vak = document.createElement('div'); vak.className = 'stipvak';
  vak.innerHTML = '<img src="icons/stip.png' + V + '" alt="" width="128" height="132">';
  const img = vak.firstChild;
  let tekst = null, lib = null, laadt = false, w = null, raf = 0, vorig = 0, inBeeld = false;
  let vast = '', tijdelijk = '', klok = 0, nu = '';

  const basis = () => vast || (nacht() ? 'slaapt' : 'rustig');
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
      r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(128, 132); r.toneMapping = THREE.NeutralToneMapping;
      const { scene, zon, vloer } = maakPodium(r); zon.castShadow = false; scene.remove(vloer);
      const cam = new THREE.PerspectiveCamera(26, 128 / 132, .1, 60); cam.position.set(0, 2.35, 8.2); cam.lookAt(0, 1.72, 0);
      const stip = maakStip(); scene.add(stip.groep);
      // iOS ruimt 3D soms op in de achtergrond: dan terug naar het plaatje en later opnieuw beginnen
      r.domElement.addEventListener('webglcontextlost', () => { stop(); w = null; nu = ''; r.domElement.remove(); img.hidden = false; }, { once: true });
      w = { r, scene, cam, stip }; nu = ''; kies(); stip.stap(.001); teken();
      vak.append(r.domElement); img.hidden = true;
    } catch (e) { console.warn('Stip 3D start niet:', e); }
    laadt = false; loop();
  }

  const mag = () => w && inBeeld && document.visibilityState === 'visible' && !stil.matches;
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
  vak.addEventListener('click', () => doe('kietel', 900));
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
    luisterKlaar() { if (vast === 'luistert') sta(''); }
  };
})();

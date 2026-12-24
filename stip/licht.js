// Soepel blijven op elke telefoon: een meter die het beeld bijstelt, grove versies van de figuren, en alles klaarzetten vóór het spel begint.
// Gebruikt door het speelplein (plein.js) en Stip Sprint (spel.js). De maat is een iPhone 13.

/* ---------- een figuur heeft 90.000 driehoeken. Voor schaduw en spiegelbeeld is een grove versie genoeg: punten die dicht bij elkaar liggen vallen samen ---------- */
export function lichteSchaduw(THREE, f) {
  f.pak.traverse((o) => {
    const g = o.geometry, I = g && g.index; if (!o.isSkinnedMesh || !I || I.count < 60000 || Array.isArray(o.material)) return;
    if (!g.userData.grof) { const P = g.attributes.position, vak = new Map(), wie = new Uint32Array(P.count), M = .03; for (let i = 0; i < P.count; i++) { const k = (Math.round(P.getX(i) / M) + 512) * 1048576 + (Math.round(P.getY(i) / M) + 512) * 1024 + Math.round(P.getZ(i) / M) + 512; if (!vak.has(k)) vak.set(k, i); wie[i] = vak.get(k); }
      const uit = [], n = I.count; for (let i = 0; i < n; i += 3) { const a = wie[I.getX(i)], b = wie[I.getX(i + 1)], c = wie[I.getX(i + 2)]; if (a !== b && b !== c && a !== c) uit.push(a, b, c); } const l = new Uint32Array(n + uit.length); l.set(I.array.subarray(0, n)); l.set(uit, n); g.setIndex(new THREE.BufferAttribute(l, 1)); g.setDrawRange(0, n); g.userData.grof = [n, uit.length]; }
    o.onBeforeShadow = () => g.setDrawRange(...g.userData.grof); o.onAfterShadow = () => g.setDrawRange(0, g.userData.grof[0]);
  }); return f;
}
// alle figuren even grof tekenen, voor een spiegelbeeld
export function grofBeeld(scene, teken) { const l = new Set(); scene.traverseVisible((o) => { if (o.isSkinnedMesh && o.geometry.userData.grof) l.add(o.geometry); }); l.forEach((g) => g.setDrawRange(...g.userData.grof)); teken(); l.forEach((g) => g.setDrawRange(0, g.userData.grof[0])); }

/* ---------- alles één keer echt tekenen, ook wat nog verstopt is. Een iPhone zet een materiaal pas klaar bij de eerste keer tekenen, en dat zie je als een hapering ---------- */
export function klaarzetten(scene, teken) {
  const terug = []; scene.traverse((o) => { if (o.isLight || o.isCamera) return; if (!o.visible) { o.visible = true; terug.push(() => { o.visible = false; }); } if (o.frustumCulled) { o.frustumCulled = false; terug.push(() => { o.frustumCulled = true; }); } if (o.isInstancedMesh && !o.count) { o.count = 1; terug.push(() => { o.count = 0; }); } });
  try { teken(); } finally { terug.forEach((f) => f()); }
}

/* ---------- de meter: zakt snel als de telefoon het niet haalt, klimt als het lang goed gaat, en onthoudt wat te zwaar was (een dag later mag hij het nog eens proberen) ----------
   top = het mooiste niveau, begin = { kw, plafond } van de vorige keer, zet(kw) = pas het beeld aan, bewaar(stand), klim() = mag het nu mooier (niet midden in een spel) */
export function maakMeter({ top, begin, zet, bewaar = () => {}, klim = () => true }) {
  const heel = (x, n) => Number.isInteger(x) && x >= 0 && x <= top ? x : n; const dag = Math.floor(Date.now() / 864e5); let plafond = Math.min(top, heel(begin && begin.plafond, top) + (begin && begin.dag && begin.dag !== dag ? 1 : 0)), kw = Math.min(plafond, heel(begin && begin.kw, top - 1)), n = 0, som = 0, goed = 0, rust = 45, ritme = 1 / 60, start = kw, eerst = 0;
  const naar = (k) => { kw = k; n = som = goed = 0; rust = 30; zet(k); bewaar({ kw, plafond, dag }); };
  return {
    get kw() { return kw; },
    stap(dt) {
      if (dt > .3) { rust = Math.max(rust, 20); return; }                        // app was even weg
      if (rust > 0) { rust--; return; } som += Math.min(dt, .06); if (++n < 40 && som < 1.2) return;
      const m = som / n; n = som = 0;
      if (m > ritme * 1.24) {
        goed = 0; if (!eerst) { eerst = m; start = kw; }
        if (kw > 0) { plafond = kw - 1; return naar(m > ritme * 2.6 && kw > 1 ? kw - 2 : kw - 1); }
        // helemaal onderaan en nog precies even traag: dan ligt het niet aan het beeld maar aan de spaarstand (30 beelden per seconde). Dan mag het weer mooier
        if (ritme < .02 && Math.abs(m - 1 / 30) < .0025 && Math.abs(eerst - m) < .004) { ritme = 1 / 30; plafond = top; naar(start); }
        return;
      }
      eerst = 0; goed += m * 40; if (goed > 9 && kw < plafond && klim()) naar(kw + 1);
    }
  };
}

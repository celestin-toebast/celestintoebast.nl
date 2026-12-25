// Soepel blijven op elke telefoon: een meter die het beeld bijstelt, grove versies van de figuren, en alles klaarzetten vóór het spel begint.
// Gebruikt door het speelplein (plein.js) en Stip Sprint (spel.js). De maat is een iPhone 13.

/* ---------- een figuur heeft 90.000 driehoeken. Voor schaduw en spiegelbeeld is een grove versie genoeg: punten die dicht bij elkaar liggen vallen samen ---------- */
let allesGrof = false;
export function lichteSchaduw(THREE, f) {
  const oog = new THREE.Vector3(), hier = new THREE.Vector3(), maat = new THREE.Vector4();
  // punten binnen een vakje van M meter vallen samen, maar alleen aan hetzelfde bot: anders plakt een hand die in rust langs de jas hangt eraan vast
  const vakjes = (g, M) => { const P = g.attributes.position, B = g.attributes.skinIndex, W = g.attributes.skinWeight, vak = new Map(), wie = new Uint32Array(P.count); for (let i = 0; i < P.count; i++) { const k = (B ? (W.getY(i) > W.getX(i) ? B.getY(i) : B.getX(i)) * 8589934592 : 0) + (Math.round(P.getX(i) / M) + 512) * 4194304 + (Math.round(P.getY(i) / M) + 512) * 2048 + Math.round(P.getZ(i) / M) + 512; if (!vak.has(k)) vak.set(k, i); wie[i] = vak.get(k); } return wie; };
  // tussenversie voor een figuur verder weg: de punten schuiven naar één plek per vakje, maar houden hun eigen kleur en richting. Zo ontstaan er geen gaten. De nieuwe punten komen achter de oude
  const tussen = (g, I, n, M) => {
    const wie = vakjes(g, M), nieuw = new Map(), bron = [], uit = [], al = g.attributes.position.count, pak = (i) => { let k = nieuw.get(i); if (k === undefined) { nieuw.set(i, k = al + bron.length); bron.push(i); } return k; };
    for (let i = 0; i < n; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (wie[a] !== wie[b] && wie[b] !== wie[c] && wie[a] !== wie[c]) uit.push(pak(a), pak(b), pak(c)); }
    for (const k of Object.keys(g.attributes)) { const A = g.attributes[k], s = A.itemSize, l = new A.array.constructor((al + bron.length) * s), vast = k === 'position' || k.startsWith('skin'); l.set(A.array.subarray(0, al * s)); bron.forEach((q, j) => { const v = (vast ? wie[q] : q) * s; for (let e = 0; e < s; e++) l[(al + j) * s + e] = A.array[v + e]; }); const B = new A.constructor(l, s, A.normalized); if (A.gpuType) B.gpuType = A.gpuType; g.setAttribute(k, B); }
    return uit;
  };
  f.pak.traverse((o) => {
    const g = o.geometry, I = g && g.index; if (!o.isSkinnedMesh || !I || (I.count < 60000 && !g.userData.grof) || Array.isArray(o.material)) return;
    if (!g.userData.grof) { const n = I.count, wie = vakjes(g, .03), uit = []; for (let i = 0; i < n; i += 3) { const a = wie[I.getX(i)], b = wie[I.getX(i + 1)], c = wie[I.getX(i + 2)]; if (a !== b && b !== c && a !== c) uit.push(a, b, c); }
      const ver = Object.values(g.attributes).some((a) => a.isInterleavedBufferAttribute) ? [] : tussen(g, I, n, .016), l = new Uint32Array(n + uit.length + ver.length); l.set(I.array.subarray(0, n)); l.set(uit, n); l.set(ver, n + uit.length); g.setIndex(new THREE.BufferAttribute(l, 1)); g.setDrawRange(0, n); g.userData.grof = [n, uit.length]; g.userData.ver = ver.length ? [n + uit.length, ver.length] : [0, n]; }
    o.onBeforeShadow = () => g.setDrawRange(...g.userData.grof); o.onAfterShadow = () => g.setDrawRange(0, g.userData.grof[0]);
    // staat de figuur zo ver weg dat een vakje nog geen twee beeldpunten is, dan volstaat de fijne tussenversie
    const eerst = o.onBeforeRender; o.onBeforeRender = function (r, scene, cam, ...rest) {
      eerst.call(this, r, scene, cam, ...rest); if (allesGrof) return g.setDrawRange(...g.userData.grof); const doel = r.getRenderTarget(), h = doel ? doel.viewport.w : r.getCurrentViewport(maat).w, d = oog.setFromMatrixPosition(cam.matrixWorld).distanceTo(hier.setFromMatrixPosition(f.pak.matrixWorld)) / Math.max(f.pak.matrixWorld.getMaxScaleOnAxis(), .01);
      if (.016 * h * cam.projectionMatrix.elements[5] / 2 / d < 1.7) g.setDrawRange(...g.userData.ver); else g.setDrawRange(0, g.userData.grof[0]);
    };
  }); return f;
}
// alle figuren even grof tekenen, voor een spiegelbeeld
export function grofBeeld(scene, teken) { allesGrof = true; try { teken(); } finally { allesGrof = false; } }

/* ---------- alles één keer echt tekenen, ook wat nog verstopt is. Een iPhone zet een materiaal pas klaar bij de eerste keer tekenen, en dat zie je als een hapering ---------- */
export function klaarzetten(scene, teken) {
  const terug = []; scene.traverse((o) => { if (o.isLight || o.isCamera) return; if (!o.visible) { o.visible = true; terug.push(() => { o.visible = false; }); } if (o.frustumCulled) { o.frustumCulled = false; terug.push(() => { o.frustumCulled = true; }); } if (o.isInstancedMesh && !o.count) { o.count = 1; terug.push(() => { o.count = 0; }); } });
  try { teken(); } finally { terug.forEach((f) => f()); }
}

/* ---------- de meter: zakt snel als de telefoon het niet haalt, klimt als het lang goed gaat, en onthoudt wat te zwaar was (een dag later mag hij het nog eens proberen) ----------
   top = het mooiste niveau, begin = { kw, plafond } van de vorige keer, zet(kw) = pas het beeld aan, bewaar(stand), klim() = mag het nu mooier (niet midden in een spel) */
export function maakMeter({ top, begin, zet, bewaar = () => {}, klim = () => true }) {
  const heel = (x, n) => Number.isInteger(x) && x >= 0 && x <= top ? x : n; const dag = Math.floor(Date.now() / 864e5); let plafond = Math.min(top, heel(begin && begin.plafond, top) + (begin && begin.dag && begin.dag !== dag ? 1 : 0)), kw = Math.min(plafond, heel(begin && begin.kw, top - 1)), n = 0, som = 0, goed = 0, rust = 45, ritme = 1 / 60, start = kw, eerst = 0, traag = 0, kan = begin && begin.dag >= dag - 1 ? heel(begin.kan, -1) : -1;   // kan = het mooiste niveau dat hier al eens vol tempo haalde
  const leg = () => bewaar({ kw, plafond, dag, kan }), naar = (k) => { kw = k; n = som = goed = traag = 0; rust = 30; zet(k); leg(); };
  return {
    get kw() { return kw; },
    stap(dt) {
      if (dt > .3) { rust = Math.max(rust, 60); n = som = 0; return; }                        // app was even weg
      if (rust > 0) { rust--; return; } som += Math.min(dt, .06); if (++n < 40 && som < 1.2) return;
      const m = som / n; n = som = 0;
      if (ritme > .02 && m < .025) { ritme = 1 / 60; }                            // spaarstand is weer uit
      if (m > ritme * 1.24) {
        if (m < ritme * 2.6 && !traag++) return;                                  // één hapering (een spel dat laadt) telt niet, twee keer achter elkaar wel
        if (ritme < .02 && kw <= kan && Math.abs(m - 1 / 30) < .0015 && klim()) { ritme = 1 / 30; traag = 0; return; }   // dit haalde hij eerder wel: spaarstand, dus niets lelijker maken
        goed = 0; if (!eerst) { eerst = m; start = kw; }
        if (kw > 0) { plafond = kw - 1; return naar(m > ritme * 2.6 && kw > 1 ? kw - 2 : kw - 1); }
        // helemaal onderaan en nog precies even traag: dan ligt het niet aan het beeld maar aan de spaarstand (30 beelden per seconde). Dan mag het weer mooier
        if (ritme < .02 && Math.abs(m - 1 / 30) < .0025 && Math.abs(eerst - m) < .004) { ritme = 1 / 30; plafond = top; naar(start); }
        return;
      }
      eerst = traag = 0; if (kw > kan && m < .0185) { kan = kw; leg(); } goed += m * 40; if (goed > 9 && kw < plafond && klim()) naar(kw + 1);
    }
  };
}

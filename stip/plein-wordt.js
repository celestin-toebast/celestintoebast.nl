// Stip wordt je personage: het bolletje springt op, tolt in een bol van gloed, en daar komt je personage uit. Bij het weggaan andersom.
// Het bolletje leeft alleen tijdens de verandering. De tijden staan in T, in seconden.
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, zacht = (k) => { k = klem(k); return k * k * (3 - 2 * k); }, stuk = (t, a, b) => klem((t - a) / (b - a));
const T = { op: 1, tol: 1.1, ruil: 2.2, land: 2.62, om: 3.35, klaar: 4.05 }, WEG = { ruil: .5, klaar: 1.35 }, OMKLEED = { ruil: .5, klaar: 1.1 };

// een bol van gloed met stromende banen, wit van binnen en rood aan de rand
export function maakGloedbol(THREE) {
  const u = { t: { value: 0 }, a: { value: 0 } }, g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 n, e, p; void main(){ vec4 q = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); e = normalize(-q.xyz); p = position; gl_Position = projectionMatrix * q; }',
    fragmentShader: `varying vec3 n, e, p; uniform float t, a; void main(){ float d = clamp(dot(normalize(n), normalize(e)), 0., 1.), h = atan(p.x, p.z), baan = .5 + .5 * sin(h * 3. + p.y * 9. - t * 17. + 1.4 * sin(p.y * 5. + t * 6.)), fijn = .5 + .5 * sin(h * 7. - p.y * 15. - t * 23.);
      float dek = smoothstep(.0, .34, d) * smoothstep(0., .75, a * 1.25 - .25 * (1. - baan)); vec3 k = mix(vec3(1.05, .05, .03), vec3(1.7, .42, .08), baan * .8 + fijn * .2); k = mix(k, vec3(1.9, 1.55, 1.1), smoothstep(.55, 1.05, d) * smoothstep(.5, 1., a) * (.55 + .45 * baan)); gl_FragColor = vec4(k * dek, dek); }` });
  const bol = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), mat); bol.renderOrder = 5; g.add(bol);
  const lint = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.15, .4), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), ringen = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.22 + i * .13, .013, 6, 72, TAU * .72), lint); m.rotation.set(1.2 + i * .5, i * 1.1, 0); m.renderOrder = 6; g.add(m); return m; });
  g.visible = false;
  return { g, stap(t, a, r) { u.t.value = t; u.a.value = a; g.visible = a > .01; g.scale.setScalar(r); lint.opacity = a * .9; ringen.forEach((m, i) => { m.rotation.z = t * (7 + i * 2) * (i % 2 ? -1 : 1); m.rotation.x = 1.2 + i * .5 + .3 * Math.sin(t * 3 + i); }); }, weg() { g.removeFromParent(); bol.geometry.dispose(); mat.dispose(); lint.dispose(); ringen.forEach((m) => m.geometry.dispose()); } };
}

// soort: 'aan' (bolletje wordt personage, met camera), 'weg' (personage wordt bolletje), 'omkleed' (in de kleedkamer).
// van en naar zijn figuren met pak en stap. zet({ y, draai, van, naar }) hoeft niet: alles gebeurt op tol en de twee figuren zelf.
export function maakVerandering(THREE, { soort, van, naar, tol, vonk, plek, geluid, kalm = false }) {
  const gloed = maakGloedbol(THREE), D = soort === 'aan' ? T : soort === 'weg' ? WEG : OMKLEED; tol.add(gloed.g); let t = 0, geruild = false, geland = false, sprong = false, draai = 0, y = 0;
  const begin = [van.pak.scale.clone(), naar.pak.scale.clone()], maat = (f, i, k, plat = 1) => f.pak.scale.set(begin[i].x * k / Math.sqrt(plat), begin[i].y * k * plat, begin[i].z * k / Math.sqrt(plat));
  const vonken = (n, meer) => { const p = plek(); vonk(n, p.x, p.y + 1 + y, p.z, { kleur: 0xffb040, kracht: 4, spreid: 6, op: 3, zw: 6, maat: .08, duur: .9, ...meer }); };
  const ruil = () => { geruild = true; van.pak.visible = false; naar.pak.visible = true; geluid.dreun(); vonken(46); vonken(18, { kleur: 0xffffff, spreid: 8, maat: .06 }); };
  naar.pak.visible = false;
  return {
    get t() { return t; }, get geruild() { return geruild; }, get draai() { return draai; }, get y() { return y; }, soort,
    // geeft true als het klaar is
    stap(dt) {
      t += dt;
      if (soort === 'aan') {
        if (t > T.op && !sprong) { sprong = true; geluid.poort(); const p = plek(); vonk(8, p.x, p.y + .1, p.z, { kleur: 0xe8d8c8, spreid: 2.4, op: 1, zw: 3, maat: .1 }); }
        const omhoog = zacht(stuk(t, T.op, T.op + .75)), val = stuk(t, T.ruil + .08, T.land); y = kalm ? 0 : (1.25 * omhoog + .06 * Math.sin(t * 5) * omhoog) * (1 - val * val);
        draai = (kalm ? 0 : zacht(stuk(t, T.tol, T.land)) * TAU * 5) + zacht(stuk(t, T.om, T.klaar - .1)) * Math.PI;
        const a = zacht(stuk(t, T.tol + .1, T.ruil - .12)) * (1 - zacht(stuk(t, T.ruil + .06, T.ruil + .42))), pers = stuk(t, .8, T.op) * (1 - stuk(t, T.op, T.op + .12));
        if (!geruild) { maat(van, 0, 1 + .12 * a, 1 - .22 * pers + .14 * stuk(t, T.op, T.op + .1) * (1 - stuk(t, T.op + .1, T.op + .4))); if (a > .1 && Math.random() < dt * 40) { const p = plek(), h = Math.random() * TAU; vonk(1, p.x + Math.sin(h) * 1.5, p.y + y + .4 + Math.random() * 1.6, p.z + Math.cos(h) * 1.5, { kleur: 0xffa030, kracht: 3, spreid: .6, op: 1.6, zw: -1, maat: .07 }); } if (t >= T.ruil) ruil(); }
        if (geruild) { const k = stuk(t, T.ruil, T.ruil + .6), veer = 1 - Math.exp(-6 * k) * Math.cos(k * 11) * .42 * (1 - k); const plat = geland ? 1 - .1 * Math.sin(stuk(t, T.land, T.land + .3) * Math.PI) : 1; maat(naar, 1, veer, plat); }
        if (t >= T.land && !geland) { geland = true; geluid.dreun(); geluid.record(); const p = plek(); vonk(26, p.x, p.y + .1, p.z, { kleur: 0xd8c4b0, spreid: 5, op: 1.2, zw: 3, maat: .13 }); }
        gloed.g.position.y = lerp(-.28, .02, stuk(t, T.tol, T.ruil)); gloed.stap(t, a, lerp(.86, 1.08, zacht(stuk(t, T.tol, T.ruil + .3))));
        van.stap(dt, t < .95 ? 'hallo' : 'sprong', 0); if (geruild || t > T.ruil - .4) naar.stap(dt, t < T.land - .12 ? 'salto' : 'wacht', 0);
      } else {
        const a = zacht(stuk(t, 0, D.ruil - .06)) * (1 - zacht(stuk(t, D.ruil + .05, D.ruil + .45))); draai = kalm ? 0 : zacht(stuk(t, .05, D.ruil + .4)) * TAU * 2; y = kalm ? 0 : .3 * Math.sin(stuk(t, 0, D.ruil + .35) * Math.PI);
        if (!sprong) { sprong = true; geluid.turbo(); } if (!geruild && t >= D.ruil) ruil(); if (geruild) { const k = stuk(t, D.ruil, D.ruil + .55); maat(naar, 1, 1 - Math.exp(-6 * k) * Math.cos(k * 11) * .42 * (1 - k)); }
        gloed.g.position.y = 0; gloed.stap(t, a, 1.2 + .1 * a); van.stap(dt, 'wacht', 0); if (geruild) naar.stap(dt, soort === 'weg' ? 'hallo' : 'wacht', 0);
      }
      return t >= D.klaar;
    },
    // 0 = camera van de verandering, 1 = de gewone camera
    camera: () => zacht(stuk(t, T.om - .1, T.klaar)),
    klaar() { geruild || ruil(); van.pak.scale.copy(begin[0]); naar.pak.scale.copy(begin[1]); gloed.weg(); }
  };
}

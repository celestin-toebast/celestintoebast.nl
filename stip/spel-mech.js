// Stip Sprint, cyborg-Stip: strak glanzend pantser, zwart vizier met lichtogen en zijn witte krul. Upgrades zie je op zijn lijf terug.
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// naam, prijs, pantser, tweede kleur, licht
export const LAK = { stip: ['Stip', 0, 0xf2f4f6, 0xd8101a, 0x39d8ff], rood: ['Rood', 120, 0xd8101a, 0xf2f4f6, 0xffffff], oceaan: ['Oceaan', 250, 0x0f4fd0, 0xe8f0ff, 0xffa020], nacht: ['Nacht', 450, 0x12141c, 0x343a4c, 0xff2d9a], goud: ['Goud', 900, 0xf0a020, 0x17181f, 0xfff0b0] };

export function maakMech(THREE, voeg) {
  const lak = () => new THREE.MeshPhysicalMaterial({ roughness: .24, metalness: .05, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.5 });
  const M = { een: lak(), twee: lak(), koolstof: new THREE.MeshStandardMaterial({ color: 0x14161d, roughness: .42, metalness: .55, envMapIntensity: 1.3 }), staal: new THREE.MeshStandardMaterial({ color: 0x9aa4b0, roughness: .22, metalness: .95, envMapIntensity: 1.6 }), vizier: new THREE.MeshPhysicalMaterial({ color: 0x05070b, roughness: .06, metalness: .2, clearcoat: 1, envMapIntensity: 1.8 }), krul: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, clearcoat: .8 }), licht: new THREE.MeshBasicMaterial() };
  const V2 = (l) => l.map((p) => new THREE.Vector2(...p));
  // glad omwentelingslichaam door een paar punten [straal, hoogte]
  const geos = [], houd = (g) => { geos.push(g); return g; }, lat = (l, n = 28) => houd(new THREE.LatheGeometry(new THREE.SplineCurve(V2(l)).getPoints(22).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), n));
  const G = { bol: houd(new THREE.SphereGeometry(1, 36, 24)), doos: houd(new THREE.BoxGeometry(1, 1, 1)), rol: houd(new THREE.CylinderGeometry(1, 1, 1, 28)), ring: houd(new THREE.TorusGeometry(1, .06, 10, 44)), cap: houd(new THREE.CapsuleGeometry(1, 2, 8, 20)), kap: houd(new THREE.SphereGeometry(1, 30, 16, 0, TAU, 0, Math.PI * .56)), oog: houd(new THREE.CapsuleGeometry(1, 1.5, 6, 16)), boogoog: houd(new THREE.TorusGeometry(1, .34, 8, 18, Math.PI)), vlam: houd(new THREE.ConeGeometry(1, 1, 18).rotateX(Math.PI).translate(0, -.5, 0)),
    borst: lat([[0, -.02], [.13, 0], [.17, .1], [.235, .24], [.25, .34], [.19, .44], [.07, .5], [0, .5]]), dij: lat([[0, .03], [.095, 0], [.118, -.1], [.1, -.24], [.072, -.35], [0, -.37]]), scheen: lat([[0, .02], [.07, 0], [.092, -.1], [.078, -.24], [.05, -.37], [0, -.385]]), onderarm: lat([[0, .01], [.055, 0], [.075, -.08], [.066, -.2], [.045, -.27], [0, -.28]]), bovenarm: lat([[0, .02], [.06, 0], [.062, -.1], [.046, -.22], [0, -.23]], 20) };
  { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.3, .1, .62, .42); s.quadraticCurveTo(.34, .3, .02, .3); s.closePath(); G.vin = houd(new THREE.ExtrudeGeometry(s, { depth: .02, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, -.01)); }
  const zet = (geo, m, ouder, p, s = 1, r) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...[].concat(s, s, s).slice(0, 3)); if (r) o.rotation.set(...r); ouder.add(o); return o; };
  const groep = (ouder, p) => { const g = new THREE.Group(); g.position.set(...p); ouder.add(g); return g; }, kant = (fn) => [-1, 1].map(fn), los = (o) => { o.userData.rotor = 1; return o; };   // 'los' = niet samenvoegen

  const pak = new THREE.Group(), heup = groep(pak, [0, .9, 0]);
  zet(G.bol, M.koolstof, heup, [0, 0, 0], [.15, .1, .12]); zet(G.bol, M.een, heup, [0, .01, -.03], [.155, .075, .11]); zet(G.bol, M.een, heup, [0, -.01, .045], [.1, .075, .085]);
  const romp = groep(heup, [0, .06, 0]); for (let i = 0; i < 4; i++) zet(G.rol, i % 2 ? M.staal : M.koolstof, romp, [0, .03 + i * .045, 0], [.115 + i * .006, .042, .088 + i * .005]);
  // borst en rug: één gladde schaal, met een lichtlijn over de ruggengraat
  const borst = groep(romp, [0, .16, 0]); zet(G.borst, M.een, borst, [0, 0, 0], [1, 1, .72]); zet(G.bol, M.twee, borst, [0, .27, .075], [.17, .13, .125]); zet(G.bol, M.twee, borst, [0, .3, -.085], [.185, .15, .11]); zet(G.rol, M.koolstof, borst, [0, .5, 0], [.06, .08, .06]);
  zet(G.cap, M.licht, borst, [0, .13, -.145], [.011, .04, .012], [-.33, 0, 0]); zet(G.rol, M.koolstof, borst, [0, .33, -.187], [.068, .03, .068], [Math.PI / 2, 0, 0]); zet(G.ring, M.licht, borst, [0, .33, -.203], [.05, .05, .16]); zet(G.bol, M.licht, borst, [0, .33, -.2], [.02, .02, .008]);
  zet(G.rol, M.koolstof, borst, [0, .3, .195], [.045, .02, .045], [Math.PI / 2, 0, 0]); zet(G.bol, M.licht, borst, [0, .3, .2], [.03, .03, .012]);
  // platte stuwers in de schouderbladen
  const raket = kant((k) => { const r = groep(borst, [k * .115, .2, -.175]); r.rotation.set(.22, 0, k * .12); zet(G.cap, M.koolstof, r, [0, 0, 0], [.042, .05, .036]); zet(G.rol, M.staal, r, [0, -.105, 0], [.036, .04, .031]); zet(G.rol, M.licht, r, [0, -.127, 0], [.026, .006, .022]); return r; });
  const vM = () => new THREE.MeshBasicMaterial({ transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }), vlamM = vM(), vlamK = vM(), vlammen = raket.map((r) => { const g = groep(r, [0, -.13, 0]); zet(G.vlam, vlamM, g, [0, 0, 0], [.055, 1, .05]); zet(G.vlam, vlamK, g, [0, 0, 0], [.028, .6, .026]); return g; });
  const vin = [0, 1, 2].map((i) => { const g = groep(borst, [0, .24 - i * .075, -.17]); kant((k) => { const w = zet(G.vin, i % 2 ? M.twee : M.een, g, [k * .1, 0, 0], [k * (.8 - i * .14), .62 - i * .1, 1]); w.rotation.set(.1, k * .35, k * -.15 * i); zet(G.cap, M.licht, g, [k * (.33 - i * .045), .15 - i * .045, -.085 + i * .008], [.006, .045, .006], [0, 0, k * (-.95 - i * .15)]); }); return g; });

  // hoofd: glad en rond zoals Stip, met zijn krul
  const hoofd = groep(borst, [0, .72, .01]); zet(G.bol, M.twee, hoofd, [0, 0, 0], [.215, .205, .21]); zet(G.bol, M.vizier, hoofd, [0, -.005, .035], [.192, .145, .188]); kant((k) => { zet(G.rol, M.een, hoofd, [k * .205, -.01, 0], [.066, .04, .066], [0, 0, Math.PI / 2]); zet(G.ring, M.licht, hoofd, [k * .226, -.01, 0], [.042, .042, .1], [0, Math.PI / 2, 0]); }); zet(G.cap, M.licht, hoofd, [0, -.08, -.196], [.05, .001, .008], [.4, 0, Math.PI / 2]);
  const krul = groep(hoofd, [0, .19, 0]); { const c = new THREE.CatmullRomCurve3([[-.05, -.02, 0], [.05, .06, 0], [.06, .13, 0], [-.03, .19, 0], [-.05, .27, 0], [.03, .33, 0], [.1, .29, 0], [.075, .24, 0]].map((p) => new THREE.Vector3(...p))), g = houd(new THREE.TubeGeometry(c, 60, .036, 14)), a = g.attributes.position, m = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i <= 60; i++) { c.getPointAt(i / 60, m); const f = 1.25 - .8 * (i / 60) ** 1.6; for (let j = 0; j <= 14; j++) { const n = i * 15 + j; q.fromBufferAttribute(a, n).sub(m).multiplyScalar(f).add(m); a.setXYZ(n, q.x, q.y, q.z); } } g.computeVertexNormals(); zet(g, M.krul, krul, [0, 0, 0]); c.getPointAt(1, m); zet(G.bol, M.krul, krul, m.toArray(), .017); }
  const oog = kant((k) => { const g = groep(hoofd, [k * .075, 0, .207]); g.rotation.y = k * .3; const a = los(zet(G.oog, M.licht, g, [0, 0, 0], [.024, .022, .01])), b = los(zet(G.boogoog, M.licht, g, [0, -.015, 0], [.033, .036, .03])); return { g, a, b }; });
  // ster-upgrade: een lichtkrans boven zijn hoofd die per niveau verder dichtgaat
  const krans = groep(hoofd, [0, .3, -.02]); krans.rotation.x = -.18; const stuk = [0, 1, 2, 3, 4].map((i) => { const g = houd(new THREE.TorusGeometry(.2, .009, 8, 14, TAU / 5 - .22).rotateX(Math.PI / 2).rotateY(i * TAU / 5)); return los(zet(g, M.licht, krans, [0, 0, 0])); });

  const arm = kant((k) => { const s = groep(borst, [k * .27, .36, 0]); zet(G.bol, M.koolstof, s, [0, 0, 0], .072); zet(G.kap, M.een, s, [k * .02, .012, 0], [.105, .1, .11], [0, 0, -k * .45]); zet(G.bovenarm, M.koolstof, s, [k * .012, -.04, 0]); const e = groep(s, [k * .012, -.28, 0]); zet(G.bol, M.staal, e, [0, 0, 0], .046); zet(G.onderarm, M.een, e, [0, -.03, 0]); zet(G.cap, M.licht, e, [k * .068, -.13, 0], [.006, .035, .01]);
    zet(G.bol, M.koolstof, e, [0, -.35, 0], [.045, .058, .05]); zet(G.cap, M.koolstof, e, [0, -.4, .02], [.036, .012, .034], [.5, 0, 0]); const spoel = [0, 1, 2, 3, 4].map((i) => los(zet(G.ring, M.licht, e, [0, -.07 - i * .042, 0], [.084 - i * .004, .084 - i * .004, .11], [Math.PI / 2, 0, 0]))); return { s, e, spoel }; });
  const been = kant((k) => { const h = groep(heup, [k * .105, -.03, 0]); zet(G.bol, M.koolstof, h, [0, 0, 0], .08); zet(G.dij, M.een, h, [0, -.03, 0]); const kn = groep(h, [0, -.41, 0]); zet(G.bol, M.staal, kn, [0, 0, 0], .06); zet(G.bol, M.twee, kn, [0, .005, .035], [.055, .065, .045]); zet(G.scheen, M.een, kn, [0, -.04, 0]); zet(G.cap, M.licht, kn, [0, -.18, -.082], [.007, .05, .008], [-.06, 0, 0]);
    const v = groep(kn, [0, -.425, 0]); zet(G.bol, M.staal, v, [0, 0, 0], .042); zet(G.cap, M.twee, v, [0, -.012, .05], [.058, .055, .038], [Math.PI / 2, 0, 0]); zet(G.cap, M.koolstof, v, [0, -.037, .05], [.056, .06, .022], [Math.PI / 2, 0, 0]); const geluk = [0, 1, 2, 3, 4].map((i) => los(zet(G.bol, M.licht, h, [k * (.108 - Math.abs(i - 1) * .006), -.1 - i * .055, 0], [.012, .017, .017]))); return { h, kn, v, geluk }; });
  voeg(pak, false); pak.traverse((o) => { if (o.isMesh && !o.material.transparent && o.material !== M.licht) { o.castShadow = true; o.receiveShadow = true; } });

  // schild: een dunne bel van zeshoekjes
  const sU = { t: { value: 0 }, k: { value: new THREE.Color() }, s: { value: 0 } }, schild = new THREE.Mesh(G.bol, new THREE.ShaderMaterial({ uniforms: sU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n, e, p; void main(){ vec4 q = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); e = normalize(-q.xyz); p = position; gl_Position = projectionMatrix * q; }',
    fragmentShader: 'varying vec3 n, e, p; uniform float t, s; uniform vec3 k; float hex(vec2 q){ q = abs(q); return max(dot(q, vec2(.5, .866)), q.x); } void main(){ vec2 u = vec2(atan(p.x, p.z) * 4.2, p.y * 5.), r = vec2(1., 1.732), a = mod(u, r) - r * .5, b = mod(u - r * .5, r) - r * .5, g = dot(a, a) < dot(b, b) ? a : b; float rand = smoothstep(.43, .5, hex(g)), f = pow(1. - abs(dot(n, e)), 2.4); gl_FragColor = vec4(k * (f * 1.1 + rand * (.1 + f * .8 + .25 * smoothstep(.9, 1., sin(p.y * 3. - t * 3.)))), s); }' })); schild.position.y = 1; schild.visible = false; pak.add(schild);

  const accent = new THREE.Color(); let t = 0, vuur = 0, p = null, heeftSchild = false, slinger = 0;
  // houding: heup hoogte, romp voorover, romp opzij, draai, heup/knie links, heup/knie rechts, arm/elleboog links, arm/elleboog rechts, armen wijd, hoofd knik
  const HOUD = {
    ren: (f, h) => { const s = Math.sin(f), c = Math.cos(f); return [.87 + .05 * Math.cos(f * 2 + .5), .24 + h * .16, 0, .2 * s, -1.02 * s - .32, .32 + 1.45 * Math.max(0, c), 1.02 * s - .32, .32 + 1.45 * Math.max(0, -c), 1.05 * s, -1.5, -1.05 * s, -1.5, .1, -.2 - h * .12]; },
    sprong: () => [.98, .12, 0, .15, -1.25, 1.7, .5, .75, .9, -.5, -1.5, -.7, .5, -.1],
    duik: () => [.27, -.92, .1, -.25, -1.5, .12, -1.05, 1.75, 1.15, -.25, -.5, -1.1, .4, .75],
    wacht: () => [.885 + .006 * Math.sin(t * 2.2), .02, .02 * Math.sin(t * 1.1), .12 * Math.sin(t * .7), -.06, .1, .05, .06, .12, -.3, -2.75, -.35, .16 + .1 * Math.sin(t * 7), .03 * Math.sin(t * 1.4)],
    val: () => [.9, .2, 0, 0, -.9 + .5 * Math.sin(t * 17), .9, .3 + .5 * Math.sin(t * 15), .7, -2 + Math.sin(t * 19) * .7, -.5, -1.4 + Math.sin(t * 16) * .7, -.5, .9, -.2],
    sip: () => [.5, .38 + .015 * Math.sin(t * 2), 0, 0, -1.45, 1.75, .12, 1.45, -.75, -.6, .1, -.2, .12, .45],                  // op één knie
    juich: () => { const j = Math.abs(Math.sin(t * 6)); return [.86 + .12 * j, -.08, 0, 0, -.25 * j, .5 * j, .1, .2, -2.95, -.15, -2.95, -.15, .35 + .15 * Math.sin(t * 12), -.15]; }
  };
  return {
    pak, romp, raketten: raket,
    kleur(n) { const l = LAK[n] || LAK.stip; M.een.color.set(l[2]); M.twee.color.set(l[3]); accent.set(l[4]); M.licht.color.copy(accent).multiplyScalar(2.4); vlamM.color.copy(accent).multiplyScalar(1.5); vlamK.color.setScalar(2.4); sU.k.value.copy(accent); M.een.metalness = n === 'goud' ? .75 : n === 'nacht' ? .4 : .05; },
    // niveaus van de winkel zichtbaar maken
    upgrades(n, schildAan) { vin.forEach((g, i) => { g.visible = n.koffie > i * 2; }); stuk.forEach((o, i) => { o.visible = n.dubbel > i; }); been.forEach((b) => b.geluk.forEach((o, i) => { o.visible = n.geluk > i; })); arm.forEach((a) => a.spoel.forEach((o, i) => { o.visible = n.magneet > i; })); heeftSchild = schildAan > 0; },
    stap(dt, modus, tempo, turbo) {
      t += dt; const f = t * klem(tempo * .86, 12, 21), d = HOUD[modus](f, klem((tempo - 14) / 16)), k = 1 - Math.exp(-dt * (modus === 'ren' ? 30 : 16)); p = p && dt ? p.map((a, i) => a + (d[i] - a) * k) : d;
      heup.position.y = p[0]; heup.rotation.set(modus === 'duik' ? 0 : p[1] * .3, p[3] * .5, 0); romp.rotation.set(p[1] * .7, -p[3], p[2]); hoofd.rotation.set(p[13], p[3] * .5, 0);
      been.forEach((b, i) => { const h = p[4 + i * 2], n = p[5 + i * 2]; b.h.rotation.set(h, 0, modus === 'duik' ? (i ? .1 : -.1) : 0); b.kn.rotation.x = n; b.v.rotation.x = klem(-(h + n) * .75, -.7, .6); }); arm.forEach((a, i) => { a.s.rotation.set(p[8 + i * 2], 0, (i ? 1 : -1) * p[12]); a.e.rotation.x = p[9 + i * 2]; });
      vuur += ((turbo ? 1 : modus === 'sprong' ? .6 : modus === 'ren' ? .22 : modus === 'duik' ? .35 : 0) - vuur) * (1 - Math.exp(-dt * 12)); vlammen.forEach((g, i) => { g.visible = vuur > .03; g.scale.set(.8 + vuur * .6, vuur * (.85 + .25 * Math.sin(t * 61 + i * 2)), .8 + vuur * .6); });
      slinger += ((modus === 'ren' ? -.28 - .1 * Math.sin(f * 2) : modus === 'sprong' ? .25 : .05 * Math.sin(t * 2)) - slinger) * (1 - Math.exp(-dt * 10)); krul.rotation.x = slinger; krans.rotation.y = t * 1.2;
      const blij = modus === 'juich', sip = modus === 'sip', dicht = !blij && t % 3.7 < .12; oog.forEach((o, i) => { o.a.visible = !blij; o.b.visible = blij; o.a.scale.y = dicht ? .003 : sip ? .012 : modus === 'val' ? .03 : .022; o.a.rotation.z = sip ? (i ? -1 : 1) * .9 : 0; });
      sU.t.value = t; sU.s.value += ((heeftSchild ? 1 : 0) - sU.s.value) * (1 - Math.exp(-dt * 9)); schild.visible = sU.s.value > .02; schild.scale.set(.72, 1.14, .72).multiplyScalar(.7 + .3 * sU.s.value); schild.position.y = p[0] + .1;
    },
    opruimen() { geos.forEach((g) => g.dispose()); }
  };
}

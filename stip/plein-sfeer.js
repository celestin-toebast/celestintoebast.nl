// Leven op het eiland: bonte ballonnen aan de hemel, vuurwerk als er iets te vieren is, en rond kerst een boom met cadeaus en wat sneeuw.
// Alles in een paar tekenopdrachten, zodat een iPhone 13 het niet merkt.
const TAU = Math.PI * 2, toeval = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); }, KLEUR = [0xff5a3a, 0xffc040, 0x4ad0ff, 0x6df09a, 0xff70c8, 0xb48aff];
// kerst van 18 december tot en met 5 januari, vuurwerk op oudejaarsavond en nieuwjaarsnacht
export const seizoen = (d = new Date()) => { const m = d.getMonth(), g = d.getDate(), u = d.getHours(); return { kerst: (m === 11 && g >= 18) || (m === 0 && g <= 5), oudNieuw: (m === 11 && g === 31 && u >= 18) || (m === 0 && g === 1 && u < 3), cadeau: m === 11 && g >= 24 && g <= 26 ? `${d.getFullYear()}-${g}` : '' }; };
export const BOOM = { x: -7.2, z: 3.6, r: 1.55 };

export function maakSfeer(THREE, wereld, scene, grond, { kerst = false, oudNieuw = false, nacht = true } = {}) {
  const S = wereld.S, weg = [], vast = (x) => { weg.push(x); return x; }, tijd = { value: 0 }, groep = new THREE.Group(), o3 = new THREE.Object3D(), kl = new THREE.Color(); scene.add(groep); wereld.thuis.push(groep); let ballonnen = null;

  /* bonte ballonnen die langzaam opstijgen, elk met een eigen kleur en strepen. De beweging zit in de shader */
  if (nacht) {
    const N = 40, g = vast(new THREE.LatheGeometry([[.12, -.78], [.13, -.62], [.05, -.6], [.2, -.45], [.42, -.12], [.5, .16], [.4, .42], [.18, .55], [0, .58]].map((q) => new THREE.Vector2(...q)), 12)), m = vast(new THREE.ShaderMaterial({ uniforms: { t: tijd }, fog: false,
      vertexShader: 'attribute vec4 w; uniform float t; varying float h, a, li, st; varying vec3 kl; void main(){ h = position.y; st = step(.5, fract(uv.x * 6.)); li = dot(normalize(normal), normalize(vec3(-.5, .75, .45))) * .5 + .5; float kn = floor(w.w * 97.); kl = .55 + .45 * cos(6.2832 * (kn * .23 + vec3(0., .36, .66))); float f = fract(w.w + t * .0065 * (.7 + .6 * fract(w.w * 7.))); a = smoothstep(0., .08, f) * (1. - smoothstep(.82, 1., f)); vec3 p = position * w.z * (.4 + .6 * a); p += vec3(w.x + sin(t * .13 + w.w * 40.) * 2.5 + f * 9., -14. + f * 66., w.y + cos(t * .1 + w.w * 23.) * 2.5); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
      fragmentShader: 'varying float h, a, li, st; varying vec3 kl; void main(){ vec3 c = mix(kl, vec3(1., .95, .86), st * .85); if (h < -.59) c = vec3(.45, .24, .10); gl_FragColor = vec4(c * mix(vec3(.42, .46, .72), vec3(1.12, 1., .84), li) * (.6 + .4 * a), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' }));
    const l = new THREE.InstancedMesh(g, m, N), w = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const h = toeval(i) * TAU, r = 44 + toeval(i + 50) * 62; w.set([Math.cos(h) * r, Math.sin(h) * r, 2 + toeval(i + 90) * 1.8, toeval(i + 130)], i * 4); l.setMatrixAt(i, o3.matrix); } g.setAttribute('w', new THREE.InstancedBufferAttribute(w, 4)); l.frustumCulled = false; ballonnen = l; groep.add(l); weg.push(l);
  }

  /* kerst: een boom met lichtjes, slingers en cadeaus op het plein */
  let sneeuw = null; if (kerst) {
    const y0 = grond.hoogte(BOOM.x, BOOM.z), b = S.bouwer(), [X, Z] = [BOOM.x, BOOM.z];
    b.leg('steen', S.draai([[0, 0], [1.25, 0], [1.25, .16], [1.12, .24], [0, .24]], 20), S.K.steen, [X, y0, Z]); b.leg('hout', S.zuil, S.K.hout, [X, y0 + .2, Z], [.2, .8, .2]);
    // de takken: getande kegels over elkaar, met een randje sneeuw op de punten
    const laag = (r, h, wit) => { const n = 15, p = [], q = []; const ring = (rr, y, kn) => Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * TAU, u = i % 2 ? 1 : 1 - kn; return [Math.cos(a) * rr * u, y - (i % 2 ? .16 * r : 0), Math.sin(a) * rr * u]; }), A = ring(r, 0, .2), B = ring(r * .9, .05 * h + .05, .16), T = [0, h, 0], O = [0, .12, 0]; for (let i = 0; i < n * 2; i++) { const j = (i + 1) % (n * 2); if (wit) q.push(A[j], A[i], B[i], A[j], B[i], B[j]); else q.push(A[j], A[i], T, A[i], A[j], O); } q.forEach((v) => p.push(...v)); const g = vast(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
    const LAAG = [[1.75, 1.7, .75], [1.5, 1.6, 1.55], [1.22, 1.45, 2.3], [.92, 1.25, 3], [.6, 1.05, 3.65]]; LAAG.forEach(([r, h, y], i) => { const rot = [0, i * .7, 0]; b.leg('glad', laag(r, h, false), i % 2 ? 0x1f7a4a : 0x1a6b42, [X, y0 + y, Z], 1, rot); b.leg('glad', laag(r * 1.015, h, true), 0xeaf2ff, [X, y0 + y + .015, Z], 1, rot); });
    // slinger en ballen
    const kraal = vast(new THREE.IcosahedronGeometry(1, 2)), opBoom = (f) => { const y = .85 + f * 3.55, r = 1.72 * Math.pow(1 - f, .82) + .14; return [y, r]; };
    for (let i = 0; i < 26; i++) { const f = (i + .5) / 26, [y, r] = opBoom(f * .92), a = i * 2.4; b.leg(i % 3 ? 'lak' : 'goud', kraal, i % 3 ? [0xe02a34, 0x2f7de0][i % 3 - 1] : S.K.goud, [X + Math.cos(a) * r, y0 + y - .1, Z + Math.sin(a) * r], .115 + .03 * toeval(i)); }
    // cadeaus rond de voet
    [[1.55, .5, .62, 0xd82f3f, 0xffd257], [2.1, 1.25, .46, 0x2f7de0, 0xffffff], [1.6, 2.1, .54, 0x2c9a5c, 0xffd257], [1.75, -.45, .42, 0x8a5ae0, 0xffffff], [1.7, 3.5, .5, 0xf2a03a, 0xd82f3f], [1.6, 4.7, .6, 0xd82f3f, 0xffffff]].forEach(([r, a, s, k, l]) => { const x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r, h = s * .8, rot = [0, a * 1.7, 0]; b.leg('lak', S.doos(1, 1, 1, .04), k, [x, y0 + h / 2, z], [s, h, s], rot); b.leg('goud', S.doos(1, 1, 1, .02), l, [x, y0 + h / 2 + .005, z], [s * .18, h * 1.02, s * 1.03], rot); b.leg('goud', S.doos(1, 1, 1, .02), l, [x, y0 + h / 2 + .005, z], [s * 1.03, h * 1.02, s * .18], rot); for (const e of [-1, 1]) b.leg('goud', kraal, l, [x + e * s * .16, y0 + h + s * .08, z], [s * .19, s * .1, s * .12], [0, 0, e * .5]); });
    // de ster
    { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, e = (i + 1) / 10 * TAU + Math.PI / 2, r = i % 2 ? .17 : .42, q = i % 2 ? .42 : .17; for (const d of [.12, -.12]) p.push(...(d > 0 ? [[Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(e) * q, Math.sin(e) * q, 0], [0, 0, d]] : [[Math.cos(e) * q, Math.sin(e) * q, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], [0, 0, d]]).flat()); } const g = vast(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, vast(S.gloei(0xffb52e, 1.7))); m.position.set(X, y0 + 4.98, Z); m.rotation.y = Math.atan2(-X, 9 - Z) * .5; groep.add(m); }
    groep.add(b.klaar());
    // lichtjes die om de beurt oplichten
    const NL = 84, lg = vast(new THREE.IcosahedronGeometry(.052, 1)), lm = vast(new THREE.ShaderMaterial({ uniforms: { t: tijd }, vertexShader: 'attribute vec4 k; uniform float t; varying vec3 c; void main(){ float a = .45 + .55 * sin(t * 2.2 + k.w * 6.2832); c = k.rgb * (.5 + 2.6 * a * a); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position * (.85 + .3 * a), 1.); }', fragmentShader: 'varying vec3 c; void main(){ gl_FragColor = vec4(c, 1.); }' })), lk = new Float32Array(NL * 4), li = new THREE.InstancedMesh(lg, lm, NL);
    for (let i = 0; i < NL; i++) { const f = i / NL, [y, r] = opBoom(f * .97), a = f * TAU * 7.5; o3.position.set(X + Math.cos(a) * (r + .05), y0 + y - .02 + .05 * Math.sin(i * 1.3), Z + Math.sin(a) * (r + .05)); o3.updateMatrix(); li.setMatrixAt(i, o3.matrix); kl.set([0xffd890, 0xff5040, 0xffd890, 0x58b8ff, 0xffd890, 0x6cf08c][i % 6]); lk.set([kl.r, kl.g, kl.b, toeval(i)], i * 4); } lg.setAttribute('k', new THREE.InstancedBufferAttribute(lk, 4)); li.computeBoundingSphere(); groep.add(li); weg.push(li);
    wereld.botsers.push({ x: X, z: Z, r: BOOM.r });
    // sneeuwvlokken rond de camera
    const NS = 260, sg = vast(new THREE.BufferGeometry()), sp = new Float32Array(NS * 3); for (let i = 0; i < NS * 3; i++) sp[i] = toeval(i + 500); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sneeuw = new THREE.Points(sg, vast(new THREE.ShaderMaterial({ uniforms: { t: tijd, oog: { value: new THREE.Vector3() }, px: { value: 700 } }, transparent: true, depthWrite: false,
      vertexShader: 'uniform float t, px; uniform vec3 oog; varying float a; void main(){ vec3 m = vec3(26., 15., 26.), p = position * m; p.y -= t * (.7 + .6 * fract(position.x * 17.)); p.x += sin(t * .6 + position.z * 30.) * .6; p.z += cos(t * .5 + position.x * 30.) * .6; p = mod(p - oog + m * .5, m) - m * .5 + oog; vec4 q = viewMatrix * vec4(p, 1.); float d = -q.z; a = smoothstep(.8, 2.4, d) * (1. - smoothstep(9., 13., d)); gl_Position = projectionMatrix * q; gl_PointSize = px * (.045 + .035 * fract(position.y * 31.)) / max(d, .5); }',
      fragmentShader: 'varying float a; void main(){ float r = length(gl_PointCoord - .5); float k = smoothstep(.5, .12, r) * a * .85; if (k < .02) discard; gl_FragColor = vec4(vec3(.95, .97, 1.15), k); }' }))); sneeuw.frustumCulled = false; sneeuw.renderOrder = 6; scene.add(sneeuw); }

  /* vuurwerk uit de gewone vonken */
  const pijlen = []; let feest = 0, klok = 0, stil = 6;
  function pijl() { const h = Math.random() * TAU, r = 34 + Math.random() * 12; pijlen.push({ x: Math.cos(h) * r, z: Math.sin(h) * r, y: 2, top: 14 + Math.random() * 6, k: KLEUR[Math.floor(Math.random() * KLEUR.length)] }); }
  return {
    feest(sec = 5) { feest = Math.max(feest, sec); klok = 0; },
    // plein = loop je op het eiland (dan sneeuwt het), schaal = hoe groot een vlok op dit scherm is
    stap(dt, plein, cam, schaal) {
      tijd.value = (tijd.value + dt) % 7200; if (ballonnen) ballonnen.visible = plein; if (sneeuw) { sneeuw.visible = plein; sneeuw.material.uniforms.oog.value.copy(cam.position); sneeuw.material.uniforms.px.value = schaal; }
      if (!plein) return; feest -= dt; if (oudNieuw && (stil -= dt) <= 0) { stil = 5 + Math.random() * 6; feest = Math.max(feest, 1.4); }
      if (feest > 0 && (klok -= dt) <= 0) { klok = .35 + Math.random() * .4; pijl(); }
      for (let i = pijlen.length - 1; i >= 0; i--) { const p = pijlen[i]; p.y += dt * 17; wereld.vonk(1, p.x, p.y, p.z, { kleur: 0xffc878, kracht: 2.4, spreid: .4, op: -1, zw: 2, maat: .1, duur: .4 }); if (p.y < p.top) continue; pijlen.splice(i, 1); wereld.vonk(46, p.x, p.y, p.z, { kleur: p.k, kracht: 3.2, spreid: 7.5, op: 5.5, zw: 5, maat: .17, duur: 1.5 }); wereld.vonk(16, p.x, p.y, p.z, { kleur: 0xffffff, kracht: 3, spreid: 3, op: 3, zw: 4, maat: .12, duur: 1 }); }
    },
    opruimen() { scene.remove(groep); if (sneeuw) scene.remove(sneeuw); weg.forEach((x) => x.dispose()); }
  };
}

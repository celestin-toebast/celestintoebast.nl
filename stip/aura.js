// De uitstraling van je personage. Je ziet hem alleen even als je een nieuw niveau haalt, en in de kleedkamer als je hem bekijkt; tijdens het spelen en rondlopen staat hij uit (wens, 25-12-2026).
// Met elk niveau komt er iets bij. Alles in de kleur van het personage (gloed in personages.js), vanaf niveau 15 met goud erdoor.
// Zo licht mogelijk: de gloed op de huid zit in het materiaal van het figuur zelf (geen extra figuur), de rest is samen hooguit tien eenvoudige vormen die de telefoon zelf laat bewegen.
// maakAura(THREE, { kleur }) geeft { groep, huid(fig), zet(niveau), kleur(k), stap(dt, aan, x, y, z, yaw, vaart), opruimen }. De groep hangt aan de voeten van het figuur.
export const STAPPEN = [[1, 'Gewoon', 'Nog zonder uitstraling'], [2, 'Gloeiende huid', 'Een rand van licht'], [3, 'Lichtring', 'Een ring onder je voeten'], [4, 'Vonken', 'Ze draaien om je heen'], [5, 'Krachtlijnen', 'Licht loopt over je lijf'], [6, 'Staart van licht', 'Zie je als je rent'], [7, 'Kristallen', 'Ze zweven om je heen'], [8, 'Vlammen', 'Je staat in vuur en vlam'], [9, 'Lichtkroon', 'Zweeft boven je hoofd'], [10, 'Lichtvleugels', 'Groot en stralend'], [12, 'Bliksem', 'Het knettert om je heen'], [15, 'Goud', 'Alles met goud erdoor'], [20, 'Legende', 'Een zuil van licht tot in de lucht']];
export const stapVan = (n) => STAPPEN.filter(([k]) => k <= n).at(-1);

const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const RUIS = 'float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); } float ruis(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }';

export function maakAura(THREE, { kleur = 0xffb040 } = {}) {
  let bont = kleur === 'bont'; if (bont) kleur = 0xff5a5a;   // 'bont' = de kleur loopt langzaam door de regenboog
  const U = { tijd: { value: 0 }, sterk: { value: 0 }, rand: { value: 0 }, lijn: { value: 0 }, niv: { value: 1 }, k1: { value: new THREE.Color(kleur) }, k2: { value: new THREE.Color(kleur).lerp(new THREE.Color(0xffffff), .3) } }, basis = U.k2.value.clone(), GOUD = new THREE.Color(0xffc545);
  const groep = new THREE.Group(), weg = [], vast = (x) => { weg.push(x); return x; }; let niveau = 1, zicht = 0, draai = 0;
  const stof = (vertexShader, fragmentShader, meer = {}) => vast(new THREE.ShaderMaterial({ uniforms: { ...U, ...meer }, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const KOP = `uniform float tijd, sterk, niv; uniform vec3 k1, k2; varying vec2 u; varying float r; ${RUIS}`, UV = 'varying vec2 u; varying float r; void main(){ u = uv; vec4 q = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); r = abs(dot(n, normalize(-q.xyz))); gl_Position = projectionMatrix * q; }';
  const deel = (geo, mat, vanaf, orde = 3) => { const m = new THREE.Mesh(vast(geo), mat); m.userData.vanaf = vanaf; m.renderOrder = orde; m.visible = false; m.castShadow = m.receiveShadow = false; groep.add(m); return m; };

  /* ---------- 2 en 5: de huid zelf. Wordt één keer aan elk materiaal van het figuur gehangen ---------- */
  function huid(fig) {
    const mats = new Set(); fig.pak.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { if (m && (m.isMeshStandardMaterial) && !m.userData.aura) mats.add(m); }); });
    mats.forEach((m) => { const sleutel = m.customProgramCacheKey(), voor = m.onBeforeCompile; m.userData.aura = true; m.customProgramCacheKey = () => sleutel + '|aura'; m.onBeforeCompile = function (s, r) {
      voor.call(m, s, r); if (!s.fragmentShader.includes('#include <opaque_fragment>') || !s.vertexShader.includes('#include <begin_vertex>')) return;
      Object.assign(s.uniforms, { auT: U.tijd, auR: U.rand, auL: U.lijn, auK: U.k1, auW: U.k2 }); s.vertexShader = 'varying vec3 auP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nauP = position;');
      s.fragmentShader = 'varying vec3 auP; uniform float auT, auR, auL; uniform vec3 auK, auW;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ float q = 1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), e = q * q * q; outgoingLight += mix(auK, auW, e) * e * auR * (.85 + .15 * sin(auT * 3.));
        float w = auP.y * 9. + sin(auP.x * 11. + auP.z * 7.) * 1.1 + sin(auP.y * 5. - auP.x * 6.) * .8, l = 1. - abs(fract(w * .5) - .5) * 2., loop = pow(.5 + .5 * sin(auP.y * 3.2 - auT * 3.4), 4.); outgoingLight += auW * smoothstep(.9, 1., l) * auL * (.18 + loop); }\n#include <opaque_fragment>`); }; m.needsUpdate = true; });
  }

  /* ---------- 3: de ring onder je voeten. Met elk niveau meer tekens erin ---------- */
  const ring = deel(new THREE.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2), stof(UV, `${KOP}
    float band(float a, float m, float d){ return smoothstep(d, 0., abs(a - m)); }
    void main(){ vec2 p = u * 2. - 1.; float a = length(p), h = atan(p.y, p.x) / 6.28318, n = min(niv, 20.), c = band(a, .62, .022) + .6 * band(a, .54, .010);
      float s = h * 24. + tijd * .5, v = fract(s), id = floor(mod(s, 24.)); c += step(4., n) * smoothstep(.09, .05, abs(a - .71)) * step(.25, v) * step(v, .75) * step(.35, h2(vec2(id, floor(a * 34.)))) * .8;
      float s2 = h * 6. - tijd * .35; c += step(7., n) * band(a, .86, .014) * step(.18, fract(s2)) + step(7., n) * band(a, .86, .05) * step(.93, fract(s2 + .59));
      float d3 = cos(floor(.5 + (h * 6.28318 + tijd * .3) / 2.0944) * 2.0944 - h * 6.28318 - tijd * .3) * a; c += step(9., n) * band(d3, .27, .012) * step(a, .55);
      c += exp(-a * 3.2) * .5 + .10 * smoothstep(.9, .2, a); gl_FragColor = vec4(mix(k1, k2, clamp(c * .5 - .3, 0., .6)) * c * (.7 + .03 * n), 1.) * sterk * smoothstep(1., .92, a); }`), 3, 1); ring.position.y = .07;

  /* ---------- 4: vonken die omhoog draaien ---------- */
  const V = 46, vg = vast(new THREE.BufferGeometry()); { const p = new Float32Array(V * 3), q = new Float32Array(V * 4); for (let i = 0; i < V; i++) q.set([i / V, (i * .618) % 1, (i * .381) % 1, i], i * 4); vg.setAttribute('position', new THREE.BufferAttribute(p, 3)); vg.setAttribute('q', new THREE.BufferAttribute(q, 4)); vg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 2.4); }
  const vonken = new THREE.Points(vg, stof('attribute vec4 q; uniform float tijd, sterk, niv, maat; varying vec2 u; varying float r; void main(){ float f = fract(q.y + tijd * (.16 + .14 * q.z)), h = q.x * 6.283 * 3. + tijd * (.9 + q.z) + f * 3., a = .62 + .45 * q.z + .12 * sin(f * 9.); vec4 m = modelViewMatrix * vec4(cos(h) * a, f * 2.5, sin(h) * a, 1.); r = sin(f * 3.1416) * step(q.w, 8. + niv * 2.2); u = q.xz; gl_PointSize = maat * (.045 + .05 * q.z) / -m.z * step(.01, r); gl_Position = projectionMatrix * m; }',
    'uniform float sterk; uniform vec3 k1, k2; varying vec2 u; varying float r; void main(){ float a = length(gl_PointCoord - .5) * 2., c = pow(max(0., 1. - a), 2.) * 1.3 + smoothstep(.35, .1, a); gl_FragColor = vec4(mix(k1, k2, smoothstep(.6, .1, a)) * c * r * sterk, 1.); }', { maat: { value: 900 } })); vonken.userData.vanaf = 4; vonken.visible = false; vonken.renderOrder = 4; groep.add(vonken);

  /* ---------- 6: een lint van licht achter je als je rent. Staat los van het figuur ---------- */
  const L = 22, lp = new Float32Array(L * 6), lf = new Float32Array(L * 2), lg = vast(new THREE.BufferGeometry()), li = []; for (let i = 0; i < L; i++) { lf[i * 2] = lf[i * 2 + 1] = 1 - i / (L - 1); if (i < L - 1) li.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } lg.setAttribute('position', new THREE.BufferAttribute(lp, 3).setUsage(THREE.DynamicDrawUsage)); lg.setAttribute('f', new THREE.BufferAttribute(lf, 1)); lg.setIndex(li);
  const lint = new THREE.Mesh(lg, stof('attribute float f; varying vec2 u; varying float r; void main(){ r = f; u = vec2(f, float(gl_VertexID % 2)); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', `${KOP} uniform float vaart; void main(){ float d = abs(u.y - .5) * 2., n = ruis(vec2(u.x * 9. + tijd * 7., u.y * 5.)); float c = r * r * (smoothstep(1., .2, d) * (.25 + .6 * n) + .8 * smoothstep(.30, .0, abs(d - .72))); gl_FragColor = vec4(mix(k1, k2, r * .6) * c * vaart * sterk, 1.); }`, { vaart: { value: 0 } })); lint.frustumCulled = false; lint.userData.vanaf = 6; lint.visible = false; lint.renderOrder = 3; groep.add(lint);
  const pad = Array.from({ length: L }, () => new THREE.Vector3()); let padKlok = 0, padBegin = false;

  /* ---------- 7: zwevende kristallen ---------- */
  const kristal = new THREE.InstancedMesh(vast(new THREE.OctahedronGeometry(1, 0)), vast(new THREE.MeshStandardMaterial({ color: kleur, emissive: kleur, emissiveIntensity: .75, roughness: .08, metalness: .3, flatShading: true })), 6), o3 = new THREE.Object3D(); kristal.userData.vanaf = 7; kristal.visible = false; kristal.frustumCulled = false; groep.add(kristal);

  /* ---------- 8 en 12: vlammen, later met bliksem. Een vlak dat altijd naar de camera kijkt en achter je staat, zodat je jezelf goed blijft zien ---------- */
  const naarCam = 'varying vec2 u; varying float r; uniform float diep; void main(){ u = uv; r = 1.; vec3 m = (modelMatrix * vec4(0., 0., 0., 1.)).xyz, w = cameraPosition - m; w.y = 0.; w = normalize(w); vec3 zij = vec3(w.z, 0., -w.x); gl_Position = projectionMatrix * viewMatrix * vec4(m + zij * position.x + vec3(0., position.y, 0.) - w * diep, 1.); }';
  const vlam = deel(new THREE.PlaneGeometry(4.2, 4.4).translate(0, 1.95, 0), stof(naarCam, `${KOP}
    void main(){ vec2 p = vec2((u.x - .5) * 4.2, u.y * 4.4 - .25); float g = clamp((niv - 8.) / 12., 0., 1.), hoog = p.y / (2.95 + .45 * g), n = ruis(vec2(p.x * 3.0 + 3., p.y * 1.0 - tijd * 2.3)), m = ruis(vec2(p.x * 4.6, p.y * 2.6 - tijd * 4.4)), k = n * .62 + m * .38;
      float breed = (.86 + .24 * g) * sqrt(max(0., 1. - pow(clamp(hoog, 0., 1.), 1.7))) * smoothstep(-.12, .22, p.y), tong = (k - .5) * (.45 + 1.25 * clamp(hoog, 0., 1.2)), d = breed + tong - abs(p.x) - max(0., hoog - .86) * 1.6;
      float rand = smoothstep(.0, .16, d) * smoothstep(.42, .08, d), vul = smoothstep(.0, .5, d) * .13, c = (rand * (.55 + .8 * m) + vul) * smoothstep(-.25, .12, p.y); vec3 q = mix(k1, k2, smoothstep(.35, 1.05, rand * (.4 + m))) * c * (1.05 + .35 * g);
      float t = floor(tijd * 8.), aan = step(12., niv) * step(.35, h2(vec2(t, 5.))); for (int i = 0; i < 2; i++) { float s = float(i) * 7. + t, x = (h2(vec2(s, 2.)) - .5) * 2.6, b = abs(p.x - x - (ruis(vec2(p.y * 2.6 + s, s)) - .5) * 1.1 - (ruis(vec2(p.y * 10., s * 2.)) - .5) * .28); q += aan * (k2 * smoothstep(.14, .0, b) * .5 + vec3(1.5) * smoothstep(.028, .008, b)) * smoothstep(-.1, .1, p.y) * smoothstep(3.3, 2.2, p.y); }
      gl_FragColor = vec4(q * sterk, 1.); }`, { diep: { value: .55 } }), 8, 2); vlam.frustumCulled = false;

  /* ---------- 9: kroon van licht ---------- */
  const kroonG = new THREE.CylinderGeometry(.34, .27, .26, 40, 1, true); const kroon = deel(kroonG, stof(UV, `${KOP} void main(){ float p = abs(fract(u.x * 8.) - .5) * 2., t = .30 + .62 * pow(p, 1.5), c = smoothstep(t, t - .10, u.y) * (.35 + .65 * smoothstep(.16, .0, abs(u.y - t + .08))) + 1.2 * smoothstep(.07, .0, abs(u.y - .07)); gl_FragColor = vec4(mix(k1, k2, .35 + .5 * u.y) * c * 1.15 * sterk, 1.); }`), 9, 6);

  /* ---------- 10: vleugels van licht op je rug, elk negen veren als een waaier ---------- */
  const vleugelG = new THREE.PlaneGeometry(2.3, 2.9, 10, 1).translate(1.15, .25, 0); { const p = vleugelG.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -.10 - .16 * p.getX(i) * p.getX(i)); }
  const vleugelM = stof(UV, `${KOP} void main(){ vec2 p = vec2(u.x * 2.3, u.y * 2.9 - 1.2); float c = 0., wit = 0.; for (int i = 0; i < 9; i++) { float f = float(i) / 8., h = mix(1.12, -.98, f) + .03 * sin(tijd * 2.2 + f * 4.), l = mix(1.95, .95, f) * (.93 + .07 * sin(f * 9.)); vec2 d = vec2(cos(h), sin(h)), q = p - vec2(.10, .06 - f * .30); float s = dot(q, d) / l, z = q.x * -d.y + q.y * d.x - .16 * s * s * (1. - f) + .07 * s * s, b = .135 * sin(clamp(s, 0., 1.) * 2.75 + .18) * step(0., s) * step(s, 1.); float v = smoothstep(b, b * .35, abs(z)) * step(.001, b), r2 = smoothstep(.03, .0, abs(abs(z) - b * .82)) * step(.02, b), as = smoothstep(.014, .0, abs(z)) * step(0., s) * step(s, .92); c += v * (.16 + .20 * s) + r2 * .5 + as * .22; wit += r2 * .3 + as * .3; }
      gl_FragColor = vec4(mix(k1, k2, clamp(wit, 0., .8)) * min(c, 1.5) * (.92 + .12 * sin(tijd * 2.2 - p.x * 3.)) * sterk, 1.); }`);
  const vleugels = [1, -1].map((k) => { const m = deel(vleugelG, vleugelM, 10, 4); m.scale.x = k; m.position.set(0, 1.42, -.2); return m; });

  /* ---------- 20: een zuil van licht, te zien vanaf elk eiland ---------- */
  const zuil = deel(new THREE.CylinderGeometry(.75, .75, 26, 20, 1, true).translate(0, 13, 0), stof(UV, `${KOP} void main(){ float n = ruis(vec2(u.x * 16., u.y * 5. - tijd * .8)), c = pow(r, 1.6) * pow(1. - u.y, 1.7) * (.35 + .5 * n) * smoothstep(0., .1, u.y); gl_FragColor = vec4(mix(k1, k2, .35) * c * .55 * sterk, 1.); }`), 20, 2); zuil.material.side = THREE.BackSide;

  function zet(n) { niveau = n; U.niv.value = n; const g = klem((n - 14) / 3); U.k2.value.copy(basis).lerp(GOUD, g * .85); groep.children.forEach((m) => { m.visible = n >= m.userData.vanaf; }); kristal.count = n >= 7 ? Math.min(6, 3 + Math.floor((n - 7) / 2)) : 0; kristal.material.emissive.set(kleur).lerp(GOUD, g * .5); }
  return {
    groep, huid, zet, kleur(k) { bont = k === 'bont'; kleur = bont ? 0xff5a5a : k; U.k1.value.set(kleur); basis.set(kleur).lerp(new THREE.Color(0xffffff), .3); kristal.material.color.set(kleur); zet(niveau); }, get niveau() { return niveau; },
    stap(dt, aan, x = 0, y = 0, z = 0, yaw = 0, vaart = 0, beeld = 0, kracht = 1) {
      U.tijd.value += dt; if (bont) { const h = U.tijd.value * .11 % 1; U.k1.value.setHSL(h, 1, .55); U.k2.value.setHSL((h + .16) % 1, 1, .68); kristal.material.color.copy(U.k1.value); kristal.material.emissive.copy(U.k1.value); } zicht += ((aan ? 1 : 0) - zicht) * (1 - Math.exp(-dt * 5)); if (zicht < .004 && !aan) zicht = 0; groep.visible = zicht > 0 && niveau > 1; U.sterk.value = zicht * kracht;
      U.rand.value = niveau < 2 ? 0 : zicht * Math.min(1.9, .75 + .09 * (niveau - 2)); U.lijn.value = niveau < 5 ? 0 : zicht * Math.min(1.5, .55 + .07 * (niveau - 5)); if (!groep.visible) { padBegin = false; return; }
      const t = U.tijd.value; if (beeld) vonken.material.uniforms.maat.value = beeld; draai += dt * (.8 + .12 * Math.min(vaart, 8));
      if (kristal.count) { for (let i = 0; i < kristal.count; i++) { const h = draai + i / kristal.count * TAU, a = 1.02 + .06 * Math.sin(t * 1.7 + i); o3.position.set(Math.cos(h) * a, 1.25 + .16 * Math.sin(t * 1.9 + i * 2.1), Math.sin(h) * a); o3.rotation.set(.25 * Math.sin(t + i), t * 1.2 + i, .2); o3.scale.set(.075, .19, .075).multiplyScalar(zicht * (1 + .3 * klem((niveau - 7) / 10))); o3.updateMatrix(); kristal.setMatrixAt(i, o3.matrix); } kristal.instanceMatrix.needsUpdate = true; }
      kroon.position.y = 2.42 + .04 * Math.sin(t * 2.1); kroon.rotation.y = t * .5; for (const [i, m] of vleugels.entries()) m.rotation.y = (i ? -1 : 1) * (.10 + .16 * Math.sin(t * 2.2) + .025 * Math.min(vaart, 9));
      if (niveau >= 6) { const p0 = pad[0]; if (!padBegin || p0.distanceToSquared(o3.position.set(x, y, z)) > 16) { pad.forEach((p) => p.set(x, y, z)); padBegin = true; } if ((padKlok += dt) > .028) { padKlok = 0; pad.unshift(pad.pop()); } pad[0].set(x, y, z); const b = .30 + .02 * Math.min(niveau, 20); for (let i = 0; i < L; i++) { const p = pad[i]; lp.set([p.x, p.y + 1.0 - b, p.z, p.x, p.y + 1.0 + b, p.z], i * 6); } lg.attributes.position.needsUpdate = true; const q = lint.material.uniforms.vaart; q.value += (klem((vaart - 2.5) / 4) - q.value) * (1 - Math.exp(-dt * 6)); lint.visible = q.value > .02; }
    },
    opruimen() { groep.removeFromParent(); weg.forEach((q) => q.dispose()); kristal.dispose(); }
  };
}

// Gezamenlijke motor voor de drakenpersonages Storm en Brok: huid met botten, schubben, ogen en beweging.
// Het eigene (kleuren, maten, houdingen) staat in storm.js en brok.js. Voeten op y = 0, gezicht naar +z.
const { maakPas } = await import(new URL('./pas.js' + new URL(import.meta.url).search, import.meta.url));
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, zacht = (k) => { k = klem(k); return k * k * (3 - 2 * k); };
const BASIS = { buik: 'heup', borst: 'buik', hals: 'borst', hoofd: 'hals', kaak: 'hoofd', kuif: 'hoofd', oor: 'hoofd', hoorn: 'hoofd', arm: 'borst', elle: 'arm', hand: 'elle', dij: 'heup', knie: 'dij', voet: 'knie', vleugel: 'borst', staart1: 'heup', staart2: 'staart1', staart3: 'staart2', staart4: 'staart3', staart5: 'staart4', doek1: 'heup', doek2: 'doek1', doek3: 'doek2' };

function maakLijf(THREE, KOP, DATA, OUDER, DUBBEL) {
  const ruw = Uint8Array.from(atob(DATA), (c) => c.charCodeAt(0)), n = KOP.n, a = n * 6 + (n % 2) * 2;
  const P = new Uint16Array(ruw.buffer, 0, n * 3), N = new Int8Array(ruw.buffer, a, n * 4), X = new Uint8Array(ruw.buffer, a + n * 4, n * 8), T = new Uint16Array(ruw.buffer, a + n * 12, KOP.t * 3);
  const botten = [], bij = {}, plek = {}, wortel = new THREE.Group();
  const bot = (naam, ouder, p) => { const b = new THREE.Bone(), o = ouder ? plek[ouder] : [0, 0, 0]; b.name = naam; plek[naam] = p; b.position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]); (ouder ? bij[ouder] : wortel).add(b); bij[naam] = b; botten.push(b); };
  for (const k of ['heup', ...Object.keys(OUDER).filter((q) => KOP.gew[q])]) { const p = KOP.gew[k], o = OUDER[k]; if (DUBBEL.includes(k)) for (const [z, s] of [['L', 1], ['R', -1]]) bot(k + z, DUBBEL.includes(o) ? o + z : o, [p[0] * s, p[1], p[2]]); else bot(k, o, p); }
  const nummer = Object.fromEntries(botten.map((b, i) => [b.name, i]));
  // de helft van de dubbele delen staat in het bestand, de andere kant is het spiegelbeeld
  let extra = 0; for (let i = 0; i < n; i++) extra += X[i * 8 + 6];
  const M = n + extra, naar = new Int32Array(n).fill(-1), pos = new Float32Array(M * 3), nor = new Int8Array(M * 4), si = new Uint8Array(M * 4), sw = new Uint8Array(M * 4), ex = new Uint8Array(M * 4);
  const punt = (i, j, s) => {
    for (let k = 0; k < 3; k++) { pos[j * 3 + k] = (P[i * 3 + k] / 65535 * KOP.m[k] + KOP.o[k]) * (k ? 1 : s); nor[j * 4 + k] = N[i * 4 + k] * (k ? 1 : s); }
    const q = i * 8, kant = pos[j * 3] >= 0 ? 'L' : 'R', nr = (b) => { const w = KOP.bot[X[q + b]]; return nummer[DUBBEL.includes(w) ? w + (X[q + 6] ? (s > 0 ? 'L' : 'R') : kant) : w]; };
    ex.set([X[q], X[q + 4], X[q + 5], 0], j * 4); si[j * 4] = nr(1); si[j * 4 + 1] = nr(2); sw[j * 4 + 1] = X[q + 3]; sw[j * 4] = 255 - X[q + 3];
  };
  let m = n; for (let i = 0; i < n; i++) { punt(i, i, 1); if (X[i * 8 + 6]) { naar[i] = m; punt(i, m++, -1); } }
  const tri = Array.from(T); for (let i = 0; i < T.length; i += 3) if (X[T[i] * 8 + 6]) tri.push(naar[T[i]], naar[T[i + 2]], naar[T[i + 1]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setAttribute('extra', new THREE.BufferAttribute(ex, 4)); g.setIndex(tri);
  return { g, botten, bij, wortel };
}

// materialen: huid, buik, stof, hoorn, vin of rots, oog, gloed, vlieghuid, metaal, donker, leer, wikkel. [ruwheid, metaal, laklaag, eigen licht]
const STOFFEN = [[.46, 0, .28, 0], [.52, 0, .18, 0], [.80, 0, 0, 0], [.34, 0, .45, 0], [.46, 0, .22, 0], [.10, 0, 1, 0], [.45, 0, .1, 1], [.55, 0, .10, 0], [.27, .92, .3, 0], [.38, 0, .3, 0], [.72, 0, .06, 0], [.86, 0, 0, 0]];
const HULP = `
  varying float vM, vA, vT; varying vec3 vR, vR0; uniform vec3 uK[12], uP, uW, uG, uI, uO; uniform vec4 uS[12], uV; uniform float uKnip, uTijd, uFel, uKopY, uLid; float oogG = 0., wit = 0., bult = 0., bultK = 0.;
  float hexS(vec2 q){ vec2 a = vec2(fract(q.x) - .5, (fract(q.y) - .5) * 1.732), b = vec2(fract(q.x + .5) - .5, (fract(q.y + .5) - .5) * 1.732); a.y -= .1; b.y -= .1; return sqrt(min(dot(a, a), dot(b, b))); }
  float ruis(vec3 p){ return sin(p.x + 1.7 * sin(p.y * .8)) * sin(p.y * 1.1 + 1.9 * sin(p.z * .7)) * sin(p.z * .9 + 1.4 * sin(p.x * .9)); }
  float ver(float f){ return clamp(1.25 - length(fwidth(vR)) * 60. * f, 0., 1.); }
  float schub(float f){ vec3 w = pow(abs(normalize(vR0)), vec3(6.)); w /= w.x + w.y + w.z; vec2 s = vec2(50., 28.9) * f; return hexS(vR.zy * s) * w.x + hexS(vR.xz * s) * w.y + hexS(vR.xy * s) * w.z; }
`;
// uV = [schubmaat lijf, schubmaat kop, strepen of vlekken 0..1, hoekig (rots) 0..1]
const KLEUR = `
  int mi = int(vM + .5); vec4 mr = uS[mi]; diffuseColor.rgb = uK[mi]; vec3 p = vec3(abs(vR.x), vR.yz); float kopje = smoothstep(uKopY, uKopY + .06, p.y) * step(-.25, p.z) * step(p.x, .30);
  if (mi == 0) {
    float vl = step(.34, abs(vR.x)) * step(vR.z, -.14) * step(1., p.y) * (1. - kopje), fijn = mix(uV.x, uV.y, max(kopje, vl)), d = mix(.33, schub(fijn), ver(fijn)), rand = smoothstep(.28, .56, d); vec3 k = uK[0];
    float rug = clamp(-vR0.z * .6 + .28, 0., 1.) * (1. - kopje * .5), licht = smoothstep(-.1, .9, vR0.z) * .5 + smoothstep(.3, .95, vR0.y) * .25;
    k = mix(k, k * vec3(.34, .36, .50), rug * .85); k = mix(k, mix(k, uP, .40) * 1.05, licht * .40);
    float streep = smoothstep(.10, .30, sin(p.y * 46. + 9. * abs(fract(p.x * 7. + p.z * 5.) - .5) + 2.5 * sin(p.z * 9.)) - .35 + .8 * clamp(-vR0.z + .5 * vR0.x * sign(vR.x), -1., .8)), vlek = smoothstep(.10, .36, ruis(p * 13. + 1.));
    k = mix(k, uK[0] * vec3(.16, .17, .30), mix(vlek * .5, streep * .72, uV.z) * (1. - kopje) * smoothstep(.45, -.35, vR0.z)); k *= mix(1.10, .58, rand * mix(1., .45, kopje));
    if (kopje > 0.) { vec3 e = p - uO; k = mix(k, k * .22, smoothstep(.075, .036, length(e.xy)) * smoothstep(.0, .04, e.z) * .75 * kopje); k = mix(k, mix(k, uP, .4), smoothstep(.10, .22, e.z + .02) * smoothstep(.06, .0, p.x) * .4 * kopje); }
    diffuseColor.rgb = k; bult = 1. - smoothstep(.18, .60, d); bultK = mix(.0020, .0008, max(kopje, vl)) * ver(fijn) / max(uV.x, .4);
  }
  if (mi == 1) { float d = schub(1.5); diffuseColor.rgb = mix(uK[1], mix(uK[1], uK[0], .55), smoothstep(.75, .35, vA) + .16 * smoothstep(.0, -.9, vR0.y) + .1 * smoothstep(.3, .6, d)); if (kopje > 0.) { diffuseColor.rgb = mix(diffuseColor.rgb, uK[0] * mix(1.05, .62, smoothstep(.28, .56, schub(uV.y))), smoothstep(uO.x * .55, uO.x * .95, p.x) * .92 * kopje); mr.z = .1; } }
  if (mi == 2) { float zoom = vT, w = sin(vR.x * 900.) * sin(vR.y * 900.); vec3 k = uK[2] * (.92 + .06 * w); if (zoom < .45) k = mix(k, mix(uK[8], uK[2], .25), smoothstep(.16, .13, abs(zoom - .24)) * .9); diffuseColor.rgb = k; }
  if (mi == 3) { float t = vT; diffuseColor.rgb = mix(uK[3] * vec3(.34, .29, .25), uK[3], smoothstep(.10, .66, t)); diffuseColor.rgb *= .92 + .08 * sin(t * 150.); }
  if (mi == 4) {
    if (uV.w > .5) { vec3 n = normalize(vR0); float r = ruis(vR * 60.) * .5 + ruis(vR * 131. + 3.) * .3; diffuseColor.rgb = uK[4] * (.80 + .30 * r) * (.75 + .5 * smoothstep(-.4, .9, n.y)); mr.x = .72 - .15 * r; bult = r; bultK = .0016 * ver(1.2); }
    else { float t = vT; vec3 k = mix(uK[4] * .75, uK[4], smoothstep(0., .4, t)); k = mix(k, uP, smoothstep(.35, 1., t)); diffuseColor.rgb = k * (.90 + .10 * sin(t * 70.)); }
  }
  if (mi == 5) {
    float s = sign(vR.x); vec3 e = normalize(p - uO), g = normalize(vec3(.12 + uI.x * s, -.05 + uI.y, 1.)); float a = acos(clamp(dot(e, g), -1., 1.)); vec3 q = e - g; float pu = length(vec2(q.x * 1.9, q.y * .72));
    float ir = smoothstep(.80, .76, a), hoek = atan(q.y, q.x); vec3 k = uK[5]; k *= mix(1.5, .45, smoothstep(.22, .74, a)); k *= .86 + .22 * sin(hoek * 30. + 3. * sin(hoek * 9.));
    diffuseColor.rgb = mix(vec3(.90, .90, .85), k, ir); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.010), smoothstep(.27, .235, pu)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02), ir * smoothstep(.68, .78, a) * .85); diffuseColor.rgb *= mix(.45, 1., smoothstep(.55, .05, e.y - .5 * e.x)); oogG = ir * smoothstep(.24, .30, pu);
    vec3 h = normalize(vec3(-.17 * s + .10, .16, 1.)); wit = smoothstep(.13, .105, acos(clamp(dot(e, h), -1., 1.)));
    float op = p.y - uO.y - mix(uLid, -uLid, uKnip) - .5 * (p.x - uO.x), dicht = smoothstep(-.0012, .0012, op) * step(.02, uKnip); diffuseColor.rgb = mix(diffuseColor.rgb, uK[0] * .30, dicht); oogG *= 1. - dicht; wit *= 1. - dicht; if (dicht > .5) mr = vec4(.45, 0., .1, 0.);
  }
  if (mi == 6) diffuseColor.rgb = uK[6] * .12;
  if (mi == 7) { float t = vT; vec3 k = mix(uK[7], uW, pow(smoothstep(.42, 1.08, t), 1.5) * .85); k = mix(k * .5, k, smoothstep(.0, .35, t)); float ad = abs(sin(t * 21. + 1.5 * ruis(vR * 9.))); diffuseColor.rgb = k * (.90 + .12 * smoothstep(.0, .16, ad)); }
  if (mi == 8) diffuseColor.rgb = mix(uK[8] * vec3(.50, .38, .28), uK[8], smoothstep(.35, .85, vA));
  if (mi == 9) diffuseColor.rgb = vec3(.012);
  if (mi == 10) diffuseColor.rgb = uK[10] * mix(.6, 1.1, vA);
  if (mi == 11) diffuseColor.rgb = uK[11] * mix(.35, 1.05, smoothstep(.25, .9, vA)) * (.94 + .06 * sin((vR.y + vR.x + vR.z) * 700.));
`;
export function maakDraak(THREE, { KOP, DATA }, eigen) {
  const OUDER = { ...BASIS, ...eigen.ouder }, pak = new THREE.Group(), { g, botten, bij, wortel } = maakLijf(THREE, KOP, DATA, OUDER, ['oor', 'hoorn', 'arm', 'elle', 'hand', 'dij', 'knie', 'voet', 'vleugel', ...(eigen.dubbel || [])]), K = (h) => new THREE.Color(h), V3 = (a) => new THREE.Vector3(...a), { LAK, ONDERDELEN } = eigen;
  const u = { uK: { value: Array.from({ length: 12 }, () => K(0xffffff)) }, uS: { value: STOFFEN.map((q) => new THREE.Vector4(...q)) }, uV: { value: new THREE.Vector4(...eigen.vel) }, uP: { value: K(0) }, uW: { value: K(0) }, uG: { value: K(0) }, uI: { value: V3([0, 0, 0]) }, uO: { value: V3(eigen.oog) }, uKopY: { value: eigen.kopY }, uLid: { value: eigen.lid }, uKnip: { value: 0 }, uTijd: { value: 0 }, uFel: { value: 1 } };
  for (const i in eigen.vast) u.uK.value[i].set(eigen.vast[i]);
  const mat = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .14, envMapIntensity: 1.2 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 extra; varying float vM, vA, vT; varying vec3 vR, vR0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = extra.x; vA = extra.y / 255.; vT = extra.z / 255.; vR = position; vR0 = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HULP)
      .replace('#include <color_fragment>', KLEUR)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (mi == 4 && uV.w > .5) normal = normalize(mix(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normal, .3));
        if (bultK > 0.) { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 gr = sign(dt) * (dFdx(bult) * r1 + dFdy(bult) * r2); normal = normalize(abs(dt) * normal - bultK * gr); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mr.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mr.y;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat = mr.z;')
      .replace('#include <aomap_fragment>', `
        reflectedLight.indirectDiffuse *= vA; reflectedLight.indirectSpecular *= mix(vA, 1., .25); reflectedLight.directDiffuse *= mix(1., vA, .5); clearcoatSpecularIndirect *= vA;
        float schuin = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), glans = pow(schuin, 2.6);
        if (mi == 0) totalEmissiveRadiance += uG * glans * vA * .30 + uP * pow(schuin, 5.) * vA * .30;
        else if (mi == 7) totalEmissiveRadiance += diffuseColor.rgb * (.14 + .16 * vT);
        else if (mi != 5 && mi != 6) totalEmissiveRadiance += diffuseColor.rgb * glans * vA * .30;
        if (mi == 6) totalEmissiveRadiance += uK[6] * uFel * (.82 + .14 * sin(uTijd * 2.6 + vR.y * 9.));
        if (mi == 5) totalEmissiveRadiance += diffuseColor.rgb * oogG * .9 + wit * .9;`);
  };
  const huid = new THREE.SkinnedMesh(g, mat); huid.frustumCulled = false; huid.castShadow = huid.receiveShadow = true; pak.add(wortel, huid); wortel.updateMatrixWorld(true); huid.bind(new THREE.Skeleton(botten), new THREE.Matrix4());

  const stijl = Object.fromEntries(Object.entries(ONDERDELEN).map(([k, o]) => [k, Object.keys(o.keuzes)[0]])), nu = { hoorns: 1, vleugels: 1 }, wil = { ...nu };
  bij.hoofd.scale.setScalar(eigen.kopMaat); for (const k of ['L', 'R']) { bij['arm' + k].rotation.order = 'XZY'; bij['hand' + k].scale.setScalar(eigen.handMaat || 1); }

  /* ---------- beweging ---------- */
  // één been tijdens het rennen, vanaf het neerkomen: [moment, bovenbeen naar voren, knie gebogen, voet (tenen omlaag)]
  const PAS = [[0, .5, .34, -.12], [.12, .1, .62, 0], [.27, -.46, .28, .75], [.4, -.34, 1.3, 1.15], [.52, .25, 2.1, .95], [.65, .95, 1.95, .5], [.78, 1.2, 1.35, .1], [.9, .86, .55, -.2]];
  const been = (f, r) => { f = ((f % 1) + 1) % 1; let i = PAS.length - 1; while (PAS[i][0] > f) i--; const q = (j) => { const w = PAS[(j + 8) % 8]; return [w[0] + Math.floor(j / 8), w[1], w[2], w[3]]; }, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2), u = (f - b[0]) / (c[0] - b[0]); return [1, 2, 3].map((k) => { const m1 = (c[k] - a[k]) / (c[0] - a[0]) * (c[0] - b[0]), m2 = (d[k] - b[k]) / (d[0] - b[0]) * (c[0] - b[0]), u2 = u * u, u3 = u2 * u; return ((2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m2) * (k === 1 ? r : 1); }); };
  // tot 9 m/s staat de voet echt stil op de grond (pas.js); op de sprintbaan, harder dan 13, blijft de grote loopslag van PAS
  const PAS_ = maakPas(...eigen.benen); let gang = 0, hard = 1; const rust = (a, b) => lerp(b, a, hard), stap_ = (f, r) => { const a = been(f, r); if (hard >= 1) return a; const b = PAS_.been(true, gang, f); return [rust(a[0], -b[0]), rust(a[1], b[1]), rust(a[2], b[2])]; };
  const sin = Math.sin, cos = Math.cos, max = Math.max; let t = 0, fase = 0, snel = 0, sinds = 0;
  // Een houding: hoogte (op = los van de grond, y = vast), heup / borst / hals / hoofd [voorover, draai, zij], armen [zwaai, wijd, draai, elleboog], hv = handen [buig L, zij L, buig R, zij R],
  // benen [bovenbeen, wijd, knie, voet: hoek t.o.v. de grond]. Links is +x. w = hoe wijd de armen altijd hangen, bw = hoe wijd de benen staan, H = heuphoogte.
  const w = eigen.wijd, bw = eigen.beenWijd, H = KOP.gew.heup[1], N = () => ({ t, fase, snel, sinds, w, bw, H, been: stap_, sin, cos, max, lerp, zacht, TAU });
  const HOUD = {
    ren: () => { const r = (.94 + snel * .1) * eigen.pas, a = stap_(fase, r), b = stap_(fase + .5, r), s = sin(fase * TAU + .55), k = (fase * 2) % 1, lucht = k > .54 ? sin((k - .54) / .46 * Math.PI) : 0, z = .9 + snel * .15;
      return { op: .06 * lucht, heup: [.12 + snel * .06, -.20 * s, .07 * cos(fase * TAU)], borst: [.13 + snel * .08, .34 * s, -.08 * cos(fase * TAU)], hals: [.16, -.06 * s, 0], hoofd: [-.32 - snel * .12, -.08 * s, 0], L: [.85 * s * z + .10, w + .05, -.35, -1.45 + .3 * s], R: [-.85 * s * z + .10, w + .05, -.35, -1.45 - .3 * s], hv: [.1, 0, .1, 0], bL: [-a[0], bw * .4, a[1], a[2]], bR: [-b[0], bw * .4, b[1], b[2]] }; },
    struikel: () => { const p = HOUD.ren(); p.heup[0] += .2; p.borst[0] += .25; p.L = [-1.1 + .5 * sin(t * 22), .9, 0, -.5]; p.R = [-.7 - .5 * sin(t * 22), 1, 0, -.5]; return p; },
    sprong: () => ({ y: H + .05, heup: [.10, .14, 0], borst: [.05, -.12, 0], hoofd: [-.13, 0, 0], L: [.35, .95, -.4, -.45], R: [-1.55, w + .3, -.2, -.45], hv: [.4, 0, .3, 0], bL: [-1.15, .04 + bw, 1.75, .7], bR: [.55, .03 + bw, .55, 1.2] }),
    salto: () => ({ y: H + .08, heup: [.35, 0, 0], borst: [.60, 0, 0], hals: [.25, 0, 0], hoofd: [.2, 0, 0], L: [-1.1, w, -.3, -1.2], R: [-1.1, w, -.3, -1.2], bL: [-1.6, .03 + bw, 2.1, .5], bR: [-1.6, .03 + bw, 2.1, .5] }),
    duik: () => ({ y: eigen.duikY + .015 * sin(t * 9), heup: [1.46, 0, .06 * sin(t * 6)], borst: [-.10, 0, 0], hals: [-.30, 0, 0], hoofd: [-.55, .06 * sin(t * 5), 0], L: [.25, w + .25, 0, -.25], R: [.25, w + .25, 0, -.25], bL: [1.5 + .06 * sin(t * 15), .02, .12, 2.6], bR: [1.5 - .06 * sin(t * 15), .02, .12, 2.6] }),
    lopen: () => { const f = fase * TAU, s = sin(f), b2 = (q) => { const b = PAS_.been(false, gang, q / TAU - .25); return [b[0], bw * .5, b[1], b[2]]; }, z = eigen.wiegel; return { op: 0, heup: [0, -.16 * s, .085 * z * cos(f)], borst: [.02, .24 * s, -.10 * z * cos(f)], hals: [.03, -.04 * s, .02 * cos(f)], hoofd: [-.05, -.05 * s, .02 * cos(f)], L: [.40 * s, w, -.35, -.42 + .12 * s], R: [-.40 * s, w, -.35, -.42 - .12 * s], hv: [-.05, .1, -.05, .1], bL: b2(f), bR: b2(f + Math.PI) }; },
    vlieg: () => ({ y: H + .02 + .05 * sin(t * 7 - 1), heup: [1.30, 0, .05 * sin(t * 2)], borst: [-.12, 0, 0], hals: [-.36, 0, 0], hoofd: [-.62, .06 * sin(t * 1.7), 0], L: [.30, w + .12, 0, -.2], R: [.30, w + .12, 0, -.2], hv: [.25, 0, .25, 0], bL: [1.38 + .05 * sin(t * 4), bw * .3, .16, 2.5], bR: [1.38 - .05 * sin(t * 4), bw * .3, .10, 2.5] }),
    duw: () => { const k = zacht((sinds - .09) / .10), i = zacht(sinds / .09) * (1 - k); return { op: 0, heup: [.08 + .16 * k - .10 * i, 0, 0], borst: [.06 + .20 * k - .22 * i, 0, 0], hoofd: [-.24 * k, 0, 0], L: [lerp(.45, -1.50, k), w * .6, -.12, lerp(-1.95, -.12, k)], R: [lerp(.45, -1.50, k), w * .6, -.12, lerp(-1.95, -.12, k)], hv: [-.9 * k, 0, -.9 * k, 0], bL: [-.60, bw, .74, 0], bR: [.42, bw, .26, .1] }; },
    val: () => ({ y: H + .01, heup: [.2, 0, 0], borst: [.20, .2 * sin(t * 9), 0], hoofd: [-.2, 0, .2 * sin(t * 11)], L: [-1.6 + .6 * sin(t * 15), 1, 0, -.5], R: [-1.2 - .6 * sin(t * 13), 1, 0, -.5], bL: [-.9 + .45 * sin(t * 14), .1, .9, .6], bR: [.2 - .45 * sin(t * 14), .1, .9, .8] }),
    sip: () => ({ op: 0, heup: [.06, 0, .03], borst: [.26 + .02 * sin(t * 2), .06, 0], hals: [.30, 0, 0], hoofd: [.30 + .02 * sin(t * 2), -.05 + .06 * sin(t * .9), .08], L: [-.18, w * .8, -.3, -.25], R: [-.22, w * .8, -.3, -.30], hv: [.2, 0, .2, 0], bL: [-.10, bw, .16, 0], bR: [.03, bw, .10, 0], kijk: [0, -.12] }),
    juich: () => { const f = (t * 1.35) % 1, j = max(0, sin(f * TAU)), b = max(0, -sin(f * TAU)); return { op: .26 * j * eigen.pas, heup: [.06 * b, .25 * sin(t * 2.6), .05], borst: [.08 * b - .14 * j, .15 * sin(t * 4.2), 0], hoofd: [-.18 * j, 0, .08 * sin(t * 4.2)], L: [lerp(-1.3, -2.45, j), w + .25, 0, lerp(-1.5, -.35, j)], R: [lerp(-1.3, -2.45, j), w + .25, 0, lerp(-1.5, -.35, j)], hv: [-.3, 0, -.3, 0], bL: [-.3 * b - .1 * j, bw, .6 * b + .2 * j, .9 * j], bR: [-.3 * b - .15 * j, bw, .6 * b + 1.3 * j, 1.2 * j] }; },
    ...Object.fromEntries(Object.entries(eigen.houdingen).map(([k, f]) => [k, () => f(N())]))
  };
  const plat = (h) => [h.op || 0, ...h.heup, ...h.borst, ...(h.hals || [0, 0, 0]), ...h.hoofd, ...h.L, ...h.R, ...(h.hv || [0, 0, 0, 0]), ...h.bL, ...h.bR, ...(h.kijk || [0, 0])];
  const v = new THREE.Vector3(), m4 = new THREE.Matrix4(); let p = null, van = null, meng = 1, was = '', hoog = H, hoogVan = H, vouw = .1, knip = 0, krul = 0, krV = 0, zij = 0, zijV = 0, vorigH = H, vH = 0, waai = 0;
  function zetBot(q) {
    bij.heup.rotation.set(q[1], q[2], q[3]); bij.buik.rotation.set(q[4] * .5, q[5] * .4, q[6] * .55); bij.borst.rotation.set(q[4] * .5, q[5] * .6, q[6] * .45); bij.hals.rotation.set(q[7], q[8], q[9]); bij.hoofd.rotation.set(q[10], q[11], q[12]);
    for (const [k, i, h, s] of [['L', 13, 21, 1], ['R', 17, 23, -1]]) { bij['arm' + k].rotation.set(q[i], q[i + 2] * s, q[i + 1] * s); bij['elle' + k].rotation.set(q[i + 3], 0, 0); bij['hand' + k].rotation.set(q[h], 0, q[h + 1] * s); }
    for (const [k, i, s] of [['L', 25, 1], ['R', 29, -1]]) { bij['dij' + k].rotation.set(q[i] - q[1], 0, q[i + 1] * s - q[3]); bij['knie' + k].rotation.set(q[i + 2], 0, 0); bij['voet' + k].rotation.set(klem(q[i + 3] - q[i] - q[i + 2], -.9, 1.25), 0, -q[i + 1] * s); }
  }
  const plaatselijk = (b) => { m4.identity(); for (let o = bij[b]; o && o !== wortel; o = o.parent) m4.premultiply(o.matrix); return m4; };   // los van waar het spel hem neerzet
  function grond() { let l = 9; for (const [b, ...o] of eigen.grond) for (const z of 'LR') { v.set(...o).applyMatrix4(plaatselijk(b + z)); l = Math.min(l, v.y); } return -l; }

  const api = {
    pak, krul: eigen.krul, hoed: eigen.hoed, romp: bij.borst, botten: bij, raketten: [], houdingen: Object.keys(HOUD), onderdelen: ONDERDELEN,
    draag(groep, id) { return api.pas({ [groep]: id }); },
    // uiterlijk: geef alleen wat er verandert; geeft alles terug om te bewaren
    pas(o = {}, direct = false) {
      for (const k in o) if (ONDERDELEN[k] && ONDERDELEN[k].keuzes[o[k]]) stijl[k] = o[k];
      const c = u.uK.value; api.kleur(stijl.huid); for (const k in stijl) { const w = ONDERDELEN[k].keuzes[stijl[k]][2]; if (k in nu) wil[k] = w; else if (k in eigen.kleurVan) c[eigen.kleurVan[k]].set(w); } if (direct) Object.assign(nu, wil); return { ...stijl };
    },
    // LAK: naam, prijs, huid, buik, lichte punt, vin of rots, vlieghuid binnen, vlieghuid rand, glans
    kleur(n) { stijl.huid = LAK[n] ? n : Object.keys(LAK)[0]; const l = LAK[stijl.huid], c = u.uK.value; c[0].set(l[2]); c[1].set(l[3]); u.uP.value.set(l[4]); c[4].set(l[5]); c[7].set(l[6]); u.uW.value.set(l[7]); u.uG.value.set(l[8]); },
    upgrades() {},
    stap(dt, modus = 'wacht', tempo = 0, turbo = false) {
      t += dt; sinds += dt; const S = HOUD[modus] ? modus : 'wacht', glad = (k) => 1 - Math.exp(-dt * k); snel += (klem((tempo - 14) / 15) - snel) * glad(5);
      if (S === 'lopen' || S === 'ren' || S === 'struikel') { gang += (tempo - gang) * (was === S ? glad(14) : 1); hard = zacht((gang - 9) / 4); } fase += dt * (S === 'lopen' ? PAS_.tempo(false, tempo) : S === 'ren' || S === 'struikel' ? rust(klem(1.55 + tempo * .062, 2, 3.4), PAS_.tempo(true, tempo)) : 0);
      if (S !== was) { sinds = 0; van = p; hoogVan = hoog; meng = p ? 0 : 1; was = S; } meng = Math.min(1, meng + dt / (S === 'duik' || S === 'sprong' ? .12 : S === 'ren' ? .15 : .26));
      const h = HOUD[S](), k = zacht(meng), q = plat(h); p = van && k < 1 ? q.map((a, i) => lerp(van[i], a, k)) : q; zetBot(p);
      bij.heup.position.y = 0; for (const b of botten) b.updateMatrix();
      const doel = h.y !== undefined ? h.y : grond() + p[0]; hoog = lerp(hoogVan, doel, van ? k : 1); bij.heup.position.y = hoog; if (meng >= 1) hoogVan = hoog;
      // vinnen, vleugels, staart en stof veren na
      const nv = dt ? (hoog - vorigH) / dt : 0, ac = dt ? klem((nv - vH) / dt, -60, 60) : 0; vH = nv; vorigH = hoog; const st = dt / 3, w1 = -ac * .0035 - (S === 'ren' ? .16 + snel * .12 : 0), w2 = -p[5] * .35 + .05 * sin(t * 1.6);
      for (let i = 0; i < 3; i++) { krV += (-170 * (krul - w1) - 12 * krV) * st; krul += krV * st; zijV += (-130 * (zij - w2) - 10 * zijV) * st; zij += zijV * st; } krul = klem(krul, -1, .5);
      const plat_ = S === 'duik' || S === 'vlieg', ren = S === 'ren' || S === 'struikel', lucht = S === 'sprong' || S === 'salto', stug = eigen.stug;
      bij.kuif.rotation.set(krul * .35 * stug + .02 * sin(t * 1.9), zij * .4 * stug, 0); for (const [z, s] of [['L', 1], ['R', -1]]) bij['oor' + z].rotation.set(0, s * (S === 'sip' ? .3 : ren ? .25 : .04 * sin(t * 2.3 + s)), s * (S === 'sip' ? -.5 : -.05 + krul * .4 * stug));
      vouw += ((ren ? .50 : S === 'duik' ? -.35 : S === 'vlieg' ? .05 + .50 * sin(t * 7) : lucht ? -.15 : S === 'sip' ? .80 : S === 'juich' ? -.12 : S === 'lopen' ? .34 : eigen.vouw) - vouw) * glad(9);
      const klap = lucht ? .42 * sin(t * 12) : S === 'juich' ? .22 * sin(t * 9) : ren ? .09 * sin(fase * TAU * 2) : .05 * sin(t * 1.5), klein = nu.vleugels * (S === 'duik' ? .8 : 1);
      for (const [z, s] of [['L', 1], ['R', -1]]) { bij['vleugel' + z].rotation.set(krul * .35 - (S === 'duik' ? .7 : 0), s * vouw * 1.05, s * (klap - vouw * .14 + krul * .25)); bij['vleugel' + z].scale.setScalar(max(klein, 1e-4)); bij['hoorn' + z].scale.setScalar(max(nu.hoorns, 1e-4)); }
      const f = ren || S === 'lopen' ? fase * TAU : t * 1.7, basis = ren ? [.30, .10, .04, 0, -.05] : plat_ ? [-.62, -.22, -.04, .08, .05] : S === 'sip' ? [-.02, .06, .10, .14, .1] : S === 'wacht' ? [.02, -.02, -.10, -.18, -.22] : [.05, 0, -.05, -.1, -.1];
      for (let i = 1; i <= 5; i++) bij['staart' + i].rotation.set(basis[i - 1] - krul * .22, .15 * sin(f - i * .75) + zij * .45 + (S === 'wacht' ? eigen.staartZij[i - 1] : 0), 0);
      waai += ((ren ? .55 + snel * .3 : S === 'lopen' ? .18 : plat_ ? .3 : 0) - waai) * glad(5); eigen.stof({ bij, t, fase, waai, krul, zij, plat: plat_, S, sin, max, TAU, w: f });
      bij.kaak.rotation.x = S === 'juich' ? .30 : S === 'val' ? .32 : S === 'duw' ? .34 : turbo ? .26 : ren ? .05 : 0; for (const n in nu) nu[n] += (wil[n] - nu[n]) * glad(9);
      knip += ((t % 4.3 > 4.16 ? 1 : S === 'sip' ? .45 : 0) - knip) * glad(36); u.uKnip.value = knip; u.uTijd.value = t; u.uFel.value += ((ren || turbo || S === 'juich' || S === 'duw' ? 1.25 : 1) - u.uFel.value) * glad(4); u.uI.value.set(p[33] || 0, p[34] || 0, 0);
    },
    opruimen() { g.dispose(); mat.dispose(); huid.skeleton.dispose(); }
  };
  api.pas({}, true); return api;
}

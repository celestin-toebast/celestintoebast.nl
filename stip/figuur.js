// Gezamenlijke motor voor de personages van het speelplein (de nieuwe reeks): huid met botten, stoffen, ogen en beweging. Zelfde bouw als draken.js.
// Het eigene (kleuren, maten, houdingen) staat per personage in fig-<naam>.js, de vorm in fig-<naam>-lijf.js (gegenereerd). Voeten op y = 0, gezicht naar +z.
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
    ex.set([X[q], X[q + 4], X[q + 5], X[q + 7]], j * 4); si[j * 4] = nr(1); si[j * 4 + 1] = nr(2); sw[j * 4 + 1] = X[q + 3]; sw[j * 4] = 255 - X[q + 3];
  };
  let m = n; for (let i = 0; i < n; i++) { punt(i, i, 1); if (X[i * 8 + 6]) { naar[i] = m; punt(i, m++, -1); } }
  const tri = Array.from(T); for (let i = 0; i < T.length; i += 3) if (X[T[i] * 8 + 6]) tri.push(naar[T[i]], naar[T[i + 2]], naar[T[i + 1]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setAttribute('extra', new THREE.BufferAttribute(ex, 4)); g.setIndex(tri);
  return { g, botten, bij, wortel };
}


const HULP = `
  varying float vM, vA, vT, vD; varying vec3 vR, vR0; uniform vec3 uA[16], uB[16], uC[16], uI, uO, uO2; uniform vec4 uS[16], uT[16], uOog; uniform float uKnip, uTijd, uFel, uLid; float wit = 0., oogG = 0., bult = 0., bultK = 0., hoekig = 0., licht = 0.;
  float hs(vec3 p){ p = fract(p * vec3(.1031, .1130, .1370)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p){ vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(hs(i), hs(i + e.yxx), f.x), mix(hs(i + e.xyx), hs(i + e.yyx), f.x), f.y), mix(mix(hs(i + e.xxy), hs(i + e.yxy), f.x), mix(hs(i + e.xyy), hs(i + 1.), f.x), f.y), f.z); }
  float ver(float f){ return clamp(1.3 - length(fwidth(vR)) * f, 0., 1.); }
  float hexS(vec2 q){ vec2 a = vec2(fract(q.x) - .5, (fract(q.y) - .5) * 1.732), b = vec2(fract(q.x + .5) - .5, (fract(q.y + .5) - .5) * 1.732); a.y -= .1; b.y -= .1; return sqrt(min(dot(a, a), dot(b, b))); }
  vec3 kanten(){ vec3 w = pow(abs(normalize(vR0)), vec3(6.)); return w / (w.x + w.y + w.z); }
  float schub(vec2 s){ vec3 w = kanten(); return hexS(vR.zy * s) * w.x + hexS(vR.xz * s) * w.y + hexS(vR.xy * s) * w.z; }
  vec2 veer(vec2 q){ q.x += .5 * mod(floor(q.y), 2.); vec2 f = vec2(fract(q.x) - .5, fract(q.y)); float r = f.y - 1.3 * f.x * f.x; return vec2(r, f.x); }
`;
// soorten stof. a = maat van het patroon, k = hoe sterk. In te vullen: diffuseColor, bult + bultK (reliëf), mr (ruw, metaal, lak, gloed), licht (eigen licht)
const SOORTEN = {
  glad: '',
  schub: 'float f = ver(70. * a), d = mix(.33, schub(vec2(50., 28.9) * a), f); K *= mix(1.10, 1. - .5 * k, smoothstep(.28, .56, d)); bult = 1. - smoothstep(.18, .60, d); bultK = .0018 * f * k / max(a, .4);',
  vacht: 'vec3 q = vR * vec3(230., 26., 230.) * a; float h1 = vn(q), h2 = vn(q * 2.3 + 5.), h3 = vn(q * .19 + 9.), f1 = ver(190. * a), h = .5 + (h1 - .5) * .75 * f1 + (h2 - .5) * .55 * ver(420. * a) + (h3 - .5) * .36; K *= mix(1. - .40 * k, 1. + .28 * k, h); bult = h; bultK = .0013 / a * f1 * k; mr.x += .14 * (h - .5);',
  stof: 'float w = sin(vR.x * 620. * a) * sin(vR.y * 620. * a) * ver(300. * a), n = vn(vR * vec3(46., 14., 46.)); K *= .90 + .07 * w + .22 * k * n; bult = n; bultK = .0028 * k;',
  rots: 'float r = (vn(vR * 34. * a) - .5) + (vn(vR * 90. * a) - .5) * .6; K *= 1. + .5 * k * r; bult = r; bultK = .0030 * k * ver(90. * a); hoekig = .7;',
  hout: 'vec3 q = vR * vec3(70., 9., 70.) * a; float n = vn(q + 2.5 * vn(vR * 14.)), g = abs(n - .5) * 2., s = smoothstep(.0, .42, g); K *= mix(1. - .72 * k, 1.12, s) * (.85 + .3 * vn(vR * 60. * a)); bult = s; bultK = .0050 * k * ver(70. * a);',
  veren: 'vec3 w = kanten(); vec2 s = vec2(30., 21.) * a; vec2 q = w.x > w.z ? vR.zy : vR.xy; vec2 v = veer(vec2(q.x, -q.y) * s); float f = ver(45. * a), rand = smoothstep(.62, .95, v.x + .25), schacht = smoothstep(.05, .0, abs(v.y)), baard = .5 + .5 * sin((abs(v.y) * 2. + v.x) * 34.); K *= mix(1., mix(1.12, 1. - .5 * k, rand) * (1. + .16 * schacht) * (.92 + .1 * baard), f); bult = -rand * .8 + .15 * baard; bultK = .0024 * k * f / a;',
  ijs: 'float n = vn(vR * 22. * a), b = smoothstep(.06, .0, abs(vn(vR * 30. * a + 7.) - .5)); K = mix(K, K * 1.35 + .10, n * k); K += .22 * b * k; hoekig = .8; licht += .10;',
  leer: 'float n = vn(vR * 130. * a); K *= .82 + .36 * n * k; bult = n; bultK = .0010 * k;',
  metaal: 'K *= mix(.45, 1., smoothstep(.35, .85, vA)); float n = vn(vR * vec3(60., 300., 60.) * a); mr.x += .12 * (n - .5) * k; K *= .94 + .12 * n * k;',
  vlekken: 'float n = vn(vR * 15. * a + 3.) * .7 + vn(vR * 34. * a) * .3, v = smoothstep(.56, .62, n); K = mix(K, uC[mi], v * k); K *= .95 + .10 * vn(vR * 160.);',
  vuur: 'float n = vn(vec3(vR.x * 16., vR.y * 9. - uTijd * 2.2, vR.z * 16.) * a), m = vn(vec3(vR.x * 34., vR.y * 20. - uTijd * 4., vR.z * 34.) * a); K = mix(K, uB[mi], smoothstep(.25, .8, n * .65 + m * .35)); licht += (.45 + .5 * n) * k;',
  bot: 'float n = vn(vR * 40. * a), b = smoothstep(.035, .0, abs(vn(vR * vec3(26., 18., 26.) * a + 4.) - .5)); K *= mix(vec3(.56, .43, .30), vec3(1.), smoothstep(.35, .85, vA)) * (.90 + .14 * n); K *= 1. - .35 * b * k; bult = n - b; bultK = .0010 * k;',
  // uOog = [pupil smaller (1 = rond, 2.5 = spleet; onder 1 = liggend), maat pupil, maat iris, eigen licht]; kleur = iris, tint = oogwit
  oog: `float s = sign(vR.x); vec3 O = uO; if (distance(p, uO2) < distance(p, uO)) { O = uO2; s = 0.; } vec3 e = normalize(p - O), g = normalize(vec3(.20 + uI.x * s, -.02 + uI.y, 1.)); if (s == 0.) { e = normalize(vec3(vR.x, p.yz) - O); g = normalize(vec3(uI.x, uI.y, 1.)); } float da = acos(clamp(dot(e, g), -1., 1.)); vec3 q = e - g; float pu = length(q.xy * vec2(uOog.x, 1. / max(uOog.x * .5, 1.)));
    float ir = smoothstep(uOog.z + .05, uOog.z - .02, da), hoek = atan(q.y, q.x); vec3 ik = uA[mi]; ik *= mix(1.55, .50, smoothstep(.25 * uOog.z, .93 * uOog.z, da)); ik *= .88 + .2 * sin(hoek * 26. + 3. * sin(hoek * 7.)); ik *= mix(.75, 1.25, smoothstep(.4, -.6, q.y));
    K = mix(uB[mi], ik, ir); float pz = smoothstep(uOog.y + .03, uOog.y - .03, pu); K = mix(K, vec3(.008), pz); K = mix(K, vec3(.02), ir * smoothstep(uOog.z * .80, uOog.z * .96, da) * .9); K *= mix(.5, 1., smoothstep(.65, .10, e.y)); oogG = ir * (1. - pz) * uOog.w;
    vec3 h = normalize(vec3(-.16 * s + .28, .30, 1.)), h4 = normalize(vec3(.22 * s + .26, -.24, 1.)); wit = smoothstep(.22, .17, acos(clamp(dot(e, h), -1., 1.))) + .35 * smoothstep(.10, .06, acos(clamp(dot(e, h4), -1., 1.)));
    float op = p.y - O.y - mix(uLid, -uLid, uKnip), dicht = smoothstep(-.0012, .0012, op) * step(.02, uKnip); K = mix(K, uA[0] * .55, dicht); wit *= 1. - dicht; oogG *= 1. - dicht; if (dicht > .5) mr = vec4(.55, 0., 0., 0.);`
};
const NAMEN = Object.keys(SOORTEN);

export function maakFiguur(THREE, { KOP, DATA }, eigen) {
  eigen = { pas: 1, wiegel: 1, wijd: .2, beenWijd: .04, duikY: .34, vouw: .16, stug: 1, houdingen: {}, kleurVan: {}, benen: [.42, .425], grond: [['voet', 0, -.104, -.07], ['voet', 0, -.104, .23], ['knie', 0, -.03, .06]], ...eigen };
  const OUDER = { ...BASIS, ...eigen.ouder }, pak = new THREE.Group(), { g, botten, bij, wortel } = maakLijf(THREE, KOP, DATA, OUDER, ['oor', 'hoorn', 'arm', 'elle', 'hand', 'dij', 'knie', 'voet', 'vleugel', ...(eigen.dubbel || [])]), K = (h) => new THREE.Color(h), V3 = (a) => new THREE.Vector3(...a), { LAK, ONDERDELEN } = eigen;
  for (const k in KOP.gew) if (k !== 'heup' && !OUDER[k]) throw new Error('bot zonder ouder: ' + k);
  // eigen.stof = { nummer: { soort, k: [kleur, tint, tint2], ruw, metaal, lak, gloed, maat, sterk } }
  const rij = (f) => ({ value: Array.from({ length: 16 }, (_, i) => f(eigen.stof[i] || {})) }), u = { uA: rij(() => K(0xffffff)), uB: rij(() => K(0xffffff)), uC: rij(() => K(0xffffff)), uS: rij((q) => new THREE.Vector4(q.ruw ?? .6, q.metaal ?? 0, q.lak ?? 0, q.gloed ?? 0)), uT: rij((q) => new THREE.Vector4(q.maat ?? 1, q.sterk ?? 1, 0, 0)),
    uI: { value: V3([0, 0, 0]) }, uO: { value: V3(eigen.oog || [9, 9, 9]) }, uO2: { value: V3(eigen.oog2 || [9, 9, 9]) }, uOog: { value: new THREE.Vector4(...(eigen.pupil || [1, .55, 1.15, 0])) }, uLid: { value: eigen.lid || .03 }, uKnip: { value: 0 }, uTijd: { value: 0 }, uFel: { value: 1 } };
  // kleuren per stof: [kleur, tint, tint2]; null of weglaten = laten zoals het is, in stof zelf = gelijk aan de eerste
  const verf = (l, vol) => { for (const i in l) { const c = [].concat(vol ? l[i].k : l[i]); ['uA', 'uB', 'uC'].forEach((n, j) => { const w = c[j] ?? (vol ? c[0] : null); if (w !== null) u[n].value[i].set(w); }); } };
  const mat = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .14, envMapIntensity: 1.1, ...(eigen.doorzichtig ? { transparent: true, forceSinglePass: true } : {}) });
  const kleurDeel = `int mi = int(vM + .5); vec4 mr = uS[mi]; float a = uT[mi].x, k = uT[mi].y; vec3 p = vec3(abs(vR.x), vR.yz), K = mix(mix(uA[mi], uB[mi], vT), uC[mi], vD); ` + NAMEN.map((n) => { const i = Object.keys(eigen.stof).filter((q) => (eigen.stof[q].soort || 'glad') === n); return i.length && SOORTEN[n] ? `if (${i.map((q) => `mi == ${q}`).join(' || ')}) { ${SOORTEN[n]} }\n` : ''; }).join('') + (eigen.glsl || '') + '\nK *= mix(.50, 1., smoothstep(.25, .85, vA)); diffuseColor.rgb = K;';
  mat.customProgramCacheKey = () => 'figuur-' + eigen.id;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 extra; varying float vM, vA, vT, vD; varying vec3 vR, vR0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = extra.x; vA = extra.y / 255.; vT = extra.z / 255.; vD = extra.w / 255.; vR = position; vR0 = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HULP)
      .replace('#include <color_fragment>', kleurDeel)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (hoekig > 0.) normal = normalize(mix(normal, normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), hoekig));
        if (bultK > 0.) { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 gr = sign(dt) * (dFdx(bult) * r1 + dFdy(bult) * r2); normal = normalize(abs(dt) * normal - bultK * gr); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mr.x, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mr.y;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat = mr.z;')
      .replace('#include <aomap_fragment>', `
        reflectedLight.indirectDiffuse *= vA; reflectedLight.indirectSpecular *= mix(vA, 1., .25); reflectedLight.directDiffuse *= mix(1., vA, .5); clearcoatSpecularIndirect *= vA;
        float schuin = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.); totalEmissiveRadiance += diffuseColor.rgb * pow(schuin, 2.6) * vA * .30 * (1. - oogG);
        totalEmissiveRadiance += diffuseColor.rgb * (licht + mr.w * uFel * (.86 + .14 * sin(uTijd * 2.6 + vR.y * 9.))); totalEmissiveRadiance += diffuseColor.rgb * oogG + wit * .9;`);
  };
  const huid = new THREE.SkinnedMesh(g, mat); huid.frustumCulled = false; huid.castShadow = huid.receiveShadow = true; pak.add(wortel, huid); wortel.updateMatrixWorld(true); huid.bind(new THREE.Skeleton(botten), new THREE.Matrix4());

  const stijl = Object.fromEntries(Object.entries(ONDERDELEN).map(([k, o]) => [k, Object.keys(o.keuzes)[0]])), nu = { hoorns: 1, vleugels: 1 }, wil = { ...nu };
  bij.hoofd.scale.setScalar(eigen.kopMaat || 1); for (const k of ['L', 'R']) { bij['arm' + k].rotation.order = 'XZY'; bij['hand' + k].scale.setScalar(eigen.handMaat || 1); }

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
    wacht: () => { const a = sin(t * 2), k = sin(t * .55); return { op: 0, heup: [.02, .10, .04], borst: [.03 + .016 * a, -.05, -.05], hals: [.02, -.03, 0], hoofd: [-.05 - .012 * a, -.06 + .14 * k, .04 * k], L: [.05, w + .06, -.2, -.40], R: [.05 + .03 * a, w + .06, -.2, -.40], hv: [.1, .1, .1, .1], bL: [-.08, bw + .04, .12, 0], bR: [-.14, bw + .08, .24, .04], kijk: [k * .14, 0] }; },
    // zwaaien; de arm blijft boven een brede schouder uit
    hallo: () => { const p = HOUD.wacht(), z = sin(t * 11); p.R = [-.35, 2.30, 0, -.55 + .35 * z]; p.hv = [...p.hv.slice(0, 2), 0, .2 * z]; p.hoofd = [-.06, 0, .08]; return p; },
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
      for (const k in stijl) { const w = ONDERDELEN[k].keuzes[stijl[k]][2]; if (k === 'huid') api.kleur(stijl.huid); else if (k in nu) wil[k] = w; else for (const [m, kant] of eigen.kleurVan[k] || []) u[kant].value[m].set(w); } if (direct) Object.assign(nu, wil); if (eigen.naVerf) eigen.naVerf(stijl, { u, bij }); return { ...stijl };
    },
    // LAK[id] = [naam, prijs, staal, { nummer van de stof: [kleur, tint, tint2] }]; alleen wat verschilt van STOF
    kleur(n) { stijl.huid = LAK[n] ? n : Object.keys(LAK)[0]; verf(eigen.stof, true); verf(LAK[stijl.huid][3]); },
    upgrades() {},
    stap(dt, modus = 'wacht', tempo = 0, turbo = false) {
      t += dt; sinds += dt; const S = HOUD[modus] ? modus : 'wacht', glad = (k) => 1 - Math.exp(-dt * k); snel += (klem((tempo - 14) / 15) - snel) * glad(5);
      if (S === 'lopen' || S === 'ren' || S === 'struikel') { gang += (tempo - gang) * (was === S ? glad(14) : 1); hard = zacht((gang - 9) / 4); } fase += dt * (S === 'lopen' ? PAS_.tempo(false, tempo) : S === 'ren' || S === 'struikel' ? rust(klem(1.55 + tempo * .062, 2, 3.4), PAS_.tempo(true, tempo)) : 0);
      if (S !== was) { sinds = 0; van = p; hoogVan = hoog; meng = p ? 0 : 1; was = S; } meng = Math.min(1, meng + dt / (S === 'duik' || S === 'sprong' ? .12 : S === 'ren' ? .15 : .26));
      const h = HOUD[S](), k = zacht(meng), q = plat(h); p = van && k < 1 ? q.map((a, i) => lerp(van[i], a, k)) : q; zetBot(p);
      bij.heup.position.y = 0; for (const b of botten) b.updateMatrix();
      const doel = h.y !== undefined ? h.y : eigen.zweef ? H + .04 * sin(t * 2.2) + p[0] : grond() + p[0]; hoog = lerp(hoogVan, doel, van ? k : 1); bij.heup.position.y = hoog; if (meng >= 1) hoogVan = hoog;
      // vinnen, vleugels, staart en stof veren na
      const nv = dt ? (hoog - vorigH) / dt : 0, ac = dt ? klem((nv - vH) / dt, -60, 60) : 0; vH = nv; vorigH = hoog; const st = dt / 3, w1 = -ac * .0035 - (S === 'ren' ? .16 + snel * .12 : 0), w2 = -p[5] * .35 + .05 * sin(t * 1.6);
      for (let i = 0; i < 3; i++) { krV += (-170 * (krul - w1) - 12 * krV) * st; krul += krV * st; zijV += (-130 * (zij - w2) - 10 * zijV) * st; zij += zijV * st; } krul = klem(krul, -1, .5);
      const plat_ = S === 'duik' || S === 'vlieg', ren = S === 'ren' || S === 'struikel', lucht = S === 'sprong' || S === 'salto', stug = eigen.stug;
      if (bij.kuif) bij.kuif.rotation.set(krul * .35 * stug + .02 * sin(t * 1.9), zij * .4 * stug, 0); if (bij.oorL) for (const [z, s] of [['L', 1], ['R', -1]]) bij['oor' + z].rotation.set(0, s * (S === 'sip' ? .3 : ren ? .25 : .04 * sin(t * 2.3 + s)), s * (S === 'sip' ? -.5 : -.05 + krul * .4 * stug));
      vouw += ((ren ? .50 : S === 'duik' ? -.35 : S === 'vlieg' ? .05 + .50 * sin(t * 7) : lucht ? -.15 : S === 'sip' ? .80 : S === 'juich' ? -.12 : S === 'lopen' ? .34 : eigen.vouw) - vouw) * glad(9);
      const klap = lucht ? .42 * sin(t * 12) : S === 'juich' ? .22 * sin(t * 9) : ren ? .09 * sin(fase * TAU * 2) : .05 * sin(t * 1.5), klein = nu.vleugels * (S === 'duik' ? .8 : 1);
      if (bij.vleugelL) for (const [z, s] of [['L', 1], ['R', -1]]) { bij['vleugel' + z].rotation.set(krul * .35 - (S === 'duik' ? .7 : 0), s * vouw * 1.05, s * (klap - vouw * .14 + krul * .25)); bij['vleugel' + z].scale.setScalar(max(klein, 1e-4)); }
      const f = ren || S === 'lopen' ? fase * TAU : t * 1.7, basis = eigen.staart && eigen.staart[S] ? eigen.staart[S] : ren ? [.30, .10, .04, 0, -.05] : plat_ ? [-.62, -.22, -.04, .08, .05] : S === 'sip' ? [-.02, .06, .10, .14, .1] : S === 'wacht' ? [.02, -.02, -.10, -.18, -.22] : [.05, 0, -.05, -.1, -.1];
      for (let i = 1; i <= 5 && bij['staart' + i]; i++) bij['staart' + i].rotation.set(basis[i - 1] - krul * .22, .15 * sin(f - i * .75) + zij * .45 + (S === 'wacht' ? (eigen.staartZij || [0, 0, 0, 0, 0])[i - 1] : 0), 0);
      waai += ((ren ? .55 + snel * .3 : S === 'lopen' ? .18 : plat_ ? .3 : 0) - waai) * glad(5); if (bij.hoornL) for (const z of 'LR') bij['hoorn' + z].scale.setScalar(max(nu.hoorns, 1e-4)); if (eigen.los) eigen.los({ bij, t, dt, fase, snel, waai, krul, zij, plat: plat_, ren, S, sin, cos, max, lerp, TAU, w: f });
      if (bij.kaak) bij.kaak.rotation.x = S === 'juich' ? .30 : S === 'val' ? .32 : S === 'duw' ? .34 : turbo ? .26 : ren ? .05 : 0; for (const n in nu) nu[n] += (wil[n] - nu[n]) * glad(9);
      knip += ((t % 4.3 > 4.16 ? 1 : S === 'sip' ? .45 : 0) - knip) * glad(36); u.uKnip.value = knip; u.uTijd.value = t; u.uFel.value += ((ren || turbo || S === 'juich' || S === 'duw' ? 1.25 : 1) - u.uFel.value) * glad(4); u.uI.value.set(p[33] || 0, p[34] || 0, 0);
    },
    opruimen() { g.dispose(); mat.dispose(); huid.skeleton.dispose(); }
  };
  api.pas({}, true); return api;
}

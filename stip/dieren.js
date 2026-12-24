// Gezamenlijke motor voor de dieren: vacht met botten, ogen, oren, staart en beweging. Zelfde bouw als draken.js.
// Het eigene (kleuren, maten, houdingen) staat per dier in een eigen bestand. Voeten op y = 0, gezicht naar +z.
const { maakHalsband } = await import(new URL('./halsband.js' + new URL(import.meta.url).search, import.meta.url));
const { maakPas } = await import(new URL('./pas.js' + new URL(import.meta.url).search, import.meta.url));
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, zacht = (k) => { k = klem(k); return k * k * (3 - 2 * k); };
const BASIS = { buik: 'heup', borst: 'buik', hals: 'borst', hoofd: 'hals', kaak: 'hoofd', kuif: 'hoofd', oor: 'hoofd', oor2: 'oor', arm: 'borst', elle: 'arm', hand: 'elle', dij: 'heup', knie: 'dij', voet: 'knie', staart1: 'heup', staart2: 'staart1', staart3: 'staart2', staart4: 'staart3', staart5: 'staart4', doek1: 'heup', doek2: 'doek1', doek3: 'doek2' };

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

// materialen: vacht, kussentje, stof, nagel of tand, (kleur donkere vacht), oog, binnenoor of tong, neus, metaal, donker, leer, wikkel, broek. [ruwheid, metaal, laklaag, -]
const STOFFEN = [[.50, 0, 0, 0], [.62, 0, .1, 0], [.82, 0, 0, 0], [.34, 0, .45, 0], [.5, 0, 0, 0], [.08, 0, 1, 0], [.42, 0, .5, 0], [.46, 0, .32, 0], [.25, .95, .3, 0], [.38, 0, .3, 0], [.58, 0, .18, 0], [.88, 0, 0, 0], [.86, 0, 0, 0]];
const HULP = `
  varying float vM, vA, vT, vD; varying vec3 vR, vR0; uniform vec3 uK[13], uG, uI, uO, uN; uniform vec4 uS[13], uV; uniform vec3 uRand; uniform float uL, uKnip, uKopY, uLid, uPu; float wit = 0., bult = 0., bultK = 0., glad = 0.;
  float hs(vec3 p){ p = fract(p * vec3(.1031, .1130, .1370)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p){ vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(hs(i), hs(i + e.yxx), f.x), mix(hs(i + e.xyx), hs(i + e.yyx), f.x), f.y), mix(mix(hs(i + e.xxy), hs(i + e.yxy), f.x), mix(hs(i + e.xyy), hs(i + 1.), f.x), f.y), f.z); }
  float ver(float f){ return clamp(1.3 - length(fwidth(vR)) * f, 0., 1.); }
`;
// uV = [fijnheid van de haren, hoeveel plukken je ziet, glans, -]
const KLEUR = `
  int mi = int(vM + .5); vec4 mr = uS[mi]; diffuseColor.rgb = uK[mi]; vec3 p = vec3(abs(vR.x), vR.yz); float kopje = smoothstep(uKopY, uKopY + .05, p.y);
  if (mi == 0) {
    // haren: lang in de groeirichting. Kop: weg van de neus, staart: naar achter, rest: omlaag
    vec3 q; float st = smoothstep(-.13, -.17, p.z) * step(p.y, 1.32);
    if (kopje > .5) { vec3 e = vR - uN; float l = length(e); q = e / l * 64. + vec3(l * 20.); } else if (st > .5) q = vR * vec3(230., 230., 26.); else q = vR * vec3(230., 26., 230.);
    q *= uV.x; float h1 = vn(q), h2 = vn(q * 2.3 + 5.), h3 = vn(q * .19 + 9.), f1 = ver(190. * uV.x), f2 = ver(420. * uV.x), h = .5 + (h1 - .5) * .75 * f1 + (h2 - .5) * .55 * f2 + (h3 - .5) * uV.y;
    float l = smoothstep(.36, .64, vT + (h - .5) * .42), d = smoothstep(.36, .64, vD + (h - .5) * .42); vec3 k = mix(mix(uK[0], uK[4], d), uG, l);
    k *= mix(.66, 1.26, h); k = mix(k, uG, .16 * smoothstep(.55, .95, h) * (1. - l)); k *= mix(.45, 1., smoothstep(.30, .85, vA)); k *= .90 + .16 * smoothstep(-.7, .8, vR0.y);
    if (uL > 0.) { float haar = h1 * .55 + h2 * .45 + (h3 - .5) * .35; if (haar < mix(.40, .72, uL)) discard; k *= .72 + .50 * uL; } else k *= .80;
    diffuseColor.rgb = k; bult = h; bultK = mix(.0013, .0008, kopje) / uV.x * f1; glad = uV.z; mr.x = mix(.84, .60, uV.z) + .14 * (h - .5);
  }
  if (mi == 2) { float w = sin(vR.x * 620.) * sin(vR.y * 620.) * ver(300.); vec3 k = uK[2] * (.94 + .07 * w); k = mix(k, mix(uK[2], vec3(1.), .75), smoothstep(.17, .15, abs(vT - .33)) * smoothstep(.03, .05, vT) * .9); diffuseColor.rgb = k * mix(.55, 1.05, smoothstep(.3, .9, vA)); }
  if (mi == 3) diffuseColor.rgb = mix(uK[3] * .16, vec3(.94, .90, .80), smoothstep(.4, .9, vT));
  if (mi == 5) {
    float s = sign(vR.x); vec3 e = normalize(p - uO), g = normalize(vec3(.26 + uI.x * s, -.02 + uI.y, 1.)); float a = acos(clamp(dot(e, g), -1., 1.)); vec3 q = e - g; float pu = length(q.xy * vec2(uPu, 1.));
    float ir = smoothstep(1.20, 1.13, a), hoek = atan(q.y, q.x); vec3 k = uK[5]; k *= mix(1.55, .50, smoothstep(.3, 1.12, a)); k *= .88 + .2 * sin(hoek * 26. + 3. * sin(hoek * 7.)); k *= mix(.75, 1.25, smoothstep(.4, -.6, q.y));
    diffuseColor.rgb = mix(vec3(.80, .77, .72), k, ir); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.008), smoothstep(.62, .56, pu)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02), ir * smoothstep(.96, 1.14, a) * .9); diffuseColor.rgb *= mix(.45, 1., smoothstep(.60, .10, e.y));
    vec3 h = normalize(vec3(-.16 * s + .28, .30, 1.)), h4 = normalize(vec3(.22 * s + .26, -.24, 1.)); wit = smoothstep(.22, .17, acos(clamp(dot(e, h), -1., 1.))) + .35 * smoothstep(.10, .06, acos(clamp(dot(e, h4), -1., 1.)));
    float op = p.y - uO.y - mix(uLid, -uLid, uKnip), dicht = smoothstep(-.0012, .0012, op) * step(.02, uKnip); diffuseColor.rgb = mix(diffuseColor.rgb, uK[0] * .45, dicht); wit *= 1. - dicht; if (dicht > .5) mr = vec4(.55, 0., .0, 0.);
  }
  if (mi == 6) diffuseColor.rgb = uK[6] * mix(.55, 1., vA);
  if (mi == 7) { float n = vn(vR * 420.); diffuseColor.rgb = uK[7] * (.8 + .4 * n); bult = n; bultK = .0005 * ver(420.); }
  if (mi == 8) diffuseColor.rgb = mix(uK[8] * vec3(.50, .45, .42), uK[8], smoothstep(.35, .85, vA));
  if (mi == 9) diffuseColor.rgb = vec3(.010);
  if (mi == 10) { float n = vn(vR * 130.); diffuseColor.rgb = uK[10] * mix(.5, 1.1, vA) * (.82 + .36 * n); bult = n; bultK = .0010; }
  if (mi == 11) diffuseColor.rgb = uK[11] * mix(.35, 1.05, smoothstep(.25, .9, vA)) * (.94 + .06 * sin((vR.y + vR.x + vR.z) * 700.));
  if (mi == 12) { float w = sin((vR.y + vR.x) * 900.) * ver(420.), n = vn(vR * vec3(46., 14., 46.)); diffuseColor.rgb = uK[12] * mix(1., .70, step(.5, vT)) * (.80 + .36 * n + .06 * w) * mix(.45, 1.08, smoothstep(.25, .9, vA)); bult = n; bultK = .0030; }
`;
export function maakDier(THREE, { KOP, DATA }, eigen, { lagen = 7 } = {}) {
  const OUDER = { ...BASIS, ...eigen.ouder }, pak = new THREE.Group(), { g, botten, bij, wortel } = maakLijf(THREE, KOP, DATA, OUDER, ['oor', 'oor2', 'arm', 'elle', 'hand', 'dij', 'knie', 'voet', ...(eigen.dubbel || [])]), K = (h) => new THREE.Color(h), V3 = (a) => new THREE.Vector3(...a), { LAK, ONDERDELEN } = eigen;
  const u = { uK: { value: Array.from({ length: 13 }, () => K(0xffffff)) }, uS: { value: STOFFEN.map((q) => new THREE.Vector4(...q)) }, uV: { value: new THREE.Vector4(...eigen.vacht, 0) }, uG: { value: K(0) }, uI: { value: V3([0, 0, 0]) }, uO: { value: V3(eigen.oog) }, uN: { value: V3(eigen.neus) }, uKopY: { value: eigen.kopY }, uLid: { value: eigen.lid }, uPu: { value: eigen.pupil || 1 }, uKnip: { value: 0 }, uRand: { value: K(eigen.rand || 0x101420) } };
  for (const i in eigen.vast) u.uK.value[i].set(eigen.vast[i]);
  const basis_ = { roughness: 1, envMapIntensity: 1 }, maakMat = (laag) => { const mat = laag ? new THREE.MeshStandardMaterial({ ...basis_ }) : new THREE.MeshPhysicalMaterial({ ...basis_, clearcoat: 1, clearcoatRoughness: .14 }), uL = { value: laag };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uL, uHaar: { value: eigen.haar || .010 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 extra; uniform float uL, uHaar; uniform vec3 uN; varying float vM, vA, vT, vD; varying vec3 vR, vR0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = extra.x; vA = extra.y / 255.; vT = extra.z / 255.; vD = extra.w / 255.; vR = position; vR0 = normal;' + (laag ? '\nvec3 hR = position.y > ' + eigen.kopY.toFixed(3) + ' ? normalize(position - uN) : position.z < -.15 && position.y < 1.32 ? vec3(0., -.2, -1.) : vec3(0., -1., 0.); transformed += (normal + hR * (.25 + .75 * uL)) * uHaar * uL * smoothstep(.25, .75, vA) * (vM > .5 ? 0. : 1.) * (position.y < ' + eigen.kopY.toFixed(3) + ' && abs(position.x) > .20 || position.y < .6 ? ' + (eigen.pootHaar || 1).toFixed(2) + ' : 1.) * (position.y > ' + eigen.kopY.toFixed(3) + ' && position.z > uN.z - .13 ? .35 : ' + (eigen.kopHaar || 1).toFixed(2) + ');' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HULP)
      .replace('#include <color_fragment>', KLEUR)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (bultK > 0.) { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 gr = sign(dt) * (dFdx(bult) * r1 + dFdy(bult) * r2); normal = normalize(abs(dt) * normal - bultK * gr); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mr.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mr.y;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>' + (laag ? '' : '\nmaterial.clearcoat = mr.z;'))
      .replace('#include <aomap_fragment>', `
        reflectedLight.indirectDiffuse *= vA; reflectedLight.indirectSpecular *= mix(vA, 1., .25); reflectedLight.directDiffuse *= mix(1., vA, .5);${laag ? '' : ' clearcoatSpecularIndirect *= vA;'}
        float schuin = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), glans = pow(schuin, 2.6);
        if (mi == 0) totalEmissiveRadiance += (diffuseColor.rgb * 1.1 + uRand) * pow(schuin, 2.2) * vA * (.55 + .5 * bult);   // licht door de haren aan de rand
        else if (mi != 5) totalEmissiveRadiance += diffuseColor.rgb * glans * vA * .30;
        #if NUM_DIR_LIGHTS > 0
        if (mi == 0 && uV.z > 0.) { vec3 og = normalize((viewMatrix * vec4(0., -1., 0., 0.)).xyz), T = normalize(og - normal * dot(og, normal) + 1e-4), V_ = normalize(vViewPosition); for (int i = 0; i < NUM_DIR_LIGHTS; i++) { vec3 L_ = directionalLights[i].direction, H_ = normalize(L_ + V_); float th = dot(T, H_) + (bult - .5) * .22, sp = pow(max(0., 1. - th * th), 26.); totalEmissiveRadiance += (uG * .9 + .05) * directionalLights[i].color * sp * clamp(dot(normal, L_) * 1.4, 0., 1.) * vA * vA * uV.z * .075; } }   // glansband dwars op de haren
        #endif
        if (mi == 5) totalEmissiveRadiance += diffuseColor.rgb * .22 + wit * .9;`);
  };
  mat.customProgramCacheKey = () => 'dier' + (laag ? ['L', eigen.kopY, eigen.kopHaar, eigen.pootHaar].join() : ''); return mat; }, mat = maakMat(0);
  const huid = new THREE.SkinnedMesh(g, mat); huid.frustumCulled = false; huid.castShadow = huid.receiveShadow = true; pak.add(wortel, huid); wortel.updateMatrixWorld(true); huid.bind(new THREE.Skeleton(botten), new THREE.Matrix4());
  // vacht: dezelfde vorm een paar keer, steeds iets groter, met alleen de haren zichtbaar
  const gv = new THREE.BufferGeometry(), bont = [mat]; for (const k in g.attributes) gv.setAttribute(k, g.attributes[k]); { const id = g.index.array, ex = g.attributes.extra.array, uit = []; for (let i = 0; i < id.length; i += 3) if (ex[id[i] * 4] === 0) uit.push(id[i], id[i + 1], id[i + 2]); gv.setIndex(uit); }
  for (let i = 1; i <= lagen; i++) { const m = maakMat(i / lagen), o = new THREE.SkinnedMesh(gv, m); bont.push(m); o.frustumCulled = false; o.receiveShadow = true; o.bind(huid.skeleton, new THREE.Matrix4()); pak.add(o); }

  // halsband van Stip, hangt aan de borst; de penning zwaait mee
  const hb = eigen.halsband, band = maakHalsband(THREE, { ...hb, kleur: ONDERDELEN.halsband.keuzes[Object.keys(ONDERDELEN.halsband.keuzes)[0]][2] }); band.g.position.set(0, hb.y - KOP.gew.borst[1], hb.z - KOP.gew.borst[2]); band.g.rotation.x = hb.kant; bij.borst.add(band.g);

  const stijl = Object.fromEntries(Object.entries(ONDERDELEN).map(([k, o]) => [k, Object.keys(o.keuzes)[0]])), nu = {}, wil = {};
  bij.hoofd.scale.setScalar(eigen.kopMaat); bij.hoofd.position.y += eigen.nek || 0; for (const k of ['L', 'R']) { bij['arm' + k].rotation.order = 'XZY'; bij['hand' + k].scale.setScalar(eigen.handMaat || 1); }

  /* ---------- beweging ---------- */
  // één been tijdens het rennen, vanaf het neerkomen: [moment, bovenbeen naar voren, knie gebogen, voet (tenen omlaag)]
  const PAS = [[0, .5, .34, -.12], [.12, .1, .62, 0], [.27, -.46, .28, .75], [.4, -.34, 1.3, 1.15], [.52, .25, 2.1, .95], [.65, .95, 1.95, .5], [.78, 1.2, 1.35, .1], [.9, .86, .55, -.2]];
  const been = (f, r) => { f = ((f % 1) + 1) % 1; let i = PAS.length - 1; while (PAS[i][0] > f) i--; const q = (j) => { const w = PAS[(j + 8) % 8]; return [w[0] + Math.floor(j / 8), w[1], w[2], w[3]]; }, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2), u = (f - b[0]) / (c[0] - b[0]); return [1, 2, 3].map((k) => { const m1 = (c[k] - a[k]) / (c[0] - a[0]) * (c[0] - b[0]), m2 = (d[k] - b[k]) / (d[0] - b[0]) * (c[0] - b[0]), u2 = u * u, u3 = u2 * u; return ((2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m2) * (k === 1 ? r : 1); }); };
  const sin = Math.sin, cos = Math.cos, max = Math.max; let t = 0, fase = 0, snel = 0, sinds = 0;
  // tot 9 m/s staat de voet echt stil op de grond (pas.js); op de sprintbaan, harder dan 13, blijft de grote loopslag van PAS
  const PAS_ = maakPas(...(eigen.benen || [.40, .425])); let gang = 0, hard = 1; const rust = (a, b) => lerp(b, a, hard), stap_ = (f, r) => { const a = been(f, r); if (hard >= 1) return a; const b = PAS_.been(true, gang, f); return [rust(a[0], -b[0]), rust(a[1], b[1]), rust(a[2], b[2])]; };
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
  const v = new THREE.Vector3(), m4 = new THREE.Matrix4(); let p = null, van = null, meng = 1, was = '', hoog = H, hoogVan = H, knip = 0, krul = 0, krV = 0, zij = 0, zijV = 0, vorigH = H, vH = 0, waai = 0, oorP = 0, kwis = 0, bek = 0, kf = 0;
  function zetBot(q) {
    bij.heup.rotation.set(q[1], q[2], q[3]); bij.buik.rotation.set(q[4] * .5, q[5] * .4, q[6] * .55); bij.borst.rotation.set(q[4] * .5, q[5] * .6, q[6] * .45); bij.hals.rotation.set(q[7], q[8], q[9]); bij.hoofd.rotation.set(q[10], q[11], q[12]);
    for (const [k, i, h, s] of [['L', 13, 21, 1], ['R', 17, 23, -1]]) { bij['arm' + k].rotation.set(q[i], q[i + 2] * s, q[i + 1] * s); bij['elle' + k].rotation.set(q[i + 3], 0, 0); bij['hand' + k].rotation.set(q[h], 0, q[h + 1] * s); }
    for (const [k, i, s] of [['L', 25, 1], ['R', 29, -1]]) { bij['dij' + k].rotation.set(q[i] - q[1], 0, q[i + 1] * s - q[3]); bij['knie' + k].rotation.set(q[i + 2], 0, 0); bij['voet' + k].rotation.set(klem(q[i + 3] - q[i] - q[i + 2], -.9, 1.25), 0, -q[i + 1] * s); }
  }
  const plaatselijk = (b) => { m4.identity(); for (let o = bij[b]; o && o !== wortel; o = o.parent) m4.premultiply(o.matrix); return m4; };   // los van waar het spel hem neerzet
  function grond() { let l = 9; for (const [b, ...o] of eigen.grond) for (const z of 'LR') { v.set(...o).applyMatrix4(plaatselijk(b + z)); l = Math.min(l, v.y); } return -l; }

  const api = {
    pak, hoed: eigen.hoed, romp: bij.borst, botten: bij, raketten: [], houdingen: Object.keys(HOUD), onderdelen: ONDERDELEN,
    draag(groep, id) { return api.pas({ [groep]: id }); },
    // uiterlijk: geef alleen wat er verandert; geeft alles terug om te bewaren
    pas(o = {}, direct = false) {
      for (const k in o) if (ONDERDELEN[k] && ONDERDELEN[k].keuzes[o[k]]) stijl[k] = o[k];
      const c = u.uK.value; api.kleur(stijl.huid); for (const k in stijl) { const w = ONDERDELEN[k].keuzes[stijl[k]][2]; if (k === 'halsband') band.kleur(w); else if (k in nu) wil[k] = w; else if (k in eigen.kleurVan) c[eigen.kleurVan[k]].set(w); } if (direct) Object.assign(nu, wil); return { ...stijl };
    },
    // LAK: naam, prijs, vacht, lichte vlekken, donkere vlekken, neus, kussentjes
    kleur(n) { stijl.huid = LAK[n] ? n : Object.keys(LAK)[0]; const l = LAK[stijl.huid], c = u.uK.value; c[0].set(l[2]); u.uG.value.set(l[3]); c[4].set(l[4]); c[7].set(l[5]); c[1].set(l[6]); },
    naam(n) { band.naam(n); },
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
      band.hang.rotation.set(klem(-krul * .9 - (p[1] + p[4]) - .1, -.9, .3), 0, klem(zij * .6 + .05 * sin(t * 2.1), -.6, .6));
      const plat_ = S === 'duik' || S === 'vlieg', ren = S === 'ren' || S === 'struikel';
      // oren: hangoren zwaaien na, rechte oren klappen naar achter bij rennen en verdriet
      const oh = eigen.oren, plat2 = S === 'sip' ? 1 : ren ? .75 : plat_ ? .85 : S === 'duw' ? .5 : 0; oorP += (plat2 - oorP) * glad(8); const tik = t % 5.2 > 5 ? .22 * sin((t % 5.2 - 5) * 31) : 0;
      for (const [z, s] of [['L', 1], ['R', -1]]) { const zw = klem(-krul * 1.5, -.7, 1.3); if (oh === 'hang') { bij['oor' + z].rotation.set(-oorP * .25 + (ren ? .10 * sin(fase * TAU * 2 + .6) : 0), 0, s * (zw * .55 + (ren ? .18 + .10 * sin(fase * TAU * 2) : 0) + (s > 0 ? tik * .5 : 0)) + zij * .5); bij['oor2' + z].rotation.set(-oorP * .2, 0, s * (zw * .7 + (ren ? .15 * sin(fase * TAU * 2 - .8) : 0)) + zij * .6); }
        else { bij['oor' + z].rotation.set(-oorP * .75 + krul * .3, s * (oorP * .35 + (s > 0 ? tik : 0)), -s * (oorP * .30) + zij * .25); bij['oor2' + z].rotation.set(-oorP * .15 + krul * .5 + .02 * sin(t * 2 + s), 0, 0); } }
      bij.kuif.rotation.set(krul * .3, zij * .4, 0);
      const f = ren || S === 'lopen' ? fase * TAU : t * 1.7, basis = ren ? eigen.staart.ren : plat_ ? [-.62, -.16, -.04, .04, .05] : S === 'sip' ? eigen.staart.sip : S === 'wacht' || S === 'juich' ? eigen.staart.wacht : eigen.staart.loop;
      // kwispelen: snel als hij staat of wint, stil als hij verliest
      kwis += ((S === 'juich' ? 1 : S === 'wacht' ? .55 + .45 * sin(t * .9) : S === 'lopen' ? .45 : 0) * eigen.staart.kwispel - kwis) * glad(5); kf += dt * (S === 'juich' ? 21 : 12);
      for (let i = 1; i <= 5; i++) bij['staart' + i].rotation.set(basis[i - 1] - krul * .22, .09 * sin(f - i * .75) + kwis * .30 * sin(kf - i * .55) + zij * .45 + (S === 'wacht' ? eigen.staartZij[i - 1] : 0), 0);
      waai += ((ren ? .55 + snel * .3 : S === 'lopen' ? .18 : plat_ ? .3 : 0) - waai) * glad(5); eigen.stof({ bij, t, fase, waai, krul, zij, plat: plat_, S, sin, max, TAU, w: f });
      bek += ((S === 'juich' ? .34 : S === 'val' ? .36 : S === 'duw' ? .38 : turbo ? .30 : ren ? .20 : S === 'sip' ? 0 : eigen.bek || 0) - bek) * glad(12); bij.kaak.rotation.x = bek + (ren || S === 'juich' ? .03 * sin(t * 16) : 0); for (const n in nu) nu[n] += (wil[n] - nu[n]) * glad(9);
      knip += ((t % 4.3 > 4.16 ? 1 : S === 'sip' ? .45 : 0) - knip) * glad(36); u.uKnip.value = knip; u.uI.value.set(p[33] || 0, p[34] || 0, 0);
    },
    opruimen() { band.opruimen(); g.dispose(); gv.dispose(); bont.forEach((m) => m.dispose()); huid.skeleton.dispose(); }
  };
  api.pas({}, true); return api;
}

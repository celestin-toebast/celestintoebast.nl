// Jade, de groene drakin voor de spelletjes: slank, met hoge vleugels, een bladerkuif, goud en een zijden rok.
// De vormen komen uit draakin.py. Eén huid met botten, dus één tekenopdracht. Voeten op y = 0, ze kijkt naar +z.
const { KOP, DATA } = await import(new URL('./jade-lijf.js' + new URL(import.meta.url).search, import.meta.url));
const PAS_ = (await import(new URL('./pas.js' + new URL(import.meta.url).search, import.meta.url))).maakPas(.42, .38);
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, zacht = (k) => { k = klem(k); return k * k * (3 - 2 * k); };

// naam, prijs, huid, buik, bladpunt, vlieghuid binnen, vlieghuid rand, glans
export const LAK = {
  smaragd: ['Smaragd', 0, 0x0a8a4a, 0xd9efc4, 0xb6f06a, 0x057a5c, 0xc8f08a, 0x2fe0c0],
  jade: ['Jade', 150, 0x4fb58a, 0xf3f6e2, 0xe6ffd8, 0x2f9c86, 0xf2ffd6, 0xb0fff0],
  woud: ['Woud', 150, 0x2c6b1f, 0xe6dca0, 0xf0c848, 0x3d6b18, 0xf0b84a, 0xc8e050],
  zee: ['Zee', 250, 0x0a7f8c, 0xd6f2ea, 0x7ff0e0, 0x0a5f86, 0x8ff0f0, 0x60b0ff],
  nacht: ['Nacht', 450, 0x0d3a30, 0x8fb8a4, 0x46f0a8, 0x0b2f3a, 0x3fe6b0, 0x40ffc0]
};
// keuzes voor de kleedkamer: groep -> { naam, keuzes: { id: [naam, prijs, waarde] } }
export const ONDERDELEN = {
  huid: { naam: 'Kleur', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, [l[0], l[1], l[2]]])) },
  stof: { naam: 'Zijde', kleur: true, keuzes: { pruim: ['Pruim', 0, 0x5a1450], ivoor: ['Ivoor', 100, 0xe9dfc8], robijn: ['Robijn', 100, 0x8c0f26], nacht: ['Nachtblauw', 150, 0x141f58], zwart: ['Zwart', 150, 0x17151c] } },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { goud: ['Goud', 0, 0xffb020], paars: ['Paars', 100, 0xa858ff], groen: ['Groen', 100, 0x58e050], blauw: ['Blauw', 100, 0x3fa8ff], roze: ['Roze', 200, 0xff5a9c] } },
  steen: { naam: 'Stenen', kleur: true, keuzes: { amethist: ['Amethist', 0, 0x9a30f0], robijn: ['Robijn', 100, 0xf01838], saffier: ['Saffier', 100, 0x1858f0], maan: ['Maansteen', 150, 0xc8e8ff] } },
  hoorns: { naam: 'Hoorns', keuzes: { lang: ['Lang', 0, 1], kort: ['Kort', 0, .62], geen: ['Geen', 0, 0] } },
  vleugels: { naam: 'Vleugels', keuzes: { groot: ['Groot', 0, 1], klein: ['Klein', 0, .62], geen: ['Geen', 0, 0] } },
  rok: { naam: 'Rok', keuzes: { aan: ['Aan', 0, 1], uit: ['Uit', 0, 0] } }
};

const OUDER = { buik: 'heup', borst: 'buik', hals: 'borst', hoofd: 'hals', kaak: 'hoofd', kuif: 'hoofd', oor: 'hoofd', hoorn: 'hoofd', arm: 'borst', elle: 'arm', hand: 'elle', dij: 'heup', knie: 'dij', voet: 'knie', vleugel: 'borst', staart1: 'heup', staart2: 'staart1', staart3: 'staart2', staart4: 'staart3', staart5: 'staart4', doek1: 'heup', doek2: 'doek1', sleep1: 'heup', sleep2: 'sleep1' };
const DUBBEL = ['oor', 'hoorn', 'arm', 'elle', 'hand', 'dij', 'knie', 'voet', 'vleugel', 'sleep1', 'sleep2'];

function maakLijf(THREE) {
  const ruw = Uint8Array.from(atob(DATA), (c) => c.charCodeAt(0)), n = KOP.n, a = n * 6 + (n % 2) * 2;
  const P = new Uint16Array(ruw.buffer, 0, n * 3), N = new Int8Array(ruw.buffer, a, n * 4), X = new Uint8Array(ruw.buffer, a + n * 4, n * 8), T = new Uint16Array(ruw.buffer, a + n * 12, KOP.t * 3);
  const botten = [], bij = {}, plek = {}, wortel = new THREE.Group();
  const bot = (naam, ouder, p) => { const b = new THREE.Bone(), o = ouder ? plek[ouder] : [0, 0, 0]; b.name = naam; plek[naam] = p; b.position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]); (ouder ? bij[ouder] : wortel).add(b); bij[naam] = b; botten.push(b); };
  const namen = Object.keys(OUDER), later = ['heup', ...namen];
  for (const k of later) { const p = KOP.gew[k], o = OUDER[k]; if (DUBBEL.includes(k)) for (const [z, s] of [['L', 1], ['R', -1]]) bot(k + z, DUBBEL.includes(o) ? o + z : o, [p[0] * s, p[1], p[2]]); else bot(k, o, p); }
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

// materialen: huid, buik, stof, hoorn, blad, oog, steen, vlieghuid, goud, donker, lijfje. [ruwheid, metaal, laklaag, eigen licht]
const STOFFEN = [[.46, .0, .28, 0], [.50, 0, .20, 0], [.78, 0, .0, 0], [.34, 0, .45, 0], [.46, 0, .25, 0], [.10, 0, 1, 0], [.08, 0, 1, .55], [.55, 0, .10, 0], [.24, .92, .35, 0], [.38, 0, .3, 0], [.62, 0, .05, 0]];
const HULP = `
  varying float vM, vA, vT; varying vec3 vR, vR0; uniform vec3 uK[11], uP, uW, uG, uI; uniform vec4 uS[11]; uniform float uKnip, uTijd; float oogG = 0., wit = 0., bult = 0., bultK = 0.;
  float hexS(vec2 q){ vec2 a = vec2(fract(q.x) - .5, (fract(q.y) - .5) * 1.732), b = vec2(fract(q.x + .5) - .5, (fract(q.y + .5) - .5) * 1.732); a.y -= .1; b.y -= .1; return sqrt(min(dot(a, a), dot(b, b))); }
  float ruis(vec3 p){ return sin(p.x + 1.7 * sin(p.y * .8)) * sin(p.y * 1.1 + 1.9 * sin(p.z * .7)) * sin(p.z * .9 + 1.4 * sin(p.x * .9)); }
  float ver(float f){ return clamp(1.25 - length(fwidth(vR)) * 60. * f, 0., 1.); }
  float schub(float f){ vec3 w = pow(abs(normalize(vR0)), vec3(6.)); w /= w.x + w.y + w.z; vec2 s = vec2(50., 28.9) * f; return hexS(vR.zy * s) * w.x + hexS(vR.xz * s) * w.y + hexS(vR.xy * s) * w.z; }
`;
const KLEUR = `
  int mi = int(vM + .5); vec4 mr = uS[mi]; diffuseColor.rgb = uK[mi]; vec3 p = vec3(abs(vR.x), vR.yz); float kopje = smoothstep(1.80, 1.88, p.y) * step(-.2, p.z);
  if (mi == 0) {
    float vl = step(.30, abs(vR.x)) * step(vR.z, -.12) * step(1., p.y), fijn = mix(.92, 1.45, max(kopje, vl)), d = mix(.33, schub(fijn), ver(fijn)), rand = smoothstep(.28, .56, d); vec3 k = uK[0];
    float rug = clamp(-vR0.z * .55 + .25, 0., 1.) * (1. - kopje * .5), licht = smoothstep(-.1, .9, vR0.z) * .5 + smoothstep(.3, .95, vR0.y) * .25;
    k = mix(k, k * vec3(.30, .52, .62), rug * .85); k = mix(k, mix(k, uP, .45) * 1.05, licht * .42);
    float vlek = smoothstep(.12, .42, ruis(p * vec3(15., 21., 15.) + 2.)) * (1. - kopje) * smoothstep(.3, -.5, vR0.z + .3 * vR0.x * sign(vR.x) * -1.); k = mix(k, k * vec3(.30, .48, .55), vlek * .7);
    k *= mix(1.10, .60, rand * mix(1., .40, kopje));
    if (kopje > 0.) {
      vec3 e = p - vec3(.069, 1.950, .110); float u = e.x, v = e.y - .20 * u, r = length(vec2(u * .85, v * 1.15)); float schaduw = smoothstep(.088, .040, r) * smoothstep(-.010, .026, v) * smoothstep(.0, .04, p.z);
      k = mix(k, uG * vec3(.10, .22, .30), schaduw * .80 * kopje); k = mix(k, uP * vec3(.95, 1., .7), smoothstep(.020, .0, abs(v - .066 + u * u * 5.)) * smoothstep(.07, .02, abs(u)) * .30 * kopje);
      float snuit = smoothstep(.09, .22, p.z) * smoothstep(.052, .0, p.x); k = mix(k, mix(k, uP, .55), snuit * .45);
      vec2 w = p.xy - vec2(.084, 1.898); float bl = exp(-dot(w * vec2(34., 44.), w * vec2(34., 44.))) * smoothstep(-.02, .05, p.z); k = mix(k, vec3(.86, .30, .28), bl * .22);
      for (int i = 0; i < 3; i++) { vec2 q = p.xy - vec2(.070 + float(i) * .013, 1.900 + float(i) * .005 - float(i == 1) * .009); k = mix(k, vec3(1., .72, .22), smoothstep(.0044, .0030, length(q)) * step(.03, p.z) * .9); }
    }
    diffuseColor.rgb = k; bult = 1. - smoothstep(.18, .60, d); bultK = mix(.0020, .0007, max(kopje, vl)) * ver(fijn);
  }
  if (mi == 1) { float d = schub(1.5); diffuseColor.rgb = mix(uK[1], mix(uK[1], uK[0], .55), smoothstep(.75, .35, vA) + .16 * smoothstep(.0, -.9, vR0.y) + .1 * smoothstep(.3, .6, d)); if (p.y > 1.80 && p.z > -.03) diffuseColor.rgb = mix(mix(uK[1], uP, .25), mix(uK[0], uP, .14), .22 + .78 * smoothstep(.012, .040, p.x + (p.y - 1.86) * .5)); }
  if (mi == 2) {
    float zoom = vT * .06; bool voor = abs(vR.x) < .14 && vR.z > .05; vec2 q = voor ? vR.xy : vec2((atan(p.x, vR.z - .01) - 2.17) * length(vec2(p.x, vR.z)), vR.y);
    float goud = smoothstep(.0080, .0066, abs(zoom - .0105)) + smoothstep(.0020, .0010, abs(zoom - .0235)), hoogte = voor ? .47 : .36, rij = (q.y - hoogte) / .046, nr = floor(rij), maat = 1. - nr / 6.;
    if (nr >= 0. && nr < 5.) { vec2 b = vec2(abs(q.x) - .003, (fract(rij) - .15) * .046); b = vec2(dot(b, vec2(.80, .60)), dot(b, vec2(-.60, .80))); float l = .030 * (.45 + .55 * maat), y = clamp(b.x / l, 0., 1.); goud += smoothstep(.0012, -.0004, abs(b.y) - .0075 * (.4 + .6 * maat) * sin(3.14 * pow(y, .75))) * step(0., b.x) * step(b.x, l); goud += smoothstep(.0018, .0008, abs(q.x)); }
    goud = clamp(goud, 0., 1.);
    diffuseColor.rgb = mix(uK[2] * (.82 + .35 * smoothstep(1., .35, p.y)), uK[8], goud); if (goud > .5) mr = vec4(.34, .8, .1, 0.);
  }
  if (mi == 3) { float t = vT; diffuseColor.rgb = mix(uK[3] * vec3(.42, .36, .30), uK[3], smoothstep(.0, .45, t)); diffuseColor.rgb = mix(diffuseColor.rgb, uK[8] * 1.05, smoothstep(.62, .95, t) * .75); diffuseColor.rgb *= .92 + .08 * sin(t * 150.); }
  if (mi == 4) { float t = vT; vec3 k = mix(uK[0] * vec3(.42, .60, .62), uK[0] * 1.15, smoothstep(.0, .45, t)); k = mix(k, uP, smoothstep(.38, 1., t)); diffuseColor.rgb = k * (.90 + .10 * sin(t * 70.)); }
  if (mi == 5) {
    vec3 c = vec3(.066, 1.950, .062); float s = sign(vR.x); vec3 e = normalize(p - c), g = normalize(vec3(.20 + uI.x * s, -.02 + uI.y, 1.)); float a = acos(clamp(dot(e, g), -1., 1.)); vec3 q = e - g; float pu = length(vec2(q.x * 1.45, q.y * .84));
    float ir = smoothstep(.700, .660, a), hoek = atan(q.y, q.x); vec3 k = uK[5]; k *= mix(1.45, .42, smoothstep(.22, .66, a)); k *= .86 + .22 * sin(hoek * 34. + 3. * sin(hoek * 9.)); k = mix(k, k * 1.7 + .05, smoothstep(.1, -.55, q.y) * .75);
    diffuseColor.rgb = mix(vec3(.93, .93, .88), k, ir); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.010, .012, .012), smoothstep(.305, .27, pu)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02, .03, .03), ir * smoothstep(.59, .68, a) * .85);
    diffuseColor.rgb *= mix(.42, 1., smoothstep(.52, .12, e.y - .2 * e.x)); oogG = ir * smoothstep(.28, .34, pu);
    vec3 h = normalize(vec3(-.17 * s + .14, .24, 1.)), h2 = normalize(vec3(.17 * s + .24, -.27, 1.)); wit = smoothstep(.135, .110, acos(clamp(dot(e, h), -1., 1.))) + .55 * smoothstep(.066, .046, acos(clamp(dot(e, h2), -1., 1.)));
    float u = p.x - .069, v = p.y - 1.948 - .20 * u, zak = mix(.040, -.024, uKnip), op = v - zak;
    float dichtB = smoothstep(-.0012, .0012, op);
    if (dichtB > .01) { vec3 l = mix(uK[0], uG * vec3(.10, .22, .30), .62) * .8; l = mix(vec3(.012, .016, .016), l, smoothstep(.0035, .0055, op)); diffuseColor.rgb = mix(diffuseColor.rgb, l, dichtB); oogG *= 1. - dichtB; wit *= 1. - dichtB; if (dichtB > .5) mr = vec4(.45, 0., .1, 0.); }
  }
  if (mi == 6) { float f = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.5); diffuseColor.rgb = mix(uK[6] * 1.1, uK[6] * .35, f); }
  if (mi == 7) { float t = vT; vec3 k = mix(uK[7], uW, pow(smoothstep(.42, 1.08, t), 1.5) * .85); k = mix(k * .55, k, smoothstep(.0, .35, t)); float ad = abs(sin(t * 21. + 1.5 * ruis(vR * 9.))) ; k *= .90 + .12 * smoothstep(.0, .16, ad); diffuseColor.rgb = k; }
  if (mi == 8) diffuseColor.rgb = mix(uK[8] * vec3(.52, .36, .22), uK[8], smoothstep(.35, .85, vA));
  if (mi == 9) diffuseColor.rgb = vec3(.012, .017, .016);
  if (mi == 10) { diffuseColor.rgb = uK[2] * .62 * mix(.6, 1.1, vA); }
`;

export function maakMech(THREE) {
  const pak = new THREE.Group(), { g, botten, bij, wortel } = maakLijf(THREE), K = (h) => new THREE.Color(h);
  const u = { uK: { value: Array.from({ length: 11 }, () => K(0xffffff)) }, uS: { value: STOFFEN.map((q) => new THREE.Vector4(...q)) }, uP: { value: K(0) }, uW: { value: K(0) }, uG: { value: K(0) }, uI: { value: new THREE.Vector3() }, uKnip: { value: 0 }, uTijd: { value: 0 } };
  u.uK.value[3].set(0xf4e8cc); u.uK.value[8].set(0xf2b13c);
  const mat = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 1.25 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 extra; varying float vM, vA, vT; varying vec3 vR, vR0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = extra.x; vA = extra.y / 255.; vT = extra.z / 255.; vR = position; vR0 = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HULP)
      .replace('#include <color_fragment>', KLEUR)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (bultK > 0.) { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 gr = sign(dt) * (dFdx(bult) * r1 + dFdy(bult) * r2); normal = normalize(abs(dt) * normal - bultK * gr); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mr.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mr.y;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat = mr.z;')
      .replace('#include <aomap_fragment>', `
        reflectedLight.indirectDiffuse *= vA; reflectedLight.indirectSpecular *= mix(vA, 1., .25); reflectedLight.directDiffuse *= mix(1., vA, .5); clearcoatSpecularIndirect *= vA;
        float schuin = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), glans = pow(schuin, 2.6);
        if (mi == 0 || mi == 4) totalEmissiveRadiance += uG * glans * vA * .34 + uP * pow(schuin, 5.) * vA * .35;
        else if (mi == 7) totalEmissiveRadiance += diffuseColor.rgb * (.16 + .16 * vT);
        else if (mi == 2 || mi == 10) totalEmissiveRadiance += (uK[2] * .9 + .05) * pow(schuin, 2.) * vA * .45;
        else if (mi != 5) totalEmissiveRadiance += diffuseColor.rgb * glans * vA * .25;
        if (mi == 6) totalEmissiveRadiance += uK[6] * (.35 + .25 * sin(uTijd * 2.2));
        if (mi == 5) totalEmissiveRadiance += diffuseColor.rgb * oogG * .75 + wit * .95;`);
  };
  const huid = new THREE.SkinnedMesh(g, mat); huid.frustumCulled = false; huid.castShadow = huid.receiveShadow = true; pak.add(wortel, huid); wortel.updateMatrixWorld(true); huid.bind(new THREE.Skeleton(botten), new THREE.Matrix4());

  const stijl = { huid: 'smaragd', stof: 'pruim', ogen: 'goud', steen: 'amethist', hoorns: 'lang', vleugels: 'groot', rok: 'aan' }, nu = { hoorn: 1, vleugel: 1, rok: 1 }, wil = { ...nu }, KOPMAAT = 1.30;
  bij.hoofd.scale.setScalar(KOPMAAT); bij.hoofd.position.y -= .062; for (const k of ['L', 'R']) { bij['arm' + k].rotation.order = 'XZY'; bij['hand' + k].scale.setScalar(1.12); }

  /* ---------- beweging ---------- */
  // één been tijdens het rennen, vanaf het neerkomen: [moment, bovenbeen naar voren, knie gebogen, voet (tenen omlaag)]
  const PAS = [[0, .5, .34, -.12], [.12, .1, .62, 0], [.27, -.46, .28, .75], [.4, -.34, 1.3, 1.15], [.52, .25, 2.1, .95], [.65, .95, 1.95, .5], [.78, 1.2, 1.35, .1], [.9, .86, .55, -.2]];
  const been = (f, r) => { f = ((f % 1) + 1) % 1; let i = PAS.length - 1; while (PAS[i][0] > f) i--; const q = (j) => { const w = PAS[(j + 8) % 8]; return [w[0] + Math.floor(j / 8), w[1], w[2], w[3]]; }, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2), u = (f - b[0]) / (c[0] - b[0]); return [1, 2, 3].map((k) => { const m1 = (c[k] - a[k]) / (c[0] - a[0]) * (c[0] - b[0]), m2 = (d[k] - b[k]) / (d[0] - b[0]) * (c[0] - b[0]), u2 = u * u, u3 = u2 * u; return ((2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m2) * (k === 1 ? r : 1); }); };
  const sin = Math.sin, cos = Math.cos, max = Math.max; let t = 0, fase = 0, snel = 0, sinds = 0;
  // tot 9 m/s staat de voet echt stil op de grond (pas.js); op de sprintbaan, harder dan 13, blijft de grote loopslag van PAS
  let gang = 0, hard = 1; const rust = (a, b) => lerp(b, a, hard), stap_ = (f, r) => { const a = been(f, r); if (hard >= 1) return a; const b = PAS_.been(true, gang, f); return [rust(a[0], -b[0]), rust(a[1], b[1]), rust(a[2], b[2])]; };
  // Een houding: hoogte (op = los van de grond, y = vast), heup / borst / hals / hoofd [voorover, draai, zij], armen [zwaai, wijd, draai, elleboog], hv = handen [buig L, zij L, buig R, zij R],
  // benen [bovenbeen, wijd, knie, voet: hoek t.o.v. de grond]. Links is +x.
  const HOUD = {
    ren: () => { const a = stap_(fase, .94 + snel * .1), b = stap_(fase + .5, .94 + snel * .1), s = sin(fase * TAU + .55), k = (fase * 2) % 1, lucht = k > .54 ? sin((k - .54) / .46 * Math.PI) : 0, z = .9 + snel * .15;
      return { op: .06 * lucht, heup: [.12 + snel * .06, -.20 * s, .07 * cos(fase * TAU)], borst: [.13 + snel * .08, .34 * s, -.08 * cos(fase * TAU)], hals: [.22, -.06 * s, 0], hoofd: [-.40 - snel * .12, -.08 * s, 0], L: [.85 * s * z + .10, .20, -.35, -1.45 + .3 * s], R: [-.85 * s * z + .10, .20, -.35, -1.45 - .3 * s], hv: [.1, 0, .1, 0], bL: [-a[0], .0, a[1], a[2]], bR: [-b[0], .0, b[1], b[2]] }; },
    struikel: () => { const p = HOUD.ren(); p.heup[0] += .2; p.borst[0] += .25; p.L = [-1.1 + .5 * sin(t * 22), .9, 0, -.5]; p.R = [-.7 - .5 * sin(t * 22), 1, 0, -.5]; return p; },
    sprong: () => ({ y: 1.02, heup: [.10, .14, 0], borst: [.05, -.12, 0], hals: [.05, 0, 0], hoofd: [-.18, 0, 0], L: [.35, .95, -.4, -.45], R: [-1.55, .45, -.2, -.45], hv: [.4, 0, .3, 0], bL: [-1.30, .04, 1.85, .7], bR: [.55, .03, .55, 1.2] }),
    salto: () => ({ y: 1.05, heup: [.35, 0, 0], borst: [.70, 0, 0], hals: [.35, 0, 0], hoofd: [.2, 0, 0], L: [-1.1, .1, -.3, -1.2], R: [-1.1, .1, -.3, -1.2], bL: [-1.9, .03, 2.2, .5], bR: [-1.9, .03, 2.2, .5] }),
    duik: () => ({ y: .30 + .015 * sin(t * 9), heup: [1.46, 0, .06 * sin(t * 6)], borst: [-.10, 0, 0], hals: [-.35, 0, 0], hoofd: [-.62, .06 * sin(t * 5), 0], L: [.25, .45, 0, -.25], R: [.25, .45, 0, -.25], bL: [1.5 + .06 * sin(t * 15), .02, .12, 2.6], bR: [1.5 - .06 * sin(t * 15), .02, .12, 2.6] }),
    lopen: () => { const w = fase * TAU, s = sin(w), been2 = (f) => { const b = PAS_.been(false, gang, f / TAU - .25); return [b[0], -.035, b[1], b[2]]; }, a = been2(w), b = been2(w + Math.PI); return { op: 0, heup: [.0, -.16 * s, .085 * cos(w)], borst: [-.02, .24 * s, -.10 * cos(w)], hals: [.03, -.04 * s, .02 * cos(w)], hoofd: [-.02, -.05 * s, .02 * cos(w)], L: [.40 * s, .24, -.35, -.38 + .12 * s], R: [-.40 * s, .24, -.35, -.38 - .12 * s], hv: [-.05, .25, -.05, .25], bL: a, bR: b }; },
    vlieg: () => ({ y: .98 + .05 * sin(t * 7 - 1), heup: [1.30, 0, .05 * sin(t * 2)], borst: [-.12, 0, 0], hals: [-.42, 0, 0], hoofd: [-.72, .06 * sin(t * 1.7), 0], L: [.30, .30, 0, -.2], R: [.30, .30, 0, -.2], hv: [.25, 0, .25, 0], bL: [1.38 + .05 * sin(t * 4), .0, .16, 2.5], bR: [1.38 - .05 * sin(t * 4), .0, .10, 2.5] }),
    duw: () => { const k = zacht((sinds - .09) / .10), i = zacht(sinds / .09) * (1 - k); return { op: 0, heup: [.08 + .16 * k - .10 * i, 0, 0], borst: [.06 + .20 * k - .22 * i, 0, 0], hals: [0, 0, 0], hoofd: [-.24 * k, 0, 0], L: [lerp(.45, -1.55, k), .06, -.12, lerp(-1.95, -.12, k)], R: [lerp(.45, -1.55, k), .06, -.12, lerp(-1.95, -.12, k)], hv: [-.9 * k, 0, -.9 * k, 0], bL: [-.60, .04, .74, 0], bR: [.42, .05, .26, .1] }; },
    // hand in de zij, gewicht op één been, kin iets omlaag
    wacht: () => { const a = sin(t * 1.5), k = sin(t * .45); return { op: 0, heup: [-.02, -.12, .085], borst: [-.045 + .014 * a, .10, -.12], hals: [.05 + .01 * a, .05 + .12 * k, -.03], hoofd: [.05 - .012 * a, .05 + .16 * k, .07 + .03 * k], L: [.10, .16 + .012 * a, -.35, -.34], R: [.10, .80 + .012 * a, -1.75, -1.62], hv: [-.10, .32, .35, -.3], bL: [-.20, .115, .34, .05], bR: [.03, -.035, .02, 0], kijk: [k * .16, 0] }; },
    val: () => ({ y: .98, heup: [.2, 0, 0], borst: [.20, .2 * sin(t * 9), 0], hals: [0, 0, 0], hoofd: [-.2, 0, .2 * sin(t * 11)], L: [-1.6 + .6 * sin(t * 15), 1, 0, -.5], R: [-1.2 - .6 * sin(t * 13), 1, 0, -.5], bL: [-.9 + .45 * sin(t * 14), .1, .9, .6], bR: [.2 - .45 * sin(t * 14), .1, .9, .8] }),
    sip: () => ({ op: 0, heup: [.06, 0, .03], borst: [.24 + .02 * sin(t * 2), .06, 0], hals: [.40, 0, 0], hoofd: [.34 + .02 * sin(t * 2), -.05 + .06 * sin(t * .9), .10], L: [-.22, .02, -.9, -1.15], R: [-.28, .02, -.9, -1.20], hv: [.3, 0, .3, 0], bL: [-.10, .02, .16, 0], bR: [.03, -.01, .10, 0], kijk: [0, -.12] }),
    juich: () => { const f = (t * 1.35) % 1, j = max(0, sin(f * TAU)), b = max(0, -sin(f * TAU)); return { op: .26 * j, heup: [.06 * b, .25 * sin(t * 2.6), .05], borst: [.08 * b - .14 * j, .15 * sin(t * 4.2), 0], hals: [-.05 * j, 0, 0], hoofd: [-.14 * j, 0, .08 * sin(t * 4.2)], L: [lerp(-1.3, -2.55, j), .40, .0, lerp(-1.5, -.35, j)], R: [lerp(-1.3, -2.55, j), .40, .0, lerp(-1.5, -.35, j)], hv: [-.3, 0, -.3, 0], bL: [-.3 * b - .1 * j, .03, .6 * b + .2 * j, .9 * j], bR: [-.3 * b - .15 * j, .02, .6 * b + 1.5 * j, 1.2 * j], blij: 1 }; }
  };
  const plat = (h) => [h.op || 0, ...h.heup, ...h.borst, ...(h.hals || [0, 0, 0]), ...h.hoofd, ...h.L, ...h.R, ...(h.hv || [0, 0, 0, 0]), ...h.bL, ...h.bR, ...(h.kijk || [0, 0])];
  const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), GROND = [['voetL', 0, -.148, .03], ['voetL', 0, -.146, .20], ['voetR', 0, -.148, .03], ['voetR', 0, -.146, .20], ['knieL', 0, -.03, .05], ['knieR', 0, -.03, .05], ['heup', 0, -.08, -.1]];
  let p = null, van = null, meng = 1, was = '', hoog = .97, hoogVan = .97, vouw = .1, knip = 0, krul = 0, krV = 0, zij = 0, zijV = 0, vorigH = .97, vH = 0, waai = 0;
  function zetBot(q) {
    bij.heup.rotation.set(q[1], q[2], q[3]); bij.buik.rotation.set(q[4] * .5, q[5] * .4, q[6] * .55); bij.borst.rotation.set(q[4] * .5, q[5] * .6, q[6] * .45); bij.hals.rotation.set(q[7], q[8], q[9]); bij.hoofd.rotation.set(q[10], q[11], q[12]);
    for (const [k, i, h, s] of [['L', 13, 21, 1], ['R', 17, 23, -1]]) { bij['arm' + k].rotation.set(q[i], q[i + 2] * s, q[i + 1] * s); bij['elle' + k].rotation.set(q[i + 3], 0, 0); bij['hand' + k].rotation.set(q[h], 0, q[h + 1] * s); }
    for (const [k, i, s] of [['L', 25, 1], ['R', 29, -1]]) { bij['dij' + k].rotation.set(q[i] - q[1], 0, q[i + 1] * s - q[3]); bij['knie' + k].rotation.set(q[i + 2], 0, 0); bij['voet' + k].rotation.set(klem(q[i + 3] - q[i] - q[i + 2], -.9, 1.25), 0, -q[i + 1] * s); }
  }
  const plaatselijk = (b) => { m4.identity(); for (let o = bij[b]; o && o !== wortel; o = o.parent) m4.premultiply(o.matrix); return m4; };   // los van waar het spel haar neerzet
  function grond() { let l = 9; for (const [b, ...o] of GROND) { v.set(...o).applyMatrix4(plaatselijk(b)); l = Math.min(l, v.y); } return -l; }

  const api = {
    pak, krul: { y: .222, z: .045, s: .19, rx: .08 }, hoed: { y: .205, z: .015, s: .84 }, romp: bij.borst, botten: bij, raketten: [], houdingen: Object.keys(HOUD), onderdelen: ONDERDELEN,
    draag(groep, id) { return api.pas({ [groep]: id }); },
    // uiterlijk: geef alleen wat er verandert, bijvoorbeeld { huid: 'zee', stof: 'ivoor' }; geeft alles terug om te bewaren
    pas(o = {}, direct = false) {
      for (const k in o) if (ONDERDELEN[k] && ONDERDELEN[k].keuzes[o[k]]) stijl[k] = o[k];
      const w = (k) => ONDERDELEN[k].keuzes[stijl[k]][2], c = u.uK.value; api.kleur(stijl.huid); c[2].set(w('stof')); c[5].set(w('ogen')); c[6].set(w('steen')); wil.hoorn = w('hoorns'); wil.vleugel = w('vleugels'); wil.rok = w('rok'); if (direct) Object.assign(nu, wil); return { ...stijl };
    },
    kleur(n) { stijl.huid = LAK[n] ? n : 'smaragd'; const l = LAK[stijl.huid], c = u.uK.value; c[0].set(l[2]); c[1].set(l[3]); u.uP.value.set(l[4]); c[7].set(l[5]); u.uW.value.set(l[6]); u.uG.value.set(l[7]); },
    upgrades() {},
    stap(dt, modus = 'wacht', tempo = 0, turbo = false) {
      t += dt; sinds += dt; const S = HOUD[modus] ? modus : 'wacht', glad = (k) => 1 - Math.exp(-dt * k); snel += (klem((tempo - 14) / 15) - snel) * glad(5);
      if (S === 'lopen' || S === 'ren' || S === 'struikel') { gang += (tempo - gang) * (was === S ? 1 - Math.exp(-dt * 14) : 1); hard = zacht((gang - 9) / 4); } fase += dt * (S === 'lopen' ? PAS_.tempo(false, tempo) : S === 'ren' || S === 'struikel' ? rust(klem(1.55 + tempo * .062, 2, 3.4), PAS_.tempo(true, tempo)) : 0);
      if (S !== was) { sinds = 0; van = p; hoogVan = hoog; meng = p ? 0 : 1; was = S; } meng = Math.min(1, meng + dt / (S === 'duik' || S === 'sprong' ? .12 : S === 'ren' ? .15 : .26));
      const h = HOUD[S](), k = zacht(meng), q = plat(h); p = van && k < 1 ? q.map((a, i) => lerp(van[i], a, k)) : q; zetBot(p);
      bij.heup.position.y = 0; for (const b of botten) b.updateMatrix();
      const doel = h.y !== undefined ? h.y : grond() + p[0]; hoog = lerp(hoogVan, doel, van ? k : 1); bij.heup.position.y = hoog; if (meng >= 1) hoogVan = hoog;
      // kuif, oren, staart en stof veren na
      const nv = dt ? (hoog - vorigH) / dt : 0, ac = dt ? klem((nv - vH) / dt, -60, 60) : 0; vH = nv; vorigH = hoog; const st = dt / 3, w1 = -ac * .0035 - (S === 'ren' ? .16 + snel * .12 : 0), w2 = -p[5] * .35 + .05 * sin(t * 1.6);
      for (let i = 0; i < 3; i++) { krV += (-170 * (krul - w1) - 12 * krV) * st; krul += krV * st; zijV += (-130 * (zij - w2) - 10 * zijV) * st; zij += zijV * st; } krul = klem(krul, -1, .5);
      const plat_ = S === 'duik' || S === 'vlieg', ren = S === 'ren' || S === 'struikel', lucht = S === 'sprong' || S === 'salto';
      bij.kuif.rotation.set(krul * .35 + .03 * sin(t * 1.9), zij * .5, 0); for (const [z, s] of [['L', 1], ['R', -1]]) bij['oor' + z].rotation.set(0, s * (S === 'sip' ? .35 : ren ? .30 : .04 * sin(t * 2.3 + s)), s * (S === 'sip' ? -.75 : S === 'juich' ? .18 : -.05 + krul * .4 + (S === 'wacht' ? .16 * max(0, sin(t * .9 + s * 1.3)) ** 12 : 0)));
      vouw += ((ren ? .50 : S === 'duik' ? -.35 : S === 'vlieg' ? .05 + .50 * sin(t * 7) : lucht ? -.15 : S === 'sip' ? .80 : S === 'juich' ? -.12 : S === 'lopen' ? .34 : .02) - vouw) * glad(9);
      const klap = lucht ? .42 * sin(t * 12) : S === 'juich' ? .22 * sin(t * 9) : ren ? .09 * sin(fase * TAU * 2) : .05 * sin(t * 1.5), klein = nu.vleugel * (S === 'duik' ? .8 : 1);
      for (const [z, s] of [['L', 1], ['R', -1]]) { bij['vleugel' + z].rotation.set(krul * .35 - (S === 'duik' ? .7 : 0), s * vouw * 1.05, s * (klap - vouw * .14 + krul * .25)); bij['vleugel' + z].scale.setScalar(max(klein, 1e-4)); bij['hoorn' + z].scale.setScalar(max(nu.hoorn, 1e-4)); }
      const w = ren || S === 'lopen' ? fase * TAU : t * 1.7, a = ren ? .15 : .15, basis = ren ? [.30, .10, .04, 0, -.05] : plat_ ? [-.62, -.22, -.04, .08, .05] : S === 'sip' ? [-.02, .06, .10, .14, .1] : S === 'wacht' ? [.02, -.02, -.10, -.18, -.22] : [.05, 0, -.05, -.1, -.1];
      for (let i = 1; i <= 5; i++) bij['staart' + i].rotation.set(basis[i - 1] - krul * .22, a * sin(w - i * .75) + zij * .45 + (S === 'wacht' ? [.62, .34, .22, .14, .10][i - 1] : 0), 0);
      // de rok volgt het voorste en het achterste been
      waai += ((ren ? .30 + snel * .2 : S === 'lopen' ? .08 : 0) - waai) * glad(6); const bl = bij.dijL.rotation.x, br = bij.dijR.rotation.x, voor = Math.min(bl, br, 0), rok = max(nu.rok, 1e-4), nk = max(bij.knieL.rotation.x + bl < bij.knieR.rotation.x + br ? bij.knieL.rotation.x : bij.knieR.rotation.x, 0);
      if (plat_ || S === 'salto') bij.doek1.rotation.set(-.05 + .05 * sin(t * 11), 0, 0), bij.doek2.rotation.set(.12 * sin(t * 11 - 1), 0, 0);
      else { bij.doek1.rotation.set(voor * .92 - .03 + krul * .1, 0, .04 * sin(w) + (bl < br ? .1 : -.1) * -voor); bij.doek2.rotation.set(-voor * .62 + .05 * sin(t * 2.1) + waai * .3 * sin(t * 12), 0, 0); }
      for (const [z, s, b] of [['L', 1, bl], ['R', -1, br]]) { const ach = plat_ ? 0 : max(b, 0); bij['sleep1' + z].rotation.set(plat_ ? .06 * sin(t * 9 + s) : ach * .75 + waai * .75 - krul * .2, 0, s * (.03 + .03 * sin(t * 1.7 + s) + waai * .15)); bij['sleep2' + z].rotation.set(plat_ ? .12 * sin(t * 9 - 1 + s) : ach * .25 + waai * (.55 + .28 * sin(t * 13 + s)) - krul * .3, 0, s * .04 * sin(t * 1.7 - 1)); bij['sleep1' + z].scale.setScalar(rok); }
      bij.doek1.scale.setScalar(rok); bij.kaak.rotation.x = S === 'juich' ? .26 : S === 'val' ? .32 : S === 'duw' ? .30 : turbo ? .26 : ren ? .05 : 0; for (const n in nu) nu[n] += (wil[n] - nu[n]) * glad(9);
      knip += ((t % 4.3 > 4.16 ? 1 : S === 'sip' ? .42 : S === 'juich' ? 0 : .06) - knip) * glad(36); u.uKnip.value = knip; u.uTijd.value = t; u.uI.value.set(p[33] || 0, p[34] || 0, 0);
    },
    opruimen() { g.dispose(); mat.dispose(); huid.skeleton.dispose(); }
  };
  api.pas({}, true); return api;
}

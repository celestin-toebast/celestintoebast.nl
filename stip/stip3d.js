// Stip 2.0: het bolletje met vacht, een gereedschapsriem en spullen voor elke klus.
// Zelfde bediening als versie 1: const s = maakStip(); scene.add(s.groep); s.zet('regen'); s.stap(dt) per beeld.
import * as THREE from './three-0.170.min.js';

const TAU = Math.PI * 2, V3 = THREE.Vector3;
const K = { rood: 0xee2a30, dieprood: 0x9c0f1a, wit: 0xffffff, creme: 0xfff1dc, donker: 0x2a0b10, geel: 0xffc02e, blauw: 0x2f6fd6, nacht: 0x3650a8, leer: 0xa8642f, leerdonker: 0x6e3c1a, staal: 0xb9c3cc, hout: 0xc98d4e, groen: 0x1f8f55, roze: 0xff8f8a };
const sin = (t, n = 1) => Math.sin(TAU * t * n), cos = (t, n = 1) => Math.cos(TAU * t * n);   // t loopt van 0 tot 1
const lerp = (a, b, k) => a + (b - a) * k, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const zacht = k => { k = klem(k); return k * k * (3 - 2 * k); };
const puls = (t, mid, br) => zacht(1 - Math.abs(t - mid) / br);
const raam = (t, a, b, r = .04) => zacht((t - a) / r) * zacht((b - t) / r);                      // 1 tussen a en b, zachte randen
const knip = (t, ...m) => Math.max(...m.map(x => puls(t, x, .022)));

/* ---------- vorm van het lijf: een zachte peer, geen snoepje ---------- */
const peer = v => { const s = 1.01 - .075 * v.y - .03 * v.y * v.y; v.x *= s; v.z *= s; v.y *= .985; return v; };
const opLijf = (x, y, r = 1) => peer(new V3(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)))).multiplyScalar(r);

/* ---------- vacht: dunne schillen met haartjes ---------- */
// waar op zijn gezicht geen haar groeit: oogAf < 1 is oog, mondAf <= 0 is mond (de vorm van nu, zie mondVorm)
const VRIJ = `uniform vec4 uMond, uMond2; uniform float uRiem;
      float oogAf(vec3 p){ return length(vec2((abs(p.x)-.262)/.262,(p.y-.18)/.325)); }
      float mondAf(vec3 p){ float x=p.x-uMond2.x, w=uMond.x+.012, u=clamp(x/w,-1.,1.), r=sqrt(max(0.,1.-u*u)), l=uMond2.y+uMond.y*(u*u-.4)+uMond2.z*x, bo=l+uMond.z*.6+uMond.w*r, on=l-uMond.z*.6-uMond2.w*r; return length(vec2(max(abs(x)-w,0.),max(max(p.y-bo,on-p.y),0.))); }`;
export function vacht(geo, { lagen, lengte, dicht, gezicht = false, kleur = K.rood, wortel = K.dieprood }) {
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.instanceCount = lagen;
  for (const n of ['position', 'normal']) g.setAttribute(n, geo.attributes[n]);
  g.setAttribute('laag', new THREE.InstancedBufferAttribute(Float32Array.from({ length: lagen }, (_, i) => (i + 1) / lagen), 1));
  const u = { uMond: { value: new THREE.Vector4(.17, .085, .04, 0) }, uMond2: { value: new THREE.Vector4(0, -.2, 0, 0) }, uRiem: { value: 1 }, uLengte: { value: lengte }, uDicht: { value: dicht }, uWind: { value: new V3() }, uWortel: { value: new THREE.Color(wortel) } };
  const m = new THREE.MeshPhysicalMaterial({ color: kleur, roughness: .8, specularIntensity: .3 }); m.alphaToCoverage = true;
  m.customProgramCacheKey = () => 'vacht' + gezicht;   // anders krijgt het gezicht soms de vacht van een hand, met haar over de ogen
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float laag; uniform float uLengte; uniform vec3 uWind; varying float vLaag; varying vec3 vVoet; varying vec3 vNo; varying float vKort;
      ${gezicht ? VRIJ : ''}
      float kort(vec3 p){ ${gezicht ? `
        if(p.z<0.) return uRiem>.5&&p.y<-.62&&p.y>-.8?.1:1.;
        float a=smoothstep(.96,1.7,oogAf(p)), m=mondAf(p), b=min(smoothstep(.0,.17,m),mix(.3,1.,smoothstep(.7,1.35,length(vec2(p.x/.36,(p.y+.29)/.24))))), c=1.-uRiem*smoothstep(.0,.03,.1-abs(p.y+.71));
        return max(.04,min(a,b)*max(c,.1));` : 'return 1.;'} }`)
      .replace('#include <begin_vertex>', `vLaag=laag; vVoet=position; vNo=normal; vKort=kort(position);
        vec3 zak=vec3(0.,-.55,0.)+uWind; zak-=normal*dot(zak,normal)*.6;
        ${gezicht ? 'if(position.z>0.){ float na=1.-smoothstep(1.,1.7,oogAf(position)); vec2 uitw=normalize(vec2((abs(position.x)-.262)*sign(position.x),(position.y-.18)*.8)+1e-4); zak=mix(zak,vec3(uitw,0.)*1.1,na); }' : ''}
        vec3 transformed=position+(normal*laag+zak*laag*laag*.55)*uLengte*vKort;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uDicht; uniform vec3 uWortel; ${gezicht ? VRIJ : ''} varying float vLaag; varying vec3 vVoet; varying vec3 vNo; varying float vKort;
      vec3 ruis(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${gezicht ? 'if(vVoet.z>0.&&(oogAf(vVoet)<.985||mondAf(vVoet)<.004)) discard;' : ''}
        vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vVoet*uDicht; q+=.55*sin(q.yzx*.83+1.3)+.3*sin(q.zxy*1.9); vec3 c=floor(q), h=ruis(c+17.); vec3 d=fract(q)-(.3+.4*h); vec3 nn=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vNo; d-=nn*dot(d,nn);
        float hoog=.45+.55*h.x, dik=.62*(1.-vLaag/hoog*.75);
        float a=smoothstep(dik,dik-.16,length(d))*step(vLaag,hoog); if(a<.05) discard; diffuseColor.a=a;
        diffuseColor.rgb=mix(uWortel,diffuseColor.rgb*(.86+.3*h.y),mix(1.,smoothstep(-.15,.75,vLaag),smoothstep(.05,.6,vKort)));`)
      .replace('#include <opaque_fragment>', `
        float rnd=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.6); outgoingLight+=vec3(1.,.36,.3)*rnd*.32*vLaag;
        #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.vacht = true; mesh.wind = u.uWind.value; mesh.mond = [u.uMond.value, u.uMond2.value]; mesh.zonderRiem = () => { u.uRiem.value = 0; }; return mesh;
}

/* ---------- ogen: iris, glans en oogleden worden in één keer getekend ---------- */
function oogMateriaal(kant) {
  const u = { kijk: { value: new THREE.Vector2() }, pupil: { value: 1 }, lb: { value: 0 }, lo: { value: 0 }, ls: { value: 0 }, kant: { value: kant } };
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .18, clearcoat: 1, clearcoatRoughness: .06 }); m.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO; uniform vec2 kijk; uniform float pupil,lb,lo,ls,kant; float lid=0.; float glim=0.;`)
      .replace('#include <color_fragment>', `
        vec2 q=vO.xy, g=kijk*.62; float zz=1.-q.x*q.x;
        vec2 p=(q-g)*vec2(1.,1.12); float d=length(p), hk=atan(p.y,p.x), e=fwidth(d)*1.2+.004;
        vec3 k=vec3(.97,.965,.95);
        vec3 iris=mix(vec3(.16,.045,.02),vec3(.62,.27,.07),smoothstep(.25,-.5,p.y))*(.86+.14*sin(hk*26.)*sin(hk*11.+1.));
        iris=mix(iris,vec3(.05,.012,.008),smoothstep(.44,.54,d));
        k=mix(k,iris,1.-smoothstep(.55-e,.55+e,d)); k=mix(k,vec3(.012,.006,.008),1.-smoothstep(.36*pupil-e,.36*pupil+e,d));
        vec2 l1=q-g*.8-vec2(-.17,.24), l2=q-g*.8-vec2(.2,-.2);
        glim=(1.-smoothstep(.135-e,.135+e,length(l1*vec2(1.,.85))))+.8*(1.-smoothstep(.06-e,.06+e,length(l2)));
        float yb=mix(1.3,-.34,lb)+mix(-.25,.3,lb)*q.x*q.x+ls*kant*q.x, yo=mix(-1.35,-.08,lo)+.42*lo*zz;
        yo=mix(yo,yb,smoothstep(.72,1.,lb)); yb=mix(yb,yo,smoothstep(.78,.96,lo));
        k*=mix(.55,1.,smoothstep(0.,.3,yb-q.y));
        float f=fwidth(q.y)*1.2+.004; lid=max(smoothstep(yb-f,yb+f,q.y),1.-smoothstep(yo-f,yo+f,q.y));
        if(vO.z<.05) lid=1.;
        glim*=1.-lid;
        vec2 hq=vec2(q.x*30.+sin(q.y*9.)*1.2,q.y*9.); float hr=fract(sin(dot(floor(hq),vec2(12.99,78.23)))*43758.5); vec3 vel=vec3(.6,.016,.024)*(.72+.22*smoothstep(-.6,.9,q.y)+.3*hr*(1.-abs(fract(hq.x)-.5)));
        k=mix(k,vel,lid);
        float dicht=smoothstep(.14,.02,yb-yo), rand=max(1.-smoothstep(.045,.045+f*2.,abs(q.y-yb)),0.)*step(abs(q.x),.93)*max(dicht,.55*smoothstep(1.1,.8,yb));
        k=mix(k,vec3(.05,.008,.012),rand);
        diffuseColor.rgb=k;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.9,lid);')
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-lid;')
      .replace('#include <opaque_fragment>', 'outgoingLight+=vec3(1.)*glim*1.1;\n#include <opaque_fragment>');
  };
  return m;
}

/* ---------- mond: één vlak dat tussen vormen overvloeit ---------- */
// w breedte, s lach (+) of frons (-), d lijndikte, b open naar boven, o open naar onder
const MONDEN = {
  rust: { w: .17, s: .085, d: .04, b: 0, o: 0, y: -.2 }, lach: { w: .24, s: .06, d: .04, b: 0, o: .2, y: -.2 }, juich: { w: .28, s: .05, d: .04, b: 0, o: .3, y: -.19 },
  oh: { w: .09, s: 0, d: .03, b: .11, o: .12, y: -.3 }, sip: { w: .16, s: -.1, d: .04, b: 0, o: 0, y: -.26 }, denk: { w: .1, s: .02, d: .04, b: 0, o: 0, y: -.24, x: .07 },
  slaap: { w: .055, s: 0, d: .03, b: .04, o: .045, y: -.27 }, scheef: { w: .17, s: .07, d: .042, b: 0, o: 0, y: -.23, x: .06, k: .22 }, hijg: { w: .15, s: .04, d: .04, b: .02, o: .17, y: -.22 }
};
const MN = Object.keys(MONDEN);
function mondVorm(m, soort) {
  const NU = 36, NV = 8, uit = [], f = { mond: 1, tong: .62, tand: .8 }[soort], r = { mond: 1.034, tong: 1.042, tand: 1.046 }[soort];
  for (let i = 0; i <= NU; i++) {
    const u = Math.sin((i / NU - .5) * Math.PI), rond = Math.sqrt(Math.max(0, 1 - u * u)), kap = Math.sqrt(Math.max(0, 1 - u ** 8));
    const uu = u * f, x = m.w * uu, lijn = m.y + m.s * (uu * uu - .4) + (m.k || 0) * x, open = Math.sqrt(1 - uu * uu);
    let boven = lijn + m.d / 2 * kap + m.b * rond, onder = lijn - m.d / 2 * kap - m.o * open;
    if (soort === 'tong') { onder = lijn - m.d / 2 - m.o * open + .012; boven = onder + (m.o > .1 && m.w > .12 ? m.o * .46 * rond : 0); }
    if (soort === 'tand') { boven = lijn + .008; onder = boven - (m.o > .1 && m.w > .2 ? .062 * Math.pow(rond, .45) : 0); }
    for (let j = 0; j <= NV; j++) uit.push(...opLijf((m.x || 0) + x, lerp(boven, onder, j / NV), r).toArray());
  }
  return uit;
}
function mondMesh(kleur, soort) {
  const NU = 36, NV = 8, idx = [], g = new THREE.BufferGeometry();
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const eerste = mondVorm(MONDEN.rust, soort);
  g.setAttribute('position', new THREE.Float32BufferAttribute(eerste, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(eerste.slice(), 3)); g.setIndex(idx);
  g.morphAttributes.position = MN.map(n => new THREE.Float32BufferAttribute(mondVorm(MONDEN[n], soort), 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: kleur, roughness: soort === 'mond' ? .8 : .4, side: THREE.DoubleSide })); m.frustumCulled = false; return m;
}

/* ---------- buis met eigen dikte: haarlok, wenkbrauw, muts ---------- */
function buis(punten, dikte, { N = 60, M = 24, vorm = () => 1, kleur } = {}) {
  const pad = new THREE.CatmullRomCurve3(punten.map(p => new V3(...p)), false, 'centripetal'), fr = pad.computeFrenetFrames(N, false), pos = [], kl = [], idx = [], c0 = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = pad.getPointAt(t), r = dikte(t);
    for (let j = 0; j < M; j++) {
      const h = j / M * TAU, v = fr.normals[i].clone().multiplyScalar(Math.cos(h)).addScaledVector(fr.binormals[i], Math.sin(h));
      pos.push(...c.clone().addScaledVector(v, r * vorm(h, t)).toArray()); if (kleur) kl.push(...c0.set(kleur(t, h)).toArray());
      if (i < N) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, b, a + M, b, b + M, a + M); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (kleur) g.setAttribute('color', new THREE.Float32BufferAttribute(kl, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- houdingen ---------- */
// L en R zijn de handen, links en rechts voor de kijker. x y z plek, p voorover, q draai, r rol, g vuist (0 open, 1 dicht)
const hand = (k, h) => Object.fromEntries(Object.entries(h).map(([n, v]) => [(k < 0 ? 'L' : 'R') + n, k < 0 && 'xqr'.includes(n) ? -v : v]));
const L = h => hand(-1, h), R = h => hand(1, h), beide = h => ({ ...L(h), ...R(h) });
const HANG = { x: 1.13, y: .66, z: .3, p: 2.75, q: -.5, r: .15, g: .45 };
const BASIS = {
  y: 0, x: 0, rx: 0, ry: 0, rz: 0, rek: 0, om: 0,        // lijf; om = hele figuur draaien
  kx: 0, ky: 0, volgt: 1, pup: 1,                         // blik
  lidB: 0, lidO: 0, lidS: 0, oL: 0, oR: 0,                // oogleden; oL/oR = knipoog
  wy: 0, wr: 0, wa: 0,                                    // wenkbrauwen
  ...beide(HANG),
  yl: 0, yr: 0, zl: 0, zr: 0, pl: 0, pr: 0,               // voeten: hoogte, naar voren, kantel
  krul: 0, lok: 1, mond: { rust: 1 }
};
const spring = (t, a, b) => { const v = (t - a) / (b - a); return v > 0 && v < 1 ? 4 * v * (1 - v) : 0; };

export const EMOTIES = {
  rustig: { naam: 'Rustig', soort: 'gevoel', duur: 14, houding: t => {
    // ademt, kijkt rond, wipt op zijn tenen, trekt zijn riem recht
    const links = raam(t, .2, .3), rechts = raam(t, .32, .42), riem = raam(t, .55, .7), hup = spring(t, .8, .83) + spring(t, .835, .86) * .6;
    return { y: .018 * sin(t, 5) + .09 * hup, rek: .016 * sin(t, 5) - .06 * (puls(t, .795, .012) + puls(t, .865, .012)), rz: .025 * sin(t, 2) + .05 * (rechts - links),
      ry: .3 * (rechts - links), kx: .4 * (rechts - links), ky: -.45 * riem, rx: .1 * riem, volgt: 1 - .8 * Math.max(links, rechts, riem),
      lidB: knip(t, .1, .19, .31, .44, .53, .72, .9, .915) + .12 * riem, wy: .04 * hup,
      ...beide({ ...HANG, y: .66 + .025 * sin(t - .02, 5) + .1 * hup + .02 * riem * sin(t, 40), x: lerp(1.13, .62, riem), z: lerp(.3, .98, riem), p: lerp(2.75, 1.7, riem), q: lerp(-.5, -.35, riem), g: lerp(.45, .8, riem) }), yl: .05 * hup, yr: .05 * hup,
      mond: { rust: 1 - .4 * riem, denk: .4 * riem } }; } },
  hallo: { naam: 'Hallo', soort: 'gevoel', duur: 2.8, houding: t => { const w = raam(t, .04, .8, .08); return {
    y: .05 * Math.abs(sin(t, 2)) * w, rek: -.03 * cos(t, 4) * w, rz: -.1 * w + .02 * sin(t, 4), ry: .1, wy: .07, oL: puls(t, .52, .1) * 1.15, lidB: 0, volgt: .7, pup: 1.12,
    ...R({ x: 1.2 + .09 * sin(t, 4) * w, y: 1.62, z: .5, p: -.1, q: -.15, r: (-.1 - .42 * sin(t, 4)) * w, g: .04 }), ...L({ ...HANG, y: .7 }), mond: { lach: 1 } }; } },
  blij: { naam: 'Danst', soort: 'gevoel', duur: 1.9, attr: ['noten'], houding: t => { const s = sin(t); return {
    x: .16 * s, y: .1 * Math.abs(s), rek: -.05 * cos(t, 2), rz: -.13 * s, ry: .22 * s, lidO: 1, wy: .09, volgt: 0,
    ...L({ x: 1.12, y: 1.05 + .32 * s, z: .5, p: .1, q: 0, r: .3 * s, g: .85 }), ...R({ x: 1.12, y: 1.05 - .32 * s, z: .5, p: .1, q: 0, r: -.3 * s, g: .85 }),
    yl: .16 * Math.max(0, s), yr: .16 * Math.max(0, -s), pl: .4 * Math.max(0, s), pr: .4 * Math.max(0, -s), krul: .15 * s, mond: { lach: 1 } }; } },
  luistert: { naam: 'Luistert', soort: 'gevoel', duur: 4, houding: t => ({
    rz: -.17 + .015 * sin(t, 2), ry: -.24, rx: .07, y: .012 * sin(t, 2) + .02 * raam(t, .5, .62), kx: .3, ky: .1, volgt: .4, wy: .09, wa: .04, lidB: knip(t, .3, .75), pup: 1.15,
    ...R({ x: 1.12, y: 1.4 + .015 * sin(t, 2), z: .42, p: -.1, q: -1.1, r: .25, g: .12 }), ...L(HANG), mond: { rust: 1 } }) },
  vertelt: { naam: 'Vertelt', soort: 'gevoel', duur: 4, houding: t => { const p = Math.max(0, .5 + .35 * sin(t, 11) + .3 * sin(t, 7)) * (1 - raam(t, .44, .52)), m = Math.min(1, p); return {
    rz: .04 * sin(t), ry: .08 * sin(t, 2), y: .012 * sin(t, 4), wy: .05 + .03 * sin(t, 3), lidB: knip(t, .2, .48, .8), volgt: .8, krul: .06 * sin(t, 2),
    ...R({ x: 1.08 + .05 * sin(t, 3), y: .98 + .1 * sin(t, 2), z: .72, p: .1, q: -.3, r: -.25 + .15 * sin(t, 3), g: .1 }), ...L(HANG), mond: { lach: m, rust: 1 - m } }; } },
  denkt: { naam: 'Denkt na', soort: 'gevoel', duur: 3.6, attr: ['wolk'], houding: t => ({
    rz: .1 + .02 * sin(t), ry: .16, y: .01 * sin(t, 2), kx: -.4 + .1 * sin(t), ky: .5, volgt: 0, lidB: .16 + knip(t, .7), wy: .03, wa: .1, wr: .08, pup: .9,
    ...R({ x: .34, y: .7 + .02 * sin(t, 2), z: 1.2, p: .1, q: .3, r: .35, g: .72 }), ...L(HANG), pr: .35 * Math.max(0, sin(t, 4)), krul: .12 * sin(t), mond: { denk: 1 } }) },
  gelukt: { naam: 'Gelukt!', soort: 'gevoel', duur: 1.8, attr: ['confetti'], houding: t => {
    const lucht = spring(t, .16, .66), buk = puls(t, .09, .11) + puls(t, .72, .1), n = zacht((t - .18) / .46);
    return { y: .72 * lucht, rek: .12 * lucht - .19 * buk, om: TAU * (n % 1), lidO: 1 - buk, volgt: 0, wy: .12,
      ...beide({ x: 1.08, y: 1.55 + .3 * lucht - .45 * buk, z: .4, p: -.1, q: 0, r: -.35, g: .1 }), yl: .62 * lucht, yr: .62 * lucht, pl: .5 * lucht, pr: .5 * lucht, mond: { juich: 1 } }; } },
  verrast: { naam: 'Verrast', soort: 'gevoel', duur: 2.6, houding: t => { const p = Math.exp(-t * 9) * Math.cos(t * 26); return {
    y: .06 + .16 * Math.max(0, p), rek: .05 + .09 * p, rx: -.1, lidB: knip(t, .62, .68), wy: .16 + .012 * sin(t, 3), pup: .62,
    ...beide({ x: .86, y: .82 + .012 * sin(t, 6), z: .88, p: -.05, q: .2, r: .3, g: .06 }), mond: { oh: 1 } }; } },
  oeps: { naam: 'Oeps', soort: 'gevoel', duur: 4, attr: ['druppel'], houding: t => ({
    y: -.03 + .008 * sin(t, 2), rek: -.05, rx: .13, rz: .05 * sin(t), kx: .25 * sin(t), ky: -.3, volgt: .2, lidB: .26 + .74 * knip(t, .5), lidS: .3, wy: .03, wr: -.45, pup: 1.2,
    ...beide({ x: .24, y: .48 + .012 * sin(t, 8), z: 1.2, p: .35, q: .5, r: .75 + .08 * sin(t, 8), g: .5 }), pl: 0, pr: .12, krul: -.45, mond: { sip: 1 } }) },

  koffie: { naam: 'Koffie', soort: 'klus', duur: 5, attr: ['mok'], houding: t => { const slok = raam(t, .42, .66, .08), wakker = raam(t, .7, .97, .05); return {
    y: .015 * sin(t, 2) + .05 * wakker * Math.abs(sin(t, 5)), rz: .03 * sin(t) * (1 - wakker), rx: -.07 * slok, lidB: lerp(.52, 0, wakker) + .5 * slok, lidO: .15, wy: .1 * wakker - .01, wr: .05, pup: 1 + .2 * wakker, ky: -.12 * (1 - wakker), volgt: .6,
    ...R({ x: .33, y: .5 + .3 * slok, z: 1.27, p: .2, q: .25, r: .9, g: .75 }), ...L({ x: .33, y: .46 + .3 * slok, z: 1.27, p: .2, q: .25, r: .9, g: .75 }), krul: -.25 * (1 - wakker), mond: { rust: 1 - wakker, lach: wakker } }; } },
  hardlopen: { naam: 'Hardlopen', soort: 'klus', duur: .62, attr: ['hoofdband', 'schoenen', 'stof'], houding: t => { const s = sin(t), c = cos(t); return {
    om: .62, y: .09 + .1 * Math.abs(c), rek: .035 * -cos(t, 2), rx: .14, ry: .1 * s, rz: .035 * s, wy: -.045, wr: .12, volgt: .4, lidO: .12,
    ...L({ x: 1.16, y: .82 - .16 * s, z: .3 + .5 * s, p: .9, q: -.3, r: .2, g: 1 }), ...R({ x: 1.16, y: .82 + .16 * s, z: .3 - .5 * s, p: .9, q: -.3, r: .2, g: 1 }),
    zl: -.42 * s, yl: .3 * Math.max(0, c) + .03, pl: .55 * s + .1, zr: .42 * s, yr: .3 * Math.max(0, -c) + .03, pr: -.55 * s + .1, krul: .25, mond: { hijg: 1 } }; } },
  regen: { naam: 'Regen', soort: 'klus', duur: 4, attr: ['laarzen', 'paraplu', 'regen'], houding: t => { const op = raam(t, .3, .6, .06), st = Math.max(0, sin(t, 4)) * raam(t, .66, .98, .03), st2 = Math.max(0, -sin(t, 4)) * raam(t, .66, .98, .03); return {
    rz: -.04 + .03 * sin(t) , y: .012 * sin(t, 2) + .05 * (st + st2), ky: .5 * op, kx: -.3 * op, volgt: 1 - op, wy: .06 * op, lidB: knip(t, .27, .63), lidO: .15,
    ...R({ x: 1.06, y: .72 + .02 * sin(t, 2), z: .98, p: .1, q: .2, r: 1.45, g: .95 }), ...L({ x: lerp(1.13, 1.42, op), y: lerp(.66, 1.02, op), z: lerp(.3, .55, op), p: lerp(2.75, 1.5, op), q: -.3, r: 0, g: .15 }),
    yl: .2 * st, yr: .2 * st2, lok: .62, krul: -.1, mond: { rust: 1 - st - st2, lach: Math.min(1, st + st2) } }; } },
  zon: { naam: 'Zonnig', soort: 'klus', duur: 5, attr: ['zonnebril', 'ijsje', 'zon'], houding: t => { const lik = raam(t, .45, .72, .06); return {
    rz: .08 + .03 * sin(t), ry: -.1 + .14 * lik, y: .014 * sin(t, 2) + .03 * Math.abs(sin(t, 3)) * (1 - lik), wy: .06, wa: -.05, lidB: 0,
    ...R({ x: lerp(1.12, .42, lik), y: lerp(.95, .4, lik) + .015 * sin(t, 10) * lik, z: lerp(.8, 1.32, lik), p: .1, q: .1, r: 1.2, g: .95 }), ...L({ x: .9, y: .5, z: .62, p: 2.2, q: -.9, r: -.6, g: .7 }), pr: .3 * Math.max(0, sin(t, 4)), krul: .12 * sin(t, 2), mond: { scheef: 1 - lik, lach: lik } }; } },
  noteert: { naam: 'Noteert', soort: 'klus', duur: 5, attr: ['blok', 'potlood', 'lamp'], houding: t => { const idee = raam(t, .02, .26, .04), s = raam(t, .32, .92, .04); return {
    y: .1 * spring(t, .03, .12) + .008 * sin(t, 3), rx: .13 * s, rz: .05 * s, ky: lerp(-.5, .5, idee), kx: -.12 + .16 * s * sin(t, 5), volgt: 0, wy: .13 * idee, wr: .1 * s, lidB: .15 * s + knip(t, .3, .6), pup: 1 + .15 * idee,
    ...L({ x: .52, y: .5, z: 1.14, p: .3, q: .5, r: .9, g: .7 }), ...R({ x: lerp(.12 + .13 * sin(t, 5) + .02 * sin(t, 34), 1.05, idee), y: lerp(.66 + .022 * sin(t, 31), 1.5, idee), z: lerp(1.42, .7, idee), p: lerp(.5, -.1, idee), q: .2, r: lerp(.9, 0, idee), g: .85 }), mond: { denk: s, lach: idee, rust: 1 - s - idee } }; } },
  klust: { naam: 'Bouwt', soort: 'klus', duur: 1.7, attr: ['bouwhelm', 'hamer', 'huis'], houding: t => { const h = t < .5 ? zacht(t / .5) : 1 - Math.pow(klem((t - .5) / .1), 2), tik = puls(t, .62, .1); return {
    x: .3, rz: .12 - .16 * h - .04 * tik, ry: -.3, kx: -.45, ky: -.35 + .2 * h, volgt: 0, y: .03 * h, rek: .03 * h - .05 * tik, wy: .03, wr: .16, lidB: .1 + .8 * puls(t, .62, .05),
    ...L({ x: 1.06, y: lerp(1.0, 1.55, h), z: .95, p: .2, q: 0, r: lerp(1.2, .1, h), g: 1 }), ...R({ x: 1.02, y: .62, z: .45, p: 2.4, q: -.9, r: -.5, g: .7 }), lok: 0, mond: { scheef: .7, rust: .3 } }; } },
  kerst: { naam: 'Kerst', soort: 'klus', duur: 3.2, attr: ['elfmuts', 'cadeau', 'sneeuw'], houding: t => { const geef = raam(t, .45, .85, .1), sch = (1 - geef) * raam(t, .05, .4, .05); return {
    y: .03 * Math.abs(sin(t, 3)), rz: .06 * sin(t) + .05 * sch * sin(t, 12), lidO: geef, wy: -.07, kx: 0, ky: -.3 * (1 - geef), volgt: .5, lidB: knip(t, .06),
    ...beide({ x: .4, y: .42 + .1 * geef + .04 * sch * sin(t, 12), z: 1.2 + .22 * geef, p: .2, q: .25, r: .9, g: .6 }), lok: 0, mond: { lach: 1 } }; } },
  slaapt: { naam: 'Slaapt', soort: 'klus', duur: 4.6, attr: ['slaapmuts', 'zz', 'bel'], houding: t => ({
    y: -.06 + .022 * sin(t), rek: -.05 + .045 * sin(t), rx: .1, rz: .13 + .02 * sin(t), lidB: 1, volgt: 0, wy: -.05, wr: -.14,
    ...beide({ x: .5, y: .3 + .03 * sin(t), z: 1.02, p: 1.6, q: .7, r: .3, g: .7 }), zl: .1, zr: .1, pl: -.35, pr: -.35, lok: 0, mond: { slaap: .75 + .25 * sin(t), rust: .25 - .25 * sin(t) } }) },

  kietel: { naam: 'Kietel', duur: 1.1, eenmalig: true, houding: t => { const a = 1 - t * .6; return {
    y: .12 * a * Math.abs(sin(t, 2)), rek: .09 * a * sin(t, 4), rz: .16 * a * sin(t, 4), lidO: 1, wy: .08, volgt: 0,
    ...beide({ x: .84, y: .66 + .05 * sin(t, 5), z: .8, p: .5, q: .6, r: .8, g: .5 }), yl: .12 * Math.max(0, sin(t, 4)), yr: .12 * Math.max(0, -sin(t, 4)), mond: { juich: 1 } }; } }
};
function volledig(h) { const p = { ...BASIS, ...h }; p.mond = Object.fromEntries(MN.map(n => [n, (h.mond || BASIS.mond)[n] || 0])); return p; }
function meng(a, b, k) { const p = {}; for (const n in BASIS) if (n !== 'mond') p[n] = lerp(a[n], b[n], k); p.mond = Object.fromEntries(MN.map(n => [n, lerp(a.mond[n], b.mond[n], k)])); return p; }

/* ---------- de krul: de s uit het logo. Ook elk personage in de spelletjes draagt hem ---------- */
const haarStof = () => new THREE.MeshPhysicalMaterial({ color: 0xfffaf2, roughness: .5, sheen: .6, sheenColor: 0xffffff, emissive: 0xfff4ea, emissiveIntensity: .16 });
function zetLokken(krul, mat, fijn = 1) {
  const lok = (p, d, rib, draai) => { const m = new THREE.Mesh(buis(p, t => d * (.74 + .26 * Math.sin(Math.min(1, t * 2.2) * Math.PI / 2)) * Math.pow(Math.max(0, 1 - t ** 2.4), .8) + .003, { N: Math.round(90 * fijn), M: Math.round(36 * fijn), vorm: (h, t) => 1 - .17 * Math.pow(Math.abs(Math.sin((h + t * draai) * rib / 2)), 6) * Math.min(1, (1 - t) * 4) }), mat); krul.add(m); return m; };
  lok([[-.2, -.1, 0], [-.04, 0, .03], [.15, .07, .05], [.21, .2, .04], [.08, .32, .01], [-.1, .41, -.02], [-.19, .55, 0], [-.1, .7, .05], [.07, .75, .08], [.2, .67, .09], [.19, .55, .09], [.1, .54, .09]], .145, 5, 2.2);
  lok([[-.12, -.06, .06], [.08, .05, .12], [.25, .13, .1], [.31, .27, .06], [.24, .37, .05]], .065, 3, 1);
  lok([[-.06, -.06, .04], [-.2, .03, .07], [-.33, .06, .07], [-.41, .15, .05]], .09, 4, 1);
  lok([[.1, -.06, -.04], [.25, 0, -.04], [.38, .01, -.02], [.45, .09, 0]], .08, 4, -1);
}
// los te gebruiken: zet hem in het hoofdbot en roep elk beeld krul.userData.stap(dt) aan, dan veert hij mee
export function maakKrul() {
  const krul = new THREE.Group(), mat = haarStof(), nu = new V3(), was = new V3(), snel = new V3(), v = new V3(), as = new V3(), stand = new THREE.Quaternion(); let hz = 0, vz = 0, hx = 0, vx = 0, eerst = true;
  zetLokken(krul, mat, .5); krul.children.forEach((m) => { m.castShadow = true; });
  krul.userData.stap = (dt) => {
    if (!krul.parent || dt <= 0) return; dt = Math.min(dt, .05); krul.parent.getWorldPosition(nu); if (eerst || nu.distanceTo(was) > 2) { was.copy(nu); snel.set(0, 0, 0); eerst = false; }
    v.copy(nu).sub(was).divideScalar(dt); as.copy(v).sub(snel).divideScalar(dt).clampLength(0, 60); snel.lerp(v, 1 - Math.exp(-dt * 14)); was.copy(nu); krul.parent.getWorldQuaternion(stand).invert(); as.applyQuaternion(stand); v.copy(snel).applyQuaternion(stand);
    const st = Math.ceil(dt / .01), d = dt / st; for (let i = 0; i < st; i++) { vz += (-150 * hz - 9 * vz + as.x * 1.1) * d; hz += vz * d; vx += (-150 * (hx + klem(v.z * .035, -.1, .5)) - 9 * vx - as.z * 1.1 - as.y * .5) * d; hx += vx * d; } hz = klem(hz, -.6, .6); hx = klem(hx, -.75, .5); krul.rotation.set((krul.userData.rx || 0) + hx, 0, -.06 + hz);
  };
  krul.userData.weg = () => { krul.removeFromParent(); krul.children.forEach((m) => m.geometry.dispose()); mat.dispose(); };
  return krul;
}

/* ---------- het figuur ---------- */
export function maakStip({ lagen = 20 } = {}) {
  const stof = (color, roughness = .6, meer = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...meer });
  const M = {
    vel: stof(K.rood, .85, { sheen: .5, sheenColor: 0xff6a5a, sheenRoughness: .5 }), onder: stof(0xa8111c, .95, { specularIntensity: .15 }), wit: stof(K.wit, .5), pluis: stof(K.wit, .95, { sheen: 1, sheenColor: 0xffffff, emissive: 0xffffff, emissiveIntensity: .12 }),
    haar: stof(0xfffaf2, .5, { sheen: .6, sheenColor: 0xffffff, emissive: 0xfff4ea, emissiveIntensity: .16 }), wenk: stof(0x4a0a12, .8), geel: stof(K.geel, .45, { clearcoat: .5 }), blauw: stof(K.blauw, .6), nacht: stof(0xffffff, .85, { vertexColors: true }),
    leer: stof(K.leer, .6), leerD: stof(K.leerdonker, .7), staal: stof(K.staal, .3, { metalness: .8 }), goud: stof(0xffc84a, .28, { metalness: .75 }), hout: stof(K.hout, .7), groen: stof(K.groen, .75), zwart: stof(0x15161a, .2, { clearcoat: 1 }), roze: stof(K.roze, .45, { clearcoat: .4 }),
    water: stof(0x9fd8ff, .1, { transparent: true, opacity: .85 }), damp: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .28, depthWrite: false }), bel: stof(0xd6efff, .05, { transparent: true, opacity: .35, clearcoat: 1, depthWrite: false })
  };
  const maak = (geo, mat, ouder, pos, schaal, rot) => { const m = new THREE.Mesh(geo, mat); ouder.add(m); if (pos) m.position.set(...pos); if (schaal) m.scale.set(...[].concat(schaal, schaal, schaal).slice(0, 3)); if (rot) m.rotation.set(...rot); return m; };
  const groepje = (ouder, pos) => { const g = new THREE.Group(); if (pos) g.position.set(...pos); ouder.add(g); return g; };
  const bol = new THREE.SphereGeometry(1, 32, 24), cil = (a, b, h, n = 32) => new THREE.CylinderGeometry(a, b, h, n), blokje = (x, y, z) => new THREE.BoxGeometry(x, y, z), ring = (r, d, n = 64) => new THREE.TorusGeometry(r, d, 14, n), caps = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
  const groep = new THREE.Group(), alles = groepje(groep), lijf = groepje(alles, [0, .2, 0]), hart = groepje(lijf, [0, .97, 0]);

  // lijf en vacht
  const lijfGeo = new THREE.SphereGeometry(1, 72, 52);
  { const p = lijfGeo.attributes.position, n = new Float32Array(p.array.length); for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i).normalize(); v.toArray(n, i * 3); p.setXYZ(i, ...peer(v.clone()).toArray()); } lijfGeo.setAttribute('normal', new THREE.BufferAttribute(n, 3)); }
  maak(lijfGeo, M.onder, hart, null, .998);
  const vachten = [vacht(lijfGeo, { lagen, lengte: .125, dicht: 36, gezicht: true })]; hart.add(vachten[0]);

  // gezicht
  const ogen = [-1, 1].map(k => {
    const g = groepje(hart, opLijf(.275 * k, .2, .93).toArray()); g.rotation.set(-.14, .2 * k, -.04 * k);
    const mat = oogMateriaal(k); maak(new THREE.SphereGeometry(1, 48, 36), mat, g, null, [.262, .325, .165]);
    const wenk = groepje(hart); maak(buis([[-.12, -.02, 0], [-.04, .022, .012], [.05, .024, .012], [.13, -.015, 0]], t => .008 + .032 * Math.pow(Math.sin(Math.PI * klem(t * .92 + .04)), .6), { N: 24, M: 12 }), M.wenk, wenk, null, [k, 1, 1]);
    return { k, u: mat.u, wenk };
  });
  M.wenk.side = THREE.DoubleSide;
  const mond = [mondMesh(0x4a070d, 'mond'), mondMesh(0xff7d7d, 'tong'), mondMesh(0xffffff, 'tand')]; hart.add(...mond);

  // krul: de s uit het logo
  const krul = groepje(hart, [0, .95, 0]); zetLokken(krul, M.haar);

  // gereedschapsriem met tasje, potlood en gesp
  let riem;
  { const y = -.71, r = peer(new V3(Math.sqrt(1 - y * y), y, 0)).x + .012, g = riem = groepje(hart, [0, y * .985, 0]);
    const band = new THREE.LatheGeometry([[0, -.085], [.035, -.08], [.045, 0], [.035, .08], [0, .085]].map(([a, b]) => new THREE.Vector2(r + a - b * -.75, b)), 72); M.leer.side = THREE.DoubleSide; maak(band, M.leer, g);
    const aan = (h, dz = .04) => { const p = groepje(g, [Math.sin(h) * (r + dz), 0, Math.cos(h) * (r + dz)]); p.rotation.order = 'YXZ'; p.rotation.set(.62, h, 0); return p; };
    const gesp = aan(0); maak(new THREE.TorusGeometry(.085, .02, 10, 4), M.goud, gesp, null, [1.15, .95, 1], [0, 0, Math.PI / 4]); maak(caps(.013, .1), M.goud, gesp, [.02, 0, .01], null, [0, 0, Math.PI / 2]);
    const tas = aan(-.8, .13); maak(new THREE.CapsuleGeometry(.1, .1, 8, 20), M.leer, tas, [0, -.05, 0], [1.2, .9, .62]); maak(bol, M.leerD, tas, [0, .02, .015], [.125, .07, .07]); maak(bol, M.goud, tas, [0, -.03, .075], .018);
    const pot = aan(.72, .13); maak(cil(.055, .045, .15), M.leerD, pot, [0, -.02, 0]); maak(cil(.022, .022, .2, 6), M.geel, pot, [-.012, .12, 0], null, [0, 0, .12]); maak(cil(.02, .02, .16, 12), M.blauw, pot, [.024, .1, .01], null, [0, 0, -.16]); }

  // handen met drie vingers en een duim
  const palmGeo = new THREE.SphereGeometry(1, 28, 20), schaalGeo = (g, x, y, z) => { g = g.clone().scale(x, y, z); return g; };
  const handen = [-1, 1].map(k => {
    const h = groepje(alles); h.rotation.order = 'YXZ'; h.scale.setScalar(1.3);
    const pg = schaalGeo(palmGeo, .135, .13, .1); maak(pg, M.vel, h); const v = vacht(pg, { lagen: 7, lengte: .03, dicht: 60 }); h.add(v); vachten.push(v);
    const vingers = [-1, 0, 1].map(i => { const a = groepje(h, [i * .078, .085 - Math.abs(i) * .015, .01]); a.rotation.z = -i * .2; maak(caps(.047, .07), M.vel, a, [0, .045, 0]); const b = groepje(a, [0, .09, 0]); maak(caps(.044, .05), M.vel, b, [0, .03, 0]); return { a, b, i }; });
    const duim = groepje(h, [-.105 * k, -.01, .03]); maak(caps(.047, .08), M.vel, duim, [0, .05, 0]);
    return { h, vingers, duim, k, pos: new V3(HANG.x * k, HANG.y, HANG.z), v: new V3() };
  });

  // voeten: pluizig, of met schoenen of laarzen
  const voetGeo = (x, y, z) => { const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -.45) p.setY(i, -.45 + (p.getY(i) + .45) * .12); g.scale(x, y, z); g.computeVertexNormals(); return g; };
  const paar = f => [-1, 1].map(k => f(k));
  const voeten = paar(k => { const v = groepje(alles, [.4 * k, 0, .14]); v.rotation.order = 'YXZ'; v.rotation.y = .22 * k; return v; });
  const A = {};                                                                // alle spullen: { delen, doe }
  const spul = (naam, delen, doe) => { A[naam] = { delen: [].concat(delen), doe, s: 0, v: 0, aan: false }; for (const d of A[naam].delen) d.visible = false; return A[naam]; };
  spul('blootvoets', voeten.map(v => { const g = groepje(v), f = voetGeo(.25, .2, .34); maak(f, M.vel, g, [0, .11, 0]); const w = vacht(f, { lagen: 8, lengte: .045, dicht: 46 }); w.position.y = .11; g.add(w); vachten.push(w); return g; }));
  spul('schoenen', voeten.map((v, n) => { const g = groepje(v), k = n ? 1 : -1; maak(voetGeo(.25, .22, .36), M.blauw, g, [0, .15, 0]);
    const zool = new THREE.CapsuleGeometry(.215, .28, 10, 28); zool.rotateX(Math.PI / 2); maak(zool, M.wit, g, [0, .055, .01], [1.16, .3, 1.08]); maak(zool, M.geel, g, [0, .012, .01], [1.1, .16, 1.04]);
    for (const i of [0, 1, 2]) maak(caps(.014, .13), M.wit, g, [0, .335 - i * .035, .06 + i * .065], null, [0, 0, Math.PI / 2]);
    for (const z of [-.1, 0]) maak(caps(.02, .12), M.geel, g, [.232 * k, .17, z], null, [.5, 0, .25 * k]); maak(ring(.13, .04, 28), M.wit, g, [0, .33, -.09], null, [Math.PI / 2 - .2, 0, 0]); return g; }));
  spul('laarzen', voeten.map(v => { const g = groepje(v); maak(voetGeo(.26, .23, .37), M.geel, g, [0, .13, .02]); maak(cil(.19, .2, .3), M.geel, g, [0, .3, -.1]); maak(ring(.19, .032, 32), M.wit, g, [0, .44, -.1], null, [Math.PI / 2, 0, 0]); const z = new THREE.CapsuleGeometry(.22, .3, 8, 24); z.rotateX(Math.PI / 2); maak(z, M.wit, g, [0, .03, .02], [1.16, .2, 1.05]); return g; }));

  /* ---------- hoofddeksels ---------- */
  { const g = groepje(hart), r = .735, b = new THREE.LatheGeometry([[-.02, -.085], [.035, -.075], [.06, 0], [.025, .075], [-.03, .085]].map(([a, h]) => new THREE.Vector2(r + a - h * .85, h)), 72), m = stof(K.wit, .9, { side: THREE.DoubleSide });
    maak(b, m, g, [0, .735, -.03], null, [-.1, 0, 0]); const s = maak(ring(r + .042, .014, 72), M.blauw, g, [0, .752, -.03], null, [Math.PI / 2 - .1, 0, 0]); s.scale.set(1, 1, 1.6);
    const s2 = maak(ring(r + .058, .011, 72), M.geel, g, [0, .708, -.03], null, [Math.PI / 2 - .1, 0, 0]); s2.scale.set(1, 1, 1.4); spul('hoofdband', g); }
  const muts = (kl, bal, balR) => { const g = groepje(hart, [0, .7, -.02]); g.rotation.set(-.12, 0, -.06);
    maak(buis([[0, 0, 0], [0, .22, 0], [.03, .45, 0], [.16, .68, 0], [.42, .8, .02], [.7, .72, .06], [.88, .48, .1], [.93, .26, .12]], t => .74 * Math.pow(1 - t, .82) * (1 - .1 * Math.sin(t * 9)) + .035, { N: 90, M: 48, kleur: kl }), M.nacht, g);
    const rand = ring(.745, .1, 72); maak(rand, M.pluis, g, [0, .02, 0], [1, 1, 1.15], [Math.PI / 2, 0, 0]); const b = maak(bol, bal, g, [.94, .17, .12], balR); return g; };
  spul('slaapmuts', muts(t => Math.floor(t * 11) % 2 ? 0xf4f6ff : 0x2f4fc0, M.pluis, .13));
  spul('elfmuts', muts(t => Math.floor(t * 9) % 3 === 2 ? 0xffffff : 0x178a4c, M.goud, .1));
  { const g = groepje(hart, [0, .66, -.02]); g.rotation.x = -.1; const s = new THREE.SphereGeometry(.8, 48, 24, 0, TAU, 0, Math.PI / 2); maak(s, M.geel, g, [0, .02, 0], [1, .74, 1.03]); maak(cil(.83, .85, .05, 64), M.geel, g, [0, .03, 0]);
    maak(bol, M.geel, g, [0, .02, .74], [.52, .035, .3], [.12, 0, 0]); for (const x of [-.2, 0, .2]) { const r = new THREE.TorusGeometry(.8, .045, 10, 48, Math.PI); maak(r, M.geel, g, [x, .02, 0], [Math.sqrt(1 - x * x * 1.3), .76 * Math.sqrt(1 - x * x * .6), 1], [0, Math.PI / 2, 0]); }
    const l = groepje(g, [0, .27, .77]); l.rotation.x = -.5; maak(cil(.1, .1, .03), M.rand || M.wit, l, null, null, [Math.PI / 2, 0, 0]); maak(bol, stof(K.rood, .5), l, [0, 0, .012], [.055, .055, .015]); spul('bouwhelm', g); }
  { const g = groepje(hart), lens = k => { const s = new THREE.Shape(), w = .29, h = .22, r = .14; s.moveTo(-w + r, h); s.lineTo(w - r, h); s.quadraticCurveTo(w, h, w, h - r); s.bezierCurveTo(w, -h, w - r * .6, -h * 1.25, 0, -h * 1.2); s.bezierCurveTo(-w + r * .6, -h * 1.25, -w, -h, -w, h - r); s.quadraticCurveTo(-w, h, -w + r, h);
      const p = opLijf(.3 * k, .19, 1.14), l = groepje(g, [p.x, p.y, p.z + .02]); l.rotation.set(-.12, .27 * k, -.03 * k); maak(new THREE.ExtrudeGeometry(s, { depth: .03, bevelSize: .022, bevelThickness: .018, bevelSegments: 4, curveSegments: 20 }), M.zwart, l);
      const gl = maak(blokje(.05, .24, .004), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5 }), l, [-.1, .02, .052], null, [0, 0, -.5]); gl.castShadow = false;
      maak(buis([[.56 * k, .3, .99], [.8 * k, .29, .8], [.89 * k, .27, .52], [.9 * k, .22, .25]], () => .024, { N: 24, M: 10 }), M.zwart, g); };
    lens(-1); lens(1); maak(caps(.026, .1), M.zwart, g, [0, .3, 1.17], null, [0, 0, Math.PI / 2]); M.zwart.side = THREE.DoubleSide; spul('zonnebril', g); }

  /* ---------- spullen in de hand ---------- */
  const vast = (n, dx, dy, dz) => (g, f) => { const h = handen[n].pos; g.position.set(h.x + dx, h.y + dy, h.z + dz); };
  { const g = groepje(alles), n = 8, s = new THREE.SphereGeometry(1.45, 96, 24, 0, TAU, 0, 1.12), p = s.attributes.position, c = [], kl = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const h = Math.atan2(p.getZ(i), p.getX(i)) / TAU * n + n, r = Math.hypot(p.getX(i), p.getZ(i)) / 1.3, b = Math.abs(Math.sin(h * Math.PI)); p.setY(i, (p.getY(i) - 1.45) * .8 + b * .13 * r ** 3); }
    s.computeVertexNormals(); const s2 = s.toNonIndexed(), q = s2.attributes.position; for (let i = 0; i < q.count; i += 3) { const mx = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, mz = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3; kl.set(Math.floor(Math.atan2(mz, mx) / TAU * n + n) % 2 ? K.geel : 0xffffff); for (let j = 0; j < 3; j++) c.push(...kl.toArray()); }
    s2.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); 
    const dak = groepje(g, [0, 2.06, 0]); maak(s2, stof(0xffffff, .5, { vertexColors: true, side: THREE.DoubleSide }), dak); maak(caps(.03, .1), M.wit, dak, [0, .05, 0]); maak(cil(.024, .024, 2.2, 14), M.staal, g, [0, .92, 0]);
    maak(buis([[0, -.12, 0], [0, -.3, 0], [.03, -.42, 0], [.12, -.46, 0], [.2, -.4, 0]], () => .042, { N: 24, M: 12 }), M.hout, g);
    g.rotation.set(-.36, 0, .4); spul('paraplu', g, (f, s, t) => { vast(1, -.03, .03, .08)(g); g.rotation.z = .4 + .025 * sin(t, .3); dak.scale.set(Math.max(.12, s), 1 + (1 - Math.min(1, s)) * .9, Math.max(.12, s)); }).open = true; }
  { const g = groepje(alles); const ijs = (y0, y1, rond, mat) => { const v = new THREE.Shape(), w = .15; v.moveTo(-w, y0); v.lineTo(w, y0); v.lineTo(w, y1 - rond); if (rond) { v.absarc(0, y1 - rond, w, 0, Math.PI); } else v.lineTo(-w, y1); v.closePath(); const q = new THREE.ExtrudeGeometry(v, { depth: .1, bevelSize: .025, bevelThickness: .03, bevelSegments: 5, curveSegments: 24 }); q.translate(0, 0, -.05); maak(q, mat, g); };
    ijs(.24, .38, 0, M.geel); ijs(.38, .52, 0, M.wit); ijs(.52, .74, .15, M.roze); maak(caps(.028, .3), M.hout, g, [0, .07, 0], [1.3, 1, .7]); spul('ijsje', g, f => { vast(1, 0, .02, .1)(g); g.rotation.z = .12 + .3 * raam(f, .45, .72, .06); }); }
  { const g = groepje(alles); maak(new THREE.LatheGeometry([[0, -.19], [.17, -.19], [.2, -.16], [.215, .19], [.19, .2], [.175, .13], [0, .13]].map(p => new THREE.Vector2(...p)), 40), stof(0xfff6e6, .3, { clearcoat: .8, side: THREE.DoubleSide }), g); maak(cil(.178, .178, .01), stof(0x3b1c0d, .2), g, [0, .14, 0]); maak(bol, stof(K.rood, .5), g, [0, 0, .206], [.075, .075, .012]);
    const damp = [0, 1, 2, 3].map(() => { const m = maak(bol, M.damp, g); m.castShadow = false; m.userData.damp = true; return m; });
    spul('mok', g, (f, s, t) => { const h = handen[0].pos, r = handen[1].pos; g.position.set((h.x + r.x) / 2, (h.y + r.y) / 2 + .05, (h.z + r.z) / 2 + .03); g.rotation.x = -.5 * raam(f, .42, .66, .08); damp.forEach((m, i) => { const v = (t * .45 + i / 4) % 1; m.position.set(.07 * sin(v + i * .3), .2 + v * .5, 0); m.scale.setScalar((.025 + .07 * v) * Math.sin(v * Math.PI)); }); }); }
  { const g = groepje(alles); maak(blokje(.46, .54, .045), M.blauw, g); maak(blokje(.42, .5, .05), M.wit, g, [0, 0, .012]); for (let i = 0; i < 5; i++) maak(ring(.028, .009, 16), M.staal, g, [-.16 + i * .08, .265, .01], null, [0, Math.PI / 2, 0]);
    const lijn = [0, 1, 2, 3].map(i => maak(blokje(1, .016, .004), M.wenk, g, [0, .14 - i * .09, .039])); g.rotation.set(-.95, .15, .1); g.scale.setScalar(1);
    spul('blok', g, f => { const h = handen[0].pos; g.position.set(h.x + .32, h.y - .02, h.z + .12); lijn.forEach((l, i) => { const w = .32 * klem((klem((f - .33) / .56) - i / 4) * 4); l.scale.x = Math.max(.001, w); l.position.x = -.16 + w / 2; l.visible = w > .005; }); }); }
  { const g = groepje(alles); maak(cil(.032, .032, .34, 6), M.geel, g, [0, .22, 0]); maak(cil(.034, .034, .05, 12), M.roze, g, [0, .41, 0]); maak(cil(.032, .004, .08, 6), M.hout, g, [0, .01, 0]); spul('potlood', g, f => { vast(1, -.02, -.12, .06)(g); g.rotation.set(-.2, 0, -.45); }); }
  { const g = groepje(alles); maak(cil(.034, .04, .62, 16), M.hout, g, [0, .22, 0]); maak(blokje(.3, .13, .13), M.staal, g, [-.02, .56, 0]); maak(cil(.085, .085, .06, 20), M.staal, g, [-.19, .56, 0], null, [0, 0, Math.PI / 2]); maak(cil(.03, .055, .16, 4), M.staal, g, [.2, .55, 0], null, [0, 0, -Math.PI / 2 - .25]); maak(cil(.045, .048, .22, 16), stof(K.rood, .6), g, [0, .02, 0]);
    spul('hamer', g, f => { vast(0, 0, .02, .1)(g); g.rotation.z = 1.42 - 1.75 * handHoek(f); }); }
  const handHoek = t => t < .5 ? zacht(t / .5) : 1 - Math.pow(klem((t - .5) / .1), 2);
  { const g = groepje(alles, [-1.64, 0, .9]); g.rotation.y = .35; const ruit = new THREE.MeshStandardMaterial({ color: 0x33425a, emissive: 0xffc04a, emissiveIntensity: 0, roughness: .3 });
    maak(blokje(.62, .42, .5), stof(0xf6ead8, .8), g, [0, .21, 0]); const s = new THREE.Shape(); s.moveTo(-.4, 0); s.lineTo(0, .34); s.lineTo(.4, 0); s.closePath(); const d = new THREE.ExtrudeGeometry(s, { depth: .56, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }); d.translate(0, 0, -.28); const dak = maak(d, stof(0x4b5a6b, .8), g, [0, .42, 0]); maak(blokje(.1, .24, .1), stof(0xb5543a, .9), g, [.2, .66, -.1]);
    maak(blokje(.13, .24, .02), stof(K.rood, .6), g, [0, .12, .255]); for (const x of [-.2, .2]) maak(blokje(.13, .13, .02), ruit, g, [x, .24, .255]); maak(cil(.055, .055, .02), ruit, g, [0, .56, .295], null, [Math.PI / 2, 0, 0]); for (const z of [-.12, .12]) maak(blokje(.02, .13, .13), ruit, g, [.315, .24, z]);
    const vonk = [0, 1, 2, 3, 4, 5].map(() => maak(bol, new THREE.MeshBasicMaterial({ color: 0xffd45a }), g));
    spul('huis', g, (f, sc) => { ruit.emissiveIntensity = 2.2 * raam(f, .6, 1.2, .03) + 2.2 * (1 - zacht((f - .06) / .2)) * (f < .3 ? 1 : 0); const tik = puls(f, .63, .06); g.scale.set(sc * (1 + .07 * tik), sc * (1 - .12 * tik), sc * (1 + .07 * tik)); vonk.forEach((m, i) => { const v = klem((f - .6) / .22), h = i / 6 * TAU; m.position.set(Math.cos(h) * v * .4, .78 + Math.sin(h) * v * .28 + .06, .2); m.scale.setScalar(.03 * (v > 0 && v < 1 ? 1 - v : 0)); }); }); }
  { const g = groepje(alles), s = .44; maak(blokje(s, s * .82, s), M.groen, g); maak(blokje(s * 1.08, s * .22, s * 1.08), M.groen, g, [0, s * .42, 0]); const l = stof(0xfff3d0, .4); maak(blokje(.08, s * 1.07, s * 1.1), l, g, [0, .012, 0]); maak(blokje(s * 1.1, s * 1.07, .08), l, g, [0, .012, 0]); for (const k of [-1, 1]) maak(ring(.07, .024, 28), l, g, [.07 * k, .3, 0], [1.25, .85, 1.5], [0, 0, .5 * k]); maak(bol, l, g, [0, .27, 0], .04);
    spul('cadeau', g, f => { const h = handen[0].pos, r = handen[1].pos; g.position.set((h.x + r.x) / 2, (h.y + r.y) / 2 + .02, (h.z + r.z) / 2 + .08); g.rotation.set(.15, .35 * raam(f, .45, .85, .1), (r.y - h.y) * 1.4 + .06 * sin(f, 6)); }); }

  /* ---------- losse dingen om hem heen ---------- */
  const o3 = new THREE.Object3D(), zwerm = (naam, geo, mat, n, fn, ouder = alles) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.userData.zwerm = true; ouder.add(m);
    return spul(naam, m, (f, s, t) => { for (let i = 0; i < n; i++) { o3.rotation.set(0, 0, 0); o3.position.set(0, 0, 0); o3.scale.setScalar(0); fn(i, f, t, o3); o3.scale.multiplyScalar(s); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); } m.instanceMatrix.needsUpdate = true; }); };
  const h1 = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
  const kleurM = (m, ks) => { const c = new THREE.Color(); for (let i = 0; i < m.count; i++) m.setColorAt(i, c.set(ks[i % ks.length])); };
  zwerm('regen', caps(.011, .16), M.water, 90, (i, f, t, o) => { const x = (h1(i) - .5) * 5.2, z = (h1(i + 99) - .5) * 2.6 + .2, v = (t * (1.1 + h1(i + 7) * .4) + h1(i + 31)) % 1, onder = Math.hypot(x - .15, z - .35) < 1.35 ? 2.35 : 0, y = 4.6 - v * 4.6; if (y > onder) { o.position.set(x + .1 * y, y, z); o.rotation.z = -.1; o.scale.setScalar(1); } else { const w = (onder - y) / .5; if (w < 1) { o.position.set(x + .1 * onder + .1 * w * (i % 2 ? 1 : -1), onder + .02 + .25 * w * (1 - w), z); o.scale.set(1.6, .16, 1.6).multiplyScalar(1 - w); } } });
  zwerm('sneeuw', new THREE.IcosahedronGeometry(1, 1), M.pluis, 70, (i, f, t, o) => { const v = (t * (.13 + h1(i) * .1) + h1(i + 5)) % 1; o.position.set((h1(i + 40) - .5) * 5 + .15 * sin(v * 2 + h1(i)), 4.4 * (1 - v), (h1(i + 80) - .5) * 3 - .3); o.scale.setScalar((.018 + .03 * h1(i + 3)) * Math.min(1, (1 - v) * 12)); });
  { const a = zwerm('confetti', new THREE.BoxGeometry(.09, .055, .008), stof(0xffffff, .5, { side: THREE.DoubleSide }), 46, (i, f, t, o) => { const v = (f - .2 + 1) % 1, h = h1(i) * TAU, r = .7 + h1(i + 9) * 1.1, u = 1 - Math.pow(1 - v, 2.8); o.position.set(Math.cos(h) * r * u, 1.5 + (1.1 + h1(i + 3)) * u - 1.9 * v * v, Math.sin(h) * r * u * .6 - .1); o.rotation.set(t * 5 + i, t * 3.4 + i, i); o.scale.setScalar(Math.min(1, v * 9) * (1 - v ** 4) * (.8 + h1(i + 2) * .6)); }); kleurM(a.delen[0], [K.geel, 0xffffff, 0x4aa8ff, 0xff7f7a, 0x5fd08a]); }
  zwerm('stof', new THREE.IcosahedronGeometry(1, 2), stof(0xffffff, 1, { transparent: true, opacity: .55, depthWrite: false }), 12, (i, f, t, o) => { const v = (t * 1.6 + i / 12) % 1; o.position.set((i % 2 ? .38 : -.38) + (h1(i) - .5) * .25, .07 + v * .28, -.35 - v * 1.25); o.scale.setScalar(.13 * Math.sin(Math.PI * Math.min(1, v * 1.05)) * (.6 + .6 * h1(i + 4))); });
  spul('wolk', [0, 1, 2].map(i => maak(bol, M.pluis, alles, [[1.02, 1.95, .1], [1.24, 2.25, .1], [1.52, 2.56, .1]][i]))).los = (d, i, f, s) => d.scale.setScalar(s * [.06, .1, .16][i] * (1 + .22 * sin(f - i * .16, 2)));
  { const g = [0, 1, 2].map(i => { const n = groepje(alles), mt = [M.wit, M.geel, M.wit][i]; maak(bol, mt, n, [0, 0, 0], [.1, .075, .06], [0, 0, .4]); maak(caps(.02, .32), mt, n, [.08, .19, 0]); maak(caps(.024, .13), mt, n, [.135, .32, 0], null, [0, 0, .95]); return n; });
    spul('noten', g).los = (d, i, f, s, t) => { const v = (t * .42 + i / 3) % 1, k = i % 2 ? 1 : -1; d.position.set(k * (1.12 + .35 * v), 1.5 + v * 1.25, .2); d.rotation.z = .35 * sin(v, 1.5); d.scale.setScalar(s * 1.05 * Math.min(1, v * 6) * Math.min(1, (1 - v) * 4)); }; }
  { const dg = new THREE.LatheGeometry([[0, 1.9], [.12, 1.55], [.4, .85], [.75, .2], [.8, -.25], [.55, -.7], [0, -.9]].map(p => new THREE.Vector2(...p)), 24); spul('druppel', maak(dg, stof(0x8fd0ff, .1, { clearcoat: 1 }), hart)).los = (d, i, f, s) => { d.position.copy(opLijf(.66, .52 - .32 * f * f, 1.12)); d.rotation.z = -.25; d.scale.setScalar(s * .09 * Math.min(1, f * 6) * Math.min(1, (1 - f) * 6)); }; }
  { const pt = [[-.5, .5], [.5, .5], [-.5, -.5], [.5, -.5]], g = [0, 1, 2].map(() => { const z = groepje(alles); for (let j = 0; j < 3; j++) { const a = new V3(...pt[j], 0), b = new V3(...pt[j + 1], 0), m = maak(caps(.13, a.distanceTo(b)), M.pluis, z, a.clone().add(b).multiplyScalar(.5).toArray()); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize()); } return z; });
    spul('zz', g).los = (d, i, f, s) => { const v = (f + i / 3) % 1; d.position.set(-.75 - v * .65 + .06 * sin(v, 1.5), 1.85 + v * .95, .25); d.rotation.z = .15 + .15 * sin(v, 1.2); d.scale.setScalar(s * (.09 + .14 * v) * Math.min(1, v * 5) * Math.min(1, (1 - v) * 4)); }; }
  spul('bel', maak(bol, M.bel, hart)).los = (d, i, f, s) => { const r = .05 + .13 * (.5 + .5 * sin(f - .05)); d.position.copy(opLijf(.1, -.27, 1.03)).add(new V3(r * .5, -r * .3, r * .8)); d.scale.setScalar(s * r); };
  { const g = groepje(alles, [0, 2.95, .3]), glas = new THREE.MeshStandardMaterial({ color: 0xffe9a0, emissive: 0xffc93a, emissiveIntensity: 1.3, roughness: .2 }); maak(bol, glas, g, [0, .12, 0], .19); maak(cil(.13, .08, .12), glas, g, [0, -.05, 0]); maak(cil(.082, .075, .1), M.staal, g, [0, -.15, 0]); const st = [0, 1, 2, 3, 4].map(i => { const h = (i - 2) * .75, m = maak(caps(.018, .09), M.geel, g, [Math.sin(h) * .34, .12 + Math.cos(h) * .34, 0], null, [0, 0, -h]); return m; });
    spul('lamp', g).los = (d, i, f, s) => { const v = raam(f, .03, .27, .035); d.scale.setScalar(Math.max(.0001, s * v * (1 + .25 * puls(f, .07, .03)))); d.position.set(.62, 2.62 + .04 * sin(f, 6), .35); d.rotation.z = -.2; st.forEach(m => m.scale.setScalar(1 + .3 * sin(f, 12))); }; }
  { const g = groepje(alles, [-1.45, 3, -1.2]), m = new THREE.MeshBasicMaterial({ color: 0xffd23f }), str = groepje(g); maak(bol, m, g, null, .36); for (let i = 0; i < 10; i++) { const h = i / 10 * TAU; maak(caps(.035, .12), m, str, [Math.cos(h) * .56, Math.sin(h) * .56, 0], null, [0, 0, h - Math.PI / 2]); } spul('zon', g).los = (d, i, f, s, t) => { str.rotation.z = t * .35; str.scale.setScalar(1 + .06 * sin(f, 4)); d.scale.setScalar(s); }; }
  groep.traverse(m => { if (m.isMesh) m.castShadow = !(m.userData.vacht || m.userData.zwerm || m.userData.damp || m.material.transparent || m.material.isMeshBasicMaterial); m.receiveShadow = m.castShadow || !!m.userData.vacht; });

  /* ---------- toestand ---------- */
  let nu = 'rustig', straks = null, t = 0, mk = 1, van = volledig({}), p = van, tijd = 0, vY = 0, vX = 0, vR = 0, tol = 1, lokS = 1, wacht = 0;
  const veer = { h: 0, v: 0 }, blik = { x: 0, y: 0 }, doel = { x: 0, y: 0 }, wind = new V3(), tmp = new V3();
  function kleed(n) { const l = new Set(EMOTIES[n].attr || []); if (!l.has('schoenen') && !l.has('laarzen')) l.add('blootvoets'); for (const k in A) A[k].aan = l.has(k); }

  function toepassen(dt) {
    const e = EMOTIES[nu], f = (t / e.duur) % 1; tijd += dt;
    p = meng(van, volledig(e.houding(f)), zacht(mk));
    if (tol < 1) tol = Math.min(1, tol + dt / .55);
    const s = 1 + p.rek, b = 1 / Math.sqrt(s), draai = p.om + (1 - Math.pow(1 - tol, 3)) * TAU;
    alles.rotation.y = draai; alles.position.x = p.x; const sprongetje = Math.sin(Math.PI * tol) * .22;
    lijf.position.y = .2 + p.y + sprongetje; lijf.rotation.set(p.rx, p.ry, p.rz); lijf.scale.set(b * 1.02, s * .98, b);

    const q = 1 - Math.exp(-dt * 11); blik.x += (doel.x - blik.x) * q; blik.y += (doel.y - blik.y) * q;
    const kx = klem(p.kx + blik.x * p.volgt, -.6, .6), ky = klem(p.ky + blik.y * p.volgt, -.5, .55);
    for (const o of ogen) {
      o.u.kijk.value.set(kx, ky); o.u.pupil.value = p.pup; o.u.lb.value = klem(p.lidB); o.u.lo.value = klem(p.lidO + (o.k < 0 ? p.oL : p.oR)); o.u.ls.value = -p.lidS;
      const r = opLijf(.29 * o.k, Math.min(.84, .625 + p.wy + p.wa * o.k), 1.085); o.wenk.position.copy(r); o.wenk.rotation.set(-Math.asin(klem(r.y / 1.085)) * .85, .3 * o.k, (-.1 + p.wr * -1) * -o.k * -1);
    }
    { const som = (k) => MN.reduce((t, n) => t + (MONDEN[n][k] || 0) * p.mond[n], 0), q = vachten[0].mond; q[0].set(Math.max(.03, som('w')), som('s'), som('d'), som('b')); q[1].set(som('x'), som('y'), som('k'), som('o')); }
    for (const m of mond) MN.forEach((n, i) => { m.morphTargetInfluences[i] = p.mond[n]; });

    // handen veren na, zodat ze los en levend bewegen
    handen.forEach(o => { const n = o.k < 0 ? 'L' : 'R'; tmp.set(p[n + 'x'], p[n + 'y'] + p.y * .8 + sprongetje, p[n + 'z']);
      if (dt > 0) { const st = Math.max(1, Math.ceil(dt / .012)), d = dt / st; for (let i = 0; i < st; i++) { o.v.addScaledVector(tmp.clone().sub(o.pos), 900 * d).multiplyScalar(Math.exp(-36 * d)); o.pos.addScaledVector(o.v, d); } } else o.pos.copy(tmp);
      o.h.position.copy(o.pos); o.h.rotation.set(p[n + 'p'], p[n + 'q'], p[n + 'r']);
      const g = p[n + 'g']; for (const v of o.vingers) { v.a.rotation.x = g * 1.5; v.b.rotation.x = .12 + g * 1.5; v.a.rotation.z = -v.i * .2 * (1 - g); } o.duim.rotation.set(g * .7, 0, o.k * lerp(.95, .1, g)); });
    voeten[0].position.set(-.4, p.yl + sprongetje * .8, .14 + p.zl); voeten[1].position.set(.4, p.yr + sprongetje * .8, .14 + p.zr); voeten[0].rotation.x = -p.pl; voeten[1].rotation.x = -p.pr;

    // krul en vacht zwiepen na
    if (dt > 0) {
      const dR = (p.rz - vR) / dt, dY = (p.y + sprongetje - vY) / dt, dX = (p.x - vX) / dt;
      veer.v += (-150 * (veer.h - p.krul) - 8 * veer.v - dR * 26 + dY * 5) * dt; veer.h = klem(veer.h + veer.v * dt, -.75, .75);
      wind.lerp(tmp.set(klem(dR * .5 - dX * .5, -1.3, 1.3), klem(-dY * .5, -1.4, 1.4), nu === 'hardlopen' ? -.9 : 0), 1 - Math.exp(-dt * 10));
      for (const v of vachten) v.wind.copy(wind).multiplyScalar(1); 
      const lokNu = A.slaapmuts.aan || A.elfmuts.aan || A.bouwhelm.aan ? 0 : A.paraplu.aan ? .62 : p.lok;       // onder een muts verdwijnt de krul
      lokS += (lokNu - lokS) * (1 - Math.exp(-dt * 14));
    } else lokS = p.lok;
    vR = p.rz; vY = p.y + sprongetje; vX = p.x; krul.rotation.set(veer.h * .25, 0, -.06 + veer.h); krul.scale.setScalar(Math.max(.001, lokS)); krul.visible = lokS > .03;

    // spullen ploppen erin en eruit
    wacht -= dt;
    for (const n in A) { const a = A[n];
      if (dt > 0) { if (a.aan) { if (wacht <= 0) { const st = Math.ceil(dt / .012), d = dt / st; for (let i = 0; i < st; i++) { a.v += (260 * (1 - a.s) - 19 * a.v) * d; a.s += a.v * d; } } } else { a.v = 0; a.s *= Math.exp(-dt * 26); if (a.s < .02) a.s = 0; } } else a.s = a.aan ? 1 : 0;
      const z = a.s > .01, sc = Math.max(.001, a.s);
      a.delen.forEach((d, i) => { d.visible = z; if (!z) return; if (a.los) a.los(d, i, f, sc, tijd); else if (!d.userData.zwerm) d.scale.setScalar(a.open ? Math.min(1, sc) : sc); });
      if (z && a.doe) a.doe(f, sc, tijd); }
  }

  const api = {
    groep, delen: { alles, lijf, hart, krul, riem, hoofd: vachten[0] }, get emotie() { return nu; }, get hoogte() { return p.y; },
    zet(naam, direct) {
      if (!EMOTIES[naam]) return; const oud = nu, een = EMOTIES[naam].eenmalig;
      van = { ...p, om: p.om % TAU > Math.PI ? p.om - TAU : p.om }; if (een) { if (!EMOTIES[nu].eenmalig) straks = nu; } else straks = null;
      nu = naam; t = 0; mk = direct ? 1 : 0;
      // andere kleren aan? dan draait hij een rondje
      if (!een && !EMOTIES[oud].eenmalig) { const k = n => (EMOTIES[n].soort === 'klus' ? n : ''); if (k(oud) !== k(naam) && !direct) { tol = 0; wacht = .17; } }
      if (!een) kleed(naam); if (direct) { tol = 1; toepassen(0); }
    },
    kijkNaar(x, y) { doel.x = x; doel.y = y; },
    stap(dt) { dt = Math.min(dt, .05); t += dt; mk += dt / .3; if (EMOTIES[nu].eenmalig && t >= EMOTIES[nu].duur) api.zet(straks || 'rustig'); toepassen(dt); }
  };
  kleed('rustig'); toepassen(0); return api;
}

/* ---------- licht en podium ---------- */
export function maakPodium(renderer) {
  const scene = new THREE.Scene(), st = new THREE.Scene(); st.background = new THREE.Color(0x3a3c46);
  const vlak = (kleur, kracht, pos, maat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...maat), new THREE.MeshBasicMaterial({ color: new THREE.Color(kleur).multiplyScalar(kracht), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); st.add(m); };
  vlak(0xfff4e8, 8, [-4, 5, 5], [4, 4]); vlak(0xffffff, 3, [5, 2, 4], [2, 5]); vlak(0xffe4dc, 5, [0, 4, -6], [8, 3]); vlak(0x8a7f86, 1, [0, -5, 0], [12, 12]);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(st, .03).texture; pm.dispose(); scene.environmentIntensity = .8;
  const zon = new THREE.DirectionalLight(0xfff2e6, 2.5); zon.position.set(-3, 5.5, 4.5); zon.castShadow = true;
  zon.shadow.mapSize.set(1024, 1024); zon.shadow.radius = 7; zon.shadow.blurSamples = 16; zon.shadow.bias = -.0008; zon.shadow.normalBias = .05;
  Object.assign(zon.shadow.camera, { left: -2.8, right: 2.8, top: 3.6, bottom: -2.2, near: 1, far: 14 });
  const rand = new THREE.DirectionalLight(0xffc9b8, 1.9); rand.position.set(3.5, 3, -4); scene.add(zon, rand);
  const vloer = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.ShadowMaterial({ opacity: .3 })); vloer.rotation.x = -Math.PI / 2; vloer.receiveShadow = true; scene.add(vloer);
  return { scene, zon, vloer };
}
export { THREE };

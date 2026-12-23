// Stip Sprint, het beeld: omgevingen, lucht, dingen op straat, deeltjes, brokstukken en de nabewerking (gloed, tempo).
// Stip rent van de camera af. Afstand d = min z, dus een ding op d = 20 staat op z = -20.
const TAU = Math.PI * 2;
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const toeval = (i) => { const x = Math.sin(i * 127.1 + 11.3) * 43758.5; return x - Math.floor(x); };
export const BAAN = 1.95, ZICHT = 96, DAK = 1.9;            // DAK = hoogte van containers en vrachtwagens, daar kun je op rennen

// De route: steeds een andere omgeving. Na de laatste begint hij opnieuw.
export const ZONES = [['straat', 460, 'Woonwijk'], ['bouw', 380, 'Bouwplaats'], ['tunnel', 190, 'Tunnel'], ['stad', 560, 'Neonstad'], ['brug', 420, 'De brug'], ['tunnel', 190, 'Tunnel']];
const ROUTE = ZONES.reduce((s, z) => s + z[1], 0);
export function zoneOp(a) { let r = ((a % ROUTE) + ROUTE) % ROUTE, i = 0; while (r >= ZONES[i][1]) r -= ZONES[i++][1]; return i; }

export function maakWereld(THREE, { r, scene, cam, zon, WINTER, uur }) {
  const G = { bol: new THREE.SphereGeometry(1, 20, 14), doos: new THREE.BoxGeometry(1, 1, 1), rol: new THREE.CylinderGeometry(1, 1, 1, 20), kegel: new THREE.ConeGeometry(1, 1, 20), ring: new THREE.TorusGeometry(1, .3, 8, 20), zes: new THREE.CylinderGeometry(1, 1, 1, 6), boog: new THREE.TorusGeometry(1, .34, 10, 20, Math.PI), kap: new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2), vlak: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) };
  { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(0, 1); s.lineTo(.5, 0); s.closePath(); G.dak = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5); }
  { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const h = i / 10 * TAU + Math.PI / 2, a = i % 2 ? .45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(h) * a, Math.sin(h) * a); } s.closePath(); G.ster = new THREE.ExtrudeGeometry(s, { depth: .3, bevelSize: .06, bevelThickness: .06, bevelSegments: 2 }).translate(0, 0, -.15); }
  { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1, 0); s.lineTo(1, 1); s.closePath(); G.wig = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(-.5, 0, -.5).rotateY(Math.PI / 2); }   // hoog aan de verre kant (-z)

  /* ---------- materialen: de wereld buigt weg met de bocht en de heuvel ---------- */
  const uB = { value: new THREE.Vector2(0, -.0009) };
  const buig = (m, extra) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uB = uB; if (extra) extra(s);
      s.vertexShader = 'uniform vec2 uB;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ float bz = max(0., -mvPosition.z - 9.); mvPosition.xy += uB * bz * bz; gl_Position = projectionMatrix * mvPosition; }');
    };
    if (extra) m.customProgramCacheKey = () => extra.name; else m.customProgramCacheKey = () => 'buig'; return m;
  };
  const mat = (color, meer = {}) => buig(new THREE.MeshLambertMaterial({ color, ...meer })), wit = () => mat(0xffffff);
  const glans = (color, roughness = .5, meer = {}) => buig(new THREE.MeshStandardMaterial({ color, roughness, ...meer }));
  const gloei = (color, kracht = 2.5, meer = {}) => { const m = new THREE.MeshBasicMaterial({ color, ...meer }); m.color.multiplyScalar(kracht); return buig(m); };
  const M = { wit: glans(0xf4f4f0, .45), karton: glans(0xc58a4f, .85), tape: glans(0xe9d3a4, .4), rood: glans(0xe0242c, .35), oranje: glans(0xff6a10, .4), staal: glans(0xaab4bd, .3, { metalness: .8 }), blauw: glans(0x1f62d8, .35), hout: glans(0xb37b40, .75), geel: glans(0xffb800, .35), koffie: glans(0x3a1f10, .2), donker: glans(0x20242e, .5), groen: glans(0x1c8a5c, .4), paars: glans(0x6a3fd0, .4), ruit: glans(0x17222e, .08, { metalness: .4 }), rubber: glans(0x15161a, .8), steen: glans(0xb4492e, .8), beton: glans(0x9aa0a8, .85),
    goud: glans(0xffc22e, .22, { metalness: .6, emissive: 0xff9a00, emissiveIntensity: .75 }), lamp: gloei(0xfff0c0, 4), blauwlicht: gloei(0x39d8ff, 1.8), roodlicht: gloei(0xff2020, 3.5), pijl: gloei(0xffc400, 1.6) };
  const plaat = (n, teken) => { const c = document.createElement('canvas'); c.width = c.height = n; teken(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); return t; };
  const vlek = plaat(64, (k) => { const g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffffff70'); g.addColorStop(1, '#fff0'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); });
  const rond = plaat(64, (k) => { const g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#999'); g.addColorStop(1, '#000'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); });
  const zet = (geo, m, ouder, p, s, rot) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...[].concat(s, s, s).slice(0, 3)); if (rot) o.rotation.set(...rot); ouder.add(o); return o; };

  /* ---------- decor: elk onderdeel is één InstancedMesh. Het schuift mee en is alleen zichtbaar in zijn eigen omgeving ---------- */
  const decor = [], ACHTER = 14;
  function rij(geo, m, lengte, stuks, { zone, schaduw = false, vangt = false } = {}) {     // stuks: [{ x, y, d, s:[..], r, rx, kleur, kracht }]
    if (!stuks.length) return; const mesh = new THREE.InstancedMesh(geo, m, stuks.length), o = new THREE.Object3D(), k = new THREE.Color(); o.rotation.order = 'YXZ';
    stuks.forEach((p, i) => { o.position.set(p.x, p.y, 0); o.scale.set(...p.s); o.rotation.set(p.rx || 0, p.r || 0, p.rz || 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (p.kleur !== undefined) mesh.setColorAt(i, k.set(p.kleur).multiplyScalar(p.kracht || 1)); });
    mesh.frustumCulled = false; mesh.castShadow = schaduw; mesh.receiveShadow = vangt; scene.add(mesh); decor.push({ mesh, lengte, stuks, zone: zone && [].concat(zone) });
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return mesh;
  }
  const L = 120, kant = (fn) => { for (const k of [-1, 1]) fn(k); }, elke = (stap, fn) => { for (let d = 0, i = 0; d < L - .01; d += stap, i++) fn(d, i); };

  // grond
  const ruis = plaat(256, (k, n) => { k.fillStyle = '#9a9a9a'; k.fillRect(0, 0, n, n); for (let i = 0; i < 5200; i++) { const g = 90 + toeval(i) * 130 | 0; k.fillStyle = `rgba(${g},${g},${g},.35)`; k.fillRect(toeval(i + 9000) * n, toeval(i + 19000) * n, 2, 2); } for (let i = 0; i < 26; i++) { const x = toeval(i + 70) * n, b = 5 + toeval(i + 80) * 16, g = k.createLinearGradient(x - b, 0, x + b, 0); g.addColorStop(0, '#6660'); g.addColorStop(.5, '#66666670'); g.addColorStop(1, '#6660'); k.fillStyle = g; k.fillRect(x - b, 0, b * 2, n); } });
  ruis.wrapS = ruis.wrapT = THREE.RepeatWrapping; ruis.repeat.set(1.4, 22);
  const weg = glans(0x3b404e, 1, { roughnessMap: ruis, metalness: 0, envMapIntensity: .35 }), wegdek = new THREE.Mesh(new THREE.PlaneGeometry(BAAN * 3 + .5, 132, 1, 66).rotateX(-Math.PI / 2), weg); wegdek.position.set(0, 0, -52); wegdek.receiveShadow = true; scene.add(wegdek);
  const strepen = [], randen = []; elke(5, (d) => kant((k) => strepen.push({ x: k * BAAN / 2, y: .012, d, s: [.1, 1, 2.2] }))); elke(10, (d) => kant((k) => randen.push({ x: k * (BAAN * 1.5 + .12), y: .014, d, s: [.09, 1, 10] })));
  rij(G.vlak, mat(0xf4f1e6, { emissive: 0x55534a }), L, strepen); rij(G.vlak, mat(0xf4f1e6, { emissive: 0x55534a }), L, randen);
  const bodem = (zone, kleur, stoep, hoog = .16) => { const a = [], b = []; elke(10, (d) => kant((k) => { a.push({ x: k * 45, y: -.1, d, s: [78, .2, 10.02] }); b.push({ x: k * 4.7, y: hoog / 2 - .05, d, s: [2.6, hoog + .1, 10.02] }); })); rij(G.doos, mat(kleur), L, a, { zone, vangt: true }); rij(G.doos, mat(stoep), L, b, { zone, vangt: true }); };
  bodem('straat', WINTER ? 0xdfe9f5 : 0x6cb857, WINTER ? 0xc9d3e2 : 0xcdb48c); bodem('bouw', 0xa98258, 0x8d7355, .06); bodem('stad', 0x2a2d3c, 0x4b5064); bodem('tunnel', 0x30333c, 0x565c68, .3);

  // woonwijk
  { const HUIS = [0xe9b183, 0xd9705a, 0xf0d694, 0x86bcd6, 0xc87440, 0xa9c98c, 0xec9c8c], huizen = [], daken = [], ramen = [], koz = [], deuren = [], schoor = [], stam = [], kruin = [], kruin2 = [], paal = [], arm = [], lampje = [], plas = [], heg = [];
    kant((k) => { for (let i = 0; i < 24; i++) { const q = i + (k > 0 ? 40 : 0), h = 3.4 + toeval(q) * 2, d = i * 5, x = k * 9, voor = x - k * 2.02; if (toeval(q + 5) < .1) continue;
      huizen.push({ x, y: h / 2, d, s: [4, h, 4.6], kleur: HUIS[(i * 3 + (k > 0 ? 2 : 0)) % 7] }); daken.push({ x, y: h, d, s: [4.8, 2.1, 4.5], r: Math.PI / 2, kleur: WINTER ? 0xf2f7ff : [0x9c3b30, 0x4a5160, 0x7d4329][q % 3] }); schoor.push({ x: x + k * .6, y: h + 1.5, d: d - 1.1, s: [.5, 1.4, .5] });
      for (const a of [-1.1, 1.1]) for (const y of [1.2, 2.7, 4.2]) if (!(a > 0 && y < 2) && y < h - .5) { const aan = toeval(q * 7 + a * 3 + y) > .3; ramen.push({ x: voor - k * .03, y, d: d + a, s: [.06, .85, .95], kleur: aan ? 0xffc46a : 0x31425c, kracht: aan ? 1 : .6 }); koz.push({ x: voor, y, d: d + a, s: [.06, 1.02, 1.12] }); }
      deuren.push({ x: voor, y: .85, d: d + 1.1, s: [.12, 1.7, .9], kleur: [0x1f62d8, 0xd81f26, 0x1c8a5c, 0x33363d][q % 4] }); heg.push({ x: k * 6.4, y: .35, d: d - .9, s: [.4, .7, 2.4], kleur: WINTER ? 0xd6e4ee : 0x3f8a45 }); }
      for (let i = 0; i < 10; i++) { const q = i + (k > 0 ? 20 : 0), d = i * 12 + toeval(q) * 4, s = .85 + toeval(q + 9) * .4, x = k * 5.3, g = WINTER ? 0xe6f0f8 : [0x3f9a48, 0x2f8547, 0x5cb04a][q % 3]; stam.push({ x, y: .8 * s, d, s: [.13, 1.6 * s, .13] }); kruin.push({ x, y: 2.1 * s, d, s: [1.05 * s, 1.5 * s, 1.05 * s], kleur: g }); kruin2.push({ x, y: 3 * s, d, s: [.75 * s, 1.3 * s, .75 * s], kleur: g }); }
      for (let i = 0; i < 5; i++) { const d = i * 24 + 8 + (k > 0 ? 12 : 0); paal.push({ x: k * 3.9, y: 2.2, d, s: [.06, 4.4, .06] }); arm.push({ x: k * 3.5, y: 4.4, d, s: [.9, .07, .07] }); lampje.push({ x: k * 3.1, y: 4.3, d, s: [.24, .1, .16] }); plas.push({ x: k * 2.6, y: .02, d, s: [3.6, 1, 9], kleur: 0xffb55a, kracht: .32 }); } });
    const z = { zone: 'straat' }, zs = { zone: 'straat', schaduw: true }; rij(G.doos, wit(), L, huizen, zs); rij(G.dak, wit(), L, daken, zs); rij(G.doos, M.raam = gloei(0xffffff, 1), L, ramen, z); rij(G.doos, mat(0xf4f1ea), L, koz, z); rij(G.doos, wit(), L, deuren, z); rij(G.doos, mat(0x8d5a48), L, schoor, z); rij(G.doos, wit(), L, heg, zs);
    rij(G.rol, mat(0x6b4630), L, stam, zs); rij(WINTER ? G.kegel : G.bol, wit(), L, kruin, zs); rij(WINTER ? G.kegel : G.bol, wit(), L, kruin2, zs); rij(G.rol, M.donker, L, paal, zs); rij(G.doos, M.donker, L, arm, z); rij(G.bol, M.straatlamp = gloei(0xffd08a, 1), L, lampje, z); M.plas = gloei(0xffffff, 1, { map: vlek, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); rij(G.vlak, M.plas, L, plas, z);
    if (WINTER) { const lampen = [], draad = [], KL = [0xff3b30, 0xffc400, 0x2fd36a, 0x38a0ff, 0xff5ad0]; for (let i = 0; i < 6; i++) for (let j = 0; j <= 16; j++) { const f = j / 16 * 2 - 1, y = 4.6 + 1.1 * f * f; lampen.push({ x: f * 6.6, y, d: i * 20 + 4, s: [.1, .13, .1], kleur: KL[(i + j) % 5], kracht: 3.2 }); if (j) draad.push({ x: f * 6.6 - .41, y: y + .06, d: i * 20 + 4, s: [.84, .02, .02], rz: Math.atan2(2.2 * f, 6.6) }); } rij(G.bol, gloei(0xffffff, 1), L, lampen, z); rij(G.doos, M.donker, L, draad, z); }
  }

  // bouwplaats
  { const vloer = [], kolom = [], net = [], mast = [], giek = [], kabel = [], klok = [], hek = [], cont = [], zand = [];
    kant((k) => { for (let i = 0; i < 8; i++) { const q = i + (k > 0 ? 11 : 0), d = i * 15 + 3, x = k * 10.5, n = 2 + (toeval(q) * 4 | 0); for (let e = 0; e <= n; e++) { vloer.push({ x, y: e * 2.6 + .1, d, s: [6, .28, 11] }); if (e < n) for (const a of [-5, 0, 5]) for (const b of [-2.6, 2.6]) kolom.push({ x: x + b, y: e * 2.6 + 1.3, d: d + a, s: [.32, 2.6, .32] }); }
        if (toeval(q + 40) > .45) net.push({ x: x - k * 3.15, y: n * 1.3, d, s: [.05, n * 2.6, 10.6], kleur: [0x1c8a5c, 0xff7a1f, 0x2f6fd6][q % 3] }); cont.push({ x: k * 6.6, y: .9, d: d + 7.4, s: [2, 1.8, 3.6], kleur: [0xe0242c, 0x1f62d8, 0xffb800, 0x1c8a5c][q % 4] }); zand.push({ x: k * 6.4, y: 0, d: d - 3, s: [1.3, 1, 1.8] }); }
      for (let i = 0; i < 2; i++) { const d = i * 60 + (k > 0 ? 36 : 8), x = k * 16; mast.push({ x, y: 11, d, s: [.8, 22, .8] }); giek.push({ x: x - k * 9, y: 21.4, d, s: [30, .7, .7] }); kabel.push({ x: x - k * 19, y: 15, d, s: [.05, 13, .05] }); klok.push({ x, y: 22.4, d, s: [.3, .3, .3] }, { x: x - k * 23.5, y: 21.9, d, s: [.24, .24, .24] }); }
      elke(3, (d, i) => { hek.push({ x: k * 3.75, y: .62, d, s: [.07, .5, 2.8], kleur: i % 2 ? 0xffffff : 0xff4a1f }); }); });
    const z = { zone: 'bouw' }, zs = { zone: 'bouw', schaduw: true }; rij(G.doos, mat(0xa9aeb5), L, vloer, z); rij(G.doos, mat(0x8a9098), L, kolom, zs); rij(G.doos, mat(0xffffff, { transparent: true, opacity: .72 }), L, net, z); rij(G.doos, mat(0xffb800), L, mast, zs); rij(G.doos, mat(0xffb800), L, giek, z); rij(G.doos, M.donker, L, kabel, z); rij(G.bol, M.roodlicht, L, klok, z); rij(G.doos, wit(), L, hek, zs); rij(G.doos, wit(), L, cont, zs); rij(G.kap, mat(0xc79a62), L, zand, zs);
  }

  // neonstad: de ramen van de torens worden in de shader getekend
  { const toren = [], neon = [], bord = [], streek = [], rand = [], NE = [0xff2d78, 0x18d8ff, 0xffb000, 0x8b5bff, 0x2dff9a];
    kant((k) => { for (let i = 0; i < 15; i++) { const q = i + (k > 0 ? 30 : 0), d = i * 8, h = 10 + toeval(q) * 20, x = k * (10.2 + toeval(q + 3) * 1.6), kl = NE[(q * 7) % 5]; toren.push({ x, y: h / 2, d, s: [6.4, h, 7], kleur: [0x2b3350, 0x3a2c54, 0x24404f][q % 3] }); toren.push({ x: k * 24, y: h * .8, d: d + 4, s: [8, h * 1.6, 7.4], kleur: 0x20263e });
        const vx = x - k * 3.45, y = 3.2 + toeval(q + 9) * 3; neon.push({ x: vx, y, d: d - 2, s: [.14, 3.2, .7], kleur: kl, kracht: 2.4 }); bord.push({ x: vx + k * .1, y, d: d - 2, s: [.14, 3.6, 1.1] }); if (i % 2) { neon.push({ x: vx, y: 2.5, d: d + 1.4, s: [.1, .5, 3], kleur: NE[(q * 3 + 1) % 5], kracht: 2.2 }); } rand.push({ x: vx, y: h - .2, d, s: [.1, .14, 7], kleur: kl, kracht: 2.6 }); streek.push({ x: k * 2.4, y: .021, d: d - 2, s: [3.4, 1, 8], kleur: kl, kracht: .55 }); } });
    const torenM = mat(0xffffff); buig(torenM, function toren(s) {
      s.vertexShader = 'varying vec3 vP; varying vec3 vQ; varying float vZ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vP = position * sc; vQ = normal; vZ = instanceMatrix[3].x + sc.y;');
      s.fragmentShader = 'varying vec3 vP; varying vec3 vQ; varying float vZ;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `
        vec2 w = abs(vQ.x) > .5 ? vP.zy : vP.xy; if (abs(vQ.y) < .5) { vec2 c = w / vec2(1.15, 1.25), i = floor(c), f = fract(c); float n = fract(sin(dot(i + floor(vZ * 3.), vec2(12.98, 78.23))) * 43758.5);
        float a = step(.16, f.x) * step(f.x, .84) * step(.2, f.y) * step(f.y, .8); totalEmissiveRadiance += a * (n > .52 ? mix(vec3(1., .62, .25), vec3(.45, .8, 1.), step(.84, n)) * (.5 + n * .8) : vec3(.02, .03, .06)); }`);
    });
    const z = { zone: 'stad' }; rij(G.doos, torenM, L, toren, z); rij(G.doos, gloei(0xffffff, 1), L, neon, z); rij(G.doos, M.donker, L, bord, z); rij(G.doos, gloei(0xffffff, 1), L, rand, z); rij(G.vlak, buig(new THREE.MeshBasicMaterial({ map: vlek, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), L, streek, z);
  }

  // de brug, met water eronder
  { const pyl = [], dwars = [], tui = [], leun = [], spijl = [], dek = [], lamp = [], ver = [];
    kant((k) => { for (let i = 0; i < 2; i++) { const d = i * 60 + 20; pyl.push({ x: k * 4.6, y: 8, d, s: [.7, 24, 1] }); for (let j = 1; j <= 6; j++) for (const a of [-1, 1]) { const dz = j * 4.4, hy = 7 + j * 2, len = Math.hypot(dz, hy); tui.push({ x: k * 4.4, y: hy / 2 + .8, d: d + a * dz / 2, s: [.06, len, .06], rx: a * Math.atan2(dz, hy) }); } lamp.push({ x: k * 4.6, y: 20.4, d, s: [.35, .35, .35] }); }
      elke(5, (d) => { spijl.push({ x: k * 3.9, y: .5, d, s: [.09, 1, .09] }); }); elke(10, (d) => { leun.push({ x: k * 3.9, y: 1, d, s: [.12, .1, 10.02] }, { x: k * 3.9, y: .55, d, s: [.06, .06, 10.02] }); dek.push({ x: k * 3.8, y: -.35, d, s: [1.5, .66, 10.02] }); }); });
    for (let i = 0; i < 2; i++) dwars.push({ x: 0, y: 12, d: i * 60 + 20, s: [9.6, .8, .8] }, { x: 0, y: 19, d: i * 60 + 20, s: [9.6, .8, .8] });
    kant((k) => { for (let i = 0; i < 12; i++) { const h = 4 + toeval(i + (k > 0 ? 60 : 80)) * 12; ver.push({ x: k * (44 + toeval(i + 5) * 14), y: h / 2 - 5, d: i * 10, s: [7, h, 7], kleur: 0x2b3350 }); } });
    const z = { zone: 'brug' }, zs = { zone: 'brug', schaduw: true }; rij(G.doos, mat(0xd8332a), L, pyl, zs); rij(G.doos, mat(0xd8332a), L, dwars, z); rij(G.doos, mat(0xf0f2f5), L, tui, z); rij(G.doos, mat(0xe8ebf0), L, leun, zs); rij(G.doos, mat(0xe8ebf0), L, spijl, zs); rij(G.doos, mat(0x6b717e), L, dek, { zone: 'brug', vangt: true }); rij(G.bol, M.roodlicht, L, lamp, z); rij(G.doos, wit(), L, ver, z);
  }
  const waterU = { tijd: { value: 0 }, af: { value: 0 }, glim: { value: new THREE.Color() } };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(260, 150, 1, 40).rotateX(-Math.PI / 2), buig(new THREE.MeshLambertMaterial({ color: 0x1d5f8c }), function water(s) {
    Object.assign(s.uniforms, { uT: waterU.tijd, uA: waterU.af, uG: waterU.glim }); s.vertexShader = 'varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position.xz;');
    s.fragmentShader = 'varying vec2 vW; uniform float uT, uA; uniform vec3 uG;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'vec2 p = vec2(vW.x, vW.y - uA) * vec2(.35, .9); float g = sin(p.x * 1.7 + uT * 1.3 + sin(p.y * .8)) * sin(p.y * 1.3 - uT * 1.1 + sin(p.x * 1.1)); totalEmissiveRadiance += uG * smoothstep(.55, 1., g);'); }));
  water.position.set(0, -5, -58); scene.add(water);

  // tunnel
  { const seg = new THREE.CylinderGeometry(6.1, 6.1, 1, 28, 1, true).rotateX(Math.PI / 2), ringG = new THREE.TorusGeometry(5.95, .07, 6, 36, Math.PI), wand = [], ringen = [], lijn = [], pl = [], NE = [0x18d8ff, 0xff2d78, 0xffb000];
    elke(10, (d) => wand.push({ x: 0, y: .2, d, s: [1, 1, 10.02] })); elke(8, (d, i) => { ringen.push({ x: 0, y: .2, d, s: [1, 1, 2], kleur: NE[i % 3], kracht: 2.8 }); pl.push({ x: 0, y: .022, d, s: [7, 1, 7], kleur: NE[i % 3], kracht: .3 }); kant((k) => lijn.push({ x: k * 5.4, y: 2.6, d, s: [.08, .1, 4], kleur: 0xfff2d8, kracht: 1.8 })); });
    const z = { zone: 'tunnel' }; rij(seg, mat(0x5a6172, { side: THREE.DoubleSide }), L, wand, z); rij(ringG, gloei(0xffffff, 1), L, ringen, z); rij(G.doos, gloei(0xffffff, 1), L, lijn, z); rij(G.vlak, buig(new THREE.MeshBasicMaterial({ map: vlek, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), L, pl, z); }
  const poort = [0, 1, 2, 3].map(() => { const s = new THREE.Shape(); s.moveTo(-34, -1); s.lineTo(-34, 7); s.lineTo(-20, 13); s.lineTo(-7, 10.5); s.lineTo(8, 12.5); s.lineTo(21, 9); s.lineTo(34, 12); s.lineTo(34, -1); s.lineTo(6, -1); s.lineTo(6, .2); s.absarc(0, .2, 6, 0, Math.PI, false); s.lineTo(-6, -1); s.closePath();
    const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false, curveSegments: 20 }), M.rots = M.rots || mat(WINTER ? 0xb9c4d6 : 0x7b7f78, { side: THREE.DoubleSide })); g.add(m); zet(new THREE.TorusGeometry(6.1, .26, 8, 40, Math.PI), M.geel, g, [0, .2, 1.3], 1); g.visible = false; scene.add(g); return g; });

  /* ---------- lucht: kleurverloop, zon of maan, wolken, sterren en noorderlicht ---------- */
  const lu = { boven: { value: new THREE.Color() }, kim: { value: new THREE.Color() }, zonK: { value: new THREE.Color() }, zonR: { value: new THREE.Vector3(.18, .34, -1).normalize() }, nacht: { value: 0 }, tijd: { value: 0 }, schuin: { value: 0 } };
  const dom = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), new THREE.ShaderMaterial({ uniforms: lu, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 v; uniform vec3 boven, kim, zonK, zonR; uniform float nacht, tijd, schuin;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ return n(p)*.5 + n(p*2.1+3.)*.27 + n(p*4.3+7.)*.15 + n(p*8.7)*.08; }
      void main(){ vec3 d = normalize(v); d.x += schuin; d = normalize(d); float y = max(d.y, 0.); vec3 c = mix(kim, boven, pow(smoothstep(0., .75, y), .62));
        float s = max(dot(d, zonR), 0.); c += zonK * (pow(s, 8.) * .14 + pow(s, 90.) * .3) + zonK * smoothstep(.9972, .9978, s) * 2.2;
        if (y > .01) { vec2 w = d.xz / (y + .16); float k = smoothstep(.5, .82, fb(w * 1.5 + vec2(tijd * .012, 0.))) * smoothstep(.02, .22, y); c = mix(c, kim * 1.15 + zonK * .25 * pow(s, 3.) + .12 * (1. - nacht), k * mix(.85, .45, nacht));
          if (nacht > .02) { vec2 q = d.xy / max(-d.z, .2) * 46.; vec2 i = floor(q); float r = h(i); c += nacht * (1. - k) * step(.955, r) * smoothstep(.34, 0., length(fract(q) - .5 - (vec2(h(i+3.), h(i+8.)) - .5) * .5)) * (1.2 + sin(tijd * 3. + r * 90.) * .7);
            float a = n(vec2(d.x * 5. + tijd * .1, tijd * .06)) * 1.2 + n(vec2(d.x * 22. + tijd * .35, 2.)) * .5, b = y - .3 - .12 * sin(d.x * 4. + tijd * .16); c += nacht * smoothstep(0., .05, b) * exp(-b * 6.5) * a * mix(vec3(.05, 1., .5), vec3(.55, .2, 1.), clamp(b * 3.2, 0., 1.)) * .6; } }
        gl_FragColor = vec4(c, 1.); }` })); dom.renderOrder = -10; dom.frustumCulled = false; scene.add(dom);

  // dag, avond, nacht, ochtend: [boven, kim, zon, zonkracht, hemelkracht, nacht]
  const LUCHT = [[0x1f74d8, 0x9fd2f6, 0xfff0c8, 3.6, .95, 0], [0x35357e, 0xff8a4a, 0xff8a40, 3.2, .8, .25], [0x060a26, 0x2a3f86, 0xb9ccff, 1.7, .95, 1], [0x4a62b8, 0xffb4a4, 0xffb07a, 3, .8, .2]].map(([b, k, z, kr, he, n]) => ({ b: new THREE.Color(b), k: new THREE.Color(k), z: new THREE.Color(z), kr, he, n }));
  const begin = uur < 6 || uur >= 21 ? 2 : uur < 9 ? 3 : uur >= 17 ? 1 : 0, hemel = new THREE.HemisphereLight(0xffffff, 0x7a6e68, 1.4); scene.add(hemel); scene.fog = new THREE.Fog(0xffffff, 42, ZICHT + 4); scene.background = null;
  zon.position.set(-9, 15, 6); zon.target.position.set(0, 0, -11); scene.add(zon.target); Object.assign(zon.shadow.camera, { left: -13, right: 13, top: 17, bottom: -15, near: 1, far: 50 }); zon.shadow.mapSize.set(1024, 1024); zon.shadow.bias = -.0006; zon.shadow.normalBias = .06; zon.shadow.radius = 3; zon.shadow.camera.updateProjectionMatrix();
  scene.environmentIntensity = .5; const bij = new THREE.PointLight(0xffffff, 0, 16, 1.6); bij.position.set(0, 2, 1); scene.add(bij);
  let binnen = 0, neonStad = 0;
  function lucht(af, tijd, dt) {
    const f = begin + af / 900, a = LUCHT[Math.floor(f) % 4], b = LUCHT[(Math.floor(f) + 1) % 4], k = klem((f % 1 - .55) / .45), zn = ZONES[zoneOp(af + 4)][0], kk = 1 - Math.exp(-dt * 4);
    binnen += ((zn === 'tunnel' ? 1 : 0) - binnen) * kk; neonStad += ((zn === 'stad' ? 1 : 0) - neonStad) * kk; const nacht = Math.max(lerp(a.n, b.n, k), neonStad * .55);
    lu.boven.value.lerpColors(a.b, b.b, k).multiplyScalar(1 - neonStad * .55); lu.kim.value.lerpColors(a.k, b.k, k).multiplyScalar(1 - neonStad * .45); lu.zonK.value.lerpColors(a.z, b.z, k); lu.nacht.value = nacht; lu.tijd.value = tijd; lu.schuin.value = -uB.value.x * 60;
    scene.fog.color.copy(lu.kim.value).multiplyScalar(1 - binnen * .75); zon.color.copy(lu.zonK.value); zon.intensity = lerp(a.kr, b.kr, k) * (1 - binnen * .8) * (1 - neonStad * .3); hemel.color.copy(lu.kim.value).lerp(WIT, .45); hemel.intensity = lerp(a.he, b.he, k) * (1 - binnen * .45);
    M.raam.color.setScalar(.75 + nacht * 1.5); M.straatlamp.color.set(0xffd08a).multiplyScalar(.8 + nacht * 4); M.plas.color.setScalar(nacht * 1.1); waterU.tijd.value = tijd; waterU.af.value = af; waterU.glim.value.copy(lu.zonK.value).multiplyScalar(.5);
  }
  const WIT = new THREE.Color(1, 1, 1);

  const vlekM = new THREE.MeshBasicMaterial({ color: 0x05070c, alphaMap: rond, transparent: true, opacity: .62, depthWrite: false }), voet = new THREE.Mesh(G.vlak, vlekM); voet.renderOrder = 2; scene.add(voet);   // zachte schaduw recht onder Stip

  /* ---------- sneeuw, snelheidsstrepen en deeltjes ---------- */
  let sneeuw = null; const NS = 220;
  if (WINTER) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 3), 3)); sneeuw = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, map: vlek, size: .2, transparent: true, opacity: .95, depthWrite: false })); sneeuw.frustumCulled = false; scene.add(sneeuw); }
  const NL = 46, strM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), strs = new THREE.InstancedMesh(G.doos, strM, NL); strs.frustumCulled = false; scene.add(strs);
  const ND = 320, dlM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), ND), dl = Array.from({ length: ND }, () => ({ t: 0 })), o3 = new THREE.Object3D(), kl = new THREE.Color(); dlM.frustumCulled = false; for (let i = 0; i < ND; i++) dlM.setColorAt(i, WIT); scene.add(dlM); let dn = 0;
  // vonk: n deeltjes vanaf een plek. spreid = snelheid, zw = zwaartekracht, mee = beweegt mee met de straat
  function vonk(n, x, y, z, { kleur = 0xffffff, kracht = 1, spreid = 3, op = 2, zw = 9, maat = .07, duur = .6, mee = 0 } = {}) { for (let i = 0; i < n; i++) { const p = dl[dn], h = Math.random() * TAU, s = spreid * (.3 + Math.random() * .7); Object.assign(p, { x, y, z, vx: Math.cos(h) * s, vy: op * (.4 + Math.random()), vz: Math.sin(h) * s + mee, zw, m: maat * (.5 + Math.random()), d: duur * (.6 + Math.random() * .6), t: 0 }); p.t = p.d; dlM.setColorAt(dn, kl.set(kleur).multiplyScalar(kracht)); dn = (dn + 1) % ND; } dlM.instanceColor.needsUpdate = true; }

  function schuif(af, tijd, dt, tempo, turbo) {
    for (const p of decor) { const m = p.mesh.instanceMatrix.array; let iets = false; for (let i = 0; i < p.stuks.length; i++) { const q = p.stuks[i], d = (((q.d - af + ACHTER) % p.lengte) + p.lengte) % p.lengte - ACHTER, zi = !p.zone || p.zone.includes(ZONES[zoneOp(af + d)][0]); m[i * 16 + 14] = -d; m[i * 16 + 13] = zi ? q.y : -900; iets = iets || zi; } p.mesh.visible = iets; if (iets) p.mesh.instanceMatrix.needsUpdate = true; }
    ruis.offset.y = (af / 6) % 1;
    let pi = 0; poort.forEach((g) => { g.visible = false; }); for (let a = Math.floor((af - ACHTER) / ROUTE) * ROUTE; a < af + ZICHT + ROUTE; ) { for (const z of ZONES) { if (z[0] === 'tunnel') for (const e of [a, a + z[1]]) if (e > af - 12 && e < af + ZICHT + 6 && pi < 4) { const g = poort[pi++]; g.visible = true; g.position.z = -(e - af); } a += z[1]; } }
    water.visible = ZONES[zoneOp(af)][0] === 'brug' || ZONES[zoneOp(af + 60)][0] === 'brug' || ZONES[zoneOp(af + 90)][0] === 'brug';
    uB.value.x = Math.sin(af / 210) * .0021 * klem(af / 200) + Math.sin(af / 87) * .0008 * klem(af / 200); uB.value.y = -.0009 + Math.sin(af / 260) * .00055 * klem(af / 200);
    if (sneeuw) { const p = sneeuw.geometry.attributes.position; for (let i = 0; i < NS; i++) p.setXYZ(i, toeval(i) * 20 - 10, 10 - ((tijd * (1.1 + toeval(i + 50)) + toeval(i + 300) * 10) % 10), 6 - (((toeval(i + 600) * 32 - af * .85) % 32) + 32) % 32); p.needsUpdate = true; sneeuw.visible = binnen < .5; }
    const snel = klem((tempo - 21) / 14) * .16 + (turbo ? .3 : 0); strM.opacity = snel; strs.visible = snel > .01; if (strs.visible) { for (let i = 0; i < NL; i++) { const h = toeval(i) * TAU, a = 3.4 + toeval(i + 50) * 4; o3.position.set(Math.cos(h) * a, 2 + Math.abs(Math.sin(h)) * a * .8, 6 - (((toeval(i + 90) * 50 - af * 1.5) % 50) + 50) % 50); o3.rotation.set(0, 0, 0); o3.scale.set(.02, .02, 2.5 + tempo * .06); o3.updateMatrix(); strs.setMatrixAt(i, o3.matrix); } strs.instanceMatrix.needsUpdate = true; }
    for (let i = 0; i < ND; i++) { const p = dl[i]; if (p.t > 0) { p.t -= dt; p.vy -= p.zw * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .04) { p.y = .04; p.vy *= -.45; p.vx *= .7; } o3.position.set(p.x, p.y, p.z); o3.rotation.set(0, 0, 0); o3.scale.setScalar(p.m * klem(p.t / p.d * 1.6)); } else o3.scale.setScalar(0); o3.updateMatrix(); dlM.setMatrixAt(i, o3.matrix); } dlM.instanceMatrix.needsUpdate = true;
    lucht(af, tijd, dt);
  }

  /* ---------- dingen op straat ----------
     l = lengte. wijze: 'spring' (eroverheen), 'duik' (eronderdoor), 'wijk' (andere baan of eropop), 'kogel' (slingert), 'pak' */
  const bel = (g, kleur) => zet(G.bol, buig(new THREE.MeshBasicMaterial({ color: kleur, transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending })), g, [0, 0, 0], .78);
  const zweef = (g, s) => { g.userData.leef = (t) => { s.rotation.y = t * 2.6; s.position.y = .08 * Math.sin(t * 5); }; };
  const wielen = (g, zs) => kant((k) => { for (const z of zs) { zet(G.rol, M.rubber, g, [k * .78, .36, z], [.36, .24, .36], [0, 0, Math.PI / 2]); zet(G.rol, M.staal, g, [k * .9, .36, z], [.17, .04, .17], [0, 0, Math.PI / 2]); } });
  const KLEUR = [M.groen, M.blauw, M.rood, M.paars, M.oranje]; let kn = 0;
  const SOORT = {
    dozen: { wijze: 'spring', l: .9, tot: .85, maak: (g) => { for (const [x, h, a] of [[-.45, .9, .08], [.42, .74, -.14]]) { zet(G.doos, M.karton, g, [x, h / 2, 0], [.84, h, .82], [0, a, 0]); zet(G.doos, M.tape, g, [x, h / 2 + .006, 0], [.16, h, .84], [0, a, 0]); } zet(G.doos, M.karton, g, [-.4, 1.08, .05], [.42, .36, .4], [0, .6, 0]); } },
    kegels: { wijze: 'spring', l: .6, tot: .8, maak: (g) => { for (const x of [-.58, 0, .58]) { zet(G.kegel, M.oranje, g, [x, .5, 0], [.25, .98, .25]); zet(G.rol, M.wit, g, [x, .46, 0], [.165, .15, .165]); zet(G.doos, M.oranje, g, [x, .04, 0], [.54, .08, .54]); } } },
    hek: { wijze: 'spring', l: .3, tot: .95, maak: (g) => { for (const x of [-.75, .75]) { zet(G.doos, M.wit, g, [x, .5, 0], [.12, 1, .12]); zet(G.doos, M.donker, g, [x, .05, 0], [.2, .1, .7]); zet(G.bol, M.roodlicht, g, [x, 1.1, 0], .1); } for (let i = 0; i < 5; i++) zet(G.doos, i % 2 ? M.wit : M.rood, g, [-.7 + i * .35, .72, .02], [.35, .36, .1]); } },
    ton: { wijze: 'spring', l: .9, tot: .8, maak: (g) => { const a = new THREE.Group(); a.position.y = .46; g.add(a); zet(G.rol, M.blauw, a, [0, 0, 0], [.45, 1.5, .45], [0, 0, Math.PI / 2]); for (const x of [-.5, 0, .5]) zet(G.rol, M.staal, a, [x, 0, 0], [.47, .07, .47], [0, 0, Math.PI / 2]); zet(G.doos, M.geel, a, [.25, .42, 0], [.3, .1, .3]); zet(G.doos, M.geel, a, [-.25, -.42, 0], [.3, .1, .3]); g.userData.rol = (t) => { a.rotation.x = t; }; } },
    pakket: { wijze: 'spring', l: .9, tot: .85, maak: (g) => { zet(G.doos, M.karton, g, [0, .46, 0], .92); zet(G.doos, M.rood, g, [0, .46, 0], [.16, .94, .94]); zet(G.doos, M.rood, g, [0, .46, 0], [.94, .94, .16]); } },
    balk: { wijze: 'duik', l: .4, maak: (g) => { for (const x of [-.9, .9]) { zet(G.rol, M.staal, g, [x, 1.35, 0], [.07, 2.7, .07]); zet(G.doos, M.donker, g, [x, .06, 0], [.3, .12, .6]); } zet(G.doos, M.staal, g, [0, 2.62, 0], [1.95, .12, .5]); for (let i = 0; i < 6; i++) zet(G.doos, i % 2 ? M.rubber : M.pijl, g, [-.79 + i * .316, 1.62, .02], [.317, .55, .14]); kant((k) => zet(G.bol, M.roodlicht, g, [k * .9, 2.8, 0], .1)); } },
    buizen: { wijze: 'duik', l: 1.2, maak: (g) => { for (const x of [-.95, .95]) zet(G.doos, M.geel, g, [x, 1.4, 0], [.12, 2.8, .3]); zet(G.doos, M.geel, g, [0, 2.75, 0], [2, .14, .3]); for (const [y, x] of [[1.5, -.3], [1.5, .3], [1.5, .75], [1.5, -.75], [1.85, 0], [1.85, .5], [1.85, -.5]]) zet(G.rol, M.staal, g, [x, y, 0], [.2, 1.8, .2], [Math.PI / 2, 0, 0]); kant((k) => zet(G.doos, M.rubber, g, [k * .5, 2.3, 0], [.03, .9, .03])); } },
    container: { wijze: 'wijk', l: 7, dak: DAK, maak: (g) => { const m = KLEUR[kn++ % 5]; zet(G.doos, m, g, [0, .97, 0], [1.74, 1.7, 6.96]); for (const y of [.12, 1.84]) zet(G.doos, m, g, [0, y, 0], [1.84, .14, 7]); kant((k) => { for (let i = 0; i < 9; i++) zet(G.doos, m, g, [k * .89, .97, -3 + i * .75], [.06, 1.6, .3]); zet(G.rol, M.staal, g, [k * .22, .97, 3.52], [.03, 1.55, .03]); }); zet(G.doos, M.wit, g, [-.48, 1.35, 3.49], [.5, .3, .03]); zet(G.doos, M.pijl, g, [0, .24, 3.52], [1.7, .08, .03]); } },
    vracht: { wijze: 'wijk', l: 8, dak: DAK, maak: (g) => { zet(G.doos, M.wit, g, [0, 1.2, -1], [1.76, 1.4, 6]); kant((k) => { zet(G.doos, M.rood, g, [k * .885, 1.2, -1], [.02, .5, 5.9]); zet(G.bol, M.lamp, g, [k * .58, .72, 3.96], [.17, .13, .08]); zet(G.bol, M.pijl, g, [k * .75, 1.82, 3.4], .07); }); zet(G.doos, M.rood, g, [0, 1.12, 3.05], [1.7, 1.5, 1.8]); zet(G.doos, M.ruit, g, [0, 1.42, 3.95], [1.5, .55, .06]); zet(G.doos, M.donker, g, [0, .45, 3.95], [1.7, .3, .12]); zet(G.doos, M.donker, g, [0, .45, 0], [1.3, .2, 7.4]); wielen(g, [-3.2, -2.3, 2.9]); } },
    oprit: { wijze: 'wijk', l: 3.6, dak: DAK, helling: true, maak: (g) => { zet(G.wig, M.hout, g, [0, 0, 0], [1.75, DAK, 3.6]); const h = Math.atan2(DAK, 3.6); for (let i = 0; i < 3; i++) for (const k of [-1, 1]) zet(G.doos, M.pijl, g, [k * .3, DAK * (.24 + i * .27) + .03, 1.8 - 3.6 * (.24 + i * .27)], [.62, .03, .16], [h, k * .65, 0]); } },
    stenen: { wijze: 'wijk', l: 1.3, dak: 9, maak: (g) => { zet(G.doos, M.hout, g, [0, .1, 0], [1.65, .16, 1.25]); for (let y = 0; y < 6; y++) for (let x = 0; x < 3; x++) zet(G.doos, (x + y) % 3 ? M.steen : M.oranje, g, [-.52 + x * .52 + (y % 2 ? .03 : -.03), .38 + y * .4, 0], [.5, .38, 1.15]); } },
    kogel: { wijze: 'kogel', l: .5, maak: (g) => { kant((k) => zet(G.doos, M.geel, g, [k * 3.35, 3.75, 0], [.3, 7.5, .3])); zet(G.doos, M.geel, g, [0, 7.4, 0], [7, .4, .4]); const p = new THREE.Group(); p.position.y = 7.2; g.add(p); zet(G.rol, M.staal, p, [0, -2.6, 0], [.05, 5.2, .05]); zet(G.bol, M.donker, p, [0, -6, 0], .92); zet(G.ring, M.staal, p, [0, -5.02, 0], [.16, .16, .16]); zet(G.rol, M.pijl, p, [0, -6, 0], [.935, .16, .935]); g.userData.zwaai = (x) => { p.rotation.z = Math.asin(klem(x / 6, -1, 1)); }; } },
    sleutel: { wijze: 'pak', maak: (g) => { const s = new THREE.Group(); g.add(s); zet(G.ring, M.goud, s, [0, .2, 0], [.18, .18, .22]); zet(G.doos, M.goud, s, [0, -.14, 0], [.1, .42, .1]); zet(G.doos, M.goud, s, [.1, -.31, 0], [.17, .09, .1]); zet(G.doos, M.goud, s, [.08, -.16, 0], [.13, .09, .1]); g.userData.leef = (t) => { s.rotation.y = t * 3.6; }; } },
    koffie: { wijze: 'pak', maak: (g) => { const s = new THREE.Group(); g.add(s); bel(g, 0xff8a30); zet(G.rol, M.wit, s, [0, 0, 0], [.27, .46, .27]); zet(G.rol, M.koffie, s, [0, .225, 0], [.22, .03, .22]); zet(G.ring, M.wit, s, [.3, 0, 0], [.13, .13, .16]); zet(G.rol, M.rood, s, [0, -.02, 0], [.275, .12, .275]); zweef(g, s); } },
    magneet: { wijze: 'pak', maak: (g) => { const s = new THREE.Group(); g.add(s); bel(g, 0xff3040); zet(G.boog, M.rood, s, [0, .06, 0], [.27, .27, .3]); for (const x of [-.27, .27]) { zet(G.rol, M.rood, s, [x, -.03, 0], [.092, .2, .092]); zet(G.rol, M.staal, s, [x, -.2, 0], [.094, .16, .094]); } zweef(g, s); } },
    schild: { wijze: 'pak', maak: (g) => { const s = new THREE.Group(); g.add(s); bel(g, 0x39d8ff); zet(G.zes, M.staal, s, [0, 0, 0], [.36, .1, .36], [Math.PI / 2, 0, 0]); zet(G.zes, M.blauwlicht, s, [0, 0, 0], [.27, .13, .27], [Math.PI / 2, 0, 0]); zweef(g, s); } },
    dubbel: { wijze: 'pak', maak: (g) => { const s = new THREE.Group(); g.add(s); bel(g, 0x8a5cff); zet(G.ster, M.goud, s, [0, 0, 0], .38); zweef(g, s); } }
  };
  const vrij = {};
  // Losse onderdelen met hetzelfde materiaal samenvoegen tot één, dat scheelt veel tekenwerk. De losse blijven klaar voor als het breekt.
  function voeg(g, bewaar) {
    const per = new Map(); g.children.forEach((o) => { if (o.isGroup) voeg(o, false); else if (o.isMesh && !o.userData.rotor) per.set(o.material, [...(per.get(o.material) || []), o]); });
    for (const [m, l] of per) { const delen = l.map((o) => { o.updateMatrix(); const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); return q.applyMatrix4(o.matrix); }), geo = new THREE.BufferGeometry();
      for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(delen.reduce((t, q) => t + q.attributes.position.count * k, 0)); let i = 0; for (const q of delen) { a.set(q.attributes[n].array, i); i += q.attributes.position.count * k; } geo.setAttribute(n, new THREE.BufferAttribute(a, k)); }
      delen.forEach((q) => q.dispose()); const h = new THREE.Mesh(geo, m); h.userData.heel = true; l.forEach((o) => { if (bewaar) o.visible = false; else g.remove(o); }); g.add(h); }
  }
  const gebouwd = {};
  function maakDing(soort) { if (gebouwd[soort] && soort !== 'container') { const k = gebouwd[soort], g = k.clone(); for (const n of ['leef', 'rol', 'zwaai']) if (k.userData[n]) { g.clear(); SOORT[soort].maak(g); voeg(g, true); break; } klaarzetten(g, soort); return g; }
    const g = gebouwd[soort] = new THREE.Group(); SOORT[soort].maak(g); voeg(g, true); klaarzetten(g, soort); return g; }
  function klaarzetten(g, soort) { const pak = SOORT[soort].wijze === 'pak'; g.traverse((o) => { if (o.isMesh && !o.material.transparent && !pak) { o.castShadow = true; o.receiveShadow = true; } }); g.children.forEach((o) => { o.userData.o = [o.position.clone(), o.quaternion.clone()]; }); scene.add(g); }
  function haal(soort) { const l = vrij[soort] = vrij[soort] || []; const g = l.pop() || maakDing(soort); g.visible = true; g.rotation.set(0, 0, 0); return g; }
  function terug(d) { d.g.visible = false; if (d.brok) d.g.children.forEach((o) => { if (!o.isGroup) o.visible = !!o.userData.heel; o.position.copy(o.userData.o[0]); o.quaternion.copy(o.userData.o[1]); }); vrij[d.soort].push(d.g); }
  for (const s in SOORT) { const g = maakDing(s); g.visible = false; (vrij[s] = vrij[s] || []).push(g); }    // alvast klaar, dan hapert het niet onderweg

  // Brokstukken: elk onderdeel vliegt los weg, valt, stuitert en rolt uit
  function breek(d, kracht, zij) { d.g.children.forEach((o) => { o.visible = !o.userData.heel; }); d.brok = d.g.children.filter((o) => !o.userData.heel).map((o) => ({ o, vx: zij * (2 + Math.random() * 5) + (Math.random() - .5) * 6 + o.position.x * 3, vy: 3 + Math.random() * kracht * .32, vz: -kracht * (.7 + Math.random() * .8), dx: (Math.random() - .5) * 14, dz: (Math.random() - .5) * 14, m: Math.min(.5, Math.min(o.scale.x, o.scale.y, o.scale.z) * .5) })); }
  const as = new THREE.Vector3(), dq = new THREE.Quaternion();
  function brokStap(d, dt) { for (const b of d.brok) { const p = b.o.position; b.vy -= 26 * dt; p.x += b.vx * dt; p.y += b.vy * dt; p.z += b.vz * dt; if (p.y + d.g.position.y < b.m) { p.y = b.m - d.g.position.y; if (b.vy < -1.5) { b.vy *= -.42; b.dx *= .7; b.dz *= .7; } else b.vy = 0; const w = Math.exp(-dt * 5); b.vx *= w; b.vz *= w; b.dx *= w; b.dz *= w; } as.set(b.dx, 0, b.dz); const h = as.length() * dt; if (h > 1e-4) b.o.quaternion.premultiply(dq.setFromAxisAngle(as.normalize(), h)); } }

  // de boze pakketdrone, en de rode ringen waar een pakje valt
  const drone = new THREE.Group(); { zet(G.bol, M.donker, drone, [0, 0, 0], [.75, .34, .75]); zet(G.bol, M.roodlicht, drone, [0, -.02, .62], [.2, .17, .16]); kant((k) => { zet(G.doos, M.rood, drone, [k * .3, .27, .52], [.42, .09, .1], [0, 0, k * .4]); for (const z of [-1, 1]) { zet(G.doos, M.staal, drone, [k * .75, .1, z * .7], [1, .08, .1], [0, -k * z * .75, 0]); zet(G.rol, M.donker, drone, [k * 1.15, .16, z * 1.05], [.09, .2, .09]); const ro = zet(G.doos, M.staal, drone, [k * 1.15, .28, z * 1.05], [1.15, .02, .1]); ro.userData.rotor = k * z; zet(G.bol, k > 0 ? M.pijl : M.roodlicht, drone, [k * 1.15, .02, z * 1.05], .07); } }); voeg(drone, false); drone.visible = false; drone.scale.setScalar(1.15); scene.add(drone); }
  const ringM = gloei(0xff2020, 2.6, { transparent: true, opacity: .85, depthWrite: false }), ringen = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.55, .72, 28).rotateX(-Math.PI / 2), ringM); m.visible = false; scene.add(m); return m; });

  /* ---------- nabewerking: gloed, uitwaaieren bij snelheid, tint ---------- */
  const doek = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), dScene = new THREE.Scene(), dCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); doek.frustumCulled = false; dScene.add(doek);
  const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', sm = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
  const helder = sm({ t: { value: null }, p: { value: new THREE.Vector2() } }, 'varying vec2 u; uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 a = min(texture2D(t, u + p * vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.)).rgb, 9.); float h = max(a.r, max(a.g, a.b)); c += a * smoothstep(1.15, 2.4, h); } gl_FragColor = vec4(c * .25, 1.); }');
  const waas = sm({ t: { value: null }, p: { value: new THREE.Vector2() } }, 'varying vec2 u; uniform sampler2D t; uniform vec2 p; void main(){ gl_FragColor = vec4(texture2D(t, u).rgb * .227 + (texture2D(t, u + p * 1.385).rgb + texture2D(t, u - p * 1.385).rgb) * .316 + (texture2D(t, u + p * 3.23).rgb + texture2D(t, u - p * 3.23).rgb) * .0703, 1.); }');
  const eind = sm({ t: { value: null }, a: { value: null }, b: { value: null }, snel: { value: 0 }, flits: { value: 0 }, grijs: { value: 0 } }, `varying vec2 u; uniform sampler2D t, a, b; uniform float snel, flits, grijs;
    vec3 toon(vec3 c){ c *= .8; return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); }
    void main(){ vec2 m = u - vec2(.5, .56); float w = dot(m, m); vec3 c = texture2D(t, u).rgb; if (snel > .01) { vec3 s = c; for (int i = 1; i < 7; i++) s += texture2D(t, u - m * w * snel * float(i) * .055).rgb; c = mix(c, s / 7., min(1., w * 9.)); c.r = mix(c.r, texture2D(t, u - m * w * snel * .09).r, .7); }
      c += texture2D(a, u).rgb * .55 + texture2D(b, u).rgb * .45; c = toon(c); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.24 - grijs); c *= 1. - w * .62; c = mix(c, vec3(1., .12, .1), flits * (.25 + w));
      c = mix(c * 12.92, 1.055 * pow(max(c, .0031308), vec3(.41666)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.98, 78.2))) * 43758.5) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`);
  const type = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType, rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false, ...o });
  const vol = rt({ depthBuffer: true, samples: 4 }), a1 = rt(), a2 = rt(), b1 = rt(), b2 = rt(); let mooi = true;
  function maat(b, h, ratio) { const w = Math.round(b * ratio), v = Math.round(h * ratio); vol.setSize(w, v); const q = [w >> 2, v >> 2], z = [w >> 4, v >> 4]; a1.setSize(...q); a2.setSize(...q); b1.setSize(...z); b2.setSize(...z); }
  const pas = (m, van, naar, px, py) => { m.uniforms.t.value = van.texture; if (m.uniforms.p) m.uniforms.p.value.set(px / van.width, py / van.height); doek.material = m; r.setRenderTarget(naar); r.render(dScene, dCam); };
  function teken({ snel = 0, flits = 0, grijs = 0 } = {}) {
    dom.position.copy(cam.position);
    if (!mooi) { r.setRenderTarget(null); r.render(scene, cam); return; }
    r.setRenderTarget(vol); r.render(scene, cam);
    pas(helder, vol, a1, 1, 1); pas(waas, a1, a2, 1, 0); pas(waas, a2, a1, 0, 1); pas(waas, a1, a2, 2, 0); pas(waas, a2, a1, 0, 2); pas(waas, a1, b1, 2, 0); pas(waas, b1, b2, 0, 1); pas(waas, b2, b1, 1.6, 0); pas(waas, b1, b2, 0, 1.6);
    Object.assign(eind.uniforms.snel, { value: snel }); eind.uniforms.flits.value = flits; eind.uniforms.grijs.value = grijs; eind.uniforms.a.value = a1.texture; eind.uniforms.b.value = b2.texture; pas(eind, vol, null);
  }
  // kwaliteit 3 = alles, 2 = minder scherp, 1 = zonder gloed, 0 = ook zonder schaduw
  function kwaliteit(k) { mooi = k >= 2; zon.castShadow = k >= 1; r.shadowMap.enabled = k >= 1; scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); }); }
  const opruimen = () => { [vol, a1, a2, b1, b2, helder, waas, eind, ruis, vlek, rond, doek.geometry].forEach((x) => x.dispose()); Object.values(G).forEach((x) => x.dispose()); };
  return { SOORT, voeg, haal, terug, schuif, breek, brokStap, vonk, voet, drone, ringen, bij, teken, maat, kwaliteit, opruimen };
}

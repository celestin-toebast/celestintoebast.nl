// Zork, het ruimtewezen: brutale racepiloot met drie ogen. Vorm in fig-zork-lijf.js (gegenereerd), motor in figuur.js.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-zork-lijf.js'), haal('./figuur.js')]);
// 0 huid [kleur, buik, stippen], 1 tand, 2 romp 3 mouw 4 pijp van het pak [wit, kleurvlak, bies], 5 oog, 6 embleem [nacht, planeet, ring], 7 metaal, 8 gloed, 9 donker, 10 laars, 11 kleurvlak, 12 rubber, 13 tong, 15 wenkbrauw
export const LAK = {
  gifgroen: ['Gifgroen', 0, 0x9ae01c, {}],
  oranje: ['Oranje', 100, 0xff9428, { 0: [0xfa8010, 0xffdc88, 0xfff090], 15: [0xa03c04] }],
  blauw: ['Blauw', 150, 0x30a8ff, { 0: [0x1c98f4, 0xb4ecff, 0x90ffe8], 15: [0x0a3c90] }],
  roze: ['Roze', 200, 0xff70bc, { 0: [0xf850a8, 0xffd4e4, 0xfff080], 15: [0x981c60] }],
  komeet: ['Komeet', 350, 0x7050e0, { 0: [0x6440dc, 0xb8a0ff, 0x50ffc0], 15: [0x28107c] }]
};
export const ONDERDELEN = {
  huid: { naam: 'Kleur', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  pak: { naam: 'Pak', kleur: true, keuzes: { oranje: ['Oranje', 0, 0xff6a10], rood: ['Rood', 50, 0xe41c28], blauw: ['Blauw', 50, 0x1c68f0], paars: ['Paars', 100, 0x8038e0], zwart: ['Zwart', 150, 0x2a2c38] } },
  gloed: { naam: 'Licht', kleur: true, keuzes: { cyaan: ['Cyaan', 0, 0x20e0ff], roze: ['Roze', 100, 0xff40b0], geel: ['Geel', 100, 0xffd020], groen: ['Groen', 150, 0x50ff50] } },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { paars: ['Paars', 0, 0x9a3cff], rood: ['Rood', 100, 0xf02c20], blauw: ['Blauw', 100, 0x1890f0], goud: ['Goud', 150, 0xf0a810] } }
};
const GLSL = `
  // een paar grote lichtgevende stippen op kruin, achterhoofd en sprieten: in elk vakje van een scheef rooster zit een bol, de huid snijdt die tot een rondje
  if (mi == 0) { mat3 dr = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6); float dicht = (1. - vT) * smoothstep(.13, .02, vR.z) * step(1., vR.y); vec3 q = dr * vR * 8.5 + 3.7, c = floor(q), f = q - c - .5; float r1 = hs(c + 1.7), R = .20 + .20 * r1; f -= (vec3(hs(c + 3.1), hs(c + 5.3), hs(c + 9.7)) - .5) * (.96 - 2. * R);
    float s = smoothstep(1., .86, length(f) / R) * dicht; K = mix(K, uC[mi], s * .85); licht += .04 + .22 * s; }
  if (mi == 5) licht += .10; if (mi == 10) licht += .06;
  // racepak: grote vlakken wit en kleur
  if (mi >= 2 && mi <= 4) { vec3 wv = K / max(uA[mi], vec3(.01)); float v = 9.;
    if (mi == 2) v = min(1.105 + .30 * p.x - p.y, (abs(atan(p.x, p.z) - 1.62) - .50) * .19 + .2 * smoothstep(1.02, 1.09, p.y) * step(p.z, 0.)); if (mi == 3) v = 1.04 + .25 * (p.x - .2) - p.y;
    float e = abs(v); K = mix(uA[mi], uB[mi], smoothstep(.002, -.002, v)) * wv; K *= .86 + .14 * smoothstep(.0, .008, e); licht += .06; }
  // embleem: planeet met een ring en drie sterren (de drie ogen)
  if (mi == 6) { vec2 q = (vR.xy - vec2(0., 1.020)) / .115, w = vec2(q.x * .92 + q.y * .39, q.y * .92 - q.x * .39); float pl = length(q - vec2(0., -.10)), wy = w.y + .10; w.y = wy; float ring = abs(length(w * vec2(1., 3.4)) - .70); K = uA[mi]; K = mix(K, uB[mi], smoothstep(.45, .42, pl)); K = mix(K, uB[mi] * 1.25 + .06, smoothstep(.45, .42, pl) * smoothstep(.02, .05, wy - .12));
    if (!(pl < .44 && wy > 0.)) K = mix(K, uC[mi], smoothstep(.13, .10, ring)); for (int i = 0; i < 3; i++) { vec2 z = abs(q - vec2(float(i) * .34 - .34, .66 - .10 * abs(float(i) - 1.))); K = mix(K, vec3(1., .80, .15), smoothstep(.13, .11, z.x + z.y + 1.5 * min(z.x, z.y))); }
    K = mix(K, uC[mi], smoothstep(.85, .88, length(q))); }
  if (mi == 8) { float n = vn(vec3(vR.x * 40., vR.y * 30. - uTijd * 1.4, vR.z * 40.)); K = mix(K, vec3(1.), .22 * smoothstep(.45, .8, n)); licht += .25 * n; }
`;
const KLEM = (x, a, b) => Math.min(b, Math.max(a, x));
export const maak = (THREE) => {
  // elke spriet is een veer: [hoek voor, snelheid, hoek opzij, snelheid]
  const veer = { L: [0, 0, 0, 0], R: [0, 0, 0, 0] };
  const los = ({ bij, t, dt, S, waai, krul, zij, sin }) => {
    const h = Math.min(dt, .04) / 3;
    for (const z of 'LR') {
      const s = z === 'L' ? 1 : -1, v = veer[z], dx = krul * 1.1 - bij.hoofd.rotation.x * .35 - waai * .7 + (S === 'sip' ? .75 : 0) + .05 * sin(t * 2.3 + s), dz = zij * 1.4 - bij.hoofd.rotation.z * .8 - s * (S === 'sip' ? .25 : S === 'juich' ? -.10 : 0) + .05 * sin(t * 1.7 + s * 2);
      for (let i = 0; i < 3; i++) { v[1] += (-120 * (v[0] - dx) - 5 * v[1]) * h; v[0] = KLEM(v[0] + v[1] * h, -1.2, 1.2); v[3] += (-105 * (v[2] - dz) - 5 * v[3]) * h; v[2] = KLEM(v[2] + v[3] * h, -1, 1); }
      bij['spriet' + z].rotation.set(v[0] * .35, 0, v[2] * .35); bij['spriet2' + z].rotation.set(v[0] * .55, 0, v[2] * .55); bij['spriet3' + z].rotation.set(v[0] * .45, 0, v[2] * .45);
    }
  };
  return maakFiguur(THREE, LIJF, {
    id: 'zork', LAK, ONDERDELEN, los, glsl: GLSL, ouder: { spriet: 'hoofd', spriet2: 'spriet', spriet3: 'spriet2' }, dubbel: ['spriet', 'spriet2', 'spriet3'],
    kleurVan: { pak: [[2, 'uB'], [3, 'uB'], [4, 'uB'], [11, 'uA'], [6, 'uB']], gloed: [[8, 'uA']], ogen: [[5, 'uA']] },
    stof: {
      0: { k: [0x8ede10, 0xe6fa98, 0xf8ff90], ruw: .38, lak: .4 }, 1: { k: [0xfffcf0], ruw: .25, lak: .7, gloed: .12 }, 2: { soort: 'stof', k: [0xfaf6ee, 0xff6a10], ruw: .7, maat: .8, sterk: .3 }, 3: { soort: 'stof', k: [0xfaf6ee, 0xff6a10], ruw: .7, maat: .8, sterk: .3 }, 4: { soort: 'stof', k: [0xfaf6ee, 0xff6a10], ruw: .7, maat: .8, sterk: .3 },
      5: { soort: 'oog', k: [0x9a3cff, 0xfffef8], ruw: .06, lak: 1 }, 6: { k: [0x182058, 0xff6a10, 0xffffff], ruw: .4, lak: .5 }, 7: { soort: 'metaal', k: [0xd8e0ec], ruw: .28, metaal: .8, sterk: .4 }, 8: { k: [0x20e0ff], ruw: .2, lak: .8, gloed: .34 }, 9: { k: [0x480c34], ruw: .5 },
      10: { soort: 'leer', k: [0xf4f4f6], ruw: .45, lak: .3, sterk: .3 }, 11: { k: [0xff6a10], ruw: .5, lak: .25 }, 12: { k: [0x343a58], ruw: .7 }, 13: { k: [0xff5c9c], ruw: .3, lak: .6, gloed: .10 }, 15: { k: [0x2c6c10], ruw: .5, lak: .2 }
    },
    oog: [.2442, 1.6705, .1815], oog2: [0, 1.764, .220], pupil: [1.1, .38, .68, .12], lid: .108, kopMaat: 1, benen: [.285, .290], beenWijd: .05, wijd: .14, duikY: .40,
    grond: [['voet', 0, -.124, -.155], ['voet', 0, -.124, .315], ['knie', 0, -.03, .06]],
    krul: { y: .580, z: -.06, s: .43, rx: 0 }, hoed: { y: .51, z: -.14, s: 2.05, diep: .5 },
    houdingen: {
      // handen in de zij, duimen achter de riem, wiebelend van het ene op het andere been
      wacht: ({ t, bw, sin }) => { const a = sin(t * 2.4), k = sin(t * 1.2), q = sin(t * .5); return { op: 0, heup: [-.03, .06 * k, .075 * k], borst: [.06 + .014 * a, -.05 * k, -.12 * k], hals: [.10, 0, .03 * k], hoofd: [-.08 - .02 * a, -.05 + .20 * q, .08 * k + .05], L: [.81, .54 - .05 * k, -.76, -1.52], R: [.81, .54 + .05 * k, -.76, -1.52], hv: [-.36 + .06 * a, .48, -.36 - .06 * a, .48], bL: [-.10, bw + .05, .14 - .10 * k, 0], bR: [-.10, bw + .05, .14 + .10 * k, 0], kijk: [q * .18, 0] }; },
      // zwaait met een slappe lange arm en zijn heup opzij
      hallo: ({ t, bw, sin }) => { const z = sin(t * 9), k = sin(t * 2.2); return { op: 0, heup: [-.02, .10, .09], borst: [.03, -.05, -.16], hals: [.06, 0, .05], hoofd: [-.10, 0, .14 + .04 * k], L: [.81, .54, -.76, -1.52], R: [-.30, 2.15, 0, -.70 + .38 * z], hv: [-.36, .48, -.1, .35 + .30 * z], bL: [-.06, bw + .02, .06, 0], bR: [-.16, bw + .10, .26, .04] }; },
      sip: ({ t, w, bw, sin }) => ({ op: 0, heup: [.04, 0, .03], borst: [.24 + .02 * sin(t * 2), .06, 0], hals: [.12, 0, 0], hoofd: [.10 + .02 * sin(t * 2), -.05 + .06 * sin(t * .9), .12], L: [-.22, w, -.3, -.12], R: [-.26, w, -.3, -.16], hv: [.2, 0, .2, 0], bL: [-.10, bw, .16, 0], bR: [.03, bw, .10, 0], kijk: [0, -.16] }),
      salto: ({ w, bw, H }) => ({ y: H + .08, heup: [.35, 0, 0], borst: [.55, 0, 0], hals: [.05, 0, 0], hoofd: [-.10, 0, 0], L: [-1.0, w, -.3, -1.2], R: [-1.0, w, -.3, -1.2], bL: [-1.6, .03 + bw, 2.1, .5], bR: [-1.6, .03 + bw, 2.1, .5] }),
      duik: ({ t, w, sin }) => ({ y: .40 + .015 * sin(t * 9), heup: [1.46, 0, .06 * sin(t * 6)], borst: [-.12, 0, 0], hals: [-.50, 0, 0], hoofd: [-.68, .06 * sin(t * 5), 0], L: [.25, w + .25, 0, -.2], R: [.25, w + .25, 0, -.2], bL: [1.5 + .06 * sin(t * 15), .02, .12, 2.6], bR: [1.5 - .06 * sin(t * 15), .02, .12, 2.6] }),
      // springt met de armen in een V en schopt om en om een been weg
      juich: ({ t, bw, sin, max, lerp, TAU }) => { const n = t * 1.35, f = n % 1, om = Math.floor(n) % 2, j = max(0, sin(f * TAU)), b = max(0, -sin(f * TAU)), kick = [-.95 * j - .1, bw + .10, .35 * j + .1, .1], sta = [.25 * j - .3 * b, bw, .6 * b + 1.1 * j, 1.1 * j]; return { op: .28 * j, heup: [.06 * b, .15 * sin(t * 4.2), 0], borst: [.12 * b - .16 * j, .12 * sin(t * 4.2), 0], hals: [.05, 0, 0], hoofd: [-.20 * j, 0, .10 * sin(t * 4.2)], L: [-.25, lerp(1.95, 2.60, j), 0, lerp(-.75, -.15, j)], R: [-.25, lerp(1.95, 2.60, j), 0, lerp(-.75, -.15, j)], hv: [-.2, .55, -.2, .55], bL: om ? kick : sta, bR: om ? sta : kick }; }
    }
  });
};

// Nefri, de kattenkoningin: nachtblauwe vacht met gouden strepen, reuzenoren met ringen, een kraag vol stenen en een wit gewaad van losse panden.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-nefri-lijf.js'), haal('./figuur.js')]);
// stoffen: 0 vacht, 1 goud, 2 kraag, 3 linnen, 4 tand, 5 oog, 6 roze, 7 pand, 8 steen, 9 zwart, 10 nagel, 11 snorhaar
export const LAK = {
  nacht: ['Nacht', 0, 0x26398a, {}],
  zand: ['Woestijn', 150, 0xd09a58, { 0: [0xdc9c50, 0xffecc8, 0xf0a0a0] }],
  sneeuw: ['Sneeuwkat', 200, 0xe8ecf4, { 0: [0xdfe5f0, 0xffffff, 0xf0a4b4] }],
  smaragd: ['Smaragd', 300, 0x0f7a62, { 0: [0x12806a, 0x5cd0a8, 0xf0a878] }],
  robijn: ['Robijn', 400, 0x8c1430, { 0: [0xa81c3c, 0xf07080, 0xffb868] }]
};
export const ONDERDELEN = {
  huid: { naam: 'Vacht', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { turquoise: ['Turquoise', 0, 0x18e0d0], goud: ['Goud', 100, 0xffc020], paars: ['Paars', 100, 0xb060ff], groen: ['Groen', 100, 0x70e040] } },
  gewaad: { naam: 'Gewaad', kleur: true, keuzes: { wit: ['Wit', 0, 0xf6f0e2], paars: ['Purper', 100, 0x5a2090], rood: ['Rood', 100, 0xb01c30], zwart: ['Zwart', 150, 0x17171f], blauw: ['Nijlblauw', 150, 0x1460a8] } },
  stenen: { naam: 'Stenen', kleur: true, keuzes: { turquoise: ['Turquoise', 0, 0x10b8b0], rood: ['Robijn', 100, 0xe02040], groen: ['Smaragd', 100, 0x18b050], paars: ['Amethist', 150, 0x9040e0] } }
};
const GLSL = `
  if (mi == 0) licht += .16;
  if (mi == 2) { // kraag: drie ringen met stenen, goud ertussen
    float zc = (vR.z + .014) * 1.3, rho = length(vec2(p.x, zc)), h = atan(p.x, zc), r = rho < .130 ? 0. : 1., n = r == 0. ? 11. : 15., s = fract(h / 3.14159 * n), i = floor(h / 3.14159 * n), v = smoothstep(.06, .13, s) * smoothstep(.94, .87, s), c = mod(i + r, 2.);
    vec3 st = c == 0. ? uA[8] : vec3(.03, .10, .55); K = mix(uA[1], st * (1.05 + .3 * vn(vR * 90.)), v); mr = mix(vec4(.26, .95, .3, 0.), vec4(.12, 0., 1., .06), v); bult = v; bultK = .0016; }
  if (mi == 3 || mi == 7) { float n = vn(vR * vec3(70., 6., 70.)); K *= .90 + .14 * n;
    if (mi == 7) { float d = vT * .05, zoom = smoothstep(.0135, .0120, d); float y = vR.y, b = 0.; // gouden zoom en een rij driehoeken onderaan
      float x = p.x < .11 && vR.z > .06 ? p.x : fract(atan(p.x - .01, vR.z + .01) * 5.) * .05; if (p.x < .10 && vR.z > .08) { float q = mod(y - .52, .055); b = step(abs(x + (q - .027) * .5 - .012), .0040) * step(.018, d) * step(y, .84); b = max(b, step(length(vec2(x, q - .040)), .0075) * step(y, .84) * step(.018, d)); }
      float g = clamp(zoom + b, 0., 1.); K = mix(K, uA[1], g); mr = mix(mr, vec4(.28, .92, .3, 0.), g); } }
  if (mi == 8) { licht += .22; K *= .8 + .5 * vn(vR * 60.); }`;
const houdingen = {
  // hand in de zij, heup opzij, kin omhoog
  wacht: ({ t, w, bw, sin }) => { const a = sin(t * 1.7), k = sin(t * .6), s = sin(t * .85); return { op: 0, heup: [-.03, .16, .13 + .015 * s], borst: [-.05 + .014 * a, -.10, -.17 - .015 * s], hals: [.06, -.03, -.02], hoofd: [-.05 - .01 * a, -.10 + .18 * k, .08 + .03 * k], L: [.72, 1.00, -.95, -1.50], R: [.05 + .03 * a, w + .16, -.15, -.30 - .03 * a], hv: [-.35, .10, -.35, -.35], bL: [.03, bw - .03, .03, 0], bR: [-.30, bw + .06, .42, .10], kijk: [k * .16, .02] }; },
  ren: ({ fase, snel, w, bw, been, sin, cos, TAU }) => { const a = been(fase, 1.05), b = been(fase + .5, 1.05), s = sin(fase * TAU + .55), c = cos(fase * TAU), k = (fase * 2) % 1, lucht = k > .54 ? sin((k - .54) / .46 * Math.PI) : 0; return { op: .07 * lucht, heup: [.20 + snel * .08, -.24 * s, .06 * c], borst: [.16 + snel * .08, .38 * s, -.07 * c], hals: [.18, -.07 * s, 0], hoofd: [-.44 - snel * .12, -.07 * s, 0], L: [.95 * s + .20, w + .06, -.25, -1.15 + .35 * s], R: [-.95 * s + .20, w + .06, -.25, -1.15 - .35 * s], hv: [-.15, .1, -.15, .1], bL: [-a[0], bw * .2, a[1], a[2]], bR: [-b[0], bw * .2, b[1], b[2]] }; },
  // een trotse draai: armen als vleugels omhoog, op de tenen
  juich: ({ t, w, bw, sin, max }) => { const f = (t * 1.1) % 1, j = max(0, sin(f * TAU_)), b = max(0, -sin(f * TAU_)), s = sin(t * 3.4); return { op: .20 * j, heup: [-.04 + .06 * b, .30 * s, .10 * s], borst: [-.12 * j, -.20 * s, -.12 * s], hals: [.02, 0, 0], hoofd: [-.14 * j, .10 * s, .08 * s], L: [-.15, 1.75 + .30 * j, 1.5, -.95 + .25 * j], R: [-.15, 1.75 + .30 * j, 1.5, -.95 + .25 * j], hv: [-.3, .25 * s, -.3, -.25 * s], bL: [-.12 * b, bw, .24 * b + .1 * j, .85 * j], bR: [-.5 * j - .12 * b, bw, 1.35 * j + .24 * b, 1.0 * j] }; },
  hallo: ({ t, w, bw, sin }) => { const z = sin(t * 7); return { op: 0, heup: [-.03, .14, .12], borst: [-.04, -.10, -.15], hals: [.05, 0, 0], hoofd: [-.06, -.02, .13], L: [.72, 1.00, -.95, -1.50], R: [-.10, 1.20, 1.45, -1.75 + .12 * z], hv: [-.35, .10, .1, .38 * z], bL: [.03, bw - .03, .03, 0], bR: [-.28, bw + .06, .40, .10] }; }
};
const TAU_ = Math.PI * 2;
export const maak = (THREE) => { const n = { d: [0, 0, 0], v: [0, 0, 0], o: 0 }; return maakFiguur(THREE, LIJF, { id: 'nefri', LAK, ONDERDELEN, houdingen, glsl: GLSL, kleurVan: { ogen: [[5, 'uA']], gewaad: [[3, 'uA'], [3, 'uB'], [3, 'uC'], [7, 'uA'], [7, 'uB'], [7, 'uC']], stenen: [[8, 'uA'], [8, 'uB'], [8, 'uC']] },
  ouder: { oor2: 'oor', pand1: 'heup', pand2: 'pand1', pand3: 'pand2', sluier1: 'borst', sluier2: 'sluier1', sluier3: 'sluier2' }, dubbel: ['oor2', 'pand1', 'pand2', 'pand3', 'sluier1', 'sluier2', 'sluier3'], benen: [.42, .425], wijd: -.02, beenWijd: .03, wiegel: 1.5, grond: [['voet', 0, -.099, -.07], ['voet', 0, -.099, .14], ['voet', 0, -.094, .213], ['knie', 0, -.03, .05]],
  stof: { 0: { soort: 'vacht', k: [0x26398a, 0x6684d0, 0xe07ab0], ruw: .55, maat: 1, sterk: .28 }, 1: { soort: 'metaal', k: [0xf0b040], ruw: .24, metaal: .95 }, 2: { k: [0xf0b040] }, 3: { soort: 'stof', k: [0xf6f0e2], ruw: .75, maat: 1.4, sterk: .3 }, 4: { k: [0xffffff], ruw: .3, lak: .5 }, 5: { soort: 'oog', k: [0x18e0d0, 0xf2fbf4], ruw: .08, lak: 1 }, 6: { k: [0xf088a8], ruw: .4, lak: .3 },
    7: { soort: 'stof', k: [0xf6f0e2], ruw: .7, maat: 1.4, sterk: .25 }, 8: { k: [0x10b8b0], ruw: .1, lak: 1 }, 9: { k: [0x05050c], ruw: .4 }, 10: { soort: 'metaal', k: [0xf0b040], ruw: .25, metaal: .9 }, 11: { k: [0xe8e4f0], ruw: .5 } },
  oog: [.057, 1.643, .062], pupil: [1.7, .50, .74, .30], lid: .040, kopMaat: 2.3, handMaat: 1.6, krul: { y: .168, z: -.012, s: .142, rx: 0 }, hoed: { y: .148, z: -.02, s: .86 },
  staart: { wacht: [.10, .10, .05, -.05, -.10] }, staartZij: [.25, .28, .22, -.05, -.25],
  los({ bij, t, dt, waai, krul, zij, plat, ren, S, sin, max }) {
    // de panden volgen het been dat ertegenaan duwt en waaien na
    const L = bij.dijL.rotation.x, R = bij.dijR.rotation.x, voor = Math.min(L, R, 0) * .80 + (plat ? .1 : .16 * waai), k = 1 - Math.exp(-dt * 16); n.d[0] += (voor - krul * .3 - n.d[0]) * k; n.o += (n.d[0] - n.o) * k * .5;
    bij.doek1.rotation.set(n.d[0], 0, zij * .4); bij.doek2.rotation.set((n.o - n.d[0]) * .6 - n.d[0] * .55 + waai * .20 + .04 * sin(t * 2.1), 0, zij * .4); bij.doek3.rotation.set(waai * .25 + .06 * sin(t * 2.1 - .9) + (ren ? .10 * sin(t * 13) : 0), 0, zij * .5);
    for (const [z, s, b] of [['L', 1, L], ['R', -1, R]]) { const i = s > 0 ? 1 : 2, a = max(b, 0) * .75 + waai * .45 + (plat ? .1 : 0) - krul * .4; n.d[i] += (a - n.d[i]) * k; const f = ren ? .10 * sin(t * 12 + s) : .03 * sin(t * 1.9 + s);
      const h = plat ? .05 : -(bij.heup.rotation.x + bij.borst.rotation.x * 2) * .8; bij['sluier1' + z].rotation.set(max(h, -.06) + waai * .95 - krul * .22, 0, s * (.02 - krul * .12) + zij * .3); bij['sluier2' + z].rotation.set(waai * .10 - krul * .12 + f, 0, zij * .3); bij['sluier3' + z].rotation.set(waai * .15 - krul * .12 + f * 1.6, 0, zij * .3);
      bij['pand1' + z].rotation.set(n.d[i], 0, s * (.03 - krul * .5) + zij * .3); bij['pand2' + z].rotation.set(waai * .25 + f, 0, zij * .35 - s * krul * .3); bij['pand3' + z].rotation.set(waai * .25 + f * 1.5, 0, zij * .4 - s * krul * .3); bij['oor2' + z].rotation.set(krul * .3 - waai * .12, 0, s * (krul * .5 + (t % 5.3 > 5.12 && s > 0 ? -.22 : 0))); }
  } }); };

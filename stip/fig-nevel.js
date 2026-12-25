// Nevel, de geest: zweeft, groot rond gezicht met een ondeugende lach in een punt-kap, schulpmantel en een grote warme lantaarn. Dekkend; alleen de sliert en de zomen lossen op.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-nevel-lijf.js'), haal('./figuur.js')]);
// stoffen: 0 gezicht en handen, 1 oog, 2 mond, 3 tand, 4 mantel en kap, 5 gewaad en sliert, 6 zoom van de mouw (kleur van de rand van 4), 8 ijzer, 9 touw, 10 lampglas, 11 vlam. Tint van 5 = hoe ver langs de sliert, tint2 = binnenkant
export const LAK = {
  nevel: ['Nevelblauw', 0, 0x6a4cf4, {}],
  mos: ['Moerasgroen', 100, 0x1fae74, { 0: [0xb4f8c0, 0x28a878], 4: [0x12966a, 0xa8ffc8, 0x06382e], 5: [0x3cd890, 0xa8ffc8, 0x0a4a3a] }],
  roze: ['Suikerroze', 200, 0xf04ca8, { 0: [0xffc4e6, 0xd8489c], 4: [0xe03498, 0xffc8ea, 0x560c40], 5: [0xff78c0, 0xffc8ea, 0x681450] }],
  nacht: ['Nachtzwart', 300, 0x2c3068, { 0: [0xa4b4f8, 0x4a4ca4], 4: [0x262a5c, 0x8c9cff, 0x0a0a22], 5: [0x4650a0, 0x8c9cff, 0x10122e] }],
  zon: ['Avondrood', 450, 0xf4562c, { 0: [0xffe0ac, 0xe07038], 4: [0xe03c24, 0xffd078, 0x480c18], 5: [0xff8438, 0xffd078, 0x5c1818] }]
};
export const ONDERDELEN = {
  huid: { naam: 'Nevel', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  ogen: { naam: 'Ogen', kleur: true, keuzes: { goud: ['Goud', 0, 0xffa010], groen: ['Groen', 100, 0x48e048], blauw: ['Blauw', 100, 0x28b0ff], rood: ['Rood', 150, 0xff4838], paars: ['Paars', 200, 0xb050ff] } },
  lamp: { naam: 'Lantaarn', kleur: true, keuzes: { warm: ['Warm', 0, 0xff7a08], groen: ['Spookgroen', 100, 0x5cff70], blauw: ['Maanblauw', 100, 0x50c0ff], roze: ['Roze', 150, 0xff60b0] } }
};
const zacht = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }, niks = [0, 0, 0, 0];
const strak = (a, h) => Object.fromEntries(Object.entries(h).map(([k, f]) => [k, (n) => { const p = f(n); p.L[1] -= a; p.R[1] -= a; return p; }]));
export const maak = (THREE) => {
  const nv = { x: 0, xv: 0, z: 0, zv: 0, d: 0 };   // de slinger van de lantaarn
  return maakFiguur(THREE, LIJF, {
    id: 'nevel', LAK, ONDERDELEN, doorzichtig: true, zweef: true, kleurVan: { ogen: [[1, 'uA']], lamp: [[10, 'uA'], [11, 'uB']] },
    ouder: { punt: 'hoofd', punt2: 'punt', doek1: 'borst', lamp: 'heup', wenk: 'hoofd' }, dubbel: ['wenk'],
    stof: {
      0: { k: [0x9db4ff, 0x4a34e0], ruw: .42, lak: .35 }, 1: { k: [0xffa010, 0xffffff], ruw: .12, lak: 1 }, 2: { k: [0x2c0f58], ruw: .7 }, 3: { k: [0xffffff], ruw: .25, lak: .7 },
      4: { k: [0x5a34f0, 0xaeb0ff, 0x2c1280], ruw: .55, lak: .12 }, 5: { k: [0x3a7cff, 0x98d0ff, 0x1c1c78], ruw: .55, lak: .12 }, 8: { soort: 'metaal', k: [0x5c4a6c], ruw: .40, metaal: .55, lak: .3, sterk: .4 },
      9: { k: [0xffb03c], ruw: .8 }, 10: { k: [0xff7a08], ruw: .1, lak: 1, gloed: .3 }, 11: { soort: 'vuur', k: [0xfff4c0, 0xffb030], ruw: .5, gloed: 1 }
    },
    glsl: `
      float rnd = 1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), dek = 1.;
      // ogen: veel wit, grote iris en pupil, twee glimpjes; het bovenste ooglid hangt schuin (ondeugend) en doet mee met knipperen
      if (mi == 1) { float s = sign(vR.x); vec2 e = (p.xy - uO.xy) / vec2(.080, .095), g = vec2(-.10 + uI.x * s * 1.6, -.06 + uI.y * 1.6); float d = length((e - g) * vec2(.92, 1.06)), pu = length((e - g) * vec2(1., .95));
        vec3 ik = uA[1] * mix(1.35, .60, smoothstep(.12, .56, d)) * (.94 + .08 * sin(atan(e.y - g.y, e.x - g.x) * 18.)); K = mix(uB[1], ik, smoothstep(.60, .56, d)); K = mix(K, uA[1] * .18, smoothstep(.49, .56, d) * smoothstep(.63, .57, d)); K = mix(K, vec3(.03, .01, .06), smoothstep(.36, .33, pu)); licht += .34 * (1. - smoothstep(.36, .33, pu));
        wit = smoothstep(.17, .13, length(e - g - vec2(.20 - .06 * s, .24))) + .6 * smoothstep(.09, .06, length(e - g - vec2(-.20, -.22)));
        float lid = e.y - mix((s > 0. ? .96 : .62) + .20 * e.x, -.55 - .25 * e.x * e.x, uKnip), dicht = smoothstep(-.02, .02, lid); K = mix(K, mix(uA[0], uB[0], .45), dicht); K = mix(K, uB[0] * .35, smoothstep(.07, .02, abs(lid))); licht *= 1. - dicht; wit *= 1. - dicht; }
      if (mi == 0) { licht += .22; if (vR.y > 1.45) { vec2 w = (p.xy - vec2(.188, 1.690)) / vec2(.048, .034); K = mix(K, K * vec3(1.15, .62, .92), .8 * exp(-dot(w, w))); K = mix(K, uB[0], .6 * smoothstep(.13, .02, vR.z)); } K = mix(K, uB[0], .40 * pow(rnd, 2.)); }
      // tanden: naden tussen de grote tanden
      if (mi == 3) licht += .25; if (mi == 3) K = mix(K, vec3(.42, .34, .62), smoothstep(.42, .48, abs(fract((vR.x - .004) / .0449) - .5)));
      // mantel en gewaad: dekkend, met een zweem trekkende nevel; de sliert en de zomen lossen op
      if (mi == 4 || mi == 5) { float n = vn(vR * 6. + vec3(0., uTijd * .35, uTijd * .1)), bin = smoothstep(.3, .7, vD), T = vT;
        // lichte zomen: rand van de kap en onderkant van mantel en rok (zelfde vorm als in nevel.py)
        if (mi == 4 && vR.y > 1.475) { if (vR.z > .0) { vec3 e = (vR - vec3(0., 1.774, .245)) / vec3(.272, .240, .255); T = 1. - smoothstep(.125, .140, length(e) - 1.); } }
        else if (mi == 4) { float ha = atan(vR.x, vR.z + .02), ac = smoothstep(1.7, 2.5, abs(ha)), on = 1.225 - .05 * cos(ha * 2.) - .54 * ac - (.085 + .055 * ac) * pow(abs(cos(ha * 4.5)), .7); T = 1. - smoothstep(.034, .040, vR.y - on); }
        else if (vR.y < .90 && vR.y > .655 && length(vR.xz) > .205) { float on = .770 - .105 * pow(abs(cos(atan(vR.x, vR.z) * 3.5)), .7); T = 1. - smoothstep(.026, .032, vR.y - on); }
        K = mix(mix(uA[mi], uB[mi], T), uC[mi], bin); K *= .93 + .14 * n; K = mix(K, uB[mi], .50 * pow(rnd, 2.6) * (1. - bin)); licht += .10 * (1. - bin);
        if (mi == 5 && vR.y < .94 && p.x < .24 && vR.y < .62) dek = 1. - .88 * smoothstep(.42, 1.02, vT + .10 * (n - .5));
        if (vR.y < 1.4 && p.x < .24) dek *= 1. - .22 * pow(rnd, 3.); if (mi == 4 && vR.y < .75) dek *= 1. - .30 * smoothstep(.72, .56, vR.y); }
      // het warme schijnsel van de lantaarn
      if (mi == 5 || mi == 4 || mi == 0) { vec3 w3 = vR - vec3(.285, .547, .215); float w = exp(-dot(w3, w3) * 14.); K = mix(K, K * .35 + uA[10] * .85, .80 * w); licht += .45 * w; }
      if (mi == 11) { K = mix(uA[11], uB[11], smoothstep(.0, .6, rnd)); licht += .3; }
      if (mi == 10) { float w = exp(-pow(length((vR - vec3(.285, .52, .215)) * vec3(1., .75, 1.)) / .10, 2.)); K = uA[10] * (.85 + .30 * w); licht += .9 + .5 * w; dek = .80 + .20 * pow(rnd, 1.5); if (vR.y > 1.) { K = mix(uA[10], vec3(1., .95, .7), smoothstep(.045, .0, length(vR.xy - vec2(0., 1.415)))); dek = 1.; } }
      if (mi == 6) { K = uB[4]; mr.x = .5; licht += .08; }
      if (mi == 9) { licht += .08; } diffuseColor.a = clamp(dek, 0., 1.);`,
    oog: [.099, 1.795, .178], benen: [.36, .40], wijd: -.20, kopMaat: 1, handMaat: 1.52, vouw: 0,
    krul: { y: .600, z: -.055, s: .36, rx: 0 }, hoed: { y: .43, z: -.03, s: 2.15, diep: .6 }, duikY: .42,
    // sliert per houding (kantelen naar achteren)
    staart: { wacht: [.04, .06, .10, .06, 0], ren: [.10, .12, .16, .14, .10], struikel: [.10, .12, .16, .14, .10], juich: [.10, .10, .10, .08, .05], lopen: [.10, .10, .12, .10, .05], duik: [-.10, -.06, -.02, .06, .10], vlieg: [-.10, -.06, -.02, .06, .10], sip: [-.04, .02, .06, .08, .06], sprong: [.20, .20, .15, .10, .05], salto: [-.5, -.45, -.4, -.35, -.3], hallo: [.04, .06, .10, .06, 0] },
    // de armen staan in de vorm al .38 rad van het lijf af, dat gaat er hier weer af
    houdingen: strak(.38, {
      // één hand wenkt, de andere wijst naar de lantaarn, langzaam wiegend
      wacht: ({ t, sin, cos }) => { const a = sin(t * 1.6), b = cos(t * 1.6), k = sin(t * .55); return { op: .09 + .03 * sin(t * 2.2), heup: [.04, .12 + .05 * k, .10 + .05 * a], borst: [.04 + .02 * b, -.08, -.15 - .06 * a], hals: [0, 0, .02 * b], hoofd: [-.02 + .02 * b, -.06 + .16 * k, -.02 + .05 * a], L: [-.30 + .06 * b, .62 + .05 * a, -.25, -.55], R: [-.25 + .06 * a, 1.05, .95, -1.55 + .10 * b], hv: [.35 + .1 * a, .15, .45 + .20 * b, 0], bL: niks, bR: niks, kijk: [k * .16, .02] }; },
      hallo: ({ t, sin }) => { const z = sin(t * 9); return { op: .09 + .03 * sin(t * 2.2), heup: [0, .08, .06 + .02 * z], borst: [-.04, 0, -.08], hals: [0, 0, 0], hoofd: [-.05, 0, .10 + .03 * z], L: [-.25, .60, -.25, -.55], R: [-.35, 2.20, 0, -.55 + .4 * z], hv: [.3, .1, 0, .35 * z], bL: niks, bR: niks, kijk: [0, .04] }; },
      lopen: ({ t, fase, sin, TAU }) => { const s = sin(fase * TAU * .5); return { op: .06 + .05 * sin(fase * TAU), heup: [.22, .08 * s, .06 * s], borst: [.06, -.06 * s, -.05 * s], hals: [-.05, 0, 0], hoofd: [-.18, 0, .04 * s], L: [.20 + .12 * s, .50, -.2, -.60], R: [.20 - .12 * s, .50, -.2, -.60], hv: [.3, .1, .3, .1], bL: niks, bR: niks }; },
      // ver naar voren hellen, mouwen en sliert erachteraan
      ren: ({ t, fase, snel, sin, TAU }) => { const f = fase * TAU * .5, s = sin(f); return { op: .05 * sin(f * 2), heup: [.62 + snel * .22, .10 * s, .12 * s], borst: [.10, -.10 * s, -.08 * s], hals: [-.22, 0, 0], hoofd: [-.48 - snel * .14, .04 * s, -.05 * s], L: [.62 + .10 * s, .62, 0, -.32], R: [.62 - .10 * s, .62, 0, -.32], hv: [-.25, .2, -.25, .2], bL: niks, bR: niks, kijk: [0, .04] }; },
      struikel: ({ t, sin }) => ({ op: 0, heup: [.75, .3 * sin(t * 9), .25 * sin(t * 12)], borst: [.2, 0, 0], hals: [0, 0, 0], hoofd: [-.4, 0, .2 * sin(t * 14)], L: [-1.1 + .5 * sin(t * 22), .9, 0, -.5], R: [-.7 - .5 * sin(t * 22), 1, 0, -.5], bL: niks, bR: niks }),
      sprong: ({ H }) => ({ y: H + .10, heup: [.18, .14, 0], borst: [-.08, -.10, 0], hals: [0, 0, 0], hoofd: [-.12, 0, 0], L: [-.30, 1.75, 0, -.35], R: [-.30, 1.75, 0, -.35], hv: [.3, .2, .3, .2], bL: niks, bR: niks, kijk: [0, .06] }),
      salto: ({ H }) => ({ y: H + .08, heup: [.45, 0, 0], borst: [.5, 0, 0], hals: [.15, 0, 0], hoofd: [.12, 0, 0], L: [-1.0, .35, -.2, -1.3], R: [-1.0, .35, -.2, -1.3], bL: niks, bR: niks }),
      vlieg: ({ t, H, sin }) => ({ y: H + .02 + .05 * sin(t * 3), heup: [1.15, 0, .08 * sin(t * 2)], borst: [-.10, 0, 0], hals: [-.32, 0, 0], hoofd: [-.62, .06 * sin(t * 1.7), 0], L: [-2.5, .30, 0, -.15], R: [.35, .40, 0, -.25], hv: [.2, 0, .2, 0], bL: niks, bR: niks, kijk: [0, .05] }),
      duik: ({ t, sin }) => ({ y: .46 + .015 * sin(t * 9), heup: [1.42, 0, .06 * sin(t * 6)], borst: [-.10, 0, 0], hals: [-.25, 0, 0], hoofd: [-.55, .06 * sin(t * 5), 0], L: [.25, .30, 0, -.25], R: [.25, .30, 0, -.25], bL: niks, bR: niks }),
      duw: ({ sinds, lerp }) => { const k = zacht((sinds - .09) / .10), i = zacht(sinds / .09) * (1 - k); return { op: .05, heup: [.10 + .24 * k - .16 * i, 0, 0], borst: [.06 + .14 * k - .2 * i, 0, 0], hals: [0, 0, 0], hoofd: [-.24 * k, 0, 0], L: [lerp(.45, -1.55, k), .18, -.12, lerp(-1.9, -.10, k)], R: [lerp(.45, -1.55, k), .18, -.12, lerp(-1.9, -.10, k)], hv: [-.8 * k, 0, -.8 * k, 0], bL: niks, bR: niks }; },
      val: ({ t, H, sin }) => ({ y: H + .02, heup: [.2, .3 * sin(t * 6), .15 * sin(t * 8)], borst: [.1, .2 * sin(t * 9), 0], hals: [0, 0, 0], hoofd: [-.2, 0, .2 * sin(t * 11)], L: [-1.6 + .5 * sin(t * 15), 1, 0, -.4], R: [-1.2 - .5 * sin(t * 13), 1, 0, -.4], bL: niks, bR: niks }),
      // tollen: een hele draai, even stil met de armen omhoog, en weer
      juich: ({ sinds, t, sin, TAU }) => { const f = (sinds * .8) % 1, k = f / .62, d = k < 1 ? TAU * zacht(k) : 0, m = k < 1 ? sin(k * Math.PI) : 0; return { op: .10 + .16 * m, heup: [.02, d, .10 * sin(t * 3) + .08 * m], borst: [-.10, 0, .06 * sin(t * 6)], hals: [0, 0, 0], hoofd: [-.12, 0, .12 * sin(t * 6)], L: [-.35, 2.25 - .75 * m, 0, -.45 + .2 * sin(t * 8)], R: [-.35, 2.25 - .75 * m, 0, -.45 - .2 * sin(t * 8)], hv: [0, .2, 0, .2], bL: niks, bR: niks, kijk: [0, .05] }; },
      sip: ({ t, sin }) => ({ op: .06, heup: [.08, 0, .03], borst: [.24 + .02 * sin(t * 2), .05, 0], hals: [.10, 0, 0], hoofd: [.24, .06 * sin(t * .9), .10], L: [-.25, .14, -.2, -.15], R: [-.28, .14, -.2, -.18], hv: [.3, 0, .3, 0], bL: niks, bR: niks, kijk: [0, -.20] })
    }),
    los: ({ bij, t, dt, S, ren, waai, krul, zij, fase, plat, sin, cos, max, TAU }) => {
      const st = dt / 3, helt = bij.heup.rotation.x + bij.buik.rotation.x * 0, tol = S === 'juich' ? max(0, sin(((nv.d = (nv.d + dt * .8) % 1) / .62) * Math.PI)) * (nv.d < .62 ? 1 : 0) : (nv.d = 0), gang = ren || S === 'lopen', wx = (S === 'duik' ? .12 : plat ? -1.2 : -helt * .80) + krul * .7 + waai * .45, wz = zij * .9 + tol * 1.0;
      for (let i = 0; i < 3; i++) { nv.xv += (-62 * (nv.x - wx) - 2.6 * nv.xv) * st; nv.x += nv.xv * st; nv.zv += (-62 * (nv.z - wz) - 2.6 * nv.zv) * st; nv.z += nv.zv * st; }
      nv.x = Math.min(1.4, max(-1.6, nv.x)); const r1 = sin(t * 1.9), r2 = sin(t * 1.9 - 1.1), sn = gang ? sin(t * 10) : r1, sn2 = gang ? sin(t * 10 - 1.2) : r2, kr = .03 + waai * .10;
      // wenkbrauwen: verdrietig, verbaasd of guitig
      const wz2 = S === 'sip' ? -.50 : S === 'juich' || S === 'hallo' ? -.12 : S === 'val' ? -.35 : ren || S === 'duw' ? .10 : 0, wy = S === 'juich' || S === 'val' || S === 'hallo' ? .014 : S === 'wacht' ? .010 * max(0, sin(t * .8)) ** 6 : 0; nv.w = (nv.w || 0) + (wz2 - (nv.w || 0)) * (1 - Math.exp(-dt * 9)); nv.y = (nv.y || 0) + (wy - (nv.y || 0)) * (1 - Math.exp(-dt * 9));
      bij.wenkL.rotation.z = nv.w; bij.wenkR.rotation.z = -nv.w; bij.wenkL.position.y = .395 + nv.y; bij.wenkR.position.y = .395 + nv.y * .4;
      bij.lamp.rotation.set(nv.x + .06 * r1 - .10, .10 * r2, nv.z + .07 * r2 + .05);
      bij.doek1.rotation.set(waai * .10 - krul * .25 + .02 * r1 - (plat ? .10 : 0), zij * .2, zij * .25); bij.doek2.rotation.set(waai * .45 - krul * .5 + sn * kr + tol * .5, 0, zij * .5 + .02 * r2); bij.doek3.rotation.set(waai * .30 - krul * .5 + sn2 * kr * 1.6 + tol * .3, 0, zij * .5 + .04 * r1);
      bij.punt.rotation.set(-krul * .5 - waai * .15 + .04 * r1 - (S === 'sip' ? .25 : 0), zij * .5, .04 * r2); bij.punt2.rotation.set(-krul * .9 + waai * .5 + .10 * r2 - (S === 'sip' ? .5 : 0), zij * .8 + sn * kr, 0);
    }
  });
};

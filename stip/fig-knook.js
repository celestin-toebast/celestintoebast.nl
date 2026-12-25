// Knook, de skelet-piraat: grote schedel met lichtjes als ogen, open ribbenkast met een vlammetje, kapiteinsjas, een laars en een houten poot. Losjes en swingend.
const V = new URL(import.meta.url).search, haal = (f) => import(new URL(f + V, import.meta.url)), [LIJF, { maakFiguur }] = await Promise.all([haal('./fig-knook-lijf.js'), haal('./figuur.js')]);
// stoffen: 0 bot, 1 oog, 2 zwart, 3 tand, 4 goud, 5 bandana, 6 jas, 7 revers, 8 sjerp, 9 riem, 10 broek, 11 laars, 12 hout, 13 ijzer, 14 vlammetje
export const LAK = {
  ivoor: ['Ivoor', 0, 0xfff0d2, {}],
  maan: ['Maanwit', 100, 0xdfe9f4, { 0: [0xdfe9f4, 0xb4c4dc], 3: [0xffffff] }],
  roet: ['Roet', 200, 0x3a3d48, { 0: [0x41444f, 0x2a2c36], 3: [0xe8dcc0] }],
  koraal: ['Koraal', 300, 0xe8806c, { 0: [0xe98a74, 0xc85a58], 3: [0xfff0dc] }],
  schat: ['Goudschat', 450, 0xe6b03c, { 0: [0xe8b548, 0xb87c1c], 3: [0xfff6e0] }]
};
export const ONDERDELEN = {
  huid: { naam: 'Botten', kleur: true, keuzes: Object.fromEntries(Object.entries(LAK).map(([k, l]) => [k, l.slice(0, 3)])) },
  jas: { naam: 'Jas', kleur: true, keuzes: { blauw: ['Zeeblauw', 0, 0x1c5ad8], zwart: ['Zwart', 100, 0x23232b], rood: ['Kapiteinsrood', 150, 0xc81e2c], groen: ['Diepgroen', 150, 0x15805a], paars: ['Paars', 250, 0x6c38c0] } },
  doek: { naam: 'Bandana', kleur: true, keuzes: { rood: ['Rood', 0, 0xe82228], zwart: ['Zwart', 50, 0x26262c], geel: ['Geel', 100, 0xe8a818], blauw: ['Blauw', 100, 0x2468d0], paars: ['Paars', 150, 0x7a34b8] } },
  ogen: { naam: 'Lichtjes', kleur: true, keuzes: { zee: ['Turquoise', 0, 0x18e8d8], groen: ['Gifgroen', 100, 0x74f02c], rood: ['Rood', 150, 0xff4a2c], geel: ['Geel', 150, 0xffc828], paars: ['Paars', 250, 0xb868ff] } }
};
const strak = (a, h) => Object.fromEntries(Object.entries(h).map(([k, f]) => [k, (n) => { const p = f(n); p.L[1] -= a; p.R[1] -= a; return p; }]));
export const maak = (THREE) => {
  const nv = { a: 0, av: 0, b: 0, bv: 0, kin: 0 };   // eigen veren per figuur
  return maakFiguur(THREE, LIJF, {
    id: 'knook', LAK, ONDERDELEN, kleurVan: { jas: [[6, 'uA']], doek: [[5, 'uA'], [5, 'uC'], [8, 'uA']], ogen: [[1, 'uA'], [14, 'uA']] },
    ouder: { kin: 'hoofd', knoop: 'hoofd', knoop2: 'knoop', ring: 'hoofd', vlam: 'borst', epaul: 'borst', pand: 'heup', pand2: 'pand', sjerp: 'heup', sjerp2: 'sjerp' }, dubbel: ['epaul', 'pand', 'pand2'],
    stof: {
      0: { soort: 'bot', k: [0xffeab8, 0xe8c07c], ruw: .5, lak: .3, sterk: .35 }, 1: { k: [0x18e8d8, 0x04080c], ruw: .3, lak: .5 }, 2: { k: [0x4a2018], ruw: .9 }, 3: { k: [0xfff4d8], ruw: .25, lak: .6 },
      4: { soort: 'metaal', k: [0xffc028], ruw: .30, metaal: .92, lak: .3 }, 5: { soort: 'stof', k: [0xe82228, 0xffffff, 0xe82228], ruw: .75, sterk: .4 }, 6: { soort: 'stof', k: [0x1c5ad8, 0x1c5ad8, 0xb01c28], ruw: .7, sterk: .4 }, 7: { soort: 'stof', k: [0xe0242c], ruw: .7, sterk: .4 },
      8: { soort: 'stof', k: [0xe82228], ruw: .75, sterk: .4 }, 9: { soort: 'leer', k: [0x6a3818], ruw: .5, lak: .25 }, 10: { soort: 'stof', k: [0xf6e6c0, 0xb0301f], ruw: .8, sterk: .4 }, 11: { soort: 'leer', k: [0x5a3018, 0x9a5a2c], ruw: .42, lak: .35, sterk: .8 },
      12: { soort: 'hout', k: [0xcf8c4a], ruw: .6, lak: .25, sterk: .55, maat: .8 }, 13: { soort: 'metaal', k: [0x767c88], ruw: .38, metaal: .9 }, 14: { soort: 'vuur', k: [0x18e8d8, 0x9cfff4], ruw: .5, gloed: .25, maat: 1.3 }
    },
    // donkere oogkassen en neus, stippen op de bandana, strepen op de broek, verwering onderaan de jas
    glsl: `
      // vO = plek zoals in de vorm getekend, voordat de benen korter werden
      vec3 vO = vec3(vR.x, vR.y < .10 ? vR.y : vR.y < .78 ? .10 + (vR.y - .10) / .8947 : vR.y + .08, vR.z); p.y = vO.y;
      // de lichtjes: de bovenkant is schuin afgesneden (kijkt brutaal), bij knipperen worden het streepjes
      if (mi == 1) { float s = sign(vO.x), da; vec3 e = normalize(p - uO), g = normalize(vec3(-.03 + uI.x * s, .0 + uI.y, 1.)); da = length(e.xy - g.xy); float boven = e.y - (s > 0. ? .44 : .28) + mix(s > 0. ? .26 : .46, .75, min(1., uKnip * 2.2)) * (e.x - .35 * (1. - uKnip)) + .9 * uKnip, onder = .9 * uKnip * .35 - e.y - .66, schijf = smoothstep(.70, .66, da) * smoothstep(.03, -.03, boven) * smoothstep(.03, -.03, onder), kern = smoothstep(.50, .08, da), pu = smoothstep(.265, .235, da) * (1. - uKnip);
        K = mix(vec3(.012, .010, .016), mix(uA[1] * .80, mix(uA[1], vec3(1.), .55), kern) * (.92 + .10 * sin(atan(e.y - g.y, e.x - g.x) * 14. + uTijd)), schijf); K = mix(K, vec3(.006, .02, .03), pu * schijf); K += uA[1] * .10 * smoothstep(1.0, .5, da) * (1. - schijf); licht += schijf * 1.15 * (1. - pu); wit = .8 * schijf * smoothstep(.13, .10, length(e.xy - vec2(.16 * s + .02, .24))); }
      if (mi == 0) { float d = length((vO - vec3(0., 1.23, .0)) * vec3(1., .8, 1.)); float w = smoothstep(.17, .05, d) * smoothstep(.13, .06, vO.z); K = mix(K, uA[14] * .8, .7 * w); licht += .5 * w; }
      if (mi == 0 && vO.y > 1.60) { float d1 = length((p - vec3(.104, 1.812, .125)) * vec3(1., 1., .8)), d2 = length((p - vec3(.010, 1.722, .165)) * vec3(1.2, .8, .7)); K *= mix(vec3(.05, .035, .045), vec3(1.), max(smoothstep(.078, .102, d1), smoothstep(.160, .184, vO.z))); if (vO.z > .10) K *= mix(vec3(.05, .03, .04), vec3(1.), smoothstep(.014, .024, d2 + .10 * max(vO.z - .190, 0.)));
        float br = abs(vO.x + .072 + .016 * sin(vO.y * 90.) + .008 * sin(vO.y * 210.)); if (vO.y > 1.90) K *= mix(.45, 1., smoothstep(.0012, .0035, br)); }
      if (mi == 5) { vec2 q; vec3 e = (vO - vec3(0., 1.885, -.035)) / .24; if (length(e) < 1.10 && vO.y > 1.80) { float ho = asin(clamp((e.y - .16 * e.z) / length(e), -1., 1.)) * 3.6, n = max(1., floor(20. * cos((floor(ho) + .5) / 3.6))); q = vec2(atan(e.x, e.z) / 6.28318 * n, ho); } else q = vec2(vO.x - .18 - .28 * (1.875 - vO.y), vO.y) * 23.; q.x += .5 * mod(floor(q.y), 2.); float r = length(fract(q) - .5); K = mix(K, vec3(.92, .86, .74), smoothstep(.26, .23, r) * (length(e) < 1.10 ? smoothstep(.030, .033, vO.y - 1.970 - .16 * (vO.z - .15) + .05 * vO.x) : 1.)); }
      if (mi == 0) licht += .10;
      // binnenkant van de bek: vooraan donker, achter de kiezen gewoon bot
      if (mi == 2) K = mix(K, uA[0] * .80, max(smoothstep(.085, .115, p.x - .30 * (vO.z - .06)), smoothstep(.03, -.02, vO.z)));
      if (mi == 10) K = mix(K, uB[10], smoothstep(-.12, .12, sin(atan(p.x - .11, vO.z) * 6.)));
      if (mi == 6) { float r = vn(vO * 12.); K *= .94 + .10 * r; }
      if (mi == 9 && vO.y < .06) K *= .55; if (mi == 11 && length(p.xz - vec2(.118, -.004)) < .088 && vO.y > .29) K *= .25;`,
    oog: [.103, 1.812, .072], pupil: [1, .17, .60, 1.5], lid: .060, benen: [.351, .349], wijd: .04, beenWijd: .05, wiegel: 1.9, pas: 1.05, handMaat: 1.42, kopMaat: 1.27, grond: [['voet', 0, -.104, -.08], ['voet', 0, -.104, .25], ['knie', 0, -.03, .06]],
    krul: { y: .540, z: .0, s: .34, rx: 0 }, hoed: { y: .38, z: -.03, s: 1.78, diep: .3 }, duikY: .36,
    // de armen staan in de vorm al .13 rad van het lijf af, dat gaat er hier weer af
    houdingen: strak(.13, {
      // heup opzij, hand in de zij, kop scheef: hij staat te swingen
      wacht: ({ t, sin, cos }) => { const s = sin(t * 2.1), c = cos(t * 2.1), k = sin(t * .6); return { op: 0, heup: [0, .16, .06 + .035 * s], borst: [-.03 + .02 * c, -.10 - .03 * s, -.13 - .05 * s], hals: [.02, .02, .05 + .02 * s], hoofd: [.03 + .02 * sin(t * 4.2), -.06 + .12 * k, .10 + .035 * c], L: [.42, .72, -1.30, -1.62], R: [-.10 + .06 * c, .30 + .04 * s, -.3, -.55 - .10 * s], hv: [.30, -.30, .10 + .1 * s, .1], bL: [-.06, .12, .10, 0], bR: [-.22, .13, .30, .02], kijk: [k * .16, .02] }; },
      hallo: ({ t, sin, cos }) => { const s = sin(t * 2.1), z = sin(t * 9); return { op: 0, heup: [0, .16, .06 + .03 * s], borst: [-.05, -.06, -.10 + .03 * z], hals: [0, 0, .05], hoofd: [-.02, 0, .14 + .03 * z], L: [.42, .72, -1.30, -1.62], R: [-.30, 2.05, 0, -.70 + .40 * z], hv: [.30, -.30, 0, .35 * z], bL: [-.06, .12, .10, 0], bR: [-.22, .13, .30, .02], kijk: [0, .05] }; },
      // losse polsen, armen zwieren wijd
      ren: ({ fase, snel, sin, cos, been, TAU }) => { const r = .98 + snel * .1, a = been(fase, r), b = been(fase + .5, r), f = fase * TAU, s = sin(f + .55), k = (fase * 2) % 1, lucht = k > .54 ? sin((k - .54) / .46 * Math.PI) : 0; return { op: .07 * lucht, heup: [.10 + snel * .06, -.24 * s, .10 * cos(f)], borst: [.10 + snel * .08, .42 * s, -.13 * cos(f)], hals: [.10, -.06 * s, .04 * cos(f)], hoofd: [-.22 - snel * .12, -.10 * s, .07 * cos(f)], L: [.95 * s, .42, -.3, -1.15 + .5 * s], R: [-.95 * s, .42, -.3, -1.15 - .5 * s], hv: [.35 * cos(f), .15, -.35 * cos(f), .15], bL: [-a[0], .03, a[1], a[2]], bR: [-b[0], .03, b[1], b[2]] }; },
      // dansje: knieën buigen, armen om en om de lucht in
      juich: ({ t, sin, max, lerp }) => { const f = t * 1.5 * Math.PI * 2, j = max(0, sin(f)), b = max(0, -sin(f)), z = sin(f / 2); return { op: .20 * j, heup: [.05 * b, .30 * z, .12 * z], borst: [.05 * b - .16 * j, -.20 * z, -.16 * z], hals: [0, 0, -.05 * z], hoofd: [-.16 * j, 0, .18 * z], L: [lerp(-.9, -.5, j), 2.05 + .15 * z, 0, -.75 - .45 * b], R: [lerp(-.9, -.5, j), 2.05 - .15 * z, 0, -.75 - .45 * b], hv: [-.3, .35 * z, -.3, -.35 * z], bL: [-.45 * b - (z > 0 ? .75 * j : .05), .14, .8 * b + (z > 0 ? 1.2 * j : .1), .5 * j], bR: [-.45 * b - (z < 0 ? .75 * j : .05), .14, .8 * b + (z < 0 ? 1.2 * j : .1), .5 * j], kijk: [0, .05] }; },
      sip: ({ t, sin }) => ({ op: 0, heup: [.05, 0, .03], borst: [.30 + .02 * sin(t * 2), .05, 0], hals: [.10, 0, 0], hoofd: [.04, .06 * sin(t * .9), .10], L: [-.25, .10, -.2, -.12], R: [-.28, .10, -.2, -.14], hv: [.3, 0, .3, 0], bL: [-.12, .06, .20, 0], bR: [.02, .06, .10, 0], kijk: [0, -.06] })
    }),
    los: ({ bij, t, dt, S, ren, waai, krul, zij, fase, plat, sin, cos, max, TAU }) => {
      const lach = S === 'juich' || S === 'hallo', stappen = ren || S === 'lopen', f = fase * TAU, doel = lach ? .10 + .16 * Math.abs(sin(t * 15)) : S === 'val' || S === 'struikel' ? .30 + .10 * sin(t * 24) : S === 'duw' ? .28 : ren ? .07 + .06 * sin(f * 2) : S === 'sip' ? .02 : S === 'wacht' ? .07 * max(0, sin(t * 1.05)) ** 12 * Math.abs(sin(t * 17)) : 0;
      nv.kin += (doel - nv.kin) * (1 - Math.exp(-dt * 40)); bij.kin.rotation.x = nv.kin;
      const st = dt / 2, wa = -waai * .75 + krul * .5, wb = zij * .8; for (let i = 0; i < 2; i++) { nv.av += (-90 * (nv.a - wa) - 7 * nv.av) * st; nv.a += nv.av * st; nv.bv += (-70 * (nv.b - wb) - 6 * nv.bv) * st; nv.b += nv.bv * st; }
      const rim = sin(t * (stappen ? 11 : 2.3)), rim2 = sin(t * (stappen ? 11 : 2.3) - 1.2), kr = waai * .10 + .03;
      bij.knoop.rotation.set(-nv.a * .75 + rim * kr, .15 * rim2 * kr * 5, nv.b * .5 + .05 * rim); bij.knoop2.rotation.set(-nv.a * .55 + rim2 * kr * 2, 0, nv.b * .4 + rim2 * kr);
      bij.ring.rotation.set(nv.a * .5 + .05 * rim, 0, nv.b * .6); bij.vlam.scale.set(1 + .06 * sin(t * 9), 1 + .13 * sin(t * 6.3) + .05 * sin(t * 14), 1 + .06 * cos(t * 9));
      const heup = bij.heup.rotation.x, op = plat ? -.12 : 0;
      for (const [k, s] of [['L', 1], ['R', -1]]) {
        const achter = stappen ? max(0, bij['dij' + k].rotation.x) * .42 : 0, zwaai = max(-.08, -nv.a * .72 + achter - heup * .5 * (plat ? 0 : 1)) + op;
        bij['pand' + k].rotation.set(zwaai + rim * kr * .4, 0, s * (.05 + waai * .12) + nv.b * .35); bij['pand2' + k].rotation.set(-nv.a * .45 + achter * .5 + (s > 0 ? rim : rim2) * kr * 1.3, 0, nv.b * .3 + s * .03);
        const arm = bij['arm' + k].rotation; bij['epaul' + k].rotation.set(arm.x * .10, 0, s * max(0, s * arm.z - .25) * .42);
      }
      const voor = Math.min(0, bij.dijL.rotation.x); bij.sjerp.rotation.set(voor * .85 + rim * kr * .4 - (plat ? .1 : heup * .3), 0, nv.b * .6 + .02 * rim); bij.sjerp2.rotation.set(-voor * .45 + nv.a * .3 + rim2 * kr, 0, nv.b * .5);
    }
  });
};

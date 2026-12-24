// De vier eilandjes rond het speelplein: rots, brug met wegwijzer, en per eilandje een blikvanger in het midden die laat zien wat voor spellen er staan.
// Maten en plekken staan in plein-wereld.js (EILANDJES, BRUG). De poorten zelf bouwt plein-wereld.js.
const TAU = Math.PI * 2;

export function bouwEilandjes({ THREE, S, K, EILANDJES, EILAND_R, BRUG, brugHoog, perEiland, botsers, lamp, glans, kruin, pluk, bordje, open, C, BLOEI }) {
  EILANDJES.forEach((e, n) => {
    const b = perEiland[e.id], rot = [0, -e.h, 0], cx = Math.cos(e.h), sx = Math.sin(e.h);
    const plek = (hoek, r, y = 0) => [e.x + Math.sin(e.h + hoek) * r, e.y + y, e.z - Math.cos(e.h + hoek) * r];   // hoek 0 = weg van het plein
    const langs = (s, zij, y) => [e.ux * s + cx * zij, y, e.uz * s + sx * zij];                                      // s = afstand vanaf het midden van het plein
    b.eiland(e.x, e.y, e.z, (h) => EILAND_R + .25 * Math.sin(h * 5 + e.graden), { diep: 9 + n % 2 * 2, seg: 40, zaad: n * 3 + 2, top: false });

    /* ---------- de brug: planken, leuning en lampionnen ---------- */
    const { r0, r1 } = BRUG, B = 1.62, plank = S.doos(B * 2, .1, .36, .03), aantal = Math.round((r1 - r0) / .4);
    for (let i = 0; i <= aantal; i++) { const s = r0 + (r1 - r0) * i / aantal, hel = Math.atan2(brugHoog(e, s + .1) - brugHoog(e, s - .1), .2); b.leg('hout', plank, K.hout, langs(s, 0, brugHoog(e, s) - .06), 1, [hel, -e.h, 0, 'YXZ'], .85 + (i * 7 % 5) * .08); }
    const lijn = (zij, op, dik, soort, kleur) => { const p = []; for (let i = 0; i <= 12; i++) { const s = r0 + .3 + (r1 - r0 - .6) * i / 12; p.push(new THREE.Vector3(...langs(s, zij, brugHoog(e, s) + op))); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 28, dik, 6); b.leg(soort, g, kleur); g.dispose(); };
    for (const k of [-1, 1]) {
      lijn(k * B, .98, .065, 'lak', K.lak); lijn(k * B, .5, .04, 'lak', K.lak); lijn(k * (B - .35), -.22, .13, 'hout', K.houtDonker);
      for (let i = 0; i <= 5; i++) { const s = r0 + .3 + (r1 - r0 - .6) * i / 5, y = brugHoog(e, s); b.leg('lak', S.zuil, K.lak, langs(s, k * B, y - .3), [.085, 1.45, .085], null, 1, K.lakDonker); b.leg('goud', S.vormen.kraal, K.goud, langs(s, k * B, y + 1.2), .11); }
      const m = (r0 + r1) / 2; b.lampion(...langs(m, k * B, brugHoog(e, m) + 1.75), .62, e.kleur, 1.6); b.leg('lak', S.zuil, K.lak, langs(m, k * B, brugHoog(e, m) + 1), [.05, 1.1, .05]);
    }
    const mid = langs((r0 + r1) / 2, 0, brugHoog(e, (r0 + r1) / 2)); glans.push([mid[0], mid[1] + 1.2, mid[2], 4.6, C(e.kleur, .07)]);

    /* ---------- de wegwijzer aan het begin: een bord aan een boog, met de naam van het eilandje ---------- */
    const W0 = r0 - .9, op = (dx, dy, dz) => { const p = langs(W0 - dz, dx, dy); return p; };
    for (const k of [-1, 1]) { const q = op(k * 2.1, 0, 0); b.leg('steen', S.doos(.62, .5, .62, .08), K.steenDonker, op(k * 2.1, .15, 0), 1, rot); b.leg('hout', S.zuil, K.hout, q, [.17, 4.95, .17], null, 1, K.houtDonker); b.leg('goud', S.zuil, K.goud, op(k * 2.1, 4.9, 0), [.2, .12, .2]); botsers.push({ x: q[0], z: q[2], r: .34 }); b.lampion(...op(k * 2.62, 4.1, 0), .7, e.kleur, 1.7); }
    b.leg('hout', S.balk(5.8, .22, .26, .06, .22), K.hout, op(0, 4.72, 0), 1, rot, 1, K.houtDonker); b.leg('hout', S.doos(3.66, .98, .1, .04), K.houtDonker, op(0, 4.15, .3), 1, rot);
    for (const k of [-1, 1]) { b.leg('goud', S.balk(3.74, .06, .14, .025), K.goud, op(0, 4.15 + k * .47, .31), 1, rot); b.leg('goud', S.doos(.06, .98, .14, .025), K.goud, op(k * 1.84, 4.15, .31), 1, rot); }
    bordje(op, open.length + n); lamp(...op(0, 3.2, .8), 6, e.kleur, 1.2);

    /* ---------- lantaarns, boompje en rotsblokken aan de kant van de brug ---------- */
    for (const k of [-1, 1]) { const [x, y, z] = plek(Math.PI + k * .42, 8.7); b.lantaarn(x, y - .03, z, 1, 0); lamp(x, y + 1.35, z, 6.4, 0xff7a24, 1.5); glans.push([x, y + 1.32, z, 2.6, C(0xff7a26, .3)]); botsers.push({ x, z, r: .42 }); }
    { const [x, y, z] = plek(Math.PI + .92, 8.9), s = .74; b.boom(x, y - .05, z, s, n * 5 + 3, BLOEI[n]); kruin(x, y, z, s); botsers.push({ x, z, r: .45 }); }
    for (let i = 0; i < 7; i++) { const [x, y, z] = plek(Math.PI + (i < 4 ? -.95 : .62) + i * .11, 9.6 + (i % 3) * .25), s = .25 + (i * 5 % 4) * .09; b.leg('rots', S.rots(i % 5, 1), i % 2 ? K.rots : K.rotsLicht, [x, y + s * .25, z], [s * 1.3, s * .85, s], [0, i, 0]); }

    /* ---------- de blikvanger op een sokkel ---------- */
    const [x, y, z] = plek(0, 0), leg = (soort, g, kleur, p, s = 1, r = null, kr = 1, on = null) => b.leg(soort, g, kleur, [x + p[0] * cx - p[2] * sx, y + p[1], z + p[0] * sx + p[2] * cx], s, r || rot, kr, on);   // p[2] wijst naar het plein
    b.leg('steen', S.draai([[0, 0], [1.5, 0], [1.52, .1], [1.42, .2], [1.2, .24], [1.18, .5], [1.28, .58], [1.26, .68], [0, .68]], 32), K.steen, [x, y, z], 1, null, 1, K.steenDonker); b.leg('goud', S.draai([[1.27, .6], [1.33, .62], [1.33, .66], [1.27, .68]], 32), K.goud, [x, y, z]); botsers.push({ x, z, r: 1.45 });
    lamp(x, y + 1.7, z, 7.5, e.kleur, 1.5); glans.push([x, y + 2.1, z, 6, C(e.kleur, .1)]); BLIKVANGER[e.id](leg, { THREE, S, K, e }); pluk.push([x, y + 1.1, z, 1.35], [x, y + 2.7, z, 1.35]);   // de camera blijft ervoor
  });
}

const buis = (THREE, punten, dik, n = 32, dicht = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punten.map((p) => new THREE.Vector3(...p)), dicht), n, dik, 10, dicht);
const BLIKVANGER = {
  // een beker met geblokte vlaggen
  racen(leg, { THREE, S, K, e }) {
    leg('goud', S.draai([[0, 0], [.52, 0], [.5, .12], [.18, .22], [.13, .55], [.2, .68], [.52, .92], [.72, 1.35], [.78, 1.85], [.84, 1.9], [.78, 1.93], [.7, 1.85], [.6, 1.4], [0, 1.1]], 32), K.goud, [0, .68, 0], 1, null, 1.1);
    for (const k of [-1, 1]) { const g = buis(THREE, [[k * .74, 1.72, 0], [k * 1.12, 1.68, 0], [k * 1.14, 1.25, 0], [k * .58, .98, 0]], .07, 20); leg('goud', g, K.goud, [0, .68, 0]); g.dispose(); }
    for (const k of [-1, 1]) { leg('hout', S.zuil, K.houtDonker, [k * 1.02, .6, -.5], [.05, 3.5, .05], [0, 0, k * -.12]); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) leg('stof', S.doos(.25, .25, .03, .005), (i + j) % 2 ? 0xf4f0ea : 0x1b1a24, [k * (1.55 + i * .25), 3.75 - j * .25 - .05 * Math.sin(i * 1.4), -.5 + .1 * Math.sin(i * 1.2)], 1, null, 1.1); }
    leg('licht', S.vormen.kraal, e.kleur, [0, 2.75, 0], .2, null, 1.8);
  },
  // twee gekruiste zwaarden achter een schild
  vechten(leg, { THREE, S, K, e }) {
    const kling = S.doos(.2, 2.5, .05, .02);
    for (const k of [-1, 1]) { const a = k * .62, c = Math.cos(a), s = Math.sin(a), o = (d, z = 0) => [-s * d, 2.15 + c * d, -.2 + z + k * .07], r = [0, -e.h, a]; leg('ijzer', kling, 0xc9d6ea, o(.55), 1, r, 1.5); leg('goud', S.doos(.72, .1, .14, .03), K.goud, o(-.72), 1, r); leg('stof', S.doos(.12, .5, .1, .04), 0x5a2230, o(-1), 1, r); leg('goud', S.vormen.kraal, K.goud, o(-1.3), .11); }
    const schild = S.draai([[.98, 0], [1, .05], [.93, .11], [.86, .09], [.6, .16], [.3, .22], [0, .24]].reverse(), 40), r = [Math.PI / 2, -e.h, 0, 'YXZ'];
    leg('hout', S.vormen.rol, K.houtDonker, [0, 2.0, .02], [.95, .1, .95], r); leg('lak', schild, 0xb3202c, [0, 2.0, .04], 1, r, 1.1); const g = new THREE.TorusGeometry(.95, .07, 8, 44); leg('goud', g, K.goud, [0, 2.0, .08]); g.dispose();
    for (let i = 0; i < 8; i++) leg('goud', S.vormen.kraal, K.goud, [Math.cos(i / 8 * TAU) * .74, 2.0 + Math.sin(i / 8 * TAU) * .74, .19], .055); leg('licht', S.vormen.kraal, e.kleur, [0, 2.0, .28], .19, null, 1.7); leg('steen', S.doos(1.3, .4, .7, .06), K.steenDonker, [0, .86, 0]);
  },
  // een toren van blokken met een schatkist erop
  bouwen(leg, { S, K, e }) {
    [[-.42, .02, 0x3fa9e0, .12], [.44, .06, 0xf0a030, -.16], [0, -.1, 0x4fbf72, .3]].forEach(([dx, dz, kl, d], i) => { const y = i < 2 ? 1.06 : 1.8; leg('hout', S.doos(.76, .74, .76, .07), kl, [dx, y, dz], 1, [0, -e.h + d, 0], 1.05); for (const q of [-.27, .27]) leg('goud', S.doos(.8, .05, .8, .015), K.goud, [dx, y + q, dz], 1, [0, -e.h + d, 0], .7); });
    leg('hout', S.doos(1.15, .5, .72, .05), 0x7a4a26, [0, 2.44, 0]); leg('hout', S.doos(1.15, .16, .72, .06), 0x8a5630, [0, 3.02, -.36], 1, [-1.0, -e.h, 0, 'YXZ']); for (const k of [-.42, .42]) leg('goud', S.doos(.1, .54, .76, .02), K.goud, [k, 2.44, 0]); leg('goud', S.doos(.2, .24, .08, .03), K.goud, [0, 2.56, .37]);
    for (let i = 0; i < 16; i++) leg('goud', S.vormen.kraal, 0xffc84a, [(i % 6 - 2.5) * .17, 2.7 + (i % 3) * .05, ((i * 5) % 7 - 3) * .08], .11, null, 1.3); leg('licht', S.vormen.kraal, 0xffd97a, [0, 2.8, 0], .15, null, 1.6);
  },
  // een grote dobbelsteen op zijn punt, met een vraagteken erboven
  quiz(leg, { THREE, S, K, e }) {
    const r = new THREE.Euler(.5, -e.h + .7, .42, 'YXZ'), q = new THREE.Quaternion().setFromEuler(r), v = new THREE.Vector3(), H = .62, los = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), e.h), rr = [r.x, r.y, r.z, 'YXZ'];
    leg('glad', S.doos(H * 2, H * 2, H * 2, .16), 0xf6f1e8, [0, 1.62, 0], 1, rr, 1.05);
    const VLAK = [[[1, 0, 0], 3], [[-1, 0, 0], 4], [[0, 1, 0], 5], [[0, -1, 0], 2], [[0, 0, 1], 6], [[0, 0, -1], 1]], OOG = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
    for (const [as, n] of VLAK) for (const [a, b] of OOG[n]) { const i = as.findIndex((w) => w), p = [0, 0, 0]; p[i] = as[i] * (H + .0); p[(i + 1) % 3] = a * .3; p[(i + 2) % 3] = b * .3; v.set(...p).applyQuaternion(q).applyQuaternion(los); leg('licht', S.vormen.kraal, 0x2a5fd8, [v.x, 1.62 + v.y, v.z], .1, null, .9); }
    const g = buis(THREE, [[-.42, .62, 0], [-.3, .98, 0], [.08, 1.1, 0], [.42, .86, 0], [.34, .5, 0], [.04, .3, 0], [0, 0, 0]], .13, 36); leg('licht', g, e.kleur, [0, 3.02, 0], 1, null, 1.35); g.dispose(); leg('licht', S.vormen.kraal, e.kleur, [0, 2.72, 0], .17, null, 1.35);
  }
};

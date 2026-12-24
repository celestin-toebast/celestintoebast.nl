// De voertuigen van Drakenkart: drie auto's en drie motoren. Vormen, maten en hoe ze rijden; kart-beeld.js zet ze op de baan, kart-regels.js gebruikt de rijcijfers uit WAGENS.
// Nieuw voertuig = een regel in WAGENS plus een vorm in VORM. Alles kijkt naar +z, links is +x, de grond is y = 0. Lak is wit: de kleur komt per kart uit de instance.
// wiel: [x, y, z, straal, breedte, stuurt mee]. stuur: [y, z, helling]. zit: plek van het personage + houding. uit: waar de vlammen uitkomen. leun: hoe ver hij in de bocht hangt. ver: hoe ver de camera in de garage staat.
const TAU = Math.PI * 2, lerp = (a, b, k) => a + (b - a) * k;
export const WAGENS = {
  kart: { naam: 'Drakenkart', soort: 'auto', wat: 'Van alles een beetje', top: 1, trek: 1, draai: 1, zwaar: 1, balk: [3, 3, 3],
    wiel: [[.68, .28, .84, .28, .2, 1], [-.68, .28, .84, .28, .2, 1], [.72, .34, -.74, .34, .28], [-.72, .34, -.74, .34, .28]], stuur: [.9, .13, -.72], zit: [.12, -.27, 'stoel'], uit: [[-.25, .665, -1.33], [.25, .665, -1.33]], leun: 0, ver: 1, schaduw: [1, 1] },
  racer: { naam: 'Racewagen', soort: 'auto', wat: 'Heel hard, trekt langzaam op', top: 1.022, trek: .84, draai: .95, zwaar: 1, balk: [5, 2, 2],
    wiel: [[.8, .31, 1.16, .31, .3, 1], [-.8, .31, 1.16, .31, .3, 1], [.82, .38, -.92, .38, .44], [-.82, .38, -.92, .38, .44]], stuur: [.84, .2, -.95], zit: [.02, -.27, 'stoel'], uit: [[-.12, .46, -1.42], [.12, .46, -1.42]], leun: 0, ver: 1.17, schaduw: [1.08, 1.15] },
  truck: { naam: 'Monstertruck', soort: 'auto', wat: 'Zwaar, duwt anderen opzij', top: .992, trek: .95, draai: .94, zwaar: 2, balk: [3, 2, 2],
    wiel: [[.84, .54, .92, .54, .46, 1], [-.84, .54, .92, .54, .46, 1], [.84, .54, -.9, .54, .46], [-.84, .54, -.9, .54, .46]], stuur: [1.36, .16, -.72], zit: [.58, -.27, 'stoel'], uit: [[-.56, 1.62, -.72], [.56, 1.62, -.72]], leun: 0, ver: 1.3, schaduw: [1.1, 1.05] },
  racemotor: { naam: 'Racemotor', soort: 'motor', wat: 'Snel en wendbaar, maar licht', top: 1.012, trek: 1.12, draai: 1.04, zwaar: .55, balk: [4, 4, 4],
    wiel: [[0, .35, .86, .35, .17, 1], [0, .35, -.76, .35, .25]], stuur: [.98, .46, 0], zit: [.34, -.36, 'sport'], uit: [[-.17, .78, -1.12], [.17, .78, -1.12]], leun: .62, ver: 1, schaduw: [.5, .85], wip: .2 },
  chopper: { naam: 'Chopper', soort: 'motor', wat: 'Laadt een drift sneller op', top: 1.006, trek: 1, draai: .97, zwaar: .9, laad: 1.18, balk: [4, 3, 3],
    wiel: [[0, .36, 1.3, .36, .15, 1], [0, .37, -.72, .37, .36]], stuur: [1.0, .42, 0], zit: [.14, -.36, 'chopper'], uit: [[-.3, .4, -1.2], [-.3, .54, -1.2]], leun: .5, ver: 1.16, schaduw: [.55, .95] },
  cross: { naam: 'Crossmotor', soort: 'motor', wat: 'Trekt het snelst op', top: .986, trek: 1.4, draai: 1.08, zwaar: .65, balk: [2, 5, 5],
    wiel: [[0, .4, .86, .4, .16, 1], [0, .38, -.74, .38, .2]], stuur: [1.16, .44, 0], zit: [.5, -.3, 'cross'], uit: [[-.16, .92, -1.0], [-.16, .92, -1.0]], leun: .55, ver: 1.08, schaduw: [.5, .85], wip: .34 }
};
export const WAGENLIJST = Object.keys(WAGENS), wagen = (id) => WAGENS[id] || WAGENS.kart;

/* ---------- gereedschap ---------- */
// licht = minder hoeken en geen profiel op de banden, voor een telefoon die het anders niet haalt
function gereedschap(THREE, S, licht) {
  const weg = [], G = (g) => { weg.push(g); return g; }, n_ = (n) => licht ? Math.max(5, Math.round(n * .55)) : n;
  return { weg, G, licht,
    // romp uit doorsneden: [z, halve breedte, onderkant, bovenkant]. e klein = hoekig, 1 = rond
    romp: (st, m = 20, e = .62) => G(S.strook(st.map(([z, w, a, b]) => Array.from({ length: m }, (_, j) => { const h = -j / m * TAU, c = Math.cos(h), s = Math.sin(h); return [Math.sign(c) * Math.abs(c) ** e * w, (a + b) / 2 + Math.sign(s) * Math.abs(s) ** e * (b - a) / 2, z]; })), true)),
    buis: (pt, r0, r1 = r0, seg = 14, rond = 9) => { seg = n_(seg); rond = n_(rond); const c = new THREE.CatmullRomCurve3(pt.map((q) => new THREE.Vector3(...q))), g = G(new THREE.TubeGeometry(c, seg, 1, rond)), P = g.attributes.position, m = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { const t = Math.floor(i / (rond + 1)) / seg, r = lerp(r0, r1, t); c.getPointAt(Math.min(t, 1), m); P.setXYZ(i, m.x + (P.getX(i) - m.x) * r, m.y + (P.getY(i) - m.y) * r, m.z + (P.getZ(i) - m.z) * r); } return g; },
    boog: (r, d, hoek, seg = 16) => G(new THREE.TorusGeometry(r, d, n_(7), n_(seg), hoek)),
    draai: (pr, seg = 22) => G(new THREE.LatheGeometry(pr.map((q) => new THREE.Vector2(...q)), n_(seg)).rotateZ(-Math.PI / 2)) };
}
const IJZER = 0x5a5f78, CHROOM = 0xb4bace, DONKER = 0x23202e;

/* ---------- wielen: as langs x, straal 1, breedte 1 ---------- */
function autowiel(S, T, { velg = 0xf2b84a, spaak = 0x7a2018, noppen = 0, streep = null }) {
  const w = S.bouwer(), band = T.draai([[.62, -.5], [.9, -.5], [.98, -.42], [1, -.2], [1, .2], [.98, .42], [.9, .5], [.62, .5]]), v = T.draai([[0, .36], [.16, .4], [.2, .3], [.55, .3], [.64, .48], [.66, .4], [.62, 0]], 18);
  w.leg('glad', band, 0x1d1a26); if (noppen) for (let i = 0; i < noppen; i++) { const h = i / noppen * TAU; for (const k of [-1, 1]) w.leg('glad', S.doos(.42, .1, .17, .03), 0x322d3e, [k * .27, Math.cos(h + k * .12) * 1.0, Math.sin(h + k * .12) * 1.0], 1, [h + k * .12, 0, 0]); }
  else if (!T.licht) for (let i = 0; i < 14; i++) { const h = i / 14 * TAU; for (const k of [-1, 1]) w.leg('glad', S.vormen.kraal, 0x2c2838, [k * .24, Math.cos(h + k * .1) * .985, Math.sin(h + k * .1) * .985], [.2, .05, .09], [h, 0, 0]); }
  if (streep) for (const k of [-1, 1]) w.leg('glad', T.draai([[.8, 0], [.8, .03], [.86, .03], [.86, 0]], 26), streep, [k * .49, 0, 0], 1, [0, 0, 0]);
  for (const k of [0, Math.PI]) { w.leg('glad', v, velg, [0, 0, 0], 1, [0, k, 0]); for (let i = 0; i < 5; i++) { const h = i / 5 * TAU; w.leg('glad', S.vormen.kraal, spaak, [k ? -.31 : .31, Math.cos(h) * .38, Math.sin(h) * .38], [.05, .13, .09], [h, 0, 0]); } }
  return w.klaar().children[0];
}
function motorwiel(S, T, { velg = 0xf2b84a, spaken = 7, dik = .06, noppen = 0 }) {
  const w = S.bouwer(); w.leg('glad', T.draai([[.72, -.36], [.82, -.5], [.92, -.4], [.985, -.18], [1, 0], [.985, .18], [.92, .4], [.82, .5], [.72, .36]], 26), 0x1d1a26); w.leg('glad', T.draai([[.72, -.4], [.64, -.4], [.62, 0], [.64, .4], [.72, .4]], 26), velg);
  for (let i = 0; i < noppen; i++) { const h = i / noppen * TAU; for (const k of [-1, 0, 1]) w.leg('glad', S.doos(.3, .09, .12, .02), 0x322d3e, [k * .3, Math.cos(h + (k ? 0 : .13)) * (k ? .95 : 1), Math.sin(h + (k ? 0 : .13)) * (k ? .95 : 1)], 1, [h + (k ? 0 : .13), 0, 0]); }
  for (let i = 0; i < spaken; i++) { const h = i / spaken * TAU; w.leg('glad', S.vormen.staaf, velg, [0, Math.cos(h) * .36, Math.sin(h) * .36], [dik * 3, .6, dik], [h, 0, 0]); }
  w.leg('glad', S.vormen.staaf, CHROOM, [0, 0, 0], [.13, 1.5, .13], [0, 0, Math.PI / 2]); for (const k of [-1, 1]) w.leg('glad', T.draai([[.2, 0], [.44, 0], [.44, .06], [.2, .06]], 20), 0x9aa0b6, [k * .56, 0, 0]); return w.klaar().children[0];
}

/* ---------- de vormen. v = vast deel, l = lak, s = wat meedraait met het stuur (bij een motor in maten vanaf het balhoofd) ---------- */
const VORM = {
  // een laag drakenbootje op wielen, met horens als bumper en lampions als koplampen
  kart(S, T, K, v, l, s) {
    const { romp, buis, boog } = T, W = 0xffffff;
    l.leg('lak', romp([[-1.12, .02, .36, .4], [-1.1, .34, .28, .5], [-.98, .46, .22, .56], [-.7, .5, .18, .5], [-.3, .5, .17, .4], [.12, .5, .17, .42], [.34, .48, .17, .62], [.52, .45, .18, .66], [.8, .38, .2, .58], [1.08, .3, .22, .5], [1.3, .22, .25, .44], [1.4, .12, .29, .4], [1.42, .02, .33, .36]]), W, undefined, 1, null, 1, 0xb0b0b0);
    for (const k of [-1, 1]) {
      l.leg('lak', romp([[-.5, .02, .3, .34], [-.46, .11, .2, .44], [-.2, .15, .17, .48], [.2, .14, .17, .46], [.46, .1, .19, .4], [.54, .02, .28, .32]], 14), W, [k * .6, 0, 0], 1, null, 1, 0xa0a0a0);
      v.leg('goud', romp([[-.42, .012, .32, .36], [-.38, .02, .3, .38], [.38, .02, .29, .37], [.42, .012, .31, .35]], 8), K.goud, [k * .745, 0, 0]);
      for (const [x, y, z, r, b] of WAGENS.kart.wiel.filter((q) => q[0] * k > 0)) l.leg('lak', boog(r + .085, .05, 2.1, 14), W, [x, y, z], [1, 1, b * 11 + .4], [0, -Math.PI / 2, 0, 'YXZ'], 1.05);
      v.leg('goud', buis([[k * .16, .34, 1.26], [k * .36, .32, 1.36], [k * .52, .4, 1.46], [k * .56, .56, 1.5]], .06, .012), K.goud);
      v.leg('licht', S.vormen.kraal, 0xffb060, [k * .27, .5, 1.02], [.095, .105, .07], null, 2.6); v.leg('goud', S.vormen.ring, K.goud, [k * .27, .5, 1.03], [.1, .11, .1], [.12, 0, 0]);
      v.leg('glad', buis([[k * .22, .4, -.86], [k * .24, .46, -1.12], [k * .25, .66, -1.3]], .075, .095), 0x8d93ab); v.leg('goud', S.vormen.ring, K.goud, [k * .25, .66, -1.3], .098, [.9, 0, 0]); v.leg('licht', S.vormen.kraal, 0xff6a20, [k * .25, .645, -1.29], [.08, .08, .03], [-.75, 0, 0], 1.2);
      v.leg('glad', buis([[k * .34, .48, -.9], [k * .36, .66, -1.04], [k * .36, .76, -1.16]], .032, .026, 8, 6), IJZER); v.leg('goud', S.vormen.kraal, K.goud, [k * .7, .9, -1.2], .055);
      v.leg('glad', S.vormen.staaf, IJZER, [k * .4, .28, .84], [.045, .5, .045], [0, 0, Math.PI / 2]); v.leg('glad', S.vormen.staaf, IJZER, [k * .4, .34, -.74], [.055, .5, .055], [0, 0, Math.PI / 2]);
    }
    l.leg('lak', S.balk(1.38, .06, .32, .028, .1), W, [0, .79, -1.2], 1, [-.16, 0, 0], 1.05); v.leg('goud', S.balk(1.42, .03, .05, .012, .1), K.goud, [0, .83, -1.36], 1);
    for (let i = 0; i < 4; i++) v.leg('goud', S.vormen.kegel, K.goud, [0, .7 - i * .055, .56 + i * .17], [.035, .17 - i * .022, .07], [.5, 0, 0]);
    stoel(S, v, K, .44, -.42); v.leg('glad', buis([[0, .52, .42], [0, .88, .15]], .03, .03, 4, 6), IJZER); wieltje(S, s, K); return autowiel(S, T, {});
  },
  // lang en plat, losse wielen, grote vleugels voor en achter
  racer(S, T, K, v, l, s) {
    const { romp, buis } = T, W = 0xffffff;
    l.leg('lak', romp([[-1.36, .02, .4, .46], [-1.32, .16, .3, .56], [-1.0, .24, .2, .74], [-.8, .3, .16, .8], [-.72, .34, .15, .62], [-.3, .4, .14, .46], [.16, .38, .14, .46], [.34, .34, .15, .6], [.56, .28, .17, .6], [.9, .2, .19, .5], [1.3, .14, .2, .4], [1.62, .1, .2, .32], [1.76, .05, .21, .28], [1.78, .01, .24, .25]], 22, .7), W, undefined, 1, null, 1, 0xa8a8a8);
    // luchthapper achter het hoofd, met een vin naar de staart
    l.leg('lak', romp([[-1.3, .015, .6, .84], [-1.1, .03, .6, 1.0], [-.88, .09, .6, 1.12], [-.78, .13, .6, 1.16], [-.74, .13, .62, 1.15]], 14, .8), W, undefined, 1, null, 1, 0xc0c0c0); v.leg('glad', S.vormen.kraal, 0x0c0a12, [0, 1.05, -.735], [.09, .075, .02]); v.leg('goud', S.vormen.ring, K.goud, [0, 1.05, -.735], [.095, .08, .12]);
    for (const k of [-1, 1]) {
      l.leg('lak', romp([[-.92, .03, .24, .34], [-.8, .12, .16, .42], [-.4, .2, .13, .5], [.1, .22, .13, .54], [.34, .2, .15, .54], [.38, .17, .18, .5]], 16, .6), W, [k * .46, 0, 0], 1, null, 1, 0x909090); v.leg('glad', S.doos(.3, .26, .04, .02), 0x0c0a12, [k * .46, .345, .375]); v.leg('goud', S.doos(.36, .03, .05, .012), K.goud, [k * .46, .5, .39]);
      v.leg('goud', romp([[-.8, .008, .2, .24], [.3, .014, .19, .25]], 6), K.goud, [k * .69, .08, 0]);
      // draagarmen naar de wielen
      for (const [z0, z1, y0, y1, x] of [[1.0, 1.16, .42, .38, .72], [1.3, 1.16, .34, .24, .72], [-.78, -.92, .46, .46, .66], [-1.1, -.92, .36, .28, .66]]) v.leg('glad', buis([[k * .12, y0, z0], [k * x, y1, z1]], .024, .02, 2, 6), DONKER);
      v.leg('licht', S.vormen.kraal, 0xffd9a0, [k * .115, .37, 1.4], [.05, .032, .1], [0, k * .25, k * .5], 2.6); v.leg('licht', S.vormen.kraal, 0xff2a20, [k * .1, .5, -1.33], [.05, .04, .02], null, 2);
      v.leg('glad', buis([[k * .12, .42, -1.2], [k * .12, .46, -1.4]], .07, .075, 4), 0x8d93ab); mond(S, v, K, [k * .12, .46, -1.4], .076);
      // eindplaten van de vleugels
      l.leg('lak', S.doos(.035, .2, .46, .015), W, [k * .8, .22, 1.72], 1, null, .9); l.leg('lak', S.doos(.035, .42, .46, .015), W, [k * .66, .98, -1.28], 1, null, .9); v.leg('goud', S.doos(.045, .035, .48, .012), K.goud, [k * .66, 1.2, -1.28]); v.leg('glad', buis([[k * .1, .6, -1.16], [k * .14, .92, -1.28]], .028, .028, 3, 6), DONKER);
      v.leg('goud', buis([[k * .1, .3, 1.66], [k * .18, .34, 1.86], [k * .22, .46, 1.94]], .04, .008, 8, 7), K.goud);
    }
    l.leg('lak', S.balk(1.58, .035, .3, .015), W, [0, .15, 1.7], 1, [.1, 0, 0]); v.leg('glad', S.balk(1.54, .03, .15, .012), DONKER, [0, .24, 1.58], 1, [.3, 0, 0]); l.leg('lak', S.balk(1.3, .04, .34, .018), W, [0, 1.04, -1.3], 1, [-.2, 0, 0]); v.leg('glad', S.balk(1.3, .035, .16, .014), DONKER, [0, 1.17, -1.44], 1, [-.5, 0, 0]);
    for (let i = 0; i < 4; i++) v.leg('goud', S.vormen.kegel, K.goud, [0, .62 - i * .055, .64 + i * .19], [.028, .13 - i * .018, .07], [.5, 0, 0]);
    stoel(S, v, K, .34, -.42, .5); wieltje(S, s, K, .16); return autowiel(S, T, { velg: 0x3a3a4c, spaak: 0xf2b84a, streep: 0xffc040 });
  },
  // hoog op dikke banden, een open cabine met een rolbeugel vol lampen
  truck(S, T, K, v, l, s) {
    const { romp, buis, boog } = T, W = 0xffffff;
    l.leg('lak', romp([[-1.3, .5, .78, 1.02], [-1.26, .58, .72, 1.08], [-.86, .6, .7, 1.1], [-.8, .56, .7, 1.0], [-.3, .54, .68, .86], [.2, .56, .68, .9], [.32, .57, .68, 1.14], [.6, .56, .68, 1.17], [1.0, .52, .7, 1.1], [1.24, .46, .74, 1.0], [1.3, .4, .78, .94]], 24, .42), W, undefined, 1, null, 1, 0x9a9a9a);
    v.leg('glad', S.doos(.62, .16, 2.2, .05), DONKER, [0, .62, 0]); for (const z of [.92, -.9]) { v.leg('glad', S.vormen.staaf, IJZER, [0, .54, z], [.07, 1.3, .07], [0, 0, Math.PI / 2]); v.leg('glad', S.vormen.kraal, 0x7a2018, [0, .54, z], [.16, .16, .16]); }
    for (const k of [-1, 1]) {
      for (const z of [.92, -.9]) { l.leg('lak', boog(.66, .055, 2.2, 16), W, [k * .8, .54, z], [1, 1, 5], [0, -Math.PI / 2, 0, 'YXZ'], 1.05); v.leg('goud', buis([[k * .4, .56, z + .12], [k * .46, .82, z + .06]], .05, .05, 3, 8), K.goud); for (let i = 0; i < 4; i++) v.leg('glad', S.vormen.ring, CHROOM, [k * (.41 + i * .012), .61 + i * .055, z + .11 - i * .012], .07, [Math.PI / 2, 0, 0]); }
      v.leg('goud', S.doos(.05, .05, 1.0, .02), K.goud, [k * .6, .8, 0]); v.leg('glad', S.doos(.16, .05, .8, .02), IJZER, [k * .66, .66, 0]);
      // horens op de neus, koplampen, uitlaten rechtop achter de stoel
      v.leg('goud', buis([[k * .34, .98, 1.2], [k * .56, .98, 1.32], [k * .72, 1.12, 1.36], [k * .74, 1.32, 1.3]], .075, .012), K.goud); v.leg('licht', S.vormen.kraal, 0xffc070, [k * .3, .92, 1.275], [.11, .1, .05], null, 2.6); v.leg('goud', S.vormen.ring, K.goud, [k * .3, .92, 1.285], [.12, .11, .16]); v.leg('licht', S.vormen.kraal, 0xff2a20, [k * .46, .94, -1.3], [.07, .05, .03], null, 2);
      v.leg('glad', buis([[k * .56, .8, -.66], [k * .56, 1.2, -.68], [k * .56, 1.62, -.74]], .065, .075, 8), 0x8d93ab); mond(S, v, K, [k * .56, 1.62, -.74], .076, [Math.PI / 2, 0, 0]); for (const y of [1.05, 1.35]) v.leg('goud', S.vormen.ring, K.goud, [k * .56, y, -.69], .074, [Math.PI / 2, 0, 0]);
      v.leg('glad', buis([[k * .44, .98, -.72], [k * .44, 1.42, -.78], [k * .4, 1.98, -.8], [k * .3, 2.07, -.8]], .045, .045, 12, 8), DONKER);
    }
    v.leg('glad', S.vormen.staaf, DONKER, [0, 2.07, -.8], [.045, .62, .045], [0, 0, Math.PI / 2]); for (const x of [-.3, -.1, .1, .3]) { v.leg('glad', S.vormen.kraal, DONKER, [x, 2.17, -.81], [.09, .09, .07]); v.leg('licht', S.vormen.kraal, 0xffe0a0, [x, 2.17, -.765], [.07, .07, .04], null, 2.4); }
    v.leg('glad', S.doos(.9, .24, .06, .03), 0x14121c, [0, .84, 1.3]); for (let i = -3; i <= 3; i++) v.leg('goud', S.vormen.kegel, 0xf4ecd8, [i * .12, .8, 1.34], [.045, .15, .04], [Math.PI, 0, 0]); v.leg('glad', S.balk(1.25, .12, .1, .04, .05), CHROOM, [0, .66, 1.36]);
    for (let i = 0; i < 4; i++) v.leg('goud', S.vormen.kegel, K.goud, [0, 1.22 - i * .02, .5 + i * .18], [.045, .19 - i * .02, .08], [.4, 0, 0]);
    stoel(S, v, K, .9, -.42); v.leg('glad', buis([[0, .98, .42], [0, 1.34, .18]], .03, .03, 4, 6), IJZER); wieltje(S, s, K, .2); return autowiel(S, T, { noppen: 15 });
  },
  // laag en scherp, met een drakenkop als kuip
  racemotor(S, T, K, v, l, s) {
    const { romp, buis } = T, W = 0xffffff;
    l.leg('lak', romp([[-.06, .1, .74, .88], [.0, .15, .72, .98], [.16, .2, .7, 1.06], [.34, .19, .74, 1.06], [.46, .12, .8, 1.0]], 18, .8), W);   // tank
    l.leg('lak', romp([[-.62, .06, .3, .36], [-.5, .15, .24, .44], [-.1, .2, .2, .56], [.3, .22, .22, .72], [.5, .2, .32, .78], [.6, .12, .44, .76], [.62, .03, .5, .7]], 16, .7), W, undefined, 1, null, 1, 0x8a8a8a);   // onderkuip
    l.leg('lak', romp([[-1.12, .02, .98, 1.02], [-1.06, .07, .93, 1.05], [-.8, .12, .82, .98], [-.62, .15, .74, .88], [-.5, .14, .72, .82]], 14, .7), W);   // kont
    v.leg('glad', S.doos(.27, .08, .5, .04), K.stof, [0, .86, -.3], 1, [-.06, 0, 0]); v.leg('glad', S.doos(.2, .1, .18, .04), K.stof, [0, .97, -.62], 1, [.5, 0, 0]);
    for (const k of [-1, 1]) {
      v.leg('glad', buis([[k * .14, .62, -.24], [k * .13, .42, -.5], [k * .15, .35, -.76]], .05, .036, 8, 8), IJZER); v.leg('goud', S.vormen.kraal, K.goud, [k * .16, .35, -.76], [.03, .06, .06]);
      v.leg('glad', buis([[k * .12, .3, -.3], [k * .17, .5, -.62], [k * .17, .74, -.98]], .045, .06), 0x8d93ab); mond(S, v, K, [k * .17, .74, -.98], .062, [.6, 0, 0]); v.leg('glad', S.doos(.16, .03, .06, .01), IJZER, [k * .26, .44, -.42]);
      v.leg('goud', romp([[-.4, .006, .3, .33], [.1, .012, .36, .42], [.5, .006, .56, .6]], 6), K.goud, [k * .205, 0, 0]); v.leg('licht', S.vormen.kraal, 0xff2a20, [k * .045, 1.0, -1.11], [.04, .025, .02], null, 2.2);
      // de kop: schuine ogen en horens die mee sturen
      s.leg('licht', S.vormen.kraal, 0xffd070, [k * .09, .0, .34], [.065, .03, .05], [0, k * .5, k * .5], 3); s.leg('goud', buis([[k * .09, .1, .2], [k * .17, .2, .1], [k * .2, .32, -.06]], .035, .006, 8, 7), K.goud);
      s.leg('glad', S.vormen.staaf, 0x9a9fb6, [k * .115, -.3, .2], [.035, .72, .035], [-.565, 0, 0]); s.leg('glad', buis([[k * .06, .04, .02], [k * .2, .05, -.02], [k * .34, .02, -.1]], .024, .024, 6, 7), IJZER); s.leg('glad', S.vormen.staaf, 0x14121c, [k * .33, .025, -.095], [.038, .14, .038], [0, k * .35, Math.PI / 2]);
    }
    s.leg('lak', romp([[.06, .2, -.16, .12], [.14, .2, -.18, .14], [.28, .15, -.16, .09], [.42, .08, -.12, .02], [.5, .03, -.09, -.03], [.52, .005, -.07, -.05]], 16, .8), W); s.leg('glad', romp([[.0, .15, .1, .3], [.12, .15, .1, .24], [.26, .09, .06, .1]], 12, .9), 0x3a5a8c);
    s.leg('lak', T.boog(.42, .03, 1.9, 14), W, [0, WAGENS.racemotor.wiel[0][1] - WAGENS.racemotor.stuur[0], WAGENS.racemotor.wiel[0][2] - WAGENS.racemotor.stuur[1]], [1, 1, 3.4], [0, -Math.PI / 2, 0, 'YXZ']);
    for (let i = 0; i < 4; i++) v.leg('goud', S.vormen.kegel, K.goud, [0, 1.02 + i * .012, -.74 - i * .09], [.022, .12 - i * .014, .05], [-.6, 0, 0]);
    return motorwiel(S, T, { velg: 0xf2b84a, spaken: 5, dik: .1 });
  },
  // lang en laag, hoge hoorns als stuur, een dik achterwiel
  chopper(S, T, K, v, l, s) {
    const { romp, buis } = T, W = 0xffffff, C = CHROOM;
    l.leg('lak', romp([[-.08, .05, .74, .8], [.0, .13, .7, .88], [.14, .19, .69, .95], [.3, .16, .74, .97], [.42, .06, .82, .95], [.44, .01, .87, .92]], 18, 1), W); v.leg('goud', S.vormen.kraal, K.goud, [0, .97, .2], [.05, .02, .05]);
    l.leg('lak', T.boog(.45, .035, 2.5, 18), W, [0, .37, -.72], [1, 1, 5.8], [0, -Math.PI / 2, -.35, 'YXZ']); v.leg('glad', S.doos(.34, .1, .38, .05), K.stof, [0, .66, -.22], 1, [-.05, 0, 0]); v.leg('glad', S.doos(.3, .3, .07, .03), K.stof, [0, .82, -.5], 1, [-.35, 0, 0]);
    // blok met twee cilinders in V
    v.leg('glad', S.vormen.rol, 0x6a7088, [0, .38, .08], [.17, .3, .17], [0, 0, Math.PI / 2]); for (const k of [-1, 1]) { for (let i = 0; i < 5; i++) v.leg('glad', S.vormen.rol, i % 2 ? 0x4a4f62 : C, [0, .47 + i * .042, .09 + k * (.07 + i * .026)], [.105, .03, .105], [k * .5, 0, 0]); v.leg('goud', S.vormen.kraal, K.goud, [0, .69, .09 + k * .2], [.1, .045, .1], [k * .5, 0, 0]); }
    v.leg('glad', buis([[0, .98, .4], [0, .62, .42], [0, .3, .3], [0, .27, -.2], [0, .36, -.7]], .04, .04, 16, 8), DONKER);
    for (const k of [-1, 1]) { v.leg('glad', buis([[k * .13, .72, -.3], [k * .2, .5, -.6], [k * .21, .37, -.72]], .032, .032, 6, 7), DONKER); v.leg('glad', buis([[k * .1, .3, .3], [k * .28, .32, .52]], .025, .025, 3, 6), C); v.leg('glad', S.doos(.13, .03, .2, .012), IJZER, [k * .3, .34, .54]); v.leg('licht', S.vormen.kraal, 0xff2a20, [k * .06, .76, -1.02], [.045, .035, .025], null, 2.2);
      const L = Math.hypot(WAGENS.chopper.wiel[0][1] - 1, WAGENS.chopper.wiel[0][2] - .42); s.leg('glad', S.vormen.staaf, C, [k * .1, (WAGENS.chopper.wiel[0][1] - 1) / 2, (WAGENS.chopper.wiel[0][2] - .42) / 2], [.032, L + .1, .032], [-Math.atan2(WAGENS.chopper.wiel[0][2] - .42, 1 - WAGENS.chopper.wiel[0][1]), 0, 0]);
      s.leg('goud', buis([[k * .04, .06, 0], [k * .2, .1, .0], [k * .3, .34, -.02], [k * .36, .42, -.16], [k * .38, .42, -.3]], .03, .024, 14, 8), K.goud); s.leg('glad', buis([[k * .368, .42, -.2], [k * .385, .42, -.36]], .042, .042, 3, 8), 0x14121c); s.leg('goud', S.vormen.kegel, K.goud, [k * .2, .16, .08], [.025, .14, .025], [.3, 0, -k * .9]); }
    for (const y of [.4, .54]) { v.leg('glad', buis([[-.12, y + .06, .16], [-.26, y - .06, .1], [-.3, y - .04, -.4], [-.3, y, -1.16]], .042, .055, 14), C); mond(S, v, K, [-.3, y, -1.16], .056); }
    s.leg('goud', S.vormen.kraal, K.goud, [0, .02, .14], [.105, .105, .09]); s.leg('licht', S.vormen.kraal, 0xffc878, [0, .02, .2], [.082, .082, .05], null, 2.8); s.leg('lak', T.boog(.41, .025, 1.5, 12), W, [0, WAGENS.chopper.wiel[0][1] - 1, WAGENS.chopper.wiel[0][2] - .42], [1, 1, 3.6], [0, -Math.PI / 2, .25, 'YXZ']);
    for (let i = 0; i < 5; i++) { const h = .1 + i * .3; v.leg('goud', S.vormen.kegel, K.goud, [0, .37 + Math.cos(h) * .5, -.72 - Math.sin(h) * .5], [.024, .13, .045], [-h, 0, 0]); }
    return motorwiel(S, T, { velg: 0xe4e8f4, spaken: 14, dik: .035 });
  },
  // hoog op de poten, noppenbanden en spatborden als snavels
  cross(S, T, K, v, l, s) {
    const { romp, buis } = T, W = 0xffffff, w0 = WAGENS.cross.wiel[0], ry = w0[1] - WAGENS.cross.stuur[0], rz = w0[2] - WAGENS.cross.stuur[1];
    l.leg('lak', romp([[-.1, .09, .92, 1.02], [.04, .15, .8, 1.09], [.2, .2, .74, 1.13], [.36, .19, .78, 1.12], [.46, .09, .86, 1.06]], 16, .7), W); l.leg('lak', romp([[-1.2, .05, 1.12, 1.14], [-1.0, .13, 1.06, 1.1], [-.7, .15, .96, 1.04], [-.5, .12, .9, .99]], 12, .5), W); v.leg('glad', S.doos(.23, .1, .86, .045), K.stof, [0, 1.06, -.36], 1, [.04, 0, 0]);
    v.leg('glad', S.doos(.26, .34, .34, .06), 0x6a7088, [0, .56, .1]); for (let i = 0; i < 5; i++) v.leg('glad', S.doos(.22, .022, .24, .008), i % 2 ? 0x4a4f62 : CHROOM, [0, .72 + i * .04, .14]);
    for (const k of [-1, 1]) {
      l.leg('lak', S.doos(.03, .3, .42, .014), W, [k * .2, .84, .34], 1, [.35, k * .14, k * .06]); v.leg('goud', S.doos(.035, .05, .36, .014), K.goud, [k * .206, .86, .33], 1, [.35, k * .14, k * .06]); l.leg('lak', S.doos(.03, .24, .36, .014), W, [k * .13, .88, -.62], 1, [-.3, 0, 0]);
      v.leg('glad', buis([[k * .1, .96, .4], [k * .13, .5, .32], [k * .12, .36, .0], [k * .12, .56, -.22]], .03, .03, 12, 7), 0xc22b34); v.leg('glad', buis([[k * .12, .5, -.2], [k * .13, .42, -.5], [k * .14, .38, -.74]], .042, .032, 6, 8), IJZER); v.leg('glad', S.doos(.16, .03, .07, .01), IJZER, [k * .22, .42, -.12]);
      const L = Math.hypot(ry, rz), a = -Math.atan2(rz, -ry); s.leg('goud', S.vormen.staaf, K.goud, [k * .1, ry * .28, rz * .28], [.042, L * .62, .042], [a, 0, 0]); s.leg('glad', S.vormen.staaf, CHROOM, [k * .1, ry * .72, rz * .72], [.03, L * .6, .03], [a, 0, 0]);
      s.leg('glad', buis([[0, .06, .02], [k * .14, .08, .0], [k * .24, .16, -.04], [k * .4, .15, -.13]], .024, .024, 8, 7), IJZER); s.leg('glad', S.vormen.staaf, 0x14121c, [k * .385, .152, -.12], [.036, .14, .036], [0, k * .4, Math.PI / 2]); s.leg('goud', buis([[k * .07, .16, .16], [k * .13, .28, .1], [k * .14, .4, -.02]], .03, .006, 7, 7), K.goud);
    }
    v.leg('glad', buis([[0, .8, -.24], [0, .6, -.36]], .06, .05, 3, 9), K.goud); v.leg('glad', buis([[-.06, .6, .28], [-.17, .5, .34], [-.19, .62, .0], [-.17, .86, -.5], [-.16, .92, -.94]], .036, .07, 16), 0x8d93ab); mond(S, v, K, [-.16, .92, -.94], .072, [.12, 0, 0]);
    s.leg('lak', S.doos(.26, .34, .05, .024), W, [0, .06, .17], 1, [-.3, 0, 0]); s.leg('licht', S.vormen.kraal, 0xffd070, [0, .02, .2], [.08, .055, .03], [-.3, 0, 0], 2.6); s.leg('lak', romp([[-.34, .06, -.02, .02], [-.1, .09, .02, .06], [.2, .09, .0, .035], [.46, .03, -.1, -.08]], 10, .6), W, [0, ry + .54, rz]);
    v.leg('licht', S.vormen.kraal, 0xff2a20, [0, 1.07, -1.17], [.06, .03, .02], null, 2.2); for (let i = 0; i < 4; i++) v.leg('goud', S.vormen.kegel, K.goud, [0, 1.13 + i * .02, -.84 - i * .09], [.022, .12 - i * .015, .05], [-.6, 0, 0]);
    return motorwiel(S, T, { velg: 0x3a6ad0, spaken: 14, dik: .035, noppen: 20 });
  }
};
function mond(S, v, K, p, r, rot = null) { v.leg('goud', S.vormen.ring, K.goud, p, [r, r, r * 1.6], rot); v.leg('glad', S.vormen.kraal, 0x0c0a12, p, [r * .97, r * .97, .012], rot); }
function stoel(S, v, K, y, z, b = .62) { v.leg('glad', S.doos(b + .04, .46, .16, .075), K.stof, [0, y + .22, z - .28], 1, [-.2, 0, 0]); v.leg('glad', S.doos(b, .14, .56, .06), K.stof, [0, y, z]); for (const k of [-1, 1]) v.leg('goud', S.vormen.kraal, K.goud, [k * .27, y + .44, z - .35], .05); }
function wieltje(S, s, K, r = .19) { s.leg('glad', S.vormen.ring, K.houtDonker, [0, 0, 0], r); s.leg('goud', S.vormen.kraal, K.goud, [0, 0, 0], .05); for (const h of [0, 2.1, 4.2]) s.leg('goud', S.vormen.staaf, K.goud, [Math.sin(h) * .09, Math.cos(h) * .09, 0], [.014, .18, .014], [0, 0, -h]); }

// geeft { vast: [mesh], stuur: [mesh], wiel: mesh }. Een mesh met naam 'lak' krijgt de kleur van de rijder
export function bouwWagen(THREE, S, id, licht = false) {
  const T = gereedschap(THREE, S, licht), v = S.bouwer(), s = S.bouwer(), wiel = VORM[id](S, T, S.K, v, v, s), uit = { vast: v.klaar().children, stuur: s.klaar().children, wiel }; T.weg.forEach((g) => g.dispose()); return uit;
}

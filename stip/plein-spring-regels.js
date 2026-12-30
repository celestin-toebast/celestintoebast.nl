// Sterrensprong, de regels: levels, springen, landen, bewegende dingen en tegenstanders. Zonder beeld en in vaste stapjes (DT), zodat een robot in node kan narekenen of alles te halen is.
// x = opzij, y = omhoog, vooruit = -z. Bewegende platforms volgen alleen de klok (S.t); wat door spelers gebeurt (krakende brug, wolk, lantaarn, schakelaar) staat in lijsten per platform.
// Nieuw level: een regel in LEVELS. De bouwer schuift een plek mee: p(gat, opzij, omhoog, breed, diep, meer) zet het volgende eiland neer, met `gat` meter lucht ertussen.
const TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const DT = 1 / 60;
// samen: gewoon springen haalt 2,3 m hoog en 5 m ver, met fladderen 3,4 m hoog en 8 m ver. Elk gat in de levels blijft daar ruim onder
export const M = { loop: 6.3, sprong: 10.2, zwOp: 22, zwLos: 52, zwNeer: 30, val: 17, fladder: 5.4, fladderT: .36, veer: 15.6, stuit: 9, stuitHoog: 12.4, straal: .36, hoog: 1.4, rand: .24, hup: .55, coyote: .14, buffer: .16, onk: 1.6, hart: 3 };
const kGrond = 1 - Math.exp(-DT * 13), kStop = 1 - Math.exp(-DT * 17), kLucht = 1 - Math.exp(-DT * 6.5), kWind = 1 - Math.exp(-DT * 5), kIjs = 1 - Math.exp(-DT * 3.4), kGlij = 1 - Math.exp(-DT * 1.9);   // op ijs kom je traag op gang en rem je traag

/* ---------- de bouwer ---------- */
// meer: rond, soort ('breek' 'wolk' 'lantaarn' 'veer', 'ijs' = glad, 'kristal' = is er even en dan even niet: duur, fase, er = welk deel van de tijd), as ('x' 'y' 'z') + ver + duur + fase = schuift heen en weer, kleur (0 of 1 = bestaat alleen als de schakelaar zo staat), tp = tussenpunt,
// munt [x, y, z] = grote munt, bol / prik = tegenstander die heen en weer loopt (hoe ver), zwaai [lengte, duur, armen] = draaiende balk, zij = telt niet mee voor de weg, stof: 0 = geen sterrenstof, d = versiering (boom, poort, lantaarn)
function bouwer() {
  const P = [], munten = [], stof = [], wezens = [], wind = [], zwaai = [], schakels = [], C = { x: 0, y: 0, z: 0, b: 0 }; let vorig = -1, ster = null;
  const zet = (x, y, z, w, d, o) => { const i = P.length, p = { i, x, y, z, a: w / 2, b: d / 2, n: o.rond ? 2 : 5, dik: o.dik || 1.1, soort: o.soort || 'vast', as: o.as || '', ver: o.ver || 0, duur: o.duur || 4, fase: o.fase || 0, er: o.er || .62, baan: o.baan || null, naar: o.naar || null, kleur: o.kleur, veer: o.veer || 1, tp: !!o.tp, zij: !!o.zij, d: o.d || '', van: o.van ?? vorig }; P.push(p);
    for (const m of o.munt ? (Array.isArray(o.munt[0]) ? o.munt : [o.munt]) : []) munten.push({ i: munten.length, p: i, dx: m[0], dy: m[1], dz: -m[2] });
    for (const s of ['bol', 'prik']) if (o[s]) wezens.push({ i: wezens.length, soort: s, p: i, as: o.langs || 'x', ver: o[s], duur: o.wt || 4, fase: o.wf || 0, dx: 0, dy: 0, dz: -(o.wz || 0) });
    if (o.zwaai) zwaai.push({ i: zwaai.length, p: i, l: o.zwaai[0], duur: o.zwaai[1], n: o.zwaai[2] || 1 });
    if (o.schakel) schakels.push({ i: schakels.length, p: i, dx: o.schakel[0], dz: -o.schakel[1], terug: o.schakel[2] || 0 });
    return p; };
  // sterrenstof wijst de weg: een boogje over het gat van het vorige naar dit eiland
  const boog = (p, gat, dy) => { if (vorig < 0) return; const q = P[vorig], z0 = q.z - q.b + .4, z1 = p.z + p.b - .4, y0 = q.y, n = gat > 2.6 ? 4 : 3; for (let k = 0; k < n; k++) { const f = (k + .5) / n; stof.push({ x: q.x + (p.x - q.x) * f, y: y0 + dy * f + .9 + 1.5 * Math.sin(f * Math.PI), z: z0 + (z1 - z0) * f }); } };
  const L = {
    P, munten, stof, wezens, wind, zwaai, schakels, C, get ster() { return ster; },
    p(gat, dx, dy, w, d, o = {}) {
      const uz = o.as === 'z' ? o.ver : 0, z = C.z - C.b - gat - d / 2 - uz, x = C.x + dx, y = C.y + dy, p = zet(x, y, z, w, d, o); if (o.stof !== 0 && P[vorig] && gat > .9 && ![p, P[vorig]].some((q) => q.as || q.baan || q.naar || q.soort === 'veer') && p.i % 5 !== 2) boog(p, gat, dy);
      if (d >= 7 && o.stof !== 0 && !o.zwaai && !o.schakel) for (let k = 0; k < 3; k++) stof.push({ x: x + (k - 1) * .0, y: y + .8, z: z + 1.3 - k * 1.3 });
      vorig = p.i; Object.assign(C, { x, y, z, b: d / 2 + uz }); if (o.naar) Object.assign(C, { x: x + o.naar[0], y: y + o.naar[1], z: z - o.naar[2] }); return L; },
    // naast de weg, voor een grote munt: plek ten opzichte van het laatste eiland (vooruit = plus)
    zij(dx, dy, dz, w, d, o = {}) { zet(C.x + dx, C.y + dy, C.z - dz, w, d, { ...o, zij: true, stof: 0 }); return L; },
    // molen: n bakjes die samen ronddraaien. plat = als een draaimolen, anders rechtop als een windmolen (je stapt onder in en boven uit)
    molen(gat, dx, dy, R, n, duur, { plat = false, w = plat ? 2.4 : 2.8, munt = null } = {}) {
      const rz = plat ? R : 0, cz = C.z - C.b - gat - w / 2 - rz, cx = C.x + dx, cy = C.y + dy + (plat ? 0 : R); let eerst = -1; for (let i = 0; i < n; i++) { const q = zet(cx, cy, cz, w, w, { rond: true, dik: .5, baan: { R, plat, f: i / n, duur }, munt: munt && i === 0 ? munt : null, soort: 'bak' }); if (i) q.zij = true; else eerst = q.i; }
      L.molens.push({ x: cx, y: cy, z: cz, R, n, duur, plat, w }); vorig = eerst; Object.assign(C, { x: cx, y: plat ? cy : cy + R - .7, z: cz, b: rz + w / 2 }); return L; }, molens: [],
    waai(dx, dy, dz, a, h, b, wx, wy, wz, aan = 0, uit = 0, fase = 0) { wind.push({ i: wind.length, x: C.x + dx, y: C.y + dy, z: C.z - dz, a, h, b, wx, wy, wz: -wz, aan, uit, fase }); return L; },
    // vliegend wezentje: van platform los, plek ten opzichte van het laatste eiland. Je kunt erop stuiteren, hij komt terug
    vlieg(dx, dy, dz, as = 'y', ver = .5, duur = 3, fase = 0) { wezens.push({ i: wezens.length, soort: 'vlieg', p: -1, as, ver, duur, fase, dx: C.x + dx, dy: C.y + dy, dz: C.z - dz }); return L; },
    // munt los in de lucht
    munt(dx, dy, dz) { munten.push({ i: munten.length, p: -1, dx: C.x + dx, dy: C.y + dy, dz: C.z - dz }); return L; },
    rij(dx, dy, dz, n, sx, sy, sz) { for (let k = 0; k < n; k++) stof.push({ x: C.x + dx + sx * k, y: C.y + dy + sy * k, z: C.z - dz - sz * k }); return L; },
    eind(gat = 2, dx = 0, dy = 0) { L.p(gat, dx, dy, 9, 9, { rond: true, d: 'eind', stof: 0 }); ster = { x: C.x, y: C.y, z: C.z - .6 }; return L; }
  };
  return L;
}

/* ---------- de levels ---------- */
export const WERELDEN = [{ naam: 'Bloesemlucht', wat: 'Een heldere ochtend boven de wolken' }, { naam: 'Lampionnacht', wat: 'Tussen de lichtjes en de sterren' }, { naam: 'Noorderlicht', wat: 'Glad ijs en flonkerend kristal' }];
export const LEVELS = [
  { naam: 'De eerste sprong', wereld: 0, tijd: 70, zin: 'Houd Spring vast om hoger te komen. Tik in de lucht nog eens om te fladderen.', maak: (L) => L
    .p(0, 0, 0, 8, 9, { d: 'start' }).p(1.6, 0, 0, 6, 6, { d: 'bloem' }).p(2, 1.5, .4, 5, 5).p(2.2, -2.5, .5, 5, 5, { d: 'boom' }).p(2.4, 0, .8, 4, 4)
    .p(2, 2, 0, 7, 9, { bol: 2, d: 'boom', munt: [2.4, 2.9, 2], tp: true }).p(2.6, -1, 1, 4, 4).p(2.4, -2.4, 1, 3.6, 3.6, { rond: true }).p(2.4, 1.5, 1, 6, 7, { tp: true })
    .p(3, 0, 0, 3.4, 3.4, { rond: true }).p(3, 2, 0, 3.4, 3.4, { rond: true }).zij(4.6, .4, 1, 3, 3, { rond: true, munt: [0, .9, 0] }).p(3, -1.5, .6, 6, 8, { bol: 2, wt: 3.4, d: 'boom' })
    .p(3.4, 0, -.6, 4, 4).p(1.4, 2.4, 1.7, 4, 4, { d: 'bloem' }).p(1.4, -2.4, 1.7, 4, 4, { munt: [0, 3.6, 0] }).p(1.6, 0, 1.7, 7, 8, { tp: true, d: 'boom' })
    .p(4.4, 0, -1, 5, 5, { stof: 1 }).p(4.6, -1.5, -.6, 4.4, 4.4).p(3, 2.5, .6, 4, 9, { bol: 3, langs: 'z', wt: 4.4, tp: true }).zij(-4.8, 1.4, 0, 2.8, 2.8, { rond: true, munt: [0, .9, 0] }).p(3.2, -2, 1, 3.2, 3.2, { rond: true })
    .p(3.2, -2, 1, 3.2, 3.2, { rond: true }).p(3.2, 2, .8, 3.2, 3.2, { rond: true }).p(3, 2, 1, 7, 7, { bol: 2, d: 'bloem' }).vlieg(0, 1.7, 6.6).munt(0, 5.6, 7).p(4.6, 0, 0, 4.4, 4.4).eind(3, 0, .6) },

  { naam: 'Boing!', wereld: 0, tijd: 75, zin: 'Een veerkussen gooit je hoog de lucht in. Stuur bij in de lucht.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).p(1.6, 0, 0, 3, 3, { soort: 'veer', rond: true, veer: .9 }).rij(0, 2.4, 0, 4, 0, .9, .5).p(1.6, 0, 3.4, 6, 6, { d: 'boom' }).p(2.4, 1.5, 0, 4, 4)
    .p(2, 0, -.4, 3, 3, { soort: 'veer', rond: true }).p(2, -2, 4.2, 6, 7, { bol: 2, d: 'bloem', munt: [-2, .9, -1], tp: true }).p(2.6, 2, .4, 4, 4).p(4, 0, -.5, 3, 3, { soort: 'veer', rond: true }).p(5, 0, 1, 7, 7, { tp: true, d: 'boom' })
    .p(1.6, -2, -.4, 3, 3, { soort: 'veer', rond: true }).rij(1, 3, 1.4, 3, .7, .5, .8).p(3, 4, 2, 3, 3, { soort: 'veer', rond: true }).p(3, -4, 2, 3, 3, { soort: 'veer', rond: true }).munt(0, 6.2, 1.2).p(2.6, 2, 3, 6, 6, { d: 'bloem' })
    .p(3, 0, -.5, 5, 10, { bol: 2, wz: 1, wt: 3 }).p(2.6, 2.5, 1, 3.4, 3.4, { rond: true }).p(2, -2.5, 0, 6, 6, { tp: true }).zij(4.4, 0, 2, 2.6, 2.6, { soort: 'veer', rond: true }).zij(6.4, 5, 6, 3, 3, { rond: true, munt: [0, .9, 0] })
    .p(4.8, 0, -.4, 3, 3, { soort: 'veer', rond: true }).p(6.4, 0, 0, 3, 3, { soort: 'veer', rond: true }).rij(0, 5, 3.6, 3, 0, .3, .9).p(6.4, 0, 0, 3, 3, { soort: 'veer', rond: true }).p(3, 0, 4.4, 7, 7, { d: 'boom', bol: 2.2, tp: true })
    .p(3, -2, .8, 3.4, 3.4).p(2.6, 3, 1, 3.4, 3.4, { munt: [0, 3.4, 0] }).p(3, -1, .6, 4, 8, { prik: 1.2, wt: 3 }).p(1.8, 0, -.3, 3, 3, { soort: 'veer', rond: true, veer: 1.08 }).vlieg(0, 5.9, 4.4, 'x', .8, 3.4).p(6.8, 0, 5.2, 7, 6, { tp: true, d: 'bloem' }).p(3, 1.5, 0, 3, 3, { soort: 'veer', rond: true, veer: .85 }).p(4, -1.5, 2.8, 4, 4).eind(2.6, 0, .4) },

  { naam: 'Schuivende stenen', wereld: 0, tijd: 85, zin: 'Wacht tot de steen dichtbij is. Hij neemt je mee.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).p(1.6, 0, 0, 4.4, 4.4, { as: 'x', ver: 1.8, duur: 5 }).p(1.6, 0, .2, 6, 6, { d: 'boom' }).p(1.4, 0, 0, 4, 4, { as: 'z', ver: 2.6, duur: 5.4 }).p(1.4, 0, .4, 6, 6, { bol: 1.8 })
    .p(1.6, 0, 1.6, 4, 4, { as: 'y', ver: 1.7, duur: 5 }).p(1.6, 0, 2, 7, 7, { tp: true, d: 'bloem', munt: [-2.4, .9, 0] }).p(1.8, -1.6, 0, 3.4, 3.4, { as: 'x', ver: 2, duur: 4.6 }).p(1.8, 2.2, .2, 3.4, 3.4, { as: 'x', ver: 2, duur: 4.6, fase: .5 }).p(1.8, -.6, .2, 5, 5, { d: 'boom' })
    .zij(-5.2, .4, 0, 3, 3, { as: 'y', ver: 1.6, duur: 5, munt: [0, 1, 0] }).p(1.4, 0, 0, 3.6, 3.6, { as: 'z', ver: 3.4, duur: 6 }).munt(1.9, 2.4, 0).vlieg(0, 1.3, 0, 'x', 1.6, 3.2).p(1.4, 0, .6, 8, 8, { bol: 2.4, tp: true, d: 'boom' })
    .p(1.8, 0, 1.4, 3.4, 3.4, { as: 'y', ver: 1.5, duur: 4.4 }).p(2, 2.4, 1.6, 3.4, 3.4, { as: 'y', ver: 1.5, duur: 4.4, fase: .5 }).p(2, -2.4, 1.6, 3.4, 3.4, { as: 'y', ver: 1.5, duur: 4.4 }).p(1.8, 0, 1.4, 6, 6, { d: 'bloem' })
    .p(1.6, 0, 0, 3.2, 3.2, { as: 'x', ver: 2.4, duur: 4.4, prik: .01 }).p(1.6, 0, 0, 5, 5, { munt: [0, 3.5, 0] }).p(1.4, 0, .2, 3.2, 3.2, { as: 'z', ver: 2.4, duur: 4.6 }).p(1.4, 0, .2, 3.2, 3.2, { as: 'z', ver: 2.4, duur: 4.6, fase: .5 }).p(1.4, 0, .3, 7, 7, { tp: true, bol: 2, d: 'boom' })
    .p(1.8, 1.8, .3, 3, 3, { as: 'x', ver: 2, duur: 4 }).p(1.8, -1.8, .3, 3, 3, { as: 'x', ver: 2, duur: 4, fase: .25 }).p(1.8, 0, .6, 3, 3, { as: 'y', ver: 1.4, duur: 4 }).zij(4, 1.6, 1, 2.6, 2.6, { rond: true, munt: [0, .9, 0] }).p(1.8, 0, 1.4, 5, 5).eind(2.6, 0, .4) },

  { naam: 'De grote molens', wereld: 0, tijd: 95, zin: 'Spring in een bakje en laat je omhoog draaien.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).molen(1.2, 0, 0, 3.4, 4, 11, { plat: true }).p(1.3, 0, .1, 6, 6, { d: 'boom' }).molen(1, 0, .1, 3, 4, 12).p(1.4, 0, .2, 7, 7, { tp: true, d: 'bloem', bol: 2 })
    .p(2.4, 2, .2, 4, 4, { munt: [0, 3.5, 0] }).molen(1.2, -1.5, 0, 4, 5, 13, { plat: true, munt: [0, 1, 0] }).p(1.3, 0, .2, 6, 9, { zwaai: [2.7, 5] }).p(2.4, 0, .3, 5, 5, { d: 'boom', tp: true }).molen(1, 0, 0, 3.6, 5, 13).p(1.4, 0, .2, 6, 6, { tp: true })
    .zij(5, 1.2, 1, 3, 3, { rond: true, munt: [0, .9, 0], bol: .01 }).molen(1.2, 0, 0, 3.2, 3, 9, { plat: true }).molen(1.4, 0, .4, 3.2, 3, 9, { plat: true }).p(1.3, 0, .4, 7, 7, { zwaai: [3, 4.4, 2], munt: [0, 3.6, 0] }).p(2.4, -1, .3, 4, 4, { d: 'bloem' })
    .p(2, 1.5, .2, 3, 3, { soort: 'veer', rond: true, veer: .9 }).p(2.4, 0, 3.6, 6, 6, { tp: true, d: 'boom' }).molen(1, 0, 0, 3, 4, 10).molen(1.6, 0, .2, 3, 4, 10).p(1.4, 0, .2, 5, 5).vlieg(0, 1.5, 4.6, 'x', .7, 3).munt(0, 5.4, 4.8).p(4.4, 0, -.2, 6, 8, { zwaai: [2.7, 3.6], d: '' }).eind(2.6, 0, .4) },

  { naam: 'De krakende brug', wereld: 0, tijd: 80, zin: 'Dit hout breekt als je blijft staan. Loop door!', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).p(.5, 0, 0, 3.2, 2.4, br()).p(.25, 0, 0, 3.2, 2.4, br()).p(.25, 0, 0, 3.2, 2.4, br()).p(.5, 0, .1, 6, 6, { d: 'boom' }).p(1.6, 1, .2, 3, 3, br()).p(1.6, -2, .2, 3, 3, br()).p(1.6, 1, .2, 6, 6, { bol: 2, d: 'bloem', tp: true })
    .p(.4, 0, 0, 2.6, 2.4, br()).p(.25, .8, .15, 2.6, 2.4, br()).p(.25, .8, .15, 2.6, 2.4, br()).p(.25, .8, .15, 2.6, 2.4, br({ munt: [2.6, 1.3, 0] })).p(.25, -.8, .15, 2.6, 2.4, br()).p(.25, -.8, .15, 2.6, 2.4, br()).p(.5, -.8, .2, 7, 7, { tp: true, d: 'boom' })
    .p(1.8, 0, .6, 2.6, 2.6, br()).p(1.8, 0, 1, 2.6, 2.6, br()).p(1.8, 0, 1, 2.6, 2.6, br()).p(1.8, 0, .8, 5, 5, { munt: [0, 3.5, 0] }).p(.4, 0, 0, 3, 2.4, br()).p(.25, 0, 0, 3, 2.4, br({ bol: .8, wt: 2.4 })).p(.25, 0, 0, 3, 2.4, br()).p(.25, 0, 0, 3, 2.4, br({ prik: .8, wt: 2.6 })).p(.25, 0, 0, 3, 2.4, br()).p(.5, 0, .2, 7, 7, { tp: true, d: 'bloem' })
    .p(2, 0, 0, 3, 3, { soort: 'veer', rond: true, veer: .85 }).p(2, 0, 2.6, 2.8, 2.8, br()).p(2.2, 2, .4, 2.8, 2.8, br()).zij(3.8, .8, 0, 2.4, 2.4, br({ munt: [0, .9, 0] })).p(2.2, -2, .4, 2.8, 2.8, br()).p(2.2, 0, .4, 6, 6, { d: 'boom', bol: 1.8 })
    .p(1.6, 0, 0, 3, 3, { as: 'x', ver: 2, duur: 4.4 }).p(1.6, 0, .2, 2.6, 2.6, br()).p(1.8, 0, .2, 3, 3, { as: 'x', ver: 2, duur: 4.4, fase: .5 }).p(1.6, 0, .2, 7, 6, { tp: true, d: 'bloem' })
    .p(.4, 0, 0, 2.4, 2.2, br()).p(.9, 0, 0, 2.4, 2.2, br()).p(1.2, 0, 0, 2.4, 2.2, br()).p(1.5, 0, 0, 2.4, 2.2, br({ munt: [0, 2.7, -1.8] })).p(1.8, 0, 0, 2.4, 2.2, br()).p(2.1, 0, 0, 2.4, 2.2, br()).p(2.4, 0, .1, 2.4, 2.2, br()).eind(2.2, 0, .3) },

  { naam: 'Zakkende wolken', wereld: 1, tijd: 85, zin: 'Een wolk zakt weg als je erop staat. Spring op tijd verder.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).p(1.6, 0, .3, 4.6, 4, wo()).p(1.6, 0, .2, 6, 6, { d: 'lantaarn' }).p(1.8, 1.4, .4, 4, 3.6, wo()).p(1.8, -2.4, .4, 4, 3.6, wo()).p(1.8, 1, .4, 6, 6, { bol: 1.8, d: 'boom', tp: true })
    .p(1.8, 0, .8, 3.6, 3.4, wo()).p(1.8, 1.8, .9, 3.6, 3.4, wo()).p(1.8, -1.8, .9, 3.6, 3.4, wo({ munt: [-2.8, 1.8, 0] })).p(1.8, 0, .8, 7, 7, { tp: true, d: 'lantaarn' }).p(2, 0, .4, 4, 3.6, wo()).vlieg(0, 1.5, 4.2, 'y', .4, 3).munt(0, 4.8, 4.2).p(4.6, 0, 0, 4, 3.6, wo()).p(1.8, 0, .4, 6, 6, { d: 'boom', prik: 1.8 })
    .p(1.8, 0, .2, 3.4, 3.4, wo({ as: 'x', ver: 1.8, duur: 5 })).p(1.8, 0, .4, 3.4, 3.4, wo({ as: 'x', ver: 1.8, duur: 5, fase: .5 })).p(1.8, 0, .4, 5, 5, { munt: [0, 3.5, 0], tp: true }).p(2, 0, -.2, 3, 3, { soort: 'veer', rond: true }).p(2.4, 0, 4, 4, 3.6, wo()).p(2, 2, .5, 3.6, 3.4, wo()).p(2, -2, .5, 7, 7, { tp: true, d: 'lantaarn' })
    .molen(1.2, 0, 0, 3.2, 4, 10, { plat: true }).p(1.6, 0, .4, 3.4, 3.4, wo()).p(2.2, 2.2, .6, 3.4, 3.4, wo()).zij(4.2, 1.2, 0, 3, 2.8, wo({ munt: [0, 1, 0] })).p(2.2, -2.2, .6, 3.4, 3.4, wo()).p(2.2, 0, .6, 6, 6, { bol: 1.8, tp: true, d: 'boom' })
    .p(2.2, 0, 1, 3.2, 3, wo()).p(2.2, 1.6, 1, 3.2, 3, wo()).p(2.2, -1.6, 1, 3.2, 3, wo()).p(2.2, -1.6, 1, 3.2, 3, wo()).p(2.2, 1.6, 1, 3.2, 3, wo({ munt: [2.6, 1.8, 0] })).eind(2.2, 0, .6) },

  { naam: 'In de wind', wereld: 1, tijd: 90, zin: 'De wind duwt je opzij, of tilt je juist op. Kijk naar de slierten.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).p(2, 0, 0, 6, 9, { d: 'lantaarn' }).waai(0, 2, 0, 5, 4, 6, 3, 0, 0, 2.4, 1.8).p(2.4, 1.5, .2, 5, 5).p(2.6, 0, .2, 6, 6, { d: 'boom', tp: true }).waai(0, 2, -5, 6, 4, 6, -3.2, 0, 0, 2.2, 2)
    .p(1.4, 0, -.2, 3.4, 3.4, { rond: true, d: 'kolom' }).waai(0, 3.4, 0, 1.8, 3.8, 1.8, 0, 7, 0).p(1.8, 0, 5, 7, 7, { tp: true, d: 'lantaarn', munt: [2.6, .9, 0] }).waai(0, 1.6, 7, 1.7, 4.4, 2, 0, 6.5, 0).rij(0, 1.6, 6, 3, 0, .7, .8).p(7, 0, 1.6, 6, 6, { bol: 1.8, d: 'boom', tp: true })
    .p(2.6, 0, .2, 3.4, 3.4, { rond: true }).waai(0, 2, 0, 5, 4, 8, 3.4, 0, 0, 2, 2).p(2.8, 1, .2, 3.4, 3.4, { rond: true }).p(2.8, 1, .2, 3.4, 3.4, { rond: true }).zij(5, 0, 1, 2.8, 2.8, { rond: true, munt: [0, .9, 0] }).p(2.6, -2, .4, 7, 7, { tp: true, d: 'lantaarn' })
    .waai(0, 1.4, 9, 2.6, 3, 4.6, 0, 1.4, 4.5).rij(0, 2.2, 5.4, 5, 0, .15, 1.6).p(9.4, 0, .2, 6, 6, { d: 'boom', prik: 1.6 }).p(2, 0, .2, 4, 3.6, wo()).waai(0, 2, 2, 6, 4, 4, -3.4, 0, 0, 2, 1.8, .4).p(2, -1, .5, 4, 3.6, wo({ munt: [0, 2.9, 0] })).p(2, 1, .5, 6, 6, { tp: true, d: 'lantaarn' })
    .p(1.6, 0, -.2, 3.2, 3.2, { rond: true, d: 'kolom' }).waai(0, 4.2, 0, 1.8, 4.6, 1.8, 0, 7.4, 0).munt(0, 9.6, 0).p(1.8, 2, 6.2, 5, 5, { bol: 1.4, tp: true }).p(2.6, -2, .3, 3.2, 3.2, { as: 'x', ver: 1.8, duur: 5 }).waai(0, 2, 2, 6, 4, 5, 3.2, 0, 0, 1.8, 2.2).p(2.4, 0, .3, 3.2, 3.2, { as: 'x', ver: 1.8, duur: 5, fase: .5 }).p(2.2, 0, .3, 5, 5, { munt: [-3.4, 1.4, 0], d: 'boom' }).waai(0, 1.4, 7.4, 2.8, 3.4, 5.2, 0, 4.6, 4).rij(0, 2.6, 4, 4, 0, .3, 1.6).eind(8, 0, 1.2) },

  { naam: 'Rood en blauw', wereld: 1, tijd: 90, zin: 'Stap op de grote knop: rood en blauw wisselen.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start', schakel: [0, 1.6] }).p(1.6, 0, .2, 4.4, 4.4, { kleur: 1 }).p(1.6, 0, .2, 4.4, 4.4, { kleur: 1 }).p(1.6, 0, .2, 6, 6, { d: 'lantaarn', schakel: [0, 0] }).p(1.6, 1.5, .4, 4, 4, { kleur: 0 }).p(1.6, -1.5, .4, 4, 4, { kleur: 0 }).p(1.6, 0, .4, 7, 7, { tp: true, d: 'boom', bol: 2 })
    .p(1.8, 0, .2, 4, 4, { kleur: 0 }).p(1.8, 0, .2, 4, 4, { schakel: [0, 0] }).p(1.8, 1.2, .6, 3.6, 3.6, { kleur: 1, munt: [3.2, 1.4, 0] }).p(1.8, -1.2, .6, 3.6, 3.6, { schakel: [0, 0] }).p(1.8, 0, .6, 3.6, 3.6, { kleur: 0 }).p(1.8, 0, .6, 7, 7, { tp: true, d: 'lantaarn', schakel: [-2.2, 1] }).zij(5.4, 1, 0, 3, 3, { kleur: 0, munt: [0, .9, 0] })
    .p(1.6, 0, .2, 3.4, 3.4, { kleur: 1, as: 'x', ver: 1.8, duur: 5 }).p(1.6, 0, .2, 3.4, 3.4, { kleur: 1, as: 'x', ver: 1.8, duur: 5, fase: .5 }).p(1.8, 0, .3, 6, 6, { prik: 1.8, d: 'boom', tp: true }).p(1.8, 0, .1, 4, 4, { schakel: [0, 0, 6] }).p(1.4, 0, .1, 3.6, 3, { kleur: 0 }).p(1.4, 0, .1, 3.6, 3, { kleur: 0 }).p(1.4, 0, .1, 3.6, 3, { kleur: 0, munt: [0, 2.8, 0] }).p(1.6, 0, .3, 7, 7, { tp: true, d: 'lantaarn' })
    .p(2, 0, .2, 4, 4, { schakel: [0, 0] }).p(2, 1.6, .8, 3.4, 3.4, { kleur: 1 }).p(2, -3.2, .8, 4, 4, { schakel: [0, 0], munt: [0, 3.4, 0] }).p(2, 1.6, .8, 3.4, 3.4, { kleur: 0 }).p(2, 0, 0, 3, 3, { soort: 'veer', rond: true, veer: .95 }).p(2.4, 0, 3.8, 6, 6, { d: 'boom', bol: 1.8, tp: true })
    .p(1.8, 0, .2, 4, 4, { schakel: [0, 0, 7] }).p(1.6, 0, .3, 3.2, 3.2, { kleur: 1 }).vlieg(0, 1.5, 4, 'x', .6, 3).munt(0, 4.9, 4.2).p(4.4, 0, 0, 3.6, 3.6, { kleur: 1 }).p(1.8, 0, .4, 3.2, 3.2, { kleur: 1 }).eind(2.2, 0, .4) },

  { naam: 'De lantaarnvlucht', wereld: 1, tijd: 100, zin: 'Stap op een lantaarn, dan vliegt hij met je weg.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).p(1, 0, 0, 3.4, 3.4, la([0, .4, 12], 5)).p(1.2, 0, .1, 6, 6, { d: 'boom', bol: 1.8 }).p(1, 0, 0, 3.4, 3.4, la([0, 6, 5], 5)).p(1.2, 0, 0, 7, 7, { tp: true, d: 'lantaarn' })
    .p(1, 0, 0, 3.4, 3.4, la([4, 1, 14], 6.4)).munt(-.5, 2.2, 7).rij(-2, 1.4, 11, 5, .5, .1, -1.4).p(1.2, 0, .1, 4, 4).p(1.8, -2, .5, 4, 3.6, wo()).p(1.8, -2, .5, 6, 6, { d: 'boom', schakel: [0, 0] }).p(1.6, 0, .3, 3.6, 3.6, { kleur: 1 }).p(1.6, 0, .3, 7, 7, { tp: true, d: 'lantaarn' }).zij(-5, .4, 0, 2.8, 2.8, { munt: [0, .9, 0], rond: true })
    .p(1, 0, 0, 3.6, 3.6, la([0, .6, 20], 8.5)).vlieg(-.2, 1.1, 13, 'x', 1.6, 3).vlieg(.2, 1.3, 7, 'x', 1.6, 3, .5).p(1.2, 0, .1, 6, 6, { d: 'boom', tp: true }).p(2, 0, .2, 3, 3, { as: 'x', ver: 2, duur: 4.4 }).p(1.8, 0, .2, 5, 5, { munt: [0, 3.5, 0] })
    .p(1, 0, 0, 3.2, 3.2, la([-3, 2, 8], 4.6)).p(1.6, 0, .4, 3.2, 3.2, la([3, 2, 8], 4.6)).p(1.2, 0, .2, 7, 7, { tp: true, d: 'lantaarn', bol: 2 }).p(1.8, 1.6, .3, 2.8, 2.8, br()).p(1.8, -1.6, .3, 2.8, 2.8, br()).p(1.6, 0, 0, 3, 3, { soort: 'veer', rond: true }).p(2, 0, 4.4, 5, 5, { d: 'boom' })
    .p(1, 0, 0, 3.6, 3.6, la([0, 9, 14], 9)).munt(2.6, -2.6, 0).rij(0, -4.6, 6, 5, 0, .9, -1.4).eind(1.4, 0, .2) },

  { naam: 'Naar de grote ster', wereld: 1, tijd: 120, zin: 'Alles wat je geleerd hebt, tot helemaal bovenaan.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).p(1.8, 0, 0, 3, 3, { soort: 'veer', rond: true }).p(2, 0, 4.2, 6, 6, { bol: 1.8, d: 'lantaarn' }).p(.5, 0, 0, 3, 2.4, br()).p(.25, 0, .1, 3, 2.4, br()).p(.25, 0, .1, 3, 2.4, br({ munt: [2.7, 1.4, 0] })).p(.5, 0, .1, 6, 6, { d: 'boom' })
    .molen(1, 0, 0, 3.4, 4, 11).p(1.4, 0, .2, 7, 7, { tp: true, d: 'lantaarn', zwaai: [3, 4.4] }).p(1.8, 0, .4, 3.6, 3.4, wo()).p(1.8, 1.6, .6, 3.6, 3.4, wo()).p(1.8, -1.6, .6, 5, 5, { munt: [0, 3.5, 0] }).p(1.6, 0, 0, 3.2, 3.2, { rond: true, d: 'kolom' }).waai(0, 3.6, 0, 1.8, 4, 1.8, 0, 7, 0).p(1.8, 0, 5.4, 6, 6, { prik: 1.8, d: 'boom', tp: true })
    .p(1.6, 0, .2, 3.4, 3.4, { as: 'x', ver: 2, duur: 4.6 }).p(1.6, 0, .2, 7, 7, { tp: true, schakel: [2, 1], d: 'lantaarn' }).p(1.6, 0, .3, 3.6, 3.6, { kleur: 1 }).p(1.6, 0, .3, 3.6, 3.6, { kleur: 1 }).p(1.6, 0, .3, 4, 4, { schakel: [0, 0] }).p(1.8, 0, .6, 3.4, 3.4, { kleur: 0 }).zij(-4.2, .8, 0, 2.8, 2.8, { kleur: 0, munt: [0, .9, 0] }).p(1.6, 0, .4, 6, 6, { d: 'boom', bol: 1.8, tp: true })
    .p(1, 0, 0, 3.6, 3.6, la([0, 5, 16], 7.5)).vlieg(0, -.6, 6, 'x', 1.5, 3).p(1.2, 0, .1, 7, 7, { tp: true, d: 'lantaarn' }).waai(0, 2, 9, 6, 4, 6, 3, 0, 0, 2, 2).p(2.4, 0, .2, 3.2, 3.2, { rond: true }).p(2.4, 0, .2, 3.2, 3.2, br()).p(2.4, 0, .2, 3.2, 3.2, { rond: true, munt: [-2.6, 1.4, 0] })
    .molen(1.2, 0, 0, 3.4, 4, 9.5, { plat: true }).p(1.4, 0, .2, 6, 6, { tp: true, zwaai: [2.7, 3.8] }).p(1.8, 0, 0, 3, 3, { soort: 'veer', rond: true }).p(4.4, 0, 1.4, 3, 3, { soort: 'veer', rond: true }).p(4.4, 0, 1.4, 3, 3, { soort: 'veer', rond: true }).munt(0, 6.4, 0).p(2.2, 0, 4.2, 6, 6, { d: 'lantaarn', tp: true }).p(1, 0, 0, 3.6, 3.6, la([0, 8, 10], 7)).eind(1.4, 0, .2) },

  { naam: 'Glad ijs', wereld: 2, tijd: 90, zin: 'Op ijs glijd je door. Laat op tijd los, of neem juist een aanloop.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).p(1.4, 0, 0, 5, 9, ij()).p(2.4, 0, .2, 6, 6, { d: 'boom' }).p(1.8, 1.6, .3, 5, 5, ij()).p(1.8, -2.4, .4, 5, 5, ij()).p(1.8, 1, .4, 7, 7, { tp: true, d: 'lantaarn', bol: 2 })
    .p(1.2, 0, 0, 4, 14, ij({ munt: [-4.2, 1.3, 1], stof: 1 })).p(3.6, 0, .2, 6, 6, { d: 'boom' }).p(1.8, 0, .9, 4.4, 4.4, ij()).p(1.8, 2, .9, 4.4, 4.4, ij()).p(1.8, -2, .9, 4.4, 4.4, ij({ munt: [0, 3.5, 0] })).p(1.8, 0, .6, 7, 7, { tp: true, d: 'lantaarn' })
    .p(1.6, 0, .1, 6, 9, ij({ zwaai: [2.7, 5.4] })).p(2, 0, .3, 5, 5, { d: 'bloem' }).p(1.6, 0, .1, 4, 4, ij({ as: 'x', ver: 1.6, duur: 5.4 })).zij(-5, .8, 0, 2.8, 2.8, { rond: true, munt: [0, .9, 0] }).p(1.6, 0, .3, 6, 6, { tp: true, d: 'boom', bol: 1.8 })
    .p(1.6, 2, .3, 6, 5, ij()).p(1, -4.4, .2, 6, 5, ij()).p(1, 4.4, .2, 6, 5, ij()).p(1.6, -2, .4, 7, 7, { tp: true, d: 'lantaarn' }).vlieg(0, 1.5, 5.6, 'y', .4, 3).munt(0, 5, 5.7).p(4.4, 0, 0, 5, 7, ij({ prik: 1.6, wt: 3.4 })).p(2.2, 0, .5, 3.6, 3.6, { rond: true }).p(1.6, 0, .2, 4, 12, ij()).eind(3.6, 0, .2) },

  { naam: 'Flonkerkristal', wereld: 2, tijd: 95, zin: 'Kristallen komen en gaan. Knippert hij? Dan is hij zo weg.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).p(1.6, 0, .2, 4.4, 4.4, kr(0)).p(1.6, 0, .2, 6, 6, { d: 'boom' }).p(1.6, 1.2, .3, 4, 4, kr(0)).p(1.6, -1.2, .3, 4, 4, kr(.8)).p(1.6, 0, .3, 7, 7, { tp: true, d: 'lantaarn', bol: 2 })
    .p(1.6, 0, .4, 4, 4, kr(0)).p(1.6, 1.8, .4, 3.4, 3.4, { rond: true }).p(1.6, -1.8, .4, 4, 4, kr(.6, { munt: [-2.9, 1.5, 0] })).p(1.6, 0, .4, 6, 6, { d: 'boom', tp: true }).p(1.8, 0, .1, 5, 6, ij({ bol: 1.4 })).p(1.8, 0, .3, 4.6, 4.6, kr(0, { munt: [0, 3.4, 0] })).p(1.8, 0, .3, 6, 6, { d: 'lantaarn' })
    .p(1.6, 0, 1, 4, 4, kr(0)).p(1.6, 1.4, 1, 3.4, 3.4, { rond: true }).p(1.6, -1.4, 1, 4, 4, kr(.6)).p(1.6, 0, .8, 7, 7, { tp: true, d: 'boom', prik: 2 }).zij(5.2, .6, 0, 3, 3, kr(.3, { munt: [0, .9, 0] }))
    .p(1.6, 0, 0, 4, 4, kr(0)).p(1.6, 0, .2, 4, 4, { as: 'x', ver: 1.4, duur: 5.4 }).p(1.6, 0, .2, 4, 4, kr(.7)).p(1.6, 0, .3, 6, 6, { d: 'bloem', tp: true }).p(2, 0, 0, 3, 3, { soort: 'veer', rond: true }).p(2.6, 0, 3.8, 4.4, 4.4, ij()).p(1.6, 0, .3, 6, 6, { d: 'lantaarn', tp: true })
    .p(1.4, 0, .1, 4, 4, kr(0)).p(1.4, 0, .1, 4, 4, kr(.8)).p(1.4, 0, .1, 3.4, 3.4, { rond: true }).p(1.4, 0, .1, 4, 4, kr(.4, { munt: [2.7, 1.4, 0] })).p(1.4, 0, .1, 4.4, 4.4, ij()).eind(2, 0, .3) },

  { naam: 'De sneeuwstorm', wereld: 2, tijd: 95, zin: 'De storm waait over het ijs. Wacht in de luwte en ga dan.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).p(1.6, 0, 0, 6, 10, ij()).waai(0, 2, 0, 5, 4, 6, 3, 0, 0, 2.2, 2).p(2.2, 0, .2, 6, 6, { d: 'boom' }).p(2, 0, .2, 6, 9, ij({ bol: 2 })).waai(0, 2, 0, 5, 4, 5.4, -3, 0, 0, 2, 2).p(2, 0, .3, 7, 7, { tp: true, d: 'lantaarn', munt: [2.5, .9, 0] })
    .p(1.6, 0, -.2, 3.4, 3.4, { rond: true, d: 'kolom' }).waai(0, 3.4, 0, 1.8, 3.8, 1.8, 0, 7, 0).p(1.8, 0, 5, 6, 6, { tp: true, d: 'boom' }).p(2, 0, .2, 4.4, 4.4, ij()).waai(0, 2, 1.4, 6, 4, 5, 2.8, 0, 0, 2, 2, .3).p(2, 0, .3, 4.4, 4.4, ij({ munt: [0, 3.4, 0] })).p(2, 0, .3, 7, 7, { tp: true, d: 'lantaarn', prik: 2 })
    .p(1.6, 0, 0, 5, 5, ij()).waai(0, 1.4, 6.6, 2.8, 3.2, 4.6, 0, 1.4, 4.5).rij(0, 2.2, 3.6, 5, 0, .12, 1.5).p(8.6, 0, .2, 6, 6, { d: 'boom', bol: 1.8 }).zij(-5, .5, 0, 3, 3, ij({ munt: [0, .9, 0] })).p(1.8, 0, .3, 3.8, 3.8, kr(0)).p(1.8, 0, .3, 3.8, 3.8, kr(.8)).p(1.8, 0, .3, 7, 7, { tp: true, d: 'lantaarn' })
    .p(1.8, 1.4, .4, 4, 3.6, wo()).waai(0, 2, 2, 6, 4, 4.6, -3, 0, 0, 1.8, 2.2).p(2, -1.4, .4, 4.4, 4.4, ij()).p(2, 0, .4, 6, 6, { d: 'bloem', tp: true }).p(1.4, 0, -.2, 3.2, 3.2, { rond: true, d: 'kolom' }).waai(0, 4.2, 0, 1.8, 4.6, 1.8, 0, 7.4, 0).munt(0, 9.6, 0).p(1.8, 0, 6, 5, 9, ij()).waai(0, 2, 2, 5, 4, 7, 3, 0, 0, 1.8, 2).p(2.4, 0, .3, 4.4, 4.4, ij()).eind(2.4, 0, .4) },

  { naam: 'Molens in de vorst', wereld: 2, tijd: 100, zin: 'De molens draaien ook als het vriest. Kijk uit voor de balken.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).molen(1.2, 0, 0, 3.2, 4, 10, { plat: true }).p(1.3, 0, .1, 6, 8, ij({ zwaai: [2.7, 5.4] })).p(2.2, 0, .3, 6, 6, { d: 'boom', tp: true }).molen(1, 0, .1, 3, 4, 11).p(1.4, 0, .2, 5, 7, ij({ munt: [0, 3.5, 0] })).p(2, 0, .3, 7, 7, { tp: true, d: 'lantaarn', bol: 2 })
    .p(1.8, 0, .2, 3.8, 3.8, kr(0)).p(1.8, 1.6, .4, 3.8, 3.8, kr(.8)).molen(1.4, -1.6, 0, 3.6, 4, 11, { plat: true, munt: [0, 1, 0] }).p(1.3, 0, .2, 7, 7, { tp: true, d: 'boom', zwaai: [3, 4.8, 2] }).p(2, 0, 0, 3, 3, { soort: 'veer', rond: true }).p(2.6, 0, 3.8, 5, 6, ij()).zij(5, .8, 0, 2.8, 2.8, { rond: true, munt: [0, .9, 0] }).p(2, 0, .3, 6, 6, { d: 'lantaarn', tp: true })
    .p(1.6, 0, 0, 3.6, 3.6, ij({ as: 'z', ver: 2.4, duur: 5 })).p(1.6, 0, .3, 5, 5, { d: 'bloem' }).p(1.6, 0, 1.4, 3.6, 3.6, ij({ as: 'y', ver: 1.5, duur: 4.6 })).p(1.8, 0, 1.6, 7, 7, { tp: true, d: 'boom', prik: 2 })
    .molen(1, 0, 0, 3.2, 5, 11.5).p(1.4, 0, .2, 4.4, 5, ij()).p(1.8, 0, .2, 3.4, 3.4, kr(0)).p(1.8, 0, .2, 6, 6, { tp: true, d: 'lantaarn' }).vlieg(0, 1.5, 4.8, 'x', .7, 3).munt(0, 5.2, 4.9).p(4.4, 0, 0, 6, 9, ij({ zwaai: [2.7, 4.2] })).p(2.2, 0, .3, 4.4, 4.4, ij()).eind(2.4, 0, .4) },

  { naam: 'Onder het noorderlicht', wereld: 2, tijd: 130, zin: 'De laatste tocht. Alles wat glijdt, waait en flonkert.', maak: (L) => L
    .p(0, 0, 0, 8, 8, { d: 'start' }).p(1.4, 0, 0, 5, 12, ij({ bol: 1.6 })).p(3.4, 0, .2, 6, 6, { d: 'boom' }).p(1.8, 1.4, .5, 3.8, 3.8, kr(0)).p(1.8, -1.4, .5, 3.8, 3.8, kr(.8, { munt: [-3, 1.4, 0] })).p(1.8, 0, .4, 7, 7, { tp: true, d: 'lantaarn', zwaai: [3, 4.6] })
    .p(1, 0, 0, 3.6, 3.6, la([0, 5, 14], 7)).p(1.2, 0, .1, 6, 6, { d: 'boom', tp: true }).p(1.8, 0, .4, 4, 3.6, wo()).p(1.8, 1.4, .6, 4.4, 4.4, ij()).p(1.8, -1.4, .6, 4, 3.6, wo()).p(1.8, 0, .6, 5, 5, { munt: [0, 3.5, 0], d: 'bloem' }).p(1.6, 0, -.2, 3.2, 3.2, { rond: true, d: 'kolom' }).waai(0, 3.8, 0, 1.8, 4.2, 1.8, 0, 7, 0).p(1.8, 0, 5.6, 7, 7, { tp: true, d: 'lantaarn', prik: 2 })
    .p(1.6, 0, .1, 5, 10, ij()).waai(0, 2, 1, 5, 4, 6.4, 3, 0, 0, 2, 2).p(2.4, 0, .2, 6, 6, { tp: true, d: 'boom', schakel: [0, 0] }).p(1.6, 0, .3, 3.8, 3.8, { kleur: 1 }).p(1.6, 0, .3, 4, 4, { schakel: [0, 0] }).p(1.6, 0, .4, 3.8, 3.8, { kleur: 0 }).zij(4.4, .8, 0, 2.8, 2.8, { kleur: 0, munt: [0, .9, 0] }).p(1.6, 0, .4, 7, 7, { tp: true, d: 'lantaarn', bol: 2 })
    .p(2, 0, 0, 3, 3, { soort: 'veer', rond: true }).p(2.6, 0, 4, 4.4, 4.4, ij()).p(1.6, 0, .4, 3, 2.6, br()).p(1.2, 0, .3, 3, 2.6, br()).p(1.4, 0, .4, 3.8, 3.8, kr(0, { munt: [2.9, 1.4, 0] })).p(1.6, 0, .4, 6, 6, { tp: true, d: 'boom' }).molen(1, 0, 0, 3.4, 4, 11).p(1.4, 0, .2, 6, 8, ij({ zwaai: [2.7, 4.4] })).p(2.2, 0, .3, 6, 6, { tp: true, d: 'lantaarn' })
    .p(1.6, 0, .8, 3.8, 3.8, kr(0)).p(1.6, 1.4, .8, 3.4, 3.4, { rond: true }).p(1.6, -1.4, .8, 3.8, 3.8, kr(.6)).p(1.6, 0, .6, 5, 5, ij({ munt: [0, 3.5, 0] })).p(1, 0, 0, 3.6, 3.6, la([0, 9, 12], 8)).eind(1.4, 0, .2) }
];
// ijs = glad, kr = kristal dat komt en gaat (fase: .8 = komt een tel later dan 0)
function ij(o = {}) { return { soort: 'ijs', dik: .8, ...o }; } function kr(fase, o = {}) { return { soort: 'kristal', dik: .6, duur: 5.4, er: .74, fase, ...o }; }
function br(o = {}) { return { soort: 'breek', dik: .4, ...o }; } function wo(o = {}) { return { soort: 'wolk', dik: .8, ...o }; } function la(naar, duur) { return { soort: 'lantaarn', dik: .5, rond: true, stof: 0, naar, duur }; }

/* ---------- een level spelen ---------- */
const bak = new Map(); export const plan = (nr) => { if (!bak.has(nr)) { const L = bouwer(); LEVELS[nr].maak(L); bak.set(nr, L); } return bak.get(nr); };
export function maakSprong(nr, meld = () => {}) {
  const L = plan(nr), { P, munten, stof, wezens, wind, zwaai, schakels, ster } = L, N = P.length, F = (n) => new Float64Array(n);
  // S = alles wat verandert. X Y Z = plek nu, Z0 = eigen teller per platform (zakken, breken, vliegen), Q = stand per platform, V = kun je erop staan
  const S = { t: 0, X: F(N), Y: F(N), Z: F(N), dX: F(N), dY: F(N), dZ: F(N), Z0: F(N), Q: F(N), V: F(N), mX: F(wezens.length), mY: F(wezens.length), mZ: F(wezens.length), mR: F(wezens.length), mD: F(wezens.length).fill(-1), pak: F(munten.length), st: F(stof.length), kleur: 0, kN: 0, kT: 0, opK: -1, tp: 0, tpK: 0, stofN: 0, wissels: 0 };
  const p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, mx: 0, mz: 0, wx: 0, wz: 0, op: 0, yaw: Math.PI, coyote: 0, buffer: 0, fl: 1, flT: 0, vast: false, hart: M.hart, onk: 0, bel: 0, bx: 0, by: 0, bz: 0, naar: 0, klaar: 0, lucht: 0, zweef: 0, stuit: 0, tijd: 0, vallen: 0, geraakt: 0, raak: 0 };
  const ander = { hier: false, op: -1, x: 0, y: 0, z: 0, bel: 0, klaar: 0 };
  const sinus = (q) => klem(Math.sin((S.t / q.duur + q.fase) * TAU) * 1.18, -1, 1), glad = (k) => k * k * (3 - 2 * k), G = { tijd: 0 };

  function platforms(eerst) {
    for (let i = 0; i < N; i++) {
      const q = P[i], sta = !eerst && (p.op === i || ander.hier && ander.op === i); let x = q.x, y = q.y, z = q.z, v = 1;
      if (q.as) { const k = sinus(q) * q.ver; if (q.as === 'x') x += k; else if (q.as === 'y') y += k; else z += k; }
      if (q.baan) { const h = TAU * (S.t / q.baan.duur + q.baan.f), c = Math.cos(h) * q.baan.R, s = Math.sin(h) * q.baan.R; if (q.baan.plat) { x += s; z += c; } else { x -= s; y -= c; } }
      if (q.soort === 'breek') { if (S.Z0[i] <= 0) { if (sta) { S.Z0[i] = DT; meld('kraak', { i }); } } else { S.Z0[i] += DT; const w = S.Z0[i]; if (w > .75) { v = 0; if (w - DT <= .75) meld('breek', { i, x, y, z }); y -= Math.min(12, (w - .75) * (w - .75) * 14); } if (w > 3.4) S.Z0[i] = 0; } }
      else if (q.soort === 'kristal') { const k = (S.t / q.duur + q.fase) % 1; if (k >= q.er) v = 0; S.Z0[i] = k < q.er ? (q.er - k) * q.duur : (k - 1) * q.duur; }   // Z0: hoe lang hij er nog is, of (onder nul) wanneer hij terugkomt
      else if (q.soort === 'wolk') { if (S.Q[i]) { S.Q[i] -= DT; v = 0; if (S.Q[i] <= 0) { S.Q[i] = 0; S.Z0[i] = 0; } } else { S.Z0[i] = sta ? S.Z0[i] + DT * (1.05 + S.Z0[i] * .28) : Math.max(0, S.Z0[i] - DT * 2.4); if (S.Z0[i] > 3.6) { S.Q[i] = 2; meld('plof', { i, x, y: y - 3.6, z }); } } y -= S.Z0[i]; }
      else if (q.soort === 'lantaarn') { // Q: 0 wacht, 1 vliegt, 2 is er, 3 gaat terug
        if (S.Q[i] === 0 && sta) { S.Q[i] = 1; meld('stijg', { i }); } if (S.Q[i] === 1) { S.Z0[i] += DT / q.duur; if (S.Z0[i] >= 1) { S.Z0[i] = 1; S.Q[i] = 2; S.dX[i] = 0; } } else if (S.Q[i] >= 2 && S.Q[i] < 3) { S.Q[i] = sta ? 2 : Math.min(3, S.Q[i] + DT / 1.3); } if (S.Q[i] === 3) { S.Z0[i] -= DT / q.duur * 3.2; if (sta) S.Q[i] = 1; else if (S.Z0[i] <= 0) { S.Z0[i] = 0; S.Q[i] = 0; } }
        const k = glad(klem(S.Z0[i])); x += q.naar[0] * k; y += q.naar[1] * k; z -= q.naar[2] * k; }
      if (q.kleur !== undefined && q.kleur !== S.kleur) v = 0;
      if (eerst) { S.dX[i] = S.dY[i] = S.dZ[i] = 0; } else { S.dX[i] = x - S.X[i]; S.dY[i] = y - S.Y[i]; S.dZ[i] = z - S.Z[i]; } S.X[i] = x; S.Y[i] = y; S.Z[i] = z; S.V[i] = v;
    }
    for (const w of wezens) { const i = w.i; let x = w.dx, y = w.dy, z = w.dz; if (w.p >= 0) { x += S.X[w.p]; y += S.Y[w.p]; z += S.Z[w.p]; } const h = (S.t / w.duur + w.fase) * TAU, k = Math.sin(h) * w.ver, r = Math.cos(h); if (w.as === 'x') { x += k; S.mR[i] = r > 0 ? 1.2 : -1.2; } else if (w.as === 'z') { z += k; S.mR[i] = r > 0 ? 0 : Math.PI; } else y += k; if (w.soort === 'vlieg') { S.mR[i] = 0; if (w.as !== 'y') y += .16 * Math.sin(h * 2); }
      S.mX[i] = x; S.mY[i] = y; S.mZ[i] = z; if (S.mD[i] >= 0) { S.mD[i] += DT; if (w.soort === 'vlieg' && S.mD[i] > 2.6) { S.mD[i] = -1; meld('weer', { i, x, y, z }); } } }
    if (S.kT > 0) { S.kT -= DT; if (S.kT <= 0) { S.kT = 0; S.kleur = 1 - S.kleur; S.kN++; meld('wissel', { terug: true }); } }
  }
  // hoe ver binnen de rand (kleiner dan 1 = erop), met wat speling
  const binnen = (q, dx, dz, s) => { const a = Math.abs(dx) / (q.a + s), b = Math.abs(dz) / (q.b + s); return q.n === 2 ? a * a + b * b : a * a * a * a * a + b * b * b * b * b; };
  // hoogste vloer onder een punt, of -1. Voor de schaduw, de robot en het onthouden van een tik
  function vloer(x, y, z, s = M.rand) { let h = -1e9, w = -1; for (let i = 0; i < N; i++) { if (!S.V[i]) continue; const Y = S.Y[i]; if (Y > y + .3 || Y < h) continue; const q = P[i], dz = z - S.Z[i], dx = x - S.X[i]; if (Math.abs(dz) > q.b + s || Math.abs(dx) > q.a + s) continue; if (binnen(q, dx, dz, s) < 1) { h = Y; w = i; } } return w; }
  const waait = (w) => { if (!w.aan) return 1; const r = w.aan + w.uit, k = ((S.t + w.fase * r) % r); return k < w.aan ? Math.min(1, k * 3, (w.aan - k) * 4) : 0; };

  function pak(m, van) { if (S.pak[m]) return; S.pak[m] = 1; const q = munten[m]; meld('munt', { m, van, x: mx(q), y: my(q), z: mz(q) }); }
  const mx = (m) => m.dx + (m.p >= 0 ? S.X[m.p] : 0), my = (m) => m.dy + (m.p >= 0 ? S.Y[m.p] : 0), mz = (m) => m.dz + (m.p >= 0 ? S.Z[m.p] : 0);
  function wissel(terug = 0) { S.kleur = 1 - S.kleur; S.kN++; S.kT = terug; meld('wissel', { terug: false }); }
  function thuis() { const q = P[S.tp]; return [S.X[S.tp], S.Y[S.tp], S.Z[S.tp] + Math.min(1.6, q.b * .45)]; }
  function naarBel(waarom) { p.vallen++; p.bel = DT; p.bx = p.x; p.by = p.y; p.bz = p.z; p.op = -1; p.vx = p.vy = p.vz = p.mx = p.mz = p.wx = p.wz = 0; p.naar = ander.hier && !ander.bel && ander.z < S.Z[S.tp] + 2 ? 1 : 0; meld('bel', { waarom }); }
  function geraakt(x, z, erg = true) { if (p.onk > 0 || p.klaar) return; const dx = p.x - x, dz = p.z - z, a = Math.hypot(dx, dz) || 1; p.vx = dx / a * 5.5; p.vz = dz / a * 5.5; p.vy = 6.2; p.op = -1; p.coyote = 0; p.fl = 1; p.onk = M.onk; p.geraakt = .32; p.stuit = 0; if (erg) p.hart--; meld('au', { hart: p.hart }); if (p.hart <= 0) naarBel('hart'); }
  function spring(v, soort) { p.vy = v; p.op = -1; p.coyote = 0; p.buffer = 0; p.fl = 1; p.flT = 0; p.lucht = 0; p.stuit = soort === 'sprong' ? 0 : 1; meld(soort, { x: p.x, y: p.y, z: p.z }); }

  // zit er dichtbij onder je iets om op te landen?
  function grond() { const f = vloer(p.x, p.y, p.z, -.3); return f >= 0 && p.y - S.Y[f] < 4; }

  function speler(inv) {
    let ix = inv.x || 0, iy = inv.y || 0; const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; } p.vast = !!inv.vast; p.onk = Math.max(0, p.onk - DT);
    if (p.klaar) { p.klaar += DT; ix = iy = 0; inv = {}; }
    // in de zeepbel: naar het tussenpunt, of naar de ander. Naast de ander knapt hij zodra er grond onder zit; met een tik ook eerder
    if (p.bel > 0) { p.bel += DT; const T = p.naar ? null : thuis(); let gx, gy, gz; if (T) [gx, gy, gz] = T; else { gx = ander.x + 1; gy = ander.y; gz = ander.z + .6; if (!ander.hier) p.naar = 0; else if (ander.bel) p.naar = p.bel > 4 ? 0 : 1; }
      gy += 1.7; if (T) { const k = glad(klem((p.bel - .25) / .75)); p.x = p.bx + (gx - p.bx) * k; p.z = p.bz + (gz - p.bz) * k; p.y = p.by + (gy - p.by) * k + Math.sin(k * Math.PI) * 1.6; } else { const k = 1 - Math.exp(-DT * Math.min(10, 1 + p.bel * 4)); p.x += (gx - p.x) * k; p.y += (gy - p.y) * k; p.z += (gz - p.z) * k; }
      const er = T ? p.bel > 1.05 : p.bel > .6 && grond() && (inv.tik || p.bel > 1.1 && Math.hypot(gx - p.x, gy - p.y, gz - p.z) < 2.4); if (er) { p.bel = 0; p.hart = M.hart; p.onk = 1.2; p.vx = p.vy = p.vz = 0; p.fl = 1; p.lucht = 0; p.stuit = 0; p.op = -1; if (T && S.kleur !== S.tpK) { S.kleur = S.tpK; S.kT = 0; S.kN++; meld('wissel', { terug: true }); } meld('pop', {}); } return; }   // rood of blauw weer zoals bij het tussenpunt, anders kun je vastzitten
    if (inv.tik) p.buffer = M.buffer; else p.buffer -= DT;
    // meegaan met waar je op staat
    if (p.op >= 0) { const i = p.op; if (!S.V[i]) { p.op = -1; } else { p.x += S.dX[i]; p.y = S.Y[i]; p.z += S.dZ[i]; p.mx = S.dX[i] / DT; p.mz = S.dZ[i] / DT; } }
    const los = p.op < 0; if (los) { p.coyote -= DT; p.lucht += DT; const r = Math.exp(-DT * .9); p.mx *= r; p.mz *= r; } else { p.coyote = M.coyote; p.lucht = 0; }
    // wind
    let wx = 0, wz = 0, op = 0; for (const w of wind) if (Math.abs(p.x - w.x) < w.a && Math.abs(p.y + .5 - w.y) < w.h && Math.abs(p.z - w.z) < w.b) { const k = waait(w); wx += w.wx * k; wz += w.wz * k; op = Math.max(op, w.wy * k); } const wk = los ? 1 : .42; p.wx += (wx * wk - p.wx) * kWind; p.wz += (wz * wk - p.wz) * kWind; p.zweef = op > 0 ? .2 : Math.max(0, p.zweef - DT);
    if (op > 3 && p.op >= 0) { p.op = -1; p.vy = 2; p.fl = 1; p.stuit = 1; meld('optil', {}); }   // een kolom wind tilt je vanzelf op
    // lopen
    p.geraakt = Math.max(0, p.geraakt - DT); if (!p.geraakt) { const doe = l > .14 ? klem((l - .14) / .7) : 0, wil = doe ? (.28 + .72 * doe) * M.loop : 0, gx = l ? ix / Math.min(l, 1) * wil : 0, gz = l ? -iy / Math.min(l, 1) * wil : 0, ijs = p.op >= 0 && P[p.op].soort === 'ijs', k = los ? kLucht : ijs ? (wil ? kIjs : kGlij) : wil ? kGrond : kStop; p.vx += (gx - p.vx) * k; p.vz += (gz - p.vz) * k; if (doe) p.yaw = Math.atan2(ix, -iy); }
    // springen: ook kort na de rand, en een tik net voor het landen telt nog
    if (p.buffer > 0) { if (!los || p.coyote > 0) { if (!los) { p.vy = 0; } const lift = p.op >= 0 ? klem(S.dY[p.op] / DT, 0, 3) * .5 : 0; spring(M.sprong + lift, 'sprong'); }
      else if (p.fl > 0 && p.buffer >= M.buffer - 1e-6) { const f = p.vy < 0 ? vloer(p.x, p.y, p.z) : -1; if (!(f >= 0 && p.y - S.Y[f] < -p.vy * .1)) { p.fl = 0; p.flT = M.fladderT; p.buffer = 0; p.stuit = 0; p.vy = Math.max(p.vy * .4, 0) + M.fladder; meld('fladder', {}); } } }
    if (p.op < 0) { const g = p.vy > 0 ? (p.stuit || p.vast || p.flT > 0 ? M.zwOp : M.zwLos) : M.zwNeer; p.vy -= g * (p.flT > 0 ? .5 : 1) * DT; p.flT -= DT; if (op && p.vy < op) p.vy += (op - p.vy) * (1 - Math.exp(-DT * 7)); p.vy = Math.max(p.vy, -M.val); }
    const y0 = p.y, was = p.op; p.x += (p.vx + p.mx * (p.op < 0 ? 1 : 0) + p.wx) * DT; p.z += (p.vz + p.mz * (p.op < 0 ? 1 : 0) + p.wz) * DT; if (p.op < 0) p.y += p.vy * DT;
    // landen en botsen
    let op2 = -1; for (let i = 0; i < N; i++) {
      if (!S.V[i]) continue; const q = P[i], dx = p.x - S.X[i], dz = p.z - S.Z[i]; if (Math.abs(dx) > q.a + .5 || Math.abs(dz) > q.b + .5) continue; const Y = S.Y[i], vp = S.dY[i];
      if (was === i && p.vy <= 0) { if (binnen(q, dx, dz, M.rand) < 1) { op2 = i; p.y = Y; } continue; }
      if (p.vy - vp / DT <= .01 && y0 >= Y - vp - .06 && p.y <= Y && binnen(q, dx, dz, M.rand) < 1) { op2 = i; p.y = Y; continue; }
      if (p.y < Y && p.y + M.hoog > Y - q.dik && binnen(q, dx, dz, M.straal - .06) < 1) {
        // net te laag: hij trekt zich op
        if (p.y > Y - M.hup && p.vy < 4 && was < 0 && binnen(q, dx, dz, .1) < 1) { op2 = i; p.y = Y; meld('hup', {}); continue; }
        if (p.y + M.hoog * .6 < Y - q.dik) { if (p.vy > 0) p.vy = 0; continue; } if (was >= 0 && Y - p.y < .3) { op2 = i; p.y = Y; continue; }
        const f = Math.pow(binnen(q, dx, dz, M.straal - .06), q.n === 2 ? -.5 : -.2); p.x = S.X[i] + dx * f; p.z = S.Z[i] + dz * f; p.vx *= .7; p.vz *= .7; }
    }
    if (op2 >= 0) { const q = P[op2], v = p.vy; if (was < 0) { meld('land', { v, i: op2 }); p.fl = 1; p.stuit = 0; p.flT = 0; } p.raak = op2; if (q.soort === 'veer') { S.Z0[op2] = S.t; spring(M.veer * q.veer, 'boing'); op2 = -1; } if (op2 >= 0) { p.vy = 0; if (q.tp && op2 > S.tp) { S.tp = op2; S.tpK = S.kleur; meld('tp', { i: op2 }); } } } p.op = op2;
    // schakelaars: gaan om als je erop stapt
    let ok = -1; for (const s of schakels) if (p.op === s.p && Math.hypot(p.x - S.X[s.p] - s.dx, p.z - S.Z[s.p] - s.dz) < .95) ok = s.i; if (ok >= 0 && S.opK !== ok) { const s = schakels[ok]; if (s.terug && S.kT > 0) S.kT = s.terug; else wissel(s.terug); } S.opK = ok;
    // draaiende balken
    if (p.y > -1e8) for (const w of zwaai) { const dx = p.x - S.X[w.p], dz = p.z - S.Z[w.p], h = p.y - S.Y[w.p]; if (h > .62 || h < -.4 || dx * dx + dz * dz > (w.l + .5) * (w.l + .5)) continue; for (let a = 0; a < w.n; a++) { const hk = TAU * (S.t / w.duur + a / w.n), c = Math.cos(hk), s = Math.sin(hk), langs = klem(dx * c + dz * s, .3, w.l); if (Math.hypot(dx - c * langs, dz - s * langs) < .24 + M.straal * .7) { geraakt(p.x + s * 1.0 + c * -.2, p.z - c * 1.0 + s * -.2, false); break; } } }
    // tegenstanders
    for (const w of wezens) { const i = w.i; if (S.mD[i] >= 0) continue; const dx = p.x - S.mX[i], dz = p.z - S.mZ[i], dy = p.y - S.mY[i], a2 = dx * dx + dz * dz; if (a2 > 1.4 || dy > 1.2 || dy < -M.hoog) continue; const a = Math.sqrt(a2);
      if (w.soort !== 'prik' && p.vy < .5 && dy > .22 && p.op < 0 && a < .98) { S.mD[i] = 0; meld('stomp', { i, x: S.mX[i], y: S.mY[i], z: S.mZ[i] }); p.y = Math.max(p.y, S.mY[i] + .7); spring(p.vast ? M.stuitHoog : M.stuit, 'stuit'); } else if (a < (w.soort === 'prik' ? .74 : .68) && dy < .75 && dy > -1.1) geraakt(S.mX[i], S.mZ[i]); }
    // munten en sterrenstof
    for (let i = 0; i < munten.length; i++) if (!S.pak[i]) { const m = munten[i], dx = p.x - mx(m), dy = p.y + .7 - my(m), dz = p.z - mz(m); if (dx * dx + dz * dz < 1.1 && Math.abs(dy) < 1.35) pak(i, 0); }
    for (let i = 0; i < stof.length; i++) if (!S.st[i]) { const m = stof[i], dz = p.z - m.z; if (dz > 1 || dz < -1) continue; const dx = p.x - m.x, dy = p.y + .7 - m.y; if (dx * dx + dz * dz < .95 && Math.abs(dy) < 1.25) { S.st[i] = 1; S.stofN++; if (S.stofN % 20 === 0 && p.hart < M.hart) { p.hart++; meld('hart', {}); } meld('stof', { i, n: S.stofN, x: m.x, y: m.y, z: m.z }); } }
    if (ster && !p.klaar && p.op >= 0 && Math.hypot(p.x - ster.x, p.z - ster.z) < 1.9 && Math.abs(p.y - ster.y) < 1.5) { p.klaar = DT; p.vx = p.vz = 0; meld('ster', {}); }
    if (p.y < bodem() - 7) naarBel('val');
  }
  // laagste eiland in de buurt: daar ruim onder ben je gevallen
  function bodem() { let h = 1e9; for (let i = 0; i < N; i++) if (Math.abs(S.Z[i] - p.z) < P[i].b + 7) h = Math.min(h, P[i].y - (P[i].as === 'y' ? P[i].ver : 0)); return h > 1e8 ? P[S.tp].y : h; }

  const g = { nr, wereld: LEVELS[nr].wereld, plan: L, S, p, ander, G, munten, waait, vloer, mx, my, mz, pak, wissel,
    stap(inv = {}) { S.t += DT; if (!p.klaar) G.tijd += DT; platforms(false); speler(inv); },
    zetOp(i) { S.tp = P[i].tp || !i ? i : S.tp; const q = P[i]; Object.assign(p, { x: S.X[i], y: S.Y[i], z: S.Z[i] + (i ? 0 : q.b * .4), vx: 0, vy: 0, vz: 0, op: i, bel: 0 }); },
    foto() { const f = { G: { ...G }, p: { ...p }, S: {} }; for (const k in S) f.S[k] = typeof S[k] === 'number' ? S[k] : S[k].slice(); return f; },
    terug(f) { Object.assign(G, f.G); Object.assign(p, f.p); for (const k in S) if (typeof S[k] === 'number') S[k] = f.S[k]; else S[k].set(f.S[k]); },
    munt: () => S.pak.reduce((a, b) => a + b, 0) };
  platforms(true); g.zetOp(0); return g;
}

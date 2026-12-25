// Het erepodium van het tv-scherm: blokken schuiven tegelijk omhoog, de laatste stopt het eerst, wie wint blijft over. Met trommel en confetti.
// De blokken staan in 'toneel', op de plek waar de figuren staan (z = Z). Alles ruimt zichzelf op met weg().
const HOOG = [1.65, 1.1, .65, .28], TEMPO = .5, PLEK = [[0], [-1.25, 1.25], [0, -2.5, 2.5], [-1.25, 1.25, -3.75, 3.75]], KLEUR = [0xffc23a, 0xc9d3e6, 0xe08a4a, 0x7f8fe0];
export const podiumPlek = (i, n) => n === 2 ? [-1.25, 1.25][i] : PLEK[Math.min(n, 4) - 1][i];

// l = [{ f, plaats, kleur }] op volgorde (winnaar eerst). gestopt(i) = dit blok staat stil, af() = alles staat
export function maakErepodium(THREE, { S, toneel, Z, l, geluid, gestopt, af }) {
  const n = l.length, g = new THREE.Group(), weg = [], vast = (x) => { weg.push(x); return x; }, cijfer = vast(new THREE.PlaneGeometry(.95, .95)); toneel.add(g);
  const blokken = l.map((q, i) => {
    const hou = new THREE.Group(), lijf = new THREE.Mesh(S.doos(2.1, 2.4, 1.7, .1), vast(S.mat('lak', { color: q.kleur }))), rand = new THREE.Mesh(S.doos(2.26, .14, 1.86, .05), vast(S.mat('goud', { color: KLEUR[Math.min(3, q.plaats - 1)] }))); lijf.position.y = -1.2; rand.position.y = -.07; lijf.receiveShadow = rand.receiveShadow = lijf.castShadow = true;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '800 116px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = '#1a1030'; x.lineJoin = 'round'; x.strokeText(q.plaats, 64, 70); x.fillStyle = '#fff'; x.fillText(q.plaats, 64, 70);
    const t = vast(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; const nr = new THREE.Mesh(cijfer, vast(new THREE.MeshBasicMaterial({ map: t, transparent: true, color: 0xe8e8e8 }))); nr.position.set(0, -.62, .865); nr.scale.setScalar(.001);
    hou.add(lijf, rand, nr); hou.position.set(podiumPlek(i, n), .02, Z); g.add(hou); const doel = HOOG[Math.min(3, q.plaats - 1)]; nr.position.y = -Math.min(.62, .14 + doel * .32);   // op een laag blok staat het cijfer kleiner, anders zit het achter het naambord
    return { hou, nr, q, groot: Math.min(1, .28 + doel * .48), doel, h: 0, stil: 0 };
  });
  // confetti: één tekenopdracht
  const N = 150, vorm = vast(new THREE.PlaneGeometry(.13, .08)), stof = vast(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), snip = new THREE.InstancedMesh(vorm, stof, N), o = new THREE.Object3D(), kl = new THREE.Color(), P = []; snip.frustumCulled = false; snip.visible = false; g.add(snip);
  for (let i = 0; i < N; i++) { snip.setColorAt(i, kl.setHSL(i * .137 % 1, .95, .6)); P.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, w: Math.random() * 6, t: 3 + Math.random() * 5 }); }
  let t = 0, los = false, trom = 0, klaar = false, feest = 0; const top = Math.max(...blokken.map((b) => b.doel));
  function schiet() { los = snip.visible = true; feest = 0; P.forEach((p, i) => { const k = i % 2 ? 1 : -1; p.x = k * 5.6; p.y = .6; p.z = Z + (Math.random() - .6) * 2.4; p.vx = -k * (2 + Math.random() * 6); p.vy = 6 + Math.random() * 6; }); geluid.plof(false); }
  return {
    get klaar() { return klaar; },
    stap(dt) {
      t += dt; const h = Math.max(0, t - .7) * TEMPO;
      blokken.forEach((b, i) => { b.h = Math.min(b.doel, h); const tril = b.h < b.doel && b.h > 0 ? Math.sin(t * 60 + i) * .012 : 0; b.hou.position.y = b.h + .02 + tril; b.q.f.vloer = b.h; if (!b.stil && b.h >= b.doel) { b.stil = t; geluid.dreun(); gestopt(i); } if (b.stil) { const k = Math.min(1, (t - b.stil) * 4); b.nr.scale.setScalar(Math.max(.001, k + Math.sin(k * Math.PI) * .35) * b.groot); } });
      if (!klaar && t > .7 && (trom -= dt) <= 0) { trom = .19 - .1 * Math.min(1, h / top); geluid.trom(Math.min(1, h / top)); }
      if (!klaar && h >= top + .12) { klaar = true; schiet(); af(); } if (klaar && (feest += dt) > 5 && feest < 5 + dt * 1.5) schiet();
      if (los) { P.forEach((p, i) => { p.vy += (-1.5 - p.vy) * Math.min(1, dt * 1.6); p.vx *= 1 - dt * 1.1; p.x += (p.vx + Math.sin(t * p.t + p.w) * .7) * dt; p.y += p.vy * dt; o.position.set(p.x, p.y, p.z); o.rotation.set(t * p.t, p.w + t * 2, t * p.t * .7); o.scale.setScalar(p.y < .05 ? 0 : 1); o.updateMatrix(); snip.setMatrixAt(i, o.matrix); }); snip.instanceMatrix.needsUpdate = true; }
    },
    weg() { l.forEach((q) => { q.f.vloer = 0; }); g.removeFromParent(); snip.dispose(); weg.forEach((x) => x.dispose()); }
  };
}

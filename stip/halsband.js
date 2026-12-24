// De halsband van Stip: een gekleurde band met de naam van het dier erop en een penning met het gezicht van Stip.
const TAU = Math.PI * 2, LETTERS = 'ui-rounded,"SF Pro Rounded",-apple-system,"Segoe UI",Roboto,sans-serif';
export function maakHalsband(THREE, { r = .16, hoog = .062, kleur = 0x1f6fe0, naam = '', uit = 0 } = {}) {
  const g = new THREE.Group(), weg = [], w = (x) => { weg.push(x); return x; }, doek = (b, h) => { const c = document.createElement('canvas'); c.width = b; c.height = h; const t = w(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [c.getContext('2d'), t, b, h]; };
  const [k, tb, B, H] = doek(2048, 128), stof = w(new THREE.MeshPhysicalMaterial({ map: tb, roughness: .55, clearcoat: .35, clearcoatRoughness: .4 })), rand = w(new THREE.MeshStandardMaterial({ color: kleur, roughness: .6 })), goud = w(new THREE.MeshStandardMaterial({ color: 0xf2c04a, metalness: .9, roughness: .26 }));
  const zet = (geo, m, p, s, rot, bij = g) => { const o = new THREE.Mesh(w(geo), m); if (p) o.position.set(...p); if (s) o.scale.set(...[].concat(s, s, s).slice(0, 3)); if (rot) o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; bij.add(o); return o; };
  let tekst = naam, tint = kleur;
  function verf() {
    const c = new THREE.Color(tint), css = (f) => '#' + c.clone().multiplyScalar(f).getHexString(), v = k.createLinearGradient(0, 0, 0, H); v.addColorStop(0, css(1.15)); v.addColorStop(.5, css(1)); v.addColorStop(1, css(.72)); k.fillStyle = v; k.fillRect(0, 0, B, H);
    k.strokeStyle = '#ffffffb0'; k.lineWidth = 4; k.setLineDash([16, 11]); for (const y of [11, H - 11]) { k.beginPath(); k.moveTo(0, y); k.lineTo(B, y); k.stroke(); } k.setLineDash([]); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle';
    const poot = (x, m) => { const e = (dx, dy, a, b) => { k.beginPath(); k.ellipse(x + dx * m, 66 + dy * m, a * m, b * m, 0, 0, TAU); k.fill(); }; e(0, 8, 13, 10); e(-16, -4, 5, 7); e(-6, -14, 5, 7); e(6, -14, 5, 7); e(16, -4, 5, 7); };
    let m = 86; do { k.font = `900 ${m}px ${LETTERS}`; m -= 2; } while (k.measureText(tekst).width > 330);
    for (const x of [B * .25, B * .75]) { const br = tekst ? k.measureText(tekst).width / 2 : 0; if (tekst) { k.lineWidth = 7; k.strokeStyle = css(.45); k.lineJoin = 'round'; k.strokeText(tekst, x, 68); k.fillText(tekst, x, 68); } else poot(x, 1.5); for (const s of [-1, 1]) for (const d of [60, 150]) if (br + d < 480) poot(x + s * (br + d), 1.15); }
    tb.needsUpdate = true; rand.color.copy(c).multiplyScalar(.8);
  }
  verf(); const cil = new THREE.CylinderGeometry(r * .985, r * 1.03, hoog, 72, 1, true).rotateY(-Math.PI / 2); zet(cil, stof); zet(new THREE.CylinderGeometry(r * .94, r * .98, hoog, 40, 1, true), Object.assign(rand, { side: THREE.DoubleSide }));
  for (const s of [-1, 1]) zet(new THREE.TorusGeometry(r * (s > 0 ? .965 : 1.005), r * .034, 8, 72), rand, [0, s * hoog / 2, 0], null, [Math.PI / 2, 0, 0]);
  // penning: gouden rand met het rode gezicht van Stip, aan een ring
  const hang = new THREE.Group(); hang.position.set(0, -hoog * .52, r * 1.05 + uit); g.add(hang); zet(new THREE.TorusGeometry(.0145, .0036, 8, 20), goud, [0, -.008, .003], null, [0, Math.PI / 2, 0], hang);
  const [q, tp] = doek(256, 256); { const v = q.createRadialGradient(105, 95, 10, 128, 128, 130); v.addColorStop(0, '#ff5a58'); v.addColorStop(1, '#c81422'); q.fillStyle = v; q.fillRect(0, 0, 256, 256); const e = (x, y, a, b, kl) => { q.fillStyle = kl; q.beginPath(); q.ellipse(x, y, a, b, 0, 0, TAU); q.fill(); }; for (const s of [-1, 1]) { e(128 + s * 40, 122, 34, 42, '#fff'); e(128 + s * 34, 126, 19, 24, '#7a4512'); e(128 + s * 34, 126, 12, 16, '#1a0d08'); e(128 + s * 34 + 6, 117, 6, 7, '#fff'); q.strokeStyle = '#4a0a10'; q.lineWidth = 9; q.lineCap = 'round'; q.beginPath(); q.arc(128 + s * 42, 92, 32, -Math.PI * .72, -Math.PI * .28); q.stroke(); } q.lineWidth = 8; q.beginPath(); q.arc(128, 160, 34, .25, Math.PI - .25); q.stroke(); }
  zet(new THREE.CylinderGeometry(.040, .040, .009, 36), goud, [0, -.060, .004], null, [Math.PI / 2, 0, 0], hang); zet(new THREE.TorusGeometry(.0375, .0042, 8, 40), goud, [0, -.060, .008], null, null, hang); zet(new THREE.CircleGeometry(.036, 36), w(new THREE.MeshPhysicalMaterial({ map: tp, roughness: .35, clearcoat: 1, clearcoatRoughness: .1 })), [0, -.060, .0092], null, null, hang);
  return { g, hang, naam(t) { tekst = t || ''; verf(); }, kleur(h) { tint = h; verf(); }, opruimen() { weg.forEach((x) => x.dispose()); } };
}

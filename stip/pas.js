// Lopen en rennen zonder glijden, voor alle figuren. De voet die op de grond staat schuift precies zo snel naar achteren als het figuur vooruit gaat;
// bovenbeen en knie volgen daaruit. fase 0 = het linkerbeen landt. d en s = lengte van bovenbeen en onderbeen.
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, zacht = (k) => { k = klem(k); return k * k * (3 - 2 * k); };
export function maakPas(d, s) {
  const L = d + s, soort = (ren, v) => { const k = ren ? klem((v - 2.5) / 5) : klem((v - .8) / 2);
    return ren ? { staat: lerp(.38, .29, k), ver: L * lerp(.74, 1.04, k), hoog: L * lerp(.905, .875, k), til: L * lerp(.26, .52, k), hiel: L * .17 } : { staat: .6, ver: L * lerp(.56, .86, k), hoog: L * lerp(.965, .915, k), til: L * lerp(.10, .15, k), hiel: L * .10 }; };
  return {
    // passen per seconde bij deze snelheid (één pas = links en rechts)
    tempo(ren, v) { const p = soort(ren, v); return klem(v * p.staat / p.ver, .7, 3.6); },
    // één been: [bovenbeen (min = naar voren), knie, voet t.o.v. de grond (plus = tenen omlaag)]
    been(ren, v, f) {
      const p = soort(ren, v); f = ((f % 1) + 1) % 1; let z, y, voet;
      if (f < p.staat) { const u = f / p.staat, af = zacht((u - .55) / .45); z = p.ver * (.5 - u); y = p.hiel * af; voet = -.18 * (1 - zacht(u / .22)) + .62 * af; }
      else { const u = (f - p.staat) / (1 - p.staat), w = u + .10 * Math.sin(u * Math.PI * 2) * (ren ? -1 : -.6); z = p.ver * (zacht(w) * .96 + w * .04 - .5); y = lerp(p.hiel, 0, zacht(u * 1.15)) + p.til * Math.pow(Math.sin(Math.PI * Math.pow(u, .78)), 1.3); voet = lerp(.62, -.18, zacht(u * 1.25)) + (ren ? .5 : .1) * Math.sin(Math.PI * klem(u * 1.6)); }
      const h = p.hoog - y, r = klem(Math.hypot(z, h), Math.abs(d - s) + .02, L * .998), knie = Math.PI - Math.acos(klem((d * d + s * s - r * r) / (2 * d * s), -1, 1)), heup = Math.atan2(z, h) + Math.acos(klem((d * d + r * r - s * s) / (2 * d * r), -1, 1));
      return [-heup, knie, voet];
    }
  };
}

// Een getekend plaatje per spel, voor de kaarten in de spellenlijst en het kaartje bij een poort. Vak van 48 bij 48, ronde vormen en volle kleuren.
// Nieuw spel = een regel erbij; zonder regel krijgt het een ster.
const W = '#fff', D = '#2a1d4e', R = '#ff4a4a', G = '#ffd23f', B = '#3fa9ff', L = '#5fd36a', O = '#ff8f2e', P = '#b478ff', H = '#ffe9c4';
const c = (x, y, r, k, m = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}" ${m}/>`, v = (d, k, m = '') => `<path d="${d}" fill="${k}" ${m}/>`, l = (d, k, w = 3) => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, r = (x, y, b, h, q, k, m = '') => `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${q}" fill="${k}" ${m}/>`;
const ogen = (x, y, a = 4, s = 2.6) => c(x - a, y, s, W) + c(x + a, y, s, W) + c(x - a + .5, y + .4, s * .55, D) + c(x + a + .5, y + .4, s * .55, D), ster = (x, y, s, k) => v(`M${[...Array(10)].map((_, i) => { const h = i / 10 * 6.2832 - 1.5708, q = i % 2 ? s * .5 : s; return `${(x + Math.cos(h) * q).toFixed(1)} ${(y + Math.sin(h) * q).toFixed(1)}`; }).join('L')}Z`, k, `stroke="${k}" stroke-width="2.5" stroke-linejoin="round"`);
const vlam = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${v('M0-13C2-7 9-4 9 4a9 9 0 0 1-18 0C-9 0-6-2-5-6c2 1 3 2 3 4C0-5 1-9 0-13Z', O)}${v('M0-2c1 3 4 4 4 7a4 4 0 0 1-8 0c0-3 3-4 4-7Z', G)}</g>`;
export const ICOON = {
  sprint: l('M5 15h9M3 24h8M6 33h7', W) + v('M17 34c0-9 5-17 13-17 5 0 6 3 10 4 3 1 5 4 3 8-2 5-7 7-14 8l-12 1Z', R) + v('M17 34l26-5c0 6-7 9-14 9H17Z', W) + l('M27 21l3 5M32 20l2 5', W, 2.4),
  ringen: `<circle cx="17" cy="20" r="11" fill="none" stroke="${G}" stroke-width="5"/><circle cx="33" cy="30" r="10" fill="none" stroke="${W}" stroke-width="4.5"/>` + l('M8 40c8 2 14-2 18-9', B),
  sumo: v('M6 40c0-10 5-14 12-14s9 6 9 14Z', B) + v('M21 40c0-10 4-14 11-14s11 5 11 14Z', R) + c(17, 18, 8, B) + c(32, 18, 8, R) + ogen(18, 17, 3, 2.2) + ogen(31, 17, 3, 2.2) + r(7, 36, 35, 4, 2, H),
  trivia: r(5, 7, 38, 27, 10, W) + v('M14 31v11l11-9Z', W) + l('M19 16a5 5 0 1 1 7 4.6c-1.6.8-2 1.6-2 3.4', P, 4) + c(24, 29, 2.4, P),
  vuur: vlam(21, 25, 1.4) + c(39, 12, 5, W) + c(37.5, 11.5, 1.2, D) + c(41, 11.5, 1.2, D),
  toren: v('M8 18l16-12 16 12Z', B) + r(13, 18, 22, 8, 2, H) + v('M5 30l5-5h28l5 5Z', B) + r(10, 30, 28, 12, 2, H) + r(20, 33, 8, 9, 3, R) + r(17, 20, 4, 4, 1, O) + r(27, 20, 4, 4, 1, O),
  schat: v('M7 23c0-9 6-13 17-13s17 4 17 13Z', '#c4742e') + r(6, 23, 36, 17, 3, '#a4561f') + r(6, 21, 36, 5, 2, G) + r(20, 19, 8, 11, 3, G) + c(24, 24, 1.8, D) + ster(38, 9, 4, W),
  sneeuw: c(20, 28, 13, W) + c(16, 24, 4, '#dff0ff') + c(37, 14, 6, W) + c(41, 30, 3.5, W) + l('M29 10l-3-4M44 21l3-2', W, 2.6),
  race: v('M24 30C15 15 7 13 2 16c5 2 6 6 5 10 5-2 8 0 9 4 3-1 5 0 8 4Z', P) + v('M24 30C33 15 41 13 46 16c-5 2-6 6-5 10-5-2-8 0-9 4-3-1-5 0-8 4Z', P) + v('M17 26c0-6 3-9 7-9s7 3 7 9c0 7-3 14-7 14s-7-7-7-14Z', R) + v('M19 19l-2-7 5 5ZM29 19l2-7-5 5Z', G) + ogen(24, 25, 3.2, 2.4),
  hobbel: v('M7 20h34c0 10-3 15-9 15H16c-6 0-9-5-9-15Z', W) + r(4, 17, 40, 5, 2.5, '#d9ecff') + c(15, 38, 5, D) + c(33, 38, 5, D) + c(15, 38, 2, G) + c(33, 38, 2, G) + c(17, 13, 5, '#e6f6ff') + c(25, 10, 6, W) + c(33, 13, 4.5, '#e6f6ff'),
  kart: v('M4 32c0-6 3-8 8-9l6-8h10l5 8c7 1 11 3 11 9v3H4Z', R) + v('M19 18h8l3 6H16Z', '#bfe6ff') + c(13, 35, 6.5, D) + c(35, 35, 6.5, D) + c(13, 35, 2.8, G) + c(35, 35, 2.8, G),
  slag: v('M12 30c0-13 5-20 12-20s12 7 12 20c0 7-5 11-12 11s-12-4-12-11Z', D) + v('M16 31c0-9 3-13 8-13s8 4 8 13c0 5-3 8-8 8s-8-3-8-8Z', W) + ogen(24, 19, 3.6, 2.8) + v('M20.5 23h7L24 28Z', O) + v('M12 24L3 18l3 11ZM36 24l9-6-3 11Z', D) + v('M15 41h7v3h-8ZM26 41h7l1 3h-8Z', O),
  teken: r(6, 8, 30, 32, 4, W) + l('M12 32c3-12 6-12 8-5s4 4 8-6', B, 3.4) + v('M28 35l3-9L42 9l6 4-11 17Z', G) + v('M28 35l3-9 6 4Z', H),
  vonk: vlam(15, 24, 1.15) + v('M34 8c5 8 10 13 10 19a10 10 0 0 1-20 0c0-6 5-11 10-19Z', B) + l('M29 28a5 5 0 0 0 5 5', W, 2.6),
  bord: r(6, 8, 36, 33, 6, B) + [[14, 16, W], [24, 16, G], [34, 16, W], [14, 25, R], [24, 25, G], [34, 25, R], [14, 34, G], [24, 34, R], [34, 34, G]].map(([x, y, k]) => c(x, y, 3.7, k)).join(''),
  casino: `<g transform="rotate(-14 17 26)">${r(7, 11, 20, 28, 4, W)}${v('M17 32l-6-7a3.6 3.6 0 0 1 6-4 3.6 3.6 0 0 1 6 4Z', R)}</g><g transform="rotate(12 31 26)">${r(22, 10, 20, 28, 4, W)}${v('M32 16l6 8-6 8-6-8Z', D)}</g>`,
  knal: c(21, 29, 14, D) + c(16, 24, 3.6, '#6b5aa6') + r(27, 11, 8, 7, 2, D, 'transform="rotate(40 31 14)"') + l('M34 12c3-4 6-3 8-1', H, 2.6) + ster(42, 9, 4.5, G),
  spring: v('M4 36c0-4 5-6 11-6s11 2 11 6c0 3-5 8-11 8S4 39 4 36Z', L) + v('M26 25c0-3 4-5 9-5s9 2 9 5-4 7-9 7-9-4-9-7Z', L) + l('M14 24c3-11 11-14 17-8', W, 2.8) + ster(35, 9, 6, G),
  wok: v('M5 24h38c0 10-8 16-19 16S5 34 5 24Z', D) + r(3, 21, 42, 5, 2.5, '#5a4a8e') + c(16, 18, 5, R) + c(26, 16, 6, L) + c(34, 19, 4, G) + l('M14 9c-2-3 2-3 0-6M25 7c-2-3 2-3 0-5M35 10c-2-3 2-3 0-6', W, 2.4),
  golf: v('M3 38c0-5 9-8 21-8s21 3 21 8-9 7-21 7S3 43 3 38Z', '#2fa84e') + l('M27 37V7', W, 3) + v('M28 6l14 6-14 6Z', R) + c(27, 38, 3, D) + c(14, 36, 4, W),
  dans: l('M19 34V11l20-4v22', W, 4) + c(14, 35, 6, G) + c(34, 30, 6, R), vis: v('M5 24c6-9 19-12 28-3l9-7v20l-9-7c-9 9-22 6-28-3Z', O) + c(14, 22, 3, W) + c(14.5, 22.3, 1.6, D) + l('M22 18c2 4 2 8 0 12', W, 2.6), hockey: r(6, 28, 26, 11, 5.5, D) + v('M6 32a13 5 0 0 1 26 0Z', '#5a4a8e') + l('M41 6L33 33c-1 4-4 5-8 5', G, 5),
  duel: r(5, 9, 17, 30, 4, W) + r(26, 9, 17, 30, 4, W) + r(8, 13, 11, 19, 2, R) + r(29, 13, 11, 19, 2, B) + ogen(13.5, 21, 2.6, 2) + ogen(34.5, 21, 2.6, 2) + c(13.5, 35.5, 1.4, D) + c(34.5, 35.5, 1.4, D),
  kleed: v('M17 8l-12 6 4 9 5-2v20h20V21l5 2 4-9-12-6a7 7 0 0 1-14 0Z', P) + ster(24, 28, 5, G)
};
export const plaatje = (id, s = 48) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}" aria-hidden="true">${ICOON[id] || ster(24, 24, 15, G)}</svg>`;

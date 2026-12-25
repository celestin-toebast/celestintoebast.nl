// Teken en raad op de tv: om de beurt tekent iemand op zijn telefoon, de tv laat het zien en de rest typt wat het is. Snel raden is meer punten, voor allebei.
const V = new URL(import.meta.url).search, { WOORDEN } = await import(new URL('./plein-woorden.js' + V, import.meta.url)), { esc } = await import(new URL('./tv.js' + V, import.meta.url));
const klem = (x, a, b) => Math.min(b, Math.max(a, x)), KIES = 15, TIJD = 75, TOON = 6; export const KLEUREN = ['#241f33', '#d8262c', '#2867d8', '#1f9a4a', '#f0a21c', '#8a4a24'];
export const plat = (s) => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').replace(/^(een|de|het)(?=.{3})/, '');
export function afstand(a, b) { let r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1])); r = n; } return r[b.length]; }
// 2 = goed, 1 = bijna, 0 = fout. Een tikfout in een lang woord is goed
export function oordeel(gok, woord) { const g = [...new Set([plat(gok), String(gok).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')])], w = plat(woord), a = Math.min(...g.map((x) => afstand(x, w))); return !g[0] ? 0 : a === 0 || (a === 1 && w.length >= 6) ? 2 : a <= (w.length >= 6 ? 2 : 1) && w.length > 3 ? 1 : 0; }

export function teken(t) {
  const beurten = [], was = new Set(); { const l = t.spelers(), k = l.length === 2 ? 3 : 2; for (let i = 0; i < k; i++) l.forEach((sp) => beurten.push(sp)); }
  let nr = -1, fase = '', klok = 0, wie = null, woord = '', opties = [], goed = new Set(), halen = [], ctx = null, hint = 0, open = new Set(), laatste = 99;
  const raders = () => t.spelers().filter((sp) => sp !== wie);
  const ronde = t.spelers().length;
  function volgende() {
    // heeft iedereen een keer getekend, dan de tussenstand
    if (fase === 'toon' && (nr + 1) % ronde === 0 && nr + 1 < beurten.length && t.spelers().length > 1) { fase = 'stand'; t.merkWeg(); t.allen(() => ({ s: 'wacht', kop: 'Tussenstand', tekst: 'Kijk op de tv.' })); return t.stand('Tussenstand', nr + 1 + ronde >= beurten.length ? 'Nog één ronde!' : ''); }
    do { nr++; } while (nr < beurten.length && !beurten[nr].aan); if (nr >= beurten.length || t.spelers().length < 2) { fase = 'af'; return t.klaar(); }
    wie = beurten[nr]; fase = 'kies'; klok = KIES; goed = new Set(); halen = []; woord = ''; t.merkWeg(); t.merk(wie, 'Tekent');
    opties = [0, 1, 1].map((n, i) => { let w; do { w = WOORDEN[i === 2 && Math.random() < .35 ? 2 : n][Math.floor(Math.random() * WOORDEN[n].length)]; } while (!w || was.has(w)); was.add(w); return w; });
    t.vlak(`<div class="tv-kaart tv-kies"><p>Tekening ${nr + 1} van ${beurten.length}</p><h1>${esc(wie.naam)} tekent</h1><p>Het woord wordt nu gekozen.</p></div>`, 'kies'); t.geluid.poort(); t.allen((sp) => sp === wie ? kiesStand() : { s: 'wacht', kop: `${wie.naam} tekent`, tekst: 'Jij raadt zo mee.' });
  }
  const kiesStand = () => ({ s: 'keus', kop: 'Wat ga je tekenen?', opties, geheim: true }), tekenStand = () => ({ s: 'teken', woord, kleuren: KLEUREN }), raadStand = () => ({ s: 'raad', kop: `Wat tekent ${wie.naam}?` });
  function begin(w) {
    woord = w; fase = 'teken'; klok = TIJD; hint = 0; laatste = 99; open = new Set([...w].map((c, i) => (/[\s-]/.test(c) ? i : -1)).filter((i) => i >= 0));
    t.vlak('<div class="tv-doek"><canvas width="900" height="900"></canvas></div><div class="tv-kaart tv-zij"><div class="tv-klok"></div><div class="tv-woord"></div><p></p></div>', 'teken'); t.$('.tv-zij p').textContent = `${wie.naam} tekent. Typ op je telefoon wat het is.`; ctx = t.$('canvas').getContext('2d'); toon(); letters(); t.geluid.turbo(); t.allen((sp) => sp === wie ? tekenStand() : raadStand());
  }
  const letters = (alles) => { t.$('.tv-woord').innerHTML = [...woord].map((c, i) => c === ' ' ? '<s></s>' : `<i>${alles || open.has(i) ? esc(c) : ''}</i>`).join(''); };
  function toon() { ctx.fillStyle = '#fff8ea'; ctx.fillRect(0, 0, 900, 900); halen.forEach((h) => { if (h) trek(h, 0); }); }
  function trek(h, van) { const p = h.p; ctx.strokeStyle = ctx.fillStyle = KLEUREN[h.k] || KLEUREN[0]; ctx.lineWidth = 13; ctx.lineCap = ctx.lineJoin = 'round'; if (p.length < 4) { ctx.beginPath(); ctx.arc(p[0] * .9, p[1] * .9, 6.5, 0, 7); ctx.fill(); return; } ctx.beginPath(); const i0 = Math.max(0, van - 2); ctx.moveTo(p[i0] * .9, p[i0 + 1] * .9); for (let i = i0 + 2; i < p.length; i += 2) ctx.lineTo(p[i] * .9, p[i + 1] * .9); ctx.stroke(); }
  function einde() {
    fase = 'toon'; klok = TOON; letters(true); t.kroon(); t.$('.tv-klok').textContent = ''; const n = goed.size; t.$('.tv-zij p').textContent = n ? `Geraden door ${[...goed].map((sp) => sp.naam).join(' en ')}.` : 'Niemand heeft het geraden.'; if (n) t.geluid.record(); else t.geluid.bots(); t.doe(wie, n ? 'juich' : 'sip', 4); raders().forEach((sp) => { if (!goed.has(sp)) t.doe(sp, 'sip', 3); });
    t.allen((sp) => ({ s: 'wacht', sfeer: sp === wie ? (n ? 'goed' : 'fout') : goed.has(sp) ? 'goed' : 'fout', kop: sp === wie ? (n ? 'Mooi getekend!' : 'Niet geraden') : goed.has(sp) ? 'Goed geraden!' : 'Helaas', tekst: `Het was: ${woord}` }));
  }
  volgende();
  return {
    stap(dt) {
      klok -= dt; if (fase === 'kies') { if (klok <= 0) begin(opties[0]); } else if (fase === 'toon') { if (klok <= 0) volgende(); } else if (fase === 'stand') { if (t.standKlaar()) volgende(); } else if (fase === 'teken') {
        const s = Math.max(0, Math.ceil(klok)); if (s !== laatste) { laatste = s; t.$('.tv-klok').textContent = s; t.$('.tv-klok').classList.toggle('kort', s <= 10); if (s <= 5 && s > 0) t.geluid.tik(); }
        // halverwege en vlak voor het eind komt er een letter bij, nooit meer dan een derde van het woord
        if (hint < 2 && klok < [TIJD * .5, TIJD * .22][hint]) { hint++; const l = [...woord].map((_, i) => i).filter((i) => !open.has(i)); if (l.length > 2 && hint <= Math.floor(plat(woord).length / 3)) { open.add(hint === 1 ? l[0] : l[1 + Math.floor(Math.random() * (l.length - 1))]); letters(); t.geluid.koop(); } }
        if (klok <= 0 || !raders().length || raders().every((sp) => goed.has(sp))) einde();
      }
    },
    doe(sp, d) {
      if (fase === 'kies' && sp === wie && opties[d.w]) return begin(opties[d.w]); if (fase !== 'teken') return;
      if (sp === wie) { if (d.t === 'wis') halen = []; else if (d.t === 'terug') halen.pop(); toon(); return; }
      if (goed.has(sp) || typeof d.g !== 'string') return; const g = d.g.trim().slice(0, 24), o = oordeel(g, woord); if (!g) return;
      if (o === 2) { goed.add(sp); const p = 100 + Math.round(10 * klem(klok / TIJD, 0, 1)) * 10; t.punten(sp, p); t.punten(wie, 50 + Math.round(5 * klem(klok / TIJD, 0, 1)) * 10); t.wolk(sp, 'Geraden!'); t.merk(sp, 'Geraden!'); t.doe(sp, 'juich', 3); t.vonk(sp); t.geluid.sleutel(4); t.zet(sp, { s: 'wacht', sfeer: 'goed', kop: 'Goed geraden!', tekst: `+${p} punten` }); }
      else { t.wolk(sp, o ? `${g}? Bijna!` : g + '?'); t.geluid.stap(); }
    },
    lijn(sp, d) {
      if (fase !== 'teken' || sp !== wie || !Array.isArray(d.p) || !(d.h >= 0 && d.h < 400) || d.p.length > 1600) return; const p = d.p.map((x) => klem(Number(x) || 0, 0, 1000)); if (p.length < 2) return;
      const oud = halen[d.h]; if (d.heel) { halen[d.h] = { k: d.k | 0, p }; if (!oud || oud.p.length !== p.length) toon(); return; } if (!oud) { halen[d.h] = { k: d.k | 0, p }; trek(halen[d.h], 0); } else if (oud.p.length < 4000) { const van = oud.p.length; oud.p.push(...p); trek(oud, van); }
    },
    wissel(sp, er) { if (!er) { if (sp === wie && (fase === 'kies' || fase === 'teken')) { if (fase === 'teken') einde(); else volgende(); } else if (t.spelers().length < 2 && fase !== 'toon' && fase !== 'stand') { fase = 'af'; t.klaar(); } } else if (fase === 'teken') t.zet(sp, goed.has(sp) ? { s: 'wacht', kop: 'Goed geraden!', tekst: 'Wacht op de rest.' } : raadStand()); },
    staat: () => ({ fase, nr, wie: wie && wie.nr, woord, klok, halen: halen.length, punten: halen.reduce((s, h) => s + (h ? h.p.length : 0), 0) })
  };
}

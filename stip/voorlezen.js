// Stip leest je dag voor. app.js geeft de gegevens, dit bestand maakt er zinnen van en spreekt ze uit.
// De stem is die van het toestel zelf: gratis en zonder AI. Op de iPhone mag geluid pas na een tik, vanzelf beginnen kan dus niet.
(function () {
  'use strict';
  /* ---------- tekst ---------- */
  const schoon = (s) => String(s || '').replace(/https?:\/\/\S+/g, '').replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\u20E3]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const punt = (s) => /[.!?]$/.test(s) ? s : s + '.';
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const tijd = (d) => d.getHours() + ' uur' + (d.getMinutes() ? ' ' + d.getMinutes() : '');
  const getal = (n) => (n < 0 ? 'min ' : '') + String(Math.abs(n)).replace('.', ',');
  const lijst = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a[a.length - 1];
  const lucht = (c) => c <= 1 ? 'is het helder' : c === 2 ? 'is het half bewolkt' : c === 3 ? 'is het bewolkt' : c <= 48 ? 'is het mistig' : c <= 57 ? 'motregent het' : c <= 67 ? 'regent het' : c <= 77 || c === 85 || c === 86 ? 'sneeuwt het' : c <= 82 ? 'vallen er buien' : 'onweert het';

  function groet(nu, naam) {
    const u = nu.getHours(), feest = { '12-25': ' Fijne kerst!', '12-26': ' Fijne kerst!', '01-01': ' Gelukkig nieuwjaar!' }[ymd(nu).slice(5)] || '';
    return [`${u < 12 ? 'Goedemorgen' : u < 18 ? 'Goedemiddag' : 'Goedenavond'} ${naam}.${feest}`, `Het is ${nu.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}.`];
  }

  function weer(w, nu) {
    const i = w && w.daily ? w.daily.time.indexOf(ymd(nu)) : -1;
    if (i < 0 || !w.current) return ['Het weer kon ik niet ophalen.'];
    const uit = [], t = Math.round(w.current.temperature_2m), top = Math.round(w.daily.temperature_2m_max[i]), H = w.hourly, uur = ymd(nu) + 'T' + String(nu.getHours()).padStart(2, '0');
    uit.push(`Buiten ${lucht(w.current.weather_code)} en het is ${getal(t)} ${Math.abs(t) === 1 ? 'graad' : 'graden'}.` + (top > t && nu.getHours() < 15 ? ` Het wordt vandaag ${getal(top)} ${Math.abs(top) === 1 ? 'graad' : 'graden'}.` : ''));
    const rest = H.time.map((x, n) => ({ x, uur: +x.slice(11, 13), kans: H.precipitation_probability[n] || 0, temp: H.temperature_2m[n] })).filter((h) => h.x.startsWith(ymd(nu)) && h.x.slice(0, 13) >= uur);
    const nat = rest.filter((h) => h.kans >= 50), nuNat = w.current.weather_code >= 51, soort = [71, 73, 75, 77, 85, 86].includes(w.daily.weather_code[i]) ? 'sneeuw' : 'regen';
    if (nat.length && !nuNat) uit.push(nat[0].uur <= nu.getHours() ? `Er is nu al veel kans op ${soort}, neem een jas mee.` : `Vanaf ${nat[0].uur} uur is er veel kans op ${soort}, neem een jas mee.`);
    else if (nuNat) uit.push('Neem een jas mee.');
    else uit.push('Het blijft waarschijnlijk droog.');
    if (rest.some((h) => h.temp <= 0)) uit.push('Het vriest, dus pas op voor gladheid.');
    return uit;
  }

  // d = { nu, weer, agenda, agendaFout, run, herinneringen, klussen, deadlines, sport }. Leeg = niets te melden, null = niet opgehaald.
  function dag(d) {
    const nu = d.nu, uit = weer(d.weer, nu);
    if (d.agenda) {
      const al = new Set(), ag = d.agenda.filter((e) => e.e > nu).map((e) => ({ ...e, t: schoon(e.t) || 'afspraak zonder naam' })).filter((e) => { const k = e.t + +e.d; return !al.has(k) && al.add(k); });
      if (ag.length) {
        uit.push(ag.length === 1 ? 'Er staat één ding in je agenda.' : `Er staan ${ag.length} dingen in je agenda.`);
        ag.slice(0, 6).forEach((e) => uit.push(punt(e.allDay ? `De hele dag: ${e.t}` : e.d <= nu ? `Nu bezig: ${e.t}` : `Om ${tijd(e.d)}: ${e.t}`)));
        if (ag.length > 6) uit.push(`En nog ${ag.length - 6} meer, kijk daarvoor in je agenda.`);
      } else if (!d.agendaFout) uit.push(d.agenda.length ? 'Verder staat er niets meer in je agenda.' : 'Je agenda is leeg vandaag.');
    }
    if (d.agendaFout || d.agenda === null) uit.push(d.agenda && d.agenda.length ? 'Let op: niet al je agenda\'s waren bereikbaar.' : 'Je agenda kon ik niet goed ophalen.');
    if (d.run === null) uit.push('Je training kon ik niet ophalen.');
    else if (d.run) {
      const w = d.run.vandaag;
      if (!w) uit.push('Je hebt vandaag geen training.');
      else if (d.run.gedaan) uit.push('Je training van vandaag heb je al gedaan. Goed bezig!');
      else if (w.type === 'race') uit.push(`Vandaag is je wedstrijd: ${punt(schoon(w.title))} Succes!`);
      else uit.push(`Je training: ${schoon(w.title)}${w.km ? `, ${getal(w.km)} kilometer` : ''}.` + (d.run.uur != null ? ` Het beste moment is rond ${d.run.uur} uur.` : ''));
    }
    (d.herinneringen || []).forEach((h) => uit.push(punt(h.d > nu ? `Herinnering om ${tijd(h.d)}: ${schoon(h.t)}` : `Niet vergeten: ${schoon(h.t)}`)));
    const k = (d.klussen || []).map(schoon).filter(Boolean);
    if (k.length) uit.push(k.length > 4 ? `Je hebt ${k.length} klusjes die nog moeten, zoals ${punt(lijst(k.slice(0, 3)))}` : `Nog te doen: ${punt(lijst(k))}`);
    (d.deadlines || []).forEach((x) => uit.push(`Vandaag is de laatste dag voor: ${punt(schoon(x))}`));
    const inAgenda = new Set((d.agenda || []).map((e) => schoon(e.t)));
    const sp = (d.sport || []).filter((e) => (e.allDay || e.d > nu) && !inAgenda.has(schoon(e.t))).slice(0, 3).map((e) => schoon(e.t).replace(/ – /, ' tegen ') + (e.allDay ? '' : ` om ${tijd(e.d)}`));
    if (sp.length) uit.push(`Sport vandaag: ${punt(lijst(sp))}`);
    uit.push(nu.getHours() < 18 ? 'Dat was het. Fijne dag!' : 'Dat was het. Fijne avond!');
    return uit;
  }

  /* ---------- stem ---------- */
  const S = window.speechSynthesis;
  let beurt = 0, los = null, zin = null;   // zin vasthouden: anders ruimt de browser hem soms op en komt het einde nooit
  function stem() {
    const l = S.getVoices().filter((v) => /^nl/i.test(v.lang)), nl = l.filter((v) => /^nl[-_]nl/i.test(v.lang));
    return nl.find((v) => /premium|enhanced|verbeterd|natural/i.test(v.name)) || nl.find((v) => v.default) || nl[0] || l[0] || null;
  }
  // geeft true als de zin af is, false als er geen geluid komt
  const spreek = (tekst) => new Promise((klaar) => {
    let om = 0;
    const af = (goed) => { clearTimeout(om); if (los === af) los = null; klaar(goed); };
    los = af; const u = zin = new SpeechSynthesisUtterance(tekst), v = stem();
    u.lang = 'nl-NL'; if (v) u.voice = v;
    // De iPhone meldt het einde niet altijd: dan na ruime tijd zelf door
    u.onstart = () => { clearTimeout(om); om = setTimeout(() => { S.cancel(); af(true); }, 5000 + tekst.length * 160); };
    u.onend = () => af(true); u.onerror = () => af(false);
    om = setTimeout(() => af(false), 7000);
    S.speak(u);
  });
  function stop() { beurt++; if (S) S.cancel(); if (los) los(false); }
  // eerst = zinnen die er al zijn (die moeten meteen in de tik beginnen), rest = belofte met de overige zinnen. Uitkomst: 'klaar', 'gestopt' of 'stil'.
  async function lees(eerst, rest, opZin) {
    if (!S || (S.getVoices().length && !stem())) return 'stil';
    if (S.speaking || S.pending) S.cancel();
    const ik = ++beurt;
    for (const deel of [eerst, rest]) {
      for (const z of deel === eerst ? eerst : await deel) {
        if (ik !== beurt) return 'gestopt';
        opZin(z); const goed = await spreek(z);
        if (ik !== beurt) return 'gestopt';
        if (!goed) { stop(); return 'stil'; }
      }
    }
    return 'klaar';
  }
  window.StipVoorlezen = { groet, dag, lees, stop };
})();

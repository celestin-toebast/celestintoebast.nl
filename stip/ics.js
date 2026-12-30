// Leest een agenda (iCal-tekst): herhalingen, verplaatste en geschrapte afspraken, tijdzones.
// Eén bron voor de app én de serverfunctie: na een wijziging `node supabase/bouw.mjs` draaien, dat zet de code ook in de functie. Test: `node test/ics.mjs`.
// <ics>
const icsZones = new Map();
const ICS_WINDOWS = { 'W. Europe Standard Time': 'Europe/Amsterdam', 'Romance Standard Time': 'Europe/Paris', 'Central Europe Standard Time': 'Europe/Budapest', 'Central European Standard Time': 'Europe/Warsaw', 'GMT Standard Time': 'Europe/London', 'Eastern Standard Time': 'America/New_York', 'Pacific Standard Time': 'America/Los_Angeles', 'Greenwich Standard Time': 'Atlantic/Reykjavik' };
function icsKlok(zone) {
  if (!icsZones.has(zone)) { try { icsZones.set(zone, new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })); } catch (e) { icsZones.set(zone, null); } }
  return icsZones.get(zone);
}
function icsZone(naam, anders) {
  const n = String(naam || '').replace(/^"|"$/g, ''), staart = /[A-Za-z_]+\/[A-Za-z_]+$/.exec(n);
  for (const z of [ICS_WINDOWS[n], n, staart && staart[0]]) if (z && icsKlok(z)) return z;
  return anders;
}
// 'Wandtijd' is de tijd zoals op de klok, opgeslagen alsof het UTC is. Zo blijft een afspraak om 9 uur ook na de zomertijd om 9 uur.
function icsWand(ms, zone) {
  const p = {}; icsKlok(zone).formatToParts(new Date(ms)).forEach((x) => { p[x.type] = +x.value; });
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}
function icsMoment(wand, zone) {
  if (zone === 'UTC') return wand;
  let ms = wand - (icsWand(wand, zone) - wand);
  ms = wand - (icsWand(ms, zone) - ms);
  return ms;
}
function icsDagen(start, R) {   // alle dagen (wandtijd) van een herhaling, oplopend; start zit er altijd bij
  const DAG = 864e5, D = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 }, s = new Date(start), tijd = start - Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate());
  const stap = Math.max(1, +R.INTERVAL || 1), get = (x) => x ? x.split(',').map(Number) : null;
  const byday = R.BYDAY ? R.BYDAY.split(',').map((x) => ({ n: parseInt(x, 10) || 0, d: D[x.slice(-2)] })) : null;
  const mdag = get(R.BYMONTHDAY), maand = get(R.BYMONTH), pos = get(R.BYSETPOS);
  const inMaand = (j, m) => {
    const eerste = Date.UTC(j, m, 1), e = new Date(eerste), n = new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth() + 1, 0)).getUTCDate(), uit = [];
    for (let d = 1; d <= n; d++) {
      const wd = (e.getUTCDay() + d - 1) % 7;
      if (mdag && !mdag.includes(d) && !mdag.includes(d - n - 1)) continue;
      if (byday && !byday.some((b) => b.d === wd && (!b.n || b.n === Math.ceil(d / 7) || b.n === -Math.ceil((n - d + 1) / 7)))) continue;
      if (!mdag && !byday && d !== s.getUTCDate()) continue;
      uit.push(eerste + (d - 1) * DAG + tijd);
    }
    return uit;
  };
  const kies = (l) => pos ? pos.map((p) => l[p > 0 ? p - 1 : l.length + p]).filter((x) => x !== undefined).sort((a, b) => a - b) : l;
  const past = (w) => !maand || maand.includes(new Date(w).getUTCMonth() + 1);
  const wk0 = start - ((s.getUTCDay() - (R.WKST === 'SU' ? 0 : 1) + 7) % 7) * DAG;
  return {
    lengte: { DAILY: DAG, WEEKLY: 7 * DAG, MONTHLY: 31 * DAG, YEARLY: 366 * DAG }[R.FREQ] * stap,
    vak(k) {
      if (R.FREQ === 'DAILY') { const w = start + k * stap * DAG, d = new Date(w); return past(w) && (!byday || byday.some((b) => b.d === d.getUTCDay())) && (!mdag || mdag.includes(d.getUTCDate())) ? [w] : []; }
      if (R.FREQ === 'WEEKLY') { const uit = []; for (let i = 0; i < 7; i++) { const w = wk0 + (k * stap * 7 + i) * DAG; if ((byday || [{ d: s.getUTCDay() }]).some((b) => b.d === new Date(w).getUTCDay()) && past(w)) uit.push(w); } return kies(uit); }
      if (R.FREQ === 'MONTHLY') return kies(inMaand(s.getUTCFullYear(), s.getUTCMonth() + k * stap).filter(past));
      return kies((maand || [s.getUTCMonth() + 1]).slice().sort((a, b) => a - b).flatMap((m) => inMaand(s.getUTCFullYear() + k * stap, m - 1)));
    },
  };
}
// Geeft [{ t, loc, d, e, allDay }] die (deels) tussen van en tot vallen. zone = tijdzone van wie kijkt.
function icsLees(txt, van, tot, zone) {
  const DAG = 864e5, uit = [], blokken = [], weg = new Map();
  if (!icsKlok(zone)) zone = 'Europe/Amsterdam';
  const prop = (b, k) => { const m = new RegExp('(?:^|\\n)' + k + '((?:;(?:"[^"\\n]*"|[^:"\\n])*)?):(.*)', 'i').exec(b); return m ? { p: m[1] || '', v: m[2].trim() } : null; };
  const tekst = (x) => x ? x.v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1') : '';
  const dt = (v, p) => {
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?)?/.exec(v); if (!m) return null;
    const dag = !m[4], z = /Z$/.test(v) ? 'UTC' : dag ? zone : icsZone((/TZID=("[^"]*"|[^;:]*)/i.exec(p || '') || [])[1], zone);
    return { w: Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] || 0, +m[5] || 0, +m[6] || 0), z, dag };
  };
  const duur = (v) => { const m = /P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/.exec(v); return m ? ((+m[1] || 0) * 7 + (+m[2] || 0)) * DAG + ((+m[3] || 0) * 3600 + (+m[4] || 0) * 60 + (+m[5] || 0)) * 1000 : 0; };
  // sleutel van één keer uit een reeks: hele dag op datum, anders op het moment zelf
  const sleutel = (w, z, dag) => dag ? 'd' + Math.floor(w / DAG) : 'm' + icsMoment(w, z);
  for (const deel of txt.replace(/\r/g, '').replace(/\n[ \t]/g, '').split('BEGIN:VEVENT').slice(1)) {
    const b = deel.split('END:VEVENT')[0].replace(/BEGIN:VALARM[\s\S]*?END:VALARM/g, ''), ds = prop(b, 'DTSTART'), st = ds && dt(ds.v, ds.p); if (!st) continue;
    const uid = (prop(b, 'UID') || { v: '' }).v, ri = prop(b, 'RECURRENCE-ID'), r = ri && dt(ri.v, ri.p);
    if (r && uid) { if (!weg.has(uid)) weg.set(uid, new Set()); weg.get(uid).add(sleutel(r.w, r.z, r.dag)); }
    blokken.push({ b, st, uid, los: !!r });
  }
  for (const { b, st, uid, los } of blokken) {
    if (/(?:^|\n)STATUS:CANCELLED/i.test(b)) continue;
    const de = prop(b, 'DTEND'), en = de && dt(de.v, de.p), du = prop(b, 'DURATION');
    // hele dagen in wandtijd (een dag met zomertijd duurt 23 uur), de rest in echte tijd
    let lang = en ? (st.dag ? en.w - st.w : icsMoment(en.w, en.z) - icsMoment(st.w, st.z)) : du ? duur(du.v) : st.dag ? DAG : 0;
    if (st.dag && lang < DAG) lang = DAG; if (lang < 0) lang = 0;
    const niet = new Set(los ? [] : weg.get(uid) || []), nietDag = new Set();
    if (!los) for (const l of b.match(/\nEXDATE[^\n]*/gi) || []) { const x = /^\nEXDATE((?:;(?:"[^"]*"|[^:"])*)?):(.*)$/i.exec(l); if (x) x[2].split(',').forEach((v) => { const e = dt(v.trim(), x[1]); if (!e) return; if (e.dag) nietDag.add(Math.floor(e.w / DAG)); else niet.add(sleutel(e.w, e.z, false)); }); }
    const voeg = (w) => {
      const d = icsMoment(w, st.z), e = st.dag ? icsMoment(w + lang, st.z) : d + lang;
      if (d >= +tot || (e <= +van && !(lang === 0 && d >= +van)) || nietDag.has(Math.floor(w / DAG)) || niet.has(sleutel(w, st.z, st.dag))) return;
      uit.push({ t: tekst(prop(b, 'SUMMARY')) || '(zonder titel)', loc: tekst(prop(b, 'LOCATION')), d: new Date(d), e: new Date(e), allDay: st.dag });
    };
    const rr = los ? null : prop(b, 'RRULE'), R = {};
    if (rr) rr.v.toUpperCase().split(';').forEach((kv) => { const [k, v] = kv.split('='); R[k] = v; });
    if (!rr || !/^(DAILY|WEEKLY|MONTHLY|YEARLY)$/.test(R.FREQ)) { voeg(st.w); continue; }
    const reeks = icsDagen(st.w, R), u = R.UNTIL ? dt(R.UNTIL) : null, max = +R.COUNT || Infinity;
    const voorbij = (w) => u && (u.dag || st.dag ? Math.floor(w / DAG) > Math.floor(u.w / DAG) : icsMoment(w, st.z) > icsMoment(u.w, u.z === 'UTC' ? 'UTC' : st.z));
    // zonder COUNT hoeft niet alles sinds het begin geteld te worden
    const eind = +tot + 2 * DAG;
    let n = 1, k = max === Infinity ? Math.max(0, Math.floor((+van - lang - st.w) / reeks.lengte) - 2) : 0, klaar = false;
    voeg(st.w);
    for (let wacht = 0; !klaar && wacht < 20000; wacht++, k++) {
      const l = reeks.vak(k);
      for (const w of l) { if (w <= st.w) continue; if (n >= max || voorbij(w) || w > eind) { klaar = true; break; } n++; voeg(w); }
      if (st.w + (k - 1) * reeks.lengte * .9 > eind) klaar = true;   // ook stoppen als er geen dagen passen
    }
  }
  return uit.sort((a, b) => a.d - b.d);
}
// </ics>
if (typeof window !== 'undefined') window.StipIcs = { lees: icsLees };

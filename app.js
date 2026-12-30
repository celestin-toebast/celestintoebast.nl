/* Stip – persoonlijke app op celestintoebast.nl.
   Gegevens staan in Supabase (tabel mijn_items, opslag mijn-docs) achter Google-login, alleen voor jezelf.
   NickelRun wordt alleen uitgelezen; de sportagenda via de openbare ICS-feed. */
(function () {
  'use strict';
  const C = window.MIJN_CONFIG;
  const THUIS = C.thuisAan !== false;   // Home Assistant aan of uit, zie config.js
  const URL_ = C.supabaseUrl.replace(/\/+$/, ''), KEY = C.supabaseKey;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = (n) => (n == null || n === '' || isNaN(n)) ? '' : '€ ' + Number(n).toLocaleString('nl-NL', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const ymd = (d) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const today = () => ymd(new Date());
  const days = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
  const fmt = (s, o) => s ? new Date(s.length === 10 ? s + 'T12:00' : s).toLocaleDateString('nl-NL', o || { day: 'numeric', month: 'short' }) : '';
  const rel = (s) => { const d = days(today(), s); return d === 0 ? 'vandaag' : d === 1 ? 'morgen' : d === -1 ? 'gisteren' : d < 0 ? Math.abs(d) + ' dagen geleden' : d < 7 ? 'over ' + d + ' dagen' : fmt(s); };
  // De iPhone meldt een weggevallen verbinding in het Engels
  const nette = (t) => String(t).replace(/(TypeError: )?(Load failed|Failed to fetch|NetworkError[^·]*|The network connection was lost\.?|The Internet connection appears to be offline\.?|cancelled|The operation (was aborted|timed out)[^·]*|signal timed out)/i, 'geen verbinding').replace(/^geen v/, 'Geen v');
  const toast = (t) => { t = nette(t); const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2000); stipBij(t); };
  // Stip leeft mee met wat er gebeurt (stip/stip-app.js)
  const stip = (wat, ...a) => { if (window.Stip) window.Stip[wat](...a); };
  const stipBij = (t) => { if (/^Idee staat/.test(t)) stip('doe', 'noteert', 5000); else if (/^(Opgeslagen|Sfeer aangezet)/.test(t)) stip('doe', 'gelukt', 2800); else if (/^(Lukte niet|Niet verstuurd)|mislukt|geen verbinding/i.test(t)) stip('doe', 'oeps', 3600); };

  const ROOMS = ['Algemeen', 'Woonkamer', 'Keuken', 'Hal', 'Toilet', 'Slaapkamer 1', 'Slaapkamer 2', 'Slaapkamer 3', 'Badkamer', 'Zolder', 'Tuin', 'Buiten'];
  const DOC_TYPES = ['Tekening', 'Offerte', 'Contract', 'Garantie', 'Factuur', 'Handleiding', 'Overig'];
  const KEUZE_ST = ['idee', 'gekozen', 'besteld', 'klaar'];
  const OPTIE_ST = ['overwegen', 'aangevraagd', 'akkoord', 'afgewezen'];

  /* ---------- auth (zelfde Supabase als NickelRun, implicit flow) ---------- */
  let sess = null;
  const jwt = (t) => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) { return {}; } };
  function loadSess() { try { sess = JSON.parse(localStorage.getItem('mijn:sess') || 'null'); } catch (e) { sess = null; } }
  function saveSess(s) { sess = s; if (s) localStorage.setItem('mijn:sess', JSON.stringify(s)); else localStorage.removeItem('mijn:sess'); }
  function takeHash() {
    const h = location.hash || '';
    if (/error_description=/.test(h)) { $('#loginMsg').textContent = 'Inloggen mislukt: ' + decodeURIComponent(/error_description=([^&]+)/.exec(h)[1].replace(/\+/g, ' ')); history.replaceState(null, '', location.pathname); return; }
    if (h.indexOf('access_token=') < 0) return;
    const p = {}; h.slice(1).split('&').forEach((kv) => { const [k, v] = kv.split('='); p[k] = decodeURIComponent((v || '').replace(/\+/g, ' ')); });
    const j = jwt(p.access_token);
    saveSess({ access: p.access_token, refresh: p.refresh_token, exp: Date.now() + (+p.expires_in || 3600) * 1000, uid: j.sub, email: j.email || '' });
    history.replaceState(null, '', location.pathname);
  }
  // Er lopen vaak vijf verzoeken tegelijk: samen één keer vernieuwen, want een vernieuwsleutel werkt maar één keer
  function refresh() {
    if (!sess || Date.now() < sess.exp - 60000) return Promise.resolve();
    return refresh.bezig = refresh.bezig || vernieuw().finally(() => { refresh.bezig = null; });
  }
  async function vernieuw() {
    const met = sess.refresh;
    const r = await fetch(URL_ + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: met }), signal: AbortSignal.timeout(20000) });
    if (!r.ok) {
      const oud = sess; loadSess(); if (sess && sess.refresh !== met) return;   // een ander venster was eerder
      sess = oud; if (r.status === 400 || r.status === 401) { saveSess(null); showLogin(); } throw new Error(r.status >= 500 || r.status === 429 ? 'Inloggen controleren lukt nu niet (' + r.status + ')' : 'Sessie verlopen');
    }
    const j = await r.json(), p = jwt(j.access_token);
    saveSess({ access: j.access_token, refresh: j.refresh_token || met, exp: Date.now() + (+j.expires_in || 3600) * 1000, uid: p.sub, email: p.email || (sess && sess.email) || '' });
  }
  async function api(path, opt) {
    opt = opt || {}; await refresh();
    const r = await fetch(URL_ + path, { method: opt.method || 'GET', headers: Object.assign({ apikey: KEY, Authorization: 'Bearer ' + sess.access }, opt.headers || {}), body: opt.body });
    if (r.status === 401) { saveSess(null); showLogin(); throw new Error('Opnieuw inloggen'); }
    return r;
  }
  function login() { location.href = URL_ + '/auth/v1/authorize?provider=google&prompt=select_account&redirect_to=' + encodeURIComponent(location.origin + location.pathname); }
  async function logout() {
    if (!confirm('Uitloggen op dit toestel?')) return;
    // ook bij Supabase afmelden, anders blijft de sleutel van dit toestel geldig
    try { await refresh(); await fetch(URL_ + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + sess.access }, signal: AbortSignal.timeout(4000) }); } catch (e) { /* zonder verbinding alleen hier */ }
    saveSess(null); ['mijn:cache', 'mijn:ext'].forEach((k) => localStorage.removeItem(k)); location.reload();
  }

  /* ---------- data ---------- */
  let items = [];
  const byKind = (k) => items.filter((i) => i.kind === k);
  const settings = () => (byKind('instelling')[0] || { data: {} }).data;
  let gewijzigd = 0;   // telt eigen wijzigingen: een antwoord van vóór zo'n wijziging mag hem niet terugdraaien
  function uitGeheugen() { try { items = (JSON.parse(localStorage.getItem('mijn:cache') || '[]') || []).filter(Boolean); } catch (e) { items = []; } }
  async function loadAll() {
    for (let i = 0; i < 3; i++) {
      const toen = gewijzigd, r = await api('/rest/v1/mijn_items?select=id,kind,data,created_at,updated_at&order=created_at.asc');
      if (!r.ok) { const t = await r.text(); throw new Error(r.status === 404 || /relation|does not exist/.test(t) ? 'De database is nog niet ingericht.' : 'Laden mislukt (' + r.status + ')'); }
      const l = await r.json(); if (toen !== gewijzigd) continue;
      items = l; cacheSave(); render(); return;
    }
  }
  const cacheSave = () => { try { localStorage.setItem('mijn:cache', JSON.stringify(items)); } catch (e) {} };
  async function save(kind, data, id) {
    const now = new Date().toISOString();
    if (id) {
      const r = await api('/rest/v1/mijn_items?id=eq.' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: now }) });
      if (!r.ok) throw new Error('Opslaan mislukt (' + r.status + ')');
      const [row] = await r.json(); gewijzigd++;
      if (!row) { loadAll().catch(() => {}); throw new Error('Dit is op een ander toestel verwijderd'); }
      items = items.map((i) => i.id === id ? row : i);
    } else {
      const r = await api('/rest/v1/mijn_items', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ kind, data }) });
      if (!r.ok) throw new Error('Opslaan mislukt (' + r.status + ')');
      const [row] = await r.json(); gewijzigd++; items.push(row);
    }
    cacheSave(); render();
  }
  async function del(item) {
    if (item.kind === 'document' && item.data.path) { try { await api('/storage/v1/object/mijn-docs/' + item.data.path, { method: 'DELETE' }); } catch (e) {} }
    const r = await api('/rest/v1/mijn_items?id=eq.' + item.id, { method: 'DELETE' });
    if (!r.ok) throw new Error('Verwijderen mislukt');
    gewijzigd++; items = items.filter((i) => i.id !== item.id); cacheSave(); render();
  }
  async function upload(file) {
    const safe = file.name.normalize('NFKD').replace(/[^\w.\-]+/g, '_').slice(-80);
    const path = sess.uid + '/' + Date.now().toString(36) + '-' + safe;
    const r = await api('/storage/v1/object/mijn-docs/' + path, { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' }, body: file });
    if (!r.ok) throw new Error('Uploaden mislukt (' + r.status + ')');
    return { path, name: file.name, size: file.size, mime: file.type };
  }
  async function openDoc(path) {
    const w = window.open('', '_blank');
    const r = await api('/storage/v1/object/sign/mijn-docs/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 600 }) });
    const j = await r.json(); const u = URL_ + '/storage/v1' + (j.signedURL || j.signedUrl);
    if (w) w.location = u; else location.href = u;
  }

  /* ---------- externe bronnen: NickelRun + sport ---------- */
  let ext = { run: undefined, sport: undefined };
  // Laatst opgehaalde gegevens blijven op het toestel: Vandaag staat er meteen, ook zonder verbinding, en wordt daarna ververst
  function extSave() {
    try { localStorage.setItem('mijn:ext', JSON.stringify({ loop: ext.loop, cpc: ext.cpc, agenda: ext.agenda, agendaOm: ext.agendaOm, sport: (ext.sport || []).slice(0, 60), weer: ext.weer, weerOm: ext.weerOm })); } catch (e) { /* vol: dan maar zonder */ }
  }
  function extLaad() {
    let o; try { o = JSON.parse(localStorage.getItem('mijn:ext') || 'null'); } catch (e) { o = null; } if (!o) return;
    const datum = (l) => l.map((e) => Object.assign(e, { d: new Date(e.d) }, e.e ? { e: new Date(e.e) } : {}));
    if (o.loop) { ext.loop = o.loop; ext.cpc = o.cpc; }
    if (o.agenda && Date.now() - o.agendaOm < 3 * 864e5) { ext.agenda = datum(o.agenda); ext.agendaOm = o.agendaOm; }
    if (o.sport && o.sport.length) ext.sport = datum(o.sport).filter((e) => e.d >= new Date(Date.now() - 3 * 36e5));
    if (o.weer && weerVers(o.weerOm)) { ext.weer = o.weer; ext.weerOm = o.weerOm; }
  }
  const weerVers = (om) => Date.now() - (om || 0) < 3 * 36e5 && ymd(om) === today();
  // 'Vandaag' en 'volgende' hangen aan de datum: opnieuw bepalen als de app over middernacht open blijft
  function zetLoop() {
    const L = ext.loop, t = ext.loopDag = today(); if (!L) return;
    const next = L.all.filter((x) => x.date > t).sort((a, b) => a.date.localeCompare(b.date))[0];
    ext.run = { today: L.all.find((x) => x.date === t), next, doneToday: L.klaar.includes(t), race: L.all.find((x) => x.type === 'race') };
    ext.runAll = L.all.filter((x) => x.date >= t);
  }
  async function loadRun() {
    try {
      const r = await api('/rest/v1/nr_data?select=data&user_id=eq.' + sess.uid);
      if (!r.ok) throw new Error('NickelRun lezen gaf ' + r.status);
      const rows = await r.json();
      const core = rows[0] && rows[0].data && rows[0].data['loopcoach:v1'] ? JSON.parse(rows[0].data['loopcoach:v1']) : null;
      const SOORT = { fartlek: 'Fartlek', easy: 'Rustige duurloop', rustig: 'Rustige duurloop', long: 'Lange duurloop', lang: 'Lange duurloop', tempo: 'Tempoloop', threshold: 'Drempeltraining', interval: 'Intervaltraining', intervals: 'Intervaltraining', recovery: 'Herstelloop', herstel: 'Herstelloop', strides: 'Versnellingen', race: 'Wedstrijd', wedstrijd: 'Wedstrijd' };
      const naam = (x) => x.title || x.name || SOORT[String(x.type || '').toLowerCase()] || (x.type ? String(x.type).charAt(0).toUpperCase() + String(x.type).slice(1) : 'Training');
      const all = []; ((core && core.plan && core.plan.weeks) || []).forEach((w) => (w.workouts || []).forEach((x) => { if (x && x.date) all.push(Object.assign({}, x, { title: naam(x) })); }));
      const P = (core && core.plan) || {};
      if (P.raceDate && !all.some((x) => x.type === 'race')) all.push({ date: String(P.raceDate).slice(0, 10), type: 'race', title: P.goalLabel || 'Wedstrijd', km: null });
      const klaar = Array.from(new Set(((core && core.acts) || []).map((a) => { const d = a && (a.date != null ? a.date : a.start != null ? a.start : a.startTime); if (typeof d === 'number') return ymd(new Date(d < 1e12 ? d * 1000 : d)); return d ? String(d).slice(0, 10) : ''; })));
      ext.loop = core ? { all: all.map(({ date, type, title, km, desc }) => ({ date, type, title, km, desc })), klaar } : null; ext.runErr = '';
      if (core) zetLoop(); else { ext.run = null; ext.runAll = []; }
      // CPC-voorspeller: Riegel (T2 = T1 · (D2/D1)^1.06) op je snelste loop van ≥ 5 km uit de laatste 8 weken
      const grens = Date.now() - 56 * 864e5, HM = 21097.5;
      const lopen = ((core && core.acts) || []).map((a) => { const st = Number(a.start); const ms = st < 1e12 ? st * 1000 : st; return { ms, dist: Number(a.dist), dur: Number(a.dur || a.elapsed) }; }).filter((a) => a.ms >= grens && a.dist >= 5000 && a.dur > 0);
      const voorsp = lopen.map((a) => Object.assign(a, { hm: a.dur * Math.pow(HM / a.dist, 1.06) })).sort((x, y) => x.hm - y.hm)[0];
      ext.cpc = { voorsp: voorsp || null, aantal: lopen.length }; extSave();
    } catch (e) { if (!ext.run) ext.run = null; ext.runErr = nette(e.message); }   // wat er al stond blijft staan
    render();
  }
  async function loadSport() {
    try {
      let txt = null;
      for (const u of [C.sportFeed, C.sportFeedFallback]) {
        try { const r = await fetch(u, { cache: 'no-store' }); if (r.ok) { txt = await r.text(); break; } } catch (e) { /* volgende bron */ }
      }
      if (!txt) throw new Error('geen bron');
      const evs = txt.split('BEGIN:VEVENT').slice(1).map((b) => {
        const g = (k) => { const m = new RegExp('\\n' + k + '[^:\\n]*:(.*)').exec(b.replace(/\r\n /g, '')); return m ? m[1].trim() : ''; };
        const ds = g('DTSTART'), allDay = /^\d{8}$/.test(ds);
        const d = allDay ? new Date(+ds.slice(0, 4), +ds.slice(4, 6) - 1, +ds.slice(6, 8)) : new Date(Date.UTC(+ds.slice(0, 4), +ds.slice(4, 6) - 1, +ds.slice(6, 8), +ds.slice(9, 11), +ds.slice(11, 13)));
        return { t: g('SUMMARY').replace(/\\,/g, ',').replace(/\\;/g, ';'), d, allDay };
      }).filter((e) => e.d >= new Date(Date.now() - 3 * 36e5)).sort((a, b) => a.d - b.d);
      ext.sport = evs; loadSport.om = Date.now(); extSave();
    } catch (e) { if (!ext.sport) ext.sport = null; ext.sportErr = nette(e.message); }
    render();
  }

  const FN = () => URL_ + '/functions/v1/mijn';
  // Eigen functie aanroepen, altijd met een geldige sessie (na een uur stilstaan is de oude verlopen)
  async function fn(qs, opt) {
    await refresh(); opt = opt || {};
    return fetch(FN() + qs, Object.assign({ cache: 'no-store' }, opt, { headers: Object.assign({ apikey: KEY, Authorization: 'Bearer ' + sess.access }, opt.headers || {}) }));
  }
  const alsJson = (b) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  /* ---------- Team: wat wacht en hoe de zakelijke taken ervoor staan (uit het portaal, niet bewaard) ---------- */
  // Rechtstreeks naar het portaal (de hosting laat Supabase niet binnen), met een pasje van 10 minuten van de functie
  let teamPas = null;
  const teamFout = (t, status) => Object.assign(new Error(t), { status });
  async function teamFetch(b, opnieuw) {
    if (!teamPas || teamPas.tot * 1000 < Date.now() + 6e4) {
      const r = await fn('?a=teampas');
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.pas) throw teamFout((j && j.fout) || 'geen pasje gekregen', r.status);
      teamPas = j;
    }
    const r = await fetch(teamPas.url, { method: b ? 'POST' : 'GET', body: b ? new URLSearchParams(b) : undefined, headers: { Authorization: 'Pas ' + teamPas.pas }, cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(12000) });
    if (r.status === 401 && !opnieuw) { teamPas = null; return teamFetch(b, true); }
    const j = await r.json().catch(() => null);
    if (!r.ok || !j) throw teamFout(r.status === 401 || r.status === 404 ? 'de sleutel van het portaal werkt niet meer' : (j && j.fout) || 'het portaal gaf ' + r.status, 502);
    return j;
  }
  async function loadTeam() {
    if (!sess || loadTeam.bezig) return;
    loadTeam.bezig = true;
    try {
      const j = await teamFetch();
      ext.team = Object.assign({ leider: null }, j, { wacht: j.wacht || [], team: j.team || [], fouten: j.fouten || [] }); ext.teamErr = '';
    } catch (e) {
      if (e.status === 403 || e.status === 503) { ext.team = null; ext.teamErr = ''; }   // nog niet gekoppeld of geen toegang: geen blok
      else ext.teamErr = e.status ? e.message : 'geen verbinding';   // oude cijfers blijven staan, met de fout erbij
    }
    loadTeam.om = Date.now(); loadTeam.bezig = false; render();
  }
  function teamBlok() {
    const T = ext.team; if (!T && !ext.teamErr) return '';
    const link = (u) => /^https:\/\//.test(u || '') ? u : '';
    const n = (x, een, meer) => x + ' ' + (x === 1 ? een : meer);
    const WAT = {
      social: (w) => ['📣', n(w.aantal, 'post nakijken', 'posts nakijken'), (w.eerste ? 'eerste ' + rel(w.eerste) + ': ' : '') + w.voorbeelden[0]],
      aanvraag: (w) => ['📝', n(w.aantal, 'offerteaanvraag wacht', 'offerteaanvragen wachten'), 'al langer dan 2 dagen: ' + w.voorbeelden.join(', ')],
      melding: (w) => ['💬', n(w.aantal, 'nieuwe melding', 'nieuwe meldingen'), 'van een collega, sinds ' + rel(w.eerste)]
    };
    const wanneer = (l) => !l ? '' : l.length > 10 ? rel(l.slice(0, 10)) + ' ' + l.slice(11, 16) : fmt(l);
    let html = sec('Team', T ? `<span class="muted small">bijgewerkt ${new Date(T.opgehaald).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}</span>` : '');
    let r = ext.teamErr ? row({ ic: '⚠️', t: 'Portaal niet bijgewerkt', s: esc(ext.teamErr) }) : '';
    if (T) {
      const w = T.wacht.filter((x) => WAT[x.soort]).map((x) => { const [ic, t, s] = WAT[x.soort](x); return row({ ic, t, s: esc(s), href: link(x.link) }); });
      const L = T.leider;
      if (L && L.kansen.length) w.unshift(row({ ic: '💡', t: n(L.kansen.length, 'kans', 'kansen') + ' voor jou', s: esc(L.kansen[0].titel), href: '#leider' }));
      r += w.join('') || (T.fouten.length ? '' : row({ ic: '✅', t: 'Niets wacht op jou', s: 'Alles is bij' }));
      if (T.fouten.length) r += row({ ic: '⚠️', t: 'Niet alles kon gelezen worden', s: esc(T.fouten.join(', ')) });
      if (L) {
        const stand = [L.loopt.length ? L.loopt.length + ' in de maak' : '', L.resultaat.length ? n(L.resultaat.length, 'resultaat', 'resultaten') : ''].filter(Boolean).join(' · ');
        r += row({ ic: '🎯', t: L.doelen.length ? n(L.doelen.length, 'doel', 'doelen') + ' voor je team' : 'Zet een doel voor je team', s: stand || (L.doelen.length ? esc(L.doelen[0].tekst) : 'Dan weten ze wat nu het belangrijkst is'), href: '#leider' });
      }
      r += T.team.map((x) => `<div class="trow"><span class="tst ${x.stand === 'ok' ? 'ok' : x.stand === 'uit' ? '' : 'let'}"></span><span class="tnm">${esc(x.naam)}</span><span class="ttx">${esc(x.tekst)}${x.laatst && x.stand !== 'uit' ? ' ' + esc(wanneer(x.laatst)) : ''}</span></div>`).join('');
    }
    return html + `<div class="card team">${r}</div>`;
  }
  /* ---------- Leider: doelen zetten, kansen goedkeuren en resultaat zien (blad vanuit Team) ---------- */
  const GEBIED = { alles: 'Alles', portaal: 'Portaal', website: 'Website' };
  const OORDEEL = { beter: '📈 Beter', gelijk: '➖ Gelijk', slechter: '📉 Slechter', onduidelijk: '❔ Niet duidelijk' };
  async function leiderPost(b) {
    let j;
    try { j = await teamFetch(b); } catch (e) { throw new Error('Lukte niet: ' + (e.status ? e.message : 'geen verbinding')); }
    if (!j.leider) throw new Error('Lukte niet: probeer het zo nog eens');
    if (ext.team) ext.team.leider = j.leider;
    render();
  }
  function leiderSheet() {
    const L = ext.team && ext.team.leider; if (!L) return;
    const g = (x) => `<span class="pill">${esc(GEBIED[x.gebied] || x.gebied)}</span>`, dag = (d) => fmt(String(d).slice(0, 10));
    const lnk = (x) => /^https:\/\//.test(x.link || '') ? ` <a class="lnk" href="${esc(x.link)}" target="_blank" rel="noopener">Bekijken</a>` : '';
    const vak = (t, inh, rechts) => sec(t, rechts) + `<div class="card">${inh}</div>`;
    const blok = (k, inh) => `<div class="ld"><div class="ldt">${esc(k.titel)} ${g(k)}</div>${inh}</div>`;
    let h = '<h3>Je team aansturen</h3>';
    if (L.kansen.length) h += vak('Kansen', L.kansen.map((k) => blok(k, `<p>${esc(k.uitleg)}${lnk(k)}</p><p><b>Verwacht:</b> ${esc(k.winst)}</p><div class="acts"><button class="btn" data-besluit="nee" data-id="${+k.id}">Nee</button><button class="btn primary" data-besluit="ja" data-id="${+k.id}">Ja, doen</button></div>`)).join(''));
    h += vak('Doelen', L.doelen.map((d) => `<div class="ld tik" data-doel="${+d.id}"><div class="ldt">${esc(d.tekst)} ${g(d)}</div></div>`).join('') || '<div class="empty">Nog geen doel. Bijvoorbeeld: meer offerteaanvragen via de website.</div>', L.doelen.length < L.max_doelen ? '<button class="btn" data-doel="0">+ Doel</button>' : '');
    if (L.loopt.length) h += vak('In de maak', L.loopt.map((k) => blok(k, k.status === 'bezig' ? '<p>Hier wordt aan gewerkt</p>' : `<p>Goedgekeurd, begint bij de volgende ronde</p><div class="acts"><button class="btn" data-besluit="nee" data-id="${+k.id}">Toch niet</button></div>`)).join(''));
    if (L.resultaat.length) h += vak('Resultaat', L.resultaat.map((k) => blok(k, k.status === 'gemeten'
      ? `<p><b>${OORDEEL[k.oordeel] || esc(k.oordeel)}</b></p>${k.nulmeting ? `<p>Eerst: ${esc(k.nulmeting)}</p>` : ''}<p>Nu: ${esc(k.meting)}${lnk(k)}</p>`
      : `<p>Live sinds ${dag(k.live)}${k.meten_op ? ', effect meten op ' + dag(k.meten_op) : ''}${lnk(k)}</p>`)).join(''));
    if (L.klein.length) h += `<details class="card ldk"><summary>${L.klein.length} ${L.klein.length === 1 ? 'kleine fout' : 'kleine fouten'} zelf opgelost deze week</summary>${L.klein.map((k) => `<p>${esc(k.titel)}${lnk(k)}</p>`).join('')}</details>`;
    openSheet(h);
    const S = $('#sheet');
    $$('[data-besluit]', S).forEach((b) => b.onclick = async () => {
      if (leiderSheet.bezig) return;
      leiderSheet.bezig = true; b.disabled = true;
      try {
        await leiderPost({ actie: 'besluit', id: +b.dataset.id, besluit: b.dataset.besluit });
        toast(b.dataset.besluit === 'ja' ? 'Opgeslagen: dit wordt opgepakt' : 'Opgeslagen: dit gaat niet door');
        if (!S.hidden) leiderSheet();
      } catch (e) { toast(e.message); b.disabled = false; }
      leiderSheet.bezig = false;
    });
    $$('[data-doel]', S).forEach((b) => b.onclick = () => doelSheet(L.doelen.find((d) => +d.id === +b.dataset.doel)));
  }
  function doelSheet(d) {
    const opties = [['alles', 'Allebei'], ['portaal', 'Portaal'], ['website', 'Website']].map(([k, v]) => `<option value="${k}"${d && d.gebied === k ? ' selected' : ''}>${v}</option>`).join('');
    openSheet(`<h3>${d ? 'Doel wijzigen' : 'Nieuw doel'}</h3><form id="frm"><label class="f"><span>Wat is nu het belangrijkst?</span><textarea name="tekst" maxlength="200" required placeholder="Bijvoorbeeld: meer offerteaanvragen via de website">${esc(d ? d.tekst : '')}</textarea></label><label class="f"><span>Voor wie</span><select name="gebied">${opties}</select></label><div class="acts">${d ? '<button type="button" class="btn danger" id="btnDel">Weghalen</button>' : ''}<button class="btn primary">Opslaan</button></div></form>`);
    const doe = async (b, btn) => { btn.disabled = true; try { await leiderPost(b); toast('Opgeslagen'); leiderSheet(); } catch (e) { toast(e.message); btn.disabled = false; } };
    $('#frm').onsubmit = (e) => { e.preventDefault(); const f = new FormData(e.target); doe({ actie: 'doel', id: d ? +d.id : 0, gebied: f.get('gebied'), tekst: String(f.get('tekst')).trim() }, $('.btn.primary', e.target)); };
    if (d) $('#btnDel').onclick = (e) => doe({ actie: 'doel_weg', id: +d.id }, e.target);
  }
  async function loadAgenda() {
    const ags = settings().agendas || [];
    if (!ags.length) { ext.agenda = []; ext.agendaErr = ''; render(); return; }
    const from = new Date(); from.setHours(0, 0, 0, 0); const to = new Date(from.getTime() + 21 * 864e5);
    const all = [], errs = [];
    await Promise.all(ags.map(async (a) => {
      try {
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Amsterdam';
        const r = await fn('?a=ics&url=' + encodeURIComponent(a.url) + '&van=' + from.toISOString() + '&tot=' + to.toISOString() + '&zone=' + encodeURIComponent(zone));
        if (!r.ok) throw new Error((await r.text()).slice(0, 80) || r.status);
        // de functie geeft alleen deze weken; een oudere versie van de functie geeft nog de hele agenda
        const l = /json/.test(r.headers.get('content-type') || '') ? (await r.json()).map((e) => Object.assign(e, { d: new Date(e.d), e: new Date(e.e) })) : window.StipIcs.lees(await r.text(), from, to, zone);
        l.forEach((e) => all.push(Object.assign(e, { cal: a.naam || 'Agenda' })));
      } catch (e) { errs.push((a.naam || 'agenda') + ': ' + e.message); }
    }));
    // niets binnen en wel fouten (geen verbinding): dan blijft staan wat er stond
    if (!(errs.length === ags.length && ext.agenda)) { ext.agenda = all.sort((a, b) => a.d - b.d); ext.agendaOm = Date.now(); if (!errs.length) extSave(); }
    ext.agendaErr = errs.map(nette).join(' · '); render();
  }
  const WMO = (c) => c === 0 ? ['☀️', 'zonnig'] : c <= 2 ? ['🌤️', 'half bewolkt'] : c === 3 ? ['☁️', 'bewolkt'] : c <= 48 ? ['🌫️', 'mist'] : c <= 57 ? ['🌦️', 'motregen'] : c <= 67 ? ['🌧️', 'regen'] : c <= 77 ? ['🌨️', 'sneeuw'] : c <= 82 ? ['🌧️', 'buien'] : ['⛈️', 'onweer'];
  /* ---------- Thuis (Home Assistant via functie mijn?a=thuis) ---------- */
  const thuisFetch = (qs, body) => fn('?a=thuis' + (qs || ''), body && alsJson(body));
  function thuisMerge(n) {
    const o = ext.thuis || {};
    ext.thuis = Object.assign({}, o, n); if (!n.uren && o.uren) { ext.thuis.uren = o.uren; ext.thuis.week = o.week; ext.thuis.apparaten = o.apparaten; ext.thuis.vandaag = o.vandaag; }
    if (n.rol) ext.rol = n.rol;
  }
  async function loadThuis(kort) {
    if (!sess || !THUIS) return;
    try {
      const r = await thuisFetch(kort ? '&kort=1' : '');
      if (r.status === 503 || r.status === 403) { ext.thuis = null; ext.thuisErr = r.status === 503 ? 'nog niet gekoppeld' : 'geen toegang'; if (r.status === 403) ext.rol = ''; render(); return; }
      if (!r.ok) throw new Error((await r.text()) || r.status);
      thuisMerge(await r.json()); ext.thuisErr = '';
    } catch (e) { if (!ext.thuis) ext.thuis = null; ext.thuisErr = e.message; }
    applyRol(); render();
  }
  async function thuisDoe(body, okMsg) {
    try {
      const r = await thuisFetch('', body);
      if (!r.ok) throw new Error(await r.text());
      thuisMerge(await r.json()); render(); if (okMsg) toast(okMsg);
    } catch (e) { toast('Lukte niet: ' + e.message); loadThuis(true); }
  }
  const alleItems = () => (ext.thuis && ext.thuis.ruimtes ? ext.thuis.ruimtes.flatMap((r) => r.items) : []);
  function toggleLamp(id) {
    const L = alleItems().find((x) => x.id === id) || (ext.thuis && (ext.thuis.lampen || []).find((x) => x.id === id));
    if (L) { L.aan = !L.aan; render(); }
    thuisDoe({ entity: id });
  }
  function allesUit() {
    const aan = alleItems().filter((l) => l.aan && l.lamp);
    if (!aan.length) { toast('Er staan geen lampen aan'); return; }
    if (!confirm(aan.length + ' lamp' + (aan.length > 1 ? 'en' : '') + ' uitzetten? Dit geldt voor het hele huis.')) return;
    thuisDoe({ alles: 'uit' }, 'Lampen uit');
  }
  function lampSheet(id) {
    const L = alleItems().find((x) => x.id === id); if (!L) return;
    const sw = (k, bg, label) => `<button class="sw" data-kleur='${JSON.stringify(k)}' style="background:${bg}" aria-label="${label}"></button>`;
    let h = `<h3>${esc(L.naam)}</h3><div class="muted small" style="margin:-6px 0 12px">${esc(L.ruimte)} · ${L.aan ? 'aan' + (L.helderheid != null ? ', ' + L.helderheid + '%' : '') : 'uit'}</div>`;
    h += `<div class="acts" style="margin:0 0 14px"><button class="btn" data-zet="uit">Uit</button><button class="btn primary" data-zet="aan">Aan</button></div>`;
    if (L.dimbaar) h += `<label class="f"><span>Helderheid <b id="hv">${L.helderheid != null ? L.helderheid : 100}%</b></span><input type="range" id="hb" min="1" max="100" value="${L.helderheid != null ? L.helderheid : 100}"></label>`;
    if (L.kelvin) h += `<div class="f"><span>Wit</span><div class="sws">${sw('warm', '#ffc98a', 'Warm wit')}${sw('neutraal', '#fff1dc', 'Neutraal wit')}${sw('koel', '#e6f0ff', 'Koel wit')}</div></div>`;
    if (L.kleur) h += `<div class="f"><span>Kleur</span><div class="sws">${sw([255, 60, 40], '#ff3c28', 'Rood')}${sw([255, 140, 0], '#ff8c00', 'Oranje')}${sw([255, 80, 160], '#ff50a0', 'Roze')}${sw([150, 70, 255], '#9646ff', 'Paars')}${sw([40, 110, 255], '#286eff', 'Blauw')}${sw([30, 200, 90], '#1ec85a', 'Groen')}</div></div>`;
    openSheet(h);
    const S = $('#sheet');
    $$('[data-zet]', S).forEach((b) => b.onclick = () => { closeSheet(); L.aan = b.dataset.zet === 'aan'; render(); thuisDoe({ entity: id, actie: b.dataset.zet }); });
    const hb = $('#hb', S); if (hb) { hb.oninput = () => { $('#hv', S).textContent = hb.value + '%'; }; hb.onchange = () => { L.aan = true; L.helderheid = +hb.value; thuisDoe({ entity: id, helderheid: +hb.value }); }; }
    $$('[data-kleur]', S).forEach((b) => b.onclick = () => { L.aan = true; thuisDoe({ entity: id, kleur: JSON.parse(b.dataset.kleur) }, 'Kleur aangepast'); });
  }
  const kwh = (v, n = 1) => v == null ? '–' : (+v).toLocaleString('nl-NL', { maximumFractionDigits: n }) + ' kWh';
  const vermogenTxt = (w) => w == null ? '–' : (w < 0 ? '☀️ ' + Math.round(-w) + ' W terug' : '⚡ ' + Math.round(w) + ' W');
  // Compacte kaart op Vandaag
  function thuisCard() {
    const T = ext.thuis;
    let html = sec('Thuis', `<a data-go="huis" href="#">Bedienen</a>`);
    if (T === undefined) return html + `<div class="card"><div class="empty">Laden…</div></div>`;
    if (!T) return html + `<div class="card"><div class="empty">Thuis ${ext.thuisErr === 'nog niet gekoppeld' ? 'is nog niet gekoppeld.' : 'niet bereikbaar' + (ext.thuisErr ? ' (' + esc(ext.thuisErr) + ')' : '') + '.'}</div></div>`;
    const lampen = alleItems().filter((l) => l.lamp), aan = lampen.filter((l) => l.aan);
    let c = `<div class="card pad" data-go="huis"><div class="thuisnu"><b>${vermogenTxt(T.vermogen)}</b><span class="muted small">nu${T.vandaag ? ' · vandaag ' + kwh(T.vandaag.afname) + ' afgenomen · ' + kwh(T.vandaag.teruglevering) + ' terug' : ''}</span></div>`;
    c += `<div class="muted small" style="margin:8px 0 4px">${aan.length ? aan.length + ' lamp' + (aan.length > 1 ? 'en' : '') + ' aan' : 'Alle lampen uit'}</div>`;
    const buitenAan = lampen.some((l) => l.aan && /buiten|oprit/i.test(l.naam));
    const wk = (T.ruimtes || []).find((r) => r.naam === 'Woonkamer'), wkAan = !!(wk && wk.items.some((l) => l.lamp && l.aan));
    c += `<div class="quick snel" style="margin:6px 0 10px"><button data-buiten="${buitenAan ? 0 : 1}" class="${buitenAan ? 'on' : ''}">🌙 Buiten ${buitenAan ? 'uit' : 'aan'}</button>${wk ? `<button data-ruimte="Woonkamer" data-aan="${wkAan ? 0 : 1}" class="${wkAan ? 'on' : ''}">💡 Woonkamer ${wkAan ? 'uit' : 'aan'}</button>` : ''}</div>`;
    if (aan.length) c += `<div class="lampen">${aan.map((l) => `<button class="lamp on" data-lamp="${esc(l.id)}">💡 ${esc(l.naam)}</button>`).join('')}<button class="lamp" data-allesuit>Alles uit</button></div>`;
    return html + c + '</div>';
  }
  // Staafgrafiek: afname omhoog, teruglevering omlaag
  function staaf(rows, labelFn, titel) {
    if (!rows || !rows.length) return `<div class="card pad"><div class="muted small">${titel}: nog geen gegevens. Home Assistant verzamelt die vanaf vandaag.</div></div>`;
    const W = 340, H = 150, mid = 96, top = 12, bot = 40, n = rows.length, bw = Math.max(4, Math.min(28, (W - 24) / n - 3));
    const maxA = Math.max(0.1, ...rows.map((r) => r.af || 0)), maxT = Math.max(0.1, ...rows.map((r) => r.terug || 0));
    const sA = (mid - top) / maxA, sT = Math.min(sA, (H - mid - 4) / maxT);
    const step = (W - 24) / n;
    let g = `<line x1="12" x2="${W - 12}" y1="${mid}" y2="${mid}" stroke="var(--line)"/>`;
    rows.forEach((r, i) => {
      const x = 12 + i * step + (step - bw) / 2, ha = (r.af || 0) * sA, ht = (r.terug || 0) * sT;
      const tip = `${labelFn(r, true)}: ${kwh(r.af, 2)} afgenomen, ${kwh(r.terug, 2)} terug`;
      g += `<g class="bar" data-tip="${esc(tip)}"><rect x="${x - 2}" y="${top}" width="${bw + 4}" height="${H - top}" fill="transparent"/>`;
      if (ha > 0) g += `<rect x="${x}" y="${mid - ha}" width="${bw}" height="${Math.max(1, ha)}" rx="${Math.min(4, bw / 2)}" fill="var(--af)"/>`;
      if (ht > 0) g += `<rect x="${x}" y="${mid + 2}" width="${bw}" height="${Math.max(1, ht)}" rx="${Math.min(4, bw / 2)}" fill="var(--terug)"/>`;
      const lb = labelFn(r, false); if (lb) g += `<text x="${x + bw / 2}" y="${H - 2}" text-anchor="middle" class="ax">${lb}</text>`;
      g += '</g>';
    });
    return `<div class="card pad chart"><svg viewBox="0 0 ${W} ${H + 6}" role="img" aria-label="${titel}">${g}</svg><div class="leg"><span><i style="background:var(--af)"></i>Afgenomen</span><span><i style="background:var(--terug)"></i>Teruggeleverd</span><span class="tip muted small">Tik op een staaf</span></div></div>`;
  }
  function vThuisNu() {
    const T = ext.thuis;
    if (T === undefined) return `<div class="card" style="margin-top:8px"><div class="empty">Laden…</div></div>`;
    if (!T) return `<div class="card" style="margin-top:8px"><div class="empty">Thuis ${ext.thuisErr === 'geen toegang' ? 'is niet voor dit account.' : 'is niet bereikbaar' + (ext.thuisErr ? ' (' + esc(ext.thuisErr) + ')' : '') + '. Probeer het zo opnieuw.'}</div></div>`;
    const V = T.vandaag || {};
    let html = `<div class="card pad hero2"><div class="thuisnu"><b>${vermogenTxt(T.vermogen)}</b><span class="muted small">nu</span></div><div class="stats3"><div><b>${kwh(V.afname)}</b><span>afgenomen</span></div><div><b>${kwh(V.teruglevering)}</b><span>teruggeleverd</span></div><div><b>${V.gas == null ? '–' : (+V.gas).toLocaleString('nl-NL', { maximumFractionDigits: 2 }) + ' m³'}</b><span>gas</span></div></div>`;
    const P = prijzen(), kv = kosten(V);
    if (kv != null && T.uren) html += `<div class="muted small" style="margin:-4px 0 10px">Kosten vandaag tot nu: <b style="color:var(--ink)">${euro(kv)}</b>${P.schatting ? ' · <a class="lnk" data-sheet="settings">schatting, vul je prijzen in</a>' : ''}</div>`;
    html += `<div class="quick"><button data-allesuit>💡 Alles uit</button><button data-buiten="1">🌙 Buiten aan</button><button data-buiten="0">Buiten uit</button></div></div>`;
    html += sec('Vandaag per uur');
    const uren = (T.uren || []).map((r) => Object.assign({}, r, { h: new Date(r.t).getHours() }));
    html += staaf(uren, (r, lang) => lang ? String(r.h).padStart(2, '0') + ':00–' + String((r.h + 1) % 24).padStart(2, '0') + ':00' : (r.h % 6 === 0 ? String(r.h) : ''), 'Vandaag per uur');
    html += sec('Afgelopen 7 dagen');
    html += staaf(T.week || [], (r, lang) => new Date(r.t).toLocaleDateString('nl-NL', lang ? { weekday: 'long', day: 'numeric', month: 'short' } : { weekday: 'short' }), 'Afgelopen 7 dagen');
    const M = T.maanden || [];
    if (M.length) {
      const deze = M[M.length - 1], km = kosten(deze) + (P.vast || 0);
      html += sec('Deze maand') + `<div class="card pad"><div class="stats3"><div><b>${kwh(deze.af, 0)}</b><span>afgenomen</span></div><div><b>${kwh(deze.terug, 0)}</b><span>terug</span></div><div><b>${(+deze.gas || 0).toLocaleString('nl-NL', { maximumFractionDigits: 0 })} m³</b><span>gas</span></div></div><div class="muted small">Kosten deze maand tot nu: <b style="color:var(--ink)">${euro(km)}</b>${P.vast ? ' (incl. ' + euro(P.vast) + ' vast)' : ''}${P.schatting ? ' · schatting' : ''}</div></div>`;
      if (M.length > 1) html += staaf(M, (r, lang) => new Date(r.t).toLocaleDateString('nl-NL', lang ? { month: 'long', year: 'numeric' } : { month: 'short' }), 'Per maand');
      const am = T.apparatenMaand || [];
      if (am.length) { const mx = Math.max(...am.map((a) => a.kwh)); html += `<div class="card pad" style="margin-top:10px"><div class="muted small" style="margin-bottom:6px">Grootste verbruikers deze maand</div>${am.slice(0, 8).map((a) => `<div class="apr"><div class="apn">${esc(a.naam)}</div><div class="apb"><i style="width:${Math.max(2, a.kwh / mx * 100)}%"></i></div><div class="apv">${kwh(a.kwh, 1)} · ${euro(a.kwh * P.stroom)}</div></div>`).join('')}</div>`; }
    }
    const scenes = T.scenes || [];
    (T.ruimtes || []).forEach((R) => {
      const lampen = R.items.filter((i) => i.lamp), overig = R.items.filter((i) => !i.lamp), aan = lampen.filter((i) => i.aan).length;
      html += sec(esc(R.naam), lampen.length ? `<span class="muted small">${aan ? aan + ' aan' : 'alles uit'}</span>` : '');
      html += `<div class="card pad"><div class="tiles">${R.items.map((i) => `<div class="tile${i.aan ? ' on' : ''}${i.lamp ? '' : ' dev'}" data-lamp="${esc(i.id)}"><div class="ti">${i.lamp ? (i.aan ? '💡' : '○') : (i.aan ? '🟢' : '⚪️')}</div><div class="tn">${esc(i.naam)}</div><div class="ts">${i.aan ? (i.helderheid != null ? i.helderheid + '%' : 'aan') : 'uit'}</div>${i.dimbaar || i.kleur ? `<button class="tm" data-lampsheet="${esc(i.id)}" aria-label="Meer">⋯</button>` : ''}</div>`).join('')}</div>`;
      const sc = scenes.filter((s) => s.ruimte === R.naam);
      if (sc.length) { const open = sub.sferen === R.naam, toon = open ? sc : sc.slice(0, 6); html += `<div class="chips" style="margin-top:10px">${toon.map((s) => `<button data-scene="${esc(s.id)}">${esc(s.naam)}</button>`).join('')}${sc.length > 6 ? `<button class="meer" data-sferen="${esc(R.naam)}">${open ? 'minder' : '+ ' + (sc.length - 6) + ' sferen'}</button>` : ''}</div>`; }
      html += '</div>';
      void overig;
    });
    const losse = scenes.filter((s) => !(T.ruimtes || []).some((R) => R.naam === s.ruimte));
    if (losse.length) html += sec('Sferen') + `<div class="card pad"><div class="chips">${losse.map((s) => `<button data-scene="${esc(s.id)}">${esc(s.ruimte && s.ruimte !== 'Overig' ? s.ruimte + ': ' : '')}${esc(s.naam)}</button>`).join('')}</div></div>`;
    const ap = T.apparaten || [];
    if (ap.length) {
      const mx = Math.max(...ap.map((a) => a.kwh));
      html += sec('Verbruik per apparaat vandaag') + `<div class="card pad">${ap.map((a) => `<div class="apr"><div class="apn">${esc(a.naam)}</div><div class="apb"><i style="width:${Math.max(2, a.kwh / mx * 100)}%"></i></div><div class="apv">${kwh(a.kwh, 2)}</div></div>`).join('')}</div>`;
    }
    html += `<p class="note">Bijgewerkt ${new Date(T.tijd).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}${ext.rol === 'eigenaar' ? ` · <a class="lnk" href="${esc(C.thuisUrl)}">Home Assistant</a>` : ''}</p>`;
    return html;
  }
  function applyRol() {
    const alleenThuis = ext.rol === 'thuis';
    $$('#tabbar button').forEach((b) => { b.hidden = alleenThuis && b.dataset.v !== 'huis'; });
    $('#tabbar').hidden = alleenThuis;
    if (alleenThuis && view !== 'huis') { view = 'huis'; sub.huis = 'nu'; }
  }
  async function loadWeather() {
    const s = settings(), lat = s.lat || 52.48, lon = s.lon || 6.06; loadWeather.om = Date.now();
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&hourly=precipitation_probability,precipitation,temperature_2m,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=Europe%2FAmsterdam&forecast_days=3`);
      if (!r.ok) throw new Error('weer ' + r.status);
      ext.weer = await r.json(); ext.weerOm = Date.now(); extSave();
    } catch (e) { if (!weerVers(ext.weerOm)) ext.weer = null; loadWeather.om = 0; }
    stip('weer', ext.weer);
    render();
  }

  /* ---------- weergave ---------- */
  let view = localStorage.getItem('mijn:view') || 'vandaag'; if (!['vandaag', 'agenda', 'huis', 'lijsten', 'meer'].includes(view)) view = 'vandaag';
  const sub = { huis: THUIS ? 'nu' : 'wezep', wezep: 'keuze', lijsten: 'herinnering', room: '' };
  const TITLES = { vandaag: 'Vandaag', agenda: 'Agenda', huis: 'Thuis', lijsten: 'Lijsten', meer: 'Meer' };

  let getekend = '', getekendView = '', wacht = false;
  // vol = altijd opnieuw tekenen. Anders alleen als er iets veranderd is: een scherm dat onder je vinger vernieuwt, mist je tik.
  function render(vol) {
    if (!sess) return;
    if (ext.loop && ext.loopDag !== today()) zetLoop();
    $('#title').textContent = TITLES[view];
    $$('#tabbar button').forEach((b) => { b.classList.toggle('on', b.dataset.v === view); if (b.dataset.v === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    $('#btnAdd').hidden = view === 'meer' || ext.rol === 'thuis' || (view === 'huis' && sub.huis !== 'wezep');
    const v = $('#view'), html = (({ vandaag: vVandaag, agenda: vAgenda, huis: vHuis, lijsten: vLijsten, meer: vMeer })[view] || vVandaag)();
    const zelfde = getekendView === view && !!v.firstChild, vraag = zelfde ? $('#askQ', v) : null;
    wacht = false;
    if (zelfde && vol !== true) {
      if (html === getekend) return;
      if (vraag && document.activeElement === vraag) { wacht = true; return; }   // je typt een vraag: pas daarna bijwerken
    }
    const tekst = vraag ? vraag.value : '';
    v.innerHTML = html; getekend = html; getekendView = view;
    if (tekst) $('#askQ', v).value = tekst;
    bindView(v);
  }
  /* ---------- iconen: emoji → strakke lijn-iconen (stijl Stip) ---------- */
  const P = {
    bulb: '<path d="M9 18h6M10 21.5h4M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.5.4.8 1 .8 1.7v.5h6v-.5c0-.7.3-1.3.8-1.7A6.5 6.5 0 0 0 12 2.5z"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/>',
    rain: '<path d="M7 16.5a4 4 0 0 1-.3-8A6 6 0 0 1 18 9a4 4 0 0 1 .5 7.5"/><path d="M8 19v2M12 17v4M16 19v2"/>',
    home: '<path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z"/>',
    run: '<circle cx="14.5" cy="4.5" r="1.8"/><path d="M6 21l3.6-5.2 3 2.4 1.6-5.4 2.8 3h3M8 11.5l2.2-2.4L13.5 8l1.2 4.8"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    cloudsun: '<path d="M12 3.5v1.2M6 6l.8.8M18 6l-.8.8M3.5 12h1.2"/><path d="M8.6 11.2a3.5 3.5 0 0 1 6.5-1.8"/><path d="M17 20.5H8.5a3.8 3.8 0 1 1 .8-7.5A5 5 0 0 1 18.6 14 3.3 3.3 0 0 1 17 20.5z"/>',
    cloud: '<path d="M17.5 19H8a5 5 0 1 1 1.1-9.9A6 6 0 0 1 20.4 11 4 4 0 0 1 17.5 19z"/>',
    snow: '<path d="M12 2.5v19M3.8 7.3l16.4 9.4M3.8 16.7l16.4-9.4"/>',
    storm: '<path d="M18 16.5a4.5 4.5 0 0 0-1-8.9A6 6 0 0 0 5.5 9.5 4 4 0 0 0 6.5 17.5"/><path d="m13 11-3 5h4l-3 5"/>',
    bolt: '<path d="M13 2.5 4.5 14H11l-1 7.5L18.5 10H12z"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
    trophy: '<path d="M8 21h8M12 16.5V21M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15 12 21 12 21z"/><circle cx="12" cy="10" r="2.3"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    clip: '<path d="m20 11-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 16.7a1.7 1.7 0 0 1-2.4-2.4L15 6.5"/>',
    key: '<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.8-8.8M16 7l3 3M18 5l2 2"/>',
    shield: '<path d="M12 3 4.5 6v6c0 4.5 3.2 8 7.5 9 4.3-1 7.5-4.5 7.5-9V6z"/>',
    chart: '<path d="M4 4v16h16M8 15l4-4 3 3 5-6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/><circle cx="12" cy="12" r="6.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5H5l2.6 11.9a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 1.9-1.5L21 7.5H6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    on: '<circle cx="12" cy="12" r="5" fill="currentColor" stroke="none"/>',
    off: '<circle cx="12" cy="12" r="5"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>',
    more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
  };
  const EMO = { '💡': 'bulb', '✅': 'check', '✓': 'check', '👌': 'check', '👍': 'check', '😌': 'check', '🌧': 'rain', '☔': 'rain', '🌦': 'rain', '🏠': 'home', '🏃': 'run', '📅': 'cal', '🔔': 'bell', '⏰': 'bell', '☀': 'sun', '🌤': 'cloudsun', '☁': 'cloud', '🌫': 'cloud', '🌨': 'snow', '❄': 'snow', '⛈': 'storm', '⚡': 'bolt', '🌙': 'moon', '⏳': 'timer', '🏆': 'trophy', '🏁': 'flag', '📁': 'folder', '📦': 'box', '📝': 'pen', '📌': 'pin', '📄': 'doc', '📎': 'clip', '🔑': 'key', '🛡': 'shield', '📈': 'chart', '🖼': 'image', '🔗': 'link', '⚙': 'gear', '👤': 'user', '🛒': 'cart', '✖': 'x', '🟢': 'on', '⚪': 'off' };
  const svgI = (n, cls) => `<svg class="${cls || 'i'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
  const EMO_RE = new RegExp('(' + Object.keys(EMO).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\uFE0F?', 'gu');
  function iconify(root) {
    if (!root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const todo = [];
    while (w.nextNode()) { const n = w.currentNode; if (n.parentNode && !/^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(n.parentNode.nodeName) && !n.parentNode.closest('input,textarea,select') && (EMO_RE.lastIndex = 0, EMO_RE.test(n.nodeValue))) todo.push(n); }
    todo.forEach((n) => {
      const span = document.createElement('span');
      const html = esc(n.nodeValue).replace(EMO_RE, (m, e) => svgI(EMO[e])).replace(/\s*›\s*$/, '');
      span.innerHTML = html; n.replaceWith(...span.childNodes);
    });
  }
  ['view', 'sheet'].forEach((id) => { const el = document.getElementById(id); if (el) new MutationObserver(() => iconify(el)).observe(el, { childList: true, subtree: true, characterData: true }); });
  document.querySelectorAll('.tabbar button span').forEach((s) => { const k = { vandaag: 'sun', agenda: 'cal', huis: 'home', lijsten: 'list', meer: 'more' }[s.parentNode.dataset.v]; if (k) s.innerHTML = svgI(k, 'ti'); });
  const sec = (title, right) => `<div class="sec"><h2>${title}</h2>${right || ''}</div>`;
  const row = (o) => `<div class="row${o.done ? ' done' : ''}" ${o.id ? `data-open="${o.id}"` : ''} ${o.href ? `data-href="${esc(o.href)}"` : ''}>${o.check !== undefined ? `<button class="check${o.check ? ' on' : ''}" data-toggle="${o.id}" aria-label="Afvinken">${o.check ? '✓' : ''}</button>` : `<div class="ic">${o.ic || '•'}</div>`}<div class="main"><div class="t">${esc(o.t)}</div>${o.s ? `<div class="s">${o.s}</div>` : ''}</div>${o.r ? `<div class="r">${o.r}</div>` : ''}</div>`;

  function vVandaag() {
    const s = settings(), t = today(), h = new Date().getHours();
    let html = `<div class="stiprij" id="stipRij"><div><div class="stipzegt"></div><p class="muted">${h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond'}, ${esc((C.name || 'Célestin'))} · ${new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}</p><button type="button" class="spelknop" data-spel="plein">Naar het speelplein</button></div></div>`;
    html += briefing();
    html += `<form class="ask" id="askForm"><input id="askQ" placeholder="Vraag het Stip… (bv. 'plan mijn week')" autocomplete="off"><button class="btn primary">Vraag</button></form>`;
    html += teamBlok();
    // huis-countdown
    if (s.oplevering) {
      const d = days(t, s.oplevering);
      const ond = s.opleveringOnzeker && d > 0, od = new Date(s.oplevering + 'T12:00'), kw = 'Q' + (Math.floor(od.getMonth() / 3) + 1) + ' ' + od.getFullYear();
      const mnd = Math.max(1, Math.round(d / 30.4));
      html += `<div class="card pad hero" data-go="huis"><div class="big">${d <= 0 ? '🔑' : ond ? '<span class="pm">±</span>' + mnd : d}</div><div><b>${d <= 0 ? 'Je huis is opgeleverd' : ond ? (mnd === 1 ? 'maand' : 'maanden') + ' tot de sleutel' : 'dagen tot de sleutel'}</b><div class="muted small">Buurskamp Wezep · ${ond ? 'verwacht ' + kw + ', nog geen vaste datum' : 'oplevering ' + fmt(s.oplevering, { day: 'numeric', month: 'long', year: 'numeric' })}</div></div></div>`;
    } else html += `<div class="card pad" data-sheet="settings"><b>🏠 Wanneer krijg je de sleutel?</b><div class="muted small">Tik om je (verwachte) opleverdatum in te vullen voor de aftelklok.</div></div>`;

    // training
    html += sec('Training');
    const R = ext.run;
    if (R === undefined) html += `<div class="card"><div class="empty">Laden…</div></div>`;
    else if (!R && ext.runErr) html += `<div class="card"><div class="empty">Je training kon ik niet ophalen (${esc(ext.runErr)}).</div></div>`;
    else if (!R) html += `<div class="card"><div class="empty">Geen NickelRun-schema gevonden voor ${esc(sess.email || 'dit account')}. Log in met hetzelfde Google-account als in NickelRun (Meer → uitloggen).</div></div>`;
    else {
      const w = R.today, n = R.next;
      const doel = w && !R.doneToday ? w : (n && days(t, n.date) <= 2 ? n : null);
      const B = doel ? besteLoopUur(doel.date) : null;
      const bRow = B ? row({ ic: B.kans >= 60 ? '☔️' : '🌤️', t: 'Beste moment ' + (doel === w ? 'vandaag' : rel(doel.date)) + ': ' + String(B.uur).padStart(2, '0') + ':00', s: `${B.kans}% kans op regen · ${Math.round(B.temp)}° · wind ${Math.round(B.wind)} km/u${B.vak ? ' · vakantie' : ''}` }) : '';
      html += `<div class="card">${bRow}${w ? row({ ic: R.doneToday ? '✅' : '🏃', t: w.title, s: (w.km ? w.km + ' km · ' : '') + (R.doneToday ? 'gedaan' : (w.desc ? esc(w.desc) : 'vandaag')) }) : row({ ic: '😌', t: 'Rustdag', s: 'Geen training gepland vandaag' })}${R.race && R.race.date >= t ? row({ ic: '🏁', t: R.race.title, s: 'nog ' + days(t, R.race.date) + ' dagen' }) : ''}</div>`;
      // Schema komende 7 dagen (alleen tonen, geen link)
      {
        const eind = ymd(Date.now() + 7 * 864e5), wk = (ext.runAll || []).filter((x) => x.date > t && x.date <= eind).sort((a, b) => a.date.localeCompare(b.date));
        if (wk.length) html += `<div class="card schema">${wk.map((x) => `<div class="srow"><span class="sd">${new Date(x.date + 'T12:00').toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric' })}</span><span class="st">${esc(x.title)}</span><span class="sk">${x.km ? x.km + ' km' : ''}</span></div>`).join('')}</div>`;
      }
    // CPC-voorspeller
    {
      const CPC = '2027-03-14', DOEL = 6540, nog = days(t, CPC), cp = ext.cpc;
      if (nog >= 0) {
        const tijd = (sec) => { sec = Math.round(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), x = sec % 60; return h + ':' + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); };
        const tempo = (sec) => { const m = Math.floor(sec / 60), x = Math.round(sec % 60); return m + ':' + String(x).padStart(2, '0'); };
        const v = cp && cp.voorsp, verschil = v ? v.hm - DOEL : null;
        const status = !v ? 'Loop eerst een keer 5 km of meer' : verschil <= 0 ? 'Op schema voor sub 1:50' : Math.round(verschil / 60) + ' min boven je doel';
        html += `<div class="card pad cpc"><div class="cpc-top"><div><div class="cpc-l">CPC Den Haag · 14 maart</div><div class="cpc-v">${v ? tijd(v.hm) : '–'}</div><div class="cpc-s">voorspelde eindtijd · doel 1:49:00</div></div><div class="cpc-d"><b>${nog}</b><span>dagen</span></div></div>
          <div class="cpc-bar"><i style="width:${v ? Math.max(4, Math.min(100, DOEL / v.hm * 100)).toFixed(1) : 0}%"></i></div>
          <div class="cpc-f"><span class="${v && verschil <= 0 ? 'ok' : ''}">${status}</span><span>${v ? tempo(v.hm / 21.0975) + ' → 5:10 /km' : ''}</span></div></div>`;
      }
    }
    }

    // te doen
    const todo = [];
    byKind('klus').filter((k) => !k.data.gedaan).forEach((k) => todo.push({ sort: k.data.datum || '9999', html: row({ id: k.id, check: false, t: k.data.titel, s: k.data.datum ? (k.data.datum < t ? '<span class="pill acc">' + rel(k.data.datum) + '</span>' : rel(k.data.datum)) : 'klusje' }) }));
    byKind('optie').filter((o) => o.data.deadline && ['overwegen', 'aangevraagd'].includes(o.data.status) && days(t, o.data.deadline) <= 30).forEach((o) => todo.push({ sort: o.data.deadline, html: row({ id: o.id, ic: '⏳', t: 'Kopersoptie: ' + o.data.titel, s: 'deadline ' + rel(o.data.deadline), r: eur(o.data.prijs) }) }));
    byKind('document').filter((d) => d.data.garantieTot && days(t, d.data.garantieTot) <= 60 && days(t, d.data.garantieTot) >= -7).forEach((d) => todo.push({ sort: d.data.garantieTot, html: row({ id: d.id, ic: '🛡️', t: 'Garantie: ' + d.data.titel, s: 'loopt af ' + rel(d.data.garantieTot) }) }));
    todo.sort((a, b) => a.sort.localeCompare(b.sort));
    html += sec('Te doen', `<button data-add="klus">Klusje</button>`);
    html += `<div class="card">${todo.length ? todo.slice(0, 8).map((x) => x.html).join('') : '<div class="empty">Niets dringends. 👌</div>'}</div>`;

    // sport
    html += sec('Sport deze week', `<a href="https://sport.celestintoebast.nl">Sportagenda</a>`);
    const S = ext.sport;
    if (S === undefined) html += `<div class="card"><div class="empty">Laden…</div></div>`;
    else if (!S) html += `<div class="card"><div class="empty">Sportagenda niet bereikbaar${ext.sportErr ? ' (' + esc(ext.sportErr) + ')' : ''}.</div></div>`;
    else {
      const wk = S.filter((e) => e.d - new Date() < 7 * 864e5).slice(0, 6);
      html += `<div class="card">${wk.length ? wk.map((e) => { const p = /^(\S+)\s(.*)$/.exec(e.t) || [0, '•', e.t]; return row({ ic: esc(p[1]), t: p[2], s: e.allDay ? e.d.toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' }) : e.d.toLocaleString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }); }).join('') : '<div class="empty">Deze week niets op het programma.' + (S[0] ? ' Volgende: ' + esc(S[0].t) + ', ' + S[0].d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }) + '.' : '') + '</div>'}</div>`;
    }
    if (THUIS) html += thuisCard();
    html += sec('Apps') + appsGrid();
    return html;
  }
  const todayAgenda = () => (ext.agenda || []).filter((e) => ymd(e.d) === today() || (e.d <= new Date() && e.e > new Date()));
  // laatste dag van iets dat meer dan een dag duurt, anders niets
  const totDag = (e) => { const l = new Date(e.e - 1); return e.e > e.d && ymd(l) !== ymd(e.d) && e.e - e.d > 864e5 ? 't/m ' + l.toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' }) : ''; };
  function briefing() {
    const W = ext.weer, tips = [], t = today();
    let wx = '';
    if (W && W.current) {
      const [ic, txt] = WMO(W.current.weather_code), dl = W.daily;
      wx = `<div class="wx"><span class="e">${ic}</span><b>${Math.round(W.current.temperature_2m)}°</b><span class="muted small">${txt} · ${Math.round(dl.temperature_2m_min[0])}–${Math.round(dl.temperature_2m_max[0])}° · regen ${dl.precipitation_probability_max[0]}%</span></div>`;
      const R = ext.run;
      const BL = R && R.today && !R.doneToday ? besteLoopUur(R.today.date) : null;
      if (BL && dl.precipitation_probability_max[0] >= 40) tips.push(`🏃 Droogste moment voor je ${esc(String(R.today.title || 'training').toLowerCase())}: ${String(BL.uur).padStart(2, '0')}:00 (${BL.kans}% kans op regen).`);
      else if (!BL && R && R.today && !R.doneToday && dl.precipitation_probability_max[0] >= 60) tips.push(`🌧️ ${dl.precipitation_probability_max[0]}% kans op regen vandaag: plan je ${esc(String(R.today.title || 'training').toLowerCase())} in een droog moment of neem een jack mee.`);
      if (R && R.next && R.next.date === ymd(Date.now() + 864e5) && dl.precipitation_probability_max[1] >= 60) tips.push(`🌧️ Morgen ${dl.precipitation_probability_max[1]}% kans op regen bij je ${esc(String(R.next.title || 'training').toLowerCase())}.`);
      if (dl.temperature_2m_min[1] <= 0) tips.push(`❄️ Morgen vriest het (${Math.round(dl.temperature_2m_min[1])}°): ruiten krabben, gladheid bij het hardlopen.`);
    }
    const T = ext.thuis, uur = new Date().getHours();
    if (T) {
      const aanL = T.lampen.filter((l) => l.aan && l.lamp !== false);
      if (uur >= 5 && uur < 11 && aanL.length) tips.push(`💡 ${aanL.length === 1 ? esc(aanL[0].naam) + ' staat' : aanL.length + ' lampen staan'} nog aan${aanL.length > 1 ? ' (' + aanL.slice(0, 3).map((l) => esc(l.naam)).join(', ') + (aanL.length > 3 ? '…' : '') + ')' : ''}.`);
      if (uur >= 23 || uur < 5) { if (aanL.length) tips.push(`🌙 Nog ${aanL.length} lamp${aanL.length > 1 ? 'en' : ''} aan. Alles uit kan met één tik bij Thuis.`); }
      if (T.vermogen != null && T.vermogen > 3000) tips.push(`⚡ Hoog verbruik op dit moment: ${Math.round(T.vermogen)} W.`);
    }
    const ag = todayAgenda();
    const ov = byKind('klus').filter((k) => !k.data.gedaan && k.data.datum && k.data.datum < t).length;
    if (ov) tips.push(`⏰ ${ov} klusje${ov > 1 ? 's' : ''} over datum.`);
    const her = byKind('herinnering').filter((x) => !x.data.gedaan && x.data.wanneer && ymd(x.data.wanneer) === t);
    her.forEach((x) => tips.push(`🔔 ${new Date(x.data.wanneer).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })} ${esc(x.data.titel)}`));
    const agTxt = (settings().agendas || []).length ? (ag.length ? ag.slice(0, 4).map((e) => `<div class="ag">${totDag(e) || (e.allDay ? 'hele dag' : ymd(e.d) !== t ? 'nu bezig' : e.d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }))} · ${esc(e.t)}</div>`).join('') + (ag.length > 4 ? `<div class="muted small">+${ag.length - 4} meer</div>` : '') : ext.agenda ? '<div class="muted small">Niets in je agenda vandaag.</div>' : `<div class="muted small">${ext.agendaErr ? 'Agenda niet bereikbaar.' : 'Agenda laden…'}</div>`) : `<div class="muted small" data-sheet="settings">📅 Koppel je agenda bij Meer → Instellingen.</div>`;
    return `<div class="card pad brief">${wx}${agTxt}${tips.length ? '<div class="tips">' + tips.map((x) => `<div>${x}</div>`).join('') + '</div>' : ''}${voorleesBlok()}</div>`;
  }
  /* ---------- voorlezen (stip/voorlezen.js maakt de zinnen en spreekt ze uit) ---------- */
  let voorleest = null;   // de zin die Stip nu zegt, null = hij leest niet voor
  const voorleesBlok = () => voorleest === null
    ? `<button type="button" class="btn full${new Date().getHours() < 12 ? ' primary' : ''}" data-voorlees="aan">${new Date().getHours() < 12 ? 'Lees mijn ochtend voor' : 'Lees mijn dag voor'}</button>`
    : `<div class="voorleest" id="voorleest">${esc(voorleest)}</div><button type="button" class="btn full" data-voorlees="uit">Stop met voorlezen</button>`;
  function dagGegevens() {
    const nu = new Date(), t = today(), s = settings(), R = ext.run, w = R && (ext.runAll || []).find((x) => x.date === t), B = w ? besteLoopUur(t) : null;
    const open = (k) => byKind(k).filter((x) => !x.data.gedaan).map((x) => x.data);
    return {
      nu, weer: ext.weer, agenda: (s.agendas || []).length ? (ext.agenda ? todayAgenda() : null) : undefined, agendaFout: !!ext.agendaErr,
      run: R ? { vandaag: w, gedaan: R.doneToday, uur: B && B.uur } : ext.runErr ? null : undefined,
      herinneringen: open('herinnering').filter((x) => x.wanneer && ymd(x.wanneer) === t).map((x) => ({ d: new Date(x.wanneer), t: x.titel })).sort((a, b) => a.d - b.d),
      klussen: open('klus').filter((x) => x.datum && x.datum <= t).map((x) => x.titel),
      deadlines: byKind('optie').filter((o) => o.data.deadline === t && ['overwegen', 'aangevraagd'].includes(o.data.status)).map((o) => o.data.titel),
      sport: (ext.sport || []).filter((e) => ymd(e.d) === t),
    };
  }
  // De app kan van gisteren nog openstaan: eerst alles vers ophalen, hooguit 8 seconden
  async function versVoorDag() {
    const haal = async () => { await refresh(); ext.runErr = ''; await Promise.all([loadAll().catch(() => {}), loadRun(), loadWeather(), loadSport(), loadAgenda()]); };
    await Promise.race([haal().catch(() => {}), new Promise((k) => setTimeout(k, 8000))]);
  }
  async function leesVoor() {
    const VL = window.StipVoorlezen; if (!VL || voorleest !== null) return;
    const groet = VL.groet(new Date(), C.name || 'Célestin'), rest = versVoorDag().then(() => VL.dag(dagGegevens()));
    let slot = null; voorleest = ''; stip('sta', 'vertelt');
    // scherm aan laten zolang hij praat, anders kapt de iPhone hem af
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then((x) => { if (voorleest === null) x.release(); else slot = x; }).catch(() => {});
    const bezig = VL.lees(groet, rest, (z) => { voorleest = z; const el = $('#voorleest'); if (el) el.textContent = z; });
    render();
    let uit = 'stil', tekst = [];
    try { uit = await bezig; if (uit === 'stil') tekst = groet.concat(await rest); } catch (e) { console.warn('Voorlezen lukt niet:', e); }
    voorleest = null; if (slot) slot.release().catch(() => {});
    stip('vertelKlaar'); if (view === 'vandaag') render();
    if (uit === 'stil') openSheet(`<h3>Voorlezen lukt niet</h3><p class="note">Er komt geen geluid uit de stem van je toestel. Dit wilde ik zeggen:</p>${tekst.map((z) => `<p>${esc(z)}</p>`).join('')}`);
  }
  const stopVoorlezen = () => { if (voorleest !== null) window.StipVoorlezen.stop(); };
  function askClaude(q) {
    const R = ext.run, ag = todayAgenda(), W = ext.weer;
    const ctx = [`Datum: ${new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`];
    if (W && W.daily) ctx.push(`Weer vandaag: ${WMO(W.daily.weather_code[0])[1]}, ${Math.round(W.daily.temperature_2m_min[0])}–${Math.round(W.daily.temperature_2m_max[0])}°, regenkans ${W.daily.precipitation_probability_max[0]}%; morgen regenkans ${W.daily.precipitation_probability_max[1]}%.`);
    if (ag.length) ctx.push('Agenda vandaag: ' + ag.map((e) => (e.allDay ? 'hele dag ' : e.d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) + ' ') + e.t).join('; ') + '.');
    const week = (ext.agenda || []).filter((e) => e.d - new Date() < 7 * 864e5 && ymd(e.d) !== today()).slice(0, 15);
    if (week.length) ctx.push('Agenda komende 7 dagen: ' + week.map((e) => e.d.toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric' }) + ' ' + (e.allDay ? '' : e.d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) + ' ') + e.t).join('; ') + '.');
    const T = ext.thuis; if (T) ctx.push(`Thuis nu: ${T.vermogen == null ? '?' : Math.round(T.vermogen) + ' W'}; lampen aan: ${T.lampen.filter((l) => l.aan).map((l) => l.naam).join(', ') || 'geen'}.`);
    if (R && R.today) ctx.push(`Training vandaag (NickelRun): ${R.today.title}${R.today.km ? ', ' + R.today.km + ' km' : ''}${R.doneToday ? ' (gedaan)' : ''}.`);
    if (R && R.next) ctx.push(`Volgende training: ${R.next.title} op ${R.next.date}.`);
    const open = byKind('klus').filter((k) => !k.data.gedaan).map((k) => k.data.titel + (k.data.datum ? ' (' + k.data.datum + ')' : ''));
    if (open.length) ctx.push('Open klusjes: ' + open.slice(0, 12).join('; ') + '.');
    const opt = byKind('optie').filter((o) => ['overwegen', 'aangevraagd'].includes(o.data.status)).map((o) => o.data.titel + (o.data.deadline ? ' (deadline ' + o.data.deadline + ')' : ''));
    if (opt.length) ctx.push('Open kopersopties nieuwbouwhuis: ' + opt.join('; ') + '.');
    const prompt = `${q}\n\n[Context uit mijn app Stip]\n${ctx.join('\n')}`;
    window.open('https://claude.ai/new?q=' + encodeURIComponent(prompt.slice(0, 6000)), '_blank');
  }

  function vAgenda() {
    const ags = settings().agendas || [];
    let html = '';
    if (!ags.length) html += `<div class="card pad" data-sheet="settings"><b>📅 Koppel je agenda</b><div class="muted small">Plak bij Meer → Instellingen de privé-link (iCal/ICS) van je iCloud-, Google- of Outlook-agenda. Tik hier.</div></div>`;
    if (ext.agendaErr) html += `<p class="note err">${esc(ext.agendaErr)}</p>`;
    const items = [];
    (ext.agenda || []).forEach((e) => items.push({ d: e.d, allDay: e.allDay, e: e.e, ic: '📅', t: e.t, s: [totDag(e), e.cal, e.loc].filter(Boolean).map(esc).join(' · ') }));
    const R = ext.runAll || [];
    R.forEach((w) => items.push({ d: new Date(w.date + 'T07:00'), allDay: true, ic: '🏃', t: w.title, s: (w.km ? w.km + ' km · ' : '') + 'NickelRun' }));
    byKind('herinnering').filter((x) => !x.data.gedaan && x.data.wanneer).forEach((x) => items.push({ d: new Date(x.data.wanneer), ic: '🔔', t: x.data.titel, s: 'herinnering', id: x.id }));
    byKind('klus').filter((x) => !x.data.gedaan && x.data.datum).forEach((x) => items.push({ d: new Date(x.data.datum + 'T08:00'), allDay: true, ic: '✅', t: x.data.titel, s: 'klusje', id: x.id }));
    byKind('optie').filter((o) => o.data.deadline && ['overwegen', 'aangevraagd'].includes(o.data.status)).forEach((o) => items.push({ d: new Date(o.data.deadline + 'T08:00'), allDay: true, ic: '🏠', t: 'Deadline: ' + o.data.titel, s: 'kopersoptie', id: o.id }));
    (ext.sport || []).forEach((e) => { const p = /^(\S+)\s(.*)$/.exec(e.t) || [0, '🏆', e.t]; items.push({ d: e.d, allDay: e.allDay, ic: esc(p[1]), t: p[2], s: 'sport' }); });
    const start = new Date(); start.setHours(0, 0, 0, 0); const end = new Date(start.getTime() + 14 * 864e5);
    const nu = new Date(); items.forEach((x) => { if (x.e && x.d < start && x.e > nu) { x.d = start; x.allDay = true; } });   // loopt al (vakantie, weekend weg): bij vandaag
    const vis = items.filter((x) => x.d >= start && x.d < end).sort((a, b) => a.d - b.d || (b.allDay ? 1 : 0) - (a.allDay ? 1 : 0));
    const byDay = {}; vis.forEach((x) => (byDay[ymd(x.d)] = byDay[ymd(x.d)] || []).push(x));
    const days = Object.keys(byDay).sort();
    if (!days.length && (ext.agenda || !ags.length)) html += `<div class="card" style="margin-top:10px"><div class="empty">Niets gepland de komende twee weken.</div></div>`;
    days.forEach((d) => {
      html += sec(d === today() ? 'Vandaag' : d === ymd(Date.now() + 864e5) ? 'Morgen' : fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }));
      html += `<div class="card">${byDay[d].map((x) => row({ id: x.id, ic: x.ic, t: x.t, s: x.s, r: x.allDay ? '' : x.d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) })).join('')}</div>`;
    });
    return html;
  }

  function appsGrid() {
    const s = settings();
    const apps = [['🏆', 'Sport', 'Agenda', 'https://sport.celestintoebast.nl'], ['📈', 'Cockpit', 'Werk · SEO', 'https://cockpit.celestintoebast.nl']];
    if (THUIS) apps.push(['🏠', 'Thuis', 'Energie · lampen', C.thuisUrl]);
    if (s.homedna) apps.push(['📁', 'HomeDNA', 'Woningdossier', s.homedna]);
    return `<div class="grid">${apps.map(([e, n, d, u]) => `<a class="tile" href="${esc(u)}"><div class="e">${e}</div><b>${n}</b><span>${d}</span></a>`).join('')}</div>`;
  }

  function vHuis() {
    if (ext.rol === 'thuis') return vThuisNu();
    const top = !THUIS ? '' : `<div class="seg"><button data-sub="nu" class="${sub.huis === 'nu' ? 'on' : ''}">Nu · Hattemerbroek</button><button data-sub="wezep" class="${sub.huis === 'wezep' ? 'on' : ''}">Wezep · nieuw huis</button></div>`;
    if (sub.huis !== 'wezep') return top + vThuisNu();
    const s = settings(), k = sub.wezep;
    let html = top + `<div class="chips" style="margin-top:8px"><button data-wsub="keuze" class="${k === 'keuze' ? 'on' : ''}">Keuzes</button><button data-wsub="optie" class="${k === 'optie' ? 'on' : ''}">Kopersopties</button><button data-wsub="document" class="${k === 'document' ? 'on' : ''}">Documenten</button></div>`;
    if (k === 'document') return html + vDocs();
    if (s.homedna) html += `<div class="note">Officiële stukken staan in <a class="lnk" href="${esc(s.homedna)}">HomeDNA</a></div>`;
    if (k === 'optie') {
      const op = byKind('optie');
      const sum = (st) => op.filter((o) => st.includes(o.data.status)).reduce((a, o) => a + (+o.data.prijs || 0), 0);
      html += `<div class="card stats" style="margin-top:8px"><div><b>${eur(sum(['akkoord'])) || '€ 0'}</b><span>akkoord</span></div><div><b>${eur(sum(['overwegen', 'aangevraagd'])) || '€ 0'}</b><span>open</span></div><div><b>${op.filter((o) => ['overwegen', 'aangevraagd'].includes(o.data.status) && o.data.deadline).length}</b><span>met deadline</span></div></div>`;
      const order = { overwegen: 0, aangevraagd: 1, akkoord: 2, afgewezen: 3 };
      const list = op.slice().sort((a, b) => (order[a.data.status] - order[b.data.status]) || (a.data.deadline || '9').localeCompare(b.data.deadline || '9'));
      html += sec('Opties & meerwerk', `<button data-add="optie">Toevoegen</button>`);
      html += `<div class="card">${list.length ? list.map((o) => row({ id: o.id, ic: o.data.status === 'akkoord' ? '✅' : o.data.status === 'afgewezen' ? '✖︎' : '⏳', t: o.data.titel, s: [o.data.ruimte, o.data.deadline ? 'deadline ' + fmt(o.data.deadline) : '', '<span class="pill ' + (o.data.status === 'akkoord' ? 'ok' : o.data.status === 'afgewezen' ? '' : 'warn') + '">' + o.data.status + '</span>'].filter(Boolean).join(' · '), r: eur(o.data.prijs), done: o.data.status === 'afgewezen' })).join('') : '<div class="empty">Nog geen kopersopties. Voeg toe wat je overweegt, met prijs en deadline.</div>'}</div>`;
      return html;
    }
    const kz = byKind('keuze');
    const used = ROOMS.filter((r) => kz.some((x) => x.data.ruimte === r));
    html += `<div class="chips"><button data-room="" class="${!sub.room ? 'on' : ''}">Alles</button>${used.map((r) => `<button data-room="${esc(r)}" class="${sub.room === r ? 'on' : ''}">${esc(r)}</button>`).join('')}</div>`;
    const groups = ROOMS.filter((r) => (!sub.room || sub.room === r) && kz.some((x) => x.data.ruimte === r));
    if (!kz.length) html += `<div class="card" style="margin-top:10px"><div class="empty">Leg hier je keuzes per ruimte vast: vloer, wandkleur, sanitair, verlichting, slimme apparaten. Tik op + om te beginnen.</div></div>`;
    groups.forEach((r) => {
      const l = kz.filter((x) => x.data.ruimte === r), tot = l.reduce((a, x) => a + (+x.data.kosten || 0), 0);
      html += sec(esc(r), tot ? `<span class="muted small">${eur(tot)}</span>` : '');
      html += `<div class="card">${l.map((x) => row({ id: x.id, ic: { idee: '💡', gekozen: '👍', besteld: '📦', klaar: '✅' }[x.data.status] || '💡', t: x.data.titel, s: [x.data.status, x.data.notitie].filter(Boolean).map(esc).join(' · '), r: eur(x.data.kosten) })).join('')}</div>`;
    });
    return html;
  }

  function vLijsten() {
    const k = sub.lijsten;
    const segs = [['herinnering', 'Herinneringen'], ['klus', 'Klusjes'], ['notitie', 'Notities'], ['aankoop', 'Aankopen'], ['verhuizen', 'Verhuizen']];
    let html = `<div class="chips">${segs.map(([v, l]) => `<button data-sub="${v}" class="${k === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    if (k === 'herinnering') {
      const l = byKind('herinnering').slice().sort((a, b) => (a.data.gedaan - b.data.gedaan) || (a.data.wanneer || '9').localeCompare(b.data.wanneer || '9'));
      const feed = settings().feedToken;
      html += feed ? '' : `<div class="note">Tip: zet bij Meer → Instellingen de meldingen aan, dan krijg je deze herinneringen als melding op je iPhone.</div>`;
      html += `<div class="card" style="margin-top:10px">${l.length ? l.map((x) => row({ id: x.id, check: !!x.data.gedaan, done: x.data.gedaan, t: x.data.titel, s: x.data.wanneer ? new Date(x.data.wanneer).toLocaleString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + (new Date(x.data.wanneer) < new Date() && !x.data.gedaan ? ' · <span class="pill acc">verlopen</span>' : '') : '' })).join('') : '<div class="empty">Geen herinneringen. Tik op + om er een te maken.</div>'}</div>`;
      return html;
    }
    if (k === 'notitie') {
      const l = byKind('notitie').slice().sort((a, b) => (b.data.vast ? 1 : 0) - (a.data.vast ? 1 : 0) || (b.updated_at || '').localeCompare(a.updated_at || ''));
      html += `<div class="card" style="margin-top:10px">${l.length ? l.map((x) => row({ id: x.id, ic: x.data.vast ? '📌' : '📝', t: x.data.titel, s: esc((x.data.tekst || '').slice(0, 90)) })).join('') : '<div class="empty">Snel iets vastleggen: ideeën, nummers, maten, lijstjes. Tik op +.</div>'}</div>`;
      return html;
    }
    if (k === 'klus') {
      const l = byKind('klus').slice().sort((a, b) => (a.data.gedaan - b.data.gedaan) || (a.data.datum || '9').localeCompare(b.data.datum || '9'));
      html += `<div class="card" style="margin-top:10px">${l.length ? l.map((x) => row({ id: x.id, check: !!x.data.gedaan, done: x.data.gedaan, t: x.data.titel, s: x.data.datum ? rel(x.data.datum) : '' })).join('') : '<div class="empty">Geen klusjes.</div>'}</div>`;
      return html;
    }
    const l = byKind('aankoop').filter((x) => (x.data.lijst || 'aankoop') === k);
    if (k === 'aankoop') {
      const bud = l.reduce((a, x) => a + (+x.data.budget || 0), 0), bet = l.reduce((a, x) => a + (+x.data.betaald || 0), 0), max = +settings().budget || 0;
      html += `<div class="card stats" style="margin-top:8px"><div><b>${eur(bud) || '€ 0'}</b><span>begroot</span></div><div><b>${eur(bet) || '€ 0'}</b><span>uitgegeven</span></div><div><b>${l.filter((x) => !x.data.gedaan).length}</b><span>nog te kopen</span></div></div>`;
      if (max) html += `<div class="note">Totaalbudget inrichting ${eur(max)} · ${eur(Math.max(0, max - bet))} over<div class="bar ${bet > max ? 'over' : ''}"><i style="width:${Math.min(100, bet / max * 100)}%"></i></div></div>`;
    }
    const open = l.filter((x) => !x.data.gedaan), klaar = l.filter((x) => x.data.gedaan);
    const r = (x) => row({ id: x.id, check: !!x.data.gedaan, done: x.data.gedaan, t: x.data.titel, s: [x.data.ruimte, x.data.wanneer ? rel(x.data.wanneer) : ''].filter(Boolean).map(esc).join(' · '), r: eur(x.data.gedaan ? x.data.betaald || x.data.budget : x.data.budget) });
    html += `<div class="card" style="margin-top:10px">${open.length ? open.map(r).join('') : `<div class="empty">${k === 'aankoop' ? 'Wat moet er nog gekocht worden voor het huis? Tik op +.' : 'Wat moet er geregeld worden voor de verhuizing (energie, internet, adreswijziging, verhuisbus…)? Tik op +.'}</div>`}</div>`;
    if (klaar.length) html += sec('Afgerond (' + klaar.length + ')') + `<div class="card">${klaar.map(r).join('')}</div>`;
    return html;
  }

  function vDocs() {
    const s = settings(), d = byKind('document');
    let html = s.homedna ? `<div class="card" style="margin-top:6px">${row({ ic: '📁', t: 'HomeDNA', s: 'Het officiële woningdossier van de bouwer', href: s.homedna })}</div>` : `<div class="note">Tip: zet bij Meer → Instellingen je HomeDNA-link, dan staat die hier bovenaan.</div>`;
    if (!d.length) return html + `<div class="card" style="margin-top:10px"><div class="empty">Bewaar hier tekeningen, offertes, facturen en garantiebewijzen. Zet bij garanties de einddatum: dan waarschuwt Vandaag op tijd.</div></div>`;
    DOC_TYPES.forEach((t) => {
      const l = d.filter((x) => (x.data.type || 'Overig') === t).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
      if (!l.length) return;
      html += sec(t) + `<div class="card">${l.map((x) => row({ id: x.id, ic: x.data.path ? (/pdf/.test(x.data.mime || '') ? '📄' : /image/.test(x.data.mime || '') ? '🖼️' : '📎') : '🔗', t: x.data.titel, s: [x.data.ruimte, x.data.garantieTot ? 'garantie t/m ' + fmt(x.data.garantieTot, { day: 'numeric', month: 'short', year: 'numeric' }) : '', x.data.bestand].filter(Boolean).map(esc).join(' · ') })).join('')}</div>`;
    });
    return html;
  }

  function vMeer() {
    return sec('Apps') + appsGrid() + sec('Spelen') + `<div class="card"><div data-spel="plein">${row({ ic: '🏝️', t: 'Speelplein', s: 'Allerlei spellen op het drakeneiland of in de dierenwereld' })}</div><div data-spel="spel">${row({ ic: '🏃', t: 'Stip Sprint', s: 'Meteen rennen, springen en duiken' })}</div><div data-spel="kinder">${row({ ic: '🌼', t: 'Kinderwereld', s: 'Spelletjes voor kleine kinderen, met een slot erop' })}</div>${row({ ic: '<img src="/lost-islands/icoon-192.png" alt="" width="34" height="34" style="border-radius:9px;display:block">', t: 'The Lost Islands', s: 'Groot 3D-avontuur; de eerste keer laden duurt even', href: '/lost-islands/' })}</div>` + sec('Instellingen') + `<div class="card">${row({ ic: '⚙️', t: 'Instellingen', s: 'Agenda, meldingen, huis, weer', href: '#settings' })}${row({ ic: '👤', t: sess.email || 'Ingelogd', s: 'Uitloggen', href: '#logout' })}</div><p class="note">Versie 101 · ingelogd als ${esc(sess.email || '?')}</p><p class="note" id="schermInfo">${esc(schermTekst())}</p><p class="note">Je gegevens staan versleuteld opgeslagen in je eigen Supabase-account, alleen zichtbaar voor jou. NickelRun en de sportagenda worden alleen uitgelezen.</p>`;
  }

  /* ---------- formulieren ---------- */
  const SCHEMA = {
    keuze: { title: 'Keuze', fields: [['titel', 'Wat', 'text', 'bv. Visgraatvloer licht eiken'], ['ruimte', 'Ruimte', ROOMS], ['status', 'Status', KEUZE_ST], ['kosten', 'Kosten (€)', 'number'], ['link', 'Link (winkel, voorbeeld)', 'url'], ['notitie', 'Notitie', 'area']] },
    optie: { title: 'Kopersoptie / meerwerk', fields: [['titel', 'Optie', 'text', 'bv. Extra wandcontactdozen zolder'], ['ruimte', 'Ruimte', ROOMS], ['prijs', 'Prijs (€)', 'number'], ['deadline', 'Deadline beslissen', 'date'], ['status', 'Status', OPTIE_ST], ['notitie', 'Notitie', 'area']] },
    aankoop: { title: 'Aankoop', fields: [['titel', 'Wat', 'text', 'bv. Bank woonkamer'], ['lijst', 'Lijst', ['aankoop', 'verhuizen']], ['ruimte', 'Ruimte', [''].concat(ROOMS)], ['budget', 'Budget (€)', 'number'], ['betaald', 'Betaald (€)', 'number'], ['wanneer', 'Wanneer', 'date'], ['link', 'Link', 'url'], ['gedaan', 'Gekocht / geregeld', 'check']] },
    klus: { title: 'Klusje', fields: [['titel', 'Wat', 'text', 'bv. Bouwbegeleider mailen over loze leidingen'], ['datum', 'Wanneer', 'date'], ['gedaan', 'Gedaan', 'check']] },
    herinnering: { title: 'Herinnering', fields: [['titel', 'Waaraan', 'text', 'bv. Bouwbegeleider bellen'], ['wanneer', 'Wanneer', 'datetime-local'], ['notitie', 'Notitie', 'area'], ['gedaan', 'Gedaan', 'check']] },
    notitie: { title: 'Notitie', fields: [['titel', 'Titel', 'text', 'bv. Maten slaapkamer'], ['tekst', 'Tekst', 'area'], ['vast', 'Bovenaan vastzetten', 'check']] },
    document: { title: 'Document', fields: [['titel', 'Naam', 'text', 'bv. Plattegrond begane grond'], ['type', 'Soort', DOC_TYPES], ['ruimte', 'Ruimte', [''].concat(ROOMS)], ['garantieTot', 'Garantie t/m (optioneel)', 'date'], ['url', 'Of een link (bv. HomeDNA)', 'url'], ['notitie', 'Notitie', 'area']] },
  };
  function field([k, label, type, ph], val) {
    const v = val == null ? '' : val;
    if (Array.isArray(type)) return `<label class="f"><span>${label}</span><select name="${k}">${type.map((o) => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(o || '—')}</option>`).join('')}</select></label>`;
    if (type === 'area') return `<label class="f"><span>${label}</span><textarea name="${k}">${esc(v)}</textarea></label>`;
    if (type === 'check') return `<label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="${k}" ${v ? 'checked' : ''} style="width:22px;height:22px"><span style="margin:0;color:var(--ink)">${label}</span></label>`;
    let vv = v;
    if (type === 'datetime-local' && v) { const d = new Date(v); vv = ymd(d) + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
    return `<label class="f"><span>${label}</span><input name="${k}" type="${type}" ${type === 'number' ? 'inputmode="decimal" step="0.01"' : ''} value="${esc(vv)}" placeholder="${esc(ph || '')}" ${k === 'titel' ? 'required' : ''}></label>`;
  }
  function openSheet(html) {
    const S = $('#sheet');
    S.innerHTML = '<div class="sheet-kop"><div class="grab"></div><button type="button" class="sheet-x" id="sheetX" aria-label="Sluiten"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' + html;
    S.style.transform = ''; S.hidden = false; $('#sheetBg').hidden = false; S.scrollTop = 0;
    $('#sheetX').onclick = closeSheet;
    veegDicht($('.sheet-kop', S), S);
  }
  function closeSheet() { if (document.activeElement && $('#sheet').contains(document.activeElement)) document.activeElement.blur(); $('#sheet').hidden = true; $('#sheetBg').hidden = true; }
  // bovenrand van het venster omlaag vegen = sluiten
  function veegDicht(kop, S) {
    let y0 = null, dy = 0;
    kop.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
    kop.addEventListener('touchmove', (e) => { if (y0 === null) return; e.preventDefault(); dy = Math.max(0, e.touches[0].clientY - y0); S.style.transform = `translateY(${dy}px)`; }, { passive: false });
    const los = (sluit) => { y0 = null; S.style.transform = ''; if (sluit) closeSheet(); };
    kop.addEventListener('touchend', () => los(dy > 80));
    kop.addEventListener('touchcancel', () => los(false));
  }
  $('#sheetBg').onclick = closeSheet;

  function editItem(kind, item, preset) {
    const sc = SCHEMA[kind], d = Object.assign({}, preset || {}, item ? item.data : {});
    let extra = '';
    if (kind === 'document') extra = item && d.path ? `<div class="card" style="margin-bottom:12px">${row({ ic: '📄', t: d.bestand || 'Bestand', s: 'Tik om te openen', href: '#doc:' + d.path })}</div>` : `<label class="f"><span>Bestand (pdf, foto…)</span><input type="file" name="file" accept="application/pdf,image/*,.doc,.docx,.xls,.xlsx"></label>`;
    if (kind === 'document' && item && d.url) extra += `<p><a class="lnk" href="${esc(d.url)}" target="_blank" rel="noopener">Link openen</a></p>`;
    openSheet(`<h3>${item ? sc.title : 'Nieuw: ' + sc.title.toLowerCase()}</h3><form id="frm">${extra}${sc.fields.map((f) => field(f, d[f[0]] != null ? d[f[0]] : (Array.isArray(f[2]) ? (f[0] === 'ruimte' && sub.room ? sub.room : f[2][0]) : ''))).join('')}<div class="acts">${item ? '<button type="button" class="btn danger" id="btnDel">Verwijderen</button>' : ''}<button class="btn primary">Opslaan</button></div></form>`);
    $$('[data-href]', $('#sheet')).forEach((el) => el.onclick = () => openDoc(el.dataset.href.slice(5)).catch((e) => toast(e.message)));
    $('#frm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target), data = Object.assign({}, item ? item.data : {});
      sc.fields.forEach(([k, , t]) => { if (t === 'check') data[k] = fd.get(k) === 'on'; else if (t === 'number') data[k] = fd.get(k) === '' ? null : Number(String(fd.get(k)).replace(',', '.')); else if (t === 'datetime-local') data[k] = fd.get(k) ? new Date(fd.get(k)).toISOString() : ''; else data[k] = String(fd.get(k) || '').trim(); });
      const btn = e.target.querySelector('.btn.primary'); btn.disabled = true; btn.textContent = 'Opslaan…';
      try {
        const f = fd.get('file');
        if (f && f.size) { if (f.size > 50 * 1048576) throw new Error('Bestand is groter dan 50 MB'); const up = await upload(f); Object.assign(data, { path: up.path, bestand: up.name, mime: up.mime, size: up.size }); if (!data.titel) data.titel = up.name; }
        if (kind === 'document' && !data.path && !data.url && !item) throw new Error('Kies een bestand of vul een link in');
        await save(kind, data, item && item.id); closeSheet(); toast('Opgeslagen');
      } catch (err) { toast(err.message); btn.disabled = false; btn.textContent = 'Opslaan'; }
    };
    if (item) $('#btnDel').onclick = async () => { if (!confirm('Verwijderen' + (kind === 'document' && d.path ? ' (ook het bestand)' : '') + '?')) return; try { await del(item); closeSheet(); toast('Verwijderd'); } catch (e) { toast(e.message); } };
  }
  const PRIJS_STD = { stroom: 0.27, terug: 0.08, gas: 1.30, vast: 0 };
  const prijzen = () => { const s = settings(); return { stroom: s.prijsStroom ?? PRIJS_STD.stroom, terug: s.prijsTerug ?? PRIJS_STD.terug, gas: s.prijsGas ?? PRIJS_STD.gas, vast: s.vastPerMaand ?? PRIJS_STD.vast, schatting: s.prijsStroom == null }; };
  const VAK_STD = { van: '2026-12-24', tot: '2027-01-03' };
  const vakantie = () => { const s = settings(); return { van: s.vakantieVan || (s.vakantieVan === '' ? '' : VAK_STD.van), tot: s.vakantieTot || (s.vakantieTot === '' ? '' : VAK_STD.tot) }; };
  const euro = (v) => v == null || !isFinite(v) ? '–' : '€ ' + v.toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const kosten = (r) => { if (!r) return null; const P = prijzen(); return (r.af || r.afname || 0) * P.stroom - (r.terug ?? r.teruglevering ?? 0) * P.terug + (r.gas || 0) * P.gas; };
  function besteLoopUur(datum) {
    const W = ext.weer; if (!W || !W.hourly) return null;
    const d = new Date(datum + 'T12:00'), V = vakantie(), vak = V.van && V.tot && datum >= V.van && datum <= V.tot;
    const [van, tot] = (d.getDay() === 0 || d.getDay() === 6 || vak) ? [8, 20] : [17, 21];
    const nu = new Date(); let best = null; const H = W.hourly;
    H.time.forEach((t, i) => {
      if (!t.startsWith(datum)) return; const uur = +t.slice(11, 13); if (uur < van || uur > tot) return;
      if (datum === ymd(nu) && uur < nu.getHours()) return;
      const sc = (H.precipitation_probability[i] || 0) + (H.precipitation[i] || 0) * 30 + Math.max(0, (H.wind_speed_10m[i] || 0) - 15) * 1.5 + ((H.temperature_2m[i] ?? 5) < 0 ? 10 : 0);
      if (!best || sc < best.sc) best = { uur, sc, kans: H.precipitation_probability[i] || 0, temp: H.temperature_2m[i], wind: H.wind_speed_10m[i], vak };
    });
    return best;
  }
  function editSettings() {
    const s = settings(), it = byKind('instelling')[0];
    const agTxt = (s.agendas || []).map((x) => (x.naam || 'Agenda') + ' | ' + x.url).join('\n');
    const feedUrl = s.feedToken ? (URL_ + '/functions/v1/mijn?a=feed&t=' + s.feedToken).replace(/^https:/, 'webcal:') : '';
    openSheet(`<h3>Instellingen</h3><form id="frm">
      <h4>Agenda</h4>
      <label class="f"><span>Agenda-links, één per regel: naam | privé iCal-link</span><textarea name="agendas" placeholder="Privé | webcal://p123-caldav.icloud.com/published/2/…">${esc(agTxt)}</textarea></label>
      <p class="note">iCloud: Agenda-app op de Mac → rechtsklik agenda → Deel → Openbare agenda → kopieer link. Google: Instellingen → agenda → "Geheim adres in iCal-indeling". Outlook: Agenda delen → ICS publiceren.</p>
      <h4>Meldingen op je iPhone</h4>
      ${s.feedToken ? `<p class="note">Abonneer je iPhone op deze privé-agenda; herinneringen, klusjes, deadlines en garanties komen er met melding in.</p><div class="acts"><a class="btn primary" href="${esc(feedUrl)}">Abonneren op iPhone</a><button type="button" class="btn" id="copyFeed">Kopieer link</button></div><label class="f" style="display:flex;gap:10px;align-items:center;margin-top:10px"><input type="checkbox" name="resetFeed" style="width:22px;height:22px"><span style="margin:0;color:var(--ink)">Nieuwe link maken (oude stopt)</span></label>` : `<label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="makeFeed" style="width:22px;height:22px"><span style="margin:0;color:var(--ink)">Meldingen aanzetten (maakt een privé agenda-link)</span></label>`}
      <h4>Huis</h4>
      <label class="f"><span>(Verwachte) opleverdatum</span><input type="date" name="oplevering" value="${esc(s.oplevering || '')}"></label>
      <label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="opleveringOnzeker" ${s.opleveringOnzeker !== false ? 'checked' : ''} style="width:22px;height:22px"><span style="margin:0;color:var(--ink)">Datum is nog een verwachting</span></label>
      <label class="f"><span>HomeDNA-link (web of app)</span><input type="url" name="homedna" value="${esc(s.homedna || '')}" placeholder="https://…"></label>
      <label class="f"><span>Totaalbudget inrichting (€)</span><input type="number" inputmode="decimal" name="budget" value="${esc(s.budget || '')}"></label>
      <div${THUIS ? '' : ' hidden'}><h4>Energieprijzen (vast contract)</h4>
      <div class="f2"><label class="f"><span>Stroom €/kWh</span><input name="prijsStroom" inputmode="decimal" value="${esc(s.prijsStroom ?? '')}" placeholder="${PRIJS_STD.stroom}"></label><label class="f"><span>Teruglevering €/kWh</span><input name="prijsTerug" inputmode="decimal" value="${esc(s.prijsTerug ?? '')}" placeholder="${PRIJS_STD.terug}"></label></div>
      <div class="f2"><label class="f"><span>Gas €/m³</span><input name="prijsGas" inputmode="decimal" value="${esc(s.prijsGas ?? '')}" placeholder="${PRIJS_STD.gas}"></label><label class="f"><span>Vaste kosten €/maand</span><input name="vastPerMaand" inputmode="decimal" value="${esc(s.vastPerMaand ?? '')}" placeholder="0"></label></div>
      <p class="note">Leeg = schatting (${PRIJS_STD.stroom} / ${PRIJS_STD.terug} / ${PRIJS_STD.gas}). Prijzen staan op de jaarafrekening of in de app van de leverancier, inclusief btw en belastingen.</p></div>
      <h4>Hardlopen</h4>
      <div class="f2"><label class="f"><span>Vakantie van</span><input type="date" name="vakantieVan" value="${esc(vakantie().van)}"></label><label class="f"><span>t/m</span><input type="date" name="vakantieTot" value="${esc(vakantie().tot)}"></label></div>
      <p class="note">Doordeweeks zoek ik tussen 17 en 21 uur een droog moment om te lopen, in het weekend en in je vakantie tussen 8 en 20 uur.</p>
      <h4>Siri: "Zet in Stip"</h4>
      ${s.snelToken ? `<p class="note">Je persoonlijke sleutel voor de opdracht staat klaar. Tik op Kopieer en plak hem in de opdracht (stap 3 hieronder). Deel hem met niemand.</p><div class="acts"><button type="button" class="btn" id="copySnel">Kopieer sleutel</button><button type="button" class="btn" id="hulpSnel">Uitleg opdracht</button></div><p class="note" style="margin-top:12px"><b>"Hé Siri, welterusten":</b> ${THUIS ? 'jouw kamerlampen uit en ' : ''}Siri vertelt wat er morgen is. Opdracht met 2 acties: <b>Haal inhoud van URL op</b> (plak deze link) en <b>Spreek tekst uit</b>.</p><div class="acts"><button type="button" class="btn" id="cpNacht">Kopieer welterusten-link</button></div><label class="f" style="display:flex;gap:10px;align-items:center;margin-top:10px"><input type="checkbox" name="resetSnel" style="width:22px;height:22px"><span style="margin:0;color:var(--ink)">Nieuwe sleutel maken (oude stopt)</span></label>` : `<label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="makeSnel" style="width:22px;height:22px"><span style="margin:0;color:var(--ink)">Siri aanzetten (maakt een persoonlijke sleutel)</span></label>`}
      <h4>Meldingen</h4><p class="note">Elke ochtend om 07:00 je dag, op zondag om 19:00 je weekoverzicht,${THUIS ? ' overdag een seintje als je veel zonnestroom teruglevert (vanaf 1,5 kW, max. 1× per dag),' : ''} en een uur voor Feyenoord, F1, MotoGP en de toppers in de Premier League en Champions League. Probeer ze hier uit.</p><div class="acts"><button type="button" class="btn" data-test="ochtend">Ochtend</button><button type="button" class="btn" data-test="week">Week</button>${THUIS ? '<button type="button" class="btn" data-test="zon">Zon</button>' : ''}<button type="button" class="btn" data-test="sport">Sport</button></div>
      <h4>Widget op je beginscherm</h4>
      ${s.widgetToken ? `<p class="note">Je widget-sleutel staat klaar (alleen lezen). Volg de uitleg om de widget te maken.</p><div class="acts"><button type="button" class="btn" id="copyWidget">Kopieer sleutel</button><button type="button" class="btn primary" id="hulpWidget">Uitleg widget</button></div><label class="f" style="display:flex;gap:10px;align-items:center;margin-top:10px"><input type="checkbox" name="resetWidget" style="width:22px;height:22px"><span style="margin:0;color:var(--ink)">Nieuwe sleutel maken (oude stopt)</span></label>` : `<label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="makeWidget" style="width:22px;height:22px"><span style="margin:0;color:var(--ink)">Widget aanzetten (maakt een sleutel om alleen te lezen)</span></label>`}
      <h4>Weer</h4>
      <div class="f2"><label class="f"><span>Breedtegraad</span><input name="lat" inputmode="decimal" value="${esc(s.lat || 52.48)}"></label><label class="f"><span>Lengtegraad</span><input name="lon" inputmode="decimal" value="${esc(s.lon || 6.06)}"></label></div>
      <p class="note">Standaard Hattemerbroek. Na de verhuizing: Wezep is ongeveer 52.46 / 6.00.</p>
      <div class="acts"><button class="btn primary">Opslaan</button></div></form>`);
    const cs = $('#copySnel'); if (cs) cs.onclick = async () => { try { await navigator.clipboard.writeText(s.snelToken); toast('Sleutel gekopieerd'); } catch (e) { prompt('Kopieer:', s.snelToken); } };
    const hs = $('#hulpSnel'); if (hs) hs.onclick = siriUitleg;
    $$('[data-test]', $('#sheet')).forEach((bt) => bt.onclick = async () => { bt.disabled = true; try { const r = await fn('?a=' + bt.dataset.test + '&test=1'); toast(r.ok ? 'Verstuurd, kijk op je iPhone' : 'Lukt niet (' + r.status + ')'); } catch (e) { toast('Geen verbinding'); } bt.disabled = false; });
    const cn = $('#cpNacht'); if (cn) cn.onclick = async () => { const l = URL_ + '/functions/v1/mijn?a=nacht&t=' + s.snelToken; try { await navigator.clipboard.writeText(l); toast('Link gekopieerd'); } catch (e) { prompt('Kopieer:', l); } };
    const cw = $('#copyWidget'); if (cw) cw.onclick = async () => { try { await navigator.clipboard.writeText(s.widgetToken); toast('Sleutel gekopieerd'); } catch (e) { prompt('Kopieer:', s.widgetToken); } };
    const hw = $('#hulpWidget'); if (hw) hw.onclick = widgetUitleg;
    const cf = $('#copyFeed'); if (cf) cf.onclick = async () => { try { await navigator.clipboard.writeText(feedUrl.replace(/^webcal:/, 'https:')); toast('Link gekopieerd'); } catch (e) { prompt('Kopieer:', feedUrl); } };
    $('#frm').onsubmit = async (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      const agendas = String(fd.get('agendas') || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf('|'); return i > -1 ? { naam: l.slice(0, i).trim(), url: l.slice(i + 1).trim() } : { naam: 'Agenda', url: l }; }).filter((x) => /^(https?|webcal):\/\//i.test(x.url));
      const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
      let feedToken = s.feedToken || '';
      if (fd.get('makeFeed') === 'on' || fd.get('resetFeed') === 'on') feedToken = rnd();
      let widgetToken = s.widgetToken || '';
      if (fd.get('makeWidget') === 'on' || fd.get('resetWidget') === 'on') widgetToken = rnd();
      let snelToken = s.snelToken || '';
      if (fd.get('makeSnel') === 'on' || fd.get('resetSnel') === 'on') snelToken = rnd();
      const getal = (k) => { const v = String(fd.get(k) || '').replace(',', '.').trim(); return v === '' ? null : Number(v); };
      const data = Object.assign({}, { agendas, feedToken, snelToken, widgetToken, prijsStroom: getal('prijsStroom'), prijsTerug: getal('prijsTerug'), prijsGas: getal('prijsGas'), vastPerMaand: getal('vastPerMaand'), vakantieVan: fd.get('vakantieVan') || '', vakantieTot: fd.get('vakantieTot') || '', oplevering: fd.get('oplevering') || '', opleveringOnzeker: fd.get('opleveringOnzeker') === 'on', homedna: String(fd.get('homedna') || '').trim(), budget: fd.get('budget') ? Number(fd.get('budget')) : null, lat: Number(String(fd.get('lat')).replace(',', '.')) || 52.48, lon: Number(String(fd.get('lon')).replace(',', '.')) || 6.06 });
      // Eerst de nieuwste versie: de functie houdt in dezelfde rij bij welke meldingen al gestuurd zijn
      const knop = $('button.btn.primary:not([type])', e.target); if (knop) knop.disabled = true;
      try { await loadAll(); } catch (er) { if (!it) { toast(er.message); if (knop) knop.disabled = false; return; } }
      const doel = byKind('instelling')[0] || it;
      if (!it && doel) Object.keys(data).forEach((k) => { if (data[k] === '' || data[k] == null || (Array.isArray(data[k]) && !data[k].length)) { if (doel.data[k] != null) data[k] = doel.data[k]; } });
      try { await save('instelling', Object.assign({}, doel ? doel.data : {}, data), doel && doel.id); closeSheet(); toast('Opgeslagen'); loadAgenda(); loadWeather(); if ((feedToken && feedToken !== s.feedToken) || (snelToken && snelToken !== s.snelToken) || (widgetToken && widgetToken !== s.widgetToken)) setTimeout(editSettings, 300); } catch (err) { toast(err.message); if (knop) knop.disabled = false; }
    };
  }
  function siriUitleg() {
    const s = settings();
    const link = URL_ + '/functions/v1/mijn?a=snel&t=' + (s.snelToken || 'JE-SLEUTEL') + '&tekst=';
    openSheet(`<h3>Opdracht "Zet in Stip"</h3>
      <p class="note">4 stappen in de app <b>Opdrachten</b>. Daarna zeg je: <b>"Hé Siri, zet in Stip"</b> en spreek je in wat je wilt.</p>
      <div class="acts" style="margin:6px 0 12px"><button class="btn primary" id="cpLink">1 · Kopieer je persoonlijke link</button></div>
      <ol class="steps">
        <li>Opdrachten → <b>+</b> (rechtsboven). Tik bovenaan op de naam en noem hem <b>Zet in Stip</b>.</li>
        <li>Zoek de actie <b>Vraag om invoer</b> en voeg toe. Tik op "Prompt" en typ: <i>Wat moet erin?</i></li>
        <li>Zoek <b>URL-codering</b> (of "Codeer URL") en voeg toe. Hij pakt vanzelf <i>Opgegeven invoer</i>.</li>
        <li>Zoek <b>Tekst</b> en voeg toe. <b>Plak je link</b> erin en tik daarna direct achter de link op de variabele <b>Gecodeerde tekst</b> (staat boven het toetsenbord).</li>
        <li>Zoek <b>Haal inhoud op van URL</b> en voeg toe (laat alles standaard staan).</li>
        <li>Zoek <b>Toon melding</b> en voeg toe; hij toont wat er is opgeslagen.</li>
      </ol>
      <p class="note"><b>Zo praat je ertegen:</b><br>"Herinner me morgen om 9 uur aan de container" → herinnering met melding<br>"Klusje: lamp schuur vervangen" → klusje<br>"Kopen: hardloopsokken" → aankooplijst<br>"Idee: sensor in de gang" → Inbox in Obsidian<br>Al het andere → notitie</p>
      <p class="note">Deel je link met niemand: wie hem heeft, kan dingen in je Stip zetten. Nieuwe nodig? Instellingen → Nieuwe sleutel maken.</p>`);
    $('#cpLink').onclick = async () => { if (!s.snelToken) { toast('Zet eerst Siri aan in Instellingen'); return; } try { await navigator.clipboard.writeText(link); toast('Link gekopieerd'); } catch (e) { prompt('Kopieer:', link); } };
  }
  function widgetUitleg() {
    const scriptUrl = location.origin + '/widget.js', eigen = settings().widgetToken || '', snel = settings().snelToken || '';
    openSheet(`<h3>Widget "Stip"</h3><ol class="steps">
      <li>Installeer de gratis app <b>Scriptable</b> uit de App Store.</li>
      <li>Tik hieronder op <b>Kopieer script</b>. Open Scriptable → <b>+</b> → plak → noem hem <b>Stip</b>. Je sleutels zitten er al in, dus deel het script met niemand: wie het heeft, kan dingen in je Stip zetten.</li>
      <li>Houd je beginscherm ingedrukt → <b>+</b> → <b>Scriptable</b> → kies <b>middel</b>, <b>groot</b> of <b>klein</b> → Voeg toe.</li>
      <li>Houd de widget ingedrukt → <b>Wijzig widget</b>: Script = <b>Stip</b>.</li></ol>
      <p class="note"><b>Had je de widget al?</b> Open in Scriptable je script <b>Stip</b>, wis alles en plak het nieuwe script.</p>
      <p class="note"><b>Vergrendelscherm:</b> houd je vergrendelscherm ingedrukt → <b>Pas aan</b> → <b>Vergrendelscherm</b> → tik op het widgetvak → <b>Scriptable</b> → kies het brede blok. Tik erop: Script = <b>Stip</b>.</p>
      <p class="note">Stip zegt wat nu het belangrijkst is en kleedt zich naar het weer en de tijd. In middel en groot kun je tikken op Stip, zijn tekst, en de tegels. Dat opent in Safari: log daar één keer in. ${snel ? '<b>Idee</b>, <b>Herinner</b> en <b>Kopen</b> slaan direct op, zonder Safari.' : 'Wil je dat <b>Idee</b> direct opslaat, zonder Safari? Zet dan eerst Siri aan in Instellingen.'} iOS ververst widgets ongeveer elke 15–30 minuten.</p>
      <div class="acts"><button class="btn primary" id="cpScript">Kopieer script</button></div>`);
    $('#cpScript').onclick = async () => {
      if (!/^[0-9a-f]{48}$/.test(eigen)) { toast('Zet eerst de widget aan in Instellingen'); return; }
      // iOS staat kopiëren alleen toe direct bij de tik: daarom eerst het klembord, dan pas ophalen
      const maak = async () => { const r = await fetch(scriptUrl, { cache: 'no-store' }); if (!r.ok) throw new Error('script ' + r.status); return new Blob([(await r.text()).replace('const EIGEN = "";', `const EIGEN = "${eigen}";`).replace('const SNEL = "";', `const SNEL = "${/^[0-9a-f]{32,64}$/.test(snel) ? snel : ''}";`)], { type: 'text/plain' }); };
      try {
        if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': maak() })]);
        else await navigator.clipboard.writeText(await (await maak()).text());
        toast('Script gekopieerd, met je sleutel');
      } catch (e) { toast('Kopiëren lukte niet, probeer het nog eens'); }
    };
  }
  function nieuwIdee() {
    openSheet(`<h3>Nieuw idee</h3><form id="frm"><label class="f"><span>Wat heb je bedacht?</span><textarea name="tekst" required placeholder="bv. Bewegingssensor in de gang van Wezep"></textarea></label><p class="note">Komt als losse notitie in de Inbox van Obsidian, op je pc binnen ongeveer 5 minuten als Obsidian open staat.</p><div class="acts"><button class="btn primary">Naar Obsidian</button></div></form>`);
    const ta = $('#frm textarea'); ta.focus();
    $('#frm').onsubmit = async (e) => {
      e.preventDefault(); const tekst = ta.value.trim(); if (!tekst) return;
      const btn = e.target.querySelector('.btn.primary'); btn.disabled = true; btn.textContent = 'Versturen…';
      try {
        const r = await fn('?a=idee', alsJson({ tekst }));
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error('Niet verstuurd: ' + (j.fout || r.status));
        closeSheet(); toast('Idee staat in Obsidian');
      } catch (err) { toast(err.message); btn.disabled = false; btn.textContent = 'Naar Obsidian'; }
    };
  }
  function quickAdd() {
    openSheet(`<h3>Snel toevoegen</h3><div class="card">${row({ ic: '🔔', t: 'Herinnering', s: 'met melding op je iPhone', href: '#add:herinnering' })}${row({ ic: '✅', t: 'Klusje', s: 'iets om te doen', href: '#add:klus' })}${row({ ic: '📝', t: 'Notitie', s: 'maat, lijstje', href: '#add:notitie' })}${row({ ic: '💡', t: 'Idee', s: 'naar je Inbox in Obsidian', href: '#add:idee' })}${row({ ic: '🏠', t: 'Keuze voor het huis', href: '#add:keuze' })}${row({ ic: '🛒', t: 'Aankoop', href: '#add:aankoop' })}</div>`);
    $$('[data-href]', $('#sheet')).forEach((el) => el.onclick = () => { const k = el.dataset.href.slice(5); closeSheet(); if (k === 'idee') { setTimeout(nieuwIdee, 50); return; } setTimeout(() => editItem(k, null, k === 'aankoop' ? { lijst: 'aankoop' } : null), 50); });
  }

  // De spellen worden pas geladen als je erop tikt: stip/plein.js (speelplein) of stip/spel.js (Stip Sprint)
  let speelt = false;
  async function speel(wat) {
    stopVoorlezen();
    if (wat === 'kinder') return location.replace('kinder/?stip');   // eigen pagina: een kind komt daar niet bij je gegevens
    if (speelt) return; speelt = true; stip('pauze', true); toast('Stip laadt op…');
    const klaar = () => { speelt = false; stip('pauze', false); };
    try { await (await import(`./stip/${wat}.js?v=101`)).start({ klaar }); } catch (e) { console.warn('Spel start niet:', e); $$('.spel,.plein').forEach((x) => x.remove()); klaar(); toast('Het spel start niet. Probeer het nog eens.'); }
  }

  function bindView(v) {
    $$('[data-sub]', v).forEach((b) => b.onclick = () => { sub[view] = b.dataset.sub; render(); });
    const af = $('#askForm', v); if (af) af.onsubmit = (e) => { e.preventDefault(); const q = $('#askQ').value.trim(); if (q) { stip('doe', 'denkt', 8000); $('#askQ').value = ''; askClaude(q); } };
    const aq = $('#askQ', v); if (aq) { aq.onfocus = () => stip('sta', 'luistert'); aq.onblur = () => setTimeout(() => { if (!document.activeElement || document.activeElement.id !== 'askQ') { stip('luisterKlaar'); if (wacht) render(); } }, 150); }
    stip('plaats', $('#stipRij', v));
    $$('[data-voorlees]', v).forEach((b) => b.onclick = () => b.dataset.voorlees === 'aan' ? leesVoor() : stopVoorlezen());
    $$('[data-spel]', v).forEach((b) => b.onclick = () => speel(b.dataset.spel));
    $$('[data-room]', v).forEach((b) => b.onclick = () => { sub.room = b.dataset.room; render(); });
    $$('[data-go]', v).forEach((b) => b.onclick = (e) => { e.preventDefault(); if (THUIS && b.dataset.go === 'huis') sub.huis = 'nu'; go(b.dataset.go); });
    $$('[data-sheet="settings"]', v).forEach((b) => b.onclick = editSettings);
    $$('[data-add]', v).forEach((b) => b.onclick = (e) => { e.stopPropagation(); editItem(b.dataset.add); });
    $$('[data-lamp]', v).forEach((b) => b.onclick = (e) => { e.stopPropagation(); toggleLamp(b.dataset.lamp); });
    $$('[data-allesuit]', v).forEach((b) => b.onclick = (e) => { e.stopPropagation(); allesUit(); });
    $$('[data-sferen]', v).forEach((b) => b.onclick = (e) => { e.stopPropagation(); sub.sferen = sub.sferen === b.dataset.sferen ? '' : b.dataset.sferen; render(); });
    $$('[data-wsub]', v).forEach((b) => b.onclick = () => { sub.wezep = b.dataset.wsub; render(); });
    $$('[data-lampsheet]', v).forEach((b) => b.onclick = (e) => { e.stopPropagation(); lampSheet(b.dataset.lampsheet); });
    $$('[data-scene]', v).forEach((b) => b.onclick = (e) => { e.stopPropagation(); thuisDoe({ scene: b.dataset.scene }, 'Sfeer aangezet'); });
    $$('[data-ruimte]', v).forEach((b) => b.onclick = async (e) => {
      e.stopPropagation(); const aanZ = b.dataset.aan === '1';
      const R = ((ext.thuis && ext.thuis.ruimtes) || []).find((r) => r.naam === b.dataset.ruimte); if (!R) return;
      const doel = R.items.filter((l) => l.lamp && l.aan !== aanZ); if (!doel.length) { toast('Staat al ' + (aanZ ? 'aan' : 'uit')); return; }
      doel.forEach((l) => { l.aan = aanZ; }); render();
      for (const l of doel) await thuisDoe({ entity: l.id, actie: aanZ ? 'aan' : 'uit' });
      toast(b.dataset.ruimte + (aanZ ? ' aan' : ' uit'));
    });
    $$('[data-buiten]', v).forEach((b) => b.onclick = (e) => { e.stopPropagation(); thuisDoe({ groep: 'buiten', aan: b.dataset.buiten === '1' }, b.dataset.buiten === '1' ? 'Buitenlampen aan' : 'Buitenlampen uit'); });
    $$('.chart .bar', v).forEach((g) => g.onclick = () => { const t = g.closest('.chart').querySelector('.tip'); if (t) t.textContent = g.dataset.tip; });
    $$('[data-toggle]', v).forEach((b) => b.onclick = async (e) => {
      e.stopPropagation(); const it = items.find((i) => i.id === b.dataset.toggle); if (!it) return;
      b.classList.toggle('on'); if (!it.data.gedaan) stip('doe', 'gelukt', 2800); try { await save(it.kind, Object.assign({}, it.data, { gedaan: !it.data.gedaan }), it.id); } catch (err) { toast(err.message); render(true); }
    });
    $$('[data-open]', v).forEach((el) => el.onclick = () => { const it = items.find((i) => i.id === el.dataset.open); if (it) editItem(it.kind, it); });
    $$('[data-href]', v).forEach((el) => el.onclick = () => {
      const h = el.dataset.href;
      if (h === '#settings') editSettings(); else if (h === '#leider') leiderSheet(); else if (h === '#logout') logout(); else location.href = h;
    });
  }
  function go(v) { view = v; localStorage.setItem('mijn:view', v); $('#view').scrollTop = 0; render(true); }
  $$('#tabbar button').forEach((b) => b.onclick = () => {
    if (b.dataset.v === view) { $('#view').scrollTo({ top: 0, behavior: 'smooth' }); loadWeather.om = loadTeam.om = loadSport.om = 0; ververs().then(() => { if (!/verbinding|mislukt/i.test($('#toast').textContent)) toast('Bijgewerkt'); }); return; }
    go(b.dataset.v);
  });
  $('#btnAdd').onclick = () => {
    if (view === 'huis') editItem(sub.wezep);
    else if (view === 'lijsten') { const k = sub.lijsten; if (k === 'aankoop' || k === 'verhuizen') editItem('aankoop', null, { lijst: k }); else editItem(k); }
    else quickAdd();
  };
  $('#btnGoogle').onclick = login;
  // Links uit de widget: #ga:agenda opent een scherm, #add:idee een nieuw item
  const OP = 'mijn:open';
  function widgetLink() {
    const m = /^#(ga|add):([a-z]+)$/.exec(location.hash);
    if (m) { history.replaceState(null, '', location.pathname); if (!sess) sessionStorage.setItem(OP, m[0]); }
    const l = m || (sess && /^#(ga|add):([a-z]+)$/.exec(sessionStorage.getItem(OP) || ''));   // na inloggen alsnog
    if (!l || !sess) return;
    sessionStorage.removeItem(OP);
    if (l[1] === 'ga') { if (['vandaag', 'agenda', 'huis', 'lijsten', 'meer'].includes(l[2])) { if (THUIS && l[2] === 'huis') sub.huis = 'nu'; go(l[2]); } }
    else if (l[2] === 'idee') nieuwIdee();
    else if (l[2] === 'aankoop') editItem('aankoop', null, { lijst: 'aankoop' });
    else if (['herinnering', 'klus', 'notitie'].includes(l[2])) editItem(l[2]);
  }
  addEventListener('hashchange', widgetLink);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') stopVoorlezen(); });
  addEventListener('pagehide', stopVoorlezen);

  /* ---------- onderbalk op zijn plek houden ----------
     iOS geeft een app op het beginscherm na wisselen van app of na het toetsenbord soms verkeerde
     schermmaten, tot de app opnieuw start (o.a. WebKit-bug 313800). Daarom: de ruimte onder de balk
     onthouden, een verschoven pagina terugzetten en iOS opnieuw laten meten. */
  const peil = document.createElement('div');
  peil.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-bottom:env(safe-area-inset-bottom)';
  document.body.appendChild(peil);
  const schermStart = {};   // per stand (staand/liggend): hoogte en ruimte onder zoals bij het starten
  const typt = () => /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName);
  function meetScherm() {
    const vv = window.visualViewport;
    return { stand: innerWidth > innerHeight ? 'liggend' : 'staand', hoogte: innerHeight, onder: Math.round(parseFloat(getComputedStyle(peil).paddingBottom) || 0), schuif: Math.round(Math.max(scrollY, vv ? vv.offsetTop : 0)) };
  }
  function schermTekst() {
    const m = meetScherm(), s = schermStart[m.stand] || m, f = (x) => `${x.hoogte}/${x.onder}/${x.schuif}`;
    return `Scherm nu ${f(m)} · start ${f(s)} · hele scherm ${screen.height}` + (localStorage.getItem('mijn:scherm') ? ' · laatst mis ' + localStorage.getItem('mijn:scherm') : '');
  }
  function herstelScherm() {
    if (document.visibilityState !== 'visible' || typt()) return;   // toetsenbord open: dan hoort het scherm kleiner te zijn
    const m = meetScherm(), s = schermStart[m.stand] || (schermStart[m.stand] = Object.assign({}, m));
    if (m.onder > s.onder) s.onder = m.onder;
    document.documentElement.style.setProperty('--onder', s.onder + 'px');
    if (m.hoogte !== s.hoogte || m.onder !== s.onder || m.schuif) {
      localStorage.setItem('mijn:scherm', `${m.hoogte}/${m.onder}/${m.schuif} (start ${s.hoogte}/${s.onder}) ${new Date().toLocaleString('nl-NL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}`);
      if (m.schuif) scrollTo(0, 0);
      const sh = $('#shell'), v = $('#view');
      if (m.hoogte !== s.hoogte && !sh.hidden) { const y = v.scrollTop; sh.style.display = 'none'; void sh.offsetHeight; sh.style.display = ''; v.scrollTop = y; }
    }
    const i = $('#schermInfo'); if (i) i.textContent = schermTekst();
  }
  let schermKlok = [];
  const straksHerstel = () => { schermKlok.forEach(clearTimeout); schermKlok = [400, 900, 1800].map((ms) => setTimeout(herstelScherm, ms)); };
  document.addEventListener('visibilitychange', straksHerstel);
  document.addEventListener('focusout', straksHerstel);
  addEventListener('pageshow', straksHerstel);
  addEventListener('resize', straksHerstel);

  function showLogin() { $('#shell').hidden = true; $('#login').hidden = false; }
  // Alles bijwerken. De app blijft op de iPhone dagen open staan: zonder dit zie je na terugkomen de dag van gisteren.
  let vers = 0, versDag = '';
  async function ververs() {
    vers = Date.now(); const nieuweDag = versDag !== today(); versDag = today();
    const agendas = () => { const s = settings(); return JSON.stringify([s.agendas, s.lat, s.lon]); }, eerst = agendas();
    const rest = () => { loadAgenda(); if (nieuweDag || Date.now() - (loadWeather.om || 0) > 30 * 6e4) loadWeather(); };
    loadThuis(); loadRun(); if (nieuweDag || Date.now() - (loadSport.om || 0) > 60 * 6e4) loadSport();
    if (nieuweDag || Date.now() - (loadTeam.om || 0) > 10 * 6e4) loadTeam();
    const bekend = byKind('instelling').length; if (bekend) rest();   // instellingen staan al op het toestel: niet wachten
    try { await loadAll(); } catch (e) { toast(e.message); }
    if (!sess) return;
    if (!bekend) rest(); else if (agendas() !== eerst) { loadAgenda(); loadWeather(); }
  }
  async function start() {
    $('#login').hidden = true; $('#shell').hidden = false;
    uitGeheugen(); extLaad(); if (ext.weer) stip('weer', ext.weer); render();
    ververs();
    const zicht = () => document.visibilityState === 'visible';
    setInterval(() => { if (!sess || !zicht()) return; if (versDag !== today() || Date.now() - vers > 15 * 6e4) ververs(); else if (view === 'huis' || view === 'vandaag') loadThuis(true); }, 30000);
    document.addEventListener('visibilitychange', () => { if (!sess || !zicht()) return; if (versDag !== today() || Date.now() - vers > 2 * 6e4) ververs(); else { loadThuis(true); render(); } });
    addEventListener('online', () => { if (sess && zicht()) ververs(); });
  }

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  takeHash(); loadSess();
  if (sess) start(); else showLogin();
  widgetLink();
})();

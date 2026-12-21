/* Mijn – persoonlijke app op celestintoebast.nl.
   Gegevens staan in Supabase (tabel mijn_items, opslag mijn-docs) achter Google-login, alleen voor jezelf.
   NickelRun wordt alleen uitgelezen; de sportagenda via de openbare ICS-feed. */
(function () {
  'use strict';
  const C = window.MIJN_CONFIG;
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
  const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2000); };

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
  async function refresh() {
    if (!sess || Date.now() < sess.exp - 60000) return;
    const r = await fetch(URL_ + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: sess.refresh }) });
    if (!r.ok) { if (r.status === 400 || r.status === 401) { saveSess(null); showLogin(); } throw new Error('Sessie verlopen'); }
    const j = await r.json(), p = jwt(j.access_token);
    saveSess({ access: j.access_token, refresh: j.refresh_token || sess.refresh, exp: Date.now() + (+j.expires_in || 3600) * 1000, uid: p.sub, email: p.email || sess.email });
  }
  async function api(path, opt) {
    opt = opt || {}; await refresh();
    const r = await fetch(URL_ + path, { method: opt.method || 'GET', headers: Object.assign({ apikey: KEY, Authorization: 'Bearer ' + sess.access }, opt.headers || {}), body: opt.body });
    if (r.status === 401) { saveSess(null); showLogin(); throw new Error('Opnieuw inloggen'); }
    return r;
  }
  function login() { location.href = URL_ + '/auth/v1/authorize?provider=google&prompt=select_account&redirect_to=' + encodeURIComponent(location.origin + location.pathname); }
  function logout() { saveSess(null); localStorage.removeItem('mijn:cache'); location.reload(); }

  /* ---------- data ---------- */
  let items = [];
  const byKind = (k) => items.filter((i) => i.kind === k);
  const settings = () => (byKind('instelling')[0] || { data: {} }).data;
  async function loadAll() {
    try { items = JSON.parse(localStorage.getItem('mijn:cache') || '[]'); } catch (e) { items = []; }
    render();
    const r = await api('/rest/v1/mijn_items?select=id,kind,data,created_at,updated_at&order=created_at.asc');
    if (!r.ok) { const t = await r.text(); throw new Error(r.status === 404 || /relation|does not exist/.test(t) ? 'De database is nog niet ingericht.' : 'Laden mislukt (' + r.status + ')'); }
    items = await r.json(); cacheSave(); render();
  }
  const cacheSave = () => { try { localStorage.setItem('mijn:cache', JSON.stringify(items)); } catch (e) {} };
  async function save(kind, data, id) {
    const now = new Date().toISOString();
    if (id) {
      const r = await api('/rest/v1/mijn_items?id=eq.' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: now }) });
      if (!r.ok) throw new Error('Opslaan mislukt (' + r.status + ')');
      const [row] = await r.json(); items = items.map((i) => i.id === id ? row : i);
    } else {
      const r = await api('/rest/v1/mijn_items', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ kind, data }) });
      if (!r.ok) throw new Error('Opslaan mislukt (' + r.status + ')');
      const [row] = await r.json(); items.push(row);
    }
    cacheSave(); render();
  }
  async function del(item) {
    if (item.kind === 'document' && item.data.path) { try { await api('/storage/v1/object/mijn-docs/' + item.data.path, { method: 'DELETE' }); } catch (e) {} }
    const r = await api('/rest/v1/mijn_items?id=eq.' + item.id, { method: 'DELETE' });
    if (!r.ok) throw new Error('Verwijderen mislukt');
    items = items.filter((i) => i.id !== item.id); cacheSave(); render();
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
  async function loadRun() {
    try {
      const r = await api('/rest/v1/nr_data?select=data&user_id=eq.' + sess.uid);
      if (!r.ok) throw new Error('NickelRun lezen gaf ' + r.status);
      const rows = await r.json();
      const core = rows[0] && rows[0].data && rows[0].data['loopcoach:v1'] ? JSON.parse(rows[0].data['loopcoach:v1']) : null;
      const all = []; ((core && core.plan && core.plan.weeks) || []).forEach((w) => (w.workouts || []).forEach((x) => all.push(x)));
      const t = today(), done = new Set(((core && core.acts) || []).map((a) => (a.date || a.start || '').slice(0, 10)));
      const tw = all.find((x) => x.date === t), next = all.filter((x) => x.date > t).sort((a, b) => a.date.localeCompare(b.date))[0];
      ext.run = core ? { today: tw, next, doneToday: done.has(t), race: all.find((x) => x.type === 'race') } : null;
    } catch (e) { ext.run = null; ext.runErr = e.message; }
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
      ext.sport = evs;
    } catch (e) { ext.sport = null; ext.sportErr = e.message; }
    render();
  }

  /* ---------- weergave ---------- */
  let view = localStorage.getItem('mijn:view') || 'vandaag';
  const sub = { huis: 'keuze', lijsten: 'aankoop', room: '' };
  const TITLES = { vandaag: 'Vandaag', huis: 'Huis', lijsten: 'Lijsten', docs: 'Documenten', meer: 'Meer' };

  function render() {
    if (!sess) return;
    $('#title').textContent = TITLES[view];
    $$('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.v === view));
    $('#btnAdd').hidden = view === 'meer';
    const v = $('#view');
    v.innerHTML = ({ vandaag: vVandaag, huis: vHuis, lijsten: vLijsten, docs: vDocs, meer: vMeer })[view]();
    bindView(v);
  }
  const sec = (title, right) => `<div class="sec"><h2>${title}</h2>${right || ''}</div>`;
  const row = (o) => `<div class="row${o.done ? ' done' : ''}" ${o.id ? `data-open="${o.id}"` : ''} ${o.href ? `data-href="${esc(o.href)}"` : ''}>${o.check !== undefined ? `<button class="check${o.check ? ' on' : ''}" data-toggle="${o.id}" aria-label="Afvinken">${o.check ? '✓' : ''}</button>` : `<div class="ic">${o.ic || '•'}</div>`}<div class="main"><div class="t">${esc(o.t)}</div>${o.s ? `<div class="s">${o.s}</div>` : ''}</div>${o.r ? `<div class="r">${o.r}</div>` : ''}</div>`;

  function vVandaag() {
    const s = settings(), t = today(), h = new Date().getHours();
    let html = `<p class="muted" style="margin:0 0 4px">${h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond'}, ${esc((C.name || 'Célestin'))} · ${new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}</p>`;
    // huis-countdown
    if (s.oplevering) {
      const d = days(t, s.oplevering);
      html += `<div class="card pad hero" data-go="huis"><div class="big">${d > 0 ? d : '🔑'}</div><div><b>${d > 0 ? 'dagen tot de sleutel' : 'Je huis is opgeleverd'}</b><div class="muted small">Buurskamp Wezep · oplevering ${fmt(s.oplevering, { day: 'numeric', month: 'long', year: 'numeric' })}${s.opleveringOnzeker ? ' (verwacht)' : ''}</div></div></div>`;
    } else html += `<div class="card pad" data-sheet="settings"><b>🏠 Wanneer krijg je de sleutel?</b><div class="muted small">Tik om je (verwachte) opleverdatum in te vullen voor de aftelklok.</div></div>`;

    // training
    html += sec('Training', `<a href="https://run.celestintoebast.nl">NickelRun ›</a>`);
    const R = ext.run;
    if (R === undefined) html += `<div class="card"><div class="empty">Laden…</div></div>`;
    else if (!R) html += `<div class="card"><div class="empty">Geen NickelRun-schema gevonden voor ${esc(sess.email || 'dit account')}. Log in met hetzelfde Google-account als in NickelRun (Meer → uitloggen).${ext.runErr ? ' <br><small>(' + esc(ext.runErr) + ')</small>' : ''}</div></div>`;
    else {
      const w = R.today, n = R.next;
      html += `<div class="card">${w ? row({ ic: R.doneToday ? '✅' : '🏃', t: w.title, s: (w.km ? w.km + ' km · ' : '') + (R.doneToday ? 'gedaan' : 'vandaag'), href: 'https://run.celestintoebast.nl' }) : row({ ic: '😌', t: 'Rustdag', s: 'Geen training gepland vandaag', href: 'https://run.celestintoebast.nl' })}${n ? row({ ic: '📅', t: n.title, s: (n.km ? n.km + ' km · ' : '') + rel(n.date), href: 'https://run.celestintoebast.nl' }) : ''}${R.race && R.race.date >= t ? row({ ic: '🏁', t: R.race.title, s: 'nog ' + days(t, R.race.date) + ' dagen', href: 'https://run.celestintoebast.nl' }) : ''}</div>`;
    }

    // te doen
    const todo = [];
    byKind('klus').filter((k) => !k.data.gedaan).forEach((k) => todo.push({ sort: k.data.datum || '9999', html: row({ id: k.id, check: false, t: k.data.titel, s: k.data.datum ? (k.data.datum < t ? '<span class="pill acc">' + rel(k.data.datum) + '</span>' : rel(k.data.datum)) : 'klusje' }) }));
    byKind('optie').filter((o) => o.data.deadline && ['overwegen', 'aangevraagd'].includes(o.data.status) && days(t, o.data.deadline) <= 30).forEach((o) => todo.push({ sort: o.data.deadline, html: row({ id: o.id, ic: '⏳', t: 'Kopersoptie: ' + o.data.titel, s: 'deadline ' + rel(o.data.deadline), r: eur(o.data.prijs) }) }));
    byKind('document').filter((d) => d.data.garantieTot && days(t, d.data.garantieTot) <= 60 && days(t, d.data.garantieTot) >= -7).forEach((d) => todo.push({ sort: d.data.garantieTot, html: row({ id: d.id, ic: '🛡️', t: 'Garantie: ' + d.data.titel, s: 'loopt af ' + rel(d.data.garantieTot) }) }));
    todo.sort((a, b) => a.sort.localeCompare(b.sort));
    html += sec('Te doen', `<button data-add="klus">+ Klusje</button>`);
    html += `<div class="card">${todo.length ? todo.slice(0, 8).map((x) => x.html).join('') : '<div class="empty">Niets dringends. 👌</div>'}</div>`;

    // sport
    html += sec('Sport deze week', `<a href="https://sport.celestintoebast.nl">Sportagenda ›</a>`);
    const S = ext.sport;
    if (S === undefined) html += `<div class="card"><div class="empty">Laden…</div></div>`;
    else if (!S) html += `<div class="card"><div class="empty">Sportagenda niet bereikbaar${ext.sportErr ? ' (' + esc(ext.sportErr) + ')' : ''}.</div></div>`;
    else {
      const wk = S.filter((e) => e.d - new Date() < 7 * 864e5).slice(0, 6);
      html += `<div class="card">${wk.length ? wk.map((e) => { const p = /^(\S+)\s(.*)$/.exec(e.t) || [0, '•', e.t]; return row({ ic: p[1], t: p[2], s: e.allDay ? e.d.toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' }) : e.d.toLocaleString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }); }).join('') : '<div class="empty">Deze week niets op het programma.' + (S[0] ? ' Volgende: ' + esc(S[0].t) + ', ' + S[0].d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }) + '.' : '') + '</div>'}</div>`;
    }
    html += sec('Apps') + appsGrid();
    return html;
  }
  function appsGrid() {
    const s = settings();
    const apps = [['🏃', 'NickelRun', 'Training', 'https://run.celestintoebast.nl'], ['🏆', 'Sport', 'Agenda', 'https://sport.celestintoebast.nl'], ['📈', 'Cockpit', 'Werk · SEO', 'https://cockpit.celestintoebast.nl'], ['🏠', 'Thuis', 'Energie · lampen', C.thuisUrl]];
    if (s.homedna) apps.push(['📁', 'HomeDNA', 'Woningdossier', s.homedna]);
    return `<div class="grid">${apps.map(([e, n, d, u]) => `<a class="tile" href="${esc(u)}"><div class="e">${e}</div><b>${n}</b><span>${d}</span></a>`).join('')}</div>`;
  }

  function vHuis() {
    const s = settings(), k = sub.huis;
    let html = `<div class="seg"><button data-sub="keuze" class="${k === 'keuze' ? 'on' : ''}">Keuzes per ruimte</button><button data-sub="optie" class="${k === 'optie' ? 'on' : ''}">Kopersopties</button></div>`;
    if (s.homedna) html += `<div class="note">Officiële stukken staan in <a class="lnk" href="${esc(s.homedna)}">HomeDNA ›</a></div>`;
    if (k === 'optie') {
      const op = byKind('optie');
      const sum = (st) => op.filter((o) => st.includes(o.data.status)).reduce((a, o) => a + (+o.data.prijs || 0), 0);
      html += `<div class="card stats" style="margin-top:8px"><div><b>${eur(sum(['akkoord'])) || '€ 0'}</b><span>akkoord</span></div><div><b>${eur(sum(['overwegen', 'aangevraagd'])) || '€ 0'}</b><span>open</span></div><div><b>${op.filter((o) => ['overwegen', 'aangevraagd'].includes(o.data.status) && o.data.deadline).length}</b><span>met deadline</span></div></div>`;
      const order = { overwegen: 0, aangevraagd: 1, akkoord: 2, afgewezen: 3 };
      const list = op.slice().sort((a, b) => (order[a.data.status] - order[b.data.status]) || (a.data.deadline || '9').localeCompare(b.data.deadline || '9'));
      html += sec('Opties & meerwerk', `<button data-add="optie">+ Toevoegen</button>`);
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
    let html = `<div class="seg"><button data-sub="aankoop" class="${k === 'aankoop' ? 'on' : ''}">Aankopen</button><button data-sub="verhuizen" class="${k === 'verhuizen' ? 'on' : ''}">Verhuizen</button><button data-sub="klus" class="${k === 'klus' ? 'on' : ''}">Klusjes</button></div>`;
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
    return sec('Apps') + appsGrid() + sec('Instellingen') + `<div class="card">${row({ ic: '⚙️', t: 'Huis & budget', s: 'Opleverdatum, HomeDNA-link, inrichtingsbudget', href: '#settings' })}${row({ ic: '👤', t: sess.email || 'Ingelogd', s: 'Uitloggen', href: '#logout' })}</div><p class="note">Versie 4 · ingelogd als ${esc(sess.email || '?')}</p><p class="note">Je gegevens staan versleuteld opgeslagen in je eigen Supabase-account, alleen zichtbaar voor jou. NickelRun en de sportagenda worden alleen uitgelezen.</p>`;
  }

  /* ---------- formulieren ---------- */
  const SCHEMA = {
    keuze: { title: 'Keuze', fields: [['titel', 'Wat', 'text', 'bv. Visgraatvloer licht eiken'], ['ruimte', 'Ruimte', ROOMS], ['status', 'Status', KEUZE_ST], ['kosten', 'Kosten (€)', 'number'], ['link', 'Link (winkel, voorbeeld)', 'url'], ['notitie', 'Notitie', 'area']] },
    optie: { title: 'Kopersoptie / meerwerk', fields: [['titel', 'Optie', 'text', 'bv. Extra wandcontactdozen zolder'], ['ruimte', 'Ruimte', ROOMS], ['prijs', 'Prijs (€)', 'number'], ['deadline', 'Deadline beslissen', 'date'], ['status', 'Status', OPTIE_ST], ['notitie', 'Notitie', 'area']] },
    aankoop: { title: 'Aankoop', fields: [['titel', 'Wat', 'text', 'bv. Bank woonkamer'], ['lijst', 'Lijst', ['aankoop', 'verhuizen']], ['ruimte', 'Ruimte', [''].concat(ROOMS)], ['budget', 'Budget (€)', 'number'], ['betaald', 'Betaald (€)', 'number'], ['wanneer', 'Wanneer', 'date'], ['link', 'Link', 'url'], ['gedaan', 'Gekocht / geregeld', 'check']] },
    klus: { title: 'Klusje', fields: [['titel', 'Wat', 'text', 'bv. Bouwbegeleider mailen over loze leidingen'], ['datum', 'Wanneer', 'date'], ['gedaan', 'Gedaan', 'check']] },
    document: { title: 'Document', fields: [['titel', 'Naam', 'text', 'bv. Plattegrond begane grond'], ['type', 'Soort', DOC_TYPES], ['ruimte', 'Ruimte', [''].concat(ROOMS)], ['garantieTot', 'Garantie t/m (optioneel)', 'date'], ['url', 'Of een link (bv. HomeDNA)', 'url'], ['notitie', 'Notitie', 'area']] },
  };
  function field([k, label, type, ph], val) {
    const v = val == null ? '' : val;
    if (Array.isArray(type)) return `<label class="f"><span>${label}</span><select name="${k}">${type.map((o) => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(o || '—')}</option>`).join('')}</select></label>`;
    if (type === 'area') return `<label class="f"><span>${label}</span><textarea name="${k}">${esc(v)}</textarea></label>`;
    if (type === 'check') return `<label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="${k}" ${v ? 'checked' : ''} style="width:22px;height:22px"><span style="margin:0;color:var(--ink)">${label}</span></label>`;
    return `<label class="f"><span>${label}</span><input name="${k}" type="${type}" ${type === 'number' ? 'inputmode="decimal" step="0.01"' : ''} value="${esc(v)}" placeholder="${esc(ph || '')}" ${k === 'titel' ? 'required' : ''}></label>`;
  }
  function openSheet(html) { $('#sheet').innerHTML = '<div class="grab"></div>' + html; $('#sheet').hidden = false; $('#sheetBg').hidden = false; }
  function closeSheet() { $('#sheet').hidden = true; $('#sheetBg').hidden = true; }
  $('#sheetBg').onclick = closeSheet;

  function editItem(kind, item, preset) {
    const sc = SCHEMA[kind], d = Object.assign({}, preset || {}, item ? item.data : {});
    let extra = '';
    if (kind === 'document') extra = item && d.path ? `<div class="card" style="margin-bottom:12px">${row({ ic: '📄', t: d.bestand || 'Bestand', s: 'Tik om te openen', href: '#doc:' + d.path })}</div>` : `<label class="f"><span>Bestand (pdf, foto…)</span><input type="file" name="file" accept="application/pdf,image/*,.doc,.docx,.xls,.xlsx"></label>`;
    if (kind === 'document' && item && d.url) extra += `<p><a class="lnk" href="${esc(d.url)}" target="_blank" rel="noopener">Link openen ›</a></p>`;
    openSheet(`<h3>${item ? sc.title : 'Nieuw: ' + sc.title.toLowerCase()}</h3><form id="frm">${extra}${sc.fields.map((f) => field(f, d[f[0]] != null ? d[f[0]] : (Array.isArray(f[2]) ? (f[0] === 'ruimte' && sub.room ? sub.room : f[2][0]) : ''))).join('')}<div class="acts">${item ? '<button type="button" class="btn danger" id="btnDel">Verwijderen</button>' : ''}<button class="btn primary">Opslaan</button></div></form>`);
    $$('[data-href]', $('#sheet')).forEach((el) => el.onclick = () => openDoc(el.dataset.href.slice(5)).catch((e) => toast(e.message)));
    $('#frm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target), data = Object.assign({}, item ? item.data : {});
      sc.fields.forEach(([k, , t]) => { if (t === 'check') data[k] = fd.get(k) === 'on'; else if (t === 'number') data[k] = fd.get(k) === '' ? null : Number(String(fd.get(k)).replace(',', '.')); else data[k] = String(fd.get(k) || '').trim(); });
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
  function editSettings() {
    const s = settings(), it = byKind('instelling')[0];
    openSheet(`<h3>Huis & budget</h3><form id="frm"><label class="f"><span>(Verwachte) opleverdatum</span><input type="date" name="oplevering" value="${esc(s.oplevering || '')}"></label><label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="opleveringOnzeker" ${s.opleveringOnzeker !== false ? 'checked' : ''} style="width:22px;height:22px"><span style="margin:0;color:var(--ink)">Datum is nog een verwachting</span></label><label class="f"><span>HomeDNA-link (web of app)</span><input type="url" name="homedna" value="${esc(s.homedna || '')}" placeholder="https://…"></label><label class="f"><span>Totaalbudget inrichting (€)</span><input type="number" inputmode="decimal" name="budget" value="${esc(s.budget || '')}"></label><div class="acts"><button class="btn primary">Opslaan</button></div></form>`);
    $('#frm').onsubmit = async (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      const data = { oplevering: fd.get('oplevering') || '', opleveringOnzeker: fd.get('opleveringOnzeker') === 'on', homedna: String(fd.get('homedna') || '').trim(), budget: fd.get('budget') ? Number(fd.get('budget')) : null };
      try { await save('instelling', data, it && it.id); closeSheet(); toast('Opgeslagen'); } catch (err) { toast(err.message); }
    };
  }

  function bindView(v) {
    $$('[data-sub]', v).forEach((b) => b.onclick = () => { sub[view] = b.dataset.sub; render(); });
    $$('[data-room]', v).forEach((b) => b.onclick = () => { sub.room = b.dataset.room; render(); });
    $$('[data-go]', v).forEach((b) => b.onclick = () => go(b.dataset.go));
    $$('[data-sheet="settings"]', v).forEach((b) => b.onclick = editSettings);
    $$('[data-add]', v).forEach((b) => b.onclick = (e) => { e.stopPropagation(); editItem(b.dataset.add); });
    $$('[data-toggle]', v).forEach((b) => b.onclick = async (e) => {
      e.stopPropagation(); const it = items.find((i) => i.id === b.dataset.toggle); if (!it) return;
      b.classList.toggle('on'); try { await save(it.kind, Object.assign({}, it.data, { gedaan: !it.data.gedaan }), it.id); } catch (err) { toast(err.message); render(); }
    });
    $$('[data-open]', v).forEach((el) => el.onclick = () => { const it = items.find((i) => i.id === el.dataset.open); if (it) editItem(it.kind, it); });
    $$('[data-href]', v).forEach((el) => el.onclick = () => {
      const h = el.dataset.href;
      if (h === '#settings') editSettings(); else if (h === '#logout') logout(); else location.href = h;
    });
  }
  function go(v) { view = v; localStorage.setItem('mijn:view', v); window.scrollTo(0, 0); render(); }
  $$('#tabbar button').forEach((b) => b.onclick = () => go(b.dataset.v));
  $('#btnAdd').onclick = () => {
    if (view === 'huis') editItem(sub.huis); else if (view === 'lijsten') editItem(sub.lijsten === 'klus' ? 'klus' : 'aankoop', null, { lijst: sub.lijsten === 'verhuizen' ? 'verhuizen' : 'aankoop' }); else if (view === 'docs') editItem('document'); else editItem('klus');
  };
  $('#btnGoogle').onclick = login;

  function showLogin() { $('#shell').hidden = true; $('#login').hidden = false; }
  async function start() {
    $('#login').hidden = true; $('#shell').hidden = false;
    try { await loadAll(); } catch (e) { toast(e.message); }
    loadRun(); loadSport();
  }

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  takeHash(); loadSess();
  if (sess) start(); else showLogin();
})();

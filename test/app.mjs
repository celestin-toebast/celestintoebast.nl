// node test/app.mjs [map-voor-plaatjes]: Stip op een nagebootste iPhone, met verzonnen gegevens en zonder echte verbindingen
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const WORTEL = join(dirname(fileURLToPath(import.meta.url)), '..'), UIT = process.argv[2];
if (UIT) await mkdir(UIT, { recursive: true });
const SOORT = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/json' };
let netUit = false, traag = 0; const gevraagd = [];
const server = createServer(async (q, a) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  gevraagd.push(p); if (netUit) return q.socket.destroy(); if (traag) await new Promise((k) => setTimeout(k, traag));
  try { a.writeHead(200, { 'Content-Type': SOORT[extname(p)] || 'application/octet-stream' }); a.end(await readFile(join(WORTEL, p))); } catch { a.writeHead(404); a.end(); }
}).listen(0);
const BASIS = `http://localhost:${server.address().port}/`;
const NU = Date.parse('2026-12-30T08:00:00+01:00');
const jwt = 'x.' + Buffer.from(JSON.stringify({ sub: 'u1', email: 'test@example.com' })).toString('base64url') + '.x';
const run = { plan: { weeks: [{ workouts: [{ date: '2026-12-30', type: 'easy', km: 8 }, { date: '2026-12-31', type: 'tempo', km: 10 }, { date: '2027-01-02', type: 'long', km: 16 }] }] }, acts: [{ start: 1798000000, dist: 10000, dur: 3100 }] };
const BOOS = '<img src=x onerror="window.gehackt=1">';
const ics = ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:a', 'SUMMARY:Tandarts', 'LOCATION:' + BOOS, 'DTSTART:20261230T093000Z', 'DTEND:20261230T100000Z', 'END:VEVENT', 'BEGIN:VEVENT', 'UID:b', 'SUMMARY:Vakantie', 'DTSTART;VALUE=DATE:20261224', 'DTEND;VALUE=DATE:20270104', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
const uren = Array.from({ length: 72 }, (_, i) => new Date(Date.UTC(2026, 11, 30, i)).toISOString().slice(0, 16));
const weer = { current: { temperature_2m: 4, weather_code: 3, wind_speed_10m: 12 }, hourly: { time: uren, precipitation_probability: uren.map(() => 20), precipitation: uren.map(() => 0), temperature_2m: uren.map(() => 5), wind_speed_10m: uren.map(() => 10) }, daily: { time: ['2026-12-30', '2026-12-31', '2027-01-01'], weather_code: [3, 3, 3], temperature_2m_max: [6, 6, 6], temperature_2m_min: [2, 2, 2], precipitation_probability_max: [20, 20, 20], sunrise: ['2026-12-30T08:45'], sunset: ['2026-12-30T16:35'] } };

async function nieuw(browser, { verlopen = false, sw = 'block' } = {}) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', serviceWorkers: sw });
  const S = { items: [{ id: 'i1', kind: 'instelling', data: { agendas: [{ naam: 'Privé', url: 'https://agenda.test/a.ics' }], oplevering: '2027-12-01', snelToken: 'a'.repeat(48), sportGemeld: ['oud'] }, updated_at: '' }, { id: 'k1', kind: 'klus', data: { titel: 'Lamp ophangen', datum: '2026-12-30', gedaan: false }, updated_at: '' }], uit: false, vernieuwd: 0, fout: [], patch: null, oudeFunctie: false, wacht: 0 };
  await ctx.route((u) => u.hostname !== 'localhost', async (r) => {
    const u = new URL(r.request().url()), m = r.request().method(), js = (b, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: JSON.stringify(b) });
    if (m === 'OPTIONS') return js({}); if (S.uit) return r.abort('internetdisconnected'); if (S.wacht) await new Promise((k) => setTimeout(k, S.wacht));
    if (u.pathname.includes('/auth/v1/token')) { S.vernieuwd++; await new Promise((k) => setTimeout(k, 50)); return js({ access_token: jwt, refresh_token: 'r' + S.vernieuwd, expires_in: 3600 }); }
    if (u.pathname.includes('/mijn_items')) {
      if (m === 'PATCH') { const id = u.searchParams.get('id').slice(3), it = S.items.find((x) => x.id === id); if (!it) return js([]); it.data = S.patch = r.request().postDataJSON().data; return js([it]); }
      return js(S.items);
    }
    if (u.pathname.includes('/nr_data')) return js([{ data: { 'loopcoach:v1': JSON.stringify(run) } }]);
    if (u.searchParams.get('a') === 'ics') return S.oudeFunctie ? r.fulfill({ status: 200, contentType: 'text/calendar', headers: { 'access-control-allow-origin': '*' }, body: ics }) : js([{ t: 'Tandarts', loc: BOOS, d: '2026-12-30T09:30:00Z', e: '2026-12-30T10:00:00Z', allDay: false }, { t: 'Vakantie', loc: '', d: '2026-12-23T23:00:00Z', e: '2027-01-03T23:00:00Z', allDay: true }]);
    if (u.searchParams.get('a')) return js({ fout: 'geen toegang' }, 403);
    if (u.hostname.includes('open-meteo')) return js(weer);
    if (u.hostname.includes('sport')) return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: 'BEGIN:VEVENT\r\nSUMMARY:⚽ Feyenoord – Ajax\r\nDTSTART:20261231T190000Z\r\nEND:VEVENT' });
    return js({}, 404);
  });
  const p = await ctx.newPage(); await p.clock.install({ time: NU });
  p.on('pageerror', (e) => S.fout.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && /Content Security|Uncaught/.test(m.text())) S.fout.push(m.text()); });
  await ctx.addInitScript(([s]) => { if (!localStorage.getItem('klaar')) { localStorage.setItem('mijn:sess', s); localStorage.setItem('klaar', '1'); } }, [JSON.stringify({ access: jwt, refresh: 'r0', exp: verlopen ? NU - 1 : NU + 36e5, uid: 'u1', email: 'test@example.com' })]);
  return { ctx, p, S, foto: (n) => UIT && p.screenshot({ path: join(UIT, n + '.png') }) };
}
const zien = async (p, tekst) => p.waitForFunction((t) => document.querySelector('#view').textContent.includes(t), tekst, { timeout: 8000 });
const toetsen = {
  async 'start, agenda en veiligheid'(b) {
    for (const oud of [false, true]) {
      const { p, S, ctx, foto } = await nieuw(b); S.oudeFunctie = oud; await p.goto(BASIS); await zien(p, 'Tandarts'); await zien(p, 't/m zo 3 jan'); await zien(p, 'Rustige duurloop'); await foto('vandaag');
      await p.click('[data-v=agenda]'); await zien(p, 'onerror'); await foto('agenda');
      assert.equal(await p.evaluate(() => window.gehackt), undefined); assert.equal(await p.locator('#view img[src=x]').count(), 0); assert.deepEqual(S.fout, []);
      for (const v of ['huis', 'lijsten', 'meer']) { await p.click(`[data-v=${v}]`); await foto(v); } assert.deepEqual(S.fout, []); await ctx.close();
    }
  },
  async 'één keer vernieuwen van de sessie'(b) { const { p, S, ctx } = await nieuw(b, { verlopen: true }); await p.goto(BASIS); await zien(p, 'Tandarts'); await zien(p, 'Feyenoord'); assert.equal(S.vernieuwd, 1); await ctx.close(); },
  async 'vraag typen terwijl er gegevens binnenkomen'(b) {
    const { p, S, ctx } = await nieuw(b); S.wacht = 1200; await p.goto(BASIS); await p.click('#askQ'); await p.keyboard.type('plan mijn'); await p.waitForTimeout(2000);
    assert.equal(await p.inputValue('#askQ'), 'plan mijn'); assert.equal(await p.evaluate(() => document.activeElement.id), 'askQ');
    await p.evaluate(() => document.activeElement.blur()); await p.clock.runFor(300); await zien(p, 'Tandarts'); assert.equal(await p.inputValue('#askQ'), 'plan mijn'); await ctx.close();
  },
  async 'zonder verbinding en de volgende dag'(b) {
    const { p, S, ctx, foto } = await nieuw(b); await p.goto(BASIS); await zien(p, 'Feyenoord'); await zien(p, 'Tandarts');
    S.uit = true; await p.reload(); await zien(p, 'Tandarts'); await zien(p, 'Rustige duurloop'); await zien(p, 'Lamp ophangen'); await foto('offline');
    assert.match(await p.textContent('#toast'), /verbinding/); await p.click('[data-v=vandaag]'); await p.waitForTimeout(300); assert.doesNotMatch(await p.textContent('#toast'), /Bijgewerkt/);
    S.uit = false; await p.clock.setSystemTime(NU + 864e5); S.items.push({ id: 'k2', kind: 'klus', data: { titel: 'Nieuw via Siri', gedaan: false } });
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await zien(p, 'Nieuw via Siri'); await zien(p, 'Tempoloop');
    assert.ok(!(await p.textContent('.brief')).includes('Tandarts')); await ctx.close();
  },
  async 'instellingen opslaan en verwijderd item'(b) {
    const { p, S, ctx, foto } = await nieuw(b); await p.goto(BASIS); await zien(p, 'Tandarts'); S.items[0].data = { ...S.items[0].data, sportGemeld: ['nieuw'] };
    await p.click('[data-v=meer]'); await p.click('[data-href="#settings"]'); await foto('instellingen'); await p.fill('[name=budget]', '1234'); await p.click('#frm button.btn.primary:not([type])');
    await p.waitForFunction(() => document.querySelector('#sheet').hidden); assert.equal(S.patch.budget, 1234); assert.deepEqual(S.patch.sportGemeld, ['nieuw']); assert.equal(S.patch.snelToken.length, 48); assert.equal(S.patch.agendas.length, 1);
    await p.click('[data-v=vandaag]'); S.items = S.items.filter((x) => x.id !== 'k1'); await p.click('[data-toggle=k1]'); await p.waitForFunction(() => /verwijderd/.test(document.querySelector('#toast').textContent));
    await p.waitForFunction(() => !document.querySelector('[data-toggle=k1]')); assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('mijn:cache')).every(Boolean))); assert.deepEqual(S.fout, []); await ctx.close();
  },
  async 'opslag: offline en traag starten'(b) {
    const { p, S, ctx } = await nieuw(b, { sw: 'allow' }); await p.goto(BASIS); await zien(p, 'Tandarts');
    await p.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise((k) => navigator.serviceWorker.addEventListener('controllerchange', k, { once: true })); });
    netUit = true; await p.reload(); await p.waitForSelector('#shell:not([hidden]) .stiprij'); await p.waitForSelector('.stipvak canvas'); assert.deepEqual(S.fout, []);
    assert.equal(await p.evaluate(() => fetch('/bestaat-niet.js').then((r) => r.status, () => 'fout')), 'fout');
    netUit = false; traag = 6000; const t = Date.now(); await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('#shell:not([hidden]) .stiprij'); const d = Date.now() - t; traag = 0; assert.ok(d < 5000, 'traag net: ' + d + ' ms'); console.log('   start bij traag net: ' + d + ' ms'); await ctx.close();
  },
  async 'spel start nog'(b) {
    const { p, S, ctx, foto } = await nieuw(b); await p.goto(BASIS); await zien(p, 'Tandarts'); await p.click('[data-spel=plein]'); await p.waitForSelector('.plein canvas', { timeout: 60000 }); await p.waitForTimeout(1500); await foto('plein'); assert.deepEqual(S.fout, []); await ctx.close();
  },
};
const b = await chromium.launch(); let mis = 0;
for (const [naam, f] of Object.entries(toetsen)) { if (process.argv[3] && !naam.includes(process.argv[3])) continue; try { await f(b); console.log('goed  ' + naam); } catch (e) { mis++; netUit = false; traag = 0; console.log('MIS   ' + naam + '\n' + String(e.stack).slice(0, 900)); } }
await b.close(); server.close(); process.exit(mis ? 1 : 0);

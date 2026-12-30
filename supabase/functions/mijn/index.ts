// Supabase Edge Function "mijn" voor celestintoebast.nl
//  ?a=ics&url=...   (met login)  haalt een agenda-ICS op die in je eigen instellingen staat (omzeilt CORS)
//  ?a=feed&t=TOKEN  (zonder login) privé agenda-feed met je herinneringen, klusjes en deadlines, met meldingen
//  ?a=ochtend[&test=1] ochtendmelding via de Home Assistant-app (cron 07:00) · ?a=snel POST via Siri met snelToken
//  ?a=idee          (met login, alleen OWNER_EMAIL) POST {tekst}: zet een idee als los bestand in Inbox/ van de Obsidian-kluis. Via Siri: ?a=snel met "idee …"
//                   Secrets: KLUIS_TOKEN (GitHub-sleutel, alleen Contents van de kluis), KLUIS_REPO (eigenaar/naam)
//   ?a=teampas    (met login, alleen OWNER_EMAIL) pasje van 10 minuten waarmee Stip zelf het blok "Team" uit het portaal haalt (api/stip.php).
//                   Rechtstreeks, want de hosting van het portaal laat Supabase niet binnen. Niets bewaard.
//                   Secrets: PORTAAL_TOKEN (eigen sleutel uit het portaal), PORTAAL_URL (adres van het overzicht)
//  ?a=widget&t=…    iPhone-widget (Scriptable), alleen lezen
//  ?a=thuis[&kort=1] (met login: OWNER_EMAIL of THUIS_EMAILS) Home Assistant: ruimtes, lampen, scènes, energie per uur/dag, verbruik per apparaat
//                   POST: {entity, actie|helderheid|kleur} · {scene} · {alles:"uit"} · {groep:"buiten", aan}
//                   Secrets: THUIS_AAN=1 (anders staat dit uit), HA_URL, HA_TOKEN (lang geldig token), OWNER_EMAIL, optioneel THUIS_EMAILS
// Deploy met "Verify JWT" UIT: de functie controleert zelf de login of het geheime token.
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
function secretKey(): string {
  // Eerst de nieuwe geheime sleutel (sb_secret_…); de oude service_role-sleutel kan uitgeschakeld zijn.
  try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); const v = Object.values(j)[0]; if (v) return String(v); } catch { /* */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}
const SR = secretKey();
const admin = createClient(SB_URL, SR, { auth: { persistSession: false } });
// Zoek de eigenaar bij een geheim token: alle instelling-rijen ophalen en in code vergelijken (betrouwbaarder dan een JSON-filter).
async function zoekToken(veld: string, t: string): Promise<{ data: { user_id: string }[] }> {
  const { data, error } = await admin.from("mijn_items").select("user_id, data").eq("kind", "instelling");
  if (error) console.error("zoekToken", error.message);
  const r = (data || []).find((x: any) => x?.data?.[veld] && String(x.data[veld]) === t);
  return { data: r ? [{ user_id: r.user_id }] : [] };
}
const ORIGINS = ["https://celestintoebast.nl", "https://www.celestintoebast.nl"];

function cors(req: Request) {
  const o = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
}
const esc = (s: unknown) => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const d8 = (s: string) => s.slice(0, 10).replace(/-/g, "");
const addDay = (s: string) => { const d = new Date(s.slice(0, 10) + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10).replace(/-/g, ""); };
const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");


const HA_URL = (Deno.env.get("HA_URL") || "").replace(/\/$/, "");
const HA_TOKEN = Deno.env.get("HA_TOKEN") || "";
// Tijdelijk uit (23-12-2026) tot het eigen huis in Wezep: geen lampen, energie en zon-seintje. Weer aan: secret THUIS_AAN op 1 (en thuisAan in config.js).
// Ochtend-, week- en sportmelding gaan wel door: die gebruiken Home Assistant alleen om de melding op de iPhone te krijgen.
const THUIS_AAN = Deno.env.get("THUIS_AAN") === "1" && !!HA_URL && !!HA_TOKEN;
const OWNER = (Deno.env.get("OWNER_EMAIL") || "celestintoebast@gmail.com").toLowerCase();
// Extra mensen die alleen Thuis mogen zien en bedienen (komma-gescheiden e-mails), bv. pa en ma
const THUIS_EMAILS = (Deno.env.get("THUIS_EMAILS") || "").toLowerCase().split(/[,\s]+/).filter(Boolean);
const LAMPNAAM = /verlicht|lamp|spot|led|twilight|heineken|hooiberg|celestin/i;
const GEEN_LAMP = /stroom|thermostaat|plug|dartbord|weiland/i;
const BUITEN = /buiten|oprit/i;
const P1 = { af: "sensor.p1_meter_energieafname", terug: "sensor.p1_meter_energieteruglevering", gas: "sensor.gas_meter_gas", w: "sensor.p1_meter_vermogen" };

async function ha(path: string, init: RequestInit = {}) {
  const r = await fetch(HA_URL + path, { ...init, headers: { Authorization: "Bearer " + HA_TOKEN, "Content-Type": "application/json" }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error("Home Assistant gaf " + r.status);
  return r.json();
}
const dienst = (domein: string, actie: string, data: Record<string, unknown>) => ha(`/api/services/${domein}/${actie}`, { method: "POST", body: JSON.stringify(data) });

// Eén websocket-sessie met Home Assistant: meerdere opdrachten na elkaar
async function haSessie<T>(werk: (call: (msg: Record<string, unknown>) => Promise<any>) => Promise<T>): Promise<T> {
  const ws = new WebSocket(HA_URL.replace(/^http/, "ws") + "/api/websocket");
  let id = 0;
  const wacht = new Map<number, { ok: (v: any) => void; nee: (e: Error) => void }>();
  const klaar = new Promise<void>((ok, nee) => {
    const t = setTimeout(() => nee(new Error("Home Assistant reageert niet")), 12000);
    ws.onmessage = (e) => {
      const m = JSON.parse(String(e.data));
      if (m.type === "auth_required") ws.send(JSON.stringify({ type: "auth", access_token: HA_TOKEN }));
      else if (m.type === "auth_ok") { clearTimeout(t); ok(); }
      else if (m.type === "auth_invalid") { clearTimeout(t); nee(new Error("Home Assistant-sleutel ongeldig")); }
      else if (m.type === "result" && wacht.has(m.id)) { const w = wacht.get(m.id)!; wacht.delete(m.id); m.success ? w.ok(m.result) : w.nee(new Error(m.error?.message || "fout")); }
    };
    ws.onerror = () => { clearTimeout(t); nee(new Error("Home Assistant niet bereikbaar")); };
  });
  await klaar;
  const call = (msg: Record<string, unknown>) => new Promise<any>((ok, nee) => {
    const n = ++id; wacht.set(n, { ok, nee }); ws.send(JSON.stringify({ id: n, ...msg }));
    setTimeout(() => { if (wacht.has(n)) { wacht.delete(n); nee(new Error("time-out")); } }, 12000);
  });
  try { return await werk(call); } finally { try { ws.close(); } catch { /* */ } }
}

function amsMiddernacht(dagenTerug = 0) {
  const now = new Date();
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  const offH = (now.getUTCHours() - Number(g("hour")) + 24) % 24; // 23 (winter) of 22 (zomer)
  const d = new Date(`${g("year")}-${g("month")}-${g("day")}T00:00:00Z`);
  return new Date(d.getTime() + (offH === 0 ? 0 : offH - 24) * 3600e3 - dagenTerug * 864e5);
}
const tijd = (v: unknown) => new Date(typeof v === "number" ? v : String(v)).toISOString();
const r2 = (v: number | null | undefined, n = 2) => v == null || !isFinite(v) ? null : Math.round(v * 10 ** n) / 10 ** n;

// "Verlichting oprit Verlichting oprit" (apparaat + kanaal met dezelfde naam) -> "Verlichting oprit"
function schoon(n: string) {
  const w = n.trim().split(/\s+/);
  if (w.length % 2 === 0) { const h = w.length / 2; if (w.slice(0, h).join(" ").toLowerCase() === w.slice(h).join(" ").toLowerCase()) return w.slice(0, h).join(" "); }
  return n.trim();
}
function isLamp(id: string, naam: string) {
  if (id.startsWith("light.")) return !GEEN_LAMP.test(naam);
  return LAMPNAAM.test(naam) && !GEEN_LAMP.test(naam);
}

// kort = alleen apparaten (snel); anders ook grafieken en verbruik per apparaat
async function thuis(kort = false) {
  return await haSessie(async (call) => {
    const [states, areas, devices, entities] = await Promise.all([
      call({ type: "get_states" }), call({ type: "config/area_registry/list" }),
      call({ type: "config/device_registry/list" }), call({ type: "config/entity_registry/list" }),
    ]);
    const areaNaam = new Map<string, string>((areas as any[]).map((a) => [a.area_id, a.name]));
    const dev = new Map<string, any>((devices as any[]).map((d) => [d.id, d]));
    const reg = new Map<string, any>((entities as any[]).map((e) => [e.entity_id, e]));
    const st = (id: string) => (states as any[]).find((x) => x.entity_id === id);
    const num = (id: string) => { const v = parseFloat(st(id)?.state); return isFinite(v) ? v : null; };

    const ruimteVan = (id: string) => {
      const e = reg.get(id); const d = e?.device_id ? dev.get(e.device_id) : null;
      return areaNaam.get(e?.area_id || d?.area_id || "") || "Overig";
    };
    const zichtbaar = (x: any) => {
      const e = reg.get(x.entity_id);
      if (e && (e.hidden_by || e.disabled_by || e.entity_category)) return false;
      if (!["on", "off"].includes(x.state)) return false;
      const naam = x.attributes?.friendly_name || "";
      if (/segment \d+$/i.test(naam) || x.attributes?.is_hue_group) return false;
      return x.entity_id.startsWith("light.") || x.entity_id.startsWith("switch.");
    };
    const items = (states as any[]).filter(zichtbaar).map((x) => {
      const naam = schoon(x.attributes?.friendly_name || x.entity_id);
      const modes: string[] = x.attributes?.supported_color_modes || [];
      const kleur = modes.some((m) => ["hs", "xy", "rgb", "rgbw", "rgbww"].includes(m));
      const kelvin = kleur || modes.includes("color_temp");
      const dimbaar = x.entity_id.startsWith("light.") && (kelvin || modes.includes("brightness"));
      const b = x.attributes?.brightness;
      return {
        id: x.entity_id, naam, ruimte: ruimteVan(x.entity_id), aan: x.state === "on", lamp: isLamp(x.entity_id, naam),
        dimbaar, kleur, kelvin, helderheid: x.state === "on" && typeof b === "number" ? Math.round(b / 2.55) : null,
      };
    });
    const ruimteMap = new Map<string, any[]>();
    for (const it of items) { if (!ruimteMap.has(it.ruimte)) ruimteMap.set(it.ruimte, []); ruimteMap.get(it.ruimte)!.push(it); }
    const ruimtes = [...ruimteMap.entries()].map(([naam, lijst]) => ({ naam, items: lijst.sort((a, b) => Number(b.lamp) - Number(a.lamp) || a.naam.localeCompare(b.naam)) }))
      .sort((a, b) => (a.naam === "Overig" ? 1 : 0) - (b.naam === "Overig" ? 1 : 0) || a.naam.localeCompare(b.naam));
    const scenes = (states as any[]).filter((x) => x.entity_id.startsWith("scene.") && !reg.get(x.entity_id)?.hidden_by)
      .map((x) => ({ id: x.entity_id, naam: x.attributes?.name || x.attributes?.friendly_name || x.entity_id, ruimte: x.attributes?.group_name || ruimteVan(x.entity_id) }))
      .sort((a, b) => a.naam.localeCompare(b.naam));

    const uit: Record<string, unknown> = {
      tijd: new Date().toISOString(), vermogen: num(P1.w), ruimtes, scenes,
      lampen: items.map((i) => ({ id: i.id, naam: i.naam, aan: i.aan, lamp: i.lamp })),
    };
    if (kort) return uit;

    // energie uit de statistieken (betrouwbaar en klein)
    const nu = new Date().toISOString(), m0 = amsMiddernacht(0), m6 = amsMiddernacht(6);
    const shelly = (states as any[]).filter((x) => x.attributes?.device_class === "energy" && x.attributes?.state_class && !Object.values(P1).includes(x.entity_id) && !/^sensor\.(p1_meter|gas_meter)/.test(x.entity_id)).map((x) => x.entity_id);
    const stat = (start: Date, period: string, ids: string[]) => ids.length ? call({ type: "recorder/statistics_during_period", start_time: start.toISOString(), end_time: nu, statistic_ids: ids, period, types: ["change"] }).catch(() => ({})) : Promise.resolve({});
    const mStart = (() => { const d = amsMiddernacht(0); const dag = Number(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", day: "numeric" }).format(new Date())); return new Date(d.getTime() - (dag - 1) * 864e5); })();
    const jaarTerug = new Date(mStart.getTime() - 365 * 864e5);
    const [uur, dag, dev0, mnd, devM] = await Promise.all([stat(m0, "hour", [P1.af, P1.terug, P1.gas]), stat(m6, "day", [P1.af, P1.terug, P1.gas]), stat(m0, "day", shelly), stat(jaarTerug, "month", [P1.af, P1.terug, P1.gas]), stat(mStart, "month", shelly)]);
    const reeks = (o: any, id: string) => ((o?.[id] || []) as any[]).map((r) => ({ t: tijd(r.start), v: r2(r.change, 3) ?? 0 }));
    const samen = (o: any) => { const af = reeks(o, P1.af), te = reeks(o, P1.terug), ga = reeks(o, P1.gas); return af.map((x, i) => ({ t: x.t, af: x.v, terug: te.find((y) => y.t === x.t)?.v ?? te[i]?.v ?? 0, gas: ga.find((y) => y.t === x.t)?.v ?? 0 })); };
    uit.uren = samen(uur); uit.week = samen(dag); uit.maanden = samen(mnd);
    const som = (a: any[], k: string) => r2(a.reduce((s, x) => s + (x[k] || 0), 0), 2);
    uit.vandaag = { afname: som(uit.uren as any[], "af"), teruglevering: som(uit.uren as any[], "terug"), gas: som(uit.uren as any[], "gas") };
    uit.apparaten = shelly.map((id) => {
      const naam = (() => { const e = reg.get(id); const d = e?.device_id ? dev.get(e.device_id) : null; return d?.name_by_user || d?.name || st(id)?.attributes?.friendly_name || id; })();
      const kwh = ((dev0 as any)[id] || []).reduce((s: number, r: any) => s + (r.change || 0), 0);
      return { naam, kwh: r2(kwh, 3) ?? 0 };
    }).filter((x) => x.kwh >= 0.005).sort((a, b) => b.kwh - a.kwh);
    uit.apparatenMaand = shelly.map((id) => {
      const e = reg.get(id); const d = e?.device_id ? dev.get(e.device_id) : null;
      const kwh = ((devM as any)[id] || []).reduce((s: number, r: any) => s + (r.change || 0), 0);
      return { naam: d?.name_by_user || d?.name || id, kwh: r2(kwh, 2) ?? 0 };
    }).filter((x) => x.kwh >= 0.01).sort((a, b) => b.kwh - a.kwh);
    return uit;
  });
}


// ---------- Ochtendmelding (via Home Assistant-app) ----------
const WMO: Record<number, string> = { 0: "zonnig", 1: "vooral zonnig", 2: "half bewolkt", 3: "bewolkt", 45: "mist", 48: "mist", 51: "motregen", 53: "motregen", 55: "motregen", 56: "ijzel", 57: "ijzel", 61: "regen", 63: "regen", 65: "zware regen", 66: "ijzel", 67: "ijzel", 71: "sneeuw", 73: "sneeuw", 75: "sneeuw", 77: "sneeuw", 80: "buien", 81: "buien", 82: "zware buien", 85: "sneeuwbuien", 86: "sneeuwbuien", 95: "onweer", 96: "onweer", 99: "onweer" };
const amsDatum = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam" }).format(d);
const amsUur = (d = new Date()) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", hour: "2-digit", hourCycle: "h23" }).format(d));
function looptijden(s: any, datum: string) {
  const dow = new Date(datum + "T12:00:00Z").getUTCDay();
  const vak = s.vakantieVan && s.vakantieTot && datum >= s.vakantieVan && datum <= s.vakantieTot;
  return (dow === 0 || dow === 6 || vak) ? [8, 20] : [17, 21];
}
function besteUur(w: any, datum: string, s: any) {
  const [van, tot] = looptijden(s, datum); const H = w?.hourly; if (!H) return null;
  let best: any = null; const vroegst = datum === amsDatum() ? amsUur() : 0;   // een uur dat al voorbij is, is geen beste moment
  H.time.forEach((t: string, i: number) => {
    if (!t.startsWith(datum)) return; const uur = Number(t.slice(11, 13)); if (uur < van || uur > tot || uur < vroegst) return;
    const score = (H.precipitation_probability[i] || 0) + (H.precipitation[i] || 0) * 30 + Math.max(0, (H.wind_speed_10m[i] || 0) - 15) * 1.5 + ((H.temperature_2m[i] ?? 5) < 0 ? 10 : 0);
    if (!best || score < best.score) best = { uur, score, kans: H.precipitation_probability[i], temp: H.temperature_2m[i], wind: H.wind_speed_10m[i] };
  });
  return best;
}
// De code tussen <ics> en </ics> komt uit stip/ics.js (zelfde als in de app). Niet hier aanpassen: `node supabase/bouw.mjs`.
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
const AMS = "Europe/Amsterdam";
// Afspraken op één dag. Loopt iets al langer en duurt het nog zeker tot de middag, dan is het "hele dag".
function icsVandaag(txt: string, datum: string) {
  const van = icsMoment(Date.parse(datum + "T00:00:00Z"), AMS), tot = icsMoment(Date.parse(plusDag(datum, 1) + "T00:00:00Z"), AMS);
  return icsLees(txt, new Date(van), new Date(tot), AMS)
    .filter((e: any) => +e.d >= van || +e.e >= van + 12 * 3600e3)
    .map((e: any) => ({ tijd: e.allDay || +e.d < van ? "hele dag" : new Intl.DateTimeFormat("nl-NL", { timeZone: AMS, hour: "2-digit", minute: "2-digit" }).format(e.d), t: e.t as string }))
    .sort((a: any, b: any) => a.tijd.localeCompare(b.tijd));
}
// Alle agenda's uit de instellingen tegelijk ophalen. Eén kapotte agenda houdt de rest niet tegen.
async function agendaTeksten(s: any, ms = 8000): Promise<{ teksten: string[]; mis: number }> {
  const l = (s.agendas || []) as { url: string }[];
  const uit = await Promise.all(l.map(async (a) => { try { return await haalIcs(a.url, ms); } catch { return null; } }));
  return { teksten: uit.filter((x): x is string => x !== null), mis: uit.filter((x) => x === null).length };
}
async function haalIcs(adres: string, ms: number) {
  const u = new URL(String(adres).replace(/^webcal:/i, "https:"));
  if (u.protocol !== "https:") throw new Error("alleen https");
  const r = await fetch(u, { headers: { "User-Agent": "Mijn/1.0" }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error("agenda gaf " + r.status);
  return await r.text();
}
async function ochtendTekst(userId: string) {
  const s = await settingsFor(userId);
  const datum = amsDatum(), regels: string[] = [];
  const lat = s.lat || 52.48, lon = s.lon || 6.06;
  let w: any = null;
  try { w = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&hourly=precipitation_probability,precipitation,temperature_2m,wind_speed_10m&timezone=Europe%2FAmsterdam&forecast_days=2`, { signal: AbortSignal.timeout(8000) })).json(); } catch { /* */ }
  if (w?.daily) regels.push(`${WMO[w.daily.weather_code[0]] || "weer"}, ${Math.round(w.daily.temperature_2m_min[0])}–${Math.round(w.daily.temperature_2m_max[0])}°, regenkans ${w.daily.precipitation_probability_max[0]}%`);
  // training uit NickelRun
  try {
    const { data } = await admin.from("nr_data").select("data").eq("user_id", userId).limit(1);
    const lc = data?.[0]?.data?.["loopcoach:v1"]; const core = lc ? JSON.parse(lc) : null;
    const all: any[] = []; (core?.plan?.weeks || []).forEach((wk: any) => (wk.workouts || []).forEach((x: any) => all.push(x)));
    const t = all.find((x) => x.date === datum);
    const SOORT: Record<string, string> = { fartlek: "Fartlek", easy: "Rustige duurloop", long: "Lange duurloop", tempo: "Tempoloop", interval: "Intervaltraining", recovery: "Herstelloop", race: "Wedstrijd" };
    if (t) {
      const b = besteUur(w, datum, s);
      regels.push(`🏃 ${t.title || SOORT[t.type] || "Training"}${t.km ? " " + t.km + " km" : ""}${b ? ` · beste moment ${String(b.uur).padStart(2, "0")}:00 (${b.kans ?? 0}% regen)` : ""}`);
    }
  } catch { /* */ }
  // agenda
  try {
    const { teksten, mis } = await agendaTeksten(s), items = teksten.flatMap((x) => icsVandaag(x, datum));
    items.sort((a, b) => a.tijd.localeCompare(b.tijd));
    if (items.length) regels.push("📅 " + items.slice(0, 3).map((x) => `${x.tijd} ${x.t}`).join(" · ") + (items.length > 3 ? ` (+${items.length - 3})` : ""));
    else if (!mis) regels.push("📅 Niets in je agenda");
    if (mis) regels.push("📅 Let op: niet al je agenda's waren bereikbaar");
  } catch { /* */ }
  // herinneringen vandaag
  try {
    const { data } = await admin.from("mijn_items").select("data").eq("user_id", userId).eq("kind", "herinnering");
    const her = (data || []).map((x: any) => x.data).filter((d: any) => !d.gedaan && d.wanneer && amsDatum(new Date(d.wanneer)) === datum);
    if (her.length) regels.push("🔔 " + her.map((d: any) => d.titel).join(" · "));
  } catch { /* */ }
  // lampen die nog branden
  try {
    if (THUIS_AAN) {
      const st: any[] = await ha("/api/states");
      const aan = st.filter((x) => x.state === "on" && (x.entity_id.startsWith("light.") || x.entity_id.startsWith("switch.")) && isLamp(x.entity_id, x.attributes?.friendly_name || "") && !x.attributes?.is_hue_group && !/segment \d+$/i.test(x.attributes?.friendly_name || ""));
      if (aan.length) regels.push(`💡 ${aan.length} lamp${aan.length > 1 ? "en" : ""} aan: ${aan.slice(0, 3).map((x) => schoon(x.attributes.friendly_name)).join(", ")}${aan.length > 3 ? "…" : ""}`);
    }
  } catch { /* */ }
  return { titel: "Goedemorgen ☀️", tekst: regels.join("\n"), s };
}
async function stuurOchtend(userId: string, forceer: boolean) {
  const { titel, tekst, s } = await ochtendTekst(userId);
  const datum = amsDatum();
  if (!forceer && s.ochtendGestuurd === datum) return { overgeslagen: true };
  await dienst("notify", "mobile_app_iphone_van_celestin", { title: titel, message: tekst, data: { url: "https://celestintoebast.nl/", group: "mijn-ochtend" } });
  const { data: inst } = await admin.from("mijn_items").select("id,data").eq("user_id", userId).eq("kind", "instelling").limit(1);
  if (inst?.[0]) await admin.from("mijn_items").update({ data: { ...inst[0].data, ochtendGestuurd: datum } }).eq("id", inst[0].id);
  return { verstuurd: true, ...(forceer ? { tekst } : {}) };   // zonder login nooit de inhoud teruggeven
}
let eigenaar: string | null = null;   // verandert nooit, dus één keer opzoeken per start
async function ownerId() {
  for (let page = 1; !eigenaar && page <= 20; page++) {
    const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    eigenaar = data?.users?.find((u) => (u.email || "").toLowerCase() === OWNER)?.id || null;
    if (!data?.users || data.users.length < 200) break;
  }
  return eigenaar;
}


// Gesproken zin -> soort, titel en tijd. Bv. "herinner me morgen om 9 uur aan de container"
function amsNaarIso(y: number, m: number, d: number, h: number, mi: number) {
  const guess = new Date(Date.UTC(y, m - 1, d, h, mi));
  const off = (Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", hour: "2-digit", hourCycle: "h23" }).format(guess)) - guess.getUTCHours() + 24) % 24;
  return new Date(guess.getTime() - off * 3600e3).toISOString();
}
// ---- Ideeën naar de Obsidian-kluis (los bestand in Inbox/, via GitHub) ----
const KLUIS_TOKEN = (Deno.env.get("KLUIS_TOKEN") || "").trim();
const KLUIS_REPO = (Deno.env.get("KLUIS_REPO") || "").trim();
const IDEE = /^(?:(?:ik heb )?(?:een |nieuw )?idee)(?![\p{L}\p{N}])[\s:,.\-]*/iu;
// Geeft de tekst van het idee terug, of null als de zin niet met "idee" begint
function ideeLees(tekst: string, soortIn?: string): string | null {
  const t = tekst.trim();
  if (!IDEE.test(t)) return soortIn === "idee" ? t : null;
  const r = t.replace(IDEE, "").trim();
  return r ? r.charAt(0).toUpperCase() + r.slice(1) : "";
}
function ideeBestand(tekst: string, nu = new Date()) {
  const P = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(nu);
  const g = (x: string) => P.find((p) => p.type === x)!.value;
  const datum = `${g("year")}-${g("month")}-${g("day")}`;
  const regel = tekst.split("\n")[0].replace(/\s+/g, " ").trim();
  let titel = regel;
  if (titel.length > 60) titel = titel.slice(0, 60).replace(/\s+\S*$/, "") + "…";
  // Alleen letters, cijfers, spatie en streepje: veilig voor Windows, Obsidian-links en de GitHub-URL
  const naam = titel.replace(/[^\p{L}\p{N} \-]/gu, "").replace(/\s+/g, " ").trim() || "idee";
  return {
    pad: `Inbox/${datum} ${g("hour")}${g("minute")}${g("second")} ${naam}.md`,
    inhoud: `---\ndatum: ${datum}\ntijd: "${g("hour")}:${g("minute")}"\nbron: Stip\nstatus: nieuw\ntags: [idee]\n---\n# ${titel}\n\n${tekst.trim()}\n\nVia [[Stip]]\n`,
  };
}
async function ideeNaarKluis(tekst: string): Promise<{ ok: boolean; fout?: string }> {
  if (!KLUIS_TOKEN || !KLUIS_REPO) return { ok: false, fout: "kluis niet ingesteld" };
  const { pad, inhoud } = ideeBestand(tekst);
  let bin = ""; for (const b of new TextEncoder().encode(inhoud)) bin += String.fromCharCode(b);
  try {
    const r = await fetch(`https://api.github.com/repos/${KLUIS_REPO}/contents/${pad.split("/").map(encodeURIComponent).join("/")}`, {
      method: "PUT",
      headers: { Authorization: "Bearer " + KLUIS_TOKEN, Accept: "application/vnd.github+json", "User-Agent": "stip", "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Idee via Stip", content: btoa(bin) }),
      signal: AbortSignal.timeout(10000),
    });
    if (r.ok) return { ok: true };
    console.error("kluis", r.status);
    return { ok: false, fout: r.status === 401 ? "GitHub-sleutel verlopen of fout" : "GitHub gaf " + r.status };
  } catch { return { ok: false, fout: "GitHub niet bereikbaar" }; }
}
// <siri>
const DAGEN = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const TELWOORD: Record<string, number> = { een: 1, "één": 1, twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, zeven: 7, acht: 8, negen: 9, tien: 10, elf: 11, twaalf: 12, kwart: 15, vijftien: 15, twintig: 20 };
const GETAL = "(\\d{1,3}|" + Object.keys(TELWOORD).join("|") + ")";
const naarGetal = (x: string) => /^\d/.test(x) ? Number(x) : TELWOORD[x.toLowerCase()];
const DEEL: Record<string, number> = { ochtend: 8, morgen: 8, middag: 13, avond: 19 };
// Haalt dag en tijd uit een gesproken zin. dag = aantal dagen vanaf vandaag, straks = aantal minuten vanaf nu.
function tijdUitZin(zin: string, nuDag: { y: number; m: number; d: number; uur: number; min: number }, alleenDag = false) {
  let t = " " + zin + " ", dag: number | null = null, deel = "", uur: number | null = null, min = 0, straks: number | null = null;
  const pak = (re: string) => { const m = new RegExp("(?<![\\p{L}\\d])" + re + "(?![\\p{L}\\d])", "iu").exec(t); if (m) t = t.slice(0, m.index) + " " + t.slice(m.index + m[0].length); return m; };
  const basis = Date.UTC(nuDag.y, nuDag.m - 1, nuDag.d), dow = new Date(basis).getUTCDay();
  let m: RegExpExecArray | null;
  if (!alleenDag) {
    if (pak("over (?:een )?half ?uur")) straks = 30;
    else if (pak("over (?:een )?kwartier")) straks = 15;
    else if (pak("over anderhalf uur")) straks = 90;
    else if ((m = pak(`over ${GETAL} (minuten|minuut|min|uur|uren)`))) straks = naarGetal(m[1]) * (/^u/i.test(m[2]) ? 60 : 1);
  }
  if (straks === null) {
    if ((m = pak(`over ${GETAL} (dagen|dag|weken|week)`))) dag = naarGetal(m[1]) * (/^w/i.test(m[2]) ? 7 : 1);
    else if ((m = pak(`(?:op )?(\\d{1,2}) (${MAANDEN.join("|")})(?: (20\\d\\d))?`))) {
      const mnd = MAANDEN.indexOf(m[2].toLowerCase()); let w = Date.UTC(m[3] ? Number(m[3]) : nuDag.y, mnd, Number(m[1]));
      if (!m[3] && w < basis) w = Date.UTC(nuDag.y + 1, mnd, Number(m[1]));
      dag = Math.round((w - basis) / 864e5); if (dag < 0) dag = null;
    } else if ((m = pak(`(?:op )?(volgende week )(?:op )?(${DAGEN.join("|")})(ochtend|middag|avond)?`))) {
      dag = 7 - ((dow + 6) % 7) + ((DAGEN.indexOf(m[2].toLowerCase()) + 6) % 7); deel = m[3] || "";
    } else if ((m = pak(`(?:op )?(?:(?:aanstaande|komende|volgende) )?(${DAGEN.join("|")})(ochtend|middag|avond)?`))) {
      dag = (DAGEN.indexOf(m[1].toLowerCase()) - dow + 7) % 7 || 7; deel = m[2] || "";
      if (pak("volgende week")) dag = 7 - ((dow + 6) % 7) + ((DAGEN.indexOf(m[1].toLowerCase()) + 6) % 7);
    } else if (pak("volgende week")) dag = 7;
    else if ((m = pak("overmorgen(ochtend|middag|avond)?"))) { dag = 2; deel = m[1] || ""; }
    else if ((m = pak("morgen ?(ochtend|vroeg|middag|avond)?"))) { dag = 1; deel = (m[1] || "").toLowerCase() === "vroeg" ? "ochtend" : m[1] || ""; }
    else if (pak("vandaag")) dag = 0;
    else if ((m = pak("van(ochtend|morgen|middag|avond)"))) { dag = 0; deel = m[1]; }
  }
  if (straks === null && !alleenDag) {
    if (!deel && (m = pak("(?:'s|’s|in de) (ochtend|morgen|middag|avond)s?"))) deel = m[1];
    let kaal = true;   // zonder voorloopnul of dubbele punt kan 3 uur ook 's middags zijn
    if ((m = pak(`(?:om |rond |tegen )?${GETAL} (voor|over) (half )?${GETAL}(?: uur)?`))) { uur = naarGetal(m[4]); min = (m[3] ? -30 : 0) + (m[2].toLowerCase() === "voor" ? -1 : 1) * naarGetal(m[1]); }
    else if ((m = pak(`(?:om |rond |tegen )?half ${GETAL}(?: uur)?`))) { uur = naarGetal(m[1]); min = -30; }
    else if ((m = pak("(?:om |rond |tegen )(\\d{1,2})[:.](\\d{2})(?: ?uur| ?u)?") || pak("(\\d{1,2}):(\\d{2})(?: ?uur| ?u)?"))) { uur = Number(m[1]); min = Number(m[2]); kaal = !m[1].startsWith("0"); }
    else if ((m = pak(`(?:om|rond|tegen) ${GETAL}(?: ?uur| ?u)?(?: (\\d{2}))?`)) || (dag !== null && (m = pak(`${GETAL} ?(?:uur|u)(?: (\\d{2}))?`)))) { uur = naarGetal(m[1]); min = Number(m[2] || 0); kaal = !m[1].startsWith("0"); }
    if (uur !== null && (uur > 24 || Math.abs(min) > 59)) return { rest: zin, dag, deel: "", uur: null as number | null, min: 0, straks };
    if (uur !== null) {
      let tot = uur * 60 + min; const d = deel.toLowerCase();
      if (tot < 720 && (d === "avond" || (d === "middag" && tot < 420))) tot += 720;
      else if (d === "avond" && tot >= 720 && tot < 780) tot += 720;                 // vanavond om 12 uur = middernacht
      else if (kaal && !d && tot > 0 && tot < 420) tot += 720;                    // "om 3 uur" is bijna altijd 's middags
      else if (kaal && !d && dag === null && tot < 720 && tot <= nuDag.uur * 60 + nuDag.min && tot + 720 > nuDag.uur * 60 + nuDag.min) tot += 720;   // om 8 uur, gezegd om 14 uur: vanavond
      uur = Math.floor(tot / 60); min = tot % 60;
    } else if (deel) uur = DEEL[deel.toLowerCase()];
  }
  return { rest: t.replace(/\s+/g, " ").trim(), dag, deel, uur, min, straks };
}
function snelLees(tekst: string, soortIn?: string, wanneerIn?: string, nu = new Date()) {
  let t = tekst.trim().replace(/\s+/g, " ");
  let soort = ["notitie", "klus", "herinnering", "aankoop"].includes(String(soortIn)) ? String(soortIn) : "";
  const weg = (re: RegExp) => { t = t.replace(re, "").trim(); };
  if (!soort || soort === "herinnering") {
    if (/^(herinner( me| mij)?|herinnering|reminder)\b/i.test(t)) { soort = "herinnering"; weg(/^(herinner( me| mij)?|herinnering|reminder)( er ?aan)?\b[:,]?/i); }
    else if (soort) { /* gekozen in de widget */ }
    else if (/^(klus(je)?|taak|to ?do)\b/i.test(t)) { soort = "klus"; weg(/^(klus(je)?|taak|to ?do)\b[:,]?/i); }
    else if (/^(kopen|koop|boodschap(pen)?|bestellen)\b/i.test(t)) { soort = "aankoop"; weg(/^(kopen|koop|boodschap(pen)?|bestellen)\b[:,]?/i); }
    else if (/^(notitie|noteer|onthoud)\b/i.test(t)) { soort = "notitie"; weg(/^(notitie|noteer|onthoud)\b[:,]?/i); }
  }
  const P = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(nu);
  const g = (x: string) => Number(P.find((p) => p.type === x)!.value);
  const vandaag = { y: g("year"), m: g("month"), d: g("day"), uur: g("hour"), min: g("minute") };
  // Een notitie of aankoop houdt zijn hele tekst; bij een klusje telt alleen de dag
  const T = soort === "notitie" || soort === "aankoop" ? null : tijdUitZin(t, vandaag, soort === "klus");
  if (T) {
    const kaal = T.rest.replace(/^(?:(?:er ?)?aan|om|dat|te|op)\s+/i, "").replace(/^[\s:,]+|[\s,.]+$/g, "").replace(/\s+(?:aan|om|op)$/i, "").trim();
    if (kaal) t = kaal;
  }
  const heeftTijd = !!T && (T.uur !== null || T.straks !== null || T.dag !== null);
  if (soort === "") { soort = heeftTijd ? "herinnering" : "notitie"; }
  const titel = t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
  const data: Record<string, unknown> = { titel: titel.slice(0, 120), via: "Siri" };
  if (soort === "notitie") data.tekst = titel;
  if (soort === "aankoop") data.lijst = "aankoop";
  const opDag = (n: number, u: number, mi: number) => { const b = new Date(Date.UTC(vandaag.y, vandaag.m - 1, vandaag.d + n)); return amsNaarIso(b.getUTCFullYear(), b.getUTCMonth() + 1, b.getUTCDate(), u, mi); };
  if (soort === "herinnering") {
    if (wanneerIn && !isNaN(+new Date(wanneerIn))) data.wanneer = new Date(wanneerIn).toISOString();
    else if (T && T.straks !== null) data.wanneer = new Date(nu.getTime() + T.straks * 60e3).toISOString();
    else if (T && (T.uur !== null || T.dag)) {
      let iso = opDag(T.dag || 0, T.uur ?? 9, T.uur === null ? 0 : T.min);
      if (!T.dag && new Date(iso) <= nu) iso = T.dag === 0 ? new Date(nu.getTime() + 3600e3).toISOString() : opDag(1, T.uur ?? 9, T.min);   // "vanmiddag" gezegd om 16 uur: over een uur
      data.wanneer = iso;
    } else data.wanneer = new Date(nu.getTime() + 3600e3).toISOString();
  }
  if (soort === "klus" && T && T.dag !== null) data.datum = new Date(Date.UTC(vandaag.y, vandaag.m - 1, vandaag.d + T.dag)).toISOString().slice(0, 10);
  return { soort, titel, data };
}
// </siri>

// ---- Zondag-weekoverzicht en zon-seintje ----
async function zetInstelling(userId: string, patch: Record<string, unknown>) {
  const { data: inst } = await admin.from("mijn_items").select("id,data").eq("user_id", userId).eq("kind", "instelling").limit(1);
  if (inst?.[0]) await admin.from("mijn_items").update({ data: { ...inst[0].data, ...patch } }).eq("id", inst[0].id);
}
const plusDag = (s: string, n: number) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dagKort = (s: string) => new Date(s + "T12:00:00Z").toLocaleDateString("nl-NL", { weekday: "short", timeZone: "UTC" }).replace(".", "");
const kwh = (n: number) => (Math.round(n * 10) / 10).toLocaleString("nl-NL");
function actDatum(a: any) {
  const d = a && (a.date ?? a.start ?? a.startTime);
  if (typeof d === "number") return amsDatum(new Date(d < 1e12 ? d * 1000 : d));
  return d ? String(d).slice(0, 10) : "";
}
async function weekTekst(userId: string) {
  const s = await settingsFor(userId), vandaag = amsDatum();
  const dow = (new Date(vandaag + "T12:00:00Z").getUTCDay() + 6) % 7; // 0 = maandag
  const ma = plusDag(vandaag, -dow), zo = plusDag(ma, 6), volgMa = plusDag(ma, 7), volgZo = plusDag(ma, 13);
  const regels: string[] = [];
  const SOORT: Record<string, string> = { fartlek: "fartlek", easy: "rustige duurloop", long: "lange duurloop", tempo: "tempoloop", interval: "intervallen", recovery: "herstelloop", race: "wedstrijd" };
  try {
    const { data } = await admin.from("nr_data").select("data").eq("user_id", userId).limit(1);
    const lc = data?.[0]?.data?.["loopcoach:v1"]; const core = lc ? JSON.parse(lc) : null;
    const all: any[] = []; (core?.plan?.weeks || []).forEach((wk: any) => (wk.workouts || []).forEach((x: any) => all.push(x)));
    const gepland = all.filter((x) => x.date >= ma && x.date <= zo);
    const gedaan = (core?.acts || []).filter((a: any) => { const d = actDatum(a); return d >= ma && d <= zo; });
    const km = gedaan.reduce((t: number, a: any) => t + (Number(a.dist) || 0) / 1000, 0);   // NickelRun bewaart meters
    if (gepland.length || gedaan.length) regels.push(`🏃 ${gedaan.length} van ${gepland.length} trainingen gedaan${km ? ` · ${kwh(km)} km` : ""}`);
    const straks = all.filter((x) => x.date >= volgMa && x.date <= volgZo).sort((a, b) => a.date.localeCompare(b.date));
    if (straks.length) regels.push("➡️ Volgende week: " + straks.map((x) => `${dagKort(x.date)} ${x.title || SOORT[x.type] || "training"}${x.km ? " " + x.km + " km" : ""}`).join(" · "));
  } catch { /* */ }
  try {
    if (THUIS_AAN) {
      const t: any = await thuis(false);
      const wk = (t.week || []) as any[];
      const af = wk.reduce((a, r) => a + (r.af || 0), 0), te = wk.reduce((a, r) => a + (r.terug || 0), 0), ga = wk.reduce((a, r) => a + (r.gas || 0), 0);
      const ps = Number(s.prijsStroom) || 0.27, pt = Number(s.prijsTerug) || 0.08, pg = Number(s.prijsGas) || 1.30;
      const eur = af * ps - te * pt + ga * pg;
      regels.push(`⚡ Energie 7 dagen: ${kwh(af)} kWh, ${kwh(te)} terug, ${kwh(ga)} m³ gas ≈ €${Math.round(eur)}${s.prijsStroom ? "" : " (schatting)"}`);
    }
  } catch { /* */ }
  try {
    const { data } = await admin.from("mijn_items").select("kind,data").eq("user_id", userId).in("kind", ["klus", "herinnering"]);
    const klus = (data || []).filter((x: any) => x.kind === "klus" && !x.data?.gedaan).length;
    const her = (data || []).filter((x: any) => x.kind === "herinnering" && !x.data?.gedaan && x.data?.wanneer && amsDatum(new Date(x.data.wanneer)) >= volgMa && amsDatum(new Date(x.data.wanneer)) <= volgZo).length;
    if (klus || her) regels.push(`✅ ${klus} open klusje${klus === 1 ? "" : "s"}${her ? ` · ${her} herinnering${her === 1 ? "" : "en"} volgende week` : ""}`);
  } catch { /* */ }
  try {
    let n = 0; const eerste: string[] = [];
    const { teksten, mis } = await agendaTeksten(s);
    for (let i = 0; i < 7; i++) { const dd = plusDag(volgMa, i); for (const txt of teksten) { const it = icsVandaag(txt, dd); n += it.length; it.forEach((x) => eerste.length < 3 && eerste.push(`${dagKort(dd)} ${x.t}`)); } }
    if (mis) regels.push("📅 Let op: niet al je agenda's waren bereikbaar");
    if (n || !mis) regels.push(n ? `📅 ${n} afspra${n === 1 ? "ak" : "ken"} volgende week: ${eerste.join(" · ")}${n > 3 ? "…" : ""}` : "📅 Nog niets gepland volgende week");
  } catch { /* */ }
  return { titel: "Je week in Stip", tekst: regels.join("\n") || "Rustige week.", s };
}
async function stuurWeek(userId: string, forceer: boolean) {
  const { titel, tekst, s } = await weekTekst(userId); const datum = amsDatum();
  if (!forceer && s.weekGestuurd === datum) return { overgeslagen: true };
  await dienst("notify", "mobile_app_iphone_van_celestin", { title: titel, message: tekst, data: { url: "https://celestintoebast.nl/", group: "stip-week" } });
  if (!forceer) await zetInstelling(userId, { weekGestuurd: datum });
  return { verstuurd: true, ...(forceer ? { tekst } : {}) };   // zonder login nooit de inhoud teruggeven
}
const ZON_W = 1500; // zoveel watt teruglevering of meer
async function zonCheck(userId: string, forceer: boolean) {
  if (!THUIS_AAN) return { uit: true };
  const s = await settingsFor(userId), datum = amsDatum(), uur = amsUur();
  if (!forceer && (uur < 9 || uur >= 17)) return { buiten: true };
  if (!forceer && s.zonGestuurd === datum) return { alGestuurd: true };
  const st: any = await ha(`/api/states/${P1.w}`); const w = Number(st?.state);
  if (!isFinite(w)) return { geenMeting: true };
  const terug = -w;
  if (!forceer && terug < ZON_W) { if (s.zonSinds) await zetInstelling(userId, { zonSinds: null }); return { terug }; }
  // twee metingen op rij (15 min) boven de grens voorkomt een seintje bij één zonnige minuut
  if (!forceer && !s.zonSinds) { await zetInstelling(userId, { zonSinds: Date.now() }); return { eersteMeting: terug }; }
  const kw = (terug / 1000).toLocaleString("nl-NL", { maximumFractionDigits: 1 });
  const bericht = terug >= ZON_W ? `Je levert nu ${kw} kW terug. Goed moment voor de wasmachine, vaatwasser of het opladen.` : `Test: zo ziet het seintje eruit. Nu ${terug > 0 ? kw + " kW terug" : "geen teruglevering"}; het echte seintje komt vanaf 1,5 kW.`;
  await dienst("notify", "mobile_app_iphone_van_celestin", { title: "☀️ Zon over", message: bericht, data: { url: "https://celestintoebast.nl/", group: "stip-zon" } });
  if (!forceer) await zetInstelling(userId, { zonGestuurd: datum, zonSinds: null });
  return { verstuurd: true, terug };
}
// ---- Sport-seintjes: een uur vooraf. Feyenoord, F1, MotoGP + toppers in Premier League en Champions League ----
const SPORT_RAW = "https://raw.githubusercontent.com/celestin-toebast/sportagenda/main/feeds/";
const PL_TOP = ["Arsenal", "Chelsea", "Liverpool", "Man City", "Man Utd", "Spurs", "Newcastle", "Aston Villa"];
const CL_TOP = /real madrid|barcelona|bayern|paris|psg|man(chester)? ?city|liverpool|arsenal|chelsea|inter\b|internazionale|milan|juventus|dortmund|atl[eé]tico/i;
type SportEv = { uid: string; t: string; ms: number };
function icsEvents(txt: string): SportEv[] {
  return txt.split("BEGIN:VEVENT").slice(1).map((b) => {
    const g = (k: string) => (b.match(new RegExp("^" + k + "[^:\\r\\n]*:(.*)$", "m")) || [])[1]?.trim() || "";
    const m = g("DTSTART").match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
    return { uid: g("UID"), t: g("SUMMARY").replace(/\\,/g, ",").replace(/\\;/g, ";"), ms: m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : 0 };
  }).filter((e) => e.ms);
}
async function sportLijst(): Promise<SportEv[]> {
  const uit: SportEv[] = [];
  const haal = async (u: string) => { try { const r = await fetch(u, { signal: AbortSignal.timeout(8000) }); return r.ok ? await r.text() : ""; } catch { return ""; } };
  // Feyenoord, F1, MotoGP (wel kwalificatie, geen vrije trainingen of Spaanse/Duitse topduels)
  uit.push(...icsEvents(await haal(SPORT_RAW + "alles.ics")).filter((e) => /^(⚽(?!⭐)|🏎|🏍)/u.test(e.t) && !/training/i.test(e.t)));
  // Premier League: alleen als twee grote clubs tegen elkaar spelen
  uit.push(...icsEvents(await haal(SPORT_RAW + "premier-league.ics")).filter((e) => {
    const m = e.t.replace(/^⚽ PL /, "").replace(/\s*\(.*$/, "").split(" – ").map((x) => x.trim());
    return m.length === 2 && PL_TOP.includes(m[0]) && PL_TOP.includes(m[1]);
  }).map((e) => ({ ...e, t: e.t.replace(/^⚽ PL /, "⚽ Premier League: ") })));
  // Champions League: toppers (fixturedownload.com)
  const nu = new Date(), y = nu.getUTCMonth() >= 6 ? nu.getUTCFullYear() : nu.getUTCFullYear() - 1;
  try {
    const cl: any[] = JSON.parse(await haal(`https://fixturedownload.com/feed/json/champions-league-${y}`) || "[]");
    for (const m of cl) {
      const h = String(m.HomeTeam || ""), a = String(m.AwayTeam || "");
      if (!CL_TOP.test(h) || !CL_TOP.test(a)) continue;
      const ms = Date.parse(String(m.DateUtc || "").replace(" ", "T").replace(/Z?$/, "Z"));
      if (isFinite(ms)) uit.push({ uid: `cl-${y}-${m.MatchNumber}`, t: `⚽ Champions League: ${h} – ${a}`, ms });
    }
  } catch { /* */ }
  return uit;
}
async function sportCheck(userId: string, forceer: boolean) {
  const s = await settingsFor(userId);
  const nu = Date.now(), gemeld: string[] = Array.isArray(s.sportGemeld) ? s.sportGemeld : [];
  const ev = await sportLijst();
  const binnenkort = ev.filter((e) => forceer ? e.ms > nu : e.ms - nu > 40 * 60e3 && e.ms - nu <= 75 * 60e3 && !gemeld.includes(e.uid)).sort((a, b) => a.ms - b.ms);
  const doel = forceer ? binnenkort.slice(0, 1) : binnenkort;
  for (const e of doel) {
    const tijd = new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit", ...(forceer ? { weekday: "short", day: "numeric", month: "short" } : {}) }).format(new Date(e.ms));
    await dienst("notify", "mobile_app_iphone_van_celestin", { title: forceer ? "Test: zo ziet je sport-seintje eruit" : "Begint over een uur", message: `${e.t} · ${tijd}`, data: { url: "https://sport.celestintoebast.nl/", group: "stip-sport" } });
  }
  if (!forceer && doel.length) await zetInstelling(userId, { sportGemeld: [...gemeld, ...doel.map((e) => e.uid)].slice(-40) });
  return { gemeld: doel.map((e) => e.t), ...(forceer ? { komend: ev.filter((e) => e.ms > nu).sort((a, b) => a.ms - b.ms).slice(0, 8).map((e) => e.t + " " + new Date(e.ms).toISOString()) } : {}) };
}
// ---- Welterusten (Siri): jouw kamer uit + wat er morgen is ----
async function welterusten(userId: string) {
  const s = await settingsFor(userId), morgen = plusDag(amsDatum(), 1), zinnen: string[] = ["Welterusten Célestin."];
  if (THUIS_AAN) try {
    const t: any = await thuis(true);
    const kamer = (t.ruimtes || []).find((r: any) => /celestin/i.test(r.naam));
    const aan = (kamer?.items || []).filter((i: any) => i.aan && i.lamp);
    for (const i of aan) await dienst(i.id.split(".")[0], "turn_off", { entity_id: i.id });
    zinnen.push(aan.length ? "Je kamerlampen zijn uit." : "Je kamer was al donker.");
    const rest = (t.lampen || []).filter((l: any) => l.aan && l.lamp && !aan.some((a: any) => a.id === l.id)).length;
    if (rest) zinnen.push(`Er branden nog ${rest} ${rest === 1 ? "lamp" : "lampen"} in huis.`);
  } catch { zinnen.push("Ik kon de lampen niet bereiken."); }
  try {
    const w: any = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${s.lat || 52.48}&longitude=${s.lon || 6.06}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FAmsterdam&forecast_days=2`, { signal: AbortSignal.timeout(6000) })).json();
    if (w?.daily) zinnen.push(`Morgen ${(WMO[w.daily.weather_code[1]] || "wisselend").toLowerCase()}, ${Math.round(w.daily.temperature_2m_min[1])} tot ${Math.round(w.daily.temperature_2m_max[1])} graden, ${w.daily.precipitation_probability_max[1]} procent kans op regen.`);
  } catch { /* */ }
  try {
    const { teksten, mis } = await agendaTeksten(s), items = teksten.flatMap((x) => icsVandaag(x, morgen));
    items.sort((a, b) => a.tijd.localeCompare(b.tijd));
    zinnen.push(items.length ? "In je agenda: " + items.slice(0, 3).map((x) => (x.tijd === "hele dag" ? "" : "om " + x.tijd + " ") + x.t).join(", ") + "." : mis ? "Je agenda kon ik niet bereiken." : "Je agenda is morgen leeg.");
  } catch { /* */ }
  try {
    const { data } = await admin.from("mijn_items").select("data").eq("user_id", userId).eq("kind", "herinnering");
    const her = (data || []).map((x: any) => x.data).filter((d: any) => !d.gedaan && d.wanneer && amsDatum(new Date(d.wanneer)) === morgen);
    if (her.length) zinnen.push("Niet vergeten: " + her.map((d: any) => d.titel).join(", ") + ".");
  } catch { /* */ }
  return zinnen.join(" ");
}
async function settingsFor(userId: string) {
  const { data } = await admin.from("mijn_items").select("data").eq("user_id", userId).eq("kind", "instelling").limit(1);
  return (data && data[0] && data[0].data) || {};
}

Deno.serve(async (req) => {
  const h = cors(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const q = new URL(req.url).searchParams;
  try {
    if (q.get("a") === "ochtend") {
      // Zonder login: Supabase cron roept dit om 05:00 en 06:00 UTC aan; alleen het uur dat 07:00 in Amsterdam is stuurt (zomer- en wintertijd), hooguit één keer per dag.
      // Met login (eigenaar) en ?test=1: stuur direct een proefmelding.
      const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      let forceer = false;
      if (q.get("test") === "1") {
        const { data: u } = await admin.auth.getUser(jwt);
        if ((u?.user?.email || "").toLowerCase() !== OWNER) return new Response("geen toegang", { status: 403, headers: h });
        forceer = true;
      } else { if (amsUur() !== 7) return new Response("niet om 7 uur", { status: 200, headers: h }); }
      if (!HA_URL || !HA_TOKEN) return new Response("Home Assistant niet ingesteld", { status: 503, headers: h });
      const id = await ownerId(); if (!id) return new Response("geen eigenaar", { status: 404, headers: h });
      return new Response(JSON.stringify(await stuurOchtend(id, forceer)), { headers: { ...h, "Content-Type": "application/json" } });
    }
    if (q.get("a") === "week" || q.get("a") === "zon") {
      // Cron: zondag 19:00 weekoverzicht, elke 15 min zon-check. ?test=1 alleen voor de eigenaar.
      let forceer = false;
      if (q.get("test") === "1") {
        const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
        const { data: u } = await admin.auth.getUser(jwt);
        if ((u?.user?.email || "").toLowerCase() !== OWNER) return new Response("geen toegang", { status: 403, headers: h });
        forceer = true;
      } else if (q.get("a") === "week") {
        const zondag = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", weekday: "short" }).format(new Date()) === "Sun";
        if (!zondag || amsUur() !== 19) return new Response("niet nu", { status: 200, headers: h });
      }
      if (!HA_URL || !HA_TOKEN) return new Response("Home Assistant niet ingesteld", { status: 503, headers: h });
      const id = await ownerId(); if (!id) return new Response("geen eigenaar", { status: 404, headers: h });
      const uit = q.get("a") === "week" ? await stuurWeek(id, forceer) : await zonCheck(id, forceer);
      return new Response(JSON.stringify(uit), { headers: { ...h, "Content-Type": "application/json" } });
    }
    if (q.get("a") === "sport") {
      let forceer = false;
      if (q.get("test") === "1") {
        const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
        const { data: u } = await admin.auth.getUser(jwt);
        if ((u?.user?.email || "").toLowerCase() !== OWNER) return new Response("geen toegang", { status: 403, headers: h });
        forceer = true;
      }
      if (!HA_URL || !HA_TOKEN) return new Response("Home Assistant niet ingesteld", { status: 503, headers: h });
      const id = await ownerId(); if (!id) return new Response("geen eigenaar", { status: 404, headers: h });
      return new Response(JSON.stringify(await sportCheck(id, forceer)), { headers: { ...h, "Content-Type": "application/json" } });
    }
    if (q.get("a") === "nacht") {
      // Siri "welterusten": GET ?a=nacht&t=SLEUTEL (dezelfde sleutel als Zet in Stip). Geeft gesproken tekst terug.
      const t = String(q.get("t") || "").replace(/[^0-9a-f]/gi, "");
      const tp = { "Content-Type": "text/plain; charset=utf-8" };
      if (t.length < 32) return new Response("Onbekende sleutel.", { status: 404, headers: tp });
      const { data: own } = await zoekToken("snelToken", t);
      if (!own?.[0] || own[0].user_id !== await ownerId()) return new Response("Onbekende sleutel.", { status: 404, headers: tp });
      return new Response(await welterusten(own[0].user_id), { headers: tp });
    }
    if (q.get("a") === "idee") {
      // Vanuit de app, met login: alleen de eigenaar
      const js = { ...h, "Content-Type": "application/json" };
      const { data: u } = await admin.auth.getUser((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""));
      if ((u?.user?.email || "").toLowerCase() !== OWNER) return new Response(JSON.stringify({ ok: false, fout: "geen toegang" }), { status: 403, headers: js });
      const b = req.method === "POST" ? await req.json().catch(() => ({})) : {};
      const tekst = String(b.tekst || "").trim().slice(0, 5000);
      if (!tekst) return new Response(JSON.stringify({ ok: false, fout: "leeg idee" }), { status: 400, headers: js });
      const k = await ideeNaarKluis(tekst);
      return new Response(JSON.stringify(k), { status: k.ok ? 200 : 502, headers: js });
    }
    if (q.get("a") === "teampas") {
      // De hosting van het portaal laat Supabase niet binnen: Stip haalt Team zelf op met dit pasje van 10 minuten. De sleutel blijft hier.
      const js = { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" };
      const nee = (status: number, fout: string) => new Response(JSON.stringify({ fout }), { status, headers: js });
      const { data: u } = await admin.auth.getUser((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""));
      if ((u?.user?.email || "").toLowerCase() !== OWNER) return nee(403, "geen toegang");
      const url = (Deno.env.get("PORTAAL_URL") || "").trim(), token = (Deno.env.get("PORTAAL_TOKEN") || "").trim();
      if (!url || !token) return nee(503, "nog niet gekoppeld");
      const enc = new TextEncoder(), hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
      const geheim = hex(await crypto.subtle.digest("SHA-256", enc.encode(token)));   // het portaal bewaart alleen deze sha256
      const k = await crypto.subtle.importKey("raw", enc.encode(geheim), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const tot = Math.floor(Date.now() / 1000) + 600;
      return new Response(JSON.stringify({ url, tot, pas: tot + "." + hex(await crypto.subtle.sign("HMAC", k, enc.encode("stip_team|" + tot))) }), { headers: js });
    }
    if (q.get("a") === "snel") {
      // Siri / Opdrachten. GET ?a=snel&t=SLEUTEL&tekst=... (makkelijkst) of POST {t, tekst, soort?, wanneer?}
      const b = req.method === "POST" ? await req.json().catch(() => ({})) : Object.fromEntries(q.entries());
      const t = String(b.t || "").replace(/[^0-9a-f]/gi, "");
      if (t.length < 32) return new Response("Onbekende sleutel. Kopieer hem opnieuw in Mijn → Instellingen.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      const { data: own } = await zoekToken("snelToken", t);
      if (!own?.[0]) return new Response("Onbekende sleutel. Kopieer hem opnieuw in Mijn → Instellingen.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      const tp = { "Content-Type": "text/plain; charset=utf-8" };
      const idee = ideeLees(String(b.tekst || ""), b.soort);
      if (idee !== null && own[0].user_id === await ownerId()) {   // de kluis is van de eigenaar: een ander account met een eigen sleutel mag er niet in
        if (!idee) return new Response("Ik hoorde geen idee. Zeg: idee, en dan wat je bedacht.", { status: 400, headers: tp });
        const k = await ideeNaarKluis(idee.slice(0, 5000));
        if (k.ok) return new Response("✓ Idee staat in Obsidian: " + idee.slice(0, 120), { headers: tp });
        // Niets kwijtraken: lukt de kluis niet, dan als notitie in Stip bewaren
        const { error: e2 } = await admin.from("mijn_items").insert({ user_id: own[0].user_id, kind: "notitie", data: { titel: ("Idee: " + idee).slice(0, 120), tekst: idee, via: "Siri" } });
        return new Response(e2 ? "Opslaan mislukt" : `Obsidian lukt niet (${k.fout}). Bewaard als notitie in Stip.`, { status: e2 ? 500 : 200, headers: tp });
      }
      const r = snelLees(String(b.tekst || ""), b.soort, b.wanneer);
      if (!r.titel) return new Response("Ik hoorde niets. Probeer het nog eens.", { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      const { error } = await admin.from("mijn_items").insert({ user_id: own[0].user_id, kind: r.soort, data: r.data });
      if (error) return new Response("Opslaan mislukt", { status: 500 });
      const wanneer = r.data.wanneer ? " · " + new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(String(r.data.wanneer))) : "";
      const label: Record<string, string> = { notitie: "Notitie", klus: "Klusje", herinnering: "Herinnering", aankoop: "Aankoop" };
      return new Response(`✓ ${label[r.soort]}: ${r.titel}${wanneer}`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
    if (q.get("a") === "widget") {
      // iPhone-widget (Scriptable): alleen lezen, met je eigen widgetToken uit Instellingen
      const t = q.get("t") || "";
      if (t.length < 32) return new Response("onbekend", { status: 404 });
      const { data: own } = await zoekToken("widgetToken", t);
      if (!own?.[0]) return new Response("onbekend", { status: 404 });
      const uid = own[0].user_id, s = await settingsFor(uid), datum = amsDatum();
      const uit: Record<string, unknown> = { tijd: new Date().toISOString() };
      let w: any = null;
      try { w = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${s.lat || 52.48}&longitude=${s.lon || 6.06}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&hourly=precipitation_probability,precipitation,temperature_2m,wind_speed_10m&timezone=Europe%2FAmsterdam&forecast_days=2`, { signal: AbortSignal.timeout(6000) })).json(); } catch { /* */ }
      if (w?.current) uit.weer = { temp: Math.round(w.current.temperature_2m), tekst: WMO[w.current.weather_code] || "", min: Math.round(w.daily.temperature_2m_min[0]), max: Math.round(w.daily.temperature_2m_max[0]), regen: w.daily.precipitation_probability_max[0] };
      try {
        const { data } = await admin.from("nr_data").select("data").eq("user_id", uid).limit(1);
        const lc = data?.[0]?.data?.["loopcoach:v1"]; const core = lc ? JSON.parse(lc) : null;
        const all: any[] = []; (core?.plan?.weeks || []).forEach((wk: any) => (wk.workouts || []).forEach((x: any) => all.push(x)));
        const SOORT: Record<string, string> = { fartlek: "Fartlek", easy: "Rustige duurloop", long: "Lange duurloop", tempo: "Tempoloop", interval: "Intervaltraining", recovery: "Herstelloop", race: "Wedstrijd" };
        const klaar = (core?.acts || []).some((a: any) => actDatum(a) === datum);   // vandaag al gelopen: toon de volgende
        const tr = all.filter((x) => klaar ? x.date > datum : x.date >= datum).sort((a, b) => a.date.localeCompare(b.date))[0];
        if (tr) { const b = tr.date === datum ? besteUur(w, datum, s) : null; uit.training = { naam: tr.title || SOORT[tr.type] || "Training", km: tr.km || null, datum: tr.date, vandaag: tr.date === datum, beste: b ? String(b.uur).padStart(2, "0") + ":00" : null }; }
      } catch { /* */ }
      try {
        const items = (await agendaTeksten(s, 6000)).teksten.flatMap((x) => icsVandaag(x, datum));
        const nuHM = new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" }).format(new Date());
        uit.agenda = items.sort((a, b) => a.tijd.localeCompare(b.tijd)).filter((x) => x.tijd === "hele dag" || x.tijd >= nuHM).slice(0, 3);
      } catch { /* */ }
      try {
        if (THUIS_AAN && uid === await ownerId()) {
          const st: any[] = await ha("/api/states");
          const aan = st.filter((x) => x.state === "on" && (x.entity_id.startsWith("light.") || x.entity_id.startsWith("switch.")) && isLamp(x.entity_id, x.attributes?.friendly_name || "") && !x.attributes?.is_hue_group && !/segment \d+$/i.test(x.attributes?.friendly_name || ""));
          const v = parseFloat(st.find((x) => x.entity_id === P1.w)?.state);
          uit.thuis = { lampenAan: aan.length, vermogen: isFinite(v) ? Math.round(v) : null };
        }
      } catch { /* */ }
      return new Response(JSON.stringify(uit), { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }
    if (q.get("a") === "thuis") {
      const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: u, error } = await admin.auth.getUser(jwt);
      if (error || !u?.user) return new Response("niet ingelogd", { status: 401, headers: h });
      const mail = (u.user.email || "").toLowerCase();
      const rol = mail === OWNER ? "eigenaar" : THUIS_EMAILS.includes(mail) ? "thuis" : "";
      if (!rol) return new Response("geen toegang", { status: 403, headers: h });
      if (!THUIS_AAN) return new Response("Home Assistant staat uit", { status: 503, headers: h });
      const json = async (kort: boolean) => new Response(JSON.stringify({ rol, ...(await thuis(kort)) }), { headers: { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" } });
      if (req.method === "POST") {
        const b = await req.json().catch(() => ({}));
        const st: any[] = await ha("/api/states");
        const bestaat = (id: string) => st.some((x) => x.entity_id === id);
        const naamVan = (x: any) => x.attributes?.friendly_name || "";
        const lampAan = (x: any) => x.state === "on" && (x.entity_id.startsWith("light.") || x.entity_id.startsWith("switch.")) && isLamp(x.entity_id, naamVan(x)) && !/segment \d+$/i.test(naamVan(x)) && !x.attributes?.is_hue_group;
        const perDomein = async (ids: string[], actie: string) => {
          const l = ids.filter((i) => i.startsWith("light.")), s = ids.filter((i) => i.startsWith("switch."));
          if (l.length) await dienst("light", actie, { entity_id: l });
          if (s.length) await dienst("switch", actie, { entity_id: s });
        };
        if (b.alles === "uit") {
          await perDomein(st.filter(lampAan).map((x) => x.entity_id), "turn_off");
        } else if (b.groep === "buiten") {
          const ids = st.filter((x) => (x.entity_id.startsWith("light.") || x.entity_id.startsWith("switch.")) && BUITEN.test(naamVan(x)) && isLamp(x.entity_id, naamVan(x))).map((x) => x.entity_id);
          await perDomein(ids, b.aan ? "turn_on" : "turn_off");
        } else if (b.ruimte) {
          const t: any = await thuis(true);
          const R = (t.ruimtes || []).find((r: any) => r.naam === String(b.ruimte));
          if (!R) return new Response("onbekende ruimte", { status: 400, headers: h });
          await perDomein(R.items.filter((i: any) => i.lamp).map((i: any) => i.id), b.aan ? "turn_on" : "turn_off");
        } else if (b.scene) {
          const sc = String(b.scene);
          if (!/^scene\.[a-z0-9_]+$/.test(sc) || !bestaat(sc)) return new Response("ongeldig", { status: 400, headers: h });
          await dienst("scene", "turn_on", { entity_id: sc });
        } else {
          const ent = String(b.entity || "");
          if (!/^(light|switch)\.[a-z0-9_]+$/.test(ent) || !bestaat(ent)) return new Response("ongeldig", { status: 400, headers: h });
          const dom = ent.split(".")[0];
          if (dom === "light" && (b.helderheid != null || b.kleur)) {
            const data: Record<string, unknown> = { entity_id: ent };
            if (b.helderheid != null) data.brightness_pct = Math.max(1, Math.min(100, Math.round(Number(b.helderheid))));
            const K: Record<string, number> = { warm: 2700, neutraal: 4000, koel: 6000 };
            if (typeof b.kleur === "string" && K[b.kleur]) data.color_temp_kelvin = K[b.kleur];
            else if (Array.isArray(b.kleur) && b.kleur.length === 3) data.rgb_color = b.kleur.map((n: number) => Math.max(0, Math.min(255, Math.round(n))));
            await dienst("light", "turn_on", data);
          } else {
            await dienst(dom, b.actie === "aan" ? "turn_on" : b.actie === "uit" ? "turn_off" : "toggle", { entity_id: ent });
          }
        }
        await new Promise((r) => setTimeout(r, 700));
        return await json(true);
      }
      return await json(q.get("kort") === "1");
    }
    if (q.get("a") === "ics") {
      const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: u, error } = await admin.auth.getUser(jwt);
      if (error || !u?.user) return new Response("niet ingelogd", { status: 401, headers: h });
      const want = (q.get("url") || "").replace(/^webcal:/i, "https:");
      if (!/^https:\/\//i.test(want)) return new Response("alleen https-agenda's", { status: 400, headers: h });
      const s = await settingsFor(u.user.id);
      const allowed = ((s.agendas || []) as { url: string }[]).map((x) => String(x.url || "").replace(/^webcal:/i, "https:"));
      if (!allowed.includes(want)) return new Response("agenda staat niet in je instellingen", { status: 403, headers: h });
      const r = await fetch(want, { headers: { "User-Agent": "Mijn/1.0" }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) return new Response("agenda gaf " + r.status, { status: 502, headers: h });
      const txt = await r.text();
      // Nieuwe app: alleen de afspraken in de gevraagde periode, in plaats van de hele agenda met alle jaren
      const van = Date.parse(q.get("van") || ""), tot = Date.parse(q.get("tot") || "");
      if (van && tot && tot > van && tot - van < 100 * 864e5) return new Response(JSON.stringify(icsLees(txt, new Date(van), new Date(tot), q.get("zone") || AMS)), { headers: { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" } });
      return new Response(txt.slice(0, 6_000_000), { headers: { ...h, "Content-Type": "text/calendar; charset=utf-8" } });
    }
    if (q.get("a") === "feed") {
      const t = q.get("t") || "";
      if (t.length < 24) return new Response("onbekend", { status: 404 });
      const { data: own } = await zoekToken("feedToken", t);
      if (!own || !own[0]) return new Response("onbekend", { status: 404 });
      const { data: items } = await admin.from("mijn_items").select("id,kind,data").eq("user_id", own[0].user_id).in("kind", ["herinnering", "klus", "optie", "document"]);
      const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//celestintoebast//mijn//NL", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Mijn herinneringen", "X-WR-TIMEZONE:Europe/Amsterdam", "REFRESH-INTERVAL;VALUE=DURATION:PT15M", "X-PUBLISHED-TTL:PT15M"];
      const ev = (id: string, title: string, when: string, allDay: boolean, alarm: string, desc?: string) => {
        L.push("BEGIN:VEVENT", `UID:${id}@celestintoebast.nl`, "DTSTAMP:20260101T000000Z", `SUMMARY:${esc(title)}`);
        if (allDay) L.push(`DTSTART;VALUE=DATE:${d8(when)}`, `DTEND;VALUE=DATE:${addDay(when)}`);
        else { const s = utc(when); const e = utc(new Date(new Date(when).getTime() + 15 * 60000).toISOString()); L.push(`DTSTART:${s}`, `DTEND:${e}`); }
        if (desc) L.push(`DESCRIPTION:${esc(desc)}`);
        L.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, `TRIGGER:${alarm}`, "END:VALARM", "END:VEVENT");
      };
      for (const it of items || []) {
        const d = it.data || {};
        if (it.kind === "herinnering" && d.wanneer && !d.gedaan) ev(it.id, "🔔 " + d.titel, d.wanneer, false, "PT0M", d.notitie);
        if (it.kind === "klus" && d.datum && !d.gedaan) ev(it.id, "✅ " + d.titel, d.datum, true, "PT9H");
        if (it.kind === "optie" && d.deadline && ["overwegen", "aangevraagd"].includes(d.status)) ev(it.id, "🏠 Deadline kopersoptie: " + d.titel, d.deadline, true, "-P2DT15H");
        if (it.kind === "document" && d.garantieTot) ev(it.id, "🛡️ Garantie loopt af: " + d.titel, d.garantieTot, true, "-P29DT15H");
      }
      L.push("END:VCALENDAR");
      return new Response(L.join("\r\n") + "\r\n", { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-cache" } });
    }
    return new Response("Mijn", { headers: h });
  } catch (e) {
    console.error("mijn", q.get("a"), e instanceof Error ? e.message : String(e));   // details alleen in het logboek van Supabase
    return new Response("er ging iets mis", { status: 500, headers: h });
  }
});

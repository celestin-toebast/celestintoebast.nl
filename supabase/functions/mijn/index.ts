// Supabase Edge Function "mijn" voor celestintoebast.nl
//  ?a=ics&url=...   (met login)  haalt een agenda-ICS op die in je eigen instellingen staat (omzeilt CORS)
//  ?a=feed&t=TOKEN  (zonder login) privé agenda-feed met je herinneringen, klusjes en deadlines, met meldingen
//  ?a=ochtend[&test=1] ochtendmelding via de Home Assistant-app (cron 07:00) · ?a=snel POST via Siri met snelToken
//  ?a=idee          (met login, alleen OWNER_EMAIL) POST {tekst}: zet een idee als los bestand in Inbox/ van de Obsidian-kluis. Via Siri: ?a=snel met "idee …"
//                   Secrets: KLUIS_TOKEN (GitHub-sleutel, alleen Contents van de kluis), KLUIS_REPO (eigenaar/naam)
//  ?a=team          (met login, alleen OWNER_EMAIL) blok "Team": wat wacht en hoe de zakelijke taken ervoor staan, uit het portaal. Niets bewaard.
//                   POST {actie:"doel", id?, gebied, tekst} · {actie:"doel_weg", id} · {actie:"besluit", id, besluit:"ja"|"nee"}: doelen en kansen voor de Claude-taken
//                   Secrets: PORTAAL_TOKEN (eigen sleutel uit het portaal), PORTAAL_URL (adres van het overzicht)
//  ?a=widget&t=…    iPhone-widget (Scriptable), alleen lezen
//  ?a=thuis[&kort=1] (met login: OWNER_EMAIL of THUIS_EMAILS) Home Assistant: ruimtes, lampen, scènes, energie per uur/dag, verbruik per apparaat
//                   POST: {entity, actie|helderheid|kleur} · {scene} · {alles:"uit"} · {groep:"buiten", aan}
//                   Secrets: HA_URL, HA_TOKEN (lang geldig token), OWNER_EMAIL, optioneel THUIS_EMAILS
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
  let best: any = null;
  H.time.forEach((t: string, i: number) => {
    if (!t.startsWith(datum)) return; const uur = Number(t.slice(11, 13)); if (uur < van || uur > tot) return;
    const score = (H.precipitation_probability[i] || 0) + (H.precipitation[i] || 0) * 30 + Math.max(0, (H.wind_speed_10m[i] || 0) - 15) * 1.5 + ((H.temperature_2m[i] ?? 5) < 0 ? 10 : 0);
    if (!best || score < best.score) best = { uur, score, kans: H.precipitation_probability[i], temp: H.temperature_2m[i], wind: H.wind_speed_10m[i] };
  });
  return best;
}
function icsVandaag(txt: string, datum: string) {
  const d8x = datum.replace(/-/g, ""); const dow = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"][new Date(datum + "T12:00:00Z").getUTCDay()];
  const out: { tijd: string; t: string }[] = [];
  for (const blok of txt.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1)) {
    const get = (k: string) => (blok.match(new RegExp("^" + k + "[^:\\n]*:(.*)$", "m")) || [])[1]?.trim() || "";
    const start = get("DTSTART"), rr = get("RRULE"), sum = get("SUMMARY").replace(/\\,/g, ",").replace(/\\;/g, ";");
    if (!start) continue;
    const sd = start.slice(0, 8);
    let vandaag = sd === d8x;
    if (!vandaag && rr && sd <= d8x) {
      const until = (rr.match(/UNTIL=(\d{8})/) || [])[1];
      if (!until || until >= d8x) {
        if (/FREQ=DAILY/.test(rr)) vandaag = true;
        else if (/FREQ=WEEKLY/.test(rr)) { const by = (rr.match(/BYDAY=([A-Z,]+)/) || [])[1]; const sdow = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"][new Date(`${sd.slice(0, 4)}-${sd.slice(4, 6)}-${sd.slice(6, 8)}T12:00:00Z`).getUTCDay()]; vandaag = (by ? by.split(",") : [sdow]).includes(dow); }
        else if (/FREQ=YEARLY/.test(rr)) vandaag = sd.slice(4) === d8x.slice(4);
      }
    }
    if (!vandaag) continue;
    let tijd = "hele dag";
    if (start.length > 8) { const isZ = start.endsWith("Z"); const iso = `${start.slice(0, 4)}-${start.slice(4, 6)}-${start.slice(6, 8)}T${start.slice(9, 11)}:${start.slice(11, 13)}:00${isZ ? "Z" : ""}`; tijd = isZ ? new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : iso.slice(11, 16); }
    out.push({ tijd, t: sum });
  }
  return out.sort((a, b) => a.tijd.localeCompare(b.tijd));
}
async function ochtendTekst(userId: string) {
  const s = await settingsFor(userId);
  const datum = amsDatum(), regels: string[] = [];
  const lat = s.lat || 52.4767, lon = s.lon || 6.0614;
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
    const items: { tijd: string; t: string }[] = [];
    for (const a of (s.agendas || []) as any[]) {
      const r = await fetch(String(a.url).replace(/^webcal:/i, "https:"), { signal: AbortSignal.timeout(8000) });
      if (r.ok) items.push(...icsVandaag(await r.text(), datum));
    }
    items.sort((a, b) => a.tijd.localeCompare(b.tijd));
    if (items.length) regels.push("📅 " + items.slice(0, 3).map((x) => `${x.tijd} ${x.t}`).join(" · ") + (items.length > 3 ? ` (+${items.length - 3})` : ""));
    else regels.push("📅 Niets in je agenda");
  } catch { /* */ }
  // herinneringen vandaag
  try {
    const { data } = await admin.from("mijn_items").select("data").eq("user_id", userId).eq("kind", "herinnering");
    const her = (data || []).map((x: any) => x.data).filter((d: any) => !d.gedaan && d.wanneer && amsDatum(new Date(d.wanneer)) === datum);
    if (her.length) regels.push("🔔 " + her.map((d: any) => d.titel).join(" · "));
  } catch { /* */ }
  // lampen die nog branden
  try {
    if (HA_URL && HA_TOKEN) {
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
  return { verstuurd: true, tekst };
}
async function ownerId() {
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  return data?.users?.find((u) => (u.email || "").toLowerCase() === OWNER)?.id || null;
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
function snelLees(tekst: string, soortIn?: string, wanneerIn?: string) {
  let t = tekst.trim().replace(/\s+/g, " ");
  let soort = ["notitie", "klus", "herinnering", "aankoop"].includes(String(soortIn)) ? String(soortIn) : "";
  const weg = (re: RegExp) => { t = t.replace(re, "").trim(); };
  if (!soort) {
    if (/^(herinner( me)?|herinnering|reminder)\b/i.test(t)) { soort = "herinnering"; weg(/^(herinner( me)?|herinnering|reminder)( aan| om| dat| eraan)?\b[:,]?/i); }
    else if (/^(klus(je)?|taak|to ?do)\b/i.test(t)) { soort = "klus"; weg(/^(klus(je)?|taak|to ?do)\b[:,]?/i); }
    else if (/^(kopen|koop|boodschap(pen)?|bestellen)\b/i.test(t)) { soort = "aankoop"; weg(/^(kopen|koop|boodschap(pen)?|bestellen)\b[:,]?/i); }
    else if (/^(notitie|noteer|onthoud)\b/i.test(t)) { soort = "notitie"; weg(/^(notitie|noteer|onthoud)\b[:,]?/i); }
  }
  // tijd
  const nu = new Date(); const P = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(nu);
  const g = (x: string) => Number(P.find((p) => p.type === x)!.value);
  let dag = 0, uur: number | null = null, min = 0, heeftTijd = false;
  if (/\bovermorgen\b/i.test(t)) { dag = 2; weg(/\bovermorgen\b/i); } else if (/\bmorgen(ochtend|middag|avond)?\b/i.test(t)) { const m = t.match(/\bmorgen(ochtend|middag|avond)?\b/i)!; dag = 1; if (m[1]) { uur = m[1] === "ochtend" ? 8 : m[1] === "middag" ? 13 : 19; heeftTijd = true; } weg(/\bmorgen(ochtend|middag|avond)?\b/i); }
  if (/\bvanavond\b/i.test(t)) { uur = 19; heeftTijd = true; weg(/\bvanavond\b/i); }
  const tm = t.match(/\b(?:om|rond)\s+(\d{1,2})(?:[:.](\d{2}))?\s*(?:uur|u)?\b/i) || t.match(/\b(\d{1,2})[:.](\d{2})\b/);
  if (tm) { uur = Number(tm[1]); min = Number(tm[2] || 0); heeftTijd = true; t = t.replace(tm[0], "").trim(); }
  t = t.replace(/^(aan|om|dat|te)\s+/i, "").replace(/\s{2,}/g, " ").replace(/[\s,.]+$/, "").trim();
  if (soort === "" ) soort = heeftTijd || dag ? "herinnering" : "notitie";
  const titel = t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
  const data: Record<string, unknown> = { titel: titel.slice(0, 120), via: "Siri" };
  if (soort === "notitie") data.tekst = titel;
  if (soort === "aankoop") data.lijst = "aankoop";
  if (soort === "herinnering") {
    if (wanneerIn && !isNaN(+new Date(wanneerIn))) data.wanneer = new Date(wanneerIn).toISOString();
    else if (heeftTijd || dag) {
      const basis = new Date(Date.UTC(g("year"), g("month") - 1, g("day") + dag));
      let iso = amsNaarIso(basis.getUTCFullYear(), basis.getUTCMonth() + 1, basis.getUTCDate(), uur ?? 9, uur == null ? 0 : min);
      if (!dag && new Date(iso) < nu) { const b2 = new Date(Date.UTC(g("year"), g("month") - 1, g("day") + 1)); iso = amsNaarIso(b2.getUTCFullYear(), b2.getUTCMonth() + 1, b2.getUTCDate(), uur ?? 9, min); }
      data.wanneer = iso;
    } else data.wanneer = new Date(nu.getTime() + 3600e3).toISOString();
  }
  if (soort === "klus" && dag) { const d = new Date(Date.UTC(g("year"), g("month") - 1, g("day") + dag)); data.datum = d.toISOString().slice(0, 10); }
  return { soort, titel, data };
}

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
    const km = gedaan.reduce((t: number, a: any) => { const v = Number(a.km ?? a.distanceKm ?? (a.distance > 100 ? a.distance / 1000 : a.distance) ?? 0); return t + (isFinite(v) ? v : 0); }, 0);
    if (gepland.length || gedaan.length) regels.push(`🏃 ${gedaan.length} van ${gepland.length} trainingen gedaan${km ? ` · ${kwh(km)} km` : ""}`);
    const straks = all.filter((x) => x.date >= volgMa && x.date <= volgZo).sort((a, b) => a.date.localeCompare(b.date));
    if (straks.length) regels.push("➡️ Volgende week: " + straks.map((x) => `${dagKort(x.date)} ${x.title || SOORT[x.type] || "training"}${x.km ? " " + x.km + " km" : ""}`).join(" · "));
  } catch { /* */ }
  try {
    if (HA_URL && HA_TOKEN) {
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
    for (const a of (s.agendas || []) as any[]) {
      const r = await fetch(String(a.url).replace(/^webcal:/i, "https:"), { signal: AbortSignal.timeout(8000) });
      if (!r.ok) continue; const txt = await r.text();
      for (let i = 0; i < 7; i++) { const dd = plusDag(volgMa, i); const it = icsVandaag(txt, dd); n += it.length; it.forEach((x) => eerste.length < 3 && eerste.push(`${dagKort(dd)} ${x.t}`)); }
    }
    regels.push(n ? `📅 ${n} afspra${n === 1 ? "ak" : "ken"} volgende week: ${eerste.join(" · ")}${n > 3 ? "…" : ""}` : "📅 Nog niets gepland volgende week");
  } catch { /* */ }
  return { titel: "Je week in Stip", tekst: regels.join("\n") || "Rustige week.", s };
}
async function stuurWeek(userId: string, forceer: boolean) {
  const { titel, tekst, s } = await weekTekst(userId); const datum = amsDatum();
  if (!forceer && s.weekGestuurd === datum) return { overgeslagen: true };
  await dienst("notify", "mobile_app_iphone_van_celestin", { title: titel, message: tekst, data: { url: "https://celestintoebast.nl/", group: "stip-week" } });
  if (!forceer) await zetInstelling(userId, { weekGestuurd: datum });
  return { verstuurd: true, tekst };
}
const ZON_W = 1500; // zoveel watt teruglevering of meer
async function zonCheck(userId: string, forceer: boolean) {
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
  try {
    const t: any = await thuis(true);
    const kamer = (t.ruimtes || []).find((r: any) => /celestin/i.test(r.naam));
    const aan = (kamer?.items || []).filter((i: any) => i.aan && i.lamp);
    for (const i of aan) await dienst(i.id.split(".")[0], "turn_off", { entity_id: i.id });
    zinnen.push(aan.length ? "Je kamerlampen zijn uit." : "Je kamer was al donker.");
    const rest = (t.lampen || []).filter((l: any) => l.aan && l.lamp && !aan.some((a: any) => a.id === l.id)).length;
    if (rest) zinnen.push(`Er branden nog ${rest} ${rest === 1 ? "lamp" : "lampen"} in huis.`);
  } catch { zinnen.push("Ik kon de lampen niet bereiken."); }
  try {
    const w: any = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${s.lat || 52.4767}&longitude=${s.lon || 6.0614}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FAmsterdam&forecast_days=2`, { signal: AbortSignal.timeout(6000) })).json();
    if (w?.daily) zinnen.push(`Morgen ${(WMO[w.daily.weather_code[1]] || "wisselend").toLowerCase()}, ${Math.round(w.daily.temperature_2m_min[1])} tot ${Math.round(w.daily.temperature_2m_max[1])} graden, ${w.daily.precipitation_probability_max[1]} procent kans op regen.`);
  } catch { /* */ }
  try {
    const items: { tijd: string; t: string }[] = [];
    for (const a of (s.agendas || []) as any[]) { const r = await fetch(String(a.url).replace(/^webcal:/i, "https:"), { signal: AbortSignal.timeout(8000) }); if (r.ok) items.push(...icsVandaag(await r.text(), morgen)); }
    items.sort((a, b) => a.tijd.localeCompare(b.tijd));
    zinnen.push(items.length ? "In je agenda: " + items.slice(0, 3).map((x) => (x.tijd === "hele dag" ? "" : "om " + x.tijd + " ") + x.t).join(", ") + "." : "Je agenda is morgen leeg.");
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
      if (!own?.[0]) return new Response("Onbekende sleutel.", { status: 404, headers: tp });
      if (!HA_URL || !HA_TOKEN) return new Response("Home Assistant is niet ingesteld.", { status: 503, headers: tp });
      return new Response(await welterusten(own[0].user_id), { headers: tp });
    }
    if (q.get("a") === "diag") {
      const { data, error } = await admin.from("mijn_items").select("id").eq("kind", "instelling");
      return new Response(JSON.stringify({ rijen: data?.length ?? null, fout: error?.message || null, nieuw: !!Deno.env.get("SUPABASE_SECRET_KEYS"), oud: !!Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") }), { headers: { "Content-Type": "application/json" } });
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
    if (q.get("a") === "team") {
      const js = { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" };
      const nee = (status: number, fout: string) => new Response(JSON.stringify({ fout }), { status, headers: js });
      const { data: u } = await admin.auth.getUser((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""));
      if ((u?.user?.email || "").toLowerCase() !== OWNER) return nee(403, "geen toegang");
      const url = (Deno.env.get("PORTAAL_URL") || "").trim(), token = (Deno.env.get("PORTAAL_TOKEN") || "").trim();
      if (!url || !token) return nee(503, "nog niet gekoppeld");
      try {
        let body: URLSearchParams | undefined;
        if (req.method === "POST") {
          const b = (await req.json().catch(() => null)) || {};
          if (!["doel", "doel_weg", "besluit"].includes(b.actie)) return nee(400, "onbekende actie");
          body = new URLSearchParams({ actie: b.actie, id: String(Number(b.id) || 0) });
          for (const k of ["gebied", "tekst", "besluit"]) if (typeof b[k] === "string") body.set(k, b[k].slice(0, 500));
        }
        const r = await fetch(url, { method: body ? "POST" : "GET", body, headers: { Authorization: "Bearer " + token }, redirect: "error", signal: AbortSignal.timeout(12000) });
        if (body && r.status === 400) return nee(400, String((await r.json().catch(() => ({}))).fout || "niet opgeslagen"));
        if (!r.ok) { console.error("portaal", r.status); return nee(502, r.status === 401 || r.status === 404 ? "de sleutel van het portaal werkt niet meer" : "het portaal gaf " + r.status); }
        const d = await r.json();
        if (body) return new Response(JSON.stringify({ leider: d.leider || null }), { headers: js });
        return new Response(JSON.stringify({ leider: d.leider || null, opgehaald: d.opgehaald, wacht: d.wacht || [], team: d.team || [], fouten: d.fouten || [] }), { headers: js });
      } catch (e) { console.error("portaal", e instanceof Error ? e.message : e); return nee(502, "het portaal reageert niet"); }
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
      if (idee !== null) {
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
      try { w = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${s.lat || 52.4767}&longitude=${s.lon || 6.0614}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&hourly=precipitation_probability,precipitation,temperature_2m,wind_speed_10m&timezone=Europe%2FAmsterdam&forecast_days=2`, { signal: AbortSignal.timeout(6000) })).json(); } catch { /* */ }
      if (w?.current) uit.weer = { temp: Math.round(w.current.temperature_2m), tekst: WMO[w.current.weather_code] || "", min: Math.round(w.daily.temperature_2m_min[0]), max: Math.round(w.daily.temperature_2m_max[0]), regen: w.daily.precipitation_probability_max[0] };
      try {
        const { data } = await admin.from("nr_data").select("data").eq("user_id", uid).limit(1);
        const lc = data?.[0]?.data?.["loopcoach:v1"]; const core = lc ? JSON.parse(lc) : null;
        const all: any[] = []; (core?.plan?.weeks || []).forEach((wk: any) => (wk.workouts || []).forEach((x: any) => all.push(x)));
        const SOORT: Record<string, string> = { fartlek: "Fartlek", easy: "Rustige duurloop", long: "Lange duurloop", tempo: "Tempoloop", interval: "Intervaltraining", recovery: "Herstelloop", race: "Wedstrijd" };
        const tr = all.filter((x) => x.date >= datum).sort((a, b) => a.date.localeCompare(b.date))[0];
        if (tr) { const b = tr.date === datum ? besteUur(w, datum, s) : null; uit.training = { naam: tr.title || SOORT[tr.type] || "Training", km: tr.km || null, datum: tr.date, vandaag: tr.date === datum, beste: b ? String(b.uur).padStart(2, "0") + ":00" : null }; }
      } catch { /* */ }
      try {
        const items: { tijd: string; t: string }[] = [];
        for (const a of (s.agendas || []) as any[]) { const r = await fetch(String(a.url).replace(/^webcal:/i, "https:"), { signal: AbortSignal.timeout(6000) }); if (r.ok) items.push(...icsVandaag(await r.text(), datum)); }
        const nuHM = new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" }).format(new Date());
        uit.agenda = items.sort((a, b) => a.tijd.localeCompare(b.tijd)).filter((x) => x.tijd === "hele dag" || x.tijd >= nuHM).slice(0, 3);
      } catch { /* */ }
      try {
        if (HA_URL && HA_TOKEN) {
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
      if (!HA_URL || !HA_TOKEN) return new Response("HA_URL/HA_TOKEN nog niet ingesteld", { status: 503, headers: h });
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
      const s = await settingsFor(u.user.id);
      const allowed = ((s.agendas || []) as { url: string }[]).map((x) => String(x.url || "").replace(/^webcal:/i, "https:"));
      if (!allowed.includes(want)) return new Response("agenda staat niet in je instellingen", { status: 403, headers: h });
      const r = await fetch(want, { headers: { "User-Agent": "Mijn/1.0" }, signal: AbortSignal.timeout(15000) });
      const txt = await r.text();
      if (!r.ok) return new Response("agenda gaf " + r.status, { status: 502, headers: h });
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
    return new Response("fout: " + (e instanceof Error ? e.message : String(e)), { status: 500, headers: h });
  }
});

// Supabase Edge Function "mijn" voor celestintoebast.nl
//  ?a=ics&url=...   (met login)  haalt een agenda-ICS op die in je eigen instellingen staat (omzeilt CORS)
//  ?a=feed&t=TOKEN  (zonder login) privé agenda-feed met je herinneringen, klusjes en deadlines, met meldingen
//  ?a=thuis         (met login, alleen OWNER_EMAIL) live stand van Home Assistant; POST {entity} schakelt een lamp
//                   Secrets: HA_URL (https://home.celestintoebast.nl), HA_TOKEN (lang geldig token), OWNER_EMAIL
// Deploy met "Verify JWT" UIT: de functie controleert zelf de login of het geheime token.
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
function secretKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); return Object.values(j)[0] as string; } catch { return ""; }
}
const SR = secretKey();
const admin = createClient(SB_URL, SR, { auth: { persistSession: false } });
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
async function ha(path: string, init: RequestInit = {}) {
  const r = await fetch(HA_URL + path, { ...init, headers: { Authorization: "Bearer " + HA_TOKEN, "Content-Type": "application/json" }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error("Home Assistant gaf " + r.status);
  return r.json();
}
function amsMidnightIso() {
  const now = new Date();
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  const offH = (now.getUTCHours() - Number(g("hour")) + 24) % 24; // 23 of 22
  const d = new Date(`${g("year")}-${g("month")}-${g("day")}T00:00:00Z`);
  return new Date(d.getTime() + (offH === 0 ? 0 : offH - 24) * 3600e3).toISOString();
}
const LAMPNAAM = /verlicht|lamp|spot|led|twilight|heineken|hooiberg/i;
const GEEN_LAMP = /stroom|thermostaat|plug|dartbord|weiland/i;
async function thuis() {
  const states: any[] = await ha("/api/states");
  const st = (id: string) => states.find((x) => x.entity_id === id);
  const num = (id: string) => { const v = parseFloat(st(id)?.state); return isFinite(v) ? v : null; };
  const ids = ["sensor.p1_meter_energieafname", "sensor.p1_meter_energieteruglevering", "sensor.gas_meter_gas"];
  const today: Record<string, number | null> = {};
  try {
    const hist: any[][] = await ha(`/api/history/period/${amsMidnightIso()}?filter_entity_id=${ids.join(",")}&minimal_response&no_attributes`);
    for (const series of hist) {
      const vals = series.map((x) => parseFloat(x.state)).filter((v) => isFinite(v));
      const id = series[0]?.entity_id;
      if (id && vals.length) today[id] = Math.max(0, vals[vals.length - 1] - vals[0]);
    }
  } catch { /* vandaag-cijfers zijn optioneel */ }
  const lamps = states
    .filter((x) => (x.entity_id.startsWith("light.") || (x.entity_id.startsWith("switch.") && /shelly/.test(x.entity_id) && !/firmware|beta|restart/i.test(x.entity_id))) && ["on", "off"].includes(x.state))
    .map((x) => { const naam = x.attributes?.friendly_name || x.entity_id; return { id: x.entity_id, naam, aan: x.state === "on", lamp: x.entity_id.startsWith("light.") ? !GEEN_LAMP.test(naam) : LAMPNAAM.test(naam) && !GEEN_LAMP.test(naam) }; })
    .filter((l) => !/segment \d+$/i.test(l.naam))
    .sort((a, b) => Number(b.aan) - Number(a.aan) || a.naam.localeCompare(b.naam));
  return {
    tijd: new Date().toISOString(),
    vermogen: num("sensor.p1_meter_vermogen"),
    vandaag: { afname: today[ids[0]] ?? null, teruglevering: today[ids[1]] ?? null, gas: today[ids[2]] ?? null },
    lampen: lamps,
  };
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
    if (q.get("a") === "thuis") {
      const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: u, error } = await admin.auth.getUser(jwt);
      if (error || !u?.user) return new Response("niet ingelogd", { status: 401, headers: h });
      if ((u.user.email || "").toLowerCase() !== OWNER) return new Response("geen toegang", { status: 403, headers: h });
      if (!HA_URL || !HA_TOKEN) return new Response("HA_URL/HA_TOKEN nog niet ingesteld", { status: 503, headers: h });
      if (req.method === "POST") {
        const b = await req.json().catch(() => ({}));
        if (b.alles === "uit") {
          // alleen lampen: geen stroom, thermostaat, stekkers of andere apparaten
          const st: any[] = await ha("/api/states");
          const lamp = (x: any) => x.state === "on" && (x.entity_id.startsWith("light.") || (x.entity_id.startsWith("switch.") && LAMPNAAM.test(x.attributes?.friendly_name || "")))
            && !GEEN_LAMP.test(x.attributes?.friendly_name || "") && !/segment \d+$/i.test(x.attributes?.friendly_name || "");
          const ids = st.filter(lamp).map((x) => x.entity_id);
          const lights = ids.filter((i) => i.startsWith("light.")), sw = ids.filter((i) => i.startsWith("switch."));
          if (lights.length) await ha("/api/services/light/turn_off", { method: "POST", body: JSON.stringify({ entity_id: lights }) });
          if (sw.length) await ha("/api/services/switch/turn_off", { method: "POST", body: JSON.stringify({ entity_id: sw }) });
          await new Promise((r) => setTimeout(r, 800));
          return new Response(JSON.stringify(await thuis()), { headers: { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" } });
        }
        const ent = String(b.entity || "");
        if (!/^(light|switch)\.[a-z0-9_]+$/.test(ent)) return new Response("ongeldig", { status: 400, headers: h });
        await ha(`/api/services/${ent.split(".")[0]}/toggle`, { method: "POST", body: JSON.stringify({ entity_id: ent }) });
        await new Promise((r) => setTimeout(r, 600));
      }
      return new Response(JSON.stringify(await thuis()), { headers: { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" } });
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
      const { data: own } = await admin.from("mijn_items").select("user_id").eq("kind", "instelling").eq("data->>feedToken", t).limit(1);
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

// Supabase Edge Function "mijn" voor celestintoebast.nl
//  ?a=ics&url=...   (met login)  haalt een agenda-ICS op die in je eigen instellingen staat (omzeilt CORS)
//  ?a=feed&t=TOKEN  (zonder login) privé agenda-feed met je herinneringen, klusjes en deadlines, met meldingen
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
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Vary": "Origin",
  };
}
const esc = (s: unknown) => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const d8 = (s: string) => s.slice(0, 10).replace(/-/g, "");
const addDay = (s: string) => { const d = new Date(s.slice(0, 10) + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10).replace(/-/g, ""); };
const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

async function settingsFor(userId: string) {
  const { data } = await admin.from("mijn_items").select("data").eq("user_id", userId).eq("kind", "instelling").limit(1);
  return (data && data[0] && data[0].data) || {};
}

Deno.serve(async (req) => {
  const h = cors(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const q = new URL(req.url).searchParams;
  try {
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

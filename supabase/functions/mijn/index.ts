// Supabase Edge Function "mijn" voor celestintoebast.nl
//  ?a=ics&url=...   (met login)  haalt een agenda-ICS op die in je eigen instellingen staat (omzeilt CORS)
//  ?a=feed&t=TOKEN  (zonder login) privé agenda-feed met je herinneringen, klusjes en deadlines, met meldingen
//  ?a=thuis[&kort=1] (met login: OWNER_EMAIL of THUIS_EMAILS) Home Assistant: ruimtes, lampen, scènes, energie per uur/dag, verbruik per apparaat
//                   POST: {entity, actie|helderheid|kleur} · {scene} · {alles:"uit"} · {groep:"buiten", aan}
//                   Secrets: HA_URL, HA_TOKEN (lang geldig token), OWNER_EMAIL, optioneel THUIS_EMAILS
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
    const [uur, dag, dev0] = await Promise.all([stat(m0, "hour", [P1.af, P1.terug, P1.gas]), stat(m6, "day", [P1.af, P1.terug, P1.gas]), stat(m0, "day", shelly)]);
    const reeks = (o: any, id: string) => ((o?.[id] || []) as any[]).map((r) => ({ t: tijd(r.start), v: r2(r.change, 3) ?? 0 }));
    const samen = (o: any) => { const af = reeks(o, P1.af), te = reeks(o, P1.terug), ga = reeks(o, P1.gas); return af.map((x, i) => ({ t: x.t, af: x.v, terug: te.find((y) => y.t === x.t)?.v ?? te[i]?.v ?? 0, gas: ga.find((y) => y.t === x.t)?.v ?? 0 })); };
    uit.uren = samen(uur); uit.week = samen(dag);
    const som = (a: any[], k: string) => r2(a.reduce((s, x) => s + (x[k] || 0), 0), 2);
    uit.vandaag = { afname: som(uit.uren as any[], "af"), teruglevering: som(uit.uren as any[], "terug"), gas: som(uit.uren as any[], "gas") };
    uit.apparaten = shelly.map((id) => {
      const naam = (() => { const e = reg.get(id); const d = e?.device_id ? dev.get(e.device_id) : null; return d?.name_by_user || d?.name || st(id)?.attributes?.friendly_name || id; })();
      const kwh = ((dev0 as any)[id] || []).reduce((s: number, r: any) => s + (r.change || 0), 0);
      return { naam, kwh: r2(kwh, 3) ?? 0 };
    }).filter((x) => x.kwh >= 0.005).sort((a, b) => b.kwh - a.kwh);
    return uit;
  });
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

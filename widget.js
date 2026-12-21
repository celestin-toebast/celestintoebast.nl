// Mijn-widget voor Scriptable (iPhone). Zet je widget-sleutel in "Parameter" van de widget.
// Toont: weer, training met beste moment, volgende afspraak, lampen thuis.
const API = "https://okatsqzqhurtqxsulioe.supabase.co/functions/v1/mijn?a=widget&t=";
const sleutel = (args.widgetParameter || "").trim();
const grootte = config.widgetFamily || "medium";
const rood = new Color("#d81f26"), grijs = Color.dynamic(new Color("#6b7178"), new Color("#a1a6ad")), inkt = Color.dynamic(new Color("#16181b"), new Color("#f4f5f6"));

async function laad() {
  if (!sleutel) return { fout: "Zet je widget-sleutel in Parameter (Mijn → Instellingen)." };
  try { const r = new Request(API + encodeURIComponent(sleutel)); r.timeoutInterval = 20; const d = await r.loadJSON(); return d && d.tijd ? d : { fout: "Sleutel onbekend" }; }
  catch (e) { return { fout: "Geen verbinding" }; }
}
function regel(stack, tekst, maat, kleur, vet) {
  const t = stack.addText(tekst); t.font = vet ? Font.semiboldSystemFont(maat) : Font.systemFont(maat); t.textColor = kleur || inkt; t.lineLimit = 1; t.minimumScaleFactor = 0.75; return t;
}

const d = await laad();
const w = new ListWidget();
w.backgroundColor = Color.dynamic(new Color("#ffffff"), new Color("#16181b"));
w.setPadding(12, 14, 12, 14);
w.url = "https://celestintoebast.nl";
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

const kop = w.addStack(); kop.centerAlignContent();
regel(kop, "Mijn", 13, rood, true); kop.addSpacer();
if (d.weer) regel(kop, `${d.weer.temp}° · ${d.weer.regen}% regen`, 12, grijs);
w.addSpacer(6);

if (d.fout) { regel(w, d.fout, 12, grijs); }
else {
  if (d.training) {
    const tr = d.training;
    const wanneer = tr.vandaag ? (tr.beste ? `vandaag · best ${tr.beste}` : "vandaag") : new Date(tr.datum + "T12:00").toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" });
    regel(w, `🏃 ${tr.naam}${tr.km ? " " + tr.km + " km" : ""}`, 14, inkt, true);
    regel(w, wanneer, 12, grijs);
    w.addSpacer(4);
  }
  if (grootte !== "small") {
    const ag = d.agenda || [];
    regel(w, ag.length ? `📅 ${ag[0].tijd} ${ag[0].t}` : "📅 Niets meer vandaag", 12, inkt);
    if (ag[1]) regel(w, `     ${ag[1].tijd} ${ag[1].t}`, 12, grijs);
  }
  w.addSpacer();
  if (d.thuis) {
    const th = d.thuis;
    regel(w, `${th.lampenAan ? "💡 " + th.lampenAan + " lamp" + (th.lampenAan > 1 ? "en" : "") + " aan" : "💡 alles uit"}${th.vermogen != null ? " · " + (th.vermogen < 0 ? "☀️ " + Math.abs(th.vermogen) + " W terug" : "⚡ " + th.vermogen + " W") : ""}`, 11, grijs);
  }
}

if (config.runsInWidget) Script.setWidget(w); else await w.presentMedium();
Script.complete();

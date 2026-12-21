// Mijn-widget voor Scriptable (iPhone). Zet je widget-sleutel in "Parameter" van de widget.
// Toont: weer, training met beste moment, afspraken van vandaag, lampen en stroom thuis.
const API = "https://okatsqzqhurtqxsulioe.supabase.co/functions/v1/mijn?a=widget&t=";
const sleutel = (args.widgetParameter || "").trim();
const grootte = config.widgetFamily || "medium";

const C = (l, d) => Color.dynamic(new Color(l), new Color(d || l));
const rood = C("#d81f26", "#ff4d52"), inkt = C("#16181b", "#f4f5f6"), grijs = C("#6b7178", "#a1a6ad");
const vlak = C("#f4f5f6", "#24272c"), achter = C("#ffffff", "#16181b");
const geel = C("#b45309", "#f5b83d"), blauw = C("#3d6fd9", "#7aa2ff"), groen = C("#1a7f37", "#4cc26a");

async function laad() {
  if (!sleutel) return { fout: "Zet je widget-sleutel in Parameter" };
  try {
    const r = new Request(API + encodeURIComponent(sleutel)); r.timeoutInterval = 20;
    const d = await r.loadJSON();
    if (d && d.tijd) { Keychain.set("mijn-widget", JSON.stringify(d)); return d; }
    return { fout: "Sleutel onbekend" };
  } catch (e) {
    try { const oud = JSON.parse(Keychain.get("mijn-widget")); oud.oud = true; return oud; } catch (x) { return { fout: "Geen verbinding" }; }
  }
}

function tekst(stack, t, maat, kleur, gewicht, regels) {
  const x = stack.addText(String(t));
  x.font = gewicht === "zwaar" ? Font.boldRoundedSystemFont(maat) : gewicht === "vet" ? Font.semiboldSystemFont(maat) : Font.systemFont(maat);
  x.textColor = kleur || inkt; x.lineLimit = regels || 1; x.minimumScaleFactor = 0.9;
  return x;
}
function icoon(stack, naam, maat, kleur) {
  const s = SFSymbol.named(naam) || SFSymbol.named("circle"); s.applyFont(Font.semiboldSystemFont(maat));
  const i = stack.addImage(s.image); i.imageSize = new Size(maat + 2, maat + 2); i.tintColor = kleur; return i;
}
function weerIcoon(t) {
  t = (t || "").toLowerCase();
  if (/onweer/.test(t)) return "cloud.bolt.rain.fill";
  if (/sneeuw/.test(t)) return "cloud.snow.fill";
  if (/regen|bui|motregen/.test(t)) return "cloud.rain.fill";
  if (/mist/.test(t)) return "cloud.fog.fill";
  if (/bewolkt/.test(t)) return /half|licht/.test(t) ? "cloud.sun.fill" : "cloud.fill";
  return "sun.max.fill";
}
function blok(ouder, kleur) {
  const b = ouder.addStack(); b.layoutVertically(); b.backgroundColor = kleur || vlak;
  b.cornerRadius = 14; b.setPadding(8, 10, 8, 10); return b;
}

const d = await laad();
const w = new ListWidget();
w.backgroundColor = achter;
w.setPadding(12, 14, 12, 14);
w.url = "https://celestintoebast.nl";
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

// Kop: Mijn + datum
const kop = w.addStack(); kop.centerAlignContent();
tekst(kop, "Mijn", 15, rood, "zwaar"); kop.addSpacer();
function thuisRegel(r, th) {
  icoon(r, th.lampenAan ? "lightbulb.fill" : "lightbulb", 12, th.lampenAan ? geel : grijs); r.addSpacer(3);
  tekst(r, th.lampenAan ? th.lampenAan + (th.lampenAan > 1 ? " lampen aan" : " lamp aan") : "Lampen uit", 13, th.lampenAan ? inkt : grijs);
  if (th.vermogen != null) {
    const terug = th.vermogen < 0; r.addSpacer(8);
    icoon(r, terug ? "sun.max.fill" : "bolt.fill", 12, terug ? groen : geel); r.addSpacer(3);
    tekst(r, (terug ? Math.abs(th.vermogen) + " W terug" : th.vermogen + " W"), 13, terug ? groen : inkt, "vet");
  }
}
if (grootte === "medium" && d.thuis && !d.fout) thuisRegel(kop, d.thuis);
else tekst(kop, new Date().toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" }), 13, grijs);
w.addSpacer(6);

if (d.fout) {
  tekst(w, d.fout, 14, grijs, null, 3); w.addSpacer();
} else {
  const tr = d.training, wr = d.weer, ag = d.agenda || [], th = d.thuis;
  const trWanneer = tr ? (tr.vandaag ? (tr.beste ? "Vandaag · best " + tr.beste : "Vandaag") : new Date(tr.datum + "T12:00").toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "short" })) : "";

  if (grootte === "small") {
    if (wr) { const r = w.addStack(); r.centerAlignContent(); icoon(r, weerIcoon(wr.tekst), 20, geel); r.addSpacer(6); tekst(r, wr.temp + "°", 28, inkt, "zwaar"); }
    w.addSpacer(6);
    if (tr) { const r = w.addStack(); r.centerAlignContent(); icoon(r, "figure.run", 13, rood); r.addSpacer(4); tekst(r, tr.naam, 14, inkt, "vet"); tekst(w, trWanneer, 13, grijs); }
    w.addSpacer();
  } else {
    // Rij 1: weer-blok + training-blok
    const rij = w.addStack(); rij.spacing = 8;
    const wb = blok(rij);
    if (wr) {
      const a = wb.addStack(); a.centerAlignContent(); icoon(a, weerIcoon(wr.tekst), 18, geel); a.addSpacer(6); tekst(a, wr.temp + "°", 26, inkt, "zwaar");
      if (grootte === "large") { wb.addSpacer(2); tekst(wb, wr.tekst || "", 13, grijs); }
      wb.addSpacer(2);
      const b = wb.addStack(); b.centerAlignContent(); icoon(b, "drop.fill", 11, blauw); b.addSpacer(3); tekst(b, wr.regen + "%  ·  " + wr.min + "–" + wr.max + "°", 13, grijs);
    } else tekst(wb, "Geen weer", 13, grijs);
    wb.size = new Size(112, 0);
    const tb = blok(rij);
    const t1 = tb.addStack(); t1.centerAlignContent(); icoon(t1, "figure.run", 14, rood); t1.addSpacer(5); tekst(t1, "Training", 13, rood, "vet");
    tb.addSpacer(2);
    if (tr) { tekst(tb, tr.naam + (tr.km ? " · " + tr.km + " km" : ""), 15, inkt, "vet", grootte === "large" ? 2 : 1); tekst(tb, trWanneer, 13, grijs); }
    else tekst(tb, "Geen training gepland", 14, grijs, null, 2);
    tb.addSpacer();

    w.addSpacer(6);
    // Agenda
    const max = grootte === "large" ? 4 : 1;
    if (ag.length) {
      ag.slice(0, max).forEach((a, i) => {
        const r = w.addStack(); r.centerAlignContent();
        icoon(r, "calendar", 13, i ? grijs : blauw); r.addSpacer(6);
        tekst(r, a.tijd, 14, i ? grijs : blauw, "vet"); r.addSpacer(8); tekst(r, a.t, 14, inkt); r.addSpacer();
        if (i < max - 1) w.addSpacer(4);
      });
    } else { const r = w.addStack(); r.centerAlignContent(); icoon(r, "calendar", 13, grijs); r.addSpacer(6); tekst(r, "Niets meer in je agenda vandaag", 14, grijs); }

    w.addSpacer();
    // Thuis (in medium staat dit in de kop)
    if (th && grootte === "large") { const r = w.addStack(); r.centerAlignContent(); thuisRegel(r, th); }
    if (false) {
      const r = w.addStack(); r.centerAlignContent();
      icoon(r, th.lampenAan ? "lightbulb.fill" : "lightbulb", 13, th.lampenAan ? geel : grijs); r.addSpacer(4);
      tekst(r, th.lampenAan ? th.lampenAan + (th.lampenAan > 1 ? " lampen aan" : " lamp aan") : "Alle lampen uit", 13, th.lampenAan ? inkt : grijs);
      r.addSpacer();
      if (th.vermogen != null) {
        const terug = th.vermogen < 0;
        icoon(r, terug ? "sun.max.fill" : "bolt.fill", 13, terug ? groen : geel); r.addSpacer(4);
        tekst(r, (terug ? Math.abs(th.vermogen) + " W terug" : th.vermogen + " W"), 13, terug ? groen : inkt, "vet");
      }
    }
  }
}

if (config.runsInWidget) Script.setWidget(w); else await w.presentMedium();
Script.complete();

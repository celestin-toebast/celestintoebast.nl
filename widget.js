// Stip-widget voor Scriptable (iPhone). Zet je widget-sleutel in "Parameter" van de widget.
// Drie gelijke tegels: weer, training (beste moment), agenda. Kop: datum + lampen/stroom thuis.
const API = "https://okatsqzqhurtqxsulioe.supabase.co/functions/v1/mijn?a=widget&t=";
const sleutel = (args.widgetParameter || "").trim();
const fam = config.widgetFamily || "medium";

const C = (l, d) => new Color(d || l); // Stip-stijl: altijd donker
const rood = C("#ef2b32", "#ef2b32"), inkt = C("#16181b", "#f4f5f6"), grijs = C("#6b7178", "#9aa0a8");
const vlak = C("#1b1d21", "#1b1d21"), achter = C("#101114", "#101114");
const geel = C("#b45309", "#f5b83d"), blauw = C("#2f62d0", "#7aa2ff"), groen = C("#1a7f37", "#4cc26a");

// Widgetmaten per schermbreedte (punten), zodat alles exact uitlijnt.
const MATEN = { 430: [170, 364, 170, 382], 428: [170, 364, 170, 382], 414: [169, 360, 169, 379], 402: [162, 344, 162, 362], 393: [158, 338, 158, 354], 390: [158, 338, 158, 354], 375: [155, 329, 155, 345], 360: [155, 329, 155, 345] };
const sw = Math.round(Device.screenSize().width);
const m = MATEN[sw] || MATEN[390];
const W = fam === "small" ? m[0] : m[1], H = fam === "large" ? m[3] : fam === "small" ? m[0] : m[2];
const PAD = 14, GAP = 8, KOP = 22;

async function laad() {
  if (!sleutel) return { fout: "Zet je widget-sleutel in Parameter" };
  try {
    const r = new Request(API + encodeURIComponent(sleutel)); r.timeoutInterval = 20;
    const d = await r.loadJSON();
    if (d && d.tijd) { Keychain.set("mijn-widget", JSON.stringify(d)); return d; }
    return { fout: "Sleutel onbekend" };
  } catch (e) {
    try { return JSON.parse(Keychain.get("mijn-widget")); } catch (x) { return { fout: "Geen verbinding" }; }
  }
}
function tekst(st, t, maat, kleur, gewicht, regels) {
  const x = st.addText(String(t));
  x.font = gewicht === "groot" ? Font.boldRoundedSystemFont(maat) : gewicht === "vet" ? Font.semiboldSystemFont(maat) : Font.mediumSystemFont(maat);
  x.textColor = kleur || inkt; x.lineLimit = regels || 1; x.minimumScaleFactor = gewicht === "groot" ? 0.6 : 0.8;
  return x;
}
function icoon(st, naam, maat, kleur) {
  const s = SFSymbol.named(naam) || SFSymbol.named("circle"); s.applyFont(Font.semiboldSystemFont(maat));
  const i = st.addImage(s.image); i.imageSize = new Size(maat + 2, maat + 2); i.tintColor = kleur; return i;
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
const dag = (iso) => { const s = new Date(iso + "T12:00").toLocaleDateString("nl-NL", { weekday: "short" }).replace(".", ""); return s.charAt(0).toUpperCase() + s.slice(1); };

// Eén tegel: label bovenaan, grote waarde, onderregel. Alle tegels dezelfde opbouw en maat.
function tegel(rij, b, h, t) {
  const s = rij.addStack(); s.layoutVertically(); s.size = new Size(b, h);
  s.backgroundColor = vlak; s.cornerRadius = 16; s.setPadding(10, 12, 10, 10);
  const l = s.addStack(); l.centerAlignContent(); icoon(l, t.icoon, 12, t.kleur); l.addSpacer(5); tekst(l, t.label, 12, t.kleur, "vet"); l.addSpacer();
  s.addSpacer();
  tekst(s, t.waarde, 26, t.leeg ? grijs : inkt, "groot");
  s.addSpacer(2);
  tekst(s, t.onder, 13, grijs, null, 1);
  return s;
}

const d = await laad();

// ---- Vergrendelscherm (klein, één kleur) ----
if (fam.startsWith("accessory")) {
  const v = new ListWidget(); v.url = "https://celestintoebast.nl";
  v.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  const wr = d.weer, tr = d.training, th = d.thuis, ag = d.agenda || [];
  const wit = Color.white(), half = new Color("#ffffff", 0.7);
  const loop = tr ? (tr.vandaag ? (tr.beste ? "Lopen " + tr.beste : "Training vandaag") : dag(tr.datum) + " " + tr.naam) : "Rustdag";
  if (fam === "accessoryInline") {
    tekst(v, d.fout ? "Stip" : `${loop}${wr ? " · " + wr.temp + "°" : ""}`, 13, wit, "vet");
  } else if (fam === "accessoryCircular") {
    v.addAccessoryWidgetBackground = true;
    const c = v.addStack(); c.layoutVertically(); c.centerAlignContent();
    const r1 = c.addStack(); r1.addSpacer(); icoon(r1, wr ? weerIcoon(wr.tekst) : "cloud", 14, wit); r1.addSpacer();
    const r2 = c.addStack(); r2.addSpacer(); tekst(r2, wr ? wr.temp + "°" : "–", 18, wit, "groot"); r2.addSpacer();
  } else {
    if (d.fout) { tekst(v, "Stip: " + d.fout, 13, wit, null, 3); }
    else {
      const rij = (ic, t, kleur, gew) => { const r = v.addStack(); r.centerAlignContent(); icoon(r, ic, 12, kleur); r.addSpacer(5); tekst(r, t, 14, kleur, gew); r.addSpacer(); };
      rij("figure.run", loop, wit, "vet");
      if (wr) rij(weerIcoon(wr.tekst), `${wr.temp}° · ${wr.regen}% regen`, half);
      if (ag.length) rij("calendar", `${ag[0].tijd} ${ag[0].t}`, half);
      else if (th) rij(th.lampenAan ? "lightbulb.fill" : "lightbulb", th.lampenAan ? th.lampenAan + (th.lampenAan > 1 ? " lampen aan" : " lamp aan") : "Lampen uit", half);
    }
  }
  if (config.runsInAccessoryWidget || config.runsInWidget) Script.setWidget(v); else await v.presentAccessoryRectangular();
  Script.complete();
} else {

const w = new ListWidget();
w.backgroundColor = achter;
w.setPadding(PAD, PAD, PAD, PAD);
w.url = "https://celestintoebast.nl";
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

// Kop: datum links, thuis rechts — op één lijn met de tegels eronder.
const kop = w.addStack(); kop.size = new Size(W - 2 * PAD, KOP); kop.centerAlignContent();
const datum = new Date().toLocaleDateString("nl-NL", { weekday: fam === "small" ? "short" : "long", day: "numeric", month: "short" }).replace(".", "");
const dk = kop.addStack(); dk.bottomAlignContent();
tekst(dk, datum.charAt(0).toUpperCase() + datum.slice(1), 15, inkt, "vet"); dk.addSpacer(2);
const pv = dk.addStack(); pv.layoutVertically(); pv.addSpacer(); const stip = pv.addStack(); stip.size = new Size(5, 5); stip.cornerRadius = 2.5; stip.backgroundColor = rood; pv.addSpacer(3);
kop.addSpacer();
if (d.thuis && fam !== "small" && !d.fout) {
  const th = d.thuis;
  icoon(kop, th.lampenAan ? "lightbulb.fill" : "lightbulb", 12, th.lampenAan ? geel : grijs); kop.addSpacer(4);
  tekst(kop, th.lampenAan ? String(th.lampenAan) : "Uit", 13, th.lampenAan ? inkt : grijs, "vet");
  if (th.vermogen != null) {
    const terug = th.vermogen < 0; kop.addSpacer(12);
    icoon(kop, terug ? "sun.max.fill" : "bolt.fill", 12, terug ? groen : geel); kop.addSpacer(4);
    tekst(kop, Math.abs(th.vermogen) + " W", 13, terug ? groen : inkt, "vet");
  }
}
w.addSpacer(GAP);

if (d.fout) {
  tekst(w, d.fout, 15, grijs, null, 3); w.addSpacer();
} else {
  const wr = d.weer, tr = d.training, ag = d.agenda || [];
  const tWeer = wr ? { icoon: weerIcoon(wr.tekst), kleur: geel, label: "Weer", waarde: wr.temp + "°", onder: wr.regen + "% · " + wr.min + "–" + wr.max + "°" }
                   : { icoon: "cloud", kleur: geel, label: "Weer", waarde: "–", onder: "geen data", leeg: true };
  const tTrain = tr ? { icoon: "figure.run", kleur: rood, label: "Training", waarde: tr.vandaag ? (tr.beste || "Vandaag") : dag(tr.datum), onder: tr.naam + (tr.km ? " · " + tr.km + " km" : "") }
                    : { icoon: "figure.run", kleur: rood, label: "Training", waarde: "Rust", onder: "niets gepland", leeg: true };
  const tAg = ag.length ? { icoon: "calendar", kleur: blauw, label: "Agenda", waarde: ag[0].tijd === "hele dag" ? "Hele dag" : ag[0].tijd, onder: ag[0].t }
                        : { icoon: "calendar", kleur: blauw, label: "Agenda", waarde: "Vrij", onder: "niets meer vandaag", leeg: true };

  const binnen = W - 2 * PAD;
  if (fam === "small") {
    const rij = w.addStack(); tegel(rij, binnen, H - 2 * PAD - KOP - GAP, tTrain.leeg ? tWeer : tTrain);
  } else {
    const hTegel = fam === "large" ? 118 : H - 2 * PAD - KOP - GAP;
    const b = Math.floor((binnen - 2 * GAP) / 3);
    const rij = w.addStack(); rij.spacing = GAP;
    tegel(rij, b, hTegel, tWeer); tegel(rij, b, hTegel, tTrain); tegel(rij, binnen - 2 * b - 2 * GAP, hTegel, tAg);
    if (fam === "large") {
      w.addSpacer(GAP + 4);
      tekst(w, "Vandaag", 13, grijs, "vet"); w.addSpacer(6);
      if (!ag.length) tekst(w, "Niets meer in je agenda", 15, grijs);
      ag.slice(0, 5).forEach((a) => {
        const r = w.addStack(); r.size = new Size(binnen, 30); r.centerAlignContent();
        const tijd = r.addStack(); tijd.size = new Size(70, 30); tijd.centerAlignContent(); tekst(tijd, a.tijd, 15, blauw, "vet"); tijd.addSpacer();
        tekst(r, a.t, 15, inkt); r.addSpacer();
      });
    }
  }
  w.addSpacer();
}

if (config.runsInWidget) Script.setWidget(w); else await (fam === "large" ? w.presentLarge() : fam === "small" ? w.presentSmall() : w.presentMedium());
Script.complete();
}

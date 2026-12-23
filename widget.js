// Stip-widget voor Scriptable (iPhone). Kopieer hem uit Stip (Instellingen, Uitleg widget): dan zit je sleutel er al in.
// Parameter van de widget mag leeg blijven.
// Idee, Herinner en Kopen vragen het in Scriptable zelf en slaan direct op. De rest opent Safari: iOS kan vanuit een widget geen app op het beginscherm openen (webapp:// getest op 23-12-2026, doet niets).
// Stip staat links en zegt wat nu het belangrijkst is. Hij kijkt mee met tijd, weer, training en agenda.
// Tikken (middel en groot): Stip, tekst en tegels openen het juiste scherm, "Idee" vraagt meteen wat je bedacht hebt.
// Klein heeft van iOS maar één tikplek: die opent Stip.
const API = "https://okatsqzqhurtqxsulioe.supabase.co/functions/v1/mijn?a=widget&t=";
const PLAATJE = "1"; // ophogen als de plaatjes in icons/widget veranderen
const EIGEN = ""; // je widget-sleutel; Stip vult hem in bij Kopieer script. Nooit in git zetten.
const SNEL = ""; // je Siri-sleutel, ook ingevuld door Stip: hiermee slaan Idee, Herinner en Kopen direct op
const param = String(args.widgetParameter || "").trim();
const APP = "https://celestintoebast.nl/";
const sleutel = EIGEN || (param.match(/[0-9a-f]{48}/i) || [""])[0];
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
const PAD = 16; // de rand die iOS zelf om de inhoud zet

async function laad() {
  if (!sleutel) return { fout: "Geen sleutel. Kopieer het script opnieuw uit Stip" };
  try {
    const r = new Request(API + encodeURIComponent(sleutel)); r.timeoutInterval = 20;
    const txt = await r.loadString(), code = r.response ? r.response.statusCode : 0;
    // Een foute sleutel is geen storing: dan geen oude gegevens tonen, maar zeggen wat er mis is.
    if (code === 404 || code === 401) return { fout: "Sleutel klopt niet. Kopieer het script opnieuw uit Stip" };
    const d = JSON.parse(txt);
    if (d && d.tijd) { Keychain.set("mijn-widget", JSON.stringify(d)); return d; }
    throw new Error("geen gegevens");
  } catch (e) {
    try { return Object.assign(JSON.parse(Keychain.get("mijn-widget")), { oud: true }); } catch (x) { return { fout: "Geen verbinding" }; }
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

const isoDag = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
const klok = (x) => `${String(x.getHours()).padStart(2, "0")}:${String(x.getMinutes()).padStart(2, "0")}`;

// Zonder verbinding komen de gegevens uit het geheugen: haal weg wat niet meer klopt.
function opschonen(d, nu) {
  if (d.fout || !d.oud) return d;
  const om = new Date(d.tijd), vandaag = isoDag(nu);
  if (nu - om > 2 * 3600e3) { d.weer = null; d.thuis = null; }
  d.agenda = isoDag(om) === vandaag ? (d.agenda || []).filter((a) => a.tijd === "hele dag" || a.tijd >= klok(nu)) : [];
  if (d.training) { if (d.training.datum < vandaag) d.training = null; else d.training.vandaag = d.training.datum === vandaag; }
  return d;
}

// Wat Stip doet, wat hij zegt en waar een tik op zijn tekst heen gaat. Het eerste dat past, wint.
function stipNu(d, nu) {
  if (d.fout) return { doet: "oeps", zegt: d.fout + ".", naar: "" };
  const u = nu.getHours(), wr = d.weer, tr = d.training, ag = d.agenda || [];
  const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)), nuMin = u * 60 + nu.getMinutes();
  const nat = wr && /regen|bui|onweer|ijzel/.test(wr.tekst) && !/sneeuw/.test(wr.tekst);
  const kerst = nu.getMonth() === 11 && nu.getDate() >= 24 && nu.getDate() <= 26;
  const eerst = ag.find((a) => a.tijd !== "hele dag"), heleDag = ag.find((a) => a.tijd === "hele dag");
  const loopt = tr && tr.vandaag, over = loopt && tr.beste ? min(tr.beste) - nuMin : null;
  const loop = tr ? tr.naam + (tr.km ? ", " + tr.km + " km" : "") : "";

  if (u >= 23 || u < 6) {
    const morgen = new Date(nu); if (u >= 23) morgen.setDate(morgen.getDate() + 1);
    return { doet: "slaapt", zegt: tr && tr.datum === isoDag(morgen) ? "Slaap lekker. Straks: " + loop + "." : "Zzz… slaap lekker.", naar: "" };
  }
  if (eerst && min(eerst.tijd) - nuMin <= 60) return { doet: "noteert", zegt: `Zo meteen, ${eerst.tijd}: ${eerst.t}`, naar: "#ga:agenda" };
  if (over !== null && over >= -30 && over <= 90) return { doet: "hardlopen", zegt: (over > 15 ? `Om ${tr.beste} lopen: ` : "Tijd om te lopen: ") + loop + ".", naar: "" };
  // Hieronder: zijn kleren volgen het weer en de tijd, zijn tekst het nieuws van de dag.
  const doet = kerst ? "kerst" : nat ? "regen" : u < 10 ? "koffie" : wr && /zonnig/.test(wr.tekst) && wr.temp >= 18 && u < 21 ? "zon" : "rustig";
  if (nat) return { doet, zegt: "Neem je paraplu mee." + (over > 0 ? ` Lopen kan het best om ${tr.beste}.` : ""), naar: "" };
  if (over > 0) return { doet, zegt: `Lopen kan vandaag het best om ${tr.beste}.`, naar: "" };
  if (eerst) return { doet, zegt: `Om ${eerst.tijd}: ${eerst.t}`, naar: "#ga:agenda" };
  if (kerst) return { doet, zegt: "Fijne kerst!", naar: "" };
  if (heleDag) return { doet, zegt: "Vandaag: " + heleDag.t, naar: "#ga:agenda" };
  if (wr && wr.regen >= 60 && u < 18) return { doet, zegt: `Kans op regen: ${wr.regen}%. Denk aan je jas.`, naar: "" };
  if (doet === "zon") return { doet, zegt: "Lekker weer! Ga even naar buiten.", naar: "" };
  if (tr && !tr.vandaag) return { doet, zegt: `${u < 12 ? "Goedemorgen!" : "Vandaag vrij."} ${dag(tr.datum)}: ${loop}.`, naar: "" };
  return { doet, zegt: (u < 12 ? "Goedemorgen!" : u < 18 ? "Goedemiddag!" : "Goedenavond!") + " Niets op de planning.", naar: "" };
}

// Plaatje van Stip: één keer ophalen, daarna van de telefoon zelf.
async function plaatje(naam) {
  const fm = FileManager.local(), pad = fm.joinPath(fm.documentsDirectory(), `stip-${naam}-${PLAATJE}.png`);
  try { if (fm.fileExists(pad)) { const i = fm.readImage(pad); if (i) return i; } } catch (e) {}
  try {
    const r = new Request(`${APP}icons/widget/${naam}.png?v=${PLAATJE}`); r.timeoutInterval = 10;
    const i = await r.loadImage();
    if (r.response && r.response.statusCode !== 200) return null;
    try { fm.writeImage(pad, i); } catch (e) {}
    return i;
  } catch (e) { return null; }
}
function zetStip(st, img, breed) {
  const hoog = Math.round(breed * 1.03), r = st.addStack(); r.size = new Size(breed, hoog); r.centerAlignContent();
  if (img) { const i = r.addImage(img); i.imageSize = new Size(breed, hoog); }
  else { const p = r.addStack(); p.size = new Size(breed * 0.6, breed * 0.6); p.cornerRadius = breed * 0.3; p.backgroundColor = rood; }
  return r;
}
// Klein tegeltje: icoon boven, waarde eronder.
function tegel(rij, b, h, t) {
  const s = rij.addStack(); s.layoutVertically(); s.size = new Size(b, h); s.url = APP + (t.naar || "");
  s.backgroundColor = vlak; s.cornerRadius = 13; s.setPadding(7, 8, 7, 3);
  const l = s.addStack(); l.centerAlignContent(); icoon(l, t.icoon, 11, t.kleur); l.addSpacer(4); tekst(l, t.label, 10, grijs, "vet"); l.addSpacer();
  s.addSpacer();
  tekst(s, t.waarde, 16, t.leeg ? grijs : inkt, "groot");
}
// Vragen en opslaan via dezelfde weg als Siri (?a=snel). Lukt het niet, dan blijft je tekst staan.
const VRAAG = {
  idee: { soort: "idee", titel: "Nieuw idee", uitleg: "Komt in je Inbox in Obsidian.", vb: "Wat heb je bedacht?" },
  herinner: { soort: "herinnering", titel: "Herinnering", uitleg: "Met tijd, bv. morgen om 9 uur container buiten. Zonder tijd: over een uur.", vb: "Waar moet ik aan denken?" },
  kopen: { soort: "aankoop", titel: "Kopen", uitleg: "Komt op je aankooplijst.", vb: "Wat heb je nodig?" }
};
async function vraag(v) {
  let tekst = "", fout = SNEL ? "" : "Geen sleutel. Kopieer het script opnieuw uit Stip.";
  while (true) {
    const a = new Alert(); a.title = v.titel; a.message = fout || v.uitleg;
    a.addTextField(v.vb, tekst); a.addAction("Opslaan"); a.addCancelAction("Annuleer");
    if (await a.presentAlert() === -1) return;
    tekst = a.textFieldValue(0).trim();
    if (!tekst) { fout = "Typ of spreek eerst iets in."; continue; }
    if (!SNEL) continue;
    try {
      const r = new Request(API.split("?")[0] + "?a=snel"); r.method = "POST"; r.timeoutInterval = 25;
      r.headers = { "Content-Type": "application/json" }; r.body = JSON.stringify({ t: SNEL, tekst, soort: v.soort });
      const antwoord = await r.loadString(), code = r.response ? r.response.statusCode : 0;
      if (code === 200) { const k = new Alert(); k.title = "Opgeslagen"; k.message = antwoord; k.addAction("Oké"); await k.presentAlert(); return; }
      fout = code === 404 ? "Sleutel klopt niet. Kopieer het script opnieuw uit Stip." : "Niet opgeslagen. Probeer het nog eens.";
    } catch (e) { fout = "Geen antwoord van Stip. Kijk eerst of het toch is opgeslagen."; }
  }
}
function vraagLink(naam, web) {
  if (!SNEL) return APP + web;
  const u = URLScheme.forRunningScript(); return u + (u.includes("?") ? "&" : "?") + "wat=" + naam;
}
function knop(rij, b, h, naam, label, link, vol) {
  const s = rij.addStack(); s.size = new Size(b, h); s.centerAlignContent(); s.url = link;
  s.backgroundColor = vol ? rood : vlak; s.cornerRadius = h / 2;
  icoon(s, naam, 11, vol ? Color.white() : inkt); s.addSpacer(4); tekst(s, label, 13, vol ? Color.white() : inkt, "vet");
}

const nu = new Date();
const wat = !config.runsInWidget && args.queryParameters ? VRAAG[args.queryParameters.wat] : null;
if (wat) { await vraag(wat); Script.complete(); }
const d = wat ? null : opschonen(await laad(), nu);

// ---- Vergrendelscherm (klein, één kleur) ----
if (wat) { /* klaar: er is iets opgeslagen of geannuleerd */ }
else if (fam.startsWith("accessory")) {
  const v = new ListWidget(); v.url = APP;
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

const zin = stipNu(d, nu), beeld = await plaatje(zin.doet);
const w = new ListWidget();
w.backgroundColor = achter;
w.setPadding(0, 0, 0, 0);
w.url = APP;
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
const binnen = W - 2 * PAD, hoogte = H - 2 * PAD;
const wr = d.weer, tr = d.training, ag = d.agenda || [];

if (fam === "small") {
  // Klein: Stip met het weer ernaast, daaronder wat hij zegt.
  const boven = w.addStack(); boven.size = new Size(binnen, 76); boven.topAlignContent();
  zetStip(boven, beeld, 74); boven.addSpacer();
  if (wr) { const k = boven.addStack(); k.layoutVertically(); const r = k.addStack(); r.addSpacer(); icoon(r, weerIcoon(wr.tekst), 14, geel); k.addSpacer(2); const g = k.addStack(); g.addSpacer(); tekst(g, wr.temp + "°", 20, inkt, "groot"); }
  w.addSpacer(6);
  const z = w.addStack(); z.size = new Size(binnen, hoogte - 82); z.topAlignContent(); tekst(z, zin.zegt, 13, inkt, "vet", 3); z.addSpacer();
} else {
  const HB = MATEN[sw] ? m[2] - 2 * PAD : 130, SB = 92, R = binnen - SB - 10, TH = 50;
  const blok = w.addStack(); blok.size = new Size(binnen, HB); blok.topAlignContent();

  // Links: Stip met de knop voor een idee
  const l = blok.addStack(); l.layoutVertically(); l.size = new Size(SB, HB);
  const s = zetStip(l, beeld, SB); s.url = APP; l.addSpacer();
  const kr = l.addStack(); knop(kr, SB, 28, "lightbulb.fill", "Idee", vraagLink("idee", "#add:idee"), true);
  blok.addSpacer(10);

  // Rechts: datum en thuis, wat Stip zegt, drie tegels
  const r = blok.addStack(); r.layoutVertically(); r.size = new Size(R, HB);
  const kop = r.addStack(); kop.size = new Size(R, 18); kop.centerAlignContent();
  const datum = nu.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
  tekst(kop, datum.charAt(0).toUpperCase() + datum.slice(1), 13, grijs, "vet"); kop.addSpacer();
  if (d.oud) { icoon(kop, "wifi.slash", 11, grijs); kop.addSpacer(4); tekst(kop, klok(new Date(d.tijd)), 12, grijs, "vet"); }
  else if (d.thuis) {
    const th = d.thuis, t = kop.addStack(); t.centerAlignContent(); t.url = APP + "#ga:huis";
    icoon(t, th.lampenAan ? "lightbulb.fill" : "lightbulb", 11, th.lampenAan ? geel : grijs); t.addSpacer(3);
    tekst(t, th.lampenAan ? String(th.lampenAan) : "Uit", 12, th.lampenAan ? inkt : grijs, "vet");
    if (th.vermogen != null) {
      const terug = th.vermogen < 0; t.addSpacer(8);
      icoon(t, terug ? "sun.max.fill" : "bolt.fill", 11, terug ? groen : geel); t.addSpacer(3);
      tekst(t, Math.abs(th.vermogen) + " W", 12, terug ? groen : inkt, "vet");
    }
  }
  r.addSpacer(4);
  const z = r.addStack(); z.size = new Size(R, HB - 18 - 4 - 8 - TH); z.centerAlignContent(); z.url = APP + zin.naar;
  tekst(z, zin.zegt, 16, inkt, "vet", 2); z.addSpacer();
  r.addSpacer(8);
  const rij = r.addStack(); rij.spacing = 6; const b = Math.floor((R - 12) / 3);
  tegel(rij, b, TH, wr ? { icoon: weerIcoon(wr.tekst), kleur: geel, label: wr.regen + "%", waarde: wr.temp + "°" } : { icoon: "cloud", kleur: geel, label: "Weer", waarde: "–", leeg: true });
  tegel(rij, b, TH, tr ? { icoon: "figure.run", kleur: rood, label: tr.km ? tr.km + " km" : "Lopen", waarde: tr.vandaag ? (tr.beste || "Vandaag") : dag(tr.datum) } : { icoon: "figure.run", kleur: rood, label: "Lopen", waarde: "Rust", leeg: true });
  tegel(rij, R - 2 * b - 12, TH, Object.assign({ icoon: "calendar", kleur: blauw, label: "Agenda", naar: "#ga:agenda" }, ag.length ? { waarde: ag[0].tijd === "hele dag" ? "Dag" : ag[0].tijd } : { waarde: "Vrij", leeg: true }));

  if (fam === "large") {
    // Groot: ook de agenda van vandaag en drie knoppen
    w.addSpacer(16);
    const lijst = w.addStack(); lijst.layoutVertically(); lijst.size = new Size(binnen, hoogte - HB - 16 - 12 - 38); lijst.url = APP + "#ga:agenda";
    tekst(lijst, "Vandaag", 13, grijs, "vet"); lijst.addSpacer(6);
    if (!ag.length) tekst(lijst, d.fout ? "Geen gegevens" : "Niets meer in je agenda", 15, grijs);
    ag.slice(0, 3).forEach((a) => {
      const q = lijst.addStack(); q.size = new Size(binnen, 32); q.centerAlignContent();
      const tijd = q.addStack(); tijd.size = new Size(74, 32); tijd.centerAlignContent(); tekst(tijd, a.tijd, 15, blauw, "vet"); tijd.addSpacer();
      tekst(q, a.t, 15, inkt); q.addSpacer();
    });
    lijst.addSpacer(); w.addSpacer(12);
    const kn = w.addStack(); kn.spacing = 8; const kb = Math.floor((binnen - 16) / 3);
    knop(kn, kb, 38, "bell.fill", "Herinner", vraagLink("herinner", "#add:herinnering")); knop(kn, kb, 38, "cart.fill", "Kopen", vraagLink("kopen", "#add:aankoop")); knop(kn, binnen - 2 * kb - 16, 38, "house.fill", "Thuis", APP + "#ga:huis");
  }
}

if (config.runsInWidget) Script.setWidget(w); else await (fam === "large" ? w.presentLarge() : fam === "small" ? w.presentSmall() : w.presentMedium());
Script.complete();
}

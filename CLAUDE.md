# Voor Claude: Stip

Stip is de persoonlijke AI-assistent van Célestin op https://celestintoebast.nl (PWA op zijn iPhone). Nederlands, eenvoudige taal.

## Indeling
- `index.html`, `app.js`, `app.css`, `sw.js`, `manifest.webmanifest`, `config.js`: de app (geen build-stap).
- `stip/`: het 3D-poppetje. `stip3d.js` = figuur, emoties en spullen, `stip-app.js` = plek, reacties en wat hij uit zichzelf doet (nacht, kerst, regen, koffie, zon), `three-0.170.min.js` = 3D-bibliotheek (ongewijzigd). `icons/stip.png` is het plaatje zolang 3D laadt.
- `stip/spel.js`: Stip Sprint, het renspel, met `spel-wereld.js` (omgevingen, dingen op straat, gloed) en `spel-mech.js` (het figuur, een drakenvechter; vormen in `held-lijf.js`, gegenereerd, niet met de hand aanpassen). In de spelletjes is Stip die draak, in de app het pluizige bolletje (laadt pas bij tikken; record, sleutels en upgrades staan in localStorage `stip:spel`). Nieuwe versie: ook `?v=` bij de import in app.js ophogen.
- `stip/plein.js`: het speelplein, een drakeneiland met een poort naar elk spel, een kleedkamer en niveaus. `plein-wereld.js` = het eiland, `plein-stijl.js` = gezamenlijke materialen, kleuren, bomen en lantaarns (nieuwe spellen gebruiken die ook), `plein-<id>.js` = één spel per bestand, `plein-bord.js` = de poort Bordspellen (menu, spelers, camera, computer/1 telefoon/2 telefoons) met per spel `plein-bord-vier.js`, `-gans.js`, `-zee.js` en `-kaart.js` (Drakenstapel, eigen kaartspel), `plein-casino.js` = de poort Casino (zaal en menu, één beurs met speelfiches) met per tafel `plein-blackjack.js`, `plein-roulette.js` en `plein-poker.js`; `plein-casino-kit.js` = kaarten, fiches en tafels die ze delen, `plein-casino-regels.js` = regels, kansen en beste zet van blackjack en roulette, `plein-poker-regels.js` = kaarten, regels en bots van poker, `plein-duo.js` = DUO CHAOS (negen rondes in tekst, via het menu van Drakentrivia) met de teksten in `plein-duo-tekst.js`, `plein-vragen.js` en `plein-woorden.js` = quizvragen en tekenwoorden, `personages.js` = wie je kunt zijn, `stip-lijf.js` = Stip als poppetje (zijn hoofd uit stip3d.js op een lijf, even groot als de draken; het losse bolletje is `maakBolletje`), `pas.js` = lopen en rennen zonder glijden voor alle figuren (geef `stap` de echte snelheid), `jade.js` = de groene drakin (vormen in `jade-lijf.js`, gegenereerd, niet met de hand aanpassen), `storm.js` en `brok.js` = de blauwe bliksemdraak en de gouden rotsdraak (beweging en huid samen in `draken.js`, vormen in `storm-lijf.js` en `brok-lijf.js`, gegenereerd, niet met de hand aanpassen), `plein-wordt.js` = Stip die bij aankomst in je personage verandert. Elk personage draagt de witte krul van Stip (`maakKrul` in stip3d.js, plek per figuur in `krul`). Nieuw spel = een regel in `POORTEN` plus een bestand. Voortgang staat in localStorage `stip:plein`; sleutels gedeeld in `stip:spel`.
- `samen/index.html`: gastpagina om mee te spelen via een QR-code, zonder inloggen en zonder gegevens uit Stip. `stip/samen.js` = verbinding tussen maximaal vier telefoons via Supabase Realtime (alleen doorgeven, niets bewaren), `stip/qr.js` = de QR-code. Een spel dat samen kan (twee spelers) krijgt `samen: true` in `POORTEN` en dan `ctx.samen`; de race (twee tot vier) zit in `spel.js` (`race`).
- `tv/index.html`: het tv-scherm, open op een laptop en op de tv gezet. `mee/index.html`: de telefoon als bediening. `stip/tv.js` = eiland, spelers en regie, `tv-lijn.js` = verbinding (de tv bepaalt wat elke telefoon toont), `tv-mee.js` = de schermen op de telefoon, `tv-quiz.js` en `tv-teken.js` = de spellen. Nieuw tv-spel = een regel in `SPELLEN` plus een bestand.
- Edities: `EDITIES` in `personages.js` zegt wie de vier spelers zijn. Nu alleen draken.
- `widget.js`: Scriptable-widget voor het iPhone-beginscherm.
- `winkel/`: winkelscherm (`index.html`) en beheerpagina (`beheer.html`) voor de tv in de winkel.
- `supabase/functions/mijn/index.ts`: Edge Function (agenda, Thuis/Home Assistant, Siri, widget, meldingen, cron).
- `supabase/*.sql`: pg_cron-taken.

## Regels
- Deze repo is **openbaar**: geen privé- of huisgegevens, prijzen, tokens of sleutels in git. Gegevens staan in Supabase (`mijn_items`).
- Bij elke wijziging aan de app: `?v=` in index.html, samen/index.html, tv/index.html en mee/index.html en de cache-naam in sw.js ophogen, en "Versie" in app.js.
- Pushen naar `main` = live via GitHub Pages.
- De Edge Function wordt gedeployd via het Supabase-dashboard (codevenster → Deploy updates), "Verify JWT" uit.
- Home Assistant staat sinds 23-12-2026 tijdelijk uit, tot het eigen huis in Wezep. De code blijft staan. Weer aan: `thuisAan: true` in config.js én Supabase-secret `THUIS_AAN` op 1. Ochtend-, week- en sportmelding lopen nog wel via Home Assistant.
- NickelRun-gegevens alleen lezen. Home Assistant is het huis van zijn ouders: lampen van de ouders niet automatiseren zonder overleg.
- Na werk: projectnotitie `Projecten/Stip.md` in de Obsidian-kluis (Vaultlestin) bijwerken.

// Vragen voor Drakentrivia. Kies alleen feiten die vaststaan en niet verouderen (geen records van nu, geen "op dit moment").
// SOORTEN: niveau (1 makkelijk, 2 gewoon, 3 moeilijk) | vraag | goede antwoord | fout | fout | fout. De volgorde wordt tijdens het spel gehusseld.
// WAAR: 1 = waar, 0 = niet waar | zin. SCHAT: vraag | antwoord | laagste | hoogste | stap | eenheid.
const lees = (t) => t.trim().split('\n').map((r) => r.split('|').map((x) => x.trim())), vr = (t) => lees(t).map(([n, ...q]) => [+n, ...q]);

// korte code van een vraag (3 tekens), om te onthouden welke al geweest zijn. Blijft gelijk als vragen verschuiven
export const code = (t) => { let h = 7; for (const c of t) h = (h * 387 + c.charCodeAt(0)) >>> 0; return (h % 46656).toString(36).padStart(3, '0'); };

export const SOORTEN = {
  dieren: ['Dieren', vr(`
1|Hoeveel poten heeft een spin?|Acht|Zes|Tien|Twaalf
1|Wat eet een panda het liefst?|Bamboe|Eucalyptus|Vis|Gras
1|Hoe heet een groep wolven?|Roedel|Kudde|Zwerm|School
1|Welk dier bouwt een dam?|Bever|Otter|Muskusrat|Das
1|Welk dier hangt ondersteboven als het slaapt?|Vleermuis|Egel|Bever|Das
1|Welk dier heeft zwart-witte strepen over zijn hele lijf?|Zebra|Das|Panda|Giraffe
1|Hoe heet het jong van een paard?|Veulen|Kalf|Lam|Big
1|Hoe heet het jong van een varken?|Big|Lam|Kuiken|Kalf
1|Welk dier heeft een slurf?|Olifant|Neushoorn|Nijlpaard|Kameel
1|Waar draagt een kangoeroe haar jong?|In haar buidel|Op haar rug|In haar bek|Op haar staart
1|Wat wordt een rups later?|Een vlinder|Een kever|Een spin|Een worm
1|Hoe heet het jong van een koe?|Kalf|Veulen|Lam|Big
1|Welk dier draagt zijn huisje op zijn rug?|Slak|Worm|Kikker|Egel
1|Wat is het snelste landdier?|Jachtluipaard|Leeuw|Antilope|Struisvogel
1|Wat is het grootste dier dat ooit geleefd heeft?|Blauwe vinvis|Olifant|Potvis|Tyrannosaurus
1|Wat verliest een edelhert elk jaar?|Zijn gewei|Zijn staart|Zijn tanden|Zijn hoeven
1|Hoe heet een vrouwtjespaard?|Merrie|Ooi|Zeug|Teef
1|Welk landdier heeft de langste nek?|Giraffe|Kameel|Struisvogel|Alpaca
2|Hoeveel harten heeft een octopus?|Drie|Eén|Twee|Acht
2|Welke vogel kan achteruit vliegen?|Kolibrie|Zwaluw|Spreeuw|Valk
2|Hoe heet een mannetjesvarken?|Beer|Ram|Hengst|Reu
2|Hoe heet een mannetjesschaap?|Ram|Beer|Hengst|Reu
2|Hoe heet een vrouwtjesschaap?|Ooi|Zeug|Merrie|Teef
2|Hoe heet een mannetjeseend?|Woerd|Gent|Haan|Doffer
2|Van welk dier komt kasjmier?|Geit|Schaap|Konijn|Kameel
2|Bij welk zeedier draagt het mannetje de jongen?|Zeepaardje|Dolfijn|Zeehond|Krab
2|Uit hoeveel delen bestaat de maag van een koe?|Vier|Eén|Twee|Zes
2|In welk werelddeel leven in het wild geen pinguïns?|Europa|Antarctica|Afrika|Zuid-Amerika
2|Hoeveel poten heeft een insect?|Zes|Vier|Acht|Tien
2|Welk zoogdier kan echt vliegen?|Vleermuis|Vliegende eekhoorn|Luiaard|Kolibrie
2|Wat is de grootste katachtige?|Tijger|Leeuw|Jaguar|Luipaard
2|Wat voor dier is een walvis?|Een zoogdier|Een vis|Een reptiel|Een amfibie
2|Welke levende vogel legt de grootste eieren?|Struisvogel|Emoe|Zwaan|Adelaar
2|Wat eet een koala vooral?|Eucalyptusblad|Bamboe|Gras|Insecten
2|Welk dier is bekend om zijn kleurverandering?|Kameleon|Krokodil|Schildpad|Zebra
2|Welk van deze dieren is een buideldier?|Koala|Luiaard|Panda|Wasbeer
2|Waardoor worden flamingo’s roze?|Door hun eten|Door de zon|Door de kou|Door de regen
2|Welke vogel kan zijn kop bijna helemaal omdraaien?|Uil|Kip|Meeuw|Reiger
2|Hoeveel bulten heeft een dromedaris?|Eén|Twee|Drie|Geen
2|Welk van deze dieren houdt een winterslaap?|Egel|Konijn|Ree|Vos
2|Welk insect geeft licht in het donker?|Vuurvliegje|Krekel|Libel|Sprinkhaan
2|Hoe heet een grote groep vissen die samen zwemt?|School|Roedel|Kudde|Meute
3|Welke kleur heeft de huid van een ijsbeer?|Zwart|Wit|Bruin|Geel
3|Hoeveel nekwervels heeft een giraffe?|Zeven|Twaalf|Zestien|Twintig
3|Welk van deze zoogdieren legt eieren?|Vogelbekdier|Gordeldier|Luiaard|Stekelvarken
3|Welke kleur heeft het bloed van een octopus?|Blauw|Rood|Groen|Geel
3|Hoe heet een vrouwtjeskonijn?|Voedster|Ooi|Zeug|Teef
3|Hoe heet een mannetjesgans?|Gent|Woerd|Doffer|Reu
3|Hoe heet het hol van een das?|Burcht|Leger|Horst|Korf
3|Hoe heet de slaapplek van een haas?|Leger|Burcht|Horst|Korf
3|Wat is de grootste vis?|Walvishaai|Witte haai|Reuzenhaai|Orka
3|Hoeveel ogen hebben de meeste spinnen?|Acht|Twee|Vier|Tien
3|Waarmee kan een vlinder proeven?|Zijn poten|Zijn vleugels|Zijn ogen|Zijn achterlijf
3|Op welk eiland leven ringstaartmaki’s in het wild?|Madagaskar|Borneo|Sri Lanka|Tasmanië
3|In welk land leven komodovaranen in het wild?|Indonesië|Australië|India|Madagaskar
3|Wat voor dier is een axolotl?|Salamander|Vis|Slang|Kreeft
3|Welk dier heeft vingerafdrukken zoals een mens?|Koala|Egel|Panda|Zeehond
1|Welk dier maakt honing?|Bij|Mier|Vlinder|Kever
1|Hoe heet het jong van een hond?|Pup|Kitten|Kalf|Lam
1|Hoe heet het jong van een schaap?|Lam|Kalf|Big|Veulen
1|Welk dier rolt zich op tot een bal met stekels?|Egel|Mol|Hamster|Otter
2|Hoe heet een vrouwtjesvarken?|Zeug|Ooi|Merrie|Teef
2|Hoe heet een vrouwtjeshond?|Teef|Zeug|Merrie|Ooi
2|Waar leven ijsberen in het wild?|Rond de Noordpool|Op de Zuidpool|In de Himalaya|In Schotland
2|Hoeveel armen heeft een octopus?|Acht|Zes|Tien|Twaalf
2|Wat eet een miereneter vooral?|Mieren en termieten|Bladeren|Vissen|Vruchten
2|Welk dier hangt aan takken en beweegt heel langzaam?|Luiaard|Gibbon|Eekhoorn|Wasbeer
3|Hoe heet het nest van een roofvogel?|Horst|Burcht|Leger|Korf
3|Hoe heet een mannetjesduif?|Doffer|Woerd|Gent|Ram
3|Bij welke groep hoort een schorpioen?|Spinachtigen|Insecten|Kreeftachtigen|Reptielen
3|Wat is de grootste levende hagedis?|Komodovaraan|Groene leguaan|Kameleon|Gekko`)],

  nederland: ['Nederland', vr(`
1|Hoeveel provincies heeft Nederland?|Twaalf|Tien|Elf|Dertien
1|Wat is de hoofdstad van Nederland?|Amsterdam|Den Haag|Rotterdam|Utrecht
1|Welk Nederlands Waddeneiland is het grootst?|Texel|Terschelling|Ameland|Vlieland
1|In welke stad staat de Domtoren?|Utrecht|Den Bosch|Groningen|Delft
1|Hoeveel steden telt de beroemde schaatstocht in Friesland?|Elf|Zeven|Tien|Twaalf
1|Wie schilderde De Nachtwacht?|Rembrandt|Vermeer|Van Gogh|Jan Steen
1|In welke provincie ligt Maastricht?|Limburg|Noord-Brabant|Zeeland|Gelderland
1|Welke kleuren heeft de Nederlandse vlag, van boven af?|Rood, wit, blauw|Blauw, wit, rood|Rood, blauw, wit|Wit, rood, blauw
1|Wie bedacht Nijntje?|Dick Bruna|Annie M.G. Schmidt|Marten Toonder|Max Velthuijs
1|Wie schreef Jip en Janneke?|Annie M.G. Schmidt|Dick Bruna|Paul van Loon|Carry Slee
1|In welke stad ligt de Erasmusbrug?|Rotterdam|Amsterdam|Nijmegen|Den Haag
1|Wat vieren we op 27 april?|Koningsdag|Bevrijdingsdag|Prinsjesdag|Moederdag
1|Wat vieren we op 5 mei?|Bevrijdingsdag|Koningsdag|Prinsjesdag|Vaderdag
1|In welke stad staat het Rijksmuseum?|Amsterdam|Den Haag|Utrecht|Haarlem
1|In welke stad vergadert de Tweede Kamer?|Den Haag|Amsterdam|Utrecht|Rotterdam
1|In welk pretpark ligt het Sprookjesbos?|Efteling|Walibi|Duinrell|Slagharen
1|Welke dijk ligt tussen Noord-Holland en Friesland?|Afsluitdijk|Houtribdijk|Brouwersdam|Haringvlietdam
1|Hoe heet het Nederlandse volkslied?|Het Wilhelmus|De Brabançonne|La Marseillaise|Oranje boven
1|Wie schreef het dagboek Het Achterhuis?|Anne Frank|Hella Haasse|Marga Minco|Etty Hillesum
1|Waarmee betaalden we in Nederland vóór de euro?|Gulden|Frank|Mark|Kroon
1|In welke stad wordt de Vierdaagse gelopen?|Nijmegen|Arnhem|Apeldoorn|Den Bosch
1|Waarmee komt Sinterklaas in Nederland aan?|Stoomboot|Trein|Vliegtuig|Koets
2|Wat is de hoofdstad van Gelderland?|Arnhem|Nijmegen|Apeldoorn|Zutphen
2|Wat is de hoofdstad van Overijssel?|Zwolle|Enschede|Deventer|Almelo
2|Wat is de hoofdstad van Friesland?|Leeuwarden|Sneek|Drachten|Harlingen
2|Wat is de hoofdstad van Noord-Brabant?|Den Bosch|Eindhoven|Breda|Tilburg
2|Wat is de hoofdstad van Noord-Holland?|Haarlem|Amsterdam|Alkmaar|Hoorn
2|Wat is de hoofdstad van Flevoland?|Lelystad|Almere|Dronten|Emmeloord
2|Wat is de hoofdstad van Zeeland?|Middelburg|Vlissingen|Goes|Terneuzen
2|Wat is de hoofdstad van Drenthe?|Assen|Emmen|Meppel|Hoogeveen
2|Wat is het hoogste punt van het vasteland van Nederland?|Vaalserberg|Grebbeberg|Holterberg|Cauberg
2|Welke rivier stroomt langs Zwolle en Kampen?|IJssel|Maas|Waal|Linge
2|Welke rivier stroomt langs Venlo en Roermond?|Maas|Rijn|Waal|IJssel
2|Welke rivier stroomt langs Nijmegen?|Waal|Maas|IJssel|Lek
2|In welk jaar was de Watersnoodramp in Zeeland?|1953|1945|1916|1966
2|Welke plaats is werelderfgoed door zijn molens?|Kinderdijk|Volendam|Giethoorn|Urk
2|Welke provincie is de jongste?|Flevoland|Zeeland|Noord-Holland|Drenthe
2|In welke provincie liggen de meeste hunebedden?|Drenthe|Limburg|Friesland|Zeeland
2|Op welke dag van de week valt Prinsjesdag altijd?|Dinsdag|Maandag|Woensdag|Donderdag
2|Wie schilderde Meisje met de parel?|Vermeer|Rembrandt|Frans Hals|Jan Steen
2|Hoeveel leden heeft de Tweede Kamer?|150|75|100|225
2|Hoe heette het IJsselmeer vroeger?|Zuiderzee|Waddenzee|Noordzee|Oostzee
2|Welk dorp heeft grachten in plaats van straten?|Giethoorn|Volendam|Staphorst|Urk
2|Tegen welk land ging de Tachtigjarige Oorlog?|Spanje|Frankrijk|Engeland|Duitsland
2|Wie wordt de Vader des Vaderlands genoemd?|Willem van Oranje|Michiel de Ruyter|Johan de Witt|Koning Willem I
2|In welke stad staat de Martinitoren?|Groningen|Zwolle|Utrecht|Deventer
2|In welke provincie ligt Park De Hoge Veluwe?|Gelderland|Utrecht|Overijssel|Drenthe
2|In welke stad staat paleis Het Loo?|Apeldoorn|Den Haag|Zwolle|Arnhem
2|Hoe heet springen over water met een lange stok?|Fierljeppen|Kaatsen|Skûtsjesilen|Klootschieten
2|Welke stad is beroemd om zijn kaasmarkt?|Alkmaar|Zwolle|Breda|Almere
3|Hoeveel leden heeft de Eerste Kamer?|75|50|100|150
3|In welk jaar werd de Afsluitdijk gesloten?|1932|1918|1945|1953
3|Wie bedacht het plan om de Zuiderzee af te sluiten?|Cornelis Lely|Jan Leeghwater|Johan van Veen|Christiaan Huygens
3|Waar werd Vincent van Gogh geboren?|Zundert|Nuenen|Amsterdam|Arles
3|In welk jaar eindigde de Tachtigjarige Oorlog?|1648|1568|1672|1588
3|In welke stad werd Willem van Oranje vermoord?|Delft|Leiden|Breda|Dordrecht
3|Welk bewoond Waddeneiland ligt het meest naar het oosten?|Schiermonnikoog|Ameland|Terschelling|Vlieland
3|Wie schilderde Victory Boogie Woogie?|Piet Mondriaan|Karel Appel|Theo van Doesburg|Jan Sluijters
3|In welke stad hangt Meisje met de parel?|Den Haag|Amsterdam|Delft|Rotterdam
3|Welke vogel is de nationale vogel van Nederland?|Grutto|Kievit|Ooievaar|Merel
3|Waar starten de schaatsers van de Elfstedentocht?|Leeuwarden|Dokkum|Sneek|Franeker
3|In welke stad staat de toren De Peperbus?|Zwolle|Kampen|Arnhem|Amersfoort
1|Welke stad heeft de grootste haven van Nederland?|Rotterdam|Amsterdam|Vlissingen|Den Helder
1|Op welke datum is het pakjesavond?|5 december|25 december|11 november|31 oktober
1|Voor welke bloem komen de meeste mensen naar de Keukenhof?|Tulp|Zonnebloem|Klaproos|Lelie
1|Wat doen we op 4 mei om acht uur ’s avonds?|Twee minuten stil zijn|Vuurwerk afsteken|Pakjes uitpakken|Oranje taart eten
2|Wat is de hoofdstad van Zuid-Holland?|Den Haag|Rotterdam|Leiden|Delft
2|In welke provincie ligt Eindhoven?|Noord-Brabant|Limburg|Gelderland|Zeeland
2|In welke provincie ligt Enschede?|Overijssel|Gelderland|Drenthe|Groningen
2|Welke stad heeft de oudste universiteit van Nederland?|Leiden|Utrecht|Groningen|Delft
2|Hoe heet het grote gebied met bos en hei in Gelderland?|De Veluwe|De Biesbosch|De Weerribben|De Peel
2|Welk Waddeneiland hoort bij Noord-Holland?|Texel|Vlieland|Terschelling|Ameland
2|Waarvan is Delfts blauw gemaakt?|Aardewerk|Glas|Hout|Zilver
3|In welk jaar begon de Tachtigjarige Oorlog?|1568|1648|1600|1492
3|Welke admiraal voer in 1667 naar Chatham?|Michiel de Ruyter|Piet Hein|Abel Tasman|Willem Barentsz
3|Wie veroverde in 1628 de Zilvervloot?|Piet Hein|Michiel de Ruyter|Maarten Tromp|Abel Tasman
3|Waar overwinterde Willem Barentsz?|Nova Zembla|Spitsbergen|IJsland|Groenland
3|Wie schreef Max Havelaar?|Multatuli|Louis Couperus|Harry Mulisch|Willem Elsschot`)],

  wereld: ['Wereld', vr(`
1|Wat is de hoofdstad van Frankrijk?|Parijs|Lyon|Marseille|Nice
1|Wat is de hoofdstad van Duitsland?|Berlijn|München|Hamburg|Frankfurt
1|Wat is de hoofdstad van Spanje?|Madrid|Barcelona|Sevilla|Valencia
1|Wat is de hoofdstad van België?|Brussel|Antwerpen|Gent|Luik
1|Wat is de hoofdstad van Portugal?|Lissabon|Porto|Faro|Braga
1|Wat is de hoofdstad van Griekenland?|Athene|Thessaloniki|Sparta|Korinthe
1|Wat is het grootste land ter wereld?|Rusland|Canada|China|Brazilië
1|In welk land liggen de piramides van Gizeh?|Egypte|Mexico|Marokko|Irak
1|Welke oceaan is het grootst?|Grote Oceaan|Atlantische Oceaan|Indische Oceaan|Noordelijke IJszee
1|Welk land heeft de vorm van een laars?|Italië|Griekenland|Noorwegen|Portugal
1|In welke stad staat het Colosseum?|Rome|Athene|Milaan|Napels
1|Welk land heeft een esdoornblad op de vlag?|Canada|Zweden|Nieuw-Zeeland|Finland
1|In welke stad staat het Vrijheidsbeeld?|New York|Washington|Boston|Chicago
1|In welke stad hoor je de Big Ben?|Londen|Dublin|Edinburgh|Liverpool
1|In welk land staat de Taj Mahal?|India|Pakistan|Iran|Turkije
1|Welke vlag is wit met een rode cirkel?|Japan|China|Zwitserland|Turkije
1|Wat is de langste rivier van Afrika?|Nijl|Congo|Niger|Zambezi
1|Wat is de hoogste berg boven zeeniveau?|Mount Everest|Kilimanjaro|Mont Blanc|K2
2|Wat is de hoofdstad van Australië?|Canberra|Sydney|Melbourne|Perth
2|Wat is de hoofdstad van Canada?|Ottawa|Toronto|Vancouver|Montreal
2|Wat is de hoofdstad van Turkije?|Ankara|Istanbul|Izmir|Antalya
2|Wat is de hoofdstad van Zwitserland?|Bern|Zürich|Genève|Basel
2|Wat is de hoofdstad van Noorwegen?|Oslo|Bergen|Stockholm|Trondheim
2|Wat is de hoofdstad van Denemarken?|Kopenhagen|Aarhus|Odense|Malmö
2|Wat is de hoofdstad van Polen?|Warschau|Krakau|Gdansk|Praag
2|Wat is de hoofdstad van Oostenrijk?|Wenen|Salzburg|Graz|Innsbruck
2|Wat is de hoofdstad van Brazilië?|Brasilia|Rio de Janeiro|São Paulo|Salvador
2|Wat is de hoofdstad van Ierland?|Dublin|Cork|Belfast|Galway
2|Wat is de hoofdstad van IJsland?|Reykjavik|Akureyri|Nuuk|Tórshavn
2|Wat is het kleinste land ter wereld?|Vaticaanstad|Monaco|San Marino|Malta
2|In welk land ligt Machu Picchu?|Peru|Chili|Mexico|Colombia
2|Welke taal spreken de meeste mensen in Brazilië?|Portugees|Spaans|Braziliaans|Engels
2|Welke taal spreken de meeste mensen in Argentinië?|Spaans|Portugees|Italiaans|Engels
2|Welke taal spreken de meeste mensen in Oostenrijk?|Duits|Oostenrijks|Hongaars|Frans
2|Welke rivier stroomt door Londen?|Theems|Seine|Donau|Tiber
2|Welke rivier stroomt door Parijs?|Seine|Theems|Rijn|Loire
2|In welk land ligt de vulkaan Fuji?|Japan|Indonesië|China|Filipijnen
2|Wat is de grootste warme woestijn?|Sahara|Gobi|Kalahari|Atacama
2|In welke stad staat de Sagrada Família?|Barcelona|Madrid|Lissabon|Sevilla
2|In welke stad staat de Brandenburger Tor?|Berlijn|Wenen|München|Keulen
2|Welke zee ligt tussen Europa en Afrika?|Middellandse Zee|Zwarte Zee|Kaspische Zee|Oostzee
2|Wat verbindt de Middellandse Zee met de Rode Zee?|Suezkanaal|Panamakanaal|Bosporus|Kielerkanaal
2|Wat is de hoogste berg van Afrika?|Kilimanjaro|Mount Kenya|Tafelberg|Toubkal
2|Wat is de hoogste berg van de Alpen?|Mont Blanc|Matterhorn|Eiger|Zugspitze
2|Welk gebergte ligt tussen Spanje en Frankrijk?|Pyreneeën|Alpen|Apennijnen|Karpaten
2|Welke kleuren heeft de vlag van Italië?|Groen, wit, rood|Blauw, wit, rood|Zwart, rood, geel|Groen, geel, rood
2|Waarmee betaal je in Japan?|Yen|Yuan|Won|Roepie
2|Wat is het grootste eiland ter wereld?|Groenland|Madagaskar|Borneo|Nieuw-Guinea
2|Welke stad ligt in twee werelddelen?|Istanbul|Caïro|Athene|Rome
3|Wat is de hoofdstad van Nieuw-Zeeland?|Wellington|Auckland|Christchurch|Hamilton
3|Wat is de hoofdstad van Marokko?|Rabat|Marrakech|Casablanca|Fez
3|Wat is de hoofdstad van Vietnam?|Hanoi|Ho Chi Minhstad|Hue|Da Nang
3|Wat is de hoofdstad van Pakistan?|Islamabad|Karachi|Lahore|Kabul
3|In welk land ligt de oude rotsstad Petra?|Jordanië|Egypte|Israël|Turkije
3|In welk land staat de tempel Angkor Wat?|Cambodja|Thailand|Vietnam|Laos
3|Wat is het diepste meer ter wereld?|Baikalmeer|Victoriameer|Tanganyikameer|Bovenmeer
3|In welke trog ligt het diepste punt van de zee?|Marianentrog|Tongatrog|Javatrog|Kermadectrog
3|In welk land ligt Transsylvanië?|Roemenië|Hongarije|Bulgarije|Polen
3|Welk land ligt helemaal binnen Zuid-Afrika?|Lesotho|Botswana|Zimbabwe|Namibië
3|In welk land ligt de Kilimanjaro?|Tanzania|Kenia|Oeganda|Ethiopië
1|In welke stad staat de Eiffeltoren?|Parijs|Lyon|Brussel|Nice
1|Wat is de hoofdstad van Italië?|Rome|Milaan|Napels|Venetië
1|Welk land ligt ten oosten van Nederland?|Duitsland|België|Engeland|Frankrijk
1|In welk werelddeel ligt China?|Azië|Afrika|Europa|Zuid-Amerika
2|Wat is de hoofdstad van Finland?|Helsinki|Tampere|Turku|Tallinn
2|Wat is de hoofdstad van Hongarije?|Boedapest|Boekarest|Belgrado|Debrecen
2|Wat is de hoofdstad van Tsjechië?|Praag|Brno|Bratislava|Boedapest
2|Wat is de hoofdstad van Kroatië?|Zagreb|Split|Dubrovnik|Ljubljana
2|Welke rivier stroomt door Wenen en Boedapest?|Donau|Rijn|Elbe|Po
2|In welk land staat het beeld Christus de Verlosser?|Brazilië|Portugal|Argentinië|Mexico
2|Welke zeestraat ligt tussen Spanje en Marokko?|Straat van Gibraltar|Bosporus|Het Kanaal|Beringstraat
3|Wat is de hoofdstad van Colombia?|Bogota|Medellín|Lima|Quito
3|Wat is de hoofdstad van Kenia?|Nairobi|Mombasa|Kampala|Addis Abeba
3|Welke rivier stroomt door de Grand Canyon?|Colorado|Mississippi|Rio Grande|Missouri
3|In welk land ligt de hoogste waterval ter wereld?|Venezuela|Brazilië|Canada|Zambia
3|Aan welke zee ligt de stad Odessa?|Zwarte Zee|Kaspische Zee|Oostzee|Middellandse Zee`)],

  eten: ['Eten en drinken', vr(`
1|Waarvan wordt friet gemaakt?|Aardappelen|Maïs|Rijst|Meel
1|Waarvan wordt kaas gemaakt?|Melk|Eieren|Meel|Boter
1|Uit welk land komt de pizza?|Italië|Griekenland|Spanje|Frankrijk
1|Uit welk land komt sushi zoals wij die kennen?|Japan|China|Thailand|Vietnam
1|Wat heb je altijd nodig voor een omelet?|Eieren|Meel|Kaas|Room
1|Welk fruit heeft pitjes aan de buitenkant?|Aardbei|Framboos|Kers|Blauwe bes
1|Van welk graan maak je popcorn?|Maïs|Rijst|Tarwe|Haver
1|Van welk fruit wordt wijn gemaakt?|Druiven|Appels|Kersen|Pruimen
1|Waar maak je snert van?|Spliterwten|Bruine bonen|Linzen|Spinazie
1|Welke groente hoort in hutspot?|Wortel|Boerenkool|Andijvie|Spinazie
1|Wat eten we van oudsher met oud en nieuw?|Oliebollen|Pepernoten|Paaseieren|Kerststol
1|Wat eet je op beschuit bij een geboorte?|Muisjes|Hagelslag|Vlokken|Stroop
1|Wat maakt brooddeeg luchtig?|Gist|Zout|Boter|Water
1|Welke vrucht is een gedroogde druif?|Rozijn|Pruim|Dadel|Vijg
1|Waarvan wordt chocola gemaakt?|Cacaobonen|Koffiebonen|Vanillestokjes|Hazelnoten
1|Welke groente laat je bij het snijden vaak huilen?|Ui|Komkommer|Radijs|Wortel
1|Wat is de basis van guacamole?|Avocado|Komkommer|Doperwten|Limoen
1|Wat is de basis van ketchup?|Tomaten|Paprika|Bieten|Wortels
1|Welke vitamine zit er veel in sinaasappels?|Vitamine C|Vitamine K|Vitamine D|Vitamine B12
2|Waar wordt hummus vooral van gemaakt?|Kikkererwten|Linzen|Aubergine|Pompoen
2|Welk kruid hoort in groene pesto?|Basilicum|Koriander|Munt|Dille
2|Welke noot zit er in marsepein?|Amandel|Hazelnoot|Walnoot|Cashewnoot
2|Uit welk land komt feta?|Griekenland|Italië|Spanje|Frankrijk
2|Welke specerij staat bekend als de duurste?|Saffraan|Kaneel|Peper|Komijn
2|Van welke plant wordt tequila gemaakt?|Agave|Suikerriet|Maïs|Aloë vera
2|Wat is tofu?|Gestremde sojamelk|Gedroogde vis|Rijstdeeg|Geitenkaas
2|Wat zit er in een Spaanse tortilla?|Ei en aardappel|Gehakt en bonen|Rijst en vis|Kaas en ham
2|Welke pasta lijkt op een vlinder of strik?|Farfalle|Penne|Fusilli|Rigatoni
2|Welke kleur geeft kurkuma aan eten?|Geel|Rood|Groen|Paars
2|Uit welke stad komt de stroopwafel?|Gouda|Deventer|Edam|Leiden
2|Uit welk land komt paella?|Spanje|Mexico|Italië|Griekenland
2|Uit welk land komt goulash?|Hongarije|Polen|Denemarken|Italië
2|Uit welk land komt kimchi?|Korea|Japan|India|Thailand
2|Wat zit er in tzatziki?|Yoghurt en komkommer|Tomaat en ui|Avocado en limoen|Kaas en honing
2|Welke kaas is bekend om zijn grote gaten?|Emmentaler|Brie|Feta|Mozzarella
2|Welke kaas zit er in tiramisu?|Mascarpone|Mozzarella|Feta|Parmezaan
2|Waarvan wordt sake gemaakt?|Rijst|Aardappelen|Gerst|Druiven
2|Waarvan wordt rum gemaakt?|Suikerriet|Druiven|Maïs|Agave
2|Welke plant geeft bier zijn bittere smaak?|Hop|Tijm|Laurier|Munt
2|Wat zijn calamares?|Inktvisringen|Garnalen|Mosselen|Uienringen
2|Wat is een portobello?|Paddenstoel|Kaas|Worst|Aubergine
2|Wat is een pinda eigenlijk?|Een peulvrucht|Een noot|Een graan|Een bes
2|Wat betekent al dente bij pasta?|Met een beetje beet|Heel zacht|Zonder zout|Met veel saus
2|Waarvan maak je mayonaise?|Ei en olie|Melk en boter|Room en suiker|Yoghurt en azijn
2|Van welke groente wordt zuurkool gemaakt?|Witte kool|Boerenkool|Spruitjes|Andijvie
2|Waarvan is polenta gemaakt?|Maïsmeel|Aardappelen|Rijst|Kikkererwten
2|Waar weet een sommelier veel van?|Wijn|Kaas|Brood|Vlees
2|Wat is naan?|Indiaas brood|Indiase soep|Indiase thee|Indiase rijst
3|Waarvan wordt tahin gemaakt?|Sesamzaad|Zonnebloempitten|Kikkererwten|Amandelen
3|Van welke melk wordt roquefort gemaakt?|Schapenmelk|Geitenmelk|Koemelk|Buffelmelk
3|Aan wat voor plant groeit vanille?|Een orchidee|Een palm|Een cactus|Een lelie
3|Welke smaak heet umami?|Hartig|Zuur|Bitter|Zoet
3|Welke schaal meet hoe heet een peper is?|Scoville|Richter|Beaufort|Kelvin
3|Welke stof maakt een peper heet?|Capsaïcine|Cafeïne|Fructose|Gluten
3|Wat hoort niet in een klassieke carbonara?|Room|Ei|Kaas|Peper
3|Hoe snijd je groente à la julienne?|In dunne reepjes|In blokjes|In ringen|In dikke plakken
3|Wat is blancheren?|Heel kort koken|Lang bakken|Invriezen|Drogen
3|Wat is ceviche?|Rauwe vis in citrus|Gerookte ham|Gebakken banaan|Zoete taart
3|Welke groente geeft borsjt zijn kleur?|Rode biet|Tomaat|Paprika|Rode kool
1|Waarvan wordt boter gemaakt?|Room|Meel|Eieren|Suiker
1|Welke groente is oranje en groeit onder de grond?|Wortel|Paprika|Pompoen|Tomaat
1|Welke kaas hoort op een pizza margherita?|Mozzarella|Brie|Feta|Emmentaler
1|Van welk dier komt spek?|Varken|Kip|Schaap|Geit
2|Uit welk land komt de croque-monsieur?|Frankrijk|Engeland|Spanje|Zwitserland
2|Uit welk land komt smørrebrød?|Denemarken|Finland|Polen|Hongarije
2|Waarvan wordt miso meestal gemaakt?|Sojabonen|Vis|Zeewier|Kokosnoot
2|Waarvan is couscous gemaakt?|Tarwe|Maïs|Rijst|Linzen
2|Wat is de basis van risotto?|Rijst|Pasta|Aardappel|Bonen
2|Wat is sashimi?|Rauwe vis zonder rijst|Gebakken rijst|Noedelsoep|Gestoomd broodje
2|Waarvan wordt cider gemaakt?|Appels|Druiven|Gerst|Rijst
2|Wat laat een cake rijzen?|Bakpoeder|Vanille|Zout|Cacao
3|Welk graan gebruik je het meest voor bier?|Gerst|Rijst|Haver|Maïs
3|Hoe noemen we korianderzaad ook wel?|Ketoembar|Djinten|Laos|Trassi
3|Wat is djinten?|Komijn|Kurkuma|Gember|Kaneel
3|Wat doe je bij au bain-marie?|Verwarmen boven heet water|Bakken in veel olie|Drogen in de oven|Laten trekken in wijn`)],

  sport: ['Sport', vr(`
1|Hoeveel spelers van één voetbalteam staan op het veld?|Elf|Tien|Negen|Twaalf
1|Hoeveel ringen heeft het olympische logo?|Vijf|Vier|Zes|Zeven
1|Welke trui draagt de leider van de Tour de France?|Geel|Groen|Wit|Roze
1|In welke sport raak je kegels met een zware bal?|Bowlen|Curling|Petanque|Biljart
1|Welke kaart krijg je bij voetbal als je eraf moet?|Rood|Geel|Blauw|Zwart
1|Hoe lang duurt een gewone voetbalwedstrijd?|90 minuten|60 minuten|80 minuten|120 minuten
1|In welke sport gebruik je een shuttle?|Badminton|Squash|Tennis|Tafeltennis
1|In welke sport maak je een slam dunk?|Basketbal|Volleybal|Handbal|Hockey
1|In welke sport sla je een homerun?|Honkbal|Cricket|Golf|Tennis
1|Om de hoeveel jaar zijn de Olympische Zomerspelen?|4 jaar|2 jaar|3 jaar|5 jaar
1|Welke medaille krijg je voor de tweede plaats?|Zilver|Goud|Brons|Platina
1|Hoe heet de stok bij biljart?|Keu|Bat|Stick|Racket
1|Bij welke sport duw je elkaar uit een ronde ring?|Sumo|Karate|Kendo|Schermen
1|Welke vlag betekent finish in de autosport?|Zwart-wit geblokt|Rood|Groen|Blauw
1|Waarmee veeg je bij curling over het ijs?|Een bezem|Een doek|Een schep|Een hark
1|In welke sport speel je met een puck?|IJshockey|Curling|Polo|Waterpolo
2|Hoe lang is een marathon?|42,195 km|40 km|45 km|38,5 km
2|Welke trui draagt de leider van de Giro d’Italia?|Roze|Geel|Rood|Blauw
2|Bij welke sport betekent “love” nul punten?|Tennis|Golf|Cricket|Hockey
2|Hoe lang is één rondje op een atletiekbaan buiten?|400 meter|200 meter|500 meter|1000 meter
2|Hoeveel punten is een vrije worp bij basketbal?|Eén|Twee|Drie|Vier
2|Wat is de hoogste score met drie darts?|180|150|170|501
2|In welke volgorde gaat een triatlon?|Zwemmen, fietsen, lopen|Fietsen, zwemmen, lopen|Lopen, fietsen, zwemmen|Zwemmen, lopen, fietsen
2|Hoeveel holes heeft een volledige ronde golf?|Achttien|Negen|Twaalf|Twintig
2|In welke stad waren in 1896 de Olympische Spelen?|Athene|Parijs|Londen|Rome
2|Welk land won het EK voetbal van 1988 bij de mannen?|Nederland|Duitsland|Sovjet-Unie|Italië
2|Welke band komt bij judo na bruin?|Zwart|Blauw|Groen|Oranje
2|Hoeveel spelers heeft een volleybalteam in de zaal?|Zes|Vijf|Zeven|Acht
2|Welk schaakstuk mag over andere stukken springen?|Paard|Loper|Toren|Dame
2|Welk schaakstuk gaat alleen schuin?|Loper|Toren|Paard|Koning
2|Hoeveel spelers van één basketbalteam staan op het veld?|Vijf|Zes|Zeven|Vier
2|Hoeveel spelers heeft een handbalteam, met keeper?|Zeven|Zes|Elf|Vijf
2|Welke score komt bij tennis na 30?|40|45|35|50
2|Hoe heet één slag onder par bij golf?|Birdie|Bogey|Eagle|Albatros
2|Op welke ondergrond speel je op Wimbledon?|Gras|Gravel|Hardcourt|Tapijt
2|Op welke ondergrond speel je op Roland Garros?|Gravel|Gras|Hardcourt|Tapijt
2|Wie draagt de bolletjestrui in de Tour de France?|De beste klimmer|De beste sprinter|De jongste renner|De laatste renner
2|Uit welk land komt judo?|Japan|China|Korea|Thailand
2|Welke zwemslag is het snelst?|Borstcrawl|Vlinderslag|Schoolslag|Rugslag
2|Hoe lang is een olympisch zwembad?|50 meter|25 meter|100 meter|75 meter
2|In welke Nederlandse stad waren de Spelen van 1928?|Amsterdam|Rotterdam|Den Haag|Utrecht
2|Hoe heet de zaal waar je judo oefent?|Dojo|Tatami|Sensei|Ippon
2|Hoeveel punten heb je bij een perfecte ronde bowlen?|300|200|250|500
2|Hoeveel punten is de roos bij darts?|50|25|100|60
2|Hoeveel pionnen heeft elke speler bij schaken?|Acht|Zes|Tien|Zestien
2|Hoeveel verschillende zwemslagen heeft de wisselslag?|Vier|Drie|Twee|Vijf
3|Hoeveel spelers heeft een rugbyteam bij rugby union?|Vijftien|Elf|Dertien|Twaalf
3|Hoeveel punten is een try bij rugby union?|Vijf|Drie|Zes|Zeven
3|Hoeveel punten is een touchdown zelf?|Zes|Drie|Vijf|Acht
3|Hoe heet één slag boven par bij golf?|Bogey|Birdie|Eagle|Albatros
3|Welke trui draagt de leider van de Vuelta?|Rood|Geel|Roze|Groen
3|Uit welk land komt taekwondo?|Korea|Japan|China|Thailand
3|Wat is het laatste onderdeel van de tienkamp?|1500 meter|Speerwerpen|100 meter|Discuswerpen
3|In welk land was het eerste WK voetbal, in 1930?|Uruguay|Brazilië|Italië|Engeland
3|Hoeveel punten is de zwarte bal bij snooker?|Zeven|Vijf|Zes|Tien
3|Met hoeveel rode ballen begint snooker?|Vijftien|Tien|Twaalf|Eenentwintig
3|Hoeveel velden heeft een internationaal dambord?|100|64|81|144
3|Hoe heet het pak dat je draagt bij judo?|Judogi|Obi|Tatami|Hakama
1|Waarmee sla je de bal bij tennis?|Racket|Knuppel|Stick|Keu
1|Waar land je in bij verspringen?|Zand|Water|Gras|Hooi
1|Van hoeveel meter neem je bij voetbal een strafschop?|11|9|13|16
1|Hoeveel kegels staan er bij bowlen?|Tien|Negen|Twaalf|Acht
2|Hoe heet het als je bij bowlen alles in één worp omgooit?|Strike|Spare|Split|Turkey
2|Hoeveel spelers van een veldhockeyteam staan op het veld?|Elf|Negen|Zeven|Tien
2|Hoeveel spelers heeft een ijshockeyteam op het ijs, met keeper?|Zes|Vijf|Zeven|Elf
2|Uit welk land komt karate?|Japan|China|Korea|Thailand
2|Met hoeveel mensen roei je in een skiff?|Eén|Twee|Vier|Acht
2|Bij welke sport gebruik je een degen of een floret?|Schermen|Kendo|Judo|Boogschieten
2|Vanaf welk getal tellen darters op tv meestal terug?|501|180|301|1001
2|Welke trui is in de Tour de France voor de beste sprinter?|Groen|Geel|Wit|Rood
3|Hoeveel horden staan er bij de 100 meter horden?|Tien|Acht|Twaalf|Negen
3|Wat is het eerste onderdeel van de zevenkamp?|100 meter horden|Hoogspringen|Kogelstoten|800 meter
3|Uit welk land komt capoeira?|Brazilië|Spanje|Cuba|Mexico
3|Hoe heet de schaakzet met koning en toren tegelijk?|Rokade|Promotie|En passant|Gambiet
3|Wat is de uitslag bij pat in schaken?|Gelijkspel|Wit wint|Zwart wint|Wie pat zet, wint`)],

  film: ['Film en muziek', vr(`
1|Hoe heet de tovenaarsschool van Harry Potter?|Zweinstein|Klammfels|Beauxbatons|Zweinsveld
1|Hoe heet de cowboy in Toy Story?|Woody|Buzz|Rex|Andy
1|Hoe heet de sneeuwpop in Frozen?|Olaf|Sven|Kristoff|Hans
1|Hoe heet de zus van Elsa in Frozen?|Anna|Bella|Aurora|Ariel
1|Wat voor dier is Nemo?|Clownvis|Goudvis|Zeepaardje|Maanvis
1|Hoe heet de vader van Simba?|Mufasa|Scar|Rafiki|Zazu
1|Wat voor wezen is Shrek?|Oger|Trol|Reus|Draak
1|Welke superheld is eigenlijk Bruce Wayne?|Batman|Superman|Spider-Man|Iron Man
1|Welke superheld is eigenlijk Peter Parker?|Spider-Man|Batman|Superman|Hulk
1|Hoe heet het hondje van Kuifje?|Bobbie|Idefix|Snoopy|Pluto
1|Wie is de dikke, sterke vriend van Asterix?|Obelix|Idefix|Panoramix|Abraracourcix
1|Welke kleur hebben de Smurfen?|Blauw|Groen|Geel|Paars
1|In welke afdeling zit Harry Potter?|Griffoendor|Zwadderich|Huffelpuf|Ravenklauw
1|Wie schreef de boeken over Harry Potter?|J.K. Rowling|Roald Dahl|J.R.R. Tolkien|Paul van Loon
1|Wie is de vader van Luke Skywalker?|Darth Vader|Obi-Wan Kenobi|Yoda|Han Solo
1|Welk nummer heeft geheim agent James Bond?|007|006|008|070
1|Wat voor dier kookt er in Ratatouille?|Rat|Muis|Hamster|Mol
1|Waarmee vliegt het huis in de film Up?|Ballonnen|Raketten|Vogels|Een propeller
1|Welk van deze is een blaasinstrument?|Trompet|Cello|Harp|Viool
1|Hoeveel snaren heeft een gewone gitaar?|Zes|Vier|Vijf|Acht
1|Welke groep zong Dancing Queen?|ABBA|Queen|Bee Gees|Boney M.
1|Welke groep zong Bohemian Rhapsody?|Queen|ABBA|The Beatles|U2
1|Wie zong Thriller?|Michael Jackson|Prince|Lionel Richie|Stevie Wonder
1|Wie zong Bloed, zweet en tranen?|André Hazes|Frans Bauer|Guus Meeuwis|Marco Borsato
2|Uit welke stad kwamen The Beatles?|Liverpool|Londen|Manchester|Birmingham
2|Wie zong Someone Like You?|Adele|Beyoncé|Rihanna|Duffy
2|Wie regisseerde Jurassic Park?|Steven Spielberg|James Cameron|George Lucas|Tim Burton
2|Met welk lied won Nederland het songfestival van 2019?|Arcade|Birds|Calm After the Storm|Walk Along
2|Hoeveel toetsen heeft een gewone piano?|88|64|76|100
2|Hoeveel snaren heeft een viool?|Vier|Zes|Vijf|Drie
2|Hoe heet de uil van Harry Potter?|Hedwig|Dobby|Nagini|Schurfie
2|Welke superheld is eigenlijk Tony Stark?|Iron Man|Captain America|Thor|Ant-Man
2|Van welke planeet komt Superman?|Krypton|Vulcan|Tatooine|Asgard
2|Wie schreef In de Ban van de Ring?|J.R.R. Tolkien|C.S. Lewis|J.K. Rowling|Roald Dahl
2|Wie schreef Sjakie en de chocoladefabriek?|Roald Dahl|Astrid Lindgren|Thea Beckman|Paul Biegel
2|Hoe heet het ruimteschip van Han Solo?|Millennium Falcon|Enterprise|Nautilus|Discovery
2|Hoe heet het schip van Jack Sparrow?|Black Pearl|Flying Dutchman|Jolly Roger|Santa Maria
2|Hoe heet het jongetje in Home Alone?|Kevin|Harry|Marv|Peter
2|Welke auto is de tijdmachine in Back to the Future?|DeLorean|Ferrari|Mustang|Porsche
2|Wie schreef Für Elise?|Beethoven|Mozart|Bach|Chopin
2|Wie schreef De vier jaargetijden?|Vivaldi|Händel|Bach|Verdi
2|Wie schreef de muziek van Het Zwanenmeer?|Tsjaikovski|Strauss|Mozart|Ravel
2|Wie zong Imagine?|John Lennon|Elton John|David Bowie|Phil Collins
2|Wie zong Purple Rain?|Prince|Michael Jackson|David Bowie|George Michael
2|Wie zong No Woman, No Cry?|Bob Marley|Jimmy Cliff|Eddy Grant|Bob Dylan
2|Wie zong Like a Virgin?|Madonna|Cher|Cyndi Lauper|Tina Turner
2|Welke band maakte Smells Like Teen Spirit?|Nirvana|Pearl Jam|Metallica|Oasis
2|Welke band maakte Wonderwall?|Oasis|Blur|Coldplay|U2
2|Met welk lied won ABBA het songfestival?|Waterloo|Mamma Mia|Fernando|SOS
2|Welke Nederlandse band maakte Radar Love?|Golden Earring|Focus|Doe Maar|Het Goede Doel
2|Hoeveel lijnen heeft een notenbalk?|Vijf|Vier|Zes|Zeven
2|Wat betekent forte in de muziek?|Hard|Zacht|Snel|Langzaam
3|Wie schreef de opera Die Zauberflöte?|Mozart|Wagner|Beethoven|Haydn
3|Wie schreef de Boléro?|Ravel|Debussy|Bizet|Satie
3|Welke band maakte Hotel California?|Eagles|Fleetwood Mac|The Doors|Toto
3|Welke Nederlandse band maakte Venus?|Shocking Blue|Golden Earring|Focus|Earth and Fire
3|Hoe heet de filmserie over Dominic Toretto?|Fast & Furious|Mad Max|Need for Speed|Transporter
3|Welke band maakte Is dit alles?|Doe Maar|Het Goede Doel|Toontje Lager|Klein Orkest
3|Wat betekent piano als aanwijzing bij muziek?|Zacht|Hard|Snel|Plechtig
1|Wat voor dier is Dumbo?|Olifant|Muis|Ezel|Beer
1|Hoe heet de beste vriend van SpongeBob?|Patrick|Octo|Meneer Krabs|Plankton
1|Hoe heten de gele helpers van Gru?|Minions|Smurfen|Gremlins|Ewoks
1|Wie is de vriendin van Mickey Mouse?|Minnie|Katrien|Belle|Jasmine
1|Welk instrument speel je met een strijkstok?|Cello|Harp|Klarinet|Hoorn
2|Wie schreef Pippi Langkous?|Astrid Lindgren|Roald Dahl|Annie M.G. Schmidt|Tonke Dragt
2|Wie schreef De brief voor de koning?|Tonke Dragt|Thea Beckman|Jan Terlouw|Paul Biegel
2|Wie zong Space Oddity?|David Bowie|Elton John|John Lennon|Prince
2|Van welke band was Freddie Mercury de zanger?|Queen|Genesis|The Police|Toto
2|Welke robot van Pixar ruimt de aarde op?|WALL-E|R2-D2|Baymax|Bender
2|Hoeveel snaren heeft een gewone basgitaar?|Vier|Zes|Drie|Acht
2|Hoe heet de leeuw in de boeken over Narnia?|Aslan|Simba|Alex|Mufasa
3|Wie schreef Kruistocht in spijkerbroek?|Thea Beckman|Tonke Dragt|Jan Terlouw|Evert Hartman
3|Wie maakte van Respect een wereldhit?|Aretha Franklin|Tina Turner|Diana Ross|Whitney Houston
3|Wie schreef de muziek van de musical Cats?|Andrew Lloyd Webber|Elton John|Hans Zimmer|Leonard Bernstein
3|Wie schreef de opera Carmen?|Bizet|Verdi|Puccini|Rossini
3|Wie schreef de opera Aida?|Verdi|Puccini|Bizet|Mozart`)],

  weten: ['Wetenschap', vr(`
1|Hoeveel planeten heeft ons zonnestelsel?|Acht|Zeven|Tien|Twaalf
1|Welke planeet staat bekend om zijn grote ringen?|Saturnus|Mars|Venus|Mercurius
1|Welke planeet noemen we de rode planeet?|Mars|Venus|Jupiter|Mercurius
1|Wat is de formule van water?|H₂O|CO₂|O₂|NaCl
1|Bij hoeveel graden Celsius kookt water op zeeniveau?|100|90|110|120
1|Bij hoeveel graden Celsius bevriest water?|0|4|10|−10
1|Welk orgaan pompt je bloed rond?|Het hart|De lever|De longen|De nieren
1|Waarmee ademen vissen?|Kieuwen|Longen|Vinnen|Schubben
1|Welke kracht houdt je op de grond?|Zwaartekracht|Magnetisme|Wrijving|Stuwkracht
1|Welk deel van een plant haalt water uit de grond?|De wortels|De bladeren|De bloem|De knop
1|Hoe heet ons eigen sterrenstelsel?|De Melkweg|Andromeda|Orion|De Grote Beer
1|Wie zette als eerste mens een voet op de maan?|Neil Armstrong|Buzz Aldrin|Joeri Gagarin|Michael Collins
1|Wie bedacht de relativiteitstheorie?|Albert Einstein|Isaac Newton|Marie Curie|Galileo Galilei
1|Hoeveel is pi, met twee cijfers achter de komma?|3,14|3,41|3,12|2,72
1|Wat is het hardste natuurlijke materiaal?|Diamant|Kwarts|Graniet|Goud
1|Hoeveel is de wortel van 144?|12|14|11|16
1|Wat gebeurt er met water als het gas wordt?|Het verdampt|Het smelt|Het stolt|Het bevriest
2|Welke planeet staat het dichtst bij de zon?|Mercurius|Venus|Mars|Aarde
2|Welke planeet is het grootst in ons zonnestelsel?|Jupiter|Saturnus|Neptunus|Uranus
2|Hoeveel botten heeft een volwassen mens ongeveer?|206|106|306|406
2|Welk gas halen planten uit de lucht om te groeien?|Koolstofdioxide|Waterstof|Methaan|Helium
2|Wat is het grootste orgaan van de mens?|De huid|De lever|De longen|De hersenen
2|Welk metaal is bij kamertemperatuur vloeibaar?|Kwik|Lood|Tin|Zink
2|Hoe lang doet zonlicht over de reis naar de aarde?|Ruim 8 minuten|Ruim 8 seconden|Ruim 8 uur|Ruim 8 dagen
2|Wat is het scheikundige teken van goud?|Au|Go|Ag|Gd
2|Wat is het scheikundige teken van ijzer?|Fe|Ir|In|Zn
2|Hoeveel tanden en kiezen heb je, met verstandskiezen?|32|28|30|36
2|Wat meet je met een barometer?|Luchtdruk|Temperatuur|Windkracht|Regen
2|Hoeveel nullen heeft een miljard?|Negen|Zes|Acht|Twaalf
2|Wat zit er het meest in de lucht die je inademt?|Stikstof|Zuurstof|Koolstofdioxide|Argon
2|Welk element staat op plaats 1 in het periodiek systeem?|Waterstof|Helium|Zuurstof|Koolstof
2|Wie was de eerste mens in de ruimte?|Joeri Gagarin|Neil Armstrong|Buzz Aldrin|John Glenn
2|Wie schreef over het ontstaan van soorten?|Charles Darwin|Louis Pasteur|Galileo Galilei|Isaac Newton
2|Welke vorm heeft DNA?|Dubbele helix|Kubus|Bol|Zeshoek
2|Wat is het langste bot in je lichaam?|Dijbeen|Scheenbeen|Opperarmbeen|Ellepijp
2|Waar zit het kleinste botje van je lichaam?|In je oor|In je neus|In je pink|In je teen
2|Welke vitamine maakt je huid in de zon?|Vitamine D|Vitamine C|Vitamine K|Vitamine B12
2|Wat is de eenheid van stroomsterkte?|Ampère|Volt|Watt|Ohm
2|Hoeveel bits zitten er in een byte?|8|4|10|16
2|Hoeveel graden zijn de hoeken van een driehoek samen?|180|90|360|270
2|Wat is het kleinste priemgetal?|2|1|3|0
2|Hoe heet gesmolten steen onder de grond?|Magma|Basalt|Graniet|Kwarts
2|Welke ster staat het dichtst bij de aarde?|De zon|Sirius|De Poolster|Proxima Centauri
2|Wat bestudeert een paleontoloog?|Fossielen|Vlinders|Sterren|Talen
2|Wat meet een seismograaf?|Aardbevingen|Regen|Wind|Geluid
2|Welk deel van je oog heeft een kleur?|De iris|De pupil|De lens|Het netvlies
2|Welke stof maakt planten groen?|Chlorofyl|Keratine|Melanine|Cellulose
2|Welke schaal gebruiken we voor windkracht?|Beaufort|Richter|Scoville|Kelvin
2|Hoe snel gaat licht ongeveer per seconde?|300.000 km|3.000 km|30.000 km|3 miljoen km
3|Wie ontdekte penicilline?|Alexander Fleming|Louis Pasteur|Robert Koch|Marie Curie
3|Welke stoffen ontdekte Marie Curie mee?|Polonium en radium|Zuurstof en helium|Goud en zilver|IJzer en koper
3|Hoeveel chromosomen heeft een menselijke lichaamscel?|46|23|48|44
3|Welk orgaan maakt insuline?|Alvleesklier|Lever|Nier|Milt
3|Welk orgaan maakt gal?|De lever|De maag|De nieren|De milt
3|Wat is de eenheid van elektrische weerstand?|Ohm|Volt|Watt|Ampère
3|Wat is de eenheid van kracht?|Newton|Joule|Pascal|Watt
3|Wat is de warmste planeet van ons zonnestelsel?|Venus|Mercurius|Mars|Jupiter
3|Welke pH-waarde is neutraal?|7|0|1|14
3|Wat is het absolute nulpunt, afgerond?|−273 °C|−173 °C|−373 °C|−100 °C
3|Welke bloedgroep mag je in nood aan bijna iedereen geven?|O negatief|AB positief|A positief|B negatief
3|Wat is het scheikundige teken van zilver?|Ag|Zi|Si|Au
1|Wat draait er om de aarde?|De maan|De zon|Mars|Venus
1|Hoe lang doet de aarde over één rondje om de zon?|Een jaar|Een maand|Een dag|Een week
2|Wat is het scheikundige teken van zuurstof?|O|Zu|Ox|Z
2|Wat is de formule van keukenzout?|NaCl|H₂O|CO₂|HCl
2|Hoe heet het binnenste van de aarde?|De kern|De mantel|De korst|De schil
2|Welke planeet staat het verst van de zon?|Neptunus|Uranus|Saturnus|Jupiter
2|Hoeveel holtes heeft je hart, boezems en kamers samen?|Vier|Twee|Drie|Zes
2|Welke organen halen afval uit je bloed en maken plas?|De nieren|De longen|De darmen|De milt
2|Wat is de eenheid van elektrische spanning?|Volt|Ampère|Ohm|Watt
2|Hoe heet iemand die sterren en planeten onderzoekt?|Astronoom|Astroloog|Geoloog|Bioloog
2|Wat is de eenheid van energie?|Joule|Newton|Pascal|Hertz
3|Wat meet je in hertz?|Trillingen per seconde|Kracht|Druk|Gewicht
3|Hoeveel is 2 tot de macht 10?|1024|1000|512|2048
3|Waar zit bijna al het DNA van een menselijke cel?|In de celkern|In het celvlies|Buiten de cel|In de ribosomen
3|Wat is het scheikundige teken van kalium?|K|Ka|Ca|Kr
3|Wie bedacht de drie wetten van de beweging?|Isaac Newton|Albert Einstein|Galileo Galilei|Niels Bohr`)],

  allerlei: ['Allerlei', vr(`
1|Welke kleur krijg je als je blauwe en gele verf mengt?|Groen|Paars|Oranje|Rood
1|Welke kleur krijg je als je rode en gele verf mengt?|Oranje|Paars|Groen|Bruin
1|Hoeveel kleuren tellen we meestal in de regenboog?|Zeven|Vijf|Zes|Acht
1|Hoeveel letters heeft ons alfabet?|26|24|25|28
1|Hoeveel dagen heeft een schrikkeljaar?|366|365|364|367
1|Hoeveel is een dozijn?|Twaalf|Tien|Twintig|Vierentwintig
1|Welke maand heeft de minste dagen?|Februari|April|Juni|November
1|Waar komt de zon op?|In het oosten|In het westen|In het noorden|In het zuiden
1|Hoeveel graden is een hele cirkel?|360|180|90|400
1|Wat gebeurt er als Pinokkio liegt?|Zijn neus groeit|Zijn oren groeien|Hij wordt rood|Hij krimpt
1|Wie schreef Romeo en Julia?|Shakespeare|Charles Dickens|Molière|Oscar Wilde
1|Wat is de voornaam van detective Holmes?|Sherlock|Hercule|James|Arthur
1|Wie schilderde de Mona Lisa?|Leonardo da Vinci|Michelangelo|Rafaël|Picasso
1|Wie schilderde De sterrennacht?|Vincent van Gogh|Claude Monet|Salvador Dalí|Piet Mondriaan
1|Welk nummer bel je in Europa bij nood?|112|911|999|144
1|Welke vorm heeft een stopbord?|Achthoek|Driehoek|Cirkel|Vierkant
1|Welke kleur heeft een robijn?|Rood|Groen|Blauw|Geel
1|Wat doe je bij origami?|Papier vouwen|Bloemen schikken|Zwaardvechten|Theezetten
1|In welk jaar eindigde de Tweede Wereldoorlog?|1945|1918|1940|1950
1|Wie is de oppergod van de oude Grieken?|Zeus|Apollo|Hermes|Ares
2|Hoeveel minuten zitten er in een etmaal?|1440|1240|3600|2400
2|Hoeveel seconden zitten er in een uur?|3600|360|6000|1440
2|Welk sterrenbeeld hoort bij 1 januari?|Steenbok|Waterman|Boogschutter|Vissen
2|Welk sterrenbeeld hoort bij 1 april?|Ram|Stier|Vissen|Tweelingen
2|Hoeveel ogen heeft een gewone dobbelsteen in totaal?|21|18|24|20
2|Hoeveel kaarten zitten er in een kaartspel zonder jokers?|52|48|54|50
2|Wat vier je na 50 jaar huwelijk?|Gouden bruiloft|Zilveren bruiloft|Diamanten bruiloft|Koperen bruiloft
2|Wat vier je na 12,5 jaar huwelijk?|Koperen bruiloft|Zilveren bruiloft|Gouden bruiloft|Diamanten bruiloft
2|Welke Romeinse letter staat voor 50?|L|C|D|X
2|Welk getal is de Romeinse letter M?|1000|500|100|50
2|Uit welk land komt LEGO?|Denemarken|Zweden|Duitsland|Verenigde Staten
2|Welke god uit Noorse verhalen heeft een hamer?|Thor|Odin|Loki|Freya
2|Hoeveel velden heeft een schaakbord?|64|100|81|49
2|Hoeveel vlakken heeft een kubus?|Zes|Vier|Acht|Twaalf
2|Welke letter komt in het Nederlands het meest voor?|E|A|N|S
2|Wie schreef De kleine zeemeermin?|H.C. Andersen|Gebroeders Grimm|Roald Dahl|Charles Perrault
2|In welk land ligt Loch Ness?|Schotland|Ierland|Noorwegen|Wales
2|Wie is de Romeinse god van de oorlog?|Mars|Jupiter|Neptunus|Mercurius
2|Wie is de Griekse god van de zee?|Poseidon|Hades|Apollo|Hermes
2|Welk volk bouwde Machu Picchu?|Inca’s|Azteken|Maya’s|Romeinen
2|Wie schilderde De schreeuw?|Edvard Munch|Gustav Klimt|Paul Gauguin|Claude Monet
2|Wie schilderde Guernica?|Pablo Picasso|Salvador Dalí|Joan Miró|Henri Matisse
2|Wie beschilderde het plafond van de Sixtijnse Kapel?|Michelangelo|Leonardo da Vinci|Rafaël|Botticelli
2|Welke kleur heeft een smaragd?|Groen|Rood|Blauw|Paars
2|Wat ligt op het kompas tegenover noordoost?|Zuidwest|Zuidoost|Noordwest|West
2|Wat is de duurste straat van het Nederlandse Monopoly?|Kalverstraat|Leidsestraat|Coolsingel|Neude
2|Welk woord is achterstevoren precies hetzelfde?|Lepel|Vork|Schaal|Beker
2|Wat is Esperanto?|Een bedachte taal|Een dans|Een gerecht|Een koffiesoort
2|Hoe heet de kunst van het mooi schrijven?|Kalligrafie|Choreografie|Cartografie|Fotografie
2|In welk jaar viel de Berlijnse Muur?|1989|1979|1991|1985
3|Hoeveel maanden hebben 31 dagen?|Zeven|Zes|Vijf|Acht
3|Hoeveel ribben heeft een kubus?|Twaalf|Zes|Acht|Tien
3|Hoeveel stenen heeft een gewoon dominospel?|28|21|36|24
3|Wat vier je na 60 jaar huwelijk?|Diamanten bruiloft|Gouden bruiloft|Platina bruiloft|Zilveren bruiloft
3|Wat doe je bij ikebana?|Bloemen schikken|Zwaardvechten|Papier vouwen|Theezetten
3|Welk volk woonde in de stad Tenochtitlan?|Azteken|Maya’s|Inca’s|Vikingen
3|In welk jaar begon de Franse Revolutie?|1789|1689|1815|1848
3|Hoeveel punten is de Q in Nederlands Scrabble?|10|8|5|4
3|Welk zintuig werkt niet bij anosmie?|Reuk|Gehoor|Zicht|Tast
1|Welke kleur krijg je als je rode en blauwe verf mengt?|Paars|Groen|Oranje|Geel
1|Welk seizoen begint in Nederland in maart?|Lente|Zomer|Herfst|Winter
1|Wie verloor een glazen muiltje op het bal?|Assepoester|Sneeuwwitje|Doornroosje|Roodkapje
1|Hoeveel dwergen wonen er bij Sneeuwwitje?|Zeven|Zes|Vijf|Acht
2|Hoe noemden de Romeinen de god Zeus?|Jupiter|Mars|Neptunus|Pluto
2|Welke Romeinse letter staat voor 100?|C|L|D|M
2|Hoeveel jaar duurt een millennium?|1000|100|500|10.000
2|Wat is de eerste letter van het Griekse alfabet?|Alfa|Bèta|Gamma|Omega
2|Welke edelsteen is meestal blauw?|Saffier|Robijn|Smaragd|Amethist
2|Van welk land was Cleopatra koningin?|Egypte|Griekenland|Perzië|Marokko
2|Waar ben je bang voor als je claustrofobie hebt?|Kleine ruimtes|Hoogtes|Spinnen|Water
2|In welk jaar begon de Tweede Wereldoorlog?|1939|1940|1914|1945
3|Waar ben je bang voor als je arachnofobie hebt?|Spinnen|Slangen|Muizen|Onweer
3|Welke stad heette vroeger Constantinopel?|Istanbul|Athene|Caïro|Jeruzalem
3|Wat verzamelt een filatelist?|Postzegels|Munten|Boeken|Schelpen
3|In welk land werd papier uitgevonden?|China|Egypte|Griekenland|India
3|Hoeveel hoeken heeft een heptagon?|Zeven|Zes|Acht|Vijf`)]
};

export const WAAR = lees(`
1|Een banaan groeit aan een plant die geen boom is.
0|De Chinese Muur zie je met het blote oog vanaf de maan.
1|Venus draait langzamer om haar as dan om de zon.
0|Een goudvis onthoudt maar drie seconden.
0|Een struisvogel steekt bij gevaar zijn kop in het zand.
1|Een struisvogel heeft twee tenen aan elke poot.
0|Stieren worden boos van de kleur rood.
1|Een koe heeft boven geen voortanden.
0|Een spin is een insect.
1|Plantkundig is een tomaat een vrucht.
1|Pinguïns kunnen niet vliegen.
0|Pinguïns leven op de Noordpool.
0|Alle vleermuizen zijn blind.
1|Een dolfijn is een zoogdier.
0|Een haai is een zoogdier.
1|Geluid gaat sneller door water dan door lucht.
0|Geluid gaat sneller dan licht.
1|De zon is een ster.
0|De maan geeft zelf licht.
1|Op de maan weeg je minder dan op aarde.
0|Pluto is officieel een van de acht planeten.
0|De zon draait om de aarde.
1|Water zet uit als het bevriest.
0|Een ijsblokje zinkt in water.
1|Diamant bestaat uit koolstof.
0|Een magneet trekt goud aan.
1|Kwik is een metaal.
1|Glas wordt vooral van zand gemaakt.
0|Je gebruikt maar tien procent van je hersenen.
1|Een baby heeft meer botten dan een volwassene.
0|Het bloed in je aderen is blauw.
1|Je huid is een orgaan.
0|Je lever zit vooral links in je buik.
1|Je hart is een spier.
1|Rusland ligt in Europa én in Azië.
0|Afrika is een land.
0|New York is de hoofdstad van de Verenigde Staten.
1|IJsland heeft vulkanen.
0|De Nijl stroomt door Brazilië.
1|Egypte ligt in Afrika.
1|Op Sint-Maarten grenst Nederlands gebied aan Frans gebied.
0|Zwitserland ligt aan zee.
1|Finland grenst aan Rusland.
0|Griekenland grenst aan Italië.
1|Monaco is kleiner dan Luxemburg.
0|Luxemburg is een eiland.
1|Alaska hoort bij de Verenigde Staten.
0|Hawaï hoort bij Japan.
1|De Eiffeltoren wordt in de zomer iets hoger.
0|Het Vrijheidsbeeld was een cadeau van Engeland.
1|De scheve toren van Pisa staat in Italië.
0|Istanbul is de hoofdstad van Turkije.
1|In witte chocola zit geen cacaomassa.
0|Rijst groeit aan bomen.
0|Augurken groeien onder de grond.
1|Aardappelen groeien onder de grond.
0|Ananassen groeien aan hoge bomen.
1|Amandelen groeien aan bomen.
0|Brie is een Italiaanse kaas.
1|Feta wordt in pekel bewaard.
0|Een champignon is een plant.
1|Van olijven kun je olie maken.
1|Een marathon is langer dan 42 kilometer.
1|Bij volleybal mag je de bal met je voet spelen.
0|Bij basketbal mag je rennen zonder te stuiteren.
0|Bij tennis is een bal op de lijn uit.
1|Bij schaken begint wit altijd.
0|Bij schaken mag een pion achteruit.
1|De olympische ringen hebben vijf verschillende kleuren.
0|De Olympische Winterspelen zijn elk jaar.
1|Bij curling schuif je stenen over het ijs.
0|Bij rugby mag je de bal met de hand naar voren gooien.
1|Een doelman bij voetbal mag ook scoren.
1|Vincent van Gogh schilderde zonnebloemen.
0|Rembrandt was een Italiaanse schilder.
1|De Nachtwacht hangt in het Rijksmuseum.
0|Mozart was een schilder.
1|Beethoven werd doof.
0|De Titanic kwam veilig aan in New York.
1|Een saxofoon hoort bij de houtblazers.
0|Een piano heeft evenveel zwarte als witte toetsen.
1|Nijntje heet in het Engels Miffy.
0|Donald Duck is een gans.
0|Sherlock Holmes heeft echt bestaan.
1|Walt Disney was een echt persoon.
0|Rotterdam is de hoofdstad van Zuid-Holland.
1|Schiphol ligt onder de zeespiegel.
0|Texel hoort bij de provincie Friesland.
0|De Maas ontspringt in Duitsland.
1|De Rijn ontspringt in Zwitserland.
0|Limburg ligt aan zee.
1|Flevoland was vroeger voor een groot deel zee.
0|Koningsdag is altijd op 30 april.
1|Een vierkant is ook een rechthoek.
1|Nul is een even getal.
0|Eén is een priemgetal.
0|Een mijl is korter dan een kilometer.
0|Een lichtjaar is een hoeveelheid tijd.
1|Een eeuw duurt honderd jaar.
0|1900 was een schrikkeljaar.
1|Een kwart is hetzelfde als 25 procent.
0|Een driehoek kan twee rechte hoeken hebben.
1|Kangoeroes komen uit Australië.
0|In Afrika leven tijgers in het wild.
0|Een kameel bewaart water in zijn bulten.
1|Een zeester heeft geen hersenen.
0|Een kwal heeft een hart.
1|Alleen vrouwtjesmuggen steken.
0|Een doorgesneden regenworm wordt twee wormen.
1|Een krokodil is een reptiel.
0|Een salamander is een reptiel.
1|Een uil kan zijn ogen niet draaien.
0|Een kat kan in het pikkedonker gewoon zien.
1|Een paard kan staand slapen.
0|Alle vogels kunnen vliegen.
1|Een egel kan zwemmen.
0|Een schildpad kan uit zijn schild kruipen.
1|Een gorilla eet vooral planten.
0|Mensen en de Tyrannosaurus leefden in dezelfde tijd.
1|Een bliksemflits is heter dan het oppervlak van de zon.
0|De bliksem slaat nooit twee keer op dezelfde plek in.
1|Een octopus kan van kleur veranderen.
0|Een walvis is een vis.
1|Een kikker begint zijn leven als kikkervisje.
0|Een spin heeft zes poten.
1|Een zeepaardje is een vis.
1|IJzer roest door water en zuurstof.
0|De maan is groter dan de aarde.
1|Jupiter is groter dan de aarde.
0|Water kookt bovenop een hoge berg pas bij 120 graden.
0|Australië ligt op het noordelijk halfrond.
1|Portugal grenst alleen aan Spanje.
0|Noorwegen ligt aan de Middellandse Zee.
1|Van rode druiven kun je witte wijn maken.
0|Honing wordt gemaakt door wespen in een korf.
1|Een honkbalteam heeft negen spelers in het veld.
0|Een klarinet is een snaarinstrument.
1|Almere ligt in Flevoland.
0|De Erasmusbrug staat in Amsterdam.
1|Een ruit heeft vier gelijke zijden.
0|Een halve minuut duurt vijftig seconden.`).map(([w, t]) => [w === '1', t]);

export const SCHAT = lees(`
In welk jaar liep de eerste mens op de maan?|1969|1900|2000|1|jaar
In welk jaar begon de Eerste Wereldoorlog?|1914|1850|1950|1|jaar
In welk jaar bereikte Columbus Amerika?|1492|1300|1700|1|jaar
In welk jaar zonk de Titanic?|1912|1850|1950|1|jaar
In welk jaar werd de Eiffeltoren geopend?|1889|1800|1950|1|jaar
In welk jaar vlogen de gebroeders Wright voor het eerst?|1903|1800|1950|1|jaar
In welk jaar was de Slag bij Nieuwpoort?|1600|1400|1800|1|jaar
In welk jaar was de Slag bij Waterloo?|1815|1700|1900|1|jaar
In welk jaar was de kernramp in Tsjernobyl?|1986|1950|2010|1|jaar
In welk jaar kwam de eerste iPhone uit?|2007|1990|2020|1|jaar
In welk jaar werd Nelson Mandela president?|1994|1950|2010|1|jaar
In welk jaar werd de VOC opgericht?|1602|1400|1800|1|jaar
In welk jaar was De Nachtwacht klaar?|1642|1500|1800|1|jaar
In welk jaar na Christus werd Pompeï bedolven?|79|0|1000|1|jaar
In welk jaar kreeg je in Nederland euro’s uit de muur?|2002|1980|2020|1|jaar
Hoe hoog is de Domtoren in Utrecht?|112|20|300|1|meter
Hoe hoog is de Vaalserberg ongeveer?|322|50|1000|1|meter
Hoe hoog is de Mount Everest?|8849|4000|12000|1|meter
Hoe hoog is de Mont Blanc ongeveer?|4800|2000|8000|10|meter
Hoe hoog is de Kilimanjaro?|5895|2000|9000|5|meter
Hoe lang is de Afsluitdijk?|32|5|100|1|kilometer
Hoe hoog is een voetbaldoel?|244|150|400|1|cm
Hoe breed is een voetbaldoel?|732|300|1200|1|cm
Hoe hoog hangt de ring bij basketbal?|305|200|450|1|cm
Hoe lang is een tafeltennistafel?|274|150|450|1|cm
Hoe hoog is een tennisnet in het midden?|91|40|200|1|cm
Hoe lang is de Rijn ongeveer?|1230|300|4000|10|kilometer
Hoe lang is de Nijl ongeveer?|6650|1000|12000|50|kilometer
Hoe ver is het rond de aarde, langs de evenaar?|40000|10000|100000|500|kilometer
Hoe ver staat de maan gemiddeld van de aarde?|384000|100000|1000000|1000|kilometer
Hoe ver staat de zon ongeveer van de aarde?|150|10|500|1|miljoen km
Hoe groot is de aarde van kant tot kant?|12750|4000|30000|50|kilometer
Hoe groot is de maan van kant tot kant?|3475|500|10000|25|kilometer
Hoe heet is het oppervlak van de zon ongeveer?|5500|500|20000|100|°C
Bij hoeveel graden smelt ijzer?|1538|200|4000|2|°C
Bij hoeveel graden smelt goud?|1064|200|3000|2|°C
Bij hoeveel graden smelt lood?|327|50|1500|1|°C
Hoe snel gaat geluid door de lucht ongeveer?|1235|200|4000|5|km per uur
Welk deel van de lucht is zuurstof?|21|1|80|1|procent
Welk deel van de aarde is bedekt met water?|71|10|100|1|procent
Uit hoeveel water bestaat een volwassen mens ongeveer?|60|5|100|1|procent
Hoeveel liter bloed heeft een volwassene ongeveer?|5|1|20|1|liter
Hoe lang is een olifant zwanger ongeveer?|22|3|48|1|maanden
Hoe lang draagt een paard haar veulen ongeveer?|11|2|30|1|maanden
Hoe lang is een kat zwanger ongeveer?|65|10|200|1|dagen
Hoe lang moet een kip op een ei broeden?|21|5|60|1|dagen
Hoeveel tanden en kiezen heeft een volwassen hond?|42|10|80|1|tanden
Hoeveel seconden zitten er in een dag?|86400|10000|200000|100|seconden
Hoeveel uur zit er in een week?|168|50|400|1|uur
Hoeveel uur heeft een gewoon jaar?|8760|2000|20000|20|uur
Hoeveel is 17 keer 23?|391|100|900|1|
Tel alles van 1 tot en met 100 bij elkaar op. Hoeveel?|5050|500|10000|10|
Hoeveel gekleurde vakjes heeft een Rubiks kubus van 3 bij 3?|54|9|150|1|vakjes
Hoeveel vakjes heeft de rand van een Monopolybord?|40|10|100|1|vakjes
Hoeveel letterstenen heeft Nederlands Scrabble?|102|30|250|1|stenen
Hoeveel zwarte toetsen heeft een piano?|36|5|88|1|toetsen
Hoeveel snaren heeft een grote concertharp?|47|5|120|1|snaren
Hoeveel sterren staan er op de vlag van Europa?|12|3|50|1|sterren
Hoeveel strepen heeft de vlag van Amerika?|13|3|50|1|strepen
Hoeveel kantons heeft Zwitserland?|26|3|80|1|kantons
Hoeveel treden heeft de Domtoren?|465|100|1000|1|treden
Hoe hoog is de toren van Pisa ongeveer?|56|10|200|1|meter
Hoe hoog is het Vrijheidsbeeld met sokkel?|93|20|300|1|meter
Hoe lang is de Golden Gate Bridge?|2737|500|6000|1|meter
Hoe hoog was de piramide van Cheops ooit?|147|30|400|1|meter
Hoe lang is de Kanaaltunnel ongeveer?|50|5|150|1|kilometer
Hoe lang is het Panamakanaal ongeveer?|80|10|300|1|kilometer
Hoeveel rondjes van 400 meter is 10 kilometer?|25|5|60|1|rondjes
Hoeveel symfonieën maakte Beethoven af?|9|1|50|1|symfonieën
Hoe oud werd Mozart?|35|15|95|1|jaar oud
Hoe oud werd Vincent van Gogh?|37|15|95|1|jaar oud
Hoe oud werd Rembrandt?|63|15|95|1|jaar oud`).map(([v, a, min, max, stap, een]) => ({ v, a: +a, min: +min, max: +max, stap: +stap, een: een || '' }));

// MEER: extra onderwerpen voor de Stipshow op de tv (tv-show.js), zelfde opzet als SOORTEN. Elk weetje is op 28-12-2026 nagezocht (vooral Engelse Wikipedia, uitdrukkingen bij Onze Taal en de Radboud Universiteit).
export const MEER = {
  vroeger: ['Geschiedenis', vr(`
1|Waar botste de Titanic tegenaan?|Een ijsberg|Een rots|Een ander schip|Een walvis
1|Hoe heette een koning in het oude Egypte?|Farao|Keizer|Tsaar|Sultan
1|Wie voer in 1492 over de oceaan naar Amerika?|Christoffel Columbus|Michiel de Ruyter|Willem Barentsz|James Cook
1|Wie vochten er in de arena’s van de Romeinen?|Gladiatoren|Ridders|Samoerai|Musketiers
1|Welke stad was op 6 augustus 1945 doelwit van een atoombom?|Hiroshima|Tokio|Osaka|Kyoto
1|Hoe heette de koningin van Nederland vóór Beatrix?|Juliana|Wilhelmina|Emma|Máxima
1|Wie was de eerste president van de Verenigde Staten?|George Washington|Abraham Lincoln|John F. Kennedy|Thomas Jefferson
2|In welk jaar zonk de Titanic?|1912|1902|1922|1932
2|Bij welke plaats werd Napoleon in 1815 verslagen?|Waterloo|Parijs|Moskou|Wenen
2|Welke vulkaan verwoestte de stad Pompeï?|Vesuvius|Etna|Stromboli|Fuji
2|Wie vond in 1922 het graf van farao Toetanchamon?|Howard Carter|Neil Armstrong|Charles Darwin|James Cook
2|Hoe heet het beeldschrift van de oude Egyptenaren?|Hiërogliefen|Runen|Spijkerschrift|Braille
2|In welk jaar begon de Eerste Wereldoorlog?|1914|1904|1918|1939
2|In welk jaar eindigde de Eerste Wereldoorlog?|1918|1914|1925|1945
2|In welk Frans gebied landden de geallieerden op D-Day?|Normandië|Bretagne|Provence|Elzas
2|Waar staat de V van de VOC voor?|Verenigde|Vaderlandse|Verre|Vrije
2|Wie werd in 1994 president van Zuid-Afrika?|Nelson Mandela|Barack Obama|Desmond Tutu|Kofi Annan
2|In welke stad werd president Kennedy in 1963 vermoord?|Dallas|New York|Chicago|Washington
2|Uit welke haven vertrok de Titanic voor zijn eerste reis?|Southampton|Rotterdam|New York|Hamburg
3|Op welk eiland werd Napoleon geboren?|Corsica|Elba|Sicilië|Sint-Helena
3|Op welk eiland stierf Napoleon?|Sint-Helena|Elba|Corsica|Malta
3|Welke rivier stak Julius Caesar over in 49 voor Christus?|Rubicon|Tiber|Rijn|Donau
3|Wie was de eerste keizer van Rome?|Augustus|Nero|Brutus|Hannibal
3|Wie hoorde bij de moordenaars van Julius Caesar?|Brutus|Nero|Augustus|Spartacus
3|Hoe heette het grootste schip van Columbus in 1492?|Santa María|Pinta|Niña|Mayflower
3|In welk jaar werd de VOC opgericht?|1602|1492|1702|1814
3|Wie schreef vooral de Amerikaanse Onafhankelijkheidsverklaring?|Thomas Jefferson|George Washington|Abraham Lincoln|Benjamin Franklin
3|Wie maakte in Europa het drukken met losse letters groot?|Johannes Gutenberg|Erasmus|Leonardo da Vinci|Galileo Galilei
3|In welk jaar begon de bouw van de Berlijnse Muur?|1961|1945|1953|1975`)],
  ruimte: ['Ruimte', vr(`
1|Wat voor hemellichaam is de zon?|Een ster|Een planeet|Een maan|Een komeet
1|Wat staat er bij een zonsverduistering tussen de zon en de aarde?|De maan|Mars|Venus|Jupiter
1|Hoe heet het grote ruimtestation waar astronauten wonen?|ISS|NASA|ESA|GPS
1|Wat voor dier was Laika, dat in 1957 de ruimte in ging?|Een hond|Een aap|Een kat|Een muis
1|Hoe heet onze eigen planeet?|Aarde|Mars|Venus|Jupiter
1|Uit welk land kwamen de eerste mensen op de maan?|Verenigde Staten|Rusland|China|Engeland
1|Welke planeet noemen we de Avondster of de Morgenster?|Venus|Saturnus|Neptunus|Uranus
2|In welk jaar landden de eerste mensen op de maan?|1969|1959|1979|1989
2|Wie was de tweede mens op de maan?|Buzz Aldrin|Michael Collins|Joeri Gagarin|André Kuipers
2|Hoe heette de maanlander van Apollo 11?|Eagle|Columbia|Challenger|Discovery
2|Hoe heette de eerste satelliet, uit 1957?|Spoetnik 1|Apollo 1|Voyager 1|Hubble
2|Wie was de eerste vrouw in de ruimte?|Valentina Teresjkova|Sally Ride|Marie Curie|Amelia Earhart
2|Waardoor is Mars rood?|IJzeroxide, een soort roest|Rode planten|Gloeiende lava|Rode verf
2|Wat is de Grote Rode Vlek op Jupiter?|Een storm|Een vulkaan|Een zee|Een krater
2|Tussen welke planeten ligt de planetoïdengordel?|Mars en Jupiter|Aarde en Mars|Venus en Aarde|Saturnus en Uranus
2|Wat is Pluto volgens sterrenkundigen?|Een dwergplaneet|Een ster|Een maan|Een komeet
2|Welke Nederlander vloog in 2004 en 2011 naar het ISS?|André Kuipers|Wubbo Ockels|Robbert Dijkgraaf|Christiaan Huygens
2|Hoe lang doet de maan ongeveer over één rondje om de aarde?|27 dagen|1 dag|7 dagen|365 dagen
2|Welke planeet staat het derde vanaf de zon?|Aarde|Mars|Venus|Mercurius
3|Wat is de grootste maan van ons zonnestelsel?|Ganymedes|Titan|Onze eigen maan|Europa
3|Bij welke planeet hoort de maan Titan?|Saturnus|Jupiter|Mars|Neptunus
3|Op welke planeet ligt de vulkaan Olympus Mons?|Mars|Venus|Mercurius|Aarde
3|Hoe heten de twee manen van Mars?|Phobos en Deimos|Io en Europa|Titan en Rhea|Castor en Pollux
3|Wie ontdekte in 1781 de planeet Uranus?|William Herschel|Galileo Galilei|Isaac Newton|Christiaan Huygens
3|Welke planeet draait bijna plat op zijn kant?|Uranus|Mars|Saturnus|Jupiter
3|Wie bleef bij Apollo 11 in een baan om de maan?|Michael Collins|Buzz Aldrin|Neil Armstrong|John Glenn
3|Welke Nederlander ontdekte de maan Titan?|Christiaan Huygens|Antoni van Leeuwenhoek|André Kuipers|Simon Stevin
3|Hoeveel manen heeft Venus?|Geen|Eén|Twee|Tien
3|Met welke raket ging Apollo 11 naar de maan?|Saturnus V|Ariane 5|Falcon 9|Sojoez`)],
  lichaam: ['Je lichaam', vr(`
1|Hoe heet het zwarte rondje midden in je oog?|Pupil|Iris|Netvlies|Hoornvlies
1|Wat beschermen je ribben vooral?|Je hart en longen|Je hersenen|Je knieën|Je oren
1|Welke bloedcellen brengen zuurstof rond?|Rode bloedcellen|Witte bloedcellen|Bloedplaatjes|Zenuwcellen
1|Welke pees loopt van je kuit naar je hiel?|Achillespees|Kniepees|Bicepspees|Polspees
1|Welke darm is langer?|De dunne darm|De dikke darm|Ze zijn even lang|Dat verschilt per dag
2|Hoeveel ribben heeft een mens normaal?|24|12|18|32
2|Hoeveel tanden heeft een compleet melkgebit?|20|16|28|32
2|Welke cellen helpen je tegen ziektes?|Witte bloedcellen|Rode bloedcellen|Bloedplaatjes|Spiercellen
2|Wat helpt je bloed om te stollen?|Bloedplaatjes|Rode bloedcellen|Maagzuur|Speeksel
2|Hoe heet het grote bot voor in je onderbeen?|Scheenbeen|Dijbeen|Spaakbeen|Sleutelbeen
2|Welke spier doet het meeste werk als je ademt?|Het middenrif|De biceps|De kuitspier|De kaakspier
2|Waar zit je evenwichtsorgaan?|In je oor|In je neus|In je knie|In je maag
2|Hoe heet de kleurstof in je huid?|Melanine|Insuline|Cafeïne|Chlorofyl
2|Welk deel van je oog vangt het beeld op?|Het netvlies|Het ooglid|De wimpers|De traanbuis
2|Wat regelt hoe groot je pupil is?|De iris|De lens|Het netvlies|De oogzenuw
3|Hoeveel wervels zitten er in je nek?|Zeven|Vijf|Tien|Twaalf
3|Welke twee botten zitten er in je onderarm?|Spaakbeen en ellepijp|Scheenbeen en kuitbeen|Dijbeen en knieschijf|Sleutelbeen en schouderblad
3|Hoe heet de grootste slagader?|Aorta|Holle ader|Halsader|Poortader
3|Wat is de grootste spier van je lichaam?|De grote bilspier|De biceps|De kuitspier|De tong
3|Met welke cellen in je oog zie je kleuren?|Kegeltjes|Staafjes|Bloedplaatjes|Witte bloedcellen
3|Welk metaal maakt je bloed rood?|IJzer|Koper|Zink|Lood
3|Hoe heet het eerste stuk van de dunne darm?|Twaalfvingerige darm|Endeldarm|Blindedarm|Dikke darm`)],
  taal: ['Spreekwoorden', vr(`
1|Maak af: de appel valt niet ver van de…|boom|mand|tak|peer
1|Maak af: wie een kuil graaft voor een ander…|valt er zelf in|krijgt vuile handen|heeft een schep nodig|wordt moe
1|Maak af: twee vliegen in één…|klap|web|pan|raam
1|Maak af: van een mug een… maken|olifant|vlieg|muis|walvis
1|Maak af: na regen komt…|zonneschijn|sneeuw|een regenboog|nog meer regen
1|Maak af: een speld in een… zoeken|hooiberg|naaidoos|broekzak|zandbak
1|Maak af: beter één vogel in de hand dan…|tien in de lucht|twee op het dak|een kat in de zak|geen in de kooi
2|Maak af: de beste stuurlui staan…|aan wal|aan het roer|in de rij|op de brug
2|Maak af: hoge bomen vangen veel…|wind|vogels|regen|licht
2|Maak af: in het land der blinden is… koning|eenoog|de hond|de bril|niemand
2|Maak af: de laatste loodjes wegen het…|zwaarst|lichtst|langst|minst
2|Maak af: het mes snijdt aan twee…|kanten|vingers|broden|tafels
2|Maak af: je moet het ijzer smeden als het… is|heet|koud|zacht|nieuw
2|Maak af: wie zijn billen brandt, moet op de… zitten|blaren|kachel|grond|stoel
2|Maak af: oude koeien uit de… halen|sloot|stal|wei|put
2|Wat betekent: de kogel is door de kerk?|Er is een besluit genomen|Er is ruzie|Het is oorlog|Het feest begint
2|Wat betekent: met de noorderzon vertrekken?|Stiekem weggaan|Op vakantie gaan|Vroeg opstaan|Naar het noorden rijden
2|Wat betekent: iemand een hart onder de riem steken?|Moed geven|Verliefd worden|Ruzie zoeken|Een cadeau geven
2|Wat betekent: iets onder de knie krijgen?|Iets goed leren|Iets verstoppen|Hard vallen|Iets kwijtraken
3|Wat betekent: de hond in de pot vinden?|Te laat zijn voor het eten|Schrikken|Iets vies eten|Geluk hebben
3|Wat betekent: een blauwtje lopen?|Afgewezen worden|De weg kwijt zijn|Het koud hebben|Vals spelen
3|Wat betekent: iemand iets op de mouw spelden?|Iets wijsmaken|Een prijs geven|Kleding maken|Iemand helpen
3|Wat betekent: iets met de Franse slag doen?|Haastig en slordig|Heel netjes|Met veel eten|Heel langzaam
3|Wat betekent: een wassen neus?|Iets stelt eigenlijk niets voor|Iemand is ziek|Iemand liegt nooit|Iets is erg duur
3|Wat betekent: water naar de zee dragen?|Nutteloos werk doen|Heel sterk zijn|Veel geld verdienen|Een lange reis maken
3|Wat betekent: het paard achter de wagen spannen?|Iets verkeerd aanpakken|Hard werken|Snel vertrekken|Iemand helpen
3|Wat is een druppel op een gloeiende plaat?|Iets dat nauwelijks helpt|Een groot succes|Een gevaarlijk plan|Een lekker gerecht`)]
};

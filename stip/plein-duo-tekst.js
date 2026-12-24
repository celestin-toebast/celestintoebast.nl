// Teksten voor DUO CHAOS (teksteditie). Alle weetjes zijn op 24-12-2026 nagelopen; een nieuw weetje eerst met een bron nazoeken. Gewone quizvragen en jaartallen komen uit plein-vragen.js.
const lees = (t) => t.trim().split('\n').map((r) => r.split('|').map((x) => x.trim()));

// vraag | goed | fout | fout | fout | weetje. De eerste is altijd de openingsvraag van het allereerste potje.
export const KENNIS = lees(`
Welk dier heeft drie harten?|Octopus|Haai|Dolfijn|Krokodil|Twee harten pompen bloed naar de kieuwen, het derde doet de rest.
Welke vorm heeft de poep van een wombat?|Blokjes|Sterren|Ringen|Spiralen|Zijn darmen drukken er vanzelf blokjes van.
Welke kleur heeft het bloed van een degenkrab?|Blauw|Groen|Geel|Zwart|Er zit koper in, geen ijzer.
Welke kleur heeft de huid van een ijsbeer, onder zijn vacht?|Zwart|Wit|Roze|Bruin|De haren zelf zijn doorzichtig.
Wat is het nationale dier van Schotland?|Eenhoorn|Draak|Hert|Adelaar|Hij staat al eeuwen op het wapen.
Wat bederft bijna nooit, zolang de pot dicht blijft?|Honing|Kaas|Boter|Melk|Er zit te weinig water in voor bacteriën.
Welke planeet draait langzamer om haar as dan om de zon?|Venus|Mars|Jupiter|Saturnus|Eén keer om haar as duurt 243 dagen, om de zon 225.
Welk dier slaapt met een half brein tegelijk?|Dolfijn|Paard|Egel|Konijn|De andere helft zorgt dat hij blijft ademen.
Welk dier proeft met zijn poten?|Vlinder|Slang|Mol|Kikker|Zo weet hij meteen of een blad lekker is.
Hoe noemen Engelsen een groep kraaien?|Een moord|Een begrafenis|Een heksenkring|Een schaduw|In het Engels: a murder of crows.
Welk land heeft geen enkele rivier die altijd stroomt?|Saoedi-Arabië|Egypte|Marokko|Iran|Er zijn alleen beddingen die soms vollopen.
Welke vrucht is volgens plantkundigen een bes?|Banaan|Aardbei|Framboos|Braam|En een aardbei dus juist niet.
Welke letter zit in geen enkele naam van een Amerikaanse staat?|Q|X|Z|J|Texas, Arizona en New Jersey hebben de andere drie.
Waarmee gumden mensen potlood uit voordat er gum was?|Brood|Kaas|Kaarsvet|Wol|Een balletje zacht brood werkte prima.
Welk dier duwt zijn maag naar buiten om te eten?|Zeester|Krab|Zeepaardje|Schildpad|Zo eet hij een mossel in zijn eigen schelp.
Van welk dier lijken de vingerafdrukken erg op die van mensen?|Koala|Hond|Konijn|Egel|Zelfs met een microscoop is het lastig.
Welke kleur hadden veel wortels voordat oranje gewoon werd?|Paars|Blauw|Roze|Grijs|Er waren ook gele en witte.
Wat is het oudst?|De universiteit van Oxford|De hoofdstad van de Azteken|De Eiffeltoren|De gloeilamp|In Oxford werd rond 1096 al lesgegeven.
Cleopatra leefde dichter bij de maanlanding dan bij wat?|De bouw van de grote piramide|De val van het Romeinse rijk|De ontdekking van Amerika|De eerste ridders|De piramide was toen al 2500 jaar oud.
Welke kleur heeft de zwarte doos van een vliegtuig?|Oranje|Zwart|Blauw|Zilver|Zo vind je hem sneller terug.
Welk land heeft de meeste tijdzones, met alle gebieden overzee erbij?|Frankrijk|Rusland|Amerika|China|Het zijn er twaalf. Rusland heeft er elf.
Welk land heeft een vlag die geen rechthoek is?|Nepal|Bhutan|Zwitserland|Mongolië|Het zijn twee driehoeken boven elkaar.
Uit welk land komt de voorloper van de croissant?|Oostenrijk|Portugal|België|Spanje|Daar heet hij Kipferl. Het bladerdeeg kwam later, in Frankrijk.
Hoe lang duurde de kortste oorlog ooit ongeveer?|40 minuten|Vier uur|Twee dagen|Een week|Engeland tegen Zanzibar, in 1896.
Tegen welk dier zette Australië in 1932 soldaten in?|Emoe|Kangoeroe|Konijn|Krokodil|Na ruim een maand stopte het leger. De emoes bleven.
Op welk werelddeel leven geen mieren?|Antarctica|Australië|Europa|Afrika|Daar is het ze echt te koud.
Waar zitten de oren van een krekel?|Op zijn voorpoten|Op zijn kop|Op zijn vleugels|Op zijn rug|Net onder de knie.
Welk dier is het nauwst verwant aan de olifant?|Zeekoe|Nijlpaard|Neushoorn|Tapir|De kleine klipdas is ook dichte familie.
Waarvan verkochten Amerikanen rond 1835 pillen als wondermiddel?|Tomaat|Aardappel|Komkommer|Wortel|In sommige pillen zat helemaal geen tomaat.
Welke sport is echt op de maan gespeeld?|Golf|Tennis|Honkbal|Voetbal|Alan Shepard sloeg er twee ballen weg in 1971.
Hoe heet het harde puntje aan het eind van een veter?|Nestel|Gesp|Pin|Kram|Malie is ook een goed woord.
Welk deel van je lichaam heeft geen bloedvaten?|Hoornvlies|Oorlel|Tong|Neus|Je oog haalt daar zuurstof uit de lucht.
Hoeveel botten heeft een haai?|Nul|Ongeveer 50|Ongeveer 100|Ongeveer 200|Zijn hele skelet is van kraakbeen.
Welke planeet is gemiddeld lichter dan evenveel water?|Saturnus|Mars|Mercurius|Venus|Hij bestaat vooral uit waterstof en helium.
In welk land mag je geen cavia alleen houden?|Zwitserland|Noorwegen|Japan|Canada|Dat staat daar in de regels voor dierenwelzijn.
Waarmee wasten de Romeinen hun kleren?|Urine|Melk|Wijn|Olijfolie|De ammoniak haalt vet weg.
Wat smokkelde een astronaut in 1965 mee de ruimte in?|Een broodje vlees|Een pizza|Een hamburger|Een appeltaart|De kruimels zweefden door de cabine.
Welk dier maakt zoemende geluiden in de nacht?|Giraffe|Zebra|Kameel|Struisvogel|Een lage bromtoon, opgenomen in dierentuinen.
Welke kleur heeft de lucht rond de ondergaande zon op Mars?|Blauw|Groen|Paars|Roze|Dat komt door het fijne stof in de lucht.
Wat was het eerste dat op eBay verkocht werd?|Een kapotte laserpen|Een oude laptop|Een stripboek|Een paar sokken|In 1995, voor 14,83 dollar.
`);

// vraag | antwoord | eenheid (naast de jaartallen en maten uit plein-vragen.js)
export const SCHATTEN = lees(`
Hoeveel gulden was 100 euro waard?|220|gulden
Je hebt van elke euromunt er één, van 1 cent tot en met 2 euro. Hoeveel cent is dat samen?|388|cent
Je hebt van elk eurobiljet er één, van 5 tot en met 500 euro. Hoeveel euro is dat?|885|euro
Hoeveel dollar kostte de goedkoopste iPhone in Amerika toen hij in 2007 uitkwam?|499|dollar
Hoeveel botten heeft een volwassen mens?|206|botten
Hoeveel seconden zitten er in een dag?|86400|seconden
Hoeveel uur zit er in een jaar van 365 dagen?|8760|uur
Hoeveel toetsen heeft een gewone piano?|88|toetsen
Hoeveel stippen staan er op twee dobbelstenen samen?|42|stippen
Hoeveel traptreden zijn er van de grond tot de top van de Eiffeltoren?|1665|treden
Hoeveel kilometer is het hemelsbreed van Amsterdam naar Parijs?|430|kilometer
Hoeveel kilometer is het vliegen van Amsterdam naar New York?|5850|kilometer
Hoeveel meter is een marathon?|42195|meter
Hoeveel kilometer legt geluid in een uur af door lucht van 20 graden?|1235|kilometer
Hoeveel kilometer legt licht in één seconde af, afgerond?|300000|kilometer
Hoe lang is de Elfstedentocht ongeveer?|200|kilometer
Hoe diep is het diepste punt van de zee ongeveer?|11000|meter
Hoeveel minuten zitten er in een week?|10080|minuten
Hoeveel vakjes heeft een schaakbord?|64|vakjes
Hoeveel gram weegt een liter water?|1000|gram
`);

// raadsel | goed | fout | fout | fout | uitleg
export const RAADSELS = lees(`
Wat wordt natter naarmate het meer droogt?|Een handdoek|Een föhn|De zon|Een regenjas|Hoe meer jij droogt, hoe natter hij wordt.
Marie heeft vier zussen: Nana, Nene, Nini en Nono. Hoe heet de vijfde dochter?|Marie|Nunu|Nina|Nona|Marie telt zelf ook mee.
Er liggen drie appels. Jij pakt er twee. Hoeveel appels heb jij?|Twee|Eén|Drie|Nul|Je hebt er twee gepakt, dus je hebt er twee.
Je haalt in een race de nummer twee in. Op welke plek loop je?|Tweede|Eerste|Derde|Laatste|Je neemt zijn plek over.
Hoeveel maanden hebben 28 dagen?|Alle twaalf|Eén|Zes|Geen|De meeste hebben er alleen nog een paar bij.
Een slak zit in een put van 10 meter. Overdag klimt hij 3 meter, ’s nachts zakt hij er 2. Op welke dag is hij eruit?|Dag 8|Dag 10|Dag 9|Dag 7|Na zeven dagen zit hij op 7 meter. Dag 8 haalt hij de rand.
Een racket en een bal kosten samen 1,10 euro. Het racket kost 1 euro meer dan de bal. Wat kost de bal?|5 cent|10 cent|1 cent|15 cent|1,05 plus 0,05 is samen 1,10.
Vijf machines maken in vijf minuten vijf dingen. Hoe lang doen honderd machines over honderd dingen?|5 minuten|100 minuten|20 minuten|1 minuut|Elke machine doet vijf minuten over één ding.
Waterlelies verdubbelen elke dag. Op dag 48 is de vijver vol. Wanneer was hij half vol?|Dag 47|Dag 24|Dag 36|Dag 46|Eén dag eerder, want ze verdubbelen.
Welk getal komt hierna? 1, 1, 2, 3, 5, 8|13|11|12|15|Tel steeds de laatste twee op.
Welk getal komt hierna? 2, 6, 12, 20|30|28|32|24|Er komt 4, 6, 8 en dan 10 bij.
Ik heb steden zonder huizen en water zonder vissen. Wat ben ik?|Een landkaart|Een droom|Een woestijn|Een aquarium|Alles staat er alleen op getekend.
Wat gaat omhoog en komt nooit meer omlaag?|Je leeftijd|Een ballon|Een lift|Een raket|Helaas.
Hoe meer je eraf haalt, hoe groter hij wordt. Wat is het?|Een gat|Een berg|Een taart|Een boom|Graven maakt hem groter.
Wat heeft een hals maar geen hoofd?|Een fles|Een stoel|Een schoen|Een tafel|Daar zit alleen een dop op.
Je krijgt drie pillen en neemt elk half uur één pil. Hoe lang doe je ermee?|Een uur|Anderhalf uur|Twee uur|Een half uur|De eerste neem je meteen.
Welk woord wordt korter als je er twee letters bij zet?|Kort|Lang|Klein|Smal|Kort plus er is korter.
Gisteren was twee dagen voor maandag. Welke dag is het vandaag?|Zondag|Zaterdag|Vrijdag|Dinsdag|Twee dagen voor maandag is zaterdag. Dat was gisteren.
Een klok slaat zes keer. Van de eerste tot de laatste slag duurt dat vijf seconden. Hoe lang duren twaalf slagen?|11 seconden|10 seconden|12 seconden|15 seconden|Tel de pauzes: elf stuks van één seconde.
Wat is zwaarder: een kilo veren of een kilo lood?|Even zwaar|Een kilo lood|Een kilo veren|Dat hangt van de veren af|Een kilo is een kilo.
Een boer heeft 17 schapen. Alle schapen behalve negen lopen weg. Hoeveel heeft hij er nog?|Negen|Acht|Zeventien|Nul|Behalve negen, dus negen blijven.
Twee vaders en twee zonen vangen elk één vis. Samen hebben ze er drie. Hoe kan dat?|Het zijn opa, vader en zoon|Eén vis is ontsnapt|Eén vis telt dubbel|Ze kunnen niet tellen|De middelste is vader én zoon.
Welke letter komt hierna? M, D, W, D, V, Z|Z|M|A|S|Het zijn de dagen van de week. De laatste is zondag.
Welke letter komt hierna? E, T, D, V, V, Z|Z|A|N|T|Eén, twee, drie, vier, vijf, zes, zeven.
Wat is van jou, maar gebruiken anderen vaker?|Je naam|Je telefoon|Je fiets|Je bed|Jij zegt hem zelf bijna nooit.
Het is donker. Je hebt één lucifer, een kaars, een lamp en een kachel. Wat steek je eerst aan?|De lucifer|De kaars|De lamp|De kachel|Zonder lucifer gebeurt er niets.
In een donkere la liggen tien rode en tien blauwe sokken. Hoeveel pak je er minimaal voor een zeker paar?|Drie|Twee|Elf|Tien|Bij drie sokken zijn er altijd twee gelijk.
Vier mensen geven elkaar allemaal één hand. Hoeveel keer worden er handen geschud?|Zes|Vier|Acht|Twaalf|3 plus 2 plus 1.
Jij was tien toen je broer half zo oud was. Nu ben je veertig. Hoe oud is je broer?|35|20|30|45|Hij blijft altijd vijf jaar jonger.
Wat zit één keer in minuut, twee keer in moment en nooit in jaar?|De letter M|De letter N|De letter T|De letter E|Kijk maar goed naar de letters.
Welk getal komt hierna? 8, 4, 2, 1|Een half|Nul|Min één|Een kwart|Het wordt steeds de helft.
Hoe vaak kun je 5 van 25 aftrekken?|Eén keer|Vijf keer|Vier keer|Zes keer|Daarna trek je het van 20 af.
`);

// noem zoveel mogelijk ...
export const NOEM = lees(`
dieren met vier poten
dingen in een koelkast
landen in Europa
dingen die rood zijn
automerken
dingen die je meeneemt naar het strand
groenten
Nederlandse steden
dingen die lawaai maken
beroepen met een uniform
films
dingen die je in een la vindt die nooit opgeruimd wordt
smaken ijs
dingen die plakken
sporten met een bal
Disneyfiguren
dingen die je kwijt kunt raken
lichaamsdelen
dingen die rond zijn
soorten kaas
kledingstukken
dingen in een badkamer
smoesjes om te laat te komen
muziekinstrumenten
dingen die je niet op een eerste date zegt
soorten vis
dingen in een supermarkt die minder dan twee euro kosten
bandnamen of artiesten
dingen die vliegen
hoofdsteden
dingen die stinken
gerechten met kaas
redenen om je bed niet uit te komen
dingen die op batterijen werken
superhelden
woorden die op elkaar rijmen, begin met huis
`).map((x) => x[0]);

// goed | fout | fout | fout | hint 1 | hint 2 | hint 3
export const GELUID = lees(`
Waterkoker|Douche|Afwasmachine|Regen|Het begint met zacht geruis.|Het borrelt steeds harder.|Klik. Nu kun je thee zetten.
Onweer|Vrachtwagen|Vuurwerk|Vliegtuig|Een diep gerommel in de verte.|Het dreunt tot in je buik.|Vlak ervoor zag je een flits.
Spinnende kat|Koelkast|Bij|Trillende telefoon|Een zacht, laag gebrom.|Het gaat door bij het in- en uitademen.|Het ligt op schoot en is harig.
Mug|Vlieg|Tandartsboor|Drone|Een heel hoge zoemtoon.|Het komt dichterbij, stopt en begint weer.|Het is donker en je wilt slapen.
Specht|Drummer|Klopboor|Typemachine|Een snelle, korte roffel.|Het klinkt hol, als hout.|Het komt hoog uit een boom.
Blikje dat opengaat|Lekke fietsband|Lucifer|Spuitbus|Een korte klik en een sis.|Daarna zacht geborrel.|Iemand zegt: proost.
Trein|Hartslag|Paard|Wasmachine|Een vaste maat: tedoem, tedoem.|Het zingt al voordat het er is.|Een stem zegt: denk aan uw bagage.
Paard op straat|Hoge hakken|Klok|Tafeltennis|Klik-klak, klik-klak, heel gelijkmatig.|Het klinkt op de straatstenen.|Dan een luide zucht door grote neusgaten.
Popcorn|Vuurwerk|Hagel|Bubbeltjesplastic|Eerst één plop, dan nog één.|Dan tientallen plopjes door elkaar.|Het ruikt naar de bioscoop.
Wekker|Vrachtwagen die achteruit rijdt|Rookmelder|Magnetron|Steeds hetzelfde piepje.|Het houdt maar niet op.|Je slaat erop en draait je om.
Nagels op een schoolbord|Vork op een bord|Remmende trein|Roestige deur|Een schril, piepend gekras.|Iedereen trekt zijn schouders op.|De hele klas roept: hou op!
Kassa in de supermarkt|Hartbewaking|Lift|Rookmelder|Piep. Stilte. Piep.|Er schuift iets over een band.|Wilt u de bon mee?
Lopen in de sneeuw|Lopen op grind|Herfstbladeren|Chips eten|Een droog gekraak, stap voor stap.|Verder is het buiten heel stil.|Je ziet je eigen adem.
Zeemeeuw|Baby|Haan|Hyena|Een schelle roep, bijna lachend.|Het komt van boven, met de wind mee.|Weg is je patatje.
Wc die doorspoelt|Waterval|Bad dat leegloopt|Brandslang|Een klik en dan een stortvloed.|Daarna loopt er langzaam iets vol.|Vergeet je handen niet.
Haan|Ezel|Trompet|Scheepshoorn|Een paar tonen, de laatste het langst.|Het is buiten nog schemerig.|De kippen kijken er niet van op.
Leeglopende ballon|Scheet|Trompet|Fietstoeter|Een piepend, flapperend geluid.|Het schiet door de hele kamer.|Daarna ligt er iets slaps op de grond.
Klittenband|Scheurend papier|Plakband|Rits|Een scherp, scheurend rrrts.|Toch gaat er niets kapot.|Kinderschoenen hebben het vaak.
Grasmaaier|Motorzaag|Brommer|Stofzuiger|Eerst drie keer put, put, niets.|Dan een brul die heen en weer gaat.|Het ruikt naar vers gras.
Iemand die snurkt|Motorzaag|Varken|Koffiezetapparaat|Een laag gezaag, dan stilte.|En ineens weer, nog harder.|De volgende ochtend ontkent iemand alles.
`);

// stelling | drie woorden die je erin moet verwerken
export const ONZIN = lees(`
Sokken horen altijd verschillend te zijn.|kaas|oma|snelheid
De maandag moet verboden worden.|politie|pannenkoek|sorry
Soep is eigenlijk een drankje.|rietje|koning|zwembad
Katten zijn stiekem de baas over de wereld.|bewijs|kussen|minister
Je moet pizza met een lepel eten.|gezond|traditie|ruimteschip
Iedereen moet verplicht een snor dragen.|vakantie|kapper|vrede
Een hotdog is een taco.|wetenschap|broer|parkeerplaats
Slapen met je schoenen aan is slimmer.|brandweer|minuten|geit
Regen is beter dan zon.|eend|besparen|romantisch
De trap is een verzinsel van de liftenmaker.|geheim|knieën|miljoen
Ontbijt hoor je ’s avonds te eten.|dokter|wekker|kip
Een goudvis is de beste collega.|vergadering|koffie|eerlijk
Vorken zijn nergens voor nodig.|vingers|China|opstand
Kerst moet in juli gevierd worden.|barbecue|rendier|zonnebrand
Praten met planten moet een schoolvak worden.|diploma|cactus|gevoelens
Elke auto moet roze zijn.|file|geluk|flamingo
Duiven werken voor de overheid.|camera|broodkruimel|salaris
Je mag nooit iemand aankijken in de lift.|gevaar|schoenen|muziek
Ananas hoort op alles, behalve op pizza.|boterham|president|zomer
Stoelen zijn ongezond, wij moeten hangen.|vleermuis|rug|Ikea
De afwas doet zichzelf als je lang genoeg wacht.|geduld|natuur|schimmel
Een dag moet 26 uur duren.|slaap|burgemeester|gratis
Pinguïns zijn mislukte obers.|dienblad|fooi|ijskoud
Wie het laatst lacht, snapte de grap niet.|clown|onderzoek|tante
`);

export const OPDRACHT = lees(`
Verkoop de telefoon in je hand aan de ander, alsof het een magisch voorwerp is.
Vertel in 45 seconden een sprookje waarin een friet de held is.
Doe het weerbericht, maar dan boos.
Zing een bekend kinderliedje als een operazanger.
Leg uit hoe je een ei bakt, zonder de woorden ei, pan en bakken.
Bedenk een reclame voor onzichtbare schoenen.
Beschrijf je dag tot nu toe als een spannende filmtrailer.
Maak een gedicht van vier regels over de ander. Het moet rijmen.
Praat 45 seconden zonder de letter A te zeggen. Elke A telt als een fout.
Bied de ander je excuses aan namens alle muggen.
Geef commentaar als sportverslaggever terwijl de ander gewoon zit.
Bedenk een nieuwe feestdag en vertel wat je dan moet doen.
Doe drie dieren na. De ander moet ze raden.
Houd een speech omdat je de prijs voor Beste Stofzuiger wint.
Vertel een geheim van de koelkast, fluisterend.
Stel jezelf voor als superheld met een nutteloze kracht.
Bestel een kopje koffie, maar je bent een piraat.
Bedenk drie nieuwe namen voor een banaan en leg ze uit.
Speel een robot die net ontdekt wat knuffelen is.
Geef de ander een compliment waar je zelf bijna om moet lachen.
Vertel een mop. Lacht de ander, dan is het gelukt.
Leg aan een marsmannetje uit wat een verjaardag is.
Verzin een dans met drie bewegingen en geef hem een naam.
Doe alsof je een rondleiding geeft door deze kamer in een museum.
`).map((x) => x[0]);

// soort | emoji | antwoord (foute antwoorden komen van dezelfde soort)
export const EMOJI = lees(`
Film|🚢 🧊 💔|Titanic
Film|🦁 👑 🌅|The Lion King
Film|🐠 🔍 🌊|Finding Nemo
Film|🦈 🏖️ 😱|Jaws
Film|🦖 🏝️ 🚙|Jurassic Park
Film|⚡ 👓 🧙|Harry Potter
Film|🏠 👦 🎄|Home Alone
Film|🐀 🍲 🇫🇷|Ratatouille
Film|🏠 🎈 👴|Up
Film|❄️ 👸 ⛄|Frozen
Film|🕷️ 👨 🕸️|Spider-Man
Film|👻 🚫 🚗|Ghostbusters
Film|🦍 🏙️ ✈️|King Kong
Film|🤠 🚀 🧸|Toy Story
Film|👽 🚲 🌕|E.T.
Film|👹 🐴 👸|Shrek
Film|💊 🕶️ 💻|The Matrix
Film|🏃 🍫 🦐|Forrest Gump
Film|🏴‍☠️ 🌴 💀|Pirates of the Caribbean
Film|🍫 🏭 🎩|Charlie and the Chocolate Factory
Liedje|💛 🌊 ⚓|Yellow Submarine
Liedje|💜 🌧️|Purple Rain
Liedje|🎤 🌧️ 💃|Singin’ in the Rain
Liedje|💍 🔥|Ring of Fire
Liedje|👁️ 🐯|Eye of the Tiger
Liedje|💃 👑|Dancing Queen
Liedje|🚀 👨|Rocket Man
Liedje|👩 🙏 👈|Zij gelooft in mij
Liedje|💤 💭 🤥|Dromen zijn bedrog
Liedje|🌷 🚲 🏙️|Tulpen uit Amsterdam
Liedje|🏨 🌴 ☀️|Hotel California
Liedje|🎹 👨|Piano Man
Liedje|😮 🧱|Wonderwall
Liedje|🖌️ ⚫|Paint It Black
Liedje|👉 ☀️ 🎶|Here Comes the Sun
Liedje|💡 😵 🌃|Blinding Lights
Liedje|🌍 👶 👧|We Are the World
Gezegde|🐱 🌳 👀|De kat uit de boom kijken
Gezegde|🪰 🪰 👋|Twee vliegen in één klap
Gezegde|🍎 ⬇️ 🌳|De appel valt niet ver van de boom
Gezegde|🐱 🚪 🐭 💃|Als de kat van huis is, dansen de muizen
Gezegde|🚪 🏠 🤕|Met de deur in huis vallen
Gezegde|🐘 🍽️ 💥|Een olifant in de porseleinkast
Gezegde|🐕 🗣️ 🦷 ❌|Blaffende honden bijten niet
Gezegde|🍪 👉 😬|Een koekje van eigen deeg
Gezegde|🐄 ✊ 💪|De koe bij de horens vatten
Gezegde|🍎 ⚖️ 🍐|Appels met peren vergelijken
Gezegde|💰 ❌ 🔙|Het geld groeit mij niet op de rug
Gezegde|💐 🚪 🥳|De bloemetjes buiten zetten
Gezegde|🌅 🥇 👄|De morgenstond heeft goud in de mond
Gezegde|🕳️ 👷 😵|Wie een kuil graaft voor een ander, valt er zelf in
Gezegde|1️⃣ 🐦 ❌ ☀️|Eén zwaluw maakt nog geen zomer
Gezegde|❤️ 🙈|Liefde maakt blind
Gezegde|🎁 🐴 👄 ❌|Een gegeven paard moet je niet in de bek kijken
`);

export const PRAAT = {
  goed: ['Goed!', 'Dat klopt.', 'Helemaal goed.', 'Knap hoor.', 'Raak!'],
  fout: ['Helaas.', 'Nee, dat is het niet.', 'Jammer.', 'Mooi geprobeerd.', 'Fout, maar wel vol overtuiging.'],
  laat: ['Te laat!', 'De tijd is om.'],
  jury: ['De quizmaster heeft goed geluisterd en beslist:', 'Na lang nadenken, ongeveer één seconde, beslist de quizmaster:', 'De quizmaster hoort geen bezwaren en beslist:'],
};

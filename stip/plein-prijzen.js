// Wat je kunt winnen op het eiland en de opdracht van de dag. Alleen gegevens en regels, geen beeld.
// Een prijs is een woord als 'hoed:piraat', 'dier:uiltje', 'kleur:roze' of 'meubel:piano'. Wat je hebt, staat in stip:plein onder prijzen.
// Nieuwe prijs = een regel hier, plus de vorm: hoed in personages.js, huisdier in plein-maatje.js, meubel in plein-huis-spullen.js.
export const MAATJES = { geen: ['Geen', 'Alleen op pad'], gloeitje: ['Gloeitje', 'Babydraak van vuur', 'baas'], vriesje: ['Vriesje', 'Babydraak van ijs', 'baas'], dondertje: ['Dondertje', 'Babydraak van storm', 'baas'], doorntje: ['Doorntje', 'Babydraak van het woud', 'baas'], uil: ['Uiltje', 'Vliegt met je mee'], egel: ['Egeltje', 'Klein en dapper'], spook: ['Spookje', 'Zweeft, maar bijt niet'], panda: ['Pandaatje', 'Altijd honger'], slak: ['Slakje', 'Sneller dan je denkt'], bij: ['Bijtje', 'Zoemt om je heen'], kuiken: ['Kuikentje', 'Hupt achter je aan'] };
export const AURAKLEUR = { eigen: ['Eigen kleur', null], rood: ['Vuurrood', 0xff3020], oranje: ['Oranje', 0xff8a1e], goud: ['Goud', 0xffc020], groen: ['Smaragd', 0x20f080], zee: ['Zeeblauw', 0x20d0ff], blauw: ['Diepblauw', 0x3a5aff], paars: ['Paars', 0xa040ff], roze: ['Roze', 0xff50b0], wit: ['Sneeuwwit', 0xd8ecff], bont: ['Regenboog', 'bont'] };
export const WINHOED = ['piraat', 'tovenaar', 'bloemen', 'kok', 'feest', 'propeller', 'ridder', 'halo'];
// meubels: [naam, hoe je eraan komt: 0 = heb je al, getal = prijs in sleutels, 'kist', 'baas' of 'samen']
export const MEUBELS = {
  bed: ['Bed', 0], tafel: ['Tafel', 0], kruk: ['Kruk', 0], kleed: ['Vloerkleed', 0], lamp: ['Staande lamp', 0],
  plant: ['Plant', 25], stoel: ['Leunstoel', 40], bank: ['Bank', 60], kast: ['Boekenkast', 60], klok: ['Staande klok', 80], ladekast: ['Ladekast', 45], rond: ['Rond kleed', 30], vis: ['Aquarium', 150], piano: ['Piano', 200], bad: ['Bad', 120],
  beer: ['Knuffelbeer', 'kist'], tent: ['Speeltent', 'kist'], spring: ['Trampoline', 'kist'], disco: ['Discobal', 'kist'], raket: ['Raket', 'kist'], globe: ['Wereldbol', 'kist'], kijker: ['Sterrenkijker', 'kist'], haard: ['Vuurkorf', 'kist'], troon: ['Troon', 'kist'], ei: ['Drakenei', 'kist'], taart: ['Taart', 'kist'], trom: ['Trommels', 'kist'], paard: ['Hobbelpaard', 'kist'], boom: ['Lampionboom', 'kist'], robot: ['Robot', 'kist'],
  bekergloei: ['Beker van Gloeibek', 'baas'], bekervries: ['Beker van Vrieskaak', 'baas'], bekerdonder: ['Beker van Donderkroon', 'baas'], bekerdoorn: ['Beker van Doornrug', 'baas'], bekersamen: ['Beker van het toernooi', 'samen']
};
const HOEDNAAM = { piraat: 'Piratenhoed', tovenaar: 'Tovenaarshoed', bloemen: 'Bloemenkrans', kok: 'Koksmuts', feest: 'Feestmuts', propeller: 'Propellerpet', ridder: 'Ridderhelm', halo: 'Lichtkrans' };
export const HOEDNAMEN = HOEDNAAM;
export const heeft = (spaar, id) => (spaar.prijzen || []).includes(id);
export const alleen = (id) => { const [s, k] = id.split(':'); return s === 'hoed' ? HOEDNAAM[k] : s === 'dier' ? MAATJES[k][0] : s === 'kleur' ? AURAKLEUR[k][0] : MEUBELS[k][0]; };
export const waarVoor = (id) => ({ hoed: 'Een nieuwe hoed. Je vindt hem in de kleedkamer.', dier: 'Een huisdier dat met je meeloopt. Kies het in de kleedkamer.', kleur: 'Een nieuwe feestkleur. Je licht ermee op als je een nieuw niveau haalt.', meubel: 'Voor in je huisje. Zet het neer bij Inrichten.' })[id.split(':')[0]];
const UITKIST = [...WINHOED.map((k) => 'hoed:' + k), ...Object.keys(MAATJES).filter((k) => k !== 'geen' && !MAATJES[k][2]).map((k) => 'dier:' + k), ...Object.keys(AURAKLEUR).filter((k) => k !== 'eigen').map((k) => 'kleur:' + k), ...Object.keys(MEUBELS).filter((k) => MEUBELS[k][1] === 'kist').map((k) => 'meubel:' + k)];
// steeds een andere soort dan de vorige keer, zolang die er nog is
export function kiesPrijs(spaar, kans = Math.random) { const over = UITKIST.filter((id) => !heeft(spaar, id)); if (!over.length) return null; const vorig = (spaar.prijzen || []).filter((id) => UITKIST.includes(id)).at(-1), soort = vorig && vorig.split(':')[0], per = {}; over.forEach((id) => { (per[id.split(':')[0]] = per[id.split(':')[0]] || []).push(id); }); const s = Object.keys(per).filter((k) => k !== soort || Object.keys(per).length < 2), l = per[s[Math.floor(kans() * s.length)]]; return l[Math.floor(kans() * l.length)]; }

/* ---------- de opdracht van de dag: voor iedereen dezelfde. Een dag overslaan kost niets ---------- */
const WIJK = { racen: 'Racen', vechten: 'Vechten en mikken', bouwen: 'Bouwen en ontdekken', quiz: 'Quiz en tafel' };
const TAKEN = [{ s: 'wijk', w: 'racen', n: 2 }, { s: 'zoek', n: 5 }, { s: 'wijk', w: 'bouwen', n: 2 }, { s: 'baas', n: 1 }, { s: 'sleutels', n: 50 }, { s: 'wijk', w: 'quiz', n: 2 }, { s: 'soorten', n: 3 }, { s: 'wijk', w: 'vechten', n: 2 }];
const nrVan = (dag) => Math.round(Date.parse(dag + 'T12:00:00Z') / 864e5);
export const taakVan = (dag) => TAKEN[(((nrVan(dag) + 4) * 3) % TAKEN.length + TAKEN.length) % TAKEN.length];
export const taakTekst = (t) => ({ wijk: `Speel ${t.n} keer op ${WIJK[t.w]}`, zoek: `Zoek ${t.n} sleutels op het eiland`, baas: 'Vecht tegen een eindbaas', sleutels: `Verdien ${t.n} sleutels met spelen`, soorten: `Speel ${t.n} verschillende spellen` })[t.s];
// hoe ver ben je? kist = { dag, n, w: gespeelde spellen, open }
export const kistVan = (spaar, dag) => spaar.kist && spaar.kist.dag === dag ? spaar.kist : { dag, n: 0, w: [], open: false };
// iets gebeurde: 'spel' met { id, wijk }, 'sleutels' met een aantal, 'zoek' met het totaal van vandaag. Geeft de nieuwe stand, of null als er niets verandert
export function tel(spaar, dag, soort, wat) { const t = taakVan(dag), k = kistVan(spaar, dag); if (k.open || k.n >= t.n) return null; let n = k.n, w = k.w; if (soort === 'spel') { if (t.s === 'wijk' && wat.wijk === t.w || t.s === 'baas' && wat.id === 'baas') n++; else if (t.s === 'soorten' && !w.includes(wat.id)) { w = [...w, wat.id]; n = w.length; } } else if (soort === t.s) n = soort === 'zoek' ? wat : n + wat; if (n === k.n) return null; return { ...k, w, n: Math.min(t.n, n) }; }

/* ---------- hoe je huisje eruitziet ---------- */
export const BEHANG = { hout: ['Hout', 0], ster: ['Sterren', 0], blad: ['Bladeren', 40], zee: ['Golven', 40], roze: ['Roze strepen', 40], lava: ['Lava', 80] }, VLOER = { plank: ['Planken', 0], steen: ['Steen', 0], gras: ['Gras', 40], blok: ['Blokjes', 40], wolk: ['Wolken', 80] };
export const START = { behang: 'hout', vloer: 'plank', spul: [['kleed', 0, .5, 0], ['bed', -2.75, -2.4, 0], ['lamp', -1.2, -3.2, 0], ['tafel', 2.3, -1.4, 0], ['kruk', 2.3, .1, 0]] };
export const heeftMeubel = (spaar, k) => MEUBELS[k] && (MEUBELS[k][1] === 0 || heeft(spaar, 'meubel:' + k));

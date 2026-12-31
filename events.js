/*
 * SipArena – alle groepsmomenten en opdrachten.
 * Vrij aan te vullen: zet gewoon een extra regel in een van de lijsten.
 * {a} en {b} worden vervangen door namen van spelers.
 */
const PROMPTS = {
  nooit: [
    "met oud en nieuw in slaap gevallen vóór twaalf uur",
    "een appje naar precies de verkeerde persoon gestuurd",
    "gedaan alsof ik iemand niet zag om een praatje te vermijden",
    "een cadeau doorgegeven dat ik zelf had gekregen",
    "op een bruiloft gehuild",
    "een goed voornemen al op 2 januari opgegeven",
    "gelogen over hoe ver ik al onderweg was",
    "een hele serie in één weekend gekeken",
    "gezwaaid naar iemand die naar een ander zwaaide",
    "mijn telefoon in de wc laten vallen",
    "in de verkeerde trein of bus gezeten",
    "een bord eten laten bezorgen terwijl ik al gegeten had",
    "stiekem iemands profiel helemaal teruggescrold",
    "een speech of presentatie compleet verpest",
    "gedoucht met mijn sokken nog aan",
    "iets online besteld en vergeten dat ik het had besteld",
    "tijdens een vergadering in slaap gesukkeld",
    "een vlucht of trein gemist door eigen schuld",
    "mijn eigen verjaardag vergeten te plannen",
    "gelachen om een grap die ik niet begreep",
    "een ex per ongeluk geliket",
    "karaoke gezongen en gedacht dat het goed klonk",
    "de brandmelder laten afgaan tijdens het koken",
    "iemands naam vergeten terwijl diegene voor me stond",
    "vals gespeeld bij een bordspel",
    "een plant dood laten gaan die 'niet dood kan'",
    "met kleren aan het water in gesprongen",
    "een kerstboom na half januari laten staan",
    "tegen een glazen deur aan gelopen",
    "gedaan alsof ik een boek had gelezen"
  ],
  wie: [
    "vergeet morgen dat dit spel ooit gespeeld is?",
    "belandt ooit in een realityserie?",
    "breekt als eerste een goed voornemen?",
    "zou een zombie-uitbraak het langst overleven?",
    "zou een zombie-uitbraak geen dag overleven?",
    "komt nog te laat op de eigen begrafenis?",
    "ligt vanavond als eerste op bed?",
    "staat straks als laatste op de dansvloer?",
    "heeft de meeste ongelezen berichten?",
    "wordt ooit stinkend rijk?",
    "geeft dat geld daarna binnen een maand uit?",
    "zou de beste premier zijn?",
    "zou de slechtste premier zijn?",
    "praat zich overal uit?",
    "huilt het snelst bij een film?",
    "is stiekem het meest competitief?",
    "raakt vanavond iets kwijt?",
    "zegt 'nog eentje dan' en meent er niks van?",
    "zou verdwalen met de navigatie aan?",
    "geeft de slechtste cadeaus?",
    "kan het slechtst tegen verlies?",
    "zou het eerst afvallen bij Wie is de Mol?",
    "heeft de vreemdste zoekgeschiedenis?",
    "begint ineens een podcast?",
    "neemt impulsief een huisdier?",
    "zingt het hardst en het valst?",
    "is de beste leugenaar van deze groep?",
    "zou een week zonder telefoon het zwaarst vinden?",
    "eet straks de laatste oliebol op zonder iets te zeggen?",
    "staat op 1 januari vrijwillig in de sportschool?",
    "zou per ongeluk een sekte beginnen?",
    "heeft altijd een snack bij zich?"
  ],
  categorie: [
    "biermerken", "automerken", "Nederlandse zangers of zangeressen", "dingen in een badkamer",
    "pizzatoppings", "Disneyfilms", "landen die met een S beginnen", "snacks uit de muur",
    "Europese hoofdsteden", "dingen die je kwijtraakt in huis", "voetbalclubs", "cocktails",
    "smoesjes om te laat te komen", "goede voornemens", "soorten kaas", "superhelden",
    "winkelketens", "tv-programma's", "dingen die je met oud en nieuw eet", "dansjes en dansstijlen",
    "woorden voor dronken zijn", "Nederlandse steden met een station", "sauzen", "kerstliedjes",
    "dingen die stinken", "apps op je telefoon", "beroepen met een uniform", "dieren met een staart"
  ],
  rijm: ["bier", "feest", "nacht", "kater", "glas", "lach", "vuur", "dans", "jaar", "klok", "bank", "kroeg", "fles", "hoed"],
  biecht: [
    "Wat is het duurste dat je ooit hebt gesloopt?",
    "Wat is je slechtste aankoop van dit jaar?",
    "Welk nummer zing je mee als niemand luistert?",
    "Wat is je meest gênante moment van dit jaar?",
    "Wat is de laatste leugen die je hebt verteld?",
    "Welk gerecht kook je echt verschrikkelijk slecht?",
    "Wie uit deze groep zou je bellen als je autopech had, en wie juist niet?",
    "Wat was je eerste mailadres of gamernaam?",
    "Welke gewoonte van jezelf irriteert je huisgenoten?",
    "Welk goed voornemen heb je al vaker dan drie keer laten mislukken?",
    "Wat is het raarste dat je ooit hebt gegeten?",
    "Lees je laatst verstuurde appje voor.",
    "Wat is het laatste dat je op internet hebt opgezocht?",
    "Welke bekende persoon vond je als puber geweldig?",
    "Wat is je slechtste kapsel ooit geweest?",
    "Waar heb je dit jaar het meest spijt van?",
    "Wat doe je stiekem als je alleen thuis bent?",
    "Laat de zevende foto in je galerij zien.",
    "Welke film durf je bijna niet toe te geven dat je hem goed vindt?",
    "Wat is het onhandigste dat je ooit op werk of school hebt gedaan?"
  ],
  imitatie: [
    "een bekende Nederlander", "iemand uit deze groep", "een kat die net in bad is geweest", "een boze scheidsrechter",
    "een zenuwachtige weerman", "een pinguïn met haast", "een dj die geen plaatjes meer heeft", "een robot met een kater",
    "een oma op een festival", "een kalkoen met Kerstmis", "een stewardess tijdens turbulentie", "een oliebollenbakker om vijf voor twaalf"
  ],
  schat: [
    { v: "Hoeveel treden heeft de Domtoren in Utrecht?", a: "465 treden" },
    { v: "Hoe hoog is de Eiffeltoren, inclusief antenne?", a: "330 meter" },
    { v: "Hoeveel botten heeft een volwassen mens?", a: "206 botten" },
    { v: "Hoe ver staat de maan gemiddeld van de aarde?", a: "384.400 kilometer" },
    { v: "Hoe hoog is de Mount Everest?", a: "8.849 meter" },
    { v: "Hoeveel seconden zitten er in een dag?", a: "86.400 seconden" },
    { v: "Hoeveel landen zijn lid van de Verenigde Naties?", a: "193 landen" },
    { v: "Hoe hoog is de Burj Khalifa in Dubai?", a: "828 meter" },
    { v: "Hoe hoog is de Mona Lisa in centimeters?", a: "77 centimeter" },
    { v: "Hoe heet is het oppervlak van de zon?", a: "Ongeveer 5.500 graden Celsius" },
    { v: "In welk jaar kwam de eerste iPhone uit?", a: "2007" },
    { v: "In welk jaar zonk de Titanic?", a: "1912" },
    { v: "In welk jaar betaalden we voor het eerst met euromunten?", a: "2002" },
    { v: "Hoeveel maanden is een olifant ongeveer zwanger?", a: "22 maanden" },
    { v: "Hoeveel letters heeft de langste plaatsnaam van Wales?", a: "58 letters" },
    { v: "Hoe lang is de Afsluitdijk?", a: "32 kilometer" },
    { v: "Hoe diep is de Marianentrog op het diepste punt?", a: "Bijna 11.000 meter" },
    { v: "Hoeveel vakjes heeft een dambord bij het gewone Nederlandse dammen?", a: "100 vakjes" }
  ],
  /* Ken je vrienden: [keuze één, keuze twee] */
  dilemma: [
    ["Nooit meer kaas", "Nooit meer bier"], ["Een week zonder telefoon", "Een maand zonder snacks"],
    ["Altijd te vroeg komen", "Altijd te laat komen"], ["Vakantie in de bergen", "Vakantie aan het strand"],
    ["Karaoke voor vreemden", "Een speech voor collega's"], ["Terug naar het verleden", "Vooruit naar de toekomst"],
    ["Gedachten lezen", "Onzichtbaar zijn"], ["Iedere dag friet", "Iedere dag pasta"],
    ["Nooit meer douchen met warm water", "Nooit meer warm eten"], ["Een avond uit", "Een avond op de bank"],
    ["Je zoekgeschiedenis op tv", "Je appjes hardop voorgelezen"], ["Een tattoo die deze groep kiest", "Een kapsel dat deze groep kiest"],
    ["Bekend zijn", "Rijk zijn"], ["De hele dag stil zijn", "De hele dag zingen"],
    ["Een dag ruilen met je baas", "Een dag ruilen met je buurman"], ["Kamperen in de regen", "Een hotel zonder airco bij 35 graden"],
    ["Nooit meer sociale media", "Nooit meer series"], ["Bungeejumpen", "Slapen in een spookhuis"],
    ["Een hond", "Een kat"], ["Zoet ontbijt", "Hartig ontbijt"],
    ["Altijd voorin zitten", "Nooit hoeven rijden"], ["Een jaar op reis", "Een jaar extra salaris"],
    ["Oud en nieuw thuis", "Oud en nieuw op een festival"], ["Oliebol met krenten", "Oliebol zonder krenten"],
    ["Eerlijk zeggen dat het cadeau stom is", "Het cadeau stiekem ruilen"], ["Nooit meer koffie", "Nooit meer brood"],
    ["Een avond koken voor twintig man", "Een avond afwassen voor twintig man"], ["De beste van een slecht team", "De slechtste van een topteam"],
    ["Alleen nog fluisteren", "Alleen nog schreeuwen"], ["Winter", "Zomer"],
    ["Weten wanneer je de loterij wint", "Nu meteen duizend euro"], ["Meedoen aan Wie is de Mol?", "Meedoen aan Expeditie Robinson"]
  ],
  /* Voorspellingen: 'Wie ... in het nieuwe jaar?' */
  voorspel: [
    "verhuist er als eerste?", "houdt een goed voornemen echt een heel jaar vol?", "haalt Dry January niet eens tot 3 januari?",
    "krijgt een nieuwe baan?", "maakt de verste reis?", "koopt iets veel te duurs?", "breekt als eerste een telefoon?",
    "neemt ineens een huisdier?", "heeft over een jaar een compleet ander kapsel?", "zegt een sportabonnement op zonder te zijn geweest?",
    "loopt een halve marathon, of beweert dat te gaan doen?", "heeft over een jaar het meeste nieuws?", "krijgt een verkeersboete voor iets heel doms?",
    "leert eindelijk koken?", "mist een vlucht of trein?", "komt op tv of in de krant?", "begint een eigen bedrijfje?",
    "vergeet de verjaardag van iemand uit deze groep?", "haalt een diploma of certificaat?", "organiseert het volgende feest?",
    "wint er iets, al is het een vleesschotel?", "is volgend jaar als eerste dronken met oud en nieuw?"
  ],
  regel: [
    "Niemand mag 'ja' of 'nee' zeggen.",
    "Niemand mag iemand bij de naam noemen.",
    "Drinken mag alleen met je linkerhand.",
    "Niemand mag wijzen.",
    "Wie zijn telefoon pakt is de klos. Deze telefoon telt niet mee.",
    "Iedereen spreekt elkaar aan met 'u'.",
    "Wie vloekt is de klos.",
    "Voor je drinkt, tik je twee keer met je glas op tafel.",
    "Niemand mag het woord 'drinken' of 'slok' zeggen.",
    "Wie een vraag met een vraag beantwoordt is de klos.",
    "Na elk goed antwoord klapt iedereen precies één keer.",
    "Niemand mag het jaar noemen."
  ]
};

/*
 * soort:
 *  mod    – geldt voor de eerstvolgende vraag
 *  alle   – iedereen tegelijk
 *  kies   – groep wijst iemand (of meerdere mensen) aan
 *  tweestrijd – {a} tegen {b}, tik de verliezer aan
 *  proef  – één speler doet iets, gelukt of niet
 *  schat  – iedereen gokt, daarna onthullen
 *  regel  – blijft een aantal beurten gelden
 *  uitdeel – één speler mag uitdelen
 *  ken    – {a} kiest stiekem, de rest raadt
 *  voorspel – groep stemt, wordt bewaard tot na middernacht (alleen eind december)
 *  duel   – quizvraag met twee buzzers
 */
const EVENTS = [
  { id: "dubbel", soort: "mod", gewicht: 2, icoon: "✖️2", titel: "Dubbel of niets", tekst: "De volgende vraag telt dubbel: dubbele punten, dubbel uitdelen én dubbel incasseren.", mod: { dubbel: true } },
  { id: "bliksem", soort: "mod", gewicht: 2, icoon: "⚡", titel: "Bliksemvraag", tekst: "Bij de volgende vraag krijg je maar 8 seconden. Goed? Dan deel je er één extra uit.", mod: { tijd: 8, extra: 1 } },
  { id: "buddy", soort: "mod", gewicht: 3, icoon: "🤝", titel: "Drinkmaatjes", tekst: "{b} is bij de volgende vraag het maatje van {a}. Overleggen mag. Fout is samen de klos.", mod: { buddy: true } },
  { id: "publiek", soort: "mod", gewicht: 2, icoon: "📣", titel: "Vraag het publiek", tekst: "Bij de volgende vraag mag iedereen meeroepen. Of ze de waarheid spreken is een tweede.", mod: { publiek: true } },

  { id: "proost", soort: "alle", gewicht: 2, n: 1, icoon: "🥂", titel: "Proost!", tekst: "Iedereen de glazen omhoog. Kijk elkaar aan en proost." },
  { id: "duel", soort: "duel", gewicht: 5, icoon: "🔔", titel: "Buzzerduel", tekst: "Leg de telefoon plat tussen {a} en {b}. Wie het antwoord weet, slaat als eerste op zijn knop." },
  { id: "nooit", soort: "kies", gewicht: 4, n: 1, meer: true, lijst: "nooit", icoon: "🙈", titel: "Ik heb nog nooit…", tekst: "…{x}. Wie wel?", geen: "Niemand (jaja)" },
  { id: "wie", soort: "kies", gewicht: 5, n: 2, meer: true, lijst: "wie", icoon: "👉", titel: "Wie van ons…", tekst: "…{x} Tel tot drie en wijs allemaal tegelijk iemand aan.", hint: "Tik wie de meeste vingers kreeg" },
  { id: "categorie", soort: "kies", gewicht: 4, n: 2, lijst: "categorie", icoon: "🔁", titel: "Rondje opnoemen", tekst: "Noem om de beurt: {x}. {a} begint. Wie stilvalt of herhaalt, is af.", hint: "Tik wie af is" },
  { id: "rijm", soort: "kies", gewicht: 2, n: 1, lijst: "rijm", icoon: "🎤", titel: "Rijmronde", tekst: "Om de beurt een woord dat rijmt op '{x}'. {a} begint.", hint: "Tik wie af is" },
  { id: "duim", soort: "kies", gewicht: 2, n: 1, icoon: "👍", titel: "Duim op tafel!", tekst: "Nu! De laatste met een duim op tafel is de klos.", hint: "Tik de laatste aan" },
  { id: "lava", soort: "kies", gewicht: 2, n: 1, icoon: "🌋", titel: "De vloer is lava!", tekst: "Voeten van de grond, nu! De laatste is de klos.", hint: "Tik de laatste aan" },
  { id: "accu", soort: "kies", gewicht: 1, eenmalig: true, n: 2, icoon: "🪫", titel: "Accucheck", tekst: "Iedereen pakt zijn telefoon. Wie heeft de laagste batterij?", hint: "Tik wie het laagst zit" },
  { id: "sps", soort: "tweestrijd", gewicht: 3, n: 2, icoon: "✊", titel: "Steen, papier, schaar", tekst: "{a} tegen {b}. Eén keer, alles of niets." },
  { id: "staar", soort: "tweestrijd", gewicht: 2, n: 1, icoon: "👀", titel: "Staarwedstrijd", tekst: "{a} tegen {b}. Wie het eerst lacht of knippert, verliest." },
  { id: "biecht", soort: "proef", gewicht: 4, n: 2, lijst: "biecht", icoon: "🤫", titel: "Opbiechten of incasseren", tekst: "{a}: {x}", goed: "Eerlijk antwoord", fout: "Liever niet" },
  { id: "imitatie", soort: "proef", gewicht: 2, n: 1, lijst: "imitatie", geheim: true, icoon: "🎭", titel: "Doe eens na", tekst: "Doe {x} na, zonder te zeggen wat het is. De rest raadt.", goed: "Geraden", fout: "Niemand snapte het" },
  { id: "ken", soort: "ken", gewicht: 7, n: 1, lijst: "dilemma", icoon: "🧠", titel: "Ken je vrienden", tekst: "Hoe goed kennen jullie {a}?" },
  { id: "voorspel", soort: "voorspel", gewicht: 9, lijst: "voorspel", icoon: "🔮", titel: "Voorspelling", tekst: "Wie {x} Tel tot drie en wijs allemaal tegelijk iemand aan." },
  { id: "schat", soort: "schat", gewicht: 4, n: 2, lijst: "schat", icoon: "🎯", titel: "Schatting", tekst: "Iedereen roept een getal. Wie er het verst naast zit, is de klos." },
  { id: "regel", soort: "regel", gewicht: 3, lijst: "regel", icoon: "📜", titel: "Nieuwe huisregel", tekst: "{x}" },
  { id: "wraak", soort: "uitdeel", gewicht: 2, n: 3, wie: "laatste", icoon: "😈", titel: "Wraak!", tekst: "{a} staat onderaan en mag daarom uitdelen." },
  { id: "koploper", soort: "auto", gewicht: 1, n: 1, wie: "eerste", icoon: "👑", titel: "Hoge bomen", tekst: "{a} staat bovenaan. Daar hoort een prijs bij." }
];

const WATER = { id: "water", soort: "alle", n: 0, icoon: "💧", titel: "Waterpauze", tekst: "Iedereen neemt een glas water. Snack pakken, plassen, even luchten. Daarna gaan we verder.", knop: "Iedereen heeft water" };

# SipArena

Quizspel voor een groep met één telefoon. Weet je het antwoord, dan deel je slokken uit. Weet je het niet, dan drink je zelf. Live op [siparena.io](https://siparena.io).

Gewone HTML, CSS en JavaScript, zonder bouwstap of externe pakketten.

    npm start    # lokaal spelen op http://localhost:4173
    npm test     # controleert vragen, groepsmomenten en HTML

| Bestand | Inhoud |
| --- | --- |
| `questions.json` | Alle vragen |
| `events.js` | Groepsmomenten, huisregels en opdrachten |
| `app.js` | Spelverloop; de punten en slokken per niveau staan bovenaan in `LEVELS` |
| `sw.js` | Offline spelen |

## Een vraag toevoegen

    {
     "id": 1500,
     "category": "Nederland",
     "difficulty": "Medium",
     "question": "Hoe worden inwoners van Zwolle genoemd?",
     "options": ["Blauwvingers", "Kruikenzeikers", "Maneblussers", "Bokkenrijders"],
     "correctIndex": 0,
     "explanation": "Waarom dit klopt, liefst ook waarom de andere antwoorden fout zijn.",
     "fact": "Optioneel: een los weetje, zichtbaar na een tik."
    }

`difficulty` is `Easy`, `Medium`, `Hard` of `Brutal`. `correctIndex` telt vanaf 0. Een nieuwe categorie verschijnt vanzelf in het spel, als hij vragen heeft op alle vier de niveaus.

## De jaarwisseling testen

Zet `?nu=2026-12-31T23:59:30` achter het adres om de klok van het spel te verzetten.

# Kryds og tværs (`crossword`)

Vises som **Kryds og tværs** på dansk og **Crossword** på engelsk. Id'et `crossword` bruges i kode, URL (`/crossword/`) og filnavne.

Krydsord til print i fem sværhedsgrader, fra Let til Ekspert (`easy`, `medium`, `hard`, `very-hard`, `expert`). Ét tema: hverdagsord, som børn kender. Ordene er på dansk eller engelsk; danske ark har æ, ø og å. Gitteret er åbne felter med et lille nummer, hvor et ord begynder; ledetrådene står ved siden af under Vandret og Lodret. Facit er det udfyldte gitter med svaret under hver ledetråd, og kan printes alene.

## Niveauer

Niveauerne har kun navne, ingen alder.

| Niveau | Ledetråde | Ord | Ordlængde | Ord i puljen (da / en) | Gitter: grænse (største målt) | Krydsninger (gns.) | Givne bogstaver | Løsningsarbejde (min / gns. / maks) | Felt på A4 (min) |
|---|---|---|---|---|---|---|---|---|---|
| Let | billeder | 4 | 3–4 | 29 / 30 | 8 × 7 (7 × 7) | 3 | alle første bogstaver | 6,3 / 7,2 / 8,1 | 18,0 mm |
| Mellem | billeder | 6 | 3–5 | 34 / 38 | 10 × 9 (10 × 9) | 5 | ca. hvert tredje første bogstav, mindst ét | 12,7 / 14,0 / 15,2 | 14,3 mm |
| Svær | tekst, enkle | 7 | 3–6 | 47 / 48 | 11 × 10 (11 × 10) | 6 | ingen | 23,6 / 24,9 / 27,2 | 13,0 mm |
| Meget svær | tekst, enkle og lidt sværere | 9 | 3–8 | 81 / 80 | 13 × 12 (13 × 12) | 8 | ingen | 36,6 / 39,7 / 43,8 | 11,0 mm |
| Ekspert | tekst, sværere og små gåder | 11 | 4–10 | 55 / 63 | 14 × 13 (14 × 13) | 10,1 | ingen | 67,2 / 71,5 / 80,7 | 10,2 mm |

Målt over 120 ark pr. niveau (2 sprog × 60 frø). Intet ark på et niveau er lettere end det sværeste på niveauet under; `test/engine.test.ts` tjekker det på faste frø. Felterne er aldrig under 8 mm (`test/sheet.test.ts`), og de er højst 18 mm. Ledetrådsteksten er 4,0 mm på alle målte opgaveark og på facit til og med Meget svær. Facit har en linje mere pr. ledetråd (svaret), så på Ekspert kan teksten blive mindre: målt i Chromium på printudgaven (300 dpi) over 120 Ekspert-facit er den mindst 3,4 mm, typisk 4,0 mm. Testen kræver mindst 2,6 mm.

**Billedniveauerne.** Let og Mellem har tegninger som ledetråde, alle 40 i `art/` (reglerne står i `art/README.md`). Sværheden måles med billedledetråde. Skulle en tegning mangle, viser siden ikke de to niveauer, et link til dem viser tekstledetråde, og arbejdet måles da med tekst (`textWork()`).

Opskrifterne står i `src/levels.ts`.

## Løsningsarbejde

`solveWork()` i `src/engine.ts` løser arket groft, som et barn: tag det ord, der er lettest lige nu, skriv det ind, gentag. Et ord koster `(CLUE[ledetråd] + SPELL × ukendte bogstaver) × (1 − HELP × kendte/længde)`: en billedledetråd 1, en enkel tekst 2, en lidt sværere 3, en gåde 4,5; at stave et ukendt bogstav 0,5; kendte bogstaver (fra krydsninger eller givet) letter op til halvdelen. Længere ord, flere ord, sværere ledetråde og færre givne bogstaver hæver tallet. Motoren laver 16 kandidater pr. kode og beholder den med mest arbejde. Siden viser også krydsninger og "ord uden hjælp" (ord, der skal løses uden et eneste kendt bogstav).

## Krydsordet

- Ét sammenhængende stykke: hvert nyt ord krydser mindst ét, der allerede står.
- Ingen utilsigtede ord: alle rækker af bogstaver vandret og lodret er præcis ordene på listen (`verify()` tjekker det for hvert ark i testene).
- Nummereret række for række; Vandret og Lodret hver for sig efter nummer.

## Ord, der røber hinanden

To ord kommer aldrig på samme ark, hvis det ene røber det andet:

- **Ledetråden nævner det andet ord.** Et ord i ledetråden begynder med det andet ord eller en af dets former ("skyerne" nævner "sky"), eller har en form på fire bogstaver eller mere inde i sig ("tandpasta" nævner "tand"). Former, som ordet ikke selv begynder med, står i `"forms"` ("bøger" for "bog", "mice" for "mouse"). `giveaways()` i `src/words.ts` finder parrene og giver dem til motoren som `Entry.avoid`.
- **Det ene ord står inde i det andet** ("sommer" i "sommerfugl", "rain" i "train"). Det tjekker `clash()` i `src/engine.ts` direkte på ordene.

En ledetråd røber heller ikke sit eget svar: den nævner hverken ordet, en bøjning af det eller en del af et sammensat ord ("dag" i "fødselsdag", "berry" i "strawberry"). `namesItself()` i `src/words.ts` finder det, og `test/giveaway.test.ts` tjekker begge lister.

Motoren springer et ord over, der støder mod et ord på arket, og `verify()` fejler, hvis to sådanne ord alligevel står sammen. Ledetrådene er desuden skrevet, så ingen af dem nævner et andet ord på listen; `test/giveaway.test.ts` tjekker listerne og 80 ark pr. niveau og sprog.

## Ordlister

`locales/da.json` og `locales/en.json` under `words.<id>` = `{ "word", "clue", "level" }` og eventuelt `"forms"`. Samme id'er i samme rækkefølge på begge sprog; `level` er ledetrådens sværhed (1 enkel, 2 lidt sværere, 3 en lille gåde). Ord og ledetråde er data, ikke `t()`-tekster. Rækkefølgen er en del af arket, så listerne ændres kun med vilje (se `docs/DECISIONS.md`, 11).

## Arket og farver

`src/sheet.ts` tegner arket i core's A4-ramme. Skærmen tegner i designsystemets farver; print, PDF og PNG tegner med `mono: true` i ren sort og hvid (`docs/DECISIONS.md`, 10). Felterne er åbne firkanter, ingen sorte felter og ingen grå flader. Indhold og layout er det samme.

## Filer

| Fil | Hvad |
|---|---|
| `src/engine.ts` | motor: `generate`, `solveWork`, `verify` (ren, ingen DOM) |
| `src/levels.ts` | de fem niveauer |
| `src/words.ts` | ordlister fra locale-filerne |
| `src/code.ts` | arkkoden |
| `src/sheet.ts` | tegning af ark og facit, `mono` |
| `src/svg.ts` | lille SVG-læser til tegningerne |
| `src/pictures.ts`, `src/art.ts` | hvilke ord har tegninger, og tegningerne |
| `src/app.ts` | siden |
| `art/` | tegningerne og reglerne for dem |

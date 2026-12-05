# Kryds og tværs (`crossword`)

Vises som **Kryds og tværs** på dansk og **Crossword** på engelsk. Id'et `crossword` bruges i kode, URL (`/crossword/`) og filnavne.

Krydsord til print i fem sværhedsgrader, fra Let til Ekspert (`easy`, `medium`, `hard`, `very-hard`, `expert`). Ét tema: hverdagsord, som børn kender. Ordene er på dansk eller engelsk; danske ark har æ, ø og å. Gitteret er åbne felter med et lille nummer, hvor et ord begynder; ledetrådene står ved siden af under Vandret og Lodret. Facit er det udfyldte gitter med svaret under hver ledetråd, og kan printes alene.

## Niveauer

Niveauerne har kun navne, ingen alder.

| Niveau | Ledetråde | Ord | Ordlængde | Gitter (maks) | Krydsninger (gns.) | Givne bogstaver | Løsningsarbejde (min / gns. / maks) | Felt på A4 (min) |
|---|---|---|---|---|---|---|---|---|
| Let | billeder | 4 | 3–4 | 7 × 7 | 3 | alle første bogstaver | 6,7 / 7,2 / 8,1 | 18,0 mm |
| Mellem | billeder | 6 | 3–5 | 10 × 9 | 5 | ca. hvert tredje første bogstav | 12,8 / 14,1 / 15,5 | 14,3 mm |
| Svær | tekst, enkle | 7 | 3–6 | 11 × 10 | 6 | ingen | 23,5 / 24,9 / 26,4 | 13,0 mm |
| Meget svær | tekst, enkle og lidt sværere | 9 | 3–8 | 13 × 12 | 8 | ingen | 33,8 / 37,5 / 41,5 | 11,0 mm |
| Ekspert | tekst, sværere og små gåder | 11 | 4–10 | 14 × 13 | 10,2 | ingen | 65,4 / 70,0 / 74,1 | 10,2 mm |

Målt over 60 ark pr. niveau (2 sprog × 30 frø). Intet ark på et niveau er lettere end det sværeste på niveauet under; `test/engine.test.ts` tjekker det på faste frø. Felterne er aldrig under 8 mm (`test/sheet.test.ts`), og de er højst 18 mm.

**Billedniveauerne venter på tegninger.** Let og Mellem vises ikke på siden, før alle 40 tegninger i `art/README.md` findes. Et link til dem viser tekstledetråde. Siden starter derfor på Svær.

Opskrifterne står i `src/levels.ts`.

## Løsningsarbejde

`solveWork()` i `src/engine.ts` løser arket groft, som et barn: tag det ord, der er lettest lige nu, skriv det ind, gentag. Et ord koster `(CLUE[ledetråd] + SPELL × ukendte bogstaver) × (1 − HELP × kendte/længde)`: en billedledetråd 1, en enkel tekst 2, en lidt sværere 3, en gåde 4,5; at stave et ukendt bogstav 0,5; kendte bogstaver (fra krydsninger eller givet) letter op til halvdelen. Længere ord, flere ord, sværere ledetråde og færre givne bogstaver hæver tallet. Motoren laver 16 kandidater pr. kode og beholder den med mest arbejde. Siden viser også krydsninger og "ord uden hjælp" (ord, der skal løses uden et eneste kendt bogstav).

## Krydsordet

- Ét sammenhængende stykke: hvert nyt ord krydser mindst ét, der allerede står.
- Ingen utilsigtede ord: alle rækker af bogstaver vandret og lodret er præcis ordene på listen (`verify()` tjekker det for hvert ark i testene).
- Nummereret række for række; Vandret og Lodret hver for sig efter nummer.

## Ordlister

`locales/da.json` og `locales/en.json` under `words.<id>` = `{ "word", "clue", "level" }`. Samme id'er i samme rækkefølge på begge sprog; `level` er ledetrådens sværhed (1 enkel, 2 lidt sværere, 3 en lille gåde). Ord og ledetråde er data, ikke `t()`-tekster. Rækkefølgen er en del af arket, så listerne ændres kun med vilje (se `docs/DECISIONS.md`, 9).

## Arket og farver

`src/sheet.ts` tegner arket i core's A4-ramme. Skærmen tegner i designsystemets farver; print, PDF og PNG tegner med `mono: true` i ren sort og hvid (`docs/DECISIONS.md`, 8). Felterne er åbne firkanter, ingen sorte felter og ingen grå flader. Indhold og layout er det samme.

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

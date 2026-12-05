# Smutvej

Labyrinter til print i seks sværhedsgrader, fra Let til Mester. Et dyr leder efter sin unge, og barnet finder den rigtige udgang blandt flere.

## Niveauer

Niveauerne har kun navne, ingen alder.

| Niveau | Gitter | Udgange | Ting at samle | Sværhed (forfra / baglæns) |
|---|---|---|---|---|
| Let | 10 × 7 | 2 | 2, på vejen | 47 / 45 |
| Mellem | 16 × 11 | 3 | 3, på vejen, 1 lokkedue | 95 / 100 |
| Svær | 24 × 16 | 2 til 4 | 3, i sidegange, 2 lokkeduer, få løkker | 200 / 212 |
| Meget svær | 34 × 23 | 2 til 4 | 4, i sidegange, 3 lokkeduer, løkker | 441 / 471 |
| Ekspert | 48 × 32 | 2 til 4 | 4, i sidegange, 4 lokkeduer, løkker | 934 / 919 |
| Mester | 50 × 34 | 2 til 4 | 4, i sidegange, 4 lokkeduer, mange løkker | 1349 / 1286 |

Sværheden er gennemsnittet over 24 ark, målt med `hardness()` (se nedenfor). Til sammenligning lå det gamle Ekspert på 396 forfra og 496 baglæns.

Opskrifterne står i `src/levels.js`.

## Ting at samle

- **På vejen** (`clueMode: 'route'`): tingene ligger på den rigtige vej og hjælper de mindste med at holde kursen.
- **Omveje** (`clueMode: 'detour'`): hver ting ligger for enden af sin egen sidegang, mindst `detourDepth` felter fra vejen. Barnet går ind, henter den og går ud igen, før det tager den rigtige udgang.
- **Lokkeduer** står ved andre dybe blindgyder og aldrig i en sidegang med en rigtig ting.

## Sværhed

`hardness()` i `src/engine.js` simulerer en person, der løser med øjnene. En sidegang, der ender inden for 3 felter, afvises med et blik. Ellers går personen dybde-først og tager først den gren, der kommer tættest på målet.

- **Forfra**: fra start mod højre kant.
- **Baglæns**: fra udgangene mod start. Lommen bag hver falsk udgang skal gennemsøges, før udgangen er afvist, og i gennemsnit prøves halvdelen af dem.
- **Arkets sværhed** er den nemmeste af de to retninger. Hver kandidat måles, og den sværeste beholdes. Fra niveau 3 prøver kandidaterne 2, 3 og 4 udgange, så målet vælger antallet: hver falsk udgang æder plads, der ellers kunne bære lange vildspor.

Højt `newest` giver lange gange og lange vildspor i stedet for korte blindgyder. `braid` åbner de korte blindgyder til løkker først, også inde i lommerne bag de falske udgange.

Motoren måler også hele turen: fra indgangen forbi alle tingene, i den korteste rækkefølge, til den rigtige udgang. Omvejene til tingene lægger lidt til kandidatens score, og det er den tur, facit tegner.

## Filer

- `tool.json`: navn, niveauer og sidens tekster
- `src/engine.js`: motoren (ren JS, testet)
- `src/levels.js`: niveauerne
- `src/code.js`: arkkoden (bygget på `packages/core/src/code.js`)
- `src/sheet.js`: labyrinten, start, udgange og opgaven inde i det fælles A4-ark
- `src/art.js`, `src/themes.js`: dyr, gemmesteder og historier
- `src/app.js`: definitionen til `startTool()` og legen på skærmen (tegn vejen)
- `test/`: `npm test`. `regression.test.js` låser motorens output og tegningen for faste koder (`test/fixtures/regression.json`)

Siden, indstillingerne, print, PDF, PNG og URL-tilstanden kommer fra `packages/core`.
- `legacy/`: den oprindelige Eventyrlabyrint, til sammenligning

## URL

`#ark=8P7DS0` eller `#ark=8P7DS0&facit=1`. Arkkoden er den samme som nederst på arket og gemmer niveau, historie, ting at samle og labyrinten (se `src/code.js`). `facit=1` printer facit.

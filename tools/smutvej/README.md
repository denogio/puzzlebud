# Smutvej

Labyrinter til print i seks sværhedsgrader, fra Let til Mester. Et dyr leder efter sin unge, og barnet finder den rigtige udgang blandt flere.

## Niveauer

Niveauerne har kun navne, ingen alder.

| Niveau | Gitter | Udgange | Ting at samle | Mindste lomme (felter / gafler) | Sværhed |
|---|---|---|---|---|---|
| Let | 10 × 7 | 2 | 2, på vejen | 4 / 0 | 38 |
| Mellem | 16 × 11 | 3 | 3, på vejen, 1 lokkedue | 10 / 1 | 76 |
| Svær | 24 × 16 | 2 til 4 | 3, i sidegange, 2 lokkeduer, få løkker | 20 / 1 | 157 |
| Meget svær | 34 × 23 | 2 til 4 | 4, i sidegange, 3 lokkeduer, løkker | 30 / 2 | 311 |
| Ekspert | 48 × 32 | 2 til 4 | 4, i sidegange, 4 lokkeduer, løkker | 45 / 3 | 564 |
| Mester | 50 × 34 | 2 til 4 | 4, i sidegange, 4 lokkeduer, få løkker, lange gange | 60 / 4 | 866 |

Sværheden er gennemsnittet over 24 ark, målt med `hardness()` (se nedenfor) som den nemmeste strategi. Til sammenligning ligger det gamle Ekspert på 285.

Opskrifterne står i `src/levels.js`.

## Ting at samle

- **På vejen** (`clueMode: 'route'`): tingene ligger på den rigtige vej og hjælper de mindste med at holde kursen.
- **Omveje** (`clueMode: 'detour'`): hver ting ligger for enden af sin egen sidegang, mindst `detourDepth` felter fra vejen. Barnet går ind, henter den og går ud igen, før det tager den rigtige udgang.
- **Lokkeduer** står ved andre dybe blindgyder og aldrig i en sidegang med en rigtig ting.

## Sværhed

`hardness()` i `src/engine.js` simulerer fem måder at løse arket på. En sidegang, der ender inden for 3 felter, afvises med et blik og koster intet.

- **Forfra**: målrettet, dybde-først fra start mod højre kant. Den gren, der kommer tættest på målet, prøves først.
- **Baglæns**: det samme fra udgangene mod start. Lommen bag hver falsk udgang skal gennemsøges, før udgangen er afvist, og i gennemsnit prøves halvdelen af dem.
- **Hånden på væggen**, venstre og højre: følg den ene væg fra start. Fordi både indgangen og den rigtige udgang ligger på ydervæggen, kommer man altid ud på den måde, også med løkker. Det koster de felter, man kommer forbi.
- **Tilfældig**: dybde-først med øjet, men uden retningssans (gennemsnit af tre faste kørsler).
- **Arkets sværhed** er den nemmeste strategi. Hver kandidat måles, og den sværeste beholdes. Fra niveau 3 prøver kandidaterne 2, 3 og 4 udgange, så målet vælger antallet: hver falsk udgang æder plads, der ellers kunne bære lange vildspor.

Højt `newest` giver lange gange og lange vildspor i stedet for korte blindgyder. `braid` åbner de korte blindgyder til løkker først, også inde i lommerne bag de falske udgange. Løkker stopper ikke hånden på væggen. De gør tværtimod vejen langs væggen kortere, så Mester har få løkker og lange gange.

Hver lomme bag en falsk udgang skal have en mindstestørrelse og et mindste antal gafler (`pocket` i `levels.js`). Ellers kasseres kandidaten. En lille lomme afslører den falske udgang med det samme for en, der løser baglæns.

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

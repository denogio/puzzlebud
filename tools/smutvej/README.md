# Smutvej

Labyrinter til print i fem sværhedsgrader, fra 4 år til ekspert. Et dyr leder efter sin unge, og barnet finder den rigtige udgang blandt flere.

## Niveauer

| Niveau | Alder | Gitter | Udgange | Ting at samle |
|---|---|---|---|---|
| Let | 4 til 5 år | 10 × 7 | 2 | 2, på vejen |
| Mellem | 5 til 6 år | 16 × 11 | 3 | 3, på vejen, 1 lokkedue |
| Svær | 6 til 8 år | 24 × 16 | 4 | 3, i sidegange, 2 lokkeduer |
| Meget svær | 8 til 10 år | 34 × 23 | 5 | 4, i sidegange, 3 lokkeduer |
| Ekspert | 10 år og op | 48 × 32 | 6 | 4, i sidegange, 4 lokkeduer, løkker |

Opskrifterne står i `src/levels.js`.

## Ting at samle

- **På vejen** (`clueMode: 'route'`): tingene ligger på den rigtige vej og hjælper de mindste med at holde kursen.
- **Omveje** (`clueMode: 'detour'`): hver ting ligger for enden af sin egen sidegang, mindst `detourDepth` felter fra vejen. Barnet går ind, henter den og går ud igen, før det tager den rigtige udgang.
- **Lokkeduer** står ved andre dybe blindgyder og aldrig i en sidegang med en rigtig ting.

Motoren måler hele turen: fra indgangen forbi alle tingene, i den korteste rækkefølge, til den rigtige udgang. Det er den, kandidaterne bliver scoret på, og den, facit tegner.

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

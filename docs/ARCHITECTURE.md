# Arkitektur

## Mapper

```
packages/
  core/      fælles kode uden DOM: rng.js (seedet tilfældighed, arkkoder), pdf.js (PDF uden afhængigheder)
  design/    designsystemet: tokens.css (Werkstatt, emo-kid-paletten), base.css
tools/
  smutvej/   ét værktøj: index.html, styles.css, src/, test/, tool.json, README.md
web/         den kommende forside
scripts/
  serve.mjs  udviklingsserver (npm run dev)
  build.mjs  bygger dist/ (npm run build)
docs/        vision, plan, katalog, arkitektur
```

## Et værktøj

Et værktøj består af fire lag, og kun de to sidste kender browseren:

1. **Niveauer** (`levels.js`): en opskrift pr. sværhedsgrad. Alt, der gør et ark sværere, står her som et tal eller en tilstand.
2. **Motor** (`engine.js`): ren JavaScript uden DOM. `generate(level, seed)` laver mange kandidater, måler dem og beholder den bedste. `verify()` tjekker, at arket er løseligt og korrekt.
3. **Ark** (`sheet.js`): tegner hele A4-arket på et canvas i arkenheder (0,1 mm). Den samme funktion tegner til skærm, print (300 dpi), PNG og PDF.
4. **App** (`app.js`): knapper, URL-tilstand, leg på skærmen, eksport.

## Regler

- **Al tilfældighed går gennem `createRng(seed)`.** Samme seed giver samme ark, også i tests.
- **Arkkoden** er seks tegn (Crockford base32, 30 bit). Hvert værktøj bestemmer selv, hvad bittene betyder, men koden alene skal genskabe nøjagtigt samme ark og facit. Smutvej: se `tools/smutvej/src/code.js`.
- **Ingen afhængigheder** i browserkoden. Moduler loades direkte under udvikling; `build.mjs` pakker dem i én HTML-fil.
- **Tests** ligger i `<pakke>/test/*.test.js` og køres med `npm test` (Nodes egen testrunner).
- **Design** kommer kun fra tokens i `packages/design/tokens.css`. Ingen farver eller skrifttyper direkte i koden; canvas-tegningen læser farverne fra CSS-variablerne.

## Build og deploy

- `npm run build` skriver `dist/<værktøj>.html` (virker offline) og `dist/site/` (forsiden og `/<værktøj>/`).
- `npm run deploy` bygger og kører `npx wrangler deploy`. `wrangler.jsonc` peger på `dist/site` som statiske filer på Cloudflare Workers, `puzzlebud.hojgaard.workers.dev`.

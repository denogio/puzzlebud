# Arkitektur

## Mapper

```
packages/
  core/      det fælles, som alle værktøjer bruger
    src/       rng.js     seedet tilfældighed, Crockford base32
               code.js    arkkoder: niveau, felter og seed i seks tegn
               url.js     URL-tilstand (#ark=...&facit=1)
               sheet.js   A4-arket: sidehoved, navnelinje, sidefod med kode og adresse, enheder, marginer
               pdf.js     PDF uden afhængigheder
               app.js     browserdelen: kontroller, tegning, print, PDF, PNG (eneste fil med DOM)
    ui/        page.html  siden alle værktøjer deler
               app.css    skærmlayout: arket i midten, indstillinger i siden, mobilrækkefølge, print
               fonts.css  Jost og Karla fra packages/design/fonts
    test/      tests, og fixtures/taelle: et minimalt eksempelværktøj
  design/    designsystemet: tokens.css (Werkstatt, emo-kid-paletten), base.css, fonts/ (woff2 + OFL)
tools/
  smutvej/   ét værktøj: tool.json, src/, test/, README.md (legacy/ er kun til reference)
web/         den kommende forside
scripts/
  page.mjs   laver et værktøjs side ud fra page.html og tool.json (bruges af serve og build)
  serve.mjs  udviklingsserver (npm run dev)
  build.mjs  bygger dist/ (npm run build)
docs/        vision, plan, katalog, arkitektur
```

## Et værktøj

Et værktøj skriver kun det, der er dets eget. Resten kommer fra `packages/core`:

| Værktøjet skriver | Core giver |
|---|---|
| **Niveauer** (`levels.js`): en opskrift pr. sværhedsgrad | sidehoved, navnelinje, FACIT-mærke, sidefod med arkkode og adresse |
| **Motor** (`engine.js`): ren JS uden DOM, `generate(level, seed)` | arkkoder, URL-tilstand, nyt ark, hent kode |
| **Tegning** (`sheet.js`): arkets krop og opgaveteksten | print (300 dpi), PDF, PNG, facit som eget ark |
| **Definition** (`app.js`): hvad koden gemmer, indstillinger, tal under arket, evt. leg på skærmen | siden, knapperne, indstillingerne, skærmlayout, skrifter |

Den samme tegnefunktion tegner til skærm, print, PNG og PDF. Arket regnes i arkenheder (0,1 mm, 2970 × 2100) og skaleres til lærredet.

## Sådan laver du et nyt værktøj

Se det mindste eksempel i `packages/core/test/fixtures/taelle/`. Det består af fem små filer og bygges i testene.

1. **Mappe og `tool.json`.** Opret `tools/<navn>/tool.json` med `key`, `name`, `levels`, `entry` (normalt `src/app.js`) og `page` (titel, beskrivelse, tagline, `newLabel`, `intro`). `npm run build` finder værktøjet af sig selv.
2. **Niveauer** i `src/levels.js`: `{ key, name, ... }`, med alt det, der gør arket sværere. Niveauer har kun navne, ingen alder.
3. **Motor** i `src/engine.js`: `generate(level, seed)`. Al tilfældighed går gennem `createRng(seed)` fra `packages/core/src/rng.js`. Ingen DOM.
4. **Arkkode** i `src/code.js`:
   ```js
   export const CODE = sheetCode({ tool: 'navn', fields: [{ key: 'level', values: LEVELS, bits: 3 }], seedBits: 27 });
   ```
   Niveauet kommer først. Ekstra felter (tema, til/fra) lægges til efter det, og der skal stadig være plads i 30 bit.
5. **Tegning** i `src/sheet.js`: kald `drawSheetFrame(ctx, w, h, { pal, title, subtitle, info, code, facit }, { body(f), footer(f) })` og tegn kun kroppen mellem `f.top` og `f.bottom` og opgaven ved `f.fy`.
6. **Definition** i `src/app.js`: `startTool({ name, code, levels, defaultLevel, generate, draw, stats, intro })`. Det er valgfrit at tilføje `options` (en `select` eller `check` pr. kodefelt), `actions` (ekstra knapper) og `setup`/`reset` (leg på skærmen, se Smutvej).
7. **Tests** i `tools/<navn>/test/*.test.js`: motoren er løselig og deterministisk, og koden går tur-retur.
8. **Kør** `npm run dev` (http://localhost:5173/tools/<navn>/), `npm test` og `npm run build`.

## Sværhed målt med flere strategier (Smutvej)

En labyrint er kun så svær som den nemmeste måde at løse den på. `hardness()` i `tools/smutvej/src/engine.js` simulerer fem strategier, og alle bruger øjnene:

- **Øjet**: en sidegang, der ender inden for `EYE` = 3 felter, bliver afvist med et blik og koster intet.
- **Forfra**: fra indgangen mod østkanten. Ved hvert valg tages den gren først, der kommer tættest på målet. Hvert felt, personen går ind i, koster 1. Hvert reelt valg (to eller flere levende muligheder) koster `CHOICE` = 3.
- **Baglæns**: fra udgangene mod indgangen. En falsk udgang er først afvist, når lommen bag den er gennemsøgt. I gennemsnit prøves halvdelen af de falske udgange, før man rammer den rigtige. Derefter går man fra den rigtige udgang tilbage til start.
- **Hånden på væggen** (`wallLeft`, `wallRight`): følg den venstre eller højre væg fra indgangen. Indgangen og den rigtige udgang ligger begge på ydervæggen, så strategien virker altid, også med løkker. Den koster de felter, man kommer forbi, minus korte blindgyder.
- **Tilfældig** (`random`): dybde-først med øjet, men grenene tages i tilfældig rækkefølge. Det er gennemsnittet af tre kørsler med faste seeds, så målet er deterministisk.
- **Arkets sværhed** er den laveste af de fem, og `easiest` siger hvilken.
- Målet rapporterer også `choices` (reelle valg langs ruten), `decoyWork` (arbejdet med at afvise alle falske lommer) og `idle` (den del af labyrinten, som ingen målrettet løser kommer ind i).

Lommerne bag de falske udgange har en mindstestørrelse pr. niveau (`pocket: { cells, forks }`). En kandidat med en mindre lomme kasseres.

Hver kandidat måles sådan, og den sværeste beholdes. På niveau 3 til 6 prøver kandidaterne skiftevis 2, 3 og 4 udgange, så målet også vælger antallet af udgange. Testene kræver, at hvert niveau er strengt sværere end det forrige med hver strategi og med den nemmeste. Det nye Ekspert skal være mindst 1,5 gange så svært som det gamle (`test/fixtures/old-ekspert.json`), og Mester mindst 1,3 gange så svært som Ekspert. Begge dele måles med den nemmeste strategi.

## Regler

- **Al tilfældighed går gennem `createRng(seed)`.** Samme seed giver samme ark, også i tests.
- **Arkkoden** er seks tegn (Crockford base32, 30 bit) og laves med `sheetCode()`. Koden alene skal genskabe nøjagtig samme ark og facit. Værktøjet står ikke i de seks tegn, det er siden, koden skrives ind på. Det nævnes i filnavne via `CODE.label()` (`smutvej-svaer-8P7DS0-facit.pdf`). Om der printes facit, er ikke en del af koden: arket og facit har samme kode.
- **URL-tilstand:** `#ark=<kode>` og `&facit=1`, når der printes med facit.
- **Ingen afhængigheder** i browserkoden. Moduler loades direkte under udvikling, og `build.mjs` pakker dem i én HTML-fil. Importer skal være relative og skrives som `import { a } from './x.js'`.
- **Ingen netværk:** skrifterne (Jost 700, Karla 400 til 600) ligger i `packages/design/fonts` og bygges ind som data-URL'er. Lærredet tegnes først, når skrifterne er indlæst (`document.fonts`). Build fejler, hvis en fil i `dist/` henter noget med http(s), og en test tjekker det samme.
- **Tests** ligger i `<pakke>/test/*.test.js` og køres med `npm test` (Nodes egen testrunner). `tools/*/legacy/` er ikke med i build eller tests.
- **Design** kommer kun fra tokens i `packages/design/tokens.css`. Ingen farver eller skrifttyper direkte i koden. Canvas-tegningen læser farverne fra CSS-variablerne.

## Build og deploy

- `npm run build` finder alle `tools/*/tool.json` og skriver `dist/<værktøj>.html` (selvstændig, virker offline) og `dist/site/` (forsiden og `/<værktøj>/`).
- `npm run deploy` bygger og kører `npx wrangler deploy`. `wrangler.jsonc` peger på `dist/site` som statiske filer på Cloudflare Workers, `puzzlebud.hojgaard.workers.dev`.

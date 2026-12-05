# Arkitektur

Beslutningerne bag det hele står i `docs/DECISIONS.md`.

## Mapper

```
packages/
  core/      det fælles, som alle værktøjer bruger
    src/       rng.ts     seedet tilfældighed, Crockford base32
               code.ts    arkkoder: niveau, felter og seed i seks tegn
               url.ts     URL-tilstand (#ark=...&facit=1&lang=da)
               i18n.ts    t('key', params), flertal og tal med Intl, valg af sprog
               sheet.ts   A4-arket: sidehoved, navnelinje, sidefod med kode, sprog og adresse
               pdf.ts     PDF uden afhængigheder
               png.ts     PNG med 300 dpi
               app.ts     browserdelen: kontroller, sprogvælger, tegning, print, PDF, PNG (eneste fil med DOM)
    locales/   da.json, en.json: de fælles tekster (knapper, sidefod, FACIT)
    ui/        page.html  siden alle værktøjer deler
               app.css    skærmlayout: arket i midten, indstillinger i siden, mobilrækkefølge, print
               fonts.css  Jost og Karla fra packages/design/fonts
    test/      tests, helpers.ts, og fixtures/counting: et minimalt eksempelværktøj
  design/    designsystemet: tokens.css (Werkstatt, emo-kid-paletten), base.css, fonts/ (woff2 + OFL)
tools/
  maze/      ét værktøj (Smutvej / Wayfinder): tool.json, locales/, src/, test/, README.md
             legacy/ er kun til reference og er uden for build, test og typetjek
types/       node.d.ts: de få Node-typer, scripts og tests bruger (i stedet for @types/node)
web/         den kommende forside
scripts/
  page.ts    laver et værktøjs side ud fra page.html, tool.json og locales (bruges af serve og build)
  serve.ts   udviklingsserver (npm run dev)
  build.ts   bygger dist/ (npm run build)
docs/        vision, plan, katalog, arkitektur, beslutninger
```

## Et værktøj

Et værktøj skriver kun det, der er dets eget. Resten kommer fra `packages/core`:

| Værktøjet skriver | Core giver |
|---|---|
| **Niveauer** (`levels.ts`): en opskrift pr. sværhedsgrad | sidehoved, navnelinje, FACIT-mærke, sidefod med arkkode, sprog og adresse |
| **Motor** (`engine.ts`): ren TypeScript uden DOM og uden tekster, `generate(level, seed)` | arkkoder, URL-tilstand, nyt ark, hent kode |
| **Tegning** (`sheet.ts`): arkets krop og opgaveteksten | print (300 dpi), PDF, PNG, facit som eget ark |
| **Definition** (`app.ts`): hvad koden gemmer, indstillinger, tal under arket, evt. leg på skærmen | siden, knapperne, indstillingerne, sprogvælgeren, skærmlayout, skrifter |
| **Tekster** (`locales/da.json`, `en.json`): navn, sidens tekster, niveauer, arkets ord | de fælles tekster, `t()`, valg af sprog |

Den samme tegnefunktion tegner til skærm, print, PNG og PDF. Arket regnes i arkenheder (0,1 mm, 2970 × 2100) og skaleres til lærredet.

## Sådan laver du et nyt værktøj

Se det mindste eksempel i `packages/core/test/fixtures/counting/`. Det er en `tool.json`, to locale-filer og fem små `.ts`-filer, og det bygges i testene.

1. **Mappe og `tool.json`.** Opret `tools/<id>/tool.json`. `id` er et neutralt engelsk ord med bindestreger og det samme som mappens navn (fx `word-search`). Felterne er `id`, `type`, `levels` (niveauernes nøgler), `formats`, `facit`, `path` (`/<id>/`), `status`, `entry` (normalt `src/app.ts`) og evt. `page.icon` og `redirectFrom` (gamle adresser, der sender videre, fx `[{ "path": "smutvej", "lang": "da" }]`. `lang` er de gamle links' sprog og lægges til, når linket ikke selv har et). Der står ingen tekster i `tool.json`. `npm run build` finder værktøjet af sig selv.
2. **Tekster** i `tools/<id>/locales/da.json` og `en.json`, med præcis de samme nøgler. Disse skal være der (`REQUIRED_KEYS` i `scripts/page.ts`): `tool.name`, `page.title`, `page.description`, `page.tagline`, `page.sheetName`, `page.newSheet` og `page.canvasLabel`. Dertil `level.<key>` for hvert niveau og alt, hvad arket og legen siger. Nøgler må ikke gå igen fra `packages/core/locales` (`mergeMessages` fejler). Parametre skrives `{navn}`, og flertal som `{ "one": "…", "other": "…" }`.
3. **Niveauer** i `src/levels.ts`: `{ key, ... }` med alt det, der gør arket sværere. Navnet kommer fra ``t(`level.${key}`)``. Niveauer har kun navne, ingen alder.
4. **Motor** i `src/engine.ts`: `generate(level, seed)`. Al tilfældighed går gennem `createRng(seed)` fra `packages/core/src/rng.ts`. Ingen DOM og ingen tekster: sproget må aldrig ændre motorens output.
5. **Arkkode** i `src/code.ts`:
   ```ts
   export interface MySheet extends SheetBase { level: Level }
   export const CODE = sheetCode<MySheet>({ tool: '<id>', fields: [{ key: 'level', values: LEVELS, bits: 3 }], seedBits: 27 });
   ```
   Niveauet kommer først. Ekstra felter (tema, til/fra) lægges til efter det, og der skal stadig være plads i 30 bit.
6. **Tegning** i `src/sheet.ts`: kald `drawSheetFrame(ctx, w, h, { pal, t, lang, title, subtitle, info, code, facit }, { body(f), footer(f) })` og tegn kun kroppen mellem `f.top` og `f.bottom` og opgaven ved `f.fy`. Alle ord kommer fra `t()`. Store bogstaver laves med `toLocaleUpperCase(lang)`, ikke i JSON.
7. **Definition** i `src/app.ts`: `startTool<MySheet, MyPuzzle>({ code, levels, defaultLevel, defaults, generate, draw, stats, intro })`. `label` i `options`, `stats` og `actions` er nøgler, som core slår op. Det er valgfrit at tilføje `options` (en `select` eller `check` pr. kodefelt; `choices` kan være en funktion af `t`), `actions` (ekstra knapper), `setup`/`reset` (leg på skærmen) og `onLang` (når sproget skiftes). Se `tools/maze/src/app.ts`.
8. **Typer:** kun syntaks, Node kan slette (ingen `enum`, `namespace` eller parameter properties). Importer typer på en linje for sig: `import type { X } from './x.ts'`. Importer skrives med `.ts`.
9. **Tests** i `tools/<id>/test/*.test.ts`: motoren er løselig og deterministisk, koden går tur-retur, og arket kan tegnes på begge sprog (`toolTexts()` og `recorder()` i `packages/core/test/helpers.ts`). `packages/core/test/i18n.test.ts` tjekker selv, at hver nøgle i koden findes på alle sprog.
10. **Kør** `npm run dev` (http://localhost:5173/tools/<id>/, tilføj `?lang=da` eller `?lang=en`), `npm test` (typetjek og tests) og `npm run build`.

## Sværhed målt med flere strategier (labyrinten)

En labyrint er kun så svær som den nemmeste måde at løse den på. `hardness()` i `tools/maze/src/engine.ts` simulerer fem strategier, og alle bruger øjnene:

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
- **Arkkoden** er seks tegn (Crockford base32, 30 bit) og laves med `sheetCode()`. Koden alene skal genskabe nøjagtig samme ark og facit. Værktøjet står ikke i de seks tegn, det er siden, koden skrives ind på. Det nævnes i filnavne via `CODE.label()` (`maze-hard-8P7DS0-solution.pdf`). Filnavne er id'er og er de samme på alle sprog. Om der printes facit, er ikke en del af koden: arket og facit har samme kode.
- **URL-tilstand:** `#ark=<kode>`, `&facit=1`, når der printes med facit, og `&lang=da` eller `&lang=en`. Sproget vælges fra `?lang=` eller `#…&lang=`, så browserens sprog, og ellers engelsk.
- **Tekster:** ingen brugertekst i koden. Alt går gennem `t('key', params)` med tekster fra `locales/*.json`. Alle sprog bygges ind i HTML-filen som `<script type="application/json" id="locales">`, så siden virker offline. Den statiske HTML er på engelsk, og `app.ts` skifter teksterne ved hjælp af `data-i18n`.
- **Ingen afhængigheder** i browserkoden. Den eneste devDependency er `typescript` (låst version) til typetjek. Under udvikling fjerner serveren typerne, og `build.ts` pakker modulerne i én HTML-fil med `module.stripTypeScriptTypes`. Importer skal være relative og skrives som `import { a } from './x.ts'`, typer som `import type`.
- **Ingen netværk:** skrifterne (Jost 700, Karla 400 til 600) ligger i `packages/design/fonts` og bygges ind som data-URL'er. Lærredet tegnes først, når skrifterne er indlæst (`document.fonts`). Build fejler, hvis en fil i `dist/` henter noget med http(s), og en test tjekker det samme.
- **Tests** ligger i `<pakke>/test/*.test.ts` og køres med `npm test`: først `tsc --noEmit` (strict), så Nodes egen testrunner. `tools/*/legacy/` er ikke med i build, tests eller typetjek.
- **Design** kommer kun fra tokens i `packages/design/tokens.css`. Ingen farver eller skrifttyper direkte i koden. Canvas-tegningen læser farverne fra CSS-variablerne.

## Build og deploy

- `npm run build` finder alle `tools/*/tool.json` og skriver `dist/<id>.html` (selvstændig, virker offline, alle sprog) og `dist/site/` (forsiden, `/<id>/` og en side, der sender videre, for hver `redirectFrom`, fx `/smutvej/` til `/maze/`).
- `npm run deploy` bygger og kører `npx wrangler deploy`. `wrangler.jsonc` peger på `dist/site` som statiske filer på Cloudflare Workers, `puzzlebud.hojgaard.workers.dev`.

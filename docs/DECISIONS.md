# Beslutninger

Ejerens beslutninger, én kort sektion hver, med dato og begrundelse. Nye beslutninger skrives nederst.

## 1. Neutrale engelske kode-id'er (2026-12-05)

Koden bruger engelske id'er, ikke produktnavne. Labyrinten hedder `maze`: `tools/maze/`, URL'en `/maze/` og filnavne som `maze-hard-8P7DS0-solution.pdf`. Det viste navn står i sproget: **Smutvej** på dansk og **Wayfinder** på engelsk. De næste værktøjer får id'erne `word-search`, `dot-to-dot`, `crossword` og `spot-the-difference`.

**Hvorfor:** et navn er markedsføring og kan skifte pr. sprog eller med tiden. Et id i kode, URL og filnavn skal blive stående. Den gamle adresse `/smutvej/` sender videre til `/maze/` og beholder arkkoden.

## 2. Alle tekster kan oversættes (2026-12-05)

Sprogene er `da` og `en`. Teksterne ligger i almindelig JSON: én fælles fil i `packages/core/locales/` og én pr. værktøj (`tools/maze/locales/da.json` og `en.json`). Koden slår op med `t('key', params)` og skriver aldrig en brugertekst selv. Flertal går gennem `Intl.PluralRules`, tal gennem `Intl.NumberFormat`. Der er ingen i18n-afhængighed.

**Hvorfor:** JSON kan læses af enhver oversætter og ethvert senere framework. Tests tjekker, at alle sprog har de samme nøgler, og at hver nøgle i koden findes.

## 3. Valg af sprog (2026-12-05)

Rækkefølgen er `?lang=` eller `#…&lang=`, så browserens sprog, og ellers `en`. Siden har en synlig sprogvælger. Alle sprog bygges ind i den ene HTML-fil, så den virker offline.

**Hvorfor:** et link skal vise det sprog, afsenderen så. Uden link er browserens sprog det bedste gæt, og engelsk er den bredeste reserve.

## 4. Ark kan genskabes (2026-12-05)

Sidefoden siger `Ark CODE · da` (på engelsk `Sheet CODE · en`), og linket bærer `lang`. Selve arkkoden er uændret, og sproget påvirker aldrig motorens output.

**Hvorfor:** den samme kode skal give den samme labyrint på alle sprog. Kun ordene skifter. Regressionstesten viser, at de danske ark er de samme som før.

## 5. TypeScript (2026-12-05)

Kun syntaks, der kan slettes (`erasableSyntaxOnly`: ingen enums, namespaces eller parameter properties). Node 24 fjerner typerne selv, og build bruger `module.stripTypeScriptTypes`. Den eneste nye devDependency er `typescript`, låst til en bestemt version (6.0.3, som ingen afhængigheder har). `npm run typecheck` kører `tsc --noEmit` med `strict` og er en del af `npm test`. `package-lock.json` er committet.

**Hvorfor:** typer fanger fejl, uden at der kommer et byggetrin eller en bundler ind. Koden, der kører, er den samme som den, der står i filen, bare uden typer.

## 6. Framework til hjemmesiden (2026-12-05)

Det vælges i fase 4, og Astro er første kandidat. Intet nu må binde os til andet end locale-filerne i JSON.

**Hvorfor:** forsiden er ikke bygget endnu. Værktøjerne skal kunne bruges af ethvert framework, og det eneste, de deler, er `tool.json` og JSON-teksterne.

## 7. Ordsøgningens kode bærer tema og ordenes sprog (2026-12-05)

Arkkoden for `word-search` gemmer niveau (3 bit), tema (3 bit), ordenes sprog (2 bit) og frø (22 bit). Koden alene genskaber altså præcis det samme ark, med de samme ord på det samme sprog. Sidens sprog (`lang` i linket og i sidefoden) styrer kun overskrifter, knapper og opgavetekst. Vælger man et andet sprog i sprogvælgeren, følger ordene med: arket bliver lavet igen på det sprog, med samme niveau, tema og frø, og får en ny kode. Et link, der nævner et sprog, beholder de ord, koden blev lavet med.

Ordlisterne ligger i værktøjets locale-filer (`words.<tema>`), og fyldet tjekkes mod en liste af grimme ord for alle sprog, ikke kun arkets eget.

**Hvorfor:** i labyrinten er sproget kun ord på arket (afsnit 4). I en ordsøgning er ordene selve opgaven, så samme kode på et andet sprog ville være et andet ark. Derfor hører ordenes sprog til i koden. Det følger også, at en ændret ordliste ændrer de ark, der bruger den. Ordlisterne skal derfor godkendes, før de tages i brug, og ændres derefter kun med vilje.

## 8. Dyretegningerne tegnes som vektor-stier på canvas (2026-12-05)

Labyrintens 14 dyr og deres unger er SVG-filer i `tools/maze/art/animals/` (`<id>.svg` og `<id>-baby.svg`, viewBox 0 0 100 100). Build lægger dem ind i den ene HTML-fil via det genererede modul `tools/maze/src/animals.ts`. `tools/maze/src/svg.ts` læser dem og tegner dem direkte på arkets canvas med `moveTo`, `lineTo`, `bezierCurveTo`, `arc` og `ellipse`, i samme kald som resten af arket. Vi bruger hverken `Image` fra en data-URL eller `Path2D`.

**Hvorfor:** et billede fra en SVG data-URL indlæses asynkront. Arket, print, PNG og PDF tegnes synkront, så dyret kan mangle, hvis billedet ikke er klar. Nogle browsere har også markeret canvas som "tainted" efter en SVG, og så fejler `toBlob` og `toDataURL` (PNG og PDF). Et billede bliver desuden rasteriseret i én størrelse. Vektor-stier tegnes i arkets egen opløsning, så tegningen er lige skarp på skærm, i print og i PNG/PDF i 300 dpi. Frem for `Path2D` bruger vi almindelige canvas-kald, fordi testene kan optage dem i Node (uden browser). Derfor kan regressionstesten låse tegningen og vise, at alt andet på arket er uændret. Læseren kender kun det, tegningerne bruger, og fejler på alt andet. En ny tegning, der kræver mere, bliver derfor fanget af testene i stedet for at blive tegnet forkert.

## 9. Labyrintens ark er sort på hvidt, også på skærmen (2026-12-05)

Arket og facit i labyrinten er rent sort på hvidt: ingen farver og ingen grå flader, hverken på skærm, i print, i PNG eller i PDF. `tools/maze/src/sheet.ts` tegner med `inkOnPaper(pal)`, der beholder designets skrifttyper og sætter alle farver i paletten til `#000` eller `#fff`. Rammen fra `packages/core` tegner kun med den palet, den får, så den bliver også sort-hvid uden ændringer i core. Hvor farve bar betydning, bruges i stedet:

- tyk ramme om den rigtige udgang;
- prikket facit-rute;
- tykke vægge om hjemmet;
- tegninger af tingene, der kan skelnes på formen;
- tyk ring om ting, der er samlet op på skærmen.

**Hvorfor:**

- **Print:** ejeren vil have arket sort-hvidt. De fleste printer arkene i sort-hvidt, og farve blev til grå flader, der sluger blyant og blæk. Rød facit-rute, grøn udgang og turkis startboks var desuden de eneste tegn på, hvad der var rigtigt.
- **Skærm = print:** skærmen viser arket i samme sort-hvide udgave, så det, man ser, er det, der printes.
- **Facit-ruten:** prikker med et halvt felts afstand falder altid på feltets midte og midt mellem to felter. Turen frem og tilbage i en sidegang lægger derfor prikkerne oven i hinanden i stedet for at blive til en hel streg, der ligner en væg.
- **Hvad der ikke ændrede sig:** labyrinten, tingene, facit-turen og sværheden er de samme for alle koder. Kun tegningens fingeraftryk i regressionstesten blev skrevet om.


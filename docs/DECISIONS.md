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

## 9. Labyrintens printudgave er sort på hvidt (2026-12-05)

Print, PDF og PNG-download af labyrintens ark og facit er rent sort på hvidt: ingen farver og ingen grå flader. Arket på skærmen beholder designsystemets farver (startboks, rigtig udgang, hjem, facit-rute). Indhold og layout er det samme på skærm og i print; kun farverne skifter.

- `drawSheet` i `tools/maze/src/sheet.ts` tager `mono`. Skærmen tegner uden. Print, PDF og PNG tegner med `mono: true`, for de bruger alle tre core's printudgave af arket (`print`).
- I mono tegnes med `inkOnPaper(pal)`: designets skrifter, ellers kun `#000` og `#fff`. Rammen fra `packages/core` tegner kun med den palet, den får, så core er ikke ændret.
- Hvor farven bar betydning, bruges i mono:
  - tyk ramme om den rigtige udgang;
  - en prikket facit-rute;
  - tykke vægge om hjemmet (dem har det også på skærmen);
  - tyk ring om en ting, der er samlet op (kun på skærmen, så i praksis aldrig i print).
- Gemmesteder og ting er streg-tegninger i begge udgaver og skelnes på formen.

**Hvorfor:**

- **Ejerens krav:** ejeren vil have printet sort-hvidt. De fleste printer i sort-hvidt, og farve bliver til grå flader. Rød facit-rute, grøn udgang og turkis startboks var desuden det eneste tegn på, hvad der var rigtigt.
- **Skærmen må gerne have farve:** farverne gør arket venligere på skærmen. Fordi skærm og print er det samme ark med de samme kald, ser barnet stadig præcis det indhold, der printes. Testen sammenligner skærm og mono kald for kald, og kun farver, stregtykkelser og rutens prikker må være forskellige.
- **Facit-ruten:** prikker med et halvt felts afstand falder altid på feltets midte og midt mellem to felter. Turen frem og tilbage i en sidegang lægger derfor prikkerne oven i hinanden, i stedet for at blive en hel streg, der ligner en væg.
- **Hvad der ikke ændrede sig:** labyrint, ting, facit-tur og sværhed er de samme for alle koder. Kun tegningens fingeraftryk i regressionstesten blev skrevet om.

## 10. Print, PDF og PNG er sort-hvide; skærmen må have farver (2026-12-05)

Det gælder kun printudgaven: print, PDF og PNG-download er rent sort-hvide, uden farver og uden grå flader. Arket på skærmen må beholde farverne fra designsystemet. Indhold og layout er præcis det samme på skærm og print; kun farverne mappes. Hvor en farve bar betydning, bæres den på papiret af streg, mønster, tykkelse eller stiplet linje.

Tegnefunktionen tager en mode-parameter, `{ mono: true }`. Skærmen tegner i farve, print, PDF og PNG tegner med `mono: true` (core sender allerede `print: true` til de tre). I mono bliver paletten `#ffffff` for papiret og `#000000` for alt andet. De to værdier er den eneste undtagelse fra reglen om, at farver kommer fra designsystemets tokens: de er papir og blæk, ikke et tema. Testen for gråtoner kører på mono-udgaven af ark og facit. Labyrinten gør det samme (afsnit 9); `word-search` er ikke ændret i denne omgang.

**Hvorfor:** forældre printer på almindelige sort-hvide printere, og farver eller grå flader bliver utydelige eller bruger blæk. På skærmen hjælper farverne og designet.

## 11. Kryds og tværs: kode, ordlister og billedledetråde (2026-12-05)

`crossword` følger afsnit 7: koden gemmer niveau (3 bit), tema (3 bit), ordenes sprog (2 bit) og frø (22 bit), og koden alene genskaber arket med ord, ledetråde og facit. Ord og ledetråde ligger i locale-filerne under `words.<id>` = `{ word, clue, level }`, med samme id på alle sprog, ikke i separate `words/*.json`. Build bygger kun locale-filerne ind i den ene HTML-fil, så det er sådan siden virker offline uden en ændring i core. Ordlisternes rækkefølge er en del af arket.

Billedledetrådene (Let og Mellem) er SVG-tegninger, der tegnes som vektorer på canvas efter reglerne i `tools/crossword/art/README.md`. Ejeren har godkendt de 40 tegninger. Mangler en tegning, viser siden ikke de to niveauer, og et link til dem viser tekstledetråde. Et ark viser aldrig en pladsholder.

To ord, der røber hinanden, kommer aldrig på samme ark: hvis det ene står inde i det andet ("sommer" i "sommerfugl"), eller hvis det enes ledetråd nævner det andet eller dets stamme ("skyerne" nævner "sky"). Motoren håndhæver det ud fra ordlisterne, og ledetrådene er skrevet, så ingen af dem nævner et andet ord på listen. Det samme gælder ledetrådens eget svar: den må hverken nævne ordet, en bøjning af det eller en del af et sammensat ord ("Den dag…" til "fødselsdag", "rødt bær" til "jordbær", "red berry" til "strawberry"). Det er en regel for ordlisterne, som en test tjekker (`namesItself()` i `src/words.ts`).

**Hvorfor:** samme princip som ordsøgningen: ordene er opgaven. Ingen pladsholdere, fordi et halvt tegnet ark ikke kan printes og gives til et barn. Et ark, hvor en ledetråd røber et andet svar, er lettere, end niveauet lover.

## 12. Mere opgave på A4: lavere hoved og fod, større og sværere labyrinter (2026-12-06)

Hoved og fod i den fælles ramme (`packages/core/src/sheet.ts`) er gjort lavere på alle værktøjer: fra arkets kant til opgaven er der nu 28,3 mm foroven og 27,8 mm forneden (før 37,6 og 37,0 mm). Opgaven får 153,9 mm i højden (før 135,4 mm). Titel, kode og FACIT-mærke er stadig mindst 6, 3 og 4 mm høje. Arkets kode og indhold er det samme; kun skalaen er ændret.

Det ark, printeren får (`#printSheet`), tegnes i forvejen, kort efter hver ændring, og ikke i `beforeprint`. Chromium printer et canvas, der tegnes under print-hændelsen, i 125/128 af sin størrelse (97,7 %), så der kom hvide bånd på ca. 7 mm til højre og 5 mm forneden. `beforeprint` tegner kun, hvis arket ikke allerede er tegnet (Ctrl+P lige efter en ændring).

Smutvej bruger pladsen til større labyrinter: startfeltet og udgangskortene er smallere, så labyrinterne med udgange er 206 mm brede (før 191 mm). Smutvejs niveauer er rykket et trin op: Let er det gamle Mellem, Mellem det gamle Svær, Svær det gamle Meget svær, Meget svær det gamle Ekspert (hjemmet i midten) og Ekspert det gamle Mester. Mester er en ny opskrift på 61 × 38, det største gitter med celler på mindst 4,0 mm, og den er cirka 1,2 gange så svær som Ekspert. Der er stadig seks niveauer med de samme navne. En kode beholder sit niveau, men niveauet har en ny opskrift, så gamle labyrintkoder giver andre ark. Koderne får ingen version.

**Hvorfor:** ejeren ville have mere opgave på arket og sværere niveauer i Smutvej. Rammen er den samme for alle værktøjer, så den ændres ét sted. Ejeren har valgt, at gamle labyrintkoder må give andre ark, og at koderne ikke skal versioneres.

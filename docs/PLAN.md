# Plan

Opdateres efter hver milepæl.

## Fase 1: Smutvej (i gang)

- [x] Repo-struktur: `packages/core`, `packages/design`, `tools/smutvej` (nu `tools/maze`), `scripts`, `docs`
- [x] Motoren omskrevet: Growing Tree, de bedste af mange kandidater, afskårne falske udgange, løkker på ekspert, målt sværhedsgrad
- [x] Fem niveauer fra Let til Ekspert, med tests der viser, at de bliver sværere
- [x] "Saml på vejen": på ruten som hjælp (niveau 1 og 2), i sidegange som omveje (niveau 3 til 6), lokkeduer i andre blindgyder, sværhedsgraden målt på hele turen
- [x] Design: Werkstatt med paletten "Cheer Up Emo Kid" (Hallmark)
- [x] Print, PDF og PNG fra samme tegning; facit; arkkoder
- [x] `npm run build`: én selvstændig HTML-fil pr. værktøj
- [x] `wrangler.jsonc` til `puzzlebud.hojgaard.workers.dev`
- [x] Første deploy, 2026-12-05: `main` (e387939) på https://puzzlebud.hojgaard.workers.dev
- [x] Printtest 2026-12-05: to drenge på 10 og 12 løste et Ekspert-ark på under et minut. De løste baglæns, og mange korte blindgyder blev afvist med det samme
- [x] Sværhed målt fra begge ender (`hardness()`, senere udvidet med flere strategier): en løser forfra og en baglæns, der afviser korte blindgyder med øjet. Arket er så svært som den nemmeste retning. Den sværeste kandidat beholdes, og målet vælger 2, 3 eller 4 udgange på niveau 3 til 6
- [x] Niveau 3 til 5 skruet op (længere vildspor, færre korte blindgyder, mere braid, store og forgrenede lommer bag de falske udgange). Det nye Ekspert er ca. 2 gange så svært som det gamle, målt med den nemmeste strategi
- [x] Niveau 6, "Mester" (navnet godkendt af ejeren 2026-12-05): 50 × 34 med celler på 3,8 mm, ca. 1,5 gange så svært som Ekspert (senere 52 × 33 med 4,1 mm og målet i midten)
- [x] Review-rettelser: mindstestørrelse og gafler i hver falsk lomme pr. niveau. `hardness()` måler også hånden på væggen (venstre og højre) og en tilfældig løser, og den nemmeste strategi tæller
- [x] Hånden på væggen virker altid, når indgang og udgang ligger på ydervæggen. Ejeren besluttede 2026-12-05: på Ekspert og Mester ligger målet inde i labyrinten (dyrets hjem nær midten), og væggene rundt om hjemmet hænger ikke sammen med ydervæggen. Hånden på væggen når aldrig frem, og der er ingen falske udgange på de to niveauer. Ekspert gik fra 556 til 798 og Mester fra 823 til 1115, målt med den nemmeste strategi. Let til Meget svær er uændrede
- [x] Re-review-rettelser: celler på Mester mindst 4,0 mm (nu 52 × 33 med 4,1 mm), og PNG-eksporten skriver 300 dpi ind i filen (en pHYs-blok, `packages/core/src/png.ts`)
- [x] Opfølgning på review af PR #4: `hardness()` måler også baglæns fra hjemmets dør på Ekspert og Mester. Arkene fra PR #4 faldt da til 562 og 849. Ekspert har nu `newest` 1,0 og 48 kandidater, Mester 58 × 33 og 96 kandidater, og de ligger på 884 og 1187 målt med alle strategier. Let til Meget svær er uændrede. Mester laves på ca. 0,34 s i Chromium (ca. 1,4 s med 4× CPU-throttling). PNG-eksporten viser en fejlbesked, hvis billedet ikke kan laves
- [x] Review af PR #6: `hardness()` måler også hånden på væggen fra hjemmets dør (begge hænder, bedste startretning). Den nåede indgangen på nogle ark og var nemmere end motorens tal. Ekspert har nu 64 kandidater og ligger på 879, Mester på 1180 (24 ark). Let til Meget svær er uændrede
- [x] Aldersangivelser fjernet: niveauerne har kun navne
- [x] PR #6 (hånden på væggen og baglæns fra hjemmets dør måles, Mester 58 × 33 med 4,1 mm celler, fejlbesked ved PNG) er merget og deployet på https://puzzlebud.hojgaard.workers.dev (version 63abcc00)
- [x] PR #8 er merget og deployet (version f0b37195): nye dyretegninger i labyrinten, SVG fra Antigravity. Print, PDF og PNG er rent sort-hvide, og skærmen beholder designets farver. Ting og gemmesteder er stregtegninger på både skærm og print (ejerens valg). Labyrinterne er uændrede
- [ ] Ny printtest med Ekspert og Mester, nu med målet i midten. Printkoderne G6DPR3 (Ekspert) og M6Y44A (Mester) gælder stadig efter PR #8
- [ ] Test af print på en rigtig printer i sort-hvid

## Fase 2: fælles skabelon (færdig)

Flyt det, alle værktøjer har brug for, ind i `packages/core`:

- [x] arket (A4, sidehoved med titel og navnelinje, sidefod med kode og adresse): `core/src/sheet.ts`
- [x] print, PDF og PNG, og facit som et ark for sig: `core/src/app.ts`, `core/src/pdf.ts`
- [x] arkkoder med værktøj, niveau og seed: `core/src/code.ts`
- [x] URL-tilstand (`#ark=...`): `core/src/url.ts`
- [x] skærmens layout (arket i midten, indstillinger i siden, mobilrækkefølge): `core/ui/`
- [x] skrifter lokalt: Jost og Karla i `packages/design/fonts` (OFL), bygget ind i hver HTML-fil, og arket tegnes først, når de er indlæst
- [x] build finder alle `tools/*/tool.json` og laver én selvstændig HTML-fil pr. værktøj, der virker offline. Den fejler, hvis en fil henter noget fra nettet
- [x] Smutvej bruger det fælles. En regressionstest låser motorens output og tegningen for faste koder på alle niveauer
- [x] "Sådan laver du et nyt værktøj" i `docs/ARCHITECTURE.md`, med eksemplet `packages/core/test/fixtures/taelle` (nu `counting`)
- [x] Navigation, PR #12 (deployet): øverst på hvert værktøj er der links til alle værktøjer. Listen bygges automatisk ud fra `tools/*/tool.json`, og linkene vises kun på skærmen, ikke i print. Rækkefølgen er Smutvej, Ordjagt, Kryds og tværs. Den bliver sat med `nav.order` i PR #13 (åben)

Mål: et nyt værktøj skriver kun sin motor, sine niveauer og sin tegning.

## Fase 2b: engelske kode-id'er, oversættelse og TypeScript (færdig)

Ejerens beslutninger fra 2026-12-05 står i `docs/DECISIONS.md`. Nr. 10: kun print, PDF og PNG skal være rent sort-hvide. Skærmen må have farver, men indhold og layout skal være det samme som i print.

- [x] Neutrale engelske id'er: `tools/maze/`, `/maze/`, `dist/maze.html`, niveauerne `easy` til `master`. Den gamle adresse `/smutvej/` sender videre til `/maze/`
- [x] Alle tekster i JSON: `packages/core/locales/` og `tools/maze/locales/`, dansk og engelsk. Koden bruger `t('key', params)`, flertal og tal går gennem `Intl`. Ingen i18n-afhængighed
- [x] Sproget vælges fra `?lang=` eller `#…&lang=`, browserens sprog og ellers engelsk. Synlig sprogvælger. Alle sprog ligger i den ene HTML-fil
- [x] Sidefoden siger `Ark CODE · da`, og linket bærer `lang`. Arkkoden er uændret. Regressionstesten viser, at de danske ark er de samme som før, og at sproget ikke flytter noget på arket
- [x] Engelsk navn: **Wayfinder**. Engelske historier, gemmesteder og ting til alle 14 dyr
- [x] TypeScript (kun syntaks, Node kan slette) i core, scripts, labyrinten og tests. `typescript` 6.0.3 er eneste devDependency, og `npm test` typetjekker med `strict`
- [x] "Sådan laver du et nyt værktøj" omskrevet til TypeScript og locales, med eksemplet `packages/core/test/fixtures/counting`
- [x] Ejeren har godkendt de engelske børnetekster (2026-12-05)
- [x] Deployet for sig selv efter PR #5 (version d4c70e27)

## Fase 3: flere værktøjer

I denne rækkefølge, hvert i sin egen `tools/<id>/`:

1. [x] Ordjagt / Word Hunt (`word-search`), PR #7: fem niveauer (Let, Mellem, Svær, Meget svær, Ekspert), temaerne Dyr, Mad og frugt og Natur og årstider på dansk og engelsk, æ, ø og å, sortlister for fyldet, facit, print, PDF og PNG. Deployet på `/word-search/` (version 78032af7). PR #13 (åben) gør print, PDF og PNG rent sort-hvide via en mono-tilstand
2. [x] Kryds og tværs / Crossword (`crossword`), PR #10: fem niveauer (Let, Mellem, Svær, Meget svær, Ekspert). Let og Mellem har billedledetråde med 40 SVG-tegninger fra Antigravity, de andre niveauer har tekstledetråde. Ejeren har godkendt ordlisten og ledetrådene på dansk og engelsk. Print, PDF og PNG er rent sort-hvide, og der er facit. En ledetråd må ikke røbe sit eget eller et andet ord på arket, og intet ord må stå inde i et andet (beslutning 10 og 11 i `docs/DECISIONS.md`). Deployet på `/crossword/` (version 5ed69965)
3. [ ] Prik til prik (`dot-to-dot`) (næste)
4. [ ] Find fem fejl (`spot-the-difference`)

Ejeren mangler stadig at vælge navn, motiver og start for Prik til prik.

Et værktøj er færdigt, når det har en motor med tests, mindst tre niveauer, print, PDF og facit, en `tool.json`, tekster på dansk og engelsk (`locales/`), en README og en opdateret status i `docs/PUZZLES.md`.

## Fase 4: hjemmesiden

`web/` bliver forsiden, der viser værktøjerne ud fra deres `tool.json` og locale-filer. Frameworket vælges her, og Astro er første kandidat (beslutning 6 i `docs/DECISIONS.md`). Indtil da er forsiden `/` labyrinten. Linkene øverst på hvert værktøj (PR #12) fører til Ordjagt (`/word-search/`) og Kryds og tværs (`/crossword/`).

## Kendte opfølgninger (kan vente)

- [ ] core: saml `monoPalette` (crossword og word-search) og `inkOnPaper` (maze) i `packages/core`
- [ ] core: print-CSS giver en svag off-white margen (#FCFCF9), når man printer med baggrundsgrafik slået til
- [ ] core: navigationen giver døde links, når en enkelt HTML-fil åbnes fra disken
- [ ] core: `?lang` bliver ikke sat ens i navigationens links
- [ ] crossword: tre tegninger kan forveksles med et andet ord: and/fugl, ugle/fugl og ske/lup
- [ ] crossword: på Let på dansk giver 200 koder kun 165 forskellige ark
- [ ] crossword: toothbrush er med på næsten halvdelen af Ekspert-arkene
- [ ] maze: halen på »g« i »Hul eg« rører rammen på udgangskortet
- [ ] maze: små ting på Ekspert og Mester
- [ ] maze: de små unger (odder, dovendyr og panda)
- [ ] maze: `backEdge`/`backward` i `hardness()` bør tage den nemmeste af to varianter, med og uden blik 3 felter frem. Det værste ark er M3HQFJ
- [ ] Ordjagt: print, PDF og PNG rent sort-hvide (PR #13, åben)

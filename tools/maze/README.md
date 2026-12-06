# Labyrinten (`maze`)

Vises som **Smutvej** på dansk og **Wayfinder** på engelsk. Id'et `maze` bruges i kode, URL (`/maze/`) og filnavne.

Labyrinter til print i seks sværhedsgrader, fra Let til Mester (`easy`, `medium`, `hard`, `very-hard`, `expert`, `master`). Et dyr leder efter sin unge. På de tre første niveauer finder barnet den rigtige udgang blandt flere. På Meget svær, Ekspert og Mester gemmer ungen sig i dyrets hjem inde midt i labyrinten.

## Niveauer

Niveauerne har kun navne, ingen alder.

| Niveau | Gitter | Celle | Målet | Ting at samle | Mindste lomme (felter / gafler) | Sværhed |
|---|---|---|---|---|---|---|
| Let | 16 × 11 | 12,9 mm | 1 af 3 udgange | 3, på vejen, 1 lokkedue | 10 / 1 | 76 |
| Mellem | 24 × 16 | 8,6 mm | 1 af 2 til 4 udgange | 3, i sidegange, 2 lokkeduer, få løkker | 20 / 1 | 157 |
| Svær | 34 × 23 | 6,1 mm | 1 af 2 til 4 udgange | 4, i sidegange, 3 lokkeduer, løkker | 30 / 2 | 311 |
| Meget svær | 48 × 32 | 4,8 mm | hjemmet i midten | 4, i sidegange, 4 lokkeduer, løkker, lange gange | – | 879 |
| Ekspert | 58 × 33 | 4,2 mm | hjemmet i midten | 4, i sidegange, 4 lokkeduer, få løkker, lange gange | – | 1180 |
| Mester | 61 × 38 | 4,0 mm | hjemmet i midten | 4, i sidegange, 4 lokkeduer, få løkker, lange gange | – | 1426 |

Sværheden er gennemsnittet over 24 ark, målt med `hardness()` (se nedenfor) som den nemmeste strategi. Cellen er mindst 4,0 mm på A4, så der er plads til en blyantstreg.

I december 2026 rykkede stigen et trin op (`docs/DECISIONS.md`, nr. 12). Let er det gamle Mellem, Mellem det gamle Svær og så videre, og Ekspert er det gamle Mester. Mester er en ny opskrift: det største gitter, der holder 4,0 mm celler (61 × 38), med 128 kandidater. Den er cirka 1,2 gange så svær som Ekspert. Den gamle stige gik fra Let (10 × 7, sværhed 38) til Mester (58 × 33, 1180), og opskrifterne er gemt i `test/fixtures/old-levels.json`. En kode beholder sit niveau, men niveauet har en anden opskrift, så gamle koder giver andre ark.

Historik for de to inderste niveauer: før målet kom ind i midten, lå de (dengang Ekspert og Mester) på 556 og 823. Efter målingen med baglæns fra døren lå arkene fra før kun på 562 og 849. Derfor fik de længere gange (`newest` 1,0), flere kandidater (64 og 96) og det ene et bredere gitter. Hånden på væggen fra døren tog senere yderligere lidt af arkene; med 64 kandidater lå de på 879 og 1180.

Opskrifterne står i `src/levels.ts`. Niveauernes navne står i `locales/*.json` under `level`.

## Målet i midten (Meget svær, Ekspert og Mester)

På de tre første niveauer ligger indgangen og alle udgangene på ydervæggen. Så kommer man altid ud ved at holde hånden på væggen, og det bruger de store børn. På Meget svær, Ekspert og Mester (`goal: 'inside'`) er målet derfor dyrets hjem: et lukket rum på 4 × 4 felter nær midten af arket med én dør. Hjemmet er det første gemmested af typen rede, hule, hus eller grotte i dyrets tema, fx Rævegrav, Uglebo eller Kvistrede.

- Rummet holdes ude, mens labyrinten hugges. Døren sættes på den side, labyrinten når sidst.
- Væggene rundt om hjemmet må ikke hænge sammen med ydervæggen. Motoren ser væggene som et net af hjørnepunkter og leder efter en kæde af vægge fra hjemmet ud til ydervæggen. Den åbner ét væg-stykke i kæden ad gangen, det der holder vejen længst, indtil der ikke er nogen kæde tilbage. Hver åbning giver en løkke rundt om hjemmet.
- Bagefter åbner `braid` blindgyder som på de andre niveauer. At åbne en væg kan aldrig samle to væg-stykker igen, så hjemmet forbliver løst. `braid` giver aldrig hjemmet en dør mere.
- `verify()` tjekker, at hjemmet har præcis én dør og nås fra indgangen, at der ingen udgange er, og at hånden på væggen (begge hænder) aldrig når frem. Testen følger desuden væggen med sin egen kode og ser, at man kommer ud ad indgangen igen uden at have været i hjemmet.

Der er ingen falske udgange på de tre niveauer. Når hjemmet kan ses midt på arket, er en udgang i kanten ikke et muligt mål, så den ville ikke snyde nogen. Den lukkede gang bag en falsk udgang tilføjer også vægge, der kan binde hjemmets vægge til ydervæggen igen, og så virker hånden på væggen igen. Sværheden kommer i stedet fra løkkerne rundt om hjemmet og de lange vildspor.

## Sort-hvidt i print

Print, PDF og PNG-download er sort på hvidt, uden farver og uden grå flader. Skærmen viser det samme ark med det samme indhold og layout, men i designsystemets farver.

`drawSheet` tager `mono`, og `app.ts` sætter den til `print`. I mono tegnes med `inkOnPaper(pal)`: designets skrifttyper, ellers kun `#000` og `#fff`. Rammen fra `packages/core` (titel, FACIT-mærke og sidefod) tegnes med samme palet. Det, farven viser på skærmen, vises sådan i mono:

- **Den rigtige udgang på facit:** kortet får en tyk ramme.
- **Facit-ruten:** en række sorte prikker med et halvt felts afstand. De ligner ikke væggene, som er tynde, hele streger.
- **Hjemmet:** dobbelt tykke vægge (også på skærmen) og ungen i hjemmet på facit.
- **En ting, der er samlet op:** en tyk ring. Det sker kun på skærmen.

Gemmesteder og ting er streg-tegninger i begge udgaver og skelnes på formen. Se docs/DECISIONS.md, nr. 9.

## Ting at samle

- **På vejen** (`clueMode: 'route'`): tingene ligger på den rigtige vej og hjælper de mindste med at holde kursen.
- **Omveje** (`clueMode: 'detour'`): hver ting ligger for enden af sin egen sidegang, mindst `detourDepth` felter fra vejen. Barnet går ind, henter den og går ud igen, før det tager den rigtige udgang (eller går ind i hjemmet).
- **Lokkeduer** står ved andre dybe blindgyder og aldrig i en sidegang med en rigtig ting.

## Sværhed

`hardness()` i `src/engine.ts` simulerer op til ni måder at løse arket på. En sidegang, der ender inden for 3 felter, afvises med et blik og koster intet.

- **Forfra**: målrettet, dybde-først fra start mod højre kant (eller mod hjemmet). Den gren, der kommer tættest på målet, prøves først.
- **Baglæns**: det samme fra udgangene (eller hjemmet) mod start. Lommen bag hver falsk udgang skal gennemsøges, før udgangen er afvist, og i gennemsnit prøves halvdelen af dem.
- **Baglæns fra døren** (kun med hjemmet i midten): hjemmet kan ses på arket, så barnet starter ved dørens felt uden for hjemmet og leder mod vestkanten, hvor indgangen er (`backEdge`). En tilfældig løser fra døren (`backRandom`, gennemsnit af tre kørsler) dækker de ark, hvor det betaler sig at gå en anden vej end mod kanten.
- **Hånden på væggen fra døren**, venstre og højre (`doorLeft`, `doorRight`, kun med hjemmet i midten): fra dørens felt, i den bedste af de fire retninger. Hjemmets vægge hænger ikke sammen med ydervæggen, men indgangen ligger i ydervæggen, så den vej kan nå frem. Den når frem på nogle ark og tæller så som de andre.
- **Hånden på væggen**, venstre og højre: følg den ene væg fra start. Når både indgangen og den rigtige udgang ligger på ydervæggen, kommer man altid ud på den måde, også med løkker. Det koster de felter, man kommer forbi. Med hjemmet i midten når man aldrig frem, så strategien tæller ikke som den nemmeste.
- **Tilfældig**: dybde-først med øjet, men uden retningssans (gennemsnit af tre faste kørsler).
- **Arkets sværhed** er den nemmeste strategi. Hver kandidat måles, og den sværeste beholdes. Fra niveau 3 prøver kandidaterne 2, 3 og 4 udgange, så målet vælger antallet: hver falsk udgang æder plads, der ellers kunne bære lange vildspor.

Højt `newest` giver lange gange og lange vildspor i stedet for korte blindgyder. `braid` åbner de korte blindgyder til løkker først, også inde i lommerne bag de falske udgange. Løkker alene stopper ikke hånden på væggen. Med udgangen i kanten gør de tværtimod vejen langs væggen kortere. Det er målet i midten, der stopper den.

På niveauer med udgange skal hver lomme bag en falsk udgang have en mindstestørrelse og et mindste antal gafler (`pocket` i `levels.ts`). Ellers kasseres kandidaten. En lille lomme afslører den falske udgang med det samme for en, der løser baglæns.

Motoren måler også hele turen: fra indgangen forbi alle tingene, i den korteste rækkefølge, til den rigtige udgang eller ind i hjemmet. Omvejene til tingene lægger lidt til kandidatens score, og det er den tur, facit tegner.

## Filer

- `tool.json`: id, niveauernes nøgler, `/maze/` og den gamle adresse `/smutvej/`, der sender videre. Ingen tekster
- `locales/da.json`, `locales/en.json`: alle ord på siden og arket, og historierne: titel, historie, forælder, ungens navn, gemmesteder og ting til hvert dyr (`story.<dyr>.…`)
- `src/engine.ts`: motoren (ren TypeScript, ingen tekster, testet)
- `src/levels.ts`: niveauerne
- `src/code.ts`: arkkoden (bygget på `packages/core/src/code.ts`)
- `src/sheet.ts`: labyrinten, start, udgange eller hjemmet, og opgaven inde i det fælles A4-ark
- `src/art.ts`: tegningerne af gemmesteder og ting som sort streg på hvidt, og `drawAnimal(c, type, cx, cy, size, isBaby?)`, der tegner dyret centreret i en boks på `size` (ungen i 78 %)
- `art/animals/*.svg`: dyretegningerne, ét voksent dyr (`fox.svg`) og én unge (`fox-baby.svg`) pr. historie, 28 i alt. Sort streg, hvid silhuet, viewBox 0 0 100 100
- `src/animals.ts`: SVG-filerne som tekst, så build lægger dem ind i HTML-filen. Filen er genereret og må ikke rettes i hånden: ret SVG-filen og kør `node tools/maze/scripts/animals.ts`. Testen fejler, hvis de to ikke er ens
- `src/svg.ts`: læser dyretegningerne og tegner dem som vektor-stier på canvas (se `docs/DECISIONS.md`, nr. 8). Den forstår kun `<g>`, `<path>` med M, L, C og Z, `<circle>`, `<ellipse>` og `<line>` og fejler på alt andet
- `src/themes.ts`: hvilke gemmesteder og ting hvert dyr har (`STORIES`), og `animalFor(key, t)`, der henter ordene på det valgte sprog
- `src/app.ts`: definitionen til `startTool()` og legen på skærmen (tegn vejen)
- `test/`: `npm test`. `regression.test.ts` låser motorens output og tegningen for faste koder (`test/fixtures/regression.json`) og viser, at sproget ikke flytter noget på arket. Regressionstesten har også et fingeraftryk af arket med dyret skåret ned til placering og størrelse (`worksheetBare`, `facitBare`), skrevet med koden fra før de nye dyretegninger. Det viser, at tegningerne kun skiftede dyret. Fingeraftrykkene er af printudgaven (`mono`). Ved overgangen til sort-hvidt print blev alle fire skrevet om med vilje, mens motorens felter er de samme. `ink.test.ts` tegner ark og facit i mono på alle seks niveauer og tjekker, at hver farve er sort eller hvid. Den tjekker også, at skærmen tegner det samme som mono, kald for kald, bortset fra farver og stregtykkelser. `art.test.ts` tjekker, at alle 28 tegninger findes, læses og tegnes inden for deres boks, og at der ikke er tegninger af ukendte dyr. `locales.test.ts` tjekker, at begge sprog har alle niveauer og historier, og at de danske ord er de samme som før. `test/fixtures/pr3-hardness.json` er sværheden for Ekspert og Mester, før målet kom i midten, og `test/fixtures/pr4-hardness.json` er sværheden efter PR #4 målt med de gamle strategier. Testen kræver, at de nye ark er mindst lige så svære

Siden, indstillingerne, print, PDF, PNG og URL-tilstanden kommer fra `packages/core`.
- `legacy/`: den oprindelige Eventyrlabyrint, til sammenligning. Den er uden for build, test og typetjek

## URL

`/maze/#ark=8P7DS0&lang=da` eller `#ark=8P7DS0&facit=1&lang=en`. Arkkoden er den samme som nederst på arket (`Ark 8P7DS0 · da`) og gemmer niveau, historie, ting at samle og labyrinten (se `src/code.ts`). Sproget er ikke en del af koden: samme kode giver samme labyrint på dansk og engelsk, kun ordene skifter. `facit=1` printer facit. `?lang=` virker også, og uden `lang` bruges browserens sprog og ellers engelsk. Gamle links til `/smutvej/` sendes videre til `/maze/` med koden og `lang=da`, hvis linket ikke selv har et sprog, for de gamle links var danske. Uden JavaScript kan siden ikke læse `#ark=…` (hashen sendes aldrig til serveren), så den sender kun videre til `/maze/?lang=da`. En HTTP 301 fra værten ville bevare koden, fordi browseren tager hashen med.

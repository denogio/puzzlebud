# Ordsøgningen (`word-search`)

Vises som **Ordjagt** på dansk og **Word Hunt** på engelsk. Id'et `word-search` bruges i kode, URL (`/word-search/`) og filnavne.

Ordsøgninger til print i fem sværhedsgrader, fra Let til Ekspert (`easy`, `medium`, `hard`, `very-hard`, `expert`). Der er tre temaer: Dyr, Mad og frugt og Natur og årstider. Ordene er på dansk eller engelsk. Danske ark har æ, ø og å, både i ordene og i fyldbogstaverne.

## Niveauer

Niveauerne har kun navne, ingen alder.

| Niveau | Gitter | Retninger | Ord | Ordlængde | Lokkeord | Søgearbejde (min / gns. / maks) |
|---|---|---|---|---|---|---|
| Let | 8 × 8 | vandret, lodret | 6 | 3–5 | 0 | 92 / 100 / 115 |
| Mellem | 10 × 10 | vandret, lodret | 8 | 3–7 | 3 | 190 / 206 / 238 |
| Svær | 12 × 12 | vandret, lodret, på skrå (ned og op) | 10 | 3–9 | 6 | 416 / 478 / 587 |
| Meget svær | 14 × 14 | alle 8, også baglæns | 12 | 3–11 | 10 | 977 / 1137 / 1462 |
| Ekspert | 16 × 16 | alle 8, også baglæns | 17 | 4–12 | 16 | 1686 / 1974 / 2362 |

Tallene er målt over 120 ark pr. niveau (2 sprog × 3 temaer × 20 frø). Intet ark på et niveau er lettere end det sværeste ark på niveauet under. `test/engine.test.ts` tjekker det på faste frø, og at gennemsnittet stiger mindst 1,2 gange pr. trin.

Opskrifterne står i `src/levels.ts`. Ud over gitter, retninger og antal ord styrer de, hvor meget ordene krydser hinanden (`overlap`), hvor mange lokkeord der er (`decoys`: begyndelsen af et rigtigt ord, fx HES for HEST), og hvor stor en del af fyldet der tages fra ordenes egne bogstaver (`mimic`). Niveauernes navne står i `locales/*.json` under `level`.

## Søgearbejde

`searchWork()` i `src/engine.ts` regner, hvor meget et barn skal kigge for at finde alle ordene. Barnet tager ét ord ad gangen og skanner gitteret efter ordets første bogstav:

- Hvert felt koster et blik (`GLANCE` = 0,25).
- Hver gang barnet finder ordets første bogstav, prøver det alle retningerne på niveauet. En retning koster 1 plus det antal bogstaver, der passer, før den holder op med at passe. En falsk start, der passer i flere bogstaver (et lokkeord, eller et ord, der krydser), koster altså mere.
- I gennemsnit finder barnet ordet halvvejs, så skanningen og de falske starter tæller halvt. Den rigtige start tæller helt.

Motoren laver flere kandidater (`candidates`) og beholder den med mest søgearbejde. Siden viser også antallet af falske starter.

## Ord, der ikke må stå på arket

Fyldbogstaverne er tilfældige, så de kan stave grimme ord. `src/blocklist.ts` har en liste pr. sprog (46 danske og 84 engelske stammer). Listerne dækker bandeord, grove ord for kroppen, sex og toilettet, etniske skældsord, skældsord om handicap og andre nedsættende ord samt vold. De er korte stammer, så én stamme fanger de længere former. Et ord, som en anden stamme allerede fanger, er udeladt, og intet ord står på begge lister. Hvert ark tjekkes mod listerne for **alle** sprog, i alle otte retninger, så et dansk ark heller ikke staver et engelsk ord. Et fund, der ligger helt inde i et af de rigtige ord og langs ordets egen retning, er tilladt. Ellers kunne GRAPE aldrig være med. Andre fund får nye fyldbogstaver, op til 40 runder. Lykkes det ikke, kasseres kandidaten. Et nyt ord på listerne ændrer alle ark, hvor en af kandidaterne stavede det. Listerne skal derfor ligge fast, før koder deles. `test/blocklist.test.ts` tjekker, at hvert ord på begge lister findes i alle otte retninger, at ingen stamme dækker en anden, undtagelsen og at et alfabet, der næsten kun kan stave grimme ord, stadig bliver repareret.

## Ordlister

Ordene ligger i `locales/da.json` og `locales/en.json` under `words.<tema>`, med mellemrum mellem ordene, og alfabetet til fyldet under `words.alphabet`. De ligger dér, fordi build bygger locale-filerne ind i den ene HTML-fil, og så virker siden offline. Ordene vises ikke via `t()`. De er data, som motoren trækker fra. Engelske ark viser aldrig danske ord, og omvendt.

`test/locales.test.ts` tjekker, at hver liste har mindst 30 ord, at ordene er små bogstaver og ikke står to gange, og at de kun bruger bogstaver fra sprogets alfabet. Motoren springer palindromer over, og ord, der står inde i et andet ord (forlæns eller baglæns), så hvert ord står præcis én gang på arket.

**En ny liste giver nye ark.** Motoren trækker ordene efter deres plads i listen. Ændres en liste, giver de gamle koder i det tema og sprog et andet ark.

## Arket

A4 på tværs, i den fælles skabelon fra `packages/core`. Gitteret står til venstre og ordlisten til højre, med en rubrik til at sætte kryds i ved hvert ord. Titlen siger temaet ("Find dyrene"), og undertitlen siger antal ord og retninger. Bogstaverne er Jost 700 i 0,6 gange cellen. Det mindste er Ekspert: cellen er 8,4 mm og bogstaverne 5,1 mm (ca. 14 pt). Testen kræver mindst 5 mm på alle niveauer. Alt er tydeligt i sort-hvid. Facit sætter en ring om hvert ord og et kryds ved det på listen og kan printes alene (`facit=1`). Sidefoden har opgaven, temaet, ordenes sprog og arkkoden.

På skærmen trækker barnet fra ordets første til sidste bogstav for at sætte ring om det. Fundne ord får en farvet ring.

## Filer

- `tool.json`: id, niveauernes nøgler, formater og `/word-search/`. Ingen tekster
- `locales/da.json`, `locales/en.json`: alle tekster på siden og arket, temaerne, ordlisterne og alfabetet
- `src/engine.ts`: motoren og søgearbejdet (ren TypeScript, al tilfældighed via `createRng`, testet)
- `src/levels.ts`: niveauerne
- `src/blocklist.ts`: ordene, fyldet aldrig må stave
- `src/words.ts`: læser en ordliste og et alfabet fra locale-filerne
- `src/code.ts`: arkkoden (bygget på `packages/core/src/code.ts`)
- `src/sheet.ts`: gitteret, ordlisten og ringene inde i det fælles A4-ark
- `src/app.ts`: definitionen til `startTool()` og legen på skærmen
- `test/`: `npm test`

Siden, print, PDF, PNG og URL-tilstanden kommer fra `packages/core`.

## URL

`/word-search/#ark=80044J&lang=da` eller `#ark=80044J&facit=1&lang=da`. Arkkoden gemmer niveau, tema, **ordenes sprog** og frø (3 + 3 + 2 + 22 bit, se `src/code.ts` og `docs/DECISIONS.md` afsnit 7). Koden alene giver altså præcis samme ark. `lang` i linket er sidens sprog. Det skifter overskrifter og knapper, men ikke ordene. Vælger man et andet sprog i vælgeren, følger ordene med, og arket får en ny kode.

Skifter man tema eller ordenes sprog, genindlæser værktøjet arket fra sit eget link. Det er fordi den fælles side kun tegner en indstilling om og ikke laver arket igen. Et bedre greb i `packages/core` ville være en `regenerate`-markering på indstillingen og en `onLang`, der kan give et nyt ark. Det er ikke lavet her.

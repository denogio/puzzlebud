# Tegninger til billedledetråde

Kryds og tværs på **Let** og **Mellem** bruger tegninger som ledetråde i stedet for tekst. Hver tegning står i en firkant på ca. 15 mm på et A4-ark, der printes sort-hvidt. Alle 40 er tegnet og godkendt af ejeren. Mangler en af dem, viser siden ikke de to niveauer (`offeredLevels()` i `src/pictures.ts`), og et ark viser aldrig en pladsholder.

## Ordene med tegning (40)

Id'et er filnavnet: `art/<id>.svg`. Tegn tingen, ikke ordet; den skal være den samme på begge sprog.

| id | dansk | engelsk |
|---|---|---|
| cat | kat | cat |
| dog | hund | dog |
| fish | fisk | fish |
| sun | sol | sun |
| moon | måne | moon |
| house | hus | house |
| car | bil | car |
| bus | bus | bus |
| boat | båd | boat |
| ball | bold | ball |
| tree | træ | tree |
| cup | kop | cup |
| hat | hat | hat |
| sock | sok | sock |
| key | nøgle | key |
| bed | seng | bed |
| apple | æble | apple |
| duck | and | duck |
| pig | gris | pig |
| owl | ugle | owl |
| star | stjerne | star |
| book | bog | book |
| chair | stol | chair |
| lamp | lampe | lamp |
| bird | fugl | bird |
| mouse | mus | mouse |
| frog | frø | frog |
| snail | snegl | snail |
| cake | kage | cake |
| pear | pære | pear |
| banana | banan | banana |
| spoon | ske | spoon |
| cloud | sky | cloud |
| flower | blomst | flower |
| leaf | blad | leaf |
| heart | hjerte | heart |
| bell | klokke | bell |
| drum | tromme | drum |
| kite | drage | kite |
| crab | krabbe | crab |

Nogle ting har et nært navn, som barnet kunne skrive i stedet. Tegn dem, så kun ét ord passer, og som ledetråden beskriver dem:

- **hat**: en høj tryllehat (ikke en hue eller kasket).
- **cup / kop**: en kop med hank på en lille underkop (ikke et krus).
- **boat / båd**: en lille sejlbåd med ét sejl (ikke et stort skib).
- **sock / sok**: en kort sok (ikke en lang strømpe).
- **star / stjerne**: en stjerne med fem spidser.

## Stilregler

- `viewBox="0 0 100 100"` på `<svg>`, ingen `width`/`height`-krav.
- Sort streg: `stroke="#000"`, `stroke-width="3"` for omrids, `2` for detaljer. `stroke-linecap="round"` og `stroke-linejoin="round"` (sæt dem på `<svg>`).
- Fyld: kun `fill="#fff"` på selve silhuetten (så den dækker, hvad der ligger bagved) og `fill="#000"` på små detaljer (øjne, næsebor). Ellers `fill="none"`. Ingen andre farver, ingen grå, ingen gradienter, ingen store sorte flader.
- Kun elementerne `path`, `circle`, `ellipse`, `line`, `polyline`, `polygon` og `g`.
- I `path` kun absolutte kommandoer `M`, `L`, `C` og `Z` (ingen små bogstaver, ingen `A`, `Q`, `H`, `V`, `S`).
- Alle koordinater mellem 4 og 96, så stregen ikke rammer kanten.
- Under 6 KB pr. fil. Ingen tekst, billeder, `style`, `transform`, `href` eller scripts.
- Enkel og genkendelig ved 15 mm: én ting, set fra siden eller forfra, få detaljer, ingen baggrund, ingen kendte figurer eller mærker.

## Sådan lægges en tegning ind

1. Gem den som `art/<id>.svg`.
2. Kopiér filens indhold ordret ind i `src/art.ts` under samme id (build bundler kun `.ts`).
3. `npm test`: `test/art.test.ts` tjekker, at `src/art.ts` og `art/*.svg` er ens, at id'et står på listen, og at reglerne er overholdt (`check()` i `src/svg.ts` siger hvad der er galt).

Når alle 40 er der, viser siden Let og Mellem af sig selv. En ny eller ændret tegning ses i print før merge.

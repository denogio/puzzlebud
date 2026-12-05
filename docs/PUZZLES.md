# Katalog over opgavetyper

Status: **klar**, **i gang**, **planlagt** eller **idé**. Id'et er værktøjets navn i koden og i URL'en (`/maze/`). Det viste navn står i locale-filerne og kan være forskelligt på hvert sprog.

| Opgave | Id | Navn (da / en) | Status | Hvad gør den sværere |
|---|---|---|---|---|
| Labyrint | `maze` | Smutvej / Wayfinder | klar | større gitter, lange vildspor i stedet for korte blindgyder, store lommer bag de falske udgange, løkker, ting i sidegange, og på Ekspert og Mester målet inde i midten, så hånden på væggen ikke virker. Sværheden måles med flere strategier (forfra, baglæns, baglæns fra hjemmets dør, hånden på væggen fra indgangen og fra døren, tilfældig), og den nemmeste tæller |
| Ordsøgning | `word-search` | Ordjagt / Word Hunt | klar | større gitter, flere retninger (på skrå og baglæns), flere og længere ord, flere lokkeord, mere krydsning mellem ordene og fyld taget fra ordenes egne bogstaver. Sværheden måles som søgearbejde, og den sværeste af flere kandidater beholdes. Tre temaer på dansk og engelsk |
| Kryds og tværs | `crossword` | Kryds og tværs / Crossword | klar | fem niveauer fra Let til Ekspert. Billedledetråde (40 SVG-tegninger fra Antigravity) på Let og Mellem, tekstledetråde derefter, større gitter. En ledetråd røber aldrig sit eget eller et andet ord på arket, og intet ord står inde i et andet. Ordlisten og ledetrådene er godkendt af ejeren på dansk og engelsk |
| Prik til prik | `dot-to-dot` | | planlagt (næste; ejeren vælger navn, motiver og start) | flere prikker, tal over 20, tællen i spring (2, 5, 10), bogstaver |
| Find fem fejl | `spot-the-difference` | | planlagt | mindre forskelle, flere forskelle, forskelle i farve og form |

## Flere forslag

| Opgave | Til hvem | Idé |
|---|---|---|
| Sudoku for børn | 5 år og op | 4×4 med figurer, så 6×6 og 9×9 med tal |
| Find makkeren | 3 til 5 år | træk en streg mellem ting, der hører sammen |
| Skyggespil | 3 til 6 år | find den skygge, der passer til figuren |
| Mal efter tal | 4 til 8 år | felter med tal, en farvenøgle, en figur der kommer frem |
| Mønstre | 4 til 7 år | hvad kommer der næst i rækken af figurer |
| Tælleark | 3 til 6 år | tæl tingene og sæt ring om tallet |
| Talrækker | 6 til 10 år | find reglen og skriv det næste tal |
| Rebus | 7 år og op | billeder og bogstaver, der danner et ord |
| Hemmelig kode | 7 år og op | bogstaver byttet med figurer, find beskeden |
| Nonogram (billedgåde) | 8 år og op | sorte felter ud fra tal i kanten, et billede kommer frem |
| Spor efter | 3 til 5 år | prikkede linjer og bogstaver, der skal tegnes efter |
| Spejltegning | 5 til 9 år | tegn den anden halvdel af en figur |
| Ordstige | 8 år og op | skift ét bogstav ad gangen fra et ord til et andet |
| Hvem passer ikke ind | 4 til 7 år | find den ene ting, der ikke hører til gruppen |

Rækkefølgen for de næste værktøjer står i `docs/PLAN.md`: Prik til prik, Find fem fejl og derefter hjemmesiden i `web/`.

Print, PDF og PNG skal være rent sort-hvide i alle værktøjer. Skærmen må have farver, men indhold og layout skal være det samme som i print (beslutning 10 i `docs/DECISIONS.md`). Labyrinten og Kryds og tværs er det allerede. Ordjagt bliver det med PR #13 (åben).

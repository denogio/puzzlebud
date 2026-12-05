# Plan

Opdateres efter hver milepæl.

## Fase 1: Smutvej (i gang)

- [x] Repo-struktur: `packages/core`, `packages/design`, `tools/smutvej`, `scripts`, `docs`
- [x] Motoren omskrevet: Growing Tree, de bedste af mange kandidater, afskårne falske udgange, løkker på ekspert, målt sværhedsgrad
- [x] Fem niveauer fra 4 år til ekspert, med tests der viser, at de bliver sværere
- [x] "Saml på vejen": på ruten som hjælp (niveau 1 og 2), i sidegange som omveje (niveau 3 til 5), lokkeduer i andre blindgyder, sværhedsgraden målt på hele turen
- [x] Design: Werkstatt med paletten "Cheer Up Emo Kid" (Hallmark)
- [x] Print, PDF og PNG fra samme tegning; facit; arkkoder
- [x] `npm run build`: én selvstændig HTML-fil pr. værktøj
- [x] `wrangler.jsonc` til `puzzlebud.hojgaard.workers.dev`
- [ ] Første deploy (kræver `npx wrangler login` hos ejeren)
- [ ] Test af print på en rigtig printer i sort-hvid

## Fase 2: fælles skabelon

Flyt det, alle værktøjer har brug for, ind i `packages/core`:

- arket (A4, sidehoved med titel og navnelinje, sidefod med kode og adresse)
- print, PDF og PNG
- arkkoder med niveau
- URL-tilstand (`#ark=...`)
- skærmens layout (arket i midten, indstillinger i siden)

Mål: et nyt værktøj skriver kun sin motor, sine niveauer og sin tegning.

## Fase 3: flere værktøjer

I denne rækkefølge, hvert i sin egen `tools/<navn>/`:

1. Find ord
2. Prik til prik
3. Krydsord
4. Find fem fejl

Et værktøj er færdigt, når det har en motor med tests, mindst tre niveauer, print, PDF og facit, en `tool.json`, en README og en opdateret status i `docs/PUZZLES.md`.

## Fase 4: hjemmesiden

`web/` bliver forsiden, der viser værktøjerne ud fra deres `tool.json`. Indtil da er forsiden Smutvej.

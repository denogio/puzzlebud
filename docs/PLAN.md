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
- [x] Første deploy, 2026-12-05: `main` (e387939) på https://puzzlebud.hojgaard.workers.dev
- [ ] Test af print på en rigtig printer i sort-hvid

## Fase 2: fælles skabelon (færdig)

Flyt det, alle værktøjer har brug for, ind i `packages/core`:

- [x] arket (A4, sidehoved med titel og navnelinje, sidefod med kode og adresse): `core/src/sheet.js`
- [x] print, PDF og PNG, og facit som et ark for sig: `core/src/app.js`, `core/src/pdf.js`
- [x] arkkoder med værktøj, niveau og seed: `core/src/code.js`
- [x] URL-tilstand (`#ark=...`): `core/src/url.js`
- [x] skærmens layout (arket i midten, indstillinger i siden, mobilrækkefølge): `core/ui/`
- [x] skrifter lokalt: Jost og Karla i `packages/design/fonts` (OFL), bygget ind i hver HTML-fil, og arket tegnes først, når de er indlæst
- [x] build finder alle `tools/*/tool.json` og laver én selvstændig HTML-fil pr. værktøj, der virker offline. Den fejler, hvis en fil henter noget fra nettet
- [x] Smutvej bruger det fælles. En regressionstest låser motorens output og tegningen for faste koder på alle fem niveauer
- [x] "Sådan laver du et nyt værktøj" i `docs/ARCHITECTURE.md`, med eksemplet `packages/core/test/fixtures/taelle`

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

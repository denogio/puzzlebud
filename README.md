# PuzzleBud

Opgaveark til børn i flere sværhedsgrader, mest til print: labyrinter, ordsøgning, prik til prik, krydsord og flere.

Første værktøj: **Smutvej**, labyrinter fra 4 år til ekspert (`tools/smutvej/`).

## Kom i gang

```
npm run dev      # http://localhost:5173/tools/smutvej/
npm test         # motorer og fælles kode
npm run build    # dist/smutvej.html (virker offline) og dist/site/
npm run deploy   # bygger og deployer til puzzlebud.hojgaard.workers.dev
```

Node 20 eller nyere. Ingen afhængigheder; `deploy` henter wrangler med npx og kræver `npx wrangler login` første gang.

## Læs mere

- `docs/VISION.md`: hvem det er til, og hvad der gør et godt ark
- `docs/PLAN.md`: faserne og det næste skridt
- `docs/PUZZLES.md`: kataloget over opgavetyper
- `docs/ARCHITECTURE.md`: hvordan et værktøj er bygget

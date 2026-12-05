# PuzzleBud

Opgaveark til børn i flere sværhedsgrader, mest til print: labyrinter, ordsøgning, prik til prik, krydsord og flere.

Første værktøj: labyrinten, **Smutvej** på dansk og **Wayfinder** på engelsk, i seks sværhedsgrader fra Let til Mester (`tools/maze/`). Siderne findes på dansk og engelsk.

## Kom i gang

```
npm run dev      # http://localhost:5173/tools/maze/ (?lang=da eller ?lang=en)
npm test         # typetjek (tsc, strict) og tests af motorer og fælles kode
npm run build    # dist/maze.html (virker offline, alle sprog) og dist/site/
npm run deploy   # bygger og deployer til puzzlebud.hojgaard.workers.dev
```

Node 24 eller nyere (Node fjerner selv TypeScript-typerne). Kør `npm ci` én gang: den eneste afhængighed er `typescript` til typetjek. `deploy` henter wrangler med npx og kræver `npx wrangler login` første gang.

## Læs mere

- `docs/VISION.md`: hvem det er til, og hvad der gør et godt ark
- `docs/PLAN.md`: faserne og det næste skridt
- `docs/PUZZLES.md`: kataloget over opgavetyper
- `docs/ARCHITECTURE.md`: hvordan et værktøj er bygget
- `docs/DECISIONS.md`: ejerens beslutninger og hvorfor

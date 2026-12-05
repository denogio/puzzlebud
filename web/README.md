# web

Her kommer PuzzleBuds forside (fase 4 i `docs/PLAN.md`). Den skal vise værktøjerne ud fra hvert værktøjs `tool.json` og `locales/*.json` og bygges med designsystemet i `packages/design/`. Frameworket vælges i fase 4, og Astro er første kandidat (`docs/DECISIONS.md`).

Indtil da gør `scripts/build.ts` labyrinten til forsiden i `dist/site/index.html`.

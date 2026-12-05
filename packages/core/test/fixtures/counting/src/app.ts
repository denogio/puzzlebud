// The whole browser side of a tool: its definition. Page, rail, URL,
// language, print, PDF and PNG come from packages/core.
import { startTool } from '../../../../src/app.ts';
import { CODE } from './code.ts';
import { generate } from './engine.ts';
import { LEVELS } from './levels.ts';
import { drawSheet } from './sheet.ts';
import type { CountingSheet } from './code.ts';
import type { Counting } from './engine.ts';

startTool<CountingSheet, Counting>({
  code: CODE,
  levels: LEVELS,
  defaultLevel: 'easy',
  defaults: {},
  generate: (sheet) => generate(sheet.level, sheet.seed),
  draw: (ctx, w, h, { sheet, ...o }) => drawSheet(ctx, w, h, { ...o, level: sheet.level }),
  stats: [{ label: 'stat.dots', lead: true, value: (p) => p.boxes.reduce((n, b) => n + b.n, 0) }],
  intro: (app) => app.t('sheet.intro')
});

// The whole browser side of a tool: its definition. Page, rail, URL,
// print, PDF and PNG come from packages/core.
import { startTool } from '../../../../src/app.js';
import { CODE } from './code.js';
import { generate } from './engine.js';
import { LEVELS } from './levels.js';
import { drawSheet } from './sheet.js';

startTool({
  name: 'Tælleark',
  code: CODE,
  levels: LEVELS,
  defaultLevel: 'let',
  generate: (sheet) => generate(sheet.level, sheet.seed),
  draw: (ctx, w, h, { sheet, ...o }) => drawSheet(ctx, w, h, { ...o, level: sheet.level }),
  stats: [{ label: 'Prikker i alt', lead: true, value: (p) => p.boxes.reduce((t, b) => t + b.n, 0) }],
  intro: () => 'Tæl prikkerne i hver kasse.'
});

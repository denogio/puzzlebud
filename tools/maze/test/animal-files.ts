// The animal drawings on disk (tools/maze/art/animals/<id>.svg and
// <id>-baby.svg) and the module tools/maze/src/animals.ts made from them.

import { readFileSync, readdirSync } from 'node:fs';

export const ART_DIR = new URL('../art/animals/', import.meta.url);

/** Every drawing file, by name without .svg (fox, fox-baby, …), sorted. */
export function animalFiles(): Record<string, string> {
  const files: Record<string, string> = {};
  for (const name of readdirSync(ART_DIR).filter((f) => f.endsWith('.svg')).sort()) {
    files[name.slice(0, -4)] = readFileSync(new URL(name, ART_DIR), 'utf8');
  }
  return files;
}

/** The text of src/animals.ts for the drawings on disk. */
export function animalsModule(): string {
  const lines = Object.entries(animalFiles()).map(([id, svg]) => `  ${JSON.stringify(id)}: ${JSON.stringify(svg)}`);
  return [
    '// The animal drawings, one SVG per animal and one per young, from',
    '// tools/maze/art/animals/*.svg. Made by  node tools/maze/scripts/animals.ts',
    '// and not to be edited by hand: change the SVG file and run the script.',
    '// Drawn on the canvas by src/svg.ts (see drawAnimal in src/art.ts).',
    '',
    'export const ANIMAL_SVG: Record<string, string> = {',
    lines.join(',\n'),
    '};',
    ''
  ].join('\n');
}

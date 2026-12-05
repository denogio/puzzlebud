// Writes tools/maze/src/animals.ts from the drawings in tools/maze/art/animals/,
// so the build inlines them into the one HTML file (nothing is loaded at run
// time). Run it after changing a drawing; the tests fail while the two differ.
//   node tools/maze/scripts/animals.ts

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { animalsModule } from '../test/animal-files.ts';

const out = fileURLToPath(new URL('../src/animals.ts', import.meta.url));
writeFileSync(out, animalsModule());
console.log(`wrote ${out}`);

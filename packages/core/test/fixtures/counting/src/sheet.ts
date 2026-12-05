// The drawing: only the body and the task. The header, name line, footer,
// code and address come from the shared frame.
import { drawSheetFrame, box, font } from '../../../../src/sheet.ts';

export function drawSheet(c, width, height, { puzzle, level, code, pal, print, showSolution }) {
  return drawSheetFrame(c, width, height, {
    pal, title: 'Tæl prikkerne', subtitle: 'Skriv tallet i hjørnet af hver kasse.',
    info: `${level.name}, ${level.age}`, code, facit: !!(showSolution && print)
  }, {
    body({ U, m, innerW, top, bottom }) {
      const n = puzzle.boxes.length, gap = U(60);
      const s = Math.min((innerW - (n - 1) * gap) / n, bottom - top);
      puzzle.boxes.forEach((b, i) => {
        const x = m + i * (s + gap), y = top + (bottom - top - s) / 2;
        box(c, x, y, s, s, pal.sheet, pal.ink, U(4));
        c.fillStyle = pal.ink;
        for (const d of b.dots) { c.beginPath(); c.arc(x + d.x * s, y + d.y * s, U(18), 0, Math.PI * 2); c.fill(); }
        if (showSolution) {
          c.fillStyle = pal.solution;
          c.font = font(700, U(60), pal.display);
          c.fillText(String(b.n), x + U(16), y + s - U(16));
        }
      });
    },
    footer({ U, m, fy }) {
      c.textAlign = 'left';
      c.fillStyle = pal.ink;
      c.font = font(700, U(52), pal.display);
      c.fillText('HVOR MANGE PRIKKER?', m, fy);
    }
  });
}

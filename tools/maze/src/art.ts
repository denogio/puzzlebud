// Maze illustrations: the animals, the hiding places and the clue items,
// drawn as vector paths on a 2D canvas so they stay sharp at any print size.
// Moved unchanged from the first version (legacy/eventyrlabyrint-v1.html);
// these drawings are the sheet's own artwork and keep their own colours.
//
// Every function takes a CanvasRenderingContext2D first and draws centred on
// (cx, cy) at size s (or radius r).

export function drawRoundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

export function drawPineTree(c: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
  c.save();
  c.translate(cx, cy);
  // Stamme
  c.fillStyle = '#6b4423';
  c.fillRect(-s * 0.12, s * 0.25, s * 0.24, s * 0.35);
  // Tre lag gran
  c.fillStyle = '#2d6a4f';
  for (let i = 0; i < 3; i++) {
    const yTop = -s * 0.65 + i * s * 0.26;
    const halfW = s * (0.3 + i * 0.14);
    c.beginPath();
    c.moveTo(0, yTop);
    c.lineTo(halfW, yTop + s * 0.38);
    c.lineTo(-halfW, yTop + s * 0.38);
    c.closePath();
    c.fill();
  }
  // Sne-top
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(0, -s * 0.65);
  c.lineTo(s * 0.15, -s * 0.45);
  c.lineTo(0, -s * 0.49);
  c.lineTo(-s * 0.15, -s * 0.45);
  c.closePath();
  c.fill();
  c.restore();
}

export function drawAnimal(c: CanvasRenderingContext2D, type: string, cx: number, cy: number, size: number, isBaby?: boolean): void {
  c.save();
  c.translate(cx, cy);
  const s = isBaby ? size * 0.78 : size;

  if (type === 'fox') {
    // Hale
    c.fillStyle = '#d96b27';
    c.beginPath();
    c.ellipse(-s * 0.42, s * 0.16, s * 0.34, s * 0.16, -0.35, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(-s * 0.66, s * 0.06, s * 0.12, 0, Math.PI * 2);
    c.fill();

    // Krop
    c.fillStyle = '#e07a32';
    c.beginPath();
    c.ellipse(0, s * 0.2, s * 0.32, s * 0.24, 0, 0, Math.PI * 2);
    c.fill();
    // Hvid brystplet
    c.fillStyle = '#fff8f0';
    c.beginPath();
    c.ellipse(s * 0.06, s * 0.22, s * 0.14, s * 0.15, 0, 0, Math.PI * 2);
    c.fill();

    // Ører
    c.fillStyle = '#c85a17';
    c.beginPath();
    c.moveTo(-s * 0.24, -s * 0.14);
    c.lineTo(-s * 0.32, -s * 0.48);
    c.lineTo(-s * 0.04, -s * 0.26);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(s * 0.24, -s * 0.14);
    c.lineTo(s * 0.32, -s * 0.48);
    c.lineTo(s * 0.04, -s * 0.26);
    c.closePath();
    c.fill();

    // Hoved
    c.fillStyle = '#e07a32';
    c.beginPath();
    c.arc(0, -s * 0.1, s * 0.28, 0, Math.PI * 2);
    c.fill();

    // Hvide kinder
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(-s * 0.13, -s * 0.02, s * 0.13, 0, Math.PI * 2);
    c.arc(s * 0.13, -s * 0.02, s * 0.13, 0, Math.PI * 2);
    c.fill();

    // Øjne & snude
    c.fillStyle = '#1f2933';
    c.beginPath();
    c.arc(-s * 0.1, -s * 0.12, s * 0.042, 0, Math.PI * 2);
    c.arc(s * 0.1, -s * 0.12, s * 0.042, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(0, 0, s * 0.055, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'cat') {
    // Hale
    c.strokeStyle = '#d49a6a';
    c.lineWidth = Math.max(2, s * 0.12);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-s * 0.26, s * 0.22);
    c.quadraticCurveTo(-s * 0.58, s * 0.12, -s * 0.46, -s * 0.16);
    c.stroke();

    // Krop
    c.fillStyle = '#e5b887';
    c.beginPath();
    c.ellipse(0, s * 0.2, s * 0.3, s * 0.24, 0, 0, Math.PI * 2);
    c.fill();

    // Ører
    c.fillStyle = '#d49a6a';
    c.beginPath();
    c.moveTo(-s * 0.24, -s * 0.16);
    c.lineTo(-s * 0.28, -s * 0.46);
    c.lineTo(-s * 0.04, -s * 0.28);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(s * 0.24, -s * 0.16);
    c.lineTo(s * 0.28, -s * 0.46);
    c.lineTo(s * 0.04, -s * 0.28);
    c.closePath();
    c.fill();

    // Hoved
    c.fillStyle = '#e5b887';
    c.beginPath();
    c.arc(0, -s * 0.1, s * 0.27, 0, Math.PI * 2);
    c.fill();

    // Øjne & lyserød næse
    c.fillStyle = '#1f2933';
    c.beginPath();
    c.arc(-s * 0.1, -s * 0.12, s * 0.042, 0, Math.PI * 2);
    c.arc(s * 0.1, -s * 0.12, s * 0.042, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#e07a9a';
    c.beginPath();
    c.arc(0, -s * 0.03, s * 0.045, 0, Math.PI * 2);
    c.fill();

    // Knurhår
    c.strokeStyle = '#6b4f3a';
    c.lineWidth = Math.max(1, s * 0.025);
    c.beginPath();
    c.moveTo(-s * 0.14, -s * 0.02);
    c.lineTo(-s * 0.34, -s * 0.06);
    c.moveTo(-s * 0.14, s * 0.02);
    c.lineTo(-s * 0.34, s * 0.05);
    c.moveTo(s * 0.14, -s * 0.02);
    c.lineTo(s * 0.34, -s * 0.06);
    c.moveTo(s * 0.14, s * 0.02);
    c.lineTo(s * 0.34, s * 0.05);
    c.stroke();
  } else if (type === 'owl') {
    // Ugle
    c.fillStyle = '#7c5c43';
    c.beginPath();
    c.ellipse(0, s * 0.06, s * 0.32, s * 0.38, 0, 0, Math.PI * 2);
    c.fill();

    // Mave
    c.fillStyle = '#efe4d4';
    c.beginPath();
    c.ellipse(0, s * 0.16, s * 0.2, s * 0.22, 0, 0, Math.PI * 2);
    c.fill();

    // Øreduske
    c.fillStyle = '#5c402c';
    c.beginPath();
    c.moveTo(-s * 0.24, -s * 0.22);
    c.lineTo(-s * 0.32, -s * 0.44);
    c.lineTo(-s * 0.08, -s * 0.3);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(s * 0.24, -s * 0.22);
    c.lineTo(s * 0.32, -s * 0.44);
    c.lineTo(s * 0.08, -s * 0.3);
    c.closePath();
    c.fill();

    // Store øjne
    c.fillStyle = '#fef3c7';
    c.beginPath();
    c.arc(-s * 0.12, -s * 0.1, s * 0.12, 0, Math.PI * 2);
    c.arc(s * 0.12, -s * 0.1, s * 0.12, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#1f2933';
    c.beginPath();
    c.arc(-s * 0.12, -s * 0.1, s * 0.055, 0, Math.PI * 2);
    c.arc(s * 0.12, -s * 0.1, s * 0.055, 0, Math.PI * 2);
    c.fill();

    // Næb
    c.fillStyle = '#f59e0b';
    c.beginPath();
    c.moveTo(0, -s * 0.06);
    c.lineTo(s * 0.07, s * 0.04);
    c.lineTo(-s * 0.07, s * 0.04);
    c.closePath();
    c.fill();
  } else if (type === 'hedgehog') {
    // Pigge (mørkebrun ryg)
    c.fillStyle = '#5c4033';
    c.beginPath();
    c.arc(-s * 0.05, s * 0.06, s * 0.38, Math.PI * 0.9, Math.PI * 2.1);
    c.fill();
    // Små pig-takker
    for (let a = -2.4; a <= -0.3; a += 0.35) {
      c.beginPath();
      c.moveTo(-s * 0.05 + Math.cos(a) * s * 0.32, s * 0.06 + Math.sin(a) * s * 0.32);
      c.lineTo(-s * 0.05 + Math.cos(a) * s * 0.48, s * 0.06 + Math.sin(a) * s * 0.48);
      c.lineTo(-s * 0.05 + Math.cos(a + 0.2) * s * 0.32, s * 0.06 + Math.sin(a + 0.2) * s * 0.32);
      c.fill();
    }
    // Lys krop/snude
    c.fillStyle = '#e6ccb2';
    c.beginPath();
    c.ellipse(s * 0.14, s * 0.12, s * 0.28, s * 0.2, 0.1, 0, Math.PI * 2);
    c.fill();
    // Øre
    c.fillStyle = '#ddb892';
    c.beginPath();
    c.arc(s * 0.04, -s * 0.04, s * 0.08, 0, Math.PI * 2);
    c.fill();
    // Øje & snude
    c.fillStyle = '#1f2933';
    c.beginPath();
    c.arc(s * 0.22, s * 0.06, s * 0.042, 0, Math.PI * 2);
    c.arc(s * 0.42, s * 0.12, s * 0.055, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'squirrel') {
    // Stor busket hale
    c.fillStyle = '#b45309';
    c.beginPath();
    c.ellipse(-s * 0.32, -s * 0.02, s * 0.22, s * 0.38, -0.35, 0, Math.PI * 2);
    c.fill();
    // Krop
    c.fillStyle = '#c2410c';
    c.beginPath();
    c.ellipse(s * 0.04, s * 0.18, s * 0.24, s * 0.26, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fef3c7';
    c.beginPath();
    c.ellipse(s * 0.12, s * 0.2, s * 0.12, s * 0.16, 0, 0, Math.PI * 2);
    c.fill();
    // Ører
    c.fillStyle = '#9a3412';
    c.beginPath();
    c.arc(-s * 0.04, -s * 0.3, s * 0.09, 0, Math.PI * 2);
    c.arc(s * 0.18, -s * 0.3, s * 0.09, 0, Math.PI * 2);
    c.fill();
    // Hoved
    c.fillStyle = '#c2410c';
    c.beginPath();
    c.arc(s * 0.08, -s * 0.12, s * 0.22, 0, Math.PI * 2);
    c.fill();
    // Øjne & snude
    c.fillStyle = '#1f2933';
    c.beginPath();
    c.arc(s * 0.02, -s * 0.14, s * 0.04, 0, Math.PI * 2);
    c.arc(s * 0.2, -s * 0.14, s * 0.04, 0, Math.PI * 2);
    c.arc(s * 0.14, -s * 0.05, s * 0.042, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'wolf') {
    // Hale
    c.fillStyle = '#64748b';
    c.beginPath();
    c.ellipse(-s * 0.4, s * 0.18, s * 0.3, s * 0.14, -0.3, 0, Math.PI * 2);
    c.fill();
    // Krop
    c.fillStyle = '#475569';
    c.beginPath();
    c.ellipse(0, s * 0.2, s * 0.3, s * 0.24, 0, 0, Math.PI * 2);
    c.fill();
    // Ører
    c.fillStyle = '#334155';
    c.beginPath();
    c.moveTo(-s * 0.24, -s * 0.14);
    c.lineTo(-s * 0.3, -s * 0.48);
    c.lineTo(-s * 0.04, -s * 0.26);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(s * 0.24, -s * 0.14);
    c.lineTo(s * 0.3, -s * 0.48);
    c.lineTo(s * 0.04, -s * 0.26);
    c.closePath();
    c.fill();
    // Hoved
    c.fillStyle = '#64748b';
    c.beginPath();
    c.arc(0, -s * 0.1, s * 0.28, 0, Math.PI * 2);
    c.fill();
    // Lys maske
    c.fillStyle = '#e2e8f0';
    c.beginPath();
    c.arc(-s * 0.12, -s * 0.02, s * 0.13, 0, Math.PI * 2);
    c.arc(s * 0.12, -s * 0.02, s * 0.13, 0, Math.PI * 2);
    c.fill();
    // Øjne & snude
    c.fillStyle = '#f59e0b';
    c.beginPath();
    c.arc(-s * 0.1, -s * 0.12, s * 0.048, 0, Math.PI * 2);
    c.arc(s * 0.1, -s * 0.12, s * 0.048, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.arc(-s * 0.1, -s * 0.12, s * 0.024, 0, Math.PI * 2);
    c.arc(s * 0.1, -s * 0.12, s * 0.024, 0, Math.PI * 2);
    c.arc(0, 0, s * 0.055, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'otter') {
    // Hale
    c.fillStyle = '#785138';
    c.beginPath();
    c.ellipse(-s * 0.36, s * 0.24, s * 0.32, s * 0.12, 0.2, 0, Math.PI * 2);
    c.fill();
    // Krop
    c.fillStyle = '#8b5e3c';
    c.beginPath();
    c.ellipse(0, s * 0.16, s * 0.28, s * 0.26, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#e6ccb2';
    c.beginPath();
    c.ellipse(0, s * 0.18, s * 0.16, s * 0.18, 0, 0, Math.PI * 2);
    c.fill();
    // Små runde ører
    c.fillStyle = '#6f4a2e';
    c.beginPath();
    c.arc(-s * 0.22, -s * 0.22, s * 0.08, 0, Math.PI * 2);
    c.arc(s * 0.22, -s * 0.22, s * 0.08, 0, Math.PI * 2);
    c.fill();
    // Hoved
    c.fillStyle = '#8b5e3c';
    c.beginPath();
    c.arc(0, -s * 0.1, s * 0.26, 0, Math.PI * 2);
    c.fill();
    // Lys snude
    c.fillStyle = '#f3e5d8';
    c.beginPath();
    c.ellipse(0, -s * 0.02, s * 0.16, s * 0.11, 0, 0, Math.PI * 2);
    c.fill();
    // Øjne & næse
    c.fillStyle = '#1f2933';
    c.beginPath();
    c.arc(-s * 0.1, -s * 0.14, s * 0.04, 0, Math.PI * 2);
    c.arc(s * 0.1, -s * 0.14, s * 0.04, 0, Math.PI * 2);
    c.arc(0, -s * 0.05, s * 0.055, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'rabbit') {
    // Lyserød kanin (Nino & kanin-mor)
    c.fillStyle = '#f472b6';
    // Lange ører
    c.beginPath();
    c.ellipse(-s * 0.12, -s * 0.42, s * 0.08, s * 0.26, -0.12, 0, Math.PI * 2);
    c.ellipse(s * 0.12, -s * 0.42, s * 0.08, s * 0.26, 0.12, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fce7f3';
    c.beginPath();
    c.ellipse(-s * 0.12, -s * 0.42, s * 0.04, s * 0.18, -0.12, 0, Math.PI * 2);
    c.ellipse(s * 0.12, -s * 0.42, s * 0.04, s * 0.18, 0.12, 0, Math.PI * 2);
    c.fill();
    // Krop
    c.fillStyle = '#f9a8d4';
    c.beginPath();
    c.ellipse(0, s * 0.2, s * 0.28, s * 0.24, 0, 0, Math.PI * 2);
    c.fill();
    // Hoved
    c.beginPath();
    c.arc(0, -s * 0.08, s * 0.25, 0, Math.PI * 2);
    c.fill();
    // Øjne & lyserød næse
    c.fillStyle = '#1f2933';
    c.beginPath();
    c.arc(-s * 0.1, -s * 0.1, s * 0.04, 0, Math.PI * 2);
    c.arc(s * 0.1, -s * 0.1, s * 0.04, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#db2777';
    c.beginPath();
    c.arc(0, -s * 0.02, s * 0.045, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'panda') {
    // Panda: hvid krop, sorte skuldre/ben, sorte runde ører & øjenpletter
    c.fillStyle = '#1f2937';
    c.beginPath();
    c.ellipse(-s * 0.2, s * 0.22, s * 0.14, s * 0.2, 0.2, 0, Math.PI * 2);
    c.ellipse(s * 0.2, s * 0.22, s * 0.14, s * 0.2, -0.2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#1f2937';
    c.lineWidth = Math.max(1.2, s * 0.03);
    c.beginPath();
    c.ellipse(0, s * 0.2, s * 0.24, s * 0.22, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Sorte ører
    c.fillStyle = '#1f2937';
    c.beginPath();
    c.arc(-s * 0.22, -s * 0.28, s * 0.11, 0, Math.PI * 2);
    c.arc(s * 0.22, -s * 0.28, s * 0.11, 0, Math.PI * 2);
    c.fill();
    // Hvidt hoved
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(0, -s * 0.08, s * 0.28, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Sorte øjenpletter
    c.fillStyle = '#1f2937';
    c.beginPath();
    c.ellipse(-s * 0.11, -s * 0.1, s * 0.09, s * 0.07, -0.25, 0, Math.PI * 2);
    c.ellipse(s * 0.11, -s * 0.1, s * 0.09, s * 0.07, 0.25, 0, Math.PI * 2);
    c.fill();
    // Øjne & snude
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(-s * 0.1, -s * 0.11, s * 0.028, 0, Math.PI * 2);
    c.arc(s * 0.1, -s * 0.11, s * 0.028, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#1f2937';
    c.beginPath();
    c.ellipse(0, 0, s * 0.06, s * 0.04, 0, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'koala') {
    // Koala: store lodne runde ører, grå pels og stor sort oval næse
    c.fillStyle = '#94a3b8';
    c.beginPath();
    c.ellipse(0, s * 0.22, s * 0.28, s * 0.22, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#e2e8f0';
    c.beginPath();
    c.ellipse(0, s * 0.24, s * 0.15, s * 0.15, 0, 0, Math.PI * 2);
    c.fill();
    // Store ører
    c.fillStyle = '#94a3b8';
    c.beginPath();
    c.arc(-s * 0.28, -s * 0.14, s * 0.16, 0, Math.PI * 2);
    c.arc(s * 0.28, -s * 0.14, s * 0.16, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#f1f5f9';
    c.beginPath();
    c.arc(-s * 0.28, -s * 0.14, s * 0.09, 0, Math.PI * 2);
    c.arc(s * 0.28, -s * 0.14, s * 0.09, 0, Math.PI * 2);
    c.fill();
    // Hoved
    c.fillStyle = '#94a3b8';
    c.beginPath();
    c.arc(0, -s * 0.08, s * 0.26, 0, Math.PI * 2);
    c.fill();
    // Øjne & karakteristisk stor sort næse
    c.fillStyle = '#1f2933';
    c.beginPath();
    c.arc(-s * 0.11, -s * 0.11, s * 0.038, 0, Math.PI * 2);
    c.arc(s * 0.11, -s * 0.11, s * 0.038, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(0, -s * 0.02, s * 0.075, s * 0.11, 0, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'lion') {
    // Løve: gylden pels, varm manke (større på voksen)
    c.fillStyle = '#eab308';
    c.beginPath();
    c.ellipse(0, s * 0.22, s * 0.3, s * 0.22, 0, 0, Math.PI * 2);
    c.fill();
    // Manke (varm brun/orange krans)
    c.fillStyle = '#b45309';
    c.beginPath();
    c.arc(0, -s * 0.08, isBaby ? s * 0.3 : s * 0.36, 0, Math.PI * 2);
    c.fill();
    // Runde ører
    c.fillStyle = '#d97706';
    c.beginPath();
    c.arc(-s * 0.22, -s * 0.28, s * 0.09, 0, Math.PI * 2);
    c.arc(s * 0.22, -s * 0.28, s * 0.09, 0, Math.PI * 2);
    c.fill();
    // Ansigt
    c.fillStyle = '#facc15';
    c.beginPath();
    c.arc(0, -s * 0.08, s * 0.24, 0, Math.PI * 2);
    c.fill();
    // Lys snude
    c.fillStyle = '#fef9c3';
    c.beginPath();
    c.ellipse(0, 0, s * 0.12, s * 0.09, 0, 0, Math.PI * 2);
    c.fill();
    // Øjne & trekantet næse
    c.fillStyle = '#1f2933';
    c.beginPath();
    c.arc(-s * 0.09, -s * 0.12, s * 0.038, 0, Math.PI * 2);
    c.arc(s * 0.09, -s * 0.12, s * 0.038, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#78350f';
    c.beginPath();
    c.moveTo(-s * 0.06, -s * 0.04);
    c.lineTo(s * 0.06, -s * 0.04);
    c.lineTo(0, s * 0.03);
    c.closePath();
    c.fill();
  } else if (type === 'penguin') {
    // Pingvin: sort ryg/luffer, hvid mave, orange næb og fødder
    c.fillStyle = '#f97316';
    c.beginPath();
    c.ellipse(-s * 0.12, s * 0.42, s * 0.11, s * 0.06, 0, 0, Math.PI * 2);
    c.ellipse(s * 0.12, s * 0.42, s * 0.11, s * 0.06, 0, 0, Math.PI * 2);
    c.fill();
    // Krop
    c.fillStyle = '#1e293b';
    c.beginPath();
    c.ellipse(0, s * 0.06, s * 0.3, s * 0.38, 0, 0, Math.PI * 2);
    c.fill();
    // Luffer
    c.beginPath();
    c.ellipse(-s * 0.3, s * 0.1, s * 0.08, s * 0.22, 0.25, 0, Math.PI * 2);
    c.ellipse(s * 0.3, s * 0.1, s * 0.08, s * 0.22, -0.25, 0, Math.PI * 2);
    c.fill();
    // Hvid mave & kinder
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(0, s * 0.14, s * 0.2, s * 0.26, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(-s * 0.08, -s * 0.12, s * 0.1, 0, Math.PI * 2);
    c.arc(s * 0.08, -s * 0.12, s * 0.1, 0, Math.PI * 2);
    c.fill();
    // Øjne & orange næb
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.arc(-s * 0.09, -s * 0.14, s * 0.038, 0, Math.PI * 2);
    c.arc(s * 0.09, -s * 0.14, s * 0.038, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#f97316';
    c.beginPath();
    c.moveTo(-s * 0.08, -s * 0.08);
    c.lineTo(s * 0.08, -s * 0.08);
    c.lineTo(0, s * 0.04);
    c.closePath();
    c.fill();
  } else if (type === 'elephant') {
    // Elefant: store bløde ører, grå krop og buet snabel
    c.fillStyle = '#64748b';
    c.beginPath();
    c.ellipse(-s * 0.3, -s * 0.06, s * 0.18, s * 0.24, -0.15, 0, Math.PI * 2);
    c.ellipse(s * 0.3, -s * 0.06, s * 0.18, s * 0.24, 0.15, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#cbd5e1';
    c.beginPath();
    c.ellipse(-s * 0.3, -s * 0.06, s * 0.1, s * 0.15, -0.15, 0, Math.PI * 2);
    c.ellipse(s * 0.3, -s * 0.06, s * 0.1, s * 0.15, 0.15, 0, Math.PI * 2);
    c.fill();
    // Krop
    c.fillStyle = '#94a3b8';
    c.beginPath();
    c.ellipse(0, s * 0.22, s * 0.28, s * 0.22, 0, 0, Math.PI * 2);
    c.fill();
    // Hoved
    c.beginPath();
    c.arc(0, -s * 0.08, s * 0.26, 0, Math.PI * 2);
    c.fill();
    // Snabel
    c.strokeStyle = '#94a3b8';
    c.lineWidth = Math.max(3, s * 0.12);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -s * 0.02);
    c.quadraticCurveTo(0, s * 0.24, s * 0.18, s * 0.22);
    c.stroke();
    // Øjne
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.arc(-s * 0.1, -s * 0.12, s * 0.038, 0, Math.PI * 2);
    c.arc(s * 0.1, -s * 0.12, s * 0.038, 0, Math.PI * 2);
    c.fill();
  } else {
    // Dovendyr (sloth): brun pels, lys ansigtsmaske og mørke øjenstriber
    c.fillStyle = '#785a46';
    c.beginPath();
    c.ellipse(0, s * 0.2, s * 0.3, s * 0.24, 0, 0, Math.PI * 2);
    c.fill();
    // Hoved
    c.beginPath();
    c.arc(0, -s * 0.08, s * 0.28, 0, Math.PI * 2);
    c.fill();
    // Lys maske
    c.fillStyle = '#f3e8d8';
    c.beginPath();
    c.ellipse(0, -s * 0.06, s * 0.23, s * 0.19, 0, 0, Math.PI * 2);
    c.fill();
    // Mørke øjenmasker
    c.fillStyle = '#5c4033';
    c.beginPath();
    c.ellipse(-s * 0.12, -s * 0.08, s * 0.09, s * 0.06, 0.25, 0, Math.PI * 2);
    c.ellipse(s * 0.12, -s * 0.08, s * 0.09, s * 0.06, -0.25, 0, Math.PI * 2);
    c.fill();
    // Øjne, snude og smil
    c.fillStyle = '#1f2933';
    c.beginPath();
    c.arc(-s * 0.11, -s * 0.08, s * 0.032, 0, Math.PI * 2);
    c.arc(s * 0.11, -s * 0.08, s * 0.032, 0, Math.PI * 2);
    c.arc(0, -s * 0.02, s * 0.045, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

export function drawHidingSpotIcon(c: CanvasRenderingContext2D, type: string, cx: number, cy: number, s: number): void {
  c.save();
  c.translate(cx, cy);

  if (type === 'oak') {
    // Hul eg / træstamme
    c.fillStyle = '#2d6a4f';
    c.beginPath();
    c.arc(0, -s * 0.24, s * 0.34, 0, Math.PI * 2);
    c.arc(-s * 0.24, -s * 0.14, s * 0.22, 0, Math.PI * 2);
    c.arc(s * 0.24, -s * 0.14, s * 0.22, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#7c4d2b';
    c.fillRect(-s * 0.2, -s * 0.05, s * 0.4, s * 0.48);
    c.fillStyle = '#1f1a17';
    c.beginPath();
    c.ellipse(0, s * 0.24, s * 0.11, s * 0.16, 0, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'cave') {
    // Klippehule / isgrotte
    c.fillStyle = '#64748b';
    c.beginPath();
    c.moveTo(-s * 0.48, s * 0.4);
    c.lineTo(-s * 0.32, -s * 0.28);
    c.lineTo(0, -s * 0.42);
    c.lineTo(s * 0.34, -s * 0.22);
    c.lineTo(s * 0.48, s * 0.4);
    c.closePath();
    c.fill();
    c.fillStyle = '#1e293b';
    c.beginPath();
    c.arc(0, s * 0.4, s * 0.24, Math.PI, 0);
    c.fill();
  } else if (type === 'tent') {
    // Drivhus / telt
    c.fillStyle = '#0f766e';
    c.beginPath();
    c.moveTo(0, -s * 0.38);
    c.lineTo(s * 0.46, s * 0.4);
    c.lineTo(-s * 0.46, s * 0.4);
    c.closePath();
    c.fill();
    c.fillStyle = '#134e4a';
    c.beginPath();
    c.moveTo(0, -s * 0.04);
    c.lineTo(s * 0.18, s * 0.4);
    c.lineTo(-s * 0.18, s * 0.4);
    c.closePath();
    c.fill();
  } else if (type === 'pine') {
    // Grantykning
    drawPineTree(c, -s * 0.18, s * 0.04, s * 0.55);
    drawPineTree(c, s * 0.2, s * 0.08, s * 0.52);
    drawPineTree(c, 0, -s * 0.06, s * 0.65);
  } else if (type === 'barn' || type === 'house') {
    // Lade / haveskur / hytte
    c.fillStyle = type === 'barn' ? '#b91c1c' : '#92400e';
    c.fillRect(-s * 0.34, -s * 0.05, s * 0.68, s * 0.46);
    c.fillStyle = '#475569';
    c.beginPath();
    c.moveTo(-s * 0.44, -s * 0.04);
    c.lineTo(0, -s * 0.42);
    c.lineTo(s * 0.44, -s * 0.04);
    c.closePath();
    c.fill();
    c.fillStyle = '#1e293b';
    c.fillRect(-s * 0.12, s * 0.12, s * 0.24, s * 0.29);
  } else if (type === 'burrow') {
    // Jordhule / rævegrav / kaninhule
    c.fillStyle = '#854d0e';
    c.beginPath();
    c.arc(0, s * 0.38, s * 0.46, Math.PI, 0);
    c.fill();
    c.fillStyle = '#1c1917';
    c.beginPath();
    c.ellipse(0, s * 0.32, s * 0.24, s * 0.16, 0, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'nest') {
    // Rede / uglebo
    c.fillStyle = '#78350f';
    c.beginPath();
    c.ellipse(0, s * 0.18, s * 0.44, s * 0.24, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#451a03';
    c.beginPath();
    c.ellipse(0, s * 0.12, s * 0.28, s * 0.12, 0, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'water') {
    // Åkandevig
    c.fillStyle = '#0ea5e9';
    c.beginPath();
    c.ellipse(0, s * 0.22, s * 0.46, s * 0.2, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#22c55e';
    c.beginPath();
    c.arc(-s * 0.14, s * 0.18, s * 0.14, 0.3, Math.PI * 1.9);
    c.fill();
    c.fillStyle = '#f472b6';
    c.beginPath();
    c.arc(s * 0.14, s * 0.14, s * 0.1, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'bush') {
    // Krat / busk
    c.fillStyle = '#15803d';
    c.beginPath();
    c.arc(-s * 0.2, s * 0.14, s * 0.26, 0, Math.PI * 2);
    c.arc(s * 0.2, s * 0.14, s * 0.26, 0, Math.PI * 2);
    c.arc(0, -s * 0.04, s * 0.28, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#dc2626';
    c.beginPath();
    c.arc(-s * 0.12, s * 0.08, s * 0.06, 0, Math.PI * 2);
    c.arc(s * 0.16, s * 0.16, s * 0.06, 0, Math.PI * 2);
    c.arc(s * 0.04, -s * 0.08, s * 0.06, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'bamboo') {
    // Bambuslund
    c.strokeStyle = '#15803d';
    c.lineWidth = Math.max(2.5, s * 0.11);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-s * 0.22, s * 0.42);
    c.lineTo(-s * 0.18, -s * 0.36);
    c.moveTo(0, s * 0.42);
    c.lineTo(0, -s * 0.42);
    c.moveTo(s * 0.22, s * 0.42);
    c.lineTo(s * 0.18, -s * 0.32);
    c.stroke();
    c.fillStyle = '#4ade80';
    c.beginPath();
    c.ellipse(-s * 0.3, -s * 0.15, s * 0.14, s * 0.06, -0.5, 0, Math.PI * 2);
    c.ellipse(s * 0.28, -s * 0.1, s * 0.14, s * 0.06, 0.5, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'palm') {
    // Palme / savannetræ
    c.strokeStyle = '#854d0e';
    c.lineWidth = Math.max(2.5, s * 0.13);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-s * 0.05, s * 0.42);
    c.quadraticCurveTo(s * 0.06, 0, 0, -s * 0.18);
    c.stroke();
    c.fillStyle = '#16a34a';
    for (let a = -2.6; a <= -0.5; a += 0.7) {
      c.beginPath();
      c.ellipse(Math.cos(a) * s * 0.24, -s * 0.2 + Math.sin(a) * s * 0.14, s * 0.24, s * 0.08, a, 0, Math.PI * 2);
      c.fill();
    }
  } else if (type === 'ice') {
    // Isbjerg
    c.fillStyle = '#bae6fd';
    c.beginPath();
    c.moveTo(-s * 0.46, s * 0.4);
    c.lineTo(-s * 0.2, -s * 0.34);
    c.lineTo(0, -s * 0.14);
    c.lineTo(s * 0.18, -s * 0.42);
    c.lineTo(s * 0.46, s * 0.4);
    c.closePath();
    c.fill();
    c.fillStyle = '#38bdf8';
    c.beginPath();
    c.moveTo(0, -s * 0.14);
    c.lineTo(s * 0.18, -s * 0.42);
    c.lineTo(s * 0.46, s * 0.4);
    c.lineTo(s * 0.05, s * 0.4);
    c.closePath();
    c.fill();
  } else {
    // Mosehøj
    c.fillStyle = '#4d7c0f';
    c.beginPath();
    c.arc(0, s * 0.38, s * 0.46, Math.PI, 0);
    c.fill();
    c.fillStyle = '#1f2933';
    c.beginPath();
    c.arc(0, s * 0.38, s * 0.22, Math.PI, 0);
    c.fill();
    c.fillStyle = '#84cc16';
    c.beginPath();
    c.arc(-s * 0.26, s * 0.06, s * 0.08, 0, Math.PI * 2);
    c.arc(s * 0.26, s * 0.08, s * 0.08, 0, Math.PI * 2);
    c.fill();
  }

  c.restore();
}

// frame: { fill, stroke } for the disc behind the item; the sheet passes its
// own palette so a found item can light up in the page's highlight colour.
export function drawClueMarker(c: CanvasRenderingContext2D, id: string, cx: number, cy: number, r: number, frame: { fill: string; stroke: string } = { fill: '#fef3c7', stroke: '#b45309' }): void {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = frame.fill;
  c.strokeStyle = frame.stroke;
  c.lineWidth = Math.max(1.2, r * 0.18);
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  if (id === 'feather') {
    c.strokeStyle = '#c85a17';
    c.lineWidth = Math.max(1.2, r * 0.22);
    c.beginPath();
    c.moveTo(-r * 0.45, r * 0.45);
    c.quadraticCurveTo(0, -r * 0.1, r * 0.48, -r * 0.48);
    c.stroke();
  } else if (id === 'pinecone' || id === 'acorn') {
    c.fillStyle = '#7c4d2b';
    c.beginPath();
    c.ellipse(0, 0, r * 0.36, r * 0.5, 0.2, 0, Math.PI * 2);
    c.fill();
  } else if (id === 'paw') {
    c.fillStyle = '#9a3412';
    c.beginPath();
    c.arc(0, r * 0.15, r * 0.26, 0, Math.PI * 2);
    c.arc(-r * 0.28, -r * 0.18, r * 0.12, 0, Math.PI * 2);
    c.arc(0, -r * 0.28, r * 0.12, 0, Math.PI * 2);
    c.arc(r * 0.28, -r * 0.18, r * 0.12, 0, Math.PI * 2);
    c.fill();
  } else if (id === 'berry' || id === 'yarn') {
    c.fillStyle = id === 'yarn' ? '#db2777' : '#dc2626';
    c.beginPath();
    c.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    c.fill();
  } else if (id === 'leaf') {
    c.fillStyle = '#15803d';
    c.beginPath();
    c.ellipse(0, 0, r * 0.48, r * 0.28, -0.5, 0, Math.PI * 2);
    c.fill();
  } else if (id === 'fish' || id === 'water') {
    c.fillStyle = '#0284c7';
    c.beginPath();
    c.ellipse(0, 0, r * 0.45, r * 0.26, 0, 0, Math.PI * 2);
    c.fill();
  } else if (id === 'carrot') {
    c.fillStyle = '#ea580c';
    c.beginPath();
    c.moveTo(-r * 0.35, -r * 0.25);
    c.lineTo(r * 0.42, r * 0.35);
    c.lineTo(-r * 0.1, r * 0.35);
    c.closePath();
    c.fill();
  } else if (id === 'star') {
    c.fillStyle = '#eab308';
    c.beginPath();
    c.arc(0, 0, r * 0.38, 0, Math.PI * 2);
    c.fill();
  } else if (id === 'bamboo') {
    c.strokeStyle = '#15803d';
    c.lineWidth = Math.max(1.5, r * 0.28);
    c.beginPath();
    c.moveTo(-r * 0.2, r * 0.45);
    c.lineTo(r * 0.2, -r * 0.45);
    c.stroke();
  } else if (id === 'banana') {
    c.strokeStyle = '#eab308';
    c.lineWidth = Math.max(1.8, r * 0.32);
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, r * 0.38, 0.3, Math.PI * 1.1);
    c.stroke();
  } else {
    // Snydespor
    c.fillStyle = '#64748b';
    c.beginPath();
    c.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

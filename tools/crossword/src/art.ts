// The clue drawings, one per word id, as SVG text. The build bundles only
// TypeScript, so each drawing in art/<id>.svg is also pasted here, word for
// word; test/art.test.ts holds the two together and checks every drawing
// against the rules in art/README.md.
//
// Empty until the drawings are made. Until every word in PICTURED has its
// drawing, the picture levels are not offered on the page (see pictures.ts).

export const ART: Record<string, string> = {};

// The recipes: what makes a sheet harder is a number here. The names are
// in locales/<lang>.json under level.<key> and age.<key>.
export interface Level { key: string; boxes: number; most: number }

export const LEVELS: Level[] = [
  { key: 'easy', boxes: 4, most: 5 },
  { key: 'hard', boxes: 6, most: 12 }
];

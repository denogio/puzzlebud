// The maze stories: one parent animal looks for its young, who hides at one
// of six places behind the exits. Each story also has five items the child
// can collect along the way.
//
// This file holds only what the drawing needs: which hiding places and which
// items, in order. The words (title, story, names, places, items) are in
// tools/maze/locales/<lang>.json under story.<animal>, so every language
// tells the same story on the same maze.

import type { Translate } from '../../../packages/core/src/i18n.ts';

export interface Story { spots: readonly string[]; items: readonly string[] }

// The order is part of the sheet code: new stories go last.
export const STORIES = {
  fox: {
    spots: ['oak', 'cave', 'moss', 'pine', 'burrow', 'bush'],
    items: ['paw', 'pinecone', 'feather', 'berry', 'leaf']
  },
  cat: {
    spots: ['barn', 'house', 'oak', 'tent', 'bush', 'cave'],
    items: ['yarn', 'paw', 'fish', 'feather', 'leaf']
  },
  owl: {
    spots: ['house', 'oak', 'nest', 'cave', 'pine', 'moss'],
    items: ['feather', 'star', 'pinecone', 'acorn', 'berry']
  },
  hedgehog: {
    spots: ['moss', 'oak', 'bush', 'pine', 'burrow', 'cave'],
    items: ['leaf', 'berry', 'acorn', 'paw', 'pinecone']
  },
  squirrel: {
    spots: ['oak', 'nest', 'bush', 'pine', 'burrow', 'moss'],
    items: ['acorn', 'pinecone', 'leaf', 'paw', 'berry']
  },
  wolf: {
    spots: ['cave', 'burrow', 'pine', 'moss', 'oak', 'house'],
    items: ['paw', 'star', 'pinecone', 'feather', 'berry']
  },
  otter: {
    spots: ['oak', 'bush', 'burrow', 'cave', 'water', 'moss'],
    items: ['fish', 'water', 'paw', 'leaf', 'feather']
  },
  rabbit: {
    spots: ['burrow', 'moss', 'bush', 'barn', 'oak', 'cave'],
    items: ['carrot', 'leaf', 'paw', 'berry', 'star']
  },
  panda: {
    spots: ['bamboo', 'cave', 'house', 'water', 'moss', 'tent'],
    items: ['bamboo', 'paw', 'leaf', 'water', 'berry']
  },
  koala: {
    spots: ['oak', 'nest', 'cave', 'bush', 'water', 'burrow'],
    items: ['leaf', 'paw', 'feather', 'acorn', 'star']
  },
  lion: {
    spots: ['palm', 'cave', 'water', 'bush', 'moss', 'burrow'],
    items: ['paw', 'star', 'leaf', 'feather', 'water']
  },
  penguin: {
    spots: ['ice', 'cave', 'water', 'tent', 'moss', 'burrow'],
    items: ['fish', 'star', 'paw', 'water', 'feather']
  },
  elephant: {
    spots: ['palm', 'water', 'bamboo', 'cave', 'bush', 'oak'],
    items: ['banana', 'paw', 'leaf', 'water', 'berry']
  },
  sloth: {
    spots: ['palm', 'nest', 'bamboo', 'moss', 'bush', 'oak'],
    items: ['leaf', 'banana', 'feather', 'paw', 'berry']
  }
} satisfies Record<string, Story>;

export type AnimalKey = keyof typeof STORIES;
export const ANIMAL_KEYS = Object.keys(STORIES) as AnimalKey[];

/** A hiding place behind an exit: its icon type and its name. */
export interface Spot { type: string; name: string }
/** An item to collect: its icon id and its name. */
export interface ItemText { id: string; label: string }

/** One story in one language. */
export interface Animal {
  key: AnimalKey;
  title: string;
  story: string;
  parent: string;
  parentLower: string;
  childName: string;
  spots: Spot[];
  clues: ItemText[];
}

/** The story for `key` in the language of `t`. */
export function animalFor(key: AnimalKey, t: Translate): Animal {
  const s: Story = STORIES[key];
  const p = `story.${key}.`;
  return {
    key,
    title: t(p + 'title'),
    story: t(p + 'story'),
    parent: t(p + 'parent'),
    parentLower: t(p + 'parentLower'),
    childName: t(p + 'childName'),
    spots: s.spots.map((type) => ({ type, name: t(`${p}spot.${type}`) })),
    clues: s.items.map((id) => ({ id, label: t(`${p}item.${id}`) }))
  };
}

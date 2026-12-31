import { SharedArray } from 'k6/data';

export interface Wishes {
  who: string;
  maxCaloriesPerSlice: number;
  mustBeVegetarian: boolean;
  excludedTools: string[];
}

// SharedArray keeps one copy in memory for all virtual users instead of one copy each.
const wishes = new SharedArray<Wishes>('wishes', () => JSON.parse(open('./wishes.json')));

export function randomWishes(): Wishes {
  return wishes[Math.floor(Math.random() * wishes.length)] as Wishes;
}

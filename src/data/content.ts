import { getCollection, type CollectionEntry } from 'astro:content';
import type { WorkCategory } from '../../schema/content';

export type WorkDoc = CollectionEntry<'work'>;
export type JournalDoc = CollectionEntry<'journal'>;

function sortByDateDescThenSlugAsc<T extends { id: string; data: { date: string } }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.data.date !== b.data.date) {
      return a.data.date < b.data.date ? 1 : -1;
    }
    return a.id.localeCompare(b.id, 'en');
  });
}

export async function getAllWork(): Promise<WorkDoc[]> {
  const entries = await getCollection('work');
  return sortByDateDescThenSlugAsc(entries);
}

export async function getWorkByCategory(category: WorkCategory): Promise<WorkDoc[]> {
  const all = await getAllWork();
  return all.filter((item) => item.data.category === category);
}

export async function getAllJournal(): Promise<JournalDoc[]> {
  const entries = await getCollection('journal');
  return sortByDateDescThenSlugAsc(entries);
}

export function formatDisplayDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

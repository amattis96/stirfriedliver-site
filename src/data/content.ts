import { getCollection, type CollectionEntry } from 'astro:content';
import type { WorkCategory } from '../../schema/content';

export type WorkDoc = CollectionEntry<'work'>;
export type JournalDoc = CollectionEntry<'journal'>;

/** Newest first; entries without a date come last, in their `order`. */
function sortEntries<T extends { id: string; data: { date?: string; order?: number } }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const [dateA, dateB] = [a.data.date ?? '', b.data.date ?? ''];
    if (dateA !== dateB) return dateA < dateB ? 1 : -1;
    const byOrder = (a.data.order ?? Infinity) - (b.data.order ?? Infinity);
    if (byOrder) return byOrder; // 0, or NaN when neither has one
    return a.id.localeCompare(b.id, 'en');
  });
}

export async function getAllWork(): Promise<WorkDoc[]> {
  const entries = await getCollection('work');
  return sortEntries(entries);
}

export async function getWorkByCategory(category: WorkCategory): Promise<WorkDoc[]> {
  const all = await getAllWork();
  return all.filter((item) => item.data.category === category);
}

export async function getAllJournal(): Promise<JournalDoc[]> {
  const entries = await getCollection('journal');
  return sortEntries(entries);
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

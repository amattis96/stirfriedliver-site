import { getCollection, type CollectionEntry } from 'astro:content';
import type { WorkCategory } from '../../schema/content';
import { sitePath } from '../lib/urls';
import { ROOM_OF, SECTIONS, WORK_ROOMS, type SectionKey, type SectionMeta, type WorkRoom } from './site';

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

/** Single plates are looked at, not read in order. Written notes need the linear reader. */
export const isGallery = ({ data }: WorkDoc) => data.category !== 'comic' && !data.sections.some((s) => s.pages.some((p) => p.description));

/** The one set of plates of a room, if it is alone there: the room shows it, and it needs no page of its own. */
export async function getSoleWork(room: WorkRoom): Promise<WorkDoc | null> {
  const inside = (await getAllWork()).filter((w) => ROOM_OF[w.data.category] === room);
  return inside.length === 1 && isGallery(inside[0]) ? inside[0] : null;
}

export async function getWorkHref(entry: WorkDoc): Promise<string> {
  const room = ROOM_OF[entry.data.category];
  const sole = await getSoleWork(room);
  return sitePath(sole?.id === entry.id ? WORK_ROOMS[room].href : `/work/${entry.id}/`);
}

export async function getWorkByCategory(category: WorkCategory): Promise<WorkDoc[]> {
  const all = await getAllWork();
  return all.filter((item) => item.data.category === category);
}

export async function getAllJournal(): Promise<JournalDoc[]> {
  const entries = await getCollection('journal');
  return sortEntries(entries);
}

/** The navigation. The journal joins it with its first note. */
export async function getOpenSections(): Promise<[SectionKey, SectionMeta][]> {
  const written = (await getAllJournal()).length > 0;
  return (Object.entries(SECTIONS) as [SectionKey, SectionMeta][]).filter(([key]) => key !== 'journal' || written);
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

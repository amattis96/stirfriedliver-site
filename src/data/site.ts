import siteJson from '../../content/site.json';
import { siteSchema, type SiteSettings, type WorkCategory } from '../../schema/content';

export const site: SiteSettings = siteSchema.parse(siteJson);

/** The five sections in the navigation. Each one owns a pigment (see tokens.css). */
export type SectionKey = 'home' | 'work' | 'journal' | 'about' | 'contact';
/** Rooms inside Work. They share its pigment and differ by name, layout and strength of the wash. */
export type WorkRoom = 'comics' | 'illustrations' | 'sketchbook';

export interface SectionMeta {
  label: string;
  /** Brush character. Its font slice must be listed in styles/fonts.css. */
  sign: string;
  href: string;
}

export const SECTIONS: Record<SectionKey, SectionMeta> = {
  home: { label: 'Home', sign: '首', href: '/' },
  work: { label: 'Work', sign: '作', href: '/work/' },
  journal: { label: 'Journal', sign: '旅', href: '/journal/' },
  about: { label: 'About', sign: '我', href: '/about/' },
  contact: { label: 'Contact', sign: '信', href: '/contact/' },
};

export const WORK_ROOMS: Record<WorkRoom, SectionMeta> = {
  comics: { label: 'Comics', sign: '漫', href: '/work/comics/' },
  illustrations: { label: 'Illustrations', sign: '画', href: '/work/illustrations/' },
  sketchbook: { label: 'Sketchbook', sign: '稿', href: '/work/sketchbook/' },
};

export const ROOM_OF: Record<WorkCategory, WorkRoom> = {
  comic: 'comics',
  illustration: 'illustrations',
  sketchbook: 'sketchbook',
};

const UNITS: Record<WorkCategory, [string, string]> = {
  comic: ['panel', 'panels'],
  illustration: ['plate', 'plates'],
  sketchbook: ['sheet', 'sheets'],
};
export const unitOf = (category: WorkCategory, count: number) => UNITS[category][count === 1 ? 0 : 1];

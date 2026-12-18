import siteJson from '../../content/site.json';
import { siteSchema, type SiteSettings } from '../../schema/content';

export const site: SiteSettings = siteSchema.parse(siteJson);

export type SectionKey =
  | 'home'
  | 'comics'
  | 'illustrations'
  | 'sketchbook'
  | 'journal'
  | 'about'
  | 'contact';

export interface SectionMeta {
  key: SectionKey;
  label: string;
  stamp: string;
  href: string;
  tagline: string;
}

export const SECTIONS: Record<SectionKey, SectionMeta> = {
  home: {
    key: 'home',
    label: 'Home',
    stamp: '首',
    href: '/',
    tagline: 'Cover & selected plates',
  },
  comics: {
    key: 'comics',
    label: 'Comics',
    stamp: '漫',
    href: '/work/comics/',
    tagline: 'Sequential stories',
  },
  illustrations: {
    key: 'illustrations',
    label: 'Illustrations',
    stamp: '画',
    href: '/work/illustrations/',
    tagline: 'Posters & prints',
  },
  sketchbook: {
    key: 'sketchbook',
    label: 'Sketchbook',
    stamp: '稿',
    href: '/work/sketchbook/',
    tagline: 'Drafts & blue pencil',
  },
  journal: {
    key: 'journal',
    label: 'Journal',
    stamp: '旅',
    href: '/journal/',
    tagline: 'Field notes & sketches',
  },
  about: {
    key: 'about',
    label: 'About',
    stamp: '我',
    href: '/about/',
    tagline: 'Author profile',
  },
  contact: {
    key: 'contact',
    label: 'Contact',
    stamp: '信',
    href: '/contact/',
    tagline: 'Postcard & links',
  },
};

export const PRIMARY_NAV: SectionMeta[] = [
  SECTIONS.comics,
  SECTIONS.illustrations,
  SECTIONS.sketchbook,
  SECTIONS.journal,
  SECTIONS.about,
  SECTIONS.contact,
];

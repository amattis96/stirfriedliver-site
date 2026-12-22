import fs from 'node:fs';
import path from 'node:path';
import { sitePath } from './urls';

export interface MediaVariant {
  width: number;
  height: number;
  src: string;
}

export interface MediaManifestEntry {
  width: number;
  height: number;
  variants: MediaVariant[];
}

type ManifestMap = Record<string, MediaManifestEntry>;

let cachedManifest: ManifestMap | null = null;

function loadManifest(): ManifestMap {
  if (cachedManifest) return cachedManifest;
  const manifestPath = path.join(process.cwd(), 'src', '.generated', 'media.json');
  if (!fs.existsSync(manifestPath)) {
    cachedManifest = {};
    return cachedManifest;
  }
  const raw = fs.readFileSync(manifestPath, 'utf8');
  cachedManifest = JSON.parse(raw) as ManifestMap;
  return cachedManifest;
}

export interface CardEntry {
  src: string;
  width: number;
  height: number;
  alt: string;
}

let cachedCards: Record<string, CardEntry> | null = null;

/** Image for shared links, made by scripts/prepare-media.ts. Keys: `work/<id>`, `journal/<id>`, `portrait`. */
export function getCard(key: string): CardEntry | null {
  const file = path.join(process.cwd(), 'src', '.generated', 'cards.json');
  cachedCards ??= fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, CardEntry>) : {};
  return cachedCards[key] ?? null;
}

export function getMediaProps(src: string): {
  src: string;
  srcset?: string;
  width?: number;
  height?: number;
  originalSrc: string;
} {
  const manifest = loadManifest();
  const entry = manifest[src];
  const originalSrc = sitePath(src);

  if (!entry || entry.variants.length === 0) {
    return { src: originalSrc, originalSrc };
  }

  const srcset = entry.variants.map((v) => `${sitePath(v.src)} ${v.width}w`).join(', ');
  const fallback = entry.variants[entry.variants.length - 1];

  return {
    src: sitePath(fallback.src),
    srcset,
    width: entry.width,
    height: entry.height,
    originalSrc,
  };
}

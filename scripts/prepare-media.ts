import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'content');
const MEDIA_DIR = path.join(ROOT, 'public', 'media');
const OUT_DIR = path.join(ROOT, 'public', '_media');
const MANIFEST_PATH = path.join(ROOT, 'src', '.generated', 'media.json');
const TARGET_WIDTHS = [480, 960, 1600];
const WORKERS = 4;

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

function collectReferencedMedia(): Set<string> {
  const refs = new Set<string>();

  const site = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, 'site.json'), 'utf8'));
  if (site?.portrait?.src) refs.add(site.portrait.src);

  const workDir = path.join(CONTENT_DIR, 'work');
  if (fs.existsSync(workDir)) {
    for (const file of fs.readdirSync(workDir).filter((f) => f.endsWith('.json'))) {
      const data = JSON.parse(fs.readFileSync(path.join(workDir, file), 'utf8'));
      if (data?.cover?.src) refs.add(data.cover.src);
      for (const section of data?.sections ?? []) {
        for (const page of section?.pages ?? []) {
          if (page?.image?.src) refs.add(page.image.src);
        }
      }
    }
  }

  const journalDir = path.join(CONTENT_DIR, 'journal');
  if (fs.existsSync(journalDir)) {
    for (const file of fs.readdirSync(journalDir).filter((f) => f.endsWith('.json'))) {
      const data = JSON.parse(fs.readFileSync(path.join(journalDir, file), 'utf8'));
      if (data?.image) refs.add(data.image);
    }
  }

  return refs;
}

async function main(): Promise<void> {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });

  const refs = Array.from(collectReferencedMedia()).sort();
  const manifest: Record<string, MediaManifestEntry> = {};

  const prepare = async (mediaPath: string): Promise<void> => {
    const filename = mediaPath.replace(/^\/media\//, '');
    const srcPath = path.join(MEDIA_DIR, filename);
    if (!fs.existsSync(srcPath)) {
      throw new Error(`Missing media file during prepare-media: ${mediaPath}`);
    }

    const buffer = fs.readFileSync(srcPath);
    const hash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 8);
    const stem = path.basename(filename, path.extname(filename)).toLowerCase().replace(/[^a-z0-9_-]/g, '-');

    const meta = await sharp(buffer).metadata();
    const width = meta.width ?? 0;
    const height = meta.height ?? 0;
    if (!width || !height) {
      throw new Error(`Unable to decode dimensions for ${mediaPath}`);
    }

    const candidateWidths = TARGET_WIDTHS.filter((w) => w < width);
    candidateWidths.push(width);
    const uniqueWidths = Array.from(new Set(candidateWidths)).sort((a, b) => a - b);

    const variants: MediaVariant[] = [];
    for (const targetW of uniqueWidths) {
      const outName = `${stem}-${hash}-${targetW}w.webp`;
      const outPath = path.join(OUT_DIR, outName);
      const info = await sharp(buffer)
        .resize({ width: targetW, withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 })
        .toFile(outPath);

      variants.push({
        width: info.width,
        height: info.height,
        src: `/_media/${outName}`,
      });
    }

    manifest[mediaPath] = { width, height, variants };
  };

  const queue = [...refs];
  await Promise.all(
    Array.from({ length: WORKERS }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) await prepare(next);
    })
  );

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(Object.fromEntries(refs.map((ref) => [ref, manifest[ref]])), null, 2) + '\n', 'utf8');
  console.log(`Prepared ${refs.length} media asset(s) -> ${path.relative(ROOT, OUT_DIR)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

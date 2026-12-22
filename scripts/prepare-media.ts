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
const CARDS_PATH = path.join(ROOT, 'src', '.generated', 'cards.json');
/** Image shown when a page is shared. `minRow`: a row of artwork never gets lower than this, in px. */
const CARD = { width: 1200, height: 630, margin: 32, gap: 16, minRow: 460, paper: '#F8F8F5', edge: '#D8D9D8' };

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

export interface CardEntry {
  src: string;
  width: number;
  height: number;
  alt: string;
}

interface Picture { src: string; alt: string }

/** One card per work and note, and one for the portrait: which pictures may stand in it, in order. */
function collectCards(): Map<string, Picture[]> {
  const cards = new Map<string, Picture[]>();
  const read = (file: string) => JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8'));
  const list = (dir: string): string[] =>
    fs.existsSync(path.join(CONTENT_DIR, dir)) ? fs.readdirSync(path.join(CONTENT_DIR, dir)).filter((f) => f.endsWith('.json')) : [];

  for (const file of list('work')) {
    const { cover, sections } = read(`work/${file}`);
    const pictures: Picture[] = [cover, ...sections.flatMap((s: { pages: { image: Picture }[] }) => s.pages.map((p) => p.image))];
    cards.set(`work/${path.basename(file, '.json')}`, pictures.filter((p, i) => pictures.findIndex((q) => q.src === p.src) === i));
  }
  for (const file of list('journal')) {
    const { image, imageAlt } = read(`journal/${file}`);
    cards.set(`journal/${path.basename(file, '.json')}`, [{ src: image, alt: imageAlt }]);
  }
  const { portrait } = read('site.json');
  if (portrait) cards.set('portrait', [portrait]);
  return cards;
}

/** Whole pictures side by side on paper, as many as fit: artwork is never cropped, here either. JPEG, which every platform reads. */
async function prepareCard(key: string, pictures: Picture[], manifest: Record<string, MediaManifestEntry>): Promise<CardEntry> {
  const room = CARD.width - 2 * CARD.margin;
  const ratio = (p: Picture) => manifest[p.src].width / manifest[p.src].height;
  const rowOf = (row: Picture[]) => (room - CARD.gap * (row.length - 1)) / row.reduce((sum, p) => sum + ratio(p), 0);

  const row = [pictures[0]];
  for (const next of pictures.slice(1)) {
    if (rowOf([...row, next]) < CARD.minRow) break;
    row.push(next);
  }
  const height = Math.floor(Math.min(CARD.height - 2 * CARD.margin, rowOf(row)));
  const widths = row.map((p) => Math.floor(height * ratio(p)));
  const top = Math.round((CARD.height - height) / 2);
  let left = Math.round((CARD.width - widths.reduce((a, b) => a + b, 0) - CARD.gap * (row.length - 1)) / 2);

  const layers: sharp.OverlayOptions[] = [];
  for (const [i, p] of row.entries()) {
    const width = widths[i];
    const input = await sharp(path.join(MEDIA_DIR, p.src.replace(/^\/media\//, ''))).resize({ width, height, fit: 'fill' }).toBuffer();
    // a hairline tells white pages from the paper
    layers.push({ input: { create: { width: width + 2, height: height + 2, channels: 3, background: CARD.edge } }, left: left - 1, top: top - 1 });
    layers.push({ input, left, top });
    left += width + CARD.gap;
  }
  const card = await sharp({ create: { width: CARD.width, height: CARD.height, channels: 3, background: CARD.paper } })
    .composite(layers)
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();

  // Platforms remember a card by its address: a new picture needs a new name.
  const hash = crypto.createHash('sha256').update(card).digest('hex').slice(0, 8);
  const name = `card-${key.replace('/', '-')}-${hash}.jpg`;
  fs.writeFileSync(path.join(OUT_DIR, name), card);
  return { src: `/_media/${name}`, width: CARD.width, height: CARD.height, alt: row[0].alt };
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

  const cards: Record<string, CardEntry> = {};
  for (const [key, pictures] of collectCards()) cards[key] = await prepareCard(key, pictures, manifest);
  fs.writeFileSync(CARDS_PATH, JSON.stringify(cards, null, 2) + '\n', 'utf8');
  console.log(`Prepared ${Object.keys(cards).length} sharing card(s)`);
  console.log(`Prepared ${refs.length} media asset(s) -> ${path.relative(ROOT, OUT_DIR)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

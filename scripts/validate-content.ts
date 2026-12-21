import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {
  RESERVED_JOURNAL_SLUGS,
  RESERVED_WORK_SLUGS,
  isValidSlug,
  journalSchema,
  siteSchema,
  workSchema,
} from '../schema/content';

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'content');
const MEDIA_DIR = path.join(ROOT, 'public', 'media');

const MAX_DIMENSION = 3200;
const WORK_MAX_BYTES = 2 * 1024 * 1024; // 2 MiB
const JOURNAL_WARN_BYTES = 1 * 1024 * 1024; // 1 MiB soft target
const JOURNAL_HARD_BYTES = 2 * 1024 * 1024; // aligned with .pages.yml maxsize

const errors: string[] = [];
const warnings: string[] = [];

function addError(scope: string, message: string): void {
  errors.push(`[ERROR] ${scope}: ${message}`);
}

function addWarning(scope: string, message: string): void {
  warnings.push(`[WARN]  ${scope}: ${message}`);
}

function readJsonFile(filePath: string): unknown | null {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    addError(path.relative(ROOT, filePath), `Invalid JSON: ${(err as Error).message}`);
    return null;
  }
}

async function checkMediaFile(
  mediaPath: string,
  ownerScope: string,
  kind: 'work' | 'journal',
  checked: Map<string, boolean>
): Promise<void> {
  const filename = mediaPath.replace(/^\/media\//, '');
  const fullPath = path.join(MEDIA_DIR, filename);

  if (checked.has(`${kind}:${fullPath}`)) return;
  checked.set(`${kind}:${fullPath}`, true);

  let stat: fs.Stats;
  try {
    stat = fs.lstatSync(fullPath);
  } catch {
    addError(ownerScope, `Referenced media file not found: ${mediaPath}`);
    return;
  }

  if (stat.isSymbolicLink() || !stat.isFile()) {
    addError(ownerScope, `Media file must be a regular file (no symlinks): ${mediaPath}`);
    return;
  }

  const maxBytes = kind === 'work' ? WORK_MAX_BYTES : JOURNAL_HARD_BYTES;
  if (stat.size > maxBytes) {
    addError(
      ownerScope,
      `Media file exceeds ${maxBytes} bytes (${stat.size} bytes): ${mediaPath}`
    );
  } else if (kind === 'journal' && stat.size > JOURNAL_WARN_BYTES) {
    addWarning(
      ownerScope,
      `Journal image is larger than recommended 1 MiB target (${stat.size} bytes): ${mediaPath}`
    );
  }

  try {
    const meta = await sharp(fullPath, { animated: false }).metadata();
    if (!meta.width || !meta.height) {
      addError(ownerScope, `Could not read image dimensions: ${mediaPath}`);
      return;
    }
    if ((meta.pages ?? 1) > 1) {
      addError(ownerScope, `Animated images are not supported: ${mediaPath}`);
    }
    if (meta.width > MAX_DIMENSION || meta.height > MAX_DIMENSION) {
      addError(
        ownerScope,
        `Image exceeds ${MAX_DIMENSION}px max dimension (${meta.width}x${meta.height}): ${mediaPath}`
      );
    }
    if (!['jpeg', 'png', 'webp'].includes(meta.format ?? '')) {
      addError(ownerScope, `Unsupported decoded image format (${meta.format}): ${mediaPath}`);
    }
  } catch (err) {
    addError(ownerScope, `Invalid or corrupt image ${mediaPath}: ${(err as Error).message}`);
  }
}

async function main(): Promise<void> {
  const checkedMedia = new Map<string, boolean>();
  const referencedFiles = new Set<string>();

  // 1. Validate site.json
  const sitePath = path.join(CONTENT_DIR, 'site.json');
  const siteJson = readJsonFile(sitePath);
  if (siteJson !== null) {
    const parsed = siteSchema.safeParse(siteJson);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        addError('content/site.json', `${issue.path.join('.') || '<root>'}: ${issue.message}`);
      }
    } else if (parsed.data.portrait) {
      referencedFiles.add(parsed.data.portrait.src);
      await checkMediaFile(parsed.data.portrait.src, 'content/site.json#portrait.src', 'work', checkedMedia);
    }
  }

  // 2. Validate content/work/*.json
  const workDir = path.join(CONTENT_DIR, 'work');
  if (fs.existsSync(workDir)) {
    const files = fs.readdirSync(workDir).filter((f) => f.endsWith('.json')).sort();
    const seenSlugs = new Set<string>();

    for (const file of files) {
      const slug = file.replace(/\.json$/i, '');
      const rel = `content/work/${file}`;

      if (!isValidSlug(slug)) {
        addError(rel, `Invalid slug filename "${slug}" (must match lowercase ASCII kebab-case)`);
      }
      if (RESERVED_WORK_SLUGS.has(slug)) {
        addError(rel, `Reserved work slug "${slug}" is not allowed`);
      }
      if (seenSlugs.has(slug)) {
        addError(rel, `Duplicate work slug "${slug}"`);
      }
      seenSlugs.add(slug);

      const data = readJsonFile(path.join(workDir, file));
      if (data === null) continue;

      const parsed = workSchema.safeParse(data);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          addError(rel, `${issue.path.join('.') || '<root>'}: ${issue.message}`);
        }
        continue;
      }

      const work = parsed.data;
      const totalPages = work.sections.reduce((acc, s) => acc + s.pages.length, 0);
      if (totalPages > 80) {
        addError(rel, `Work exceeds 80 total pages (${totalPages})`);
      }

      referencedFiles.add(work.cover.src);
      await checkMediaFile(work.cover.src, `${rel}#cover.src`, 'work', checkedMedia);

      const pageSrcs = new Set<string>();
      for (let si = 0; si < work.sections.length; si++) {
        const section = work.sections[si];
        for (let pi = 0; pi < section.pages.length; pi++) {
          const src = section.pages[pi].image.src;
          if (pageSrcs.has(src)) {
            addError(rel, `Duplicate image in work sequence: ${src}`);
          }
          pageSrcs.add(src);
          referencedFiles.add(src);
          await checkMediaFile(
            src,
            `${rel}#sections[${si}].pages[${pi}].image.src`,
            'work',
            checkedMedia
          );
        }
      }
    }
  }

  // 3. Validate content/journal/*.json
  const journalDir = path.join(CONTENT_DIR, 'journal');
  if (fs.existsSync(journalDir)) {
    const files = fs.readdirSync(journalDir).filter((f) => f.endsWith('.json')).sort();
    const seenSlugs = new Set<string>();

    for (const file of files) {
      const slug = file.replace(/\.json$/i, '');
      const rel = `content/journal/${file}`;

      if (!isValidSlug(slug)) {
        addError(rel, `Invalid slug filename "${slug}" (must match lowercase ASCII kebab-case)`);
      }
      if (RESERVED_JOURNAL_SLUGS.has(slug)) {
        addError(rel, `Reserved journal slug "${slug}" is not allowed`);
      }
      if (seenSlugs.has(slug)) {
        addError(rel, `Duplicate journal slug "${slug}"`);
      }
      seenSlugs.add(slug);

      const data = readJsonFile(path.join(journalDir, file));
      if (data === null) continue;

      const parsed = journalSchema.safeParse(data);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          addError(rel, `${issue.path.join('.') || '<root>'}: ${issue.message}`);
        }
        continue;
      }

      const entry = parsed.data;
      referencedFiles.add(entry.image);
      await checkMediaFile(entry.image, `${rel}#image`, 'journal', checkedMedia);
    }
  }

  // 4. Warn about orphan files in public/media/
  if (fs.existsSync(MEDIA_DIR)) {
    const allMedia = fs
      .readdirSync(MEDIA_DIR)
      .filter((f) => !f.startsWith('.') && /\.(?:jpg|jpeg|png|webp)$/i.test(f));
    for (const file of allMedia) {
      const mediaPath = `/media/${file}`;
      if (!referencedFiles.has(mediaPath)) {
        addWarning('public/media', `Orphan unreferenced media file: ${mediaPath}`);
      }
    }
  }

  for (const w of warnings) console.warn(w);
  for (const e of errors) console.error(e);

  if (errors.length > 0) {
    console.error(`\nValidation failed with ${errors.length} error(s).`);
    process.exit(1);
  }

  console.log(
    `Validation passed (${referencedFiles.size} referenced media file(s), ${warnings.length} warning(s)).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

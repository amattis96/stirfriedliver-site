import { defineConfig } from 'astro/config';

function normalizeBase(raw) {
  const trimmed = (raw ?? '/').trim();
  if (!trimmed || trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading.slice(0, -1) : withLeading;
}

const site = (process.env.SITE_ORIGIN ?? 'http://localhost:4321').trim().replace(/\/+$/, '');
const base = normalizeBase(process.env.SITE_BASE);

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
});

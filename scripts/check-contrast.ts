/** WCAG contrast gate for the Velatura tokens, including worst-case backdrops behind the glaze. */
import { readFileSync } from 'node:fs';

type C = [number, number, number];
const css = readFileSync('src/styles/tokens.css', 'utf8');
const hex = (h: string): C => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as C;
const lum = (c: C) => {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: C, b: C) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const mix = (a: C, b: C, t: number) => a.map((v, i) => v * t + b[i] * (1 - t)) as C;
const pair = (src: string, name: string): [C, C] => {
  const m = src.match(new RegExp(`--${name}: light-dark\\((#\\w{6}), (#\\w{6})\\)`));
  if (!m) throw new Error(`Missing token --${name}`);
  return [hex(m[1]), hex(m[2])];
};
const veil = css.match(/--veil: light-dark\(rgb\([\d ]+\/ ([\d.]+)\), rgb\([\d ]+\/ ([\d.]+)\)\)/);
if (!veil) throw new Error('Missing token --veil');

const load = ['light', 'dark'].map((n) => Number(css.match(new RegExp(`--drop-load-${n}: (\\d+)%`))?.[1]) / 100);
const stain = ['light', 'dark'].map((n) => Number(css.match(new RegExp(`--wash-load-${n}: (\\d+)%`))?.[1]) / 100);

let failed = 0;
const rows: Record<string, string>[] = [];
const check = (theme: string, what: string, a: C, b: C, min: number) => {
  const r = ratio(a, b);
  if (r < min) failed++;
  rows.push({ theme, what, ratio: (Math.floor(r * 100) / 100).toFixed(2), min: String(min), ok: r >= min ? 'ok' : 'FAIL' });
};
const names = ['home', 'work', 'journal', 'about', 'contact'];
const blocks = names.map((n) => css.slice(css.indexOf(`[data-section='${n}'] {`)));

(['light', 'dark'] as const).forEach((theme, t) => {
  const [paper, paper2, ink, muted, on] = ['paper', 'paper-2', 'ink', 'muted', 'on-vivid'].map((n) => pair(css, n)[t]);
  check(theme, 'ink / paper', ink, paper, 7);
  check(theme, 'muted / paper', muted, paper, 4.5);
  check(theme, 'muted / paper-2', muted, paper2, 4.5);
  // Anything may scroll behind the glaze: test pure black and pure white artwork.
  const alpha = Number(veil[t + 1]);
  for (const [label, back] of [['black', [0, 0, 0]], ['white', [255, 255, 255]]] as [string, C][])
    check(theme, `ink / glaze over ${label} artwork`, ink, mix(paper, back, alpha), 4.5);
  const blend = (a: C, b: C) => a.map((v, i) => (t ? 255 - ((255 - v) * (255 - b[i])) / 255 : (v * b[i]) / 255)) as C;
  // Navigation drops, painted at the strength used by .drop, two at a time.
  const drops = blocks.map((b) => mix(pair(b, 'pigment')[t], t ? [0, 0, 0] : [255, 255, 255], load[t]));
  let worst: { r: number; c: C; l: string } = { r: 99, c: paper, l: '' };
  drops.forEach((a, i) => drops.forEach((b, j) => {
    if (j <= i) return;
    const c = blend(blend(paper, a), b), r = ratio(ink, c);
    if (r < worst.r) worst = { r, c, l: `${names[i]}+${names[j]}` };
  }));
  check(theme, `ink / two overlapping drops (${worst.l})`, ink, worst.c, 4.5);
  // Resting state: one drop on the glaze, with the most hostile artwork behind it.
  const hostile = mix(paper, (t ? [255, 255, 255] : [0, 0, 0]) as C, alpha);
  const low = drops.map((d, i) => ({ n: names[i], c: blend(hostile, d) })).sort((a, b) => ratio(ink, a.c) - ratio(ink, b.c))[0];
  check(theme, `ink / current drop on glaze, hostile artwork (${low.n})`, ink, low.c, 4.5);
  blocks.forEach((b, i) => {
    const [wash, deep, vivid] = ['wash', 'deep', 'vivid'].map((n) => pair(b, n)[t]);
    const painted = blend(paper, pair(b, 'pigment')[t]);
    check(theme, `${names[i]}: ink / painted wash`, ink, mix(painted, paper, stain[t]), 4.5);
    check(theme, `${names[i]}: deep / paper`, deep, paper, 4.5);
    check(theme, `${names[i]}: deep / wash`, deep, wash, 4.5);
    check(theme, `${names[i]}: on-vivid / vivid`, on, vivid, 4.5);
    check(theme, `${names[i]}: vivid (focus) / paper`, vivid, paper, 3);
  });
});
console.table(rows);
if (failed) {
  console.error(`${failed} contrast pair(s) below the minimum`);
  process.exit(1);
}

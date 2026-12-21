/** Shared watercolour and ink engine: noise, washes, brush strokes. Deterministic by seed. */
import sharp from 'sharp';

export type RGB = [number, number, number];
export type Pigment = 'home' | 'work' | 'journal' | 'about' | 'contact' | 'ink';

export const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function hash(x: number, y: number, s: number) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = x - xi, v = y - yi;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const p = hash(xi, yi, s), q = hash(xi + 1, yi, s), r = hash(xi, yi + 1, s), t = hash(xi + 1, yi + 1, s);
  return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b;
}
export function fbm(x: number, y: number, s: number, oct = 4) {
  let sum = 0, amp = 0.5, tot = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * noise(x, y, s + i * 17);
    tot += amp;
    amp *= 0.5;
    x = x * 2.03 + 7.1;
    y = y * 2.03 + 3.7;
  }
  return sum / tot;
}

/** Rasterise an SVG fragment (white on black) to a float field. */
async function raster(svg: string, w: number, h: number, blur = 0) {
  let img = sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#000"/><g fill="#fff">${svg}</g></svg>`),
  );
  if (blur) img = img.blur(blur);
  const buf = await img.greyscale().raw().toBuffer();
  return Float32Array.from(buf, (v) => v / 255);
}
async function blurField(f: Float32Array, w: number, h: number, sigma: number) {
  const src = Buffer.from(Uint8Array.from(f, (v) => clamp(v) * 255));
  const buf = await sharp(src, { raw: { width: w, height: h, channels: 1 } }).blur(sigma).greyscale().raw().toBuffer();
  return Float32Array.from(buf, (v) => v / 255);
}

export interface Wash {
  svg: string;
  pigment: Pigment;
  /** 0..1.5 pigment load */
  load?: number;
  /** wet-in-wet softness, px */
  wet?: number;
  /** density gradient: [x0,y0,d0,x1,y1,d1] */
  fade?: [number, number, number, number, number, number];
  edge?: number;
  wobble?: number;
}
/** One wash → density field: wobbly outline, pooled rim, blooms, granulation. */
export async function density(o: Wash, w: number, h: number, seed: number) {
  const { load = 0.8, wet = 0, edge = 0.55, wobble = 1 } = o;
  const src = await raster(o.svg, w, h);
  const m = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (fbm(x / 130, y / 130, seed) - 0.5) * 70 * wobble + (fbm(x / 16, y / 16, seed + 5) - 0.5) * 11 * wobble;
      const dy = (fbm(x / 130, y / 130, seed + 50) - 0.5) * 70 * wobble + (fbm(x / 16, y / 16, seed + 55) - 0.5) * 11 * wobble;
      const sx = clamp(Math.round(x + dx), 0, w - 1), sy = clamp(Math.round(y + dy), 0, h - 1);
      m[y * w + x] = src[sy * w + sx];
    }
  const near = await blurField(m, w, h, 3.2);
  const far = await blurField(m, w, h, 16);
  const soft = wet ? await blurField(m, w, h, wet) : await blurField(m, w, h, 0.7);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (soft[i] < 0.004) continue;
      // Wet areas alternate with crisp ones along the same outline.
      const wetness = wet ? smooth(0.42, 0.62, fbm(x / 210, y / 210, seed + 90)) : 0;
      const a = m[i] * (1 - wetness) + soft[i] * wetness;
      const crisp = near[i] > 0 ? m[i] : 0;
      const rim = crisp * (1 - wetness) * (clamp((1 - near[i]) * 2) * 0.75 + clamp((1 - far[i]) * 2) * 0.35);
      const flow = fbm(x / 190, y / 190, seed + 20, 5);
      const b = fbm(x / 95, y / 95, seed + 33, 5);
      const bloom = Math.exp(-(((b - 0.56) / 0.012) ** 2)) * 0.22 - smooth(0.56, 0.68, b) * 0.3;
      const grain = (noise(x / 1.7, y / 1.7, 901) - 0.5) * 0.22 + (fbm(x / 5, y / 5, 902, 2) - 0.5) * 0.35;
      let d = 0.35 + flow * 0.95 + bloom + rim * edge * 1.5;
      if (o.fade) {
        const [x0, y0, d0, x1, y1, d1] = o.fade;
        const t = clamp(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2));
        d *= d0 + (d1 - d0) * t;
      }
      out[i] = Math.max(0, a * load * d * (1 + grain));
    }
  return out;
}

/** Ink or gouache shape with a slightly ragged edge. */
export async function inkField(svg: string, w: number, h: number) {
  const src = await raster(svg, w, h, 0.4);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sx = clamp(Math.round(x + (fbm(x / 9, y / 9, 71, 3) - 0.5) * 6), 0, w - 1);
      const sy = clamp(Math.round(y + (fbm(x / 9, y / 9, 72, 3) - 0.5) * 6), 0, h - 1);
      out[y * w + x] = src[sy * w + sx] * (0.93 + 0.07 * noise(x / 2, y / 2, 73));
    }
  return out;
}

export type P = [number, number];
const bez = (p: P[], t: number): P => {
  const q = p.map((v) => [...v] as P);
  for (let k = q.length - 1; k > 0; k--) for (let i = 0; i < k; i++) q[i] = [q[i][0] + (q[i + 1][0] - q[i][0]) * t, q[i][1] + (q[i + 1][1] - q[i][1]) * t];
  return q[0];
};
/** Brush stroke with pressure: thin in, swell, thin out. */
export function stroke(p: P[], width: number, start = 0.1, end = 0.05, peak = 0.4) {
  const L: P[] = [], R: P[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48, a = bez(p, Math.max(0, t - 0.01)), b = bez(p, Math.min(1, t + 0.01)), c = bez(p, t);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const press = t < peak ? start + (1 - start) * Math.sin((t / peak) * Math.PI / 2) : end + (1 - end) * Math.cos(((t - peak) / (1 - peak)) * Math.PI / 2);
    const r = (width / 2) * press, nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
    L.push([c[0] + nx * r, c[1] + ny * r]);
    R.unshift([c[0] - nx * r, c[1] - ny * r]);
  }
  return `<path d="M${[...L, ...R].map((v) => v.map((n) => n.toFixed(1)).join(' ')).join('L')}Z"/>`;
}
/** Billowing plume: a run of growing circles along a curve. */
export function plume(p: P[], r0: number, r1: number, seed: number) {
  let s = '';
  for (let i = 0; i <= 34; i++) {
    const t = i / 34, [x, y] = bez(p, t);
    const r = (r0 + (r1 - r0) * t) * (0.82 + 0.4 * hash(i, 3, seed));
    s += `<circle cx="${x + (hash(i, 1, seed) - 0.5) * r * 0.5}" cy="${y}" r="${r}"/>`;
  }
  return s;
}

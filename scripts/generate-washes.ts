/**
 * "Velatura" site chrome: original watercolour + ink layers.
 *
 * Every scene is exported as separate alpha masks (one per wash, plus ink and white gouache).
 * CSS tints them with the section pigments and blends them with `multiply` by day and `screen`
 * by night, so one set of files serves both themes and the overlaps really mix in the browser.
 *
 * Usage: npx tsx scripts/generate-washes.ts [name…]   (default: all)
 * Scenes are independent: run one process per name to use several cores.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { clamp, density, inkField, plume, stroke, type Wash } from './lib/watercolor';

const OUT = path.resolve('src/assets/washes');

interface Scene { w: number; h: number; washes: Wash[]; ink?: string; lift?: string }
interface Layer { src: string; tint: string; x: number; y: number; w: number; h: number }

/** Pigment density (Beer-Lambert) → the alpha that gives the same tone under a flat multiply. */
const toAlpha = (d: number) => clamp((1 - Math.pow(0.6, d)) / 0.4);

/** Write a field as a cropped alpha mask; returns its box in percent of the scene. */
async function layer(file: string, tint: string, f: Float32Array, w: number, h: number): Promise<Layer> {
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (f[y * w + x] > 0.012) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const px = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) px[(y * cw + x) * 4 + 3] = clamp(f[(y + y0) * w + x + x0]) * 255;
  await sharp(px, { raw: { width: cw, height: ch, channels: 4 } }).resize({ width: Math.round(cw * 0.62) }).webp({ quality: 40, alphaQuality: 72 }).toFile(path.join(OUT, file));
  const pc = (v: number, of: number) => Math.round((v / of) * 10000) / 100;
  return { src: file, tint, x: pc(x0, w), y: pc(y0, h), w: pc(cw, w), h: pc(ch, h) };
}

async function render(name: string, { w, h, washes, ink, lift }: Scene, seed: number) {
  const layers = await Promise.all([
    ...washes.map(async (o, n) => layer(`${name}-${n + 1}.webp`, o.pigment, (await density(o, w, h, seed + n * 101)).map(toAlpha), w, h)),
    ...(ink ? [inkField(ink, w, h).then((f) => layer(`${name}-ink.webp`, 'ink', f, w, h))] : []),
    ...(lift ? [inkField(lift, w, h).then((f) => layer(`${name}-lift.webp`, 'lift', f, w, h))] : []),
  ]);
  await writeFile(path.join(OUT, `${name}.json`), JSON.stringify({ w, h, layers }) + '\n');
}

async function mask(name: string, svg: string, w: number, h: number, seed: number, wet = 0) {
  const d = await density({ svg, pigment: 'ink', load: 0.72, wet, edge: 0.7 }, w, h, seed);
  const px = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) px[i * 4 + 3] = clamp(d[i]) * 255;
  await sharp(px, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 40, alphaQuality: 80 }).toFile(path.join(OUT, `${name}.webp`));
}

const scenes: Record<string, Scene> = {
  // Home: the wok that gives the site its name; five pigments rise from it and overlap.
  home: {
    w: 1500, h: 1300,
    washes: [
      { svg: plume([[560, 930], [400, 760], [520, 580], [300, 400]], 55, 180, 1), pigment: 'home', load: 0.95, wet: 26, fade: [500, 950, 1.1, 260, 200, 0.75] },
      { svg: plume([[720, 930], [640, 720], [820, 560], [590, 270]], 55, 175, 2), pigment: 'contact', load: 0.85, wet: 22, fade: [700, 950, 1.1, 560, 120, 0.7] },
      { svg: plume([[830, 930], [960, 760], [720, 590], [910, 300]], 55, 190, 3), pigment: 'work', load: 0.95, wet: 20, fade: [830, 950, 1.1, 920, 100, 0.75] },
      { svg: plume([[950, 930], [1080, 770], [1010, 630], [1200, 480]], 45, 170, 4), pigment: 'about', load: 0.95, wet: 24, fade: [950, 950, 1.05, 1260, 380, 0.8] },
      { svg: plume([[640, 940], [560, 850], [700, 780], [560, 640]], 50, 110, 5), pigment: 'journal', load: 0.7, wet: 14 },
      { svg: '<path d="M430 1120Q560 1205 750 1210T1070 1120Q1150 1190 1230 1170Q1130 1246 760 1240T290 1180Q380 1180 430 1120Z"/>', pigment: 'home', load: 0.9, wet: 18 },
      { svg: '<ellipse cx="750" cy="945" rx="335" ry="52"/>', pigment: 'work', load: 1.25, wobble: 0.3 },
      { svg: '<circle cx="560" cy="935" r="52"/><circle cx="905" cy="938" r="58"/><circle cx="735" cy="920" r="40"/>', pigment: 'journal', load: 1.3, wobble: 0.35 },
    ],
    ink: [
      // wok body: one black mass, no outline
      '<path d="M352 958C420 1010 570 1036 750 1036S1080 1010 1148 958C1128 1100 990 1212 750 1212S372 1100 352 958Z"/>',
      // rim
      stroke([[345, 948], [440, 872], [1060, 872], [1155, 948]], 13, 0.7, 0.7, 0.5),
      // handle
      '<path d="M1130 962C1200 936 1290 896 1392 846C1424 832 1452 862 1428 886C1340 944 1230 990 1140 1010Z"/>',
      stroke([[352, 975], [300, 965], [276, 985], [318, 1022], [362, 1010]], 17, 0.8, 0.8, 0.5),
      // chopsticks
      stroke([[700, 930], [930, 700], [1190, 470]], 13, 0.35, 0.9, 0.95),
      stroke([[735, 935], [980, 730], [1240, 520]], 13, 0.35, 0.9, 0.95),
    ].join(''),
    // white gouache: the light that turns the black mass into iron
    lift: [
      stroke([[395, 1018], [430, 1110], [520, 1168], [640, 1190]], 11, 0.1, 0.02, 0.35),
      stroke([[418, 1036], [440, 1080], [482, 1116]], 6, 0.2, 0.05),
      stroke([[1190, 960], [1290, 916], [1385, 868]], 6, 0.1, 0.05),
    ].join(''),
  },

  // Work: three panels, one pigment, three loads (comics, illustrations, sketchbook).
  work: {
    w: 1000, h: 760,
    washes: [
      { svg: '<rect x="110" y="150" width="360" height="430" rx="80"/>', pigment: 'work', load: 1.15, wobble: 0.45 },
      { svg: '<rect x="350" y="90" width="330" height="380" rx="76"/>', pigment: 'work', load: 0.8, wobble: 0.45, wet: 16 },
      { svg: '<rect x="470" y="300" width="400" height="330" rx="76"/>', pigment: 'about', load: 0.7, wobble: 0.45 },
    ],
    ink: [
      // loaded brush across the panels
      stroke([[905, 85], [760, 260], [610, 430], [470, 590]], 30, 0.45, 0.8, 0.5),
      '<path d="M492 548C520 566 528 584 522 606C500 668 410 690 330 706C366 664 380 560 440 530C462 524 478 534 492 548Z"/>',
      stroke([[330, 706], [250, 730], [180, 690], [90, 716]], 34, 0.7, 0.02, 0.2),
    ].join(''),
    lift: [stroke([[486, 566], [450, 580], [420, 640]], 7, 0.2, 0.05), stroke([[512, 536], [480, 520], [500, 552]], 9, 0.6, 0.6)].join(''),
  },

  // Journal: ink boat between two layers of water.
  journal: {
    w: 1000, h: 760,
    washes: [
      { svg: '<circle cx="690" cy="260" r="140"/>', pigment: 'about', load: 0.95, wobble: 0.6 },
      { svg: '<path d="M70 470C160 330 250 250 340 330C400 380 440 290 540 330C680 390 800 400 930 470L930 520L70 520Z"/>', pigment: 'home', load: 0.8, wet: 12, fade: [0, 260, 1, 0, 520, 0.4] },
      { svg: '<path d="M50 470C250 440 700 450 950 480C970 560 930 660 880 690C600 720 300 700 110 680C60 620 40 540 50 470Z"/>', pigment: 'journal', load: 1.05, wet: 16 },
      { svg: '<path d="M160 580C400 560 600 590 860 575C880 620 840 650 800 655C560 668 360 660 200 650C160 630 150 600 160 580Z"/>', pigment: 'journal', load: 0.8 },
    ],
    ink: [
      '<path d="M300 520C400 545 560 545 690 505C672 560 640 590 600 598C500 606 420 602 360 590C330 576 312 550 300 520Z"/>',
      '<path d="M486 500C480 400 484 260 500 130C580 220 640 340 650 480C600 494 540 502 486 500Z"/>',
      '<path d="M466 498C410 500 370 492 336 482C380 400 430 310 474 226C464 320 464 410 466 498Z"/>',
      stroke([[478, 540], [480, 400], [488, 240], [494, 90]], 10, 0.9, 0.5, 0.5),
      stroke([[180, 230], [205, 200], [225, 226]], 9, 0.15, 0.4), stroke([[225, 226], [250, 196], [282, 218]], 9, 0.4, 0.05),
      stroke([[296, 160], [314, 138], [328, 158]], 7, 0.15, 0.4), stroke([[328, 158], [348, 134], [372, 150]], 7, 0.4, 0.05),
      stroke([[230, 640], [380, 622], [520, 652]], 9, 0.1, 0.02), stroke([[560, 636], [690, 622], [800, 640]], 8, 0.1, 0.02),
    ].join(''),
    lift: [stroke([[512, 190], [580, 290], [612, 440]], 7, 0.1, 0.05), stroke([[345, 545], [450, 562], [600, 552]], 6, 0.1, 0.05)].join(''),
  },

  // About: someone is home. A cat, all black mass, at a rounded window.
  about: {
    w: 1000, h: 760,
    washes: [
      { svg: '<rect x="210" y="70" width="580" height="560" rx="150"/>', pigment: 'about', load: 1, wobble: 0.45, fade: [0, 80, 0.6, 0, 630, 1.15] },
      { svg: '<circle cx="640" cy="240" r="110"/>', pigment: 'work', load: 0.8, wobble: 0.5 },
      { svg: '<path d="M215 470C330 400 420 450 520 420S700 380 790 440L786 560C740 640 260 640 220 570Z"/>', pigment: 'journal', load: 0.75, wobble: 0.5, wet: 10 },
    ],
    ink: [
      '<path d="M392 640C356 560 372 470 420 410C404 372 398 326 408 268C428 278 446 294 458 312C478 306 500 306 520 312C532 294 550 278 570 268C580 326 574 372 558 410C606 470 622 560 586 640Z"/>',
      stroke([[580, 622], [700, 660], [760, 560], [690, 520]], 34, 0.9, 0.45, 0.3),
      stroke([[130, 648], [380, 634], [640, 652], [880, 640]], 20, 0.15, 0.05),
    ].join(''),
    lift: [stroke([[572, 440], [606, 510], [592, 600]], 8, 0.1, 0.05), stroke([[562, 300], [566, 340], [552, 380]], 5, 0.1, 0.05)].join(''),
  },

  // Contact: a folded letter in flight.
  contact: {
    w: 1000, h: 760,
    washes: [
      { svg: plume([[180, 560], [320, 420], [420, 520], [620, 330]], 80, 190, 8), pigment: 'contact', load: 1, wet: 20 },
      { svg: plume([[330, 620], [520, 600], [640, 520], [800, 460]], 60, 120, 9), pigment: 'home', load: 0.8 },
    ],
    ink: [
      '<path d="M838 150C846 144 856 152 850 162L664 486C660 494 650 494 646 486L590 372Z"/>',
      '<path d="M822 146L560 352L402 300C392 296 392 286 402 282Z"/>',
      stroke([[560, 440], [470, 560], [330, 500], [300, 610]], 9, 0.5, 0.05, 0.1),
      stroke([[300, 610], [290, 690], [200, 690], [150, 650]], 7, 0.3, 0.02, 0.1),
    ].join(''),
    lift: stroke([[640, 380], [700, 300], [790, 210]], 6, 0.1, 0.05),
  },
};

const masks: [string, string, number, number, number, number][] = [
  ['wash-a', '<path d="M120 210C200 60 480 90 640 130S880 240 830 420S520 610 330 560S50 380 120 210Z"/>', 940, 680, 11, 24],
  ['wash-b', '<path d="M160 120C340 40 460 170 620 110S860 190 800 340S640 440 560 560S260 600 170 470S20 230 160 120Z"/>', 940, 680, 29, 0],
];

await mkdir(OUT, { recursive: true });
const only = process.argv.slice(2);
const wanted = (n: string) => !only.length || only.includes(n);
for (const [i, [name, scene]] of Object.entries(scenes).entries()) if (wanted(name)) await render(name, scene, 400 + i * 1000);
for (const [name, svg, w, h, seed, wet] of masks) if (wanted(name)) await mask(name, svg, w, h, seed, wet);

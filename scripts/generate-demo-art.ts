import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const MEDIA_DIR = path.join(ROOT, 'public', 'media');
const SITE_DIR = path.join(ROOT, 'public', 'site');

fs.mkdirSync(MEDIA_DIR, { recursive: true });
fs.mkdirSync(SITE_DIR, { recursive: true });

async function renderSvgToWebp(filename: string, svg: string, quality = 86): Promise<void> {
  const outPath = path.join(MEDIA_DIR, filename);
  const info = await sharp(Buffer.from(svg, 'utf8'))
    .webp({ quality, effort: 4 })
    .toFile(outPath);
  console.log(`Generated ${filename} (${info.width}x${info.height}, ${Math.round(info.size / 1024)} KiB)`);
}

function paperFilter(id = 'grain'): string {
  return `
    <filter id="${id}" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" result="noise"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.08  0 0 0 0 0.07  0 0 0 0 0.05  0 0 0 0.06 0" in="noise" result="tint"/>
      <feBlend mode="multiply" in="SourceGraphic" in2="tint"/>
    </filter>
  `;
}

function halftonePattern(id: string, color: string, r = 1.8, gap = 9, opacity = 0.28): string {
  return `
    <pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
      <circle cx="${gap / 2}" cy="${gap / 2}" r="${r}" fill="${color}" fill-opacity="${opacity}"/>
    </pattern>
  `;
}

function hatchPattern(id: string, color: string, gap = 10, opacity = 0.25): string {
  return `
    <pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">
      <line x1="0" y1="0" x2="0" y2="${gap}" stroke="${color}" stroke-width="1.6" stroke-opacity="${opacity}"/>
    </pattern>
  `;
}

function blueGridPattern(id: string, gap = 36): string {
  return `
    <pattern id="${id}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse">
      <path d="M ${gap} 0 L 0 0 0 ${gap}" fill="none" stroke="#6FC3DF" stroke-width="1" stroke-opacity="0.45"/>
    </pattern>
  `;
}

function demoWatermark(x: number, y: number, color = '#121317', opacity = 0.52): string {
  return `<text x="${x}" y="${y}" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" letter-spacing="2.5" fill="${color}" fill-opacity="${opacity}" text-anchor="end">DEMO PLACEHOLDER · NOT BY ANDREW CHEN</text>`;
}

// 1. Comic Cover — Paper Boat Crossing (1200x1600)
const comicCover = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600" viewBox="0 0 1200 1600">
  <defs>
    ${halftonePattern('dotsIndigo', '#3D4FC4', 3.4, 18, 0.22)}
    ${halftonePattern('dotsSky', '#121317', 2.2, 16, 0.14)}
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1E2558"/>
      <stop offset="52%" stop-color="#3D4FC4"/>
      <stop offset="100%" stop-color="#F2C94C"/>
    </linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#191D3D"/>
      <stop offset="100%" stop-color="#0E1020"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="1600" fill="#F6F2EA"/>
  <rect x="44" y="44" width="1112" height="1512" fill="url(#sky)" stroke="#121317" stroke-width="10"/>
  <rect x="44" y="44" width="1112" height="920" fill="url(#dotsIndigo)"/>
  <!-- Moon -->
  <circle cx="835" cy="405" r="195" fill="#F6F2EA" stroke="#121317" stroke-width="8"/>
  <circle cx="835" cy="405" r="176" fill="url(#dotsSky)"/>
  <!-- Distant clouds -->
  <g fill="#F6F2EA" stroke="#121317" stroke-width="6">
    <path d="M90 540 Q180 480 280 515 Q360 460 460 510 Q540 500 590 545 Z"/>
    <path d="M720 650 Q800 605 900 625 Q990 590 1070 645 Z"/>
  </g>
  <!-- Distant island ridge -->
  <path d="M44 910 Q240 815 430 870 Q640 785 830 865 Q1010 810 1156 890 L1156 985 L44 985 Z" fill="#121317"/>
  <!-- Water -->
  <rect x="44" y="965" width="1112" height="591" fill="url(#water)"/>
  <!-- Moon reflection -->
  <g fill="#F2C94C" fill-opacity="0.9">
    <rect x="700" y="998" width="270" height="14" rx="7"/>
    <rect x="640" y="1032" width="380" height="18" rx="9"/>
    <rect x="720" y="1074" width="240" height="14" rx="7"/>
    <rect x="665" y="1114" width="340" height="10" rx="5"/>
    <rect x="745" y="1152" width="190" height="8" rx="4"/>
  </g>
  <!-- Stylized wave ink lines -->
  <g fill="none" stroke="#8FD3EA" stroke-width="5" stroke-linecap="round">
    <path d="M90 1060 Q220 1030 350 1060 T600 1060"/>
    <path d="M120 1200 Q300 1165 480 1200 T840 1200"/>
    <path d="M220 1350 Q420 1315 620 1350 T1060 1350"/>
    <path d="M80 1445 Q260 1410 440 1445 T800 1445"/>
  </g>
  <!-- Hero paper boat -->
  <g transform="translate(525 1135) rotate(-5)">
    <polygon points="-240,-10 0,-215 110,-10" fill="#F6F2EA" stroke="#121317" stroke-width="9" stroke-linejoin="round"/>
    <polygon points="-20,-10 0,-215 245,-10" fill="#EDE7DA" stroke="#121317" stroke-width="9" stroke-linejoin="round"/>
    <polygon points="-310,-10 310,-10 215,125 -220,125" fill="#F6F2EA" stroke="#121317" stroke-width="9" stroke-linejoin="round"/>
    <polygon points="0,-10 310,-10 215,125 0,125" fill="#D8CFBE" stroke="#121317" stroke-width="9" stroke-linejoin="round"/>
    <!-- Vermilion seal stamp on sail -->
    <rect x="-105" y="-105" width="46" height="46" rx="4" fill="#B8321F" stroke="#121317" stroke-width="3"/>
    <text x="-82" y="-73" text-anchor="middle" font-family="serif" font-size="28" font-weight="700" fill="#F6F2EA">漫</text>
  </g>
  <!-- Comic Masthead Banner -->
  <rect x="88" y="88" width="660" height="205" fill="#F6F2EA" stroke="#121317" stroke-width="8"/>
  <rect x="98" y="98" width="660" height="205" fill="none" stroke="#F2C230" stroke-width="6"/>
  <text x="122" y="168" font-family="system-ui, -apple-system, sans-serif" font-size="70" font-weight="900" letter-spacing="-2" fill="#121317">PAPER BOAT</text>
  <text x="122" y="248" font-family="system-ui, -apple-system, sans-serif" font-size="70" font-weight="900" letter-spacing="-2" fill="#3D4FC4">CROSSING</text>
  <text x="122" y="279" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700" letter-spacing="3" fill="#121317">CHAPTER 01–02 · DEMO COMIC</text>
  ${demoWatermark(1120, 1525, '#F6F2EA', 0.72)}
</svg>`;

// Panel helper for 1200x1500 comic pages
function panelFrame(inner: string, badge: string, bg = '#F6F2EA'): string {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
    <rect width="1200" height="1500" fill="${bg}"/>
    <rect x="42" y="42" width="1116" height="1416" fill="none" stroke="#121317" stroke-width="10"/>
    ${inner}
    <rect x="64" y="64" width="96" height="50" fill="#121317"/>
    <text x="112" y="98" text-anchor="middle" font-family="system-ui, sans-serif" font-size="26" font-weight="800" fill="#F6F2EA">${badge}</text>
    ${demoWatermark(1134, 1434, '#121317', 0.45)}
  </svg>`;
}

const comic01 = panelFrame(`
  <defs>${halftonePattern('d1', '#3D4FC4', 2.8, 15, 0.25)}</defs>
  <rect x="47" y="47" width="1106" height="800" fill="#DDE6F5"/>
  <rect x="47" y="47" width="1106" height="800" fill="url(#d1)"/>
  <!-- Rain / dawn lines -->
  <g stroke="#121317" stroke-width="2" stroke-opacity="0.22">
    <line x1="200" y1="80" x2="140" y2="600"/>
    <line x1="480" y1="120" x2="410" y2="700"/>
    <line x1="880" y1="90" x2="820" y2="650"/>
    <line x1="1040" y1="140" x2="990" y2="690"/>
  </g>
  <!-- Bank edge -->
  <path d="M47 720 Q360 660 680 790 L1153 960 L1153 1453 L47 1453 Z" fill="#C9D0C0" stroke="#121317" stroke-width="8"/>
  <!-- River reeds -->
  <g stroke="#121317" stroke-width="6" fill="none" stroke-linecap="round">
    <path d="M160 880 Q180 650 130 510"/>
    <path d="M210 910 Q260 670 250 540"/>
    <path d="M1020 1120 Q990 920 1050 780"/>
  </g>
  <!-- Water corner -->
  <path d="M47 930 Q430 900 760 1120 Q950 1245 1153 1280 L1153 1453 L47 1453 Z" fill="#3D4FC4" stroke="#121317" stroke-width="7"/>
  <!-- Small paper boat resting on edge -->
  <g transform="translate(590 1025) rotate(11)">
    <polygon points="-130,-10 0,-120 140,-10" fill="#F6F2EA" stroke="#121317" stroke-width="7"/>
    <polygon points="-175,-10 175,-10 120,68 -125,68" fill="#F6F2EA" stroke="#121317" stroke-width="7"/>
  </g>
  <!-- Hand-lettered caption box -->
  <rect x="78" y="1210" width="540" height="122" fill="#F6F2EA" stroke="#121317" stroke-width="6"/>
  <text x="108" y="1264" font-family="system-ui, sans-serif" font-size="30" font-weight="700" fill="#121317">Before dawn, someone leaves</text>
  <text x="108" y="1306" font-family="system-ui, sans-serif" font-size="30" font-weight="700" fill="#121317">a folded boat on the wet bank.</text>
`, '01');

const comic02 = panelFrame(`
  <defs>${hatchPattern('h2', '#121317', 12, 0.2)}</defs>
  <rect x="47" y="47" width="1106" height="1406" fill="#E8EEF8"/>
  <!-- Speed lines pulling right -->
  <g stroke="#3D4FC4" stroke-width="3.5" stroke-opacity="0.32">
    <line x1="60" y1="220" x2="1120" y2="290"/>
    <line x1="60" y1="360" x2="1140" y2="410"/>
    <line x1="60" y1="530" x2="1130" y2="520"/>
    <line x1="60" y1="1080" x2="1120" y2="1040"/>
    <line x1="60" y1="1260" x2="1120" y2="1190"/>
  </g>
  <!-- Rippling water bands -->
  <path d="M47 640 Q320 580 600 650 T1153 630 L1153 1453 L47 1453 Z" fill="#2A398E" stroke="#121317" stroke-width="8"/>
  <path d="M47 640 Q320 580 600 650 T1153 630 L1153 1453 L47 1453 Z" fill="url(#h2)"/>
  <path d="M47 840 Q300 780 620 845 T1153 815" fill="none" stroke="#F6F2EA" stroke-width="7"/>
  <path d="M47 1040 Q360 980 690 1055 T1153 1020" fill="none" stroke="#8FD3EA" stroke-width="6"/>
  <!-- Boat moving briskly -->
  <g transform="translate(650 755) rotate(-7)">
    <polygon points="-190,-10 0,-165 200,-10" fill="#F6F2EA" stroke="#121317" stroke-width="8"/>
    <polygon points="-245,-10 245,-10 170,96 -175,96" fill="#F6F2EA" stroke="#121317" stroke-width="8"/>
    <polygon points="0,-10 245,-10 170,96 0,96" fill="#EDE7DA" stroke="#121317" stroke-width="8"/>
  </g>
  <!-- Splash SFX -->
  <text x="200" y="540" font-family="system-ui, sans-serif" font-size="96" font-weight="900" font-style="italic" fill="#F2C230" stroke="#121317" stroke-width="6">SPLASH!</text>
  <!-- Wake lines -->
  <g stroke="#F6F2EA" stroke-width="7" stroke-linecap="round">
    <line x1="210" y1="810" x2="405" y2="800"/>
    <line x1="150" y1="855" x2="365" y2="840"/>
  </g>
`, '02');

const comic03 = panelFrame(`
  <defs>${halftonePattern('d3', '#121317', 3, 14, 0.25)}</defs>
  <rect x="47" y="47" width="1106" height="1406" fill="#1C1E24"/>
  <!-- Bridge arch silhouette -->
  <path d="M47 47 L1153 47 L1153 960 L980 960 A380 380 0 0 0 220 960 L47 960 Z" fill="#121317"/>
  <!-- Bright arch opening -->
  <path d="M220 960 A380 380 0 0 1 980 960 Z" fill="#F2C94C"/>
  <path d="M220 960 A380 380 0 0 1 980 960 Z" fill="url(#d3)"/>
  <!-- Stone masonry seams -->
  <g stroke="#5E5A52" stroke-width="4" fill="none">
    <path d="M47 420 H1153"/>
    <path d="M47 520 H1153"/>
    <line x1="260" y1="420" x2="260" y2="520"/>
    <line x1="600" y1="420" x2="600" y2="520"/>
    <line x1="940" y1="420" x2="940" y2="520"/>
  </g>
  <!-- Water in shadow -->
  <rect x="47" y="960" width="1106" height="493" fill="#16192C"/>
  <rect x="260" y="960" width="680" height="493" fill="#F2C94C" fill-opacity="0.18"/>
  <!-- Tiny glowing boat in silhouette -->
  <g transform="translate(600 1075)">
    <polygon points="-95,-5 0,-88 100,-5" fill="#F6F2EA" stroke="#121317" stroke-width="6"/>
    <polygon points="-125,-5 125,-5 88,48 -88,48" fill="#F6F2EA" stroke="#121317" stroke-width="6"/>
  </g>
  <!-- Caption -->
  <rect x="78" y="1210" width="590" height="122" fill="#F6F2EA" stroke="#121317" stroke-width="6"/>
  <text x="108" y="1264" font-family="system-ui, sans-serif" font-size="30" font-weight="700" fill="#121317">Under the stone arch, the city</text>
  <text x="108" y="1306" font-family="system-ui, sans-serif" font-size="30" font-weight="700" fill="#121317">falls quiet enough to hear the tide.</text>
`, '03');

const comic04 = panelFrame(`
  <defs>${halftonePattern('d4', '#B8321F', 2.8, 16, 0.2)}</defs>
  <rect x="47" y="47" width="1106" height="1406" fill="#F6E5C8"/>
  <rect x="47" y="47" width="1106" height="620" fill="url(#d4)"/>
  <!-- Horizon & warm sun -->
  <circle cx="600" cy="640" r="245" fill="#B8321F" stroke="#121317" stroke-width="8"/>
  <!-- Horizontal bridge deck & distant cranes -->
  <path d="M47 760 H1153" stroke="#121317" stroke-width="10"/>
  <g stroke="#121317" stroke-width="8" fill="none">
    <path d="M180 760 V560 L290 610"/>
    <path d="M980 760 V520 L860 580"/>
    <line x1="940" y1="760" x2="980" y2="520"/>
  </g>
  <!-- Water -->
  <rect x="47" y="760" width="1106" height="693" fill="#22306E"/>
  <g fill="#F6E5C8" fill-opacity="0.75">
    <rect x="420" y="805" width="360" height="14" rx="7"/>
    <rect x="480" y="850" width="240" height="12" rx="6"/>
    <rect x="450" y="896" width="300" height="10" rx="5"/>
  </g>
  <!-- Boat silhouette heading into the harbor -->
  <g transform="translate(600 1070) scale(1.15)">
    <polygon points="-110,-6 0,-105 112,-6" fill="#F6F2EA" stroke="#121317" stroke-width="7"/>
    <polygon points="-145,-6 145,-6 104,58 -104,58" fill="#F6F2EA" stroke="#121317" stroke-width="7"/>
  </g>
  <rect x="78" y="160" width="490" height="90" fill="#F6F2EA" stroke="#121317" stroke-width="6"/>
  <text x="108" y="218" font-family="system-ui, sans-serif" font-size="30" font-weight="700" fill="#121317">Harbor lights open ahead.</text>
`, '04');

const comic05 = panelFrame(`
  <defs>${hatchPattern('h5', '#3D4FC4', 10, 0.22)}</defs>
  <rect x="47" y="47" width="1106" height="1406" fill="#1B223C"/>
  <!-- Close-up split panel -->
  <rect x="86" y="130" width="1028" height="540" fill="#F6F2EA" stroke="#121317" stroke-width="8"/>
  <rect x="86" y="130" width="1028" height="540" fill="url(#h5)"/>
  <!-- Lantern glow -->
  <circle cx="830" cy="390" r="160" fill="#F2C94C" stroke="#121317" stroke-width="8"/>
  <circle cx="830" cy="390" r="95" fill="#FF7A66"/>
  <!-- Boat prow close-up -->
  <g transform="translate(360 490) rotate(-14)">
    <polygon points="-240,120 0,-180 260,120" fill="#F6F2EA" stroke="#121317" stroke-width="10"/>
    <line x1="0" y1="-180" x2="20" y2="120" stroke="#121317" stroke-width="7"/>
  </g>
  <!-- Bottom panel: reflection & speech bubble -->
  <rect x="86" y="720" width="1028" height="630" fill="#2A398E" stroke="#121317" stroke-width="8"/>
  <ellipse cx="600" cy="1080" rx="340" ry="70" fill="#F2C94C" fill-opacity="0.35"/>
  <!-- Speech bubble -->
  <path d="M160 800 H840 Q880 800 880 840 V970 Q880 1010 840 1010 H420 L340 1085 L360 1010 H160 Q120 1010 120 970 V840 Q120 800 160 800 Z" fill="#F6F2EA" stroke="#121317" stroke-width="7"/>
  <text x="165" y="886" font-family="system-ui, sans-serif" font-size="38" font-weight="800" fill="#121317">"Wait for the ferry wake —</text>
  <text x="165" y="946" font-family="system-ui, sans-serif" font-size="38" font-weight="800" fill="#3D4FC4">it carries paper farthest."</text>
`, '05');

const comic06 = panelFrame(`
  <defs>${halftonePattern('d6', '#22775A', 2.8, 16, 0.2)}</defs>
  <rect x="47" y="47" width="1106" height="1406" fill="#F6F2EA"/>
  <rect x="47" y="47" width="1106" height="820" fill="url(#d6)"/>
  <!-- Quiet sunrise ring -->
  <circle cx="600" cy="540" r="280" fill="none" stroke="#121317" stroke-width="6" stroke-dasharray="18 14"/>
  <circle cx="600" cy="540" r="185" fill="#F2C230" stroke="#121317" stroke-width="8"/>
  <!-- Calm sea -->
  <rect x="47" y="840" width="1106" height="613" fill="#EDE7DA" stroke="#121317" stroke-width="8"/>
  <g stroke="#121317" stroke-width="5" stroke-linecap="round">
    <line x1="160" y1="960" x2="1040" y2="960"/>
    <line x1="260" y1="1040" x2="940" y2="1040"/>
    <line x1="380" y1="1120" x2="820" y2="1120"/>
  </g>
  <!-- Distant tiny boat -->
  <g transform="translate(600 840) scale(0.75)">
    <polygon points="-100,-5 0,-95 102,-5" fill="#F6F2EA" stroke="#121317" stroke-width="8"/>
    <polygon points="-130,-5 130,-5 92,48 -92,48" fill="#F6F2EA" stroke="#121317" stroke-width="8"/>
  </g>
  <!-- End stamp -->
  <rect x="430" y="1205" width="340" height="110" fill="#B8321F" stroke="#121317" stroke-width="6"/>
  <text x="600" y="1272" text-anchor="middle" font-family="system-ui, sans-serif" font-size="44" font-weight="900" letter-spacing="6" fill="#F6F2EA">END · 完</text>
`, '06');

// 2. Illustrations (1200x1600 screenprint posters)
const illuNoodle = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600" viewBox="0 0 1200 1600">
  <defs>
    ${hatchPattern('hIllu', '#B8321F', 12, 0.24)}
    ${halftonePattern('dIllu', '#121317', 3.2, 16, 0.16)}
  </defs>
  <rect width="1200" height="1600" fill="#F6F2EA"/>
  <rect x="56" y="56" width="1088" height="1488" fill="#121317"/>
  <rect x="86" y="86" width="1028" height="1428" fill="#F6F2EA"/>
  <rect x="86" y="86" width="1028" height="900" fill="url(#hIllu)"/>
  <!-- Big vermilion poster circle -->
  <circle cx="600" cy="600" r="370" fill="#B8321F" stroke="#121317" stroke-width="10"/>
  <circle cx="600" cy="600" r="332" fill="none" stroke="#F6F2EA" stroke-width="5" stroke-dasharray="14 10"/>
  <!-- Stylized bowl & rising steam ribbons -->
  <g fill="none" stroke="#F6F2EA" stroke-width="18" stroke-linecap="round">
    <path d="M470 540 C430 460 510 380 470 290"/>
    <path d="M600 520 C560 430 640 350 600 260"/>
    <path d="M730 540 C690 460 770 380 730 290"/>
  </g>
  <path d="M310 620 H890 C870 810 740 885 600 885 C460 885 330 810 310 620 Z" fill="#F6F2EA" stroke="#121317" stroke-width="10"/>
  <rect x="470" y="885" width="260" height="44" fill="#121317"/>
  <!-- Chopsticks -->
  <line x1="250" y1="535" x2="940" y2="615" stroke="#121317" stroke-width="16" stroke-linecap="round"/>
  <line x1="265" y1="565" x2="935" y2="635" stroke="#F2C230" stroke-width="8" stroke-linecap="round"/>
  <!-- Poster footer -->
  <rect x="86" y="1010" width="1028" height="504" fill="#EDE7DA" stroke="#121317" stroke-width="8"/>
  <rect x="86" y="1010" width="1028" height="504" fill="url(#dIllu)"/>
  <text x="140" y="1165" font-family="system-ui, sans-serif" font-size="96" font-weight="900" letter-spacing="-3" fill="#121317">LATE BOWL</text>
  <text x="140" y="1260" font-family="system-ui, sans-serif" font-size="44" font-weight="800" fill="#B8321F">SCREENPRINT STUDY · 01</text>
  <!-- Red seal -->
  <rect x="920" y="1250" width="128" height="128" fill="#B8321F" stroke="#121317" stroke-width="6"/>
  <text x="984" y="1338" text-anchor="middle" font-family="serif" font-size="78" font-weight="700" fill="#F6F2EA">画</text>
  ${demoWatermark(1070, 1475, '#121317', 0.55)}
</svg>`;

const illuGarden = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
  <defs>
    ${hatchPattern('hGard', '#22775A', 14, 0.22)}
  </defs>
  <rect width="1200" height="1500" fill="#F6F2EA"/>
  <rect x="52" y="52" width="1096" height="1396" fill="#EDE7DA" stroke="#121317" stroke-width="10"/>
  <!-- Moon gate wall -->
  <rect x="52" y="52" width="1096" height="1060" fill="#F6F2EA"/>
  <rect x="52" y="52" width="1096" height="1060" fill="url(#hGard)"/>
  <circle cx="600" cy="600" r="380" fill="#121317"/>
  <circle cx="600" cy="600" r="350" fill="#F6F2EA"/>
  <!-- Courtyard bamboo / ink strokes -->
  <g stroke="#22775A" stroke-width="14" stroke-linecap="round">
    <path d="M440 930 C460 720 430 500 470 280"/>
    <path d="M510 940 C540 730 520 560 560 360"/>
  </g>
  <g fill="#121317">
    <ellipse cx="410" cy="480" rx="54" ry="13" transform="rotate(-24 410 480)"/>
    <ellipse cx="520" cy="420" rx="58" ry="14" transform="rotate(18 520 420)"/>
    <ellipse cx="620" cy="520" rx="48" ry="12" transform="rotate(-14 620 520)"/>
    <ellipse cx="450" cy="640" rx="52" ry="13" transform="rotate(26 450 640)"/>
    <ellipse cx="595" cy="660" rx="44" ry="11" transform="rotate(-22 595 660)"/>
  </g>
  <!-- Vermilion moon -->
  <circle cx="760" cy="420" r="78" fill="#B8321F"/>
  <!-- Courtyard floor & caption -->
  <rect x="52" y="1112" width="1096" height="336" fill="#F6F2EA" stroke="#121317" stroke-width="10"/>
  <text x="108" y="1240" font-family="system-ui, sans-serif" font-size="68" font-weight="900" letter-spacing="-2" fill="#121317">MOON GATE STUDY</text>
  <text x="108" y="1310" font-family="system-ui, sans-serif" font-size="30" font-weight="700" fill="#B8321F">DEMO POSTER · INK &amp; VERMILION</text>
  ${demoWatermark(1100, 1405, '#121317', 0.52)}
</svg>`;

// 3. Sketchbook studies (1400x1050 horizontal notebook sheets with blue pencil grid)
function sketchSheet(title: string, subtitle: string, drawingSvg: string): string {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1050" viewBox="0 0 1400 1050">
    <defs>${blueGridPattern('bgrid', 40)}</defs>
    <rect width="1400" height="1050" fill="#F6F2EA"/>
    <rect x="40" y="40" width="1320" height="970" fill="url(#bgrid)" stroke="#6FC3DF" stroke-width="4"/>
    <!-- Tape strips -->
    <rect x="85" y="18" width="180" height="46" fill="#F2C230" fill-opacity="0.72" transform="rotate(-3 175 41)"/>
    <rect x="1120" y="16" width="190" height="46" fill="#F2C230" fill-opacity="0.72" transform="rotate(4 1215 39)"/>
    ${drawingSvg}
    <text x="84" y="114" font-family="system-ui, sans-serif" font-size="40" font-weight="800" fill="#1F6E8C">${title}</text>
    <text x="84" y="156" font-family="system-ui, sans-serif" font-size="24" font-weight="700" letter-spacing="2" fill="#5E5A52">${subtitle}</text>
    ${demoWatermark(1325, 980, '#1F6E8C', 0.65)}
  </svg>`;
}

const sketchStation01 = sketchSheet('PLATFORM ROUGHS · 01', 'BLUE PENCIL PERSPECTIVE + INK OVERLAY', `
  <!-- Perspective rays -->
  <g stroke="#6FC3DF" stroke-width="2.5" stroke-dasharray="10 8">
    <line x1="700" y1="520" x2="60" y2="240"/>
    <line x1="700" y1="520" x2="1340" y2="240"/>
    <line x1="700" y1="520" x2="60" y2="920"/>
    <line x1="700" y1="520" x2="1340" y2="920"/>
  </g>
  <!-- Canopy and pillars in loose ink -->
  <g fill="none" stroke="#121317" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M120 330 L700 480 L1280 330"/>
    <path d="M170 345 L170 790"/>
    <path d="M400 402 L400 710"/>
    <path d="M1000 402 L1000 710"/>
    <path d="M1230 345 L1230 790"/>
    <path d="M110 860 L700 540 L1290 860"/>
    <!-- Train car outline -->
    <rect x="520" y="455" width="360" height="190" rx="18" fill="#F6F2EA" fill-opacity="0.7"/>
    <rect x="560" y="490" width="110" height="80"/>
    <rect x="730" y="490" width="110" height="80"/>
  </g>
  <!-- Quick commuter gesture figures -->
  <g fill="none" stroke="#1F6E8C" stroke-width="5" stroke-linecap="round">
    <circle cx="290" cy="605" r="22"/>
    <path d="M290 627 V720 M265 660 L315 660 M290 720 L270 800 M290 720 L315 800"/>
    <circle cx="1110" cy="625" r="20"/>
    <path d="M1110 645 V735 M1085 675 L1135 675 M1110 735 L1090 810 M1110 735 L1130 810"/>
  </g>
`);

const sketchStation02 = sketchSheet('SIGNAGE &amp; CROWD · 02', 'MARGIN STUDIES · 未完成', `
  <g fill="none" stroke="#121317" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">
    <!-- Hanging signboard -->
    <line x1="360" y1="200" x2="360" y2="300"/>
    <line x1="780" y1="200" x2="780" y2="300"/>
    <rect x="280" y="300" width="580" height="150" fill="#F6F2EA"/>
    <line x1="320" y1="365" x2="740" y2="365" stroke="#1F6E8C" stroke-width="9"/>
    <line x1="320" y1="410" x2="590" y2="410" stroke="#121317" stroke-width="6"/>
    <!-- Arrow study -->
    <path d="M980 375 H1160 M1120 335 L1160 375 L1120 415"/>
    <!-- Coffee cup & sketchbook corner -->
    <rect x="920" y="560" width="280" height="220" rx="10" fill="#EDE7DA"/>
    <path d="M200 620 H520 L485 830 H235 Z" fill="#F6F2EA"/>
    <path d="M200 620 H520" stroke-width="9"/>
    <path d="M510 660 C585 660 585 770 495 770"/>
  </g>
  <!-- Blue annotation notes -->
  <text x="955" y="640" font-family="system-ui, sans-serif" font-size="24" font-weight="700" fill="#1F6E8C">KEEP MARGIN</text>
  <text x="955" y="680" font-family="system-ui, sans-serif" font-size="24" font-weight="700" fill="#1F6E8C">OPEN FOR SFX</text>
  <path d="M620 710 Q760 660 895 660" fill="none" stroke="#6FC3DF" stroke-width="4" stroke-dasharray="8 6"/>
`);

const sketchBridge01 = sketchSheet('BEAT THUMBNAILS · 01', 'PANEL FLOW &amp; RHYTHM EXPLORATION', `
  <!-- 3 rough comic panels -->
  <g stroke="#121317" stroke-width="6" fill="#F6F2EA">
    <rect x="110" y="250" width="350" height="540"/>
    <rect x="525" y="250" width="350" height="250"/>
    <rect x="525" y="540" width="350" height="250"/>
    <rect x="940" y="250" width="350" height="540"/>
  </g>
  <!-- Rough internal strokes -->
  <g fill="none" stroke="#1F6E8C" stroke-width="5" stroke-linecap="round">
    <circle cx="285" cy="400" r="70"/>
    <path d="M140 620 Q285 560 430 620"/>
    <path d="M560 420 Q700 310 840 420"/>
    <path d="M560 660 L840 660"/>
    <path d="M975 560 Q1115 440 1255 560"/>
    <path d="M1030 700 L1200 700"/>
  </g>
  <text x="130" y="845" font-family="system-ui, sans-serif" font-size="24" font-weight="700" fill="#1F6E8C">WIDE ESTABLISHING</text>
  <text x="545" y="845" font-family="system-ui, sans-serif" font-size="24" font-weight="700" fill="#1F6E8C">TWO-BEAT PAUSE</text>
  <text x="960" y="845" font-family="system-ui, sans-serif" font-size="24" font-weight="700" fill="#1F6E8C">QUIET RELEASE</text>
`);

const sketchBridge02 = sketchSheet('BRIDGE ARCH STUDY · 02', 'INK WEIGHT &amp; SHADOW BLOCKING', `
  <path d="M160 800 V360 H1240 V800 H1020 A320 320 0 0 0 380 800 Z" fill="#121317"/>
  <path d="M380 800 A320 320 0 0 1 1020 800 Z" fill="#F6F2EA" stroke="#1F6E8C" stroke-width="5"/>
  <g stroke="#6FC3DF" stroke-width="3">
    <line x1="700" y1="240" x2="700" y2="870"/>
    <line x1="160" y1="500" x2="1240" y2="500"/>
  </g>
  <text x="165" y="295" font-family="system-ui, sans-serif" font-size="26" font-weight="700" fill="#1F6E8C">SOLID BLACK SHAPE VS. OPEN PAPER</text>
`);

// 4. Journal Cover — Ferry Crossing Notes (1400x1050 ochre/sepia carnet de voyage)
const journalFerry = `
<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1050" viewBox="0 0 1400 1050">
  <defs>
    ${halftonePattern('dJ', '#8C5A1E', 2.4, 15, 0.2)}
    <linearGradient id="washSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F6EDD9"/>
      <stop offset="100%" stop-color="#E7C998"/>
    </linearGradient>
    <linearGradient id="washSea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8C5A1E" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#5E3E16" stop-opacity="0.72"/>
    </linearGradient>
  </defs>
  <rect width="1400" height="1050" fill="#F3EADB"/>
  <rect x="44" y="44" width="1312" height="962" fill="url(#washSky)" stroke="#121317" stroke-width="8"/>
  <rect x="44" y="44" width="1312" height="540" fill="url(#dJ)"/>
  <!-- Loose watercolor sun wash -->
  <circle cx="990" cy="300" r="145" fill="#E0A35C" fill-opacity="0.7"/>
  <!-- Distant headland -->
  <path d="M44 590 Q240 500 460 555 Q720 495 960 565 Q1160 520 1356 580 L1356 640 L44 640 Z" fill="#8C5A1E" fill-opacity="0.52"/>
  <!-- Sea wash -->
  <rect x="44" y="610" width="1312" height="396" fill="url(#washSea)"/>
  <!-- Ink ferry boat -->
  <g transform="translate(520 565)">
    <path d="M-210 50 H260 L215 110 H-180 Z" fill="#F6F2EA" stroke="#121317" stroke-width="7" stroke-linejoin="round"/>
    <rect x="-130" y="-25" width="250" height="75" fill="#EDE7DA" stroke="#121317" stroke-width="7"/>
    <rect x="-85" y="-5" width="44" height="28" fill="#8C5A1E"/>
    <rect x="-25" y="-5" width="44" height="28" fill="#8C5A1E"/>
    <rect x="35" y="-5" width="44" height="28" fill="#8C5A1E"/>
    <rect x="-40" y="-75" width="42" height="50" fill="#B8321F" stroke="#121317" stroke-width="6"/>
    <!-- Smoke puff -->
    <circle cx="-18" cy="-115" r="24" fill="#F6F2EA" fill-opacity="0.82" stroke="#121317" stroke-width="4"/>
    <circle cx="28" cy="-140" r="32" fill="#F6F2EA" fill-opacity="0.72" stroke="#121317" stroke-width="4"/>
  </g>
  <!-- Water ink lines -->
  <g stroke="#121317" stroke-width="4" stroke-opacity="0.55" stroke-linecap="round">
    <line x1="180" y1="735" x2="900" y2="735"/>
    <line x1="280" y1="800" x2="1120" y2="800"/>
    <line x1="140" y1="865" x2="720" y2="865"/>
  </g>
  <!-- Field note corner tag -->
  <rect x="78" y="78" width="320" height="72" fill="#F6F2EA" stroke="#121317" stroke-width="5"/>
  <text x="102" y="124" font-family="system-ui, sans-serif" font-size="24" font-weight="800" letter-spacing="2" fill="#8C5A1E">CARNET · JOURNAL</text>
  ${demoWatermark(1320, 976, '#F6F2EA', 0.8)}
</svg>`;

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="4" y="4" width="56" height="56" rx="8" fill="#B8321F" stroke="#121317" stroke-width="4"/>
  <text x="32" y="44" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="800" fill="#F6F2EA">首</text>
</svg>
`;

async function main(): Promise<void> {
  await renderSvgToWebp('demo-comic-cover.webp', comicCover);
  await renderSvgToWebp('demo-comic-01.webp', comic01);
  await renderSvgToWebp('demo-comic-02.webp', comic02);
  await renderSvgToWebp('demo-comic-03.webp', comic03);
  await renderSvgToWebp('demo-comic-04.webp', comic04);
  await renderSvgToWebp('demo-comic-05.webp', comic05);
  await renderSvgToWebp('demo-comic-06.webp', comic06);
  await renderSvgToWebp('demo-illu-noodle-night.webp', illuNoodle);
  await renderSvgToWebp('demo-illu-red-seal-garden.webp', illuGarden);
  await renderSvgToWebp('demo-sketch-station-01.webp', sketchStation01);
  await renderSvgToWebp('demo-sketch-station-02.webp', sketchStation02);
  await renderSvgToWebp('demo-sketch-bridge-01.webp', sketchBridge01);
  await renderSvgToWebp('demo-sketch-bridge-02.webp', sketchBridge02);
  await renderSvgToWebp('demo-journal-ferry.webp', journalFerry);

  fs.writeFileSync(path.join(SITE_DIR, 'favicon.svg'), faviconSvg, 'utf8');
  console.log('Generated public/site/favicon.svg');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

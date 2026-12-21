{
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), mouse = matchMedia('(hover: hover) and (pointer: fine)'), night = matchMedia('(prefers-color-scheme: dark)');

const S = {
  home: { n: 'Home', z: '首', i: 'Azzurro di china', t: 'Stir Fried Liver', p: 'Comics, illustrations and a travel journal by Andrew Chen, tossed together over high heat.', a: [['Read the comic', '#lettore'], ['Browse work', '#work']], alt: 'An ink wok with five overlapping watercolour vapours rising from it' },
  work: { n: 'Work', z: '作', i: 'Cinabro', t: 'Drawn in order, and out of it', p: 'Comics to read in sequence, posters to look at twice, sketchbooks still wet.', a: [['Read the comic', '#lettore'], ['Ask about a print', '#contact']], alt: 'A loaded ink brush across three overlapping washes' },
  journal: { n: 'Journal', z: '旅', i: 'Verderame', t: 'Notes from the crossing', p: 'Travel, photographs and long afternoons, in English and Chinese.', a: [['See the work', '#work'], ['Who writes this', '#about']], alt: 'An ink sailing boat on green water under a yellow sun' },
  about: { n: 'About', z: '我', i: 'Miele', t: 'Who is cooking', p: 'A short biography will sit here once Andrew has approved it.', a: [['See the work', '#work'], ['Get in touch', '#contact']], alt: 'A black cat seen from behind at a rounded yellow window' },
  contact: { n: 'Contact', z: '信', i: 'Malva', t: 'Send a paper plane', p: 'Letters, commissions and good recipes. Approved links will land here.', a: [['See the work', '#work'], ['Read the journal', '#journal']], alt: 'An ink paper plane over violet and blue washes' },
};
const K = Object.keys(S);

/* ------------------------------------------------------------------ theme
   The painted scheme is measured, not assumed: blending, icon and colours can never disagree,
   whoever sets the theme (this button, the system or a host page). */
const probe = document.body.appendChild(document.createElement('i'));
probe.hidden = true; probe.style.color = 'light-dark(rgb(1, 1, 1), rgb(2, 2, 2))';
const th = $('#theme');
const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v1.5M12 20v1.5M2.5 12H4M20 12h1.5M5.3 5.3l1 1M17.7 17.7l1 1M5.3 18.7l1-1M17.7 6.3l1-1"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 14.6A8.8 8.8 0 0 1 9.4 3.5a.6.6 0 0 0-.8-.7 9.8 9.8 0 1 0 12.6 12.6.6.6 0 0 0-.7-.8Z"/></svg>';
const sync = () => {
  const s = getComputedStyle(probe).color.includes('2') ? 'dark' : 'light';
  if (root.dataset.scheme === s && th.innerHTML) return;
  root.dataset.scheme = s;
  th.innerHTML = s === 'dark' ? SUN : MOON;
  th.setAttribute('aria-label', s === 'dark' ? 'Passa al tema chiaro' : 'Passa al tema scuro');
  palette();
};
const setTheme = (t) => { root.dataset.theme = t; root.style.setProperty('color-scheme', t, 'important'); sync(); };
th.onclick = () => {
  const t = root.dataset.scheme === 'dark' ? 'light' : 'dark';
  if (calm.matches || !document.startViewTransition) setTheme(t);
  else document.startViewTransition(() => setTheme(t));
};
const narrow = matchMedia('(max-width:51.25em)'), seat = () => (narrow.matches ? document.body : $('.bar')).append(th);
seat(); th.hidden = false; narrow.addEventListener('change', seat);

function palette() {
  const box = $('#pal'), cx = document.createElement('canvas').getContext('2d');
  box.innerHTML = K.map((k) => `<article data-section="${k}"><div class="sw sq">${['wash', 'pigment', 'deep', 'vivid'].map((v) => `<i style="background:var(--${v})"><span class="sq"></span></i>`).join('')}</div><h3>${S[k].i}</h3><span class="small muted">${S[k].n}</span></article>`).join('');
  $$('i', box).forEach((i) => { cx.fillStyle = getComputedStyle(i).backgroundColor; i.firstChild.textContent = cx.fillStyle.toUpperCase(); });
}
sync();
new MutationObserver(sync).observe(root, { attributeFilter: ['data-theme', 'style', 'class'] });
night.addEventListener('change', sync);

/* ------------------------------------------------------------------ the drop
   Two drops share the bar. One rests on the current item, the other is spare. On selection they
   swap roles: the new pigment flows in, the old one follows it, mixes with it and dries. */
const nav = $('.bar nav');
nav.insertAdjacentHTML('beforeend', K.map((k) => `<a href="#${k}" data-k="${k}" data-t="${S[k].n}">${S[k].n}</a>`).join(''));
const links = $$('a', nav);
let [rest, spare] = $$('.drop', nav), current, hovered = null, timer;
const box = (a, inset = 0) => [a.offsetLeft + inset, nav.offsetWidth - a.offsetLeft - a.offsetWidth + inset];
const at = (d) => { const c = getComputedStyle(d); return [parseFloat(c.left) || 0, parseFloat(c.right) || 0]; };
const move = (d, [l, r], still) => {
  if (still || calm.matches) { d.style.setProperty('--tl', '0ms'); d.style.setProperty('--tr', '0ms'); }
  else {
    const right = l > at(d)[0]; // the edge facing the destination leads, the other lags
    d.style.setProperty('--tl', `var(--t-${right ? 'trail' : 'lead'})`);
    d.style.setProperty('--tr', `var(--t-${right ? 'lead' : 'trail'})`);
  }
  d.style.left = l + 'px'; d.style.right = r + 'px';
};
const paint = (d, a) => { d.dataset.section = a.dataset.k; };
const show = (d, o, ms) => { d.style.setProperty('--to', ms ?? 'var(--t-hover)'); d.style.opacity = o; };
const visible = (d) => parseFloat(getComputedStyle(d).opacity) > 0.05;

const hover = (a) => {
  hovered = a;
  if (!a || a === current) { show(spare, 0); return; }
  if (!visible(spare)) { move(spare, box(a, a.offsetWidth * 0.22), true); void spare.offsetWidth; }
  paint(spare, a);
  const [l, r] = box(a), gap = links.indexOf(a) - links.indexOf(current);
  // Next to the current item the drop reaches over its rim: that is where the third colour appears.
  move(spare, [gap === 1 ? l - 18 : l, gap === -1 ? r - 18 : r]);
  show(spare, 1);
};
const select = (a, instant) => {
  clearTimeout(timer);
  const from = current;
  current = a; hovered = null;
  links.forEach((x) => (x === a ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  if (!from) { paint(rest, a); move(rest, box(a), true); show(rest, 1, '0ms'); return; }
  if (from === a) return;
  if (!visible(spare)) { move(spare, box(from), true); void spare.offsetWidth; }
  paint(spare, a);
  move(spare, box(a), instant); show(spare, 1);
  move(rest, box(a), instant); show(rest, 0, instant ? '0ms' : 'var(--t-trail)');
  [rest, spare] = [spare, rest];
};
links.forEach((a) => a.addEventListener('pointerenter', (e) => {
  if (e.pointerType !== 'mouse') return;
  clearTimeout(timer); timer = setTimeout(hover, 50, a); // crossing the bar must not set it off
}));
nav.addEventListener('pointerleave', () => { clearTimeout(timer); hover(null); });
new ResizeObserver(() => { if (current) move(rest, box(current), true); }).observe(nav);

/* ------------------------------------------------------------------ vignettes */
const view = $('#view');
const sceneHTML = (k) => {
  const s = SCENES[k];
  return `<div class="scene" role="img" aria-label="${S[k].alt}" style="aspect-ratio:${s.w}/${s.h}">${s.layers.map((l) => {
    const ink = l.tint === 'ink' || l.tint === 'lift';
    return `<i ${ink ? `class="${l.tint}"` : `data-section="${l.tint}"`} style="--src:url(${new URL('img/' + l.src, document.baseURI)});--x:${l.x}%;--y:${l.y}%;--w:${l.w}%;--h:${l.h}%"></i>`;
  }).join('')}</div>`;
};
/** Ink first, then each wash spreads. One pass, about a second in all. */
const bloom = (scene) => {
  let n = 0;
  $$('i', scene).forEach((l) => {
    const ink = l.className;
    if (calm.matches) l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    else if (ink) l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    else l.animate([{ opacity: 0, transform: 'translateY(3%) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 720, delay: 60 + 60 * n++, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
  });
};
/** Washes lean a few pixels towards the pointer, each by its own amount, so the overlaps breathe. Rests when the pointer does. */
let aim = [0, 0], now = [0, 0], frame = 0;
const drift = () => {
  now = now.map((v, i) => v + (aim[i] - v) * 0.09);
  $$('.scene i[data-section]', view).forEach((l, i) => { const d = (i % 2 ? -1 : 1) * (5 + (i % 3) * 3); l.style.translate = `${(now[0] * d).toFixed(2)}px ${(now[1] * d * 0.6).toFixed(2)}px`; });
  frame = Math.abs(aim[0] - now[0]) + Math.abs(aim[1] - now[1]) > 0.004 ? requestAnimationFrame(drift) : 0;
};
const lean = (x, y) => { aim = [x, y]; if (!frame) frame = requestAnimationFrame(drift); };
view.addEventListener('pointermove', (e) => {
  if (calm.matches || !mouse.matches) return;
  const r = view.getBoundingClientRect();
  lean(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
});
view.addEventListener('pointerleave', () => { if (!calm.matches) lean(0, 0); });

/** Fetch the next page's masks while the pointer is still on its way, so the first frame never waits. */
const warm = (k) => { if (k !== page) SCENES[k].layers.forEach((l) => { new Image().src = new URL('img/' + l.src, document.baseURI); }); };
links.forEach((a) => ['pointerenter', 'focus'].forEach((t) => a.addEventListener(t, () => warm(a.dataset.k), { once: true })));

let byKey = false, page;
addEventListener('keydown', () => (byKey = true), true);
addEventListener('pointerdown', () => (byKey = false), true);
const route = (first) => {
  const h = location.hash.slice(1), k = h ? h : 'home';
  if (!K.includes(k) || k === page) return; // other hashes are plain anchors
  page = k; const s = S[k];
  root.dataset.section = k;
  select(links[K.indexOf(k)], byKey);
  view.innerHTML = `<div class="copy"><span class="zh" lang="zh-Hans" aria-hidden="true">${s.z}</span><h1 tabindex="-1">${s.t}</h1><p>${s.p}</p><div class="acts"><a class="btn ink sq" href="${s.a[0][1]}">${s.a[0][0]}</a><a class="btn wash sq" href="${s.a[1][1]}">${s.a[1][0]}</a></div></div>${sceneHTML(k)}`;
  bloom($('.scene', view)); now = [0, 0];
  if (first !== true) { scrollTo({ top: 0, behavior: calm.matches || byKey ? 'instant' : 'smooth' }); $('h1', view).focus({ preventScroll: true }); }
};
addEventListener('hashchange', route);
// Home → anchor → Home again: the hash changes but the page does not, so still go to the top.
addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#"]'); if (a && a.hash.slice(1) === page) scrollTo({ top: 0 }); });
route(true);
document.fonts.ready.then(() => move(rest, box(current), true));

/* ------------------------------------------------------------------ reader */
const reader = $('#reader'), plates = $$('img', reader), prev = $('#prev'), next = $('#next'), tr = $('#tr'), text = $('#transcript');
let plate = -1;
const read = () => {
  const mid = reader.scrollTop + reader.clientHeight / 2;
  const n = Math.max(0, plates.findLastIndex((p) => p.offsetTop <= mid));
  if (n === plate) return;
  plate = n; $('#count').textContent = `${n + 1} of ${plates.length}`;
  prev.setAttribute('aria-disabled', n === 0); next.setAttribute('aria-disabled', n === plates.length - 1);
  text.textContent = plates[n].alt;
};
const turn = (d) => { const p = plates[plate + d]; if (p) reader.scrollTo({ top: p.offsetTop, behavior: calm.matches ? 'instant' : 'smooth' }); };
reader.addEventListener('scroll', read, { passive: true }); read();
prev.onclick = () => turn(-1); next.onclick = () => turn(1);
tr.onclick = () => { const o = tr.getAttribute('aria-expanded') !== 'true'; tr.setAttribute('aria-expanded', o); text.hidden = !o; };

/* ------------------------------------------------------------------ pigments: drag, or tap and place, or arrows */
const mix = $('#mix'), pos = [[22, 42], [36, 62], [50, 38], [65, 62], [78, 42]], lim = (v) => Math.max(8, Math.min(92, v));
mix.innerHTML = K.map((k, i) => `<button class="blob" data-section="${k}" aria-pressed="false" aria-label="${S[k].i}: sposta con le frecce" style="left:${pos[i][0]}%;top:${pos[i][1]}%"><b>${S[k].i}</b></button>`).join('');
const blobs = $$('.blob', mix); let held = null;
const pick = (b) => { held = held === b ? null : b; blobs.forEach((x) => x.setAttribute('aria-pressed', x === held)); };
blobs.forEach((b, i) => {
  const p = pos[i]; let o, moved;
  b.place = (x, y) => { p[0] = lim(x); p[1] = lim(y); b.style.left = p[0] + '%'; b.style.top = p[1] + '%'; };
  b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); o = [e.clientX, e.clientY, ...p]; moved = false; };
  b.onpointermove = (e) => {
    if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1];
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true; const r = mix.getBoundingClientRect(); b.place(o[2] + (dx / r.width) * 100, o[3] + (dy / r.height) * 100);
  };
  b.onpointerup = () => (o = null);
  b.onpointercancel = () => { if (o) b.place(o[2], o[3]); o = null; };
  b.onclick = (e) => { e.stopPropagation(); if (moved) { moved = false; return; } if (held && held !== b && e.detail) { put(e); return; } pick(b); };
  b.onkeydown = (e) => { const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]; if (d) { e.preventDefault(); b.place(p[0] + d[0], p[1] + d[1]); } };
});
const put = (e) => { const r = mix.getBoundingClientRect(); held.place(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); pick(held); };
mix.onclick = (e) => { if (held) put(e); };

$('#chips').onclick = (e) => { const c = e.target.closest('button'); if (c) $$('button', $('#chips')).forEach((b) => b.setAttribute('aria-pressed', b === c)); };
}

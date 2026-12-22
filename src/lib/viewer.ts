/**
 * Full-screen reader. It takes its pages from the page itself, so without JavaScript the same links open the image.
 *
 * Markup: a `[data-pages]` container holds the `[data-page]` items, in order, each with one <img> and a `[data-open]` link.
 * `data-chapter` on an item tells chapters apart: two pages of different chapters never face each other.
 * `data-pages="book"` allows facing pages, `data-pages="single"` does not.
 *
 * `[data-end]` inside the dialog, if there is one, is a last leaf without pages: what to read next.
 * Its links open in this same reader, through the `#read` address.
 *
 * Turning pages is native scrolling with snap points, so swipes and trackpads feel as they do elsewhere.
 * Zooming enlarges the sheet inside its own scroller: panning is native too, except for dragging with a mouse.
 */
interface Page { item: HTMLElement; img: HTMLImageElement; ratio: number; natural: number }
interface Leaf { el: HTMLElement; sheet: HTMLElement; first: number; pages: Page[]; ratio: number; height: number; zoom: number }

const SPINE = 2; // px between facing pages
const EDGE = 0.25; // share of the width, on each side, where a click turns the page
const DOUBLE_TAP = 300; // ms

export function setupViewer(dialog: HTMLDialogElement, root: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => dialog.querySelector<T>(s)!;
  const track = $('.track');
  const status = $('[role=status]');
  const [back, forth] = [$('[data-turn="-1"]'), $('[data-turn="1"]')];
  const magnifier = $('[data-zoom]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const last = dialog.querySelector<HTMLElement>('[data-end]');
  const book = root.dataset.pages === 'book';

  const pages: Page[] = [...root.querySelectorAll<HTMLElement>('[data-page]')].map((item) => {
    const from = item.querySelector('img')!;
    const img = new Image(from.width, from.height);
    img.alt = from.alt;
    img.decoding = 'async';
    img.draggable = false;
    img.className = 'artwork-media';
    const natural = Number(from.getAttribute('width'));
    return { item, img, natural, ratio: natural / Number(from.getAttribute('height')) };
  });

  let leaves: Leaf[] = [];
  let now = 0; // leaf on screen
  let aim: number | null = null; // leaf a scroll of ours is heading to

  /* ---- layout ---- */
  const load = (p: Page) => {
    if (p.img.src) return;
    const from = p.item.querySelector('img')!;
    p.img.srcset = from.srcset;
    p.img.src = from.src;
  };
  const size = (leaf: Leaf) => {
    leaf.sheet.style.height = `${leaf.height * leaf.zoom}px`;
    leaf.pages.forEach((p) => {
      const width = leaf.height * leaf.zoom * p.ratio;
      p.img.style.width = `${width}px`;
      p.img.sizes = `${Math.ceil(width)}px`; // a larger sheet asks for a sharper file
    });
  };
  /** Facing pages only where two fit side by side as large as one alone. */
  const layout = (page: number) => {
    const box = getComputedStyle(track);
    const w = track.clientWidth - parseFloat(box.getPropertyValue('--side')) * 2;
    const h = track.clientHeight;
    const alone = (p: Page) => Math.min(h, w / p.ratio);
    const chapter = (p: Page) => p.item.dataset.chapter;
    const groups: number[][] = [];
    for (let i = 0; i < pages.length; i++) {
      const [a, b] = [pages[i], pages[i + 1]];
      const facing = book && b && a.ratio < 1 && b.ratio < 1 && chapter(a) === chapter(b)
        && (a.ratio + b.ratio) * h + SPINE <= w;
      groups.push(facing ? [i, ++i] : [i]);
    }
    leaves = groups.map((group) => {
      const of = group.map((i) => pages[i]);
      const el = document.createElement('div');
      const sheet = document.createElement('div');
      el.className = 'leaf';
      sheet.className = 'sheet';
      sheet.append(...of.map((p) => p.img));
      el.append(sheet);
      const ratio = of.reduce((sum, p) => sum + p.ratio, 0);
      const leaf: Leaf = { el, sheet, first: group[0], pages: of, ratio, zoom: 1, height: of.length > 1 ? h : alone(of[0]) };
      size(leaf);
      return leaf;
    });
    if (last) leaves.push({ el: last, sheet: last, first: pages.length, pages: [], ratio: 1, zoom: 1, height: h });
    track.replaceChildren(...leaves.map((l) => l.el));
    aim = null;
    now = leaves.findIndex((l) => page >= l.first && page < l.first + Math.max(1, l.pages.length));
    track.scrollTo({ left: now * track.clientWidth, behavior: 'instant' });
    show();
  };

  /* ---- turning pages ---- */
  const show = () => {
    const { first, pages: of } = leaves[now];
    const text = !of.length ? 'End' : `${first + 1}${of.length > 1 ? `–${first + of.length}` : ''} of ${pages.length}`;
    if (status.textContent !== text) status.textContent = text;
    back.setAttribute('aria-disabled', String(now === 0));
    forth.setAttribute('aria-disabled', String(now === leaves.length - 1));
    leaves.forEach((l, i) => {
      l.el.inert = i !== now; // assistive technology reads only what is on screen
      if (Math.abs(i - now) < 2) l.pages.forEach(load);
      if (i !== now && l.zoom !== 1) zoomTo(l, 1);
    });
    label();
    root.dispatchEvent(new CustomEvent('sfl:page', { detail: Math.min(pages.length, first + of.length) - 1 }));
  };
  const go = (to: number, still = false) => {
    if (to < 0 || to >= leaves.length || to === now) return;
    zoomTo(leaves[now], 1);
    if (aim !== null) track.scrollTo({ left: aim * track.clientWidth, behavior: 'instant' }); // clicks faster than the page: finish the turn under way
    aim = now = to;
    show();
    track.scrollTo({ left: to * track.clientWidth, behavior: still || calm.matches ? 'instant' : 'smooth' });
  };
  track.addEventListener('scroll', () => {
    const at = track.scrollLeft / track.clientWidth;
    if (aim !== null) {
      if (Math.abs(at - aim) < 0.01) aim = null;
      return;
    }
    const near = Math.round(at);
    if (near !== now && leaves[near]) { now = near; show(); }
  }, { passive: true });

  /* Whatever interrupted a turn, the page on screen is the one the counter names. */
  track.addEventListener('scrollend', () => {
    if (aim === null) return;
    const left = aim * track.clientWidth;
    aim = null;
    if (Math.abs(track.scrollLeft - left) > 1) track.scrollTo({ left, behavior: 'instant' });
  });

  /* ---- zoom ---- */
  const widest = (l: Leaf) => Math.max(...l.pages.map((p) => p.natural / (l.height * p.ratio)));
  const most = (l: Leaf) => Math.min(8, Math.max(3, widest(l)));
  /** One step in: enough to read lettering, and on a phone enough for a wide sheet to fill the height. */
  const step = (l: Leaf) => Math.min(most(l), Math.max(2.2, track.clientHeight / l.height));
  const label = () => {
    const zoomed = leaves[now].zoom > 1;
    magnifier.setAttribute('aria-disabled', String(!leaves[now].pages.length));
    magnifier.setAttribute('aria-label', zoomed ? 'Zoom out' : 'Zoom in');
    magnifier.toggleAttribute('data-zoomed', zoomed);
    track.toggleAttribute('data-locked', zoomed); // a zoomed sheet pans, it does not turn
  };
  /** Keeps the point under (x, y), in viewport pixels, where it is. */
  function zoomTo(leaf: Leaf, zoom: number, x = innerWidth / 2, y = innerHeight / 2) {
    if (!leaf.pages.length) return;
    const next = Math.min(most(leaf), Math.max(1, zoom));
    if (next === leaf.zoom) return;
    const was = leaf.sheet.getBoundingClientRect();
    const [u, v] = [(x - was.left) / was.width, (y - was.top) / was.height];
    leaf.zoom = next < 1.02 ? 1 : next;
    leaf.el.toggleAttribute('data-zoomed', leaf.zoom > 1);
    size(leaf);
    const is = leaf.sheet.getBoundingClientRect();
    leaf.el.scrollBy({ left: is.left + u * is.width - x, top: is.top + v * is.height - y, behavior: 'instant' });
    if (leaf === leaves[now]) label();
  }
  const toggle = (x?: number, y?: number) => {
    const leaf = leaves[now];
    zoomTo(leaf, leaf.zoom > 1 ? 1 : step(leaf), x, y);
  };

  /* ---- pointer ---- */
  let drag: { x: number; y: number; moved: boolean } | null = null;
  let pen = 'mouse';
  let tap = { at: 0, x: 0, y: 0 };
  track.addEventListener('pointerdown', (e) => {
    pen = e.pointerType;
    aim = null;
    if (e.pointerType !== 'mouse' || e.button) return;
    drag = { x: e.clientX, y: e.clientY, moved: false };
  });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerType !== 'mouse') return;
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag = { x: e.clientX, y: e.clientY, moved: true };
    const leaf = leaves[now];
    if (leaf.zoom > 1) leaf.el.scrollBy({ left: -dx, top: -dy, behavior: 'instant' });
  });
  addEventListener('pointercancel', () => { drag = null; });
  track.addEventListener('click', (e) => {
    const moved = drag?.moved;
    drag = null;
    if (moved || (e.target as Element).closest('a')) return;
    const at = e.clientX / innerWidth;
    const side = leaves[now].zoom > 1 ? 0 : at < EDGE ? -1 : at > 1 - EDGE ? 1 : 0;
    if (pen === 'mouse') {
      if (side) go(now + side);
      else toggle(e.clientX, e.clientY);
      return;
    }
    // Touch turns pages by swiping; two taps zoom.
    const twice = e.timeStamp - tap.at < DOUBLE_TAP && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 40;
    tap = twice ? { at: 0, x: 0, y: 0 } : { at: e.timeStamp, x: e.clientX, y: e.clientY };
    if (twice) toggle(e.clientX, e.clientY);
  });
  /* The cursor says what a click will do. */
  track.addEventListener('pointermove', (e) => {
    const at = e.clientX / innerWidth;
    const paper = !leaves[now].pages.length;
    track.dataset.at = at < EDGE && now > 0 ? 'back' : at > 1 - EDGE && now < leaves.length - 1 ? 'forth' : paper ? 'end' : 'middle';
  }, { passive: true });

  /* Pinch: two fingers on a screen, or a trackpad (wheel with ctrlKey). */
  let pinch: { gap: number; zoom: number } | null = null;
  const fingers = (t: TouchList) => ({
    gap: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY),
    x: (t[0].clientX + t[1].clientX) / 2,
    y: (t[0].clientY + t[1].clientY) / 2,
  });
  track.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 2) return;
    e.preventDefault();
    pinch = { gap: fingers(e.touches).gap, zoom: leaves[now].zoom };
  }, { passive: false });
  track.addEventListener('touchmove', (e) => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    const f = fingers(e.touches);
    zoomTo(leaves[now], pinch.zoom * (f.gap / pinch.gap), f.x, f.y);
  }, { passive: false });
  track.addEventListener('touchend', () => { pinch = null; });
  track.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    zoomTo(leaves[now], leaves[now].zoom * Math.exp(-e.deltaY / 100), e.clientX, e.clientY);
  }, { passive: false });

  /* ---- keyboard and buttons ---- */
  back.addEventListener('click', () => go(now - 1));
  forth.addEventListener('click', () => go(now + 1));
  magnifier.addEventListener('click', () => toggle());
  $('[data-close]').addEventListener('click', () => close());
  dialog.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const leaf = leaves[now];
    const pan = (left: number, top: number) => leaf.el.scrollBy({ left, top, behavior: 'instant' });
    const zoomed = leaf.zoom > 1;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => (zoomed ? pan(-120, 0) : go(now - 1, true)),
      ArrowRight: () => (zoomed ? pan(120, 0) : go(now + 1, true)),
      ArrowUp: () => zoomed && pan(0, -120),
      ArrowDown: () => zoomed && pan(0, 120),
      PageUp: () => go(now - 1, true),
      PageDown: () => go(now + 1, true),
      Home: () => go(0, true),
      End: () => go(leaves.length - 1, true),
      '+': () => zoomTo(leaf, leaf.zoom * 1.5),
      '=': () => zoomTo(leaf, leaf.zoom * 1.5),
      '-': () => zoomTo(leaf, leaf.zoom / 1.5),
      0: () => zoomTo(leaf, 1),
    };
    if (!keys[e.key]) return;
    e.preventDefault();
    keys[e.key]();
  });

  /* ---- open and close ----
     Opening adds a history entry, so the Back gesture of a phone closes the reader instead of leaving the page. */
  let opener: HTMLElement | null = null;
  const open = (page: number, from: HTMLElement | null) => {
    opener = from;
    history.scrollRestoration = 'manual';
    history.pushState({ viewer: true }, '');
    dialog.showModal();
    layout(page);
  };
  const close = () => { if (dialog.open) history.back(); };
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  addEventListener('popstate', () => {
    if (!dialog.open) return;
    const { item } = pages[Math.min(leaves[now].first, pages.length - 1)];
    dialog.close();
    // Back on the page, next to what was being read.
    const r = item.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) item.scrollIntoView({ block: r.height > innerHeight ? 'start' : 'center', behavior: 'instant' });
    (item.querySelector<HTMLElement>('[data-open]') ?? opener)?.focus({ preventScroll: true });
    history.scrollRestoration = 'auto';
  });

  let width = innerWidth, height = innerHeight;
  addEventListener('resize', () => {
    if (!dialog.open || (innerWidth === width && innerHeight === height)) return;
    [width, height] = [innerWidth, innerHeight];
    layout(leaves[now].first);
  });

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const hit = (e.target as Element).closest<HTMLElement>('[data-open], [data-page] .frame');
    if (!hit || dialog.contains(hit)) return;
    e.preventDefault();
    const item = hit.closest<HTMLElement>('[data-page]');
    const at = item ? pages.findIndex((p) => p.item === item) : Number(root.dataset.at ?? 0);
    open(Math.max(0, at), hit);
  });
  root.toggleAttribute('data-viewer', true);

  /* On to the next comic, still full screen. It takes the place of the reader's own history entry. */
  last?.addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    location.replace(`${link.href}#read`);
  });
  if (location.hash === '#read') {
    history.replaceState(null, '', location.pathname);
    open(0, null);
  }
}

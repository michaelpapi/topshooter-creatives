// Page behaviour: the viewfinder HUD, the shot list, the grade control,
// the call-sheet form, and starting the 3D set.

import { profile, scenes } from '../data/site';
import { measure, sceneAt, scrollToShot } from './track';

const html = document.documentElement;
const main = document.querySelector<HTMLElement>('main')!;
const shots = [...document.querySelectorAll<HTMLElement>('[data-shot]')];
const ids = ['top', ...scenes.map((s) => s.id)];
/* A reload always lands on the home shot. A link to a section still opens that
   section, but reloading from it starts over. */
const isReload = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'reload';
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (isReload) {
  const home = /^\/(ai-prompt|music-videos|commercials|photography|post-production|ar|about|book|credits)\/?$/.test(location.pathname) ? '/' : location.pathname;
  history.replaceState(null, '', home);
  window.scrollTo(0, 0);
}
const startShot = isReload ? 0 : Number(main.dataset.start || 0);

/* ---- go to a shot ---- */
function shotIndex(v: string) {
  if (/^\d+$/.test(v)) return Number(v);
  const i = ids.indexOf(v);
  return i < 0 ? 0 : i;
}
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLElement>('[data-go]');
  if (!a) return;
  e.preventDefault();
  closeShotList();
  const i = shotIndex(a.dataset.go!);
  scrollToShot(i);
  history.replaceState(null, '', i === 0 ? location.pathname : `#${ids[i]}`);
});

/* ---- shot list ---- */
const list = document.getElementById('shotlist')!;
const listBtn = document.querySelector<HTMLButtonElement>('[data-shotlist]')!;
function openShotList() {
  list.classList.add('open');
  listBtn.setAttribute('aria-expanded', 'true');
  list.querySelector<HTMLElement>('[data-shotlist-close]')?.focus();
}
function closeShotList() {
  if (!list.classList.contains('open')) return;
  list.classList.remove('open');
  listBtn.setAttribute('aria-expanded', 'false');
  listBtn.focus({ preventScroll: true });
}
listBtn.addEventListener('click', openShotList);
list.querySelector('[data-shotlist-close]')?.addEventListener('click', closeShotList);
list.addEventListener('click', (e) => {
  if (e.target === list) closeShotList();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeShotList();
});

/* ---- HUD: timecode runs with the scroll, slate follows the scene ---- */
const tc = document.querySelector<HTMLElement>('[data-tc]')!;
const slate = document.querySelector<HTMLElement>('[data-slate]')!;
const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
let current = -1;
function hud() {
  const frames = Math.floor(window.scrollY / 3);
  const f = frames % 24;
  const secs = Math.floor(frames / 24);
  tc.textContent = `${pad(secs / 3600)}:${pad((secs / 60) % 60)}:${pad(secs % 60)}:${pad(f)}`;
  const i = sceneAt(window.scrollY);
  if (i !== current) {
    current = i;
    slate.textContent = `SC ${pad(i + 1)}  ${shots[i]?.dataset.slate ?? ''}`;
    list.querySelectorAll('a').forEach((a, j) => a.setAttribute('aria-current', String(j === i)));
  }
}
let ticking = false;
window.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    hud();
  });
}, { passive: true });

/* ---- grade ---- */
const gradeNames: Record<string, string> = { clean: 'LUT NONE', log: 'LOG C', teal: 'LUT TEAL/ORANGE', film: 'LUT WARM FILM', mono: 'LUT B/W' };
const gradeLabel = document.querySelector<HTMLElement>('[data-grade-name]');
function showGrade(id: string) {
  if (gradeLabel) gradeLabel.textContent = gradeNames[id] ?? '';
  const input = document.querySelector<HTMLInputElement>(`input[name="grade"][value="${id}"]`);
  if (input) input.checked = true;
}
document.querySelectorAll<HTMLInputElement>('input[name="grade"]').forEach((r) =>
  r.addEventListener('change', () => {
    window.dispatchEvent(new CustomEvent('ts:grade', { detail: r.value }));
    showGrade(r.value);
  }),
);
window.addEventListener('ts:grade-changed', (e) => showGrade((e as CustomEvent).detail));

/* ---- strobe, flash and rec ---- */
document.querySelector('[data-strobe]')?.addEventListener('click', () => {
  const photo = scenes.findIndex((s) => s.id === 'photography') + 1;
  if (Math.abs(sceneAt(window.scrollY) - photo) > 0) scrollToShot(photo);
  setTimeout(() => window.dispatchEvent(new CustomEvent('ts:strobe')), Math.abs(sceneAt(window.scrollY) - photo) ? 900 : 0);
});
const flash = document.querySelector<HTMLElement>('.flash')!;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function doFlash() {
  if (reduce) return;
  flash.classList.remove('go');
  void flash.offsetWidth;
  flash.classList.add('go');
}
window.addEventListener('ts:flash', doFlash);
window.addEventListener('ts:rec', () => html.classList.toggle('standby'));

/* ---- video: nothing downloads until someone presses play ---- */
function pauseAll(except?: HTMLVideoElement) {
  document.querySelectorAll<HTMLVideoElement>('video').forEach((v) => {
    if (v !== except && !v.hasAttribute('data-loop')) v.pause();
  });
}
function makePlayer(src: string, poster: string | undefined, label: string) {
  const v = document.createElement('video');
  v.controls = true;
  v.autoplay = true;
  v.playsInline = true;
  v.preload = 'auto';
  if (poster) v.poster = poster;
  v.src = src;
  v.setAttribute('aria-label', label);
  v.addEventListener('error', () => {
    const msg = document.createElement('p');
    msg.className = 'video-error';
    msg.textContent = "This video didn't load. Check your connection and press play again.";
    v.replaceWith(msg);
  });
  return v;
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-video], [data-youtube]');
  if (!b) return;
  const label = (b.getAttribute('aria-label') ?? 'Video').replace(/^Play /, '');
  if (b.dataset.youtube) {
    b.parentElement!.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.youtube}?autoplay=1&rel=0" title="${label}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    return;
  }
  const src = b.dataset.video!;
  const list = b.closest('[data-playlist]');
  if (list) {
    // a rail of films: open full screen with the whole rail to swipe through
    const btns = [...list.querySelectorAll<HTMLButtonElement>('[data-video]')];
    const items = btns.map((x) => ({
      src: x.dataset.video!,
      poster: x.dataset.poster,
      alt: (x.getAttribute('aria-label') ?? 'Video').replace(/^Play /, ''),
      cap: '',
      video: true,
    }));
    pauseAll();
    openViewer(items, btns.indexOf(b));
    return;
  }
  if (b.hasAttribute('data-vertical')) {
    // tall clips are too small to watch in the card: play them full screen
    pauseAll();
    openViewer([], 0, makePlayer(src, b.dataset.poster, label), label);
    return;
  }
  const frame = b.parentElement!;
  const v = makePlayer(src, b.dataset.poster, label);
  pauseAll(v);
  frame.querySelector('img')?.remove();
  b.remove();
  frame.append(v);
  v.play().catch(() => {});
});

/* ---- viewer: photos and tall videos, full screen ---- */
const viewer = document.getElementById('viewer') as HTMLDialogElement | null;
const vStage = viewer?.querySelector<HTMLElement>('[data-viewer-stage]');
const vCap = viewer?.querySelector<HTMLElement>('[data-viewer-cap]');
type ViewItem = { src: string; alt: string; cap: string; video?: boolean; poster?: string };
let vItems: ViewItem[] = [];
let vIndex = 0;
let vOpener: HTMLElement | null = null;
let vLoopOrigin: HTMLVideoElement | null = null;
function showPhoto(i: number) {
  if (!vStage || !vCap || !vItems.length) return;
  vIndex = (i + vItems.length) % vItems.length;
  const it = vItems[vIndex];
  vStage.querySelectorAll('video').forEach((v) => v.pause());
  if (it.video) {
    vStage.replaceChildren(makePlayer(it.src, it.poster, it.alt));
  } else {
    const img = new Image();
    img.src = it.src;
    img.alt = it.alt;
    img.decoding = 'async';
    vStage.replaceChildren(img);
  }
  vCap.textContent = `${vIndex + 1} of ${vItems.length}. ${it.cap}${it.cap ? ': ' : ''}${it.alt}`;
  // warm the neighbours so the arrows feel instant (photos only: videos start when opened)
  for (const d of [1, -1]) {
    const n = vItems[(vIndex + d + vItems.length) % vItems.length];
    if (!n.video) new Image().src = n.src;
  }
}
function openViewer(items: ViewItem[], start: number, video?: HTMLVideoElement, label = '') {
  if (!viewer || !vStage || !vCap) return;
  vOpener = document.activeElement as HTMLElement | null;
  vItems = items;
  viewer.classList.toggle('single', !!video || items.length < 2);
  if (video) {
    vStage.replaceChildren(video);
    vCap.textContent = label;
  } else showPhoto(start);
  html.classList.add('viewer-open');
  if (!viewer.open) viewer.showModal();
  syncHold();
}
/* While a video is full screen or the viewer is open, the 3D set stops drawing
   so the video gets the GPU to itself. */
function syncHold() {
  html.classList.toggle('hold-render', !!viewer?.open || !!document.fullscreenElement);
}
let fsExitAt = 0;
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) fsExitAt = performance.now();
  syncHold();
});
// Esc leaves full screen; it should not also close the viewer and drop the video
viewer?.addEventListener('cancel', (e) => {
  if (document.fullscreenElement || performance.now() - fsExitAt < 600) e.preventDefault();
});
viewer?.addEventListener('close', () => {
  syncHold();
  vStage?.querySelectorAll('video').forEach((v) => v.pause());
  vStage?.replaceChildren();
  vItems = [];
  html.classList.remove('viewer-open');
  vOpener?.focus({ preventScroll: true });
  if (vLoopOrigin && !reduce) vLoopOrigin.play().catch(() => {});
  vLoopOrigin = null;
});
viewer?.querySelector('[data-viewer-close]')?.addEventListener('click', () => viewer.close());
viewer?.querySelector('[data-viewer-prev]')?.addEventListener('click', () => showPhoto(vIndex - 1));
viewer?.querySelector('[data-viewer-next]')?.addEventListener('click', () => showPhoto(vIndex + 1));
let swipedAt = 0;
viewer?.addEventListener('click', (e) => {
  // a mouse swipe ends in a click on the backdrop: that is not a request to close
  if (performance.now() - swipedAt < 500) return;
  if (e.target === viewer || e.target === vStage) viewer.close();
});
viewer?.addEventListener('keydown', (e) => {
  if (!vItems.length) return;
  // arrow keys on a focused video belong to its own seek bar
  if ((e.target as Element).tagName === 'VIDEO') return;
  if (e.key === 'ArrowLeft') showPhoto(vIndex - 1);
  if (e.key === 'ArrowRight') showPhoto(vIndex + 1);
});
let swipeX: number | null = null;
vStage?.addEventListener('pointerdown', (e) => {
  swipeX = e.clientX;
  // a drag that starts on a video's control bar scrubs; it is not a swipe
  const t = e.target as Element;
  if (t.tagName === 'VIDEO') {
    const r = t.getBoundingClientRect();
    if (e.clientY > r.bottom - 64) swipeX = null;
  }
});
vStage?.addEventListener('pointerup', (e) => {
  if (swipeX === null || !vItems.length) return;
  const dx = e.clientX - swipeX;
  swipeX = null;
  if (Math.abs(dx) > 60) {
    swipedAt = performance.now();
    showPhoto(vIndex + (dx < 0 ? 1 : -1));
  }
});

/* ---- the contact sheet: filter, show more, open a frame ---- */
const gallery = document.querySelector<HTMLElement>('[data-gallery]');
if (gallery && gallery.querySelector('[data-photo]')) {
  const LIMIT = 12;
  const figs = [...gallery.querySelectorAll<HTMLElement>('figure')];
  const filters = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const more = document.querySelector<HTMLButtonElement>('[data-more]');
  let kind = 'All';
  let expanded = false;
  const matching = () => figs.filter((f) => kind === 'All' || f.dataset.kind === kind);
  function apply() {
    const match = matching();
    figs.forEach((f) => (f.hidden = true));
    match.forEach((f, i) => (f.hidden = !expanded && i >= LIMIT));
    filters.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === kind)));
    if (more) {
      more.hidden = match.length <= LIMIT;
      more.textContent = expanded ? 'Show fewer' : `Show all ${match.length} frames`;
      more.setAttribute('aria-expanded', String(expanded));
    }
    measure(); // the page just changed height: the dolly stops move with it
  }
  filters.forEach((b) => b.addEventListener('click', () => ((kind = b.dataset.filter!), (expanded = false), apply())));
  more?.addEventListener('click', () => {
    expanded = !expanded;
    apply();
    if (!expanded) gallery.scrollIntoView({ block: 'center' });
  });
  gallery.addEventListener('click', (e) => {
    const cell = (e.target as Element).closest<HTMLElement>('[data-photo]');
    if (!cell) return;
    const match = matching();
    const items = match.map((f) => {
      const img = f.querySelector('img')!;
      return { src: img.dataset.full || img.currentSrc || img.src, alt: img.alt, cap: (f.dataset.kind ?? '') };
    });
    openViewer(items, match.indexOf(cell.closest('figure')!));
  });
}

/* ---- loops: play as they scroll into view, stay silent, pause when away ---- */
const loops = [...document.querySelectorAll<HTMLVideoElement>('video[data-loop]')];
/* a loop opens in the viewer, with controls and sound */
function openLoop(v: HTMLVideoElement) {
  const src = v.dataset.src || v.currentSrc;
  if (!src) return;
  v.pause();
  const label = (v.getAttribute('aria-label') ?? 'Loop').replace(/^Open loop: /, '');
  const big = makePlayer(src, v.poster || undefined, label);
  big.loop = true;
  openViewer([], 0, big, label);
  vLoopOrigin = v;
}
loops.forEach((v) => {
  v.addEventListener('click', () => openLoop(v));
  v.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLoop(v);
    }
  });
});
if (loops.length && !reduce) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        const v = en.target as HTMLVideoElement;
        if (en.isIntersecting) {
          if (!v.getAttribute('src')) v.src = v.dataset.src!;
          v.muted = true;
          v.play().catch(() => {});
        } else v.pause();
      }
    },
    { rootMargin: '120px' },
  );
  loops.forEach((v) => io.observe(v));
}

/* ---- rails: a mouse can drag them sideways like a finger does ---- */
document.querySelectorAll<HTMLElement>('.rail').forEach((rail) => {
  let down = false;
  let moved = false;
  let startX = 0;
  let startLeft = 0;
  rail.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true;
    moved = false;
    startX = e.clientX;
    startLeft = rail.scrollLeft;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) < 6) return;
    moved = true;
    rail.classList.add('dragging');
    rail.scrollLeft = startLeft - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    rail.classList.remove('dragging');
    if (moved) setTimeout(() => (moved = false), 0);
  });
  // a drag is not a click on whatever it ended over
  rail.addEventListener('click', (e) => {
    if (moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
});

/* ---- the call sheet ---- */
const form = document.querySelector<HTMLFormElement>('[data-callsheet]');
form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const sub = (e as SubmitEvent).submitter as HTMLButtonElement | null;
  const via = sub?.value ?? 'whatsapp';
  const d = new FormData(form);
  const v = (k: string) => String(d.get(k) ?? '').trim();
  const err = form.querySelector<HTMLElement>('[data-form-error]')!;
  const missing = [['name', 'your name'], ['type', 'the production'], ['notes', 'the idea']].filter(([k]) => !v(k));
  if (missing.length) {
    const names = missing.map((m) => m[1]);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    err.textContent = `Add ${list} so I know what you need.`;
    form.querySelector<HTMLElement>(`[name="${missing[0][0]}"]`)?.focus();
    return;
  }
  err.textContent = '';
  const date = v('date') ? new Date(v('date') + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Flexible';
  const lines = [
    `Hi ${profile.name.split(' ')[0]}, I'd like to book Topshooter Creatives.`,
    '',
    `Name: ${v('name')}`,
    `Production: ${v('type')}`,
    `Shoot date: ${date}`,
    `Location: ${v('location') || 'To be confirmed'}`,
    ...(v('budget') ? [`Budget: ${v('budget')}`] : []),
    '',
    v('notes'),
  ];
  const text = lines.join('\n');
  if (via === 'email') {
    const subject = `Booking: ${v('type')} for ${v('name')}`;
    location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  } else {
    window.open(`https://wa.me/${profile.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }
});

/* ---- intro and boot ---- */
function introDone() {
  html.classList.remove('intro');
  try {
    sessionStorage.setItem('ts-seen', '1');
  } catch {
    /* private mode */
  }
}
window.addEventListener('ts:intro-done', introDone);
window.addEventListener('ts:clap', doFlash);
window.addEventListener('ts:clap', () => html.classList.add('clapped'));
window.addEventListener('ts:slate-out', () => html.classList.add('slate-out'));

function hashShot() {
  const h = location.hash.slice(1);
  return h && ids.includes(h) ? ids.indexOf(h) : 0;
}

async function boot() {
  const first = startShot || hashShot();
  measure();
  if (first) scrollToShot(first, false);
  hud();
  const skipIntro = !html.classList.contains('intro') || first > 0;
  if (skipIntro) introDone();
  const canvas = document.getElementById('stage') as HTMLCanvasElement;
  const gl = (() => {
    try {
      return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
      return false;
    }
  })();
  if (!gl) {
    html.classList.add('no-webgl');
    introDone();
    return;
  }
  // never leave the page hidden if the set fails to start
  const safety = setTimeout(introDone, 16000);
  window.addEventListener('ts:intro-done', () => clearTimeout(safety), { once: true });
  try {
    const { startSet } = await import('./set');
    await startSet(canvas, { skipIntro, startShot: first });
  } catch (err) {
    console.error(err);
    html.classList.add('no-webgl');
    introDone();
  }
}

window.addEventListener('load', () => measure());
boot();

// The page is one long tracking shot. Each scene's `.shot` is a keyframe:
// when it fills the screen, the camera sits at that set-up. Between keyframes
// the dolly moves, but only over the last stretch before the next shot comes
// into view, so it never drifts while someone is reading.

export interface Track {
  /** document offsets of each shot, hero first */
  keys: number[];
}

let cache: Track | null = null;

export function measure(): Track {
  const shots = [...document.querySelectorAll<HTMLElement>('[data-shot]')];
  cache = { keys: shots.map((el) => el.getBoundingClientRect().top + window.scrollY) };
  return cache;
}

export function track(): Track {
  return cache ?? measure();
}

const smooth = (x: number) => x * x * (3 - 2 * x);

/** Continuous set-up index for a scroll position: 2.5 is halfway from set-up 2 to 3. */
export function progressAt(y: number): number {
  const { keys } = track();
  if (!keys.length) return 0;
  const vh = window.innerHeight;
  if (y <= keys[0]) return 0;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (y < b) {
      const start = Math.max(a, b - vh * 1.35);
      const k = Math.min(Math.max((y - start) / Math.max(b - start, 1), 0), 1);
      return i + smooth(k);
    }
  }
  return keys.length - 1;
}

/** Which scene is on screen now (nearest keyframe already reached). */
export function sceneAt(y: number): number {
  const { keys } = track();
  const probe = y + window.innerHeight * 0.4;
  let idx = 0;
  keys.forEach((k, i) => {
    if (probe >= k) idx = i;
  });
  return idx;
}

let glide = 0;
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/** Move to a shot. Long jumps get one eased glide (about a second at most),
 *  and any wheel, touch or key press hands control straight back. */
export function scrollToShot(i: number, smoothScroll = true) {
  const { keys } = measure();
  const y = keys[Math.max(0, Math.min(i, keys.length - 1))];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  cancelAnimationFrame(glide);
  const from = window.scrollY;
  const dist = y - from;
  if (!smoothScroll || reduce || Math.abs(dist) < 4) {
    window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
    return;
  }
  const dur = Math.min(1100, Math.max(480, 380 + Math.abs(dist) * 0.1));
  const t0 = performance.now();
  const stop = () => {
    cancelAnimationFrame(glide);
    for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) window.removeEventListener(ev, stop);
  };
  for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) window.addEventListener(ev, stop, { passive: true, once: true });
  const step = (now: number) => {
    const k = Math.min((now - t0) / dur, 1);
    window.scrollTo({ top: from + dist * ease(k), behavior: 'instant' as ScrollBehavior });
    if (k < 1) glide = requestAnimationFrame(step);
    else stop();
  };
  glide = requestAnimationFrame(step);
}

let raf = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => measure());
});
window.addEventListener('load', () => measure());

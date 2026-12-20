// Two small hands for the 모집 pages: a pencil line that trembles a little, the same way on every visit,
// and a mark that a drawing has come into view (so it is drawn then, not before it is seen).
import type { Attachment } from "svelte/attachments";

/** A seeded run of numbers in [0, 1): the same seed gives the same tremble. */
function seeded(seed: number) {
  let s = (seed % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * A line drawn by hand from (x0, y0) to (x1, y1): a few cubic pieces whose handles stray off the
 * straight line by up to `tremble` units, the ends held where they are so pieces join cleanly.
 */
export function hand(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  seed = 3,
  tremble = 1.4,
  pieces = 3,
) {
  const r = seeded(seed);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  // across the line
  const nx = -dy / len;
  const ny = dx / len;
  const at = (t: number, off: number) =>
    [x0 + dx * t + nx * off, y0 + dy * t + ny * off] as const;
  const f = (n: number) => Math.round(n * 100) / 100;
  let d = `M${f(x0)} ${f(y0)}`;
  // where each piece ends: the ends of the line stay on it, the joints stray a little
  const ends = Array.from({ length: pieces }, (_, i) =>
    i === pieces - 1 ? 0 : (r() - 0.5) * tremble,
  );
  for (let i = 0; i < pieces; i++) {
    const t0 = i / pieces;
    const t1 = (i + 1) / pieces;
    const a = at(t0 + (t1 - t0) / 3, (r() - 0.5) * 2 * tremble);
    const b = at(t0 + ((t1 - t0) * 2) / 3, (r() - 0.5) * 2 * tremble);
    const e = at(t1, ends[i]);
    d += ` C${f(a[0])} ${f(a[1])}, ${f(b[0])} ${f(b[1])}, ${f(e[0])} ${f(e[1])}`;
  }
  return d;
}

/**
 * Marks the element `data-armed` (so its drawing may wait, hidden, without script it is shown whole),
 * then `data-in` once it has come into view; at once where nothing can watch.
 */
export const inview =
  (margin = "0px 0px -12% 0px"): Attachment<HTMLElement> =>
  (el) => {
    if (typeof IntersectionObserver === "undefined") {
      el.dataset.in = "";
      return;
    }
    el.dataset.armed = "";
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.in = "";
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  };

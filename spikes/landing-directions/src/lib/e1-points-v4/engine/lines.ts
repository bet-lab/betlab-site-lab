// The lines of a text as they are laid out: what a picture has to leave readable.
import type { Rect } from './gl.js';

/** The words as they are laid out, a box for each line of each of their texts (px from `o`'s corner). */
export function linesOf(el: HTMLElement, o: DOMRect): Rect[] {
	const out: Rect[] = [];
	const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
	const range = document.createRange();
	for (let n = walk.nextNode(); n; n = walk.nextNode()) {
		if (!n.textContent?.trim()) continue;
		range.selectNodeContents(n);
		for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) out.push({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
	}
	return out;
}

/** The one box around them all. */
export function around(lines: Rect[]): Rect {
	if (!lines.length) return { x: 0, y: 0, w: 0, h: 0 };
	const x = Math.min(...lines.map((l) => l.x)), y = Math.min(...lines.map((l) => l.y));
	return { x, y, w: Math.max(...lines.map((l) => l.x + l.w)) - x, h: Math.max(...lines.map((l) => l.y + l.h)) - y };
}

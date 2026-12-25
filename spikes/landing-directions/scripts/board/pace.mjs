// The same place of a page in two windows. A page is not as many of its own screens long in a smaller window (its text
// keeps its size, its full-window scenes do not), so halfway down in one is not halfway down in the other. The blocks
// that scroll with the page are the same in both, and their tops and bottoms say which place is which.

/** Runs in the page: how far it scrolls, and each block's top and bottom, in screens (null for one that is small or does not scroll along). */
export function blocksOf() {
	const H = innerHeight;
	const blocks = [];
	const walk = (el) => {
		for (const c of el.children) {
			if (/fixed|sticky|absolute/.test(getComputedStyle(c).position)) {
				blocks.push(null); // nor does what is inside it
				continue;
			}
			const r = c.getBoundingClientRect();
			blocks.push(r.height < 0.1 * H || r.width < 0.3 * innerWidth ? null : [(r.top + scrollY) / H, (r.bottom + scrollY) / H]);
			walk(c);
		}
	};
	walk(document.querySelector('main') ?? document.body);
	return { length: (document.documentElement.scrollHeight - H) / H, blocks };
}

/** How far a drawn pace may be from the blocks' places, in screens: closer, and it would jerk at every small block. */
const LOOSE = 0.1;

/**
 * How a page scrolls in the second window to be where it is in the first, scrolled evenly there (`blocksOf` in each).
 * As shares of the two scrolls, from [0, 0] to [1, 1], with straight pieces between.
 */
export function paceOf(first, second) {
	const even = [[0, 0], [1, 1]];
	if (!(first.length > 0 && second.length > 0) || first.blocks.length !== second.blocks.length) return even;
	// The edges of the blocks between the page's own: a place in the first window (to a fiftieth of a screen) → that in the second.
	const [bottom, bottomThere] = [first.length + 1, second.length + 1];
	const edges = new Map();
	first.blocks.forEach((a, i) => {
		const b = second.blocks[i];
		if (!a || !b) return;
		for (const k of [0, 1]) {
			const at = Math.round(a[k] * 50) / 50;
			if (at > 0 && at < bottom - 0.02) edges.set(at, [...(edges.get(at) ?? []), b[k]]);
		}
	});
	const known = [[0, 0]];
	for (const [a, bs] of [...edges].sort(([a], [b]) => a - b)) {
		const middle = bs.sort((x, y) => x - y)[bs.length >> 1];
		known.push([a, Math.min(bottomThere, Math.max(known.at(-1)[1], middle))]);
	}
	known.push([bottom, bottomThere]);
	const there = (a) => {
		const i = Math.max(1, known.findIndex(([k]) => k >= a));
		const [[a0, b0], [a1, b1]] = [known[i - 1], known[i]];
		return b0 + ((a - a0) / (a1 - a0)) * (b1 - b0);
	};
	// The place looked at goes from the top of the window, at the start, to its bottom, at the end.
	const steps = Math.ceil(first.length / 0.05);
	const path = Array.from({ length: steps + 1 }, (_, i) => {
		const share = i / steps;
		return i % steps ? [share, Math.min(1, Math.max(0, (there(share * first.length + share) - share) / second.length))] : even[i / steps];
	});
	// The fewest straight pieces that stay by it.
	const pieces = (from, to) => {
		const [[a0, b0], [a1, b1]] = [path[from], path[to]];
		let worst = LOOSE / second.length;
		let at = 0;
		for (let i = from + 1; i < to; i++) {
			const off = Math.abs(b0 + ((path[i][0] - a0) / (a1 - a0)) * (b1 - b0) - path[i][1]);
			if (off > worst) [worst, at] = [off, i];
		}
		return at ? [...pieces(from, at), ...pieces(at, to).slice(1)] : [path[from], path[to]];
	};
	return pieces(0, steps);
}

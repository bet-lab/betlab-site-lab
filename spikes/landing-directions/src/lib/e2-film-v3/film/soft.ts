/** A soft line through evenly spaced points, `wide` across, each as high as `high` says (an SVG path; `back`: from its right end to its left). */
export const soft = (v: readonly number[], wide: number, high: (v: number) => number, back = false) => {
	const p = v.map((q, i) => [(wide * i) / (v.length - 1), high(q)] as const);
	if (back) p.reverse();
	const at = (i: number) => p[Math.min(Math.max(i, 0), p.length - 1)];
	let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
	for (let i = 0; i < p.length - 1; i++) {
		const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
		d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map((n) => n.toFixed(1)).join(' ')}`;
	}
	return d;
};

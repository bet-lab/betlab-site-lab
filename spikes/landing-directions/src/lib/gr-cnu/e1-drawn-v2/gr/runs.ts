/**
 * Straight strokes measured on a photograph, packed as whole tenths of its units: for every stroke its start, then each
 * point as the way from the one before.
 */
export const runs = (packed: string): string =>
	packed
		.split(',')
		.map((s) => {
			const v = s.split(' ').map(Number);
			let [x, y] = v;
			let d = `M${x / 10} ${y / 10}`;
			for (let i = 2; i + 1 < v.length; i += 2) {
				x += v[i];
				y += v[i + 1];
				d += ` L${x / 10} ${y / 10}`;
			}
			return d;
		})
		.join(' ');

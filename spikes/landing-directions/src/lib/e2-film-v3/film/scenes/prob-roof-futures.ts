// The office's futures (?prob=b, prob-roof.ts): how many of its heat pumps each of them needs, and three years of its own
// record. They are drawn once from a model of the building (notes/e2-film-v3.md) and kept here as a fixed list, so every
// share the frame shows is counted from what it lays on the film. A future is fifteen years of weather, tenants and
// warming for one building that the plans allow; it needs a machine when, without it, some year of the fifteen falls short
// for more than about ten hours.

/** The machines on the roof, and the years a future lasts. */
export const MACHINES = 9;
export const YEARS = 15;

const read = (s: string) => Uint8Array.from(s, (c) => parseInt(c, 16));
/** A hundred futures as the plans alone allow them, in the order they are laid down. The first two are the ones told one
 *  by one: a building whose windows leak and let the sun in, and an airtight one whose staff half stay home. */
export const BEFORE = read('856776667656568768787786756666767685696678875877676999765696657867775757776676777768576787676886867A');
/** A hundred of those that fit three years of the building's own meters. */
export const AFTER = read('6665665667656676566776665675666576566676565576667566657675566676657766556766556666766666666676666668');
/** The machines the building's load took, month by month through the three years (its third highest hour; the highest of
 *  all is 5.38). */
export const RECORD: readonly number[] = [
	3.68, 2.94, 3.35, 3.35, 3.78, 4.62, 4.45, 4.94, 4.23, 3.12, 3.18, 3.51,
	3.59, 2.59, 2.31, 3.09, 3.41, 4.33, 4.71, 5.07, 5.1, 3.29, 2.72, 3.03,
	3.23, 3.84, 3.2, 3.37, 3.55, 4.32, 5.29, 5.07, 4.66, 3.63, 2.8, 3.0
];
/** The whole machines each month of it took, and the most it ever needed. */
export const TOOK: readonly number[] = RECORD.map((load) => Math.ceil(load));
export const MOST = Math.max(...TOOK);

/** After so many futures, the share of them that needs the `m`-th machine (a part of one: that future is coming in). */
const sums = (of: Uint8Array) => {
	const s = new Uint8Array((of.length + 1) * (MACHINES + 1));
	for (let i = 0; i < of.length; i++) for (let m = 1; m <= MACHINES; m++) s[(i + 1) * (MACHINES + 1) + m] = s[i * (MACHINES + 1) + m] + (of[i] >= m ? 1 : 0);
	return (n: number, m: number) => {
		const a = Math.min(of.length, Math.max(1, Math.floor(n + 1e-6)));
		const at = (k: number) => s[k * (MACHINES + 1) + m] / k;
		return a < of.length && n > a ? at(a) + (at(a + 1) - at(a)) * (n - a) : at(a);
	};
};
export const before = sums(BEFORE);
export const after = sums(AFTER);
/** The fewest machines that are enough in 99 of the hundred. */
export const sure = (of: Uint8Array) => {
	let k = 1;
	while (of.filter((need) => need > k).length > of.length / 100) k++;
	return k;
};

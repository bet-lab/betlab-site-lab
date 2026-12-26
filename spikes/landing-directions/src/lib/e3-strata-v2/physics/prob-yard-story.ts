// The numbers of prob-yard.ts, all from one place: what each thing in the yard is worth, over a hundred futures.
//
// A small library is planned. Its roof can take up to ten rows of solar panels, its east wall up to six layers of insulation, its
// side up to five heat pumps. In each future (weather, readers, opening hours, prices) the cheapest set of them over 30 years is
// found. `count` is in how many futures out of a hundred the first, the second … of each still pays for itself; `less`, how much
// less electricity a year the set that is bought would buy than a standard library, %, from the 5th to the 95th of the hundred.
// First as planned, then with one, two and three years of an older library's energy bills taken into account.
export type Row = 'S' | 'I' | 'H';
/** solar rows, insulation layers, heat pumps */
export type Set = Record<Row, number>;
export const MANY: Set = { S: 10, I: 6, H: 5 };

export const COUNTS: { count: Record<Row, number[]>; less: [number, number] }[] = [
	{ count: { S: [100, 100, 100, 93, 70, 47, 36, 34, 27, 26], I: [100, 100, 1, 0, 0, 0], H: [100, 100, 86, 24, 4] }, less: [56, 69] },
	{ count: { S: [100, 100, 100, 96, 63, 37, 32, 31, 25, 25], I: [100, 100, 2, 0, 0, 0], H: [100, 100, 82, 9, 1] }, less: [62, 69] },
	{ count: { S: [100, 100, 100, 97, 65, 36, 33, 32, 25, 25], I: [100, 100, 1, 0, 0, 0], H: [100, 100, 77, 8, 0] }, less: [62, 69] },
	{ count: { S: [100, 100, 100, 97, 70, 36, 32, 31, 26, 25], I: [100, 100, 2, 0, 0, 0], H: [100, 100, 73, 8, 0] }, less: [61, 69] }
];
/** four of the hundred, told one by one (`\n`: where it may go on in a second line) */
export const FUTURES: { why: { en: string; ko: string }; buys: Set }[] = [
	{ why: { en: 'Busy library,\nlong hours', ko: '이용자가 많고\n운영 시간이 길 때' }, buys: { S: 6, I: 2, H: 4 } },
	{ why: { en: 'Few readers', ko: '이용자가\n적을 때' }, buys: { S: 4, I: 2, H: 2 } },
	{ why: { en: 'Spare solar\nsells well', ko: '남는 전기가\n비싸게 팔릴 때' }, buys: { S: 10, I: 2, H: 3 } },
	{ why: { en: 'Cheap power,\nshort hours', ko: '전기요금이 싸고\n운영 시간이 짧을 때' }, buys: { S: 3, I: 2, H: 3 } }
];
/** what is bought, and what it comes to against a standard library (two layers, five heat pumps, no panels), % less */
export const BOUGHT: Set = { S: 5, I: 2, H: 3 };
export const RESULT = { electricity: 66, co2: 47, cost: 39 };

/** the things in the yard, one after another */
export type Item = { row: Row; k: number };
export const ITEMS: Item[] = (['S', 'I', 'H'] as const).flatMap((row) => Array.from({ length: MANY[row] }, (_, k) => ({ row, k })));
export const isIn = (s: Set, { row, k }: Item) => k < s[row];

/** How clearly a thing stands there that pays in a share `p` of the futures: one that seldom does is still seen, one that never
 *  does is not there. */
export const clearly = (p: number) => (p <= 0 ? 0 : 0.06 + 0.94 * Math.pow(Math.min(1, p), 0.8));

/** The hundred futures, one after another, as how many of a row pay in each: the four told come first, the others in a fixed
 *  order, and all hundred together give `COUNTS[0]`. */
const spread = (row: Row): number[] => {
	const { count } = COUNTS[0];
	const left = Array.from({ length: 100 }, (_, j) => count[row].filter((c) => c > j).length);
	const first = FUTURES.map(({ buys }) => {
		let best = 0;
		for (const [i, n] of left.entries()) if (Math.abs(n - buys[row]) < Math.abs(left[best] - buys[row])) best = i;
		return left.splice(best, 1)[0];
	});
	// (a step that shares no factor with the 96 goes to each of them once, in no order that shows)
	const step = { S: 35, I: 5, H: 59 }[row];
	return [...first, ...left.map((_, i) => left[(i * step + 11) % left.length])];
};
const SPREAD: Record<Row, number[]> = { S: spread('S'), I: spread('I'), H: spread('H') };
/** in how many of the first `n` futures each thing pays */
export const RUN: number[][] = [ITEMS.map(() => 0)];
for (let n = 0; n < 100; n++) RUN.push(ITEMS.map(({ row, k }, i) => RUN[n][i] + (SPREAD[row][n] > k ? 1 : 0)));

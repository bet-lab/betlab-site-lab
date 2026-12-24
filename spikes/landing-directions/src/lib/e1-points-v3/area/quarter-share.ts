// Where the heat of the rooms comes from: a hundred dots, one for each part in a hundred, in three rows: from the
// neighbours, from electricity, from the air outside. Whenever a building is joined some of them fly to the first.
import type { Label } from './scene.js';
import { AMBER, GLOW } from './build.js';
import { Crowd, type Place } from './crowd.js';
import type { Flock } from './ink.js';
import { seeded } from './math.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const KEYS = ['near', 'made', 'air'] as const;
const COLOURS: readonly RGB[] = [tint(AMBER, GLOW, 0.12), [206, 222, 246], [104, 126, 158]];
/** dots over one another in a row */
const DEEP = 3;

export class Share {
	private readonly crowd: Crowd;
	private box = { x: 0, y: 0, w: 0, from: 0, pitch: 0, line: 0, small: false };
	parts = [0, 0, 100];
	constructor(s: Stipple, flock: Flock) {
		this.crowd = new Crowd(s, flock);
	}
	/** how high it is, with its name */
	static tall = (small: boolean) => (small ? 90 : 100);
	/** `names`: how much of the width the names of the rows take */
	lay(x: number, y: number, w: number, names: number, small: boolean) {
		const from = x + names, pitch = Math.min(small ? 6.2 : 4.6, (w - names - 42) / Math.ceil(100 / DEEP));
		this.box = { x, y, w, from, pitch, line: small ? 22 : 24, small };
		this.crowd.gather(100, pitch * 0.32, 0.95, seeded(4), [2.6, 5]);
	}
	private row = (k: number) => this.box.y + (this.box.small ? 24 : 28) + k * this.box.line;
	/** `parts`: of a hundred */
	aim(parts: readonly number[]) {
		const { from, pitch } = this.box, places = new Map<number, Place>();
		this.parts = [...parts];
		parts.forEach((n, k) => {
			for (let j = 0; j < n; j++) places.set(k * 1000 + j, { x: from + (Math.floor(j / DEEP) + 0.5) * pitch, y: this.row(k) + 9 + ((j % DEEP) - 1) * pitch, c: COLOURS[k] });
		});
		this.crowd.send(places);
	}
	labels(): Label[] {
		const { x, y, from, pitch, small } = this.box;
		return [
			{ key: 'fromT', x, y, text: 'fromT', kind: small ? 'mark' : 'name' },
			...KEYS.flatMap((key, k): Label[] => {
				const tone = (['warm', 'pale', undefined] as const)[k], none = this.parts[k] === 0;
				return [
					{ key, x, y: this.row(k), text: key, kind: 'mark', tone: none ? 'quiet' : undefined },
					// how much stands where the row ends
					{ key: `${key}P`, x: from + Math.ceil(this.parts[k] / DEEP) * pitch + (none ? 0 : 8), y: this.row(k), text: `${key}P`, kind: 'mark', tone: none ? 'quiet' : tone }
				];
			})
		];
	}
}
/** parts of a hundred, whole numbers that come to a hundred */
export function hundred(parts: readonly number[]): number[] {
	const all = parts.reduce((a, b) => a + b, 0), exact = parts.map((p) => (100 * p) / all), out = exact.map(Math.floor);
	const order = exact.map((e, i) => [e - Math.floor(e), i]).sort((a, b) => b[0] - a[0]);
	for (let k = 0, left = 100 - out.reduce((a, b) => a + b, 0); k < left; k++) out[order[k][1]]++;
	return out;
}

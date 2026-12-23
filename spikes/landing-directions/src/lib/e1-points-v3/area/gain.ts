// What is gained, beside a scene: a name, the number as it is now, a line as long as it was before with the part
// that is left of it lit, and what it was.
import type { Ink, Stroke } from './ink.js';
import { clamp } from './math.js';
import type { Frame, Label } from './scene.js';
import type { RGB } from './stipple.js';

const DIM: RGB = [150, 162, 178];
type Tone = Label['tone'];

export type Look = {
	tone?: Tone;
	/** the tone of the words on what it was */
	was?: Tone;
	/** without a line under it: something that stays as it is */
	bare?: boolean;
	/** one of a row: smaller, and without the words on what it was */
	row?: boolean;
};

export class Gain {
	private lit: Stroke | undefined;
	private x = 0;
	private y = 0;
	private w = 0;
	private small = false;
	private name: Label['kind'];
	constructor(
		/** the name of its words: `<key>T` the name, `<key>` the number, `<key>W` what it was */
		private readonly key: string,
		private readonly c: RGB,
		private readonly look: Look = {}
	) {}
	/** the height it takes; `small`: under a picture, where its number is no larger than on a phone */
	static tall(small: boolean, row = false) {
		return row ? (small ? 48 : 66) : small ? 86 : 128;
	}
	/** how far down its line is */
	private get at() {
		const { small, y } = this;
		return y + (this.look.row ? (small ? 45 : 62) : small ? 53 : 77);
	}
	lay(ink: Ink, x: number, y: number, w: number, small: boolean, name: Label['kind'] = small ? 'mark' : 'name') {
		Object.assign(this, { x, y, w, small, name });
		if (this.look.bare) return;
		ink.rule([[x, this.at], [x + w, this.at]], DIM, 0.32, 1);
		this.lit = ink.stroke(2, this.c, 2.4);
		this.lit.pace = 6;
	}
	/** another light than its own, for one among several */
	private lights: Tone;
	light(c: RGB, tone: Tone) {
		if (this.lit) this.lit.tc = c;
		this.lights = tone;
	}
	/** nothing is left of it */
	private none = false;
	/** `share`: what is left of it, 0…1 */
	aim(share: number) {
		this.none = share <= 0.001;
		const { lit, x, w, at } = this;
		if (!lit) return;
		lit.to(0, x, at);
		lit.to(1, x + Math.max(0.5, w * clamp(share)), at);
		lit.ton = this.none ? 0 : 1;
	}
	labels(): Label[] {
		const { key, x, y, w, small } = this, { tone, was, bare, row } = this.look, own = this.lights ?? tone;
		return [
			{ key: `${key}T`, x, y, text: `${key}T`, kind: this.name },
			// what was wrong and is over no longer stands out
			{ key, x, y: y + (small ? 19 : 25), text: key, kind: row ? 'mid' : 'big', tone: this.none && (own === 'red' || own === 'cold') ? undefined : own },
			// side by side their last lines stand at one height, with a line above them or without
			...(row ? [] : [{ key: `${key}W`, x, y: y + (small ? 61 : bare ? 74 : 89), text: `${key}W`, w, kind: 'mark' as const, tone: was }])
		];
	}
}

/** where the column begins, the same in every scene */
const TOP = 48;
/** Puts what is gained in the column beside a picture; where there is none, side by side under the picture from `low`
 *  on, over the control: a hand on it does not hide them. How far down it all comes. */
export function beside(ink: Ink, gains: readonly Gain[], { pad, inner, wide, col, small }: Frame, low: number): number {
	gains.forEach((g, i) => (wide ? g.lay(ink, pad + inner - col, TOP + i * (Gain.tall(false) + 26), col, false) : g.lay(ink, pad + (i * (inner + 20)) / 2, low, (inner - 20) / 2, true, small ? 'mark' : 'name')));
	return wide ? low : low + Gain.tall(true);
}

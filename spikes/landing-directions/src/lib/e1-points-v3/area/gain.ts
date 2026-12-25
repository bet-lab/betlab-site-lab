// What is gained, beside a scene: a name, the number as it is now, a line as long as it was before with the part
// that is left of it lit, and what it was.
import type { Ink, Stroke } from './ink.js';
import { clamp } from './math.js';
import type { Label } from './scene.js';
import type { RGB } from './stipple.js';

const DIM: RGB = [150, 162, 178];
type Tone = Label['tone'];

export type Look = {
	tone?: Tone;
	/** the tone of the words on what it was */
	was?: Tone;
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
	static tall(small: boolean) {
		return small ? 86 : 128;
	}
	/** how far down its line is */
	private get at() {
		return this.y + (this.small ? 53 : 77);
	}
	lay(ink: Ink, x: number, y: number, w: number, small: boolean, name: Label['kind'] = small ? 'mark' : 'name') {
		Object.assign(this, { x, y, w, small, name });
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
		const { key, x, y, w, small } = this, { tone, was } = this.look, own = this.lights ?? tone;
		return [
			{ key: `${key}T`, x, y, text: `${key}T`, kind: this.name },
			// what was wrong and is over no longer stands out
			{ key, x, y: y + (small ? 19 : 25), text: key, kind: 'big', tone: this.none && (own === 'red' || own === 'cold') ? undefined : own },
			{ key: `${key}W`, x, y: y + (small ? 61 : 89), text: `${key}W`, w, kind: 'mark', tone: was }
		];
	}
}

// The fill of a member's picture frame while there is no picture: the night ground lifted a step and
// faintly tinged with the colours of the member's research areas, mixed. A member in one area takes
// that area's colour; one across many, a blend close to neutral; one without publications, the
// neutral step. A picture put in later covers it.
import { areasOf, type Person } from '#lib/site/people.js';
import { topics } from '#lib/site/topics.js';

const L = 0.225;
const C = 0.026;

export const tintOf = (p: Person) => {
	const hues = areasOf(p).map((id) => topics.find((t) => t.id === id)!.hue);
	if (!hues.length) return `oklch(${L} 0.014 250)`;
	let a = 0;
	let b = 0;
	for (const h of hues) {
		a += Math.cos((h * Math.PI) / 180);
		b += Math.sin((h * Math.PI) / 180);
	}
	return `oklab(${L} ${((a / hues.length) * C).toFixed(4)} ${((b / hues.length) * C).toFixed(4)})`;
};

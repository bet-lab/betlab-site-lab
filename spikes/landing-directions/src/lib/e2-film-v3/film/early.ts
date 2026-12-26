// What stands before the first paint on a phone held upright. The pages are written out ahead of time, for a wide window:
// there a frame is kept on the point its scene names in the upright composition, and that composition's few pixels stand
// behind the picture until it has come. (A version the address asks for names its own after this: prob-year.ts, prob-roof.ts,
// renew-dusk.ts.)
import type { Scene } from './types.js';
import { UPRIGHT } from './upright.js';

export const uprightEarly = (d: Scene) => {
	const [x, y] = (d.uprightFocus ?? [0.5, 0.5]).map((v) => `${v * 100}%`);
	const veil = d.veil ? `n.backgroundImage=${JSON.stringify(`url(${d.veil.tall})`)};` : '';
	return `<script>(function(){if(!matchMedia('${UPRIGHT}').matches)return;var n=document.currentScript.parentNode.style;n.setProperty('--fx','${x}');n.setProperty('--fy','${y}');${veil}})()</script>`;
};

// Where the small panel beside a frame stands, by the window. It has no slate: its words, short throughout
// (film/brief.ts), and its chart are laid on the picture.
//   in the corner   a wide window (1200 px up): beside the frame's words, on a soft shade
//   along the foot  a window that is not (an unfolded phone, a tablet held upright past 900 px, a phone on its
//                   side): one line on the picture's foot
//   under the frame a window held upright that is no wider than 900 px
// A frame made with a small panel beside its words (Scene.beside) has it there at every size.
import { MediaQuery } from 'svelte/reactivity';

/** From this width up the panel has a corner of the picture to itself. */
const wide = new MediaQuery('(min-width: 1200px)', false);

/** Whether a frame's panel lies along the picture's foot now. `upright`: the window has it under the picture; `beside`: the
 *  frame keeps it beside its words. */
export const alongFoot = (upright: boolean, beside = false) => !beside && !upright && !wide.current;

/** The line lies on the picture, so what stands at the frame's foot (a research area's name) rises
 *  above it; the frame reads `--lying` (its height) off it. */
export const lies = (line: HTMLElement) => {
	const host = line.closest<HTMLElement>('.scene, .head');
	if (!host) return;
	let raf = 0;
	const set = () => {
		raf = 0;
		host.style.setProperty('--lying', `${Math.ceil(line.getBoundingClientRect().height)}px`);
	};
	const ro = new ResizeObserver(() => {
		if (!raf) raf = requestAnimationFrame(set);
	});
	// (its padding grows with the window's height: the box with it is the one watched)
	ro.observe(line, { box: 'border-box' });
	return () => {
		ro.disconnect();
		if (raf) cancelAnimationFrame(raf);
		host.style.removeProperty('--lying');
	};
};

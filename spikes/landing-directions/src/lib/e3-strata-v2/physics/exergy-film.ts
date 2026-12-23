// Exergy analysis told by a film (`?ex=18a`, `18b`, `18c`, scenes.ts `Trial`): the many things a building's energy is put
// through, all of which end as heat a little above the temperature outside. 18a, six rooms behind six windows; 18b, a kitchen
// seen by its heat once its lights are out; 18c, three ways of melting snow. Each film stands over the scene's photograph and
// fills the box; where the box is of another shape, as much of the film goes as leaves all it says in view, and where that is
// not enough the whole film is shown. Under the film lies a picture of it: its first, until the film has come and where it is
// not let play; where less motion is asked for, the one it then stands at, and no film is fetched. Until something of the film
// is there, the scene's photograph stands.
import { ownMedia, type MakePainter, type Trial } from '../scenes.js';
import { storyOf, watch } from './sight.js';

type Film = {
	/** the moment it stands at where less motion is asked for, s (`exergy-<trial>-still.webp` is the picture of it) */
	still: number;
	/** how narrow and how wide a box it fills, in shares of its own shape, and what it then keeps in view (object-position):
	 *  none of its words comes nearer to the edge than 14 px of its own 1200 */
	fills: [narrow: number, wide: number];
	keep: string;
};

export const FILMS: Partial<Record<Trial, Film>> = {
	'18a': { still: 7.4, fills: [0.93, 1.15], keep: '20% 50%' },
	'18b': { still: 7.4, fills: [0.66, 1.5], keep: '43% 45%' },
	'18c': { still: 12.6, fills: [0.89, 1.1], keep: '50% 71%' }
};
/** the films' own shape */
const SHAPE = 1200 / 1020;
/** the stage has stopped asking for frames once none has come for so long, ms */
const QUIET = 300;

/** A film taken down waits so long, ms, for the painter that shows it next (the stage is turned, the same scene stands on the
 *  page the reader goes to), which goes on with it as it is, and nothing is fetched again. With it goes a picture of where it
 *  was left. */
const WAIT = 5000;
type Left = { v: HTMLVideoElement; last?: HTMLCanvasElement };
const waiting = new Map<Trial, Left & { end: ReturnType<typeof setTimeout> }>();

const unload = (v: HTMLVideoElement) => {
	v.onloadedmetadata = v.onloadeddata = null;
	v.removeAttribute('src');
	v.load();
};
const letGo = (trial: Trial) => {
	const it = waiting.get(trial);
	waiting.delete(trial);
	clearTimeout(it?.end);
	return it as Left | undefined;
};
/** the picture a film stands at, once it has one */
const drawn = (v: HTMLVideoElement) => {
	if (v.readyState < 2) return;
	const c = document.createElement('canvas');
	c.width = v.videoWidth;
	c.height = v.videoHeight;
	c.getContext('2d')?.drawImage(v, 0, 0);
	return c;
};
/** `stood`: the picture of where it stands that is up already, for a film that has none while it looks for its place */
const leave = (trial: Trial, v: HTMLVideoElement, stood?: HTMLCanvasElement) => {
	const last = drawn(v) ?? stood;
	v.onloadedmetadata = v.onloadeddata = null;
	v.pause();
	v.remove();
	const before = letGo(trial);
	if (before) unload(before.v);
	if (v.error) unload(v);
	else waiting.set(trial, { v, last, end: setTimeout(() => unload(letGo(trial)!.v), WAIT) });
};
const fetched = (trial: Trial) => {
	const v = document.createElement('video');
	v.muted = true;
	v.loop = true;
	v.playsInline = true;
	v.preload = 'auto';
	v.tabIndex = -1;
	v.setAttribute('aria-hidden', 'true');
	v.src = ownMedia(`exergy-${trial}.mp4`);
	return v;
};

export const makeExergyFilm: MakePainter = ({ front, trial }) => {
	const canvas = front.canvas;
	const film = FILMS[trial]!;
	const story = storyOf<number>(canvas, `exergy, the film ${trial}`);
	const eye = watch(canvas);

	// the scene's own photograph, under it all: put away where the film is shown whole, so that no line of it is left along the
	// box's edge
	const stage = canvas.closest<HTMLElement>('.stage');
	const photos = [...(stage?.querySelectorAll('img') ?? [])];
	const bare = (on: boolean) => {
		if (stage) stage.style.background = on ? 'var(--paper)' : '';
		for (const im of photos) im.style.visibility = on ? 'hidden' : '';
	};

	let fill = true;
	const lay = (el: HTMLElement) => {
		const s = el.style;
		const { visibility } = s;
		s.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
		s.objectFit = fill ? 'cover' : 'contain';
		s.objectPosition = fill ? film.keep : '50% 50%';
		s.visibility = visibility;
	};
	/** the film's first picture, or the film itself, is there: the place is its own from here on */
	let there = false;
	const take = () => {
		there = true;
		bare(!fill);
	};

	// over the photograph, from the lowest up: the picture, one of where the film stands, the film
	let under: HTMLImageElement | undefined;
	let last: HTMLCanvasElement | undefined;
	let v: HTMLVideoElement | undefined;

	/** Where the film stands, laid under it while the film itself may not be seen: for no longer than that ever takes, ms. */
	const STANDS = 2000;
	let over: ReturnType<typeof setTimeout> | undefined;
	const stand = (c?: HTMLCanvasElement) => {
		clearTimeout(over);
		if (last !== c) last?.remove();
		last = c;
		if (!c) return;
		lay(c);
		(under ?? canvas).after(c);
		over = setTimeout(() => stand(), STANDS);
	};
	// this page is about to turn into another (Shell.svelte): WebKit leaves a film out of the picture it takes of the page
	const turning = () => {
		if (v && v.style.visibility !== 'hidden') stand(drawn(v) ?? last);
	};
	document.addEventListener('turning', turning);

	/** which picture is asked for, and which is up; and that there is none to be had */
	let asked: '' | '-still' | undefined;
	let up: '' | '-still' | undefined;
	let none = false;
	/** in place of the film, where less motion is asked for */
	const alone = () => {
		stand();
		if (v) v.style.visibility = 'hidden';
	};
	const show = (which: '' | '-still') => {
		if (asked === which) return;
		asked = which;
		const next = new Image();
		next.alt = '';
		next.fetchPriority = 'high';
		next.src = ownMedia(`exergy-${trial}${which}.webp`);
		next.decode().then(
			() => {
				if (asked !== which) return;
				under?.remove();
				under = next;
				up = which;
				lay(next);
				canvas.after(next);
				take();
				if (which) alone();
			},
			() => {
				if (asked === which) none = true;
			}
		);
	};

	/** where the film goes on from, s, as soon as it is there to do so; `sure`, whatever it says it stands at (stopped just as
	 *  it came, WebKit tells the beginning of a film that has gone on) */
	let from = story.from ?? 0;
	const seek = (t: number, sure = false) => {
		from = t;
		if (v && v.readyState > 0 && (sure || Math.abs(v.currentTime - t) > 0.05)) v.currentTime = t;
	};
	const roll = () => {
		if (v) return v;
		const kept = letGo(trial);
		v = kept?.v ?? fetched(trial);
		v.onloadedmetadata = () => seek(from);
		v.onloadeddata = take;
		lay(v);
		(last ?? under ?? canvas).after(v);
		if (kept && v.readyState > 1) {
			take();
			if (story.from !== undefined) {
				// (the film has gone on for a moment after the painter before last told where it was)
				from = v.currentTime;
				stand(kept.last);
				const done = () => last === kept.last && stand();
				v.addEventListener('seeked', () => requestAnimationFrame(() => requestAnimationFrame(done)), { once: true });
			}
			// set even where it stands there already: put into the page again, WebKit would play on from the keyframe before, and
			// shows nothing while it looks for the place
			v.currentTime = from;
		} else seek(from);
		return v;
	};

	let quiet: ReturnType<typeof setTimeout> | undefined;
	/** it cannot play now (the reader's device saves power, the film did not come): asked again when the scene is next come to */
	let refused = false;
	const stop = () => {
		clearTimeout(quiet);
		if (v && !v.paused) v.pause();
	};

	return {
		resize({ W, H }) {
			const r = W / H / SHAPE;
			fill = r > film.fills[0] && r < film.fills[1];
			// the one that goes on from the painter before is there from this one's first picture on
			if (waiting.has(trial)) roll();
			for (const el of [under, last, v]) if (el) lay(el);
			if (there) bare(!fill);
		},
		// its words are in the film itself: it goes on as it is in the other language
		speak() {},
		frame(_, dt) {
			const now = eye.step(dt);
			show('');
			if (now === 'back') {
				refused = false;
				if (v?.error) {
					v.remove();
					unload(v);
					v = undefined;
				}
			}
			// (the film is not fetched before its picture, which would take the longer for it)
			const it = v ?? (under || none ? roll() : undefined);
			if (it) it.style.visibility = '';
			if (now !== 'on' && last) stand();
			if (now === 'away') {
				stop();
				seek(0);
				return;
			}
			if (now === 'back') seek(0, true);
			if (!it) return;
			if (it.paused && !refused)
				it.play().catch((e: Error) => {
					if (e.name !== 'AbortError') refused = true;
				});
			if (it.readyState > 0) story.keep((from = it.currentTime));
			clearTimeout(quiet);
			quiet = setTimeout(stop, QUIET);
		},
		still() {
			stop();
			show('-still');
			if (up === '-still') alone();
			seek(film.still);
		},
		dispose() {
			asked = undefined;
			clearTimeout(quiet);
			document.removeEventListener('turning', turning);
			if (v) leave(trial, v, last);
			stand();
			under?.remove();
			bare(false);
		}
	};
};

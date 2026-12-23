// Exergy analysis told by a film (`?ex=18a`, `18b`, `18c`, scenes.ts `Trial`): the many things a building's energy is put
// through, all of which end as heat a little above the temperature outside. 18a, six rooms behind six windows; 18b, a kitchen
// seen by its heat once its lights are out; 18c, three ways of melting snow. Each film stands over the scene's photograph and
// fills the box; where the box is of another shape, as much of the film goes as leaves all it says in view, and where that is
// not enough the whole film is shown. Under the film lies a picture of it: its first, until the film has come and where it is
// not let play; where less motion is asked for, the one it then stands at, and no film is fetched.
import { ownMedia, type MakePainter, type Trial } from '../scenes.js';
import { storyOf, watch } from './sight.js';

type Film = {
	/** the moment it stands at where less motion is asked for, s (`exergy-<trial>-still.webp` is the picture of it) */
	still: number;
	/** how narrow and how wide a box it fills, in shares of its own shape, and what it then keeps in view (object-position) */
	fills: [narrow: number, wide: number];
	keep: string;
	/** its own tone, until its picture is in */
	tone: string;
};

export const FILMS: Partial<Record<Trial, Film>> = {
	'18a': { still: 7.4, fills: [0.85, 1.15], keep: '50% 50%', tone: '#5f6b77' },
	'18b': { still: 7.4, fills: [0.64, 1.5], keep: '43% 45%', tone: '#4a3a29' },
	'18c': { still: 12.6, fills: [0.89, 1.11], keep: '50% 67%', tone: '#3f5f8c' }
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
const leave = (trial: Trial, v: HTMLVideoElement) => {
	const last = drawn(v);
	v.onloadedmetadata = null;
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

	const under = document.createElement('img');
	under.alt = '';
	canvas.after(under);
	let shown: string | undefined;
	const show = (which: '' | '-still') => {
		if (shown === which) return;
		shown = which;
		under.src = ownMedia(`exergy-${trial}${which}.webp`);
	};

	let v: HTMLVideoElement | undefined;
	let fill = true;
	const lay = (el: HTMLElement) => {
		const s = el.style;
		s.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
		s.objectFit = fill ? 'cover' : 'contain';
		s.objectPosition = fill ? film.keep : '50% 50%';
		if (el === under) s.backgroundColor = fill ? film.tone : 'var(--paper)';
	};

	/** a picture of where the film stands, laid under it for as long as the film itself may not be seen */
	let last: HTMLCanvasElement | undefined;
	const stand = (c?: HTMLCanvasElement) => {
		last?.remove();
		last = c;
		if (!c) return;
		lay(c);
		under.after(c);
	};
	// this page is about to turn into another (Shell.svelte): WebKit leaves a film out of the picture it takes of the page
	const turning = () => {
		if (v && v.style.visibility !== 'hidden') stand(drawn(v));
	};
	document.addEventListener('turning', turning);

	/** where the film goes on from, s, as soon as it is there to do so */
	let from = story.from ?? 0;
	const seek = (t: number) => {
		from = t;
		if (v && v.readyState > 0 && Math.abs(v.currentTime - t) > 0.05) v.currentTime = t;
	};
	const roll = () => {
		if (v) return v;
		const kept = letGo(trial);
		v = kept?.v ?? fetched(trial);
		v.onloadedmetadata = () => seek(from);
		lay(v);
		under.after(v);
		if (kept && v.readyState > 1) {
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
	/** the reader's device does not let it play (it saves power): asked again when the scene is next come to */
	let refused = false;
	const stop = () => {
		clearTimeout(quiet);
		if (v && !v.paused) v.pause();
	};

	return {
		resize({ W, H }) {
			const r = W / H / SHAPE;
			fill = r > film.fills[0] && r < film.fills[1];
			for (const el of [under, last, v]) if (el) lay(el);
			bare(!fill);
		},
		// its words are in the film itself: it goes on as it is in the other language
		speak() {},
		frame(_, dt) {
			const now = eye.step(dt);
			const it = roll();
			show('');
			it.style.visibility = '';
			if (now !== 'on' && last) stand();
			if (now === 'away') {
				stop();
				seek(0);
				return;
			}
			if (now === 'back') {
				refused = false;
				seek(0);
			}
			if (it.paused && !refused) it.play().catch((e: Error) => (refused = e.name === 'NotAllowedError'));
			if (it.readyState > 0) story.keep((from = it.currentTime));
			clearTimeout(quiet);
			quiet = setTimeout(stop, QUIET);
		},
		still() {
			stop();
			stand();
			show('-still');
			if (v) v.style.visibility = 'hidden';
			seek(film.still);
		},
		dispose() {
			clearTimeout(quiet);
			document.removeEventListener('turning', turning);
			if (v) leave(trial, v);
			stand();
			under.remove();
			bare(false);
		}
	};
};

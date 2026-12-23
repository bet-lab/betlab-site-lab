// Exergy analysis at nightfall (`?ex=a`, scenes.ts `Trial`). The stepped building of the scene's own photograph, and its
// four concrete parapets as four grades of the same energy: the evening comes down, the top one comes on at once, as
// electricity does, and the heat at 90, 45 and 22 °C comes up slowly under it, each from the corner where the step above it
// ends. How strongly a parapet glows is the share of its energy that is exergy (exergy-steps.ts), in linear light and in one
// red; the ground is at the temperature of the surroundings and stays dark.
//
// Nothing is drawn over the building. The photograph is read in two other lights, worked out from it px by px (MEDIA.md):
// `exergy-dusk`, the evening with the parapets off, and `exergy-lit`, the same evening with all four on and their light on
// what is near them. The painter mixes the two: on a parapet by how far it has come on, and elsewhere by whose light it is
// that falls there, from a small map.
import type { Text } from '#lib/site/topics.js';
import { px, type MakePainter, type Pt, type View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';
import { PARAPETS, PLINTH, type Parapet } from './exergy-dusk-parapets.js';
import { FACTOR, STEPS } from './exergy-steps.js';
import { storyOf, watch } from './sight.js';

// ---- when, s since the scene is seen -----------------------------------------------------------------------------------
/** the day stands as the scene before left it, long enough to know the building again */
const DAY = 0.6;
const NIGHT = 2.5;
/** the ground darkens first and the sky last: by so much, s, over the height of the photograph */
const LATE = 0.35;
/** Each parapet begins to come on, and is all on so much later: electricity at once, heat as it spreads. It is all but
 *  dark by the first of them: over a day that is still there a light is a coat of paint. */
const COMES = [2.4, 3.3, 4.2, 5.1] as const;
const TAKES = [0.25, 1.4, 1.4, 1.4] as const;
/** its words come after it has begun, and take so long */
const SAID = [0.12, 0.45, 0.45, 0.45] as const;
const SAYS = 0.6;
/** the ground's, once the last parapet is on: it is the one that does not come on */
const GROUND = COMES[3] + TAKES[3] + 0.1;
const ALL = GROUND + SAYS;
/** Then the top one breathes, as embers do, down by this share of its light and up again in so many s; the others are still. */
const BREATH = 0.026;
const BREATHS = 7;
/** so slow that it is drawn again only so often, s */
const EVERY = 0.1;

// ---- how warmth spreads over a parapet ---------------------------------------------------------------------------------
/** a parapet that is off has the others' light on it, by so much of what the map has there */
const LENT = 0.2;
/** one that is coming on is dark red first: the evening's blue goes out of its concrete by the time so much of it is on, while
 *  its light stays as it is (only the colour is laid on it) */
const EMBER = [70, 30, 23] as const;
const REDDENS = 0.34;
/** how wide its front is, in shares of the photograph's width */
const FRONT = 0.34;
/** the left faces go back from the corner: as they are seen, so much of their length is lost */
const BACK = 1.25;

/** the map of whose light falls where: its size, what a parapet is taken as (so many places along each face), and how near
 *  one has to be to a place for its light to be all that counts there, in shares of the photograph's height */
const [MX, MY] = [80, 60];
const PLACES = { right: 9, left: 4 };
const NEAR = 0.028;

/** a picture of the evening, for the moment a turned screen has to wait for its own: the sky's colour, and the parapets' */
const EVENING = 'rgb(24, 32, 43)';
const GLOWS = ['rgb(242, 67, 39)', 'rgb(129, 39, 24)', 'rgb(97, 35, 23)', 'rgb(70, 30, 23)'];
/** and how long it waits, ms, before it shows the day's photograph instead */
const WAITS = 4000;

// ---- words -------------------------------------------------------------------------------------------------------------
const OUTSIDE: Text = { en: 'Outside', ko: '바깥' };
/** what the numbers are, over the first of them: in one line, or in these two */
const HEAD = { en: ['Same energy,', 'less exergy'], ko: ['같은 에너지,', '남은 엑서지'] } as const;
const nameOf = (k: number, lang: 'en' | 'ko') => {
	const { name, c } = STEPS[k];
	if (name) return name[lang];
	if (k === STEPS.length - 1) return `${OUTSIDE[lang]} ${c} °C`;
	return lang === 'ko' ? `${c} °C의 열` : `Heat at ${c} °C`;
};
const shareOf = (k: number) => `${Math.round(FACTOR[k] * 100)}%`;
const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (size: number) => `500 ${size}px ${FACE}`;
const SHARE = (size: number) => `${size < 22 ? 500 : 400} ${size}px ${FACE}`;
const INK = 'rgba(255, 252, 248, 0.97)';
/** the height of a capital or a figure, in sizes of its letter */
const CAP = 0.72;
/** px between a share and the end of its parapet; the next parapet is farther from it by so many times that */
const BY = [7, 12] as const;
const APART = 2.2;
/** the coping over a parapet, in shares of the photograph's height; px at the frame's edge */
const COPING = 0.009;
const EDGE = 8;

type Sheet = { c: HTMLCanvasElement; x: CanvasRenderingContext2D };
const sheetOf = (w: number, h: number): Sheet | undefined => {
	if (typeof document === 'undefined') return;
	const c = document.createElement('canvas');
	[c.width, c.height] = [Math.max(1, w), Math.max(1, h)];
	const x = c.getContext('2d');
	if (x) return { c, x };
	c.width = c.height = 1;
};
/** its memory given back, at once rather than when it is collected */
const drop = (...all: (Sheet | undefined)[]) => {
	for (const s of all) if (s) s.c.width = s.c.height = 1;
};

/** how a parapet's warmth goes: where on its right face it begins, the corner, and how far it is to its farthest end */
type Way = { from: number; corner: number; end: number; tail: number; far: number };
const wayOf = ({ right, left }: Parapet, above?: Parapet): Way => {
	const xs = right.map((p) => p[0]);
	const [corner, end] = [Math.min(...xs), Math.max(...xs)];
	const from = above ? Math.max(...above.right.map((p) => p[0])) : corner;
	const tail = Math.min(...left.map((p) => p[0]));
	return { from, corner, end, tail, far: Math.max(end - from, from - corner + (corner - tail) * BACK) };
};
const away = (w: Way, x: number) => (x >= w.corner ? Math.abs(x - w.from) : w.from - w.corner + (w.corner - x) * BACK);

/** how high a line that goes from left to right is at x */
const along = (line: readonly (readonly [number, number])[], x: number) => {
	const i = Math.max(1, line.findIndex((p) => p[0] >= x));
	const [[x0, y0], [x1, y1]] = [line[i - 1], line[i]];
	return x1 === x0 ? y0 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
};

/** the outline goes out along the top and comes back along the foot: the last of the top, at its far end */
const edgesOf = (poly: Parapet['right']) => {
	const end = Math.max(...poly.map((p) => p[0]));
	const turn = poly.findIndex((p) => p[0] > end - 0.001);
	return { top: poly.slice(0, turn + 1), foot: poly.slice(turn + 1).reverse() };
};

/** a line of the words, from x on */
type Word = { k: number; text: string; font: string; x: number; base: number };

export const makeExergyDusk: MakePainter = ({ back, front: ctx, frame, lang: first }) => {
	let lang = first;
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	/** it goes on where it was: on a turned screen, and on the page its link leads to */
	const story = storyOf<number>(canvas, 'exergy, at nightfall');
	const eye = watch(canvas);
	const parapets = PARAPETS[frame];
	const ways = parapets.map((p, k) => wayOf(p, parapets[k - 1]));

	let view: View | undefined;
	let clock = story.from ?? 0;
	let calm = false;
	/** a painter that takes the evening over on its way lets its pictures in over a moment, if it has to wait for them */
	let glow = clock > DAY ? 0 : 1;
	/** they were not in for as long as is worth waiting, and the day stands again: the evening begins anew when they are */
	let late = false;
	const since = clock > DAY && typeof performance !== 'undefined' ? performance.now() : 0;
	/** the clock when it was last drawn; none, it has to be drawn whatever the clock says */
	let drawn: number | undefined;
	let words: Word[] | undefined;
	let room = Infinity;

	const again = () => {
		drawn = undefined;
		if (calm) draw();
	};
	const plates = ['dusk', 'lit'].map((part) => makePlate(frame, 'exergy', part, active, again));
	const photo = stagePhoto(canvas, frame, 'exergy', active, again);
	/** all it is made of is in: both evenings, and the day they come out of while there is any of it to be seen */
	const ready = () => plates.every((p) => p.img()) && (clock >= NIGHT || photo());

	/** each picture at the size it is drawn at, so that a frame only copies it (dusk, lit); and which file it was cut from */
	const cuts: (Sheet | undefined)[] = [undefined, undefined];
	const from = ['', ''];
	/** how much of the lit picture shows, px by px */
	let mask: Sheet | undefined;
	/** the browser had no canvas to give: the photograph stands alone until the box changes */
	let short = false;
	/** when what stands in for pictures that do not come goes, in the still */
	let gone: ReturnType<typeof setTimeout> | undefined;
	const empty = () => {
		drop(...cuts, mask);
		cuts.fill(undefined);
		from.fill('');
		mask = undefined;
	};

	const lay = (to: CanvasRenderingContext2D, img: CanvasImageSource, v: View, fine: boolean) => {
		const dpr = scaleOf(canvas, v);
		to.imageSmoothingQuality = fine ? 'high' : 'low';
		to.drawImage(img, v.ox * dpr, v.oy * dpr, v.dw * dpr, v.dh * dpr);
	};
	/** the next of the two that is still to be cut, one in a frame; whether there was one */
	const cut = (v: View) => {
		for (const [i, p] of plates.entries()) {
			const img = p.img();
			if (!img || from[i] === img.src) continue;
			const s = (cuts[i] ??= sheetOf(canvas.width, canvas.height));
			if (!s) return false;
			lay(s.x, img, v, true);
			from[i] = img.src;
			return true;
		}
		return false;
	};
	const show = (i: number, v: View) => {
		const s = from[i] ? cuts[i] : undefined;
		if (s) ctx.drawImage(s.c, 0, 0);
		else lay(ctx, plates[i].img()!, v, calm);
	};

	// ---- whose light falls where ---------------------------------------------------------------------------------------
	/** the parapets taken as so many places, each with how far the warmth has to go to it */
	const places = parapets.flatMap((p, k) =>
		(['right', 'left'] as const).flatMap((side) => {
			const poly = p[side];
			const xs = poly.map((q) => q[0]);
			const [a, b] = [Math.min(...xs), Math.max(...xs)];
			const { top, foot } = edgesOf(poly);
			const n = PLACES[side];
			return Array.from({ length: n }, (_, i) => {
				const x = a + ((i + 0.5) / n) * (b - a);
				return { k, x, y: (along(top, x) + along(foot, x)) / 2, d: away(ways[k], x), light: (FACTOR[k] * (b - a)) / n };
			});
		})
	);
	/** of the light at each place of the map, the share each of those gives: together 1, so that with all of them on the
	 *  picture is `exergy-lit` itself */
	let shares: Float32Array | undefined;
	const share = (aspect: number) => {
		const n = places.length;
		const out = new Float32Array(MX * MY * n);
		for (let j = 0; j < MY; j++)
			for (let i = 0; i < MX; i++) {
				const at = (j * MX + i) * n;
				let sum = 0;
				for (let e = 0; e < n; e++) {
					const [dx, dy] = [((i + 0.5) / MX - places[e].x) * aspect, (j + 0.5) / MY - places[e].y];
					sum += out[at + e] = places[e].light / (dx * dx + dy * dy + NEAR * NEAR);
				}
				for (let e = 0; e < n; e++) out[at + e] /= sum;
			}
		return out;
	};
	const map = sheetOf(MX, MY);
	const field = map?.x.createImageData(MX, MY);

	// ---- how far each has come on ------------------------------------------------------------------------------------------
	/** a parapet's light once it is on, all along it */
	const breath = (k: number, t: number) => 1 - (!k && t > ALL ? BREATH * 0.5 * (1 - Math.cos(((t - ALL) / BREATHS) * 2 * Math.PI)) : 0);
	/** 0–1, at a place its warmth has to go so far to */
	const on = (k: number, d: number, t: number) => {
		const p = clamp((t - COMES[k]) / TAKES[k]);
		if (p <= 0) return 0;
		if (p >= 1) return breath(k, t);
		// electricity is there all along it at once
		if (!k) return 1 - (1 - p) ** 3;
		const reach = (ways[k].far + FRONT) * (1 - (1 - p) ** 1.35);
		return ease(clamp((reach - d) / FRONT));
	};
	/** the evening, 0–1, at a height of the photograph (0 its top) */
	const dark = (y: number, t: number) => ease(clamp((t - DAY - LATE * (1 - y)) / (NIGHT - DAY - LATE)));

	const trace = (to: CanvasRenderingContext2D, v: View, poly: Parapet['right']) => {
		poly.forEach((p, i) => to[i ? 'lineTo' : 'moveTo'](...px(v, p)));
		to.closePath();
	};
	/** a parapet filled by how far it has come on, each place with as much as `much` makes of that */
	const fill = (to: CanvasRenderingContext2D, v: View, k: number, t: number, much: (on: number) => number, ink = '0, 0, 0') => {
		const w = ways[k];
		const whole = k === 0 || t >= COMES[k] + TAKES[k];
		for (const [side, a, b] of [['right', w.corner, w.end], ['left', w.tail, w.corner]] as const) {
			if (whole) to.fillStyle = `rgba(${ink}, ${much(on(k, 0, t)).toFixed(4)})`;
			else {
				const g = to.createLinearGradient(px(v, [a, 0])[0], 0, px(v, [b, 0])[0], 0);
				const at = side === 'right' ? (w.from - a) / (b - a) : 0;
				for (let i = 0; i <= 12; i++) {
					// as many stops on either side of where it begins, and one there
					const u = i < 6 ? (at * i) / 6 : at + ((1 - at) * (i - 6)) / 6;
					g.addColorStop(clamp(u), `rgba(${ink}, ${much(on(k, away(w, a + u * (b - a)), t)).toFixed(4)})`);
				}
				to.fillStyle = g;
			}
			to.beginPath();
			trace(to, v, parapets[k][side]);
			to.fill();
		}
	};

	/** how much of the lit picture shows at t, into the mask */
	const mix = (m: Sheet, v: View, t: number) => {
		const x = m.x;
		x.globalCompositeOperation = 'source-over';
		x.setTransform(1, 0, 0, 1, 0, 0);
		x.clearRect(0, 0, canvas.width, canvas.height);
		if (map && field) {
			shares ??= share(v.dw / v.dh);
			const n = places.length;
			const now = places.map((p) => on(p.k, p.d, t));
			for (let c = 0; c < MX * MY; c++) {
				let s = 0;
				for (let e = 0; e < n; e++) s += now[e] * shares[c * n + e];
				field.data[c * 4 + 3] = 255 * s + 0.5;
			}
			map.x.putImageData(field, 0, 0);
			lay(x, map.c, v, false);
		}
		// on the parapets themselves their own, to the edge, and a little of the others'
		const dpr = scaleOf(canvas, v);
		x.setTransform(dpr, 0, 0, dpr, 0, 0);
		x.globalCompositeOperation = 'destination-out';
		x.fillStyle = `rgba(0, 0, 0, ${1 - LENT})`;
		for (const p of parapets) {
			x.beginPath();
			trace(x, v, p.right);
			trace(x, v, p.left);
			x.fill();
		}
		x.globalCompositeOperation = 'lighter';
		for (let k = 0; k < parapets.length; k++) if (t > COMES[k]) fill(x, v, k, t, (on) => on * (1 - LENT));
	};
	/** how much of the evening shows over the day at t, into the mask: a parapet that is on, all of it */
	const nightfall = (m: Sheet, v: View, t: number) => {
		const x = m.x;
		x.globalCompositeOperation = 'source-over';
		x.setTransform(1, 0, 0, 1, 0, 0);
		x.clearRect(0, 0, canvas.width, canvas.height);
		const dpr = scaleOf(canvas, v);
		x.setTransform(dpr, 0, 0, dpr, 0, 0);
		const g = x.createLinearGradient(0, v.oy, 0, v.oy + v.dh);
		for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(0, 0, 0, ${dark(i / 8, t).toFixed(4)})`);
		x.fillStyle = g;
		x.fillRect(0, 0, v.W, v.H);
		x.globalCompositeOperation = 'lighter';
		for (let k = 0; k < parapets.length; k++) if (t > COMES[k]) fill(x, v, k, t, (on) => on * (1 - dark(parapets[k].right[0][1], t)));
	};
	/** the evening's picture on a parapet that is coming on, on its way to dark red */
	const redden = (v: View, t: number) => {
		const dpr = scaleOf(canvas, v);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.globalCompositeOperation = 'color';
		for (let k = 0; k < parapets.length; k++) if (t > COMES[k] && t < COMES[k] + TAKES[k]) fill(ctx, v, k, t, (on) => clamp(on / REDDENS), EMBER.join(', '));
		ctx.setTransform(1, 0, 0, 1, 0, 0);
	};

	// ---- words ---------------------------------------------------------------------------------------------------------------
	/** Where the words stand in this box. A share stands against the end of its own parapet, as a value does at the end of its
	 *  line: beside it in the sky, and inside it where the photograph ends (the last one, and the ground's). Its name follows
	 *  it in the same line, in every step or in none; in a narrow frame it is over it. A name that finds no room is left out. */
	const place = (v: View): Word[] => {
		const [size, small] = v.dw < 360 ? [16, 12] : [Math.round(clamp(v.dw * 0.0225, 18, 28)), v.W < 520 ? 13 : Math.round(clamp(v.dw * 0.0145, 15, 18))];
		const by = clamp(v.dw * 0.0205, ...BY);
		const [cap, low] = [size * CAP, small * CAP];
		const long = (font: string, s: string) => {
			ctx.font = font;
			return ctx.measureText(s).width;
		};
		const list: Word[] = [];
		type Line = { x0: number; y0: number; x1: number; y1: number };
		const lines: Line[] = [];
		const free = (l: Line) => l.x0 >= 3 && l.x1 <= v.W - 3 && l.y0 >= 4 && l.y1 <= v.H - 4 && !lines.some((o) => l.x0 < o.x1 + 5 && l.x1 > o.x0 - 5 && l.y0 < o.y1 + 6 && l.y1 > o.y0 - 3);
		const put = (k: number, text: string, big: boolean, x: number, base: number) => {
			const font = (big ? SHARE : NAME)(big ? size : small);
			const l = { x0: x, y0: base - (big ? cap : low), x1: x + long(font, text), y1: base };
			if (!free(l)) return false;
			lines.push(l);
			list.push({ k, text, font, x, base });
			return true;
		};
		const shares = STEPS.map((_, k) => long(SHARE(size), shareOf(k)));
		const names = STEPS.map((_, k) => long(NAME(small), nameOf(k, lang)));
		const space = small * 0.55;
		const at = (line: readonly Pt[], x: number) => along(line, (x - v.ox) / v.dw) * v.dh + v.oy;

		/** the ends of the parapets, and what is under and over them there, with the coping */
		const steps = parapets.map((p, k) => ({ x: px(v, [ways[k].end, 0])[0], ...edgesOf(p.right) }));
		const over = (k: number, x: number) => at(steps[k].top, x) - COPING * v.dh;
		const last = steps.length - 1;
		/** the last one and the ground: where their words end, inside, and the room there for so many px of them */
		const inner = Math.min(steps[last].x - by, px(v, [PLINTH[frame].clear, 0])[0], v.W - EDGE);
		const inside = ({ top, foot }: { top: readonly Pt[]; foot: readonly Pt[] }, w: number) => {
			const [y0, y1] = [at(top, inner), at(foot, inner - w)];
			return { room: y1 - y0, base: (y0 + y1 + cap) / 2 };
		};
		const both = (k: number) => shares[k] + space + names[k];
		const row = steps.slice(0, last).every((s, k) => s.x + by + both(k) <= v.W - EDGE);
		const within = inside(steps[last], both(last)).room >= cap + 4;

		// the numbers first: each that has its parapet in the frame, whatever the names want
		const bases = steps.map((s, k) => {
			if (k === last) return inside(s, within ? both(k) : shares[k]).base;
			const middle = (over(k, s.x) + at(s.foot, s.x) + cap) / 2;
			return Math.min(middle, over(k + 1, s.x + by) - APART * by);
		});
		// (a low frame ends before the ground: it is said at its foot, under the last parapet, or not at all)
		bases.push(Math.min(inside(PLINTH[frame], both(last + 1)).base, v.H - 8));
		const left = [...steps.slice(0, last).map((s) => s.x + by), inner - shares[last], inner - shares[last + 1]];
		const under = Math.max(at(steps[last].foot, left[last + 1]), at(steps[last].foot, inner)) + 4;
		const seen = bases.map((base, k) => (k <= last || base - cap >= under) && put(k, shareOf(k), true, left[k], base));
		// what they are, over the first of them
		const first = seen.indexOf(true);
		if (first < 0) return list;
		const head = (top: number) =>
			[[HEAD[lang].join(' ')], HEAD[lang]].some((text) => {
				const w = Math.max(...text.map((x) => long(NAME(small), x)));
				const x = Math.min(left[first], v.W - EDGE - w);
				if (text.length === 1 && x < left[first]) return false;
				// as far over them as there is room for
				const high = (text.length - 1) * small * 1.32;
				const base = Math.max(top - small * 0.95, Math.min(top - 4, 5 + low + high));
				return base - high - low >= 4 && text.every((line, i) => put(first, line, false, x, base - high + i * small * 1.32));
			});
		// (over its name as well, if that is over the number; in a low frame in the name's place)
		const above = bases[first] - cap;
		if (row || first === last || !head(above - 4 - low)) head(above);
		// and their names
		bases.forEach((base, k) => {
			if (!seen[k]) return;
			const [name, w] = [nameOf(k, lang), names[k]];
			if (k > last || (within && k === last)) return put(k, name, false, left[k] - space - w, base);
			if (k === last) return put(k, name, false, inner - w, at(steps[k].foot, inner) + 5 + low);
			if (row) return put(k, name, false, left[k] + shares[k] + space, base);
			// over its number, a little farther out if the one before it is in the way, or after it if the head is
			// (one so long that it reaches back over its own parapet stands clear of the coping there)
			const out = v.W - EDGE - w;
			const clear = (x: number) => Math.min(base - cap - 4, x < steps[k].x ? Math.min(over(k, x), over(k, steps[k].x)) - 3 : Infinity);
			const tries = [...[Math.min(left[k], out), Math.min(out, left[k] + 14)].map((x) => [x, clear(x)]), [left[k] + shares[k] + space, base]];
			return tries.some(([x, y], i) => (!i || x > left[k]) && put(k, name, false, x, y));
		});
		// going up, the stage grows from the middle of its top: the words stay under its edge and off its sides
		const [high, side, half] = [Math.min(...lines.map((l) => l.y0)), Math.min(...lines.map((l) => Math.min(l.x0, v.W - l.x1))), v.W / 2];
		room = Math.max(0, Math.min(high - 3, side < half ? v.H * ((half - 2) / (half - Math.max(2, side)) - 1) : Infinity));
		return list;
	};
	const speak = (v: View, t: number) => {
		words ??= place(v);
		const dpr = scaleOf(canvas, v);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.textBaseline = 'alphabetic';
		ctx.textAlign = 'left';
		ctx.fillStyle = INK;
		for (const { k, text, font, x, base } of words) {
			const a = ease(clamp((t - (k < COMES.length ? COMES[k] + SAID[k] : GROUND)) / SAYS));
			// fainter than this a letter is only what rounding makes of it, darker than the evening
			if (a < 0.05) continue;
			ctx.globalAlpha = a;
			ctx.font = font;
			ctx.fillText(text, x, base);
		}
		ctx.globalAlpha = 1;
	};

	const draw = () => {
		const v = view;
		if (!v || !active()) return;
		const t = clock;
		const has = ready() && !short;
		const waiting = !has || glow < 1;
		// a turned screen whose pictures are still on their way: the evening goes on, plain, for as long as is worth waiting
		const plain = waiting && since > 0 && t > DAY && !short && (has || performance.now() - since < WAITS);
		late = !has && !short && since > 0 && t > DAY && !plain;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalCompositeOperation = 'source-over';
		ctx.globalAlpha = 1;
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		drawn = t;
		if (t <= DAY || !(has || plain)) return;
		if (has) {
			if (!(mask ??= sheetOf(canvas.width, canvas.height))) {
				short = true;
				return;
			}
			show(0, v);
			if (t > COMES[0]) {
				redden(v, t);
				mix(mask, v, t);
				ctx.globalCompositeOperation = 'destination-out';
				ctx.drawImage(mask.c, 0, 0);
				ctx.globalCompositeOperation = 'destination-over';
				show(1, v);
			}
			if (t < NIGHT || glow < 1) {
				nightfall(mask, v, t);
				ctx.globalCompositeOperation = 'destination-in';
				ctx.globalAlpha = glow;
				ctx.drawImage(mask.c, 0, 0);
				ctx.globalAlpha = 1;
			}
		}
		if (plain) {
			const dpr = scaleOf(canvas, v);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.globalCompositeOperation = 'destination-over';
			// under what is there: the parapets first, then the evening behind them
			for (let k = 0; k < parapets.length; k++) {
				if (t <= COMES[k]) continue;
				ctx.globalAlpha = ease(clamp((t - COMES[k]) / TAKES[k]));
				ctx.fillStyle = GLOWS[k];
				ctx.beginPath();
				trace(ctx, v, parapets[k].right);
				trace(ctx, v, parapets[k].left);
				ctx.fill();
			}
			ctx.globalAlpha = dark(0.5, t);
			ctx.fillStyle = EVENING;
			ctx.fillRect(0, 0, v.W, v.H);
			ctx.globalAlpha = 1;
		}
		ctx.globalCompositeOperation = 'source-over';
		speak(v, t);
	};

	// words set before their faces have come in are set again in them (where they do not come, they stand as they are)
	if (typeof document !== 'undefined')
		for (const f of [NAME(15), SHARE(18), SHARE(25)])
			document.fonts?.load(f, STEPS.map((_, k) => nameOf(k, 'en') + nameOf(k, 'ko') + shareOf(k)).join('') + HEAD.en.join(' ') + HEAD.ko.join(' ')).then(
				() => {
					if (!active()) return;
					words = undefined;
					again();
				},
				() => {}
			);

	return {
		get room() {
			return room;
		},
		speak(l) {
			lang = l;
			words = undefined;
		},
		resize(v) {
			view = v;
			words = undefined;
			short = false;
			empty();
			back.save();
			back.setTransform(1, 0, 0, 1, 0, 0);
			back.clearRect(0, 0, back.canvas.width, back.canvas.height);
			back.restore();
			for (const p of plates) p.want(v, scaleOf(canvas, v));
			if (ready()) glow = 1;
			draw();
		},
		frame(_, dt) {
			calm = false;
			const v = view;
			if (!v) return;
			// a visit begins by day, and not behind another scene
			const at = eye.step(dt);
			if ((at !== 'on' && clock) || (late && ready())) {
				clock = 0;
				glow = 1;
				late = false;
				drawn = undefined;
			}
			// the evening waits for its pictures, and for the photograph it comes down on
			if (ready()) {
				if (at !== 'away') clock += dt;
				if (glow < 1) glow = Math.min(1, glow + dt / 0.35);
				if (!short) cut(v);
			}
			story.keep(clock);
			if (drawn !== undefined && clock > ALL && glow === 1 && clock - drawn < EVERY) return;
			draw();
		},
		still() {
			calm = true;
			glow = 1;
			// all of them on, and none on its way down
			clock = ALL;
			story.keep(clock);
			draw();
			// what stands in for pictures that do not come goes
			clearTimeout(gone);
			if (since && !ready()) gone = setTimeout(() => active() && calm && draw(), WAITS + 50);
		},
		dispose() {
			clearTimeout(gone);
			leaveAI(canvas, me);
			empty();
			drop(map);
		}
	};
};

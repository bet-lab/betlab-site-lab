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
import { px, type MakePainter, type View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';
import { PARAPETS, type Parapet } from './exergy-dusk-parapets.js';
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
const COMES = [1.8, 2.9, 4, 5.1] as const;
const TAKES = [0.25, 1.5, 1.5, 1.5] as const;
/** its words come after it has begun, and take so long */
const SAID = [0.12, 0.45, 0.45, 0.45] as const;
const SAYS = 0.6;
/** the ground's, once the last parapet is on: it is the one that does not come on */
const GROUND = COMES[3] + TAKES[3] + 0.1;
const ALL = GROUND + SAYS;
/** Then they breathe, as embers do: down by this share of their light and up again, each in its own time, s; nothing goes
 *  from one to the next. */
const BREATH = 0.045;
const BREATHS = [16.5, 15, 17.5, 14.5] as const;
/** so slow that it is drawn again only so often, s */
const EVERY = 0.1;

// ---- how warmth spreads over a parapet ---------------------------------------------------------------------------------
/** a parapet that is off has the others' light on it, by so much of what the map has there */
const LENT = 0.2;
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
const EVENING = 'rgb(33, 42, 55)';
const GLOWS = ['rgb(246, 90, 51)', 'rgb(144, 48, 30)', 'rgb(107, 36, 23)', 'rgb(68, 25, 17)'];
/** and how long it waits, ms, before it shows the day's photograph instead */
const WAITS = 4000;

// ---- words -------------------------------------------------------------------------------------------------------------
const OUTDOORS: Text = { en: 'Outdoors', ko: '바깥' };
const LEFT: Text = { en: 'Exergy left', ko: '남은 엑서지' };
const nameOf = (k: number, lang: 'en' | 'ko') => {
	const { name, c } = STEPS[k];
	return name ? name[lang] : `${k === STEPS.length - 1 ? `${OUTDOORS[lang]} ` : ''}${c} °C`;
};
const shareOf = (k: number) => `${Math.round(FACTOR[k] * 100)}%`;
const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (size: number) => `500 ${size}px ${FACE}`;
const SHARE = (size: number) => `${size < 26 ? 400 : 300} ${size}px ${FACE}`;
const INK = 'rgba(255, 252, 248, 0.97)';
/** what the numbers are, said once */
const SOFT = 'rgba(255, 252, 248, 0.74)';
/** px between a word and what is under it, and the frame's edge; the coping over a parapet, in shares of the photograph's height */
const CLEAR = 8;
const COPING = 0.009;
const EDGE = 10;
/** where the ground's words end, in shares of the photograph: on the paving, under the corner of the last step */
const GROUND_AT = { L: [0.954, 0.978], V: [0.953, 0.935] } as const;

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

/** `beside`: how far left of `x` its name ends, where the two stand in one line; 0, the name is over the share */
type Word = { k: number; x: number; base: number; size: number; name: number; beside: number; tag?: { x: number; base: number } };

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
			// the outline goes out along the top and comes back along the foot: the last of the top, at its far end
			const turn = poly.findIndex((q) => q[0] > b - 0.001);
			const [top, foot] = [poly.slice(0, turn + 1), poly.slice(turn + 1).reverse()];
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
	/** a parapet's light now, all along it */
	const breath = (k: number, t: number) => 1 - (t > ALL ? BREATH * 0.5 * (1 - Math.cos(((t - ALL) / BREATHS[k]) * 2 * Math.PI)) : 0);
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
	/** a parapet filled with how far it has come on, each place by `alpha` of it */
	const fill = (to: CanvasRenderingContext2D, v: View, k: number, t: number, alpha: number) => {
		const w = ways[k];
		const whole = k === 0 || t >= COMES[k] + TAKES[k];
		for (const [side, a, b] of [['right', w.corner, w.end], ['left', w.tail, w.corner]] as const) {
			if (whole) to.fillStyle = `rgba(0, 0, 0, ${(alpha * on(k, 0, t)).toFixed(4)})`;
			else {
				const g = to.createLinearGradient(px(v, [a, 0])[0], 0, px(v, [b, 0])[0], 0);
				const at = side === 'right' ? (w.from - a) / (b - a) : 0;
				for (let i = 0; i <= 12; i++) {
					// as many stops on either side of where it begins, and one there
					const u = i < 6 ? (at * i) / 6 : at + ((1 - at) * (i - 6)) / 6;
					g.addColorStop(clamp(u), `rgba(0, 0, 0, ${(alpha * on(k, away(w, a + u * (b - a)), t)).toFixed(4)})`);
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
		for (let k = 0; k < parapets.length; k++) if (t > COMES[k]) fill(x, v, k, t, 1 - LENT);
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
		for (let k = 0; k < parapets.length; k++) if (t > COMES[k]) fill(x, v, k, t, 1 - dark(parapets[k].right[0][1], t));
	};

	// ---- words ---------------------------------------------------------------------------------------------------------------
	/** where each step's words stand in this box, and how large: over its outer corner, clear of the step above it. One that
	 *  finds no room gives up its name first and is left out rather than cut. */
	const place = (v: View): Word[] => {
		const [size, small] = [Math.round(clamp(v.dw * 0.0225, 22, 28)), v.W < 520 ? 13 : 15];
		const long = (font: string, s: string) => {
			ctx.font = font;
			return ctx.measureText(s).width;
		};
		const list: Word[] = [];
		/** the lines set so far, each as it is: the steps' words stand close by one another in a narrow frame */
		type Line = { x0: number; y0: number; x1: number; y1: number };
		const lines: Line[] = [];
		const line = (x1: number, base: number, w: number, high: number): Line => ({ x0: x1 - w, y0: base - high, x1, y1: base });
		const free = (l: Line, gap = 5) => l.x0 >= 4 && l.x1 <= v.W - 4 && l.y0 >= 4 && l.y1 <= v.H - 6 && !lines.some((o) => l.x0 < o.x1 + 5 && l.x1 > o.x0 - 5 && l.y0 < o.y1 + gap && l.y1 > o.y0 - gap);
		/** a name's baseline over its share's */
		const over = Math.round(size * 0.98 + 3);
		const put = (k: number, at: (w: number) => [number, number], row = false) => {
			// a little farther out, if the words of the step above it are in its way
			for (const [name, out] of [...[0, 4, 8, 12, 16].map((far) => [small, far]), [0, 0]]) {
				const [a, b] = [long(SHARE(size), shareOf(k)), name ? long(NAME(name), nameOf(k, lang)) : 0];
				const beside = row && name ? a + small * 0.6 : 0;
				const [end, base] = at(beside ? beside + b : Math.max(a, b));
				const right = end + out;
				const set = [line(right, base, a, size * 0.72), ...(name ? [line(right - beside, beside ? base : base - over, b, name * 0.76)] : [])];
				if (!set.every((l) => free(l))) continue;
				lines.push(...set);
				list.push({ k, x: right, base, size, name, beside });
				return;
			}
		};
		parapets.forEach(({ right }, k) => {
			// the parapet's upper edge, to its outer corner
			const top = right.slice(0, right.findIndex((p) => p[0] >= ways[k].end) + 1).map((p) => px(v, p));
			const x1 = top[top.length - 1][0];
			// the step above it ends here, and its words are clear of that
			const wall = k ? px(v, [ways[k - 1].end, 0])[0] + CLEAR : -Infinity;
			put(k, (w) => {
				const x = Math.min(Math.max(x1, wall + w), v.W - EDGE);
				// it falls to the right: what lies highest under the words is under their left end
				return [x, along(top, clamp(x - w, top[0][0], x1)) - COPING * v.dh - CLEAR];
			});
		});
		// the ground's, on the paving in front of the building; in one line where a low frame ends before it, clear of the
		// last parapet's foot
		const [gx, gy] = px(v, GROUND_AT[frame]);
		const low = Math.min(gy, v.H - 14);
		const foot = Math.max(...parapets[parapets.length - 1].right.map((p) => px(v, p)[1]));
		put(STEPS.length - 1, (w) => [Math.min(Math.max(gx, EDGE + w), v.W - EDGE), low], low - over - small * 0.76 < foot + CLEAR);
		// what the numbers are: after the first of them, in the open sky; where that has no room, over its name
		const top = list[0];
		if (top) {
			const w = long(NAME(small), LEFT[lang]);
			for (const [x, base, gap] of [
				[top.x + small * 0.6, top.base, 12],
				[top.x - w, top.base - (top.name ? over + small * 1.38 : over), 5]
			]) {
				const l = line(x + w, base, w, small * 0.76);
				if (!free(l, gap)) continue;
				top.tag = { x, base };
				lines.push(l);
				break;
			}
		}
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
		for (const { k, x, base, size, name, beside, tag } of words) {
			const a = ease(clamp((t - (k < COMES.length ? COMES[k] + SAID[k] : GROUND)) / SAYS));
			// fainter than this a letter is only what rounding makes of it, darker than the evening
			if (a < 0.05) continue;
			ctx.globalAlpha = a;
			ctx.textAlign = 'right';
			ctx.fillStyle = INK;
			ctx.font = SHARE(size);
			ctx.fillText(shareOf(k), x, base);
			ctx.font = NAME(name || 13);
			if (name) ctx.fillText(nameOf(k, lang), x - beside, beside ? base : base - Math.round(size * 0.98 + 3));
			if (!tag) continue;
			ctx.textAlign = 'left';
			ctx.fillStyle = SOFT;
			ctx.fillText(LEFT[lang], tag.x, tag.base);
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
				if (t < COMES[k] + TAKES[k]) continue;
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
		for (const f of [NAME(15), SHARE(22), SHARE(28)])
			document.fonts?.load(f, `0123456789 °C%${[STEPS[0].name!, OUTDOORS, LEFT].map((x) => x.en + x.ko).join('')}`).then(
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
			if (since && !ready()) setTimeout(() => active() && calm && draw(), WAITS + 50);
		},
		dispose() {
			leaveAI(canvas, me);
			empty();
			drop(map);
		}
	};
};

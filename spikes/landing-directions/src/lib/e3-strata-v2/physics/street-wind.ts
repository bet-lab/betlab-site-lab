// The indoor and urban environment as the wind over a street. Smoke is let go over the photograph's own roofs, in fine
// threads, as in a wind tunnel. The wind blows across the street: the threads pass over it side by side, and the air down
// there, and in the rooms behind the open windows, stays where it is and is warm. Then the wind turns to blow along the
// street. The threads that lie over the roofs are carried off into the distance, new ones come in over the viewer's head in
// long bends, and soon the whole sky runs to the street's vanishing point and down into the street, and the warm air is
// pushed out of it. A few threads go in by the open windows, and the rooms cool as well.
// The words say which way the wind blows, and how it feels to be in the street and in the rooms; and the wind turns back.
//
// Where the story goes with the reader's scroll, they turn the wind, and it stays as they leave it: the smoke goes on by time.
//
// The threads live in the street, in metres (street-wind-air.ts), and are seen through the photograph's camera: a box of
// another size or shape shows the same smoke. They are drawn between the sky and the blocks, which cover them. The warm air is
// a colour on the street itself (street-wind-heat.ts), before the blocks; so are the rooms, and what goes into them
// (street-wind-rooms.ts).
import type { Text } from '#lib/site/topics.js';
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { stagePhoto } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';
import { storyOf, watch } from './sight.js';
import { BEGINS, EYE, FRONT, HALF, P, ROUND, ROUNDS, airedAt, alongAt, blown, goneAlong, nozzlesOf, roundAt, smokeAt, warmthAt, type Blown, type Wind } from './street-wind-air.js';
import { makeHeat } from './street-wind-heat.js';
import { A, EDGE_OUT, MOST, S, Strip, X, Y, makePen, ribbon, stroke, wipe, type Pen } from './street-wind-ink.js';
import { CORNER, ROOF_AT, clipToOpen, firstOpen, roomsAt, threadsIn, warmRooms, type Wall } from './street-wind-rooms.js';

// ---- the camera: level, one vanishing point. Its place in each photograph, and the wide of it that 1 m takes 1 m away. The
// tall photograph is the same street seen from the same window, through another lens.
type Eye = { x: number; y: number; k: number };
const EYES: Record<FrameId, Eye> = { L: { x: 1165.17 / 2336, y: 1222.1 / 1752, k: (70.8 * FRONT) / 2336 }, V: { x: 539.2 / 1080, y: 959.03 / 1351, k: (52.82 * FRONT) / 1080 } };

// ---- the threads -------------------------------------------------------------------------------------------------------------
/** the last of those shown are paler, over so much of the ranks, so that none goes at once */
const FADES = 0.05;
/** px between the places a thread is drawn through; and the longest step, s of its age */
const [GAP, LONGEST] = [11, 0.08];
/** no smoke is older than this, s */
const OLDEST = 15;

const NOZZLES = nozzlesOf();

/** the smoke at a moment of a wind's time, as ribbons in a box, `share` of its threads */
export const strands = (out: Strip, t: number, v: View, share: number, wind: Wind = ROUNDS) => {
	const eye = EYES[v.frame];
	const [cx, cy, k] = [v.ox + eye.x * v.dw, v.oy + eye.y * v.dh, eye.k * v.dw];
	const size = clamp(v.dw / 1150, 0.72, 1.2);
	out.clear();
	const shown = (rank: number) => clamp((share - rank) / FADES);
	const put = (c: number, a: number, wide: number) => {
		X[c] = cx + (P.x * k) / P.z;
		Y[c] = cy - ((P.y - EYE) * k) / P.z;
		A[c] = Math.min(1, a);
		S[c] = size * wide;
	};
	for (const n of NOZZLES) {
		const last = shown(n.rank);
		if (last <= 0) continue;
		const wide = 0.85 + 0.35 * n.dense;
		let c = 0;
		for (let age = 0; age < OLDEST && smokeAt(n, t, age, wind); ) {
			const a = P.much * last;
			if (a <= 0) {
				ribbon(out, c, v.W, v.H);
				c = 0;
				age += LONGEST;
				continue;
			}
			put(c, a, wide * clamp(15 / P.z, 0.12, 1.6) ** 0.36);
			/** how far it is outside the box, px; and px it goes in a second, on the picture */
			const off = Math.max(-X[c], X[c] - v.W, -Y[c], Y[c] - v.H);
			const speed = (Math.hypot(P.across * k - (X[c] - cx) * P.along, (cy - Y[c]) * P.along) || 1) / P.z;
			// (a thread begins and ends where there is none of it, or outside the box, where its steps are long)
			if (a > 0.004 && !(off > EDGE_OUT && c < 2)) {
				if (++c === MOST) break;
			} else if (c) {
				ribbon(out, c + 1, v.W, v.H);
				c = 0;
			}
			age += off > EDGE_OUT ? clamp((0.7 * off) / speed, 0.008, 5 * LONGEST) : clamp(GAP / speed, 0.008, LONGEST);
		}
		ribbon(out, c, v.W, v.H);
	}
};

// ---- how many ------------------------------------------------------------------------------------------------------------------
/** all of them (their ranks end below 1) */
const ALL = 1 + FADES;
/** about half in a frame as narrow as a phone's, all from here on, px */
const NARROW = [390, 1000] as const;
const FEWEST = 0.5;
const sharesOf = (W: number) => FEWEST + (ALL - FEWEST) * clamp((W - NARROW[0]) / (NARROW[1] - NARROW[0]));
/** a frame that takes the painter longer than this, ms, is too much for the device; so many more of those than of lighter ones,
 *  and there are fewer threads, by steps (one long wait of the page is one such frame) */
const [HEAVY, TIMES, FEWER, LEAST] = [9, 40, 0.72, 0.36];
/** and they go, or come, at this rate, 1/s */
const CHANGES = 0.35;
/** the smoke is drawn no more often than this, s: a screen of 120 pictures a second shows each twice, one of 90 or 100 does not */
const OFTEN = 1 / 110;

// ---- words -------------------------------------------------------------------------------------------------------------------
/** the name, and what it is where the street is too narrow for it */
const NAMES: Text[] = [
	{ en: 'Street feels', ko: '길의 체감 온도' },
	{ en: 'Feels', ko: '체감 온도' },
	{ en: 'Feels', ko: '체감' }
];
/** how warm it feels in the shut street and in the aired one, °C (UTCI: notes/e3-strata-v2.md) */
const FEELS = [29.9, 26.9] as const;
/** the rooms' name, and what it is where there is no more room for it; and how warm it feels in them, shut and aired, °C (SET*) */
const ROOM_NAMES: Text[] = [
	{ en: 'Rooms feel', ko: '방의 체감 온도' },
	{ en: 'Rooms feel', ko: '실내 체감' },
	{ en: 'Rooms', ko: '방' }
];
const ROOMS_FEEL = [27.8, 23.6] as const;
/** which way the wind blows: what is said before and after the one word that changes */
const WIND = { from: { en: 'Wind ', ko: '길을 ' }, across: { en: 'across', ko: '가로지르는' }, along: { en: 'along', ko: '따라 부는' }, to: { en: ' the street', ko: ' 바람' } } satisfies Record<string, Text>;
/** how high the left block's roof is on the wall's plane, over the eye, m; and how far its corner is to the left */
const [LEFT_ROOF, LEFT_CORNER] = [9.63, 3.46];
const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (px: number) => `500 ${px}px ${FACE}`;
const FIGURE = (px: number) => `${px < 26 ? 400 : 300} ${px}px ${FACE}`;
const INK = 'rgba(23, 24, 27, 0.98)';
/** the height of a capital or a figure, in sizes of its letter */
const CAP = 0.72;
/** px at the frame's edge */
const EDGE = 8;
/** two lines about one middle: the name, and the figure under it, which ends at `end` whatever it says */
type Word = { x: number; says: string; name: number; base: number; px: number; small: number; end: number; wide: number; sky?: true };
/** the wind's one line: its middle, its foot, and how wide its four parts are */
type Line = { x: number; base: number; small: number; wide: Record<keyof typeof WIND, number> };
/** the name goes no smaller than this, px; the figure is meant to be no smaller than that; a street that has no room for the last
 *  is out of the picture, all but its far end, and nothing is said of how it feels there */
const FINEST = 12;
const SMALL = 22;
const SMALLEST = 15;
/** a figure gives way to a narrow place by so many px, and no more: then it stands elsewhere */
const GIVES_WAY = 3;
/** px between a word on the sky and what is beside it: a wall, or another word */
const [OFF_WALL, OFF_WORD] = [6, 12];
const degrees = (v: number) => `${v}\u00a0°C`;

/** the cover of a drain in the upright photograph's road: on a phone it lies against the end of the name like a mark of it, so
 *  the road is painted over it, in its own colour (shares of the photograph) */
const DRAIN = { x: 0.5333, y: 0.909, w: 0.013, h: 0.0059, road: 'rgb(141, 140, 138)' };

/** how much of the smoke is away about a word, from its middle out */
const THINS = [
	[0, 0.86],
	[0.45, 0.82],
	[0.65, 0.58],
	[0.85, 0.16],
	[1, 0]
] as const;

/** the moment that stands where less motion is asked for: the whole sky runs to the vanishing point, and the last of the warm
 *  air lies at the street's far end */
const STILL = 10.3;

export const makeStreetWind: MakePainter = ({ back, front: ctx, frame, lang: first }) => {
	let lang = first;
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const story = storyOf<number>(canvas, 'the wind in the street');
	const eye = watch(canvas);
	const out = new Strip();
	const into = new Strip(1600);
	let pen: Pen | undefined = makePen();
	let again = !!pen;
	const heat = makeHeat();
	let view: View | undefined;
	/** the time of the round, s */
	let clock = story.from ?? BEGINS;
	let calm = false;
	/** where the story goes with the scroll: the wind, how far the story is told, and the time the warm air turns by, s. It is kept
	 *  as the clock is, so that the same smoke goes on */
	const turning = storyOf<{ wind: Blown; told: number; air: number }>(canvas, 'the wind in the street, as it is turned');
	let by = turning.from;
	/** how many threads are shown, and how many the device is good for */
	let share = 0;
	let good = 1;
	let heavy = 0;
	let owed = 0;
	let word: Word | undefined;
	let rooms: Word | undefined;
	let wind: Line | undefined;
	let placed = false;
	let room = Infinity;

	const wants = () => sharesOf(view?.W ?? 0) * good;

	// ---- the word -----------------------------------------------------------------------------------------------------------
	/** It stands in the middle of the street, at the foot of the picture, between the walls: neither the name nor the figure is
	 *  wider than the street is at its own height. In a low picture, which ends far down the street, the figure is set a little
	 *  smaller until both go in (they come lower with it); where it would be much smaller, they stand over the street instead,
	 *  on the sky between the blocks. */
	const place = (v: View): Word | undefined => {
		for (let px = meantAt(v); px >= SMALLEST; px--) {
			const w = placeAt(v, px);
			if (w) return w;
		}
	};
	const meantAt = (v: View) => Math.round(clamp(v.W * 0.031, SMALL, 34));
	/** the names' size, px, before they give way */
	const mostAt = (v: View) => (v.W < 370 ? FINEST : v.W < 520 ? 13 : 15);
	/** the sky between the blocks from side to side, so high over the eye, px */
	const skyAt = ({ cx, m, W }: Wall, over: number) => [
		over - 6 > LEFT_ROOF * m ? 0 : cx - (LEFT_CORNER / LEFT_ROOF) * over,
		over - 6 > ROOF_AT * m ? W : cx + (CORNER / ROOF_AT) * over
	];
	/** On the sky the street's word stands on one line with the rooms', by its whole name, over the middle of the street or as
	 *  near to it as the blocks and the rooms' word let it; if it has no room there, higher, up to under the wind's line. */
	const placeOver = (v: View, px: number, rooms: Word | undefined, wind: Line | undefined): Word | undefined => {
		const wall = wallOf(v);
		const figure = spread(px, FEELS);
		const step = Math.round(px * 0.98 + 2);
		const under = wind ? wind.base + OFF_WORD : EDGE;
		const most = mostAt(v);
		for (let base = Math.round(rooms?.base ?? wall.cy - ROOF_AT * wall.m - px * 0.5); base - step - most * CAP >= under; base -= 2)
			for (let small = most; small >= leastOf(NAMES, 0, most); small--) {
				const name = base - step;
				const half = Math.max(long(NAME(small), NAMES[0][lang]) / 2, figure.half);
				const [left, right] = skyAt(wall, wall.cy - base);
				const level = rooms && name - small * CAP < rooms.base + OFF_WORD && base > rooms.name - rooms.small * CAP - OFF_WORD;
				const beside = rooms && level ? rooms.x - rooms.wide / 2 - OFF_WORD : Infinity;
				const [from, to] = [Math.max(EDGE, left + OFF_WALL) + half, Math.min(v.W - EDGE, right - OFF_WALL, beside) - half];
				if (from > to) continue;
				const x = clamp(wall.cx, from, to);
				return { x, says: NAMES[0][lang], name, base, px, small, end: x + figure.right, wide: 2 * half, sky: true };
			}
	};
	const long = (font: string, s: string) => {
		ctx.font = font;
		return ctx.measureText(s).width;
	};
	/** How far a figure of this size goes to either side of the middle, at the most, as it passes from the one value to the other; and
	 *  how far to the right it ends: there it stays, so that its unit does not move with every new number, and the first and
	 *  the last of them are off the middle by the same little, one to each side. */
	const spread = (px: number, [shut, aired]: readonly [number, number]) => {
		const [from, to] = [Math.round(shut), Math.round(aired)];
		const all = Array.from({ length: from - to + 1 }, (_, i) => long(FIGURE(px), degrees(from - i)));
		const right = (all[0] + all[all.length - 1]) / 4;
		return { right, half: Math.max(right, Math.max(...all) - right) };
	};
	/** How small the i-th of the names may be set, px, before the next is tried: Hangul, the harder to read small, gives way to
	 *  the shorter name almost at once. */
	const leastOf = (names: Text[], i: number, most: number) => (lang === 'ko' && i < names.length - 1 ? Math.max(FINEST, most - 1) : FINEST);
	const wallOf = (v: View): Wall => {
		const { x, y, k } = EYES[v.frame];
		return { cx: v.ox + x * v.dw, cy: v.oy + y * v.dh, m: (k * v.dw) / FRONT, W: v.W, H: v.H };
	};
	/** The rooms' word stands on the sky over their roof, close before the first threads that go down to a window, in the letters
	 *  of the street's; it may reach so far over the street, m. Without room for the street's there is none for this one. */
	const placeRooms = (v: View, { px, small: most }: Pick<Word, 'px' | 'small'>): Word | undefined => {
		const { cx, cy, m } = wallOf(v);
		if (cx + firstOpen(m) * m > v.W) return;
		for (let size = px; size >= SMALLEST; size--) {
			const [left, right] = [Math.max(EDGE, cx + (CORNER - 1.1) * m), Math.min(cx + firstOpen(m) * m - 0.3 * size, v.W - EDGE)];
			const figure = spread(size, ROOMS_FEEL);
			const base = cy - ROOF_AT * m - Math.round(size * 0.5);
			const name = base - Math.round(size * 0.98 + 2);
			if (2 * figure.half > right - left || name - most * CAP < EDGE) continue;
			for (const [i, it] of ROOM_NAMES.entries())
				for (let small = most; small >= leastOf(ROOM_NAMES, i, most); small--) {
					const wide = Math.max(long(NAME(small), it[lang]), 2 * figure.half);
					if (wide > right - left) continue;
					const x = right - wide / 2;
					return { x, says: it[lang], name, base, px: size, small, end: x + figure.right, wide };
				}
		}
	};
	/** The wind's line stands high in the sky over the street, clear of both blocks. Where a block's roof is over it, the sky ends
	 *  at the top of that block's wall along the street, which runs down to where the eye looks: there the line stands closer to
	 *  the other block, or nowhere. */
	const placeWind = (v: View): Line | undefined => {
		const wall = wallOf(v);
		const { cx, cy } = wall;
		const small = mostAt(v);
		const part = (key: keyof typeof WIND) => long(NAME(small), WIND[key][lang]);
		const wide = { from: part('from'), across: part('across'), along: part('along'), to: part('to') };
		const half = (wide.from + Math.max(wide.across, wide.along) + wide.to) / 2;
		const base = Math.round(Math.max(24 + small, v.H * 0.125));
		/** how high its feet are over the eye, px; and the sky there, from side to side */
		const over = cy - (base + small * 0.3);
		const [from, to] = skyAt(wall, over);
		if (to - from < 2 * (half + EDGE)) return;
		const x = clamp(cx, from + EDGE + half, to - EDGE - half);
		if (rooms && rooms.x - rooms.wide / 2 < x + half + 12 && base + 10 > rooms.name - rooms.small * CAP) return;
		return { x, base, small, wide };
	};
	/** Going up, the stage grows from the middle of its top: a word stays under its edge and off its sides. */
	const spareOf = (v: View, x: number, wide: number, top: number) => {
		const [side, half] = [Math.min(x, v.W - x) - wide / 2, v.W / 2];
		return Math.max(0, Math.min(top - 3, side < half ? v.H * ((half - 2) / (half - Math.max(2, side)) - 1) : Infinity));
	};
	const placeAll = (v: View) => {
		word = place(v);
		rooms = word && placeRooms(v, word);
		wind = placeWind(v);
		const meant = meantAt(v);
		if (word && word.px < meant - GIVES_WAY)
			for (let px = meant; px >= meant - GIVES_WAY; px--) {
				const beside = placeRooms(v, { px, small: mostAt(v) });
				const over = placeOver(v, px, beside, wind);
				if (!over) continue;
				[word, rooms] = [over, beside];
				break;
			}
		room = Infinity;
		for (const w of [word, rooms]) if (w) room = Math.min(room, spareOf(v, w.x, w.wide, w.name - w.small * CAP));
		if (wind) room = Math.min(room, spareOf(v, wind.x, wind.wide.from + Math.max(wind.wide.across, wind.wide.along) + wind.wide.to, wind.base - wind.small * CAP));
		placed = true;
	};
	const placeAt = (v: View, px: number): Word | undefined => {
		const { x: ex, y: ey, k } = EYES[v.frame];
		const [cx, cy, m] = [v.ox + ex * v.dw, v.oy + ey * v.dh, k * v.dw];
		const most = mostAt(v);
		const over = Math.round(px * 0.98 + 2);
		const base = Math.min(v.H - Math.round(px * 0.55), cy + (EYE * m) / 26);
		/** the street's width at a height of the picture, px */
		const street = (y: number) => (2 * HALF * (y - cy)) / EYE;
		const figure = spread(px, FEELS);
		let [says, small] = ['', most];
		for (const [i, name] of NAMES.entries())
			for (let q = most; !says && q >= leastOf(NAMES, i, most); q--) if (long(NAME(q), name[lang]) + 4 <= street(base - over - 5)) [says, small] = [name[lang], q];
		const wide = Math.max(long(NAME(small), says), 2 * figure.half);
		const top = base - over - small * CAP;
		if (!says || street(base - px * CAP) < 2 * figure.half || top < 4 || base > v.H - 4 || wide > v.W - 2 * EDGE) return;
		const x = clamp(cx, EDGE + wide / 2, v.W - EDGE - wide / 2);
		return { x, says, name: base - over, base, px, small, end: x + figure.right, wide };
	};
	const feels = (w: Word, [shut, aired]: readonly [number, number], much: number) => {
		ctx.textAlign = 'center';
		ctx.font = NAME(w.small);
		ctx.fillText(w.says, w.x, w.name);
		ctx.font = FIGURE(w.px);
		ctx.textAlign = 'right';
		ctx.fillText(degrees(Math.round(shut + (aired - shut) * much)), w.end, w.base);
	};
	const speak = (v: View, t: number) => {
		const k = canvas.width / v.W;
		ctx.setTransform(k, 0, 0, k, 0, 0);
		ctx.textBaseline = 'alphabetic';
		ctx.fillStyle = INK;
		if (word) feels(word, FEELS, airedAt(t));
		if (rooms) feels(rooms, ROOMS_FEEL, roomsAt(t));
		if (!wind) return;
		// (one word goes before the other comes, and what stands about them makes way)
		const along = alongAt(t);
		const { from, across, along: next, to } = wind.wide;
		const mid = across + (next - across) * along;
		let x = wind.x - (from + mid + to) / 2;
		ctx.textAlign = 'left';
		ctx.font = NAME(wind.small);
		ctx.fillText(WIND.from[lang], x, wind.base);
		x += from;
		ctx.globalAlpha = Math.abs(2 * along - 1);
		const now = along < 0.5 ? 'across' : 'along';
		ctx.fillText(WIND[now][lang], x + (mid - wind.wide[now]) / 2, wind.base);
		ctx.globalAlpha = 1;
		ctx.fillText(WIND.to[lang], x + mid, wind.base);
	};
	/** the smoke is thin about a word on the sky, and nowhere has an edge there */
	const thin = (v: View, x: number, y: number, wide: number, high: number) => {
		const k = back.canvas.width / v.W;
		const [rx, ry] = [wide / 2 + 46, high / 2 + 30];
		back.setTransform(k * rx, 0, 0, k * ry, k * x, k * y);
		const g = back.createRadialGradient(0, 0, 0, 0, 0, 1);
		for (const [at, a] of THINS) g.addColorStop(at, `rgba(0, 0, 0, ${a})`);
		back.globalCompositeOperation = 'destination-out';
		back.fillStyle = g;
		back.fillRect(-1, -1, 2, 2);
		back.globalCompositeOperation = 'source-over';
	};

	// ---- a frame --------------------------------------------------------------------------------------------------------------
	const draw = () => {
		const v = view;
		if (!v || !active()) return;
		if (!photo()) {
			wipe(back);
			wipe(ctx);
			return;
		}
		const t = calm ? STILL : by ? roundAt(by.told) : clock;
		if (by && !calm) strands(out, by.wind.now, v, share, by.wind);
		else strands(out, t, v, calm ? sharesOf(v.W) : share);
		if (!pen?.draw(back, out, v.W, v.H)) {
			// (a phone may take the pen's context away while the page is out of sight: it gets another, once)
			pen = again ? makePen() : undefined;
			again = false;
			if (!pen?.draw(back, out, v.W, v.H)) stroke(back, out, v.W);
		}
		if (!placed) placeAll(v);
		if (wind) thin(v, wind.x, wind.base - 0.35 * wind.small, wind.wide.from + wind.wide.across + wind.wide.to, wind.small);
		for (const w of [rooms, word?.sky && word]) if (w) thin(v, w.x, (w.name - w.small + w.base) / 2, w.wide, w.base - w.name + w.small);
		wipe(ctx);
		if (v.frame === 'V') {
			const k = canvas.width / v.W;
			ctx.setTransform(k, 0, 0, k, 0, 0);
			ctx.fillStyle = DRAIN.road;
			ctx.fillRect(v.ox + DRAIN.x * v.dw, v.oy + DRAIN.y * v.dh, DRAIN.w * v.dw, DRAIN.h * v.dh);
		}
		const at = EYES[v.frame];
		const air = by && !calm ? by.air : t;
		const { way, much } = warmthAt(t);
		heat.draw(ctx, v.W, v.ox + at.x * v.dw, v.oy + at.y * v.dh, at.k * v.dw, air, way, much);
		const wall = wallOf(v);
		const k = canvas.width / v.W;
		ctx.setTransform(k, 0, 0, k, 0, 0);
		warmRooms(ctx, wall, t, air);
		threadsIn(into, wall, t, air, goneAlong(by && !calm ? by.wind : ROUNDS, by && !calm ? by.wind.now : t));
		if (into.count) {
			ctx.save();
			clipToOpen(ctx, wall);
			if (!pen?.draw(ctx, into, v.W, v.H, true)) stroke(ctx, into, v.W, true);
			ctx.restore();
		}
		speak(v, t);
	};
	const photo = stagePhoto(canvas, frame, 'env', active, () => calm && draw());
	// a word set before its faces have come in is set again in them (where they do not come, it stands as it is)
	if (typeof document !== 'undefined')
		for (const f of [NAME(15), FIGURE(24), FIGURE(30)])
			document.fonts?.load(f, `0123456789\u00a0°C${[...NAMES, ...ROOM_NAMES, ...Object.values(WIND)].map((n) => n.en + n.ko).join('')}`).then(
				() => {
					if (!active()) return;
					placed = false;
					if (calm) draw();
				},
				() => {}
			);

	return {
		get room() {
			return room;
		},
		speak(l) {
			lang = l;
			placed = false;
		},
		resize(v) {
			view = v;
			placed = false;
			share = wants();
			draw();
		},
		get waits() {
			return !photo();
		},
		frame(_, dt, tell) {
			calm = false;
			if (!view) return;
			if (tell === undefined) by = undefined;
			else by ??= { wind: blown(), told: 0, air: BEGINS };
			if (by) by.told = tell!;
			else if (eye.step(dt) !== 'on') clock = BEGINS;
			// (and it waits for the photograph)
			else if (photo()) clock = (clock + dt) % ROUND;
			owed += dt;
			if (owed < OFTEN) return;
			const from = performance.now();
			const to = wants();
			share = share < to ? Math.min(to, share + CHANGES * owed) : Math.max(to, share - CHANGES * owed);
			if (by) {
				by.wind.blow(owed, by.told);
				by.air += owed;
				turning.keep(by);
			} else story.keep(clock);
			owed = 0;
			draw();
			heavy = Math.max(0, heavy + (performance.now() - from > HEAVY ? 1 : -1));
			if (heavy >= TIMES && good > LEAST) {
				good = Math.max(LEAST, good * FEWER);
				heavy = 0;
			}
		},
		still() {
			calm = true;
			draw();
		},
		dispose() {
			leaveAI(canvas, me);
			pen?.drop();
			pen = undefined;
		}
	};
};

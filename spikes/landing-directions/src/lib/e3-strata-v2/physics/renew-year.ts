// The renewables scene as a year over one building (`?geo=z2`, scenes.ts `trialPhoto`): a small office building and the
// ground under it, both cut by one plane and seen straight on. Winter crosses the picture from the left like weather, in
// about four seconds, and later summer comes back the same way. The ground never changes. What changes with the season is
// the water in the building's own pipes: in winter it comes up out of the boreholes warm for the building, in summer cool,
// and it goes on through the heat pumps, the tanks and the pipes under the ceilings into the rooms.
//
// Nothing is drawn but the photograph's own states (`renew-year-*`, MEDIA.md):
// - outdoors, the same picture in winter, let in where the season has come. When it comes to a place is read from a map
//   (`-when-`): the sky first and softly, each tree at once with the lawn under it, the panels one by one;
// - the pipes and the rooms, the same picture with warm water in the pipes (`-warm-`) and with cool (`-cool-`), let in
//   where the water has come. Where and when that is comes from a second map (`-flow-`): for each place on a pipe, how
//   long the water takes to it from the foot of the boreholes, where it lies in the slow swell that runs along with the
//   water, and which way round the building it is going; for a room, when its ceiling pipes have warmed it down to there.
//
// The water that comes up is the season's (amber in winter, a clear pale blue in summer); what goes back down to the ground
// is the other way about and fainter, for it leaves its warmth in the building in winter and takes the building's in summer.
// Three readings stand beside the picture: outdoors, which moves, and the rooms and the ground, which do not.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';

const STEM = 'renew-year';

/** a reading's place in the photograph, its px: the baseline, between which two places it may stand and against which it does */
type Place = { y: number; from: number; to: number; at: 'from' | 'to' | 'middle' };
/** the places in the two photographs, their px */
type Geo = {
	w: number;
	h: number;
	/** the outdoors ends here (the `when` map's height, and past the winter picture's last row) */
	low: number;
	/** the top of the highest rooms: no pipe and no room lies above it */
	high: number;
	/** the readings: the sky on either side of the top floor, and the soil between the boreholes and the plant room */
	outside: Place;
	rooms: Place;
	ground: Place;
};
const GEO: Record<FrameId, Geo> = {
	L: {
		w: 2336,
		h: 1752,
		low: 1079,
		high: 391,
		outside: { y: 432, from: 0, to: 524, at: 'to' },
		rooms: { y: 432, from: 1813, to: 2336, at: 'from' },
		ground: { y: 1268, from: 456, to: 746, at: 'middle' }
	},
	V: {
		w: 1817,
		h: 2272,
		low: 1390,
		high: 735,
		outside: { y: 768, from: 0, to: 302, at: 'to' },
		rooms: { y: 768, from: 1515, to: 1817, at: 'from' },
		ground: { y: 1640, from: 244, to: 510, at: 'middle' }
	}
};

/** a year, s: winter sets out at once and summer half-way through */
const CYCLE = 22;
const SUMMER = 11;
/** the season's front: how much of the picture it crosses in a second, how far before the picture's edge it sets out, and where it is through */
const PACE = 0.33;
const BEFORE = 0.16;
const PAST = 1.4;
/** the season's water sets out from the foot of the boreholes so long after the weather, s */
const LATE = 0.6;
/** the still (reduced motion): whole winter, the warmth come to every room */
const STILL_T = 8;
/** out of sight for so long, the year begins again when the picture is next seen */
const GAP = 1;
/** the year waits so long for the pictures of the pipes, s, and goes on without them */
const PATIENCE = 2.5;
/** where the picture is looked for (is it this scene that is seen, or another over it?) */
const SIGHT = [[0.5, 0.6], [0.2, 0.4], [0.8, 0.4], [0.2, 0.85], [0.8, 0.85], [0.5, 0.1], [0.5, 0.97]] as const;

// ── the water

/** the seconds the `flow` map's 256 steps span */
const SPAN = 6;
/** the roles in the `flow` map (blue, in fifties): 1 up from the ground, 2 down to it, 3 out to the rooms, 4 back from them, 5 a room */
const DOWN = 2;
const ROOM = 5;
/** how much of its colour each of them has, by role: the water coming up and going out leads, the rest is quiet */
const SHARE = [0, 1, 0.42, 1, 0.42, 1];
/** the new water comes up over so long in a pipe, s; what was there begins to go so long before it, and is gone in so long */
const COME = 0.45;
const AHEAD = 0.55;
const GO = 0.4;
/** a room turns over so long, s */
const COME_ROOM = 1.3;
/** the swell along the water: s for one to pass, how much of the colour stays between two, and how much of its length is the rise */
const SWELL = 2.6;
const REST = 0.58;
const HEAD = 0.2;

// ── the readings

/** as the exergy scene writes its own (exergy.ts), and the same in pale over the dark soil */
const face = (size: number) => `500 ${size}px "JetBrains Mono Variable", "Pretendard Variable", ui-monospace, monospace`;
const INK = 'rgba(23,24,27,0.78)';
const PALE = 'rgba(250,247,241,0.92)';
const LARGE = 15;
const SMALL = 11;
/** px a reading keeps from the frame's edge */
const EDGE = 8;
/** °C: a hot summer day and a cold winter one of a temperate climate; a room; the ground below the seasons' reach, about the year's mean air */
const HOT = 31;
const COLD = -8;
const WITHIN = 22;
const UNDER = 15;
/** the outdoor one goes with the season where it stands, on the left: it sets out so long after the weather, and is there in so long, s */
const FEEL = 0.1;
const FALL = 2.1;
const NAMES = { en: ['Outside', 'Rooms', 'Ground'], ko: ['바깥', '방', '땅'] } as const;
/** a figure in three places, so that nothing beside it moves as it changes */
const degrees = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v)}°`.padStart(3, ' ');

const canvasOf = (w: number, h: number, read = false) => {
	const c = document.createElement('canvas');
	c.width = Math.max(1, Math.round(w));
	c.height = Math.max(1, Math.round(h));
	const x = c.getContext('2d', { willReadFrequently: read })!;
	x.imageSmoothingQuality = 'high';
	return { c, x };
};
type Sheet = ReturnType<typeof canvasOf>;
/** a canvas gives its memory back at once when it has no size to speak of */
const drop = (...all: (Sheet | undefined)[]) => {
	for (const s of all) if (s) s.c.width = s.c.height = 1;
};

/** the masks' px on the pipes, or in the rooms: which, how late the water comes, where in the swell, and its role */
type Cells = { at: Uint32Array; late: Uint8Array; swell: Uint8Array; role: Uint8Array };

/** the year goes on where it was when the stage makes a new painter on the same canvas (another language, a turn of the screen) */
const YEARS = new WeakMap<HTMLCanvasElement, { t: number; run: number; last: number; away: number }>();

/** a step from 0 to 1 in 256 parts, the ease of a place turning */
const TURN = new Uint8ClampedArray(256).map((_, i) => Math.round(255 * ease(i / 255)));

export const makeRenewYear: MakePainter = ({ front: ctx, back, frame, lang }) => {
	const g = GEO[frame];
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const year = YEARS.get(canvas) ?? { t: 0, run: 0, last: -1, away: Infinity };
	YEARS.set(canvas, year);
	let view: View | undefined;
	let dpr = 1;
	/** the picture stands still: nothing draws it again by itself */
	let resting = false;

	const winter = makePlate(frame, STEM, 'winter', active, () => again());
	const when = makePlate(frame, STEM, 'when', active, () => again());
	const warm = makePlate(frame, STEM, 'warm', active, () => again());
	const cool = makePlate(frame, STEM, 'cool', active, () => again());
	const flow = makePlate(frame, STEM, 'flow', active, () => again());
	const shown = stagePhoto(canvas, frame, STEM, active, () => again());

	// what is laid over the photograph, each kept as it is until it changes
	/** outdoors: the winter picture at the box's size, the season's map at one part to a CSS px, and the two together */
	let snow: Sheet | undefined;
	let mask: Sheet | undefined;
	let out: Sheet | undefined;
	let map: { w: number; h: number; from: Float32Array[]; per: Float32Array; lo: Float32Array[]; hi: Float32Array[]; px: ImageData } | undefined;
	let had = '';
	/** the front the outdoors was last drawn for */
	let drawn: { back: boolean; f: number } | undefined;
	/** the pipes and the rooms, warm and cool: a mask for each (WebKit loses the first of two pictures put on one small
	 *  canvas and drawn from it in one frame), and its picture let in through it */
	let lit: { mask: Sheet; px: ImageData; sheet: Sheet }[] | undefined;
	/** where in the box they begin, CSS px from its top */
	let top = 0;
	let pipes: Cells | undefined;
	let rooms: Cells | undefined;
	let laid = '';
	/** how the rooms were last drawn: they change only while the season's water comes to them */
	let settled = '';
	/** the pipes and the rooms come up softly once their pictures are in, however late */
	let glow = 0;
	let waited = 0;
	const dropOutdoors = () => {
		drop(snow, mask, out);
		had = '';
	};
	const dropPipes = () => {
		drop(...(lit ?? []).flatMap((s) => [s.mask, s.sheet]));
		lit = undefined;
		laid = '';
	};

	/** what a layer was made for: the box, and the pictures as large as they have come in */
	const made = (v: View, ...ims: HTMLImageElement[]) => [canvas.width, canvas.height, v.ox, v.oy, v.dw, ...ims.map((im) => im.src)].join();

	/** the outdoors, as the box and the pictures now are */
	const layOutdoors = (v: View) => {
		const [wi, wh] = [winter.img(), when.img()];
		if (!wi || !wh) return false;
		const key = made(v, wi, wh);
		if (key === had) return true;
		dropOutdoors();
		const [W, H] = [canvas.width, canvas.height];
		const low = clamp(Math.ceil((v.oy + (g.low / g.h) * v.dh) * dpr), 1, H);
		snow = canvasOf(W, low);
		snow.x.drawImage(wi, v.ox * dpr, v.oy * dpr, v.dw * dpr, v.dh * dpr);
		out = canvasOf(W, low);
		const [mw, mh] = [Math.ceil(v.W), Math.ceil(low / dpr)];
		mask = canvasOf(mw, mh, true);
		const read = canvasOf(mw, mh, true);
		const th = wh.naturalHeight / 3;
		const tall = ((th / wh.naturalWidth) * g.w) / g.h;
		const layer = (j: number) => {
			read.x.clearRect(0, 0, mw, mh);
			read.x.drawImage(wh, 0, j * th, wh.naturalWidth, th, v.ox, v.oy, v.dw, v.dh * tall);
			return read.x.getImageData(0, 0, mw, mh).data;
		};
		const from = [new Float32Array(mw * mh), new Float32Array(mw * mh)];
		const per = new Float32Array(mw * mh);
		const lo = [new Float32Array(mw).fill(9), new Float32Array(mw).fill(9)];
		const hi = [new Float32Array(mw).fill(-9), new Float32Array(mw).fill(-9)];
		const wide = layer(2);
		for (let p = 0; p < mw * mh; p++) per[p] = 1 / Math.max(0.01, (wide[4 * p] / 255) * 0.4);
		for (const d of [0, 1]) {
			const k = layer(d);
			for (let j = 0, p = 0; j < mh; j++)
				for (let i = 0; i < mw; i++, p++) {
					const w = 1 / per[p];
					const a = (i + 0.5 - v.ox) / v.dw + (k[4 * p] / 255) * 0.6 - 0.3 - w / 2;
					from[d][p] = a;
					if (a < lo[d][i]) lo[d][i] = a;
					if (a + w > hi[d][i]) hi[d][i] = a + w;
				}
		}
		drop(read);
		map = { w: mw, h: mh, from, per, lo, hi, px: mask.x.createImageData(mw, mh) };
		drawn = undefined;
		had = key;
		return true;
	};

	/** the pipes and the rooms, as the box and the pictures now are */
	const layPipes = (v: View) => {
		const [wa, co, fl] = [warm.img(), cool.img(), flow.img()];
		if (!wa || !co || !fl) return false;
		const key = made(v, wa, co, fl);
		if (key === laid) return true;
		dropPipes();
		top = Math.max(0, Math.floor(v.oy + (g.high / g.h) * v.dh) - 1);
		const [w, h] = [Math.ceil(v.W), Math.max(1, Math.ceil(v.H) - top)];
		const read = canvasOf(w, h, true);
		// a place's own numbers, never a mixture of two places'
		read.x.imageSmoothingEnabled = false;
		read.x.drawImage(fl, v.ox, v.oy - top, v.dw, v.dh);
		const data = read.x.getImageData(0, 0, w, h).data;
		drop(read);
		const cells = (room: boolean): Cells => {
			const at: number[] = [];
			for (let p = 0; p < 4 * w * h; p += 4) {
				const role = Math.round(data[p + 2] / 50);
				if (role && (role === ROOM) === room) at.push(p);
			}
			const all = (c: number) => Uint8Array.from(at, (p) => data[p + c]);
			return { at: Uint32Array.from(at, (p) => p + 3), late: all(0), swell: all(1), role: all(2).map((b) => Math.round(b / 50)) };
		};
		pipes = cells(false);
		rooms = cells(true);
		lit = [0, 1].map(() => {
			const m = canvasOf(w, h, true);
			return { mask: m, px: m.x.createImageData(w, h), sheet: canvasOf(canvas.width, canvas.height - Math.round(top * dpr)) };
		});
		settled = '';
		laid = key;
		return true;
	};

	/** the outdoors with the season's front where it is now, only where it has moved since it was last drawn */
	const weather = (v: View, t: number) => {
		const summer = t >= SUMMER;
		const f = Math.min(PAST, clamp(-v.ox / v.dw) - BEFORE + PACE * (t - (summer ? SUMMER : 0)));
		if (!map || !mask || !out || !snow || (drawn && drawn.back === summer && drawn.f === f)) return;
		const d = summer ? 1 : 0;
		// the columns still turning, or done turning since
		let [a, b] = [0, map.w];
		if (drawn && drawn.back === summer) {
			const [f0, f1] = [Math.min(f, drawn.f), Math.max(f, drawn.f)];
			while (a < b && (map.hi[d][a] < f0 || map.lo[d][a] > f1)) a++;
			while (b > a && (map.hi[d][b - 1] < f0 || map.lo[d][b - 1] > f1)) b--;
		}
		drawn = { back: summer, f };
		if (b <= a) return;
		const { from, per, px, w, h } = map;
		const start = from[d];
		const data = px.data;
		for (let j = 0; j < h; j++)
			for (let i = a, p = j * w + a; i < b; i++, p++) {
				const k = (f - start[p]) * per[p];
				const on = k <= 0 ? 0 : k >= 1 ? 255 : TURN[(k * 255) | 0];
				data[4 * p + 3] = summer ? 255 - on : on;
			}
		mask.x.putImageData(px, 0, 0, a, 0, b - a, h);
		// whole device px, so the edge of what is drawn again leaves no line
		const [x0, x1] = [Math.max(0, Math.floor((a - 1) * dpr)), Math.min(out.c.width, Math.ceil((b + 1) * dpr))];
		const o = out.x;
		o.save();
		o.beginPath();
		o.rect(x0, 0, x1 - x0, out.c.height);
		o.clip();
		o.clearRect(x0, 0, x1 - x0, out.c.height);
		o.drawImage(mask.c, 0, 0, w * dpr, h * dpr);
		o.globalCompositeOperation = 'source-in';
		o.drawImage(snow.c, 0, 0);
		o.restore();
	};

	// this frame's tables, by the `flow` map's steps: how much warm water there is, and how much cool, in a pipe and in a
	// room so late, and how strong the swell is so far along
	const pipeAt = [new Float32Array(256), new Float32Array(256)];
	const roomAt = [new Float32Array(256), new Float32Array(256)];
	const swellAt = new Float32Array(256);

	/** the pipes and the rooms with the water where it is now */
	const water = (v: View, t: number) => {
		const plates = [warm.img(), cool.img()];
		if (!lit || !pipes || !rooms) return;
		const gone = (u: number) => ease((u + AHEAD) / GO);
		for (let i = 0; i < 256; i++) {
			const s = LATE + (i / 255) * SPAN;
			const [winterFor, summerFor] = [t - s, t - SUMMER - s];
			pipeAt[0][i] = glow * (ease(winterFor / COME) - gone(summerFor));
			pipeAt[1][i] = glow * (1 - gone(winterFor) + ease(summerFor / COME));
			roomAt[0][i] = glow * (ease(winterFor / COME_ROOM) - ease(summerFor / COME_ROOM));
			roomAt[1][i] = glow - roomAt[0][i];
			const x = (((year.run / SWELL - i / 256) % 1) + 1) % 1;
			swellAt[i] = REST + (1 - REST) * (x < HEAD ? ease(x / HEAD) : 1 - ease((x - HEAD) / (1 - HEAD)));
		}
		// all rooms as they were last drawn: the first to turn and the last stand alike, and as they did
		const state = `${roomAt[0][0]} ${glow}`;
		const still = state === settled;
		settled = roomAt[0][0] === roomAt[0][255] ? state : '';
		lit.forEach(({ mask: m, px, sheet: { x: s } }, k) => {
			const { at, late, swell, role } = pipes!;
			// a pipe has the season's water, or on the way down to the ground the other season's
			const [own, other] = [pipeAt[k], pipeAt[1 - k]];
			for (let i = 0; i < at.length; i++) px.data[at[i]] = 255 * SHARE[role[i]] * (role[i] === DOWN ? other : own)[late[i]] * swellAt[swell[i]];
			if (!still) for (let i = 0; i < rooms!.at.length; i++) px.data[rooms!.at[i]] = 255 * roomAt[k][rooms!.late[i]];
			m.x.putImageData(px, 0, 0);
			s.globalCompositeOperation = 'copy';
			s.drawImage(m.c, 0, 0, m.c.width * dpr, m.c.height * dpr);
			s.globalCompositeOperation = 'source-in';
			s.drawImage(plates[k]!, v.ox * dpr, v.oy * dpr - Math.round(top * dpr), v.dw * dpr, v.dh * dpr);
		});
	};

	/** The readings in their places, all three alike: a name and its figure in a line, as large as the narrowest place
	 *  lets it be; the name over the figure where even the smallest has no room for that; or the figures alone. */
	const readings = (v: View, t: number) => {
		const cold = ease((t - FEEL) / FALL) - ease((t - SUMMER - FEEL) / FALL);
		const names = NAMES[lang];
		const all = [
			{ ...g.outside, name: names[0], figure: degrees(Math.round(HOT + (COLD - HOT) * cold)), ink: INK },
			{ ...g.rooms, name: names[1], figure: degrees(WITHIN), ink: INK },
			{ ...g.ground, name: names[2], figure: degrees(UNDER), ink: PALE }
		].map((r) => ({ ...r, x0: Math.max(EDGE, v.ox + (r.from / g.w) * v.dw), x1: Math.min(v.W - EDGE, v.ox + (r.to / g.w) * v.dw), base: v.oy + (r.y / g.h) * v.dh }));
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.textBaseline = 'alphabetic';
		type Reading = (typeof all)[number];
		const wide = (s: string) => ctx.measureText(s).width;
		const fits = (of: (r: Reading) => string) => all.every((r) => wide(of(r)) <= r.x1 - r.x0);
		const whole = (r: Reading) => `${r.name} ${r.figure}`;
		let size = LARGE;
		ctx.font = face(size);
		while (size > SMALL && !fits(whole)) ctx.font = face(--size);
		const line = fits(whole);
		const named = line || fits((r) => r.name);
		const pitch = Math.round(size * 1.35);
		for (const r of all) {
			const lines = line ? [whole(r)] : named ? [r.name, r.figure] : [r.figure];
			const over = (lines.length - 1) * pitch;
			// one the frame would cut is left out rather than cut
			if (r.base - over < size || r.base > v.H - EDGE || wide(r.figure) > r.x1 - r.x0) continue;
			ctx.fillStyle = r.ink;
			lines.forEach((l, n) => {
				const w = wide(l);
				// a figure of one digit leaves its spare place at the end, not between the name and itself
				ctx.fillText(l.replace('  ', ' '), r.at === 'to' ? r.x1 - w : r.at === 'from' ? r.x0 : (r.x0 + r.x1 - w) / 2, r.base - over + n * pitch);
			});
		}
	};

	const draw = () => {
		if (!active()) return;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		if (view && view.W >= 2 && view.H >= 2 && shown()) {
			if (layOutdoors(view)) {
				weather(view, year.t);
				ctx.drawImage(out!.c, 0, 0);
			}
			if (layPipes(view)) {
				water(view, year.t);
				// the two are two parts of one light: where one gives way to the other they add up to the whole
				const [{ sheet: a }, { sheet: b }] = lit!;
				a.x.globalCompositeOperation = 'lighter';
				a.x.drawImage(b.c, 0, 0);
				ctx.drawImage(a.c, 0, Math.round(top * dpr));
			}
			readings(view, year.t);
		}
		ctx.restore();
	};
	const again = () => {
		if (resting) glow = 1;
		draw();
	};

	/** whether this picture is what is seen, or another scene lies over it */
	const inView = () => {
		if (typeof document === 'undefined') return true;
		if (!canvas.isConnected) return false;
		const holder = canvas.closest('.frame') ?? canvas.closest('.stage');
		if (!holder) return false;
		const r = canvas.getBoundingClientRect();
		return SIGHT.some(([u, w]) => {
			const [x, y] = [r.left + u * r.width, r.top + w * r.height];
			if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
			const at = document.elementFromPoint(x, y);
			return !!at && holder.contains(at);
		});
	};

	// a still drawn before the readings' face has come in is drawn again in it
	document.fonts?.load(face(LARGE), `−0123456789° ${NAMES[lang].join('')}`).then(
		() => resting && again(),
		() => {}
	);

	return {
		resize(v) {
			view = v;
			dpr = scaleOf(canvas, v);
			// the photograph in front is whole: nothing is seen of what lies behind it
			back.save();
			back.setTransform(1, 0, 0, 1, 0, 0);
			back.clearRect(0, 0, back.canvas.width, back.canvas.height);
			back.restore();
			for (const p of [winter, warm, cool]) p.want(v, dpr);
			for (const p of [when, flow]) p.want(v, 0);
			draw();
		},
		frame(now, dt) {
			if (!view) return;
			resting = false;
			// the scene runs a little before it shows, and another can lie over it: the year begins when the picture is
			// seen, and begins again when it has been out of sight for a while
			if (year.last >= 0 && now - year.last > GAP) year.away = Infinity;
			year.last = now;
			if (inView()) {
				if (year.away > GAP) year.t = 0;
				year.away = 0;
			} else year.away += dt;
			if (laid) glow = Math.min(1, glow + dt / 0.6);
			else if (had) waited += dt;
			if (year.away > GAP) year.t = 0;
			// and it waits for its pictures
			else if (had && (laid || waited > PATIENCE)) year.t = (year.t + dt) % CYCLE;
			year.run += dt;
			draw();
		},
		still() {
			year.t = year.run = STILL_T;
			resting = true;
			again();
		},
		dispose() {
			leaveAI(canvas, me);
			dropOutdoors();
			dropPipes();
		}
	};
};

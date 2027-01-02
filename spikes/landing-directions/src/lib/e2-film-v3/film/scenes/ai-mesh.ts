// ?ai=f (with ?by=scroll, on the landing): transfer learning, told on a town. A new building comes out of its netting. A cloud's
// shade comes in over the town from the horizon, and leaves the new one alone in the day's own light: from its own few records
// its electricity can only be forecast badly. A triangulation is drawn from roof to roof among sixty buildings that have a year
// of them, and each is in the light again as it is reached; its last lines come to the new roof, and the forecast is good from the
// start. The panel shows what that is worth: its own ten days have the new building expect a weekend as busy as the working days,
// and the sixty have taught it that weekends are quiet (or, by ?graph=b, how good its forecasts are from its first week on).
//
// It goes as far as the page's scroll has told it; only the cloud's drift and the light that goes over the lines go with the time.
// The mesh is the Delaunay triangulation of the roofs as they stand in the photograph, without the flat triangles at its rim, and what
// stands before a line hides it (ai-mesh-shader.ts, ai-mesh-net.ts). The values are those of networks trained on measured records
// (notes/e2-film-v3.md).
import type { Text } from '#lib/site/topics.js';
import { ROOT, media, onLanding } from '../../context.js';
import { U, clamp, noGL, type Lang, type Mark, type Reading, type Run, type Scene } from '../types.js';
import { UPRIGHT } from '../upright.js';
import { FACETS, FAR, HEADS } from './ai-mesh-net.js';
import { SHAPE, arrival, farOf, frag, ropeOn } from './ai-mesh-shader.js';

let heard: string | null = null;
let asked = false;
/** Which chart the panel has (?graph=b: how good the forecast is as the building's records grow; the week, unless it says). */
let climbs = false;
let calm: MediaQueryList | null = null;
/** Whether the page asks for this version: it is told by the scroll, on the landing, and only where things may move. */
export const meshAsked = () => {
	if (typeof location === 'undefined') return false;
	const now = location.pathname + location.search;
	if (now !== heard) {
		heard = now;
		const q = new URLSearchParams(location.search);
		asked = q.get('ai') === 'f' && q.get('by') === 'scroll' && onLanding();
		climbs = q.get('graph') === 'b';
	}
	return asked && !(calm ??= matchMedia('(prefers-reduced-motion: reduce)')).matches;
};

// ---------------------------------------------------------------- the story, by the share of it that is told

const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a));
const ease = (x: number) => x * x * (3 - 2 * x);
/** From where to where each part goes: the netting comes down; the cloud's shade comes in; the panel tells how well the new
 *  building's own records forecast it, and what came of that; the mesh is drawn; its last lines reach the new roof. What the
 *  others have taught it then shows at once, with the value over the roof (the second curve of ?graph=b is drawn by `joined`). */
const AT = { fall: [0.03, 0.17], dusk: [0.11, 0.35], alone: [0.34, 0.45], came: [0.36, 0.48], weave: [0.37, 0.64], join: [0.64, 0.745], joined: [0.735, 0.9] } as const;
/** From where on each word is there: the new building's name and how few records it has (once the shade is behind them), how good
 *  its forecast is, how many have more (and not before the mesh has reached the one they stand over), and how good it is with them. */
const SAID = { fresh: 0.27, own: 0.325, old: 0.47, joined: 0.735 } as const;
const share = (u: number, [a, b]: readonly [number, number]) => seg(u, a, b);

// ---------------------------------------------------------------- the forecasts

/** How good the forecast of a new building's load for the day ahead is once it has ten days of records (100 less the root of the
 *  mean square of what it is off by, of the mean load, %): of a network trained on those alone, and of the same network trained
 *  first on the year of sixty others. The middle one of sixty-one buildings, each taken in its turn for the new one. */
const [OWN, TAUGHT] = [77.55, 90.71];
const [DAYS, OTHERS] = [10, 60];
const said = (v: number) => `${Math.round(v)}%`;
/** One of those buildings' weeks, from Monday on: the two hours of each day it used most in, over what it uses by night (of the
 *  week's highest), and what the two forecasts of them were. */
const WEEK = {
	real: [0.82, 0.92, 1, 1, 0.95, 0.25, 0.18],
	own: [0.89, 0.82, 0.9, 0.93, 0.91, 0.84, 0.88],
	more: [0.9, 0.89, 0.92, 0.9, 0.9, 0.2, 0.13]
};
/** How good the two are from its first week on to its sixth month, by the logarithm of the time (`x`, 0..1), from 66 % at the
 *  chart's foot to 94 % at its top: soft curves by the values measured at nine lengths, each within half a per cent of them. On
 *  its own there is no forecast at all in the first week (it goes by the seven days before): its curve begins at the foot. */
const along = (of: (x: number) => number) => Array.from({ length: 49 }, (_, i) => of(i / 48));
const CLIMB = {
	own: along((x) => 0.68 * (1 - Math.exp(-((x / 0.1176) ** 2.24))) + 0.204 * x),
	more: along((x) => 0.88 + 0.04 * ease(x))
};
const MONTH = Math.log(365 / 12 / 7) / Math.log(182 / 7);

const WORDS = {
	en: {
		others: `${OTHERS} buildings`,
		records: 'Energy records',
		year: '1 year',
		fresh: 'New building',
		days: `${DAYS} days`,
		short: `New building, ${DAYS} days of records`,
		right: 'Forecast accuracy',
		given: `Forecast accuracy with ${DAYS} days of records`,
		alone: 'On its own',
		from: `From ${OTHERS} nearby buildings`,
		with: `With ${OTHERS} nearby buildings`,
		heard: (v: string) => `${v} accurate, with ${DAYS} days of records`,
		week: [
			['On its own,', ' it expects a busy weekend'],
			[`From the ${OTHERS},`, ' it knows weekends are quiet']
		],
		line: ['Forecast', 'On its own'],
		real: 'Actual use',
		days7: [...'MTWTFSS'],
		climb: [
			['On its own,', ' it starts from scratch'],
			[`With the ${OTHERS},`, ' accurate from week one']
		],
		good: ['Accuracy', 'On its own'],
		ticks: ['Week 1', 'Month 1', 'Month 6']
	},
	ko: {
		others: `주변 ${OTHERS}채`,
		records: '전력 기록',
		year: '1년 치',
		fresh: '새 건물',
		days: `${DAYS}일 치`,
		short: `새 건물, 전력 기록 ${DAYS}일 치`,
		right: '예측 정확도',
		given: `전력 기록이 ${DAYS}일 치뿐인 새 건물의 예측 정확도`,
		alone: '새 건물 기록만으로',
		from: `주변 ${OTHERS}채 기록으로 배우면`,
		with: `주변 ${OTHERS}채 기록으로 배우면`,
		heard: (v: string) => `기록 ${DAYS}일 치로 정확도 ${v}`,
		week: [
			['새 건물 기록만으로는', ' 주말도 평일처럼 예측한다'],
			[`${OTHERS}채 기록으로 배우면`, ' 덜 쓰는 주말까지 맞힌다']
		],
		line: ['예측', '배우기 전'],
		real: '실제 사용량',
		days7: [...'월화수목금토일'],
		climb: [
			['새 건물 기록만으로는', ' 정확도가 바닥부터 오른다'],
			[`${OTHERS}채 기록으로 배우면`, ' 첫 주부터 정확하다']
		],
		good: ['정확도', '새 건물 기록만으로'],
		ticks: ['첫 주', '1개월째', '6개월째']
	}
} as const;

export const meshAlt: Text = {
	en: 'A Korean town from above on an overcast day. In its middle a new building comes out of its netting. A cloud’s shade comes in over the town from the horizon and leaves only the new building in the daylight. A net of triangles is drawn from roof to roof among sixty buildings, each in the light again as the net reaches it, and its last five lines, blue, come to the new roof.',
	ko: '흐린 날 위에서 내려다본 동네. 한가운데에서 새 건물이 가림막을 벗는다. 구름 그늘이 지평선에서부터 동네를 덮고, 새 건물만 낮의 빛에 남는다. 건물 60채의 지붕 사이로 삼각망이 짜이고, 그물이 닿은 건물부터 다시 밝아진다. 마지막 푸른 선 다섯이 새 건물의 지붕에 닿는다.'
};
export const meshStillAlt: Text = {
	en: 'A Korean town from above, in a cloud’s shade but for sixty buildings that stand in the daylight. A net of triangles joins their roofs, and five blue lines join it to the roof of a new building in the middle.',
	ko: '위에서 내려다본 동네. 구름 그늘 속에서 60채만 낮의 빛을 받는다. 그 지붕들을 삼각망이 잇고, 푸른 선 다섯이 한가운데 새 건물의 지붕에 닿는다.'
};
export const meshPhotoAlt: Text = {
	en: 'A Korean town from above on an overcast day: worn apartment and office blocks, and in the middle a new building still wrapped in white netting.',
	ko: '흐린 날 위에서 내려다본 동네. 낡은 상가와 빌라 사이 한가운데에 흰 가림막에 싸인 새 건물이 있다.'
};

/** `shown`: the values are not on the picture (no canvas writes them, or there is no place for them), so the panel has them. */
const reading = (lang: Lang, u: number, shown = false): Reading => {
	const w = WORDS[lang];
	const turned = u >= SAID.joined;
	const told = u < SAID.own ? null : ([share(u, AT.alone), share(u, climbs ? AT.joined : AT.came)] as const);
	const says = climbs ? w.climb : w.week;
	const both = { told, says, turned, shown, given: w.given };
	return {
		title: says[turned ? 1 : 0].join(''),
		rows: [
			[w.alone, said(OWN)],
			[climbs ? w.with : w.from, said(TAUGHT)]
		],
		heard: [w.heard(said(OWN)), w.heard(said(TAUGHT))],
		chart: climbs
			? { kind: 'climb', ...CLIMB, ...both, name: w.good, ticks: [0, MONTH, 1].map((at, i) => ({ at, word: w.ticks[i] })) }
			: { kind: 'week', ...WEEK, ...both, names: { line: w.line, real: w.real }, days: w.days7 }
	};
};

// ---------------------------------------------------------------- the frame

/** The new building on the photograph: the head of its mast (how far across, how far down), its middle, and what it covers, the
 *  house on its roof and the rest (left, top, right, bottom). */
const [MAST, ROOF, MIDDLE] = [0.5839, 0.4486, 0.588];
const BODY = [
	[0.555, 0.452, 0.616, 0.53],
	[0.49, 0.49, 0.69, 0.81]
] as const;
/** The roofs the words of the sixty may stand over, the first in this window that has room for them: ones that stand out in the
 *  middle of the town, before what is darkest of it. */
const OVER = [33, 45, 54, 42, 49, 28, 29, 21, 24, 47, 40, 46, 35, 11, 16] as const;
/** How wide the words over a roof are (em; the widest of the faces they may stand in): the sixty's name alone, and with what they
 *  have under it; the new building's in three lines, and in two. */
const WIDE = { en: { name: 5.9, sixty: 10.5, three: 15, two: 15.1 }, ko: { name: 4.2, sixty: 7, three: 11.1, two: 11.1 } } as const;
/** How wide the longer of the names of what the new building has is (em): both its values stand after it. */
const NAMES = { en: 8.48, ko: 4.58 } as const;
/** How large the words on the picture are (px, as `.marks p` in FilmScene.svelte), how far one line of them stands from the next
 *  and how much less than that the last one takes (em). */
const sizeOf = () => clamp(innerWidth * 0.0112, 13, 17);
const LINE = { next: 1.42, less: 0.22 } as const;
/** How many lines the new building's words are: in a frame lower than this (px) what it has stands in the line of its name. */
const ROOM = 330;
const linesIn = (high: number) => (high < ROOM ? 2 : 3);
const highOf = (lines: number) => (LINE.next * lines - LINE.less) * sizeOf();
/** How far over the head of a mast its words stand (px). */
const OVERHEAD = 12;
/** What the sixty's words leave free before the new building's where the two stand level, so that they do not read as one line, and
 *  how far left of their mast they may begin for it (em). */
const ASIDE = { free: 2, by: 1.25 } as const;
/** In a low window the area's name comes as high as the new building's words stand, and as far: what is left free beside it (px), and
 *  how far right of their mast they may begin for it (em; there they are over their building still). */
const BESIDE = { free: 10, by: 3 } as const;
/** The picture grows by so much as it is read, about a point so far down it (Landing.svelte: `.pic`). */
const GROWN = { by: 1.036, about: 0.62 } as const;
/** How high the page's head line is (px; the lower one up to so wide a window), and what is left free under it. */
const HEAD = { high: 64, low: 56, upTo: 900, free: 12 } as const;
const headOf = () => (innerWidth > HEAD.upTo ? HEAD.high : HEAD.low) + HEAD.free;
const cut = (w: number, h: number) => (w / h > SHAPE ? [1, (SHAPE * h) / w] : [w / h / SHAPE, 1]);
const TALL: [number, number] = [0.72, 0.5];
/** Where the new building stands in the frame: its middle so far across; its roof so far down in a frame that shows half of the
 *  photograph's height or less, and `more` in one that shows three quarters of it; and how high its mast is (of the photograph). */
const STAND = { across: 0.52, down: 0.26, more: 0.204, mast: 0.0214 } as const;
/** The point of the photograph kept in view in a frame of `w` × `h` px: the new building stands a little right of the middle,
 *  between the area's words and the panel, and the lower the frame is the higher its roof stands in it, as long as its words
 *  have room between the head line and its mast. (`meshEarly` names the same point before the first paint.) */
const focusOf = (w: number, h: number): [number, number] => {
	const [zw, zh] = cut(w, h);
	const top = Math.max(STAND.down + STAND.more * clamp((zh - 0.5) / 0.25), STAND.mast / zh + (headOf() + highOf(linesIn(h)) + OVERHEAD) / h);
	return [zw < 1 ? clamp((MIDDLE - STAND.across * zw) / (1 - zw)) : 0.5, zh < 1 ? clamp((ROOF + STAND.mast - top * zh) / (1 - zh)) : 0.5];
};

/** Where words lie over the frame, in px of the canvas: a box round each group of them, as many as there is place for, and all 0
 *  where there is none. */
const boxes = (canvas: HTMLCanvasElement, groups: readonly (readonly Element[])[], out: Float32Array) => {
	out.fill(0);
	const c = canvas.getBoundingClientRect();
	if (!c.width || !c.height) return;
	const [kx, ky] = [canvas.width / c.width, canvas.height / c.height];
	groups
		.map((group) => group.map((el) => el.getBoundingClientRect()).filter((r) => r.width))
		.filter((group) => group.length)
		.slice(0, out.length / 4)
		.forEach((group, i) => {
			const of = (least: (...v: number[]) => number, side: 'left' | 'top' | 'right' | 'bottom') => least(...group.map((r) => r[side]));
			out.set([(of(Math.min, 'left') - c.left) * kx, (of(Math.min, 'top') - c.top) * ky, (of(Math.max, 'right') - c.left) * kx, (of(Math.max, 'bottom') - c.top) * ky], i * 4);
		});
};

const create = (gl: WebGL2RenderingContext, prog: WebGLProgram): Run => {
	let at = 1;
	const words = { blankWhenLost: true, stillReading: (lang: Lang, soon?: boolean) => reading(lang, 1, !soon) };
	if (gl === noGL) return { ...words, frame: (_t, _dt, _clip, _filmed, _read, told = 1) => void (at = told), reading: (lang) => reading(lang, at) };
	const upright = matchMedia(UPRIGHT).matches;
	const u = U(gl, prog);
	const rope = ropeOn(gl);
	const canvas = gl.canvas as HTMLCanvasElement;
	let crop: [number, number, number, number] = [0, 0, 1, 1];
	let [wide, high, ratio] = [1440, 900, 1];
	let time = 0;
	let given = '';
	/** How far the story was told when the panel was given last, and whether the panel's chart is being drawn there. */
	let drawnTo = -1;
	const draws = (u: number) => (u > SAID.own && u < AT.came[1] + 0.02) || (climbs && u > SAID.joined - 0.02 && u < AT.joined[1] + 0.02);
	const own = new Float32Array(16 * 4);
	const pane = new Float32Array((FACETS.length + 1) * 4);
	/** Where the page's own words are (its area's name and line, its link, the panel); where the picture's are, the sixty's and the
	 *  new building's, and how much of each is there. */
	const [hush, quiet, there] = [new Float32Array(16), new Float32Array(8), new Float32Array(2)];
	/** When each roof is reached by the weave, and each triangle closed. */
	const reached = FAR.map((_, i) => arrival(i));
	const closed = FACETS.map(([a, b, c]) => Math.max(reached[a], reached[b], reached[c]));
	const nigh = FACETS.map(([a, b, c]) => Math.exp(-(((FAR[a] + FAR[b] + FAR[c]) / 3 / 190) ** 2)));
	/** From which triangle on they are the new building's own. */
	const RING = FACETS.findIndex(([a, b, c]) => Math.max(a, b, c) === FAR.length - 1);
	/** Which roof the sixty's words stand over, where they are (px of the page) and how many lines they are; and how many the page
	 *  was given last. */
	let sixty: { roof: number; box: readonly number[]; lines: number } | undefined;
	let given60 = 2;
	/** Where the new building's words are (px of the page; none where there is no place for them), and the area's own: both as they
	 *  stand before the picture has grown, so that the first keep their place while it does. */
	let news: readonly number[] | undefined;
	let area: readonly (readonly number[])[] = [];
	const says = () => ({ fresh: at >= SAID.fresh && !!news, own: at >= SAID.own && !!news, old: at >= SAID.old && !!sixty && own[sixty.roof + 1] > 0.5, joined: at >= SAID.joined && !!news });
	const signOf = () => JSON.stringify([says(), wide, high]);
	const letters = document.createRange();
	let measured = '';
	let measuredAt = 0;
	/** Where all these stand now. (Not at every frame in which the panel's chart is drawn: as often as the values are given.) */
	const measure = () => {
		const now = performance.now();
		const room = `${wide} ${high}`;
		if (room === measured && now - measuredAt < 45) return;
		[measured, measuredAt] = [room, now];
		const scene = canvas.closest('.scene');
		boxes(canvas, Array.from(scene?.querySelectorAll('.words > *, .readout, .strip') ?? [], (el) => [el]), hush);
		const from = scene?.getBoundingClientRect();
		// (the area's, to the ends of their letters)
		area = Array.from((from && scene?.querySelectorAll('.words > *')) || [], (el) => {
			letters.selectNodeContents(el);
			const r = letters.getBoundingClientRect();
			return [r.left - from!.left, r.top - from!.top, r.right - from!.left, r.bottom - from!.top];
		});
		const words = Array.from(canvas.parentElement?.querySelectorAll('.marks p') ?? []);
		boxes(canvas, words.length ? [words.slice(0, given60), words.slice(given60)] : [], quiet);
	};
	/** From where to where the window shows words that go with the picture (px of the page): the frame grows as it is read. */
	const sides = () => {
		const reach = (wide / 2 - 20) / GROWN.by;
		return [wide / 2 - reach, wide / 2 + reach];
	};
	/** …and from how far down: clear of the head line, and under it still when the picture has grown. */
	const topOf = () => {
		const still = GROWN.about * high;
		return Math.max(headOf(), still - (still - (headOf() - HEAD.free + 3)) / GROWN.by);
	};
	/** Lines of words over the head of a mast, their first letters on it: where they are (px of the page). */
	const boxOver = ([x, y]: readonly number[], ems: number, lines: number) => {
		const [X, Y] = [((x - crop[0]) / crop[2]) * wide, ((y - crop[1]) / crop[3]) * high - OVERHEAD];
		return [X, Y - highOf(lines), X + ems * sizeOf(), Y];
	};
	const boxNew = (lang: Lang) => {
		const lines = linesIn(high);
		return boxOver([MAST, ROOF], WIDE[lang][lines === 3 ? 'three' : 'two'], lines);
	};
	/** Where the new building's stand: all lines as far to the left as the widest needs, or to the right of the area's name where they
	 *  would meet it; and nowhere, where that would be too far (the line at the picture's foot has the values there). */
	const placeNew = (lang: Lang) => {
		const [l, t, r, b] = boxNew(lang);
		const to = sides()[1];
		const back = Math.max(0, r - to);
		// (a line's box begins some px over its letters, and ends some under them)
		const met = area.filter((q) => b > q[1] + 4 && t < q[3] - 4 && l - back < q[2] + BESIDE.free);
		if (!met.length) return [l - back, t, r - back, b];
		const on = Math.max(...met.map((q) => q[2])) + BESIDE.free - l;
		return on <= BESIDE.by * sizeOf() && r + on <= to ? [l + on, t, r + on, b] : undefined;
	};
	const apart = (a: readonly number[], b: readonly number[]) => a[2] + 8 <= b[0] || b[2] + 8 <= a[0] || a[3] + 10 <= b[1] || b[3] + 10 <= a[1];
	/** Where the words of the sixty stand: over the first of their roofs that is clear of the head line, of the page's own words, of
	 *  the new building and of what is said over it; and where there is none with room for both lines, their name alone. */
	const placeSixty = (lang: Lang) => {
		const [from, to] = sides();
		const top = topOf();
		const taken = [...(news ? [news] : []), ...BODY.map(([l, t, r, b]) => [((l - crop[0]) / crop[2]) * wide, ((t - crop[1]) / crop[3]) * high, ((r - crop[0]) / crop[2]) * wide, ((b - crop[1]) / crop[3]) * high])];
		for (let i = 0; i < 16 && hush[i + 2]; i += 4) taken.push(Array.from(hush.subarray(i, i + 4), (v) => v / ratio));
		for (const lines of [2, 1]) {
			for (const roof of OVER) {
				const [l, t, r, b] = boxOver(HEADS[roof], WIDE[lang][lines === 2 ? 'sixty' : 'name'], lines);
				const by_ = news && b + 10 > news[1] && t < news[3] + 10 && l < news[0] ? news : undefined;
				const by = by_ ? Math.max(0, r + ASIDE.free * sizeOf() - by_[0]) : 0;
				// (beside it their lines stand on its own: on the nearest, as long as they do not come down on their roof)
				const row = LINE.next * sizeOf();
				const off = by_ ? (((by_[1] - t) % row) + row) % row : 0;
				const down = off < OVERHEAD - 4 ? off : off - row;
				const box = [l - by, t + down, r - by, b + down];
				if (by <= ASIDE.by * sizeOf() && box[0] >= from && box[2] <= to && box[1] >= top && taken.every((q) => apart(box, q))) return { roof, box, lines };
			}
		}
	};
	const weave = () => share(at, AT.weave) * 1.1;
	const join = () => share(at, AT.join);
	return {
		...words,
		view(w, h) {
			ratio = Math.min(devicePixelRatio || 1, 2);
			[wide, high] = [Math.round(w / ratio), Math.round(h / ratio)];
			const [zw, zh] = cut(w, h);
			const [fx, fy] = upright ? TALL : focusOf(wide, high);
			return (crop = [(1 - zw) * fx, (1 - zh) * fy, zw, zh]);
		},
		frame(t, dt, _clip, _filmed, _read, told = 1) {
			at = told;
			time = t;
			const [w, j] = [weave(), join()];
			const on = says();
			[on.old, on.fresh].forEach((is, i) => (there[i] += ((is ? 1 : 0) - there[i]) * Math.min(1, dt / 0.16)));
			for (let i = 0; i < FAR.length - 1; i++) own[i + 1] = ease(seg(w, reached[i] - 0.03, reached[i] + 0.07));
			for (let i = 0; i < FACETS.length; i++) {
				const [, , , nx, ny] = FACETS[i];
				const last = i >= RING;
				const m = closed[i];
				// (each catches the light as it is closed; far off they would lie one over another as a haze, and are left out)
				const here = last ? 0 : ease(seg(w, m - 0.01, m + 0.13)) * (0.55 + 1.3 * Math.exp(-(((w - m - 0.09) / 0.07) ** 2))) * nigh[i];
				const blue = last ? ease(seg(j, 0.45, 1)) : 0;
				pane.set([here, blue, nx * (here + blue), ny * (here + blue)], (i + 1) * 4);
			}
			gl.uniform1f(u('uFall'), share(told, AT.fall));
			gl.uniform1f(u('uDusk'), 1.95 - 2.5 * ease(share(told, AT.dusk)));
			gl.uniform2f(u('uDim'), 0.5, 0.55);
			gl.uniform1f(u('uWoven'), w);
			gl.uniform4fv(u('uOwn'), own);
			gl.uniform4fv(u('uPane'), pane);
			gl.uniform4fv(u('uHush'), hush);
			gl.uniform4fv(u('uQuiet'), quiet);
			gl.uniform2fv(u('uSaid'), there);
		},
		over() {
			const [w, j] = [weave(), join()];
			if (w <= 0) return;
			// (on a small screen a line of the same rope would be a hair: it is drawn thicker there, not as much as the screen is smaller)
			const small = Math.max(1, (1440 / (wide / crop[2])) ** 0.62);
			rope.draw({
				crop,
				res: [canvas.width, canvas.height],
				time,
				gone: [w, j],
				rope: [0.18 * small, 0.27 * small],
				least: 0.6 * ratio,
				blue: [0.5, 0.77, 1],
				// (and the far ones, which lie one over another there, go into the haze sooner)
				haze: 680 / small ** 0.7,
				hush,
				quiet,
				said: there
			});
		},
		// (the chart is drawn as smoothly as the page is scrolled)
		due: () => signOf() !== given || (at !== drawnTo && (draws(at) || draws(drawnTo))),
		marks(lang): Mark[] {
			measure();
			news = placeNew(lang);
			sixty = placeSixty(lang);
			const w = WORDS[lang];
			const on = says();
			/** Where the `k`th of so many lines of words stands. */
			const over = ([left, , , foot]: readonly number[], k: number, lines: number): Pick<Mark, 'at' | 'tall' | 'row'> => {
				const to: [number, number] = [crop[0] + (left / wide) * crop[2], crop[1] + ((foot - (LINE.next * (lines - 1 - k) + 0.6) * sizeOf()) / high) * crop[3]];
				return { at: to, tall: to, row: k };
			};
			const lines = linesIn(high);
			given60 = sixty?.lines ?? 2;
			const [old, fresh] = [sixty?.box ?? boxOver(HEADS[OVER[0]], WIDE[lang].sixty, 2), news ?? boxNew(lang)];
			const year: Mark[] = given60 === 2 ? [{ id: 'year', name: w.records, value: w.year, ...over(old, 1, 2), on: on.old }] : [];
			const few: Mark[] = lines === 3 ? [{ id: 'few', name: w.records, value: w.days, ...over(fresh, 1, 3), on: on.fresh, column: NAMES[lang] }] : [];
			return [
				{ id: 'old', name: w.others, value: '', ...over(old, 0, given60), on: on.old },
				...year,
				{ id: 'fresh', name: lines === 3 ? w.fresh : w.short, value: '', ...over(fresh, 0, lines), on: on.fresh },
				...few,
				{ id: 'own', name: w.right, value: said(OWN), ...over(fresh, lines - 1, lines), on: on.own, then: { value: said(TAUGHT), on: on.joined }, column: lines === 3 ? NAMES[lang] : undefined }
			];
		},
		reading(lang) {
			// (the panel has the values where there is no place for them on the picture: that is settled before it is given)
			measure();
			news = placeNew(lang);
			given = signOf();
			drawnTo = at;
			return reading(lang, at, !news);
		},
		dispose: () => rope.dispose()
	};
};

let version: Scene | null = null;
/** The frame's version, over the frame as it is (`now`: its colour stays the area's). */
export const aiMesh = (now: Scene): Scene =>
	(version ??= {
		stem: 'own/ai-mesh',
		base: '.webp',
		baseTall: '-p.webp',
		more: { uNet: 'e.png', uDone: 'w.webp' },
		silent: true,
		roams: true,
		frag,
		focus: focusOf(1440, 810),
		focusIn: (part, high) => (high ? focusOf(Math.round((part * 16 * high) / 9), high) : focusOf(innerWidth, innerHeight)),
		upright: [0, 0, 1, 1],
		uprightFocus: TALL,
		over: true,
		ink: now.ink,
		film: { box: [0, 0, 1, 1], matte: 0 },
		create
	});

/** The frame's pictures, named, described and held at their point (`focusOf`) before the first paint, where the address asks for
 *  this version. */
export const meshEarly = (lang: Lang) =>
	`<script>(function(){var q=new URLSearchParams(location.search);if(q.get('ai')!=='f'||q.get('by')!=='scroll'||!/${ROOT.replaceAll('/', '\\/')}(ko\\/)?$/.test(location.pathname)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var f=${JSON.stringify(media('ai'))},t=${JSON.stringify(media('own/ai-mesh'))},n=document.currentScript.parentNode,s=n.querySelectorAll('img'),l=function(v){return Math.min(1,Math.max(0,v))},m=n.clientWidth&&n.clientHeight,w=m?n.clientWidth:innerWidth,h=m?n.clientHeight:innerHeight,x=Math.min(1,w/h/${SHAPE}),y=Math.min(1,${SHAPE}*h/w),d=Math.max(${STAND.down}+${STAND.more}*l((y-.5)/.25),${STAND.mast}/y+((innerWidth>${HEAD.upTo}?${HEAD.high}:${HEAD.low})+${HEAD.free}+(${LINE.next}*(h<${ROOM}?2:3)-${LINE.less})*Math.min(17,Math.max(13,innerWidth*.0112))+${OVERHEAD})/h),a=matchMedia('${UPRIGHT}').matches?${JSON.stringify(TALL)}:[x<1?l((${MIDDLE}-${STAND.across}*x)/(1-x)):.5,y<1?l((${ROOF}+${STAND.mast}-d*y)/(1-y)):.5];n.style.setProperty('--fx',a[0]*100+'%');n.style.setProperty('--fy',a[1]*100+'%');for(var i=0;i<s.length;i++){var b=s[i].getAttribute('src');if(b&&b.indexOf(f)===0){s[i].setAttribute('src',t+b.slice(f.length));s[i].alt=${JSON.stringify(meshPhotoAlt[lang]).replaceAll('<', '\\u003c')}}}})()</script>`;

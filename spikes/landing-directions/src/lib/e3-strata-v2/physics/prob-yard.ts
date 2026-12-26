// Probabilistic decision making, `?prob=b`: a small library is planned, and everything that could be bought for it stands in its
// yard: ten rows of solar panels, six layers of insulation, five heat pumps. What is worth its price depends on the future. In
// one with many readers it is this much, in one with few it is that; over a hundred of them each thing stands there as clearly as
// it is often worth it. An older library's energy bills say more about which futures are likely, and the fourth heat pump, which
// had seemed worth a chance, no longer is. What is bought then flies to its place, on the roof, on the wall, beside it, and the
// library is finished: so much less electricity bought, CO₂ and cost, than a standard one.
//
// The numbers are in prob-yard-story.ts, the picture is made in prob-yard-board.ts, its flight in prob-yard-flight.ts. The stage's
// own photograph is the first moment, everything in the yard: it stands until the pictures are in. Where they cannot be drawn,
// one of the finished library comes over it.
import { FRAMES, fit, px, trialPhoto, viewOf, type FrameId, type MakePainter, type View } from '../scenes.js';
import type { Lang } from '#lib/site/topics.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, picture, scaleOf, stagePhoto } from './ai-plate.js';
import { makeYard, type Moment, type Yard } from './prob-yard-board.js';
import { ENDS, cameraOf, yardAt } from './prob-yard-flight.js';
import { SHEETS } from './prob-yard-sheets.js';
import { BOUGHT, COUNTS, FUTURES, ITEMS, RESULT, RUN, clearly, isIn, type Item, type Row } from './prob-yard-story.js';
import { storyOf, watch } from './sight.js';

const STEM = 'prob-yard';

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 before a, 1 after b */
const ease = (t: number, a: number, b: number) => {
	const k = clamp((t - a) / (b - a));
	return k * k * (3 - 2 * k);
};

// ---- the story -----------------------------------------------------------------------------------------------------------------
/** It is written in window heights of scrolling, and is so long (scenes.ts `tells`). */
const LONG = 4;
/** Told by itself, where it does not go by the scroll: s for each of them, how long its end stands, how long it takes to be back
 *  at its beginning. */
const [PACE, STANDS, RETURNS] = [3.4, 4, 1.6];

/** everything stands there until `futures`; each of the four has `each`, and comes in `turn` */
const FIRST = { futures: 0.24, each: 0.33, turn: 0.07 };
/** the others come over them, from four to a hundred */
const MANY = { from: FIRST.futures + FIRST.each * FUTURES.length, to: 1.9 };
/** the bills, year by year: the first comes in from here, each takes `turn` */
const BILLS = { from: 2.04, each: 0.14, turn: 0.1 };
/** it is settled; what is bought flies; the wall has its finish; the sun comes; and what it comes to */
const SETTLES = [2.6, 2.72] as const;
const FLIES = [2.94, 3.66] as const;
const DONE = [3.64, 3.76] as const;
const SUN = [3.7, 3.94] as const;
const TELLS_ALL = 3.84;

/** how many futures are counted `w` window heights into the story */
const counted = (w: number) => {
	if (w < MANY.from) return clamp(Math.floor((w - FIRST.futures) / FIRST.each) + 1, 0, FUTURES.length);
	const u = clamp((w - MANY.from) / (MANY.to - MANY.from));
	return FUTURES.length + (100 - FUTURES.length) * (0.12 * u + 0.88 * u * u);
};
/** how much of each year's bills is taken into account */
const yearsAt = (w: number) => [1, 2, 3].map((y) => ease(w, BILLS.from + BILLS.each * (y - 1), BILLS.from + BILLS.each * (y - 1) + BILLS.turn));

const COUNT = COUNTS.map(({ count }) => ITEMS.map(({ row, k }) => count[row][k]));
const BUYS = FUTURES.map(({ buys }) => ITEMS.map((it) => Number(isIn(buys, it))));
const TAKEN = ITEMS.map((it) => Number(isIn(BOUGHT, it)));
/** in how many futures, of those counted, each thing pays */
const countsAt = (w: number): number[] => {
	if (w < BILLS.from) return RUN[Math.min(100, Math.floor(counted(w)))];
	return yearsAt(w).reduce((now, u, y) => now.map((c, i) => mix(c, COUNT[y + 1][i], u)), COUNT[0]);
};
/** how clearly each stands in the yard */
const thereAt = (w: number): number[] => {
	if (w < FIRST.futures) return ITEMS.map(() => 1);
	if (w < MANY.from) {
		const i = Math.min(FUTURES.length - 1, Math.floor((w - FIRST.futures) / FIRST.each));
		const k = ease(w - FIRST.futures - i * FIRST.each, 0, FIRST.turn);
		return BUYS[i].map((v, j) => mix(i ? BUYS[i - 1][j] : 1, v, k));
	}
	const counts = countsAt(w);
	if (w < BILLS.from) {
		// (one by one at first, and then too many to be told apart)
		const n = counted(w);
		const [m, f] = [Math.min(99, Math.floor(n)), n >= 100 ? 1 : n - Math.floor(n)];
		return ITEMS.map((_, i) => {
			const share = mix(RUN[m][i] / m, RUN[m + 1][i] / (m + 1), f);
			const last = mix(RUN[m][i] - RUN[m - 1][i], RUN[m + 1][i] - RUN[m][i], f);
			return mix(clearly(share), last, 1 - ease(n, FUTURES.length, 26));
		});
	}
	const k = ease(w, ...SETTLES);
	return counts.map((c, i) => mix(clearly(c / 100), TAKEN[i], k));
};
const momentAt = (w: number, again = 0): Moment => ({
	there: thereAt(w),
	pads: ease(w, SETTLES[0] + 0.1, SETTLES[1] + 0.1),
	flight: w < FLIES[0] ? undefined : clamp((w - FLIES[0]) / (FLIES[1] - FLIES[0])) * ENDS,
	done: clamp((w - DONE[0]) / (DONE[1] - DONE[0])),
	sun: ease(w, ...SUN),
	again
});
/** the end of it, which stands where less motion is asked for */
const END = LONG;

/** The picture comes a little nearer as the things fly, by so much, towards this place in it. */
const NEARER: Record<FrameId, { much: number; at: readonly [number, number] }> = { L: { much: 1.07, at: [0.6, 0.62] }, V: { much: 1.06, at: [1, 0.6] } };
const nearer = (v: View, w: number, back: number): View => {
	const { much, at } = NEARER[v.frame];
	const z = mix(1, much, ease(w, FLIES[0] + 0.1, SUN[1]) * (1 - back));
	return { ...v, dw: v.dw * z, dh: v.dh * z, ox: v.ox - at[0] * v.dw * (z - 1), oy: v.oy - at[1] * v.dh * (z - 1) };
};

// ---- the words -----------------------------------------------------------------------------------------------------------------
type Text = Record<Lang, string>;
type Rect = readonly [left: number, top: number, right: number, foot: number];
/** A name and under it, larger, what is said of it. It stands at the top left, under that (`second`), at the top right, or at the
 *  foot, right. In a narrow box what stood at the right stands under the first. Either may have a place (`\n`) where it goes on in
 *  a second line, where the tree leaves too little sky for one. In the lowest of the narrow boxes (`strip`) the first stands right
 *  of the tree, and what it all comes to at the foot. Where there is no room for a second beside or under the first, it takes the
 *  first's place for as long as it is said (`turns`). */
type Block = {
	place: 'left' | 'right' | 'inner' | 'foot';
	name: Text;
	/** the hundred in its name is counted up to */
	counts?: true;
	/** in a box too narrow for the name on one line */
	short?: Record<Lang, string[]>;
	/** where the tree would stand behind that */
	thin?: Record<Lang, string[]>;
	/** at the foot of a low one, beside what lies in the yard, or where two lines would reach up to the numbers under the pumps */
	slim?: Record<Lang, string[]>;
	says: (w: number, lang: Lang) => string;
	/** from when to when it is there, in window heights of the story */
	when: [number, number];
};
/** where it stands, in a box: its lines, those under them, larger, the first one's place, and from one to the next */
type Placed = { align: 'left' | 'right'; x: number; y: number; lines: string[]; says: string[]; row: number; over: number; next: number; small: number; big: number };
const COMES_ON = MANY.from + 0.06;
/** When the numbers at the things are there: from the twentieth future on. Of fewer, each new one would throw the shares about. */
const COUNTING: [number, number] = [MANY.from + 0.13, SETTLES[0]];
const less = (n: string, lang: Lang) => (lang === 'ko' ? `${n.replace('–', '~')}% 감소` : `${n}% less`);
/** how much less electricity it buys: from so much to so much, until it is built */
const range = (w: number) => {
	const y = yearsAt(w).filter((u) => u > 0.5).length;
	const k = ease(w, SUN[0], TELLS_ALL + 0.04);
	const [a, b] = COUNTS[y].less.map((n) => Math.round(mix(n, RESULT.electricity, k)));
	return a === b ? `${a}` : `${a}–${b}`;
};
const bills = (w: number) => Math.max(1, yearsAt(w).filter((u) => u > 0.3).length);
/** said at the foot at first, and at the top left when the numbers at the things have gone */
const ELECTRICITY: Pick<Block, 'name' | 'short' | 'thin' | 'slim'> = {
	name: { en: 'Electricity bought, against a standard library', ko: '표준 도서관 대비 전기 구매량' },
	short: { en: ['Electricity bought,', 'against a standard library'], ko: ['표준 도서관 대비', '전기 구매량'] },
	thin: { en: ['Electricity bought,', 'against a', 'standard library'], ko: ['표준 도서관 대비', '전기 구매량'] },
	slim: { en: ['Electricity bought'], ko: ['전기 구매량'] }
};
const BLOCKS: Block[] = [
	{
		place: 'left',
		name: { en: 'For a new library', ko: '새로 지을 도서관' },
		says: (_, lang) => ({ en: 'What is\nworth buying?', ko: '무엇을\n사야 할까?' })[lang],
		when: [-1, FIRST.futures]
	},
	...FUTURES.map(
		({ why }, i): Block => ({
			place: 'left',
			name: { en: 'If this is the future,\nthese pay back', ko: '이런 상황에서\n투자비를 회수하는 것' },
			says: (_, lang) => why[lang],
			when: [FIRST.futures + i * FIRST.each, FIRST.futures + (i + 1) * FIRST.each]
		})
	),
	// (what the numbers at the things are is said where one reads first; what they come to, another %, stands away from it, at the
	// foot, until the numbers have gone)
	{
		place: 'left',
		name: { en: 'Across 100 futures', ko: '100가지 상황을\n가정해 계산' },
		counts: true,
		says: (_, lang) => ({ en: 'Chance each\npays for itself', ko: '투자비를\n회수할 확률' })[lang],
		when: [COMES_ON, SETTLES[0]]
	},
	...(['foot', 'left'] as const).map(
		(place): Block => ({
			place,
			...ELECTRICITY,
			says: (w, lang) => less(range(w), lang),
			when: place === 'foot' ? [COUNTING[0], SETTLES[0]] : [SETTLES[0], Infinity]
		})
	),
	{
		place: 'right',
		name: { en: 'Checked against an older library’s', ko: '운영 중인 다른 도서관의 요금 고지서' },
		says: (w, lang) => ({ en: `${bills(w)} year${bills(w) > 1 ? 's' : ''} of bills`, ko: `${bills(w)}년 치를 반영해\n다시 계산` })[lang],
		when: [BILLS.from, SETTLES[0]]
	},
	{
		place: 'right',
		name: { en: 'Sized with the bills', ko: '고지서를 보고 바꾼 계획' },
		says: (_, lang) => ({ en: 'One heat pump fewer', ko: '히트펌프 한 대 줄임' })[lang],
		when: [SETTLES[0], FLIES[0] - 0.02]
	},
	{
		place: 'inner',
		name: { en: 'CO₂\nover 30 years', ko: '30년간\nCO₂ 배출량' },
		says: (_, lang) => less(`${RESULT.co2}`, lang),
		when: [TELLS_ALL, Infinity]
	},
	{
		place: 'right',
		name: { en: 'Cost\nover 30 years', ko: '30년간\n총비용' },
		says: (_, lang) => less(`${RESULT.cost}`, lang),
		when: [TELLS_ALL + 0.03, Infinity]
	}
];
/** What stands beside each row: its name first, and at the end how much of it is bought. */
const NAMES: { row: Row; says: Text; when: [number, number] }[] = [
	{ row: 'S', says: { en: 'Solar', ko: '태양광 패널' }, when: [-1, FIRST.futures] },
	{ row: 'I', says: { en: 'Insulation', ko: '단열재' }, when: [-1, FIRST.futures] },
	{ row: 'H', says: { en: 'Heat pumps', ko: '히트펌프' }, when: [-1, FIRST.futures] },
	{ row: 'S', says: { en: `${BOUGHT.S} solar rows`, ko: `태양광 패널 ${BOUGHT.S}줄` }, when: [SETTLES[0] + 0.06, FLIES[0] - 0.02] },
	{ row: 'I', says: { en: `${BOUGHT.I} insulation layers`, ko: `단열재 ${BOUGHT.I}겹` }, when: [SETTLES[0] + 0.06, FLIES[0] - 0.02] },
	{ row: 'H', says: { en: `${BOUGHT.H} heat pumps`, ko: `히트펌프 ${BOUGHT.H}대` }, when: [SETTLES[0] + 0.06, FLIES[0] - 0.02] }
];
/** Where the tree stands behind the library: from so far down the photograph on its leaves begin so far across it, at the left. */
const CROWN: Record<FrameId, readonly (readonly [down: number, from: number])[]> = {
	L: [[0.205, 0.45], [0.215, 0.4], [0.243, 0.298], [0.268, 0.234]],
	V: [[0.27, 0.455], [0.277, 0.405], [0.296, 0.28], [0.317, 0.22]]
};
/** In the wide photograph: where the tree ends at the right and its topmost twigs do; and how far down there is sky right of it. */
const PLAIN = { tree: 0.603, twigs: 0.56, sky: 0.36 };
/** The words at the things: beside the nearest of a row, so far down it; a pump's under it. */
const LOW: Record<FrameId, Record<'S' | 'I', number>> = { L: { S: 0.86, I: 0.86 }, V: { S: 1.1, I: 0.8 } };
/** The numbers stand on the ground before each, m from it. Those that have no room there, behind others or at the picture's foot,
 *  are over the thing or beside it; the pumps' under them, in one line. */
const FOOT: Record<FrameId, Record<Row, readonly [number, number]>> = {
	L: { S: [0.02, -1.2], I: [0.02, -1.22], H: [0, 0] },
	V: { S: [0.02, -1.2], I: [0, 0], H: [0, 0] }
};
type Aside = 'over' | 'left' | 'right' | 'corner' | 'foot';
const ELSEWHERE: Record<FrameId, Record<string, Aside>> = {
	L: { H3: 'over', H4: 'over', H0: 'foot', H2: 'foot' },
	V: { H3: 'over', H4: 'over', H0: 'foot', H2: 'foot', S5: 'corner', S9: 'left', I0: 'right' }
};
/** the numbers a small box has room for; and the tall photograph, where the panels stand in two rows */
const FEW: Record<FrameId, Record<Row, number[]>> = { L: { S: [0, 5, 9], I: [0], H: [0, 2, 3] }, V: { S: [0, 4, 5, 9], I: [0], H: [0, 2, 3] } };
/** The panels stand closer together the further back they are. In a box narrower than `ROOMY`, px, only those have their number that
 *  leave the one beside it `APART`, px: the nearest, the one the bills change and the last first, and then these in turn. A wider
 *  one has them all, those at the back a little closer. */
const [ROOMY, APART] = [900, 6];
const IN_TURN = [0, 5, 9, 1, 2, 3, 4, 7, 6, 8];
/** a chance that the bills change by so many points is told as a change: from what it was to what it is */
const TOLD = 8;

/** A word comes and goes in its own time, s: none stands half-written where a reader stops. */
const [COMES, GOES] = [0.3, 0.2];
/** The first words are there while the pictures are waited for, but not where those come sooner than this, s. */
const SOON = 0.5;
/** Files that were not to be had are asked for again when the box changes, and when the scene is come back to (it has had no
 *  frames for `AWAY`, s): at once the first time, then after a pause, which doubles from the first of these to the second, s. */
const AWAY = 1;
const PAUSES = [2, 60] as const;

const FACE = '"Bricolage Grotesque Variable", "Pretendard Variable", system-ui, sans-serif';
const NAME = (px: number) => `500 ${px}px ${FACE}`;
const COUNTED = (px: number) => `600 ${px}px ${FACE}`;
const FIGURE = (px: number) => `${px < 26 ? 400 : 300} ${px}px ${FACE}`;
const INK = '23, 24, 27';
const ROUND = '232, 236, 239';
/** narrower than this, px, the second of the blocks stands under the first */
const NARROW = 640;
/** and lower than this, on a phone's side or in its short window, everything is written smaller; the blocks stand beside one
 *  another again where the box is as wide as `BESIDE` */
const SHALLOW = 440;
const BESIDE = 450;
/** lower than this there is hardly any sky over the library */
const FLAT = 290;

/** What a canvas was last seen with: a photograph, or the yard as it was where the story was then (`at`, window heights). On a
 *  turned screen it stands in the new box until that one's own pictures have come. */
type Seen = { frame: FrameId; im: HTMLImageElement | HTMLCanvasElement; at?: number };
const LAST = new WeakMap<HTMLCanvasElement, Seen>();

export const makeProbYard: MakePainter = ({ front: ctx, frame, lang: first }) => {
	const canvas = ctx.canvas;
	const me = claimAI(canvas);
	const active = () => ownsAI(canvas, me);
	const eye = watch(canvas);
	/** its clock, kept: it goes on where it was on a turned screen, and on the page its link leads to */
	const story = storyOf<number>(canvas, 'the yard');
	const camera = cameraOf(frame);
	const own = trialPhoto.prob?.b;
	let lang = first;
	let view: View | undefined;
	/** where the story is, in window heights; its own clock, s, where it is told by itself, and how far it is on its way back */
	let at = 0;
	let clock = story.from ?? 0;
	let back = 0;
	let calm = false;
	let yard: Yard | undefined;
	let asked = false;
	/** how often it may still be made anew, where the browser has taken its drawing from it; and whether with the smaller files */
	let again = 2;
	let modest = false;
	/** its beginning is drawn, and nobody is looking */
	let idle = false;
	let drawn = '';
	let mixed = false;
	const stage = canvas.parentElement?.querySelector<HTMLImageElement>(`img.${frame}`);
	let kept = false;
	/** what stood here before the screen was turned */
	let was = LAST.get(canvas);
	const drop = () => {
		if (was) LAST.delete(canvas);
		was = undefined;
	};
	/** since when there is something to be seen in this shape, ms */
	let since = 0;
	/** how long its pictures have been waited for, s */
	let waited = 0;
	/** what did not come is to be asked for again; not before then, s; the pause after that; and when it had its last frame */
	let anew = false;
	let next = 0;
	let pause: number = PAUSES[0];
	let framed = Infinity;
	let later: ReturnType<typeof setTimeout> | undefined;

	// ---- its words
	const sizes = (v: View) => {
		const low = v.H < SHALLOW && v.W > v.H * 0.95;
		const narrow = v.W < NARROW && !(low && v.W > BESIDE);
		const flat = low && frame === 'L' && v.H < FLAT;
		/** the smallest phones */
		const least = v.W < 340;
		const small = low || v.W < 370 ? 12 : v.W < 520 ? 13 : v.W < 700 ? 14 : v.W < 1200 ? 15 : 17;
		return {
			low,
			narrow,
			least,
			flat,
			strip: flat && narrow,
			small,
			big: flat ? 16 : low ? 19 : Math.round(clamp(Math.min(v.W * 0.029, v.H * 0.0415), 21, 36)),
			side: flat ? 10 : Math.round(narrow ? clamp(v.W * 0.03, 10, 16) : clamp(v.W * 0.024, 16, 30)),
			top: Math.round(clamp(v.H * 0.04, 12, 36)),
			/** the numbers at the things */
			count: low || v.W < 520 ? 11.5 : v.W < 900 ? 12.5 : v.W < 1200 ? 13 : 15
		};
	};
	/** how often a word is written over itself: its light rim holds it off the tree behind it, where there is little sky */
	let coats = 1;
	/** a line, its CO₂ with a small low 2 of its own (the face has none); its length */
	const line = (font: (px: number) => string, size: number, s: string, x: number, y: number, align: 'left' | 'right' | 'center', write = true) => {
		ctx.font = font(size);
		ctx.textAlign = 'left';
		const [a, b] = s.split('₂');
		if (b === undefined) {
			const long = ctx.measureText(s).width;
			if (write) for (let i = 0; i < coats; i++) ctx.fillText(s, x - (align === 'right' ? long : align === 'center' ? long / 2 : 0), y);
			return long;
		}
		const [la, lb] = [a, b].map((t) => ctx.measureText(t).width);
		ctx.font = font(size * 0.68);
		const two = ctx.measureText('2').width + size * 0.05;
		const long = la + two + lb;
		if (write) {
			const x0 = x - (align === 'right' ? long : align === 'center' ? long / 2 : 0);
			for (let i = 0; i < coats; i++) {
				ctx.font = font(size * 0.68);
				ctx.fillText('2', x0 + la + size * 0.02, y + size * 0.17);
				ctx.font = font(size);
				ctx.fillText(a, x0, y);
				ctx.fillText(b, x0 + la + two, y);
			}
		}
		return long;
	};
	const world = (v: View, x: number, y: number): [number, number] => {
		const [a, b, q] = camera([x, y, 0]);
		return px(v, [a / q, b / q]);
	};
	/** how long a line may be that begins at `x`, its foot at `y`, short of the tree, as the picture is before it comes nearer */
	const sky = (x: number, y: number, { ox, oy, dw, dh } = view!) => {
		const from = CROWN[frame].findLast(([down]) => oy + down * dh < y)?.[1];
		return from === undefined ? Infinity : ox + from * dw - 8 - x;
	};
	/** where a block stands; `first`: in the first one's place */
	const placed = (v: View, it: Block, w: number, first = inTurns(it)): Placed => {
		const { low, narrow, flat, strip, small, side, top, ...its } = sizes(v);
		const long = (font: (px: number) => string, size: number, s: string) => line(font, size, s, 0, 0, 'left', false);
		// (at the foot of the smallest it ends before the insulation)
		const foot = it.place === 'foot';
		const big = foot && low && narrow ? 16 : its.big;
		const over = Math.round(big * 0.98 + 2);
		const row = Math.round(small * 1.24);
		// (the first has two lines only where it does not fit beside those at the right)
		let lines = (foot ? (low ? it.slim : narrow ? it.short : undefined) : !narrow && (low || v.W < 900) ? it.short : undefined)?.[lang] ?? [it.name[lang].replace('\n', ' ')];
		let says = [it.says(w, lang).replace('\n', ' ')];
		const right = !first && (it.place === 'right' || it.place === 'inner');
		// (what stands at the foot, at the left where the yard is small: the pumps are at the right)
		let align: 'left' | 'right' = right || (foot && !low) ? 'right' : 'left';
		let x = align === 'right' ? v.W - side : side;
		let y = top + Math.round(small * 0.8);
		if (foot) {
			// (clear of the numbers under the pumps: it goes down to the edge for them, and then without its second line)
			const under = boxOf(v, 'H0')[3] + its.count * 1.11 + 4 + small * 0.82;
			const last = () => v.H - 8 - over - (lines.length - 1) * row;
			if (lines.length > 1 && last() < under) lines = it.slim![lang];
			y = last() + 8 - (low && narrow ? 8 : Math.max(low ? 12 : 14, Math.round(side * 0.9)));
			if (!low && y < under) y = Math.min(under, last());
		}
		else if (right && narrow) {
			y += over + Math.round(small * 1.9);
			// (in a short one there is no sky left under the first: only at the right)
			if (it.place === 'inner' || (!low && it.when[0] < TELLS_ALL)) [align, x] = ['left', side];
		} else if (it.place === 'inner') {
			const cost = BLOCKS[BLOCKS.length - 1];
			const names = flat && !strip ? cost.name[lang].split('\n') : [cost.name[lang].replace('\n', ' ')];
			x -= Math.max(...names.map((s) => long(NAME, small, s)), long(FIGURE, big, cost.says(w, lang))) + Math.round(small * (low ? 1.6 : 2.6));
		}
		/** from one of the larger lines to the next */
		const next = Math.round(big * 1.16);
		if ((it.place === 'left' || first) && !narrow && view) {
			if (lines.length < 2 && long(NAME, small, lines[0]) > sky(x, y)) lines = it.name[lang].split('\n');
			// (what stands there to the end does so before a tree that has come nearer)
			if (it.thin && lines.length > 1 && lines.some((s, i) => long(NAME, small, s) > sky(x, y + i * row, nearer(view!, LONG, 0)))) lines = it.thin[lang];
			if (long(FIGURE, big, says[0]) > sky(x, y + (lines.length - 1) * row + over)) says = it.says(w, lang).split('\n');
		}
		// (what it comes to has room between the tree and the box's edge in two lines)
		if (right && flat && !narrow && it.when[0] >= TELLS_ALL) lines = it.name[lang].split('\n');
		if (low && narrow && view && frame === 'L') {
			const { ox, oy, dw, dh } = view;
			if (strip && (it.place === 'left' || first)) {
				const [name, said] = [it.short?.[lang] ?? it.name[lang].split('\n'), it.says(w, lang).split('\n')];
				const room = v.W - 8 - (ox + PLAIN.tree * dw);
				if (long(NAME, small, lines[0]) > room) lines = name;
				if (long(FIGURE, big, says[0]) > room) says = said;
				y = 7 + Math.round(small * 0.8);
				x = Math.min(ox + PLAIN.tree * dw, v.W - 8 - Math.max(...lines.map((s) => long(NAME, small, s)), ...says.map((s) => long(FIGURE, big, s))));
			} else if (strip && right) {
				align = 'right';
				const cost = BLOCKS[BLOCKS.length - 1];
				y = v.H - 7 - over;
				x = v.W - side - (it.place === 'inner' ? Math.max(long(NAME, small, cost.name[lang].replace('\n', ' ')), long(FIGURE, big, cost.says(w, lang))) + Math.round(small * 1.2) : 0);
			}
			// (short of the tree's twigs, where there is sky for a second line)
			else if (align === 'right' && x - Math.max(...it.when.map((w) => long(FIGURE, big, it.says(w, lang).replace('\n', ' ')))) < ox + PLAIN.twigs * dw && y + over + big * 1.16 < oy + PLAIN.sky * dh) says = it.says(w, lang).split('\n');
		}
		if (narrow && says.length < 2 && long(FIGURE, big, says[0]) > v.W - 2 * side) says = it.says(w, lang).split('\n');
		// (measured as it is at its longest, all the while it counts)
		if (it.counts) lines = lines.map((s) => s.replace('100', `${Math.floor(counted(w))}`));
		return { align, x, y, lines, says, row, over, next, small, big };
	};
	const block = (v: View, it: Block, a: number, w: number) => {
		const { align, x, y, lines, says, row, over, next, small, big } = placed(v, it, w);
		ink(a);
		for (const [i, s] of lines.entries()) line(NAME, small, s, x, y + i * row, align);
		for (const [i, s] of says.entries()) line(FIGURE, big, s, align === 'left' ? x - big * 0.04 : x, y + (lines.length - 1) * row + over + i * next, align);
	};
	/** What has room in the box as it is, asked once for it. `turns`: what stands beside the first, or under it, has none there, and
	 *  takes its place; `at`: where the lines of each block stand, as long as they get, and none where it would stand in another or
	 *  out of the box; `numbers`: which of those at the things have it. */
	let rooms: { v: View; lang: Lang; turns: boolean; at: Rect[][]; numbers: Map<number, boolean> } | undefined;
	const together = (a: readonly [number, number], b: readonly [number, number]) => a[0] < b[1] && b[0] < a[1];
	/** two are nearer than so much, px */
	const near = (a: Rect, b: Rect, by: number) => a[0] < b[2] + by && b[0] < a[2] + by && a[1] < b[3] + by && b[1] < a[3] + by;
	const meet = (a: Rect[], b: Rect[]) => a.some((p) => b.some((q) => near(p, q, 3)));
	const outside = (v: View, [left, top, right, foot]: Rect) => left < 0 || top < 0 || right > v.W || foot > v.H;
	const second = (it: Block) => it.place === 'right' && it.when[0] < TELLS_ALL;
	const roomFor = () => {
		const v = view!;
		if (rooms?.v === v && rooms.lang === lang) return rooms;
		const stands = (it: Block, first: boolean) =>
			it.when.flatMap((w) => {
				const { align, x, y, lines, says, row, over, next, small, big } = placed(v, it, w, first);
				const of = (font: (px: number) => string, size: number, s: string, y: number): Rect => {
					const long = line(font, size, s, 0, 0, 'left', false);
					const left = align === 'left' ? x : x - long;
					return [left, y - size * 0.8, left + long, y + size * 0.22];
				};
				return [...lines.map((s, i) => of(NAME, small, s, y + i * row)), ...says.map((s, i) => of(FIGURE, big, s, y + (lines.length - 1) * row + over + i * next))];
			});
		const { strip } = sizes(v);
		const turns = strip || BLOCKS.some((it) => second(it) && BLOCKS.some((b) => b.place === 'left' && together(it.when, b.when) && meet(stands(it, false), stands(b, false))));
		const at: Rect[][] = [];
		for (const [i, it] of BLOCKS.entries()) {
			const mine = stands(it, turns && second(it));
			const taken = BLOCKS.some((b, j) => j < i && together(it.when, b.when) && !(turns && second(it) && b.place === 'left') && meet(mine, at[j]));
			at.push(taken || mine.some((r) => outside(v, r)) ? [] : mine);
		}
		return (rooms = { v, lang, turns, at, numbers: new Map() });
	};
	const inTurns = (it: Block): boolean => second(it) && !!view && roomFor().turns;
	/** Whether what is written there during `when` would stand in one of the blocks, or out of the box: it is left out then, all the
	 *  while. */
	const clash = (v: View, mine: Rect, when: readonly [number, number]) => {
		const { at } = roomFor();
		return outside(v, mine) || BLOCKS.some((it, i) => together(it.when, when) && at[i].some((r) => near(mine, r, 0)));
	};
	const ink = (a: number) => {
		ctx.fillStyle = `rgba(${INK}, ${(0.98 * a).toFixed(3)})`;
		ctx.shadowColor = `rgba(${ROUND}, ${(0.85 * a).toFixed(3)})`;
	};
	/** a thing's box in the photograph as it is seen now: left, top, right, foot */
	const boxOf = (v: View, name: string) => {
		const [x, y, w, h] = SHEETS[frame].goods.at[name];
		const size = FRAMES[frame];
		return [...px(v, [x / size.w, y / size.h]), ...px(v, [(x + w) / size.w, (y + h) / size.h])];
	};
	const beside = (v: View, { row, says, when }: (typeof NAMES)[number], a: number) => {
		const { small, low, narrow } = sizes(v);
		const [left, top, right, foot] = boxOf(v, `${row}0`);
		const size = low && narrow ? 11.5 : small + (low || v.W < 520 ? 0 : 1);
		const long = line(NAME, size, says[lang], 0, 0, 'left', false);
		let [x, y] = [Math.min(right + size * 0.6, v.W - 8 - long), Math.min(mix(top, foot, row === 'H' ? 1 : LOW[frame][row]), v.H - 10)];
		if (row === 'H' && low) [x, y] = [Math.min((left + right) / 2 + size, v.W - 8 - long), foot + size * (narrow ? 1.25 : 1.5)];
		else if (row === 'H') [x, y] = [Math.min(frame === 'V' ? right : (left + right) / 2, v.W - 8 - long / 2) - long / 2, foot + size * 1.2];
		// (short of the pumps: in a low box, and where it would reach them from beside the panels, under those' foot)
		else if (row === 'S' && low) [x, y] = [Math.min(right + size * 0.6, boxOf(v, 'H0')[0] - size * 0.5 - long), foot + size * (narrow ? 0.2 : 0.4)];
		else if (row === 'S' && frame === 'L' && x + long > boxOf(v, 'H0')[0] + size * 0.15) {
			// (and of what is written under those)
			const [l, , r] = boxOf(v, 'H0');
			const theirs = line(NAME, size, NAMES.find((n) => n.row === 'H' && n.when[0] === when[0])!.says[lang], 0, 0, 'left', false);
			[x, y] = [Math.min(x, l - size * 0.5 - long, (l + r) / 2 - theirs / 2 - size * 0.9 - long), foot + size * 0.9];
		}
		// (in the smallest, under the pumps' own)
		else if (row === 'I' && low && narrow) [x, y] = [right + size * 0.6, v.H - 6];
		if (clash(v, [x, y - size * 0.8, x + long, y + size * 0.22], when)) return;
		ink(a);
		line(NAME, size, says[lang], x, y, 'left');
	};
	/** the panels that have their number, in the box as it is */
	let numbered: { v: View; k: Set<number> } | undefined;
	const hasRoom = (v: View, k: number) => {
		if (!view || v.W >= ROOMY) return true;
		if (numbered?.v !== view) {
			const { count: size } = sizes(view);
			// (the one that changes is a little larger then)
			const half = (k: number) => line(COUNTED, size + (k === 5 ? 2.5 : 0), k ? '88%' : '100%', 0, 0, 'left', false) / 2;
			const at = (k: number) => world(view!, yardAt(frame, 'S', k)[0] + FOOT[frame].S[0], yardAt(frame, 'S', k)[1] + FOOT[frame].S[1])[0];
			// (what the changed one was comes out to its left; the one behind it makes way by itself)
			const was = line(NAME, size, '88 → ', 0, 0, 'left', false);
			const kept: number[] = [];
			for (const k of IN_TURN) {
				const clear = (j: number) => {
					const [front, back] = j < k ? [j, k] : [k, j];
					return at(front) - half(front) - (front === 5 && back > 6 ? was : 0) - at(back) - half(back) >= APART;
				};
				if (kept.every(clear)) kept.push(k);
			}
			numbered = { v: view, k: new Set(kept) };
		}
		return numbered.k.has(k);
	};
	/** the number at a thing: how likely it is to pay, %, in the futures counted so far; where the bills have changed it much, from
	 *  what to what */
	const count = (v: View, { row, k }: Item, i: number, counts: number[], all: number, billed: boolean, a: number) => {
		const { narrow, low, least, flat, count: size } = sizes(v);
		const c = counts[i];
		// (of those that always pay the first says it for all, and those that hardly ever have are not there)
		/** how far the bills have moved a count that they move much */
		const move = (j: number) => (billed && Math.abs(COUNT[COUNT.length - 1][j] - COUNT[0][j]) >= TOLD ? ease(Math.abs(counts[j] - COUNT[0][j]), 0.5, 4) : 0);
		// (the panel behind the one whose count is told as a change gives up its place for it)
		const room = frame === 'L' && row === 'S' && k === 6 ? 1 - ease(move(i - 1), 0, 0.7) : 1;
		const some = (k ? 1 - ease(c / all, 0.975, 0.99) : 1) * ease(c, 2.5, 3.5) * room;
		if (some < 0.01 || ((narrow || low || (frame === 'V' && row === 'S')) && !FEW[frame][row].includes(k))) return;
		if (row === 'S' && frame === 'L' && !narrow && !low && !hasRoom(v, k)) return;
		// (on the smallest phones there is no room under the pumps for two, and the one that changes says more)
		if (least && low && row === 'H' && !k) return;
		const [x0, y0] = yardAt(frame, row, k);
		const [dx, dy] = FOOT[frame][row];
		let [x, y] = world(v, x0 + dx, y0 + dy);
		// (clear of the words at the foot)
		if (low && narrow && row === 'S') y -= 3;
		const aside = low && narrow && row === 'I' ? 'right' : ELSEWHERE[frame][`${row}${k}`];
		/** where its line begins: about its place, to the left of it or from it on */
		let from = 0.5;
		if (aside) {
			const [left, top, right, foot] = boxOf(v, `${row}${k}`);
			if (aside === 'over') [x, y] = [mix(left, right, k === 4 ? 0.7 : 0.55), top - size * (k === 4 ? 1.3 : 0.75)];
			else if (aside === 'foot') [x, y] = [(left + right) / 2, boxOf(v, `${row}0`)[3] + size * 0.75];
			// (at its foot on the near side, where the pumps leave room)
			else if (aside === 'corner') [x, y, from] = [right - size * 3.2, foot + size * 0.4, 0];
			else [x, y, from] = [aside === 'left' ? left - size * 0.3 : right + size * 0.5, mix(top, foot, row === 'I' ? 0.8 : 0.5), Number(aside === 'left')];
		}
		const old = COUNT[0][i];
		const was = `${old} → `;
		const moved = move(i);
		/** a number's width, and how far from its middle a chance reaches at the most */
		const wide = (s: string, larger = 0) => line(COUNTED, size + larger, s, 0, 0, 'left', false);
		const most = wide(k ? '88%' : '100%');
		const half = most / 2 + size * 0.2;
		// (under the pumps the first one's leaves the change of the third's its room)
		if (row === 'H' && !k) {
			const [l, , r] = boxOf(v, 'H2');
			x = Math.min(x, (l + r) / 2 - wide('88%') / 2 - half - (flat ? 4 : 0), v.W - 6 - wide('88%', 2.5) - line(NAME, size, '88 → ', 0, 0, 'left', false) - half);
		}
		// (where the box shows less of the yard, the last panels stand at its left edge: a number that would be cut there comes in,
		// if the one before it leaves it the room)
		if (!aside && x < half + 6) {
			const [xb, yb] = yardAt(frame, row, Math.max(0, k - 1));
			if (x < 0 || world(v, xb + dx, yb + dy)[0] < half * 3 + 6) return;
			x = half + 6;
		}
		const base = y + size * 0.36;
		/** The change, told so far: the new number stays where the number was, for the most part, and the old one comes out to its left
		 *  (under the pumps, clear of the number before it; in the long line of panels it is the whole of it that goes left, to where
		 *  there is room). How large the new one is, how long either, and where it begins. */
		const change = (moved: number, now: string) => {
			const larger = size + 2.5 * moved;
			const [l0, l1] = [line(NAME, size, was, 0, 0, 'left', false), line(COUNTED, larger, now, 0, 0, 'left', false)];
			const clear = aside === 'foot' && !(least && low) ? (boxOf(v, `${row}0`)[0] + boxOf(v, `${row}0`)[2]) / 2 + size * 1.7 + l0 * moved : 6 + l0 * moved;
			return { larger, l0, x1: clamp(x + (row === 'S' && frame === 'L' ? 0 : l0 * moved * (1 - from)) - l1 * from, clear, v.W - 6 - l1), l1 };
		};
		// (it is left out all the while where it would not have the room it needs in the end)
		const fits = roomFor().numbers;
		if (!fits.has(i)) {
			const to = Math.abs(COUNT[COUNT.length - 1][i] - old) >= TOLD ? change(1, '88%') : undefined;
			const [left, right] = [Math.min(x - most * from, to ? to.x1 - to.l0 : Infinity), Math.max(x + most * (1 - from), to ? to.x1 + to.l1 : 0)];
			fits.set(i, !clash(v, [left, base - size * 0.75, right, base], COUNTING));
		}
		if (!fits.get(i)) return;
		const now = `${Math.round((c / all) * 100)}%`;
		if (moved < 0.01) {
			ink(a * some);
			line(COUNTED, size, now, x, base, from ? (from === 1 ? 'right' : 'center') : 'left');
			return;
		}
		const { larger, l0, x1 } = change(moved, now);
		ink(a * some);
		line(COUNTED, larger, now, x1, base, 'left');
		// (and is seen once there is room for it)
		ink(a * some * 0.72 * ease(moved, 0.8, 1));
		line(NAME, size, was, x1 - l0, base, 'left');
	};

	/** how much of each word there is now, and when that was last asked, s */
	const WORDS = [...BLOCKS, ...NAMES];
	const NUMBERS = WORDS.length;
	const whens = [...WORDS.map((it) => it.when), COUNTING];
	/** one comes when the one before it at its place has gone: the names and the numbers stand at the same things */
	const places = [...BLOCKS.map((b) => (b.place === 'inner' ? 'right' : b.place)), ...NAMES.map(() => 'things'), 'things'];
	let said: number[] | undefined;
	let saidAt = 0;
	/** and whether two took turns then */
	let took = false;
	/** what is said at two places is at one of them at a time; and two that take turns are at one place */
	const placeOf = (i: number, turns: boolean) => (turns && i < BLOCKS.length && second(BLOCKS[i]) ? 'left' : places[i]);
	const same = (i: number, j: number, turns: boolean) => placeOf(i, turns) === placeOf(j, turns) || (j < BLOCKS.length && BLOCKS[i]?.name === BLOCKS[j].name);
	/** where the story was when each was last to be there: what goes says to its end what it said */
	const tells: number[] = [];
	const tellsAt = (i: number) => {
		const [a, b] = whens[i];
		const w = told();
		if (w >= a && w < b) tells[i] = w;
		return (tells[i] ??= Math.max(a, 0));
	};
	const say = (now: number, dt: number) => {
		const turns = !!view && roomFor().turns;
		// (where that is another in this box, they are in their places at once)
		const last = now - saidAt < 0.3 && turns === took ? said : undefined;
		took = turns;
		// (nor is it on its way back where only its beginning is to be seen)
		const gone = back > 0 && !alone();
		const w = told();
		const there = ([a, b]: [number, number]) => !gone && w >= a && w < b;
		/** (one that takes the first's place is said now) */
		const taken = turns && BLOCKS.some((it) => second(it) && there(it.when));
		const on = whens.map((when, i) => there(when) && !(taken && places[i] === 'left'));
		said = on.map((is, i) => {
			if (!last) return Number(is);
			const waits = !last[i] && last.some((a, j) => j !== i && a > 0.05 && same(i, j, turns) && !on[j]);
			return clamp(last[i] + (!is ? -dt / GOES : waits ? 0 : dt / COMES));
		});
		saidAt = now;
	};
	const write = (v: View, much: readonly number[]) => {
		const k = scaleOf(canvas, v);
		ctx.setTransform(k, 0, 0, k, 0, 0);
		ctx.textBaseline = 'alphabetic';
		ctx.shadowBlur = 8 * k;
		const { low, narrow, strip } = sizes(v);
		coats = low && (!narrow || strip) ? 3 : v.W < 900 ? 2 : 1;
		const numbers = ease(much[NUMBERS], 0, 1);
		if (numbers > 0.004) {
			const w = tellsAt(NUMBERS);
			const counts = countsAt(w);
			for (const [i, it] of ITEMS.entries()) count(v, it, i, counts, Math.floor(counted(w)), w >= BILLS.from, numbers);
		}
		for (const [i, it] of WORDS.entries()) {
			const a = ease(much[i], 0, 1);
			if (a < 0.004) continue;
			if ('row' in it) beside(v, it, a);
			else if (roomFor().at[i].length) block(v, it, a, tellsAt(i));
		}
		ctx.shadowColor = 'transparent';
		ctx.shadowBlur = 0;
		ctx.textAlign = 'left';
	};

	// ---- its pictures
	const wipe = () => {
		mixed = false;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalAlpha = 1;
		ctx.clearRect(0, 0, canvas.width, canvas.height);
	};
	const lay = (im: Seen['im'], to: View, a: number) => {
		if (a <= 0) return;
		const k = scaleOf(canvas, to);
		ctx.setTransform(k, 0, 0, k, 0, 0);
		ctx.globalAlpha = a;
		ctx.drawImage(im, to.ox, to.oy, to.dw, to.dh);
		ctx.globalAlpha = 1;
	};
	/** what this canvas had last: where the stage's own photograph is not in, and over it where the story is past its beginning */
	const stand = (v: View) => {
		const it = turned() ? was : LAST.get(canvas);
		if (it) lay(it.im, nearer(viewOf(v.W, v.H, it.frame, fit(v.W, v.H, it.frame, own?.focus?.[it.frame] ?? [0.5, 0.5], own?.keep?.[it.frame])), it.at ?? 0, 0), 1);
	};
	const keep = () => {
		if (kept || !stage?.currentSrc) return;
		kept = true;
		picture(stage.currentSrc, (im) => active() && LAST.set(canvas, { frame, im }), () => {});
	};
	/** left for the one that is made for the turned screen: the whole of the photograph as it is now, the box shows another part of it */
	const leave = () => {
		if (!stage || getComputedStyle(stage).display !== 'none') return;
		const im = calm || plain() ? end.img() : undefined;
		if (im && told() === LONG) LAST.set(canvas, { frame, im, at: LONG });
		if (calm || back || at < FIRST.futures || !yard?.ready()) return;
		const c = document.createElement('canvas');
		const [w, h] = [FRAMES[frame].w, FRAMES[frame].h].map((n) => Math.round(n / 2));
		[c.width, c.height] = [w, h];
		const on = c.getContext('2d');
		if (on && yard.draw(on, { ...view!, W: w, H: h, dw: w, dh: h, ox: 0, oy: 0 }, momentAt(at))) LAST.set(canvas, { frame, im: c, at });
	};
	/** it cannot be drawn here: the picture of its end has to do */
	const plain = () => asked && (!yard || yard.lost());
	/** its pictures are not in, and none are on the canvas */
	const waiting = () => !calm && !plain() && !mixed && !yard?.ready();
	/** what it was before the screen was turned stands, until its pictures are in (or will not be); where nothing is to move, only
	 *  its end does */
	const turned = () => !!was?.at && !(calm && was.at < LONG) && !whole() && !(plain() && end.lost());
	/** the stage's photograph, of its beginning, stands alone */
	const alone = () => !calm && !turned() && (plain() ? !end.img() : waiting());
	/** where its words are: with the pictures of its beginning and its end alone, at one of those; at its beginning where the
	 *  stage's photograph stands alone */
	const told = () => {
		if (turned()) return was!.at!;
		if (alone()) return 0;
		return calm || !plain() ? at : at < (FLIES[0] + SUN[1]) / 2 ? 0 : LONG;
	};
	const whole = () => (calm || plain() ? !!end.img() : !!yard?.ready());
	const draw = () => {
		const v = view;
		if (!v || !active()) return;
		const here = photo();
		const all = whole();
		const bad = !calm && plain();
		const to = [at, back, here, all, bad, !!end.img(), end.lost(), calm, said?.map((a) => a.toFixed(3))].join();
		if (to === drawn) return;
		drawn = to;
		if (all && !calm && !bad && yard) {
			const from = nearer(v, at, back);
			if (yard.draw(ctx, from, momentAt(at, back))) {
				mixed = true;
				drop();
				if (here) keep();
				if (said) write(from, said);
				return;
			}
		}
		// the browser took the drawing away: what was drawn last stands until it can go on, or its picture has come (or will not)
		if (mixed && !calm && !(bad && (all || end.lost()))) return;
		wipe();
		if (all && (calm || bad)) drop();
		if (here && !turned()) keep();
		if (turned() || (!here && !all)) stand(v);
		if (calm) {
			// (what stands still is not drawn again by itself)
			if (!here && !all) stage?.addEventListener('load', () => ((drawn = ''), draw()), { once: true });
			const im = end.img();
			if (!im && !turned()) return;
			at = END;
			const from = nearer(v, at, 0);
			if (im) lay(im, from, 1);
			return write(
				from,
				[...WORDS.map(({ when: [a, b] }) => Number(END >= a && END < b)), 0]
			);
		}
		const im = end.img();
		if (bad && im) lay(im, nearer(v, at, back), ease(at, FLIES[0], SUN[1]) * (1 - back));
		// (before the photograph is in, what is asked of it alone: there are no things yet for their names, or they lie elsewhere)
		if (said && (bad || !all)) write(nearer(v, told() ? at : 0, back), here && !turned() ? said : said.map((a, i) => (i < BLOCKS.length ? a : 0)));
	};
	const shown = stagePhoto(canvas, frame, STEM, active, () => ((drawn = ''), photo() && calm && draw()));
	const photo = () => {
		const here = shown();
		if (here || whole()) since ||= performance.now();
		return here;
	};
	const end = makePlate(frame, STEM, 'yard', active, () => calm && ((drawn = ''), draw()));
	/** its picture is asked for once for a box: one that is not to be had, in the next again */
	let sought: View | undefined;
	const seek = (v: View) => {
		if (v === sought) return;
		sought = v;
		end.want(v, scaleOf(canvas, v));
	};
	/** the file this box needs did not come (a smaller one may stand in its place): when it is asked for again is for `ask` to say */
	const lacks = (v: View) => end.missed(v, scaleOf(canvas, v));
	const begin = (v: View) => {
		const taken = !!yard?.gone();
		if (!asked || (taken && again > 0)) {
			if (taken) {
				again--;
				modest ||= !yard?.ready() || !again;
			}
			asked = true;
			yard?.drop();
			yard = makeYard(frame, STEM, [0, MANY.to, mix(...FLIES, 0.5), LONG].map((w) => momentAt(w)), modest);
		}
		yard?.want(v, scaleOf(canvas, v));
	};

	/** what is not to be had is asked for again, when it is time */
	const ask = (now: number, v: View) => {
		if (now - framed > AWAY) anew = true;
		framed = now;
		if (yard?.ready() && !yard.missed()) pause = PAUSES[0];
		clearTimeout(later);
		// (what stands still has no frames to come back to it in)
		if (calm && anew && now < next) later = setTimeout(() => active() && calm && view && ask(performance.now() / 1000, view), (next - now) * 1000 + 20);
		if (!anew || now < next) return;
		anew = false;
		const [own, last] = [!!yard?.missed(), (calm || plain()) && lacks(v)];
		if (!own && !last) return;
		next = now + pause;
		pause = Math.min(PAUSES[1], pause * 2);
		if (own) yard?.retry();
		if (!last) return;
		sought = undefined;
		seek(v);
	};
	/** how much of each word there is now: none while the pictures may be in at any moment, but on a turned screen what there was */
	const speaks = (now: number, dt: number) => {
		waited = waiting() && !turned() ? waited + dt : 0;
		if (waiting() && !turned() && waited < SOON) return (said = undefined);
		if (waited && !said) [said, saidAt] = [[...WORDS.map(() => 0), 0], now];
		say(now, dt);
	};

	/** Words set before their faces have come in are set again in them (where they do not come, they stand as they are). The faces
	 *  are asked for with the words of its language: each comes in many files, by its letters (the low 2 is drawn with a 2). */
	const faces = () => {
		if (typeof document === 'undefined') return;
		const letters = [...BLOCKS.flatMap((b) => [b.name[lang], b.says(LONG, lang)]), ...[...NAMES.map((n) => n.says), ...FUTURES.map((n) => n.why)].map((l) => l[lang])].join('').replace(/[₂\n]/g, '');
		for (const f of [NAME(15), COUNTED(13), FIGURE(24), FIGURE(30)])
			document.fonts?.load(f, `0123456789%–→${letters}`).then(
				() => {
					if (!active()) return;
					drawn = '';
					numbered = rooms = undefined;
					if (calm) draw();
				},
				() => {}
			);
	};
	faces();

	return {
		speak(l) {
			lang = l;
			faces();
			drawn = '';
			idle = false;
		},
		resize(v) {
			view = v;
			drawn = '';
			idle = false;
			// (a canvas of another size is an empty one)
			mixed = false;
			anew = true;
			// (one that was not to be had is asked for in `ask`: a window drawn smaller does not ask at every step)
			if (calm) ask(performance.now() / 1000, v);
			if ((calm || plain()) && !lacks(v)) seek(v);
			else if (asked) begin(v);
			if (said) say(performance.now() / 1000, 0);
			draw();
		},
		pace: PACE,
		get waits() {
			return !since || !whole();
		},
		frame(now, dt, tell) {
			const v = view;
			if (!v) return;
			if (calm) drawn = '';
			calm = false;
			ask(now, v);
			begin(v);
			if (plain() && !lacks(v)) seek(v);
			photo();
			const all = since > 0 && whole();
			if (tell !== undefined) {
				idle = false;
				[at, back] = [tell * LONG, 0];
				speaks(now, dt);
				return draw();
			}
			if (eye.step(dt) !== 'on') {
				[at, back, clock] = [0, 0, 0];
				if (was?.at) drop();
				story.keep(clock);
				if (!idle) {
					said = undefined;
					speaks(now, 0);
					draw();
				}
				idle = all;
				return;
			}
			idle = false;
			// (where its pictures are not in, or have been taken from it, it waits where it is)
			if (all) clock = (clock + dt) % (LONG * PACE + STANDS + RETURNS);
			story.keep(clock);
			[at, back] = [Math.min(LONG, clock / PACE), ease(clock - LONG * PACE - STANDS, 0, RETURNS)];
			speaks(now, dt);
			draw();
		},
		still() {
			if (!calm) drawn = '';
			calm = true;
			idle = false;
			// (it is made again if there is to be motion after all)
			yard?.drop();
			yard = undefined;
			asked = false;
			if (view && !lacks(view)) seek(view);
			draw();
		},
		dispose() {
			leave();
			leaveAI(canvas, me);
			clearTimeout(later);
			yard?.drop();
			yard = undefined;
		}
	};
};

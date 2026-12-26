// ?prob=b (with ?by=scroll, on the landing): nine heat pumps are due for replacement, and the frame asks how many to buy.
// One roof, one place to stand. First two futures of the building are seen one by one: the machines a future does not need
// are not on the roof in it. Then a hundred of them are laid over one another as on one piece of film, so each machine
// stands there as clearly as it is likely to be needed. Three years of the building's own record go by, the futures that
// fit it are laid down again, and the row is bought from them: seven, and with the money for the other two, solar panels.
//
// Everything seen is counted from one fixed list (prob-roof-futures.ts). The machines are the photograph's own, laid back
// on a picture of the same roof without them, each by its own amount; the layers are described in notes/e2-film-v3.md.
// Where the story is goes with the page's scroll; only the fans and the cloud go with the time.
import type { Text } from '#lib/site/topics.js';
import { ROOT, media, onLanding } from '../../context.js';
import { HEAD } from '../glsl.js';
import { noGL, U, clamp, type Reading, type Run, type Scene } from '../types.js';
import { UPRIGHT } from '../upright.js';
import { AFTER, BEFORE, MACHINES, MOST, TOOK, YEARS, after, before, sure } from './prob-roof-futures.js';

let heard: string | null = null;
let asked = false;
let calm: MediaQueryList | null = null;
/** Whether the page asks for this version: it is told by the scroll, on the landing, and only where things may move. */
export const roofAsked = () => {
	if (typeof location === 'undefined') return false;
	const now = location.pathname + location.search;
	if (now !== heard) {
		heard = now;
		const q = new URLSearchParams(location.search);
		asked = q.get('prob') === 'b' && q.get('by') === 'scroll' && onLanding();
	}
	return asked && !(calm ??= matchMedia('(prefers-reduced-motion: reduce)')).matches;
};

// ---------------------------------------------------------------- the picture and where it lies

/** The roof's picture (px): the photograph (2560 × 1440) with its floor carried on below. */
export const [WIDE, HIGH] = [2560, 2048];
/** How far its sky is carried on above it, where a frame is higher than the picture for its width (px of it). */
const ABOVE = 820;
/** The part of it the machines' own layer covers. */
const STRIP = [176, 880, 1792, 512] as const;
/** The part of it the panels are laid on, and how much of their sheet the open sky takes under them (px). */
const FLOOR = [920, 990, 1500, 600] as const;
const OPENED = 536;
/** Each machine, the nearest first: the middle of its top and how high that is, and how wide it stands. */
export const TOPS: readonly (readonly [number, number, number])[] = [
	[370, 970, 350],
	[713, 951, 284],
	[985, 936, 234],
	[1203, 923, 197],
	[1383, 914, 169],
	[1527, 905, 148],
	[1646, 898, 132],
	[1758, 892, 117],
	[1852, 886, 105]
];
/** Its fan's grille, and the hub: middle and half axes. */
const FANS = [
	[380, 1135.5, 89, 110.5, 383.5, 1134.5, 21, 25],
	[730.5, 1094.5, 68, 96, 733.5, 1092.5, 16.5, 22],
	[1006, 1060.7, 52.5, 83.4, 1008, 1059.6, 12.7, 19.5],
	[1225.7, 1034, 41.8, 73.8, 1227, 1033, 10.4, 17.5],
	[1404, 1012.5, 34, 66, 1405.4, 1011.4, 8.6, 15.7],
	[1550.6, 994.5, 28, 60.6, 1551.5, 993.6, 7, 14.5],
	[1669.4, 980.3, 23.6, 56, 1670, 979.4, 6, 13.3],
	[1780.3, 966.4, 20.3, 51.5, 1781, 965.5, 5, 12],
	[1873.3, 955.5, 17.6, 47, 1874, 954, 4.5, 11]
];

const ease = (x: number) => {
	const u = clamp(x);
	return u * u * (3 - 2 * u);
};
const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));

let lying: MediaQueryList | null = null;
let worded: MediaQueryList | null = null;
/** A phone on its side, asked as Roof.svelte's rules ask it: the frame's own height comes rounded in one way or another. */
const onItsSide = () => (lying ??= matchMedia('(max-height: 520px) and (orientation: landscape)')).matches;
/** Whether the head line has the menu's words on it (Header.svelte). */
const hasMenu = () => (worded ??= matchMedia('(min-width: 900.02px)')).matches;

/** Where the picture lies in a frame of `w` × `h` px: the point of it in the frame's corner, and how many px of the frame
 *  one of its px takes. The whole row is seen, over the words where they stand on the frame. On a window held upright the
 *  frame stands over them, with more sky over the row the higher it is; there it goes up to the four machines the futures
 *  disagree on while the futures lie on the film, and in the end over to the panels. */
export const viewOf = (w: number, h: number, upright: boolean, told: number): [number, number, number] => {
	if (!upright && onItsSide()) {
		// (it has the title under the row, not on the sky over it: all of the picture's width is seen, and the row stands as low
		// as the title lets it, or at least so low that what is written over it is clear of the head line: over the first
		// machine of its rule, over the far ones of the menu's words too)
		const s = Math.max(w / WIDE, h / HIGH);
		return [0, clamp(Math.min(1395 - (h - 150) / s, (hasMenu() ? 898 : 970) - 71 / s), 0, HIGH - h / s), s];
	}
	if (!upright) {
		const s = Math.max(w / 2304, h / 2000);
		// (over the title; on a window low for its width closer to it, so that what is written over the row is clear of the
		// sentence in the sky and the line under it, as high as Roof.svelte sets them)
		const words = clamp(0.116 * h, 84, 124) + 1.16 * clamp(0.025 * w, 26, 40) + 8 + 1.4 * clamp(0.014 * w, 17, 20.5);
		return [95 + (2304 - w / s) * 0.35, clamp(Math.min(1395 - (h - 241) / s, 970 - (words + 52) / s), 0, HIGH - h / s), s];
	}
	const far = Math.max(w / 1758, h / (HIGH + ABOVE));
	const near = Math.max(w / 1400, far);
	const go = span(told, AT.pile, AT.pile + 0.06) * (1 - span(told, AT.record - 0.015, AT.record + 0.03)) + span(told, HELD, AT.fit + 0.04) * (1 - span(told, AT.decide - 0.01, AT.decide + 0.045));
	const s = far * Math.pow(near / far, go);
	const sun = span(told, AT.sun - 0.02, AT.sun + 0.04);
	const mid = 1050 + 420 * sun;
	const x = mid - w / far / 2 + (790 - w / near / 2 - (mid - w / far / 2)) * ((1 / far - 1 / s) / (1 / far - 1 / near || 1));
	// (the row's top keeps its height in the frame: where that is higher than the picture, the picture stands on its foot; in a
	// low one the row stands higher up, so that its first fan is seen whole from near as well; for the panels such a frame goes
	// down to the floor before them)
	const top = Math.min((960 - Math.min(0, HIGH - h / far)) * far, h - 290 * near);
	const y = Math.min(960 - top / s, HIGH - h / s);
	return [clamp(x, 0, WIDE - w / s), y + Math.max(0, 1700 - h / s - y) * sun, s];
};

// ---------------------------------------------------------------- the story (its share told, 0 … 1)

/** Where each part of it begins: one future, another, a hundred laid over one another, what they say, the record, the
 *  futures that fit it, the decision, the panels, what they come to. */
export const AT = { one: 0.09, two: 0.18, pile: 0.265, buy: 0.375, record: 0.43, fit: 0.575, decide: 0.675, sun: 0.765, same: 0.89 } as const;
/** How much of it one state of the roof takes to become the next. */
const TURN = 0.03;
/** The hundred are down, before the record and after it. */
const DOWN = 0.365;
const FITTED = 0.635;
/** The record's first month and its last; after it the most it ever needed stand there until HELD, where the first of the
 *  futures that fit it comes back. */
const MONTHS = [AT.record + 0.02, 0.512] as const;
const HELD = 0.57;
/** How much of the story they take to come back after the last month; halfway through it that is what is written. */
const SUMMED = 0.008;

/** How clearly a machine stands that so many of the futures need: even steps to the eye, and never nothing. */
const clearly = (p: number) => (p <= 0 ? 0 : 0.06 * Math.min(1, p / 0.01) + 0.94 * Math.pow(p, 0.8));
/** A share no future of the hundred has is not none. */
const LEAST = 0.004;

export type Roof = {
	told: number;
	/** How clearly each machine stands (the nearest first), and how far those that stay are the new ones. */
	here: Float32Array;
	fresh: number;
	/** How far the roof is many futures at once. */
	many: number;
	/** The share of the futures that needs each, as counted so far. */
	share: Float32Array;
	/** What is written over the machines: nothing, how many are needed, or each one's share. */
	over: 'none' | 'needed' | 'shares';
	needed: number;
	/** Which sentence stands there, and the month of the record (its length: all of it has gone by). */
	says: number;
	month: number;
	/** The panels laid so far (0 … 7), and how far the cloud has opened. */
	panels: number;
	open: number;
};
export const PANELS = 7;
const SAYS = [0, AT.one, AT.two, AT.pile, AT.buy, AT.record, AT.fit, AT.decide, AT.sun, AT.same];

/** How many futures lie on the film: the first few one by one, then more and more at once. */
const pileAt = (t: number, from: number, a: number, b: number) => {
	const s = clamp((t - a) / (b - a));
	return Math.pow(from, 1 - s) * Math.pow(100, s);
};
/** How much of the `m`-th machine stands at a moment of the record: in each month those its load takes, whole, and on the
 *  way to the next the ones that come or go. */
const recordAt = (month: number, m: number) => {
	const x = clamp(month, 0, TOOK.length - 1);
	const i = Math.min(TOOK.length - 2, Math.floor(x));
	const [now, next] = [+(TOOK[i] >= m), +(TOOK[i + 1] >= m)];
	return now + (next - now) * ease(x - i);
};

export const roofAt = (told: number, into?: Roof): Roof => {
	const s = into ?? { told, here: new Float32Array(MACHINES), fresh: 0, many: 0, share: new Float32Array(MACHINES), over: 'none', needed: MACHINES, says: 0, month: 0, panels: 0, open: 0 };
	s.told = told;
	const month = ((told - MONTHS[0]) / (MONTHS[1] - MONTHS[0])) * (TOOK.length - 1);
	const summed = told >= MONTHS[1] + SUMMED / 2;
	const count = told < HELD ? pileAt(told, 2, AT.pile + 0.015, DOWN) : pileAt(told, 1, AT.fit + 0.01, FITTED);
	for (let k = 0; k < MACHINES; k++) {
		const m = MACHINES - k;
		const [one, two] = [+(BEFORE[0] >= m), +(BEFORE[1] >= m)];
		let v: number;
		if (told < AT.pile) v = 1 + (one - 1) * span(told, AT.one, AT.one + TURN) + (two - one) * span(told, AT.two, AT.two + TURN);
		else if (told < AT.record) {
			s.share[k] = before(count, m);
			v = two + (clearly(s.share[k]) - two) * span(told, AT.pile, AT.pile + 0.015);
		} else if (told < MONTHS[1]) {
			const was = clearly(before(100, m));
			v = was + (recordAt(month, m) - was) * span(told, AT.record, MONTHS[0]);
		} else {
			s.share[k] = Math.max(LEAST, after(count, m));
			const last = recordAt(month, m);
			const most = last + (+(m <= MOST) - last) * span(told, MONTHS[1], MONTHS[1] + SUMMED);
			v = most + (clearly(s.share[k]) - most) * span(told, HELD, AT.fit + 0.012);
			v += (+(m <= BOUGHT) - v) * span(told, AT.decide, AT.decide + 0.04);
		}
		s.here[k] = clamp(v);
	}
	s.many = told < AT.record ? span(told, AT.pile, AT.pile + 0.015) : told < MONTHS[1] ? 1 - span(told, AT.record, MONTHS[0]) : span(told, HELD, AT.fit + 0.01) * (1 - span(told, AT.decide, AT.decide + 0.04));
	s.fresh = span(told, AT.decide + 0.045, AT.sun - 0.005);
	s.over =
		(told >= AT.one + TURN * 0.8 && told < AT.two) || (told >= AT.two + TURN * 0.8 && told < AT.pile) || (told >= MONTHS[0] && told < HELD)
			? 'needed'
			: (told >= AT.pile + 0.015 && told < AT.record) || (told >= AT.fit + 0.012 && told < AT.decide)
				? 'shares'
				: 'none';
	s.says = SAYS.findLastIndex((a) => told >= a);
	s.month = summed ? TOOK.length : clamp(Math.floor(month + 0.5), 0, TOOK.length - 1);
	// (the named month's own number, while the machines pass from one month's to the next's)
	s.needed = told < AT.two ? BEFORE[0] : told < AT.pile ? BEFORE[1] : summed ? MOST : TOOK[s.month];
	s.panels = PANELS * clamp((told - AT.sun - 0.01) / (AT.same - 0.01 - AT.sun - 0.01));
	s.open = span(told, AT.sun - 0.01, AT.same + 0.03);
	return s;
};
/** The machines bought before the record is read, and after. */
export const PLANNED = sure(BEFORE);
export const BOUGHT = sure(AFTER);

/** What was last drawn, and who follows it. */
let now_: Roof | null = null;
const watchers = new Set<(r: Roof) => void>();
export const watchRoof = (see: (r: Roof) => void) => {
	watchers.add(see);
	if (now_) see(now_);
	return () => void watchers.delete(see);
};

// ---------------------------------------------------------------- the words

const NUMBERS = { en: ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], ko: ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'] };
/** Each sentence and the line under it, by its place in the story (`|`: where it breaks, if it has to). */
export const roofSays: readonly { line: Text; under?: Text }[] = [
	{ line: { en: 'Nine heat pumps are due for replacement', ko: '히트펌프 아홉 대를 바꿀 때가 됐다' }, under: { en: 'One budget. Does this office need nine again?', ko: '예산은 정해져 있다. 이번에도 아홉 대가 필요할까?' } },
	{ line: { en: 'If its windows leak and the sun pours in', ko: '창틈으로 바람이 새고 햇볕이 쏟아져 들어온다면' } },
	{ line: { en: 'If it is airtight and half the staff stay home', ko: '바람이 새지 않고 직원 절반이 재택근무를 한다면' } },
	{ line: { en: 'A hundred futures, one over another', ko: '가능한 미래 백 가지를 겹쳐 보면' }, under: { en: `Chance each is needed in the next ${YEARS} years`, ko: `히트펌프마다 앞으로 ${YEARS}년 안에 필요할 확률` } },
	{ line: { en: `To be 99% sure, buy ${NUMBERS.en[PLANNED]}`, ko: `99% 확률로 모자라지 않으려면 ${NUMBERS.ko[PLANNED]} 대` }, under: { en: `Chance each is needed in the next ${YEARS} years`, ko: `히트펌프마다 앞으로 ${YEARS}년 안에 필요할 확률` } },
	{ line: { en: 'Three years of its own meter readings', ko: '이 건물의 3년 치 계량기 기록' } },
	{ line: { en: 'Keep only the futures that fit its record', ko: '기록과 맞는 미래만 남기면' }, under: { en: `Chance each is needed in the next ${YEARS} years`, ko: `히트펌프마다 앞으로 ${YEARS}년 안에 필요할 확률` } },
	{ line: { en: `To be 99% sure, buy ${NUMBERS.en[BOUGHT]}`, ko: `99% 확률로 모자라지 않으려면 ${NUMBERS.ko[BOUGHT]} 대` }, under: { en: 'After three years of its own record', ko: '3년 치 기록을 본 뒤에는' } },
	{ line: { en: 'The money for the other two: seven solar panels', ko: '줄인 두 대 값으로 태양광 패널 일곱 장' } },
	{ line: { en: 'Same budget, and a tenth of the office’s electricity from the sun', ko: '예산은 그대로,|사무 건물 전기의 10분의 1을 햇빛으로' }, under: { en: '2 t less CO₂ a year', ko: '해마다 CO₂도 2톤 줄어든다' } }
];
export const neededSays = (n: number): Text => ({ en: `${n} needed`, ko: `${n}대 필요` });
/** The month of the record as it goes by; once it has, the most it needed. */
export const monthSays = (month: number): Text =>
	month >= TOOK.length
		? { en: `Never more than ${MOST} needed`, ko: `${NUMBERS.ko[MOST]} 대 넘게 필요한 적이 없다` }
		: {
				en: `Year ${Math.floor(month / 12) + 1}, ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month % 12]}`,
				ko: `${Math.floor(month / 12) + 1}년 차 ${(month % 12) + 1}월`
			};
export const panelSays: Text = { en: '5 MWh a year', ko: '해마다 5 MWh 발전' };
/** A share as written. */
export const shareSays = (p: number) => (p > 0.99 ? '>99%' : p < 0.0095 ? '<1%' : `${Math.round(p * 100)}%`);

/** By the still, which holds the roof as it is in the end: how it came to that, in one place. */
export const roofStill: { line: Text; under: Text; foot: Text } = {
	line: { en: `To be 99% sure, buy ${NUMBERS.en[BOUGHT]}, not ${NUMBERS.en[PLANNED]}`, ko: `99% 확률로 모자라지 않으려면|${NUMBERS.ko[PLANNED]} 대가 아니라 ${NUMBERS.ko[BOUGHT]} 대` },
	under: { en: 'That is after three years of its own meter readings', ko: '이 건물의 3년 치 계량기 기록을 보고 내린 결정' },
	foot: {
		en: `The money for the other two buys ${NUMBERS.en[PANELS]} solar panels: 5 MWh and 2 t less CO₂ a year`,
		ko: `줄인 두 대 값으로 태양광 패널 ${NUMBERS.ko[PANELS]} 장:|해마다 5 MWh 발전, CO₂ 2톤 감축`
	}
};

/** The four machines the futures disagree on, as they are read out: the shares are the ones written on the roof. */
const ORDER = { en: ['ninth', 'eighth', 'seventh', 'sixth'], ko: ['아홉 번째', '여덟 번째', '일곱 번째', '여섯 번째'] };
const chances = (share: (n: number, m: number) => number, lang: 'en' | 'ko') => {
	const said = ORDER[lang].map((name, k) => {
		const p = shareSays(share(100, MACHINES - k)).replace('<', lang === 'en' ? 'under ' : '').replace('>', lang === 'en' ? 'over ' : '');
		const least = share(100, MACHINES - k) < 0.0095;
		return lang === 'en' ? `${p} for the ${name}` : `${name}가 ${p}${least ? ' 미만' : ''}`;
	});
	return lang === 'en' ? `${said.slice(0, -1).join(', ')} and ${said.at(-1)}` : said.join(', ');
};
export const roofHeard: Text = {
	en: `Nine heat pumps are due for replacement on one budget. Does this office need nine again? If its windows leak and the sun pours in, it needs ${NUMBERS.en[BEFORE[0]]}; if it is airtight and half the staff stay home, ${NUMBERS.en[BEFORE[1]]}. Across 100 futures, the chance that each heat pump is needed in the next ${YEARS} years is ${chances(before, 'en')}; it is over 99% for each of the other five. To be 99% sure, buy ${NUMBERS.en[PLANNED]}. In three years of its own meter readings the building never needed more than ${NUMBERS.en[MOST]}. Across the futures that fit that record, the chance is ${chances(after, 'en')}, and still over 99% for each of the other five. To be 99% sure, buy ${NUMBERS.en[BOUGHT]}. The money for the other two buys ${NUMBERS.en[PANELS]} solar panels: 5 MWh a year, a tenth of the office’s electricity, and 2 t less CO₂ a year.`,
	ko: `히트펌프 아홉 대를 바꿀 때가 됐다. 예산은 정해져 있다. 이 사무 건물에 이번에도 아홉 대가 필요할까? 창틈으로 바람이 새고 햇볕이 쏟아져 들어온다면 ${NUMBERS.ko[BEFORE[0]]} 대가 필요하고, 바람이 새지 않고 직원 절반이 재택근무를 한다면 ${NUMBERS.ko[BEFORE[1]]} 대가 필요하다. 가능한 미래 백 가지를 겹쳐 보면 히트펌프마다 앞으로 ${YEARS}년 안에 필요할 확률은 ${chances(before, 'ko')}이고, 나머지 다섯 대는 각각 99%가 넘는다. 99% 확률로 모자라지 않으려면 ${NUMBERS.ko[PLANNED]} 대가 있어야 한다. 이 건물의 3년 치 계량기 기록을 보면 ${NUMBERS.ko[MOST]} 대 넘게 필요한 적이 없다. 그 기록과 맞는 미래만 남기면 확률은 ${chances(after, 'ko')}이고, 나머지 다섯 대는 여전히 각각 99%가 넘는다. 이제 99% 확률로 모자라지 않으려면 ${NUMBERS.ko[BOUGHT]} 대면 된다. 줄인 두 대 값으로 태양광 패널 ${NUMBERS.ko[PANELS]} 장을 놓으면 해마다 이 사무 건물이 쓰는 전기의 10분의 1인 5 MWh를 만들고, CO₂도 2톤 줄어든다.`
};
export const roofAlt: Text = {
	en: 'An office roof under cloud with a row of nine heat pumps along its wall. As futures are laid over one another the nearest machines grow faint, each as clear as it is likely to be needed. In the end seven stand there, and seven solar panels lie on the open floor.',
	ko: '구름 낀 하늘 아래 사무 건물 옥상, 난간을 따라 늘어선 히트펌프 아홉 대. 가능한 미래를 겹칠수록 앞쪽 히트펌프는 옅어져, 저마다 필요할 확률만큼만 또렷하게 남는다. 마지막에는 일곱 대가 남고, 빈 바닥에 태양광 패널 일곱 장이 놓인다.'
};
export const roofStillAlt: Text = {
	en: 'An office roof under cloud: seven heat pumps along its wall and seven solar panels on the open floor.',
	ko: '구름 낀 하늘 아래 사무 건물 옥상. 난간을 따라 히트펌프 일곱 대가 늘어서 있고, 빈 바닥에 태양광 패널 일곱 장이 놓여 있다.'
};
export const roofPhotoAlt: Text = { en: 'An office roof under cloud with a row of nine heat pumps along its wall.', ko: '구름 낀 하늘 아래 사무 건물 옥상, 난간을 따라 늘어선 히트펌프 아홉 대.' };

// ---------------------------------------------------------------- the frame

const f = (x: number) => x.toFixed(2);
const frag = `${HEAD}
uniform sampler2D uMask;  // red: the sky
uniform sampler2D uLate;  // the panels on their floor, and under them the sky with its cloud open
uniform vec4 uView;       // the picture's point in the frame's corner (px of it), and how many of its px one of the canvas's is
uniform float uHere[${MACHINES}];
uniform float uMany;
uniform float uFresh;
uniform float uOpen;
uniform float uLaid;
uniform float uTurn;
float haloGate(vec2 q) { return 0.0; }
const vec2 SIZE = vec2(${f(WIDE)}, ${f(HIGH)});
const vec4 STRIP = vec4(${STRIP.map(f).join(', ')});
const vec4 FLOOR = vec4(${FLOOR.map(f).join(', ')});
const float DATA = ${f(STRIP[3] * 2 + FLOOR[3])};
const vec4 GRILLE[${MACHINES}] = vec4[${MACHINES}](${FANS.map((v) => `vec4(${v.slice(0, 4).map(f).join(', ')})`).join(', ')});
const vec4 HUB[${MACHINES}] = vec4[${MACHINES}](${FANS.map((v) => `vec4(${v.slice(4).map(f).join(', ')})`).join(', ')});
// The blades turn behind the grille: its wires, its rim and the hub stand.
vec3 fan(vec3 c, vec2 x, int k) {
	vec2 q = (x - GRILLE[k].xy) / GRILLE[k].zw;
	float r = length(q);
	if (r > 1.0) return c;
	float t = fract((atan(q.y, q.x) - 0.95 * r) / 2.0943951 - uTurn - float(k) * 0.37);
	float blade = smoothstep(0.0, 0.15, t) * smoothstep(0.72, 0.52, t) * (0.35 + 0.65 * (1.0 - t / 0.72));
	float disc = smoothstep(1.0, 0.94, r) * step(1.0, length((x - HUB[k].xy) / (HUB[k].zw + 1.5)));
	float wire = clamp((dot(c, vec3(0.3333)) - 0.105) / 0.15, 0.0, 1.0);
	return c + (blade * 0.2 - 0.028) * (1.0 - wire) * disc * vec3(0.98, 1.0, 1.04);
}
// What the data says of a point of the strip: which machine (or panel) it belongs to, and how much of it that is.
vec2 mark(vec2 p) {
	return vec2(floor(texelFetch(uData, ivec2(p * vec2(textureSize(uData, 0))), 0).r * 255.0 / 24.0 + 0.5), texture(uData, p).g);
}
// The machines over the roof without them, each by its own amount; and the new ones in their places.
vec3 row(vec3 c, vec2 x) {
	vec2 q = (x - STRIP.xy) / STRIP.zw;
	if (q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.002 || q.y >= 0.998) return c;
	vec2 d = vec2(q.x, q.y * STRIP.w / DATA);
	if (uFresh < 1.0) {
		vec2 m = mark(d);
		int k = int(m.x) - 1;
		if (k >= 0 && m.y * uHere[k] > 0.002) c = mix(c, fan(texture(uFront, vec2(q.x, q.y * 0.5)).rgb, x, k), m.y * uHere[k]);
	}
	if (uFresh > 0.0) {
		float much = texture(uData, d + vec2(0.0, STRIP.w / DATA)).g * uFresh;
		if (much > 0.002) {
			vec3 n = texture(uFront, vec2(q.x, 0.5 + q.y * 0.5)).rgb * 0.93;
			for (int k = ${MACHINES - BOUGHT}; k < ${MACHINES}; k++) n = fan(n, x, k);
			c = mix(c, n, much);
		}
	}
	return c;
}
// The panels, laid one after another; the one being laid comes down onto its place.
vec3 laid(vec3 c, vec2 x) {
	vec2 q = (x - FLOOR.xy) / FLOOR.zw;
	if (q.x <= 0.0 || q.x >= 1.0 || q.y <= -0.1 || q.y >= 0.998) return c;
	float whole = floor(uLaid);
	float part = uLaid - whole;
	vec2 at = vec2(FLOOR.z / STRIP.z, FLOOR.w / DATA);
	vec2 from = vec2(0.0, 2.0 * STRIP.w / DATA);
	vec2 sheet = vec2(1.0, FLOOR.w / (FLOOR.w + ${f(OPENED)}));
	if (q.y > 0.0) {
		vec2 m = mark(from + q * at);
		if (m.x <= whole) c = mix(c, texture(uLate, q * sheet).rgb, m.y);
	}
	if (part > 0.0) {
		float up = 1.0 - part;
		vec2 p = q + vec2(0.0, up * up * 34.0 / FLOOR.w);
		if (p.y > 0.0 && p.y < 0.998) {
			vec2 m = mark(from + p * at);
			if (m.x == whole + 1.0) c = mix(c, texture(uLate, p * sheet).rgb, m.y * smoothstep(0.0, 0.55, part));
		}
	}
	return c;
}
// How much lighter the town stands once the cloud is open.
const vec3 LIT = vec3(1.22, 1.23, 1.22);
// The open sky: its picture lies under the panels' own.
vec3 opened(vec2 q) {
	float top = (FLOOR.w + 1.0) / (FLOOR.w + ${f(OPENED)});
	return texture(uLate, vec2(q.x, mix(top, 1.0, clamp(q.y, 0.004, 0.998)))).rgb;
}
// A sky goes on above the top of its picture: first the same turned down again, and over that the same cloud turned about
// and drawn larger, as cloud overhead is, so that neither is seen to be the other.
vec2 about(vec2 q, float large) { return vec2(0.5 - (q.x - 0.5) / large, -q.y / large); }
// The sky at a point of the picture, or above it: as it was, or with its cloud open.
vec3 cloud(vec2 p) {
	vec3 c = texture(uBase, vec2(p.x, abs(p.y))).rgb;
	if (p.y < 0.0) c = mix(c, texture(uBase, about(p, 1.7)).rgb, smoothstep(0.0, 0.13, -p.y));
	if (uOpen <= 0.0) return c;
	// (drawn down toward the roofs, so that its gap is in every frame)
	vec2 q = vec2(p.x, 1.0 - (1.0 - p.y * SIZE.y / 915.0) * 1.45);
	vec3 late = opened(vec2(q.x, abs(q.y)));
	if (q.y < 0.0) late = mix(late, opened(about(q, 2.6)), smoothstep(0.0, 0.3, -q.y));
	// (behind the roofs it is the picture's own, in the town's light: no edge of another sky about them)
	return mix(c, mix(late * vec3(1.32, 1.33, 1.31), c * LIT, smoothstep(0.27, 0.355, p.y)), uOpen);
}
vec3 skyAt(vec2 p) {
	vec3 c = texture(uBase, p).rgb;
	float m = texture(uMask, p).r;
	if (m < 0.01) return c;
	float v = (0.0004 + 0.0052 * pow(clamp(1.0 - p.y / 0.32, 0.0, 1.0), 0.8)) * 15.0;
	vec3 s = vec3(0.0);
	for (int i = 0; i < 2; i++) {
		float f = fract(uTime / 15.0 + 0.5 * float(i));
		vec2 q = vec2(p.x - v * (f - 0.5), p.y);
		s += (1.0 - abs(2.0 * f - 1.0)) * mix(c, cloud(q), texture(uMask, q).r);
	}
	return mix(c, s, m);
}
void main() {
	vec2 x = uView.xy + vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) * uView.z;
	vec3 bare = skyAt(x / SIZE);
	// Many futures on one film: every exposure fell a little beside the last.
	vec2 off = vec2(3.4, -1.1) * uMany;
	vec3 c = row(bare, x);
	if (uMany > 0.0) c = 0.46 * c + 0.3 * row(bare, x + off) + 0.24 * row(bare, x - off * 0.8);
	if (uLaid > 0.0) c = laid(c, x);
	// (the light of the open sky, on all that is under it)
	c *= mix(vec3(1.0), mix(LIT, vec3(1.27, 1.23, 1.12), smoothstep(0.42, 0.5, x.y / SIZE.y)), uOpen * (1.0 - texture(uMask, x / SIZE).r));
	c += (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.008;
	o = vec4(c, 1.0);
}`;

/** `stage`: before the canvas draws nothing is written yet (`wait`), then what the frame shows (`live`), and by the still
 *  what came of it (`still`). */
export type Stage = 'wait' | 'live' | 'still';
const reading = (lang: 'en' | 'ko', stage: Stage): Reading => ({ title: roofHeard[lang], rows: [], chart: { kind: 'roof', stage } });

const create = (gl: WebGL2RenderingContext, prog: WebGLProgram): Run => {
	const words = { blankWhenLost: true, stillReading: (lang: 'en' | 'ko') => reading(lang, 'still') };
	if (gl === noGL) return { ...words, frame() {}, reading: (lang) => reading(lang, 'wait') };
	const u = U(gl, prog);
	const state = roofAt(0);
	const upright = matchMedia(UPRIGHT);
	/** How far it was told when the picture was last placed in the frame. */
	let at = 0;
	const place = () => {
		const ratio = Math.min(devicePixelRatio || 1, 2);
		const [x, y, s] = viewOf(gl.canvas.width / ratio, gl.canvas.height / ratio, upright.matches, at);
		gl.uniform4f(u('uView'), x, y, 1 / (s * ratio), 0);
	};
	return {
		...words,
		resized: place,
		frame(t, _dt, _clip, _filmed, _read, told = 0) {
			roofAt(told, state);
			at = told;
			place();
			gl.uniform1fv(u('uHere'), state.here);
			gl.uniform1f(u('uMany'), state.many);
			gl.uniform1f(u('uFresh'), state.fresh);
			gl.uniform1f(u('uOpen'), state.open);
			gl.uniform1f(u('uLaid'), state.panels);
			// (a third of a turn is one blade to the next: a turn takes two seconds)
			gl.uniform1f(u('uTurn'), (t * 1.5) % 1);
			now_ = state;
			for (const see of watchers) see(state);
		},
		reading: (lang) => reading(lang, 'live')
	};
};

/** The still and the photograph hold the whole row to its last machine; a window that shows less than so much of their
 *  width shows their middle, where the machines that stay are. */
const NARROW = 0.7;
const FOCUS = [0.371, 0.5] as const;

let version: Scene | null = null;
/** The frame's version, over the frame as it is (`now`: its colour stays the area's). */
export const probRoof = (now: Scene): Scene =>
	(version ??= {
		stem: 'own/prob-roof',
		more: { uMask: 'm.png', uLate: 'e.webp' },
		silent: true,
		frag,
		focus: [FOCUS[0], 0.5],
		focusIn: (share) => [FOCUS[+(share < NARROW)], 0.5],
		upright: [0, 0, 1, 1],
		// (the door shows what lies under the sky that is carried on)
		doorFoot: { high: 1.355, at: 0.631 },
		ink: now.ink,
		film: { box: [0, 0, 1, 1], matte: 0 },
		create
	});

/** The frame's pictures, named before the first paint where the address asks for this version. */
export const roofEarly = () =>
	`<script>(function(){var q=new URLSearchParams(location.search);if(q.get('prob')!=='b'||q.get('by')!=='scroll'||!/${ROOT.replaceAll('/', '\\/')}(ko\\/)?$/.test(location.pathname)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var f=${JSON.stringify(media('prob'))},t=${JSON.stringify(media('own/prob-roof'))},n=document.currentScript.parentNode,s=n.querySelectorAll('img');n.parentNode.setAttribute('data-roof','');if(!matchMedia('${UPRIGHT}').matches)n.style.setProperty('--fx',innerWidth/innerHeight<${((NARROW * 16) / 9).toFixed(3)}?'${FOCUS[1] * 100}%':'${FOCUS[0] * 100}%'),n.style.setProperty('--fy','50%');for(var i=0;i<s.length;i++){var a=s[i].getAttribute('src');if(a&&a.indexOf(f)===0)s[i].setAttribute('src',t+a.slice(f.length))}})()</script>`;

// Scroll to pose. The stage is pinned for LEN screens: the old block begins to open by itself as the
// page arrives, the scroll opens it the rest of the way, it holds, and then six groups of the course
// each take one layer of the opened drawing. A pose is where every group
// of the model sits, which of them are there at all, which are set back, and where the camera is.
import { pr, type P3 } from './kit.js';
import { D, HERO, L, PAR, TZ, fz } from './model.js';

export const OPEN0 = 0.08;
export const OPEN1 = 1.3;
export const STEP0 = 1.7;
/** How far the block opens by itself before any scroll. */
const AJAR = 0.42;
export const STEP = 0.7;
export const STEPS = 6;
export const END = STEP0 + STEP * STEPS;
/** Screens of scroll the stage stays pinned for. */
export const LEN = END + 0.4;

export type Cam = [cx: number, cy: number, s: number];
export type Pose = {
	cam: Cam;
	/** Where each group is, in metres from its place. */
	off: Record<string, P3>;
	/** How much of each group is there, 0 to 1. */
	op: Record<string, number>;
	/** The step of the course the scroll is in; -1 before the course. */
	step: number;
	/** The step whose groups stand out; -1 when nothing is set back. */
	focus: number;
	/** Whether the drawing has come to rest in its step, so its words can show. */
	rest: boolean;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Move = { axis: 0 | 1 | 2; far: number; wait: number; isNew?: boolean };
/** How far each group travels when the block opens, and how long it waits before it leaves. */
const MOVES: Record<string, Move> = {
	'f-bl': { axis: 1, far: 9.4, wait: 0, isNew: true },
	'f-fin': { axis: 1, far: 8.3, wait: 0.05, isNew: true },
	'f-wrb': { axis: 1, far: 6.7, wait: 0.1, isNew: true },
	'f-win': { axis: 1, far: 5.1, wait: 0.15, isNew: true },
	'f-ins': { axis: 1, far: 3.4, wait: 0.2, isNew: true },
	'f-air': { axis: 1, far: 1.7, wait: 0.25, isNew: true },
	'e-fin': { axis: 0, far: 3.6, wait: 0.08, isNew: true },
	'e-win': { axis: 0, far: 2.5, wait: 0.16, isNew: true },
	'e-ins': { axis: 0, far: 1.4, wait: 0.24, isNew: true },
	'r-pv': { axis: 2, far: 7.2, wait: 0.04, isNew: true },
	'r-hp': { axis: 2, far: 7.2, wait: 0.04, isNew: true },
	'r-wp': { axis: 2, far: 5.6, wait: 0.1, isNew: true },
	'r-ins': { axis: 2, far: 4.4, wait: 0.16, isNew: true },
	up: { axis: 2, far: 3.0, wait: 0.22 },
	'up-skin': { axis: 2, far: 3.0, wait: 0.22 },
	'up-cut': { axis: 2, far: 3.0, wait: 0.22 },
	'old-top': { axis: 2, far: 3.0, wait: 0.22 }
};
const TRAVEL = 0.62;
const LID = 7.2;

/** The parts of the one window, and how far in front of the outermost layer each of them stands. */
const WINDOW: [string, number][] = [
	['w-fi', 0],
	['w-tb', 0.75],
	['w-fo', 1.5],
	['w-g1', 2.6],
	['w-s1', 3.4],
	['w-g2', 4.2],
	['w-s2', 5.0],
	['w-g3', 5.8],
	['w-bl', 7.0]
];
const WINDOW_AT = 10.6;
const OLD = ['old-win', 'old-att', 'old-top'];
export const GROUPS = ['ground', 'int', 'shell', 'poche', 'old-win', 'old-att', 'sys', 'up', 'r-ins', 'r-wp', 'r-hp', 'r-pv', 'up-skin', 'up-cut', 'old-top', 'e-ins', 'e-win', 'e-fin', 'f-air', 'f-ins', 'f-win', 'f-wrb', 'f-fin', 'f-bl', 'dims', ...WINDOW.map(([id]) => id)];

/** The groups that stand out in each step; the rest of the drawing is set back. */
export const FOCUS: string[][] = [
	['ground', 'int', 'shell', 'poche', 'old-win', 'old-att', 'old-top', 'up', 'up-skin', 'up-cut', 'dims'],
	['f-air', 'f-ins', 'f-wrb', 'f-fin', 'e-ins', 'e-fin', 'r-ins', 'r-wp'],
	WINDOW.map(([id]) => id),
	['sys', 'r-hp'],
	['r-pv'],
	GROUPS
];

const CAM_OLD: Cam = [30, -8, 2.95];
const CAM_OPEN: Cam = [2, -2, 2.6];
const CAM_OPEN_NARROW: Cam = [-8, 0, 2.3];
const heroAt = pr([(HERO.u0 + HERO.u1) / 2, D + WINDOW_AT + 3.4, (HERO.v0 + HERO.v1) / 2]);
const CAMS: Cam[] = [
	[26, -8, 3.05],
	[-26, 6, 3.5],
	[heroAt[0] - 9, heroAt[1] - 1, 8.4],
	[44, -100, 3.9],
	[46, -150, 4.2],
	[30, -8, 2.95]
];
/** The same six on a narrow sheet, where the drawing is small and has to come closer. */
const CAMS_NARROW: Cam[] = [
	[46, 66, 5.2],
	[-66, 0, 3.7],
	[heroAt[0] - 3, heroAt[1] - 2, 7.2],
	[66, -102, 3.3],
	[50, -150, 4.0],
	[30, -8, 2.95]
];

const camMix = (a: Cam, b: Cam, t: number): Cam => {
	// zoom along the exponent, so a change of scale reads as one steady move
	const s = Math.exp(mix(Math.log(a[2]), Math.log(b[2]), t));
	const k = a[2] === b[2] ? t : (1 / a[2] - 1 / s) / (1 / a[2] - 1 / b[2]);
	return [mix(a[0], b[0], k), mix(a[1], b[1], k), s];
};

const vec = (axis: number, m: number): P3 => [axis === 0 ? m : 0, axis === 1 ? m : 0, axis === 2 ? m : 0];

/**
 * The pose at `v` screens of scroll into the stage. `snap` gives the still states only, `narrow` is
 * a phone's sheet, and `intro` runs from 0 to 1 as the block opens ajar on arrival.
 */
export const poseAt = (v: number, snap = false, narrow = false, intro = 1): Pose => {
	const off: Record<string, P3> = {};
	const op: Record<string, number> = {};
	for (const id of GROUPS) {
		off[id] = [0, 0, 0];
		op[id] = 1;
	}

	// 0 … 1: how far the block has opened
	const ajar = AJAR * intro;
	let open = ajar + (1 - ajar) * clamp((v - OPEN0) / (OPEN1 - OPEN0));
	// the step, and how far the drawing has turned from the one before to this one
	let step = v < STEP0 ? -1 : Math.min(STEPS - 1, Math.floor((v - STEP0) / STEP));
	let turn = step < 0 ? 0 : ease(clamp((v - STEP0 - step * STEP) / (STEP * 0.42)));
	if (snap) {
		open = 1;
		turn = 1;
	}
	// the last step puts the block back together
	const shut = step === STEPS - 1 ? turn : 0;

	// the first step reads the old block alone: what will be added steps aside for it
	const aside = step === 0 ? turn : step === 1 ? 1 - turn : 0;
	// from the fourth step on the roof is one lid again, held high over the open top storey
	const lid = step === 3 ? turn : step > 3 ? 1 : 0;
	for (const [id, m] of Object.entries(MOVES)) {
		const t = ease(clamp((open - m.wait) / TRAVEL)) * (1 - shut);
		off[id] = vec(m.axis, (m.axis === 2 ? mix(m.far, LID, lid) : m.far) * t);
		if (m.isNew) op[id] = Math.max(clamp((open - m.wait) / 0.07), shut ? 1 : 0) * (1 - clamp(aside * 1.5));
	}

	// what the retrofit takes away leaves as the second step begins
	const gone = step < 1 ? 0 : step === 1 ? turn : 1;
	for (const id of OLD) {
		op[id] = 1 - clamp(gone * 1.6);
		if (id !== 'old-top') off[id] = [0, 1.1 * gone, 0];
		else off[id] = [0, 0, off.up[2] + 1.6 * gone];
	}

	// the measures belong to the first step
	op.dims = step === 0 ? turn : step === 1 ? 1 - clamp(turn * 2.5) : 0;

	// the one window comes apart in the third step
	const apart = step === 2 ? turn : step === 3 ? 1 - turn : 0;
	const there = step === 2 ? clamp(turn * 4) : step === 3 ? clamp((1 - turn) * 4 - 0) : 0;
	for (const [id, d] of WINDOW) {
		off[id] = [0, mix(MOVES['f-win'].far, WINDOW_AT + d, ease(apart)), 0];
		op[id] = there;
	}

	let cam: Cam;
	const opened = narrow ? CAM_OPEN_NARROW : CAM_OPEN;
	if (step < 0) cam = camMix(CAM_OLD, opened, ease(clamp((open - 0.02) / 0.9)));
	else {
		const cams = narrow ? CAMS_NARROW : CAMS;
		cam = camMix(step === 0 ? opened : cams[step - 1], cams[step], turn);
	}

	return { cam, off, op, step, focus: step >= 0 && turn < 0.5 ? step - 1 : step, rest: step >= 0 && turn > 0.9 };
};

export const shift = (o: P3) => pr(o);

/** A word on the drawing: what it names, the group it rides on, and the place it points at. */
export type Tag = { step: number; text: string; on: string; at: P3; side: 'l' | 'r' | 't' | 'b'; narrow?: 'l' | 'r' };
const top = (x: number, y: number): P3 => [x, y, TZ];
export const TAGS: Tag[] = [
	{ step: 0, text: '벽돌 벽', on: 'shell', at: [L, 6.4, 0.2], side: 'b' },
	{ step: 0, text: '미서기창', on: 'old-win', at: [L, 4.0, fz(0) + 0.9], side: 'b' },
	{ step: 0, text: '옥상 물탱크', on: 'old-top', at: [1.5, 5.3, TZ + 1.9], side: 't' },
	{ step: 1, text: '기밀층', on: 'f-air', at: top(0, D), side: 't', narrow: 'l' },
	{ step: 1, text: '외단열', on: 'f-ins', at: top(0, D + 0.1), side: 't', narrow: 'l' },
	{ step: 1, text: '투습방수층', on: 'f-wrb', at: top(0, D + 0.2), side: 't', narrow: 'l' },
	{ step: 1, text: '외장 마감', on: 'f-fin', at: top(0, D + 0.26), side: 't', narrow: 'l' },
	{ step: 1, text: '옥상 단열', on: 'r-ins', at: [L - 0.2, 0.2, PAR - 0.7], side: 'r' },
	{ step: 2, text: '열교 차단재', on: 'w-tb', at: [HERO.u0, D + 0.08, HERO.v1], side: 't' },
	{ step: 2, text: '유리 세 겹', on: 'w-g2', at: [HERO.u0 + 0.06, D + 0.07, HERO.v1 - 0.06], side: 't' },
	{ step: 2, text: '단열 간봉', on: 'w-s2', at: [HERO.u1 - 0.06, D + 0.09, HERO.v0 + 0.06], side: 'b' },
	{ step: 2, text: '바깥 차양', on: 'w-bl', at: [HERO.u0, D + 0.27, HERO.v1], side: 't' },
	{ step: 3, text: '열회수 환기장치', on: 'sys', at: [13.9, 0.55, 9.98], side: 'r' },
	{ step: 3, text: '급기 덕트', on: 'sys', at: [5.78, 5.95, 9.86], side: 'b' },
	{ step: 3, text: '히트펌프', on: 'r-hp', at: [4.3, 0.7, PAR + 0.85], side: 't' },
	{ step: 4, text: '태양광 패널', on: 'r-pv', at: [14.2, 1.3, PAR + 0.4], side: 'r' }
];

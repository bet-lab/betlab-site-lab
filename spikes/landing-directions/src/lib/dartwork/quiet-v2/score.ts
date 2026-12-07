// The score: which shape the cloud has at which point of the page, where on the page it sits,
// and how one shape passes into the next.
import type { FormId } from './forms.js';

export type SlotName = 'hero' | 'field' | 'path' | 'reach';

export type KeyDef = {
	form: FormId;
	/** Which key of the form (a form that changes while it is on screen has two). */
	sub: 0 | 1;
	/** The element whose box the shape is fitted into. */
	slot: SlotName;
	fit: number;
	/** Turn about the form's own vertical: base + amp·sin(rate·t) + spin·t, radians. */
	yaw: { base: number; amp: number; rate: number; spin: number };
	/** Tip toward the viewer, radians. */
	pitch: number;
	/** Drift of loose dots, packets per line, packet speed, packet depth. */
	live: [number, number, number, number];
	gain: number;
	/** Dot diameter at the focus plane, CSS px. */
	core: number;
};

const still = { base: 0, amp: 0, rate: 0, spin: 0 };

export const KEYS: KeyDef[] = [
	// 0 — a problem that has no form yet
	{ form: 'cloud', sub: 0, slot: 'hero', fit: 1, yaw: { base: 0, amp: 0.1, rate: 0.13, spin: 0 }, pitch: 0, live: [0.05, 3, 0.05, 0.5], gain: 0.62, core: 1.25 },
	// 1, 2 — Bayesian inference: the posterior narrows
	{ form: 'bayes', sub: 0, slot: 'field', fit: 0.9, yaw: { base: -0.42, amp: 0.16, rate: 0.17, spin: 0 }, pitch: 0.5, live: [0.012, 2, 0.06, 0.35], gain: 0.42, core: 1.2 },
	{ form: 'bayes', sub: 1, slot: 'field', fit: 0.9, yaw: { base: -0.42, amp: 0.16, rate: 0.17, spin: 0 }, pitch: 0.5, live: [0.012, 2, 0.06, 0.35], gain: 0.42, core: 1.2 },
	// 3, 4 — Machine learning: the target domain lands on the source clusters
	{ form: 'ml', sub: 0, slot: 'field', fit: 1, yaw: { base: 0.2, amp: 0.3, rate: 0.14, spin: 0 }, pitch: 0.14, live: [0.02, 1, 0.05, 0.2], gain: 0.44, core: 1.25 },
	{ form: 'ml', sub: 1, slot: 'field', fit: 1, yaw: { base: 0.2, amp: 0.3, rate: 0.14, spin: 0 }, pitch: 0.14, live: [0.014, 1, 0.05, 0.2], gain: 0.46, core: 1.25 },
	// 5, 6 — Molecular chemistry: the diamondoid, then the lattice it is cut from
	{ form: 'chem', sub: 0, slot: 'field', fit: 1, yaw: { base: 0.3, amp: 0, rate: 0, spin: 0.085 }, pitch: 0.2, live: [0, 1, 0, 0], gain: 0.3, core: 1.15 },
	{ form: 'chem', sub: 1, slot: 'field', fit: 1, yaw: { base: 0.3, amp: 0, rate: 0, spin: 0.085 }, pitch: 0.2, live: [0, 1, 0, 0], gain: 0.5, core: 1.15 },
	// 7, 8 — Energy systems: flow through a tube bank, heat leaving the walls
	{ form: 'energy', sub: 0, slot: 'field', fit: 1, yaw: { base: -0.34, amp: 0.1, rate: 0.16, spin: 0 }, pitch: 0.24, live: [0.01, 4, 0.22, 0.6], gain: 0.5, core: 1.2 },
	{ form: 'energy', sub: 1, slot: 'field', fit: 1, yaw: { base: -0.34, amp: 0.1, rate: 0.16, spin: 0 }, pitch: 0.24, live: [0.01, 4, 0.22, 0.6], gain: 0.5, core: 1.2 },
	// 9, 10 — Numerical simulation: the L-shaped domain, coarse, then refined and lifted
	{ form: 'mesh', sub: 0, slot: 'field', fit: 0.88, yaw: { base: 0.62, amp: 0.14, rate: 0.15, spin: 0 }, pitch: 0.5, live: [0, 1, 0, 0], gain: 0.34, core: 1.15 },
	{ form: 'mesh', sub: 1, slot: 'field', fit: 0.88, yaw: { base: 0.62, amp: 0.14, rate: 0.15, spin: 0 }, pitch: 0.5, live: [0, 1, 0, 0], gain: 0.5, core: 1.15 },
	// 11 — the way the work goes
	{ form: 'path', sub: 0, slot: 'path', fit: 1, yaw: still, pitch: 0, live: [0.03, 5, 0.3, 0.6], gain: 0.5, core: 1.2 },
	// 12 — the next problem
	{ form: 'reach', sub: 0, slot: 'reach', fit: 1, yaw: { base: 0, amp: 0.12, rate: 0.12, spin: 0 }, pitch: 0, live: [0.05, 3, 0.05, 0.5], gain: 0.46, core: 1.25 }
];

export type SegDef = {
	/** Scroll length in screens (segments inside the pinned stage only). */
	span: number;
	/** How far apart in time the first and last dots leave (0: together). */
	spread: number;
	/** How far dots are carried off the straight way, in local units. */
	carry: number;
	/** 1: the change crosses the form from left to right. 0: no order. */
	sweep: number;
};

const cross = (span: number): SegDef => ({ span, spread: 3, carry: 0.16, sweep: 1 });
const within = (span: number): SegDef => ({ span, spread: 0.25, carry: 0, sweep: 0 });

/** Segment i runs from key i to key i + 1. */
export const SEGS: SegDef[] = [
	cross(0.36),
	within(0.24),
	cross(0.34),
	within(0.24),
	cross(0.34),
	within(0.24),
	cross(0.34),
	within(0.24),
	cross(0.34),
	within(0.26),
	// after the stage the scroll length comes from where the next slot is on the page
	{ span: 0, spread: 2.4, carry: 0.14, sweep: 1 },
	{ span: 0, spread: 2.4, carry: 0.14, sweep: 1 }
];

/** Keys 0..STAGE_LAST are played while the stage is pinned. */
export const STAGE_LAST = 10;
export const HOLD_START = 0.05;
export const HOLD_END = 0.1;
/** Scroll length of the pinned stage, in screens. */
export const STAGE_SCREENS =
	HOLD_START + SEGS.slice(0, STAGE_LAST).reduce((s, x) => s + x.span, 0) + HOLD_END;

/** Where in the viewport (fraction of its height) a slot's centre is when its shape is complete. */
export const ARRIVE: Partial<Record<SlotName, number>> = { path: 0.62, reach: 0.52 };

export type Stop = { y: number; g: number };

/**
 * Scroll position → place in the score. `after` lists, for the keys behind the stage, the
 * document y of the centre of their slot.
 */
export function buildStops(
	top: number,
	vh: number,
	maxScroll: number,
	after: { key: number; centre: number; arrive: number }[]
): Stop[] {
	const stops: Stop[] = [{ y: top + HOLD_START * vh, g: 0 }];
	let y = top + HOLD_START * vh;
	for (let i = 0; i < STAGE_LAST; i++) {
		y += SEGS[i].span * vh;
		stops.push({ y, g: i + 1 });
	}
	const unpin = top + STAGE_SCREENS * vh;
	let prev = Math.max(y + 0.02 * vh, unpin - 0.04 * vh);
	for (const k of after) {
		let full = Math.min(k.centre - k.arrive * vh, maxScroll - 2);
		const start = Math.max(prev, full - 0.62 * vh);
		if (full < start + 0.2 * vh) full = Math.min(start + 0.2 * vh, Math.max(start + 1, maxScroll));
		stops.push({ y: start, g: k.key - 1 }, { y: full, g: k.key });
		prev = full + 0.06 * vh;
	}
	return stops;
}

export function scoreAt(stops: Stop[], y: number): number {
	if (y <= stops[0].y) return stops[0].g;
	for (let i = 1; i < stops.length; i++) {
		const a = stops[i - 1];
		const b = stops[i];
		if (y <= b.y) return b.y > a.y ? a.g + ((b.g - a.g) * (y - a.y)) / (b.y - a.y) : b.g;
	}
	return stops[stops.length - 1].g;
}

/** Which of the five fields the score is in (−1 before the first). */
export function fieldAt(g: number): number {
	if (g < 0.5) return -1;
	return Math.min(4, Math.floor((g - 0.5) / 2));
}

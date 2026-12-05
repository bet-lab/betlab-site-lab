// Draft (throwaway spike): a spec page for the board — per study, what it is made of (type, colour,
// layout, motion, effects, technique), with every technique named by the term designers and motion
// people use, so the owner and the assistant can point at the same thing by the same name.

export type TermGroup =
	| 'scroll'
	| 'transition'
	| 'timing'
	| 'draw'
	| 'type'
	| 'image'
	| 'particle'
	| 'camera'
	| 'tech';

export const groupKo: Record<TermGroup, string> = {
	scroll: '스크롤 연출',
	transition: '장면 전환',
	timing: '타이밍·시퀀스',
	draw: '선·주석',
	type: '글자 모션',
	image: '이미지 효과',
	particle: '입자·생성',
	camera: '카메라',
	tech: '구현 기술'
};

export type Term = {
	/** Stable id, kebab-case. */
	id: string;
	/** The name designers and motion people use (usually English). */
	en: string;
	/** Korean name to say aloud. */
	ko: string;
	/** Other names, including what earlier notes called it. */
	aka?: string[];
	group: TermGroup;
	/** One or two Korean sentences: what you see on screen. */
	def: string;
	/** Terms that are easy to mix up with this one. */
	vs?: string[];
	/** Key of a looping demo (see Demo.svelte), when there is one. */
	demo?: string;
};

export type FontSpec = {
	family: string;
	/** Weights used, e.g. "300–500" or "400·500". */
	weights: string;
	/** Variable axes used beyond weight, e.g. "wdth 82". */
	axes?: string;
	/** What the face is used for on the page. */
	role: string;
	/** CSS font-family to render the specimen with (must be loaded by the page). */
	css: string;
	/** font-variation-settings for the specimen, when the axes matter. */
	fvs?: string;
};

export type ColorSpec = { hex: string; name: string; role: string };

/** One step of the page's motion, in scroll order. */
export type SequenceStep = {
	/** Board element number this step belongs to, when there is one. */
	n?: number;
	/** Scroll range in viewport heights at 1440×900. */
	span?: [number, number];
	/** Korean: what happens, using the terms' names. */
	what: string;
	terms: string[];
};

/**
 * Where a clip of the study shows a technique: hold at `at`, or scroll from `at` to `to` (screens
 * at 1440×900). The spec page records the clip itself (scripts/specs-clips.mjs), so it outlives
 * the study page.
 */
export type ClipAt = {
	at: number;
	to?: number;
	/** Where on the 1440×900 frame the technique shows, as fractions [x, y, w, h]. */
	area?: [number, number, number, number];
};

export type Technique = { what: string; terms: string[]; clip?: ClipAt };

export type StudySpec = {
	study: string;
	/** The design language in one Korean line. */
	oneLine: string;
	fonts: FontSpec[];
	colors: ColorSpec[];
	layout: Technique[];
	sequence: SequenceStep[];
	effects: Technique[];
	tech: Technique[];
	/** Role rules the study keeps ("the accent only on the focus ring"). */
	rules: string[];
};

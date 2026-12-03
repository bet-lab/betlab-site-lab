import type { Cover } from './geom.js';
import type { Mode } from './shader.js';

export type Photo = { src: string; small: string; aspect: number; alt: string };

/** what a scene asks of one lens at scroll time T (screens) */
export type LensPlan = {
	u: number;
	v: number;
	/** radius in css px */
	r: number;
	/** 0 closed .. 1 open */
	open: number;
	/** this lens follows a mouse pointer while it moves */
	follow?: boolean;
};

/** time: seconds (frozen at 0 under reduced motion); age: seconds since the photo appeared */
export type PlanCtx = { w: number; h: number; mobile: boolean; time: number; age: number };

export type Planner = (T: number, ctx: PlanCtx) => LensPlan[];

export type LensView = { x: number; y: number; r: number; open: number };

export type View = {
	T: number;
	/** seconds, for steady motion (signals); frozen under reduced motion */
	time: number;
	w: number;
	h: number;
	mobile: boolean;
	cover: Cover;
	lenses: LensView[];
	/** a pointer is steering lens 0 */
	steering: boolean;
	ready: boolean;
	gl: boolean;
};

export type Focus = { u: number; v: number };

export type SceneConfig = {
	photo: Photo;
	mode: Mode;
	focus: Focus;
	focusMobile?: Focus;
	plan: Planner;
	/** scroll time used for the still frame (reduced motion) */
	still: number;
	/** photo brightness outside lenses */
	dim?: number;
};

// The contract between a figure (what the dots become) and the dot stage (how they get there).
import type { Pt, Rect } from './geom.js';

/** A path dots can ride. `hw` is the half width the offsets scale by, `q` a 0..1 "quality" for the colour ramp. */
export type GpuPath = { pts: Pt[]; hw?: number | number[]; q?: number | number[] };

/** One dot of the photo, before it leaves. */
export type DotIn = {
	x: number;
	y: number;
	/** graded photo colour, 0..1 */
	c: [number, number, number];
	lum: number;
	/** warm minus cool, roughly -1..1 */
	warm: number;
	r: [number, number, number, number];
	/** local detail 0..1 (luminance gradient between neighbouring cells) */
	edge: number;
};

/** Where a dot goes. Either rides path `path` (from fraction `s`, offset `off` × half width, `speed` fractions/s)
 *  or settles at (x, y) when path < 0. */
export type DotOut = {
	path: number;
	s: number;
	off: number;
	speed: number;
	x: number;
	y: number;
	/** final diameter in CSS px */
	size: number;
	color: [number, number, number];
	alpha: number;
	/** colour comes from the ramp at the path's q instead of `color` */
	ramp?: boolean;
	/** extra departure delay, 0..~0.6 of the morph */
	delay?: number;
};

export type Stroke = {
	pts: Pt[];
	/** class on the SVG path: 'ink' | 'thin' | 'accent' | 'cream' | 'faint' | 'dash' ... */
	cls: string;
	/** progress window over which the line draws itself */
	from: number;
	to: number;
	close?: boolean;
};

export type Mark = {
	x: number;
	y: number;
	text: string;
	anchor?: 'start' | 'middle' | 'end';
	cls?: string;
	/** progress at which the label fades in */
	at: number;
};

export type Figure = {
	/** where the photo sits on the stage (CSS px) */
	photo: Rect;
	/** focal point of the photo, as fractions of the image */
	focus: { u: number; v: number };
	/** corner radius of the photo frame */
	radius: number;
	/** jittered grid cell (CSS px) and dot size multiplier */
	cell: number;
	dot: number;
	paths: GpuPath[];
	strokes: Stroke[];
	marks: Mark[];
	/** v4: position jitter within a cell (S1: 0.95), brightness jitter (S1: 0.14) */
	jitter?: number;
	toneJitter?: number;
	/** v4: dot diameter in CSS px per dot (S1: 3–8 px × dot) */
	sizeOf?: (d: DotIn, r: number) => number;
	/** v4: the blurred photo under the dots — blur scale (S1: 20 cells) and brightness */
	underlay?: { blur: number; dim?: number };
	/** direction the photo comes apart in (dots at the front of it leave first) */
	sweep?: [number, number];
	/** three-stop colour ramp for `ramp` dots, low q -> high q */
	ramp?: [string, string, string];
	assign(dots: DotIn[]): DotOut[];
};

export type FigureBuilder = (w: number, h: number) => Figure;

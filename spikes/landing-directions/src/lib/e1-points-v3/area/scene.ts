// What a scene of an area page is: dots of light over the whole width of the window, one thing the reader
// sets, and the words that stand in it.
import { Flock, Ink } from './ink.js';
import { clamp } from './math.js';
import { Stipple } from './stipple.js';

/** A word standing in the picture, at a place of its own (px). */
export type Label = {
	key: string;
	x: number;
	y: number;
	/** which of the scene's words it shows (its words-….ts) */
	text: string;
	/** what it says as it stands, where that is a number that needs no words */
	says?: string;
	/** its side at x: it starts there, stands around it, or ends there */
	at?: 'start' | 'middle' | 'end';
	/** the widest it may be, px */
	w?: number;
	kind?: 'name' | 'value' | 'mark' | 'big' | 'mid';
	tone?: 'warm' | 'cold' | 'pale' | 'red' | 'quiet';
};

export type Numbers = Record<string, number>;

export type Range = {
	min: number;
	max: number;
	step: number;
	press?: number;
	/** where it starts when it plays by itself, where it comes to rest, how long it takes (s), and whether it goes at one pace */
	start: number;
	rest: number;
	time: number;
	even?: boolean;
	/** the places it goes to in turn when it plays by itself, and how long it stays at each (s) */
	stops?: [at: number, stay: number][];
	marks: number[];
	/** whether the marks at either end, too, stand around their places: where the picture has something of its own over each */
	middle?: boolean;
};

/** How a scene divides the window: its picture from the page's margin on, and beside it, where there is room, a
 *  column for what is gained. */
export type Frame = {
	pad: number;
	small: boolean;
	/** the window without the page's margins, and the picture's part of it */
	inner: number;
	bw: number;
	/** whether there is a column, and its width */
	wide: boolean;
	col: number;
};
export function frame(w: number, pad: number, small: boolean): Frame {
	const inner = w - 2 * pad, wide = inner > 860, col = wide ? clamp(inner * 0.19, 190, 260) : 0;
	return { pad, small, inner, wide, col, bw: inner - (wide ? col + clamp(inner * 0.06, 40, 88) : 0) };
}

/** Where a block of the page's own words stands in a picture that has room for it, px. */
export type Spot = { x: number; y: number; w: number };

export abstract class Scene {
	readonly dots = new Stipple();
	/** the fine lines and soft fields under the dots, and the dots that fly */
	readonly ink = new Ink();
	readonly flock = new Flock(this.dots);
	height = 480;
	/** how far its light reaches over its upper edge, px */
	above = 0;
	/** what the control is at */
	v = 0;
	/** where the control stands, px from the window's left */
	rail = { x: 0, w: 0 };
	/** how far the small print goes where that is farther than the control */
	end = 0;
	/** Where the title and its sentences stand in the picture, and how large the title is there; `column`: in short
	 *  lines, one over the other. Without a place they stand over the picture. */
	heading: (Spot & { size: number; column?: boolean }) | null = null;
	/** Where the control stands in the picture; `side`: the part of its width its name takes, beside the line, which then
	 *  lies at the foot of the height `h` (its middle 36 px over it); `inset`: how far in from either end the line of a
	 *  control with a height begins, under its name. Without a place it stands under the picture. */
	knob: (Spot & { h?: number; side?: number; inset?: number }) | null = null;
	/** how high the title and the longest of its sentences are in a place like that, px (the page measures it) */
	measure: (at: { w: number; size: number; column?: boolean }) => number = () => 0;
	abstract readonly range: Range;
	/** sets everything out for a window's width; `pad`: the page's margin; `small`: a phone's; `tall`: how much of the
	 *  window's height is there for the whole of it, 0 on a phone */
	abstract lay(w: number, pad: number, small: boolean, tall: number): void;
	abstract aim(v: number): void;
	/** what moves by itself, `dt` s on; `still`: motion is not wanted */
	live(dt: number, still: boolean): void {
		void dt;
		void still;
	}
	/** all that is on its way, `dt` s on; whether any of it still has some way to go */
	go(dt: number): boolean {
		const flock = this.flock.go(dt), ink = this.ink.go(dt);
		return this.dots.go(dt) || flock || ink;
	}
	arrive() {
		this.dots.arrive();
		this.flock.arrive();
		this.ink.arrive();
	}
	abstract labels(): Label[];
	/** the words that go with what moves by itself, asked for with every picture */
	along(): Label[] {
		return [];
	}
	/** the value a touch on a place of the picture asks for, if it asks for one */
	hit(x: number, y: number): number | undefined {
		void x;
		void y;
		return undefined;
	}
	abstract numbers(): Numbers;
}

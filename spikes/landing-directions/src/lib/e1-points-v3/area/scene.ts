// What a scene of an area page is: dots of light over the whole width of the window, one thing the reader
// sets, and the words that stand in it.
import { Flock, Ink } from './ink.js';
import type { Model } from './model.js';
import type { Plate } from './plate.js';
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
	/** what follows it in a quieter tone: the name that its field has for it (another of the scene's words) */
	term?: string;
	/** its side at x: it starts there, stands around it, or ends there */
	at?: 'start' | 'middle' | 'end';
	/** the widest it may be, px */
	w?: number;
	kind?: 'name' | 'value' | 'mark' | 'big' | 'mid';
	tone?: 'warm' | 'cold' | 'pale' | 'red' | 'quiet';
	/** what the picture has behind it is dimmed around its letters */
	clear?: boolean;
	/** how much of it is there, 0 … 1: all of it where nothing is said */
	on?: number;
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
	/** the places it goes to in turn when it plays by itself, how long it stays at each (s), and which of its `picks` the
	 *  scene takes on as it gets there */
	stops?: [at: number, stay: number, pick?: number][];
	marks: number[];
	/** whether the marks at either end, too, stand around their places: where the picture has something of its own over each */
	middle?: boolean;
};

/** Where a block of the page's own words stands in a picture that has room for it, px. */
export type Spot = { x: number; y: number; w: number };

export abstract class Scene {
	readonly dots = new Stipple();
	/** the fine lines and soft fields under the dots, and the dots that fly */
	readonly ink = new Ink();
	readonly flock = new Flock(this.dots);
	/** a photograph in dots between the lines and the dots, where the scene has one */
	plate: Plate | null = null;
	/** places in the round under all of that, one over the other, where the scene has any (scenes.ts says that it does) */
	models: readonly Model[] = [];
	height = 480;
	/** how far its light reaches over its upper edge, px */
	above = 0;
	/** what the control is at */
	v = 0;
	/** whether nobody has seen it yet: a scene that comes in with a movement of its own waits with it until it is no longer.
	 *  It never is where motion is not wanted */
	fresh = false;
	/** whether motion is not wanted: the picture is the same then for the same place of the control, whatever was there before */
	still = false;
	/** A second thing the reader sets, one of a few: a row of words in a place of the picture, by their names in its
	 *  words-….ts. Which of them it is at; when that changes the scene is aimed anew. */
	readonly picks: readonly string[] = [];
	pick = 0;
	/** the farthest its control goes in the state it is in, where that is nearer than the end of its range: there is nothing
	 *  left to set beyond it, and the control ends there */
	get limit(): number {
		return Infinity;
	}
	/** where their row stands: the upper left corner of a line 44 px high, and how wide it may be; `step`: they stand one
	 *  under the other instead, each so many px high (at least 44, for a finger) */
	row: (Spot & { step?: number }) | null = null;
	/** where the control stands, px from the window's left */
	rail = { x: 0, w: 0 };
	/** how far the small print goes where that is farther than the control */
	end = 0;
	/** Where the title and its sentences stand in the picture, and how large the title is there; `column`: in short
	 *  lines, one over the other. Without a place they stand over the picture. */
	heading: (Spot & { size: number; column?: boolean }) | null = null;
	/** Where the control stands in the picture; `side`: the part of its width its name takes, beside the line, which then
	 *  lies at the foot of the height `h` (its middle 36 px over it); `type`: how large what is chosen is set there, px,
	 *  where its longest needs less than the usual size to stay clear of the button; `inset`: how far in from either end the
	 *  line of a control with a height begins, under its name. Without a place it stands under the picture. */
	knob: (Spot & { h?: number; side?: number; type?: number; inset?: number }) | null = null;
	/** how high the title and the longest of its sentences are in a place like that, px (the page measures it) */
	measure: (at: { w: number; size: number; column?: boolean }) => number = () => 0;
	abstract readonly range: Range;
	/** sets everything out for a window's width; `pad`: the page's margin; `small`: a phone's; `tall`: how much of the
	 *  window's height is there for the whole of it, 0 on a phone */
	abstract lay(w: number, pad: number, small: boolean, tall: number): void;
	abstract aim(v: number): void;
	/** what moves by itself, `dt` s on; `still`: motion is not wanted; `soon`: how many s what is on its way to where the
	 *  reader has set it goes on, as it also does in a picture that has been stopped */
	live(dt: number, still: boolean, soon = dt): void {
		void still;
		void soon;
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
	/** a mouse is over a place of the picture, or a finger has touched it (none: it is gone): whether the picture tells
	 *  something else for that than it did */
	point(at: readonly [x: number, y: number] | null): boolean {
		void at;
		return false;
	}
	abstract numbers(): Numbers;
}

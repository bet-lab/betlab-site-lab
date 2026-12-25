// ?prob=a: a year of evenings in one frame. The office block of this frame after sunset. On each evening
// some rooms are in use; the evenings are laid over one another as on one piece of film, so a window's
// brightness becomes the share of evenings its room is in use. With every evening one step of light is
// added in the sky, at the number of rooms in use on it (film/Year.svelte), until the year stands there as
// a hill of light. What is decided stands there from the start: how many rooms to plan the evening's cooling
// for, so that it is enough on 95 evenings out of 100. With no evening counted that is all of them; with
// every evening its line moves, until it stands at the foot of the hill.
//
// The plate is computed from the frame's own photograph (notes/e2-film-v3.md): the building in the last
// light of the sky with every room dark, the light of each room, that light blurred (what it lays on the
// concrete round it), and which two windows stand nearest to each point.
//
// The story keeps one clock for the page, outside any run, so a frame that is built again (the window
// turned or folded, the other language, the canvas given back) goes on from where it was.
import type { Text } from '#lib/site/topics.js';
import { media } from '../../context.js';
import { HEAD } from '../glsl.js';
import { noGL, U, clamp, type Reading, type Run, type Scene } from '../types.js';
import { UPRIGHT } from '../upright.js';
import { EVENINGS, KEYED, ROOMS, SURE, makeYear, type Year } from './prob-year-model.js';

let heard: string | null = null;
let asked = false;
/** Whether the address asks for this version. It is read again only when it has changed. */
export const yearAsked = () => {
	if (typeof location === 'undefined') return false;
	if (location.search !== heard) {
		heard = location.search;
		asked = !!heard && new URLSearchParams(heard).get('prob') === 'a';
	}
	return asked;
};
const stillNow = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let made: Year | null = null;
/** The year (one for the page), computed the first time it is asked for. */
export const theYear = () => (made ??= makeYear());

// ---------------------------------------------------------------- the story (seconds)

/** The first evening's rooms light one by one until FIRST, and the plan is made anew (its line moves over MOVE); the next
 *  three evenings come one at a time, from NEXT, EACH apart, each over CHANGE; then faster and faster from RUN to FULL. The
 *  line grows to its whole height at LINE, the hill sinks and the first evening comes back between LEAVE and END, and END is
 *  FIRST again. */
const FIRST = 1.2;
const MOVE = 0.8;
const NEXT = 2.6;
const EACH = 1.05;
const CHANGE = 0.7;
const RUN = 5.8;
const RISE = 0.32;
const FULL = 11.6;
const LINE = 11.7;
const LEAVE = 21;
const END = 24;
/** The moment that stands for the whole: the year full, the line down, the words there. */
const WHOLE = 16;

const ease = (x: number) => {
	const u = clamp(x);
	return u * u * (3 - 2 * u);
};
const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));

/** How many evenings lie on the film at a moment (a part of one: that evening is coming in). */
export const eveningsAt = (t: number) => {
	if (t < NEXT) return 1;
	if (t < RUN) {
		const k = Math.min(2, Math.floor((t - NEXT) / EACH));
		return 1 + k + span(t, NEXT + k * EACH, NEXT + k * EACH + CHANGE);
	}
	if (t >= FULL) return EVENINGS;
	// its logarithm runs from four evenings to the year, setting off gently and slowing at the end
	const s = (t - RUN) / (FULL - RUN);
	return 4 * Math.pow(EVENINGS / 4, 0.5 * s + 1.65 * s * s - 1.15 * s * s * s);
};

/** What is seen at a moment: `share`, each room's light (0..1); `bars`, how high each number of rooms (0 …
 *  ROOMS) stands in the sky, against the hill's highest; `count`, the evenings so far as written, and how
 *  clearly; `plan`, how many rooms are planned for; `past`, the number of rooms past which the hill is faint (the plan's,
 *  and as the hill sinks still the year's); `line`, how far its line has grown to its whole height; `said`, how clearly the
 *  line and its words stand there; `keyed`, the shares written at three windows. */
export type Evening = {
	share: Float32Array;
	bars: Float32Array;
	count: number;
	counted: number;
	plan: number;
	past: number;
	line: number;
	said: number;
	keyed: number;
};

/** How many rooms are planned for after so many evenings (a part of one: the line is on its way). */
const planAt = (n: number) => {
	const { plan } = theYear();
	const a = Math.min(EVENINGS, Math.floor(n + 1e-6));
	const b = Math.min(EVENINGS, a + 1);
	return plan[a] + (plan[b] - plan[a]) * clamp(n - a);
};

/** In which place the rooms of the first evening light up. */
let turns: Float32Array | null = null;
const turnOf = (y: Year) => {
	if (turns) return turns;
	turns = new Float32Array(ROOMS);
	const lit: number[] = [];
	for (let i = 0; i < ROOMS; i++) if (y.sum[ROOMS + i]) lit.push(i);
	// (a fixed shuffle: neighbours do not light one after another)
	lit.sort((a, b) => ((a * 37) % 83) - ((b * 37) % 83));
	lit.forEach((i, k) => (turns![i] = k / Math.max(1, lit.length - 1)));
	return turns;
};

export const eveningAt = (t: number, into?: Evening): Evening => {
	const y = theYear();
	const s = into ?? { share: new Float32Array(ROOMS), bars: new Float32Array(ROOMS + 1), count: 0, counted: 0, plan: ROOMS, past: ROOMS, line: 0, said: 0, keyed: 0 };
	const n = eveningsAt(t);
	const whole = Math.min(EVENINGS, Math.floor(n + 1e-6));
	const part = whole < EVENINGS ? n - whole : 0;
	const place = turnOf(y);
	const back = t > LEAVE;
	for (let i = 0; i < ROOMS; i++) {
		// the mean of the evenings so far, the one coming in weighed by how far it has come
		const m = y.sum[whole * ROOMS + i] / whole;
		const x = part ? y.sum[(whole + 1) * ROOMS + i] / (whole + 1) : m;
		let w = m + (x - m) * part;
		if (t < FIRST) w *= span(t, 0.05 + place[i] * 0.85, 0.3 + place[i] * 0.85);
		else if (back) w += (y.sum[ROOMS + i] - w) * span(t, LEAVE + 0.5 + ((i * 37) % 83) / 100, LEAVE + 1.7 + ((i * 37) % 83) / 100);
		s.share[i] = w;
	}
	// The hill: early steps are drawn taller, so a single evening is seen; the year's own scale from then on.
	const tall = 1 + 3.4 / (1 + Math.pow(Math.max(0, n - 4) / 16, 1.15));
	const high = Math.max(...y.evenings);
	s.bars.fill(0);
	// Each evening's step takes a moment to rise (RISE), also where many come at once.
	const wide = Math.max(1, n - (t > RUN ? eveningsAt(Math.max(RUN, t - RISE)) : n));
	for (let k = 0; k < n && k < EVENINGS; k++) s.bars[y.lit[k]] += Math.min(1, (n - k) / wide);
	const sink = back ? 1 - span(t, LEAVE + 0.3, LEAVE + 1.9) : 1;
	for (let c = 0; c <= ROOMS; c++) s.bars[c] *= (tall / high) * sink;
	const one = (1 + 3.4) / high;
	if (t < FIRST) s.bars[y.lit[0]] = one * span(t, 0.55, FIRST);
	else if (back) s.bars[y.lit[0]] += one * span(t, END - 0.9, END - 0.1);
	// (the first evening is counted once its rooms are lit, and so it is when it comes back)
	const none = t < FIRST - 0.1 || (back && t > LEAVE + 1.2 && t < END - 0.1);
	s.count = none ? 0 : back && t >= END - 0.1 ? 1 : Math.min(EVENINGS, Math.ceil(n - 0.02));
	s.counted = t < FIRST ? span(t, 0.1, 0.5) : back ? 1 - span(t, LEAVE + 0.5, LEAVE + 1.2) + span(t, LEAVE + 1.4, LEAVE + 2) : 1;
	s.plan = t < FIRST + MOVE || (back && t > LEAVE + 1.2) ? planAt(back ? 0 : span(t, FIRST, FIRST + MOVE)) : planAt(n);
	s.past = back ? planAt(EVENINGS) : s.plan;
	s.line = back ? (t < LEAVE + 1.2 ? 1 : 0) : span(t, LINE, LINE + 0.7);
	s.said = t < FIRST ? span(t, 0.1, 0.5) : back ? 1 - span(t, LEAVE + 0.5, LEAVE + 1.2) + span(t, LEAVE + 1.4, LEAVE + 2) : 1;
	s.keyed = back ? 1 - span(t, LEAVE, LEAVE + 0.5) : span(t, FULL + 0.1, FULL + 0.7);
	return s;
};

// Where the story goes with the page's scroll (film/story.ts), the page says how many evenings there are; what is there or
// not there — the first evening's lamps and its plan, the line's whole height, the shares — comes or goes in a moment of its
// own once the page has passed its place, so a page that stops anywhere stops on a whole picture.

/** How far the story has been told (0 … 1) and the moment of it that is then shown (s): one evening, four, the year. The
 *  first ones have the most room: with them the plan changes most. */
const TELLS: readonly (readonly [number, number])[] = [[0, NEXT], [0.3, RUN], [0.64, FULL], [0.66, FULL + RISE], [1, FULL + RISE]];
const toldAt = (told: number) => {
	const i = Math.max(1, TELLS.findIndex(([a]) => a >= told));
	const [[a, s], [b, e]] = [TELLS[i - 1], TELLS[i]];
	return s + (e - s) * clamp((told - a) / (b - a));
};
/** From where on the line grows to its whole height, and the shares are written at the windows. */
const GROWN = 0.67;
const SHARES = 0.7;
/** How long the shares take, and the line (s); they go three times as fast. */
const WRITES = 0.2;
const GROWS = 0.3;
/** A step in `told` that no scroll makes (the page went there at once): what comes of itself is there already. */
const LEAP = 2.5;

/** Seconds into the story, when it was last drawn, and the run that moves it. */
let at = 0;
let seen = -Infinity;
let mover = 0;
/** A frame not seen for longer than this tells its story from the start when it comes back. */
const FORGET = 5000;
/** What was last drawn. */
let now_: Evening | null = null;
const watchers = new Set<(e: Evening) => void>();
/** Follow what the frame shows, from its last drawn moment on. */
export const watchYear = (see: (e: Evening) => void) => {
	watchers.add(see);
	if (now_) see(now_);
	return () => void watchers.delete(see);
};
/** The moment that stands for the whole, for a still. */
export const wholeYear = () => eveningAt(WHOLE);
/** How many rooms the plan is for, as written; and after so many evenings. */
export const roomsIn = (plan: number) => Math.ceil(plan - 0.02);
export const roomsAfter = (evenings: number) => roomsIn(theYear().plan[evenings]);

// ---------------------------------------------------------------- the words

export const yearSays = {
	/** (the line's words read on as one sentence: this, the number, what follows it on its own line, and `enough`) */
	lead: { en: 'Plan evening cooling for', ko: '저녁 냉방을' },
	rooms: (n: number): Text => ({ en: `${n} rooms`, ko: `${n}실` }),
	goes: { en: '', ko: '에 맞춘다' },
	/** In two lines, and so broken that they fit beside the line where there is little room (`tight`). */
	enough: (tight: boolean) => ({
		en: tight ? [`to be enough on ${SURE}`, 'evenings out of 100'] : [`to be enough on ${SURE} evenings`, 'out of 100'],
		ko: ['저녁 100번 가운데', `${SURE}번은 충분하게`]
	}),
	/** Under the number alone, on a frame too low for the sentence. */
	brief: { en: `enough on ${SURE} of 100`, ko: `100번에 ${SURE}번은 충분` },
	all: { en: `All ${ROOMS} rooms`, ko: `${ROOMS}실 모두` },
	/** What the hill counts, and over how many evenings so far: two lines at its shoulder. */
	counts: { en: 'Rooms lit on', ko: '불 켜진 방의 수' },
	count: (n: number): Text => ({ en: `${n} ${n === 1 ? 'evening' : 'evenings'}`, ko: `저녁 ${n}번` }),
	heard: (): Text => ({
		en: `Before an evening has been counted, evening cooling has to be planned for all ${ROOMS} rooms; after one evening, for ${roomsAfter(1)}. After ${EVENINGS} evenings, ${roomsAfter(EVENINGS)} rooms are enough on ${SURE} evenings out of 100.`,
		ko: `저녁을 한 번도 세어 보지 않았으면 저녁 냉방을 ${ROOMS}실 모두에 맞춰야 하고, 하룻저녁을 세어 보면 ${roomsAfter(1)}실이면 된다. 저녁 ${EVENINGS}번을 세어 보면 ${roomsAfter(EVENINGS)}실로도 저녁 100번 가운데 ${SURE}번은 충분하다.`
	})
};

/** What the frame shows, in words, for those who do not see it; and its still, which has no hill in its sky. */
export const yearAlt: Record<string, Text> = {
	a: {
		en: 'An office block after sunset, a year of its evenings laid over one another: rooms that are in use most evenings glow bright, others faintly, and some stay dark. The evenings stand beside it as a hill of thin upright lights, one step for each evening at the number of rooms in use. One line, how many rooms to plan the cooling for, starts at all of them and moves in with every evening until it stands on the far slope of the hill.',
		ko: '해가 진 뒤의 사무소 건물에 한 해의 저녁이 겹쳐 있다. 저녁마다 쓰이는 방은 환하고, 가끔 쓰이는 방은 희미하고, 거의 비는 방은 어둡다. 그 저녁들이 쓰인 방의 수 자리에 한 칸씩 쌓여 가는 빛의 언덕을 이룬다. 냉방을 몇 실에 맞출지를 나타내는 선 하나가 모든 방의 자리에서 시작해, 저녁이 쌓일 때마다 안으로 들어와 언덕의 오른쪽 비탈에 선다.'
	}
};
export const yearStillAlt: Record<string, Text> = {
	a: {
		en: 'An office block after sunset, a year of its evenings laid over one another: rooms that are in use most evenings glow bright, others faintly, and some stay dark.',
		ko: '해가 진 뒤의 사무소 건물에 한 해의 저녁이 겹쳐 있다. 저녁마다 쓰이는 방은 환하고, 가끔 쓰이는 방은 희미하고, 거의 비는 방은 어둡다.'
	}
};

/** Its photograph, before a room is lit. */
export const yearPhotoAlt: Text = { en: 'An office block after sunset, its windows still dark.', ko: '해가 진 뒤의 사무소 건물. 창은 아직 어둡다.' };

/** The three keyed windows on the photograph (0..1): the ends of each one's sill, and its share as written. */
export const keyed = () => {
	const y = theYear();
	const sills: [number, number, number, number][] = [
		[0.5028, 0.5458, 0.5563, 0.5347],
		[0.5699, 0.5299, 0.6277, 0.5167],
		[0.6418, 0.5132, 0.7039, 0.4993]
	];
	// (the first of them says of what)
	return KEYED.map((w, k) => {
		const share = `${Math.round((y.sum[EVENINGS * ROOMS + w] / EVENINGS) * 100)}%`;
		return { sill: sills[k], says: k ? { en: share, ko: share } : { en: `lit ${share}`, ko: `켜짐 ${share}` } };
	});
};

/** Where the photograph lies in a wide window, and in one held upright (the upright files' part of it). */
export const FOCUS: [number, number] = [0.28, 0.4];
export const TALL: [number, number, number, number] = [0.43, 0, 0.5, 1];

// ---------------------------------------------------------------- the frame

/** The light files are kept darker by these (linear light), so what a lamp gives fits in them. */
const LIGHT = 1.7;
const SOFT = 0.5;
const WIDE = 0.25;
/** The film's own response: a share is laid down a little darker, the smaller it is. */
const FILM = 1.18;

const frag = `${HEAD}
uniform sampler2D uLight; // the light of every room, lit
uniform sampler2D uSoft;  // the same, blurred: what it lays on the wall round its window
uniform sampler2D uWide;  // the same, blurred wide: the air of the whole front
uniform sampler2D uMore;  // the nearest window, the next nearest, and how much the next one counts
uniform highp sampler2D uRooms; // per window: how much of its light is there
uniform float uMean;
float haloGate(vec2 q) { return 0.0; }
float roomAt(float k) { return texelFetch(uRooms, ivec2(int(k * 255.0 + 0.5), 0), 0).r; }
void main() {
	vec2 p = clamp(photo(), 0.0, 0.99999);
	vec3 c = toLin(texture(uBase, p).rgb);
	vec3 k = texelFetch(uMore, ivec2(p * vec2(textureSize(uMore, 0))), 0).rgb;
	float w = roomAt(k.r);
	float near = mix(w, roomAt(k.g), 0.5 * k.b);
	vec3 soft = toLin(texture(uSoft, p).rgb) * ${SOFT.toFixed(2)} * near;
	// how light the wall itself is: the plate, less the light of the sky it was put under
	vec3 wall = clamp(c / (vec3(0.132, 0.165, 0.2365) * 0.30), 0.0, 1.2);
	c += toLin(texture(uLight, p).rgb) * ${LIGHT.toFixed(2)} * w + soft * (wall * 0.5 + 0.07) + toLin(texture(uWide, p).rgb) * ${(WIDE * 0.07).toFixed(4)} * uMean;
	vec3 s = toSrgb(c);
	s = mix(s, 0.8 + 0.2 * (1.0 - exp(-(s - 0.8) / 0.2)), step(0.8, s));
	// a fine grain, still: the evening sky does not band
	vec2 at = gl_FragCoord.xy;
	vec3 g = vec3(hash(at) + hash(at.yx + 17.3) - 1.0) * 0.0075 + (vec3(hash(at + 3.1), hash(at + 7.7), hash(at + 11.9)) - 0.5) * 0.009;
	o = vec4(s + g, 1.0);
}`;

const VEIL = {
	wide: 'data:image/webp;base64,UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoQAAkAAoBCJZQCdAEOmdVPwAD+95dGP5TvJf1wJ9N42o9iFssqaDEbwAA=',
	tall: 'data:image/webp;base64,UklGRjAAAABXRUJQVlA4ICQAAABwAQCdASoKAAsAAoBCJZwCdAFAAAD+9zoIIODkuDoVc9wAAAA='
};

/** Nothing is told in a panel: the words stand by the hill. `stage`: before a canvas draws nothing is written
 *  yet (`wait`), then what the frame shows (`live`), and by the still the whole year (`still`). */
const reading = (lang: 'en' | 'ko', stage: 'wait' | 'live' | 'still'): Reading => ({ title: yearSays.heard()[lang], rows: [], chart: { kind: 'year', stage } });

const create = (gl: WebGL2RenderingContext, prog: WebGLProgram, shown = false, _again?: () => void, told = false): Run => {
	const words = { stillReading: (lang: 'en' | 'ko') => reading(lang, 'still'), blankWhenLost: true, heldAsStill: true };
	if (gl === noGL) return { ...words, frame() {}, reading: (lang) => reading(lang, stillNow() ? 'still' : 'wait') };

	const u = U(gl, prog);
	const px = new Float32Array(ROOMS);
	const tex = gl.createTexture()!;
	// (a unit past the frame's own files, its film and the look's blurred copy: FilmScene.svelte)
	const UNIT = 10;
	gl.activeTexture(gl.TEXTURE0 + UNIT);
	gl.bindTexture(gl.TEXTURE_2D, tex);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, ROOMS, 1, 0, gl.RED, gl.FLOAT, px);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.uniform1i(u('uRooms'), UNIT);

	const me = ++mover;
	let first = true;
	/** Where the story starts: at the first evening, or, where the scene's still stood until now, at the year it shows. */
	const start = told ? WHOLE : 0;
	const state = eveningAt(start);
	/** Told by the scroll: how far it was told last, and how far the first evening with its plan, the shares and the line's
	 *  height have come (s). */
	let was: number | null = null;
	let lit = 0;
	let wrote = 0;
	let grew = 0;
	/** Nothing of it came or went with the last frame. */
	let rests = false;
	const tell = (told: number, dt: number, read: number) => {
		const [lamps, shares, line] = [lit, wrote, grew];
		const leapt = was === null || Math.abs(told - was) > LEAP * dt;
		const toward = (x: number, on: boolean, whole: number) => (leapt ? (on ? whole : 0) : clamp(x + (on ? dt : -3 * dt), 0, whole));
		wrote = toward(wrote, told >= SHARES, WRITES);
		grew = toward(grew, told >= GROWN, GROWS);
		// the first evening's lamps wait for the frame to have come whole into the window, and hurry where the page goes on;
		// with the page gone back before that they go out again
		const on = told > 0 || read > 0.5;
		lit = leapt ? (on ? FIRST + MOVE : 0) : clamp(lit + dt * (on ? (told > 0 ? 3 : 1) : -3), 0, FIRST + MOVE);
		rests = !leapt && lit === lamps && wrote === shares && grew === line;
		was = told;
		eveningAt(toldAt(told), state);
		if (lit < FIRST) {
			const y = theYear();
			const place = turnOf(y);
			for (let i = 0; i < ROOMS; i++) state.share[i] *= span(lit, 0.05 + place[i] * 0.85, 0.3 + place[i] * 0.85);
			const up = span(lit, 0.55, FIRST);
			for (let c = 0; c <= ROOMS; c++) state.bars[c] *= up;
		}
		if (lit < FIRST - 0.1) state.count = 0;
		// (the first evening's plan is made while its rooms are counted; a page that is further on has its own)
		state.past = state.plan += (theYear().plan[0] - state.plan) * (1 - span(lit, FIRST, FIRST + MOVE));
		state.counted = state.said = span(lit, 0.1, 0.5);
		state.keyed = ease(wrote / WRITES);
		state.line = ease(grew / GROWS);
	};
	return {
		...words,
		frame(_t, dt, _clip, _filmed, read = 1, told) {
			if (told !== undefined) tell(told, dt, read);
			else {
				rests = false;
				const now = performance.now();
				// A frame taken over where it was in view goes on; one that comes back after a while starts again.
				if (now - seen > FORGET && !(first && shown)) at = start;
				first = false;
				if (me === mover) {
					seen = now;
					// the evenings begin once the frame has come whole into the window
					if (dt > 0 && (at > 0 || read > 0.5)) at += dt;
					if (at >= END) at -= END - FIRST;
				}
				eveningAt(stillNow() ? WHOLE : at, state);
			}
			let mean = 0;
			for (let i = 0; i < ROOMS; i++) {
				px[i] = Math.pow(state.share[i], FILM);
				mean += px[i] / ROOMS;
			}
			gl.activeTexture(gl.TEXTURE0 + UNIT);
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROOMS, 1, gl.RED, gl.FLOAT, px);
			gl.uniform1f(u('uMean'), mean);
			now_ = state;
			for (const see of watchers) see(state);
		},
		reading: (lang) => reading(lang, stillNow() ? 'still' : 'live'),
		afresh: () => void (was = null),
		rests: () => rests,
		dispose() {
			gl.deleteTexture(tex);
		}
	};
};

/** The frame's version, over the frame as it is (`now`: its colour stays the area's). */
let version: Scene | null = null;
export const probYear = (now: Scene): Scene =>
	(version ??= {
		stem: 'own/prob-year',
		// (the photograph on the page is the plate the canvas starts from: it is fetched once)
		base: '.webp',
		more: { uLight: 'l.webp', uSoft: 's.webp', uWide: 'w.webp', uMore: 'e.png' },
		silent: true,
		alone: true,
		// (an evening sky: the words read on it as it is)
		shade: 0.45,
		frag,
		focus: FOCUS,
		upright: TALL,
		ink: now.ink,
		film: { box: [0, 0, 1, 1], matte: 0 },
		veil: VEIL,
		create
	});

/** The frame's pictures, and that it has no panel, named before the first paint where the address asks for this version
 *  (the page is written out without the query, so it names the frame's own). */
export const yearEarly = () =>
	`<script>(function(){if(new URLSearchParams(location.search).get('prob')!=='a')return;var f=${JSON.stringify(media('prob'))},t=${JSON.stringify(media('own/prob-year'))},n=document.currentScript.parentNode,s=n.querySelectorAll('img'),p=n.closest('.head,.scene'),u=matchMedia('${UPRIGHT}').matches;if(p)p.classList.add('alone');n.style.backgroundImage='url('+(u?'${VEIL.tall}':'${VEIL.wide}')+')';n.style.setProperty('--fx',u?'50%':'${FOCUS[0] * 100}%');n.style.setProperty('--fy',u?'50%':'${FOCUS[1] * 100}%');for(var i=0;i<s.length;i++){var a=s[i].getAttribute('src');if(a&&a.indexOf(f)===0)s[i].setAttribute('src',t+a.slice(f.length))}})()</script>`;

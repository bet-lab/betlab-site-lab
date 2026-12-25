// Small WebGL2 renderer: one program for the dots of a place, and the programs of what happens in it, made while the
// place that needs them is on its way. A frame can hold several views (the row of doors draws five places side by side);
// each view has its own lens.
import { windVert, type AirData } from './air.js';
import type { Cloud } from './cloud.js';
import { cloudVert, dotFrag } from './shaders.js';
import { face } from './building.js';
import { BEAT as NIGHT, EDGE, grainVert, hourAt, newMornings, PIECE, PIECES, pieceVert, SAID, slabFrag, slabVert, threadFrag, threadVert, type Lay, type MorningsState } from './mornings.js';
import { HOURS, MANY, STEPS } from './nights.js';
import { lightAt, skyAt, sunUp, BEAT as DAY, DOTS, LINES, lineVert, newSkyline, PIECE as STOREY, PIECES as STOREYS, ROWS, towerVert, wallFrag, wallVert, WIRES, xAt, type City, type Net, type SkylineState } from './skyline.js';
import { ALL, BEAT as LESSON, HOUSE, KNOTS, netVert, riverVert, ROWS as WAYS, townVert as cityVert, townWallFrag, townWallVert, type TaughtState } from './city.js';
import { faceAt, flowVert, hideFrag, hideVert, HOUSE as TEACHER, houseVert as teacherVert, joinsAt, KNOTS as PASSES, MOST, BEAT as TAUGHT, ROWS as PASSED, seenAt, THIN, webVert, type LessonState } from './taught.js';
import { concreteVert, FINE, glowFrag, glowVert, METRE, PIPE, pipeFrag, pipeVert, rainFrag, rainVert, soilVert, type EarthData, type EarthState } from './earth.js';
import { BEAT as FIRE, CHANCE, chances, dropVert, houseVert, veilFrag, veilVert, type FallsState, type Lay as FallsLay } from './falls.js';
import { byHand, BEAT as NIGHTS, COLS as WIDE, crowdAt, dayAt, daysFor, eachAt, moteVert, netShown, newSuns, paneVert, PIECE as PANE, PIECES as PANES, realAt, ROWS as DEEP, settled, silkFrag, silkVert, yawAt, type Lay as SunsLay, type Net as SunsNet, type SunsState } from './suns.js';
import { Post } from './post.js';
import { HUSH, type Hush } from './water.js';

export type Rect = { x: number; y: number; w: number; h: number };

export type Lens = {
	cam: [number, number, number];
	/** focal length (CSS px) */
	f: number;
	/** where the lens axis meets the view, from its centre (CSS px) */
	shift: [number, number];
	focus: number;
	aperture: number;
};

export type CloudDraw = {
	dot: number;
	cell: number;
	morph: number;
	gain: number;
	alpha: number;
	edge: number;
	/** v of the plate's lower rim: more than 1 where its ground goes on below it (cloud.ts) */
	foot?: number;
	/** how far the regions 1–3 of the place are dimmed */
	zone: [number, number, number];
	/** what stands around (region 2) goes dark from one u of the plate to another and up to one v, by how much */
	fade?: [number, number, number, number];
	/** it goes dot by dot, from the left: u of the front, and how wide that is */
	leave?: [number, number];
	add: number;
	/** share of the dots drawn (the buffer is shuffled) */
	share: number;
	/** near dots this much larger, far ones this much smaller */
	depth: number;
	/** width of a dot's soft rim (device px) */
	rim: number;
	/** its amber lights: how bright over the front of the warmth, and under it, y of that front · how far its lawn has sunk (earth.ts) */
	hearth?: [number, number, number, number];
	/** a part of the plate has a finer grain too: where, 1 these are the plain dots and -1 the finer ones, how far the finer
	 *  ones have it, and for what stands nearer than this */
	part?: { at: [number, number, number, number]; k: [number, number, number]; seat: [number, number, number, number] };
	/** how far the eye has gone up to a part of the place (what lies right before it goes dim) */
	close?: number;
	/** draw only the dots that come first in the buffer */
	lead?: boolean;
	/** draw them upside down, as the wet ground before them mirrors them: y of that ground, how strongly */
	wet?: [number, number];
	/** a building that hides the others from an eye that has left the photographer's place: x of its right end, y of its foot and of its roof, z */
	hide?: [number, number, number, number];
	/** what is written into it, which it goes quiet behind */
	tell?: Hush[];
	/** its windows light up one by one as its buildings learn (city.ts) */
	taught?: TaughtState;
	/** the building in the middle stands elsewhere, and is taught there (taught.ts) */
	lesson?: LessonState;
};

export type AirDraw = {
	work: number;
	alpha: number;
	/** diameter of a head (CSS px) */
	dot: number;
	gain: number;
	rim: number;
	/** how far the wind has come over the picture, and how much of the room's light its air has */
	front: number;
	loose: number;
	/** aspect, horizon, plate height ÷ distance */
	plate: [number, number, number];
	/** distance of the near building and of the far one, and the u between which one gives way to the other */
	near: [number, number, number, number];
	/** the room behind its glass: u from, to, v from, to */
	room: [number, number, number, number];
	/** the most ways drawn (the rows are in random order, so fewer of them is a thinner crowd) */
	ways: number;
	/** the person in the room: u, v, and how far the light around them reaches */
	seat: [number, number, number, number];
	/** the building that hides what stands behind it, and what is written into the picture (as in CloudDraw) */
	hide: [number, number, number, number];
	tell?: Hush[];
};

type GPU = { vao: WebGLVertexArrayObject; bufs: WebGLBuffer[]; count: number };
export type CloudGPU = GPU & { zRange: [number, number]; lead: number };
export type MorningsGPU = GPU & { tex: WebGLTexture; pane: WebGLTexture; none: WebGLVertexArrayObject; inst: WebGLBuffer; state: MorningsState };
export type MorningsDraw = {
	/** a dot's diameter and the size of a cell of the grain (CSS px) */
	dot: number;
	cell: number;
	gain: number;
	alpha: number;
	rim: number;
	/** the place's clock (s) */
	work: number;
	door: boolean;
	/** width of a thread (CSS px) */
	thread: number;
	/** share of the dots a dark part of a wall keeps */
	dark: number;
	/** what is written into the picture */
	tell?: Hush[];
};
export type SkylineGPU = GPU & { tex: WebGLTexture; pane: WebGLTexture; none: WebGLVertexArrayObject; inst: WebGLBuffer; state: SkylineState };
export type SkylineDraw = Pick<MorningsDraw, 'dot' | 'cell' | 'gain' | 'alpha' | 'rim' | 'work' | 'dark' | 'tell'> & {
	/** the grain of the houses against that of the rest */
	fine: number;
};
export type CityGPU = GPU & { tex: WebGLTexture; pane: WebGLTexture; none: WebGLVertexArrayObject; inst: WebGLBuffer; key: string; state?: TaughtState };
export type CityDraw = Pick<MorningsDraw, 'dot' | 'alpha' | 'rim' | 'work' | 'tell'>;
export type TaughtGPU = Omit<CityGPU, 'state'> & { state?: LessonState };
export type EarthGPU = GPU & { walls: { vao: WebGLVertexArrayObject; count: number }; strings: WebGLVertexArrayObject; none: WebGLVertexArrayObject; tex: WebGLTexture; many: number; drops: number; state?: EarthState };
export type EarthDraw = {
	/** a dot's diameter, and that of the finer ones of the houses (CSS px) */
	dot: number;
	fine: number;
	gain: number;
	alpha: number;
	rim: number;
	/** width of a pipe (CSS px) */
	thread: number;
	/** share of the dots, and of what comes down, that is drawn, and of those of the houses */
	share: number;
	walls: number;
	/** what is written into it */
	tell?: Hush[];
};
export type FallsGPU = GPU & { tex: WebGLTexture; noise: WebGLTexture; state?: FallsState };
export type FallsDraw = {
	/** a dot's diameter and the size of a cell of the grain (CSS px) */
	dot: number;
	cell: number;
	alpha: number;
	rim: number;
	/** share of the dots drawn */
	share: number;
	/** share of the dots a dark part of a wall keeps */
	dark: number;
	/** what is written into the picture */
	tell?: Hush[];
};
export type SunsGPU = GPU & { tex: WebGLTexture; pane: WebGLTexture; days: WebGLTexture; none: WebGLVertexArrayObject; inst: WebGLBuffer; many: number; state: SunsState };
export type SunsDraw = SkylineDraw & {
	/** how much of the swarms of dots is drawn */
	share: number;
};
export type AirGPU = GPU & { tex: WebGLTexture; pane: WebGLTexture; steps: number; trail: number; period: number; gap: number; all: number };

/** The programs that draw what stands in a place beside its own dots: a vertex and a fragment shader each. */
const SETS = {
	air: { wind: [windVert, dotFrag] },
	mornings: { piece: [pieceVert, dotFrag], slab: [slabVert, slabFrag], thread: [threadVert, threadFrag], grain: [grainVert, dotFrag] },
	earth: { soil: [soilVert, dotFrag], pipe: [pipeVert, pipeFrag], glow: [glowVert, glowFrag], rain: [rainVert, rainFrag], concrete: [concreteVert, dotFrag] },
	falls: { veil: [veilVert, veilFrag], drop: [dropVert, dotFrag], house: [houseVert, dotFrag] },
	skyline: { tower: [towerVert, dotFrag], wall: [wallVert, wallFrag], line: [lineVert, dotFrag] },
	suns: { pane: [paneVert, dotFrag], wall: [wallVert, wallFrag], silk: [silkVert, silkFrag], mote: [moteVert, dotFrag] },
	city: { river: [riverVert, dotFrag], net: [netVert, dotFrag], town: [cityVert, dotFrag], townWall: [townWallVert, townWallFrag] },
	taught: { flow: [flowVert, dotFrag], web: [webVert, dotFrag], teacher: [teacherVert, dotFrag], hide: [hideVert, hideFrag] }
} as const satisfies Record<string, Record<string, readonly [string, string]>>;
export type SetName = keyof typeof SETS;
type Name = 'cloud' | { [S in SetName]: keyof (typeof SETS)[S] }[SetName];
type Prog = { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> };
/** the programs that draw surfaces; the others draw dots */
const SOLID = new Set(Object.values(SETS).flatMap((set) => Object.entries(set as Record<string, readonly [string, string]>)).filter(([, [, frag]]) => frag !== dotFrag).map(([name]) => name as Name));

/** Background of the stage: the darkest sky of the plates (see the notes). */
export const BG: [number, number, number] = [6 / 255, 13 / 255, 22 / 255];

/** Has a program made. Nothing is asked of it here: a browser that is asked holds up the page until it has made it. */
function begin(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
	const p = gl.createProgram();
	if (!p) throw new Error('program');
	for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
		const s = gl.createShader(type);
		if (!s) throw new Error('shader');
		gl.shaderSource(s, src);
		gl.compileShader(s);
		gl.attachShader(p, s);
		// (it goes with the program)
		gl.deleteShader(s);
	}
	gl.linkProgram(p);
	return p;
}

/** Waits until programs are made, with a look now and then, and fails with what the browser says of one that cannot be. */
async function made(gl: WebGL2RenderingContext, ps: WebGLProgram[]) {
	const side = gl.getExtension('KHR_parallel_shader_compile'), pause = () => new Promise((go) => setTimeout(go, 8));
	for (const p of ps) {
		// (one that does not say when they are done has its turn between two of them)
		do await pause();
		while (side && !gl.isContextLost() && !gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR));
		if (gl.isContextLost()) return;
		if (gl.getProgramParameter(p, gl.LINK_STATUS)) continue;
		const why = gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).find(Boolean);
		throw new Error(why || gl.getProgramInfoLog(p) || 'link');
	}
}

/** Where the numbers go that a program is given. */
const numbers = (gl: WebGL2RenderingContext, p: WebGLProgram, says: string) => new Map([...says.matchAll(/^uniform (?:highp )?\w+ (\w+)/gm)].map(([, name]) => [name, gl.getUniformLocation(p, name)]));

export class DotsGL {
	readonly gl: WebGL2RenderingContext;
	readonly maxPt: number;
	/** the most rows a texture can hold */
	readonly maxTex: number;
	private progs: Partial<Record<Name, Prog>> = {};
	private asked: Partial<Record<SetName | 'all', Promise<void>>> = {};
	/** the light of the picture; null where the browser has no buffer brighter than white */
	private post: Post | null;
	private owned = new Set<GPU>();
	/** what waits for its first draw (`prime`) */
	private unseen: { g: GPU & { tex: WebGLTexture }; name: Name; from: WebGLVertexArrayObject | null }[] = [];
	/** the browser has taken the context away at least once: what was made before is gone with it */
	private taken = false;
	private dpr = 1;
	private time = 0;

	constructor(readonly canvas: HTMLCanvasElement) {
		const gl = canvas.getContext('webgl2', {
			alpha: false,
			antialias: false,
			depth: true,
			stencil: false,
			premultipliedAlpha: true,
			powerPreference: 'high-performance'
		});
		if (!gl) throw new Error('no webgl2');
		this.gl = gl;
		// nothing made on a taken context may be deleted on the one given back
		canvas.addEventListener(
			'webglcontextlost',
			() => {
				this.taken = true;
				this.owned.clear();
				this.unseen = [];
			},
			{ once: true }
		);
		const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array | null;
		this.maxPt = range ? range[1] : 64;
		this.maxTex = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 4096;
		const cloud = begin(gl, cloudVert, dotFrag), all = [cloud];
		this.post = Post.make(gl, (vs, fs) => {
			const p = begin(gl, vs, fs);
			all.push(p);
			return p;
		});
		this.asked.all = made(gl, all).then(() => {
			if (gl.isContextLost()) return;
			this.post?.ask();
			this.progs.cloud = { p: cloud, u: numbers(gl, cloud, cloudVert + dotFrag) };
		});
	}

	/** Has the programs made that a place is drawn with, and waits for them (they may be asked for long before its picture is in). */
	async ready(sets: SetName[]) {
		const { gl } = this;
		await Promise.all([
			this.asked.all,
			...sets.map(
				(set) =>
					(this.asked[set] ??= (async () => {
						const own = Object.entries(SETS[set]).map(([name, [vs, fs]]) => ({ name: name as Name, p: begin(gl, vs, fs), says: vs + fs }));
						await made(gl, own.map((x) => x.p));
						// (where its numbers go is asked now: asked at the first draw, it waits for all that has just been sent to the chip)
						for (const { name, p, says } of own) this.progs[name] = { p, u: numbers(gl, p, says) };
					})())
			)
		]);
	}

	/** The programs that something is drawn with, and what each draws it from. A browser makes the graphics chip's own part of a
	 *  program when it is first drawn with, and holds up the page while it does. These are drawn once each before they are
	 *  needed, one in a frame, so that a place does not have to wait for all of its own when it comes into sight. */
	private prime(g: GPU & { tex: WebGLTexture }, by: Partial<Record<Name, WebGLVertexArrayObject | null>>) {
		for (const [name, from] of Object.entries(by)) this.unseen.push({ g, name: name as Name, from });
	}

	/** Draws the next of them: next to nothing, and into a picture that is cleared right after. */
	private firstDraw() {
		const next = this.unseen.shift(), pr = next && this.progs[next.name];
		if (!pr || !this.owned.has(next.g)) return;
		const { gl } = this, { g, name, from } = next, kind = 'strings' in g ? gl.TEXTURE_3D : gl.TEXTURE_2D;
		gl.useProgram(pr.p);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(kind, g.tex);
		gl.bindVertexArray(from);
		if (SOLID.has(name)) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
		else gl.drawArraysInstanced(gl.POINTS, 0, 1, 1);
		gl.bindVertexArray(null);
		gl.bindTexture(kind, null);
	}

	private loc(pr: Prog, name: string) {
		if (!pr.u.has(name)) pr.u.set(name, this.gl.getUniformLocation(pr.p, name));
		return pr.u.get(name) ?? null;
	}

	private hushAt = new Float32Array(HUSH * 4);
	private hushA = new Float32Array(HUSH * 2);
	/** the picture goes quiet behind what is written into it */
	private hush(pr: Prog, tell: Hush[] = []) {
		this.hushA.fill(0);
		const said = tell.filter((t) => t.a > 0.002).slice(0, HUSH);
		said.forEach(({ at, a, soft }, i) => {
			this.hushAt.set(at, i * 4);
			this.hushA.set([a, soft], i * 2);
		});
		this.gl.uniform4fv(this.loc(pr, 'uTell'), this.hushAt);
		this.gl.uniform2fv(this.loc(pr, 'uTellA'), this.hushA);
	}

	setSize(w: number, h: number, dpr: number) {
		this.dpr = dpr;
		const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
		if (this.canvas.width !== cw || this.canvas.height !== ch) {
			this.canvas.width = cw;
			this.canvas.height = ch;
		}
	}

	private attr(data: ArrayBufferView, usage: number) {
		const gl = this.gl;
		const b = gl.createBuffer();
		if (!b) throw new Error('buffer');
		gl.bindBuffer(gl.ARRAY_BUFFER, b);
		gl.bufferData(gl.ARRAY_BUFFER, data, usage);
		return b;
	}

	uploadCloud(c: Cloud): CloudGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray();
		if (!vao) throw new Error('vao');
		gl.bindVertexArray(vao);
		const bufs: WebGLBuffer[] = [];
		const put = (data: ArrayBufferView, loc: number, type: number, norm: boolean, size = 4) => {
			bufs.push(this.attr(data, gl.STATIC_DRAW));
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, size, type, norm, 0, 0);
		};
		put(c.pos, 0, gl.FLOAT, false);
		put(c.uvr, 1, gl.FLOAT, false);
		put(c.col, 2, gl.UNSIGNED_BYTE, true);
		put(c.aux, 3, gl.FLOAT, false, 2);
		gl.bindVertexArray(null);
		const g: CloudGPU = { vao, bufs, count: c.count, zRange: c.zRange, lead: c.lead };
		this.owned.add(g);
		return g;
	}

	/** The ways of the air: a texture with one row for each way, one vertex for each dot drawn, and how bright the
	 *  photograph is behind the glass of the room. */
	uploadAir(d: AirData): AirGPU {
		const gl = this.gl;
		const texture = (filter: number) => {
			const tex = gl.createTexture();
			if (!tex) throw new Error('texture');
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			return tex;
		};
		// read texel by texel: float textures need no extension for that
		const tex = texture(gl.NEAREST);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, d.steps, d.rows, 0, gl.RGBA, gl.FLOAT, d.tex);
		const pane = texture(gl.LINEAR);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, d.pane.w, d.pane.h, 0, gl.RED, gl.UNSIGNED_BYTE, d.pane.data);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
		gl.bindTexture(gl.TEXTURE_2D, null);
		const vao = gl.createVertexArray();
		if (!vao) throw new Error('vao');
		gl.bindVertexArray(vao);
		const bufs = [d.a, d.b].map((data, loc) => {
			const buf = this.attr(data, gl.STATIC_DRAW);
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
			return buf;
		});
		gl.bindVertexArray(null);
		const g: AirGPU = { vao, bufs, count: d.count, tex, pane, steps: d.steps, trail: d.trail, period: d.period, gap: d.gap, all: d.all };
		this.owned.add(g);
		this.prime(g, { wind: vao });
		return g;
	}

	/** The building with a window for every night: the picture its walls and windows are read from, a texture for the
	 *  temperatures of the nights, and a buffer its pieces are written to for each frame. */
	uploadMornings(picture: ImageBitmap): MorningsGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray(), none = gl.createVertexArray(), tex = gl.createTexture(), pane = gl.createTexture();
		if (!vao || !none || !tex || !pane) throw new Error('vao');
		const set = (min: number, mag: number) => {
			for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		};
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		gl.generateMipmap(gl.TEXTURE_2D);
		set(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
		gl.bindTexture(gl.TEXTURE_2D, pane);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, STEPS + SAID, MANY + 1, 0, gl.RED, gl.FLOAT, null);
		set(gl.NEAREST, gl.NEAREST);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.bindVertexArray(vao);
		const inst = this.attr(new Float32Array(PIECES * PIECE), gl.DYNAMIC_DRAW);
		for (let i = 0; i < PIECE / 4; i++) {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribPointer(i, 4, gl.FLOAT, false, PIECE * 4, i * 16);
			gl.vertexAttribDivisor(i, 1);
		}
		gl.bindVertexArray(null);
		const g: MorningsGPU = { vao, none, bufs: [inst], count: 0, tex, pane, inst, state: newMornings() };
		this.owned.add(g);
		this.prime(g, { piece: vao, slab: vao, thread: none, grain: none });
		return g;
	}

	drawMornings(g: MorningsGPU, l: Lay, pieces: number, d: MorningsDraw) {
		const pp = this.progs.piece, sp = this.progs.slab, tp = this.progs.thread, np = this.progs.grain;
		if (!pp || !sp || !tp || !np || d.alpha <= 0.002) return;
		const gl = this.gl, s = g.state, t = d.work;
		const over = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
		const hour = d.door ? HOURS + 1 : hourAt(t), past = d.door ? 1 : over(NIGHT.past, NIGHT.now), go = d.door ? 1 : over(NIGHT.go, NIGHT.go + 1.4), dawn = d.door ? 1 : Math.min(1, Math.max(0, hour / HOURS)) ** 1.5;
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, g.pane);
		if (s.fresh) {
			gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, STEPS, MANY + 1, gl.RED, gl.FLOAT, s.temps);
			s.fresh = false;
		}
		gl.texSubImage2D(gl.TEXTURE_2D, 0, STEPS, 0, SAID, MANY + 1, gl.RED, gl.FLOAT, s.said);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, g.tex);
		gl.bindBuffer(gl.ARRAY_BUFFER, g.inst);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.pieces, 0, pieces * PIECE);
		for (const pr of [pp, sp, tp, np]) {
			gl.useProgram(pr.p);
			gl.uniform1f(this.loc(pr, 'uWater'), l.water);
			gl.uniform1f(this.loc(pr, 'uK'), l.k);
			gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
			this.hush(pr, d.tell);
		}
		for (const pr of [tp, np]) {
			gl.useProgram(pr.p);
			gl.uniform1i(this.loc(pr, 'uNights'), 1);
			gl.uniform4f(this.loc(pr, 'uAxis'), l.x0, l.x1, l.y0, l.deg);
			gl.uniform4f(this.loc(pr, 'uFrame'), (l.left + l.bay) / 2, l.top + EDGE * l.by, l.bx, l.by);
			gl.uniform1f(this.loc(pr, 'uBay'), l.bay);
			gl.uniform1f(this.loc(pr, 'uPast'), past);
			gl.uniform1f(this.loc(pr, 'uMark'), s.mark);
			gl.uniform1f(this.loc(pr, 'uMarkA'), s.markA);
			gl.uniform1f(this.loc(pr, 'uMarkGo'), s.markGo);
		}
		const mirror = (pr: Prog, m: number) => gl.uniform1f(this.loc(pr, 'uMirror'), m);
		/** dots found from their number alone */
		const grain = (kind: number, many: number, across: number, down = 1, both = true) => {
			gl.uniform1f(this.loc(np, 'uKind'), kind);
			gl.uniform2f(this.loc(np, 'uGrid'), across, down);
			for (const m of both ? [1, 0] : [0]) {
				mirror(np, m);
				gl.drawArrays(gl.POINTS, 0, many);
			}
		};
		const paint = () => {
			gl.useProgram(np.p);
			gl.bindVertexArray(g.none);
			gl.uniform1f(this.loc(np, 'uCell'), d.cell);
			gl.uniform1f(this.loc(np, 'uDot'), d.dot);
			gl.uniform1f(this.loc(np, 'uHour'), hour);
			gl.uniform1f(this.loc(np, 'uStart'), s.start);
			gl.uniform1f(this.loc(np, 'uDawn'), dawn);
			gl.uniform1f(this.loc(np, 'uGo'), go);
			gl.uniform1f(this.loc(np, 'uAdd'), 1);
			gl.uniform1f(this.loc(np, 'uRim'), d.rim);
		};
		paint();
		const across = Math.ceil(l.w / d.cell), down = Math.ceil(l.water / d.cell);
		grain(0, across * down, across, down);
		// what the building hides
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		gl.useProgram(sp.p);
		gl.uniform4f(this.loc(sp, 'uInk'), BG[0], BG[1], BG[2], 1);
		gl.bindVertexArray(g.vao);
		gl.depthMask(true);
		for (const m of [1, 0]) {
			mirror(sp, m);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pieces);
		}
		gl.depthMask(false);
		// the nights: the glow around them, then the threads
		gl.useProgram(tp.p);
		gl.uniform1f(this.loc(tp, 'uWide'), d.thread);
		gl.bindVertexArray(g.none);
		for (const [m, halo] of [[0, 1], [1, 0], [0, 0]]) {
			mirror(tp, m);
			gl.uniform1f(this.loc(tp, 'uHalo'), halo);
			gl.uniform1f(this.loc(tp, 'uSoft'), Math.max(m, halo));
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, STEPS * 2, MANY + 1);
		}
		// the building
		gl.useProgram(pp.p);
		gl.uniform1i(this.loc(pp, 'uFace'), 0);
		gl.uniform4f(this.loc(pp, 'uGlass'), face.ww, face.wh, face.low.ww, face.low.h);
		gl.uniform1f(this.loc(pp, 'uDot'), d.dot);
		gl.uniform1f(this.loc(pp, 'uGain'), d.gain);
		gl.uniform1f(this.loc(pp, 'uDark'), d.dark);
		gl.uniform1f(this.loc(pp, 'uShare'), s.count / MANY);
		gl.uniform1f(this.loc(pp, 'uAdd'), 1);
		gl.uniform1f(this.loc(pp, 'uRim'), d.rim);
		gl.bindVertexArray(g.vao);
		let most = 0;
		for (let i = 0; i < pieces; i++) most = Math.max(most, s.pieces[i * PIECE + 24] * s.pieces[i * PIECE + 25]);
		for (const m of [1, 0]) {
			mirror(pp, m);
			gl.drawArraysInstanced(gl.POINTS, 0, most, pieces);
		}
		gl.disable(gl.DEPTH_TEST);
		gl.depthMask(true);
		paint();
		grain(3, MANY * 18, 18);
		const stones = Math.round(l.w / (d.cell * 0.62));
		grain(1, stones, stones, 1, false);
		grain(2, 1500, 1500);
		grain(4, 90, 1, 1, false);
		grain(5, MANY, 1, 1, false);
		if (!d.door && t < NIGHT.eight + 2.4) grain(6, MANY * 60, 60, 1, false);
		if (s.markGo > 0 && s.markGo < 1) grain(7, 160, 160, 1, false);
		gl.bindVertexArray(null);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, null);
	}

	/** The ground under a place: its dots, the pipes that run through it, what comes down on it, and its warmth through the year. */
	uploadEarth(d: EarthData): EarthGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray(), walls = gl.createVertexArray(), strings = gl.createVertexArray(), none = gl.createVertexArray(), tex = gl.createTexture();
		if (!vao || !walls || !strings || !none || !tex) throw new Error('vao');
		const put = (data: Float32Array, loc: number, each: number) => {
			const b = this.attr(data, gl.STATIC_DRAW);
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
			gl.vertexAttribDivisor(loc, each);
			return b;
		};
		gl.bindVertexArray(vao);
		const bufs = [put(d.pos, 0, 0), put(d.own, 1, 0)];
		gl.bindVertexArray(strings);
		bufs.push(put(d.pipes, 0, 1));
		gl.bindVertexArray(none);
		bufs.push(put(d.falls, 0, 1));
		gl.bindVertexArray(walls);
		bufs.push(put(d.wall, 0, 0), put(d.way, 1, 0), put(d.kind, 2, 0));
		gl.bindVertexArray(null);
		const { field } = d, [wide, high] = FINE;
		gl.bindTexture(gl.TEXTURE_3D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage3D(gl.TEXTURE_3D, 0, gl.R16F, wide, high, field.length / (wide * high), 0, gl.RED, gl.FLOAT, field);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
		gl.bindTexture(gl.TEXTURE_3D, null);
		const g: EarthGPU = { vao, walls: { vao: walls, count: d.walls }, strings, none, bufs, tex, count: d.count, many: d.many, drops: d.drops };
		this.owned.add(g);
		this.prime(g, { soil: vao, pipe: strings, glow: null, rain: none, concrete: walls });
		return g;
	}

	drawEarth(g: EarthGPU, s: EarthState, d: EarthDraw) {
		const sp = this.progs.soil, cp = this.progs.concrete, pp = this.progs.pipe, gp = this.progs.glow, rp = this.progs.rain;
		if (!sp || !cp || !pp || !gp || !rp || d.alpha <= 0.002 || s.open <= 0) return;
		const gl = this.gl, l = s.lay;
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_3D, g.tex);
		for (const pr of [sp, cp, pp, gp, rp]) {
			gl.useProgram(pr.p);
			gl.uniform1i(this.loc(pr, 'uField'), 0);
			gl.uniform1f(this.loc(pr, 'uSnap'), s.snap);
			gl.uniform1f(this.loc(pr, 'uEye'), s.eye);
			gl.uniform1f(this.loc(pr, 'uOpen'), s.open);
			gl.uniform4f(this.loc(pr, 'uStore'), l.x - s.cam[0] * (l.px / METRE), l.y, l.px, s.flow);
			gl.uniform4f(this.loc(pr, 'uSun'), l.x, s.sun[0], l.sun[2], s.sun[1]);
			gl.uniform4f(this.loc(pr, 'uWeather'), s.rain, s.snow, s.cover, s.sun[2]);
			gl.uniform4fv(this.loc(pr, 'uAir'), s.air);
			gl.uniform3fv(this.loc(pr, 'uFront'), s.front);
			gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
			this.hush(pr, d.tell);
		}
		gl.useProgram(gp.p);
		gl.uniform4f(this.loc(gp, 'uSheet'), 0, 0, l.w, l.h);
		gl.bindVertexArray(null);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		gl.useProgram(pp.p);
		gl.uniform1f(this.loc(pp, 'uWide'), d.thread);
		gl.uniform1fv(this.loc(pp, 'uTemp'), s.water);
		gl.bindVertexArray(g.strings);
		for (const aura of [1, 0]) {
			gl.uniform1f(this.loc(pp, 'uAura'), aura);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (PIPE + 1) * 2, g.many);
		}
		gl.useProgram(sp.p);
		gl.uniform1f(this.loc(sp, 'uDot'), d.dot);
		gl.uniform1f(this.loc(sp, 'uGain'), d.gain);
		gl.uniform1f(this.loc(sp, 'uShare'), d.share);
		gl.uniform1f(this.loc(sp, 'uEven'), s.lay.even);
		gl.uniform1f(this.loc(sp, 'uAdd'), 1);
		gl.uniform1f(this.loc(sp, 'uRim'), d.rim);
		gl.bindVertexArray(g.vao);
		gl.drawArrays(gl.POINTS, 0, g.count);
		gl.useProgram(cp.p);
		gl.uniform1f(this.loc(cp, 'uDot'), d.fine);
		gl.uniform1f(this.loc(cp, 'uGain'), d.gain);
		gl.uniform1f(this.loc(cp, 'uShare'), d.walls);
		gl.uniform1f(this.loc(cp, 'uAdd'), 1);
		gl.uniform1f(this.loc(cp, 'uRim'), d.rim);
		gl.bindVertexArray(g.walls.vao);
		gl.drawArrays(gl.POINTS, 0, g.walls.count);
		gl.useProgram(rp.p);
		gl.uniform1f(this.loc(rp, 'uSize'), l.k);
		gl.bindVertexArray(g.none);
		for (const [snows, much] of [[0, s.rain], [1, s.snow]]) {
			if (much <= 0) continue;
			gl.uniform1f(this.loc(rp, 'uSnows'), snows);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(g.drops * d.share));
		}
		gl.bindVertexArray(null);
		gl.bindTexture(gl.TEXTURE_3D, null);
	}

	/** The falls: everything in them is found from its number; only the building's front is read from a picture. */
	uploadFalls(picture: ImageBitmap): FallsGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray(), tex = gl.createTexture(), noise = gl.createTexture();
		if (!vao || !tex || !noise) throw new Error('vao');
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.bindTexture(gl.TEXTURE_2D, noise);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, CHANCE, CHANCE, 0, gl.RED, gl.UNSIGNED_BYTE, chances());
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		gl.bindTexture(gl.TEXTURE_2D, null);
		const g: FallsGPU = { vao, bufs: [], count: 0, tex, noise };
		this.owned.add(g);
		this.prime(g, { veil: vao, drop: vao, house: vao });
		return g;
	}

	drawFalls(g: FallsGPU, l: FallsLay, s: FallsState, d: FallsDraw) {
		const sp = this.progs.veil, dp = this.progs.drop, hp = this.progs.house;
		if (!sp || !dp || !hp || d.alpha <= 0.002) return;
		const gl = this.gl;
		for (const pr of [sp, dp, hp]) {
			gl.useProgram(pr.p);
			gl.uniform1f(this.loc(pr, 'uWater'), l.water);
			gl.uniform1f(this.loc(pr, 'uK'), l.k);
			gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
			this.hush(pr, d.tell);
			gl.uniform1i(this.loc(pr, 'uNoise'), 1);
			gl.uniform1f(this.loc(pr, 'uWork'), s.clock);
			gl.uniform1f(this.loc(pr, 'uUnit'), l.unit);
			gl.uniform4fv(this.loc(pr, 'uFall'), l.y);
			gl.uniform4fv(this.loc(pr, 'uBody'), l.body);
			gl.uniform3fv(this.loc(pr, 'uSteps'), l.steps.flat());
			gl.uniform4fv(this.loc(pr, 'uPool'), l.pool);
			gl.uniform4fv(this.loc(pr, 'uHouse'), l.houses[0].at);
			gl.uniform4f(this.loc(pr, 'uOn'), FIRE.pour, s.fill, s.fire, s.there);
			gl.uniform4f(this.loc(pr, 'uLook'), s.front, s.cool, s.look, s.pool);
			gl.uniform1f(this.loc(pr, 'uDot'), d.dot);
			gl.uniform1f(this.loc(pr, 'uAdd'), 1);
			gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
		}
		gl.bindVertexArray(g.vao);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, g.noise);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, g.tex);
		gl.useProgram(hp.p);
		gl.uniform1i(this.loc(hp, 'uFace'), 0);
		gl.uniform1f(this.loc(hp, 'uDark'), d.dark);
		for (const { at, cut } of l.houses) {
			const across = Math.round(at[2] / d.cell), down = Math.round(at[3] / d.cell);
			gl.uniform4fv(this.loc(hp, 'uHouse'), at);
			gl.uniform3fv(this.loc(hp, 'uCut'), cut);
			gl.uniform2f(this.loc(hp, 'uGrid'), across, down);
			for (const m of [1, 0]) {
				gl.uniform1f(this.loc(hp, 'uMirror'), m);
				gl.drawArrays(gl.POINTS, 0, across * down);
			}
		}
		const size = (l.w * l.h) / (1440 * 900), across = Math.min(1, (l.pool[1] - l.pool[0]) / 1440), pours = s.clock > FIRE.pour;
		const dots = (kind: number, many: number, mirror: number) => {
			gl.uniform1f(this.loc(dp, 'uKind'), kind);
			gl.uniform1f(this.loc(dp, 'uMirror'), mirror);
			gl.drawArrays(gl.POINTS, 0, Math.round(many * d.share));
		};
		gl.useProgram(dp.p);
		dots(4, 46000 * size, 0);
		dots(6, 420 * size, 0);
		if (pours) dots(0, 30000 * l.k, 1);
		dots(3, 34000 * l.k * across, 0);
		gl.useProgram(sp.p);
		const top = Math.max(0, l.y[0] - 190 * l.k);
		gl.uniform4f(this.loc(sp, 'uSheet'), 0, top, l.w, l.water + 40 * l.k - top);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		gl.useProgram(dp.p);
		if (pours) {
			dots(0, 11000 * l.k, 0);
			dots(1, 700 * l.k, 0);
			dots(2, 9000 * l.k, 0);
			dots(5, 26000 * l.k * across, 0);
			dots(7, 11000 * l.k, 0);
		}
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.bindVertexArray(null);
	}

	/** The skyline of a day: the picture its walls and windows are read from, a table for the lines of the network, and a buffer
	 *  the windows are written to for each frame. */
	uploadSkyline(picture: ImageBitmap): SkylineGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray(), none = gl.createVertexArray(), tex = gl.createTexture(), pane = gl.createTexture();
		if (!vao || !none || !tex || !pane) throw new Error('vao');
		const set = (min: number, mag: number) => {
			for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		};
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		gl.generateMipmap(gl.TEXTURE_2D);
		set(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
		gl.bindTexture(gl.TEXTURE_2D, pane);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, LINES, ROWS, 0, gl.RGBA, gl.FLOAT, null);
		set(gl.NEAREST, gl.NEAREST);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.bindVertexArray(vao);
		const inst = this.attr(new Float32Array(STOREYS * STOREY), gl.DYNAMIC_DRAW);
		for (let i = 0; i < STOREY / 4; i++) {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STOREY * 4, i * 16);
			gl.vertexAttribDivisor(i, 1);
		}
		gl.bindVertexArray(null);
		const g: SkylineGPU = { vao, none, bufs: [inst], count: 0, tex, pane, inst, state: newSkyline() };
		this.owned.add(g);
		this.prime(g, { tower: vao, wall: vao, line: none });
		return g;
	}

	drawSkyline(g: SkylineGPU, c: City, net: Net, pieces: number, d: SkylineDraw) {
		const tp = this.progs.tower, wp = this.progs.wall, lp = this.progs.line;
		if (!tp || !wp || !lp || d.alpha <= 0.002) return;
		const gl = this.gl, s = g.state, t = d.work, over = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, g.pane);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, LINES, ROWS, gl.RGBA, gl.FLOAT, net.table);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, g.tex);
		gl.bindBuffer(gl.ARRAY_BUFFER, g.inst);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.pieces, 0, pieces * STOREY);
		for (const pr of [tp, wp, lp]) {
			gl.useProgram(pr.p);
			gl.uniform1f(this.loc(pr, 'uWater'), c.water);
			gl.uniform1f(this.loc(pr, 'uK'), c.k);
			gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
			this.hush(pr, d.tell);
			gl.uniform1f(this.loc(pr, 'uDot'), d.dot);
			gl.uniform1f(this.loc(pr, 'uAdd'), 1);
			gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
		}
		const mirror = (pr: Prog, m: number) => gl.uniform1f(this.loc(pr, 'uMirror'), m);
		/** dots found from their number alone: so many things of so many dots, in the water (1) and over it (0) */
		const lines = (kind: number, many: number, dots: number, more = 0, sides = [1, 0]) => {
			gl.uniform1f(this.loc(lp, 'uKind'), kind);
			gl.uniform2f(this.loc(lp, 'uGrid'), dots, more);
			for (const m of sides) {
				mirror(lp, m);
				gl.drawArrays(gl.POINTS, 0, many * dots);
			}
		};
		const x0 = xAt(c, 0), hour = xAt(c, 1) - x0;
		gl.useProgram(lp.p);
		gl.uniform1i(this.loc(lp, 'uLines'), 1);
		gl.uniform1f(this.loc(lp, 'uCell'), d.cell);
		gl.uniform1f(this.loc(lp, 'uWork'), t);
		gl.uniform1f(this.loc(lp, 'uNow'), s.now);
		gl.uniform2f(this.loc(lp, 'uUp'), sunUp[0], sunUp[1]);
		const light = lightAt(s.now);
		gl.uniform2f(this.loc(lp, 'uLight'), ...light);
		gl.uniform3fv(this.loc(lp, 'uSky'), skyAt(s.now));
		gl.uniform4f(this.loc(lp, 'uDays'), x0, hour, 0.58 * c.water * 0.9, c.day.hours);
		gl.uniform1f(this.loc(lp, 'uGo'), over(DAY.fade, DAY.fade + 1));
		// the sky of the day with its sun, and what the houses hide of it: first in the water, then over it
		const across = Math.ceil(c.w / d.cell) + 2, down = Math.ceil(c.water / d.cell);
		const sky = (m: number) => {
			gl.useProgram(lp.p);
			gl.bindVertexArray(g.none);
			lines(0, down, across, down, [m]);
			if (!m) lines(2, 73, DOTS.sun, 0, [m]);
			lines(3, 1, DOTS.now, 0, [m]);
		};
		const houses = (m: number) => {
			gl.useProgram(wp.p);
			gl.uniform4f(this.loc(wp, 'uInk'), BG[0], BG[1], BG[2], 1);
			gl.bindVertexArray(g.vao);
			mirror(wp, m);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pieces);
		};
		sky(1);
		houses(1);
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		houses(0);
		gl.depthMask(false);
		sky(0);
		// the towers
		gl.useProgram(tp.p);
		gl.uniform1i(this.loc(tp, 'uFace'), 0);
		gl.uniform2f(this.loc(tp, 'uGlass'), face.ww, face.wh);
		gl.uniform1f(this.loc(tp, 'uDot'), d.dot * d.fine);
		gl.uniform1f(this.loc(tp, 'uGain'), d.gain);
		gl.uniform1f(this.loc(tp, 'uDark'), d.dark);
		gl.uniform2f(this.loc(tp, 'uLight'), ...light);
		gl.bindVertexArray(g.vao);
		let most = 0;
		for (let i = 0; i < pieces; i++) most = Math.max(most, s.pieces[i * STOREY + 24] * s.pieces[i * STOREY + 25]);
		for (const m of [1, 0]) {
			mirror(tp, m);
			gl.drawArraysInstanced(gl.POINTS, 0, most, pieces);
		}
		gl.disable(gl.DEPTH_TEST);
		gl.depthMask(true);
		// the network, and what runs through it
		gl.useProgram(lp.p);
		gl.bindVertexArray(g.none);
		const stones = Math.round(c.w / (d.cell * 0.62));
		lines(1, 1, stones, 0, [0]);
		lines(4, net.edges, DOTS.edge);
		lines(5, net.nodes, 26);
		if (t < DAY.first + 1.4) lines(6, net.lights, DOTS.light);
		if (t > DAY.first - 0.2 && t < DAY.last + 0.6) lines(8, c.day.n, DOTS.fall, net.nodes - c.day.n);
		if (t > DAY.shift) lines(7, net.flights, DOTS.flight);
		if (t > DAY.shift - 0.6) lines(9, c.day.n * WIRES, DOTS.wire, net.nodes - c.day.n, [0]);
		gl.bindVertexArray(null);
	}

	/** The nights of practice: the picture its walls and windows are read from, a table for the lines of the network, one for the
	 *  days, and a buffer the windows are written to for each frame. */
	uploadSuns(picture: ImageBitmap, many: number): SunsGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray(), none = gl.createVertexArray(), tex = gl.createTexture(), pane = gl.createTexture(), days = gl.createTexture();
		if (!vao || !none || !tex || !pane || !days) throw new Error('vao');
		const set = (min: number, mag: number) => {
			for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		};
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		gl.generateMipmap(gl.TEXTURE_2D);
		set(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
		gl.bindTexture(gl.TEXTURE_2D, pane);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, WIDE, DEEP, 0, gl.RGBA, gl.FLOAT, null);
		set(gl.NEAREST, gl.NEAREST);
		gl.bindTexture(gl.TEXTURE_2D, days);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, many, 2, 0, gl.RGBA, gl.FLOAT, daysFor(many));
		set(gl.NEAREST, gl.NEAREST);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.bindVertexArray(vao);
		const inst = this.attr(new Float32Array(PANES * PANE), gl.DYNAMIC_DRAW);
		for (let i = 0; i < PANE / 4; i++) {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribPointer(i, 4, gl.FLOAT, false, PANE * 4, i * 16);
			gl.vertexAttribDivisor(i, 1);
		}
		gl.bindVertexArray(null);
		const g: SunsGPU = { vao, none, bufs: [inst], count: 0, tex, pane, days, inst, many, state: newSuns() };
		this.owned.add(g);
		this.prime(g, { pane: vao, wall: vao, silk: none, mote: none });
		return g;
	}

	drawSuns(g: SunsGPU, l: SunsLay, net: SunsNet, pieces: number, d: SunsDraw) {
		const pp = this.progs.pane, wp = this.progs.wall, sp = this.progs.silk, mp = this.progs.mote;
		if (!pp || !wp || !sp || !mp || d.alpha <= 0.002) return;
		const gl = this.gl, s = g.state, t = d.work, real = realAt(l, t, s.rest), day = dayAt(t), crowd = crowdAt(s.at), slim = l.kind !== 'wide';
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, g.days);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, g.pane);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WIDE, DEEP, gl.RGBA, gl.FLOAT, net.table);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, g.tex);
		gl.bindBuffer(gl.ARRAY_BUFFER, g.inst);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.pieces, 0, pieces * PANE);
		for (const pr of [pp, wp, sp, mp]) {
			gl.useProgram(pr.p);
			gl.uniform1f(this.loc(pr, 'uWater'), l.water);
			gl.uniform1f(this.loc(pr, 'uK'), l.k);
			gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
			this.hush(pr, d.tell);
			gl.uniform1f(this.loc(pr, 'uDot'), d.dot);
			gl.uniform1f(this.loc(pr, 'uAdd'), 1);
			gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
			gl.uniform1i(this.loc(pr, 'uNet'), 1);
			gl.uniform1i(this.loc(pr, 'uDays'), 2);
			gl.uniform1f(this.loc(pr, 'uWork'), t);
			gl.uniform1f(this.loc(pr, 'uCrowd'), crowd);
			gl.uniform1f(this.loc(pr, 'uDay'), day);
			gl.uniform1f(this.loc(pr, 'uAsk'), byHand(s) ? s.at + 0.013 : -1);
			gl.uniform4f(this.loc(pr, 'uDome'), l.mid, l.round, l.off, yawAt(t, s.run));
			gl.uniform4fv(this.loc(pr, 'uReal'), real);
		}
		const mirror = (pr: Prog, m: number) => gl.uniform1f(this.loc(pr, 'uMirror'), m);
		/** dots found from their number alone, in the water (1) or over it (0) */
		const motes = (kind: number, many: number, m = 0, across = 0, down = 0) => {
			gl.uniform1f(this.loc(mp, 'uKind'), kind);
			gl.uniform2f(this.loc(mp, 'uGrid'), across, down);
			mirror(mp, m);
			gl.drawArrays(gl.POINTS, 0, Math.round(many));
		};
		const ribbons = (kind: number, many: number, along: number, wide: number, halo: number) => {
			gl.uniform1f(this.loc(sp, 'uKind'), kind);
			gl.uniform1f(this.loc(sp, 'uMany'), along);
			gl.uniform1f(this.loc(sp, 'uWide'), wide);
			gl.uniform1f(this.loc(sp, 'uHalo'), halo);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, along * 2, many);
		};
		const houses = (m: number) => {
			gl.useProgram(wp.p);
			gl.uniform4f(this.loc(wp, 'uInk'), BG[0], BG[1], BG[2], 1);
			gl.bindVertexArray(g.vao);
			mirror(wp, m);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pieces);
		};
		const across = Math.ceil(l.w / d.cell) + 2, down = Math.ceil(l.water / d.cell), flown = t > NIGHTS.first, left = settled(t);
		gl.useProgram(sp.p);
		gl.uniform1f(this.loc(sp, 'uEach'), eachAt(s.at, g.many) * (slim ? 1.15 : 1) * Math.sqrt(Math.min(1, l.round / 420)));
		gl.useProgram(mp.p);
		gl.uniform1f(this.loc(mp, 'uCell'), d.cell);
		gl.uniform1f(this.loc(mp, 'uAll'), g.many);
		gl.uniform1f(this.loc(mp, 'uShow'), left);
		gl.uniform1f(this.loc(mp, 'uGo'), Math.min(1, Math.max(0, (t - NIGHTS.fade) / 0.9)));
		gl.uniform4f(this.loc(mp, 'uTower'), l.tower.x, l.tower.y, l.tower.w, l.tower.h);
		gl.bindVertexArray(g.none);
		// what the water has of the sky, and the dark of the houses in it
		motes(0, across * down, 1, across, down);
		if (flown) {
			motes(2, 40000 * d.share, 1);
			if (t < NIGHTS.last + 1.2) motes(4, g.many * 2, 1);
		}
		houses(1);
		gl.useProgram(mp.p);
		gl.bindVertexArray(g.none);
		if (real[2] > 0) motes(6, 1500 * d.share, 1);
		if (flown && t < NIGHTS.last) motes(6, 9600 * d.share, 1, 12);
		// the sky, and what the houses hide of it
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		houses(0);
		gl.depthMask(false);
		gl.useProgram(mp.p);
		gl.bindVertexArray(g.none);
		motes(0, across * down, 0, across, down);
		if (flown) {
			gl.useProgram(sp.p);
			gl.uniform1f(this.loc(sp, 'uShow'), left);
			if (crowd < 0.98) ribbons(0, Math.min(g.many, 80), 72, 26 * l.k, 1);
			ribbons(0, g.many, 72, slim ? 1.0 : 1.15, 0);
			if (real[2] > 0) {
				ribbons(1, 1, 72, 34 * l.k, 1);
				ribbons(1, 1, 72, 2.2, 0);
			}
			gl.useProgram(mp.p);
			motes(3, g.many * 13);
			if (t < NIGHTS.last + 1.2) motes(4, g.many * 2);
			if (real[2] > 0) motes(5, 4);
		}
		// the town
		gl.useProgram(pp.p);
		gl.uniform1i(this.loc(pp, 'uFace'), 0);
		gl.uniform2f(this.loc(pp, 'uGlass'), face.ww, face.wh);
		gl.uniform1f(this.loc(pp, 'uDot'), d.dot * d.fine);
		gl.uniform1f(this.loc(pp, 'uGain'), d.gain);
		gl.uniform1f(this.loc(pp, 'uDark'), d.dark);
		gl.uniform1f(this.loc(pp, 'uShine'), crowd * left);
		gl.uniform1f(this.loc(pp, 'uMid'), l.mid);
		gl.uniform4f(this.loc(pp, 'uTower'), l.tower.x, l.tower.y, l.tower.w, l.tower.h);
		gl.bindVertexArray(g.vao);
		let most = 0;
		for (let i = 0; i < pieces; i++) most = Math.max(most, s.pieces[i * PANE + 24] * s.pieces[i * PANE + 25]);
		for (const m of [1, 0]) {
			mirror(pp, m);
			gl.drawArraysInstanced(gl.POINTS, 0, most, pieces);
		}
		gl.disable(gl.DEPTH_TEST);
		gl.depthMask(true);
		// the network, and what runs through it
		const shown = netShown(t);
		gl.bindVertexArray(g.none);
		gl.useProgram(mp.p);
		gl.uniform1f(this.loc(mp, 'uShow'), shown);
		motes(1, l.w / (d.cell * 0.62), 0, l.w / (d.cell * 0.62));
		if (t > NIGHTS.give - 0.6) {
			gl.useProgram(sp.p);
			gl.uniform1f(this.loc(sp, 'uShow'), shown);
			ribbons(2, net.lines, 40, 20 * l.k, 1);
			ribbons(2, net.lines, 40, 1.1, 0);
			gl.useProgram(mp.p);
			motes(7, net.nodes * 3);
			const swarm = 21000 * d.share;
			if (t > NIGHTS.give && t < NIGHTS.taken + 0.4) for (const m of [1, 0]) motes(8, swarm, m);
			if (t > NIGHTS.high) for (const m of [1, 0]) motes(9, swarm * 0.07, m);
		}
		gl.bindVertexArray(null);
	}

	/** The city that teaches itself: the picture its houses are read from, a table for the ways of the river, the network and the
	 *  threads between the roofs, and a buffer the houses are written to for each frame. */
	uploadCity(picture: ImageBitmap): CityGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray(), none = gl.createVertexArray(), tex = gl.createTexture(), pane = gl.createTexture();
		if (!vao || !none || !tex || !pane) throw new Error('vao');
		const set = (min: number, mag: number) => {
			for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		};
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		gl.generateMipmap(gl.TEXTURE_2D);
		set(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
		gl.bindTexture(gl.TEXTURE_2D, pane);
		set(gl.NEAREST, gl.NEAREST);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.bindVertexArray(vao);
		const inst = this.attr(new Float32Array((ALL - 3) * HOUSE), gl.DYNAMIC_DRAW);
		for (let i = 0; i < HOUSE / 4; i++) {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribPointer(i, 4, gl.FLOAT, false, HOUSE * 4, i * 16);
			gl.vertexAttribDivisor(i, 1);
		}
		gl.bindVertexArray(null);
		const g: CityGPU = { vao, none, bufs: [inst], count: 0, tex, pane, inst, key: '' };
		this.owned.add(g);
		this.prime(g, { river: none, net: none, town: vao, townWall: vao });
		return g;
	}

	/** The houses behind the plaza, before the plaza itself is drawn over them. */
	drawTown(g: CityGPU, s: TaughtState, d: CityDraw) {
		const tp = this.progs.town, wp = this.progs.townWall, houses = s.ways.town.length;
		if (!tp || !wp || d.alpha <= 0.002) return;
		/** how many dots a house is drawn with (none before it stands) */
		const dots = (i: number) => (s.houses[i * HOUSE + 9] > 0.002 ? (s.houses[i * HOUSE + 12] + s.houses[i * HOUSE + 14]) * s.houses[i * HOUSE + 13] : 0);
		let most = 0;
		for (let i = 0; i < houses; i++) most = Math.max(most, dots(i));
		if (!most) return;
		const gl = this.gl;
		gl.bindBuffer(gl.ARRAY_BUFFER, g.inst);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.houses);
		gl.bindVertexArray(g.vao);
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		gl.useProgram(wp.p);
		gl.uniform4f(this.loc(wp, 'uInk'), BG[0], BG[1], BG[2], 1);
		for (const side of [0, 1]) {
			gl.uniform1f(this.loc(wp, 'uSide'), side);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, houses);
		}
		gl.depthMask(false);
		gl.useProgram(tp.p);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, g.tex);
		gl.uniform1i(this.loc(tp, 'uFace'), 0);
		gl.uniform1f(this.loc(tp, 'uDot'), d.dot * 0.8);
		gl.uniform1f(this.loc(tp, 'uAlpha'), d.alpha);
		gl.uniform1f(this.loc(tp, 'uAdd'), 1);
		gl.uniform1f(this.loc(tp, 'uRim'), d.rim);
		this.hush(tp, d.tell);
		// (each with its own number: they are of very different sizes)
		const from = (i: number) => {
			for (let k = 0; k < HOUSE / 4; k++) gl.vertexAttribPointer(k, 4, gl.FLOAT, false, HOUSE * 4, i * HOUSE * 4 + k * 16);
		};
		for (let i = 0; i < houses; i++) {
			const many = dots(i);
			if (!many) continue;
			from(i);
			gl.drawArraysInstanced(gl.POINTS, 0, many, 1);
		}
		from(0);
		gl.depthMask(true);
		gl.disable(gl.DEPTH_TEST);
		gl.bindVertexArray(null);
	}

	/** What goes from one building to the next: the river, the network it runs through, the threads from roof to roof. */
	drawLesson(g: CityGPU, s: TaughtState, d: CityDraw) {
		const rp = this.progs.river, np = this.progs.net, w = s.ways;
		if (!rp || !np || d.alpha <= 0.002) return;
		const gl = this.gl, all = w.lanes[0] + w.lanes[1] + w.lanes[2] + w.lanes[3], lessons = [LESSON.one, LESSON.two, LESSON.all, LESSON.home], pace = lessons.map((r) => r.way), runs = lessons.map((r, i) => (s.door ? [i ? 1e6 : r.from, 1e6, r.comes, 0] : [r.from, r.to, r.comes, r.wane]));
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, g.pane);
		if (g.key !== w.key) {
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, all, WAYS, 0, gl.RGBA, gl.FLOAT, w.table);
			g.key = w.key;
		}
		gl.bindVertexArray(g.none);
		for (const pr of [rp, np]) {
			gl.useProgram(pr.p);
			gl.uniform1i(this.loc(pr, 'uWays'), 0);
			gl.uniform1f(this.loc(pr, 'uWork'), d.work);
			gl.uniform1f(this.loc(pr, 'uDot'), d.dot);
			gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
			gl.uniform1f(this.loc(pr, 'uAdd'), 1);
			gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
			this.hush(pr, d.tell);
		}
		gl.useProgram(rp.p);
		gl.uniform1fv(this.loc(rp, 'uKnots'), KNOTS);
		const river = (mirror: number, body: number, share: number) => {
			gl.uniform1f(this.loc(rp, 'uMirror'), mirror);
			gl.uniform1f(this.loc(rp, 'uBody'), body);
			runs.forEach((run, i) => {
				if (d.work < run[0] || d.work > run[1] + run[2] + Math.max(0, -run[3]) * 4 || (mirror && i > 2)) return;
				// (what comes back is as much as there are who teach)
				gl.uniform1f(this.loc(rp, 'uAlpha'), d.alpha * (i > 2 ? Math.min(1, s.n / (ALL - 1)) : 1));
				const dots = Math.max(3, Math.round(w.dots[i] * share));
				gl.uniform4fv(this.loc(rp, 'uRun'), run);
				gl.uniform1f(this.loc(rp, 'uWay'), pace[i]);
				gl.uniform2f(this.loc(rp, 'uLane'), w.lanes.slice(0, i).reduce((a, n) => a + n, 0), dots);
				gl.drawArrays(gl.POINTS, 0, w.lanes[i] * dots);
			});
		};
		river(1, 0, 0.34);
		river(0, 1, 0.009);
		gl.useProgram(np.p);
		gl.uniform4fv(this.loc(np, 'uRun'), runs.slice(0, 3).flat());
		const net = (kind: number, many: number, dots: number, much: number, mirror = 0) => {
			gl.uniform1f(this.loc(np, 'uKind'), kind);
			gl.uniform2f(this.loc(np, 'uGrid'), dots, much);
			gl.uniform1f(this.loc(np, 'uMirror'), mirror);
			gl.drawArrays(gl.POINTS, 0, many * dots);
		};
		if (s.net > 0.002) {
			net(0, w.lines, 40, s.net, 1);
			net(1, w.nodes, 60, s.net, 1);
			net(0, w.lines, 90, s.net);
			net(1, w.nodes, 90, s.net);
		}
		if (d.work > LESSON.town - 1 && !s.door) {
			const threads = s.own ? (w.upto[Math.round(s.n)] ?? w.threads) : w.threads;
			net(2, threads, 140, 1);
			net(3, threads, 14, 1);
		}
		gl.useProgram(rp.p);
		river(0, 0, 1);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.bindVertexArray(null);
	}

	/** A new building, taught by a whole city: the picture the houses of the city are read from, a table for the ways into the
	 *  network and out of it, and a buffer the houses are written to for each frame. */
	uploadTaught(picture: ImageBitmap): TaughtGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray(), none = gl.createVertexArray(), tex = gl.createTexture(), pane = gl.createTexture();
		if (!vao || !none || !tex || !pane) throw new Error('vao');
		const set = (min: number, mag: number) => {
			for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		};
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		gl.generateMipmap(gl.TEXTURE_2D);
		set(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
		gl.bindTexture(gl.TEXTURE_2D, pane);
		set(gl.NEAREST, gl.NEAREST);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.bindVertexArray(vao);
		const inst = this.attr(new Float32Array(MOST * TEACHER), gl.DYNAMIC_DRAW);
		for (let i = 0; i < TEACHER / 4; i++) {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribPointer(i, 4, gl.FLOAT, false, TEACHER * 4, i * 16);
			gl.vertexAttribDivisor(i, 1);
		}
		gl.bindVertexArray(null);
		const g: TaughtGPU = { vao, none, bufs: [inst], count: 0, tex, pane, inst, key: '' };
		this.owned.add(g);
		this.prime(g, { flow: none, web: none, teacher: vao, hide: vao });
		return g;
	}

	/** The city that teaches, before the plaza is drawn over it. */
	drawTeachers(g: TaughtGPU, s: LessonState, d: CityDraw) {
		const tp = this.progs.teacher, hp = this.progs.hide, houses = s.ways.town.length, at = (i: number, k: number) => s.houses[i * TEACHER + k];
		if (!tp || !hp || d.alpha <= 0.002) return;
		/** how many dots a house is drawn with (none before it is there) */
		const dots = (i: number) => (at(i, 9) > 0.002 ? (at(i, 12) + at(i, 14)) * at(i, 13) : 0);
		if (!s.ways.town.some((_, i) => dots(i))) return;
		const gl = this.gl;
		gl.bindBuffer(gl.ARRAY_BUFFER, g.inst);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.houses);
		gl.bindVertexArray(g.vao);
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		gl.useProgram(hp.p);
		gl.uniform4f(this.loc(hp, 'uInk'), BG[0], BG[1], BG[2], 1);
		for (const side of [0, 1]) {
			gl.uniform1f(this.loc(hp, 'uSide'), side);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, houses);
		}
		gl.depthMask(false);
		gl.useProgram(tp.p);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, g.tex);
		gl.uniform1i(this.loc(tp, 'uFace'), 0);
		gl.uniform1f(this.loc(tp, 'uDot'), d.dot * 0.8 * s.fine);
		gl.uniform1f(this.loc(tp, 'uAlpha'), d.alpha);
		gl.uniform1f(this.loc(tp, 'uAdd'), 1);
		gl.uniform1f(this.loc(tp, 'uRim'), d.rim * s.fine);
		gl.uniform1f(this.loc(tp, 'uFar'), s.lay.city.rows.at(-1)?.[0] ?? 1);
		this.hush(tp, [...(d.tell ?? []), ...s.before]);
		// (each with its own number: they are of very different sizes)
		const from = (i: number) => {
			for (let k = 0; k < TEACHER / 4; k++) gl.vertexAttribPointer(k, 4, gl.FLOAT, false, TEACHER * 4, i * TEACHER * 4 + k * 16);
		};
		gl.uniform1f(this.loc(tp, 'uMirror'), 0);
		for (let i = 0; i < houses; i++) {
			const many = dots(i);
			if (!many) continue;
			from(i);
			gl.drawArraysInstanced(gl.POINTS, 0, many, 1);
		}
		// (the wet ground before them mirrors what is lit at the foot of their fronts)
		gl.disable(gl.DEPTH_TEST);
		gl.uniform1f(this.loc(tp, 'uMirror'), 1);
		gl.uniform1f(this.loc(tp, 'uDot'), d.dot * 1.05);
		for (let i = 0; i < houses; i++) {
			if (!dots(i) || at(i, 8) <= 0.01) continue;
			from(i);
			gl.drawArraysInstanced(gl.POINTS, 0, Math.floor((at(i, 12) * Math.ceil(at(i, 13) * Math.min(1, 2 / at(i, 5)))) / THIN), 1);
		}
		from(0);
		gl.depthMask(true);
		gl.disable(gl.DEPTH_TEST);
		gl.bindVertexArray(null);
	}

	/** What they teach it: the streams of their days, the network they run into, and those to the windows. */
	drawTaught(g: TaughtGPU, s: LessonState, d: CityDraw) {
		const fp = this.progs.flow, wp = this.progs.web, w = s.ways;
		if (!fp || !wp || d.alpha <= 0.002) return;
		const gl = this.gl, all = w.lanes[0] + w.lanes[1] + w.lanes[2];
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, g.pane);
		if (g.key !== w.key) {
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, all, PASSED, 0, gl.RGBA, gl.FLOAT, w.table);
			g.key = w.key;
		}
		gl.bindVertexArray(g.none);
		for (const pr of [fp, wp]) {
			gl.useProgram(pr.p);
			gl.uniform1i(this.loc(pr, 'uWays'), 0);
			gl.uniform1f(this.loc(pr, 'uDot'), d.dot);
			gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
			gl.uniform1f(this.loc(pr, 'uAdd'), 1);
			gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
			this.hush(pr, d.tell);
		}
		const { one, come, think, give, shed, more } = TAUGHT, through = one + come + think;
		// from when, till when, how long the first of it takes · 1: out of the network · how long a dot is on its way, what is drawn of it in the wet ground
		const flows: { run: [number, number, number, number]; way: number; wet: number }[] = [
			// (over the new building the first of them goes on giving with the others)
			{ run: [one, s.lay.down ? 1e6 : shed[1] + 0.3, come, 0], way: 3.6, wet: 0.3 },
			{ run: [more, 1e6, come, 0], way: 4.2, wet: 0.3 },
			{ run: [through, 1e6, give, 1], way: 2.6, wet: 0 }
		];
		gl.useProgram(fp.p);
		gl.uniform4fv(this.loc(fp, 'uPanes'), s.panes);
		gl.uniform1f(this.loc(fp, 'uScale'), s.lay.scale);
		gl.uniform2fv(this.loc(fp, 'uFace'), seenAt(s, faceAt(s, 0, 7)));
		// (the handle has as many of them teach as it is asked for)
		gl.uniform1f(this.loc(fp, 'uOnly'), s.own ? joinsAt(s.n + 1) - more + 0.13 : 1e6);
		const flow = (mirror: number) => {
			gl.uniform1f(this.loc(fp, 'uMirror'), mirror);
			flows.forEach(({ run, way, wet }, i) => {
				const dots = Math.round(w.dots[i] * (mirror ? wet : 1));
				if (dots < 3 || d.work < run[0] || d.work > run[1] + run[2] * 1.5) return;
				// (among many the first is one of them)
				gl.uniform1f(this.loc(fp, 'uAlpha'), d.alpha * (i ? 1 : 1 - 0.55 * Math.min(1, s.joined / 12)));
				gl.uniform1f(this.loc(fp, 'uWork'), s.own && i === 1 ? 1e4 : d.work);
				gl.uniform1fv(this.loc(fp, 'uKnots'), run[3] ? PASSES.out : PASSES.into);
				gl.uniform4fv(this.loc(fp, 'uRun'), run);
				gl.uniform1f(this.loc(fp, 'uWay'), way);
				gl.uniform2f(this.loc(fp, 'uLane'), w.lanes.slice(0, i).reduce((a, n) => a + n, 0), dots);
				gl.drawArrays(gl.POINTS, 0, w.lanes[i] * dots);
			});
		};
		flow(1);
		gl.useProgram(wp.p);
		gl.uniform2f(this.loc(wp, 'uMind'), s.front, s.know);
		gl.uniform1f(this.loc(wp, 'uScale'), s.lay.scale);
		const web = (kind: number, many: number, dots: number, much: number, mirror = 0) => {
			gl.uniform1f(this.loc(wp, 'uKind'), kind);
			gl.uniform2f(this.loc(wp, 'uGrid'), dots, much);
			gl.uniform1f(this.loc(wp, 'uMirror'), mirror);
			gl.drawArrays(gl.POINTS, 0, many * dots);
		};
		if (s.mind > 0.002) {
			web(0, w.lines, 50, s.mind, 1);
			web(1, w.nodes, 70, s.mind, 1);
			web(0, w.lines, 100, s.mind);
			web(1, w.nodes, 130, s.mind);
		}
		gl.useProgram(fp.p);
		flow(0);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.bindVertexArray(null);
	}

	release(g: GPU) {
		if (!this.owned.has(g)) return;
		this.owned.delete(g);
		const gl = this.gl;
		gl.deleteVertexArray(g.vao);
		g.bufs.forEach((b) => gl.deleteBuffer(b));
		if ('tex' in g) gl.deleteTexture((g as AirGPU).tex);
		if ('pane' in g) gl.deleteTexture((g as AirGPU).pane);
		if ('noise' in g) gl.deleteTexture((g as FallsGPU).noise);
		if ('days' in g) gl.deleteTexture((g as SunsGPU).days);
		if ('none' in g) gl.deleteVertexArray((g as MorningsGPU).none);
		if ('strings' in g) gl.deleteVertexArray((g as EarthGPU).strings);
		if ('walls' in g) gl.deleteVertexArray((g as EarthGPU).walls.vao);
	}

	begin(time: number) {
		const gl = this.gl;
		this.time = time;
		if (this.post && !this.post.size(this.canvas.width, this.canvas.height)) {
			this.post.dispose();
			this.post = null;
		}
		this.post?.begin();
		gl.disable(gl.SCISSOR_TEST);
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		if (this.unseen.length) this.firstDraw();
		gl.clearColor(BG[0], BG[1], BG[2], 1);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
	}

	/** The picture is done: it goes to the canvas, its lights with a glow this strong. */
	end(bloom: number, knee = 0.75) {
		this.post?.end(bloom, knee);
	}

	/** Everything drawn after this lands inside `r` (CSS px from the canvas's top-left corner); `sets`: what is drawn there beside
	 *  the dots of a place. */
	view(r: Rect, lens: Lens, sets: SetName[], text: [number, number, number, number], textA: number, nav: number, gust: [number, number, number] = [0, 0, 0]) {
		const gl = this.gl, d = this.dpr;
		const x = Math.round(r.x * d), w = Math.round(r.w * d), h = Math.round(r.h * d);
		const y = this.canvas.height - Math.round(r.y * d) - h;
		gl.enable(gl.SCISSOR_TEST);
		gl.viewport(x, y, w, h);
		gl.scissor(x, y, w, h);
		for (const name of ['cloud', ...sets.flatMap((s) => Object.keys(SETS[s]))] as Name[]) {
			const pr = this.progs[name];
			if (!pr) continue;
			gl.useProgram(pr.p);
			gl.uniform3fv(this.loc(pr, 'uCam'), lens.cam);
			gl.uniform1f(this.loc(pr, 'uF'), lens.f);
			gl.uniform2f(this.loc(pr, 'uRes'), r.w, r.h);
			gl.uniform2fv(this.loc(pr, 'uShift'), lens.shift);
			gl.uniform1f(this.loc(pr, 'uDpr'), d);
			gl.uniform1f(this.loc(pr, 'uFocus'), lens.focus);
			gl.uniform1f(this.loc(pr, 'uAperture'), lens.aperture);
			gl.uniform1f(this.loc(pr, 'uMaxPt'), this.maxPt);
			gl.uniform1f(this.loc(pr, 'uTime'), this.time);
			gl.uniform4fv(this.loc(pr, 'uText'), text);
			gl.uniform1f(this.loc(pr, 'uTextA'), textA);
			gl.uniform1f(this.loc(pr, 'uNav'), nav);
			gl.uniform3fv(this.loc(pr, 'uGust'), gust);
		}
	}

	drawCloud(c: CloudGPU, d: CloudDraw) {
		if (d.alpha <= 0.002) return;
		const gl = this.gl, pr = this.progs.cloud;
		if (!pr) return;
		gl.useProgram(pr.p);
		gl.uniform2f(this.loc(pr, 'uZ'), c.zRange[0], c.zRange[1]);
		gl.uniform1f(this.loc(pr, 'uDot'), d.dot);
		gl.uniform1f(this.loc(pr, 'uCell'), d.cell);
		gl.uniform1f(this.loc(pr, 'uMorph'), d.morph);
		gl.uniform1f(this.loc(pr, 'uGain'), d.gain);
		gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
		gl.uniform1f(this.loc(pr, 'uEdge'), d.edge);
		gl.uniform1f(this.loc(pr, 'uFoot'), d.foot ?? 1);
		gl.uniform3fv(this.loc(pr, 'uZone'), d.zone);
		gl.uniform4fv(this.loc(pr, 'uFade'), d.fade ?? [0, 1, 0, 0]);
		gl.uniform2fv(this.loc(pr, 'uLeave'), d.leave ?? [0, 0]);
		gl.uniform1f(this.loc(pr, 'uAdd'), d.add);
		gl.uniform1f(this.loc(pr, 'uDepth'), d.depth);
		gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
		gl.uniform4fv(this.loc(pr, 'uHearth'), d.hearth ?? [1, 1, 0, 0]);
		gl.uniform4fv(this.loc(pr, 'uPart'), d.part?.at ?? [0, 0, 0, 0]);
		gl.uniform3fv(this.loc(pr, 'uPartK'), d.part?.k ?? [0, 0, 0]);
		gl.uniform4fv(this.loc(pr, 'uSeat'), d.part?.seat ?? [0, 0, 0, 0]);
		gl.uniform1f(this.loc(pr, 'uClose'), d.close ?? 0);
		gl.uniform2fv(this.loc(pr, 'uWet'), d.wet ?? [0, 0]);
		gl.uniform4fv(this.loc(pr, 'uHide'), d.hide ?? [0, 0, 0, 0]);
		gl.uniform1f(this.loc(pr, 'uPaned'), d.taught?.climb[3] ?? (d.lesson ? Math.max(d.lesson.dark, 0.001) : 0));
		if (d.taught) {
			gl.uniform4fv(this.loc(pr, 'uPanes'), d.taught.panes);
			gl.uniform3f(this.loc(pr, 'uTaught'), d.taught.climb[0], d.taught.climb[1], d.taught.climb[2]);
		}
		gl.uniform4f(this.loc(pr, 'uMove'), d.lesson?.lay.move[0] ?? 0, d.lesson?.lay.move[1] ?? 0, d.lesson?.shed ?? 0, d.lesson ? 1 : 0);
		if (d.lesson) {
			gl.uniform4fv(this.loc(pr, 'uPanes'), d.lesson.panes);
			gl.uniform3f(this.loc(pr, 'uTaught'), 0, d.lesson.risen, 1.15);
			gl.uniform3fv(this.loc(pr, 'uMouth'), d.lesson.ways.mouth);
		}
		this.hush(pr, d.tell);
		gl.bindVertexArray(c.vao);
		gl.drawArrays(gl.POINTS, 0, d.lead ? c.lead : Math.max(1, Math.floor(c.count * Math.min(1, d.share))));
		gl.bindVertexArray(null);
	}

	drawAir(f: AirGPU, d: AirDraw) {
		if (d.alpha <= 0.002 || !f.count) return;
		const gl = this.gl, pr = this.progs.wind;
		if (!pr) return;
		gl.useProgram(pr.p);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, f.pane);
		gl.uniform1i(this.loc(pr, 'uPane'), 1);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, f.tex);
		gl.uniform1i(this.loc(pr, 'uWays'), 0);
		gl.uniform1f(this.loc(pr, 'uSteps'), f.steps);
		gl.uniform1f(this.loc(pr, 'uTrail'), f.trail);
		gl.uniform1f(this.loc(pr, 'uWork'), d.work);
		gl.uniform1f(this.loc(pr, 'uPeriod'), f.period);
		gl.uniform1f(this.loc(pr, 'uGap'), f.gap);
		gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
		gl.uniform1f(this.loc(pr, 'uDot'), d.dot);
		gl.uniform1f(this.loc(pr, 'uGain'), d.gain);
		gl.uniform1f(this.loc(pr, 'uFront'), d.front);
		gl.uniform1f(this.loc(pr, 'uLoose'), d.loose);
		gl.uniform3fv(this.loc(pr, 'uPlate'), d.plate);
		gl.uniform4fv(this.loc(pr, 'uNear'), d.near);
		gl.uniform4fv(this.loc(pr, 'uRoom'), d.room);
		gl.uniform4fv(this.loc(pr, 'uSeat'), d.seat);
		gl.uniform4fv(this.loc(pr, 'uHide'), d.hide);
		this.hush(pr, d.tell);
		gl.uniform1f(this.loc(pr, 'uAdd'), 1);
		gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
		gl.bindVertexArray(f.vao);
		gl.drawArrays(gl.POINTS, 0, Math.min(f.count, Math.max(0, Math.round(d.ways)) * f.trail));
		gl.bindVertexArray(null);
		gl.bindTexture(gl.TEXTURE_2D, null);
	}

	dispose() {
		for (const g of [...this.owned]) this.release(g);
		const gl = this.gl;
		if (gl.isContextLost()) return;
		if (!this.taken) {
			for (const pr of Object.values(this.progs)) gl.deleteProgram(pr.p);
			this.post?.dispose();
		}
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

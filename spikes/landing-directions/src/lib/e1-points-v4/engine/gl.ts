// Small WebGL2 renderer: one program for the dots of a place, and the programs of what happens in it, made when a
// place that needs them comes in. A frame can hold several views (the row of doors draws five places side by side);
// each view has its own lens.
import { windVert, type AirData } from './air.js';
import type { Cloud } from './cloud.js';
import { cloudVert, dotFrag } from './shaders.js';
import { airFrag, airVert, boxFrag, boxVert, buildingVert, endFrag, endVert, COPY, type BuildingData, type Size } from './building.js';
import { face } from './building.js';
import type { Copies } from './avenue.js';
import { fallFrag, fallVert, skiesVert, SLATS, type Skies, type SkiesData, type SkiesState } from './skies.js';
import { BEAT as NIGHT, EDGE, grainVert, hourAt, HOURS, MANY, newMornings, PIECE, PIECES, pieceVert, SAID, slabFrag, slabVert, STEPS, threadFrag, threadVert, type Lay, type MorningsState } from './mornings.js';
import { linkFrag, linkVert, mindVert, NODES, SEGS, type MindData, type MindState } from './mind.js';
import { lightAt, skyAt, sunUp, BEAT as DAY, DOTS, LINES, lineVert, newSkyline, PIECE as STOREY, PIECES as STOREYS, ROWS, towerVert, wallFrag, wallVert, WIRES, xAt, type City, type Net, type SkylineState } from './skyline.js';
import { ALL, BEAT as LESSON, HOUSE, KNOTS, netVert, riverVert, ROWS as WAYS, townVert as cityVert, townWallFrag, townWallVert, type TaughtState } from './city.js';
import { concreteVert, FINE, fineField, glowFrag, METRE, PIPE, pipeFrag, pipeVert, rainFrag, rainVert, soilVert, type EarthData, type EarthState } from './earth.js';
import { BEAT as FIRE, dropVert, houseVert, veilFrag, veilVert, type FallsState, type Lay as FallsLay } from './falls.js';
import { groundFrag, groundVert, HOUSES, strokesOf, strokeVert, townVert, type LayersState, type Lay as LayersLay, type Stir } from './layers.js';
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
	/** the place turns about an upright axis with what stands in it (mind.ts) */
	spin?: MindState;
	/** its amber lights: how bright over the front of the warmth, and under it, y of that front · how far its lawn has sunk (earth.ts) */
	hearth?: [number, number, number, number];
	/** and how much brighter they are in each of its four buildings, from left to right */
	glow?: [number, number, number, number];
	/** a red light that stands in the place: where, and how strong */
	lamp?: [number, number, number, number];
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
export type BuildingGPU = GPU & { box: WebGLVertexArrayObject; inst: WebGLBuffer; most: number; step: number; size: Size; parts: BuildingData['parts'] };
export type BuildingDraw = {
	/** a dot's diameter and the size of a cell of the picture's grain (CSS px) */
	dot: number;
	cell: number;
	/** the lens (CSS px) */
	f: number;
	gain: number;
	alpha: number;
	rim: number;
	/** distance at which the night air starts to dim what stands in it, and how fast it does */
	fog: [number, number];
	/** y of the water, z of its near edge (at x = 0) and of its far one, and how the near edge slants */
	pond: [number, number, number, number];
	/** how much of the windows' light hangs in the air */
	air: number;
	/** half the width of the view, and how far the lens axis stands from its middle (CSS px) */
	half: number;
	shift: number;
	/** the glow at the end of the street: x, y, z and reach, how warm it is on either side, how strong */
	end?: { at: [number, number, number, number]; left: number; right: number; k: number };
};
export type SkiesGPU = GPU & { tex: WebGLTexture; none: WebGLVertexArrayObject; z: [number, number]; sky: Skies; horizon: number };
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
export type SkiesDraw = {
	dot: number;
	rim: number;
	depth: number;
	gain: number;
	alpha: number;
	work: number;
	/** y of the horizon on the view (CSS px) */
	horizon: number;
	/** the building's body and its plant room on the view: x from, x to, y from, y to (CSS px) */
	body: [number, number, number, number];
	pent: [number, number, number, number];
	/** the quay's edge there: its left end and its right one */
	quay: [number, number, number, number];
	/** when the first window comes on, and the others */
	spark: number;
	spread: number;
};
export type MindGPU = GPU & { tex: WebGLTexture; strings: WebGLVertexArrayObject; links: number; data: MindData; state?: MindState };
export type MindDraw = {
	/** a dot's diameter and the size of a cell of the picture's grain (CSS px) */
	dot: number;
	cell: number;
	/** the lens (CSS px) */
	f: number;
	gain: number;
	alpha: number;
	rim: number;
	/** width of a link (CSS px) */
	thread: number;
};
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
export type FallsGPU = GPU & { tex: WebGLTexture; state?: FallsState };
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
/** (the computed sky is `tex`, its velocity `pane`, the building's front `front`) */
export type LayersGPU = GPU & { tex: WebGLTexture; pane: WebGLTexture; front: WebGLTexture; stir: Stir; state?: LayersState };
export type SunsGPU = GPU & { tex: WebGLTexture; pane: WebGLTexture; days: WebGLTexture; none: WebGLVertexArrayObject; inst: WebGLBuffer; many: number; state: SunsState };
export type SunsDraw = SkylineDraw & {
	/** how much of the swarms of dots is drawn */
	share: number;
};
export type AirGPU = GPU & { tex: WebGLTexture; pane: WebGLTexture; steps: number; trail: number; period: number; gap: number; all: number };

type Prog = { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> };

/** Background of the stage: the darkest sky of the plates (see the notes). */
export const BG: [number, number, number] = [6 / 255, 13 / 255, 22 / 255];

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): Prog {
	const mk = (type: number, src: string) => {
		const s = gl.createShader(type);
		if (!s) throw new Error('shader');
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'compile');
		return s;
	};
	const p = gl.createProgram();
	if (!p) throw new Error('program');
	const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
	gl.attachShader(p, v);
	gl.attachShader(p, f);
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
	gl.deleteShader(v);
	gl.deleteShader(f);
	return { p, u: new Map() };
}

export class DotsGL {
	readonly gl: WebGL2RenderingContext;
	readonly maxPt: number;
	/** the most rows a texture can hold */
	readonly maxTex: number;
	private cloudP: Prog;
	private buildP: Prog | null = null;
	private boxP: Prog | null = null;
	private airP: Prog | null = null;
	private endP: Prog | null = null;
	private pieceP: Prog | null = null;
	private slabP: Prog | null = null;
	private threadP: Prog | null = null;
	private grainP: Prog | null = null;
	private towerP: Prog | null = null;
	private wallP: Prog | null = null;
	private lineP: Prog | null = null;
	private riverP: Prog | null = null;
	private netP: Prog | null = null;
	private cityP: Prog | null = null;
	private cityWallP: Prog | null = null;
	private skyP: Prog | null = null;
	private fallP: Prog | null = null;
	private mindP: Prog | null = null;
	private linkP: Prog | null = null;
	private soilP: Prog | null = null;
	private pipeP: Prog | null = null;
	private glowP: Prog | null = null;
	private rainP: Prog | null = null;
	private concreteP: Prog | null = null;
	private veilP: Prog | null = null;
	private dropP: Prog | null = null;
	private houseP: Prog | null = null;
	private groundP: Prog | null = null;
	private strokeP: Prog | null = null;
	private townP: Prog | null = null;
	private windP: Prog | null = null;
	private paneP: Prog | null = null;
	private silkP: Prog | null = null;
	private moteP: Prog | null = null;
	/** the light of the picture; null where the browser has no buffer brighter than white */
	private post: Post | null;
	private owned = new Set<GPU>();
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
			},
			{ once: true }
		);
		const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array | null;
		this.maxPt = range ? range[1] : 64;
		this.maxTex = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 4096;
		this.cloudP = compile(gl, cloudVert, dotFrag);
		this.post = Post.make(gl, (vs, fs) => compile(gl, vs, fs).p);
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
		this.windP ??= compile(gl, windVert, dotFrag);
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
		return g;
	}

	/** A building as a solid thing: its dots once, its box, and a buffer its copies are written to for each frame. */
	uploadBuilding(d: BuildingData, most: number): BuildingGPU {
		const gl = this.gl;
		this.buildP ??= compile(gl, buildingVert, dotFrag);
		this.boxP ??= compile(gl, boxVert, boxFrag);
		this.airP ??= compile(gl, airVert, airFrag);
		this.endP ??= compile(gl, endVert, endFrag);
		const vao = gl.createVertexArray(), box = gl.createVertexArray();
		if (!vao || !box) throw new Error('vao');
		gl.bindVertexArray(vao);
		const bufs = [d.pos, d.aux, d.lit, d.dark].map((data, loc) => {
			const b = this.attr(data, gl.STATIC_DRAW);
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, 4, loc > 1 ? gl.UNSIGNED_BYTE : gl.FLOAT, loc > 1, 0, 0);
			return b;
		});
		const inst = this.attr(new Float32Array(most * COPY), gl.DYNAMIC_DRAW);
		const copies = () => {
			gl.bindBuffer(gl.ARRAY_BUFFER, inst);
			for (let i = 0; i < COPY / 4; i++) {
				gl.enableVertexAttribArray(4 + i);
				gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, COPY * 4, i * 16);
				gl.vertexAttribDivisor(4 + i, 1);
			}
		};
		copies();
		gl.bindVertexArray(box);
		const cb = this.attr(Float32Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
		const eb = gl.createBuffer();
		if (!eb) throw new Error('buffer');
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from([0, 1, 2, 2, 1, 3, 4, 6, 5, 5, 6, 7, 0, 2, 4, 4, 2, 6, 1, 5, 3, 3, 5, 7, 2, 3, 6, 6, 3, 7]), gl.STATIC_DRAW);
		copies();
		gl.bindVertexArray(null);
		const g: BuildingGPU = { vao, box, inst, most, step: d.step, size: d.size, parts: d.parts, bufs: [...bufs, inst, cb, eb], count: d.count };
		this.owned.add(g);
		return g;
	}

	/** The copies of a building, the nearest first: upright, and mirrored in the wet ground. */
	drawBuildings(g: BuildingGPU, c: Copies, d: BuildingDraw) {
		const bp = this.buildP, xp = this.boxP, ap = this.airP;
		if (d.alpha <= 0.002 || !c.count || !bp || !xp || !ap) return;
		const gl = this.gl;
		// the distance at which the dots of a wall stand one cell of the grain apart
		const zr = (d.f * g.step) / d.cell;
		const all = Math.min(c.count, g.most);
		const { half, high, deep, foot } = g.size;
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		for (const pr of [xp, bp, ap]) {
			gl.useProgram(pr.p);
			gl.uniform4f(this.loc(pr, 'uBox'), half, high, deep, foot);
			gl.uniform4fv(this.loc(pr, 'uPond'), d.pond);
		}
		gl.useProgram(bp.p);
		gl.uniform1f(this.loc(bp, 'uDot'), d.dot);
		gl.uniform1f(this.loc(bp, 'uZr'), zr);
		gl.uniform1f(this.loc(bp, 'uGain'), d.gain);
		gl.uniform1f(this.loc(bp, 'uAlpha'), d.alpha);
		gl.uniform2fv(this.loc(bp, 'uFog'), d.fog);
		gl.uniform1f(this.loc(bp, 'uAdd'), 1);
		gl.uniform1f(this.loc(bp, 'uRim'), d.rim);
		gl.bindBuffer(gl.ARRAY_BUFFER, g.inst);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, c.data, 0, all * COPY);
		// the boxes first, both ways up: what stands behind a building is hidden by it
		gl.useProgram(xp.p);
		gl.uniform4f(this.loc(xp, 'uInk'), BG[0] * d.alpha, BG[1] * d.alpha, BG[2] * d.alpha, d.alpha);
		gl.depthMask(true);
		gl.bindVertexArray(g.box);
		for (const m of [1, 0]) {
			gl.uniform1f(this.loc(xp, 'uMirror'), m);
			// (the mirrored ones hide each other, but not the water they are seen in)
			gl.colorMask(!m, !m, !m, !m);
			gl.drawElementsInstanced(gl.TRIANGLES, 30, gl.UNSIGNED_SHORT, 0, all);
		}
		gl.depthMask(false);
		gl.useProgram(bp.p);
		gl.bindVertexArray(g.vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, g.inst);
		for (const m of [1, 0]) {
			gl.uniform1f(this.loc(bp, 'uMirror'), m);
			// A part of a copy is drawn with as many of its dots as its nearest piece in the view can show. A wall that runs
			// along the street comes into the view some way off, and aslant; the end walls there are all but hidden. Copies
			// that need about as many go together.
			const facade = (k: number) => {
				const a = c.aside[k], z = a ? Math.max(c.near[k], (Math.abs(a) * d.f) / (d.half + Math.sign(a) * -d.shift)) : c.near[k];
				return Math.min(1, (zr / z) ** 2 * (a ? Math.abs(a) / z : 1) * (m ? 1.45 : 1.05));
			};
			const ends = (k: number) => (c.aside[k] && c.near[k] < 0.3 ? 0 : Math.min(1, (zr / c.near[k]) ** 2 * (c.aside[k] ? 0.4 : 1.05)));
			g.parts.forEach((part, no) => {
				const need = no ? ends : facade;
				for (let i = 0; i < all; ) {
					let share = need(i), j = i + 1;
					for (; j < all && need(j) > share * 0.55; j++) share = Math.max(share, need(j));
					const count = Math.ceil(part.count * part.share[Math.ceil(share * 64)]);
					if (share > 0 && count > 0) {
						for (let k = 0; k < COPY / 4; k++) gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, COPY * 4, i * COPY * 4 + k * 16);
						gl.drawArraysInstanced(gl.POINTS, part.from, count, j - i);
					}
					i = j;
				}
			});
		}
		// the light in the air and on the ground
		gl.useProgram(ap.p);
		gl.uniform1f(this.loc(ap, 'uMirror'), 0);
		gl.uniform2fv(this.loc(ap, 'uFog'), d.fog);
		gl.uniform1f(this.loc(ap, 'uAir'), d.air * d.alpha);
		gl.bindVertexArray(g.box);
		for (const m of [1, 0]) {
			gl.uniform1f(this.loc(ap, 'uGround'), m);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, all);
		}
		if (this.endP && d.end) {
			gl.useProgram(this.endP.p);
			gl.uniform4fv(this.loc(this.endP, 'uAt'), d.end.at);
			gl.uniform4f(this.loc(this.endP, 'uGlow'), d.end.left, d.end.right, d.end.k * d.alpha, 0);
			// (it hangs in the air before the last houses, which are lost in it)
			gl.disable(gl.DEPTH_TEST);
			for (const wet of [1, 0]) {
				gl.uniform1f(this.loc(this.endP, 'uWet'), wet);
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			}
		}
		gl.bindVertexArray(null);
		gl.depthMask(true);
		gl.disable(gl.DEPTH_TEST);
	}

	/** The building with a window for every night: the picture its walls and windows are read from, a texture for the
	 *  temperatures of the nights, and a buffer its pieces are written to for each frame. */
	uploadMornings(picture: ImageBitmap): MorningsGPU {
		const gl = this.gl;
		this.pieceP ??= compile(gl, pieceVert, dotFrag);
		this.slabP ??= compile(gl, slabVert, slabFrag);
		this.threadP ??= compile(gl, threadVert, threadFrag);
		this.grainP ??= compile(gl, grainVert, dotFrag);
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
		return g;
	}

	drawMornings(g: MorningsGPU, l: Lay, pieces: number, d: MorningsDraw) {
		const pp = this.pieceP, sp = this.slabP, tp = this.threadP, np = this.grainP;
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

	/** The place under several skies: every cell of its picture as a dot, and the picture that holds those skies. */
	uploadSkies(sky: Skies, d: SkiesData, picture: ImageBitmap, horizon: number): SkiesGPU {
		const gl = this.gl;
		this.skyP ??= compile(gl, skiesVert, dotFrag);
		this.fallP ??= compile(gl, fallVert, fallFrag);
		const vao = gl.createVertexArray(), none = gl.createVertexArray(), tex = gl.createTexture();
		if (!vao || !none || !tex) throw new Error('vao');
		gl.bindVertexArray(vao);
		const bufs = [d.pos, d.uvr, d.col].map((data, loc) => {
			const b = this.attr(data, gl.STATIC_DRAW);
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, 4, loc > 1 ? gl.UNSIGNED_BYTE : gl.FLOAT, loc > 1, 0, 0);
			return b;
		});
		gl.bindVertexArray(null);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.bindTexture(gl.TEXTURE_2D, null);
		const g: SkiesGPU = { vao, bufs, count: d.count, tex, none, z: d.z, sky, horizon };
		this.owned.add(g);
		return g;
	}

	/** The slats at a moment, and what falls in them. `w`, `h`: the size of the view (CSS px). */
	drawSkies(g: SkiesGPU, s: SkiesState, d: SkiesDraw, w: number, h: number) {
		const pr = this.skyP, fp = this.fallP, alpha = d.alpha * s.alpha;
		if (!pr || !fp || alpha <= 0.002) return;
		const gl = this.gl, { lattice: l, sky } = { lattice: g.sky.lattice, sky: g.sky };
		for (const q of [pr, fp]) {
			gl.useProgram(q.p);
			gl.uniform4fv(this.loc(q, 'uSlat[0]'), s.slat);
			gl.uniform4fv(this.loc(q, 'uTurn[0]'), s.turn);
			gl.uniform1i(this.loc(q, 'uN'), s.n);
			gl.uniform1f(this.loc(q, 'uHy'), d.horizon);
			gl.uniform1f(this.loc(q, 'uAlpha'), alpha);
		}
		gl.useProgram(pr.p);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, g.tex);
		gl.uniform1i(this.loc(pr, 'uSky'), 0);
		gl.uniform1f(this.loc(pr, 'uAcross'), sky.across ? 1 : 0);
		gl.uniform4f(this.loc(pr, 'uLat'), l.x0, l.dx, l.y0, l.dy);
		gl.uniform4f(this.loc(pr, 'uLow'), sky.low[0], sky.low[1], sky.mirror, sky.wet);
		gl.uniform4f(this.loc(pr, 'uFirst'), sky.first[0], sky.first[1], d.spark, d.spread);
		gl.uniform2fv(this.loc(pr, 'uZ'), g.z);
		gl.uniform1f(this.loc(pr, 'uDot'), d.dot);
		gl.uniform1f(this.loc(pr, 'uDepth'), d.depth);
		gl.uniform1f(this.loc(pr, 'uGain'), d.gain);
		gl.uniform1f(this.loc(pr, 'uWork'), d.work);
		gl.uniform1f(this.loc(pr, 'uHold'), s.hold);
		gl.uniform4fv(this.loc(pr, 'uBody'), d.body);
		gl.uniform4fv(this.loc(pr, 'uPent'), d.pent);
		gl.uniform1f(this.loc(pr, 'uTop'), -sky.above);
		gl.uniform2f(this.loc(pr, 'uBody2'), sky.z + 0.05, g.horizon);
		gl.uniform4fv(this.loc(pr, 'uQuay'), d.quay);
		gl.uniform1f(this.loc(pr, 'uAdd'), 1);
		gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
		gl.bindVertexArray(g.vao);
		gl.drawArrays(gl.POINTS, 0, g.count);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.useProgram(fp.p);
		gl.bindVertexArray(g.none);
		const k = Math.min(1.4, (w * h) / (1440 * 900)), scale = Math.min(1.2, Math.max(0.5, h / 900));
		gl.uniform1f(this.loc(fp, 'uScale'), scale);
		gl.uniform1f(this.loc(fp, 'uSpan'), h);
		for (const [kind, many] of [[1, 5200], [2, 3000]]) {
			gl.uniform1f(this.loc(fp, 'uKind'), kind);
			gl.drawArrays(gl.POINTS, 0, Math.round(many * Math.max(0.35, k)));
		}
		gl.bindVertexArray(null);
	}

	/** The building that thinks ahead: its dots, its links, and a texture that says what each node holds. */
	uploadMind(d: MindData): MindGPU {
		const gl = this.gl;
		this.mindP ??= compile(gl, mindVert, dotFrag);
		this.linkP ??= compile(gl, linkVert, linkFrag);
		const vao = gl.createVertexArray(), strings = gl.createVertexArray(), tex = gl.createTexture();
		if (!vao || !strings || !tex) throw new Error('vao');
		const put = (data: ArrayBufferView, loc: number, bytes: boolean, each: number) => {
			const b = this.attr(data, gl.STATIC_DRAW);
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, 4, bytes ? gl.UNSIGNED_BYTE : gl.FLOAT, bytes, 0, 0);
			gl.vertexAttribDivisor(loc, each);
			return b;
		};
		gl.bindVertexArray(vao);
		const bufs = [put(d.pos, 0, false, 0), put(d.aux, 1, false, 0), put(d.lit, 2, true, 0), put(d.dark, 3, true, 0)];
		gl.bindVertexArray(strings);
		bufs.push(put(d.a, 0, false, 1), put(d.b, 1, false, 1));
		gl.bindVertexArray(null);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NODES, 1, 0, gl.RGBA, gl.FLOAT, null);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		gl.bindTexture(gl.TEXTURE_2D, null);
		const g: MindGPU = { vao, strings, bufs, tex, count: d.count, links: d.links, data: d };
		this.owned.add(g);
		return g;
	}

	drawMind(g: MindGPU, s: MindState, d: MindDraw) {
		const mp = this.mindP, lp = this.linkP;
		if (!mp || !lp || d.alpha <= 0.002) return;
		const gl = this.gl;
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, g.tex);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NODES, 1, gl.RGBA, gl.FLOAT, s.nodes);
		for (const pr of [mp, lp]) {
			gl.useProgram(pr.p);
			gl.uniform1i(this.loc(pr, 'uNodes'), 0);
			gl.uniform4fv(this.loc(pr, 'uPlate[0]'), s.plates);
			gl.uniform4fv(this.loc(pr, 'uLean[0]'), s.leans);
			gl.uniform1f(this.loc(pr, 'uMid'), (g.data.size[1] + g.data.size[2]) / 2);
			gl.uniform1f(this.loc(pr, 'uSink'), s.sink);
			gl.uniform1f(this.loc(pr, 'uOpen'), s.open);
			gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
		}
		gl.uniform1f(this.loc(lp, 'uWave'), s.wave);
		gl.uniform1f(this.loc(lp, 'uTrail'), s.trail);
		gl.uniform1f(this.loc(lp, 'uWide'), d.thread);
		gl.useProgram(mp.p);
		gl.uniform1fv(this.loc(mp, 'uLight[0]'), s.light);
		gl.uniform1f(this.loc(mp, 'uDot'), d.dot);
		gl.uniform1f(this.loc(mp, 'uZr'), (d.f * g.data.step) / d.cell);
		gl.uniform1f(this.loc(mp, 'uGain'), d.gain);
		gl.uniform1f(this.loc(mp, 'uLoose'), s.loose);
		gl.uniform1f(this.loc(mp, 'uFocus'), s.plates[3]);
		gl.uniform1f(this.loc(mp, 'uAperture'), 0.004);
		gl.uniform1f(this.loc(mp, 'uAdd'), 1);
		gl.uniform1f(this.loc(mp, 'uRim'), d.rim);
		for (const m of [1, 0]) {
			gl.useProgram(mp.p);
			gl.uniform1f(this.loc(mp, 'uMirror'), m);
			gl.bindVertexArray(g.vao);
			gl.drawArrays(gl.POINTS, 0, g.count);
			gl.useProgram(lp.p);
			gl.uniform1f(this.loc(lp, 'uMirror'), m);
			gl.bindVertexArray(g.strings);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGS + 1) * 2, g.links);
		}
		gl.bindVertexArray(null);
		gl.bindTexture(gl.TEXTURE_2D, null);
	}

	/** The ground under a place: its dots, the pipes that run through it, what comes down on it, and its warmth through the year. */
	uploadEarth(d: EarthData): EarthGPU {
		const gl = this.gl;
		this.soilP ??= compile(gl, soilVert, dotFrag);
		this.pipeP ??= compile(gl, pipeVert, pipeFrag);
		this.glowP ??= compile(gl, veilVert, glowFrag);
		this.rainP ??= compile(gl, rainVert, rainFrag);
		this.concreteP ??= compile(gl, concreteVert, dotFrag);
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
		const field = fineField(), [wide, high] = FINE;
		gl.bindTexture(gl.TEXTURE_3D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage3D(gl.TEXTURE_3D, 0, gl.R16F, wide, high, field.length / (wide * high), 0, gl.RED, gl.FLOAT, field);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
		gl.bindTexture(gl.TEXTURE_3D, null);
		const g: EarthGPU = { vao, walls: { vao: walls, count: d.walls }, strings, none, bufs, tex, count: d.count, many: d.many, drops: d.drops };
		this.owned.add(g);
		return g;
	}

	drawEarth(g: EarthGPU, s: EarthState, d: EarthDraw) {
		const sp = this.soilP, cp = this.concreteP, pp = this.pipeP, gp = this.glowP, rp = this.rainP;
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
		this.veilP ??= compile(gl, veilVert, veilFrag);
		this.dropP ??= compile(gl, dropVert, dotFrag);
		this.houseP ??= compile(gl, houseVert, dotFrag);
		const vao = gl.createVertexArray(), tex = gl.createTexture();
		if (!vao || !tex) throw new Error('vao');
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		gl.bindTexture(gl.TEXTURE_2D, null);
		const g: FallsGPU = { vao, bufs: [], count: 0, tex };
		this.owned.add(g);
		return g;
	}

	drawFalls(g: FallsGPU, l: FallsLay, s: FallsState, d: FallsDraw) {
		const sp = this.veilP, dp = this.dropP, hp = this.houseP;
		if (!sp || !dp || !hp || d.alpha <= 0.002) return;
		const gl = this.gl;
		for (const pr of [sp, dp, hp]) {
			gl.useProgram(pr.p);
			gl.uniform1f(this.loc(pr, 'uWater'), l.water);
			gl.uniform1f(this.loc(pr, 'uK'), l.k);
			gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
			this.hush(pr, d.tell);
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
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.bindVertexArray(null);
	}

	/** The skyline of a day: the picture its walls and windows are read from, a table for the lines of the network, and a buffer
	 *  the windows are written to for each frame. */
	uploadSkyline(picture: ImageBitmap): SkylineGPU {
		const gl = this.gl;
		this.towerP ??= compile(gl, towerVert, dotFrag);
		this.wallP ??= compile(gl, wallVert, wallFrag);
		this.lineP ??= compile(gl, lineVert, dotFrag);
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
		return g;
	}

	drawSkyline(g: SkylineGPU, c: City, net: Net, pieces: number, d: SkylineDraw) {
		const tp = this.towerP, wp = this.wallP, lp = this.lineP;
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
		this.paneP ??= compile(gl, paneVert, dotFrag);
		this.wallP ??= compile(gl, wallVert, wallFrag);
		this.silkP ??= compile(gl, silkVert, silkFrag);
		this.moteP ??= compile(gl, moteVert, dotFrag);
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
		return g;
	}

	drawSuns(g: SunsGPU, l: SunsLay, net: SunsNet, pieces: number, d: SunsDraw) {
		const pp = this.paneP, wp = this.wallP, sp = this.silkP, mp = this.moteP;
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
		this.riverP ??= compile(gl, riverVert, dotFrag);
		this.netP ??= compile(gl, netVert, dotFrag);
		this.cityP ??= compile(gl, cityVert, dotFrag);
		this.cityWallP ??= compile(gl, townWallVert, townWallFrag);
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
		return g;
	}

	/** The houses behind the plaza, before the plaza itself is drawn over them. */
	drawTown(g: CityGPU, s: TaughtState, d: CityDraw) {
		const tp = this.cityP, wp = this.cityWallP, houses = s.ways.town.length;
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
		const rp = this.riverP, np = this.netP, w = s.ways;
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

	release(g: GPU) {
		if (!this.owned.has(g)) return;
		this.owned.delete(g);
		const gl = this.gl;
		gl.deleteVertexArray(g.vao);
		g.bufs.forEach((b) => gl.deleteBuffer(b));
		if ('tex' in g) gl.deleteTexture((g as AirGPU).tex);
		if ('pane' in g) gl.deleteTexture((g as AirGPU).pane);
		if ('days' in g) gl.deleteTexture((g as SunsGPU).days);
		if ('box' in g) gl.deleteVertexArray((g as BuildingGPU).box);
		if ('none' in g) gl.deleteVertexArray((g as SkiesGPU).none);
		if ('strings' in g) gl.deleteVertexArray((g as MindGPU).strings);
		if ('front' in g) gl.deleteTexture((g as LayersGPU).front);
		if ('walls' in g) gl.deleteVertexArray((g as EarthGPU).walls.vao);
	}

	/** The layers: the computed sky and its velocity, snapshot behind snapshot, and the picture its city's fronts are read from. */
	uploadLayers(picture: ImageBitmap, stir: Stir): LayersGPU {
		const gl = this.gl;
		this.groundP ??= compile(gl, groundVert, groundFrag);
		this.strokeP ??= compile(gl, strokeVert, dotFrag);
		this.townP ??= compile(gl, townVert, dotFrag);
		const vao = gl.createVertexArray(), tex = gl.createTexture(), pane = gl.createTexture(), front = gl.createTexture();
		if (!vao || !tex || !pane || !front) throw new Error('vao');
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		for (const [to, { w, h, data }, inner, of] of [[tex, stir.sky, gl.R8, gl.RED], [pane, stir.way, gl.RG8, gl.RG]] as const) {
			gl.bindTexture(gl.TEXTURE_3D, to);
			gl.texImage3D(gl.TEXTURE_3D, 0, inner, w, h, stir.n, 0, of, gl.UNSIGNED_BYTE, data);
			for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
		}
		gl.bindTexture(gl.TEXTURE_3D, null);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
		gl.bindTexture(gl.TEXTURE_2D, front);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		gl.bindTexture(gl.TEXTURE_2D, null);
		const g: LayersGPU = { vao, bufs: [], count: 0, tex, pane, front, stir };
		this.owned.add(g);
		return g;
	}

	drawLayers(g: LayersGPU, l: LayersLay, s: LayersState, d: FallsDraw) {
		const gp = this.groundP, sp = this.strokeP, tp = this.townP;
		if (!gp || !sp || !tp || d.alpha <= 0.002) return;
		const gl = this.gl, { stir } = g, town = new Float32Array(4 * HOUSES);
		l.houses.forEach(([x, y, cols, , pitch, off], i) => town.set([x, x + (cols + 0.4) * pitch, y, off], 4 * i));
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, g.front);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_3D, g.pane);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_3D, g.tex);
		for (const pr of [gp, sp, tp]) {
			gl.useProgram(pr.p);
			gl.uniform1i(this.loc(pr, 'uSky'), 0);
			gl.uniform1i(this.loc(pr, 'uWay'), 1);
			gl.uniform1i(this.loc(pr, 'uFace'), 2);
			gl.uniform1f(this.loc(pr, 'uWater'), l.water);
			gl.uniform1f(this.loc(pr, 'uK'), l.k);
			gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
			this.hush(pr, d.tell);
			gl.uniform4f(this.loc(pr, 'uStir'), s.now * (stir.n - 1), stir.n, stir.step, stir.speed);
			gl.uniform4f(this.loc(pr, 'uBox'), l.at[0], l.at[1], l.top, l.high);
			gl.uniform4f(this.loc(pr, 'uNow'), s.rate, s.left / 100, s.up, l.from);
			gl.uniform4fv(this.loc(pr, 'uTown'), town);
			gl.uniform1f(this.loc(pr, 'uDot'), d.dot);
			gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
			gl.uniform1f(this.loc(pr, 'uMirror'), 0);
		}
		gl.bindVertexArray(g.vao);
		// the night the strokes are laid on, and the dark of the houses
		gl.useProgram(gp.p);
		gl.uniform4f(this.loc(gp, 'uSheet'), 0, 0, l.w, l.h);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		const mesh = strokesOf(l, d.cell, d.share), many = mesh[0] * mesh[1] * mesh[2];
		const town1 = (mirror: number) => {
			gl.useProgram(tp.p);
			gl.uniform1f(this.loc(tp, 'uMirror'), mirror);
			gl.uniform1f(this.loc(tp, 'uDark'), d.dark);
			gl.uniform1f(this.loc(tp, 'uAdd'), 0.5);
			l.houses.forEach(([x, y, cols, rows, pitch, off, foot], i) => {
				const cell = d.cell * (off ? 0.52 : 0.68), across = Math.round(((cols + 0.4) * pitch) / cell), down = Math.round((foot - y) / cell);
				gl.uniform4f(this.loc(tp, 'uHouse'), x, y, cols, rows);
				gl.uniform4f(this.loc(tp, 'uOf'), pitch, off, i, foot);
				gl.uniform2f(this.loc(tp, 'uGrid'), across, down);
				gl.drawArrays(gl.POINTS, 0, across * down);
			});
		};
		gl.useProgram(sp.p);
		gl.uniform4fv(this.loc(sp, 'uMesh'), mesh);
		// the lake with what it mirrors, the sky, the city before it
		gl.uniform1f(this.loc(sp, 'uKind'), 1);
		gl.uniform1f(this.loc(sp, 'uAdd'), 0.6);
		gl.drawArrays(gl.POINTS, 0, Math.round(((l.w * (l.h - l.water)) / 7) * d.share));
		town1(1);
		gl.useProgram(sp.p);
		gl.uniform1f(this.loc(sp, 'uKind'), 0);
		gl.uniform1f(this.loc(sp, 'uAdd'), 0.3);
		gl.drawArrays(gl.POINTS, 0, many);
		town1(0);
		gl.bindVertexArray(null);
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_3D, null);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_3D, null);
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
		gl.clearColor(BG[0], BG[1], BG[2], 1);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
	}

	/** The picture is done: it goes to the canvas, its lights with a glow this strong. */
	end(bloom: number, knee = 0.75) {
		this.post?.end(bloom, knee);
	}

	/** Everything drawn after this lands inside `r` (CSS px from the canvas's top-left corner). */
	view(r: Rect, lens: Lens, text: [number, number, number, number], textA: number, nav: number, gust: [number, number, number] = [0, 0, 0]) {
		const gl = this.gl, d = this.dpr;
		const x = Math.round(r.x * d), w = Math.round(r.w * d), h = Math.round(r.h * d);
		const y = this.canvas.height - Math.round(r.y * d) - h;
		gl.enable(gl.SCISSOR_TEST);
		gl.viewport(x, y, w, h);
		gl.scissor(x, y, w, h);
		for (const pr of [this.cloudP, this.buildP, this.boxP, this.airP, this.endP, this.pieceP, this.slabP, this.threadP, this.grainP, this.towerP, this.wallP, this.lineP, this.skyP, this.fallP, this.mindP, this.linkP, this.soilP, this.pipeP, this.glowP, this.rainP, this.concreteP, this.veilP, this.dropP, this.houseP, this.groundP, this.strokeP, this.townP, this.windP, this.paneP, this.silkP, this.moteP, this.riverP, this.netP, this.cityP, this.cityWallP]) {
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
		const gl = this.gl, pr = this.cloudP;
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
		if (d.spin) {
			const [cos, sin, x, z] = d.spin.plates;
			gl.uniform4f(this.loc(pr, 'uSpin'), cos, sin, d.spin.face, 1);
			gl.uniform3f(this.loc(pr, 'uSpinTo'), x, z, d.spin.sink);
		} else gl.uniform4f(this.loc(pr, 'uSpin'), 1, 0, 0, 0);
		gl.uniform4fv(this.loc(pr, 'uHearth'), d.hearth ?? [1, 1, 0, 0]);
		gl.uniform4fv(this.loc(pr, 'uGlow'), d.glow ?? [1, 1, 1, 1]);
		gl.uniform4fv(this.loc(pr, 'uLamp'), d.lamp ?? [0, 0, 0, 0]);
		gl.uniform4fv(this.loc(pr, 'uPart'), d.part?.at ?? [0, 0, 0, 0]);
		gl.uniform3fv(this.loc(pr, 'uPartK'), d.part?.k ?? [0, 0, 0]);
		gl.uniform4fv(this.loc(pr, 'uSeat'), d.part?.seat ?? [0, 0, 0, 0]);
		gl.uniform1f(this.loc(pr, 'uClose'), d.close ?? 0);
		gl.uniform2fv(this.loc(pr, 'uWet'), d.wet ?? [0, 0]);
		gl.uniform4fv(this.loc(pr, 'uHide'), d.hide ?? [0, 0, 0, 0]);
		gl.uniform1f(this.loc(pr, 'uPaned'), d.taught?.climb[3] ?? 0);
		if (d.taught) {
			gl.uniform4fv(this.loc(pr, 'uPanes'), d.taught.panes);
			gl.uniform3f(this.loc(pr, 'uTaught'), d.taught.climb[0], d.taught.climb[1], d.taught.climb[2]);
		}
		this.hush(pr, d.tell);
		gl.bindVertexArray(c.vao);
		gl.drawArrays(gl.POINTS, 0, d.lead ? c.lead : Math.max(1, Math.floor(c.count * Math.min(1, d.share))));
		gl.bindVertexArray(null);
	}

	drawAir(f: AirGPU, d: AirDraw) {
		if (d.alpha <= 0.002 || !f.count) return;
		const gl = this.gl, pr = this.windP;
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
			gl.deleteProgram(this.cloudP.p);
			for (const pr of [this.buildP, this.boxP, this.airP, this.endP, this.pieceP, this.slabP, this.threadP, this.grainP, this.towerP, this.wallP, this.lineP, this.skyP, this.fallP, this.mindP, this.linkP, this.soilP, this.pipeP, this.glowP, this.rainP, this.concreteP, this.veilP, this.dropP, this.houseP, this.groundP, this.strokeP, this.townP, this.windP, this.paneP, this.silkP, this.moteP, this.riverP, this.netP, this.cityP, this.cityWallP]) if (pr) gl.deleteProgram(pr.p);
			this.post?.dispose();
		}
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

// The yard of prob-yard.ts, put together anew for every moment from a few pictures of it: the yard with everything in it, the
// bare one, each thing by itself with what it takes from the light on the ground, the building once it has what is bought, and
// the garden at the end. A thing that is there in some of the futures only is laid over the bare yard by as much, as a photograph
// taken over and over has it: the exposures lie a little apart, and its shadow is as faint as the thing. What flies is drawn as
// solids (prob-yard-flight.ts), with the photographs for its looks.
//
// It is drawn on a canvas of its own and copied to the stage's: the screen's own values are what is mixed, not light.
import { FRAMES, ownMedia, type FrameId, type View } from '../scenes.js';
import { ENDS, HOME, cameraOf, makeFlight } from './prob-yard-flight.js';
import { SHEETS, type At, type Sheet } from './prob-yard-sheets.js';
import { BOUGHT, ITEMS } from './prob-yard-story.js';

export type Moment = {
	/** how clearly each thing stands in the yard, 0–1, in the order of `ITEMS` */
	there: readonly number[];
	/** how far the pads at the wall have come */
	pads: number;
	/** how far the flight has gone, 0 to `ENDS` (prob-yard-flight.ts); before it, nothing */
	flight?: number;
	/** how far the wall has its finish, from its near corner to the far one; how far the sun has come over the garden */
	done: number;
	sun: number;
	/** all of it going back to the beginning */
	again: number;
};

export type Yard = {
	/** the files this box needs are asked for (none, if as large ones are in or on their way) */
	want(view: View, dpr: number): void;
	/** all that it is drawn with is in */
	ready(): boolean;
	/** there is nothing to draw with: it cannot be had here, its files were not to be had or are long in coming, or the browser
	 *  took it away */
	lost(): boolean;
	/** the browser took it away */
	gone(): boolean;
	/** a file was not to be had, and is not asked for again until `retry` */
	missed(): boolean;
	retry(): void;
	/** on the canvas, whole; false, if it could not be */
	draw(to: CanvasRenderingContext2D, view: View, m: Moment): boolean;
	drop(): void;
};

// ---- what the GPU does -----------------------------------------------------------------------------------------------------------
const HEAD = `#version 300 es
precision highp float;
`;
/** the photograph's place (0–1) in the box: `lay` is its corner and its size, of the box */
const PLACE = `uniform vec4 lay;
vec2 onto(vec2 p) { vec2 s = lay.xy + p * lay.zw; return vec2(s.x * 2. - 1., 1. - s.y * 2.); }
`;
const WHOLE_V = `${HEAD}${PLACE}in vec2 at; out vec2 p;
void main() { p = (vec2(at.x + 1., 1. - at.y) * .5 - lay.xy) / lay.zw; gl_Position = vec4(at, 0., 1.); }`;
/** a piece of the photograph lies at `r` (0–1) and in its file at `f`; how much of it there is at a place, soft at its sides */
const WHOLE_F = `${HEAD}in vec2 p; out vec4 o;
uniform sampler2D all, parts, yard;
uniform vec4 bareR, bareF, builtR, builtF, seatR, seatF, padsR, padsF, doneR, doneF;
uniform vec4 has; uniform vec3 end; uniform vec2 edge;
float in_(vec4 r) { vec2 q = min(p - r.xy, r.xy + r.zw - p) / edge; return clamp(min(q.x, q.y), 0., 1.); }
vec3 take(vec4 r, vec4 f) { return texture(parts, f.xy + (p - r.xy) / r.zw * f.zw).rgb; }
void main() {
	vec3 c = texture(all, p).rgb;
	c = mix(c, take(bareR, bareF), in_(bareR) * has.x);
	c = mix(c, take(builtR, builtF), in_(builtR) * has.y);
	c = mix(c, take(padsR, padsF), in_(padsR) * has.z * (1. - has.y));
	c = mix(c, take(seatR, seatF), in_(seatR) * has.w);
	// the finish goes over the wall from its near corner
	float way = (p.x - doneR.x) / doneR.z;
	c = mix(c, take(doneR, doneF), in_(doneR) * smoothstep(0., .22, end.x * 1.22 - way));
	// the sun comes as from behind a cloud, over the ground from the right to the left
	float over = (1. - p.x) * .72 + p.y * .28;
	c = mix(c, texture(yard, p).rgb, smoothstep(0., .5, end.y * 1.5 - over));
	c = mix(c, texture(all, p).rgb, end.z);
	o = vec4(c, 1.);
}`;
const PIECE_V = `${HEAD}${PLACE}in vec2 at; in vec3 look; out vec3 l;
void main() { l = look; gl_Position = vec4(onto(at), 0., 1.); }`;
const SHADE_F = `${HEAD}in vec3 l; out vec4 o; uniform sampler2D sheet;
void main() { o = vec4(0., 0., 0., texture(sheet, l.xy).r * l.z); }`;
const GOODS_F = `${HEAD}in vec3 l; out vec4 o; uniform sampler2D sheet;
void main() { vec4 t = texture(sheet, l.xy); o = vec4(t.rgb, t.a * l.z); }`;
/** a place in the world, by the photograph's camera, and how near it is */
const SOLID_V = `${HEAD}${PLACE}in vec3 at; in vec2 now; in vec3 a, b; out vec3 p, q; out vec2 n;
void main() { p = a; q = b; n = now; vec2 s = onto(at.xy / at.z); gl_Position = vec4(s * at.z, (at.z * 94. - 720.) / 86., at.z); }`;
const SOLID_F = `${HEAD}in vec3 p, q; in vec2 n; out vec4 o; uniform sampler2D sheet, parts;
void main() {
	vec4 t = texture(sheet, p.xy / p.z);
	if (n.y > .5 && t.a < .02) discard;
	o = vec4(mix(t.rgb, texture(parts, q.xy / q.z).rgb, n.x), n.y > .5 ? t.a : 1.);
}`;
const DARK_V = `${HEAD}${PLACE}in vec3 at; in vec2 to; in vec3 how; out vec2 t; out vec3 h;
void main() { t = to; h = how; vec2 s = onto(at.xy / at.z); gl_Position = vec4(s * at.z, 0., at.z); }`;
const DARK_F = `${HEAD}in vec2 t; in vec3 h; out vec4 o;
void main() { vec2 e = smoothstep(vec2(0.), h.xy, 1. - abs(t)); o = vec4(0., 0., 0., h.z * e.x * e.y); }`;

const FILES = ['fg', 'parts', 'goods', 'shade', 'yard'] as const;
type File = (typeof FILES)[number];
type Pack = Partial<Record<File, WebGLTexture>>;
type Picture = ImageBitmap | HTMLImageElement;
/** the files' sizes, and the most px it is drawn in: on a larger canvas it is drawn a little larger than it is */
const SIZES: Record<FrameId, { small: number; big: number }> = { L: { small: 1200, big: 2336 }, V: { small: 1080, big: 1817 } };
const MOST_PX = 3.6e6;

/** The exposures of a thing that is there in some of the futures only: how far apart they lie, px of the photograph's largest size,
 *  and what each has of the whole. One is the clearest, so that the thing keeps its edges. */
const APART = [
	[9, -3, 0.17],
	[-8, -5, 0.17],
	[0, 0, 0.66]
] as const;

const bytes = async (src: string, signal?: AbortSignal) => {
	const came = await fetch(src, { signal });
	if (!came.ok) throw new Error(`${came.status} ${src}`);
	return came.blob();
};
const bitmap = async (blob: Blob): Promise<Picture> => {
	try {
		return await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
	} catch {
		const im = new Image();
		im.src = URL.createObjectURL(blob);
		try {
			await im.decode();
		} finally {
			URL.revokeObjectURL(im.src);
		}
		return im;
	}
};

const makeBoard = (frame: FrameId) => {
	const c = document.createElement('canvas');
	const gl = c.getContext('webgl2', { alpha: false, antialias: true, depth: true, stencil: false, powerPreference: 'low-power' });
	if (!gl) return;
	let taken = false;
	c.addEventListener('webglcontextlost', () => (taken = true), { once: true });

	const program = (vert: string, frag: string, attributes: [name: string, size: number][][]) => {
		const p = gl.createProgram();
		const parts = [
			[gl.VERTEX_SHADER, vert],
			[gl.FRAGMENT_SHADER, frag]
		].map(([type, src]) => {
			const s = gl.createShader(type as number)!;
			gl.shaderSource(s, src as string);
			gl.compileShader(s);
			gl.attachShader(p, s);
			return s;
		});
		for (const [i, [name]] of attributes.flat().entries()) gl.bindAttribLocation(p, i, name);
		gl.linkProgram(p);
		// one array for each group of what goes with a corner
		const vao = gl.createVertexArray();
		gl.bindVertexArray(vao);
		let n = 0;
		const arrays = attributes.map((group) => {
			const it = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, it);
			const all = group.reduce((sum, [, size]) => sum + size, 0) * 4;
			let from = 0;
			for (const [, size] of group) {
				gl.enableVertexAttribArray(n);
				gl.vertexAttribPointer(n++, size, gl.FLOAT, false, all, from);
				from += size * 4;
			}
			return it;
		});
		const known = new Map<string, WebGLUniformLocation | null>();
		return {
			p,
			vao,
			fill(i: number, data: Float32Array<ArrayBuffer>, once = false) {
				gl.bindBuffer(gl.ARRAY_BUFFER, arrays[i]);
				gl.bufferData(gl.ARRAY_BUFFER, data, once ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW);
			},
			at: (name: string) => known.get(name) ?? (known.set(name, gl.getUniformLocation(p, name)), known.get(name)!),
			sound() {
				if (gl.getProgramParameter(p, gl.LINK_STATUS)) return;
				throw new Error(gl.getProgramInfoLog(p) || parts.map((s) => gl.getShaderInfoLog(s)).join('\n') || 'no program');
			}
		};
	};
	type Program = ReturnType<typeof program>;
	const PIECE: [string, number][][] = [
		[
			['at', 2],
			['look', 3]
		]
	];
	const whole = program(WHOLE_V, WHOLE_F, [[['at', 2]]]);
	const shade = program(PIECE_V, SHADE_F, PIECE);
	const goods = program(PIECE_V, GOODS_F, PIECE);
	const solid = program(SOLID_V, SOLID_F, [
		[
			['at', 3],
			['now', 2]
		],
		[
			['a', 3],
			['b', 3]
		]
	]);
	const dark = program(DARK_V, DARK_F, [
		[
			['at', 3],
			['to', 2],
			['how', 3]
		]
	]);
	whole.fill(0, new Float32Array([-1, -1, 3, -1, -1, 3]), true);
	gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
	gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

	const flight = makeFlight(frame);
	const camera = cameraOf(frame);
	solid.fill(1, flight.fixed as Float32Array<ArrayBuffer>, true);
	const sheets = SHEETS[frame];
	const { w: pw, h: ph } = FRAMES[frame];

	let lay: [number, number, number, number] = [0, 0, 1, 1];
	const uses = (it: Program, samplers: Record<string, WebGLTexture | undefined>) => {
		gl.useProgram(it.p);
		gl.bindVertexArray(it.vao);
		gl.uniform4f(it.at('lay'), ...lay);
		for (const [i, [name, x]] of Object.entries(samplers).entries()) {
			gl.activeTexture(gl.TEXTURE0 + i);
			gl.bindTexture(gl.TEXTURE_2D, x ?? null);
			gl.uniform1i(it.at(name), i);
		}
	};
	/** pieces of a sheet, each where it is in the photograph (moved by so much, px of its largest size) and by how much */
	const lies = (list: number[], sheet: Sheet, at: At, much: number, dx = 0, dy = 0) => {
		const [x, y, w, h, u, v] = at;
		const [x0, y0, x1, y1] = [(x + dx) / pw, (y + dy) / ph, (x + w + dx) / pw, (y + h + dy) / ph];
		const [u0, v0, u1, v1] = [u / sheet.size[0], v / sheet.size[1], (u + w) / sheet.size[0], (v + h) / sheet.size[1]];
		list.push(x0, y0, u0, v0, much, x1, y0, u1, v0, much, x1, y1, u1, v1, much, x0, y0, u0, v0, much, x1, y1, u1, v1, much, x0, y1, u0, v1, much);
	};
	const pieces = (it: Program, sheet: WebGLTexture | undefined, list: number[]) => {
		if (!list.length) return;
		uses(it, { sheet });
		it.fill(0, new Float32Array(list));
		gl.drawArrays(gl.TRIANGLES, 0, list.length / 5);
	};
	/** from the farthest to the nearest: those whose foot is higher in the photograph lie behind */
	const foot = (name: string) => sheets.goods.at[name][1] + sheets.goods.at[name][3];
	const names = ITEMS.map(({ row, k }, i) => ({ i, row, k, name: `${row}${k}`, bought: k < BOUGHT[row] })).sort((a, b) => foot(a.name) - foot(b.name));

	return {
		taken: () => taken || gl.isContextLost(),
		sound() {
			for (const it of [whole, shade, goods, solid, dark]) it.sound();
		},
		/** what the GPU could not hold or draw since it was last asked, 0 for nothing */
		wrong() {
			let first = 0;
			for (let n = 0, e = gl.getError(); e && n < 9; n++, e = gl.getError()) first ||= e;
			return gl.isContextLost() ? 0 : first;
		},
		unload(p?: Pack) {
			for (const x of Object.values(p ?? {})) gl.deleteTexture(x);
		},
		put(p: Pack, name: File, im: Picture) {
			const x = (p[name] = gl.createTexture());
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, x);
			for (const [k, v] of [
				[gl.TEXTURE_MIN_FILTER, gl.LINEAR],
				[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
				[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
				[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
			] as const)
				gl.texParameteri(gl.TEXTURE_2D, k, v);
			if (name === 'goods') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
			else if (name === 'shade') gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
			else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im);
		},
		/** the yard at a moment, for a canvas of cw by ch */
		paint(p: Pack, view: View, cw: number, ch: number, m: Moment) {
			const k = Math.min(1, Math.sqrt(MOST_PX / (cw * ch)));
			const [w, h] = [Math.round(cw * k), Math.round(ch * k)];
			if (c.width !== w || c.height !== h) [c.width, c.height] = [w, h];
			gl.viewport(0, 0, w, h);
			gl.disable(gl.DEPTH_TEST);
			gl.disable(gl.BLEND);
			lay = [view.ox / view.W, view.oy / view.H, view.dw / view.W, view.dh / view.H];

			const f = m.flight;
			const home = f !== undefined && f >= ENDS;
			/** what has landed is the photograph's again, with its own shadow round it */
			const landed = f === undefined ? 0 : Math.min(1, Math.max(0, (f - HOME) / (ENDS - HOME)));
			uses(whole, { all: p.fg, parts: p.parts, yard: p.yard });
			for (const [name, at] of Object.entries(sheets.parts.at)) {
				gl.uniform4f(whole.at(`${name}R`), at[0] / pw, at[1] / ph, at[2] / pw, at[3] / ph);
				gl.uniform4f(whole.at(`${name}F`), at[4] / sheets.parts.size[0], at[5] / sheets.parts.size[1], at[2] / sheets.parts.size[0], at[3] / sheets.parts.size[1]);
			}
			gl.uniform2f(whole.at('edge'), 8 / pw, 8 / ph);
			gl.uniform4f(whole.at('has'), 1, landed, m.pads, landed);
			gl.uniform3f(whole.at('end'), m.done, m.sun, m.again);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			if (home || m.sun > 0) return c;

			gl.enable(gl.BLEND);
			gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
			const [darks, things]: [number[], number[]] = [[], []];
			for (const { i, row, k, name, bought } of names) {
				const v = m.there[i];
				if (v < 0.002) continue;
				if (f !== undefined && bought) {
					// (what it stood on is left, and goes when it has gone)
					const up = flight.left(row, k, f);
					const stays = 1 - Math.min(1, Math.max(0, (up - 0.55) / 0.45));
					if (up < 1) lies(darks, sheets.shade, sheets.shade.at[name], v * (1 - up));
					if (stays > 0) {
						lies(darks, sheets.shade, sheets.shade.at[`t${name}`], v * stays * up);
						lies(things, sheets.goods, sheets.goods.at[`t${name}`], v * stays);
					}
					continue;
				}
				lies(darks, sheets.shade, sheets.shade.at[name], v);
				/** (the more certain it is the closer together its exposures are) */
				const apart = Math.min(1, (1 - v) * 2.4) * Math.min(1, v * 12);
				if (apart < 0.02) lies(things, sheets.goods, sheets.goods.at[name], v);
				else {
					for (const [dx, dy, share] of APART) lies(things, sheets.goods, sheets.goods.at[name], 1 - Math.pow(1 - v, share), dx * apart, dy * apart);
				}
			}
			pieces(shade, p.shade, darks);
			pieces(goods, p.goods, things);

			if (f !== undefined) {
				const under = flight.at(f);
				if (under.length) {
					const list: number[] = [];
					for (const { corners, soft, dark: much } of under) {
						const at = corners.map(camera);
						const to = [
							[-1, -1],
							[1, -1],
							[1, 1],
							[-1, 1]
						];
						for (const n of [0, 1, 2, 0, 2, 3]) list.push(...at[n], ...to[n], ...soft, much * (1 - landed));
					}
					uses(dark, {});
					dark.fill(0, new Float32Array(list));
					gl.drawArrays(gl.TRIANGLES, 0, list.length / 8);
				}
				gl.enable(gl.DEPTH_TEST);
				gl.clear(gl.DEPTH_BUFFER_BIT);
				uses(solid, { sheet: p.goods, parts: p.parts });
				solid.fill(0, flight.now as Float32Array<ArrayBuffer>);
				gl.drawArrays(gl.TRIANGLES, 0, flight.count);
			}
			return c;
		},
		drop() {
			gl.getExtension('WEBGL_lose_context')?.loseContext();
			c.width = c.height = 1;
		}
	};
};

/** the page has rested when it was not scrolled for this long; the work on the pictures waits for that, up to `PATIENCE` */
const RESTS = 120;
const PATIENCE = 2500;
/** Pictures that have not come after so long, ms, are not waited for: the still ones do until they are in. They may yet come (a
 *  slow line's files are not broken off), and are drawn with then. */
const LATE = 10000;

/** a file that did not come, or came broken */
class Missed extends Error {}

/** `tried`: the moments it is drawn at once, unseen, before it is; `coarse`: with the smaller pictures only */
export const makeYard = (frame: FrameId, stem: string, tried: Moment[], coarse = false): Yard | undefined => {
	if (typeof WebGL2RenderingContext === 'undefined') return;
	let board: ReturnType<typeof makeBoard>;
	let have: Pack | undefined;
	/** the largest size asked for, and the one it has */
	let asked = 0;
	let got = 0;
	/** what is drawn with cannot be had here, and never will */
	let cannot = false;
	/** a file did not come, and none has since; none at all are to be had for now */
	let missed = false;
	let out = false;
	let since = 0;
	let over = false;
	let stop: AbortController | undefined;
	let box: { view: View; dpr: number } | undefined;

	let scrolled = performance.now();
	const scroll = () => (scrolled = performance.now());
	addEventListener('scroll', scroll, { passive: true });

	/** The files come together, but the page is never held up for long: they are decoded and sent to the GPU one at a time, a
	 *  frame apart, and none of it is begun while the page is being scrolled. */
	const load = async (size: number) => {
		asked = Math.max(asked, size);
		since ||= performance.now();
		stop?.abort();
		const mine = (stop = new AbortController());
		const off = () => over || mine.signal.aborted || !!board?.taken();
		const late = performance.now() + PATIENCE;
		const turn = async () => {
			do await new Promise((r) => setTimeout(r, 17));
			while (performance.now() - scrolled < RESTS && performance.now() < late);
			return !off();
		};
		const p: Pack = {};
		const work = async (): Promise<boolean> => {
			const coming = FILES.map((name) => bytes(ownMedia(`${stem}${frame === 'V' ? '-v' : ''}-${name}-${size}.webp`), mine.signal));
			// one failing ends them all; the others' failures are no news
			for (const it of coming) it.catch(() => {});
			if (!(await turn())) return false;
			board ??= makeBoard(frame);
			if (!board) {
				cannot = true;
				throw new Error('no WebGL 2');
			}
			for (const [i, name] of FILES.entries()) {
				const im = await coming[i].then(bitmap).catch((e) => {
					throw new Missed(String(e));
				});
				try {
					if (!(await turn())) return false;
					// (asked only now: the browser builds the programs aside meanwhile, and would have made the page wait)
					if (!i) {
						try {
							board.sound();
						} catch (e) {
							cannot = !board.taken();
							throw e;
						}
						board.wrong();
					}
					board.put(p, name, im);
				} finally {
					if ('close' in im) im.close();
				}
				if (!(await turn())) return false;
			}
			// drawn unseen: only then does the browser build all that it draws with
			if (!have && box)
				for (const m of tried) {
					board.paint(p, box.view, Math.round(box.view.W * box.dpr), Math.round(box.view.H * box.dpr), m);
					if (!(await turn())) return false;
				}
			const wrong = board.wrong();
			if (wrong) throw new Error(`the GPU: ${wrong}`);
			board.unload(have);
			have = p;
			got = size;
			out = false;
			return true;
		};
		try {
			if (!(await work())) board?.unload(p);
		} catch (e) {
			board?.unload(p);
			if (off()) return;
			stop.abort();
			console.warn(e);
			const lacking = e instanceof Missed;
			missed ||= lacking;
			// (one that has the smaller ones goes on with them; one that has none yet asks for those)
			if (have) return;
			const { small, big } = SIZES[frame];
			if (!cannot && size === big) {
				coarse ||= !lacking;
				return void load(small);
			}
			if (lacking && !cannot) {
				// (what it draws on is kept for when they are asked for again)
				out = true;
				return;
			}
			cannot = true;
			board?.drop();
			board = undefined;
		}
	};

	return {
		want(view, dpr) {
			box = { view, dpr };
			const { small, big } = SIZES[frame];
			const need = !coarse && view.dw * dpr > small * 1.12 ? big : small;
			if (!cannot && need > asked) void load(need);
		},
		ready: () => !!have,
		lost: () => cannot || out || !!board?.taken() || (!have && since > 0 && performance.now() - since > LATE),
		gone: () => !!board?.taken(),
		missed: () => missed,
		retry() {
			missed = false;
			asked = got;
		},
		draw(to, view, m) {
			if (!board || !have || board.taken()) return false;
			const { width, height } = to.canvas;
			const from = board.paint(have, view, width, height, m);
			if (board.taken()) return false;
			to.save();
			to.setTransform(1, 0, 0, 1, 0, 0);
			to.globalAlpha = 1;
			to.globalCompositeOperation = 'copy';
			to.drawImage(from, 0, 0, width, height);
			to.restore();
			return true;
		},
		drop() {
			over = true;
			removeEventListener('scroll', scroll);
			stop?.abort();
			board?.drop();
		}
	};
};

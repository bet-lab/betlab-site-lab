// The opening frame as the heat leaving the building (`?open=b`): the units are left their own grey;
// what is drawn is the warm air their fans throw out. Each fan's air leaves the face as a jet toward
// the camera, slows as it takes in the air round it, cools as it mixes, is lifted by its own warmth
// and carried down the row by a light wind that comes and goes. Lines are drawn along the paths the
// air takes: each grows out of a fan as the air travels, stays, and fades, coloured by how much
// warmer than the outdoor air the air on it still is. The lines are laid in the roof's own
// perspective (a camera fitted to the row) and go behind the rail in front.
import { HEAD } from '../glsl.js';
import { U, clamp, rng, type Run } from '../types.js';
import { UPRIGHT } from '../upright.js';
import { real } from './open-own.js';

/** The camera the photograph was taken with, fitted to the nine units' faces and fans (2560×1440
 *  pixels; metres: x down the row, y up, z out of the faces toward the camera). */
const CAM = { f: 1521.14, C: [-0.2644, 1.2321, 5.2799], T: [61.3006, 8.6037, -71.8686], roll: -0.0192 } as const;
/** The units: the pitch along the row, the face's width and height, where the fan's centre is on it. */
const ROW = { pitch: 1.0225, w: 0.95, h: 0.8316, fu: 0.5416, fv: 0.4723, r: 0.25 };
/** The fans' centres as they stand in the photograph (from their masks): the drawn air starts exactly there. */
const FANS = [
	[376.8, 1136.7],
	[728.3, 1094.0],
	[1004.2, 1060.2],
	[1223.7, 1034.1],
	[1402.1, 1013.2],
	[1548.2, 994.9],
	[1667.8, 981.2],
	[1778.8, 967.9],
	[1872.1, 957.0]
];

type V3 = [number, number, number];
const sub = (a: readonly number[], b: readonly number[]): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: readonly number[], b: readonly number[]): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
	const n = Math.hypot(...a);
	return [a[0] / n, a[1] / n, a[2] / n];
};
const fanAt = (k: number): V3 => [k * ROW.pitch + ROW.fu * ROW.w, ROW.fv * ROW.h, 0];
type Camera = {
	fw: V3;
	rt: V3;
	up: V3;
	/** How far the fitted camera misses each fan, taken off the paths that start there. */
	miss: number[][];
	/** How far the nearest fan is from the camera: a line there is drawn at its full width, a line
	 *  twice as far at half of it. */
	near: number;
};
let cam: Camera | null = null;
/** A point in the world to the photograph, 0..1 across and down, and how far it is ahead. */
const project = (c: Camera, p: V3): [number, number, number] => {
	const d = sub(p, CAM.C);
	const z = dot(d, c.fw);
	return [(1280 + (CAM.f * dot(d, c.rt)) / z) / 2560, (720 - (CAM.f * dot(d, c.up)) / z) / 1440, z];
};
/** The camera, set up the first time this way of drawing is asked for. */
const camera = (): Camera => {
	if (cam) return cam;
	const fw = unit(sub(CAM.T, CAM.C));
	const rt0 = unit(cross(fw, [0, 1, 0]));
	const up0 = cross(rt0, fw);
	const co = Math.cos(CAM.roll);
	const si = Math.sin(CAM.roll);
	const c: Camera = { fw, rt: rt0.map((v, i) => co * v + si * up0[i]) as V3, up: up0.map((v, i) => -si * rt0[i] + co * v) as V3, miss: [], near: 1 };
	c.miss = FANS.map(([x, y], k) => {
		const [px, py] = project(c, fanAt(k));
		return [x / 2560 - px, y / 1440 - py];
	});
	c.near = project(c, fanAt(0))[2];
	return (cam = c);
};

/** The air: outdoor at 31 °C; the fans throw it at 2.4 m/s, 9 K warmer. */
const AIR = { t: 31, u0: 2.4, dT0: 9, g: 9.81 };
/** How fast a jet gives its speed to the air round it (s), how fast a rising parcel is held back (s),
 *  how fast it cools by mixing (s). */
const TAU = { h: 0.6, v: 4, t: 5 };
const STEP = 1 / 30;
/** The wind along the row (m/s): a light breeze, coming and going. */
const wind = (t: number) => 0.6 * (1 + 0.3 * Math.sin(0.33 * t + 0.4) + 0.16 * Math.sin(0.87 * t + 1.9));

type Stroke = { k: number; born: number; life: number; pts: Float32Array; heat: Float32Array; size: Float32Array; n: number };

/** The path a parcel of air leaving fan `k` takes, in the photograph, with how much warmer it is. */
function trace(k: number, born: number, r: () => number, life: number): Stroke {
	const cm = camera();
	const a = r() * Math.PI * 2;
	const rad = ROW.r * (0.35 + 0.6 * Math.sqrt(r()));
	const c = Math.cos(a);
	const s = Math.sin(a);
	const f = fanAt(k);
	const p: V3 = [f[0] + rad * c, f[1] + rad * s, 0.04];
	// Out of the face, with the swirl the blades give it and a little spread.
	const sw = 0.55 * (rad / ROW.r);
	const v: V3 = [-s * sw + 0.12 * c, 0, AIR.u0 * (0.85 + 0.3 * r())];
	// up and down: what the blades gave it (lost as the jet mixes) and what its warmth gives it
	let wj = c * sw + 0.12 * s;
	let wb = 0;
	let dT = AIR.dT0 * (0.9 + 0.2 * r());
	const n = Math.ceil(life / STEP) + 1;
	const pts = new Float32Array(n * 2);
	const heat = new Float32Array(n);
	const size = new Float32Array(n);
	const [mx, my] = cm.miss[k];
	const { fw, rt, up } = cm;
	const [cx, cy, cz] = CAM.C;
	const w = wind(born);
	for (let i = 0; i < n; i++) {
		// as project(), without making anything for each step
		const dx = p[0] - cx;
		const dy = p[1] - cy;
		const dz = p[2] - cz;
		const z = dx * fw[0] + dy * fw[1] + dz * fw[2];
		pts[i * 2] = (1280 + (CAM.f * (dx * rt[0] + dy * rt[1] + dz * rt[2])) / z) / 2560 + mx;
		pts[i * 2 + 1] = (720 - (CAM.f * (dx * up[0] + dy * up[1] + dz * up[2])) / z) / 1440 + my;
		heat[i] = dT / AIR.dT0;
		size[i] = clamp(cm.near / z, 0.3, 1.6);
		// across: the jet's speed goes to the wind; up: its warmth lifts it, the air round holds it back
		v[0] += ((w - v[0]) / TAU.h) * STEP;
		v[2] -= (v[2] / TAU.h) * STEP;
		wj -= (wj / TAU.h) * STEP;
		wb += ((AIR.g * dT) / (273.15 + AIR.t) - wb / TAU.v) * STEP;
		v[1] = wj + wb;
		dT -= (dT / TAU.t) * STEP;
		p[0] += v[0] * STEP;
		p[1] += v[1] * STEP;
		p[2] += v[2] * STEP;
		// the roof: air thrown down spreads along it
		if (p[1] < 0.05) {
			p[1] = 0.05;
			wj = Math.max(0, wj);
		}
	}
	return { k, born, life, pts, heat, size, n };
}

let shader = '';
/** The frame's shader, made the first time this way of drawing is asked for. */
const frag = () =>
	(shader ||= `${HEAD}
uniform sampler2D uStroke; // the lines, drawn on the wide photograph
float haloGate(vec2 q) { return 0.0; }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	vec4 s = texture(uStroke, wide(p)) * uRead;
	c = c * (1.0 - s.a) + s.rgb;
	o = vec4(finish(under(c, p), p), 1.0);
}`);

const LINE_VS = `#version 300 es
in vec2 aXY;
in vec4 aC;
in float aA;
out vec4 vC;
out float vA;
void main() { vC = aC; vA = aA; gl_Position = vec4(aXY * 2.0 - 1.0, 0.0, 1.0); }`; // the photograph's top row is the texture's first
const LINE_FS = `#version 300 es
precision highp float;
in vec4 vC;
in float vA;
out vec4 o;
// vA runs −1 … 1 across the line; its edge is softened over about a pixel and a half.
void main() { float w = fwidth(vA); o = vC * (1.0 - smoothstep(1.0 - 1.5 * w, 1.0, abs(vA))); }`;

/** The lines' texture: the wide photograph at this many pixels. */
const TW = 2560;
const TH = 1440;
/** How long a line takes to fade once it has grown (s); how many each fan keeps going. */
const FADE = 1.6;
const PER = 7;
/** The colour of air as warm as it leaves the fans, and of air nearly at the outdoor temperature. */
const HOT = [0.93, 0.33, 0.2];
const MILD = [0.98, 0.78, 0.52];

export const plume = {
	get frag() {
		return frag();
	},
	more: {} as Record<string, string>,
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const empty: Run = { frame() {}, reading: () => ({ title: '', rows: [], chart: { kind: 'bars', bars: [], mark: 0 } }) };
		if (!real(gl)) return empty;
		const u = U(gl, prog);
		let r = rng(40417);
		const phone = matchMedia(UPRIGHT);
		// The texture the lines are drawn to, on a unit of its own.
		const was = gl.getParameter(gl.ACTIVE_TEXTURE) as number;
		const tex = gl.createTexture()!;
		gl.activeTexture(gl.TEXTURE8);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.activeTexture(was);
		gl.uniform1i(u('uStroke'), 8);
		const fbo = gl.createFramebuffer()!;
		gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		// The program that draws them.
		const sh = (type: number, src: string) => {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'line shader');
			return s;
		};
		const lp = gl.createProgram()!;
		const vs = sh(gl.VERTEX_SHADER, LINE_VS);
		const fs = sh(gl.FRAGMENT_SHADER, LINE_FS);
		gl.attachShader(lp, vs);
		gl.attachShader(lp, fs);
		gl.linkProgram(lp);
		gl.deleteShader(vs);
		gl.deleteShader(fs);
		const outerVao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
		const outerBuf = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
		const vao = gl.createVertexArray()!;
		const buf = gl.createBuffer()!;
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		const F = 7;
		const at = (name: string, size: number, off: number) => {
			const l = gl.getAttribLocation(lp, name);
			gl.enableVertexAttribArray(l);
			gl.vertexAttribPointer(l, size, gl.FLOAT, false, F * 4, off * 4);
		};
		at('aXY', 2, 0);
		at('aC', 4, 2);
		at('aA', 1, 6);
		gl.bindVertexArray(outerVao);
		gl.bindBuffer(gl.ARRAY_BUFFER, outerBuf);
		gl.useProgram(prog);

		// The lines: each fan starts a new one every so often; a line grows as its air travels.
		// (kept fan by fan, so they are drawn far fan first with no sorting, and dropped in place)
		const lines: Stroke[][] = Array.from({ length: 9 }, () => []);
		const next = new Array(9).fill(0);
		const spawn = (now: number) => {
			for (let k = 0; k < 9; k++) {
				const list = lines[k];
				while (next[k] <= now) {
					const life = 4.5 + 2.5 * r();
					list.push(trace(k, next[k], r, life));
					next[k] += ((life + FADE) / PER) * (0.6 + 0.8 * r());
				}
				let j = 0;
				for (let i = 0; i < list.length; i++) if (now - list[i].born < list[i].life + FADE) list[j++] = list[i];
				list.length = j;
			}
		};
		let data = new Float32Array(1 << 16);
		let t0 = -1;
		/** The lines' own clock (s). A frame held still, or one seen before, shows them as they stand 9 s in. */
		const HELD = 9;
		let last = Infinity;
		/** Start the lines over (the same lines every time), as they stand at `now`. */
		const from = (now: number) => {
			r = rng(40417);
			for (const list of lines) list.length = 0;
			for (let k = 0; k < 9; k++) next[k] = r() * 0.9;
			for (let s = 0; s < now; s += 0.5) spawn(s);
			spawn(now);
		};

		let n = 0;
		const need = (m: number) => {
			if (n + m * F > data.length) {
				const d = new Float32Array(Math.max(data.length * 2, n + m * F));
				d.set(data.subarray(0, n));
				data = d;
			}
		};
		/** One line into the strip, at every second step of its path (enough for the curve). Written
		 *  straight into the buffer: nothing is made for a frame. */
		const line = (s: Stroke, now: number, width: number, up: boolean) => {
			const age = now - s.born;
			if (age <= 0) return;
			const head = Math.min(s.n - 1, Math.floor(Math.min(age, s.life) / STEP));
			if (head < 2) return;
			const fade = age > s.life ? 1 - (age - s.life) / FADE : 1;
			const pts = s.pts;
			const count = (head >> 1) + 1 + (head & 1);
			need(count * 2 + 2);
			const d = data;
			let m = n;
			for (let j = 0; j < count; j++) {
				const i = Math.min(head, j * 2);
				const i0 = Math.min(head, Math.max(0, j - 1) * 2);
				const i1 = Math.min(head, Math.min(count - 1, j + 1) * 2);
				let dx = (pts[i1 * 2] - pts[i0 * 2]) * TW;
				let dy = (pts[i1 * 2 + 1] - pts[i0 * 2 + 1]) * TH;
				const len = Math.sqrt(dx * dx + dy * dy) || 1;
				dx /= len;
				dy /= len;
				const k = Math.min(1, s.heat[i]);
				// wider where it is nearer, and where the air on it is still warm
				const hw = Math.max(0.6, width * s.size[i] * (0.45 + 0.75 * k)) / 2 + 1;
				const nx = (-dy * hw) / TW;
				const ny = (dx * hw) / TH;
				// the line is faint where it starts (the air is still inside the guard), fades toward
				// its growing tip, and with the warmth it has left — on a phone more steeply, so each
				// fan's air reads as warm where it leaves and gone once it has cooled, not as the wind
				const tip = Math.min(1, ((head - i) * STEP) / 0.45);
				const root = Math.min(1, (i * STEP) / 0.12);
				const a = up ? Math.min(1, 1.15 * fade * tip * root * k * Math.sqrt(k)) : 0.9 * fade * tip * root * Math.pow(k, 0.6);
				const x = pts[i * 2];
				const y = pts[i * 2 + 1];
				if (j === 0 && m) {
					// a degenerate join from the line before
					d[m] = x - nx;
					d[m + 1] = y - ny;
					d[m + 2] = d[m + 3] = d[m + 4] = d[m + 5] = 0;
					d[m + 6] = -1;
					m += F;
				}
				// premultiplied: the colour of the air as warm as it is, by how much of it shows
				const r = (MILD[0] + (HOT[0] - MILD[0]) * k) * a;
				const g = (MILD[1] + (HOT[1] - MILD[1]) * k) * a;
				const b = (MILD[2] + (HOT[2] - MILD[2]) * k) * a;
				d[m] = x - nx;
				d[m + 1] = y - ny;
				d[m + 2] = r;
				d[m + 3] = g;
				d[m + 4] = b;
				d[m + 5] = a;
				d[m + 6] = -1;
				d[m + 7] = x + nx;
				d[m + 8] = y + ny;
				d[m + 9] = r;
				d[m + 10] = g;
				d[m + 11] = b;
				d[m + 12] = a;
				d[m + 13] = 1;
				m += 2 * F;
			}
			// end with a degenerate vertex so the next line starts clean
			d[m] = d[m - F];
			d[m + 1] = d[m - F + 1];
			d[m + 2] = d[m + 3] = d[m + 4] = d[m + 5] = 0;
			d[m + 6] = 1;
			n = m + F;
		};
		const build = (now: number, width: number, up: boolean) => {
			n = 0;
			// far fans first, so a nearer fan's air is laid over a farther one's
			for (let k = 8; k >= 0; k--) for (const s of lines[k]) line(s, now, width, up);
			return n / F;
		};

		return {
			frame(t, dt) {
				if (t0 < 0) t0 = t;
				const clock = dt === 0 ? HELD : (shown ? HELD : 0) + (t - t0);
				if (clock < last) from(clock);
				else spawn(clock);
				last = clock;
				// Line width: at the nearest fan, about 1.5 CSS pixels at the size the photograph is shown
				// (on a phone held upright, where the frame is small, 2.4).
				const cv = gl.canvas as HTMLCanvasElement;
				const cssW = cv.clientWidth || cv.width;
				const up = phone.matches;
				const mw = up ? 0.5 : 1;
				const ac = cv.width / cv.height;
				const ai = (16 / 9) * mw;
				const zw = ac > ai ? 1 : ac / ai;
				const perCss = (TW * zw * mw) / cssW;
				const width = (up ? 2.4 : 1.5) * perCss;
				const count = build(last, width, up);
				// draw the lines to their texture, then give the frame back its own state
				const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
				const ov = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
				const ob = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
				gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
				gl.viewport(0, 0, TW, TH);
				gl.clearColor(0, 0, 0, 0);
				gl.clear(gl.COLOR_BUFFER_BIT);
				if (count > 2) {
					gl.useProgram(lp);
					gl.bindVertexArray(vao);
					gl.bindBuffer(gl.ARRAY_BUFFER, buf);
					gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW, 0, count * F);
					gl.enable(gl.BLEND);
					gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
					gl.drawArrays(gl.TRIANGLE_STRIP, 0, count);
					gl.disable(gl.BLEND);
					gl.useProgram(prog);
				}
				gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
				gl.viewport(0, 0, cv.width, cv.height);
				gl.bindVertexArray(ov);
				gl.bindBuffer(gl.ARRAY_BUFFER, ob);
			},
			reading: () => ({ title: '', rows: [], chart: { kind: 'bars', bars: [], mark: 0 } }),
			dispose() {
				gl.deleteTexture(tex);
				gl.deleteFramebuffer(fbo);
				gl.deleteProgram(lp);
				gl.deleteBuffer(buf);
				gl.deleteVertexArray(vao);
			}
		};
	}
};

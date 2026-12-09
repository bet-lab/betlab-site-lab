// The WebGL2 side: five photographs as textures, one full-screen program, and the placement of
// the photograph on screen and the one arriving.
import { FRAG, VERT } from './shader.js';
import { KEPT, UPRIGHT, WIDE, plate } from './media.js';
import { FAR, NEAR, closeness, scenes, type Place } from './score.js';

const ss = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** How far the pull-back goes between two photographs, on screen (natural log of the ratio). */
const REACH = Math.log(9);
const SMEAR = 0.56;
/** On a tall screen the screen is up to this many photographs high. */
const TALL = 1.6;

export type Frame = { place: Place; time: number; dim: number; mx: number; my: number };

export type Engine = {
	resize(): void;
	draw(f: Frame): void;
	destroy(): void;
};

export function createEngine(
	canvas: HTMLCanvasElement,
	narrow: boolean,
	onready: () => void,
	onfail: () => void
): Engine | null {
	const gl = canvas.getContext('webgl2', {
		antialias: false,
		alpha: false,
		powerPreference: 'high-performance'
	});
	if (!gl) return null;

	const compile = (type: number, src: string) => {
		const sh = gl.createShader(type)!;
		gl.shaderSource(sh, src);
		gl.compileShader(sh);
		if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
			console.warn(gl.getShaderInfoLog(sh));
			return null;
		}
		return sh;
	};
	const vs = compile(gl.VERTEX_SHADER, VERT);
	const fs = compile(gl.FRAGMENT_SHADER, FRAG);
	if (!vs || !fs) return null;
	const prog = gl.createProgram()!;
	gl.attachShader(prog, vs);
	gl.attachShader(prog, fs);
	gl.bindAttribLocation(prog, 0, 'aPos');
	gl.linkProgram(prog);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
		console.warn(gl.getProgramInfoLog(prog));
		return null;
	}
	gl.useProgram(prog);

	const buf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

	const U = (name: string) => gl.getUniformLocation(prog, name);
	const u = {
		res: U('uRes'),
		time: U('uTime'),
		pa: U('uPA'),
		pb: U('uPB'),
		lodA: U('uLodA'),
		lodB: U('uLodB'),
		c: U('uC'),
		cross: U('uCross'),
		blur: U('uBlur'),
		keep: U('uKeep'),
		rush: U('uRush'),
		crisp: U('uCrisp'),
		fall: U('uFall'),
		liveA: U('uLiveA'),
		liveB: U('uLiveB'),
		oa: U('uOA'),
		ob: U('uOB'),
		dim: U('uDim'),
		scrim: U('uScrim'),
		taps: U('uTaps')
	};
	gl.uniform1i(U('uA'), 0);
	gl.uniform1i(U('uB'), 1);

	const ta = narrow ? UPRIGHT : WIDE;
	const texW = narrow ? 1200 : 2720;
	gl.uniform1f(U('uTexAspect'), ta);
	/** a point of the wide photograph, in the photograph this screen draws */
	const inCut = (p: [number, number], cut: number): [number, number] =>
		narrow ? [Math.min(0.92, Math.max(0.08, (p[0] - (cut - KEPT / 2)) / KEPT)), p[1]] : p;
	const leave = scenes.map((s) => inCut(s.leave, s.cut));
	const arrive = scenes.map((s) => inCut(s.arrive, s.cut));

	let dead = false;
	const textures = scenes.map((scene, i) => {
		const tex = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			gl.RGBA,
			1,
			1,
			0,
			gl.RGBA,
			gl.UNSIGNED_BYTE,
			new Uint8Array([3, 4, 8, 255])
		);
		const img = new Image();
		img.decoding = 'async';
		img.onload = () => {
			if (dead) return;
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			if (i === 0) onready();
		};
		img.onerror = () => {
			if (!dead) onfail();
		};
		img.src = plate(scene.id, narrow);
		return tex;
	});

	const onLost = (e: Event) => {
		e.preventDefault();
		onfail();
	};
	canvas.addEventListener('webglcontextlost', onLost);

	let w = 1;
	let h = 1;
	const resize = () => {
		const dpr = Math.min(2, devicePixelRatio || 1);
		w = Math.max(1, Math.round(canvas.clientWidth * dpr));
		h = Math.max(1, Math.round(canvas.clientHeight * dpr));
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
		gl.viewport(0, 0, w, h);
	};

	const lod = (span: number, smear: number) =>
		Math.max(0, Math.log2((texW * span) / w)) + smear * 1.1;

	const draw = ({ place, time, dim, mx, my }: Frame) => {
		const va = w / h;
		// how much of the photograph the screen spans when the photograph just covers it
		// on a tall screen it is held smaller than that, against the top, so its subject stays whole
		const tall = narrow && ta / va > 1;
		const cy = tall ? Math.min(TALL, ta / va) : va < ta ? 1 : ta / va;
		const cx = tall ? (cy * va) / ta : va < ta ? va / ta : 1;
		/** the row of the photograph at the middle of the screen when it is held `k` close */
		const mid = (k: number) => (tall ? cy / (2 * k) : 0.5);
		const i = place.i;
		const j = Math.min(scenes.length - 1, i + 1);
		const e = place.cross;

		let ax: number, ay: number, ak: number;
		let bx = 0.5;
		let by = 0.5;
		let bk = NEAR;
		let ccx = 0.5;
		let ccy = 0.5;
		if (e <= 0) {
			ak = closeness(place.stay) * (1 + 0.003 * Math.sin(time * 0.23));
			ax = 0.5 + mx * 0.005 * cx;
			ay = mid(ak) - my * 0.005 * cy * (tall ? 0 : 1);
		} else {
			// the leaving photograph falls back towards its own point; that point travels to where
			// the arriving photograph's point will stand once it has settled
			const fromX = 0.5 + ((leave[i][0] - 0.5) * FAR) / cx;
			const fromY = 0.5 + ((leave[i][1] - mid(FAR)) * FAR) / cy;
			const toX = 0.5 + ((arrive[j][0] - 0.5) * NEAR) / cx;
			const toY = 0.5 + ((arrive[j][1] - mid(NEAR)) * NEAR) / cy;
			ccx = fromX + (toX - fromX) * e;
			ccy = fromY + (toY - fromY) * e;
			ak = FAR * Math.exp(-REACH * e);
			bk = NEAR * Math.exp(REACH * (1 - e));
			const held = 1 - ss(0, 0.2, e);
			ax = leave[i][0] + ((0.5 - ccx) * cx) / ak + mx * 0.005 * cx * held;
			ay = leave[i][1] + ((0.5 - ccy) * cy) / ak - my * 0.005 * cy * held;
			bx = arrive[j][0] + ((0.5 - ccx) * cx) / bk;
			by = arrive[j][1] + ((0.5 - ccy) * cy) / bk;
			// the arriving photograph never shows past its own border
			const hx = cx / bk / 2;
			const hy = cy / bk / 2;
			bx = Math.min(1 - hx, Math.max(hx, bx));
			by = hy > 0.5 ? Math.max(hy, by) : Math.min(1 - hy, Math.max(hy, by));
		}

		const swell = e > 0 ? Math.pow(Math.sin(Math.PI * e), 0.8) : 0;
		const smear = SMEAR * swell;

		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, textures[i]);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, textures[j]);

		gl.uniform2f(u.res, w, h);
		gl.uniform1f(u.time, time);
		gl.uniform4f(u.pa, ax, ay, cx / ak, cy / ak);
		gl.uniform4f(u.pb, bx, by, cx / bk, cy / bk);
		gl.uniform1f(u.lodA, lod(cx / ak, swell));
		gl.uniform1f(u.lodB, lod(cx / bk, swell));
		gl.uniform2f(u.c, ccx, ccy);
		gl.uniform1f(u.cross, e);
		gl.uniform1f(u.blur, smear);
		gl.uniform1f(u.keep, 1 - ss(0.2, 0.6, e));
		gl.uniform1f(u.rush, e > 0 ? Math.pow(Math.sin(Math.PI * e), 1.3) : 0);
		gl.uniform1f(u.crisp, 1 - ss(0, 0.1, e));
		gl.uniform1f(u.fall, tall ? 1 : 0);
		gl.uniform4fv(u.liveA, scenes[i].live);
		gl.uniform4fv(u.liveB, scenes[j].live);
		gl.uniform2fv(u.oa, arrive[i]);
		gl.uniform2fv(u.ob, arrive[j]);
		gl.uniform1f(u.dim, dim);
		gl.uniform3f(u.scrim, narrow ? 0.84 : canvas.clientWidth < 1100 ? 0.82 : 0.7, narrow ? 0.2 : 0.3, narrow ? 0.7 : 1);
		gl.uniform1i(u.taps, narrow ? 14 : 22);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};

	return {
		resize,
		draw,
		destroy() {
			dead = true;
			canvas.removeEventListener('webglcontextlost', onLost);
			for (const t of textures) gl.deleteTexture(t);
			gl.deleteBuffer(buf);
			gl.deleteProgram(prog);
			gl.deleteShader(vs);
			gl.deleteShader(fs);
		}
	};
}

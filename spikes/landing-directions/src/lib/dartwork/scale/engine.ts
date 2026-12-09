// The WebGL2 side of the pull-back: three photographs as textures, one full-screen program, and
// the placement of every layer from the width of the view.
import { FRAG, VERT } from './shader.js';
import { S_CITY, S_GRAIN, S_PORE } from './score.js';

const IA = 2720 / 1536;
const ss = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};
const sat = (x: number) => Math.min(1, Math.max(0, x));

// Where each photograph is held: the pore's vanishing point, the light inside the grain,
// the brightest crossing in the city.
// The page opens a little way into the pore, so the first pull-back happens inside the picture.
const OPEN = 1.28;
const F_PORE: [number, number] = [0.5, 0.512];
const F_GRAIN: [number, number] = [0.63, 0.575];
const F_CITY: [number, number] = [0.4745, 0.521];

export type Frame = { s: number; vel: number; time: number; dim: number; mx: number; my: number };

export type Engine = {
	resize(): void;
	draw(f: Frame): void;
	destroy(): void;
};

export function createEngine(
	canvas: HTMLCanvasElement,
	urls: [string, string, string],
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
		s: U('uS'),
		vel: U('uVel'),
		dim: U('uDim'),
		p: [U('uP0'), U('uP1'), U('uP2')],
		q: [U('uQ0'), U('uQ1'), U('uQ2')],
		z: U('uZ'),
		mouse: U('uMouse'),
		cell: U('uCell'),
		lat: U('uLat'),
		haze: U('uHaze'),
		hazeWarm: U('uHazeWarm'),
		ember: U('uEmber'),
		fac: U('uFac'),
		metre: U('uMetre'),
		squash: U('uSquash'),
		hot: U('uHot')
	};

	let dead = false;
	let loaded = 0;
	const textures = urls.map((url, i) => {
		const tex = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0 + i);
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
		gl.uniform1i(U(`uT${i}`), i);
		const img = new Image();
		img.decoding = 'async';
		img.onload = () => {
			if (dead) return;
			gl.activeTexture(gl.TEXTURE0 + i);
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			if (++loaded === 3) onready();
		};
		img.onerror = () => {
			if (!dead) onfail();
		};
		img.src = url;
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
	resize();

	const draw = ({ s, vel, time, dim, mx, my }: Frame) => {
		const a = w / h;
		const cover = Math.max(1, a / IA);
		const tall = a < 1;
		// the point the camera pulls back from: clear of the words on a tall screen
		const zx = 0;
		const zy = tall ? 0.09 : 0.03;
		const vb = Math.min(0.3, Math.abs(vel) * 0.05);

		// pore: at rest it fills the screen; it shrinks into one cell of the framework
		const xa = s - S_PORE;
		const ka = Math.pow(10, -xa);
		const ta = ss(0, 0.45, xa);
		const pore = [zx * ta, zy * ta, cover * OPEN * ka, 1 - ss(0.62, 1.15, xa)];
		const poreQ = [...F_PORE, 0.5 * ss(0.06, 0.7, xa) + vb, 0.8 * ss(0.07, 0.45, xa)];

		// grain: comes out of its own light, rests, then shrinks to a point on its bench
		const lb = S_GRAIN - s; // log10 of magnification
		const restH = tall ? Math.min(1, a / 1.12) : cover * 1.04;
		const restX = tall ? 0 : (F_GRAIN[0] - 0.5) * IA * restH;
		const restY = tall ? 0.1 : -(F_GRAIN[1] - 0.5) * restH + 0.02;
		const tb = lb > 0 ? ss(0, 1.15, lb) : ss(0, 1.5, -lb);
		const grain = [
			restX + (zx - restX) * tb,
			restY + (zy - restY) * tb,
			restH * Math.pow(10, Math.min(lb, 2)),
			ss(-5.0, -4.2, s) * (1 - ss(-1.5, -0.9, s))
		];
		const grainBlur =
			lb > 0 ? 0.55 * sat(lb / 1.4) : 0.3 * ss(0.1, 0.7, -lb) * (1 - ss(1.1, 1.8, -lb));
		const grainFeather = tall ? 0.45 : 0.5 * ss(0.02, 0.35, -lb);
		const grainQ = [...F_GRAIN, grainBlur + vb, grainFeather];

		// city: comes out of the light at one crossing
		const lc = S_CITY - s;
		const cityH = cover * 1.03;
		const cx = (F_CITY[0] - 0.5) * IA * cityH;
		const cy = -(F_CITY[1] - 0.5) * cityH;
		const tc = ss(0, 1.1, lc);
		const city = [
			cx + (zx - cx) * tc,
			cy + (zy - cy) * tc,
			cityH * Math.pow(10, Math.min(Math.max(lc, 0), 2)),
			ss(2.4, 3.0, s)
		];
		const cityQ = [...F_CITY, 0.5 * sat(lc / 1.2) + vb, 0];

		const metresPerHeight = Math.pow(10, s) / a;

		gl.uniform2f(u.res, w, h);
		gl.uniform1f(u.time, time);
		gl.uniform1f(u.s, s);
		gl.uniform1f(u.vel, vel);
		gl.uniform1f(u.dim, dim);
		gl.uniform4fv(u.p[0], pore);
		gl.uniform4fv(u.p[1], grain);
		gl.uniform4fv(u.p[2], city);
		gl.uniform4fv(u.q[0], poreQ);
		gl.uniform4fv(u.q[1], grainQ);
		gl.uniform4fv(u.q[2], cityQ);
		gl.uniform2f(u.z, zx, zy);
		gl.uniform2f(u.mouse, mx, my);
		// one cell of the framework is 0.8 nm
		gl.uniform1f(u.cell, (0.8e-9 / Math.pow(10, s)) * a);
		gl.uniform1f(u.lat, ss(-8.8, -8.3, s) * (1 - ss(-7.05, -6.3, s)));
		gl.uniform1f(u.haze, ss(-7.5, -6.6, s) * (1 - ss(-4.7, -3.9, s)));
		gl.uniform1f(u.hazeWarm, ss(-6.3, -4.7, s));
		gl.uniform1f(u.ember, ss(-2.7, -1.6, s) * (1 - ss(0.7, 1.7, s)));
		gl.uniform1f(u.fac, ss(-1.5, -0.4, s) * (1 - ss(2.45, 3.05, s)));
		gl.uniform1f(u.metre, metresPerHeight);
		gl.uniform1f(u.hot, 1 - 0.6 * sat(lb / 1.1));
		gl.uniform1f(u.squash, 1 + 3 * ss(2.3, 3.0, s));
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};

	const destroy = () => {
		dead = true;
		canvas.removeEventListener('webglcontextlost', onLost);
		for (const t of textures) gl.deleteTexture(t);
		gl.deleteBuffer(buf);
		gl.deleteProgram(prog);
	};

	return { resize, draw, destroy };
}

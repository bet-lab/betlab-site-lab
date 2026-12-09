/** Draws the photograph and the lens, and moves the lens: after the pointer when there is one,
 *  between the objects of the scene when there is not. Between two scenes the lens opens until it
 *  covers the screen, the next photograph arrives inside it, and it closes on the next object. */
import { FRAG, VERT } from './shader.js';
import { ASPECT, IMG, SCENES, frame as frameOf, stateAt, toS, view, type Scene, type View } from './score.js';

export type Options = {
	/** address of a media file */
	media: (name: string) => string;
	/** no motion of its own: the lens sits on the scene's first object, scenes change at once, and
	 *  the picture is redrawn only on scroll */
	still: boolean;
	/** where the words stand now, in CSS px of the stage — the lens keeps off them */
	avoid: () => { x: number; y: number; w: number; h: number } | null;
	onready: () => void;
	onfail: () => void;
};

type Photo = Scene['photo'];
const PHOTOS: Photo[] = ['heat', 'molecules', 'inference', 'learning', 'control', 'end'];

const image = (src: string): Promise<HTMLImageElement> =>
	new Promise((ok, no) => {
		const im = new Image();
		im.decoding = 'async';
		im.onload = () => ok(im);
		im.onerror = () => no(new Error(`cannot load ${src}`));
		im.src = src;
	});

export function mount(canvas: HTMLCanvasElement, stage: HTMLElement, o: Options): () => void {
	const gl = canvas.getContext('webgl2', {
		alpha: false,
		antialias: false,
		powerPreference: 'high-performance'
	});
	if (!gl) {
		o.onfail();
		return () => {};
	}

	const shader = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
		return s;
	};
	let prog: WebGLProgram;
	try {
		prog = gl.createProgram()!;
		gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
		gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
		gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
	} catch (e) {
		if (import.meta.env.DEV) console.error(e);
		o.onfail();
		return () => {};
	}
	gl.useProgram(prog);
	const buf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	const aPos = gl.getAttribLocation(prog, 'aPos');
	gl.enableVertexAttribArray(aPos);
	gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
	const U = (n: string) => gl.getUniformLocation(prog, n);
	const u = {
		res: U('uRes'), px: U('uPx'), asp: U('uAsp'), mapA: U('uMapA'), mapB: U('uMapB'), parA: U('uParA'), parB: U('uParB'),
		lens: U('uLens'), mag: U('uMag'), glass: U('uGlass'), eyeA: U('uEyeA'), eyeB: U('uEyeB'), mix: U('uMix'),
		time: U('uTime'), settle: U('uSettle'), flow: U('uFlow'), rate: U('uRate'), veil: U('uVeil'), dim: U('uDim')
	};
	gl.uniform1i(U('uPhA'), 0);
	gl.uniform1i(U('uMpA'), 1);
	gl.uniform1i(U('uPhB'), 2);
	gl.uniform1i(U('uMpB'), 3);

	const texture = (im: TexImageSource | null, mip: boolean, mirror: boolean) => {
		const t = gl.createTexture()!;
		gl.activeTexture(gl.TEXTURE4);
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
		gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
		if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
		else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 22, 255]));
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, mirror ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, mirror ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		if (mip) {
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		} else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		return t;
	};
	const blank = texture(null, false, false);
	/** what has arrived so far; a `small` screen holds the photographs at three quarters of their size */
	let photos: Partial<Record<Photo, WebGLTexture>> = {};
	let maps: Partial<Record<Photo, WebGLTexture>> = {};
	let small = false;
	let batch = 0;

	let v: View = view(1, 1);
	let dpr = 1;
	let live = false;
	let dead = false;
	let raf = 0;
	let last = 0;
	let time = 0;
	let scene = -1;
	let restAt = 0;
	let restClock = 0;
	let settle = o.still ? 1 : 0;
	const pos: [number, number] = [0.3, 0.3];
	const vel: [number, number] = [0, 0];
	const flow = [0, 0, 0, 0];
	const pointer = { x: 0, y: 0, at: -1e9, down: false, touch: false };

	const scroll = () => Math.max(0, -stage.parentElement!.getBoundingClientRect().top / v.h);
	/** q of scene `n` to s */
	const place = (n: number, q: readonly [number, number]): [number, number] => {
		const f = frameOf(v, n);
		return toS(v, f.ox + q[0] * f.S, f.oy + q[1] * f.S);
	};
	const shrink = (im: HTMLImageElement): TexImageSource => {
		const c = document.createElement('canvas');
		c.width = Math.round(IMG.w * 0.75);
		c.height = Math.round(IMG.h * 0.75);
		c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
		return c;
	};

	const load = async () => {
		const mine = ++batch;
		const wantSmall = small;
		const old = [...Object.values(photos), ...Object.values(maps)];
		photos = {};
		maps = {};
		for (const t of old) gl.deleteTexture(t);
		for (const name of PHOTOS) {
			try {
				const [p, m] = await Promise.all([
					image(o.media(`${name}.webp`)),
					name === 'end' ? null : image(o.media(`${name}-map.png`))
				]);
				if (dead || mine !== batch) return;
				photos[name] = texture(wantSmall ? shrink(p) : p, true, true);
				if (m) maps[name] = texture(m, false, false);
			} catch {
				if (dead || mine !== batch) return;
				if (name === PHOTOS[0]) return o.onfail();
				continue;
			}
			if (name === PHOTOS[0]) {
				live = true;
				draw(0);
				o.onready();
				start();
			} else if (o.still) draw(0);
		}
	};

	const resize = () => {
		const w = stage.clientWidth;
		const h = stage.clientHeight;
		if (!w || !h) return;
		v = view(w, h);
		dpr = Math.min(2, devicePixelRatio || 1);
		const bw = Math.round(w * dpr);
		const bh = Math.round(h * dpr);
		if (canvas.width !== bw || canvas.height !== bh) {
			canvas.width = bw;
			canvas.height = bh;
		}
		gl.viewport(0, 0, bw, bh);
		const now = Math.min(w, h) <= 560;
		if (now !== small || !batch) {
			small = now;
			void load();
		} else if (live && o.still) draw(0);
	};

	/** keep the lens off the words: push its centre out of their box */
	const clear = (x: number, y: number, r: number): [number, number] => {
		const b = o.avoid();
		if (!b) return [x, y];
		const [x0, y0] = toS(v, b.x, b.y);
		const [x1, y1] = toS(v, b.x + b.w, b.y + b.h);
		const nx = Math.min(x1, Math.max(x0, x));
		const ny = Math.min(y1, Math.max(y0, y));
		let dx = x - nx;
		let dy = y - ny;
		let d = Math.hypot(dx, dy);
		const need = r + 22 * v.k;
		if (d >= need) return [x, y];
		if (d < 1e-5) {
			// inside the box: leave by the nearer of its right and top edges
			if (x1 - x < y - y0) return [x1 + need, y];
			return [x, y0 - need];
		}
		dx /= d;
		dy /= d;
		d = need;
		return [nx + dx * d, ny + dy * d];
	};

	const bind = (unit: number, t: WebGLTexture | undefined) => {
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, t ?? blank);
	};

	const draw = (dt: number) => {
		const p = scroll();
		const st = stateAt(p, o.still);
		const n = st.a;
		if (n !== scene) {
			scene = n;
			restAt = 0;
			restClock = 0;
		}
		const sc = SCENES[n];
		const rests = v.tall ? sc.restTall : sc.rest;
		restClock += dt;
		if (restClock > sc.dwell) {
			restClock = 0;
			restAt = (restAt + 1) % rests.length;
		}
		const open = st.open;
		const base = Math.min(0.2 * v.h, 0.3 * v.w, 0.2 * frameOf(v, n).S) * v.k * (v.tall ? Math.min(sc.size, 1.3) : sc.size);
		// the lens follows the pointer over the picture, not onto the words or the header
		const box = o.avoid();
		const pad = base / v.k + 22;
		const onWords =
			!!box && pointer.x > box.x - pad && pointer.x < box.x + box.w + pad && pointer.y > box.y - pad && pointer.y < box.y + box.h + pad;
		const steering =
			!o.still &&
			open < 0.02 &&
			!onWords &&
			pointer.y > 72 &&
			(pointer.down || performance.now() - pointer.at < (pointer.touch ? 2500 : 6000));
		let tx: number;
		let ty: number;
		if (steering) {
			[tx, ty] = toS(v, pointer.x, pointer.y);
		} else {
			[tx, ty] = place(n, rests[restAt % rests.length]);
			if (!o.still) {
				tx += 0.012 * Math.sin(time * 0.61);
				ty += 0.01 * Math.sin(time * 0.47 + 1.3);
			}
		}
		if (!steering) {
			// at rest the whole lens is on screen and clear of the header
			const m = 14 * v.k;
			const [l, t] = toS(v, 0, v.tall ? 58 : 72);
			const [r, b] = toS(v, v.w, v.h);
			tx = Math.min(r - base - m, Math.max(l + base + m, tx));
			ty = Math.min(b - base - m, Math.max(t + base + m, ty));
		}
		[tx, ty] = clear(tx, ty, base);
		// opening, the lens makes for the middle of the screen
		const [mx, my] = toS(v, v.w / 2, v.h / 2);
		tx += (mx - tx) * open;
		ty += (my - ty) * open;

		if (o.still || dt === 0) {
			pos[0] = tx;
			pos[1] = ty;
		} else {
			// a spring: quick and a little loose after the pointer, slow and settled on its own
			const k = steering ? 95 : open > 0.02 ? 40 : 11;
			const c = steering ? 15 : open > 0.02 ? 12 : 6.2;
			for (const i of [0, 1] as const) {
				const t = i ? ty : tx;
				vel[i] += ((t - pos[i]) * k - vel[i] * c) * dt;
				pos[i] += vel[i] * dt;
			}
			const speed = Math.hypot(vel[0], vel[1]);
			settle = speed < 0.07 && open < 0.45 ? Math.min(1, settle + dt / 1.7) : Math.max(0, settle - dt / 0.28);
			// three valves share one supply: as one closes the others take up the flow
			const rate = [0.72, 0, 0, 0];
			for (let i = 1; i < 4; i++) rate[i] = 0.56 + 0.44 * Math.sin(time * 0.5 + i * 2.094);
			for (let i = 0; i < 4; i++) flow[i] = (flow[i] + dt * 0.85 * rate[i]) % 64;
			gl.uniform4f(u.rate, rate[0], rate[1], rate[2], rate[3]);
		}
		if (o.still) gl.uniform4f(u.rate, 0.72, 0.95, 0.5, 0.2);

		const far = Math.hypot(v.w, v.h) * 0.56 * v.k;
		const radius = base + (far - base) * Math.pow(open, 1.7);
		const A = SCENES[st.a];
		const B = SCENES[st.b];
		bind(0, photos[A.photo]);
		bind(1, maps[A.photo]);
		bind(2, photos[B.photo]);
		bind(3, maps[B.photo]);

		const k = v.k / dpr;
		gl.uniform2f(u.res, canvas.width, canvas.height);
		gl.uniform1f(u.px, k);
		gl.uniform1f(u.asp, ASPECT);
		for (const [m, par, i] of [[u.mapA, u.parA, st.a], [u.mapB, u.parB, st.b]] as const) {
			const f = frameOf(v, i);
			gl.uniform3f(m, 1 / (v.k * f.S), (v.w / 2 - f.ox) / f.S, -f.oy / f.S);
			const soft = SCENES[i].bleed ? 1 : 0;
			gl.uniform3f(par, SCENES[i].free * ASPECT, f.oy > 1 ? soft : 0, f.oy + f.S < v.h - 1 ? soft : 0);
		}
		gl.uniform3f(u.lens, pos[0], pos[1], radius);
		gl.uniform1f(u.mag, 1.16 - 0.16 * Math.min(1, open * 1.6));
		gl.uniform1f(u.glass, 1 - Math.min(1, Math.max(0, (open - 0.62) / 0.34)));
		gl.uniform1i(u.eyeA, A.eye);
		gl.uniform1i(u.eyeB, B.eye);
		gl.uniform1f(u.mix, st.mix);
		gl.uniform1f(u.time, o.still ? 3 : time);
		gl.uniform1f(u.settle, o.still ? 1 : Math.max(settle, 0.8 * Math.min(1, open * 2)));
		gl.uniform4f(u.flow, flow[0], flow[1], flow[2], flow[3]);
		gl.uniform4f(u.veil, A.photo === 'learning' ? 0.74 : v.tall ? 0.6 : 0.5, v.tall ? 0 : 0.42, v.tall ? 0.5 : 0, 1 - v.zone / v.h);
		gl.uniform1f(u.dim, A.photo === 'end' ? 0.22 : 0);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};

	const frame = (now: number) => {
		raf = 0;
		const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
		last = now;
		time += dt;
		draw(dt);
		raf = requestAnimationFrame(frame);
	};
	const start = () => {
		if (!live || dead || raf || o.still || document.hidden) return;
		last = 0;
		raf = requestAnimationFrame(frame);
	};
	const stop = () => {
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
	};

	const onMove = (e: PointerEvent) => {
		const r = stage.getBoundingClientRect();
		pointer.x = e.clientX - r.left;
		pointer.y = e.clientY - r.top;
		pointer.at = performance.now();
		pointer.touch = e.pointerType !== 'mouse';
		if (e.type === 'pointerdown') pointer.down = pointer.touch;
	};
	const onUp = () => (pointer.down = false);
	const onLeave = () => (pointer.at = -1e9);
	const onVis = () => (document.hidden ? stop() : start());
	const onScroll = () => {
		if (live && o.still) draw(0);
	};
	const onLost = (e: Event) => {
		e.preventDefault();
		stop();
		dead = true;
		o.onfail();
	};

	// start on the first object, not on the way to it
	{
		const w = stage.clientWidth || 1;
		const h = stage.clientHeight || 1;
		v = view(w, h);
		const r0 = (v.tall ? SCENES[0].restTall : SCENES[0].rest)[0];
		[pos[0], pos[1]] = place(0, r0);
	}

	const ro = new ResizeObserver(resize);
	ro.observe(stage);
	addEventListener('pointermove', onMove, { passive: true });
	addEventListener('pointerdown', onMove, { passive: true });
	addEventListener('pointerup', onUp, { passive: true });
	addEventListener('pointercancel', onUp, { passive: true });
	document.documentElement.addEventListener('pointerleave', onLeave);
	document.addEventListener('visibilitychange', onVis);
	addEventListener('scroll', onScroll, { passive: true });
	canvas.addEventListener('webglcontextlost', onLost);
	resize();

	return () => {
		dead = true;
		stop();
		ro.disconnect();
		removeEventListener('pointermove', onMove);
		removeEventListener('pointerdown', onMove);
		removeEventListener('pointerup', onUp);
		removeEventListener('pointercancel', onUp);
		document.documentElement.removeEventListener('pointerleave', onLeave);
		document.removeEventListener('visibilitychange', onVis);
		removeEventListener('scroll', onScroll);
		canvas.removeEventListener('webglcontextlost', onLost);
	};
}

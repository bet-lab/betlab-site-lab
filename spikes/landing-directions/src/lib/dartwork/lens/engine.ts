/** Draws the desk and the lens, and moves the lens: after the pointer when there is one, between
 *  the objects of the scene when there is not. */
import { FRAG, VERT } from './shader.js';
import { ASPECT, SCENES, eyesAt, openAt, sceneAt, toQ, view, wordsBox, type View } from './score.js';

export type Options = {
	desk: string;
	map: string;
	/** no motion of its own: the lens sits on the scene's first object and the picture is redrawn only on scroll */
	still: boolean;
	onready: () => void;
	onfail: () => void;
};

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
		desk: U('uDesk'), map: U('uMap'), res: U('uRes'), m: U('uM'), c: U('uC'), asp: U('uAsp'), px: U('uPx'),
		lens: U('uLens'), mag: U('uMag'), glass: U('uGlass'), eyeA: U('uEyeA'), eyeB: U('uEyeB'), mix: U('uMix'),
		time: U('uTime'), settle: U('uSettle'), veil: U('uVeil'), zone: U('uZone'), zoneK: U('uZoneK')
	};

	const texture = (unit: number, im: HTMLImageElement, mip: boolean) => {
		const t = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
		gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		if (mip) {
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		} else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		return t;
	};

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
	const pos: [number, number] = [...SCENES[0].rest[0]];
	const vel: [number, number] = [0, 0];
	const pointer = { x: 0, y: 0, at: -1e9, down: false, touch: false };

	const scroll = () => Math.max(0, -stage.parentElement!.getBoundingClientRect().top / v.h);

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
		if (live && o.still) draw(0);
	};

	const draw = (dt: number) => {
		const p = scroll();
		const n = sceneAt(p);
		if (n !== scene) {
			scene = n;
			restAt = 0;
			restClock = 0;
		}
		const sc = SCENES[n];
		const rests = v.portrait ? sc.restTall : sc.rest;
		restClock += dt;
		if (restClock > sc.dwell) {
			restClock = 0;
			restAt = (restAt + 1) % rests.length;
		}
		const open = openAt(p);
		const steering =
			!o.still && open < 0.02 && (pointer.down || performance.now() - pointer.at < (pointer.touch ? 2500 : 6000));
		let tx: number;
		let ty: number;
		if (steering) [tx, ty] = toQ(v, pointer.x, pointer.y);
		else {
			[tx, ty] = rests[restAt];
			if (!o.still) {
				tx += 0.012 * Math.sin(time * 0.61);
				ty += 0.01 * Math.sin(time * 0.47 + 1.3);
			}
		}
		tx += (ASPECT / 2 - tx) * open;
		ty += (0.5 - ty) * open;

		if (o.still || dt === 0) {
			pos[0] = tx;
			pos[1] = ty;
		} else {
			// a spring: quick and a little loose after the pointer, slow and settled on its own
			const k = steering ? 95 : 11;
			const c = steering ? 15 : 6.2;
			for (const i of [0, 1] as const) {
				const t = i ? ty : tx;
				vel[i] += ((t - pos[i]) * k - vel[i] * c) * dt;
				pos[i] += vel[i] * dt;
			}
			const speed = Math.hypot(vel[0], vel[1]);
			settle = speed < 0.07 ? Math.min(1, settle + dt / 1.7) : Math.max(0, settle - dt / 0.28);
		}

		const base = Math.min(0.2 * v.h, 0.3 * v.w) * v.k * (v.portrait ? Math.min(sc.size, 1.25) : sc.size);
		const far = Math.hypot(v.w, v.h) * 0.62 * v.k;
		const radius = base + (far - base) * Math.pow(open, 2.2);
		const eyes = eyesAt(p, o.still);
		const box = wordsBox(v);

		gl.uniform2f(u.res, canvas.width, canvas.height);
		const k = v.k / dpr;
		if (v.portrait) gl.uniformMatrix2fv(u.m, false, [0, -k, k, 0]);
		else gl.uniformMatrix2fv(u.m, false, [k, 0, 0, k]);
		gl.uniform2f(u.c, ASPECT / 2, 0.5);
		gl.uniform1f(u.asp, ASPECT);
		gl.uniform1f(u.px, k);
		gl.uniform3f(u.lens, pos[0], pos[1], radius);
		gl.uniform1f(u.mag, 1.16 - 0.16 * open);
		gl.uniform1f(u.glass, 1 - Math.min(1, open * 2.2));
		gl.uniform1i(u.eyeA, eyes.a);
		gl.uniform1i(u.eyeB, eyes.b);
		gl.uniform1f(u.mix, eyes.mix);
		gl.uniform1f(u.time, o.still ? 3 : time);
		gl.uniform1f(u.settle, settle);
		gl.uniform3f(u.veil, v.portrait ? 0.6 : 0.5, v.portrait ? 0.86 : 0, 0);
		gl.uniform4f(
			u.zone,
			(box.left + box.width / 2) / v.w,
			1 - (box.bottom + box.height * (0.5 + 0.12 * open)) / v.h,
			(box.width * 0.62) / v.w,
			(box.height * (0.7 + 0.35 * open)) / v.h
		);
		gl.uniform1f(u.zoneK, v.portrait ? 0 : 0.2 + 0.62 * open);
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

	Promise.all([image(o.desk), image(o.map)])
		.then(([desk, map]) => {
			if (dead) return;
			texture(0, desk, true);
			texture(1, map, false);
			gl.uniform1i(u.desk, 0);
			gl.uniform1i(u.map, 1);
			live = true;
			resize();
			draw(0);
			o.onready();
			start();
		})
		.catch(() => {
			if (!dead) o.onfail();
		});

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

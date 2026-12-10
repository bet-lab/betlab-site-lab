<script lang="ts">
	// One frame of the film. A still of the frame is on the page from the first paint; once the frame
	// is near the window a WebGL canvas draws the same photograph over it, with the reading laid on
	// its things and moving. The canvas, everything it holds and its context are given up when the
	// frame is far away, when the page is hidden and when the frame leaves. A context the browser
	// takes away comes back with its restore event. Where the canvas cannot draw at all, the still
	// stays. The panel's reading does not wait for the canvas: one moment of it stands from the start.
	// With motion reduced the frame is drawn but holds still.
	import { onMount, tick, untrack } from 'svelte';
	import { media, getSite } from '../context.js';
	import { VS } from './glsl.js';
	import { scenes, still } from './index.js';
	import { noGL, type Reading, type Run, type SceneId } from './types.js';

	let {
		scene,
		read = 1,
		live = true,
		near = true,
		eager = false,
		alt = '',
		bare = false,
		driven = false,
		reading = $bindable(null)
	}: {
		scene: SceneId;
		/** How much of the reading is laid on (0 the bare film … 1). */
		read?: number;
		/** Whether the frame is the one being watched (it moves only then). */
		live?: boolean;
		/** Whether the frame may hold its canvas (a frame about to come into view). */
		near?: boolean;
		eager?: boolean;
		/** What the frame shows, for someone who cannot see it. */
		alt?: string;
		/** Show the photograph before its reading until the canvas draws (a frame whose reading arrives on screen). */
		bare?: boolean;
		/** `near` and `live` alone decide (frames stacked in one pinned stage). */
		driven?: boolean;
		reading?: Reading | null;
	} = $props();

	const site = getSite();
	const def = $derived(scenes[scene]);

	let host: HTMLElement;
	let canvas: HTMLCanvasElement | undefined = $state();
	let drawn = $state(false);
	let tall = $state(false);
	/** The canvas cannot draw this frame (no WebGL, a shader or a file that does not load). */
	let failed = $state(false);
	/** The canvas was taken from a frame that was in view; its still stands in meanwhile. */
	let standing = $state(false);
	/** A canvas whose context was given up cannot take another: a new canvas takes its place. */
	let gen = $state(0);

	const focus = $derived(tall ? def.focusTall : def.focus);

	onMount(() => {
		const still_ = matchMedia('(prefers-reduced-motion: reduce)');
		let ioSeen = false;
		let ioClose = false;
		const isSeen = () => untrack(() => driven) || ioSeen;
		const isClose = () => untrack(() => driven) || ioClose;
		/** The context of the canvas on the page, once taken. */
		let ctx: WebGL2RenderingContext | null = null;
		/** The same context while a run holds it (building or drawing). */
		let gl: WebGL2RenderingContext | null = null;
		/** The browser took the context and has not given it back. */
		let lost = false;
		/** A context was had at least once, so a refusal later may be for a moment only. */
		let ever = false;
		/** Refusals in a row once a context has been had; a few are waited out, then the still stays. */
		let refused = 0;
		let retry = 0;
		/** Until then a refusal is being waited out: other wake-ups (scroll, size) do not count against it. */
		let holdUntil = 0;
		/** The canvas whose context was given up, until its successor is on the page. */
		let spent: HTMLCanvasElement | null = null;
		/** The next run takes over a frame that was in view, rather than showing it for the first time. */
		let resumed = false;
		let dead = false;
		let run: Run | null = null;
		let prog: WebGLProgram | null = null;
		let buf: WebGLBuffer | null = null;
		let vao: WebGLVertexArrayObject | null = null;
		let textures: WebGLTexture[] = [];
		let loc: Record<string, WebGLUniformLocation | null> = {};
		let raf = 0;
		let token = 0;
		let last = 0;
		let clock = 0;
		let said = 0;
		/** The pixel ratio the canvas was last sized for. */
		let ratio = 0;
		const dense = () => Math.min(devicePixelRatio || 1, 2);

		/** The scene's model run without a canvas, for the reading that stands before one draws. */
		let paper: Run | null = null;
		let told = '';
		const tell = () => {
			if (!paper) {
				paper = untrack(() => def).create(noGL, {} as WebGLProgram, true);
				paper.frame(6, 0);
			}
			told = untrack(() => site.lang);
			reading = paper.reading(untrack(() => site.lang));
		};

		const size = () => {
			if (!canvas) return;
			// The laid-out size, not the one a parent's slow zoom has scaled it to.
			const cw = host.clientWidth;
			const ch = host.clientHeight;
			tall = cw / Math.max(ch, 1) < 1.2;
			// A canvas that holds nothing keeps no drawing buffer.
			if (!gl) return;
			ratio = dense();
			const w = Math.max(2, Math.round(cw * ratio));
			const h = Math.max(2, Math.round(ch * ratio));
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
			}
		};

		const draw = (now: number) => {
			raf = 0;
			if (!gl || !run || !canvas) return;
			// Not every change of pixel ratio is told, so a frame that moves checks for itself.
			if (dense() !== ratio) size();
			const dt = last ? Math.min((now - last) / 1000, 0.1) : 0.016;
			last = now;
			const moving = !still_.matches;
			if (moving) clock += dt;
			// Cover the canvas with the 16:9 photograph around the frame's point of interest.
			const ac = canvas.width / canvas.height;
			const ai = 16 / 9;
			const [fx, fy] = untrack(() => focus);
			const zw = ac > ai ? [1, ai / ac] : [ac / ai, 1];
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.uniform2f(loc.uRes, canvas.width, canvas.height);
			gl.uniform4f(loc.uCrop, (1 - zw[0]) * fx, (1 - zw[1]) * fy, zw[0], zw[1]);
			gl.uniform1f(loc.uTime, moving ? clock : 6);
			gl.uniform1f(loc.uRead, untrack(() => read));
			run.frame(moving ? clock : 6, moving ? dt : 0);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			if (!drawn) drawn = true;
			if (now - said > 140) {
				said = now;
				told = untrack(() => site.lang);
				reading = run.reading(untrack(() => site.lang));
			}
			if (moving && isSeen() && untrack(() => live) && document.visibilityState === 'visible') raf = requestAnimationFrame(draw);
		};
		const kick = () => {
			if (gl && run && !raf) {
				last = 0;
				raf = requestAnimationFrame(draw);
			}
		};

		const load = (file: string, mine: number) =>
			new Promise<HTMLImageElement>((ok, no) => {
				const img = new Image();
				img.decoding = 'async';
				img.onload = () => (mine === token ? ok(img) : no(new Error('stale')));
				img.onerror = () => no(new Error(file));
				img.src = media(file);
			});

		/** End the run and free what it holds. */
		const clear = () => {
			token++;
			cancelAnimationFrame(raf);
			raf = 0;
			if (gl) {
				run?.dispose?.();
				for (const t of textures) gl.deleteTexture(t);
				if (prog) gl.deleteProgram(prog);
				if (buf) gl.deleteBuffer(buf);
				if (vao) gl.deleteVertexArray(vao);
			}
			gl = null;
			run = null;
			prog = null;
			buf = null;
			vao = null;
			textures = [];
			drawn = false;
		};

		// The browser takes a context: wait for it to come back, with the still in the canvas's place.
		const onLost = (e: Event) => {
			e.preventDefault();
			lost = true;
			resumed = standing = resumed || drawn;
			clear();
		};
		const onRestored = () => {
			lost = false;
			settle();
		};

		// Give the canvas up, context and all. One policy for a frame that is far away, a page that is
		// hidden (`inView`: the frame will be looked at again where it stands) and a frame that leaves.
		const release = (inView = false, leaving = false) => {
			if (!ctx) return;
			const cv = ctx.canvas as HTMLCanvasElement;
			resumed = standing = inView && (resumed || drawn);
			clear();
			cv.removeEventListener('webglcontextlost', onLost);
			cv.removeEventListener('webglcontextrestored', onRestored);
			ctx.getExtension('WEBGL_lose_context')?.loseContext();
			ctx = null;
			lost = false;
			if (leaving) return;
			spent = cv;
			gen++;
			void tick().then(() => {
				if (!dead) settle();
			});
		};

		const start = async () => {
			if (gl || failed || lost || !canvas || canvas === spent || performance.now() < holdUntil) return;
			const d = untrack(() => def);
			const c = ctx ?? canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
			if (!c) {
				// The first refusal is for good. After a context has been had, it may be short of
				// memory for a moment: try again a few times, then keep the still.
				if (!ever || ++refused > 3) failed = true;
				else {
					clearTimeout(retry);
					holdUntil = performance.now() + 300 * refused;
					retry = window.setTimeout(settle, 300 * refused + 20);
				}
				return;
			}
			refused = 0;
			if (!ctx) {
				ctx = c;
				ever = true;
				canvas.addEventListener('webglcontextlost', onLost);
				canvas.addEventListener('webglcontextrestored', onRestored);
			}
			if (c.isContextLost()) return;
			const mine = ++token;
			gl = c;
			try {
				const sh = (type: number, src: string) => {
					const s = c.createShader(type)!;
					c.shaderSource(s, src);
					c.compileShader(s);
					if (!c.getShaderParameter(s, c.COMPILE_STATUS) && !c.isContextLost()) throw new Error(c.getShaderInfoLog(s) ?? 'shader');
					return s;
				};
				prog = c.createProgram()!;
				const v = sh(c.VERTEX_SHADER, VS);
				const f = sh(c.FRAGMENT_SHADER, d.frag);
				c.attachShader(prog, v);
				c.attachShader(prog, f);
				c.linkProgram(prog);
				c.deleteShader(v);
				c.deleteShader(f);
				if (!c.getProgramParameter(prog, c.LINK_STATUS) && !c.isContextLost()) throw new Error(c.getProgramInfoLog(prog) ?? 'link');
				c.useProgram(prog);
				vao = c.createVertexArray();
				c.bindVertexArray(vao);
				buf = c.createBuffer();
				c.bindBuffer(c.ARRAY_BUFFER, buf);
				c.bufferData(c.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), c.STATIC_DRAW);
				const at = c.getAttribLocation(prog, 'aXY');
				c.enableVertexAttribArray(at);
				c.vertexAttribPointer(at, 2, c.FLOAT, false, 0, 0);
				for (const n of ['uRes', 'uCrop', 'uTime', 'uRead']) loc[n] = c.getUniformLocation(prog, n);

				const names = ['uBase', ...Object.keys(d.textures)];
				const files = [d.base, ...Object.values(d.textures)];
				const imgs = await Promise.all(files.map((f) => load(f, mine)));
				if (mine !== token || c.isContextLost()) return;
				// The data textures hold numbers, not colours: nothing may convert them on the way in.
				c.pixelStorei(c.UNPACK_COLORSPACE_CONVERSION_WEBGL, c.NONE);
				c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
				imgs.forEach((img, i) => {
					const t = c.createTexture()!;
					textures.push(t);
					c.activeTexture(c.TEXTURE0 + i);
					c.bindTexture(c.TEXTURE_2D, t);
					c.texImage2D(c.TEXTURE_2D, 0, c.RGBA8, c.RGBA, c.UNSIGNED_BYTE, img);
					c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MIN_FILTER, c.LINEAR);
					c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MAG_FILTER, c.LINEAR);
					c.texParameteri(c.TEXTURE_2D, c.TEXTURE_WRAP_S, c.CLAMP_TO_EDGE);
					c.texParameteri(c.TEXTURE_2D, c.TEXTURE_WRAP_T, c.CLAMP_TO_EDGE);
					c.uniform1i(c.getUniformLocation(prog!, names[i]), i);
					img.src = '';
				});
				run = d.create(c, prog, resumed);
				size();
				kick();
			} catch {
				// A run that was let go while it loaded has nothing left to give up, and must not close
				// the run that took its place. A context lost mid-way is not a failure either.
				if (mine !== token || c.isContextLost()) return;
				// The still stays; the canvas is not tried again on this page.
				failed = true;
				release();
			}
		};

		const settle = () => {
			const shown = document.visibilityState === 'visible';
			if (shown && isClose() && untrack(() => near)) void start();
			else release(!shown);
			if (isSeen()) kick();
		};

		// Hold the canvas from a screen away; move only while some of the frame is in the window.
		// A driven frame leaves both to its parent.
		const far = new IntersectionObserver(
			([e]) => {
				ioClose = e.isIntersecting;
				settle();
			},
			{ rootMargin: '100% 0px 100% 0px' }
		);
		const seen = new IntersectionObserver(
			([e]) => {
				ioSeen = e.isIntersecting;
				if (isSeen()) kick();
			},
			{ threshold: [0, 1e-5] }
		);
		far.observe(host);
		seen.observe(host);
		const resized = () => {
			size();
			kick();
		};
		const ro = new ResizeObserver(resized);
		ro.observe(host);
		// A change of pixel ratio (another screen, a zoom) leaves the CSS size as it was.
		let density: MediaQueryList | null = null;
		const denser = () => {
			watchDensity();
			resized();
		};
		const watchDensity = () => {
			density?.removeEventListener('change', denser);
			density = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
			density.addEventListener('change', denser);
		};
		watchDensity();
		addEventListener('resize', resized);
		document.addEventListener('visibilitychange', settle);
		still_.addEventListener('change', kick);
		tell();

		// The parent turning a frame on or off, or laying the reading on by scroll.
		const stop = $effect.root(() => {
			$effect(() => {
				void near;
				void live;
				void driven;
				void read;
				void site.lang;
				// Only the five above wake this; what settling reads and writes is its own business.
				untrack(() => {
					if (!run && told !== site.lang) tell();
					settle();
				});
			});
		});

		return () => {
			dead = true;
			clearTimeout(retry);
			stop();
			far.disconnect();
			seen.disconnect();
			ro.disconnect();
			density?.removeEventListener('change', denser);
			removeEventListener('resize', resized);
			document.removeEventListener('visibilitychange', settle);
			still_.removeEventListener('change', kick);
			release(false, true);
		};
	});
</script>

<div class="frame" bind:this={host} style:--fx="{focus[0] * 100}%" style:--fy="{focus[1] * 100}%">
	<img
		src={media(bare && !(failed || (standing && read >= 0.99)) ? def.base : still(scene))}
		{alt}
		fetchpriority={eager ? 'high' : 'auto'}
		loading={eager ? 'eager' : 'lazy'}
		decoding="async"
	/>
	{#key gen}
		<canvas bind:this={canvas} class:drawn aria-hidden="true"></canvas>
	{/key}
</div>

<style>
	.frame {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: var(--film);
	}
	img,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	img {
		object-fit: cover;
		object-position: var(--fx) var(--fy);
	}
	canvas {
		opacity: 0;
		transition: opacity 0.35s ease;
	}
	canvas.drawn {
		opacity: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		canvas {
			transition: none;
		}
	}
</style>

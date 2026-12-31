<script lang="ts">
	// One frame of the film. A still of the frame is on the page from the first paint; once the frame
	// is near the window a WebGL canvas draws it in layers: the photograph, the loop of film where
	// something in it moves, the reading laid on its things, and the thing that stands in front. The
	// reading arrives along a line that crosses the frame; however fast the page asked for it, its
	// arrival takes long enough to be watched. The canvas, everything it holds and its context are
	// given up when the frame is far away, when the page is hidden and when the frame leaves. A
	// context the browser takes away comes back with its restore event. Where the canvas cannot draw
	// at all, the still stays; where the film cannot play, the photograph stands in for it. The
	// panel's reading does not wait for the canvas: one moment of it stands from the start. With
	// motion reduced the frame is drawn but holds still.
	// Where the address has the stories go with the page's scroll (story.ts), the page says how far this frame's is told and
	// the picture follows it, a little behind.
	import { onMount, tick, untrack } from 'svelte';
	import { media, getSite, trialsOf } from '../context.js';
	import { photoAltsOf } from './alts.js';
	import { VS } from './glsl.js';
	import { GLOW, UPRIGHT, filmOf, inkOf, photo, scenes, still } from './index.js';
	import { blindsEarly } from './scenes/ai-blinds.js';
	import { lightEarly } from './scenes/ai-light.js';
	import { meshEarly } from './scenes/ai-mesh.js';
	import { tapeEarly } from './scenes/ai-tape.js';
	import { roofEarly } from './scenes/prob-roof.js';
	import { yearEarly } from './scenes/prob-year.js';
	import { BEHIND, FASTEST, SLOWEST, aloneFor, byScroll, leave, leftAt, onceEarly, stillFrom, storyOf } from './story.js';
	import { noGL, type Mark, type Probe, type Reading, type Run, type SceneId } from './types.js';
	import ProbeMark from './Probe.svelte';
	import { look, toneIndex } from '../tone.svelte.js';

	let {
		scene,
		read = 1,
		tell,
		live = true,
		near = true,
		eager = false,
		alt = '',
		stillAlt,
		photoAlt,
		bare = false,
		driven = false,
		drift = 0,
		reading = $bindable(null)
	}: {
		scene: SceneId;
		/** How much of the reading is laid on (0 the bare film … 1). */
		read?: number;
		/** Where the frame's story goes with the page's scroll: how far the page has it told (0 … 1). Not given, such a story
		 *  goes by itself, once. */
		tell?: number;
		/** Whether the frame is the one being watched (it moves only then). */
		live?: boolean;
		/** Whether the frame may hold its canvas (a frame about to come into view). */
		near?: boolean;
		eager?: boolean;
		/** What the frame shows, for someone who cannot see it. */
		alt?: string;
		/** What its still shows, where that is not `alt` (in its place where the canvas cannot draw). */
		stillAlt?: string;
		/** What its bare photograph shows, where that is less than its still (while the photograph stands, before the canvas draws). */
		photoAlt?: string;
		/** Show the photograph before its reading until the canvas draws (a frame whose reading arrives on screen). */
		bare?: boolean;
		/** `near` and `live` alone decide (frames stacked in one pinned stage). */
		driven?: boolean;
		/** Where the page is in its passage through the frame (-1 arriving … 1 leaving): what stands in front slides by it. */
		drift?: number;
		reading?: Reading | null;
	} = $props();

	const site = getSite();
	const def = $derived(scenes[scene]);
	/** How far a frame's coloured thing, as a whole, moves toward the lightness of its colour at full
	 *  depth in the looks (OKLab L): dark glass is lifted to a light violet, steam stays where it is
	 *  (0: the frame lays its colours in its own way). Set by eye against the plates (their coloured parts
	 *  measure L 0.30–0.68). */
	const LIFT: Record<SceneId, number> = { open: 0, probabilistic: 0.22, ai: 0.2, exergy: -0.02, renewable: 0, environment: 0 };

	let host: HTMLElement;
	let canvas: HTMLCanvasElement | undefined = $state();
	let video: HTMLVideoElement | undefined = $state();
	let drawn = $state(false);
	/** A phone held upright: the frame's upright composition and the files cut for it. */
	let upright = $state(false);
	/** The canvas cannot draw this frame (no WebGL, a shader or a file that does not load). */
	let failed = $state(false);
	/** The canvas was taken from a frame that was in view; its still stands in meanwhile. */
	let standing = $state(false);
	/** Motion is reduced and the run holds the still's moment (Run.heldAsStill). */
	let heldAsStill = $state(false);
	/** Motion is reduced, and the frame's still shows more than its photograph (Run.stillReading): the still stands from the start. */
	let held = $state(false);
	/** A canvas whose context was given up cannot take another: a new canvas takes its place. */
	let gen = $state(0);

	/** How wide the frame is for its height, in photographs, for a scene whose point of interest goes with it (Scene.focusIn);
	 *  and how high the window is, by which that may be another one. */
	let share = $state(1);
	let high = $state(0);
	/** …and how high the frame is itself. */
	let deep = $state(0);
	/** What the run writes on the picture, how much of it is there, and the part of the photograph the frame shows (Run.marks). */
	let marks = $state.raw<Mark[]>([]);
	/** They are those of a frame of another size than the last ones were: what goes, and what comes, does so at once. */
	let moved = $state(false);
	let probe = $state.raw<Probe | undefined>();
	let marked = $state(0);
	let part = $state.raw<readonly number[]>([0, 0, 1, 1]);
	/** Motion is reduced: no story is told, and a scene may be another version of itself (prob-roof.ts). */
	let quiet = $state(false);
	const focus = $derived.by<[number, number]>(() => {
		// a trial version's own photograph has its own point of interest (the query is read in the browser)
		void site.search;
		void quiet;
		void high;
		return upright ? (def.uprightFocus ?? [0.5, 0.5]) : (def.focusIn?.(share, deep) ?? def.focus);
	});
	/** Its story is told once, from its beginning, with the page's scroll or by itself: its photograph is where that begins. */
	const once = $derived(storyOf(scene, site.search) > 0 && !quiet);
	/** The bare photograph stands until the canvas has drawn the reading over it. */
	const shows = $derived((bare || once) && !(failed || held || (standing && read >= 0.99)));
	/** The pictures on the page. A trial version (TRIALS) may have a photograph of its own, and the page
	 *  is written out without the query: the pictures are named again once the browser has read it. */
	const pics = $derived.by(() => {
		void site.search;
		void quiet;
		return { wide: media(shows ? photo(scene) : still(scene)), tall: media(shows ? photo(scene, true) : still(scene, 'p')) };
	});
	/** What stands before the page runs, for a window of either kind (the page is written out ahead of time, for no one window;
	 *  the style below has each take its own): the points the pictures are kept on, and the few pixels of the frame's own
	 *  photograph that are behind them until they have come. */
	const first = $derived.by(() => {
		void site.search;
		void quiet;
		const css = (at: readonly [number, number] = [0.5, 0.5]) => at.map((v) => `${v * 100}%`);
		return { wide: def.focusFirst ?? css(def.focus), tall: css(def.uprightFocus), own: !!def.focusFirst, veil: def.veil };
	});
	/** The page runs: from here on `focus` says where the picture is kept, as it does on the canvas. */
	let runs = $state(false);
	/** What the picture on the page shows until the canvas draws over it (or where it cannot): the still,
	 *  which may not be the trial version's own (stillAlt), so it is described as it is; and a frame held at
	 *  that same moment. While a canvas draws, a reading may say what is on it now (Reading.alt). */
	const altNow = $derived(photoAlt !== undefined && shows && !drawn ? photoAlt : drawn && reading?.alt ? reading.alt : stillAlt !== undefined && (failed || !drawn || heldAsStill) ? stillAlt : alt);

	onMount(() => {
		const still_ = matchMedia('(prefers-reduced-motion: reduce)');
		/** The same, for its event alone: where the page has rules by the same query, Chromium does not tell a list of the change
		 *  that is asked in every frame, as `still_` is while the frame moves. */
		const calms = matchMedia(still_.media);
		const phone = matchMedia(UPRIGHT);
		upright = phone.matches;
		quiet = still_.matches;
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
		let blur: WebGLSampler | null = null;
		let loc: Record<string, WebGLUniformLocation | null> = {};
		let raf = 0;
		let token = 0;
		let last = 0;
		let clock = 0;
		let said = 0;
		/** How much of the reading is on the frame now; it follows `read`. */
		let shown = 0;
		/** How much of the page's scroll the frame's story takes (0: it goes with the time), and how far it is told on the
		 *  frame now; it follows `tell`. */
		let long = 0;
		let at: number | undefined;
		/** How far it was told when the reading was last asked for. */
		let saidAt: number | undefined;
		/** The size of the frame its words were last set in. */
		let sizedAt = '';
		/** The stories go with the page's scroll: a frame of its stage that is not in view keeps its model and its reading up
		 *  with the page, but is drawn only when it comes into view. */
		let sparing = false;
		/** The query the frame was made for (its story is remembered by it: story.ts). */
		let asked = '';
		/** The canvas holds an earlier picture than its model does. */
		let stale = false;
		/** The frame is in view and nothing in it moves: no more of it is drawn until something about it changes. */
		let resting = false;
		/** Meanwhile it looks at the pixel ratio now and then: not every change of that is told. */
		let glance = 0;
		const rests = () => {
			clearTimeout(glance);
			glance = resting ? window.setTimeout(() => (dense() !== ratio ? resized() : rests()), 500) : 0;
		};
		/** Where the page had it told when the frame came into view: at its start from above, on its way from below or where
		 *  a page is loaded again. */
		let entered = 0;
		let wasLive = false;
		/** Where the story is taken up by a frame not drawn before. Come to from above, it begins, and goes quickly to where
		 *  the page by then is (its files may take longer than the reader); come to otherwise, or seen a moment ago, it is
		 *  there. */
		const begin = () => {
			const [id, want] = untrack(() => [scene, tell] as const);
			const was = leftAt(id, asked);
			return want === undefined ? (was ?? 0) : entered > 0 || was !== undefined || !untrack(() => live) ? want : 0;
		};
		const follow = (dt: number, first: boolean) => {
			if (!long || still_.matches) return (at = undefined);
			const id = untrack(() => scene);
			const want = untrack(() => tell);
			if (want === undefined) {
				// a frame that is a page's head: on from where the landing left it, once its reading is there
				if (at === undefined) at = begin();
				else if (shown >= 0.5) at = Math.min(1, at + dt / aloneFor(id, long));
			} else if (at === undefined) at = begin();
			// (not in view, or just come back into it: nothing is played late)
			else if (first || !untrack(() => live)) at = want;
			else {
				const off = Math.abs(want - at);
				const way = Math.min(FASTEST * dt, Math.max(SLOWEST * dt, off * (1 - Math.exp(-dt / BEHIND))));
				at = off <= way ? want : at + Math.sign(want - at) * way;
			}
			if (untrack(() => live)) leave(id, asked, at);
			return at;
		};
		/** The texture the film's frames go to, the unit it is on, and whether one has arrived. */
		let filmTex: WebGLTexture | null = null;
		let filmUnit = 0;
		let filmed = false;
		let fresh = false;
		// Safari before 15.4 and some engines have no per-frame call: there a new time means a new frame.
		const byFrame = typeof HTMLVideoElement !== 'undefined' && 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
		let seenAt = -1;
		/** The pixel ratio the canvas was last sized for. */
		let ratio = 0;
		const dense = () => Math.min(devicePixelRatio || 1, 2);

		/** The scene's model run without a canvas, for the reading that stands before one draws. */
		let paper: Run | null = null;
		let told = '';
		/** Whether the still stands in the canvas's place, rather than the photograph its story begins with (`shows`); and
		 *  whether it did when the reading was given. */
		const byStill = () => failed || (standing && (!long || still_.matches || untrack(() => read) >= 0.99));
		let toldStill = false;
		const say = () => {
			if (!paper) {
				paper = untrack(() => def).create(noGL, {} as WebGLProgram, true, undefined, !untrack(() => bare));
				paper.frame(6, 0, 0, false);
			}
			// (where the still stands it is the still's moment; where the photograph does, before the canvas draws, the
			// photograph's, which is the story's beginning, wherever the page is: both go to their place with the first frame)
			toldStill = byStill();
			if (long) paper.frame(6, 0, 0, false, 1, still_.matches || toldStill ? undefined : 0);
			const lang = untrack(() => site.lang);
			told = lang;
			held = still_.matches && !!paper.stillReading;
			// where the still stands in the canvas's place, a run may have words of its own for it
			reading = (toldStill && paper.stillReading?.(lang, !failed && !lost)) || paper.reading(lang);
		};

		/** How far the page has the picture stand lower than it would (px): `--fall`, set where a frame's subject would
		 *  otherwise stand level with the words. The scene draws what then stands over the photograph. */
		let fall = 0;
		/** Fit the canvas to its frame; true where that gave it a new size (and so emptied it). */
		const size = () => {
			if (!canvas) return false;
			fall = parseFloat(getComputedStyle(host).getPropertyValue('--fall')) || 0;
			// The laid-out size, not the one a parent's slow zoom has scaled it to.
			const cw = host.clientWidth;
			const ch = host.clientHeight;
			if (cw && ch && untrack(() => def).focusIn) {
				share = cw / ch / (16 / 9);
				deep = ch;
				high = innerHeight;
			}
			// A canvas that holds nothing keeps no drawing buffer.
			if (!gl) return false;
			ratio = dense();
			const w = Math.max(2, Math.round(cw * ratio));
			const h = Math.max(2, Math.round(ch * ratio));
			if (canvas.width === w && canvas.height === h) return false;
			canvas.width = w;
			canvas.height = h;
			return true;
		};

		/** Look b, a frame whose thing gives light: the data texture read again through its mipmaps,
		 *  on a unit of its own with a sampler that uses them (the unit that reads it as it is keeps its
		 *  own filter) — the light the thing spills. Made the first time it is wanted, kept while the
		 *  run lasts (the look can change and come back); no other look and no other frame pays for it. */
		const spill = (c: WebGL2RenderingContext) => {
			c.activeTexture(c.TEXTURE0 + filmUnit + 1);
			c.bindTexture(c.TEXTURE_2D, textures[2]);
			c.generateMipmap(c.TEXTURE_2D);
			blur = c.createSampler();
			c.samplerParameteri(blur, c.TEXTURE_MIN_FILTER, c.LINEAR_MIPMAP_LINEAR);
			c.samplerParameteri(blur, c.TEXTURE_MAG_FILTER, c.LINEAR);
			c.samplerParameteri(blur, c.TEXTURE_WRAP_S, c.CLAMP_TO_EDGE);
			c.samplerParameteri(blur, c.TEXTURE_WRAP_T, c.CLAMP_TO_EDGE);
			c.bindSampler(filmUnit + 1, blur);
			c.uniform1i(c.getUniformLocation(prog!, 'uDataBlur'), filmUnit + 1);
		};

		/** Cover the canvas with the picture (16:9, or the upright cut of it) around its point of interest. */
		const fit = (c: WebGL2RenderingContext) => {
			const [w, h] = [c.canvas.width, c.canvas.height];
			const map = untrack(() => upright) ? untrack(() => def).upright : ([0, 0, 1, 1] as const);
			const ac = w / h;
			const ai = (16 / 9) * (map[2] / map[3]);
			const [fx, fy] = untrack(() => focus);
			const zw = ac > ai ? [1, ai / ac] : [ac / ai, 1];
			c.viewport(0, 0, w, h);
			c.uniform2f(loc.uRes, w, h);
			const own = run?.view?.(w, h);
			if (own) {
				c.uniform4f(loc.uCrop, ...own);
				c.uniform4f(loc.uMap, 0, 0, 1, 1);
			} else {
				c.uniform4f(loc.uCrop, (1 - zw[0]) * fx, (1 - zw[1]) * fy - (fall ? (fall / host.clientHeight) * zw[1] : 0), zw[0], zw[1]);
				c.uniform4f(loc.uMap, map[0], map[1], map[2], map[3]);
			}
			if (run?.marks || run?.probe) {
				const now = own ?? [map[0] + (1 - zw[0]) * fx * map[2], map[1] + (1 - zw[1]) * fy * map[3], zw[0] * map[2], zw[1] * map[3]];
				if (now.some((v, i) => Math.abs(v - part[i]) > 1e-5)) part = now;
				run.shows?.(now, h / ratio, untrack(() => upright));
			}
		};

		const draw = (now: number) => {
			raf = 0;
			if (!gl || !run || !canvas) return;
			// Not every change of pixel ratio is told, so a frame that moves checks for itself.
			if (dense() !== ratio) size();
			const first = !last && !resting;
			const dt = last ? Math.min(Math.max(now - last, 0) / 1000, 0.1) : 0.016;
			last = now;
			resting = false;
			const watched = untrack(() => live);
			const moving = !still_.matches;
			if (moving) clock += dt;
			const d = untrack(() => def);
			// The colour follows where the page has asked it to be, no faster than its arrival can be watched.
			const want = untrack(() => read);
			if (!moving || (long && !watched)) shown = want;
			else shown += Math.sign(want - shown) * Math.min(Math.abs(want - shown), dt / (want > shown ? (long ? 0.6 : 1.25) : 0.45));
			// The film: a frame of it goes to its texture when a new one has come.
			if (video && moving && video.readyState >= 2 && (fresh || (!byFrame && video.currentTime !== seenAt))) {
				seenAt = video.currentTime;
				fresh = false;
				try {
					gl.activeTexture(gl.TEXTURE0 + filmUnit);
					gl.bindTexture(gl.TEXTURE_2D, filmTex);
					gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, video);
					filmed = true;
				} catch {
					filmed = false;
				}
			}
			const clip = filmed && video && video.duration ? video.currentTime / video.duration : moving ? (clock / 5) % 1 : 0;
			fit(gl);
			gl.uniform2f(loc.uPar, 0, moving ? untrack(() => drift) * 0.004 : 0);
			gl.uniform1f(loc.uTime, moving ? clock : 6);
			gl.uniform1f(loc.uClip, clip);
			gl.uniform1f(loc.uRead, shown);
			gl.uniform1f(loc.uHasVideo, filmed && moving ? 1 : 0);
			const tone = untrack(() => look.tone);
			if (tone === 'b' && GLOW[untrack(() => scene)] > 0 && !blur) spill(gl);
			gl.uniform1f(loc.uTone, toneIndex(tone));
			gl.uniform3f(loc.uInk, d.ink.l, d.ink.c, d.ink.h);
			gl.uniform1f(loc.uHalo, GLOW[untrack(() => scene)]);
			gl.uniform1f(loc.uLift, LIFT[untrack(() => scene)]);
			const point = follow(dt, first);
			if (point !== undefined && (first || !watched)) run.afresh?.();
			run.frame(moving ? clock : 6, moving ? dt : 0, clip, filmed && moving, shown, point);
			stale = sparing && drawn && !watched;
			if (!stale) {
				gl.drawArrays(gl.TRIANGLES, 0, 3);
				run.over?.();
			}
			if (!drawn) drawn = true;
			// (while a story is told the values keep up with it, and where it stops they are of that very moment)
			const behind = point !== undefined && point !== saidAt && (now - said > 50 || point === (untrack(() => tell) ?? 1));
			if (now - said > 140 || behind || run.due?.()) {
				said = now;
				saidAt = point;
				told = untrack(() => site.lang);
				reading = run.reading(untrack(() => site.lang));
				if (run.marks || run.probe) {
					const sized = `${canvas.width} ${canvas.height}`;
					moved = sized !== sizedAt;
					sizedAt = sized;
					marks = run.marks?.(untrack(() => site.lang)) ?? [];
					probe = run.probe?.(untrack(() => site.lang));
					marked = point === undefined ? shown : shown > 0.3 ? 1 : 0;
				}
			}
			// (A run may have asked for a frame while this one was drawn: one chain of frames, not two.)
			if (moving && isSeen() && watched && document.visibilityState === 'visible') {
				// (its story told as far as the page has it, its reading on it and the values given, a frame in which nothing
				// goes with the time is the same picture until something about it changes, and `kick` is called)
				resting = point !== undefined && point === (untrack(() => tell) ?? 1) && shown === want && saidAt === point && told === untrack(() => site.lang) && !!run.rests?.();
				if (!raf && !resting) raf = requestAnimationFrame(draw);
				rests();
			} else video?.pause();
		};
		const kick = () => {
			if (gl && run && !raf) {
				last = 0;
				raf = requestAnimationFrame(draw);
				// The film runs only while the frame is watched. A browser that will not start it leaves the photograph.
				if (video && video.src && !still_.matches && isSeen() && untrack(() => live) && document.visibilityState === 'visible') video.play().catch(() => {});
			}
		};
		/** The pending film-frame callback of the run (one chain at a time), and the run it belongs to. */
		let filmCall = 0;
		const watchFilm = (mine: number) => {
			if (!video?.requestVideoFrameCallback) return;
			const onFilm = () => {
				if (mine !== token) return;
				fresh = true;
				filmCall = video?.requestVideoFrameCallback(onFilm) ?? 0;
			};
			filmCall = video.requestVideoFrameCallback(onFilm);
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
			// the film's frame callbacks are kept on the element, which the next run reuses: end this run's chain
			if (filmCall) video?.cancelVideoFrameCallback?.(filmCall);
			filmCall = 0;
			if (gl) {
				run?.dispose?.();
				for (const t of textures) gl.deleteTexture(t);
				if (blur) gl.deleteSampler(blur);
				if (prog) gl.deleteProgram(prog);
				if (buf) gl.deleteBuffer(buf);
				if (vao) gl.deleteVertexArray(vao);
			}
			if (video) {
				video.pause();
				video.removeAttribute('src');
				video.load();
			}
			gl = null;
			run = null;
			heldAsStill = false;
			prog = null;
			buf = null;
			vao = null;
			textures = [];
			blur = null;
			filmTex = null;
			filmed = false;
			fresh = false;
			drawn = false;
			stale = false;
			// (a frame at rest has been in view until now, whenever it was last drawn)
			if (resting && at !== undefined) leave(untrack(() => scene), asked, at);
			resting = false;
			rests();
			marks = [];
			probe = undefined;
			// the first frame of the next run gives its values with its picture
			if (long) said = 0;
		};

		/** Whether the still may stand in for the moment the canvas held, until another is drawn. */
		const near_ = () => !long || still_.matches || (at ?? untrack(() => tell) ?? 1) >= stillFrom(untrack(() => scene), asked);

		// The browser takes a context: wait for it to come back, with the still in the canvas's place, wherever the story is
		// (no one knows for how long, and the still says what the frame has to say).
		const onLost = (e: Event) => {
			e.preventDefault();
			lost = true;
			resumed ||= drawn;
			// (where a story is told, one that had not begun as well: its photograph alone says nothing of it)
			standing = resumed || long > 0;
			// (asked of the scene's model run without a canvas too: between two runs, while one is built again, there is none)
			const blank = !!(run?.blankWhenLost ?? paper?.blankWhenLost);
			clear();
			// a run that asks it: the panel reads as before a canvas drew, until the context is back
			if (blank || long) say();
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
			resumed = inView && (resumed || drawn);
			standing = resumed && near_();
			const blank = !!(run?.blankWhenLost ?? paper?.blankWhenLost);
			clear();
			// a frame far away is taken up where the page then is; one that goes by itself, where it had got to
			if (!inView && untrack(() => tell) !== undefined) at = undefined;
			// a run that asks it: the panel reads as before a canvas drew, until one draws again
			if ((blank || long) && !leaving) say();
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
				if (!ever || ++refused > 3) {
					failed = true;
					if (paper?.stillReading || long) say();
				} else {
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
				for (const n of ['uRes', 'uCrop', 'uMap', 'uFilm', 'uMatte', 'uPar', 'uTime', 'uClip', 'uRead', 'uHasVideo', 'uTone', 'uInk', 'uHalo', 'uLift']) loc[n] = c.getUniformLocation(prog, n);

				const tall = untrack(() => upright);
				const stem = `${d.stem}${tall && !d.roams ? '-p' : ''}`;
				const names = ['uBase', 'uFront', 'uData', ...Object.keys(d.more)];
				const files = [`${stem}${(tall && d.baseTall) || (d.base ?? '-b.webp')}`, `${stem}-f.webp`, `${stem}-d.png`, ...Object.values(d.more).map((end) => `${stem}-${end}`)];
				const imgs = await Promise.all(files.map((f) => load(f, mine)));
				if (mine !== token || c.isContextLost()) return;
				// The data textures hold numbers, not colours: nothing may convert them on the way in.
				c.pixelStorei(c.UNPACK_COLORSPACE_CONVERSION_WEBGL, c.NONE);
				c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
				const texture = (i: number, name: string, src: TexImageSource | null) => {
					const t = c.createTexture()!;
					textures.push(t);
					c.activeTexture(c.TEXTURE0 + i);
					c.bindTexture(c.TEXTURE_2D, t);
					if (src) c.texImage2D(c.TEXTURE_2D, 0, c.RGBA8, c.RGBA, c.UNSIGNED_BYTE, src);
					else c.texImage2D(c.TEXTURE_2D, 0, c.RGBA8, 2, 2, 0, c.RGBA, c.UNSIGNED_BYTE, new Uint8Array(16));
					c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MIN_FILTER, c.LINEAR);
					c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MAG_FILTER, c.LINEAR);
					c.texParameteri(c.TEXTURE_2D, c.TEXTURE_WRAP_S, c.CLAMP_TO_EDGE);
					c.texParameteri(c.TEXTURE_2D, c.TEXTURE_WRAP_T, c.CLAMP_TO_EDGE);
					c.uniform1i(c.getUniformLocation(prog!, name), i);
					return t;
				};
				for (const [i, img] of imgs.entries()) {
					// (a large picture takes some hundredths of a second to go up: one to a frame, so the page keeps moving)
					if (i) await new Promise(requestAnimationFrame);
					if (mine !== token || c.isContextLost()) return;
					texture(i, names[i], img);
					img.src = '';
				}
				filmUnit = names.length;
				filmTex = texture(filmUnit, 'uVideo', null);
				const film = filmOf(untrack(() => scene));
				c.uniform4f(loc.uFilm, film.box[0], film.box[1], film.box[2], film.box[3]);
				c.uniform1f(loc.uMatte, film.matte);
				if (video && !still_.matches && !d.silent) {
					video.src = media(`${d.stem}.mp4`);
					watchFilm(mine);
				}
				// A frame seen in colour before comes back in colour.
				shown = resumed ? untrack(() => read) : Math.min(shown, untrack(() => read));
				run = d.create(c, prog, resumed, () => {
					if (mine === token) kick();
				}, !untrack(() => bare) && !(long && !still_.matches));
				heldAsStill = still_.matches && !!run.heldAsStill;
				size();
				kick();
			} catch {
				// A run that was let go while it loaded has nothing left to give up, and must not close
				// the run that took its place. A context lost mid-way is not a failure either.
				if (mine !== token || c.isContextLost()) return;
				// The still stays; the canvas is not tried again on this page.
				failed = true;
				release();
				if (paper?.stillReading || long) say();
			}
		};

		const settle = () => {
			const shown = document.visibilityState === 'visible';
			if (shown && isClose() && untrack(() => near)) void start();
			else release(!shown);
			if (isSeen()) kick();
			// come into view with an earlier picture on its canvas: it is drawn now, before the page is shown
			if (stale && raf && untrack(() => live)) {
				cancelAnimationFrame(raf);
				draw(performance.now());
			}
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
			// a canvas given a new size is empty until it is drawn again: the frame it last held is laid on it here, before
			// the page is shown, from what its program still holds (no time has passed for the model: it is asked only for
			// what goes with the size)
			if (size() && drawn && gl && run) {
				fit(gl);
				run.resized?.(gl.canvas.width, gl.canvas.height);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
				run.over?.();
			}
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
		size();
		runs = true;
		addEventListener('resize', resized);
		document.addEventListener('visibilitychange', settle);
		/** Build the frame again for what it now is. `other`: that is another picture than it was, so the model behind its
		 *  panel is made again too, and where the files of the last one would not come this one gets its own try. */
		const rebuild = (other = false) => {
			upright = phone.matches;
			quiet = still_.matches;
			const was = drawn;
			const blank = other || !!(run?.blankWhenLost ?? paper?.blankWhenLost);
			clear();
			if (other) {
				failed = false;
				paper?.dispose?.();
				paper = null;
				at = undefined;
			}
			resumed = was;
			standing = was && near_();
			// a run that asks it: the panel reads as before a canvas drew, until the new one draws
			if (blank || long) say();
			// The new model's reading is asked for at its first frame, however soon after the last one.
			said = 0;
			settle();
		};
		// The phone turned; motion turned off or on (a scene may then be another version of itself).
		const turned = () => rebuild();
		const calmed = () => rebuild(true);
		calms.addEventListener('change', calmed);
		phone.addEventListener('change', turned);
		/** Take in what the address asks for. */
		const ask = (search: string) => {
			asked = search;
			long = storyOf(untrack(() => scene), search);
			sparing = byScroll(search);
		};
		ask(location.search);
		say();

		// A scene's trial version is chosen by the address (TRIALS): another one asked for on the same
		// page builds the frame again, with the model behind its reading.
		// (from the address itself: the shell learns the query only after the first move, and the scenes
		// read it from the address too)
		let trial = trialsOf(location.search);
		const stopTrial = $effect.root(() => {
			$effect(() => {
				const now_ = site.search;
				const now = trialsOf(now_);
				if (now === trial) return;
				trial = now;
				untrack(() => {
					// (where the last version had got to is not where this one is)
					at = undefined;
					ask(now_);
					rebuild(true);
				});
			});
		});

		// The parent turning a frame on or off, or laying the reading on by scroll.
		const stop = $effect.root(() => {
			$effect(() => {
				void near;
				void live;
				void driven;
				void read;
				void tell;
				void site.lang;
				void look.tone;
				// Only the seven above wake this; what settling reads and writes is its own business.
				untrack(() => {
					if (live && !wasLive) {
						entered = tell ?? 0;
						// (it may have been drawn while the page was elsewhere in its story, and not since)
						stale ||= sparing && drawn;
					}
					wasLive = live;
					if (!run && (told !== site.lang || (long && toldStill !== byStill()))) say();
					settle();
				});
			});
		});

		return () => {
			dead = true;
			clearTimeout(retry);
			stop();
			stopTrial();
			far.disconnect();
			seen.disconnect();
			ro.disconnect();
			density?.removeEventListener('change', denser);
			removeEventListener('resize', resized);
			document.removeEventListener('visibilitychange', settle);
			calms.removeEventListener('change', calmed);
			phone.removeEventListener('change', turned);
			release(false, true);
		};
	});
</script>

<div
	class="frame"
	bind:this={host}
	style:--wide-x={first.wide[0]}
	style:--wide-y={first.wide[1]}
	style:--tall-x={first.tall[0]}
	style:--tall-y={first.tall[1]}
	style:--wide-veil={first.veil && `url(${first.veil.wide})`}
	style:--tall-veil={first.veil && `url(${first.veil.tall})`}
	style:--fx={runs ? `${focus[0] * 100}%` : undefined}
	style:--fy={runs ? `${focus[1] * 100}%` : undefined}
	style:container-type={first.own ? 'size' : undefined}
>
	<!-- Two pictures rather than <picture><source media>: Chromium keeps a source-matching <img> on the
	     document's media-query list after it leaves the page, and with it the whole page it left. The
	     one that does not fit the window is not shown, and (lazy) not fetched. -->
	<img
		class="wide"
		src={pics.wide}
		alt={altNow}
		fetchpriority={eager ? 'high' : 'auto'}
		loading={eager ? 'eager' : 'lazy'}
		decoding="async"
	/>
	<img class="tall" src={pics.tall} alt={altNow} loading="lazy" decoding="async" />
	{#if scene === 'probabilistic'}{@html yearEarly()}{@html roofEarly()}{/if}
	{#if scene === 'ai'}{@html blindsEarly(site.lang)}{@html tapeEarly(site.lang)}{@html lightEarly(site.lang)}{@html meshEarly(site.lang)}{/if}
	{#if !bare}{@html onceEarly(scene, photoAltsOf(scene, site.lang))}{/if}
	<video bind:this={video} muted loop playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>
	{#key gen}
		<canvas bind:this={canvas} class:drawn aria-hidden="true"></canvas>
	{/key}
	{#if drawn && marks.length}
		<!-- what the frame writes on the picture, as type rather than in the canvas, so it is as sharp as the page's own words;
		     the panel reads the same values out -->
		<div class="marks" class:moved style:opacity={marked} style:--tone={inkOf(scene)} aria-hidden="true">
			{#each marks as m, i (m.id)}
				{@const [x, y] = upright ? m.tall : m.at}
				<p class:end={m.end} class:off={m.on === false} style:--i={m.row ?? i} style:--x={((x - part[0]) / part[2]) * 100} style:--y={((y - part[1]) / part[3]) * 100}>{#if m.key}<i></i>{/if}<span class:column={m.column} style:--column={m.column}>{m.name}</span> <b class:was={m.then?.on}>{m.value}</b>{#if m.then} <b class="then" class:off={!m.then.on}><span>→</span> {m.then.value}</b>{/if}</p>
			{/each}
		</div>
	{/if}
	{#if drawn && probe}
		<div class="probe" style:opacity={marked} aria-hidden="true"><ProbeMark {probe} {upright} {part} /></div>
	{/if}
</div>

<style>
	/* (a version the address asks for names its own point and pixels over these before the first paint: prob-year.ts,
	   prob-roof.ts, ai-blinds.ts, ai-tape.ts, ai-light.ts, ai-mesh.ts) */
	.frame {
		--fx: var(--wide-x);
		--fy: var(--wide-y);
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: var(--film);
		background-image: var(--wide-veil, none);
		background-position: var(--fx) var(--fy);
		background-size: cover;
	}
	img,
	video,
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
	.tall {
		display: none;
	}
	@media (max-width: 900px) and (orientation: portrait) {
		.frame {
			--fx: var(--tall-x);
			--fy: var(--tall-y);
			background-image: var(--tall-veil, none);
		}
		.wide {
			display: none;
		}
		.tall {
			display: block;
		}
	}
	/* The film is read by the canvas, frame by frame; it is not itself looked at. */
	video {
		opacity: 0;
		pointer-events: none;
	}
	canvas {
		opacity: 0;
		transition: opacity 0.35s ease;
	}
	canvas.drawn {
		opacity: 1;
	}
	.marks,
	.probe {
		position: absolute;
		inset: 0;
		container-type: inline-size;
		pointer-events: none;
		transition: opacity 0.3s ease;
	}
	/* (what stands past the window's right edge, where it shows less of the photograph, is drawn back into it: as far as
	   the page's slow zoom leaves it there; nothing stands nearer the left edge than the page's own words do; and what would
	   stand under the head line comes down below it, one under another. `--zoom`: that zoom, where the page says it, for
	   words that stand in one line with its own, at the left; `--edge`: how far to the right they go then) */
	.marks p {
		position: absolute;
		left: max(calc(var(--x) * 1%), calc(50% - (50% - 20px) / var(--zoom, 1)));
		top: max(calc(var(--y) * 1%), calc(var(--head) + 22px + var(--i) * 1.45em));
		margin: 0;
		translate: min(0px, calc(var(--edge, 98.2cqi - 14px) - var(--x) * 1cqi - 100%)) -50%;
		color: #fff;
		font-size: clamp(13px, 1.12vw, 17px);
		line-height: 1.2;
		font-weight: 480;
		white-space: nowrap;
		text-shadow:
			0 0 1px rgb(8 11 14 / 0.5),
			0 1px 3px rgb(8 11 14 / 0.6),
			0 0 14px rgb(8 11 14 / 0.55);
	}
	/* (words that end at their point, and words that come and go with the story: Mark. What comes in another's place lets it
	   go first) */
	.marks p.end {
		translate: max(-100%, calc(20px - var(--x) * 1cqi)) -50%;
	}
	.marks p {
		transition: opacity 0.3s ease 0.2s;
	}
	.marks p.off {
		opacity: 0;
		transition: opacity 0.2s ease;
	}
	/* (in a frame of another size a word may stand where one that goes with it still did) */
	.marks.moved p {
		transition: none;
	}
	.marks i {
		display: inline-block;
		width: 0.8em;
		height: 2px;
		margin-right: 0.5em;
		vertical-align: 0.28em;
		background: var(--tone);
		box-shadow: 0 0 6px rgb(8 11 14 / 0.4);
	}
	.marks b {
		margin-left: 0.3em;
		font-weight: 620;
		font-variant-numeric: tabular-nums;
	}
	/* (a value and what it comes to) */
	.marks b {
		transition: opacity 0.3s ease;
	}
	.marks b.was,
	.marks .then span {
		opacity: 0.72;
	}
	.marks .then span {
		color: #fff;
		font-weight: 480;
	}
	.marks b.then {
		color: color-mix(in oklch, var(--tone) 56%, #fff);
	}
	/* (rows of one thing: their values stand in a column) */
	.marks .column {
		display: inline-block;
		min-width: calc(var(--column) * 1em);
	}
	/* (told back again it is gone at once: only its coming is drawn out) */
	.marks b.off {
		opacity: 0;
		transition: none;
	}
	@media (prefers-reduced-motion: reduce) {
		canvas {
			transition: none;
		}
	}
</style>

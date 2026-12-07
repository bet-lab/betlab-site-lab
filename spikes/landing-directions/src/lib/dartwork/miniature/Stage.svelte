<script lang="ts">
	// The pinned scene. One model stays on screen for almost four screens of scrolling; the camera
	// moves along it and the lights come on where it looks. The picture painted first is a plain
	// image of the unlit model; the canvas then draws over it at exactly the same place.
	import type { Attachment } from 'svelte/attachments';
	import { media } from './media.js';
	import { LAND, PORT, type Plate } from './plate.js';
	import { TRAVEL, beats, cameraAt, frontAt, keys, veilAt, type Cam } from './script.js';
	import { createRenderer } from './gl.js';
	import { services, site } from './copy.js';

	/** called when the browser cannot draw the scene; the page then shows the still composition */
	let { onfail }: { onfail?: () => void } = $props();

	/** screens scrolled since the scene was pinned */
	let t = $state(0);
	const b = $derived(beats(t));
	const [research, systems, solutions] = services;

	/** where the image painted first sits inside the box that holds the model, in percent */
	const place = (p: Plate) => {
		const bw = p.model[2] - p.model[0];
		const bh = p.model[3] - p.model[1];
		return { ar: bw / bh, x: (-p.model[0] / bw) * 100, y: (-p.model[1] / bh) * 100, w: (p.w / bw) * 100 };
	};
	const wide = place(LAND);
	const tall = place(PORT);

	const TALL = '(max-aspect-ratio: 9/10)';

	const load = (name: string) => {
		const img = new Image();
		img.decoding = 'async';
		img.src = media(name);
		return img.decode().then(() => img);
	};

	const scene: Attachment<HTMLElement> = (root) => {
		const pin = root.querySelector<HTMLElement>('.pin')!;
		const box = root.querySelector<HTMLElement>('.box')!;
		const canvas = root.querySelector('canvas')!;
		const renderer = createRenderer(canvas);
		if (!renderer) {
			onfail?.();
			return;
		}

		const mq = matchMedia(TALL);
		let plate: Plate | null = null; // the plate whose photographs are on the GPU
		let wanted: Plate = mq.matches ? PORT : LAND;
		let vw = 1;
		let vh = 1;
		let ks: ReturnType<typeof keys> = [];
		let cam: Cam | null = null;
		let front = 0;
		let introFrom = -1; // time the lights began to come on, or -1 when there is no opening
		let clock = 0;
		let last = 0;
		let raf = 0;
		let seen = true;
		let dead = false;

		const measure = () => {
			const pr = pin.getBoundingClientRect();
			const br = box.getBoundingClientRect();
			vw = pr.width;
			vh = pr.height;
			renderer.resize(vw, vh, Math.min(devicePixelRatio || 1, 2));
			const p = plate ?? wanted;
			const s = br.width / (p.model[2] - p.model[0]);
			const hero: Cam = {
				cx: p.model[0] + (vw / 2 - (br.left - pr.left)) / s,
				cy: p.model[1] + (vh / 2 - (br.top - pr.top)) / s,
				s
			};
			ks = keys(p, hero, vw, vh);
		};

		const fetchPlate = (p: Plate) => {
			Promise.all([load(p.lit), load(p.unlit)]).then(
				([lit, unlit]) => {
					if (dead || p !== wanted) return;
					const first = plate === null;
					renderer.setPlate(p, lit, unlit);
					matchPaper(lit);
					plate = p;
					cam = null;
					measure();
					// arriving at the top of the page, the lights come on once across the whole board
					if (first && progress() < 0.05) introFrom = clock;
					wake();
				},
				() => {
					if (!dead && plate === null) onfail?.();
				}
			);
		};

		/** The paper around the photograph has to be the photograph's own paper, to the last
		 *  level: read it from the picture as this browser decodes it (the middle value of a row
		 *  of samples along the empty top margin, so one off pixel cannot tint the page). */
		const matchPaper = (img: HTMLImageElement) => {
			const n = 33;
			const c = document.createElement('canvas');
			c.width = n;
			c.height = 1;
			const ctx = c.getContext('2d');
			if (!ctx) return;
			ctx.imageSmoothingEnabled = false;
			ctx.drawImage(img, 0, 12, img.naturalWidth, 1, 0, 0, n, 1);
			const px = ctx.getImageData(0, 0, n, 1).data;
			const mid = (ch: number) =>
				Array.from({ length: n }, (_, i) => px[i * 4 + ch]).sort((a, b) => a - b)[n >> 1];
			const [r, g, b] = [mid(0), mid(1), mid(2)];
			renderer.setPaper(r, g, b);
			root.closest<HTMLElement>('.mn')?.style.setProperty('--mn-stage', `rgb(${r} ${g} ${b})`);
		};

		const progress = () => Math.min(TRAVEL, Math.max(0, -root.getBoundingClientRect().top / vh));

		const frame = (now: number) => {
			raf = 0;
			if (dead || !plate) return;
			const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
			last = now;
			clock += dt;
			const p = progress();
			if (Math.abs(p - t) > 0.0004) t = p;

			const target = cameraAt(ks, p);
			let f = frontAt(plate, p);
			if (introFrom >= 0) {
				const u = Math.min(1, (clock - introFrom) / 2.1);
				const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
				f = Math.min(f, plate.front.none + (plate.front.all - plate.front.none) * e);
				if (u >= 1 || p > 0.2) introFrom = -1;
			}
			if (!cam) {
				cam = { ...target };
				front = f;
			} else {
				// the camera follows the scroll with a short lag, so a wheel's steps read as one move
				const k = 1 - Math.exp(-dt / 0.11);
				cam.cx += (target.cx - cam.cx) * k;
				cam.cy += (target.cy - cam.cy) * k;
				cam.s *= Math.pow(target.s / cam.s, k);
				front += (f - front) * (introFrom >= 0 ? 1 : k);
			}
			renderer.draw(cam, front, clock, veilAt(plate, p));
			wake();
		};
		const wake = () => {
			if (!raf && seen && !document.hidden && !dead) raf = requestAnimationFrame(frame);
		};
		const rest = () => {
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
			last = 0;
		};

		const io = new IntersectionObserver(([e]) => {
			seen = e.isIntersecting;
			if (seen) wake();
			else rest();
		});
		io.observe(root);
		const onVisibility = () => (document.hidden ? rest() : wake());
		const onResize = () => {
			measure();
			cam = null;
			wake();
		};
		const onShape = () => {
			wanted = mq.matches ? PORT : LAND;
			if (wanted !== plate) fetchPlate(wanted);
		};
		const ro = new ResizeObserver(onResize);
		ro.observe(pin);
		document.addEventListener('visibilitychange', onVisibility);
		mq.addEventListener('change', onShape);
		canvas.addEventListener('webglcontextlost', (e) => {
			e.preventDefault();
			onfail?.();
		});

		measure();
		fetchPlate(wanted);

		return () => {
			dead = true;
			rest();
			io.disconnect();
			ro.disconnect();
			document.removeEventListener('visibilitychange', onVisibility);
			mq.removeEventListener('change', onShape);
			renderer.dispose();
		};
	};
</script>

<section class="stage" aria-label="What we do" {@attach scene}>
	<div
		class="pin"
		data-under
		style:--ar-w={wide.ar}
		style:--ix-w={wide.x}
		style:--iy-w={wide.y}
		style:--iw-w={wide.w}
		style:--ar-t={tall.ar}
		style:--ix-t={tall.x}
		style:--iy-t={tall.y}
		style:--iw-t={tall.w}
	>
		<h1 class="tagline" style:opacity={b.hero.o} style:transform={`translateY(${b.hero.y}px)`}>
			{site.tagline}
		</h1>
		<div
			class="lede"
			style:opacity={b.hero.o}
			style:transform={`translateY(${b.hero.y}px)`}
			style:pointer-events={b.hero.o < 0.5 ? 'none' : undefined}
		>
			<p>{site.intro}</p>
			<p class="doors">
				<a class="solid" href="#contact">Start a project</a>
				<a class="plain" href="#products">See the products</a>
			</p>
		</div>

		<div class="fit">
			<div class="box">
				<picture>
					<source
						media={TALL}
						srcset={media(PORT.first)}
						width={PORT.firstSize[0]}
						height={PORT.firstSize[1]}
					/>
					<img
						src={media(LAND.first)}
						width={LAND.firstSize[0]}
						height={LAND.firstSize[1]}
						alt={site.modelAlt}
						fetchpriority="high"
						decoding="async"
					/>
				</picture>
			</div>
		</div>
		<canvas aria-hidden="true"></canvas>

		<div class="say" style:opacity={b.research.o} style:transform={`translateY(${b.research.y}px)`}>
			<h2>{research.name}</h2>
			<p>
				<span style:--lead={b.research.first}>{research.lines[0]}</span>
				<span style:--lead={1 - b.research.first}>{research.lines[1]}</span>
			</p>
		</div>
		<div class="say" style:opacity={b.systems.o} style:transform={`translateY(${b.systems.y}px)`}>
			<h2>{systems.name}</h2>
			<p>{systems.lines[0]} {systems.lines[1]}</p>
		</div>
		<div
			class="say"
			style:opacity={b.solutions.o}
			style:transform={`translateY(${b.solutions.y}px)`}
			style:pointer-events={b.solutions.o < 0.5 ? 'none' : undefined}
		>
			<h2>{solutions.name}</h2>
			<p>{solutions.lines[0]} {solutions.lines[1]}</p>
			<p class="doors"><a class="plain" href="#products">See the products</a></p>
		</div>
	</div>
</section>

<style>
	.stage {
		position: relative;
		/* one screen to stand on, 3.9 to travel: TRAVEL in script.ts */
		height: calc(100svh * 4.9);
		background: var(--mn-stage);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		--ar: var(--ar-w);
		--ix: var(--ix-w);
		--iy: var(--iy-w);
		--iw: var(--iw-w);
	}
	canvas {
		position: absolute;
		inset: 0;
		z-index: 1;
		display: block;
		width: 100%;
		height: 100%;
	}

	/* the rectangle the model stands in on arrival, and the model's own box inside it:
	   as large as fits, held to the right and the bottom */
	.fit {
		position: absolute;
		left: 17%;
		right: 2.5%;
		top: 104px;
		bottom: 4.5%;
		container-type: size;
	}
	.box {
		position: absolute;
		right: 0;
		bottom: 0;
		width: min(100cqw, calc(100cqh * var(--ar)));
		aspect-ratio: var(--ar);
	}
	.box img {
		position: absolute;
		left: calc(var(--ix) * 1%);
		top: calc(var(--iy) * 1%);
		width: calc(var(--iw) * 1%);
		max-width: none;
		height: auto;
	}

	.tagline,
	.lede,
	.say {
		position: absolute;
		z-index: 2;
		left: var(--mn-gut);
		will-change: opacity, transform;
	}
	.tagline {
		top: clamp(112px, 16.5svh, 168px);
		max-width: 11.4em;
		margin: 0;
		font-size: clamp(2.4rem, 3.9vw, 4rem);
		font-weight: 430;
		line-height: 1.04;
		letter-spacing: -0.03em;
		text-wrap: balance;
	}
	.lede {
		/* under the two lines of the tagline */
		top: calc(clamp(112px, 16.5svh, 168px) + clamp(2.4rem, 3.9vw, 4rem) * 2.08 + 26px);
		max-width: min(27rem, 34vw);
	}
	.lede p {
		margin: 0;
		font-size: clamp(1.0625rem, 1.3vw, 1.25rem);
		line-height: 1.5;
		color: var(--mn-ink-2);
		text-wrap: pretty;
	}
	.lede .doors,
	.say .doors {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 28px;
		margin-top: 30px;
		font-size: 1rem;
		line-height: 1.2;
		color: var(--mn-ink);
	}

	.say {
		top: clamp(132px, 21svh, 220px);
		max-width: min(24rem, 30vw);
	}
	.say h2 {
		margin: 0;
		font-size: clamp(1.75rem, 2.5vw, 2.5rem);
		font-weight: 440;
		line-height: 1.08;
		letter-spacing: -0.024em;
	}
	.say p {
		margin: 18px 0 0;
		font-size: clamp(1.0625rem, 1.3vw, 1.25rem);
		line-height: 1.5;
		color: var(--mn-ink-2);
		text-wrap: pretty;
	}
	/* the sentence the camera is on reads in full ink; the other waits in grey */
	.say span {
		color: color-mix(in srgb, var(--mn-ink) calc(var(--lead) * 100%), var(--mn-ink-3));
	}
	.say span + span::before {
		content: ' ';
	}

	.solid {
		display: inline-flex;
		align-items: center;
		min-height: 46px;
		padding: 0 22px;
		border-radius: 4px;
		background: var(--mn-ink);
		color: var(--mn-paper);
		font-weight: 520;
		text-decoration: none;
		transition: background-color 0.2s ease;
	}
	.solid:hover {
		background: var(--mn-copper-deep);
	}
	.plain {
		padding: 6px 0;
		color: inherit;
		font-weight: 520;
		text-decoration: underline;
		text-decoration-color: var(--mn-copper);
		text-decoration-thickness: 1.5px;
		text-underline-offset: 0.3em;
		transition: text-decoration-color 0.2s ease;
	}
	.plain:hover {
		text-decoration-color: currentColor;
	}

	/* a tall screen: words on top, the board standing up underneath */
	@media (max-aspect-ratio: 9/10) {
		.pin {
			display: grid;
			grid-template-rows: auto minmax(0, 1fr);
			--ar: var(--ar-t);
			--ix: var(--ix-t);
			--iy: var(--iy-t);
			--iw: var(--iw-t);
		}
		.tagline {
			position: relative;
			left: auto;
			top: auto;
			grid-row: 1;
			max-width: none;
			padding: clamp(76px, 10.5svh, 120px) var(--mn-gut) 0;
			font-size: clamp(1.875rem, 8.4vw, 3.5rem);
		}
		/* the board leaves its upper left empty: the opening lines stand there */
		.lede {
			position: relative;
			left: auto;
			top: auto;
			grid-row: 2;
			grid-column: 1;
			align-self: start;
			justify-self: start;
			width: 45%;
			max-width: 21rem;
			margin: clamp(18px, 2.6svh, 34px) 0 0 var(--mn-gut);
		}
		.lede p {
			font-size: clamp(0.9375rem, 2.2vw, 1.1875rem);
			line-height: 1.45;
		}
		.lede .doors {
			flex-direction: column;
			align-items: flex-start;
			gap: 8px;
			margin-top: 18px;
		}
		.lede .solid {
			min-height: 42px;
			padding: 0 16px;
		}
		.fit {
			position: relative;
			inset: auto;
			grid-row: 2;
			grid-column: 1;
			margin: 10px 12px 10px 14px;
		}
		.say {
			top: clamp(76px, 10.5svh, 120px);
			right: var(--mn-gut);
			max-width: 30rem;
		}
		.say h2 {
			font-size: clamp(1.625rem, 6.4vw, 2.5rem);
		}
		.say p {
			margin-top: 12px;
			font-size: clamp(1rem, 2.4vw, 1.25rem);
			line-height: 1.45;
		}
		.say .doors {
			margin-top: 16px;
		}
	}
</style>

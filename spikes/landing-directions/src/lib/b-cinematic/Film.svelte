<script lang="ts">
	// The full-bleed documentary stage: graded footage of a geothermal borehole being drilled,
	// a darkening veil for white type, film grain, the white intro veil, and the HUD labels that
	// stay attached to things in the picture (Anduril borrow).
	//
	// Media states: the <picture> poster is always rendered (prerender-safe, and the reduced-motion
	// scene). The <video> mounts on the client only when motion is allowed; if it cannot play, the
	// poster gets a very slow Ken Burns zoom instead.
	import { onMount } from 'svelte';
	import { film, hud, anchorAt, windowAt, portraitQuery, type Variant } from './film.js';

	let variant = $state<Variant>('desktop');
	let reduced = $state(false);
	let mounted = $state(false);
	let videoFailed = $state(false);
	let videoPlaying = $state(false);
	let videoEl: HTMLVideoElement | undefined = $state();
	let stage: HTMLElement | undefined = $state();

	/** Loop time (s) the HUD is drawn for. */
	let t = $state<number>(film.startAt);
	/** Seconds since mount, for the intro choreography. */
	let wall = $state(0);

	const LEADER = 0.32; // s to draw the leader
	const CHAR = 0.026; // s per typed character
	const FADE = 0.25; // s fade-out at the end of a window
	const VIDEO_START = 0.45; // s after mount: the video starts while the white veil lifts
	const HOLD_AT = 2.0; // loop time the HUD settles on when there is no moving picture

	type LabelView = {
		id: string;
		x: number;
		y: number;
		dir: 'up-left' | 'up-right';
		run: number;
		rise: number;
		name: string;
		value: string;
		v: number; // vertical leader 0..1
		h: number; // horizontal leader 0..1
		nameN: number;
		valueN: number;
		typing: boolean;
		opacity: number;
	};

	const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

	let labels = $derived.by((): LabelView[] => {
		const out: LabelView[] = [];
		for (const l of hud) {
			const keys = l.keys[variant];
			if (!keys) continue;
			const win = windowAt(l, t);
			if (!win) continue;
			const pos = anchorAt(keys, t);
			if (!pos) continue;
			const age = reduced ? 99 : win.age;
			const value = l.value(win.p);
			const typed = Math.max(0, (age - LEADER) / CHAR);
			const nameN = Math.min(l.name.length, Math.floor(typed));
			const valueN = Math.min(value.length, Math.max(0, Math.floor(typed - l.name.length - 3)));
			out.push({
				id: l.id,
				x: pos[0],
				y: pos[1],
				dir: l.dir[variant],
				run: l.run,
				rise: l.rise,
				name: l.name,
				value,
				v: clamp01(age / (LEADER * 0.5)),
				h: clamp01((age - LEADER * 0.5) / (LEADER * 0.5)),
				nameN,
				valueN,
				typing: valueN < value.length,
				opacity: reduced ? 1 : clamp01(win.left / FADE)
			});
		}
		return out;
	});

	/** Loop time when no video is driving the HUD: same timeline as the film, then hold on shot A. */
	function virtualTime(w: number): number {
		if (reduced) return HOLD_AT;
		let tv = film.startAt + Math.max(0, w - VIDEO_START) * film.playbackRate;
		if (tv >= film.duration) tv = Math.min(tv - film.duration, HOLD_AT);
		return tv;
	}

	function startVideo() {
		const v = videoEl;
		if (!v) return;
		v.muted = true;
		v.playbackRate = film.playbackRate;
		try {
			v.currentTime = film.startAt;
		} catch {
			/* not seekable yet; it will start from 0 */
		}
		const wait = Math.max(0, VIDEO_START - wall) * 1000;
		setTimeout(() => {
			v.play().catch(() => (videoFailed = true));
		}, wait);
	}

	onMount(() => {
		const rq = matchMedia('(prefers-reduced-motion: reduce)');
		const pq = matchMedia(portraitQuery);
		reduced = rq.matches;
		variant = pq.matches ? 'mobile' : 'desktop';
		const onPortrait = () => (variant = pq.matches ? 'mobile' : 'desktop');
		pq.addEventListener('change', onPortrait);
		mounted = true;

		const t0 = performance.now();
		let raf = 0;
		let visible = true;
		let onScreen = true;

		// Reduced motion can switch on mid-session too: stop the film and hold the still.
		const onReduced = () => {
			reduced = rq.matches;
			run();
		};
		rq.addEventListener('change', onReduced);

		const frame = () => {
			wall = (performance.now() - t0) / 1000;
			const v = videoEl;
			if (videoPlaying && v && !v.paused) {
				t = v.currentTime;
			} else if (!videoPlaying) {
				t = virtualTime(wall);
			}
			raf = requestAnimationFrame(frame);
		};
		const run = () => {
			cancelAnimationFrame(raf);
			if (visible && onScreen && !reduced) {
				raf = requestAnimationFrame(frame);
				if (videoPlaying) videoEl?.play().catch(() => {});
			} else {
				videoEl?.pause();
				if (reduced) t = HOLD_AT;
			}
		};
		const onVisibility = () => {
			visible = document.visibilityState === 'visible';
			run();
		};
		document.addEventListener('visibilitychange', onVisibility);
		const io = new IntersectionObserver(([entry]) => {
			onScreen = entry.isIntersecting;
			run();
		});
		if (stage) io.observe(stage);
		run();

		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			document.removeEventListener('visibilitychange', onVisibility);
			rq.removeEventListener('change', onReduced);
			pq.removeEventListener('change', onPortrait);
			videoEl?.pause();
		};
	});

	const showVideo = $derived(mounted && !reduced && !videoFailed);
</script>

<div class="stage" bind:this={stage} class:still={mounted && !reduced && videoFailed}>
	<div class="frame">
		<!-- Motion: the video's first frame, so the handoff under the white veil is seamless.
		     Reduced motion: the settled establishing frame, which the HUD is drawn for. -->
		<picture>
			<source media="(prefers-reduced-motion: reduce) and {portraitQuery}" srcset={film.src.mobile.poster} />
			<source media="(prefers-reduced-motion: reduce)" srcset={film.src.desktop.poster} />
			<source media={portraitQuery} srcset={film.src.mobile.start} />
			<img class="poster" src={film.src.desktop.start} alt="" fetchpriority="high" />
		</picture>
		{#if videoFailed && !reduced}
			<picture>
				<source media={portraitQuery} srcset={film.src.mobile.poster} />
				<img class="poster" src={film.src.desktop.poster} alt="" />
			</picture>
		{/if}
		{#if showVideo}
			{#key variant}
				<video
					bind:this={videoEl}
					class:on={videoPlaying}
					muted
					loop
					playsinline
					preload="auto"
					disablepictureinpicture
					aria-hidden="true"
					tabindex="-1"
					onloadedmetadata={startVideo}
					onplaying={() => (videoPlaying = true)}
					onerror={() => (videoFailed = true)}
				>
					<source src={film.src[variant].webm} type="video/webm" />
					<source src={film.src[variant].mp4} type="video/mp4" />
				</video>
			{/key}
		{/if}

		<div class="hud" aria-hidden="true">
			{#each labels as l (l.id)}
				<div
					class="label {l.dir}"
					style:left="{l.x * 100}%"
					style:top="{l.y * 100}%"
					style:opacity={l.opacity}
					style:--run="{l.run}px"
					style:--rise="{l.rise}px"
				>
					<span class="dot"></span>
					<span class="seg v" style:transform="scaleY({l.v})"></span>
					<span class="seg h" style:transform="scaleX({l.h})"></span>
					<span class="text">
						<span class="name"
							>{l.name.slice(0, l.nameN)}{#if l.nameN < l.name.length && l.h >= 1}<i class="caret"
								></i>{/if}</span
						>
						<span class="value"
							>{l.value.slice(0, l.valueN)}{#if l.nameN >= l.name.length && l.typing}<i class="caret"
								></i>{/if}</span
						>
						<em class:on={!l.typing}>illustrative</em>
					</span>
				</div>
			{/each}
		</div>
	</div>

	<div class="shade" aria-hidden="true"></div>
	<div class="grain" aria-hidden="true"></div>
	<div class="whiteout" aria-hidden="true"></div>
	<p class="sr-only">
		Background film (temporary stock footage): a crew drills a geothermal test borehole on a
		university campus and bags the soil cuttings. The overlaid measurement labels show illustrative
		values, not lab measurements.
	</p>
</div>

<style>
	.stage {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: var(--b-night);
		container-type: size;
		--ar: 1.7778;
		--fx: 0.56;
		--fy: 0.5;
	}
	@media (max-aspect-ratio: 4/5) {
		.stage {
			--ar: 0.563;
			--fx: 0.5;
		}
	}

	/* Cover-fit box with the footage's own aspect ratio, so HUD anchors (fractions of the frame)
	   land on the same objects at every viewport size. */
	.frame {
		--fw: max(100cqw, calc(100cqh * var(--ar)));
		--fh: max(100cqh, calc(100cqw / var(--ar)));
		position: absolute;
		width: var(--fw);
		height: var(--fh);
		left: calc((100cqw - var(--fw)) * var(--fx));
		top: calc((100cqh - var(--fh)) * var(--fy));
		transform: scale(calc(1 + var(--p, 0) * 0.04));
		transform-origin: 50% 40%;
	}
	.poster,
	video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	video {
		opacity: 0;
		transition: opacity 0.6s ease;
	}
	video.on {
		opacity: 1;
	}
	.still .frame {
		animation: kenburns 32s ease-in-out infinite alternate;
	}
	@keyframes kenburns {
		from {
			transform: scale(1.02) translate3d(0, 0, 0);
		}
		to {
			transform: scale(1.09) translate3d(-1.2%, -0.8%, 0);
		}
	}

	/* Darkening veil for white type: heavier at the bottom-left where the headline sits. */
	.shade {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(180deg, rgba(8, 11, 11, 0.42) 0%, rgba(8, 11, 11, 0) 20%),
			radial-gradient(120% 80% at 8% 100%, rgba(8, 11, 11, 0.55) 0%, rgba(8, 11, 11, 0) 60%),
			linear-gradient(0deg, rgba(8, 11, 11, 0.58) 0%, rgba(8, 11, 11, 0.2) 40%, rgba(8, 11, 11, 0.06) 70%);
		pointer-events: none;
	}

	/* Fine film grain: tiled SVG noise, jittered in steps. */
	.grain {
		position: absolute;
		inset: -60px;
		background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1.4 -0.2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
		background-size: 220px 220px;
		opacity: 0.16;
		mix-blend-mode: overlay;
		pointer-events: none;
		animation: grain 0.9s steps(6) infinite;
	}
	@keyframes grain {
		0% {
			transform: translate3d(0, 0, 0);
		}
		20% {
			transform: translate3d(-23px, 14px, 0);
		}
		40% {
			transform: translate3d(17px, -31px, 0);
		}
		60% {
			transform: translate3d(-9px, 27px, 0);
		}
		80% {
			transform: translate3d(29px, 9px, 0);
		}
		100% {
			transform: translate3d(-14px, -18px, 0);
		}
	}

	/* Intro: a white veil that lifts in about a second (T1 opening). */
	.whiteout {
		position: absolute;
		inset: 0;
		background: #fff;
		pointer-events: none;
		animation: veil 1.25s cubic-bezier(0.3, 0.6, 0.2, 1) 0.1s both;
	}
	@keyframes veil {
		from {
			opacity: 0.94;
		}
		to {
			opacity: 0;
			visibility: hidden;
		}
	}

	/* HUD: thin leaders and small uppercase mono, subordinate to the picture. */
	.hud {
		position: absolute;
		inset: 0;
		pointer-events: none;
		color: #fff;
		font: 400 11px/1.3 var(--b-mono);
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.label {
		--run-scale: 1;
		position: absolute;
		width: 0;
		height: 0;
	}
	.dot {
		position: absolute;
		left: -4.5px;
		top: -4.5px;
		width: 9px;
		height: 9px;
		border: 1px solid #fff;
		border-radius: 50%;
		box-sizing: border-box;
		box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.12);
	}
	.dot::after {
		content: '';
		position: absolute;
		inset: 2.5px;
		border-radius: 50%;
		background: #fff;
	}
	.seg {
		position: absolute;
		background: rgba(255, 255, 255, 0.85);
	}
	.seg.v {
		width: 1px;
		height: var(--rise);
		bottom: 4.5px;
		left: 0;
		transform-origin: 50% 100%;
	}
	.seg.h {
		height: 1px;
		width: calc(var(--run) * var(--run-scale));
		top: calc(-1 * var(--rise) - 4.5px);
	}
	.up-right .seg.h {
		left: 0;
		transform-origin: 0 50%;
	}
	.up-left .seg.h {
		right: 0;
		transform-origin: 100% 50%;
	}
	.text {
		position: absolute;
		top: calc(-1 * var(--rise) - 4.5px);
		display: grid;
		gap: 2px;
		white-space: nowrap;
		transform: translateY(-0.65em);
		text-shadow:
			0 0 2px rgba(0, 0, 0, 0.6),
			0 1px 10px rgba(0, 0, 0, 0.7);
	}
	.up-right .text {
		left: calc(var(--run) * var(--run-scale) + 8px);
	}
	.up-left .text {
		right: calc(var(--run) * var(--run-scale) + 8px);
		text-align: right;
	}
	.name {
		min-height: 1.3em;
	}
	.value {
		font-size: 13px;
		min-height: 1.3em;
	}
	.text em {
		font-style: normal;
		font-size: 9.5px;
		letter-spacing: 0.08em;
		opacity: 0;
		transition: opacity 0.3s;
	}
	.text em.on {
		opacity: 0.72;
	}
	.caret {
		display: inline-block;
		width: 0.6em;
		height: 1.05em;
		margin-left: 1px;
		vertical-align: -2px;
		background: rgba(255, 255, 255, 0.85);
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@media (max-width: 700px) {
		.hud {
			font-size: 10.5px;
		}
		.value {
			font-size: 12px;
		}
		.label {
			--run-scale: 0.6;
		}
		/* Phone: heavier floor so the low headline reads over the white rig. */
		.shade {
			background:
				linear-gradient(180deg, rgba(8, 11, 11, 0.42) 0%, rgba(8, 11, 11, 0) 18%),
				linear-gradient(0deg, rgba(8, 11, 11, 0.8) 0%, rgba(8, 11, 11, 0.62) 38%, rgba(8, 11, 11, 0.2) 62%, rgba(8, 11, 11, 0.04) 80%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.whiteout {
			display: none;
		}
		.grain {
			animation: none;
		}
		.frame {
			transform: none;
		}
		.still .frame {
			animation: none;
		}
		video {
			display: none;
		}
	}
</style>

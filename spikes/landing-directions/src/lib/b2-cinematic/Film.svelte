<script lang="ts">
	// The full-bleed stage: a graded timelapse of a city at dusk as its lights come on, a darkening
	// veil for white type, film grain, the white intro veil, and one or two HUD labels pinned to
	// buildings, each drawing a small forecast trace with its prediction band (Anduril borrow).
	//
	// Media states: the <picture> poster is always rendered (prerender-safe, and the reduced-motion
	// scene). The <video> mounts on the client only when motion is allowed; if it cannot play, the
	// lights-on still gets a very slow Ken Burns zoom instead.
	import { onMount } from 'svelte';
	import { film, hud, windowAt, portraitQuery, type Trace, type Variant } from './film.js';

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

	const LEADER = 0.3; // loop-s to draw the leader
	const CHAR = 0.02; // loop-s per typed character
	const TRACE = 0.45; // loop-s to draw the forecast trace
	const FADE = 0.3; // loop-s fade-out at the end of a window
	const VIDEO_START = 0.45; // s after mount: the video starts while the white veil lifts
	const HOLD_AT = film.holdAt; // loop time the HUD settles on when there is no moving picture

	// Sparkline geometry (SVG user units): observed part on the left, forecast + band on the right.
	const W = 132;
	const H = 34;
	type TraceView = { past: string; mean: string; band: string; split: number };

	function traceView(tr: Trace): TraceView {
		const n = tr.past.length + tr.mean.length;
		const x = (i: number) => (i / (n - 1)) * W;
		const y = (v: number) => (1 - v) * (H - 4) + 2;
		const past = tr.past.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
		const k = tr.past.length - 1;
		const meanPts = [tr.past[k], ...tr.mean];
		const mean = meanPts.map((v, j) => `${x(k + j).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
		const upper = meanPts.map((v, j) => `${x(k + j).toFixed(1)},${y(Math.min(1, v + (j ? tr.spread[j - 1] : 0))).toFixed(1)}`);
		const lower = meanPts
			.map((v, j) => `${x(k + j).toFixed(1)},${y(Math.max(0, v - (j ? tr.spread[j - 1] : 0))).toFixed(1)}`)
			.reverse();
		return { past, mean, band: [...upper, ...lower].join(' '), split: x(k) };
	}
	const traces = Object.fromEntries(hud.map((l) => [l.id, traceView(l.trace)]));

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
		draw: number; // trace reveal 0..1
		valueN: number;
		typing: boolean;
		opacity: number;
	};

	const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

	let labels = $derived.by((): LabelView[] => {
		const out: LabelView[] = [];
		for (const l of hud) {
			const pos = l.anchor[variant];
			if (!pos) continue;
			const win = windowAt(l, t);
			if (!win) continue;
			const age = reduced ? 99 : win.age;
			const afterLeader = Math.max(0, age - LEADER);
			const nameN = Math.min(l.name.length, Math.floor(afterLeader / CHAR));
			const nameDone = l.name.length * CHAR;
			const draw = clamp01((afterLeader - nameDone) / TRACE);
			const valueN = Math.min(
				l.value.length,
				Math.max(0, Math.floor((afterLeader - nameDone - TRACE * 0.6) / CHAR))
			);
			out.push({
				id: l.id,
				x: pos[0],
				y: pos[1],
				dir: l.dir[variant],
				run: l.run,
				rise: l.rise,
				name: l.name,
				value: l.value,
				v: clamp01(age / (LEADER * 0.5)),
				h: clamp01((age - LEADER * 0.5) / (LEADER * 0.5)),
				nameN,
				draw,
				valueN,
				typing: valueN < l.value.length,
				opacity: reduced ? 1 : clamp01(win.left / FADE)
			});
		}
		return out;
	});

	/** Loop time when no video is driving the HUD: same timeline as the film, then hold. */
	function virtualTime(w: number): number {
		if (reduced) return HOLD_AT;
		const tv = film.startAt + Math.max(0, w - VIDEO_START) * film.playbackRate;
		return Math.min(tv, HOLD_AT);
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
		<!-- Motion: the video's first frame (blue hour), so the handoff under the white veil is seamless.
		     Reduced motion: the lights-on frame, which the HUD is drawn for. -->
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
						<svg class="trace" viewBox="0 0 {W} {H}" width={W} height={H}>
							<defs>
								<clipPath id="b2-clip-{l.id}">
									<rect x="0" y="0" width={W * l.draw} height={H} />
								</clipPath>
							</defs>
							<g clip-path="url(#b2-clip-{l.id})">
								<line class="now" x1={traces[l.id].split} x2={traces[l.id].split} y1="0" y2={H} />
								<polygon class="band" points={traces[l.id].band} />
								<polyline class="past" points={traces[l.id].past} />
								<polyline class="mean" points={traces[l.id].mean} />
							</g>
						</svg>
						<span class="value"
							>{l.value.slice(0, l.valueN)}{#if l.draw >= 1 && l.typing}<i class="caret"></i>{/if}</span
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
		Background film (temporary stock footage): a city skyline at dusk, its windows and bridges
		lighting up as night falls. Small overlaid labels sketch forecast curves with prediction bands
		for two buildings; the numbers are illustrative, not measurements.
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
		--fx: 0.5;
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

	/* Darkening veil for white type: a dusk sky behind the wordmark needs a real top scrim;
	   the bottom-left is already dark hillside under the headline. */
	.shade {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(60% 40% at 0% 0%, rgba(8, 11, 11, 0.45) 0%, rgba(8, 11, 11, 0) 100%),
			linear-gradient(180deg, rgba(8, 11, 11, 0.5) 0%, rgba(8, 11, 11, 0.12) 18%, rgba(8, 11, 11, 0) 30%),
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
	/* Forecast trace: observed line solid, median forecast lighter, prediction band as a faint area,
	   a hairline at "now". Drawn left to right as the label types. */
	.trace {
		display: block;
		overflow: visible;
		margin: 3px 0 1px;
		filter: drop-shadow(0 1px 4px rgba(0, 0, 0, 0.55));
	}
	.up-left .trace {
		justify-self: end;
	}
	.trace .past,
	.trace .mean {
		fill: none;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
	.trace .past {
		stroke: #fff;
		stroke-width: 1.4;
	}
	.trace .mean {
		stroke: rgba(255, 255, 255, 0.9);
		stroke-width: 1.1;
		stroke-dasharray: 2.5 2;
	}
	.trace .band {
		fill: rgba(255, 255, 255, 0.26);
	}
	.trace .now {
		stroke: rgba(255, 255, 255, 0.35);
		stroke-width: 0.75;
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
		/* Phone: a heavier floor under the low headline, card and credit. */
		.shade {
			background:
				linear-gradient(180deg, rgba(8, 11, 11, 0.68) 0%, rgba(8, 11, 11, 0.32) 12%, rgba(8, 11, 11, 0) 26%),
				linear-gradient(0deg, rgba(8, 11, 11, 0.72) 0%, rgba(8, 11, 11, 0.45) 36%, rgba(8, 11, 11, 0.08) 58%, rgba(8, 11, 11, 0) 72%);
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

<script lang="ts">
	// The building. Without script, or when motion is turned down, the four halls are four stills
	// read one after another, each with its words. With motion the same markup becomes one pinned
	// stage: the stills are the first paint, a canvas takes over with the walk, and each hall's
	// words stand only while the camera is in that hall.
	import type { Attachment } from 'svelte/attachments';
	import { contact, halls, products } from './content.js';
	import { still } from './media.js';
	import { LENGTH, STOPS } from './timeline.js';
	import { scrollTopFor, start, type Report } from './engine.js';

	let { onreport }: { onreport?: (r: Report & { live: boolean }) => void } = $props();

	let live = $state(false);
	let hall = $state(0);
	let day = $state(false);
	let track: HTMLElement | undefined;

	const run: Attachment<HTMLElement> = (el) => {
		track = el;
		const calm = matchMedia('(prefers-reduced-motion: reduce)');
		let stop: (() => void) | undefined;
		const apply = () => {
			stop?.();
			stop = undefined;
			hall = 0;
			day = false;
			if (calm.matches) {
				live = false;
				for (const w of el.querySelectorAll<HTMLElement>('[data-words]')) w.removeAttribute('style');
				onreport?.({ hall: 0, day: false, past: false, live: false });
				return;
			}
			live = true;
			stop = start(el, (r) => {
				hall = r.hall;
				day = r.day;
				onreport?.({ ...r, live: true });
			});
		};
		apply();
		calm.addEventListener('change', apply);
		return () => {
			calm.removeEventListener('change', apply);
			stop?.();
			track = undefined;
		};
	};

	/** Walk to a hall. False when the building is not a stage (the halls are then plain sections). */
	export function walkTo(i: number): boolean {
		if (!track || !live) return false;
		goTo(i, true);
		return true;
	}

	function goTo(i: number, focus = false) {
		if (!track || !live) return;
		const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
		scrollTo({ top: scrollTopFor(track, STOPS[i]), behavior: calm ? 'auto' : 'smooth' });
		if (!focus) return;
		// The hall's words take focus once the camera is there and they are on screen.
		const el = track.querySelector<HTMLElement>(`[data-words="${i}"]`);
		const until = performance.now() + 3000;
		const hand = () => {
			if (!el || !el.isConnected) return;
			if (el.style.visibility !== 'hidden' && Number(el.style.opacity || 1) > 0.9) el.focus({ preventScroll: true });
			else if (performance.now() < until) requestAnimationFrame(hand);
		};
		hand();
	}

	// A hall's link reached by keyboard while its words are away: walk there.
	function onFocusIn(i: number, e: FocusEvent) {
		if (!live || !track) return;
		const el = e.currentTarget as HTMLElement;
		if (Number(el.style.opacity || 1) < 0.9) scrollTo({ top: scrollTopFor(track, STOPS[i]) });
	}
</script>

<div class="track" class:live style:--len={LENGTH + 1} {@attach run}>
	<div class="stage" class:day class:cool={hall === 1} data-stage>
		{#each halls as h, i (h.name)}
			<section class="hall" class:bright={i >= 1} aria-labelledby="jr-hall-{i}">
				<picture class="still" class:on={hall === i}>
					<source media="(max-width: 760px)" srcset={still(i, 'tall')} width="1152" height="1440" />
					<img
						src={still(i, 'wide')}
						srcset="{still(i, 'wide')} 1600w, {still(i, 'wide-2x')} 2560w"
						sizes="100vw"
						width="1600"
						height="900"
						alt={h.alt}
						loading={i === 0 ? 'eager' : 'lazy'}
						fetchpriority={i === 0 ? 'high' : 'auto'}
						decoding={i === 0 ? 'sync' : 'async'}
					/>
				</picture>
				<div class="words" data-words={i} tabindex="-1" onfocusin={(e) => onFocusIn(i, e)}>
					{#if i === 0}
						<h1 id="jr-hall-0">{h.title}</h1>
						<p class="body">{h.body}</p>
						<p class="acts">
							<a class="go" href="mailto:{contact.email}">Start a project</a>
							<a class="more" href="#jr-hall-1" onclick={(e) => { if (live) { e.preventDefault(); goTo(1, true); } }}>
								See what we do
							</a>
						</p>
					{:else}
						<h2 id="jr-hall-{i}">{h.title}</h2>
						<p class="body">{h.body}</p>
						{#if i === 3}
							<ul class="made">
								{#each products as p (p.name)}
									<li>
										<a href={p.href} aria-label={p.action}>{p.name}</a>
										<span>{p.what} {p.license}.</span>
									</li>
								{/each}
							</ul>
						{/if}
					{/if}
				</div>
			</section>
		{/each}

		<canvas class="walk" data-canvas aria-hidden="true"></canvas>
		<div class="grain" aria-hidden="true"></div>
		<div class="shade" data-shade aria-hidden="true"><i class="n"></i><i class="d"></i></div>
		<div class="crown" aria-hidden="true"></div>
		<div class="veil" data-veil aria-hidden="true"></div>

		<nav class="rail" data-rail aria-label="Halls of the building">
			<ol>
				{#each halls as h, i (h.name)}
					<li>
						<button type="button" aria-current={hall === i ? 'step' : undefined} onclick={() => goTo(i, true)}>
							{h.name}
						</button>
					</li>
				{/each}
			</ol>
			<span class="line" aria-hidden="true"><i></i></span>
		</nav>
	</div>
</div>

<style>
	/* ---------- still layout: the default, and what reduced motion keeps ---------- */
	.track {
		position: relative;
		background: var(--jr-night);
		color: var(--jr-chalk);
	}
	.hall {
		position: relative;
		display: grid;
		align-items: end;
		min-height: 100svh;
		overflow: hidden;
	}
	.still {
		position: absolute;
		inset: 0;
	}
	.still img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.hall::after {
		content: '';
		position: absolute;
		inset: 0;
		background:
			linear-gradient(90deg, rgb(13 15 17 / 0.78) 0%, rgb(13 15 17 / 0.5) 26%, rgb(13 15 17 / 0) 56%),
			linear-gradient(0deg, rgb(13 15 17 / 0.45) 0%, rgb(13 15 17 / 0) 38%),
			linear-gradient(180deg, rgb(13 15 17 / 0.72) 0, rgb(13 15 17 / 0) 170px);
	}
	.hall.bright::after {
		background: linear-gradient(90deg, rgb(241 240 234 / 0.975) 0%, rgb(241 240 234 / 0.965) 23%, rgb(241 240 234 / 0.6) 39%, rgb(241 240 234 / 0) 60%);
	}
	.words {
		position: relative;
		z-index: 5;
		box-sizing: border-box;
		width: min(100%, calc(var(--jr-gutter) + var(--jr-col)));
		padding: 0 0 clamp(44px, 9svh, 92px) var(--jr-gutter);
		outline: none;
	}
	.hall.bright .words {
		color: var(--jr-ink);
	}

	h1,
	h2 {
		margin: 0;
		font-weight: 420;
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	h1 {
		font-size: clamp(38px, 4vw, 60px);
		line-height: 1.04;
	}
	h2 {
		font-size: clamp(34px, 3.4vw, 50px);
		line-height: 1.06;
	}
	.body {
		margin: clamp(16px, 2.2svh, 24px) 0 0;
		max-width: 31em;
		font-size: clamp(16px, 1.18vw, 17.5px);
		line-height: 1.55;
		color: color-mix(in srgb, currentColor 86%, transparent);
		text-wrap: pretty;
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 28px;
		margin: clamp(22px, 3.4svh, 34px) 0 0;
	}
	.go {
		display: inline-flex;
		align-items: center;
		min-height: 46px;
		padding: 0 22px;
		border-radius: 2px;
		background: var(--jr-signal);
		color: var(--jr-ink);
		font-size: 15.5px;
		font-weight: 550;
		letter-spacing: -0.005em;
		text-decoration: none;
		transition: background-color 0.18s ease;
	}
	.go:hover {
		background: #ffd95a;
	}
	.more,
	.made a {
		color: inherit;
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: var(--jr-signal);
		text-decoration-thickness: 1.5px;
		text-underline-offset: 0.3em;
		transition: text-decoration-color 0.18s ease;
	}
	.more {
		font-size: 15.5px;
	}
	.more:hover,
	.made a:hover {
		text-decoration-color: currentColor;
	}
	.hall.bright .made a {
		text-decoration-color: #b98a00;
	}
	.hall.bright .made a:hover {
		text-decoration-color: currentColor;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--jr-signal);
		outline-offset: 4px;
	}
	.hall.bright a:focus-visible {
		outline-color: var(--jr-ink);
	}
	.made {
		display: grid;
		gap: 10px;
		margin: clamp(20px, 3svh, 30px) 0 0;
		padding: 0;
		list-style: none;
		font-size: 16px;
		line-height: 1.45;
	}
	.made li {
		display: grid;
		gap: 1px;
		justify-items: start;
	}
	.made a {
		font-size: 18px;
		letter-spacing: -0.01em;
	}
	.made span {
		color: color-mix(in srgb, currentColor 72%, transparent);
	}

	.walk,
	.grain,
	.shade,
	.crown,
	.veil,
	.rail {
		display: none;
	}

	/* ---------- the pinned stage ---------- */
	.track.live {
		height: calc(100svh * var(--len));
	}
	.live .stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		background: var(--jr-night);
		--walk: 0;
	}
	.live .hall {
		position: absolute;
		inset: 0;
		min-height: 0;
		overflow: visible;
		pointer-events: none;
	}
	.live .hall::after {
		content: none;
	}
	.live .still {
		opacity: 0;
	}
	.live .still.on {
		opacity: 1;
		transition: opacity 0.3s linear;
	}
	.live .words {
		pointer-events: auto;
		will-change: opacity, transform;
	}
	.live .hall:not(:first-child) .words {
		opacity: 0;
		visibility: hidden;
	}
	.live .walk {
		display: block;
		position: absolute;
		inset: 0;
		z-index: 1;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 0.35s linear;
	}
	.live .grain {
		display: block;
		position: absolute;
		inset: 0;
		z-index: 2;
		opacity: 0.11;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 1.1 -0.2'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E");
		background-size: 220px 220px;
		pointer-events: none;
	}
	.live .shade {
		display: block;
		position: absolute;
		inset: 0;
		z-index: 3;
		pointer-events: none;
	}
	.shade i {
		position: absolute;
		inset: 0;
		transition: opacity 0.45s ease;
	}
	.shade .n {
		background:
			linear-gradient(90deg, rgb(13 15 17 / 0.8) 0%, rgb(13 15 17 / 0.52) 25%, rgb(13 15 17 / 0) 55%),
			linear-gradient(0deg, rgb(13 15 17 / 0.4) 0%, rgb(13 15 17 / 0) 34%);
	}
	.shade .d {
		opacity: 0;
		background: linear-gradient(90deg, rgb(241 240 234 / 0.975) 0%, rgb(241 240 234 / 0.965) 23%, rgb(241 240 234 / 0.6) 39%, rgb(241 240 234 / 0) 60%);
	}
	/* The second hall's light is cold: its haze is too. */
	.stage.cool .shade .d {
		background: linear-gradient(90deg, rgb(231 235 238 / 0.975) 0%, rgb(231 235 238 / 0.965) 23%, rgb(231 235 238 / 0.6) 39%, rgb(231 235 238 / 0) 60%);
	}
	.stage.day .shade .n {
		opacity: 0;
	}
	.stage.day .shade .d {
		opacity: 1;
	}
	/* The dark hall's ceiling stays dark where the bar sits, so the skylight never swallows a link. */
	.live .crown {
		display: block;
		position: absolute;
		inset: 0 0 auto;
		z-index: 3;
		height: 170px;
		background: linear-gradient(180deg, rgb(13 15 17 / 0.72) 0, rgb(13 15 17 / 0) 100%);
		pointer-events: none;
		transition: opacity 0.35s ease;
	}
	.stage.day .crown {
		opacity: 0;
	}
	.live .veil {
		display: block;
		position: absolute;
		inset: 0;
		z-index: 4;
		opacity: 0;
		background: linear-gradient(0deg, var(--jr-paper) 0%, var(--jr-paper) 5%, rgb(241 240 234 / 0) 36%);
		pointer-events: none;
	}

	/* The rail: where you are in the building, and a way to walk straight to a hall. */
	.live .rail {
		display: flex;
		position: absolute;
		z-index: 6;
		top: 50%;
		right: var(--jr-gutter);
		gap: 16px;
		align-items: stretch;
		transform: translateY(-50%);
		color: var(--jr-chalk);
		transition: color 0.4s ease;
	}
	.stage.day .rail {
		color: var(--jr-ink);
	}
	.rail ol {
		display: grid;
		gap: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.rail button {
		display: block;
		width: 100%;
		height: 44px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		letter-spacing: 0.005em;
		text-align: right;
		opacity: 0.68;
		cursor: pointer;
		transition: opacity 0.2s ease;
	}
	.rail button:hover,
	.rail button[aria-current] {
		opacity: 1;
	}
	.rail .line {
		position: relative;
		width: 1px;
		margin: 22px 0;
		background: color-mix(in srgb, currentColor 34%, transparent);
	}
	.rail .line i {
		position: absolute;
		top: calc(var(--walk) * 100%);
		left: -1px;
		width: 3px;
		height: 22px;
		margin-top: -11px;
		background: var(--jr-signal);
	}
	.stage.day .rail .line i {
		background: var(--jr-ink);
	}

	/* ---------- phones and upright screens: the picture is a window at the top, the words stand on
	   solid ground ---------- */
	@media (max-width: 760px), (max-aspect-ratio: 1/1) {
		.hall {
			display: block;
			min-height: 0;
		}
		.hall::after {
			content: none;
		}
		.still {
			position: relative;
			display: block;
			aspect-ratio: 4 / 5;
		}
		.words {
			width: auto;
			padding: 26px var(--jr-gutter) 44px;
			background: var(--jr-night);
		}
		.hall.bright .words {
			background: var(--jr-paper);
		}
		h1 {
			font-size: clamp(30px, 8.6vw, 38px);
		}
		h2 {
			font-size: clamp(30px, 8.6vw, 38px);
		}
		.body {
			margin-top: 12px;
			font-size: 16px;
			line-height: 1.5;
		}
		.acts {
			margin-top: 20px;
		}
		.made {
			margin-top: 18px;
		}

		.live .stage {
			--view: min(66svh, calc(100svh - 330px));
			background: var(--jr-night);
			transition: background-color 0.5s ease;
		}
		.live .stage.day {
			background: var(--jr-paper);
		}
		.live .veil {
			display: none;
		}
		.live .still,
		.live .walk,
		.live .grain {
			position: absolute;
			inset: 0 0 auto;
			height: var(--view);
			aspect-ratio: auto;
		}
		.live .walk {
			width: 100%;
		}
		/* The window's lower edge sinks into the ground the words stand on. */
		.live .shade {
			inset: auto 0 calc(100% - var(--view) - 1px);
			height: calc(var(--view) * 0.3);
			opacity: 1 !important;
		}
		.shade .n {
			background: linear-gradient(0deg, var(--jr-night) 0%, rgb(16 18 20 / 0) 100%);
		}
		.shade .d,
		.stage.cool .shade .d {
			background: linear-gradient(0deg, var(--jr-paper) 0%, rgb(241 240 234 / 0) 100%);
		}
		.live .words {
			position: absolute;
			inset: var(--view) 0 0;
			padding: 6px var(--jr-gutter) 0;
			background: none;
		}
		.live .hall.bright .words {
			background: none;
		}
		.live .rail {
			top: calc(var(--view) - 1px);
			right: var(--jr-gutter);
			left: var(--jr-gutter);
			transform: none;
		}
		.rail ol {
			display: none;
		}
		.rail .line {
			width: auto;
			height: 1px;
			flex: 1;
			margin: 0;
		}
		.rail .line i {
			top: -1px;
			left: calc(var(--walk) * 100%);
			width: 28px;
			height: 3px;
			margin: 0 0 0 calc(var(--walk) * -28px);
		}
	}

</style>

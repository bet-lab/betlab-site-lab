<script lang="ts">
	// B4 — footage with measurement on it. One pinned stage: four locked-off cuts, three ruled lines
	// on the left that stay put while the picture under them changes, each rule running on into the
	// picture as a hairline that ends exactly on a thing. See notes/b4-footage.md.
	//
	// Two compositions share this markup. The server renders the still one (four pictures in a
	// column, every line drawn): it is what reduced motion and no-JS get. With motion allowed the
	// same sections stack into one pinned stage and `engine.ts` takes over.
	import { tick } from 'svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import type { Attachment } from 'svelte/attachments';
	import { lab, nav } from '#lib/content.js';
	import { EXIT_AT, LENGTH, TALL_QUERY, cuts, media, restingMarks } from './cuts.js';
	import { scrollTopFor, start, type Report } from './engine.js';
	import { leader, pathOf, plateRect, project, slotGrid, type Pt, type View } from './geometry.js';

	// The page ends on one way on. (Proposal copy: the lab's fields as its PI lists them.)
	const door = {
		name: 'Read the research',
		note: 'Thermal comfort, HVAC plant, renewable energy systems, grid interaction and model predictive control.'
	};

	/** True once the pinned stage has taken over (motion allowed, script running). */
	let { live = $bindable(false) }: { live?: boolean } = $props();
	let now = $state<Report>({ cut: 0, exit: false, foot: false, names: [null, null, null], ready: false });
	/** Furthest cut whose picture has been asked for (pinned stage only; the column lazy-loads). */
	let reach = $state(1);
	type Still = { paths: string[]; tips: Pt[]; names: (string | null)[] };
	let stills = $state<Still[]>(cuts.map((_, i) => ({ paths: [], tips: [], names: restingMarks(i, false).map((m) => m?.name ?? null) })));

	function drawStills(track: HTMLElement) {
		const sections = [...track.querySelectorAll<HTMLElement>('[data-cut]')];
		const tall = matchMedia(TALL_QUERY).matches;
		stills = cuts.map((cut, i) => {
			const box = sections[i].getBoundingClientRect();
			const view: View = { w: box.width, h: box.height, tall };
			const grid = slotGrid(view);
			if (i === 0) {
				track.style.setProperty('--rule-x', `${grid.x}px`);
				track.style.setProperty('--rule-y', `${grid.y0}px`);
				track.style.setProperty('--rule-pitch', `${grid.pitch}px`);
			}
			const rect = plateRect(view, cut, 0);
			const marks = restingMarks(i, tall);
			const paths: string[] = [];
			const tips: Pt[] = [];
			marks.forEach((mark, s) => {
				if (!mark) return;
				const tip = project(rect, cut, tall, mark);
				paths.push(pathOf(leader({ x: grid.x, y: grid.y0 + s * grid.pitch + 0.5 }, tip, grid.knee)));
				tips.push(tip);
			});
			return { paths, tips, names: marks.map((m) => m?.name ?? null) };
		});
	}

	const mount: Attachment<HTMLElement> = (track) => {
		const calm = matchMedia('(prefers-reduced-motion: reduce)');
		// The two compositions are built differently (pinned or not, clips or not): when the
		// preference flips while the page is open, load it again in the other one.
		const onPreference = () => location.reload();
		calm.addEventListener('change', onPreference);
		let stop: (() => void) | undefined;
		let gone = false;

		if (calm.matches) {
			const redraw = () => drawStills(track);
			const ro = new ResizeObserver(redraw);
			ro.observe(track);
			redraw();
			stop = () => ro.disconnect();
		} else {
			live = true;
			tick().then(() => {
				if (gone) return;
				stop = start(track, (r) => {
					now = r;
					if (r.cut + 1 > reach) reach = r.cut + 1;
				});
			});
		}
		return () => {
			gone = true;
			calm.removeEventListener('change', onPreference);
			stop?.();
		};
	};

	// The door reached by keyboard (or by the skip link) while the stage is still on an earlier
	// cut: bring the page to where it is.
	function showDoor(e: FocusEvent) {
		if (!live || now.exit) return;
		const track = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-track]');
		if (!track) return;
		scrollTo({ top: scrollTopFor(track, EXIT_AT + 0.2) });
	}

	// A footer link reached by keyboard before the footer has risen: go to the end of the page.
	function showFoot() {
		if (!live || now.foot) return;
		scrollTo({ top: document.documentElement.scrollHeight });
	}

	function roll(_node: Element, { dir = 1, duration = 300, delay = 0 } = {}) {
		return {
			duration,
			delay,
			css: (t: number, u: number) => `transform: translate3d(0, ${dir * u * 105}%, 0); opacity: ${t}`
		};
	}
</script>

{#snippet say(i: number)}
	{#if i === 0}
		<h1>{cuts[0].line}</h1>
		<p class="who">{lab.fullName}, {lab.university}</p>
	{:else}
		<h2>{cuts[i].line}</h2>
	{/if}
{/snippet}

<!-- The footer lives inside the last pinned screen (it rises at the very end), not after the
     stage: so the end of the page is a composed screen, and nothing pushes the way on up under
     the navigation or off the screen. In the still column it simply closes the column. -->
{#snippet foot(on: boolean)}
	<footer class="foot" class:on data-foot>
		<p class="foot-who">
			<span class="foot-mark"><Wordmark size="xs" label="betlab" /></span>
			{lab.fullName}, {lab.school}, {lab.university}, {lab.city}
		</p>
		<nav aria-label="Index">
			<ul>
				{#each nav as item (item.id)}
					<li><a href="#top" onfocus={showFoot}>{item.en}</a></li>
				{/each}
			</ul>
		</nav>
	</footer>
{/snippet}

{#snippet wayOn()}
	<a class="door" href="#top" data-door onfocus={showDoor}>
		<span class="door-name">{door.name}</span>
		<span class="door-note">{door.note}</span>
	</a>
{/snippet}

<div class="track" class:live style:--len={LENGTH} data-track {@attach mount}>
	<div class="stage" data-stage>
		{#each cuts as cut, i (cut.id)}
			<section class="cut" data-cut aria-label={cut.place}>
				<div
					class="plate"
					data-plate
					style:--ax-desk="{cut.desk.ax0 * 100}%"
					style:--ax-tall="{cut.tall.ax0 * 100}%"
					style:--ay-desk="{cut.desk.ay * 100}%"
					style:--ay-tall="{cut.tall.ay * 100}%"
					style:--ay-short="{(cut.tall.ayShort ?? cut.tall.ay) * 100}%"
				>
					{#if !live || i <= reach}
						<picture>
							<source media={TALL_QUERY} srcset={media(`${cut.id}-tall.webp`)} width="1364" height="2951" />
							<img
								src={media(`${cut.id}.webp`)}
								alt={cut.alt}
								width="2688"
								height="1520"
								loading={i === 0 || live ? 'eager' : 'lazy'}
								fetchpriority={i === 0 ? 'high' : 'auto'}
								decoding={i === 0 ? 'sync' : 'async'}
							/>
						</picture>
					{/if}
					{#if live}
						<div class="clip" style:--crop={cut.cropX / 1520}>
							<video
								muted
								loop
								playsinline
								disablepictureinpicture
								preload="none"
								tabindex="-1"
								aria-hidden="true"
								style:-webkit-mask-image="url({media(`${cut.id}-mask.png`)})"
								style:mask-image="url({media(`${cut.id}-mask.png`)})"
							>
								<source src={media(`${cut.id}.mp4`)} type="video/mp4" />
								<source src={media(`${cut.id}.webm`)} type="video/webm" />
							</video>
						</div>
					{/if}
				</div>
				<div class="shade" aria-hidden="true"></div>

				{#if !live}
					<svg class="leaders" aria-hidden="true">
						{#each stills[i].paths as d, s (s)}
							<path class="under" {d} />
							<path class="line" {d} />
							<circle class="dot" cx={stills[i].tips[s].x} cy={stills[i].tips[s].y} r="2.6" />
						{/each}
					</svg>
					<ul class="tags" aria-label="In this shot">
						{#each stills[i].names as name, s (s)}
							{#if name}<li class="tag" style:--i={s}><span>{name}</span></li>{/if}
						{/each}
					</ul>
					<div class="says"><div class="saying on">{@render say(i)}</div></div>
				{/if}
			</section>
		{/each}

		{#if live}
			<div class="shade" aria-hidden="true"></div>
			<svg class="leaders" aria-hidden="true">
				{#each [0, 1, 2] as s (s)}
					<path class="under" data-under />
					<path class="line" data-line />
					<circle class="ring" data-ring r="3" />
					<circle class="dot" data-dot r="2.6" />
				{/each}
			</svg>
			<ul class="tags" aria-label="In this shot">
				{#each now.names as name, s (s)}
					<li class="tag" style:--i={s}>
						{#key name}
							{#if name}<span in:roll|global={{ dir: 1, delay: 60 }} out:roll|global={{ dir: -1, duration: 220 }}>{name}</span>{/if}
						{/key}
					</li>
				{/each}
			</ul>
			<div class="says">
				{#each cuts as cut, i (cut.id)}
					<div class="saying" class:on={now.cut === i && !now.exit}>{@render say(i)}</div>
				{/each}
			</div>
			<div class="exit" class:on={now.exit} class:lifted={now.foot} id="research" data-exit>
				{@render wayOn()}
			</div>
			{@render foot(now.foot)}
			<p class="rail" aria-hidden="true">
				<span class="place">
					{#key now.cut}<span in:roll|global={{ dir: 1, delay: 260 }} out:roll|global={{ dir: -1, duration: 200 }}>{cuts[now.cut].place}</span>{/key}
				</span>
				<span class="ticks">
					{#each cuts as cut, i (cut.id)}<i class:on={now.cut === i}></i>{/each}
				</span>
			</p>
		{/if}
	</div>

	{#if !live}
		<div class="exit still on" id="research">
			{@render wayOn()}
		</div>
		{@render foot(true)}
	{/if}
</div>

<style>
	.track {
		position: relative;
		background: var(--ground);
	}
	.stage {
		position: relative;
	}

	/* ---- the still composition (server render, reduced motion, no JS) ---- */
	.cut {
		position: relative;
		height: 100vh;
		height: 100svh;
		min-height: 360px;
		overflow: hidden;
	}
	.plate {
		position: absolute;
		inset: 0;
		background: var(--ground);
	}
	.plate img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--ax-desk) var(--ay-desk);
	}
	@media (max-aspect-ratio: 9/10) {
		.plate img {
			object-position: var(--ax-tall) var(--ay-tall);
		}
	}
	@media (max-aspect-ratio: 9/10) and (max-height: 719px) {
		.plate img {
			object-position: var(--ax-tall) var(--ay-short);
		}
	}

	/* Darkens the edges the words live on: the bar at the top, the column on the left, the foot.
	   Plain gradients over the picture, no blur. */
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(to bottom, rgb(9 12 16 / 0.62), rgb(9 12 16 / 0) 24%),
			linear-gradient(to right, rgb(9 12 16 / 0.56), rgb(9 12 16 / 0.2) 30%, rgb(9 12 16 / 0) 52%),
			linear-gradient(to top, rgb(9 12 16 / 0.78), rgb(9 12 16 / 0.3) 26%, rgb(9 12 16 / 0) 46%);
	}

	.leaders {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.line {
		fill: none;
		stroke: var(--line);
		stroke-width: 1;
		stroke-linejoin: miter;
	}
	.under {
		fill: none;
		stroke: rgb(6 9 12 / 0.34);
		stroke-width: 3;
		stroke-linejoin: round;
	}
	.dot {
		fill: var(--line);
		stroke: rgb(6 9 12 / 0.4);
		stroke-width: 1;
		paint-order: stroke;
	}
	.ring {
		fill: none;
		stroke: var(--line);
		stroke-width: 1;
		opacity: 0;
	}

	/* Names sit on their rule, like lettering on a drawing. */
	.tags {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 0;
		list-style: none;
		pointer-events: none;
	}
	.tag {
		position: absolute;
		left: var(--rule-x, 72px);
		top: calc(var(--rule-y, 30%) + var(--i) * var(--rule-pitch, 46px) - 24px);
		display: grid;
		height: 20px;
		overflow: hidden;
		font-family: var(--tagface);
		font-stretch: 82%;
		font-weight: 500;
		font-size: 14px;
		line-height: 20px;
		letter-spacing: 0.012em;
		color: var(--text);
		white-space: nowrap;
	}
	.tag span {
		grid-area: 1 / 1;
		will-change: transform;
	}

	.says {
		position: absolute;
		left: var(--gutter);
		right: var(--gutter);
		bottom: clamp(44px, 9.4vh, 88px);
		display: grid;
		align-items: end;
		pointer-events: none;
	}
	.saying {
		grid-area: 1 / 1;
		max-width: 46rem;
		opacity: 0;
		transform: translate3d(0, 10px, 0);
		transition:
			opacity 0.22s ease,
			transform 0.22s ease;
	}
	.saying.on {
		opacity: 1;
		transform: none;
		transition:
			opacity 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) 0.42s,
			transform 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) 0.42s;
	}
	h1,
	h2 {
		margin: 0;
		font-weight: 400;
		color: var(--text);
		text-wrap: balance;
	}
	h1 {
		max-width: 16.5em;
		font-size: clamp(24px, min(3.35vw, 7.4vh), 50px);
		line-height: 1.08;
		letter-spacing: -0.024em;
	}
	h2 {
		max-width: 15em;
		font-size: clamp(22px, min(2.7vw, 6.4vh), 40px);
		line-height: 1.12;
		letter-spacing: -0.02em;
	}
	.who {
		margin: 18px 0 0;
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--text-2);
	}

	/* ---- the way on: one more ruled line, once the leaders have let go. The page opens on a
	   sentence at this size and closes on an action at the same size. ---- */
	.exit {
		position: absolute;
		left: var(--gutter);
		bottom: clamp(44px, 9.4vh, 88px);
		width: min(32rem, 100% - 2 * var(--gutter));
		display: grid;
		visibility: hidden;
		transition: transform 0.75s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.exit.on {
		visibility: visible;
	}
	/* the footer has risen under it: just clear of it (the lift is measured, see engine.ts) */
	.exit.lifted {
		transform: translate3d(0, calc(-1 * var(--foot-lift, 0px)), 0);
	}
	.door {
		position: relative;
		display: grid;
		gap: 12px;
		padding: 22px 0 0;
		color: var(--text);
		text-decoration: none;
		opacity: 0;
		transform: translate3d(0, 12px, 0);
	}
	.door::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 1px;
		background: var(--line);
		opacity: 0.72;
		transform: scaleX(0);
		transform-origin: 0 50%;
	}
	.exit.on .door {
		opacity: 1;
		transform: none;
		transition:
			opacity 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) 0.55s,
			transform 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) 0.55s;
	}
	.exit.on .door::before {
		transform: none;
		transition: transform 1s cubic-bezier(0.3, 0, 0.1, 1) 0.3s;
	}
	.door-name {
		font-size: clamp(24px, min(3.35vw, 7.4vh), 50px);
		line-height: 1.08;
		letter-spacing: -0.024em;
		text-decoration: underline transparent 1px;
		text-underline-offset: 0.16em;
		transition: text-decoration-color 0.2s ease;
	}
	.door-note {
		max-width: 30rem;
		font-size: 15px;
		line-height: 1.5;
		color: var(--text-2);
	}
	.door:hover .door-name {
		text-decoration-color: currentColor;
	}
	.door:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 6px;
	}

	.rail {
		position: absolute;
		right: var(--gutter);
		bottom: clamp(44px, 9.4vh, 88px);
		display: flex;
		align-items: center;
		gap: 14px;
		margin: 0;
		font-size: 13px;
		line-height: 18px;
		color: var(--text-2);
	}
	.place {
		display: grid;
		height: 18px;
		overflow: hidden;
		text-align: right;
	}
	.place span {
		grid-area: 1 / 1;
	}
	.ticks {
		display: flex;
		gap: 5px;
	}
	.ticks i {
		width: 14px;
		height: 1px;
		background: var(--text);
		opacity: 0.34;
		transition:
			width 0.5s cubic-bezier(0.2, 0.7, 0.2, 1),
			opacity 0.3s ease;
	}
	.ticks i.on {
		width: 34px;
		opacity: 1;
	}

	.exit.still {
		position: static;
		width: auto;
		max-width: 32rem;
		padding: 64px var(--gutter) 44px;
	}

	/* ---- the footer: one quiet ruled row at the foot of the last screen ---- */
	.foot {
		position: absolute;
		left: var(--gutter);
		right: var(--gutter);
		bottom: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 6px 40px;
		padding: 15px 0 19px;
		border-top: 1px solid var(--rule);
		font-size: 13px;
		line-height: 20px;
		color: var(--text-2);
		opacity: 0;
		transform: translate3d(0, 14px, 0);
		pointer-events: none;
		transition:
			opacity 0.3s ease,
			transform 0.3s ease;
	}
	.foot.on {
		opacity: 1;
		transform: none;
		pointer-events: auto;
		transition:
			opacity 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) 0.18s,
			transform 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) 0.18s;
	}
	.foot-who {
		margin: 0;
	}
	/* The wordmark sits on the baseline of the line of type it took the place of, in that line's box. */
	.foot-mark {
		margin-right: 12px;
		font-size: 15px;
		color: var(--text);
	}
	.foot-mark :global(svg) {
		display: inline-block;
		height: var(--wordmark-xs);
	}
	.foot ul {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 22px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.foot a {
		color: var(--text);
		text-decoration: underline transparent 1px;
		text-underline-offset: 4px;
		transition: text-decoration-color 0.2s ease;
	}
	.foot a:hover {
		text-decoration-color: currentColor;
	}
	.foot a:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 4px;
	}
	.track:not(.live) .foot {
		position: static;
		margin: 0 var(--gutter);
	}

	/* ---- the pinned stage (motion allowed) ---- */
	.track.live {
		height: calc((var(--len) + 1) * 100vh);
		height: calc((var(--len) + 1) * 100svh);
	}
	.live .stage {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
	}
	.live .cut {
		position: absolute;
		inset: 0;
		height: auto;
		min-height: 0;
		pointer-events: none;
	}
	.live .cut .shade {
		display: none;
	}
	.live .plate {
		inset: auto;
		left: 0;
		top: 0;
		transform-origin: 0 0;
		opacity: 0;
		visibility: hidden;
		backface-visibility: hidden;
	}
	.live .cut:first-child .plate {
		opacity: 1;
		visibility: visible;
	}
	.live .plate img {
		object-fit: fill;
	}
	/* The clip covers the plate; its mask lets it through only where the shot moves. On the
	   portrait plate the clip is the landscape shot's middle square, so it sits in that square and
	   fades at the top and bottom where the plate goes on without it. */
	.clip {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	.clip video {
		position: absolute;
		left: 0;
		top: 0;
		width: 100%;
		height: 100%;
		object-fit: fill;
		opacity: 0;
		transition: opacity 0.9s ease;
		/* the mask picture is set on the element itself: a relative url() handed over in a custom
		   property is resolved against this stylesheet, which the build moves away from the page */
		-webkit-mask-size: 100% 100%;
		mask-size: 100% 100%;
		-webkit-mask-repeat: no-repeat;
		mask-repeat: no-repeat;
	}
	@media (max-aspect-ratio: 9/10) {
		.clip {
			inset: 24.331% 0 auto;
			height: 46.222%;
			-webkit-mask-image: linear-gradient(to bottom, transparent, #000 8%, #000 92%, transparent);
			mask-image: linear-gradient(to bottom, transparent, #000 8%, #000 92%, transparent);
		}
		.clip video {
			left: calc(var(--crop) * -100%);
			width: 176.842%;
		}
	}
	.live .stage > .shade {
		z-index: 20;
	}
	.live .leaders,
	.live .tags,
	.live .says,
	.live .exit,
	.live .foot,
	.live .rail {
		z-index: 30;
	}

	@media (max-aspect-ratio: 9/10) {
		.shade {
			background:
				linear-gradient(to bottom, rgb(9 12 16 / 0.74), rgb(9 12 16 / 0.42) 20%, rgb(9 12 16 / 0) 34%),
				linear-gradient(to top, rgb(9 12 16 / 0.9), rgb(9 12 16 / 0.7) 22%, rgb(9 12 16 / 0) 48%);
		}
		.tag {
			left: auto;
			right: calc(100% - var(--rule-x, 100%));
			font-size: 13.5px;
			text-align: right;
		}
		.says,
		.exit {
			bottom: 52px;
		}
		h1 {
			font-size: clamp(26px, 7.6vw, 40px);
		}
		h2 {
			font-size: clamp(23px, 6.6vw, 34px);
		}
		.who {
			margin-top: 14px;
			font-size: 13.5px;
		}
		.door {
			gap: 10px;
			padding: 18px 0 0;
		}
		.door-name {
			font-size: clamp(26px, 7.6vw, 40px);
		}
		.door-note {
			font-size: 14px;
		}
		.rail {
			display: none;
		}
		.foot {
			display: grid;
			gap: 8px;
			padding: 13px 0 16px;
		}
		.foot ul {
			gap: 2px 16px;
		}
	}
	@media (max-height: 560px) and (min-aspect-ratio: 9/10) {
		.says,
		.exit {
			bottom: 40px;
		}
		.rail {
			display: none;
		}
		.who {
			margin-top: 8px;
			font-size: 13px;
		}
		.exit {
			width: min(25rem, 100% - 2 * var(--gutter));
		}
		.door {
			gap: 6px;
			padding: 12px 0 0;
		}
		.door-note {
			font-size: 13px;
		}
	}
	/* the lowest screens (a small phone held sideways): one line less of everything */
	@media (max-height: 400px) and (min-aspect-ratio: 9/10) {
		.says,
		.exit {
			bottom: 26px;
		}
		h1 {
			max-width: 24em;
			font-size: 21px;
			line-height: 1.14;
		}
		h2 {
			max-width: 24em;
			font-size: 20px;
		}
		.who {
			margin-top: 6px;
			font-size: 12.5px;
		}
		.tag {
			font-size: 13px;
		}
		.door-name {
			font-size: 22px;
		}
		.foot {
			padding: 10px 0 12px;
			font-size: 12.5px;
			line-height: 18px;
		}
	}
</style>

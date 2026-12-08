<script lang="ts">
	// The opening: the fields take the screen in turn, and the opening lines stand over them with
	// the name of the field that is on. It is the first entry of the stage's score (timeline.ts) and
	// a component of its own, so another opening can take its place.
	//
	// On the pinned stage it is only the lines: the stage shows the fields and runs the reel, says
	// which field is on through `name`, and fades the lines through `show` as the page is scrolled.
	// Laid out as a document it is a screen of its own: the first frame of each film, held on its
	// subject, one dissolving into the next behind the lines.
	import { EMAIL, FIELDS, HERO } from './content.js';
	import { smooth } from './grains.js';
	import { MEDIA } from './media.js';
	import { motion } from './motion.svelte.js';
	import { FOOTAGE, KEEP } from './scenes.js';
	import { reel } from './timeline.js';

	type Props = {
		/** The pictures behind the lines take turns (the document layout, where motion is welcome). */
		turns?: boolean;
	};
	let { turns = false }: Props = $props();

	const n = FIELDS.length;

	let root = $state<HTMLElement>();
	let nowEl = $state<HTMLElement>();
	const plateEls = $state<(HTMLImageElement | undefined)[]>([]);
	let gone = $state(false);
	/** The field named over the lines; none until the reel says one. */
	let said = $state(-1);

	/** How much of the lines shows, 0 to 1. */
	export function show(amount: number) {
		if (!root) return;
		root.style.opacity = amount >= 1 ? '' : amount.toFixed(3);
		root.style.visibility = amount > 0 ? '' : 'hidden';
		const away = amount <= 0.02;
		if (away !== gone) gone = away;
	}

	/** The field that is on, named over the lines, and how much of the name shows. */
	export function name(i: number, amount: number) {
		if (!nowEl) return;
		if (i !== said) said = i;
		nowEl.style.opacity = amount.toFixed(3);
	}

	// The document layout: the reel is this component's own. It runs while the opening is on screen.
	$effect(() => {
		const el = root;
		if (!el || !turns) return;
		const plates = FIELDS.map((_, i) => plateEls[i]);
		let clock = 0,
			last = 0,
			raf = 0,
			seen = false;
		const frame = (now: number) => {
			raf = seen ? requestAnimationFrame(frame) : 0;
			const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
			last = now;
			// Paused, the reel goes on to the end of a turn it is in, and until the name has come.
			const on = reel(clock, n);
			if (!motion.paused || on.t > 0 || on.v < 0.4) clock += dt;
			const at = reel(clock, n);
			plates.forEach((img, i) => {
				if (!img) return;
				// The one arriving comes up over the one on show, which stays whole under it.
				img.style.opacity = (i === at.k ? 1 : i === at.next ? smooth(0, 1, at.t) : 0).toFixed(3);
				img.style.zIndex = i === at.next ? '1' : '';
			});
			name(at.t < 0.5 ? at.k : at.next, at.t === 0 ? smooth(0, 0.4, at.v) : Math.abs(1 - 2 * at.t) ** 2);
		};
		const watch = new IntersectionObserver(
			([entry]) => {
				seen = entry.isIntersecting;
				if (!seen || raf) return;
				last = performance.now();
				raf = requestAnimationFrame(frame);
			},
			{ threshold: 0.35 }
		);
		watch.observe(el);
		return () => {
			watch.disconnect();
			cancelAnimationFrame(raf);
			for (const img of plates) if (img) img.style.opacity = img.style.zIndex = '';
			name(-1, 0);
		};
	});
</script>

<div class="opening" bind:this={root} inert={gone}>
	<div class="plates">
		{#each FIELDS as field, i (field.id)}
			{#if i === 0 || turns}
				<img
					class="bg"
					bind:this={plateEls[i]}
					src="{MEDIA}/{FOOTAGE[field.id]}.jpg"
					alt=""
					width="1920"
					height="1080"
					style:object-position={KEEP[field.id]}
					fetchpriority={i ? undefined : 'high'}
					decoding="async"
				/>
			{/if}
		{/each}
	</div>
	<div class="shade"></div>
	<div class="words">
		<p class="now" bind:this={nowEl} aria-hidden="true">{said < 0 ? '' : FIELDS[said].name}</p>
		<h1>{HERO.title}</h1>
		<p class="lead">{HERO.lead}</p>
		<p class="actions">
			<a class="primary" href="mailto:{EMAIL}">{HERO.primary}</a>
			<a class="plain" href="#fields">{HERO.secondary}</a>
		</p>
	</div>
</div>

<style>
	/* A screen of its own: the pictures, the lines at its foot. */
	.opening {
		position: relative;
		min-height: 100vh;
		min-height: 100svh;
		display: flex;
		align-items: flex-end;
		padding: calc(var(--bar) + 32px) var(--pad) clamp(36px, 7vh, 64px);
		overflow: hidden;
		background: #0a0d12;
	}
	/* A page opened far down its length is put there by the script, and says so before it is drawn
	   (+page.svelte). Until it has been put there the opening keeps out of sight. */
	:global(html.dw-far) .opening {
		visibility: hidden;
	}
	.plates {
		position: absolute;
		inset: 0;
	}
	.bg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
	}
	.bg:first-child {
		opacity: 1;
	}
	.shade {
		position: absolute;
		inset: 0;
		z-index: 2;
		background:
			linear-gradient(180deg, rgb(8 12 20 / 0.3) 0%, rgb(8 12 20 / 0.08) 30%, rgb(6 9 14 / 0.5) 58%, rgb(5 8 12 / 0.9) 100%);
	}
	.words {
		position: relative;
		z-index: 3;
		width: min(100%, 40rem);
	}
	/* The field that is on. Its line is kept whether or not a name stands in it, so the lines under
	   it do not move when the first name comes. */
	.now {
		margin: 0 0 14px;
		min-height: 1.5rem;
		font-size: 0.9375rem;
		line-height: 1.5rem;
		font-weight: 500;
		color: rgb(255 255 255 / 0.84);
		opacity: 0;
	}
	h1 {
		margin: 0;
		font-size: clamp(2.15rem, 8.4vw, 3.5rem);
		line-height: 1.04;
		letter-spacing: -0.024em;
		font-weight: 600;
		text-wrap: balance;
	}
	.lead {
		margin: 20px 0 0;
		max-width: 28em;
		font-size: 1.0625rem;
		line-height: 1.45;
		color: var(--text-2);
		text-wrap: pretty;
	}
	.actions {
		margin: 28px 0 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 26px;
	}
	.primary {
		display: inline-flex;
		align-items: center;
		min-height: 46px;
		padding: 0 22px 1px;
		border-radius: 999px;
		background: var(--text);
		color: var(--ground);
		font-size: 0.9375rem;
		line-height: 1.2;
		font-weight: 550;
		text-decoration: none;
		transition: background-color 0.18s ease;
	}
	.primary:hover {
		background: var(--warm);
	}
	.plain {
		padding: 10px 0;
		color: var(--text);
		font-size: 0.9375rem;
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: rgb(255 255 255 / 0.5);
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
		transition: text-decoration-color 0.18s ease;
	}
	.plain:hover {
		text-decoration-color: var(--text);
	}
	a:focus-visible {
		outline: 2px solid var(--warm);
		outline-offset: 4px;
		border-radius: 4px;
	}
	.primary:focus-visible {
		border-radius: 999px;
	}

	/* A wide screen, laid out as a document: the lines keep to the frame the fields are set on. */
	@media (min-width: 1120px) {
		.words {
			width: min(100%, 62rem);
		}
		.now {
			font-size: 1.0625rem;
		}
		h1 {
			font-size: clamp(3.5rem, 4.1vw, 4.125rem);
		}
		.lead {
			font-size: 1.25rem;
		}
	}

	/* The pinned stage. The stage asks this same question, word for word (Stage.svelte). */
	@media (min-width: 1120px) and (min-height: 630px) and (min-aspect-ratio: 6/5) and (prefers-reduced-motion: no-preference) and (scripting: enabled) {
		.opening {
			position: fixed;
			inset: 0;
			z-index: 5;
			min-height: 0;
			padding: 0;
			display: block;
			overflow: visible;
			background: none;
			container-type: size;
			pointer-events: none;
		}
		/* The stage is showing the fields, and shades them where the lines are. */
		.plates,
		.shade {
			display: none;
		}
		/* Set on the stage's own measure (1600 × 900, fitted into the screen), where each field's
		   name will stand. */
		.words {
			--u: min(100cqw / 1600, 100cqh / 900);
			position: absolute;
			left: calc((100cqw - 1600 * var(--u)) / 2 + 100 * var(--u));
			bottom: calc((100cqh - 900 * var(--u)) / 2 + 64 * var(--u));
			width: calc(900 * var(--u));
			pointer-events: auto;
		}
		.now {
			margin-bottom: calc(20 * var(--u));
			min-height: 0;
			height: calc(24 * var(--u));
			font-size: calc(18 * var(--u));
			line-height: calc(24 * var(--u));
			white-space: nowrap;
		}
		h1 {
			font-size: calc(64 * var(--u));
			line-height: 1.05;
			letter-spacing: -0.022em;
			text-wrap: wrap;
		}
		.lead {
			margin-top: calc(22 * var(--u));
			max-width: calc(600 * var(--u));
			font-size: max(1rem, calc(21 * var(--u)));
			line-height: 1.42;
			color: rgb(255 255 255 / 0.76);
			text-wrap: wrap;
		}
		.actions {
			margin-top: calc(30 * var(--u));
			gap: 12px calc(30 * var(--u));
		}
		.primary {
			min-height: max(44px, calc(48 * var(--u)));
			padding-inline: max(20px, calc(22 * var(--u)));
			font-size: max(0.9375rem, calc(16 * var(--u)));
		}
		.plain {
			font-size: max(0.9375rem, calc(16 * var(--u)));
		}
	}
</style>

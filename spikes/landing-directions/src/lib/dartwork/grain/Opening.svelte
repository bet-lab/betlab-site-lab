<script lang="ts">
	// The opening: the footage of the first field with nothing drawn on it yet, and the opening lines
	// over it. It is the first entry of the stage's score (timeline.ts) and a component of its own, so
	// another opening can take its place.
	//
	// On the pinned stage it is only the lines: the stage is already showing the footage, and fades
	// the lines through `show` as the first drawing gathers. Laid out as a document it is a screen of
	// its own, with the footage behind it.
	import { EMAIL, FIELDS, HERO } from './content.js';
	import { MEDIA } from './media.js';
	import { FOOTAGE } from './scenes.js';

	type Props = {
		/** The footage behind the lines plays (the document layout, where motion is welcome). */
		film?: boolean;
	};
	let { film = false }: Props = $props();

	const first = FIELDS[0];
	const footage = FOOTAGE[first.id];

	let root = $state<HTMLElement>();
	let video = $state<HTMLVideoElement>();
	let gone = $state(false);
	/** The script is running. Without it there is no film: a browser would show its controls. */
	let alive = $state(false);
	$effect(() => {
		alive = true;
	});

	/** How much of the lines shows, 0 to 1. */
	export function show(amount: number) {
		if (!root) return;
		root.style.opacity = amount >= 1 ? '' : amount.toFixed(3);
		root.style.visibility = amount > 0 ? '' : 'hidden';
		const away = amount <= 0.02;
		if (away !== gone) gone = away;
	}

	$effect(() => {
		const el = root;
		const v = video;
		if (!el || !v) return;
		if (!film) return void v.pause();
		// The footage runs while the opening is on screen.
		const watch = new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting) {
				v.preload = 'auto';
				v.play()?.catch(() => {});
			} else v.pause();
		});
		watch.observe(el);
		return () => {
			watch.disconnect();
			v.pause();
		};
	});
</script>

<div class="opening" bind:this={root} inert={gone}>
	<img class="bg" src="{MEDIA}/{footage}.jpg" alt={first.alt} width="1920" height="1080" fetchpriority="high" decoding="async" />
	{#if alive}
		<video
			class="bg"
			bind:this={video}
			src="{MEDIA}/{footage}.mp4"
			muted
			loop
			playsinline
			preload="none"
			aria-hidden="true"
			tabindex="-1"
			disablepictureinpicture
		></video>
	{/if}
	<div class="shade"></div>
	<div class="words">
		<h1>{HERO.title}</h1>
		<p class="lead">{HERO.lead}</p>
		<p class="actions">
			<a class="primary" href="mailto:{EMAIL}">{HERO.primary}</a>
			<a class="plain" href="#fields">{HERO.secondary}</a>
		</p>
	</div>
</div>

<style>
	/* A screen of its own: the footage, the lines at its foot. */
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
	.bg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		/* The edge of the framework, with the dark ground beside it. */
		object-position: 34% 50%;
	}
	.shade {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(180deg, rgb(8 12 20 / 0.3) 0%, rgb(8 12 20 / 0.08) 30%, rgb(6 9 14 / 0.5) 58%, rgb(5 8 12 / 0.9) 100%);
	}
	.words {
		position: relative;
		width: min(100%, 40rem);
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
		display: inline-block;
		padding: 13px 22px 14px;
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
			z-index: 4;
			min-height: 0;
			padding: 0;
			display: block;
			overflow: visible;
			background: none;
			container-type: size;
			pointer-events: none;
		}
		.bg {
			display: none;
		}
		/* The lines stand on the footage itself: it is darkened only where they are. */
		.shade {
			background: radial-gradient(ellipse 92% 88% at 0% 100%, rgb(6 9 14 / 0.9) 0%, rgb(6 9 14 / 0.74) 34%, rgb(6 9 14 / 0.3) 68%, rgb(6 9 14 / 0) 100%);
		}
		/* Set on the stage's own measure (1600 × 900, fitted into the screen), where the field's
		   name will stand. */
		.words {
			--u: min(100cqw / 1600, 100cqh / 900);
			position: absolute;
			left: calc((100cqw - 1600 * var(--u)) / 2 + 100 * var(--u));
			bottom: calc((100cqh - 900 * var(--u)) / 2 + 58 * var(--u));
			width: calc(1080 * var(--u));
			pointer-events: auto;
		}
		h1 {
			font-size: calc(66 * var(--u));
			line-height: 1.03;
			letter-spacing: -0.026em;
		}
		.lead {
			margin-top: calc(24 * var(--u));
			font-size: max(1rem, calc(22 * var(--u)));
		}
		.actions {
			margin-top: calc(34 * var(--u));
		}
	}
</style>

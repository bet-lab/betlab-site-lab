<script lang="ts">
	// The first screen: the whole critique wall seen from a step back. On the left the cover sheet — what the
	// programme is, and the five parts of the wall — and under it a strip of tracing paper with the aim the
	// landing ends on. On the right what the two majors pin up side by side: a measured elevation and a
	// thermal print of an old building, a section detail of its new wall, the material samples, an energy
	// study and a model of the plan. Each is a door to the part of the wall it belongs to.
	//
	// The reader looks at the wall: a pointer turns it a degree or two and the pinned sheets, standing off
	// it by different amounts, shift against one another, under the lamp that follows the pointer. Scrolling
	// down walks closer to the wall.
	import Lines from '../../walk/Lines.svelte';
	import { ABOUT } from '../../about/facts.js';
	import Pinned from './Pinned.svelte';
	import { HERO, THINGS, ZONES, nb, type Thing, type ZoneId } from './copy.js';

	let { names, shown }: { names: Record<ZoneId, string>; shown: ZoneId[] } = $props();

	/** the things on the wall, the part each opens, how far each stands off the wall and its turn */
	const ON: { thing: Thing; zone: ZoneId; d: number; r: number; fix: 'pin' | 'tape'; lamp?: boolean }[] = [
		{ thing: 'survey', zone: 'teach', d: 0.35, r: -1.6, fix: 'tape' },
		{ thing: 'thermal', zone: 'why', d: 0.7, r: 2.1, fix: 'pin', lamp: true },
		{ thing: 'detail', zone: 'teach', d: 0.9, r: 3.2, fix: 'tape' },
		{ thing: 'samples', zone: 'teach', d: 0.55, r: -2.4, fix: 'pin' },
		{ thing: 'model', zone: 'teach', d: 1, r: -1.1, fix: 'pin' },
		{ thing: 'analysis', zone: 'teach', d: 0.45, r: 2.6, fix: 'tape' }
	];
	const noOf = (z: ZoneId) => ZONES.find((x) => x.id === z)!.no;

	let hero = $state<HTMLElement>();
	let mx = $state(0);
	let my = $state(0);
	let near = $state(0);

	$effect(() => {
		if (!hero) return;
		const still = matchMedia('(prefers-reduced-motion: reduce)');
		const fine = matchMedia('(hover: hover) and (pointer: fine)');
		let frame = 0;
		let to = { x: 0, y: 0 };
		const move = (e: PointerEvent) => {
			if (still.matches || !fine.matches || !hero) return;
			const r = hero.getBoundingClientRect();
			to = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
			if (!frame)
				frame = requestAnimationFrame(() => {
					frame = 0;
					mx = to.x;
					my = to.y;
				});
		};
		const leave = () => {
			mx = 0;
			my = 0;
		};
		const scroll = () => {
			if (still.matches || !hero) return;
			const h = hero.offsetHeight;
			near = Math.min(1, Math.max(0, scrollY / h));
		};
		hero.addEventListener('pointermove', move);
		hero.addEventListener('pointerleave', leave);
		addEventListener('scroll', scroll, { passive: true });
		scroll();
		return () => {
			cancelAnimationFrame(frame);
			hero?.removeEventListener('pointermove', move);
			hero?.removeEventListener('pointerleave', leave);
			removeEventListener('scroll', scroll);
		};
	});
</script>

<section
	class="hero"
	aria-labelledby="hero-title"
	bind:this={hero}
	style:--mx={mx.toFixed(3)}
	style:--my={my.toFixed(3)}
	style:--near={near.toFixed(3)}
>
	<div class="light" aria-hidden="true"></div>
	<div class="stage">
		<div class="cover sheet trace">
			<span class="tape tl"></span><span class="tape tr"></span>
			<p class="crumb">{HERO.part}</p>
			<h1 id="hero-title">{ABOUT.title.d.join(' ')}</h1>
			<svg class="pencil" viewBox="0 0 320 10" preserveAspectRatio="none" aria-hidden="true">
				<path d="M1 6.2 C 60 4.6, 120 5.8, 180 4.9 S 280 5.6, 319 4.4" pathLength="1" />
			</svg>
			<p class="lead">{nb(ABOUT.lead)}</p>
			<nav class="contents" aria-label={HERO.contents}>
				<ol>
					{#each ZONES.filter((z) => shown.includes(z.id)) as z (z.id)}
						<li><a href="#{z.id}"><span class="n">{z.no}</span>{names[z.id]}</a></li>
					{/each}
				</ol>
			</nav>
		</div>

		<div class="vision sheet trace">
			<span class="pin lamp top"></span>
			<p class="label">{ABOUT.vision.head}</p>
			<p class="motto"><Lines lines={ABOUT.vision.title} /></p>
		</div>

		{#each ON as o (o.thing)}
			<a
				class="slot s-{o.thing}"
				href="#{o.zone}"
				style:--d={o.d}
				style:--r="{o.r}deg"
				aria-label="{THINGS[o.thing].tag} · {names[o.zone]}"
			>
				<Pinned thing={o.thing} fix={o.fix} lamp={o.lamp} label={noOf(o.zone)} eager decorative />
			</a>
		{/each}
	</div>
</section>

<style>
	.hero {
		--mx: 0;
		--my: 0;
		--near: 0;
		position: relative;
		padding-top: var(--head-h);
		overflow: hidden;
		isolation: isolate;
	}
	/* the room is dark; a lamp off the top left warms the wall, and a second, softer one follows the eye */
	.light {
		position: absolute;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		background:
			radial-gradient(circle at 8% 0%, rgb(226 164 110 / 0.2), transparent 42%),
			radial-gradient(
				46vmax circle at calc(50% + var(--mx) * 38%) calc(46% + var(--my) * 34%),
				rgb(255 222 186 / 0.09),
				transparent 70%
			),
			radial-gradient(ellipse at 50% 40%, transparent 55%, rgb(6 10 16 / 0.55) 100%);
		transition: opacity 400ms ease;
		opacity: calc(1 - var(--near) * 0.5);
	}
	.stage {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		max-width: var(--max);
		margin: 0 auto;
		height: clamp(700px, calc(100svh - var(--head-h)), 980px);
		transform: perspective(1800px) rotateY(calc(var(--mx) * 1.4deg)) rotateX(calc(var(--my) * -1deg));
		scale: calc(1 + var(--near) * 0.05);
		transform-origin: 50% 30%;
		transition: transform 500ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}

	/* the cover sheet */
	.cover {
		position: absolute;
		left: var(--pad);
		top: 8%;
		width: min(39%, 560px);
		box-sizing: border-box;
		padding: clamp(28px, 3vw, 44px) clamp(28px, 3vw, 44px) clamp(24px, 2.6vw, 36px);
		rotate: -0.6deg;
		z-index: 4;
	}
	.crumb {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		margin-bottom: 10px;
	}
	h1 {
		font-size: var(--fs-hero);
		color: var(--paper-ink);
	}
	.pencil {
		display: block;
		width: min(240px, 60%);
		height: 10px;
		margin: 18px 0 20px;
		overflow: visible;
	}
	.pencil path {
		fill: none;
		stroke: var(--lamp-deep);
		stroke-width: 1.3;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: draw 900ms cubic-bezier(0.4, 0.1, 0.2, 1) 200ms forwards;
	}
	@keyframes draw {
		to {
			stroke-dashoffset: 0;
		}
	}
	.lead {
		color: var(--paper-ink-2);
	}
	.contents {
		margin-top: clamp(20px, 2.4vw, 32px);
		padding-top: 14px;
		border-top: 1px solid var(--paper-rule);
	}
	.contents ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 20px;
	}
	.contents a {
		display: flex;
		gap: 10px;
		align-items: baseline;
		padding: 5px 0;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
		text-decoration: underline;
		text-decoration-color: transparent;
		text-underline-offset: 0.3em;
		transition: text-decoration-color 160ms ease;
	}
	.contents a:hover {
		text-decoration-color: var(--lamp-deep);
	}
	.contents .n {
		color: var(--lamp-deep);
		font-variant-numeric: tabular-nums;
		font-size: var(--fs-tiny);
	}

	/* the strip with the aim */
	.vision {
		position: absolute;
		left: 13%;
		top: 66%;
		width: min(34%, 480px);
		box-sizing: border-box;
		padding: 34px clamp(24px, 2.6vw, 36px) 26px;
		rotate: 0.9deg;
		z-index: 5;
	}
	.label {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
		margin-bottom: 8px;
	}
	.motto {
		font-size: var(--fs-head);
		line-height: 1.36;
		letter-spacing: var(--ls-head);
		color: var(--paper-ink);
	}

	/* the things: each placed on the stage, turned, and shifted by the pointer as far as it stands off the wall */
	.slot {
		--d: 0.5;
		--r: 0deg;
		position: absolute;
		display: block;
		color: inherit;
		transform: translate3d(calc(var(--mx) * var(--d) * -16px), calc(var(--my) * var(--d) * -11px), 0) rotate(var(--r));
		transition:
			transform 600ms cubic-bezier(0.2, 0.7, 0.2, 1),
			scale 240ms ease;
		will-change: transform;
	}
	.slot:hover,
	.slot:focus-visible {
		scale: 1.025;
		z-index: 6;
	}
	.slot:focus-visible {
		outline-offset: 6px;
	}
	.s-survey {
		left: 43%;
		top: 6%;
		width: 27%;
		z-index: 1;
	}
	.s-thermal {
		left: 66%;
		top: 4%;
		width: 30%;
		z-index: 2;
	}
	.s-detail {
		left: 49%;
		top: 40%;
		width: 15%;
		z-index: 3;
	}
	.s-samples {
		left: 78%;
		top: 40%;
		width: 19%;
		z-index: 2;
	}
	.s-model {
		left: 57%;
		top: 63%;
		width: 20.5%;
		z-index: 4;
	}
	.s-analysis {
		left: 84%;
		top: 66%;
		width: 13%;
		z-index: 3;
	}

	@media (max-width: 1180px) {
		.cover {
			width: 46%;
		}
		.vision {
			left: 9%;
			top: 70%;
			width: 42%;
		}
		/* fewer things, laid so that no tag is covered by its neighbour */
		.s-survey {
			left: 53%;
			top: 4%;
			width: 33%;
		}
		.s-thermal {
			left: 62%;
			top: 36%;
			width: 35%;
			z-index: 4;
		}
		.s-detail {
			left: 50%;
			top: 40%;
			width: 15%;
			z-index: 3;
		}
		.s-model {
			left: 64%;
			top: 70%;
			width: 26%;
			z-index: 4;
		}
		.s-samples,
		.s-analysis {
			display: none;
		}
	}
	@media (max-width: 960px) {
		.cover {
			width: 50%;
			top: 6%;
		}
		.vision {
			left: var(--pad);
			top: 74%;
			width: 46%;
		}
	}

	/* the phone: the sheets taken off the wall and laid one after another, the cover first */
	@media (max-width: 720px) {
		.stage {
			height: auto;
			transform: none;
			scale: none;
			display: grid;
			grid-template-columns: repeat(12, minmax(0, 1fr));
			padding: 28px var(--pad) 56px;
		}
		.cover,
		.vision,
		.slot {
			position: relative;
			left: auto;
			top: auto;
			width: auto;
		}
		.cover {
			grid-column: 1 / -1;
			padding: 30px 24px 22px;
		}
		.contents ol {
			grid-template-columns: minmax(0, 1fr);
		}
		.s-thermal {
			display: block;
			grid-column: 3 / -1;
			margin-top: -10px;
			z-index: 5;
		}
		.vision {
			grid-column: 1 / 12;
			margin-top: -18px;
			padding: 28px 22px 22px;
			z-index: 6;
		}
		.s-detail {
			display: block;
			grid-column: 1 / 6;
			margin-top: 10px;
		}
		.s-model {
			display: block;
			grid-column: 5 / -1;
			margin-top: 56px;
			z-index: 4;
		}
		.s-survey,
		.s-samples,
		.s-analysis {
			display: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pencil path {
			animation: none;
			stroke-dashoffset: 0;
		}
		.stage,
		.slot {
			transition: none;
		}
	}
</style>

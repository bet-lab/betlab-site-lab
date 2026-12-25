<script lang="ts">
	// Where Contact leads: the two ways to write to the lab, each a door of the lab's lit hall (porch/Scene.svelte draws it
	// behind this page), and how to reach the lab otherwise. The menu of a narrow window and the foot of every page open it;
	// the head line of a wide window offers the same two in its panel.
	import { ways, type Way } from '#lib/site/copy.js';
	import Address from '../Address.svelte';
	import { getSite } from '../context.js';
	import { say } from '../copy.js';
	import { getPorch } from '../porch/ask.svelte.js';
	import Far from '../porch/Far.svelte';
	import { thin } from '../porch/thin.js';
	import Short from '../Short.svelte';

	const site = getSite();
	const lang = $derived(site.lang);
	const porch = getPorch();

	const ask = (id: Way['id'] | null) => (porch.asked = id);
	$effect(() => () => ask(null));
</script>

<svelte:head>
	<title>Contact · betlab</title>
</svelte:head>

<section class="stage" data-sky="night" data-e1v4-under>
	<div class="say" {@attach thin}>
		<h1 class="h-page" lang="en">Contact</h1>
		<p class="lead"><Short text={say.contactLead[lang]} /></p>
	</div>
	<ul onpointerleave={(e) => e.pointerType === 'mouse' && ask(null)} onfocusout={(e) => !(e.currentTarget as Element).contains(e.relatedTarget as Node) && ask(null)}>
		{#each ways as w (w.id)}
			<li class={w.id} class:lit={porch.asked === w.id} {@attach thin}>
				<a
					href={site.to(w.path)}
					onpointerenter={(e) => e.pointerType === 'mouse' && ask(w.id)}
					onpointerleave={(e) => e.pointerType === 'mouse' && ask(null)}
					onfocus={(e) => e.currentTarget.matches(':focus-visible') && ask(w.id)}
				>
					<span class="view" data-porch={w.id}><Far gone={porch.shown} /></span>
					<strong lang="en">{w.name}</strong>
					<span class="what"><Short text={w.about[lang]} /></span>
				</a>
			</li>
		{/each}
	</ul>
	<div class="address" {@attach thin}><Address /></div>
</section>

<style>
	/* laid by the picture's own measures: --x, --u and --foot (porch/Frame.svelte) */
	.stage {
		container-type: size;
		position: relative;
		height: var(--stage);
	}
	.say {
		position: absolute;
		inset: var(--title-top) var(--pad) auto;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 6px clamp(28px, 3vw, 52px);
	}
	.lead {
		color: var(--soft);
	}
	/* a way: from its door's lintel down to its name, which stands beside the light that comes out of the door */
	li {
		--door: 177.3;
		--beside: calc(46.2 * var(--u) + 6px);
		position: absolute;
		top: calc(var(--foot) - 92.6 * var(--u));
		left: calc((var(--door) - var(--x)) * var(--u));
		width: max-content;
		max-width: min(var(--beside) + 345px, 100cqw - (var(--door) - var(--x)) * var(--u) - 20px);
	}
	.collaboration {
		--door: 546.8;
	}
	strong,
	.what {
		margin-left: var(--beside);
	}
	a {
		display: grid;
		gap: 5px;
	}
	.view {
		display: block;
		width: calc(42.2 * var(--u));
		height: calc(92.6 * var(--u) + 26px);
	}
	@media (min-width: 700.02px) {
		.view > :global(.far) {
			display: none;
		}
	}
	strong {
		justify-self: start;
		font-family: var(--display);
		font-size: clamp(22px, 2vw, 31px);
		line-height: 1.2;
		font-weight: 400;
		letter-spacing: -0.018em;
		text-decoration: underline;
		text-decoration-color: var(--ink-3);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.26em;
		transition:
			color 0.25s,
			text-decoration-color 0.25s;
	}
	.what {
		margin-top: 5px;
		font-size: 15.5px;
		line-height: 1.5;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	/* (the keyboard's ring goes round the name, not round the door and all) */
	a:focus-visible {
		outline: 0;
	}
	a:focus-visible strong {
		outline: 2px solid var(--amber);
		outline-offset: 5px;
	}
	.lit strong,
	a:active strong {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	@media (hover: hover) {
		a:hover strong {
			color: var(--amber);
			text-decoration-color: var(--amber);
		}
	}
	.address {
		position: absolute;
		inset: auto var(--pad) clamp(18px, 3cqh, 30px);
	}
	.address :global(.reach) {
		display: grid;
		/* (from the page's own edge; the second part starts where the first way's name does) */
		grid-template-columns: minmax(max-content, calc((223.5 - var(--x)) * var(--u) + 6px - var(--pad))) minmax(max-content, calc(92.37 * var(--u))) minmax(0, 1fr);
	}
	.address :global(.reach div) {
		padding: 0 28px 0 0;
		border: 0;
	}
	.address :global(.reach div:last-child) {
		padding: 0;
	}
	/* a window with no room for that: the name stands under its door */
	@media (max-width: 1180px) {
		li {
			--beside: 0px;
		}
		.address :global(.reach) {
			grid-template-columns: repeat(2, minmax(max-content, calc(92.37 * var(--u)))) minmax(0, 1fr);
		}
	}
	/* a phone: one door over the other, each over its name (the picture is drawn into `.view`) */
	@media (max-width: 700px) {
		.stage {
			container-type: normal;
			height: auto;
			/* what the two doors have between them of the first window: all that the words leave */
			--doors: 100svh - 398px;
			--tall: clamp(138px, (var(--doors)) * 0.67 - 40px, 320px);
			padding: var(--title-top) var(--pad) 44px;
		}
		.say {
			position: static;
			display: grid;
			gap: 8px;
		}
		ul {
			display: grid;
			gap: 24px;
		}
		li {
			position: static;
			width: auto;
			max-width: none;
		}
		.view {
			width: calc(100% + 2 * var(--pad));
			height: clamp(128px, (var(--doors)) * 0.33 + 40px, 240px);
			margin-inline: calc(-1 * var(--pad));
			/* (the hall before its picture is in: as view.ts `band` lays it) */
			--k: max((var(--tall) - 26px) / 240, 100vw / 478);
			--foot: 100% - 26px;
			--at: 100%;
			--px: 694;
			position: relative;
			overflow: hidden;
			mask-image: linear-gradient(transparent, #000 34px, #000 calc(100% - 22px), transparent);
		}
		.students .view {
			--at: 0px;
			--px: 62;
			height: var(--tall);
		}
		strong {
			font-size: 25px;
		}
		.address {
			position: static;
			margin-top: 46px;
		}
		.address :global(.reach) {
			display: block;
		}
		.address :global(.reach div + div) {
			margin-top: 18px;
		}
	}
</style>

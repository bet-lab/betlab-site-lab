<script lang="ts">
	// A row of research-area cards that scrolls sideways and snaps card by card. It takes as many
	// areas as there are: nothing in it depends on the count. The two buttons step one card and go
	// quiet at the ends; the marks under the row show where it stands.
	import type { Attachment } from 'svelte/attachments';
	import TopicArt from './TopicArt.svelte';
	import { getSite } from './context.js';
	import { t } from './copy.js';
	import type { Topic } from './topics.js';

	let {
		heading,
		items,
		shape = 'tall'
	}: {
		heading: string;
		items: Topic[];
		/** `tall` for the landing's row, `wide` for the row at the end of an area's page. */
		shape?: 'tall' | 'wide';
	} = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	let atStart = $state(true);
	let atEnd = $state(false);
	let at = $state(0);
	let step = (_by: number) => {};

	const track: Attachment<HTMLElement> = (node) => {
		// Only the two buttons glide, and not for a reader who asked for less motion. Scrolling that
		// follows the keyboard's focus stays immediate, so the focused card is in view at once.
		const calm = matchMedia('(prefers-reduced-motion: reduce)');
		const stride = () => {
			const first = node.querySelector<HTMLElement>('.card');
			return first ? first.getBoundingClientRect().width + parseFloat(getComputedStyle(node).columnGap || '20') : 1;
		};
		const sync = () => {
			atStart = node.scrollLeft < 4;
			atEnd = node.scrollLeft > node.scrollWidth - node.clientWidth - 4;
			at = atEnd && !atStart ? items.length - 1 : Math.round(node.scrollLeft / stride());
		};
		step = (by) => node.scrollBy({ left: by * stride(), behavior: calm.matches ? 'auto' : 'smooth' });
		node.addEventListener('scroll', sync, { passive: true });
		addEventListener('resize', sync);
		sync();
		return () => {
			node.removeEventListener('scroll', sync);
			removeEventListener('resize', sync);
		};
	};
</script>

<section class="row {shape}">
	<div class="wrap sec-head">
		<h2 class="h-sec">{heading}</h2>
		<div class="steps">
			<button type="button" aria-label={t.previous[lang]} disabled={atStart} onclick={() => step(-1)}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6" /></svg>
			</button>
			<button type="button" aria-label={t.next[lang]} disabled={atEnd} onclick={() => step(1)}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6" /></svg>
			</button>
		</div>
	</div>
	<div class="track" {@attach track}>
		{#each items as topic (topic.id)}
			<a class="card" href={site.to(`research/${topic.slug}/`)} style:--h={topic.hue}>
				<span class="art"><TopicArt id={topic.id} /></span>
				<span class="txt">
					<strong lang="en">{topic.name}</strong>
					<em>{topic.about[lang]}</em>
				</span>
			</a>
		{/each}
	</div>
	<div class="wrap">
		<div class="marks" aria-hidden="true">
			{#each items as topic, i (topic.id)}<i class:on={i === at}></i>{/each}
		</div>
	</div>
</section>

<style>
	.steps {
		display: flex;
		gap: 8px;
	}
	.steps button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: 999px;
		background: var(--soft);
		cursor: pointer;
		transition:
			background 0.18s var(--ease),
			color 0.18s var(--ease);
	}
	.steps button:hover:not(:disabled) {
		background: #e6e8ec;
	}
	.steps button:disabled {
		color: #a4aab4;
		cursor: default;
	}
	.steps svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.75;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.track {
		display: flex;
		gap: 20px;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scroll-padding-inline: var(--edge);
		padding-inline: var(--edge);
		scrollbar-width: none;
	}
	.track::-webkit-scrollbar {
		display: none;
	}
	.card {
		position: relative;
		flex: none;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		scroll-snap-align: start;
		overflow: hidden;
		border-radius: 18px;
		padding: 26px;
		color: #fff;
		background: hsl(var(--h) 44% 13%);
		box-shadow: inset 0 0 0 1px hsl(var(--h) 40% 20%);
		transition: background 0.3s var(--ease);
	}
	.card:hover,
	.card:focus-visible {
		background: hsl(var(--h) 48% 17%);
	}
	.tall .card {
		width: min(348px, 78vw);
		height: 452px;
	}
	.wide .card {
		width: min(392px, 82vw);
		height: 268px;
	}
	.art {
		position: absolute;
		color: hsl(var(--h) 88% 82%);
		transition: transform 0.5s var(--ease);
	}
	.tall .art {
		left: 30px;
		right: 30px;
		top: 30px;
		aspect-ratio: 1;
	}
	.wide .art {
		right: 22px;
		top: 22px;
		width: 132px;
		height: 132px;
	}
	.card:hover .art,
	.card:focus-visible .art {
		transform: scale(1.035);
	}
	.txt {
		position: relative;
	}
	.txt strong {
		display: block;
		max-width: 11em;
		font-size: 24px;
		line-height: 1.16;
		font-weight: 560;
		letter-spacing: -0.016em;
		text-wrap: balance;
	}
	.txt em {
		display: block;
		margin-top: 9px;
		font-style: normal;
		font-size: 15px;
		line-height: 1.42;
		color: rgb(255 255 255 / 0.74);
		text-wrap: pretty;
	}
	.marks {
		display: flex;
		width: fit-content;
		gap: 6px;
		margin-top: 24px;
	}
	.marks i {
		width: 28px;
		height: 3px;
		border-radius: 2px;
		background: #d3d7dd;
		transition: background 0.2s var(--ease);
	}
	.marks i.on {
		background: var(--ink);
	}
</style>

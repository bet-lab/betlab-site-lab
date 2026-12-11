<script lang="ts">
	// Under the film, still on the pencil-grey ground: what the programme is, the one door to the
	// course, and the five places again, small, in a row — each shown as design answered it; a press
	// goes back up to the place's first cut.
	import Lines from './Lines.svelte';
	import { ABOUT, FIELDS } from './copy.js';
	import { TALL, still } from './media.js';
	import { FIELD_AT } from './timeline.js';
	import { back } from './view.svelte.js';

	const two = (n: number) => String(n + 1).padStart(2, '0');

	function revisit(event: MouseEvent, field: number) {
		if (!back.to) return;
		event.preventDefault();
		back.to(field);
	}
</script>

<section class="about" id="about" aria-labelledby="about-title">
	<div class="head">
		<h2 id="about-title"><Lines lines={ABOUT.title} /></h2>
		<div class="body">
			{#each ABOUT.body as p (p)}<p>{p}</p>{/each}
			<a class="door under" href={ABOUT.door.href}>{ABOUT.door.label}</a>
		</div>
	</div>
	<nav class="strip" aria-label={ABOUT.stripLabel}>
		<ol>
			{#each FIELDS as f, k (f.name)}
				<li>
					<a href="#field-{k}" onclick={(e) => revisit(e, k)}>
						<span class="pic"
							><img src={still(TALL, FIELD_AT[k] + 1)} alt="" loading="lazy" decoding="async" width="864" height="1080" /></span
						>
						<span class="cap">
							<span class="no">{two(k)}</span>
							<span class="name">{f.name}</span>
						</span>
						<span class="where">{f.place}</span>
					</a>
				</li>
			{/each}
		</ol>
	</nav>
</section>

<style>
	.about {
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(80px, 10vw, 144px) var(--pad) clamp(72px, 9vw, 120px);
	}
	.head {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: clamp(32px, 5vw, 96px);
		align-items: start;
	}
	h2 {
		font-size: var(--fs-head);
	}
	h2 :global(.ln) {
		white-space: nowrap;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 18px;
		max-width: 36em;
		color: var(--ink-2);
	}
	.door {
		align-self: flex-start;
		margin-top: 10px;
		padding: 6px 0;
		color: var(--ink);
		font-weight: var(--fw-ui);
		text-decoration-color: rgb(224 164 108 / 0.7);
	}
	.strip {
		margin-top: clamp(56px, 7vw, 96px);
	}
	ol {
		list-style: none;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: clamp(10px, 1.4vw, 20px);
	}
	a {
		display: block;
		text-decoration: none;
	}
	.pic {
		display: block;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background: var(--ground-2);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition:
			transform 600ms cubic-bezier(0.2, 0.7, 0.2, 1),
			filter 300ms ease;
		filter: saturate(0.85) brightness(0.92);
	}
	a:hover img {
		transform: scale(1.04);
		filter: none;
	}
	@media (prefers-reduced-motion: reduce) {
		img {
			transition: filter 300ms ease;
		}
		a:hover img {
			transform: none;
		}
	}
	.cap {
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin-top: 12px;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--ink-2);
		transition: color 160ms ease;
	}
	.no {
		color: var(--glow);
		font-variant-numeric: tabular-nums;
	}
	.where {
		display: block;
		margin-top: 2px;
		font-size: var(--fs-tiny);
		color: var(--ink-3);
	}
	a:hover .cap {
		color: var(--ink);
	}
	@media (max-width: 860px) {
		.head {
			grid-template-columns: minmax(0, 1fr);
		}
		ol {
			grid-template-columns: repeat(5, minmax(42vw, 1fr));
			overflow-x: auto;
			scroll-snap-type: x mandatory;
			margin: 0 calc(-1 * var(--pad));
			padding: 0 var(--pad) 8px;
			scroll-padding: 0 var(--pad);
		}
		li {
			scroll-snap-align: start;
		}
	}
</style>

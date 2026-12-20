<script lang="ts">
	// Under the walk, still on the dusk ground: the walk's words for what the programme is, its door to
	// the course (now the course's own page), and the five buildings the camera stood before, small, in
	// a row — as they stand after the work. A press on one goes back up to it.
	import Lines from './walk/Lines.svelte';
	import { ABOUT, SCENES } from './walk/copy.js';
	import { TALL, still } from './walk/media.js';
	import { STILLS } from './walk/timeline.js';
	import { back } from './walk/view.svelte.js';
	import { to } from './site.js';

	/** The still each building shows: the building after the work. */
	const AT = ['h1a', 'h2a', 'h3a', 'h4a', 'h5a'].map((n) => STILLS.indexOf(n as (typeof STILLS)[number]));

	/** A picture that did not come: its building stays as a name. */
	let lost = $state<Record<number, boolean>>({});

	function revisit(event: MouseEvent, building: number) {
		if (!back.to) return;
		event.preventDefault();
		back.to(building);
	}
</script>

<section class="about" id="about" aria-labelledby="about-title">
	<div class="head">
		<h2 id="about-title"><Lines lines={ABOUT.title} /></h2>
		<div class="body">
			{#each ABOUT.body as p (p)}<p>{p}</p>{/each}
			<a class="door under" href={to('curriculum/')}>{ABOUT.door.label}</a>
		</div>
	</div>
	<nav class="strip" aria-label={ABOUT.stripLabel}>
		<ol>
			{#each SCENES as s, i (s.field)}
				<li>
					<a href="#walk-{i + 1}" onclick={(e) => revisit(e, i + 1)}>
						{#if !lost[i]}
							<span class="pic"
								><img src={still(TALL, AT[i])} alt="" loading="lazy" decoding="async" width="1080" height="1350" onerror={() => (lost[i] = true)} /></span
							>
						{/if}
						<span class="field">{s.field}</span>
						<span class="building">{s.building}</span>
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
		padding: clamp(88px, 10vw, 144px) var(--pad) clamp(72px, 9vw, 120px);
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
		padding: 8px 0;
		color: var(--ink);
		font-weight: var(--fw-item);
		text-decoration-color: rgb(226 164 110 / 0.7);
	}
	.strip {
		margin-top: clamp(56px, 7vw, 96px);
	}
	ol {
		list-style: none;
		margin: 0;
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
		transition: transform 600ms cubic-bezier(0.2, 0.7, 0.2, 1), filter 300ms ease;
		filter: saturate(0.85) brightness(0.9);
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
	.field {
		display: block;
		margin-top: 12px;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--ink);
		transition: color 160ms ease;
	}
	.building {
		display: block;
		margin-top: 2px;
		font-size: var(--fs-small);
		color: var(--ink-3);
	}
	a:hover .field {
		color: var(--glow);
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

<script lang="ts">
	// The fields as a list of ways in: a window onto each piece of glass, its name and its line.
	// `rows` lays them one under another (the overview of the fields); `row` puts them side by side
	// (the other fields, at the foot of a field's page).
	import { FIELDS, type Field } from '../content.js';
	import Crop from './Crop.svelte';
	import Name from './Name.svelte';
	import { getSite } from './nav.js';

	let {
		fields = FIELDS,
		layout = 'rows',
		level = 2
	}: { fields?: Field[]; layout?: 'rows' | 'row'; level?: 2 | 3 } = $props();

	const site = getSite();
</script>

<ul class={layout}>
	{#each fields as f (f.slug)}
		<li>
			<a href={site.fieldHref(f)}>
				<span class="win">
					<Crop id={f.plate} sizes={layout === 'rows' ? '(min-width: 860px) 42vw, 100vw' : '(min-width: 860px) 24vw, 100vw'} />
				</span>
				<span class="text">
					<svelte:element this={`h${level}`} class="name"><Name text={f.name} /></svelte:element>
					<span class="line">{f.line}</span>
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	a {
		display: grid;
		color: var(--text);
		text-decoration: none;
	}
	.win {
		display: block;
		border-radius: 4px;
		overflow: hidden;
		transition: filter 0.3s ease;
	}
	.name {
		margin: 0;
		font-weight: 500;
		line-height: 1.15;
		text-wrap: balance;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.18em;
		transition: text-decoration-color 0.2s ease;
	}
	.line {
		display: block;
		max-width: 30em;
		margin-top: 10px;
		color: var(--text-2);
		line-height: 1.5;
		text-wrap: balance;
	}
	a:hover .name {
		text-decoration-color: rgb(255 244 230 / 0.6);
	}
	a:hover .win {
		filter: brightness(1.12);
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 6px;
		border-radius: 4px;
	}

	/* One under another. */
	.rows li {
		border-top: 1px solid var(--line);
	}
	.rows li:last-child {
		border-bottom: 1px solid var(--line);
	}
	.rows a {
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		align-items: center;
		gap: 24px clamp(32px, 5vw, 80px);
		padding: clamp(24px, 3vw, 40px) 0;
	}
	.rows .win {
		--r: 2;
	}
	.rows .name {
		font-size: clamp(24px, 2.6vw, 36px);
		letter-spacing: -0.02em;
	}
	.rows .line {
		font-size: clamp(16px, 1.25vw, 18px);
	}

	/* Side by side. */
	.row {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
		gap: 32px clamp(16px, 2vw, 28px);
	}
	.row a {
		gap: 16px;
		align-content: start;
	}
	.row .win {
		--r: 1.5;
	}
	.row .name {
		font-size: 19px;
		letter-spacing: -0.01em;
	}
	.row .line {
		margin-top: 8px;
		font-size: 15px;
	}

	@media (max-width: 719.98px) {
		.rows a {
			grid-template-columns: minmax(0, 1fr);
		}
		.rows .win {
			--r: 1.6;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.win,
		.name {
			transition: none;
		}
	}
</style>

<script lang="ts">
	// A row of doors: one research area each, the still of its place above its name. Pressing one
	// carries its picture to the head of that area's page. The row takes as many as it is given.
	import type { Topic } from '#lib/site/topics.js';
	import { worksOf } from '#lib/site/topics.js';
	import { carry, getSite, still } from './context.js';
	import { say } from './copy.js';

	let { items, counts = false }: { items: Topic[]; counts?: boolean } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<ul class="doors">
	{#each items as topic (topic.id)}
		{@const n = worksOf(topic.id).length}
		<li>
			<a href={site.to(`research/${topic.slug}/`)} onclick={carry}>
				<span class="pic" data-e1v2-pic>
					<img src={still(topic.id, 'door')} alt={say.scenes[topic.id][lang]} width="600" height="750" loading="lazy" decoding="async" />
				</span>
				<span class="txt">
					<strong lang="en">{topic.name}</strong>
					<em>{topic.about[lang]}</em>
					{#if counts}
						<span class="n">
							<span class="row" aria-hidden="true">
								{#each { length: n }, i (i)}<i></i>{/each}
							</span>
							{say.inArea[lang](n)}
						</span>
					{/if}
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.doors {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
		gap: clamp(14px, 1.7vw, 26px);
	}
	a {
		display: block;
		height: 100%;
	}
	.pic {
		display: block;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background: var(--bg-2);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0.84;
		transition:
			opacity 0.35s,
			transform 0.9s var(--ease);
	}
	a:hover img,
	a:focus-visible img {
		opacity: 1;
		transform: scale(1.03);
	}
	.txt {
		display: block;
		padding-top: 14px;
	}
	strong {
		display: block;
		font-family: var(--display);
		font-size: clamp(18px, 1.5vw, 21px);
		line-height: 1.18;
		font-weight: 430;
		letter-spacing: -0.012em;
		text-wrap: balance;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	a:hover strong {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	em {
		display: block;
		margin-top: 6px;
		font-style: normal;
		font-size: 15px;
		line-height: 1.42;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.n {
		display: block;
		margin-top: 14px;
		font-size: 13.5px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	/* one dot for each publication of the area */
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin-bottom: 8px;
	}
	.row i {
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: var(--amber);
		opacity: 0.8;
	}
	@media (max-width: 700px) {
		.doors {
			grid-template-columns: 1fr;
			gap: 0;
		}
		li {
			border-top: 1px dotted var(--rule);
		}
		li:last-child {
			border-bottom: 1px dotted var(--rule);
		}
		a {
			display: grid;
			grid-template-columns: 104px minmax(0, 1fr);
			gap: 16px;
			padding-block: 14px;
			align-items: center;
		}
		.txt {
			padding-top: 0;
		}
	}
</style>

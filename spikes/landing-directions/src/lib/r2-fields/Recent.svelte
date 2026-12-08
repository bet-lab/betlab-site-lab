<script lang="ts">
	// What the lab has published and done lately. Each paper stands beside a fragment of its
	// topic's scene, read in that topic's colour.
	import { addressOf } from '#lib/site/context.js';
	import { news } from '#lib/site/facts.js';
	import { recent, topicsOf } from '#lib/site/topics.js';
	import { media } from './media.js';
	import { full, scenes, tint } from './scenes.js';

	const papers = recent.slice(0, 5).map((w) => {
		const id = topicsOf(w)[0];
		return { w, scene: scenes.find((s) => s.topic.id === id) };
	});

	const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
	const dayYear = new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC'
	});
	const when = (from: string, until?: string) => {
		const a = new Date(`${from}T00:00:00Z`);
		if (!until) return dayYear.format(a);
		return `${day.format(a)} – ${dayYear.format(new Date(`${until}T00:00:00Z`))}`;
	};
	const items = news.slice(0, 5);
</script>

<section class="recent">
	<div class="papers">
		<div class="head" data-under>
			<h2>Recent publications</h2>
			<a href={addressOf('en', 'publications/')}>All publications</a>
		</div>
		<ul>
			{#each papers as { w, scene } (w.title)}
				<li data-under>
					{#if scene}
						<span class="chip" style:--fx="{scene.id === 'steam' ? 30 : 50}%">
							<img src={media(`${scene.id}-p-seen.webp`)} alt="" loading="lazy" />
							<img class="read" src={media(`${scene.id}-p-read.webp`)} alt="" loading="lazy" />
						</span>
					{/if}
					<div>
						{#if w.doi}
							<a class="title" href="https://doi.org/{w.doi}" rel="noopener">{w.title}</a>
						{:else}
							<span class="title">{w.title}</span>
						{/if}
						<p>{w.authors}</p>
						<p>{w.venue}</p>
						{#if scene}
							<a
								class="topic"
								style:--tint={tint(scene)}
								style:--full={full(scene)}
								href={addressOf('en', `research/${scene.topic.slug}/`)}>{scene.topic.name}</a
							>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	</div>
	<div class="news">
		<div class="head" data-under>
			<h2>News</h2>
			<a href={addressOf('en', 'news/')}>All news</a>
		</div>
		<ul>
			{#each items as item (item.date + item.title)}
				<li data-under>
					<time datetime={item.date}>{when(item.date, item.until)}</time>
					<span>{item.title}</span>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.recent {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		gap: 56px clamp(32px, 6vw, 110px);
		padding: clamp(64px, 11vh, 130px) var(--r2-gut);
		color: var(--r2-ink);
	}
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 20px;
		margin-bottom: clamp(20px, 3.4vh, 36px);
	}
	h2 {
		margin: 0;
		font-family: var(--r2-display);
		font-weight: 470;
		font-size: clamp(1.5rem, 2.2vw, 2.125rem);
		line-height: 1.1;
		letter-spacing: -0.02em;
	}
	.head a {
		font-size: 0.9375rem;
		line-height: 44px;
		color: var(--r2-soft);
		text-decoration: underline;
		text-decoration-color: rgb(230 235 241 / 0.4);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		white-space: nowrap;
	}
	.head a:hover {
		color: var(--r2-ink);
		text-decoration-color: currentColor;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		padding: 20px 0;
		border-top: 1px solid rgb(230 235 241 / 0.16);
	}
	.papers li {
		display: grid;
		grid-template-columns: 52px minmax(0, 1fr);
		gap: clamp(16px, 2vw, 28px);
		align-items: start;
	}
	.chip {
		position: relative;
		display: block;
		height: 68px;
		margin-top: 3px;
		overflow: hidden;
		background: #14181e;
	}
	.chip img {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--fx) 50%;
	}
	/* under the pointer the fragment is read again, as on the stage */
	@keyframes r2-chip {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		li:hover .read,
		li:focus-within .read {
			animation: r2-chip 0.7s cubic-bezier(0.35, 0, 0.25, 1);
		}
	}
	.title {
		display: block;
		max-width: 44em;
		font-size: clamp(1.0625rem, 1.3vw, 1.25rem);
		font-weight: 450;
		line-height: 1.32;
		color: var(--r2-ink);
		text-decoration: none;
		text-wrap: pretty;
	}
	a.title:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
	}
	p {
		margin: 6px 0 0;
		font-size: 0.9375rem;
		line-height: 1.45;
		color: var(--r2-dim);
	}
	.topic {
		display: inline-block;
		margin-top: 4px;
		font-size: 0.9375rem;
		line-height: 32px;
		color: var(--tint);
		text-decoration: underline;
		text-decoration-color: var(--full);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}
	.topic:hover {
		text-decoration-color: currentColor;
	}
	.news li {
		display: grid;
		gap: 4px;
	}
	time {
		font-size: 0.9375rem;
		font-variant-numeric: tabular-nums;
		color: var(--r2-dim);
	}
	.news span {
		font-size: 1.0625rem;
		line-height: 1.4;
		text-wrap: pretty;
	}
	a:focus-visible {
		outline: 2px solid var(--r2-ink);
		outline-offset: 4px;
		border-radius: 3px;
	}

	@media (max-width: 860px) {
		.recent {
			grid-template-columns: 1fr;
		}
	}
</style>

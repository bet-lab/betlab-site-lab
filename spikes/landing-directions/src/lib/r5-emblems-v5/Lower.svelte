<script lang="ts">
	// Below the stage: what the lab is, what it has published lately, what it has been doing. Each
	// part stands beside a close view of one of the sculptures, like a material sample beside its
	// entry in a catalogue. The light inside each sculpture breathes there as it does on the stage.
	import { lab, news } from '#lib/site/facts.js';
	import { recent } from '#lib/site/topics.js';
	import { media } from './forms.js';
	import { say, to } from './copy.js';
	import Lines from './Lines.svelte';
	import { aboutHead, authors, journal, newsTitle, paperTitle, statement, venueParts } from './lines.js';

	const papers = recent.filter((w) => w.type === 'journal').slice(0, 4);
	const items = news.slice(0, 5);

	const full = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
	const short = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
	const at = (iso: string) => new Date(`${iso}T00:00:00Z`);
	const when = (date: string, until?: string) => (until ? `${short.format(at(date))} to ${full.format(at(until))}` : full.format(at(date)));
</script>

<div class="lower">
	<section class="blk">
		<figure class="sample" data-under>
			<img src={media('m1.webp')} alt="Close view of the coil: thin aluminium fins around copper tubes, lit from inside, and one copper return bend." width="1024" height="1536" loading="lazy" />
			<img class="lit" src={media('m1-glow.webp')} alt="" width="1024" height="1536" loading="lazy" />
		</figure>
		<div class="body" data-under>
			<h2><Lines text={say.aboutHead} keep={aboutHead} /></h2>
			{#each lab.statement as para (para)}
				<p class="para"><Lines text={para} keep={statement} /></p>
			{/each}
			<p class="links">
				<a href={to('people/')}>{say.people}</a>
				<a href={to('software/')}>{say.software}</a>
			</p>
		</div>
	</section>

	<section class="blk">
		<figure class="sample" data-under>
			<img src={media('m2.webp')} alt="Close view of three copper nodes above glass roofs, joined by fine wires. Two of the wires carry a line of light from node to node." width="1024" height="1536" loading="lazy" />
			<img class="lit" src={media('m2-glow.webp')} alt="" width="1024" height="1536" loading="lazy" />
		</figure>
		<div class="body" data-under>
			<h2>{say.pubsHead}</h2>
			<ul class="list">
				{#each papers as w (w.title)}
					{@const v = venueParts(w.venue)}
					<li>
						{#if w.doi}
							<a class="ttl" href="https://doi.org/{w.doi}"><Lines text={w.title} keep={paperTitle} /></a>
						{:else}
							<span class="ttl"><Lines text={w.title} keep={paperTitle} /></span>
						{/if}
						<span class="meta"><Lines text={`${w.authors}.`} keep={authors} /> <span class="jn"><Lines text={v.journal} keep={journal} /></span>{#if v.cite}<Lines text={v.gap + v.cite} keep={[v.cite]} />{/if}</span>
					</li>
				{/each}
			</ul>
			<p class="links"><a href={to('publications/')}>{say.allPubs}</a></p>
		</div>
	</section>

	<section class="blk">
		<figure class="sample" data-under>
			<img src={media('m3.webp')} alt="Close view under the glass buildings: a warm pipe and a cool pipe run side by side around the clear base, above a bundle of short copper loops set into the ground." width="1024" height="1536" loading="lazy" />
			<img class="lit" src={media('m3-glow.webp')} alt="" width="1024" height="1536" loading="lazy" />
		</figure>
		<div class="body" data-under>
			<h2>{say.newsHead}</h2>
			<ul class="list dated">
				{#each items as n (n.date + n.title)}
					<li>
						<time datetime={n.date}>{when(n.date, n.until)}</time>
						<span class="ttl"><Lines text={n.title} keep={newsTitle} /></span>
					</li>
				{/each}
			</ul>
			<p class="links"><a href={to('news/')}>{say.allNews}</a></p>
		</div>
	</section>
</div>

<style>
	.lower {
		display: grid;
		gap: clamp(64px, 11vw, 150px);
		padding: clamp(24px, 3vw, 44px) var(--em-gut) clamp(64px, 11vw, 150px);
	}
	.blk {
		display: grid;
		grid-template-columns: clamp(180px, 23vw, 330px) minmax(0, 760px);
		gap: 24px clamp(32px, 8vw, 120px);
		align-items: start;
	}
	.sample {
		position: relative;
		margin: 0;
		aspect-ratio: 5 / 8;
		overflow: hidden;
	}
	.sample img {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	/* The light in each close view breathes as the sculptures' light does on the stage: the same
	   six seconds, a third of a cycle apart from one view to the next. The layer is light on black
	   and is only added to the picture, so a browser that cannot add it keeps the layer hidden. */
	.lit {
		opacity: 0;
		mix-blend-mode: plus-lighter;
	}
	@supports (mix-blend-mode: plus-lighter) {
		.lit {
			animation: breathe 6s ease-in-out infinite;
		}
		.blk:nth-child(2) .lit {
			animation-delay: -2s;
		}
		.blk:nth-child(3) .lit {
			animation-delay: -4s;
		}
	}
	@keyframes breathe {
		0%,
		100% {
			opacity: 0;
		}
		50% {
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.lit {
			animation: none;
		}
	}
	.body {
		padding-top: clamp(0px, 2vw, 28px);
	}
	h2 {
		margin: 0 0 clamp(18px, 2.4vw, 32px);
		font-size: clamp(24px, 2.6vw, 38px);
		font-stretch: var(--em-wide);
		font-weight: 420;
		letter-spacing: -0.018em;
		line-height: 1.08;
		text-wrap: balance;
	}
	.para {
		margin: 0 0 1em;
		max-width: 34em;
		font-size: clamp(17px, 1.45vw, 21px);
		line-height: 1.5;
		text-wrap: pretty;
	}
	.para + .para {
		color: var(--em-ink-2);
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		border-bottom: 1px solid var(--em-line);
	}
	.list li {
		display: grid;
		gap: 6px;
		padding: 18px 0 20px;
		border-top: 1px solid var(--em-line);
	}
	.ttl {
		font-size: clamp(16.5px, 1.35vw, 19px);
		line-height: 1.35;
		font-weight: 450;
		color: var(--em-ink);
		text-decoration: none;
		text-wrap: pretty;
	}
	a.ttl:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 4px;
	}
	.meta,
	time {
		font-size: 14px;
		line-height: 1.45;
		color: var(--em-ink-2);
	}
	.dated li {
		grid-template-columns: 13.5em minmax(0, 1fr);
		gap: 4px 20px;
		align-items: baseline;
		padding: 15px 0 16px;
	}
	time {
		font-variant-numeric: tabular-nums;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 32px;
		margin: clamp(18px, 2.2vw, 30px) 0 0;
	}
	.links a {
		padding: 6px 0;
		font-size: 15px;
		font-weight: 500;
		color: var(--em-ink);
		text-decoration: underline;
		text-decoration-color: var(--em-glow);
		text-decoration-thickness: 2px;
		text-underline-offset: 6px;
	}
	.links a:hover {
		text-decoration-color: currentColor;
	}
	a:focus-visible {
		outline: 2px solid var(--em-ink);
		outline-offset: 3px;
	}

	/* lines break where their meaning allows (lines.ts): a news item's short title in even lines,
	   a journal's name whole where the column holds it (inside it, even lines), links on one line */
	.dated .ttl {
		text-wrap: balance;
	}
	.meta {
		text-wrap: pretty;
	}
	.jn {
		display: inline-block;
		text-wrap: balance;
	}
	.links a {
		white-space: nowrap;
	}

	@media (max-width: 700px) {
		.blk {
			grid-template-columns: minmax(0, 1fr);
		}
		.sample {
			aspect-ratio: 16 / 10;
		}
		.dated li {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>

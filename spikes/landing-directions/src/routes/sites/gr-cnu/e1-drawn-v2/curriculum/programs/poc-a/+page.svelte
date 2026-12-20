<script lang="ts">
	// 비교과 프로그램, told by its pictures: each of the three kinds is a band, its name and what it holds
	// on the left and a row of the term's pictures of that kind of work beside it, in the order they
	// were taken. What is put out to be judged is shown by the stories written of it. Then where the work
	// a student takes part in is kept.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { POSTS, STORIES, type Post, type Story } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { PROGRAMS } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, iso, own, to, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	type Shot = { date: string; title: string; src: string; alt: string; href?: string };
	/** a story's title, broken after its comma, the way its own page breaks it */
	const lines = (t: string) => {
		const at = t.indexOf(', ');
		return at < 0 ? [t] : [t.slice(0, at + 1), t.slice(at + 2)];
	};
	const post = (id: string): Shot => {
		const p = POSTS.find((x) => x.id === id) as Post;
		return { date: p.date, title: p.title, src: own(p.photo), alt: p.alt };
	};
	const story = (id: string): Shot => {
		const s = STORIES.find((x) => x.id === id) as Story;
		const src = s.photo.from === 'walk' ? walk(s.photo.name) : own(s.photo.name);
		return { date: s.date, title: s.title, src, alt: s.alt, href: to(`news/stories/${s.id}/`) };
	};
	/** each kind's pictures, in the order the term took them */
	const SHOTS: Shot[][] = [
		[post('a11'), post('a08'), post('a05'), post('a04')],
		[post('a12'), post('a10'), post('a06'), post('a02')],
		[story('roof-shade'), story('library-light'), story('section-first'), post('a01')]
	];
	let lost = $state<Record<string, boolean>>({});
</script>

<svelte:head>
	<title>비교과 프로그램 — {SITE.name}</title>
	<meta name="description" content={PROGRAMS.lead} />
</svelte:head>

<PageHead title={PROGRAMS.title} lead={PROGRAMS.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body bands" aria-label="세 갈래">
	{#each PROGRAMS.kinds as k, i (k.name)}
		<section class="band" aria-labelledby="kind-{i}">
			<div class="what">
				<h2 id="kind-{i}"><span class="n num">{i + 1}</span>{k.name}</h2>
				<p class="line">{k.line}</p>
				<ul class="items">
					{#each k.items as it (it)}<li>{it}</li>{/each}
				</ul>
			</div>
			<ul class="shots">
				{#each SHOTS[i] as s (s.src)}
					<li>
						{#if s.href}
							<a class="shot" href={s.href}>
								<span class="pic" class:lost={lost[s.src]}>
									{#if !lost[s.src]}<img src={s.src} alt={s.alt} loading="lazy" decoding="async" onerror={() => (lost[s.src] = true)} />{/if}
								</span>
								<time class="num" datetime={iso(s.date)}>{s.date}</time>
								<span class="title">{#each lines(s.title) as l (l)}<span class="ln">{l}</span>{/each}</span>
							</a>
						{:else}
							<figure class="shot">
								<span class="pic" class:lost={lost[s.src]}>
									{#if !lost[s.src]}<img src={s.src} alt={s.alt} loading="lazy" decoding="async" onerror={() => (lost[s.src] = true)} />{/if}
								</span>
								<figcaption>
									<time class="num" datetime={iso(s.date)}>{s.date}</time>
									<span class="title">{s.title}</span>
								</figcaption>
							</figure>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</section>

<section class="body log" aria-labelledby="log-head">
	<h2 class="rule-head" id="log-head">{PROGRAMS.logHead}</h2>
	<div class="log-row">
		<p>{PROGRAMS.logLine}</p>
		<div class="links">
			<a class="more under" href={to(PROGRAMS.feedLink.path)}>{PROGRAMS.feedLink.label}</a>
			<a class="more under" href={to(PROGRAMS.noticeLink.path)}>{PROGRAMS.noticeLink.label}</a>
		</div>
	</div>
</section>

<style>
	.bands {
		display: flex;
		flex-direction: column;
		gap: clamp(48px, 5.6vw, 80px);
	}
	/* a band: the kind on the left, its pictures in a row beside it */
	.band {
		display: grid;
		grid-template-columns: minmax(220px, 3.4fr) 10fr;
		gap: clamp(24px, 3vw, 48px);
		padding-top: clamp(20px, 2.2vw, 28px);
		border-top: 1px solid var(--paper-ink);
	}
	.what {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	h2 {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.n {
		margin-right: 12px;
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		vertical-align: 0.2em;
	}
	.line {
		color: var(--paper-ink-2);
	}
	.items {
		list-style: none;
		margin: 4px 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}
	.items li {
		padding: 9px 0;
		border-bottom: 1px solid var(--paper-rule);
		font-size: 16px;
		font-weight: var(--fw-ui);
	}
	.items li:first-child {
		border-top: 1px solid var(--paper-rule);
	}

	.shots {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(12px, 1.4vw, 20px);
	}
	.shot {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
		color: var(--paper-ink);
		text-decoration: none;
	}
	figcaption {
		display: contents;
	}
	.pic {
		display: block;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background: var(--paper-rule);
	}
	.pic img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	time {
		margin-top: 4px;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	.title {
		font-size: 15px;
		font-weight: var(--fw-ui);
		line-height: 1.45;
		word-break: keep-all;
		text-wrap: balance;
	}
	.ln {
		display: block;
	}
	a.shot .title {
		text-decoration: underline;
		text-decoration-color: var(--paper-rule);
		text-underline-offset: 4px;
	}
	a.shot:hover .title {
		text-decoration-color: var(--lamp-deep);
	}

	.log-row {
		margin-top: 20px;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: end;
		gap: 16px clamp(24px, 4vw, 64px);
	}
	.log-row p {
		color: var(--paper-ink-2);
		max-width: 34em;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		column-gap: 28px;
	}

	@media (max-width: 960px) {
		.band {
			grid-template-columns: minmax(0, 1fr);
		}
		.items {
			flex-direction: row;
			flex-wrap: wrap;
			/* the items part by space alone: one of them has a middle dot in its own name */
			column-gap: 22px;
			row-gap: 2px;
		}
		.items li,
		.items li:first-child {
			border: 0;
			padding: 0;
		}
	}
	@media (max-width: 640px) {
		.shots {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: 22px;
		}
		.log-row {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>

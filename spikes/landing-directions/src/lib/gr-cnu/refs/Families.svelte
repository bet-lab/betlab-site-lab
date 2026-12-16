<script lang="ts">
	// The 계열 tab of gr-cnu's 참고 page: the family candidates (../families.ts), in the order they are
	// recommended, each with its references as pictures that open on the 사이트 tab. A family is a
	// direction for the whole site, so each says how the four parts of the site would look in it. A
	// reference the owner has discarded is still named (the family was written with it), marked so, and
	// opens the 「버린 것」 tab, where it can be brought back. Until the saved marks are read (a moment as
	// the page opens) the pictures link nowhere, so none opens a site that was discarded.
	import { onMount } from 'svelte';
	import type { JudgeSite } from '#lib/refs-audience/judge.js';
	import { families, mediumKo } from '../families.js';

	let {
		sites,
		dropped
	}: {
		sites: JudgeSite[];
		/** The slugs of the sites the owner has discarded; undefined until the saved marks are read. */
		dropped: Set<string> | undefined;
	} = $props();

	// The captured pictures are media kept outside git, so a checkout may not hold them: they are drawn
	// once the page is in a browser (the build never asks for them), and one that does not load leaves
	// its frame empty.
	let mounted = $state(false);
	let missing = $state<Record<string, boolean>>({});
	onMount(() => {
		mounted = true;
	});

	const bySlug = $derived(new Map(sites.map((s) => [s.slug, s])));
	const known = (slugs: string[]) => slugs.map((s) => bySlug.get(s)).filter((s) => s !== undefined);
	/** The address of a site on the 사이트 tab of this page, or of the 「버린 것」 tab once it is discarded. */
	const at = (slug: string) => (dropped?.has(slug) ? '?v=dropped' : `?v=sites&ref=${slug}`);
	const isDropped = (slug: string) => dropped?.has(slug) ?? false;
	/** A reference's link, once the marks are read. */
	const href = (slug: string) => (dropped ? at(slug) : undefined);
	/** A site's number and its name apart (`H3 · Zaro`). */
	const parts = (name: string) => {
		const i = name.indexOf(' · ');
		return i < 0 ? ['', name] : [name.slice(0, i), name.slice(i + 3)];
	};
</script>

<ol class="families">
	{#each families as f (f.id)}
		{@const lead = bySlug.get(f.lead)}
		<li id="family-{f.n}">
			<header>
				<span class="n">{f.n}</span>
				<div>
					<h2>{f.name}</h2>
					<p class="line">{f.line}</p>
				</div>
				<p class="medium"><b>{mediumKo[f.medium]}</b><span>{f.mediumNote}</span></p>
			</header>

			<div class="body">
				<div class="refs">
					{#if lead}
						{@const [code, name] = parts(lead.name)}
						<a class="lead" href={href(lead.slug)}>
							<span class="pic">
								{#if mounted && !missing[lead.slug]}
									<img src={lead.poster} alt="" loading="lazy" onerror={() => (missing[lead.slug] = true)} />
								{/if}
							</span>
							<span><b>{code}</b> {name}<i>주 레퍼런스</i>{#if isDropped(lead.slug)}<i>버림</i>{/if}</span>
						</a>
					{/if}
					<ul class="support">
						{#each known(f.support) as s (s.slug)}
							{@const [code, name] = parts(s.name)}
							<li>
								<a href={href(s.slug)}>
									<span class="pic">
										{#if mounted && !missing[s.slug]}
											<img src={s.poster} alt="" loading="lazy" onerror={() => (missing[s.slug] = true)} />
										{/if}
									</span>
									<span><b>{code}</b> {name}{#if isDropped(s.slug)}<i>버림</i>{/if}</span>
								</a>
							</li>
						{/each}
					</ul>
				</div>

				<div class="says">
					<dl class="site">
						{#each f.site as [part, how] (part)}
							<dt>{part}</dt>
							<dd>{how}</dd>
						{/each}
					</dl>
					<dl class="why">
						<dt>맞는 까닭</dt>
						<dd>{f.fits}</dd>
						<dt>위험</dt>
						<dd>{f.risk}</dd>
					</dl>
				</div>
			</div>
		</li>
	{/each}
</ol>

<style>
	.families {
		display: grid;
		gap: 16px;
		margin: 0;
		padding: 0 0 32px;
		list-style: none;
		word-break: keep-all;
	}
	.families > li {
		border: 1px solid var(--border);
		background: var(--card);
	}
	header {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) minmax(0, 320px);
		gap: 16px;
		align-items: start;
		padding: 18px 20px;
		border-bottom: 1px solid var(--border);
	}
	.n {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		background: var(--foreground);
		color: var(--background);
		font-size: 17px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	h2 {
		margin: 0;
		font-size: 19px;
		font-weight: 600;
		line-height: 1.35;
		letter-spacing: -0.01em;
	}
	.line {
		margin: 4px 0 0;
		max-width: 62ch;
		font-size: 14px;
		line-height: 1.55;
		color: var(--muted-foreground);
	}
	.medium {
		display: grid;
		gap: 2px;
		margin: 0;
		font-size: 13px;
		line-height: 1.5;
	}
	.medium span {
		color: var(--muted-foreground);
	}

	.body {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: 24px;
		padding: 20px;
	}
	.refs {
		display: grid;
		gap: 12px;
		align-content: start;
	}
	a {
		display: grid;
		gap: 6px;
		color: inherit;
		text-decoration: none;
	}
	.pic {
		display: block;
		aspect-ratio: 16 / 10;
		overflow: hidden;
		background: var(--muted);
		border: 1px solid var(--border);
	}
	.pic img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: top;
	}
	a > span:not(.pic) {
		font-size: 13px;
		line-height: 1.4;
	}
	a:hover > span:not(.pic),
	a:focus-visible > span:not(.pic) {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	a i {
		margin-left: 8px;
		font-style: normal;
		font-size: 12px;
		color: var(--muted-foreground);
	}
	.support {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.support a > span:not(.pic) {
		font-size: 12px;
	}

	.says {
		display: grid;
		gap: 20px;
		align-content: start;
	}
	dl {
		display: grid;
		grid-template-columns: 88px minmax(0, 1fr);
		gap: 10px 16px;
		margin: 0;
		font-size: 14px;
		line-height: 1.6;
	}
	dt {
		font-size: 13px;
		font-weight: 600;
		line-height: 1.7;
	}
	dd {
		margin: 0;
		max-width: 64ch;
	}
	.why {
		padding-top: 20px;
		border-top: 1px solid var(--border);
	}

	@media (max-width: 960px) {
		header {
			grid-template-columns: auto minmax(0, 1fr);
		}
		.medium {
			grid-column: 2;
		}
		.body {
			grid-template-columns: 1fr;
		}
	}
</style>

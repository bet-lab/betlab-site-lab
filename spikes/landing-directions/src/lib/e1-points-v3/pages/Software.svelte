<script lang="ts">
	// The lab's open-source tools, each with where its documentation and code are.
	import { t } from '#lib/site/copy.js';
	import { repos, repoUrl } from '#lib/site/facts.js';
	import { areasOfTool, topics } from '#lib/site/topics.js';
	import AreaMark from '../AreaMark.svelte';
	import Short from '../Short.svelte';
	import { getSite, toolId } from '../context.js';

	const site = getSite();
	const lang = $derived(site.lang);

	const areaOf = (id: string) => topics.find((x) => x.id === id)!;
</script>

<svelte:head>
	<title>Software · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page" lang="en">Software</h1>
	<p class="lead"><Short text={t.softwareLead[lang]} /></p>
</section>

<ul class="wrap-list rows tools">
	{#each repos as r (r.name)}
		{@const areas = areasOfTool(r.name)}
		<li id={toolId(r.name)}>
			<div class="what" lang="en">
				<h2>{r.name}</h2>
				<p><Short text={r.about} /></p>
			</div>
			{#if areas.length}
				<p class="areas" lang="en">
					{#each areas as id (id)}
						<a class="area" href={site.to(`research/${areaOf(id).slug}/`)}><AreaMark area={id} />{areaOf(id).name}</a>
					{/each}
				</p>
			{/if}
			<p class="go">
				{#if r.docs}<a class="link" href={r.docs} rel="external">{t.docs[lang]}</a>{/if}
				<a class="link" href={repoUrl(r.name)} rel="external">{t.code[lang]}</a>
			</p>
		</li>
	{/each}
</ul>

<style>
	.wrap-list {
		width: 100%;
		padding-inline: var(--pad);
	}
	/* the rows share one set of columns, and the middle one is never narrower than the longest area's name */
	.tools {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(min-content, 0.8fr) 252px;
		column-gap: 40px;
	}
	.tools li {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
		gap: 10px 40px;
		align-items: baseline;
		padding: 26px 0;
		/* reached from the head line's Software panel: the tool comes to rest under the line */
		scroll-margin-top: calc(var(--head) + 8px);
	}
	.tools h2 {
		font-family: var(--display);
		font-size: clamp(24px, 2.3vw, 32px);
		line-height: 1.1;
		font-weight: 360;
		letter-spacing: -0.02em;
	}
	.what p {
		margin-top: 8px;
		max-width: 58ch;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.areas {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 18px;
		font-size: 15px;
	}
	/* its words stand on the line of the tool's name, the sign in the middle of them */
	.area {
		display: inline-flex;
		align-items: baseline;
		gap: 9px;
		white-space: nowrap;
		color: var(--ink-2);
		transition: color 0.2s;
	}
	.area :global(.mark) {
		align-self: center;
		transition: color 0.2s;
	}
	.area:active,
	.area:active :global(.mark) {
		color: var(--amber);
	}
	@media (hover: hover) {
		.area:hover,
		.area:hover :global(.mark) {
			color: var(--amber);
		}
	}
	/* (a tool may belong to no area) */
	.go {
		grid-column: 3;
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 4px 22px;
		font-size: 15.5px;
	}
	/* One column, all of it on the left edge. What can be pressed is 44px high and holds the room between the lines:
	   the row adds none of its own */
	@media (max-width: 900px) {
		.tools {
			grid-template-columns: minmax(0, 1fr);
		}
		.tools li {
			row-gap: 0;
			padding-bottom: 16px;
		}
		.areas {
			row-gap: 0;
		}
		.go {
			grid-column: auto;
			justify-content: flex-start;
			row-gap: 0;
		}
		/* the words stand on the edge; the room of a finger reaches past them, and the keyboard's ring goes round the
		   words, clear of the lines over them */
		.areas .area,
		.go .link {
			margin-inline: -8px;
			padding: 10px 8px;
			outline-offset: -6px;
		}
		/* a name may wrap rather than run past a narrow phone */
		.areas .area {
			padding-bottom: 11px;
			white-space: normal;
		}
	}
	/* an unfolded phone, a small tablet: the links end the line the area stands on */
	@media (min-width: 680px) and (max-width: 900px) {
		.tools {
			grid-template-columns: minmax(0, 1fr) max-content;
		}
		.what {
			grid-column: 1 / -1;
		}
		.go {
			grid-column: 2;
			flex-wrap: nowrap;
			justify-content: flex-end;
		}
	}
</style>

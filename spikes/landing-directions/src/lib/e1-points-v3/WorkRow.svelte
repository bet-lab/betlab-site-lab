<script lang="ts">
	// One publication in a list: the signs of the research areas it belongs to, its title (a link to
	// the paper where it has a page), its authors, and where it appeared, as the lab's record words
	// it. `lit` is the area being looked at: its sign takes the light in every row that has it.
	import { topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import { linkOf, type Work } from '#lib/site/works.js';
	import { authorNames, keepUnits, venueName } from '#lib/people-kit/words.js';
	import AreaMark from './AreaMark.svelte';
	import Parts from './Parts.svelte';
	import { getSite } from './context.js';
	import { titleParts, venueParts } from './paper.js';

	// `dated` is false where the list is already in years
	let { work, lit = null, stack = false, dated = true }: { work: Work; lit?: TopicId | null; stack?: boolean; dated?: boolean } = $props();

	const areas = $derived(topicsOf(work));
	const names = $derived(areas.map((id) => topics.find((x) => x.id === id)?.name).join(', '));
	const href = $derived(linkOf(work));
	// the title and where it appeared break between their phrases, and the year stays with the name's last words;
	// their widths are those of the page's face (the Korean pages draw them in Pretendard)
	const site = getSite();
	const title = $derived(titleParts(keepUnits(work.title), site.lang));
	const venue = $derived(venueParts(venueName(work.venue), dated ? work.year : undefined, site.lang));
</script>

<li lang="en" class:stack>
	{#if areas.length}
		<span class="areas" role="img" aria-label={names}>
			{#each areas as id (id)}
				<AreaMark area={id} lit={lit === id} />
			{/each}
		</span>
	{/if}
	<div class="what">
		{#if href}
			<a class="title" {href} rel="external"><Parts parts={title} /></a>
		{:else}
			<span class="title"><Parts parts={title} /></span>
		{/if}
		<p class="by">{#each authorNames(work.authors) as a, i (i)}{i ? ' ' : ''}<span class="nw">{a}</span>{/each}</p>
	</div>
	<p class="in"><Parts parts={venue} /></p>
</li>

<style>
	li {
		display: grid;
		grid-template-columns: 33px minmax(0, 1fr) minmax(0, 300px);
		gap: 8px 20px;
		padding: 20px 0;
	}
	.areas {
		grid-column: 1;
		display: grid;
		align-content: start;
		gap: 8px;
		padding-top: 3px;
	}
	.areas :global(.mark) {
		width: 33px;
		height: 22px;
	}
	.what {
		grid-column: 2;
	}
	.in {
		grid-column: 3;
		padding-left: 26px;
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--ink-2);
		text-wrap: balance;
	}
	/* the column a longer phrase of the title or the name is measured against (see Parts) */
	.title,
	.in {
		container-type: inline-size;
	}
	/* where the list is one of two side by side: the place it appeared goes under the title */
	.stack {
		grid-template-columns: 33px minmax(0, 1fr);
	}
	.stack .in {
		grid-column: 2;
		padding-left: 0;
	}
	.title {
		display: block;
		max-width: 62ch;
		font-size: 18px;
		line-height: 1.38;
		font-weight: 480;
		letter-spacing: -0.006em;
		text-wrap: pretty;
	}
	/* a title that opens says so when it is pointed at, not before: a pointer anywhere on the row brings its line
	   up, and on the title itself both take the lamp's colour (under a finger, as it touches) */
	a.title {
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	@media (hover: hover) {
		li:hover a.title {
			text-decoration-color: var(--ink-3);
		}
		li a.title:hover {
			color: var(--amber);
			text-decoration-color: var(--amber);
		}
	}
	li a.title:active {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	.by {
		margin-top: 6px;
		font-size: 14.5px;
		color: var(--ink-3);
		/* a line breaks between names, never inside one, and the lines are evened out so the last one is
		   seldom left with one name */
		text-wrap: balance;
	}
	.nw {
		white-space: nowrap;
	}
	@media (max-width: 900px) {
		li,
		.stack {
			grid-template-columns: 1fr;
		}
		.areas {
			grid-auto-flow: column;
			justify-content: start;
			gap: 10px;
			padding-top: 0;
		}
		.areas,
		.what,
		.in,
		.stack .in {
			grid-column: 1;
			padding-left: 0;
		}
		/* a list with the room for it (Publications on an unfolded phone): the signs beside the title, as in a wide
		   window, and the place it appeared under it */
		@container pubs (width >= 620px) {
			li {
				grid-template-columns: 33px minmax(0, 1fr);
				row-gap: 0;
			}
			.areas {
				grid-area: 1 / 1 / span 2;
				grid-auto-flow: row;
				justify-content: stretch;
				gap: 8px;
				padding-top: 3px;
			}
			.what,
			.in {
				grid-column: 2;
			}
			.in {
				margin-top: 6px;
			}
		}
	}
</style>

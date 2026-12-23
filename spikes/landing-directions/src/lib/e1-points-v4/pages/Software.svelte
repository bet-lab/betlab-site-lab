<script lang="ts">
	// The lab's open-source tools. One heap of dots, held beside the text, acts what each tool does while its name goes
	// by; the same dots fly from one tool to the next. Where nothing can be drawn, a plain list of the same words.
	import { onMount } from 'svelte';
	import { t } from '#lib/site/copy.js';
	import { repos, repoUrl } from '#lib/site/facts.js';
	import { areasOfTool, topics } from '#lib/site/topics.js';
	import AreaMark from '../AreaMark.svelte';
	import Short from '../Short.svelte';
	import { getSite, toolId } from '../context.js';
	import type { SceneId } from '../tools/scenes.js';
	import Show from '../tools/Show.svelte';

	const site = getSite();
	const lang = $derived(site.lang);

	const areaOf = (id: string) => topics.find((x) => x.id === id)!;
	const names = repos.map((r) => r.name as SceneId);

	let list = $state<HTMLElement>();
	// the tool whose name has come to the middle of the window (reached by its address: that one from the start)
	const asked = typeof location === 'undefined' ? -1 : names.findIndex((n) => location.hash === `#${toolId(n)}`);
	let at = $state(Math.max(0, asked));
	let flat = $state(false);

	onMount(() => {
		if (!list) return;
		const rows = [...list.children], phone = matchMedia('(max-width: 759px)');
		let watch: IntersectionObserver | undefined;
		// A tool is on from when its name passes a line across the window until the next one's does. Beside the picture
		// the line lies a little under the middle; under it, in the middle of the room that is left for the words.
		const look = () => {
			const line = phone.matches ? 78 : 60;
			watch?.disconnect();
			watch = new IntersectionObserver(
				(seen) => {
					for (const x of seen) if (x.isIntersecting) at = rows.indexOf(x.target);
				},
				{ rootMargin: `-${line}% 0px -${99.9 - line}% 0px` }
			);
			rows.forEach((r) => watch?.observe(r));
		};
		look();
		phone.addEventListener('change', look);
		return () => {
			watch?.disconnect();
			phone.removeEventListener('change', look);
		};
	});
</script>

<svelte:head>
	<title>Software · betlab</title>
</svelte:head>

<div class="tools" class:flat>
	<section class="wrap opening">
		<h1 class="h-page" lang="en">Software</h1>
		<p class="lead"><Short text={t.softwareLead[lang]} /></p>
	</section>

	{#if !flat}
		<div class="stage" data-sky="night">
			<Show tools={names} {at} fade={56} failed={() => (flat = true)} />
			<nav aria-label="Software" lang="en">
				{#each repos as r, i (r.name)}
					<a href="#{toolId(r.name)}" class:on={i === at} aria-current={i === at ? 'true' : undefined}>{r.name}</a>
				{/each}
			</nav>
		</div>
	{/if}

	<ul class="list rows" bind:this={list}>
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
</div>

<style>
	/* The plain list: what is here without a script, or where nothing can be drawn. The rows share one set of columns,
	   and the middle one is never narrower than the longest area's name */
	.tools {
		/* the page's own ground, for what lies on the night of the picture */
		--page: var(--bg);
	}
	.stage {
		display: none;
	}
	.list {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(min-content, 0.8fr) 252px;
		column-gap: 40px;
		width: 100%;
		padding-inline: var(--pad);
	}
	li {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
		gap: 10px 40px;
		align-items: baseline;
		padding: 26px 0;
		/* reached from the head line's Software panel: the tool comes to rest under the line */
		scroll-margin-top: calc(var(--head) + 8px);
	}
	h2 {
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
	/* one column, all of it on the left edge; what can be pressed is 44px high and holds the room between the lines */
	@media (max-width: 900px) {
		.list {
			grid-template-columns: minmax(0, 1fr);
		}
		li {
			row-gap: 0;
			padding-bottom: 16px;
		}
		.go {
			grid-column: auto;
			justify-content: flex-start;
		}
		.area,
		.go .link {
			--reach: 0px;
			margin-inline: -8px;
			padding: 10px 8px;
			outline-offset: -6px;
		}
	}

	/* The tools at work beside their names */
	@media (scripting: enabled) {
		.tools:not(.flat) {
			display: grid;
			grid-template-columns: minmax(0, 43fr) minmax(0, 57fr);
			grid-template-rows: auto 1fr;

			.opening {
				grid-column: 1;
				padding-right: 24px;
			}
			/* from under the head line to the window's foot, and out to its edge */
			.stage {
				display: block;
				grid-column: 2;
				grid-row: 1 / span 2;
				position: sticky;
				top: var(--head);
				align-self: start;
				height: calc(100svh - var(--head));
				margin-top: var(--head);
				background: var(--bg);
				color: var(--ink);
			}
			.lead {
				text-wrap: balance;
			}
			.list {
				display: block;
				grid-column: 1;
				padding-right: 24px;
			}
			li {
				display: block;
				min-height: 80svh;
				padding: 0;
				border: 0;
				background: none;
				/* the name comes to rest over the middle of the picture */
				scroll-margin-top: calc(var(--head) + 22svh);
			}
			h2 {
				font-size: clamp(33px, 3.35vw, 62px);
				line-height: 1.08;
				font-weight: 350;
				letter-spacing: -0.028em;
				overflow-wrap: anywhere;
			}
			.what p {
				margin-top: 14px;
				max-width: 34ch;
				font-size: clamp(17px, 1.32vw, 22px);
				line-height: 1.5;
				text-wrap: balance;
			}
			.areas {
				display: grid;
				justify-items: start;
				gap: 0;
				margin-top: 16px;
				font-size: clamp(15.5px, 1.12vw, 18px);
			}
			.go {
				justify-content: flex-start;
				gap: 0 26px;
				margin-top: 6px;
				font-size: clamp(16px, 1.15vw, 18.5px);
			}
			.area,
			.go .link {
				--reach: 0px;
				margin-inline: -8px;
				padding: 10px 8px;
				outline-offset: -6px;
			}
		}
	}
	nav {
		position: absolute;
		inset: auto 0 0;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0 clamp(2px, 0.6vw, 12px);
		padding: 56px 16px 10px;
		font-size: clamp(13px, 0.94vw, 15px);
		/* the dots go out behind the names */
		background: linear-gradient(transparent, var(--bg) 62%);
		pointer-events: none;
	}
	nav a {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding-inline: 7px;
		color: var(--ink-3);
		white-space: nowrap;
		pointer-events: auto;
		transition: color 0.3s;
	}
	nav a.on {
		color: var(--ink);
	}
	@media (hover: hover) {
		nav a:hover {
			color: var(--ink);
		}
	}

	/* three and three, where the six do not fit one line */
	@media (max-width: 1040px) {
		nav {
			display: grid;
			grid-template-columns: repeat(3, auto);
			justify-content: center;
			justify-items: center;
		}
		nav a {
			min-height: 36px;
		}
	}

	/* A phone: the picture stays under the head line, and the words go by beneath it */
	@media (scripting: enabled) and (max-width: 759px) {
		.tools:not(.flat) {
			display: block;

			.opening {
				padding-right: var(--pad);
			}
			.stage {
				z-index: 1;
				height: 45svh;
				margin-top: 26px;
			}
			/* the words fade before they pass under it */
			.stage::after {
				content: '';
				position: absolute;
				inset: 100% 0 auto;
				height: 34px;
				background: linear-gradient(var(--page), transparent);
				pointer-events: none;
			}
			nav {
				display: none;
			}
			.list {
				padding: 34px var(--pad) 0;
			}
			li {
				min-height: 56svh;
				scroll-margin-top: calc(var(--head) + 45svh + 34px);
			}
			li:last-child {
				min-height: calc(55svh - var(--head) - 34px);
			}
			h2 {
				font-size: clamp(30px, 8.6vw, 38px);
			}
			.what p {
				margin-top: 10px;
			}
			.areas {
				margin-top: 10px;
			}
			.go {
				margin-top: 0;
			}
		}
	}
</style>

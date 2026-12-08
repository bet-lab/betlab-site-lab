<script lang="ts">
	// The hub's frame around every working page the registry lists (projects.ts): the project switch
	// and the project's pages. The root layout puts a listed page in it; a study page never is. It
	// brings its own small stylesheet (shell.css, no Tailwind reset), so it sits on the board, on the
	// Tailwind pages and on pages with styles of their own alike, and changes nothing inside them.
	// A sidebar: the project switch over the project's pages, folding to a rail of icons; on a phone,
	// a drawer under a one-line bar.
	import { onMount, tick, type Snippet } from 'svelte';
	import { browser } from '$app/env';
	import PanelLeft from '@lucide/svelte/icons/panel-left';
	import PanelLeftClose from '@lucide/svelte/icons/panel-left-close';
	import PanelLeftOpen from '@lucide/svelte/icons/panel-left-open';
	import shellCss from './shell.css?url';
	import ProjectSwitch from './ProjectSwitch.svelte';
	import { rememberProject } from './home.js';
	import { pathOf, type HubHere } from './projects.js';

	let { here, children }: { here: HubHere; children: Snippet } = $props();

	// Every listed page stands at /<kind>/<project>/<page>/, three steps under the site's root.
	const root = '../../../';
	// The stylesheet: relative on the server (prerender), as Vite gives it in the browser; decided by
	// `browser`, never by testing the URL (see Board.svelte).
	const cssHref = browser ? shellCss : shellCss.startsWith('/') ? `../../..${shellCss}` : shellCss;

	// The sidebar folds to a rail; the choice is this browser's (a convenience: without storage it
	// opens unfolded). The class is set before the first paint by the script in the head, so a folded
	// sidebar never shows unfolded first.
	const railKey = 'hub-sidebar';
	let rail = $state(false);
	// On a phone the sidebar is a drawer: opening it moves the focus in, closing it (the scrim, Escape,
	// the button) brings the focus back to the button. Closed, it is hidden (shell.css), so the
	// keyboard never lands on its links.
	let drawer = $state(false);
	let opener = $state<HTMLButtonElement>();
	let side = $state<HTMLElement>();

	async function openDrawer() {
		drawer = true;
		await tick();
		(side?.querySelector<HTMLElement>('.hub-page[aria-current="page"]') ?? side?.querySelector<HTMLElement>('a, button'))?.focus();
	}

	function closeDrawer() {
		drawer = false;
		opener?.focus();
	}
	const foldScript = `<script>try{if(localStorage.getItem('${railKey}')==='rail')document.documentElement.classList.add('hub-rail')}catch(e){}<\/script>`;

	function fold() {
		rail = !rail;
		document.documentElement.classList.toggle('hub-rail', rail);
		try {
			localStorage.setItem(railKey, rail ? 'rail' : 'open');
		} catch {
			// Storage blocked: the fold lasts for this page only.
		}
	}

	onMount(() => {
		rail = document.documentElement.classList.contains('hub-rail');
		rememberProject(here.project);
	});
</script>

<svelte:head>
	<link rel="stylesheet" href={cssHref} />
	{@html foldScript}
</svelte:head>

<svelte:window onkeydown={(e) => drawer && e.key === 'Escape' && closeDrawer()} />

<div class="hub" data-sveltekit-reload>
	<div class="hub-bar">
		<button class="hub-icon-button" type="button" aria-label="탐색 열기" aria-expanded={drawer} bind:this={opener} onclick={openDrawer}>
			<PanelLeft size={18} aria-hidden="true" />
		</button>
		<span class="hub-bar-where"><span class="hub-bar-project">{here.project.name}</span><span aria-hidden="true">/</span>{here.page.label}</span>
	</div>
	{#if drawer}<button class="hub-scrim" type="button" aria-label="탐색 닫기" onclick={closeDrawer}></button>{/if}
	<aside class="hub-side" data-open={drawer || undefined} aria-label="허브 탐색" bind:this={side}>
		<div class="hub-side-head">
			<ProjectSwitch {here} {root} />
		</div>
		<nav class="hub-pages" aria-label="{here.project.name} 페이지">
			{#each here.project.pages as g (g.slug)}
				<a
					class="hub-page"
					href="{root}{pathOf(here.project, g)}/"
					aria-current={g.slug === here.page.slug ? 'page' : undefined}
					title="{g.label} — {g.about}"
					data-hub-page={g.slug}
				>
					<g.icon class="hub-page-icon" size={16} aria-hidden="true" />
					<span class="hub-page-label">{g.label}</span>
				</a>
			{/each}
		</nav>
		<div class="hub-side-foot">
			<button class="hub-fold" type="button" onclick={fold} aria-label={rail ? '사이드바 펴기' : '사이드바 접기'} title={rail ? '사이드바 펴기' : '사이드바 접기'}>
				{#if rail}<PanelLeftOpen size={16} aria-hidden="true" />{:else}<PanelLeftClose size={16} aria-hidden="true" /><span>접기</span>{/if}
			</button>
		</div>
	</aside>
	<div class="hub-main">{@render children()}</div>
</div>

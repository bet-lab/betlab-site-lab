<script lang="ts">
	// One project in a hub list, as a card like a study on the board's 시안 tab: its name, its newest
	// studies, and its pages (the board first).
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { HubProject } from './projects.js';

	let {
		project,
		href
	}: {
		project: HubProject;
		/** Path from the current page to the project's root, ending in '/'. */
		href: string;
	} = $props();

	const count = $derived(project.studies.length);
	const newest = $derived(project.studies[0]);
	const stills = $derived(project.still ? project.studies.slice(0, 6) : []);
	const board = $derived(project.pages.find((p) => p.slug === 'board'));
	const facts = $derived([count && `시안 ${count}편`, newest && `최근 ${newest.round}차`].filter(Boolean).join(' · '));
</script>

<Card.Root class="gap-3 py-3 shadow-none" data-hub-project={project.id}>
	<Card.Header class="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4">
		<Card.Title class="text-sm"><span class="mr-1.5">{project.name}</span>{project.about}</Card.Title>
		<Card.Description class="text-xs">{facts}</Card.Description>
	</Card.Header>
	<Card.Content class="grid grid-cols-[minmax(0,1fr)_300px] gap-4 px-4 max-lg:grid-cols-1">
		{#if stills.length}
			<a
				href={board ? `${href}${board.slug}/` : href}
				class="grid grid-cols-6 content-start gap-x-2 gap-y-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-foreground max-md:grid-cols-3"
				aria-label="{project.name} {board?.label ?? ''}"
				data-hub-stills
			>
				{#each stills as s (s.slug)}
					<span class="min-w-0">
						<img
							src="{href}{project.still?.(s.slug)}"
							alt=""
							loading="lazy"
							decoding="async"
							class="aspect-[16/10] w-full rounded-md bg-muted object-cover"
						/>
						<span class="mt-1 block truncate text-xs leading-snug"><b class="mr-1 font-semibold">{s.label}</b>{s.name}</span>
					</span>
				{/each}
			</a>
		{:else}
			<span></span>
		{/if}
		<div class="grid content-start gap-2" data-hub-pages>
			{#each project.pages as page (page.slug)}
				<Button
					href="{href}{page.slug}/"
					variant={page.slug === 'board' ? 'default' : 'outline'}
					size="sm"
					class="h-8 justify-start text-[13px]"
					title={page.about}
					data-hub-page={page.slug}>{page.label}<span class="ml-auto text-xs font-normal opacity-70">{page.about}</span></Button
				>
			{/each}
		</div>
	</Card.Content>
</Card.Root>

<script lang="ts" module>
	/** the name that is up, one on the whole page: the row it is up in (by the id of its signs), and whether it is under
	 *  that row. In every other row that has the sign of that name, the sign takes the light too */
	const up = $state({ row: '', name: '', under: false });
	/** the signs of that row, and the kind of pointer that brought the name up */
	let signs: HTMLElement;
	let by = '';

	// the room over the row may be above the window, or behind the lines that stay at the window's top
	const place = () => {
		const row = signs.closest('li')!;
		const { left, top } = row.getBoundingClientRect();
		up.under = !row.contains(document.elementFromPoint(left + 8, top + 3));
	};
	const press = (e: Event) => {
		if (!signs.contains(e.target as Node)) hide();
	};
	function show(row: string, name: string, node: HTMLElement, pointer: string) {
		Object.assign(up, { row, name });
		signs = node;
		by = pointer;
		place();
		document.addEventListener('scroll', place, { passive: true });
		document.addEventListener('pointerdown', press);
	}
	function hide() {
		Object.assign(up, { row: '', name: '', under: false });
		document.removeEventListener('scroll', place);
		document.removeEventListener('pointerdown', press);
	}
</script>

<script lang="ts">
	// The signs beside a publication: those of its research areas and, after them, those of a few keywords of its
	// title. They stand without words. The name of one comes up in the room over the row while a pointer is on it, or
	// from a finger's tap until the next one; where that room is out of sight, it comes up in the room under the row.
	// The keyboard, on the title, brings up the names of them all under the row. The row (the list's `li`) is the box
	// the names are placed in: it is `position: relative`, with 18px or more over what it says and 20px under it.
	// `lit` is the area being looked at (see WorkRow).
	//   --signs-flow   the signs of a kind go down (row, as here) or along (column)
	//   --signs-gap    between two signs
	//   --signs-none   in a row of no area, the place of its areas is kept (block, as here) or not (none)
	import type { Attachment } from 'svelte/attachments';
	import { topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import AreaMark from './AreaMark.svelte';
	import KeywordMark from './KeywordMark.svelte';
	import { getSite } from './context.js';
	import { keywordsOf } from './keywords.js';

	let { work, lit = null }: { work: Work; lit?: TopicId | null } = $props();

	const areas = $derived(topicsOf(work).map((id) => topics.find((x) => x.id === id)!));
	const keywords = $derived(keywordsOf(work));
	const names = $derived([...areas, ...keywords].map((x) => x.name));

	const site = getSite();
	const lang = $derived(site.lang);
	const id = $props.id();
	const here = $derived(up.row === id);
	const point: Attachment<HTMLElement> = (node) => {
		const nameAt = (e: Event) => (e.target as Element).closest<HTMLElement>('.sign')?.dataset.name;
		// a mouse or a pen: the name of the sign it is on (one that a finger brought up stays when a mouse goes away)
		node.addEventListener('pointerover', (e) => {
			if (e.pointerType === 'touch') return;
			const name = nameAt(e);
			if (name) show(id, name, node, e.pointerType);
			else hide();
		});
		node.addEventListener('pointerleave', (e) => {
			if (e.pointerType !== 'touch' && by !== 'touch') hide();
		});
		// a finger's tap, and a second one on the same sign; a pen that is not seen before it is down. Not every browser
		// says with the click what made it
		let pressed = '';
		node.addEventListener('pointerdown', (e) => (pressed = e.pointerType));
		node.addEventListener('click', (e) => {
			if (pressed === 'mouse') return;
			const name = nameAt(e);
			if (!name || (pressed === 'touch' && by === 'touch' && here && up.name === name)) hide();
			else show(id, name, node, pressed);
		});
		// a pointer may have come to rest on a sign before the page woke
		const held = node.querySelector<HTMLElement>('.sign:hover')?.dataset.name;
		if (held) show(id, held, node, 'mouse');
	};
	// the page may be left with a name up: the next one starts with none, also where it is this one in the other language,
	// which keeps its rows
	$effect(() => {
		void lang;
		return () => {
			if (up.row === id) hide();
		};
	});
</script>

{#if names.length}
	<span class={['signs', { under: here && up.under }]} role="img" aria-label={names.join(', ')} {@attach point}>
		<span class="group">
			{#each areas as a (a.id)}
				<span class={['sign', { near: up.name === a.name, up: here && up.name === a.name }]} data-name={a.name}>
					<AreaMark area={a.id} lit={lit === a.id} />
					<span class="name">{a.name}</span>
				</span>
			{/each}
		</span>
		<span class="group">
			{#each keywords as k (k.name)}
				<span class={['sign', { near: up.name === k.name, up: here && up.name === k.name }]} data-name={k.name}>
					<KeywordMark of={k} />
					<span class="name">{k.name}</span>
				</span>
			{/each}
		</span>
		<span class="all">{#each names as name, i (name)}{i ? ', ' : ''}<span class="nw">{name}</span>{/each}</span>
	</span>
{/if}

<style>
	.signs {
		display: flex;
		gap: var(--signs-gap, 8px);
		-webkit-tap-highlight-color: transparent;
	}
	.group {
		display: grid;
		grid-auto-flow: var(--signs-flow, row);
		gap: var(--signs-gap, 8px);
		align-content: start;
		justify-content: start;
	}
	.group:empty {
		display: var(--signs-none, block);
		width: 33px;
	}
	/* the room between two signs belongs to them, so that a pointer going over them is always on one */
	.sign {
		--half: calc(var(--signs-gap, 8px) / 2);
		display: block;
		margin: calc(var(--half) * -1);
		padding: var(--half);
	}
	.sign :global(.mark) {
		display: block;
		width: 33px;
		height: 22px;
	}
	.near :global(.mark:not(.lit)) {
		color: var(--ink);
	}
	.name,
	.all {
		position: absolute;
		left: 0;
		visibility: hidden;
		font-size: 13px;
		line-height: 17px;
		font-weight: 480;
		letter-spacing: 0.005em;
		color: var(--ink);
		pointer-events: none;
	}
	.name {
		top: 2px;
	}
	.under .name {
		top: calc(100% - 18px);
	}
	.name,
	.nw {
		white-space: nowrap;
	}
	/* where they take a second line it goes over the rule between this row and the next, not over what this one says */
	.all {
		top: calc(100% - 18px);
		z-index: 1;
		max-width: 100%;
		background: var(--bg);
	}
	/* on a phone they may take a third: smaller, all three stay in the room between what the two rows say */
	@media (max-width: 619px) {
		.all {
			top: calc(100% - 21px);
			font-size: 12px;
			line-height: 14px;
		}
	}
	.up .name {
		visibility: visible;
	}
	@media (scripting: none) {
		.sign:hover .name {
			visibility: visible;
		}
	}
	/* the keyboard is on the title of this row */
	:global(li:has(> a.title:focus-visible, > .what > a.title:focus-visible)) .signs:not(.under) > .all {
		visibility: visible;
	}
</style>

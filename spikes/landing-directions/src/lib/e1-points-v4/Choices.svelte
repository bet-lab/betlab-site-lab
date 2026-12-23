<script lang="ts" generics="Id extends string">
	// One choice among a few that narrows a list: the area of the publications, the kind of the news. No
	// boxes: a choice is a word, with the sign of its area where it has one, and the chosen one stands over
	// a line of dots, the head line's sign of where the reader is.
	import type { TopicId } from '#lib/site/topics.js';
	import AreaMark from './AreaMark.svelte';

	type Item = { id: Id; name: string; area?: TopicId; en?: boolean };
	let {
		label,
		items,
		value,
		choose,
		near,
		plain = false
	}: {
		label: string;
		items: readonly Item[];
		value: Id;
		choose: (id: Id) => void;
		/** the area pointed at, which lights its sign down the list too */
		near?: { area: TopicId | null; set: (id: TopicId | null) => void };
		/** a few short words, without an area's sign */
		plain?: boolean;
	} = $props();

	/** the area under the pointer and the one that has the focus: the last to come has the light, and gives it
	    back to the other when it leaves */
	let over: TopicId | null = null;
	let held: TopicId | null = null;
	const point = (id: TopicId | null) => {
		over = id;
		near?.set(id ?? held);
	};
	const hold = (id: TopicId | null) => {
		held = id;
		near?.set(id ?? over);
	};

	let row = $state<HTMLElement>();
	let width = $state(0);
	// where the words run past the window (a phone), the chosen one is brought into it, also once the window
	// has become that narrow; so is the one the keyboard is on, before it (a browser leaves a word half in the window)
	const bring = (word: HTMLElement | null | undefined) => {
		if (!row || !word || row.scrollWidth <= row.clientWidth) return;
		const left = word.offsetLeft - (row.clientWidth - word.offsetWidth) / 2;
		row.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
	};
	$effect(() => {
		void value;
		void width;
		bring(row?.querySelector<HTMLElement>(':focus-visible') ?? row?.querySelector<HTMLElement>('[aria-pressed="true"]'));
	});
</script>

<div class="row" class:plain role="group" aria-label={label} bind:this={row} bind:clientWidth={width}>
	{#each items as x (x.id)}
		<button
			type="button"
			lang={x.en ? 'en' : undefined}
			aria-pressed={value === x.id}
			onclick={() => choose(x.id)}
			onpointerenter={() => point(x.area ?? null)}
			onpointerleave={() => point(null)}
			onfocus={(e) => {
				hold(x.area ?? null);
				// a frame later: Safari moves the row itself right after the focus, over a move begun here
				const word = e.currentTarget;
				if (word.matches(':focus-visible')) requestAnimationFrame(() => bring(word));
			}}
			onblur={() => hold(null)}
		>
			{#if x.area}
				<AreaMark area={x.area} live={value === x.id} lit={near?.area === x.area} />
			{/if}
			<span class="name">{x.name}</span>
		</button>
	{/each}
</div>

<style>
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0 clamp(20px, 1.95vw, 30px);
		min-width: 0;
	}
	button {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		font-size: 15px;
		font-weight: 500;
		white-space: nowrap;
		text-align: left;
		color: var(--ink-2);
		transition: color 0.2s;
	}
	.plain button {
		font-size: 17px;
	}
	button[aria-pressed='true'] {
		color: var(--ink);
	}
	@media (hover: hover) {
		button:hover {
			color: var(--ink);
		}
		button:hover :global(.mark:not(.lit)) {
			color: var(--ink-2);
		}
	}
	.name {
		position: relative;
	}
	/* the dots light one after another from the left */
	.name::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -7px;
		height: 2px;
		background: radial-gradient(circle at 1px 1px, var(--amber) 0.95px, transparent 1.15px) 0 0 / 5px 2px repeat-x;
		clip-path: inset(0 100% 0 0);
		transition: clip-path 0.36s var(--ease);
	}
	button[aria-pressed='true'] .name::after {
		clip-path: inset(0);
	}
	/* the areas in one line where they fit (from 1430px, a wide scrollbar in the window counted), in two lines
	   of three below it, so that no area is left alone on the second */
	@media (max-width: 1429.98px) {
		.row:not(.plain) {
			display: grid;
			grid-template-columns: repeat(3, max-content);
			column-gap: clamp(20px, 3.4vw, 48px);
		}
	}
	@media (max-width: 780px) {
		/* one line that runs past the window's edge and is moved by hand; its far end fades, and the last word
		   comes to rest before the fade. What scrolls also clips: the focus ring has its room above and below */
		.row {
			position: relative;
			flex-wrap: nowrap;
			gap: 24px;
			margin: -6px calc(-1 * var(--pad));
			padding: 6px 60px 6px var(--pad);
			overflow-x: auto;
			overscroll-behavior-x: contain;
			scrollbar-width: none;
			mask-image: linear-gradient(to right, #000 calc(100% - 56px), transparent);
		}
		.row::-webkit-scrollbar {
			display: none;
		}
		.row:not(.plain) {
			display: flex;
			column-gap: 24px;
		}
		/* moved by the keyboard, the row shows the focus ring whole up to the window's edge */
		.row:has(:focus-visible) {
			mask-image: none;
		}
		button {
			flex: none;
		}
		.row:not(.plain) button {
			font-size: 16px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.name::after {
			transition: none;
		}
	}
</style>

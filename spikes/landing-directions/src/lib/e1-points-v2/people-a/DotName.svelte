<script lang="ts">
	// A person's name written in dots (names.ts). The text stays in the document for reading aloud,
	// selecting and finding; it is drawn by the canvas once the dots are read.
	import type { Attachment } from 'svelte/attachments';
	import type { Person } from '#lib/site/people.js';
	import type { TopicId } from '#lib/site/topics.js';
	import { NameDots, type Kind } from './names.js';
	import { getRoster } from './roster.js';

	let {
		person,
		kind,
		lit = false,
		dim = false,
		emph = null
	}: { person: Person; kind: Kind; lit?: boolean; dim?: boolean; emph?: TopicId | null } = $props();

	const roster = getRoster();
	let name: NameDots | undefined = $state.raw();

	const draw: Attachment<HTMLElement> = (box) => {
		const nd = new NameDots(person, kind, box, box.querySelector('canvas')!);
		const off = roster?.register(nd);
		name = nd;
		void nd.start();
		return () => {
			off?.();
			nd.destroy();
			name = undefined;
		};
	};

	$effect(() => {
		name?.setLit(lit);
	});
	$effect(() => {
		name?.setDim(dim);
	});
	$effect(() => {
		name?.setEmph(emph);
	});
</script>

<span class="pa-name" data-kind={kind} {@attach draw}><span class="tx">{person.name}</span><canvas aria-hidden="true"></canvas></span>

<style>
	.pa-name {
		position: relative;
		display: inline-block;
		font-family: 'Onest Variable', 'Pretendard Variable', system-ui, sans-serif;
		font-weight: 520;
		line-height: 1;
		letter-spacing: 0;
		white-space: nowrap;
		vertical-align: top;
	}
	/* until the dots are drawn the place is kept, empty (scripts off: see Frame) */
	.tx {
		color: transparent;
	}
	/* a browser that gives no canvas shows the letters */
	.pa-name:global(.bare) .tx {
		color: inherit;
	}
	/* no size until the name is measured: a canvas is 300 × 150 by default, which Safari keeps
	   counting as overflow to the right after it has been sized */
	canvas {
		position: absolute;
		left: 0;
		top: 0;
		width: 0;
		height: 0;
		pointer-events: none;
	}
</style>

<script lang="ts">
	// The tools at work, drawn in dots: one picture that acts whichever tool is `at`, and flies from one to the next.
	import { onMount } from 'svelte';
	import Field from '../dots/Field.svelte';
	import type { Field as Drawn } from '../dots/field.js';
	import { Play } from './play.js';
	import { scenes, type Part, type SceneId } from './scenes.js';
	import { setType } from './type.js';
	import { theme } from '../theme.svelte.js';

	let {
		tools,
		at = 0,
		band = false,
		fade = 1,
		quiet = false,
		reach = 0,
		parts = [],
		close = false,
		names,
		failed
	}: {
		tools: SceneId[];
		/** which of them is on */
		at?: number;
		/** a picture much wider than high: the tool's other composition, where it has one */
		band?: boolean;
		/** px over which the dots come out of the dark at the left edge */
		fade?: number;
		/** it stands at the scene's best moment, and plays on from there only while this is false */
		quiet?: boolean;
		/** how far the reader's scrolling has brought the flight to this tool (0 … 1) */
		reach?: number;
		/** of the small loop (TMHP/ring): the places to light */
		parts?: readonly Part[];
		/** cut close: the scene fills nine tenths of the width, from the left edge on */
		close?: boolean;
		/** what is written into the picture of enex-analysis-engine */
		names?: { steps: readonly string[]; note: readonly string[] };
		/** called where nothing can be drawn */
		failed?: () => void;
	} = $props();

	/** px a picture cut close reaches past its column on the dark page */
	const OUT = 20;
	let box = $state<HTMLElement>();
	let play = $state.raw<Play>();
	let drawn: Drawn | null = null;
	/** (a canvas is black until something has been drawn in it) */
	let begun = $state(false);
	let wake = () => {};

	/** the row of five of enex-analysis-engine in the picture (px), and which of them it is at */
	let row = $state.raw<Play['row']>();
	let stage = $state(0);

	const rest = $derived(scenes[tools[at]]?.rest ?? 0);

	$effect(() => {
		const k = at;
		if (!play) return;
		play.aim(k);
		wake();
	});

	$effect(() => {
		if (!quiet) wake();
	});

	$effect(() => {
		play?.hurry(reach);
	});

	$effect(() => {
		play?.light(parts);
		wake();
	});

	const ready = (f: Drawn | null, w: () => void) => {
		drawn = f;
		wake = w;
		if (f) {
			// (what was given to the picture before this one is not in it)
			told = '';
			size();
		} else if (begun) begun = false;
		else failed?.();
	};

	const step = (_: number, dt: number, calm: boolean) => {
		play?.step(quiet ? 0 : dt, calm);
		begun = true;
		if (names && play && tools[at] === 'enex-analysis-engine') stage = play.stage;
	};

	$effect(() => {
		// (the ground of the page was turned)
		void [theme.mode, fade];
		size();
		wake();
	});

	let told = '';
	const size = () => {
		if (!box || !play) return;
		const w = box.clientWidth, h = box.clientHeight;
		if (!w || !h) return;
		// (on a light page the picture's own edge is seen: there the scene stands a little in from it; on the dark one the
		// picture reaches past its column, where its glow ends without an edge: `.close`)
		play.size({ w, h, band, fade, close: close ? (theme.mode === 'light' ? { share: 0.88, left: w * 0.06 } : { share: 0.92 * (1 - (2 * OUT) / w), left: OUT }) : null });
		if (names) row = play.row;
		if (!drawn || !tools.includes('reference-validator')) return;
		const unit = play.unitOf(tools.indexOf('reference-validator')), face = getComputedStyle(box).fontFamily, now = `${w} ${h} ${unit}`;
		if (now === told) return;
		told = now;
		// the type is read from a drawing, so the face has to be there first (or, where it does not come, the one that
		// stands in for it)
		void Promise.allSettled([400, 480].map((x) => document.fonts.load(`${x} 40px ${face}`))).then(() => {
			if (!play || !drawn || told !== now) return;
			const type = setType(face, play.count / (play.band ? 2 : 1), unit, w / 2 / unit, play.band, !play.band && w < 520);
			if (!type) return;
			play.type(type);
			drawn.picture('uType', type.sheet);
			wake();
		});
	};

	onMount(() => {
		if (!box) return;
		const el = box, small = window.innerWidth < 600, wide = band && !small && tools.includes('reference-validator');
		const p = new Play(tools, tools[0] === 'TMHP/ring' ? 2100 : tools[0] === 'TMHP/near' ? (small ? 22000 : 58000) : quiet ? (small ? 9000 : 15000) : small ? 18000 : wide ? 56000 : 30000);
		p.jump(at, !quiet);
		if (quiet) p.settle();
		play = p;
		const watch = new ResizeObserver(size);
		watch.observe(el);
		const move = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			const r = el.getBoundingClientRect();
			p.point((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
		};
		const gone = () => p.point(null);
		el.addEventListener('pointermove', move);
		el.addEventListener('pointerleave', gone);
		return () => {
			watch.disconnect();
			el.removeEventListener('pointermove', move);
			el.removeEventListener('pointerleave', gone);
			drawn = null;
		};
	});
</script>

<div class="show" class:begun class:close style:--out="{OUT}px" bind:this={box} data-at={tools[at]}>
	{#if play}
		<Field class="fill" spec={play.spec} live={!quiet} still={rest} {step} {ready} />
		{#if names && row}
			<div class="names" class:on={begun && tools[at] === 'enex-analysis-engine'} aria-hidden="true">
				<p class="note" style:top="{(row.under + row.top) / 2}px">{#each names.note as line, i (i)}{i ? ' ' : ''}<b>{line}</b>{/each}</p>
				{#each names.steps as name, i (i)}
					<span class:here={i === stage} style:left="{row.x[i]}px" style:top="{row.foot}px">{name}</span>
				{/each}
			</div>
		{/if}
	{/if}
</div>

<style>
	.show {
		position: relative;
		width: 100%;
		height: 100%;
		font-family: var(--display);
	}
	:global(html[data-e1v4-theme='dark']) .close {
		width: calc(100% + 2 * var(--out));
		margin-inline: calc(-1 * var(--out));
		mask-image: linear-gradient(90deg, transparent, #000 var(--out), #000 calc(100% - var(--out)), transparent), linear-gradient(transparent, #000 10px, #000 calc(100% - 10px), transparent);
		mask-composite: intersect;
	}
	.show:not(.begun) :global(canvas) {
		visibility: hidden;
	}
	.show :global(.fill) {
		position: absolute;
		inset: 0;
	}
	/* the words come when the dots have landed, and go as soon as they leave */
	.names {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: 0;
		font-family: var(--body);
		transition: opacity 0.2s;
	}
	.names.on {
		opacity: 1;
		transition: opacity 0.6s 0.7s;
	}
	.names span,
	.note {
		position: absolute;
		font-size: clamp(13px, 1vw, 16px);
		line-height: 1.35;
	}
	.names span {
		margin-top: 0.75em;
		transform: translateX(-50%);
		color: var(--ink-3);
		white-space: nowrap;
		transition: color 0.4s;
	}
	.names .here {
		color: var(--ink);
	}
	.note {
		inset-inline: 20px;
		transform: translateY(-50%);
		text-align: center;
		text-wrap: balance;
		color: var(--ink-2);
	}
	/* (a sentence goes to the next line whole) */
	.note b {
		display: inline-block;
		font-weight: inherit;
	}
</style>

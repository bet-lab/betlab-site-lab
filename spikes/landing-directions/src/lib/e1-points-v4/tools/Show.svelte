<script lang="ts">
	// The tools at work, drawn in dots: one picture that acts whichever tool is `at`, and flies from one to the next.
	import { onMount } from 'svelte';
	import Field from '../dots/Field.svelte';
	import type { Field as Drawn } from '../dots/field.js';
	import { Play } from './play.js';
	import { scenes, type SceneId } from './scenes.js';
	import { setType } from './type.js';

	let {
		tools,
		at = 0,
		band = false,
		fade = 1,
		quiet = false,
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
		/** called where nothing can be drawn */
		failed?: () => void;
	} = $props();

	let box = $state<HTMLElement>();
	let play = $state.raw<Play>();
	let drawn: Drawn | null = null;
	/** (a canvas is black until something has been drawn in it) */
	let begun = $state(false);
	let wake = () => {};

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
	};

	let told = '';
	const size = () => {
		if (!box || !play) return;
		const w = box.clientWidth, h = box.clientHeight;
		if (!w || !h) return;
		play.size({ w, h, band, fade });
		if (!drawn || !tools.includes('reference-validator')) return;
		const face = getComputedStyle(box).fontFamily, now = `${w} ${h}`;
		if (now === told) return;
		told = now;
		// the type is read from a drawing, so the face has to be there first (or, where it does not come, the one that
		// stands in for it)
		void Promise.allSettled([400, 480].map((x) => document.fonts.load(`${x} 40px ${face}`))).then(() => {
			if (!play || !drawn || told !== now) return;
			const type = setType(face, play.count / (play.band ? 2 : 1), play.unit, w / 2 / play.unit, play.band, !play.band && w < 520);
			if (!type) return;
			play.type(type);
			drawn.picture('uType', type.sheet);
			wake();
		});
	};

	onMount(() => {
		if (!box) return;
		const el = box, small = window.innerWidth < 600, wide = band && !small && tools.includes('reference-validator');
		const p = new Play(tools, quiet ? 9000 : small ? 16000 : wide ? 56000 : 30000);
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

<div class="show" class:begun bind:this={box} data-at={tools[at]}>
	{#if play}
		<Field class="fill" spec={play.spec} live={!quiet} still={rest} {step} {ready} />
	{/if}
</div>

<style>
	.show {
		position: relative;
		width: 100%;
		height: 100%;
		font-family: var(--display);
	}
	.show:not(.begun) :global(canvas) {
		visibility: hidden;
	}
	.show :global(.fill) {
		position: absolute;
		inset: 0;
	}
</style>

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
		/** a picture much wider than high */
		band?: boolean;
		/** px over which the dots come out of the dark at the left edge */
		fade?: number;
		/** drawn once, at the scene's best moment, and left */
		quiet?: boolean;
		/** called where nothing can be drawn */
		failed?: () => void;
	} = $props();

	let box = $state<HTMLElement>();
	let play = $state.raw<Play>();
	let drawn: Drawn | null = null;
	let wake = () => {};

	const rest = $derived(scenes[tools[at]]?.rest ?? 0);

	$effect(() => {
		const k = at;
		if (!play) return;
		play.aim(k);
		wake();
	});

	const ready = (f: Drawn | null, w: () => void) => {
		drawn = f;
		wake = w;
		if (!f) return failed?.();
		size();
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
		// the type is read from a drawing, so the face has to be there first
		void Promise.all([400, 480].map((x) => document.fonts.load(`${x} 40px ${face}`))).then(() => {
			if (!play || !drawn || told !== now) return;
			const type = setType(face, play.count, play.unit, w / 2 / play.unit, band, !band && w < 520);
			if (!type) return;
			play.type(type);
			drawn.picture('uType', type.sheet);
			wake();
		});
	};

	onMount(() => {
		if (!box) return;
		const el = box, small = window.innerWidth < 600;
		const p = new Play(tools, quiet ? 9000 : small ? 16000 : 30000);
		p.jump(at, !quiet);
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

<div class="show" bind:this={box} data-at={tools[at]}>
	{#if play}
		<Field class="fill" spec={play.spec} live={!quiet} still={rest} step={(_, dt, calm) => play?.step(dt, calm || quiet)} {ready} />
	{/if}
</div>

<style>
	.show {
		position: relative;
		width: 100%;
		height: 100%;
		font-family: var(--display);
	}
	.show :global(.fill) {
		position: absolute;
		inset: 0;
	}
</style>

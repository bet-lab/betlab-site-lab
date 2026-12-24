<script lang="ts">
	// What is written into the third place when its heat stands in layers (engine/layers.ts): at the left end of every layer
	// what it is and what can be done with it, which goes out as the sky is stirred, and what is left of it all. The reader can
	// stir, and take it back: only here.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import { clamp, mix, smooth } from './engine/ease.js';
	import type { Points } from './engine/engine.js';
	import { BEAT, borderOf, LAYERS, layOf, type LayersState } from './engine/layers.js';
	import type { Kind } from './engine/places.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, cues, fade, onFaces, put, unmarked } from './written.js';

	const site = getSite();
	const words = $derived(say.layers[site.lang]);
	const ids = Array.from({ length: LAYERS }, (_, i) => i);
	/** how much is still seen of the name of a layer that has gone out: the ladder stays, for what is left to be measured by */
	const OUT = 0.34;

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), track = $state<HTMLElement>(), back = $state<HTMLElement>(), all = $state<HTMLElement>();
	const at: HTMLElement[] = $state([]);
	let left = $state(42), stirred = $state(0), key = '', told: LayersState | undefined, wide = 1;
	/** where the hand took hold of the sky: its x, and how far it was stirred then */
	let held: { x: number; from: number } | undefined;
	const boxes: Record<string, Hush['at']> = {};
	const cue = cues();
	onFaces(() => (key = ''));

	/** Puts everything where the layers are on a view of this size; `a`: how far the place is there at all. Returns the boxes
	 *  of what is written, for the picture to go quiet behind it. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind): Hush[] | undefined {
		const s = (told = eng?.told.layers);
		if (!box) return;
		if (!s || a <= 0.02) {
			fade(box, 0);
			return;
		}
		fade(box, a);
		const phone = kind === 'phone', now = `${w} ${h} ${kind} ${site.lang}`;
		if (now !== key) {
			const l = layOf(w, h, kind);
			ids.forEach((i) => put(at[i], 0, (borderOf(l, i) + borderOf(l, i + 1)) / 2));
			wide = phone ? 200 : 260;
			if (track) Object.assign(track.style, { top: `${l.top.toFixed(1)}px`, height: `${(l.water - l.top + 44).toFixed(1)}px` });
			box.style.setProperty('--wide', `${wide}px`);
			box.style.setProperty('--under', `${(l.water + (phone ? 4 : 54)).toFixed(1)}px`);
			// (the night comes in from the left edge as far as the names reach, and the layers come out of it)
			ids.forEach((i) => {
				const b = at[i] && box ? boxOf(at[i], box) : undefined;
				if (b) boxes[i] = [(b[0] + b[2]) * (phone ? 0.5 : 0.42), b[1], (b[0] + b[2]) * (phone ? 0.5 : 0.42), Math.max(b[3], l.high / LAYERS / 2 - 4)];
			});
			for (const [id, el] of Object.entries({ tell, back })) if (el) boxes[id] = boxOf(el, box);
			key = now;
		}
		const t = s.clock, count = Math.round(s.left);
		if (left !== count) left = count;
		if (Math.abs(stirred - s.now) > 0.004) stirred = s.now;
		track?.style.setProperty('--at', `${(s.now * wide).toFixed(1)}px`);
		cue.tick(s.run);
		const quiet: Hush[] = [];
		const go = (id: string | number, much: number, soft: number) => much > 0.02 && boxes[id]?.[2] && quiet.push({ at: boxes[id], a: much * a, soft });
		ids.forEach((i) => {
			const come = cue.of(`name${i}`, t >= BEAT.names + 0.12 * i), k = fade(at[i], come * mix(OUT, 1, cue.of(`can${i}`, s.can[i] > 0.5)));
			// (the ash is dark enough by itself, but for a name that has gone out)
			go(i, (i < 2 ? 0.95 : 0.86) * come * (1 - (k < 0.9 * come ? 0.35 : 0.7) * smooth(0.7, 1, s.now)), phone ? 60 : 180);
		});
		const said = fade(tell, cue.of('tell', t >= BEAT.names + 0.4));
		if (!phone) go('tell', 0.86 * said, 64);
		// (nothing is lost of the heat: that is said once it is all one)
		fade(all, cue.of('all', s.now > 0.88));
		fade(track, cue.of('track', t >= BEAT.names + 0.6));
		fade(back, cue.of('back', s.now > 0.95 && t >= BEAT.still - 0.6));
		return quiet;
	}

	const ask = (to: number) => {
		if (told) Object.assign(told, { asked: clamp(to), askedAt: told.clock });
	};
	const onDown = (e: PointerEvent) => {
		if (e.button || !told) return;
		held = { x: e.clientX, from: told.now };
		track?.setPointerCapture(e.pointerId);
	};
	const onMove = (e: PointerEvent) => {
		if (held && box) ask(held.from + (e.clientX - held.x) / Math.min(620, box.clientWidth * 0.7));
	};
	const onUp = () => (held = undefined);
	const onKey = (e: KeyboardEvent) => {
		const by = { ArrowLeft: -0.05, ArrowDown: -0.05, ArrowRight: 0.05, ArrowUp: 0.05, PageDown: -0.25, PageUp: 0.25 }[e.key];
		if (by === undefined && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		ask(by === undefined ? (e.key === 'Home' ? 0 : 1) : (told?.asked ?? stirred) + by);
	};
</script>

<div class="written" bind:this={box}>
	<div
		class="track"
		role="slider"
		tabindex="0"
		aria-label={words.slider}
		aria-valuemin={0}
		aria-valuemax={100}
		aria-valuenow={Math.round(stirred * 100)}
		aria-valuetext={words.value(Math.round(stirred * 100), left)}
		bind:this={track}
		onpointerdown={onDown}
		onpointermove={onMove}
		onpointerup={onUp}
		onpointercancel={onUp}
		onselectstart={unmarked}
		onkeydown={onKey}
	>
		<span class="along"><i></i></span>
	</div>
	{#each ids as i (i)}
		<p class="at" bind:this={at[i]}><span>{words.layers[i][0]}<small>{words.layers[i][1]}</small></span></p>
	{/each}
	<p class="back" bind:this={back}>{words.back}</p>
	<p class="tell" style:--tint="#ff8d7c" bind:this={tell}>
		<strong><b>{left}%</b></strong>
		{#each words.of as line (line)}<span>{line}</span>{/each}
		<span bind:this={all}>{words.all}</span>
	</p>
</div>

<style>
	/* each name stands at the left end of its layer, at the middle of its height */
	.at {
		left: var(--pad);
	}
	.at > * {
		transform: translateY(-50%);
	}
	.at small {
		display: block;
		font-weight: 420;
	}
	/* the whole sky is the handle; how far it is stirred stands on a line in the water */
	.track {
		inset-inline: 0;
	}
	/* (it is told by the knob, not by a line around the whole sky) */
	.track:focus-visible {
		outline: none;
	}
	.along {
		position: absolute;
		left: calc(50% - var(--wide) / 2);
		bottom: 8px;
		width: var(--wide);
		height: 1px;
		background: rgb(235 230 220 / 0.4);
	}
	.track i {
		top: 0.5px;
		background: #ffb3a4;
		box-shadow:
			0 0 0 4px rgb(var(--bg-rgb)),
			0 0 0 5.5px rgb(255 141 124 / 0.75);
	}
	.back {
		position: absolute;
		inset-inline: 0;
		top: var(--under);
		margin: 0;
		text-align: center;
		font-size: var(--note);
		line-height: 1.2;
	}
</style>

<script lang="ts">
	// The tracing paper being rolled up from the foot of a picture: a tube of the same paper lying across it, its shadow on what
	// lies under it, and the turn of the sheet over it.
	import { media } from '../walk/media.js';
	import { thick } from '../walk/roll.js';

	/** How wide the roll's own picture is drawn, in px, before it is made as thick as the roll is. */
	const TUBE = 56;

	let box = $state<HTMLElement>();
	let roll = $state<HTMLElement>();
	let was = '';

	/** Lay it on a picture `w` px wide with its middle at `edge` (px down, at the left end and at the right), `off` of the way up; null: there is none. */
	export function set(edge: readonly [number, number] | null, w = 0, off = 0) {
		if (!box || !roll) return;
		const now = edge ? `${edge[0].toFixed(1)} ${edge[1].toFixed(1)} ${w}` : '';
		if (now === was) return;
		was = now;
		box.style.visibility = edge ? 'visible' : 'hidden';
		if (!edge) return;
		const [l, r] = edge;
		roll.style.transform = `translate(0, ${((l + r) / 2).toFixed(1)}px) rotate(${(Math.atan((r - l) / w) - Math.PI / 2).toFixed(5)}rad)`;
		roll.style.setProperty('--long', `${(w * 1.08 + 40).toFixed(1)}px`);
		// it grows with the paper on it
		roll.style.setProperty('--thick', ((thick(w) * (0.85 + 0.35 * off)) / TUBE).toFixed(3));
	}
</script>

<div class="rolls" aria-hidden="true" bind:this={box}>
	<div class="roll" style:--tube="{TUBE}px" bind:this={roll}>
		<div class="sides"></div>
		<div class="tube" style:background-image="url({media('roll.webp')})"></div>
	</div>
</div>

<style>
	/* drawn upright and laid on its side, the light on its upper half */
	.rolls {
		position: absolute;
		inset: 0;
		overflow: hidden;
		visibility: hidden;
		pointer-events: none;
	}
	.roll {
		position: absolute;
		left: 50%;
		top: 0;
		width: 0;
		height: 0;
		will-change: transform;
	}
	.sides,
	.tube {
		position: absolute;
		top: calc(var(--long, 0px) / -2);
		height: var(--long, 0px);
	}
	.sides {
		left: -100px;
		width: 200px;
		transform: scaleX(var(--thick, 1));
		background: linear-gradient(270deg, rgb(74 66 54 / 0) 0, rgb(74 66 54 / 0.04) 16%, rgb(74 66 54 / 0.1) 28%, rgb(74 66 54 / 0.28) 38%, rgb(74 66 54 / 0.28) 50%, rgb(24 28 34 / 0.5) 50%, rgb(24 28 34 / 0.5) 62%, rgb(24 28 34 / 0.26) 72%, rgb(24 28 34 / 0.09) 86%, rgb(24 28 34 / 0) 100%);
	}
	.tube {
		left: calc(var(--tube) / -2);
		width: var(--tube);
		transform: scaleX(var(--thick, 1));
		background: #e8e3d8 0 0 / 100% 100%;
	}
</style>

<script lang="ts" module>
	/** How much of a drawing is there, and how far each kind of line has come (all 0 – 1). */
	export type Sketch = { on: number; gone: number; new: number };
	/** Nothing drawn. */
	export const AWAY: Sketch = { on: 0, gone: 0, new: 0 };
</script>

<script lang="ts">
	// The pencil of one drawing, laid over a picture in that picture's own coordinates: broken lines for what comes
	// away, whole ones for what is new. On the walk the stage moves it every frame (`set`): which part of the picture
	// is on the screen, how much of the drawing is there, how far the hand has come. Standing still (less motion, or
	// the pictures did not come) it is drawn whole over a known part. The paper itself is not here: at the window it
	// is in the photograph — the lines stop at its edge — and at a building it covers all of the picture.
	import { longest } from '../about/pencil.js';
	import type { Plan } from './hand.js';
	import { H, W, type Rect } from './media.js';

	let {
		plan,
		ink = 'graphite',
		at,
		still = false,
		part = { x: 0, y: 0, w: W, h: H },
		px = 1440,
		light = 1
	}: {
		plan: Plan;
		/** graphite on paper; chalk — a pale pencil — over the hillside at dusk */
		ink?: 'graphite' | 'chalk';
		/** where the plan's own picture lies on this one, when it is not the same picture: its corner and its scale */
		at?: { x: number; y: number; k: number };
		/** standing still, drawn whole: not moved by the walk */
		still?: boolean;
		/** standing still: the part of the picture the box shows */
		part?: Rect;
		/** standing still: how wide the box is on the screen, in px */
		px?: number;
		/** a finer pencil for a close drawing of a small thing: its share of the usual width */
		light?: number;
	} = $props();

	const id = $props.id();
	const k = $derived(at?.k ?? 1);

	/**
	 * A pencil's width on the screen: about a pixel, a little finer on a small screen, and finer where the sheet
	 * itself is seen small — a drawing on a window across the room.
	 */
	const penFor = (perPx: number, width: number) => {
		const scale = k / perPx;
		const base = width < 720 ? 0.84 : 1.06;
		return light * base * Math.min(1, Math.max(0.6, 0.34 + 0.62 * scale));
	};
	const pen = $derived((penFor(part.w / Math.max(1, px), px) * (part.w / Math.max(1, px))) / k);

	/** Every whole line with its length: the longest of its strokes. */
	const lines = $derived(plan.new.map((s) => ({ ...s, l: longest(s.d) })));
	/** How soon the next line starts, as a share of the time one takes: several are always under way. */
	const STEP = 0.11;

	let svg = $state<SVGSVGElement>();
	let gone = $state<SVGGElement>();
	let fresh = $state<SVGGElement>();
	let hand = $state<SVGGElement>();

	const last = { box: '', on: -1, pen: -1, gone: -1, new: -1 };

	/** Lay the drawing over the part `rect` of the picture, on a box `width` px wide. */
	export function set(rect: Rect, width: number, s: Sketch) {
		if (!svg || !gone || !fresh || !hand) return;
		if (s.on !== last.on) {
			svg.style.opacity = s.on.toFixed(3);
			svg.style.visibility = s.on > 0 ? 'visible' : 'hidden';
			last.on = s.on;
		}
		if (s.on <= 0) return;
		const box = `${rect.x.toFixed(2)} ${rect.y.toFixed(2)} ${rect.w.toFixed(2)} ${rect.h.toFixed(2)}`;
		if (box !== last.box) {
			svg.setAttribute('viewBox', box);
			last.box = box;
		}
		const perPx = rect.w / Math.max(1, width);
		const p = (penFor(perPx, width) * perPx) / k;
		if (Math.abs(p - last.pen) > 0.004) {
			hand.style.setProperty('--pen', `${p.toFixed(3)}px`);
			last.pen = p;
		}
		if (s.gone !== last.gone) {
			each(gone, was.gone, s.gone, 0.4, (path, own) => (path.style.opacity = own.toFixed(3)));
			last.gone = s.gone;
		}
		if (s.new !== last.new) {
			each(fresh, was.new, s.new, STEP, (path, own, i) => {
				const { l, fine } = lines[i];
				if (fine) path.style.opacity = own.toFixed(3);
				// not begun: a little past its own length, so the round end of the pencil leaves no dot
				else path.style.strokeDashoffset = `${(own ? l * (1 - ease(own)) : l + 8).toFixed(1)}px`;
			});
			last.new = s.new;
		}
	}

	/** A stroke starts and ends slowly. */
	const ease = (t: number) => t * t * (3 - 2 * t);
	/** How far every line was when it was last touched: only the few under way are touched again. */
	const was: { gone: number[]; new: number[] } = { gone: [], new: [] };
	/** Every line of a group at its own share of the group's time: each starts `step` of a line's time after the one before. */
	function each(group: SVGGElement, were: number[], t: number, step: number, go: (path: SVGPathElement, own: number, i: number) => void) {
		const paths = group.children;
		const all = (paths.length - 1) * step + 1;
		for (let i = 0; i < paths.length; i++) {
			const own = Math.min(1, Math.max(0, t * all - i * step));
			if (own === were[i]) continue;
			were[i] = own;
			go(paths[i] as SVGPathElement, own, i);
		}
	}
</script>

<svg
	bind:this={svg}
	class="sheet {ink}"
	class:still
	viewBox="{part.x} {part.y} {part.w} {part.h}"
	preserveAspectRatio="none"
	aria-hidden="true"
	focusable="false"
	style:opacity={still ? 1 : 0}
>
	{#if plan.paper}<clipPath id="{id}-paper"><polygon points={plan.paper.map((p) => p.join(',')).join(' ')} /></clipPath>{/if}
	<g transform={at ? `translate(${at.x} ${at.y}) scale(${at.k})` : undefined}>
		<g clip-path={plan.paper ? `url(#${id}-paper)` : undefined} bind:this={hand} style:--pen="{pen}px">
			<g class="gone" bind:this={gone}>
				{#each plan.gone as s, i (i)}<path d={s.d} />{/each}
			</g>
			<g class="new" bind:this={fresh}>
				{#each lines as s, i (i)}
					<path d={s.d} class:thin={s.thin} class:faint={s.faint} class:fine={s.fine} style:--l="{s.l}px" />
				{/each}
			</g>
		</g>
	</g>
</svg>

<style>
	.sheet {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		overflow: hidden;
	}
	.gone,
	.new {
		fill: none;
		stroke: #20252b;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.new path {
		stroke-width: calc(var(--pen) * 1.6);
		stroke-opacity: 0.88;
		stroke-dasharray: var(--l) 4000px;
	}
	/* what repeats — the bars of a railing, the seams of a roof — in a lighter hand */
	.new .thin {
		stroke-width: calc(var(--pen) * 0.96);
		stroke-opacity: 0.74;
	}
	/* the shading of a figure: barely there, and there is much of it */
	.new .faint {
		stroke-width: calc(var(--pen) * 0.66);
		stroke-opacity: 0.54;
	}
	/* what lies in the ground: dots */
	.new .fine {
		stroke-width: calc(var(--pen) * 1.2);
		stroke-opacity: 0.8;
		stroke-dasharray: calc(var(--pen) * 0.6) calc(var(--pen) * 3.6);
	}
	.gone path {
		stroke-width: calc(var(--pen) * 1.3);
		stroke-opacity: 0.8;
		stroke-dasharray: calc(var(--pen) * 6) calc(var(--pen) * 5);
	}
	.chalk :is(.gone, .new) {
		stroke: #ece5d6;
	}
	.chalk .new path {
		stroke-opacity: 0.8;
	}
	.chalk .new .thin {
		stroke-opacity: 0.56;
	}
	.chalk .gone path {
		stroke-opacity: 0.6;
	}
</style>

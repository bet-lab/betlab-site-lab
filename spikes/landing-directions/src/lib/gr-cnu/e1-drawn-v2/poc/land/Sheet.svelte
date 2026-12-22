<script lang="ts" module>
	/** How much of a sheet is there, how thick its paper lies, how far each kind of line has come (all 0 – 1). */
	export type Sketch = { on: number; veil: number; gone: number; new: number };
	/** No sheet at all. */
	export const AWAY: Sketch = { on: 0, veil: 0, gone: 0, new: 0 };
</script>

<script lang="ts">
	// One sheet of tracing paper and its pencil, laid over a picture in that picture's own coordinates: broken
	// lines for what comes away, whole ones for what is new. On the walk the stage moves it every frame (`set`):
	// which part of the picture is on the screen, how much of the sheet is there, how far the hand has come.
	// Standing still (less motion, or the pictures did not come) it is drawn whole over a known part.
	//
	// The studio window's sheet has no paper of its own — its paper is in the photograph — and it is drawn in
	// the near picture's units, so on the window it lies scaled down to the glass (`at`).
	import { longest, type Quad } from '../../about/pencil.js';
	import type { Plan } from './hand.js';
	import { H, W, type Rect } from './media.js';
	import { paperOf, type Words } from './sheets.js';

	let {
		plan,
		ink = 'graphite',
		at,
		bare = false,
		still = false,
		part = { x: 0, y: 0, w: W, h: H },
		px = 1440,
		quiet = 1,
		veil = 0.5
	}: {
		plan: Plan;
		/** graphite on a light sheet; chalk — a pale pencil catching the lamp — on the dusk paper */
		ink?: 'graphite' | 'chalk';
		/** where the plan's own picture lies on this one, when it is not the same picture: its corner and its scale */
		at?: { x: number; y: number; k: number };
		/** the paper is in the photograph: only the pencil */
		bare?: boolean;
		/** standing still, drawn whole: not moved by the walk */
		still?: boolean;
		/** standing still: the part of the picture the box shows */
		part?: Rect;
		/** standing still: how wide the box is on the screen, in px */
		px?: number;
		/** standing still: how much of the sheet is there, and how thick the paper lies */
		quiet?: number;
		veil?: number;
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
		return base * Math.min(1, Math.max(0.6, 0.34 + 0.62 * scale));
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
	let film = $state<SVGPolygonElement>();
	let live = $state<Quad>();
	/** The paper in the photograph keeps its place, whatever the screen shows of it. */
	const paperFor = (rect: Rect, words?: Words) => (bare ? plan.paper.d : paperOf(plan, rect, words));
	const paper = $derived(live ?? paperFor(part));
	const points = $derived(paper.map((p) => p.join(',')).join(' '));

	/** A tape across each corner of the sheet. */
	const tapes = $derived(
		(
			[
				[paper[0][0] + 8, paper[0][1] + 6, -38],
				[paper[1][0] - 8, paper[1][1] + 6, 38],
				[paper[2][0] - 8, paper[2][1] - 6, -38],
				[paper[3][0] + 8, paper[3][1] - 6, 38]
			] as const
		).map(([x, y, r]) => `translate(${x} ${y}) rotate(${r})`)
	);

	const last = { box: '', on: -1, veil: -1, pen: -1, gone: -1, new: -1 };

	/** Lay the sheet over the part `rect` of the picture, on a box `width` px wide, clear of the words where they stand. */
	export function set(rect: Rect, width: number, s: Sketch, words?: Words) {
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
			live = paperFor(rect, words);
		}
		const perPx = rect.w / Math.max(1, width);
		const p = (penFor(perPx, width) * perPx) / k;
		if (Math.abs(p - last.pen) > 0.004) {
			hand.style.setProperty('--pen', `${p.toFixed(3)}px`);
			last.pen = p;
		}
		if (film && s.veil !== last.veil) {
			film.style.fillOpacity = s.veil.toFixed(3);
			last.veil = s.veil;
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
	style:opacity={still ? quiet : 0}
>
	<clipPath id="{id}-paper"><polygon {points} /></clipPath>
	<g transform={at ? `translate(${at.x} ${at.y}) scale(${at.k})` : undefined}>
		<g clip-path="url(#{id}-paper)" bind:this={hand} style:--pen="{pen}px">
			{#if !bare}<polygon class="film" {points} bind:this={film} style:fill-opacity={veil} />{/if}
			<g class="gone" bind:this={gone}>
				{#each plan.gone as s, i (i)}<path d={s.d} />{/each}
			</g>
			<g class="new" bind:this={fresh}>
				{#each lines as s, i (i)}
					<path d={s.d} class:thin={s.thin} class:fine={s.fine} style:--l="{s.l}px" />
				{/each}
			</g>
		</g>
		{#if !bare}
			<g class="edge">
				<polygon {points} />
				{#each tapes as t (t)}<rect x="-26" y="-7" width="52" height="14" transform={t} />{/each}
			</g>
		{/if}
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
	.film {
		fill: #efece5;
	}
	.edge polygon {
		fill: none;
		stroke: rgb(255 255 255 / 0.62);
		stroke-width: 1;
	}
	.edge rect {
		fill: rgb(214 201 166 / 0.86);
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

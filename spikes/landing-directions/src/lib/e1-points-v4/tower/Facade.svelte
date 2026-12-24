<script lang="ts">
	// The building of the page in a narrow window: a band of its facade under the title, as wide as the window. Its
	// windows come on one by one until they write the latest year of the list, or draw the sign of the area it was
	// narrowed to. As the page moves on the camera draws
	// back and the photograph comes apart into dots: the corner of the building comes into sight, and its ground floor
	// over the wet ground. The year being read further down is written small in the row over the list (Kinds). Without WebGL or a script: a still.
	import { onMount } from 'svelte';
	import { on } from 'svelte/events';
	import { MediaQuery } from 'svelte/reactivity';
	import Field from '../dots/Field.svelte';
	import type { Field as Drawn } from '../dots/field.js';
	import type { TopicId } from '#lib/site/topics.js';
	import { media } from '../context.js';
	import LitYear from './LitYear.svelte';
	import { hang, STOREY, wallSpec, type View } from './wall.js';
	import { Lamps, late, own, RING, signOf, writes, YEAR } from './windows.js';

	let { year, sign = null, up }: { year: number | undefined; sign?: TopicId | null; /** told once, when the year stands in its windows */ up?: () => void } = $props();

	/** bays of the building, those left dark before the year, and those the window shows as the page opens */
	const COLS = 27, LEFT = 2, SHOWN = 25;

	const lamps = new Lamps(COLS);
	const view: View = { pitch: [15, 13.4], at: [0, 0], pos: 0, photo: 1, dots: 0, fine: 1, net: 3, times: 2, high: 380, ground: Infinity, pass: 0, lean: [0, 0], side: 0, eye: 160 };
	const spec = wallSpec(view, lamps);

	/** the band's size (px) */
	let w = $state(0), h = $state(0);
	let live = $state(false);
	let failed = $state(false);
	/** the page has come alive, in a window that has the band */
	let alive = $state(false);
	const narrow = new MediaQuery('(max-width: 1100px)', false);
	onMount(() => {
		alive = true;
	});
	let field: Drawn | null = null;
	let wake = () => {};
	let hung = false, first = true, stood = false, began = -1, back = 0, mark = '';

	const smooth = (a: number, b: number, x: number) => {
		const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
		return t * t * (3 - 2 * t);
	};

	const step = (time: number, dt: number, calm: boolean) => {
		if (!w || !h) return 'same';
		// a reader who asked for less motion sees the photograph, with its year
		const to = calm ? 0 : Math.min(1, Math.max(0, scrollY / (0.46 * innerHeight)));
		back = first || calm ? to : back + (to - back) * (1 - Math.exp(-dt * 16));
		if (Math.abs(back - to) < 0.0004) back = to;
		const e = 1 - (1 - back) ** 1.8, near = w / SHOWN, far = near * 0.6;
		const bay = near * 0.6 ** e, storey = bay * (STOREY + (1 - STOREY) * smooth(0.55, 1, e));
		view.pitch = [bay, storey];
		view.at = [w - (COLS - 1 + e) * bay, (0.44 - 0.07 * e) * h - 0.5 * storey];
		view.photo = 1 - smooth(0.12, 0.6, back);
		view.dots = smooth(0.03, 0.34, back);
		view.fine = smooth(far * 1.05, near * 0.86, bay);
		view.net = Math.min(7, Math.max(3, Math.round(far / 2.9)));
		view.high = h;
		// the building stands just under the band's edge as the page opens
		view.ground = Math.max(6, Math.ceil((0.56 * h) / (near * STOREY) + 0.5));
		view.side = 3.4 * far * smooth(0.35, 1, e);
		view.eye = 0.4 * h;

		if (began < 0 && hung) began = time;
		const since = began < 0 ? -1 : time - began, dark = !calm && since < 0.3;
		if (!stood && since > 1.8) {
			stood = true;
			up?.();
		}
		// a band that shows few storeys has room for a small sign, or for none beside a year's height
		const over = (0.44 * h) / (near * STOREY), drawn = sign && over > 5 ? signOf(sign, over < 8) : null;
		const lit = (x: number, s: number) => {
			if (dark) return 0;
			if (drawn) {
				const u = x - Math.floor((COLS - drawn.w) / 2), v = s + Math.floor(drawn.h / 2);
				if (u >= -1 && v >= -1 && u <= drawn.w && v <= drawn.h) return drawn.at(u, v);
				return s > view.ground - 2 ? 0 : late(x, s, time, 0.014);
			}
			const r = s + 3;
			if (year && r >= -1 && r <= YEAR.h && x >= LEFT - 1 && x <= LEFT + YEAR.w) return writes(year, x - LEFT, r) ? 1 : 0;
			return s > view.ground - 2 ? 0 : late(x, s, time, 0.014);
		};
		const wait = (x: number, s: number, up: boolean) => (since < 2.4 ? 0.1 + 1.45 * own(x, s, 21) : up ? 0.05 + 0.5 * own(x, s, 22) : 0.3 * own(x, s, 23));
		const changed = lamps.look(-view.at[1] / storey - 1, (h - view.at[1]) / storey + 1, time, lit, wait, calm);
		if (changed) field?.picture('uLamps', { w: COLS, h: RING, per: 1, data: lamps.data });
		const now = `${back} ${w} ${h}`, moved = now !== mark || changed || first;
		mark = now;
		first = false;
		// the water moves
		const wet = view.at[1] + view.ground * storey < h;
		return calm ? false : moved || wet ? undefined : 'same';
	};

	const ready = async (f: Drawn | null, again: () => void) => {
		field = f;
		wake = again;
		hung = live = false;
		failed = !f;
		lamps.clear();
		if (!f) return;
		const came = await hang(f, media('v4/s1-face.webp'), () => field === f);
		if (field !== f) return;
		failed = !came;
		if (!came) return;
		hung = first = true;
		wake();
		requestAnimationFrame(() => requestAnimationFrame(() => (live = field === f)));
	};
	/** The browser has taken the graphics away: the still again, until they are back (Field asks `ready` anew). */
	const lost = (el: HTMLElement) => on(el, 'webglcontextlost', () => (live = false), { capture: true });
	$effect(() => {
		void [year, sign, w, h];
		wake();
	});
</script>

<div class="band" {@attach lost} class:live class:failed bind:clientWidth={w} bind:clientHeight={h} data-sky="night" aria-hidden="true" style:background-image="url({media('v4/facade.webp')})">
	{#if year}<span class="written"><LitYear {year} panes /></span>{/if}
	{#if alive && narrow.current}<Field {spec} {step} {ready} class="front" still={3} />{/if}
</div>

<style>
	.band {
		--bay: 4vw;
		position: relative;
		height: clamp(240px, 46svh, 600px);
		overflow: hidden;
		background-color: #060d16;
		background-repeat: repeat-y;
		background-size: calc(27.165 * var(--bay)) auto;
		background-position: calc(-1.165 * var(--bay)) calc(clamp(240px, 46svh, 600px) * 0.44 - 14.5 * 0.896 * var(--bay));
	}
	.band :global(.front) {
		position: absolute;
		inset: 0;
		visibility: hidden;
	}
	.live :global(.front) {
		visibility: visible;
	}
	/* with no script, or no drawing, the year is lit on the still */
	.written {
		position: absolute;
		display: none;
		/* (the study's sheet hides another thing of this name) */
		visibility: visible;
		left: var(--bay);
		top: calc(44% - 3.5 * 0.896 * var(--bay));
		width: calc(23 * var(--bay));
		height: calc(7 * 0.896 * var(--bay));
	}
	.failed .written {
		display: block;
	}
	@media (scripting: none) {
		.written {
			display: block;
		}
	}
</style>

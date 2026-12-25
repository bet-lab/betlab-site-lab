<script lang="ts">
	// The picture behind the pages under Contact: the lab's lit hall across a wet plaza, and its two doors. The door of the
	// way that is pointed at opens, the lamps over it stay on while the others go down, and its light comes over the ground
	// to the way's name. When a way is taken the reader walks up to its door; on that way's page they stand before it. One
	// canvas serves all three pages, so the walk goes on over the change of the page (Frame.svelte).
	import { onMount } from 'svelte';
	import { ways } from '#lib/site/copy.js';
	import { getSite, media } from '../context.js';
	import Field from '../dots/Field.svelte';
	import type { FieldSpec } from '../dots/field.js';
	import { getPorch } from './ask.svelte.js';
	import { ink, LAMPS } from './drawn.js';
	import Far from './Far.svelte';
	import { band, between, DOOR, lens, MID, near, whole, type Lay, type View, type WayId } from './view.js';

	let { here, phone, mid }: { here: WayId | null; phone: boolean; mid: boolean } = $props();

	const site = getSite();
	const porch = getPorch();
	const IDS = ways.map((w) => w.id);

	/** the sheet the picture is drawn on: as large on every one of the pages */
	let box = $state<HTMLElement>();
	let pictures = $state.raw<HTMLImageElement[] | null>(null);
	let on = $state(false), bare = $state(false);
	let wake = () => {};

	const size = { w: 0, h: 0, words: 0, split: 0, head: [0, 0, 80] as [number, number, number], bands: null as [View, View] | null, lay: { x: 62, span: 686, low: 256 } as Lay };
	const lamp = [0, 0, 0, 0, 0], door: [number, number] = [0, 0];
	const lean = { x: 0, y: 0, tx: 0, ty: 0 };
	const go = {
		/** s the picture has been shown, and the last time somebody pointed at a door */
		since: 0,
		touched: -10,
		/** the way walked to, and how far along the walk is (0…1) */
		to: undefined as WayId | null | undefined,
		u: 1,
		back: 0,
		/** where the walk started: the view of each of a phone's two parts, and where they part */
		from: [null, null] as [View | null, View | null],
		split: 1e6,
		fromSplit: 1e6,
		dark: 0
	};
	const now: { view: [View, View]; split: number } = { view: [whole(1440, 900, size.lay), whole(1440, 900, size.lay)], split: 1e6 };

	const ease = (from: number, to: number, dt: number, rate: number) => from + (to - from) * (1 - Math.exp(-dt * rate));
	const smooth = (a: number, b: number, x: number) => {
		const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
		return u * u * (3 - 2 * u);
	};

	/** where the reader stands on a page: one view, or a phone's two, and where the second starts */
	const place = (id: WayId | null): { view: [View, View]; split: number } => {
		const { w, h, bands } = size;
		if (id) {
			const v = near(id, w, h, phone, size.words);
			// (the other door's part is walked out of the canvas: over it, or under it)
			return { view: [v, v], split: !phone ? 1e6 : DOOR[id] ? -1 : h + 1 };
		}
		if (phone && bands) return { view: bands, split: size.split };
		const v = whole(w, h, size.lay);
		return { view: [v, v], split: 1e6 };
	};

	/** the parts a phone's page keeps for the two doors, over their names */
	const measure = () => {
		if (!box) return;
		size.w = box.clientWidth;
		size.h = box.clientHeight;
		const css = getComputedStyle(box), of = (name: string) => parseFloat(css.getPropertyValue(name));
		size.lay = { x: of('--x') || 62, span: of('--span') || 686, low: of('--low') || 256 };
		const o = box.getBoundingClientRect();
		const frame = box.closest('[data-porch-frame]'), words = frame?.querySelector('[data-porch-words]');
		size.words = words ? words.getBoundingClientRect().top - o.top : 0;
		const parts = [...(frame?.querySelectorAll<HTMLElement>('[data-porch]') ?? [])];
		if (parts.length === 2 && parts[0].offsetHeight) {
			size.bands = parts.map((el, i) => {
				const r = el.getBoundingClientRect();
				size.split = r.top - o.top;
				return band(IDS[i], { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }, parts[0].offsetHeight);
			}) as [View, View];
			const top = parts[0].getBoundingClientRect().top - o.top, v = size.bands[0];
			size.head = [top, smooth(0, 24, top - (v.to[1] - 193 * v.k)), Math.min(80, Math.max(30, (parts[1].offsetHeight - 80) * 0.75))];
		} else size.bands = null;
		wake();
	};
	$effect(() => {
		// a page has come (or its words, in the other language): its own parts are measured, and the walk to it starts
		void here;
		void phone;
		void mid;
		void site.lang;
		measure();
		// (its parts move when the words over them take more lines, or fewer: a font that comes in later, a larger text)
		const frame = box?.closest('[data-porch-frame]'), ro = new ResizeObserver(measure);
		for (const el of frame?.querySelectorAll('[data-porch], [data-porch-words], h1') ?? []) ro.observe(el.closest('li') ?? (el.matches('h1') ? el.parentElement! : el));
		return () => ro.disconnect();
	});
	$effect(() => {
		void porch.asked;
		wake();
	});

	const step = (_time: number, dt: number, calm: boolean) => {
		if (!size.w) measure();
		go.since = calm ? 9 : go.since + dt;
		if (go.to !== here) {
			const first = go.to === undefined;
			go.from = [now.view[0], now.view[1]];
			go.fromSplit = now.split;
			go.back = !first && go.to && here ? 1 : 0;
			if (first && here) {
				// opened at a door's page: a few steps away from it still
				const v = near(here, size.w, size.h, phone, size.words);
				go.from = [0, 1].map(() => ({ ...v, k: v.k * 0.84, cam: [v.cam[0], v.cam[1], v.cam[2] * 1.3] })) as [View, View];
				go.fromSplit = place(here).split;
			}
			go.u = calm || (first && !here) ? 1 : 0;
			go.to = here;
			go.touched = -10;
		}
		const aim = place(here);
		go.u = Math.min(1, go.u + dt / (go.back ? 2.1 : 1.7));
		const e = smooth(0, 1, go.u);
		now.view = [0, 1].map((i) => (go.u < 1 && go.from[i] ? between(go.from[i]!, aim.view[i], go.u, go.back) : aim.view[i])) as [View, View];
		now.split = go.u < 1 && phone ? go.fromSplit + (aim.split - go.fromSplit) * e : aim.split;
		lean.x = ease(lean.x, lean.tx, dt, 3);
		lean.y = ease(lean.y, lean.ty, dt, 3);

		// the door that is open: the page's own, the one pointed at, or, while nobody points, each in its turn
		const t = go.since;
		let open: [number, number] = [0, 0], dim = 0;
		if (here) {
			open[DOOR[here]] = go.u > 0.3 || go.since > 2 ? 1 : 0;
			dim = 1;
		} else if (porch.asked) {
			open[DOOR[porch.asked]] = 1;
			dim = 1;
			go.touched = t;
		} else if (calm) open = [0.72, 0.72];
		else {
			const idle = t - Math.max(go.touched + 1.6, 3.4), turn = 7.6;
			if (idle > 0) {
				const i = Math.floor(idle / turn) % 2 as 0 | 1, s = idle % turn;
				if (s < 5.4) {
					open[i] = 1;
					dim = phone ? 0 : 0.42;
				}
			}
		}
		for (const i of [0, 1]) door[i] = calm ? open[i] : ease(door[i], open[i], dt, open[i] > door[i] ? 2.1 : 2.8);
		go.dark = calm ? (here ? 1 : 0) : ease(go.dark, here ? 1 : 0, dt, 2.2);
		// the lamps come on from the middle outward; then those over the open door stay up, and the others go down
		// (on the way from one door to the other they go with the reader)
		const which = open[1] > open[0] ? 1 : 0, v = now.view[0];
		const over = here ? v.at[0] + (aim.view[0].to[0] - v.to[0]) / v.k : MID[which];
		for (let j = 0; j < 5; j++) {
			const come = calm ? 1 : smooth(0, 0.42, t - 0.25 - Math.abs(j - 2) * 0.2);
			const beside = Math.exp(-(((LAMPS[j] - over) / (here ? 118 : 105)) ** 2));
			const want = come * (1 - dim + dim * (0.13 + 0.97 * beside));
			lamp[j] = calm ? want : ease(lamp[j], want, dt, t < 2 ? 14 : want > lamp[j] ? 3.4 : 2.4);
		}
	};

	const spec = (face: HTMLImageElement, room: HTMLImageElement, desk: HTMLImageElement): FieldSpec => ({
		ink,
		glow: 0.34,
		knee: 0.72,
		pictures: { uFace: face, uRoom: room, uDesk: desk },
		values: () => {
			const at: [number, number] = [lean.x, lean.y], a = lens(now.view[0], at), b = lens(now.view[1], at);
			return {
				uCam: a.cam,
				uLens: a.lens,
				uCam2: b.cam,
				uLens2: b.lens,
				uSplit: now.split,
				uHead: phone ? [size.head[0], here ? 0 : size.head[1], size.head[2]] : [0, 0, 80],
				uTop: Math.max(0, -box!.getBoundingClientRect().top),
				uLamp: lamp,
				uDoor: door,
				uFade: smooth(0, 0.7, go.since),
				uDark: phone ? [-2, -1, 0, 0.72] : [size.w * 0.26, size.w * 0.6, 0.62 * go.dark, (mid ? 0.8 : 0.68) * (1 - go.dark)],
				uWords: phone ? [6, 36, 0] : mid ? [6, 34, 0] : [8, 64, 160]
			};
		}
	});

	onMount(() => {
		if (!box) return;
		let gone = false;
		const fetched = async (name: string) => {
			const x = new Image();
			x.src = media(`v4/porch-${name}.webp`);
			await x.decode();
			return x;
		};
		Promise.all(['face', 'room', 'desk'].map(fetched)).then((x) => {
			if (gone) return;
			measure();
			pictures = x;
		}, () => (bare = porch.shown = true));
		const point = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			const r = box!.getBoundingClientRect();
			lean.tx = ((e.clientX - r.left) / r.width - 0.5) * 46;
			lean.ty = ((e.clientY - r.top) / r.height - 0.5) * 7;
		};
		const ro = new ResizeObserver(measure);
		ro.observe(box);
		const el = box.closest<HTMLElement>('[data-porch-frame]')!;
		el.addEventListener('pointermove', point);
		return () => {
			gone = true;
			ro.disconnect();
			el.removeEventListener('pointermove', point);
		};
	});
</script>

<div class="scene" class:on class:bare class:one={here} class:right={here === 'collaboration'} bind:this={box}>
	<img class="shot" src={media('v4/porch-face.webp')} width="1344" height="640" alt="" decoding="async" loading="lazy" />
	{#if pictures}
		<Field spec={spec(pictures[0], pictures[1], pictures[2])} still={4} {step} ready={(f, w) => ((wake = w), (on = !!f), (bare = !f), (porch.shown = true))} />
	{/if}
	<Far gone={porch.shown} />
</div>

<style>
	.scene,
	.scene > :global(.field) {
		position: absolute;
		inset: 0;
	}
	.scene:not(.on) > :global(.field) {
		visibility: hidden;
	}
	/* The photograph the hall is drawn from stands in for it where there is no script or nothing to draw the dots with:
	   laid as they lay it (Frame.svelte). Where there is a script it is on its way, and the photograph does not run ahead. */
	.scene {
		--k: var(--u);
		--at: 0px;
		--px: var(--x);
	}
	.shot {
		position: absolute;
		left: calc(var(--at) - var(--px) * var(--k));
		top: calc(var(--foot) - 585 * var(--k));
		width: calc(1344 * var(--k));
		max-width: none;
		height: auto;
		mask-image: linear-gradient(#000 91%, transparent);
	}
	/* (at a door's page: that end of the hall, clear of the words) */
	.scene.one {
		--k: calc(var(--one) / 290);
		--foot: calc(var(--one) - 72px);
		--at: 76vw;
		--px: 198.4;
	}
	.scene.right {
		--px: 567.9;
	}
	/* (the menu stands on the dark there too, as it does in the drawing) */
	.scene::after {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 122px;
		background: linear-gradient(rgb(6 13 22 / 0.9) 40%, rgb(6 13 22 / 0));
		transition: opacity 0.5s 0.85s;
	}
	.on::after {
		opacity: 0;
	}
	.one.bare,
	:global(html:not([data-e1v4-theme])) .one {
		mask-image: linear-gradient(90deg, transparent 42%, #000 70%);
	}
	/* (out of focus it is seen from where the walk to the door starts: view.ts `near`) */
	.one > :global(.far) {
		--foot: calc(var(--one) - min(120px, 0.19 * var(--one)));
		--k: calc(0.88 * min(100cqw / 340, (var(--foot) - 86px) / 92.6));
		--at: max(71cqw, 100cqw - 128 * var(--k));
		--left: calc(var(--px) * var(--k) - var(--at));
		mask-image: linear-gradient(90deg, transparent calc(42cqw + var(--left)), #000 calc(70cqw + var(--left)));
	}
	:global(html[data-e1v4-theme]) .scene:not(.bare) .shot {
		display: none;
	}
	@media (max-width: 700px) {
		.scene:not(.one) {
			--k: 0.72px;
			--foot: calc(var(--title-top) + 320px);
		}
		.scene.one {
			--k: 1.3px;
			--foot: calc(var(--one) - 250px);
			--at: 50vw;
		}
		.one.bare,
		:global(html:not([data-e1v4-theme])) .one {
			mask-image: none;
		}
		.one > :global(.far) {
			--foot: calc(var(--one) - 214px);
			--k: calc(0.88 * min(100cqw / 140, (var(--foot) - 68px) / 92.6));
			--at: 50cqw;
			mask-image: linear-gradient(transparent, #000 60%);
		}
		.scene:not(.one) > :global(.far) {
			display: none;
		}
	}
</style>

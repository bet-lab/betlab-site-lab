<script lang="ts">
	// ?ai=c told by the scroll (scenes/ai-blinds.ts): what is written on the façade. In the sky, one sentence at a time, each
	// there or not there and coming or going in a moment of its own. On the wall, the edge of the shadow the model expects, as
	// one thin line with its name by it: the scene lets the real one fall on it, worked out from the same numbers. Where the
	// frame cannot be drawn its still stands there, line and all; by it one sentence says what it is.
	import { onMount, untrack } from 'svelte';
	import { getSite } from '../context.js';
	import { EDGE } from './scenes/ai-blinds-face.js';
	import { blindsHeard, blindsSays, blindsStill, clockSays, lineSays, LIT, lowness, showsAll, viewOf, viewSays, watchFace, type Face, type Stage } from './scenes/ai-blinds.js';

	let {
		stage,
		fade = 1,
		upright = false
	}: {
		stage: Stage;
		/** How far the frame's words have come. */
		fade?: number;
		/** The frame stands over its words. */
		upright?: boolean;
	} = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	let root: HTMLElement;
	/** Where the picture stands in the frame, and how dense its screen is. */
	let box = $state.raw({ x: 0, y: 0, w: 0, h: 0, dense: 1 });
	let says = $state(0);
	let named = $state(false);
	/** The hour under each sentence that has it: what is going out keeps its own. */
	const hours = $state(blindsSays.map(() => 14.5));
	let stands = $state(false);

	const view = $derived(viewOf(box.w || 1, box.h || 1, upright));
	const lines = $derived(
		blindsSays.map(({ line, under }, i) => ({ line: line[lang], under: i === blindsSays.length - 1 && !showsAll(view, box.w, box.h) ? viewSays[lang] : under?.[lang] }))
	);

	/** The line in the frame's px, laid on the screen's own pixels so that it is as sharp as it is thin; how far along it each
	 *  of its corners is; and the part of it the frame shows. */
	const thick = $derived(box.dense >= 1.5 ? 1.5 : 1);
	const line = $derived.by(() => {
		const [ox, oy, s] = view;
		const d = box.dense;
		const odd = Math.round(thick * d) % 2 ? 0.5 : 0;
		const snap = (v: number) => (Math.round(v * d - odd) + odd) / d;
		const at: [number, number][] = [];
		for (let i = 0; i < EDGE.length; i += 2) at.push([snap((EDGE[i] - ox) * s), snap((EDGE[i + 1] - oy) * s)]);
		const far = [0];
		for (let i = 1; i < at.length; i++) far.push(far[i - 1] + Math.abs(at[i][0] - at[i - 1][0]) + Math.abs(at[i][1] - at[i - 1][1]));
		// (it runs level and upright by turns: where it crosses the frame's left edge, and where it leaves at its foot)
		const first = Math.max(1, at.findIndex(([x]) => x > 0));
		const from = far[first - 1] + Math.max(0, -at[first - 1][0]);
		const last = at.length - 1;
		const to = far[last] - Math.max(0, at[last][1] - box.h);
		return { d: at.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(''), whole: far[last], from, to };
	});
	/** How much of it stands now. */
	let drawn = $state(0);
	const dash = $derived(`${Math.max(0, line.from + (line.to - line.from) * drawn).toFixed(1)} ${(line.whole + 10).toFixed(1)}`);
	/** Where its name may stand, each on a beam clear of the windows (px of the photograph; its left edge, on a frame held
	 *  upright its right one, and the beam's middle): two in the shade under the line, then two over it, which it leaves when
	 *  the sun is on that beam. It takes the first where neither the area's words nor the panel are; on a phone on its side
	 *  none (the sentence says what the line is). */
	const BY = { wide: [[722, 767], [1200, 988], [734, 547], [1200, 766]], tall: [[1722, 993]] } as const;
	const SHADED = 2;
	const low = $derived(box.w && !upright ? lowness() : '');
	const places = $derived(BY[upright ? 'tall' : 'wide'].map(([x, y]) => [(x - view[0]) * view[2], (y - view[1]) * view[2]] as const));
	/** Which of them it has (-1: none is free). */
	let place = $state(0);
	const by = $derived(places[Math.max(place, 0)] ?? places[0]);

	/** What is written over the wall (px of the frame): behind the words the line is only faintly there, behind the panel not at
	 *  all. */
	let rooms = $state.raw<[number, number, number, number][]>([]);
	const clear = $derived(rooms.length ? `path(evenodd, "M0 0H${box.w}V${box.h}H0Z${rooms.map(([l, t, r, b]) => `M${l} ${t}H${r}V${b}H${l}Z`).join('')}")` : undefined);
	let panels = $state(0);
	const behind = $derived(
		rooms.length > panels ? `path("${rooms.slice(0, rooms.length - panels).map(([l, t, r, b]) => `M${l} ${t}H${r}V${b}H${l}Z`).join('')}")` : undefined
	);
	const makeRoom = () => {
		place = 0;
		if (upright || !box.w) return (rooms = []);
		const o = root.getBoundingClientRect();
		const scene = root.closest('.scene')!;
		const round = (all: Element[], by = 10, foot?: number) => {
			const r = all
				.map((e) => {
					// (its letters, not the row they stand in; a little of what stands over them is empty)
					const text = document.createRange();
					text.selectNodeContents(e);
					const q = text.getBoundingClientRect();
					return new DOMRect(q.x, q.y + 0.16 * parseFloat(getComputedStyle(e).fontSize), q.width, q.height);
				})
				.filter((r) => r.width);
			if (!r.length) return [];
			const [l, t, e, b] = [Math.min(...r.map((q) => q.left)), Math.min(...r.map((q) => q.top)), Math.max(...r.map((q) => q.right)), Math.max(...r.map((q) => q.bottom))];
			return [[l - o.left - box.x - by, t - o.top - box.y, e - o.left - box.x + by, foot ?? b - o.top - box.y + 2].map(Math.round) as [number, number, number, number]];
		};
		const panel = round([...scene.querySelectorAll('.panel')], 20, box.h);
		const words = round([...scene.querySelectorAll('.words > *')]);
		panels = panel.length;
		rooms = [...(low === 'lying' ? round([...root.querySelectorAll('.says.on .part')]) : []), ...words, ...panel];
		const name = root.querySelector<HTMLElement>('.name');
		if (!name) return;
		const [w, h] = [name.offsetWidth, name.offsetHeight / 2 + 4];
		place = low === 'lying' ? -1 : places.findIndex(([x, y]) => x + w < box.w - 10 && y + h < box.h && ![...words, ...panel].some(([l, t, r, b]) => x < r && x + w > l && y - h < b && y + h > t));
	};
	$effect(() => {
		void [says, box, lang, stage, low];
		untrack(makeRoom);
	});

	const show = (f: Face) => {
		says = f.says;
		hours[f.says] = f.hour;
		named = f.named && place >= 0 && (place < SHADED || f.told < LIT);
		drawn = f.line;
	};

	const measure = () => {
		const pic = root?.parentElement?.querySelector<HTMLElement>('.pic');
		if (pic) box = { x: pic.offsetLeft, y: pic.offsetTop, w: pic.clientWidth, h: pic.clientHeight, dense: devicePixelRatio || 1 };
	};
	onMount(() => {
		const pic = root.parentElement!.querySelector<HTMLElement>('.pic')!;
		// (from here on this stands for what the first paint was told, blindsEarly)
		pic.removeAttribute('data-blinds');
		const ro = new ResizeObserver(measure);
		ro.observe(pic);
		// (a change of the screen's density alone is not told to it)
		addEventListener('resize', measure);
		measure();
		// (the words' own type may come after them)
		let gone = false;
		void document.fonts?.ready.then(() => gone || measure());
		return () => {
			gone = true;
			ro.disconnect();
			removeEventListener('resize', measure);
		};
	});
	$effect(() => {
		if (stage !== 'live') return;
		return watchFace((f) => untrack(() => show(f)));
	});
	$effect(() => {
		if (stage !== 'still') return;
		// the picture that stands: the one of the two the window shows
		void upright;
		const img = [...root.closest('.scene')!.querySelectorAll<HTMLImageElement>('.frame > img')].find((i) => i.offsetWidth);
		if (!img) return;
		const come = () => (stands = img.naturalWidth > 0);
		if (img.complete) come();
		img.addEventListener('load', come);
		return () => img.removeEventListener('load', come);
	});
</script>

{#snippet parts(text: string)}
	{#each text.split('|') as part, i (i)}{i ? ' ' : ''}<span class="part">{part}</span>{/each}
{/snippet}

<div bind:this={root} class="blinds" class:upright class:ko={lang === 'ko'} style:opacity={fade < 1 ? fade.toFixed(3) : undefined}>
	<p class="heard">{blindsHeard[lang]}</p>
	{#if stage === 'live'}
		<div class="wall" aria-hidden="true" style:left="{box.x}px" style:top="{box.y}px" style:width="{box.w}px" style:height="{box.h}px">
			{#if drawn > 0}
				<svg width={box.w} height={box.h} style:clip-path={clear}>
					<path class="dark" d={line.d} stroke-dasharray={dash} />
					<path d={line.d} stroke-width={thick} stroke-dasharray={dash} />
				</svg>
				{#if behind}
					<svg width={box.w} height={box.h} class="behind" style:clip-path={behind}>
						<path d={line.d} stroke-width={thick} stroke-dasharray={dash} />
					</svg>
				{/if}
			{/if}
			<p class="name" class:on={named} style:left="{by[0].toFixed(1)}px" style:top="{by[1].toFixed(1)}px">{lineSays[lang]}</p>
		</div>
		<div class="seen" aria-hidden="true">
			{#each lines as { line, under }, i (i)}
				<div class="says" class:on={says === i}>
					<p class="line">{@render parts(line)}</p>
					<p class="under">{@render parts(under ?? clockSays(hours[i])[lang])}</p>
				</div>
			{/each}
		</div>
	{:else if stage === 'still'}
		<div class="seen" aria-hidden="true">
			<div class="says" class:on={stands}>
				<p class="line">{@render parts(blindsStill.line[lang])}</p>
				<p class="under">{@render parts(blindsStill.under[lang])}</p>
			</div>
		</div>
	{/if}
</div>

<style>
	.blinds {
		position: absolute;
		inset: 0;
		pointer-events: none;
		color: #fff;
		font-variant-numeric: tabular-nums;
	}
	.wall {
		position: absolute;
		overflow: hidden;
	}
	svg {
		position: absolute;
		inset: 0;
	}
	/* (one thin line, as every line that leads from a word to its thing on the film: white, with a little dark under it) */
	path {
		fill: none;
		stroke: rgb(255 255 255 / 0.96);
		stroke-linejoin: miter;
	}
	.dark {
		stroke: rgb(8 11 14 / 0.3);
		stroke-width: 4;
	}
	.behind {
		opacity: 0.26;
	}
	.upright .name {
		translate: -100% -50%;
	}
	.name {
		position: absolute;
		translate: 0 -50%;
		font-size: clamp(13px, 1.12vw, 17px);
		line-height: 1.2;
		font-weight: 520;
		white-space: nowrap;
		text-shadow:
			0 0 2px rgb(8 11 14 / 0.7),
			0 1px 4px rgb(8 11 14 / 0.7),
			0 0 14px rgb(8 11 14 / 0.6);
	}
	.name,
	.seen > * {
		opacity: 0;
		transition: opacity 0.22s ease;
	}
	.name.on,
	.seen > .on {
		opacity: 1;
		transition: opacity 0.26s ease 0.08s;
	}
	.says {
		position: absolute;
		left: var(--gut);
		right: var(--gut);
		top: 74px;
		text-shadow:
			0 0 1px rgb(8 11 14 / 0.4),
			0 1px 4px rgb(8 11 14 / 0.45),
			0 0 26px rgb(8 11 14 / 0.55);
	}
	.line {
		font-size: clamp(26px, 2.5vw, 40px);
		line-height: 1.16;
		font-weight: 470;
		font-stretch: 90%;
		letter-spacing: -0.014em;
		text-wrap: balance;
	}
	.under {
		margin-top: 8px;
		font-size: clamp(17px, 1.4vw, 20.5px);
		line-height: 1.4;
		color: rgb(255 255 255 / 0.94);
		text-wrap: balance;
	}
	.part {
		display: inline-block;
	}
	.ko .line {
		font-stretch: 100%;
		letter-spacing: -0.02em;
		line-height: 1.26;
		word-break: keep-all;
	}
	.ko .under {
		word-break: keep-all;
	}
	/* (what the canvas draws, the picture that stands before it shows in the same place: viewOf) */
	:global(.scene:has(> .pic[data-blinds], > .blinds)) {
		container-type: inline-size;
	}
	:global(.scene > .pic:is([data-blinds], :has(~ .blinds)) .frame > .wide) {
		object-position: 70% min(0px, max(100%, var(--sky, 162px) - 15.411cqw));
	}
	/* The film's shade darkens a frame toward its whole foot, and here that is where the sun lies longest: only the corners
	   the words and the panel stand in are darkened, and the sky a little behind the sentences. */
	/* (a look, ?tone=, has a shade of its own for every frame, which would leave these words without any) */
	:global(.scene:has(> .pic[data-blinds], > .blinds) > .shade),
	:global(:root[data-e2-tone] .e2v3 .scene:has(> .pic[data-blinds], > .blinds) > .shade) {
		background: var(--dim);
	}
	@media not ((max-width: 900px) and (orientation: portrait)) {
		:global(.scene:has(> .pic[data-blinds], > .blinds)) {
			--dim:
				radial-gradient(ellipse 58% 66% at 0% 100%, rgb(11 15 19 / 0.8), rgb(11 15 19 / 0.66) 36%, rgb(11 15 19 / 0.3) 70%, rgb(11 15 19 / 0)),
				radial-gradient(ellipse 42% 52% at 100% 100%, rgb(11 15 19 / 0.84), rgb(11 15 19 / 0.79) 56%, rgb(11 15 19 / 0.36) 80%, rgb(11 15 19 / 0)),
				radial-gradient(ellipse 72% 27% at 18% 9%, rgb(11 15 19 / 0.4), rgb(11 15 19 / 0.36) 52%, rgb(11 15 19 / 0)),
				linear-gradient(to bottom, rgb(11 15 19 / 0.6), rgb(11 15 19 / 0.42) 9%, rgb(11 15 19 / 0.28) 17%, rgb(11 15 19 / 0) 27%);
		}
	}
	/* (its panel is small: the frame takes the height the words and the panel leave) */
	@media (max-width: 900px) and (orientation: portrait) {
		:global(.scene > .pic:is([data-blinds], :has(~ .blinds))) {
			flex-grow: 1;
		}
		/* (and its sky, which the sun lights, stands darker as far down as the sentences go) */
		:global(.scene:has(> .pic[data-blinds], > .blinds)) {
			--dim: linear-gradient(to bottom, rgb(11 15 19 / 0.68), rgb(11 15 19 / 0.6) calc(var(--head) + 4.1vw + 66px), rgb(11 15 19 / 0.45) calc(var(--head) + 4.1vw + 106px), rgb(11 15 19 / 0) calc(var(--head) + 4.1vw + 210px));
		}
	}
	@media (max-height: 720px) and (orientation: landscape) {
		:global(.scene:has(> .pic[data-blinds], > .blinds)) {
			--sky: 116px;
		}
		.says {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			column-gap: 22px;
			top: 68px;
		}
		:global(.scene:has(> .pic[data-blinds], > .blinds)) {
			--dim:
				radial-gradient(ellipse 66% 84% at 0% 100%, rgb(11 15 19 / 0.82), rgb(11 15 19 / 0.68) 40%, rgb(11 15 19 / 0.32) 74%, rgb(11 15 19 / 0)),
				radial-gradient(ellipse 46% 66% at 100% 100%, rgb(11 15 19 / 0.84), rgb(11 15 19 / 0.79) 56%, rgb(11 15 19 / 0.36) 80%, rgb(11 15 19 / 0)),
				radial-gradient(ellipse 96% 30% at 24% 9%, rgb(11 15 19 / 0.4), rgb(11 15 19 / 0.36) 56%, rgb(11 15 19 / 0)),
				linear-gradient(to bottom, rgb(11 15 19 / 0.6), rgb(11 15 19 / 0.4) 12%, rgb(11 15 19 / 0.24) 18%, rgb(11 15 19 / 0) 26%);
		}
		.line {
			font-size: clamp(24px, 2.3vw, 32px);
		}
		.under {
			margin-top: 0;
		}
	}
	@media (max-height: 520px) and (orientation: landscape) {
		:global(.scene:has(> .pic[data-blinds], > .blinds)) {
			--dim:
				linear-gradient(to right, rgb(11 15 19 / 0.62), rgb(11 15 19 / 0.56) 44%, rgb(11 15 19 / 0) 66%),
				linear-gradient(to top, rgb(11 15 19 / 0.8), rgb(11 15 19 / 0.6) 15%, rgb(11 15 19 / 0) 30%),
				linear-gradient(to bottom, rgb(11 15 19 / 0.5), rgb(11 15 19 / 0) 24%);
		}
		:global(.scene:has(> .pic[data-blinds], > .blinds)) {
			--sky: 50px;
		}
		.says {
			display: block;
			top: 51px;
		}
		.line {
			font-size: 17.5px;
			line-height: 1.15;
		}
		.under {
			margin-top: 1px;
			font-size: 14px;
			line-height: 1.25;
		}
	}
	:global(.scene:has(> .blinds) .words h2) {
		text-shadow: 0 0 22px rgb(8 11 14 / 0.5);
	}
	.upright .says {
		top: calc(var(--head) + 6px);
	}
	.upright .line {
		font-size: clamp(18px, 5.35vw, 36px);
		line-height: 1.2;
	}
	.upright .under {
		margin-top: 4px;
		font-size: clamp(14px, 4.1vw, 21px);
		line-height: 1.32;
	}
	.heard {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>

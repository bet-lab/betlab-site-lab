<script lang="ts">
	// ?prob=b (scenes/prob-roof.ts): what is written on the roof. In the sky, one sentence at a time, each there or not
	// there and coming or going in a moment of its own. Over the machines, held to them: how many a future needs, over the
	// last one it does, or the share of the futures that needs each. The scene draws the moment; this follows it frame by
	// frame. Where the frame cannot be drawn its still stands there, the roof as it is in the end; by it one sentence says
	// how it came to that.
	import { onMount, untrack } from 'svelte';
	import { getSite } from '../context.js';
	import { BEFORE, MACHINES } from './scenes/prob-roof-futures.js';
	import { AT, TOPS, monthSays, neededSays, panelSays, roofHeard, roofSays, roofStill, shareSays, viewOf, watchRoof, type Roof, type Stage } from './scenes/prob-roof.js';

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
	let box = $state.raw({ x: 0, y: 0, w: 0, h: 0 });
	/** What is written over the machines comes there more than once, and each time in words of its own: what is still going
	 *  out keeps its number and its place while the next comes in. How many are needed: in the one future, in the other,
	 *  through the record. The shares: before the record, and after it. */
	const sums: HTMLElement[] = $state([]);
	const tops: HTMLElement[] = $state([]);
	const fars: HTMLElement[] = $state([]);
	const said: HTMLElement[] = $state([]);
	let gives: HTMLElement | undefined = $state();
	let says = $state(0);
	let month = $state(0);
	const needed: number[] = $state([BEFORE[0], BEFORE[1], MACHINES]);
	let over = $state<Roof['over']>('none');
	/** Which time it is. */
	let time = $state(0);
	let given = $state(false);
	/** By a still: its picture has come (one that has not leaves nothing to write on). */
	let stands = $state(false);
	const lines = $derived(roofSays.map(({ line, under }) => ({ line: line[lang], under: under?.[lang] })));

	/** The sentence the record's months go by under. */
	const RECORDED = 5;
	/** The machines whose share is written each by itself; the rest share one. */
	const EACH = 4;
	/** px of what is written over a machine so many px wide */
	const type = (wide: number) => Math.min(27, Math.max(upright ? 14 : 16, 9.5 + wide * 0.082));
	/** Where the panels' own words begin on the picture. */
	const BY = [2035, 1478] as const;

	const put = (el: HTMLElement | undefined, x: number, y: number, px?: number) => {
		if (!el) return;
		el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
		if (px) el.style.fontSize = `${px.toFixed(2)}px`;
	};
	const show = (r: Roof) => {
		says = r.says;
		over = r.over;
		if (r.over === 'needed') time = r.told < AT.two ? 0 : r.told < AT.pile ? 1 : 2;
		else if (r.over === 'shares') time = +(r.told >= AT.record);
		// (what goes out goes out as it last was, at the machine it stood over)
		if (r.says === RECORDED) month = r.month;
		if (r.over === 'needed') needed[time] = r.needed;
		given = r.told >= AT.same;
		const { x, y, w, h } = box;
		if (!w) return;
		const [ox, oy, s] = viewOf(w, h, upright, r.told);
		const at = (k: number): [number, number, number] => [x + (TOPS[k][0] - ox) * s, y + (TOPS[k][1] - oy) * s, TOPS[k][2] * s];
		for (let k = 0; k < EACH; k++) {
			const [X, Y, wide] = at(k);
			for (const n of [0, 1]) put(tops[n * EACH + k], X, Y - 7, type(wide));
			const top = r.over === 'shares' && tops[time * EACH + k]?.firstElementChild;
			if (top) {
				const now = shareSays(r.share[k]);
				if (top.textContent !== now) top.textContent = now;
			}
		}
		for (const [n, sum] of sums.entries()) {
			// (the last machine needed: the row is counted from its far end)
			const [X, Y, wide] = at(Math.min(MACHINES - 1, Math.max(0, MACHINES - needed[n])));
			put(sum, X, Y - 7, Math.max(upright ? 14 : 18, type(wide)));
		}
		{
			const [X, Y, wide] = at(6);
			// (where the row runs out of the frame, at its edge)
			const half = fars[0] ? (fars[0].firstElementChild as HTMLElement).offsetWidth / 2 : 0;
			for (const far of fars) put(far, Math.min(X, x + w - half - 8), (X + half + 8 > x + w ? at(4)[1] : Y) - 7, type(wide));
		}
		// (in the frame, and where the sentences stand on the floor clear of the one it comes with)
		const last = said.at(-1)?.offsetTop ?? 0;
		const low = last > h / 2 ? last - 10 - (gives?.offsetHeight ?? 0) : h - 24;
		put(gives, Math.min(x + (BY[0] - ox) * s, x + w - (gives?.offsetWidth ?? 0) - 20), y + Math.min((BY[1] - oy) * s + (upright ? 26 : 0), low));
	};

	const measure = () => {
		const pic = root?.parentElement?.querySelector<HTMLElement>('.pic');
		if (pic) box = { x: pic.offsetLeft, y: pic.offsetTop, w: pic.clientWidth, h: pic.clientHeight };
	};
	onMount(() => {
		const pic = root.parentElement!.querySelector<HTMLElement>('.pic')!;
		// (from here on this stands for what the first paint was told, roofEarly: another version of the scene lays its own frame)
		pic.removeAttribute('data-roof');
		const ro = new ResizeObserver(measure);
		ro.observe(pic);
		measure();
		return () => ro.disconnect();
	});
	$effect(() => {
		if (stage !== 'live') return;
		void box;
		void upright;
		void lang;
		void sums.length;
		return watchRoof((r) => untrack(() => show(r)));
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

<div bind:this={root} class="roof" class:upright class:ko={lang === 'ko'} style:opacity={fade < 1 ? fade.toFixed(3) : undefined}>
	<p class="heard">{roofHeard[lang]}</p>
	{#if stage === 'live'}
		<div class="seen" aria-hidden="true">
			{#each lines as { line, under }, i (i)}
				<div class="says" class:on={says === i} bind:this={said[i]}>
					<p class="line">{@render parts(line)}</p>
					{#if i === RECORDED}
						<p class="under month">{monthSays(month)[lang]}</p>
					{:else if under}
						<p class="under">{under}</p>
					{/if}
				</div>
			{/each}
			{#each { length: 2 }, n (n)}
				{#each { length: EACH }, k (k)}
					<p class="top" class:on={over === 'shares' && time === n} bind:this={tops[n * EACH + k]}><b></b></p>
				{/each}
				<p class="top" class:on={over === 'shares' && time === n} bind:this={fars[n]}><b>{lang === 'ko' && !upright ? '각각 ' : ''}&gt;99%{lang === 'ko' || upright ? '' : ' each'}</b></p>
			{/each}
			{#each needed as many, n (n)}
				<p class="top" class:on={over === 'needed' && time === n} bind:this={sums[n]}><b>{neededSays(many)[lang]}</b></p>
			{/each}
			<p class="gives" class:on={given} bind:this={gives}>{panelSays[lang]}</p>
		</div>
	{:else if stage === 'still'}
		<div class="seen" aria-hidden="true">
			<div class="says" class:on={stands}>
				<p class="line">{@render parts(roofStill.line[lang])}</p>
				<p class="under">{roofStill.under[lang]}</p>
				{#if !upright}<p class="under">{@render parts(roofStill.foot[lang])}</p>{/if}
			</div>
			{#if upright}
				<p class="under foot" class:on={stands} style:top="{box.y + box.h}px">{@render parts(roofStill.foot[lang])}</p>
			{/if}
		</div>
	{/if}
</div>

<style>
	.roof {
		position: absolute;
		inset: 0;
		pointer-events: none;
		color: #fff;
		font-variant-numeric: tabular-nums;
	}
	.seen > * {
		position: absolute;
		opacity: 0;
		transition: opacity 0.22s ease;
	}
	.seen > .on {
		opacity: 1;
		transition: opacity 0.26s ease 0.08s;
	}
	.says {
		left: var(--gut);
		right: var(--gut);
		top: clamp(84px, 11.6vh, 124px);
		text-shadow:
			0 0 1px rgb(8 11 14 / 0.4),
			0 1px 4px rgb(8 11 14 / 0.4),
			0 0 26px rgb(8 11 14 / 0.5);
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
		color: rgb(255 255 255 / 0.92);
		text-wrap: balance;
	}
	.under + .under {
		margin-top: 0;
	}
	.part {
		display: inline-block;
	}
	/* (on the floor before the panels, whose concrete is light: it darkens under the words) */
	.foot {
		left: 0;
		right: 0;
		translate: 0 -100%;
		margin: 0;
		padding: 28px var(--gut) 9px;
		background: linear-gradient(transparent, rgb(8 11 14 / 0.52) 30px, rgb(8 11 14 / 0.6));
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
	.top {
		left: 0;
		top: 0;
		width: 0;
		line-height: 1;
	}
	.top b {
		position: absolute;
		bottom: 0;
		left: 0;
		translate: -50% 0;
		font-weight: 580;
		font-stretch: 96%;
		letter-spacing: -0.01em;
		white-space: nowrap;
		text-shadow:
			0 0 2px rgb(8 11 14 / 0.8),
			0 1px 5px rgb(8 11 14 / 0.75),
			0 0 12px rgb(8 11 14 / 0.75),
			0 0 22px rgb(8 11 14 / 0.6);
	}
	.ko .top b {
		font-stretch: 100%;
	}
	.gives {
		left: 0;
		top: 0;
		font-size: clamp(15px, 1.4vw, 20px);
		line-height: 1;
		font-weight: 560;
		white-space: nowrap;
		text-shadow:
			0 0 2px rgb(8 11 14 / 0.7),
			0 1px 4px rgb(8 11 14 / 0.6),
			0 0 14px rgb(8 11 14 / 0.5);
	}
	.upright .says {
		top: calc(var(--head) + 8px);
		isolation: isolate;
		text-shadow:
			0 0 2px rgb(8 11 14 / 0.6),
			0 1px 5px rgb(8 11 14 / 0.6),
			0 0 14px rgb(8 11 14 / 0.6),
			0 0 30px rgb(8 11 14 / 0.5);
	}
	/* (the cloud opens right behind the last sentence there: the sky about it stays a step darker) */
	.upright .says:last-of-type::before {
		content: '';
		position: absolute;
		inset: calc(-1 * var(--head) - 8px) calc(-1 * var(--gut)) -64px;
		z-index: -1;
		background: linear-gradient(rgb(8 11 14 / 0.03), rgb(8 11 14 / 0.17) 40%, rgb(8 11 14 / 0.17) 66%, transparent);
	}
	/* (no panel stands under its words, so the frame takes more of the window: up to where a taller one would cut off the ends
	   of the row, viewOf. That is measured by the scene's own width: a scrollbar may take some of the window's) */
	@media (max-width: 900px) and (orientation: portrait) {
		:global(.scene:has(> .pic[data-roof], > .roof)) {
			container-type: inline-size;
		}
		:global(.scene > .pic:is([data-roof], :has(~ .roof))) {
			flex-basis: 71svh;
			max-height: 163cqw;
		}
		:global(.scene > .pic:is([data-roof], :has(~ .roof)) + .shade) {
			height: 71svh;
			max-height: 163cqw;
		}
		/* (its picture lies in the frame as the canvas lays it: on its foot where the frame is higher, further up where it is low) */
		:global(.scene > .pic:is([data-roof], :has(~ .roof)) .frame > .tall) {
			object-position: 50% max(min(-46.6cqw, 100% + 41.1cqw), 100%);
		}
	}
	/* (no panel stands at the picture's foot here: where the row needs the room, the title comes down to it, and is one line) */
	@media (max-width: 1199.98px) and (min-height: 520.02px) and (max-height: 680px) and (orientation: landscape) {
		:global(.scene:has(> .pic[data-roof], > .roof) > .wrap.low) {
			bottom: clamp(28px, 6.2vh, 60px);
		}
	}
	@media (min-width: 1200px) and (min-height: 520.02px) and (max-height: 740px) {
		:global(.scene:has(> .pic[data-roof], > .roof) > .wrap.low > .words) {
			max-width: none;
		}
	}
	/* (a phone on its side has the row where the sky would be: the sentences stand on the floor before it, by the title, which
	   comes down to their foot; the photograph lies as the canvas lays it, viewOf) */
	@media (max-height: 520px) and (orientation: landscape) {
		:global(.scene:has(> .pic[data-roof], > .roof)) {
			container-type: inline-size;
		}
		:global(.scene:has(> .pic[data-roof], > .roof) > .wrap.low) {
			bottom: 20px;
		}
		:global(.scene:has(> .pic[data-roof], > .roof) > .wrap.low > .words) {
			max-width: calc(48cqw - var(--gut) - 10px);
		}
		:global(.scene:has(> .pic[data-roof], > .roof) > .wrap.low .t-page) {
			font-size: min(30px, 3.25cqw);
		}
		:global(.scene > .pic:is([data-roof], :has(~ .roof)) .frame > .wide) {
			object-position: 0 max(100% + 15cqw - 150px, var(--clear, 71px - 24.6cqw), 100%);
		}
		.says {
			left: 48%;
			top: auto;
			bottom: 20px;
		}
		.line {
			font-size: 20px;
			line-height: 1.2;
		}
		.under {
			margin-top: 4px;
			font-size: 15px;
			line-height: 1.3;
		}
	}
	@media (min-width: 900.02px) and (max-height: 520px) and (orientation: landscape) {
		:global(.scene > .pic:is([data-roof], :has(~ .roof)) .frame > .wide) {
			--clear: 71px - 21.8cqw;
		}
	}
	.upright .line {
		font-size: clamp(18px, 5.35vw, 28px);
		line-height: 1.2;
	}
	.upright .under:not(.foot) {
		margin-top: 4px;
	}
	.upright .under {
		font-size: clamp(14px, 4.1vw, 19px);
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

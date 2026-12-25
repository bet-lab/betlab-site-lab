<script lang="ts">
	// How someone is chosen, told by the place they are going to stand in: it is marked out, then an outline stands in it, then
	// all that is to be seen of them is drawn, and then the paper is rolled up and they are there. Each picture is drawn as it
	// comes up the screen, one a little after the other. Without the script, and for one who asks for less motion, the four are
	// drawn already.
	import Phrases from '../Phrases.svelte';
	import { media as land } from '../walk/media.js';
	import { rollAt } from '../walk/roll.js';
	import Sheet from '../walk/Sheet.svelte';
	import { clamp } from '../walk/timeline.js';
	import { calm, onframe, view } from '../walk/view.svelte.js';
	import { STEPS } from './copy.js';
	import { DETAIL, MARKS, OUTLINE } from './person.js';
	import { media } from './pictures.js';
	import Roll from './Roll.svelte';
	import { SPOT } from './space.js';

	const plan = (...of: (typeof MARKS)[]) => ({ gone: [], new: of.flat() });
	/** What is on each paper when its turn comes, and what is drawn on it then. The last is not drawn on any more: it goes. */
	const DONE = [null, plan(MARKS), plan(MARKS, OUTLINE), plan(MARKS, OUTLINE, DETAIL)];
	const OWN = [plan(MARKS), plan(OUTLINE), plan(DETAIL)];
	/** Side by side they share one way up the screen: how much of it each takes, and how much later the next one starts. */
	const [LONG, LATER] = [0.4, 0.2];

	let list = $state<HTMLElement>();
	let last = $state<HTMLElement>();
	let own = $state<Sheet[]>([]);
	let roll = $state<Roll>();
	/** They are drawn as they come up the screen. */
	let moving = $state(false);

	$effect(() => {
		if (view.reduced || calm()) return;
		moving = true;
		return () => (moving = false);
	});

	$effect(() => {
		if (!moving || !list || !last || !roll) return;
		const [paper, tube] = [last, roll];
		const sheets = [...own];
		const pics = [...list.querySelectorAll<HTMLElement>('.pic')];
		const head = parseFloat(getComputedStyle(list).getPropertyValue('--head-h')) || 72;
		const now = pics.map(() => -1);
		let raf = 0;
		let before = 0;
		let done = false;

		/** Where each stands on the screen, and from that how far it has come. */
		const goals = (at: DOMRect[]) => {
			const from = innerHeight * 0.88;
			const row = Math.abs(at[0].top - at[3].top) < 1;
			return at.map((r, i) => {
				const till = Math.max(head + 8, (innerHeight + head - r.height) / 2 + (row ? 0 : innerHeight * 0.06));
				const way = (from - r.top) / Math.max(1, from - till);
				return clamp(row ? (way - i * LATER) / LONG : way);
			});
		};
		const paint = (i: number, { width: w, height: h }: DOMRect) => {
			const t = now[i];
			if (i < 3) return sheets[i].set(SPOT, w, { on: 1, gone: 0, new: t });
			const edge = t > 0 && t < 1 ? rollAt(1 - t, h, w) : null;
			paper.style.visibility = t < 1 ? 'visible' : 'hidden';
			paper.style.clipPath = edge ? `polygon(0 0, 100% 0, 100% ${edge[1].toFixed(1)}px, 0 ${edge[0].toFixed(1)}px)` : '';
			tube.set(edge, w, t);
		};
		function step(time: number) {
			raf = 0;
			const dt = before ? Math.min(50, time - before) : 16;
			before = time;
			let more = false;
			const at = pics.map((p) => p.getBoundingClientRect());
			goals(at).forEach((g, i) => {
				if (now[i] === g) return;
				const left = g - now[i];
				now[i] = now[i] < 0 || Math.abs(left) < 0.002 ? g : now[i] + left * (1 - 0.86 ** (dt / 16.7));
				if (now[i] !== g) more = true;
				paint(i, at[i]);
			});
			if (more) tick();
			else before = 0;
		}
		function tick() {
			if (!raf && !done) raf = requestAnimationFrame(step);
		}
		const undo = onframe(tick);
		const sized = new ResizeObserver(() => pics.forEach((p, i) => now[i] >= 0 && paint(i, p.getBoundingClientRect())));
		sized.observe(list);
		return () => {
			done = true;
			undo();
			sized.disconnect();
			cancelAnimationFrame(raf);
		};
	});
</script>

<section class="choosing" aria-labelledby="steps-head">
	<h2 id="steps-head">{STEPS.name}</h2>
	<ol bind:this={list}>
		{#each STEPS.of as s, i (s.name)}
			<li>
				<div class="pic">
					<img src={media(i < 3 ? 'step0' : 'step1')} alt={s.alt} width="800" height="1000" loading="lazy" decoding="async" />
					{#if i < 3}
						<div class="film" style:background-image="url({land('trace.webp')})"></div>
						{#if DONE[i]}<Sheet plan={DONE[i]!} still part={SPOT} px={300} />{/if}
						<!-- the marks are all there is on the first: a firmer hand -->
						{#key moving}<Sheet plan={OWN[i]} still={!moving} part={SPOT} px={300} light={i ? 1 : 1.6} bind:this={own[i]} />{/key}
					{:else if moving}
						<div class="paper" bind:this={last}>
							<img src={media('step0')} alt="" width="800" height="1000" loading="lazy" decoding="async" />
							<div class="film" style:background-image="url({land('trace.webp')})"></div>
							<Sheet plan={DONE[i]!} still part={SPOT} px={300} />
						</div>
						<Roll bind:this={roll} />
					{/if}
				</div>
				<div class="say">
					<h3>{s.name}</h3>
					<p><Phrases of={s.line} /></p>
				</div>
			</li>
		{/each}
	</ol>
</section>

<style>
	.choosing {
		padding: clamp(48px, 6vw, 92px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(56px, 6.6vw, 104px);
		background: var(--paper);
		color: var(--paper-ink);
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	ol {
		list-style: none;
		margin: clamp(20px, 2.4vw, 34px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		column-gap: clamp(14px, 1.7vw, 26px);
	}
	.pic {
		position: relative;
		overflow: hidden;
		aspect-ratio: 4 / 5;
		background: #dcdcd8;
	}
	.pic img,
	.paper,
	.film {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.film {
		background: #f1eee6 0 0 / 512px;
		opacity: 0.68;
	}
	h3 {
		margin-top: 18px;
		font-size: clamp(18px, calc(13px + 0.5vw), 21px);
		font-weight: var(--fw-item);
		letter-spacing: -0.014em;
		line-height: 1.45;
	}
	p {
		margin-top: 4px;
		line-height: 1.62;
		color: var(--paper-ink-2);
	}
	@media (max-width: 960px) {
		ol {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: 36px;
		}
	}
	/* a phone, and one that lies down: a picture and its words side by side */
	@media (max-width: 599px) {
		ol {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 599px), (max-width: 960px) and (max-height: 460px) {
		ol {
			row-gap: 20px;
		}
		li {
			display: grid;
			grid-template-columns: minmax(0, 11fr) minmax(0, 14fr);
			column-gap: 18px;
			align-items: center;
		}
		h3 {
			margin-top: 0;
		}
	}
	/* a narrow one: room for the longest phrase of the words */
	@media (max-width: 379px) {
		li {
			grid-template-columns: minmax(0, 9fr) minmax(0, 15fr);
			column-gap: 16px;
		}
	}
</style>

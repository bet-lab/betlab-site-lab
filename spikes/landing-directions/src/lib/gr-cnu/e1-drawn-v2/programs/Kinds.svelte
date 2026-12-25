<script lang="ts">
	// The three kinds of work outside the classes, side by side: what each is, and what there is to take part in, with the
	// points that one time of it is worth. Each has one picture, and it is told as the page's opening is: the model of a room, a window, a building, and as it comes up the
	// screen the daylight goes over it and it is the room with people talking in it, the window being measured, the model on
	// show. The model is only ever laid over the picture it gives way to, so without it nothing is missing.
	import Phrases from '../Phrases.svelte';
	import { PLAN } from '../programme.js';
	import { clamp } from '../walk/timeline.js';
	import { calm, onframe, view } from '../walk/view.svelte.js';
	import { KINDS } from './copy.js';
	import { media } from './pictures.js';

	/** How soft the edge of the daylight is, in hundredths of the picture's width. */
	const SOFT = 34;
	/** Of the way a picture has, how much later the one beside it starts. */
	const LATER = 0.16;

	let list = $state<HTMLElement>();
	let models = $state<HTMLImageElement[]>([]);
	/** The models that have come in time to be seen. */
	let laid = $state<boolean[]>([]);

	$effect(() => {
		if (view.reduced || calm() || !list) return;
		const pics = [...models];
		const head = parseFloat(getComputedStyle(list).getPropertyValue('--head-h')) || 72;
		const now = pics.map(() => -1);
		const there = new Set<number>();
		let raf = 0;
		let before = 0;
		let done = false;

		/** Where each picture stands on the screen, and from that how far it has gone over. */
		const spots = () => pics.map((p) => p.parentElement!.getBoundingClientRect());
		const goals = (at = spots()) =>
			at.map((r, i) => {
				const from = innerHeight * 0.8;
				// done a little before it stands in the middle of the window
				const till = Math.max(head + 8, (innerHeight + head - r.height) / 2 + innerHeight * 0.05);
				const beside = Math.abs(at[0].top - r.top) < 1;
				const way = (from - r.top) / Math.max(1, from - till);
				return clamp(beside ? way * (1 + (pics.length - 1) * LATER) - i * LATER : way);
			});
		const lay = (i: number) => {
			there.add(i);
			laid[i] = true;
		};
		const paint = (i: number) => {
			// the light comes in from the right, where the windows are
			const edge = (100 + SOFT) * (1 - now[i]);
			pics[i].style.maskImage = `linear-gradient(90deg, #000 ${(edge - SOFT).toFixed(2)}%, transparent ${edge.toFixed(2)}%)`;
		};
		function step(time: number) {
			raf = 0;
			const dt = before ? Math.min(50, time - before) : 16;
			before = time;
			let more = false;
			const at = spots();
			goals(at).forEach((g, i) => {
				// a model that came too late (the page was opened again halfway down) has its turn once the picture is
				// below the window
				if (!there.has(i) && at[i].top >= innerHeight && pics[i].naturalWidth) lay(i);
				if (!there.has(i) || now[i] === g) return;
				const left = g - now[i];
				now[i] = now[i] < 0 || Math.abs(left) < 0.002 ? g : now[i] + left * (1 - 0.82 ** (dt / 16.7));
				if (now[i] !== g) more = true;
				paint(i);
			});
			if (more) tick();
			else before = 0;
		}
		function tick() {
			if (!raf && !done) raf = requestAnimationFrame(step);
		}
		pics.forEach((p, i) => {
			const show = () => {
				// a model that comes once its picture is in full view is not laid over it any more
				if (done || !p.naturalWidth || goals()[i] > 0.05) return;
				lay(i);
				tick();
			};
			if (p.complete) show();
			else p.addEventListener('load', show, { once: true });
		});
		const undo = onframe(tick);
		return () => {
			done = true;
			undo();
			cancelAnimationFrame(raf);
			laid = [];
		};
	});
</script>

<section class="kinds" aria-label="비교과의 세 갈래" bind:this={list}>
	{#each KINDS as k, i (k.id)}
		<div class="kind">
			<div class="pic" style:--keep={k.keep}>
				<img src={media(`${k.id}-1`)} alt={k.alt} width="1040" height="1300" loading="lazy" decoding="async" />
				<img class="model" class:laid={laid[i]} src={media(`${k.id}-0`)} alt="" width="1040" height="1300" loading="lazy" decoding="async" bind:this={models[i]} />
			</div>
			<h2>{k.name}</h2>
			<p><Phrases of={k.line} /></p>
			<ul>
				{#if PLAN}
					{#each PLAN.activities[k.id] as a (a.name)}
						<li>
							<span class="name">{a.name}</span>
							<span class="points">{a.points}점</span>
							<p><Phrases of={a.about} /></p>
						</li>
					{/each}
				{:else}
					{#each k.items as item (item)}<li><span class="name">{item}</span></li>{/each}
				{/if}
			</ul>
		</div>
	{/each}
</section>

<style>
	.kinds {
		position: relative;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		column-gap: clamp(16px, 2vw, 32px);
		padding: clamp(28px, 3.4vw, 52px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(48px, 5.4vw, 80px);
		background: var(--paper);
		color: var(--paper-ink);
	}
	/* the three lists go line by line, also where one of them has more words */
	.kind {
		display: grid;
		grid-row: span 7;
		grid-template-rows: subgrid;
		align-content: start;
	}
	.pic {
		position: relative;
		overflow: hidden;
		aspect-ratio: 4 / 5;
		background: var(--paper-rule);
	}
	.pic img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--keep);
	}
	.model {
		visibility: hidden;
	}
	.model.laid {
		visibility: visible;
	}
	h2 {
		margin-top: 18px;
		font-size: clamp(20px, calc(14px + 0.75vw), 25px);
		font-weight: var(--fw-item);
		letter-spacing: -0.016em;
		line-height: 1.4;
	}
	p {
		margin-top: 4px;
		font-size: clamp(16px, calc(14px + 0.2vw), 17px);
		line-height: 1.6;
		color: var(--paper-ink-2);
	}
	ul {
		display: grid;
		grid-row: span 4;
		grid-template-rows: subgrid;
		list-style: none;
		padding: 0;
		margin-top: 16px;
	}
	/* the name and its points in one row, and under them what it is */
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		align-content: start;
		justify-content: space-between;
		column-gap: 12px;
		padding-block: 11px 13px;
		border-top: 1px solid var(--paper-rule);
	}
	.name {
		font-size: clamp(16px, calc(14px + 0.2vw), 17px);
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
	}
	.points {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		line-height: 1.6;
		color: var(--lamp-deep);
	}
	li p {
		flex: 0 0 100%;
		margin-top: 2px;
		font-size: 15px;
	}
	@media (max-width: 860px) {
		/* a picture and its words side by side */
		.kinds {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 40px;
		}
		.kind {
			grid-row: auto;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			grid-template-rows: auto auto 1fr;
			column-gap: clamp(20px, 4vw, 32px);
		}
		.pic {
			grid-row: 1 / -1;
			align-self: start;
		}
		h2 {
			margin-top: 0;
		}
		ul {
			display: block;
			grid-row: auto;
		}
	}
	@media (max-width: 599px) {
		.kind {
			display: block;
		}
		.pic {
			aspect-ratio: 6 / 5;
		}
		h2 {
			margin-top: 14px;
		}
		ul {
			margin-top: 12px;
		}
	}
</style>

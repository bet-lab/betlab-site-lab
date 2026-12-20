<script lang="ts">
	// One building worked on, as the page scrolls: the film of the first study (film), its camera
	// still, the building changing — the windows, the wall, the roof, then the lights at dusk. The
	// stage is pinned while the page scrolls REEL screens; on the sky's third the five steps stand,
	// the one the film is in lit, with its line. With less motion, or if the frames do not come, the
	// five stills stand one under another with their words.
	import { REEL, RUNS, moment } from '../film/timeline.js';
	import { calm, onframe } from './walk/view.svelte.js';
	import { GR } from './content.js';
	import { film } from './site.js';

	type Cut = { dir: 'd' | 'p'; frames: number; ratio: number; focus: [number, number] };
	const WIDE: Cut = { dir: 'd', frames: 62, ratio: 16 / 9, focus: [0.42, 0.5] };
	const TALL: Cut = { dir: 'p', frames: 42, ratio: 9 / 16, focus: [0.5, 0.66] };

	const labels = ['진단', '창호', '단열', '설비·지붕', '재측정'];
	const ALTS = [
		'해 질 녘 하늘 아래 선 낡은 4층 건물. 갈색 타일 외벽에 알루미늄 창이 줄지어 있고, 벽마다 실외기가 매달렸으며 옥상에 노란 물탱크가 서 있다.',
		'같은 건물의 창이 모두 짙은 색 틀의 새 창으로 바뀌었다.',
		'같은 건물의 외벽이 밝은 회백색 외단열 마감으로 감싸였고 실외기가 걷혔다.',
		'같은 건물의 옥상에서 물탱크가 내려가고, 태양광 패널과 히트펌프 실외기가 놓였다.',
		'해가 지고, 고쳐진 건물의 창마다 불이 켜졌다.'
	];

	let reduced = $state(false);
	let failed = $state(false);
	let step = $state(0);
	let fill = $state(0);
	let wrap = $state<HTMLElement>();
	let stills = $state<HTMLOListElement>();
	let canvas = $state<HTMLCanvasElement>();

	// follow the setting while the page is open, not only when it opens
	$effect(() => {
		const q = matchMedia('(prefers-reduced-motion: reduce)');
		const set = () => (reduced = calm());
		set();
		q.addEventListener('change', set);
		return () => q.removeEventListener('change', set);
	});

	// The unpinned list has the same navigation. Its current step is the last still
	// to reach the reading edge just below the two sticky rows.
	$effect(() => {
		if (!stills) return;
		const rows = stills;
		return onframe(() => {
			let current = 0;
			for (const [i, row] of [...rows.children].entries()) {
				const edge = parseFloat(getComputedStyle(row).scrollMarginTop);
				if (row.getBoundingClientRect().top <= edge + 1) current = i;
			}
			step = current;
		});
	});

	$effect(() => {
		if (reduced || failed || !wrap || !canvas) return;
		const el = wrap;
		const cv = canvas;
		const ctx = cv.getContext('2d');
		if (!ctx) {
			failed = true;
			return;
		}
		const tall = matchMedia('(max-aspect-ratio: 4/5)');
		let cut = tall.matches ? TALL : WIDE;
		const cache = new Map<string, HTMLImageElement>();
		let misses = 0;
		let waitingFor = '';
		const get = (src: string) => {
			let img = cache.get(src);
			if (!img) {
				img = new Image();
				img.decoding = 'async';
				img.onload = () => {
					if (waitingFor === src) draw();
				};
				img.src = src;
				// a still missing leaves nothing to draw at that step: show the list; a few missing
				// frames of a run only skip, too many mean the film is not there
				const isStill = /\/s\d\.webp$/.test(src);
				img.onerror = () => {
					if (isStill || ++misses > 8) failed = true;
				};
				cache.set(src, img);
			}
			return img;
		};
		const still = (i: number) => film(`${cut.dir}/s${i}.webp`);
		const frame = (run: number, n: number) => film(`${cut.dir}/c${run + 1}/${String(n).padStart(2, '0')}.webp`);
		// ask for the stills now and every frame of the runs once the stage is near
		const warm = () => {
			for (let i = 0; i < 5; i++) get(still(i));
			for (let r = 0; r < 4; r++) for (let n = 0; n < cut.frames; n++) get(frame(r, n));
		};
		let warmed = false;
		let last = '';
		/** Drive both the image and the active step from the pin's actual CSS height. */
		const draw = () => {
			const box = el.getBoundingClientRect();
			const vh = cv.clientHeight;
			if (!warmed && box.top < vh * 2) {
				warmed = true;
				warm();
			}
			const p = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - vh)));
			const m = moment(p);
			step = m.field;
			fill = m.fill;
			if (box.bottom < 0 || box.top > vh) return;
			const src = m.run >= 0 && m.t < 1 ? frame(m.run, Math.round(m.t * (cut.frames - 1))) : still(m.field);
			const img = get(src);
			const w = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio));
			const h = Math.round(cv.clientHeight * Math.min(2, devicePixelRatio));
			if (cv.width !== w || cv.height !== h) {
				cv.width = w;
				cv.height = h;
				last = '';
			}
			waitingFor = src;
			if (!img.complete || !img.naturalWidth) return;
			const key = `${src}@${w}x${h}`;
			if (key === last) return;
			last = key;
			const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
			const dw = img.naturalWidth * s;
			const dh = img.naturalHeight * s;
			ctx.drawImage(img, (w - dw) * cut.focus[0], (h - dh) * cut.focus[1], dw, dh);
		};
		const turn = () => {
			cut = tall.matches ? TALL : WIDE;
			warmed = false;
			last = '';
			draw();
		};
		tall.addEventListener('change', turn);
		const off = onframe(draw);
		return () => {
			off();
			tall.removeEventListener('change', turn);
			for (const image of cache.values()) image.onload = image.onerror = null;
			cache.clear();
		};
	});

	/** Land on the completed work, midway through the hold between two runs.
	 * A still list jumps directly, leaving keyboard focus on the step control. */
	function go(i: number) {
		if (stills) {
			stills.children[i]?.scrollIntoView({ behavior: 'instant' });
			return;
		}
		if (!wrap || !canvas) return;
		const box = wrap.getBoundingClientRect();
		const span = box.height - canvas.clientHeight;
		const at = i === 0 ? 0 : (RUNS[i - 1][1] + (RUNS[i]?.[0] ?? 1)) / 2;
		// A direct choice should not play each of the intervening construction steps.
		const top = box.top + scrollY + span * at;
		scrollTo({ top, behavior: Math.abs(top - scrollY) > innerHeight ? 'instant' : 'smooth' });
	}
</script>

{#snippet steps()}
	<ol class="steps" aria-label="건물을 고치는 다섯 단계">
		{#each GR.steps as s, i (s.name)}
			<li>
				<button type="button" onclick={() => go(i)} aria-current={i === step ? 'step' : undefined}
					aria-label="{i + 1}단계 {labels[i]}, {s.name}">
					<span class="n num">{i + 1}</span>
					<span class="short">{labels[i]}</span>
					<span class="name">{s.name}</span>
				</button>
			</li>
		{/each}
	</ol>
{/snippet}

{#if reduced || failed}
	<section class="gallery" aria-label="한 건물이 고쳐지는 차례">
		<div class="jump">{@render steps()}</div>
		<ol class="stills" bind:this={stills}>
			{#each GR.steps as s, i (s.name)}
				<li>
					<img src={film(`d/s${i}.webp`)} alt={ALTS[i]} loading="lazy" decoding="async" width="1600" height="900" />
					<div class="w">
						<span class="n num">{i + 1}</span>
						<h2>{s.name}</h2>
						<p>{s.text}</p>
					</div>
				</li>
			{/each}
		</ol>
	</section>
{:else}
	<section class="reel" bind:this={wrap} style:height="{(REEL + 1) * 100}svh" aria-label="한 건물이 고쳐지는 차례">
		<div class="pin">
			<div class="seen" role="img" aria-label={ALTS[step]}><canvas bind:this={canvas}></canvas></div>
			<div class="shade" aria-hidden="true"></div>
			<div class="guide">
				{@render steps()}
				<div class="track" aria-hidden="true"><i style:--f={fill}></i></div>
				<div class="caption" aria-live="polite" aria-atomic="true">
					<h2>{GR.steps[step].name}</h2>
					<p>{GR.steps[step].text}</p>
				</div>
			</div>
		</div>
	</section>
{/if}

<style>
	.reel,
	.gallery {
		position: relative;
		background: var(--ground);
		color: var(--ink);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.seen, canvas, .shade {
		position: absolute;
		inset: 0;
	}
	canvas {
		width: 100%;
		height: 100%;
		display: block;
	}
	.shade {
		background: linear-gradient(180deg, var(--ground), rgb(11 20 32 / 0.82) calc(var(--head-h) + 190px), transparent calc(var(--head-h) + 330px));
		pointer-events: none;
	}
	.guide {
		position: absolute;
		left: var(--pad);
		right: var(--pad);
		top: calc(var(--head-h) + 12px);
		max-width: 580px;
		margin-inline: auto;
	}
	.steps {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
	}
	.steps button {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 3px;
		width: 100%;
		min-height: 56px;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: clamp(12px, 3.5vw, 14px);
		line-height: 1.5;
		color: #d0d6df;
		cursor: pointer;
	}
	.n {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
	}
	.name {
		display: none;
	}
	.steps button:is(:hover, :focus-visible, [aria-current]),
	.stills .n {
		color: var(--glow);
	}
	.steps button[aria-current] {
		font-weight: var(--fw-item);
	}
	.caption {
		margin-top: clamp(16px, 2.5svh, 28px);
		max-width: 32em;
	}
	.caption h2,
	.stills h2 {
		font-size: clamp(20px, 4.5vw, 24px);
		font-weight: var(--fw-scene);
	}
	.caption p {
		margin-top: 8px;
		color: var(--ink);
		line-height: 1.6;
	}
	.track {
		height: 1px;
		background: rgb(238 240 242 / 0.3);
	}
	.track i {
		display: block;
		height: 100%;
		background: var(--glow);
		transform-origin: left;
		transform: scaleX(var(--f, 0));
	}
	@media (min-aspect-ratio: 1/1) and (min-width: 861px) and (min-height: 560px) {
		.shade {
			background: linear-gradient(90deg, rgb(11 20 32 / 0.94), rgb(11 20 32 / 0.78) 34%, transparent 58%);
		}
		.guide {
			left: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
			top: calc(50% + var(--head-h) / 2);
			transform: translateY(-50%);
			width: clamp(284px, 30vw, 376px);
			margin: 0;
		}
		.guide .steps {
			grid-template-columns: 1fr;
			gap: 4px;
			padding-bottom: 18px;
		}
		.guide button {
			flex-direction: row;
			justify-content: start;
			gap: 16px;
			font-size: clamp(19px, 1.6vw, 23px);
			letter-spacing: -0.015em;
			min-height: clamp(44px, 6svh, 60px);
		}
		.guide .name {
			display: inline;
		}
		.guide .short,
		.caption h2 {
			display: none;
		}
		.caption {
			min-height: 6.4em;
		}
		.caption p {
			margin-top: 0;
		}
	}
	@media (max-height: 559px) and (min-aspect-ratio: 1/1) {
		.guide {
			margin: 0;
			top: calc(var(--head-h) + 4px);
			width: max(280px, 50%);
		}
		.guide button {
			min-height: 44px;
			font-size: 12px;
			gap: 0;
		}
		.shade {
			background: linear-gradient(90deg, rgb(11 20 32 / 0.94), rgb(11 20 32 / 0.78) 54%, transparent 84%);
		}
		.caption {
			margin-top: 12px;
			font-size: 14px;
		}
	}
	.jump {
		position: sticky;
		top: var(--head-h);
		background: var(--ground);
		padding: 0 var(--pad) 16px;
	}
	.jump .steps {
		max-width: 580px;
		margin: auto;
		border-bottom: 1px solid var(--rule);
	}
	.stills {
		list-style: none;
		margin: 0 auto;
		max-width: var(--max);
		box-sizing: border-box;
		padding: 0 var(--pad) var(--gap-sec);
		display: flex;
		flex-direction: column;
		gap: 56px;
	}
	.stills li {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		gap: clamp(20px, 3vw, 48px);
		align-items: end;
		scroll-margin-top: calc(var(--head-h) + 80px);
	}
	.stills img {
		width: 100%;
		height: auto;
		display: block;
	}
	.stills .w {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.stills p {
		color: var(--ink-2);
	}
	@media (max-width: 720px) {
		.stills li {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>

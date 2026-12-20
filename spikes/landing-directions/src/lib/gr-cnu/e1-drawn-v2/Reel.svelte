<script lang="ts">
	// One building worked on, as the page scrolls: the film of the first study (film), its camera
	// still, the building changing — the windows, the wall, the roof, then the lights at dusk. The
	// stage is pinned while the page scrolls REEL screens; on the sky's third the five steps stand,
	// the one the film is in lit, with its line. With less motion, or if the frames do not come, the
	// five stills stand one under another with their words.
	import { REEL, moment } from '../film/timeline.js';
	import { calm, onframe } from './walk/view.svelte.js';
	import { GR } from './content.js';
	import { film } from './site.js';

	type Cut = { dir: 'd' | 'p'; frames: number; ratio: number; focus: [number, number] };
	const WIDE: Cut = { dir: 'd', frames: 62, ratio: 16 / 9, focus: [0.42, 0.5] };
	const TALL: Cut = { dir: 'p', frames: 42, ratio: 9 / 16, focus: [0.5, 0.66] };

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
	let canvas = $state<HTMLCanvasElement>();

	// follow the setting while the page is open, not only when it opens
	$effect(() => {
		const q = matchMedia('(prefers-reduced-motion: reduce)');
		const set = () => (reduced = calm());
		set();
		q.addEventListener('change', set);
		return () => q.removeEventListener('change', set);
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
		const get = (src: string) => {
			let img = cache.get(src);
			if (!img) {
				img = new Image();
				img.decoding = 'async';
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
		const draw = () => {
			const box = el.getBoundingClientRect();
			const vh = innerHeight;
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
			if (!img.complete || !img.naturalWidth) {
				img.addEventListener('load', () => ((last = ''), draw()), { once: true });
				return;
			}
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
		};
	});

	/** Take the film to the start of a step. */
	function go(i: number) {
		if (!wrap) return;
		const top = wrap.getBoundingClientRect().top + scrollY;
		const span = wrap.offsetHeight - innerHeight;
		// where the building stands still after the step's work
		const at = [0, 0.26, 0.5, 0.74, 0.97][i];
		scrollTo({ top: top + span * at, behavior: calm() ? 'auto' : 'smooth' });
	}
</script>

{#if reduced || failed}
	<ol class="stills">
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
{:else}
	<section class="reel" bind:this={wrap} style:height="{(REEL + 1) * 100}svh" aria-label="한 건물이 고쳐지는 차례">
		<div class="pin">
			<div class="seen" role="img" aria-label={ALTS[step]}><canvas bind:this={canvas}></canvas></div>
			<div class="shade" aria-hidden="true"></div>
			<ol class="steps">
				{#each GR.steps as s, i (s.name)}
					<li class:on={i === step} class:past={i < step}>
						<button type="button" onclick={() => go(i)} aria-current={i === step ? 'step' : undefined}>
							<span class="n num">{i + 1}</span>
							<span class="name">{s.name}</span>
						</button>
						<p aria-hidden={i !== step}>{s.text}</p>
					</li>
				{/each}
			</ol>
			<div class="track" aria-hidden="true"><i style:--f={fill}></i></div>
		</div>
	</section>
{/if}

<style>
	.reel {
		position: relative;
		background: var(--ground);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.seen {
		position: absolute;
		inset: 0;
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	/* the sky's third, darkened toward the left edge so the words read over it */
	.shade {
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, rgb(11 20 32 / 0.72), rgb(11 20 32 / 0.36) 30%, rgb(11 20 32 / 0) 46%);
		pointer-events: none;
	}
	.steps {
		position: absolute;
		left: calc(var(--pad) + 28px);
		top: 50%;
		transform: translateY(-50%);
		width: min(26vw, 360px);
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.steps button {
		display: flex;
		align-items: baseline;
		gap: 14px;
		width: 100%;
		padding: 8px 0;
		border: 0;
		background: none;
		font: inherit;
		color: var(--ink-3);
		text-align: left;
		cursor: pointer;
		transition: color 300ms ease;
	}
	.steps button:hover {
		color: var(--ink-2);
	}
	.n {
		font-size: var(--fs-small);
		width: 1.2em;
	}
	.name {
		font-size: 20px;
		font-weight: var(--fw-head);
		letter-spacing: -0.015em;
	}
	.past button {
		color: var(--ink-2);
	}
	.on button {
		color: var(--ink);
	}
	.on .name {
		font-size: 26px;
	}
	.on .n {
		color: var(--glow);
	}
	.steps p {
		overflow: hidden;
		margin-left: calc(1.2em * 0.875 + 14px);
		color: var(--ink-2);
		font-size: var(--fs-body);
		line-height: 1.7;
		opacity: 0;
		max-height: 0;
		transition: max-height 420ms ease, opacity 300ms ease, margin 300ms ease;
	}
	.on p {
		opacity: 1;
		max-height: 8em;
		margin-bottom: 12px;
	}
	/* how far the film has come: a lamp-orange line beside the steps */
	.track {
		position: absolute;
		left: var(--pad);
		top: 50%;
		height: min(52vh, 420px);
		transform: translateY(-50%);
		width: 1px;
		background: rgb(238 240 242 / 0.18);
	}
	.track i {
		position: absolute;
		inset: 0;
		background: var(--glow);
		transform-origin: top;
		transform: scaleY(var(--f, 0));
	}
	@media (max-aspect-ratio: 4/5) {
		.shade {
			background: linear-gradient(180deg, rgb(11 20 32 / 0.78), rgb(11 20 32 / 0.4) 34%, rgb(11 20 32 / 0) 52%);
		}
		.steps {
			top: calc(var(--head-h) + 20px);
			transform: none;
			width: auto;
			right: var(--pad);
			left: var(--pad);
			gap: 0;
		}
		.steps li:not(.on) {
			display: none;
		}
		.name,
		.on .name {
			font-size: 22px;
		}
		.track {
			top: auto;
			bottom: 28px;
			left: var(--pad);
			right: var(--pad);
			width: auto;
			height: 1px;
			transform: none;
		}
		.track i {
			transform-origin: left;
			transform: scaleX(var(--f, 0));
		}
	}
	.stills {
		list-style: none;
		margin: 0;
		padding: 0 var(--pad) var(--gap-sec);
		background: var(--ground);
		display: flex;
		flex-direction: column;
		gap: 56px;
	}
	.stills li {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		gap: clamp(20px, 3vw, 48px);
		align-items: end;
	}
	.stills img {
		width: 100%;
		height: auto;
		display: block;
	}
	.stills .w {
		color: var(--ink);
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.stills h2 {
		font-size: 22px;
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

<script lang="ts">
	// 첫 장면: 낡은 건물의 입면 사진 위에 새는 열이 얹히고, 스크롤하면 고친 자리부터 걷힌다.
	// 사진 · 캔버스 · 표식은 같은 상자(frame) 안에 있어 화면이 사진을 어떻게 자르든 자리가 맞는다.
	import { hero } from './copy.js';
	import { media } from './media.js';
	import Spot from './Spot.svelte';
	import { createHeatScene, type HeatScene } from './heat.js';
	import { beats, clamp01, ease, formatTemp, local, ramp, spots, type Layout } from './scene.js';

	let { reduced = false }: { reduced?: boolean } = $props();

	let root: HTMLElement | undefined = $state();
	let frame: HTMLElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();

	let layout: Layout = $state('desk');
	/** 무대의 스크롤 진행 0–1 */
	let p = $state(0);
	/** 들어올 때 열이 번져 서는 정도 0–1 */
	let develop = $state(0);
	let mode: 'poster' | 'webgl' | 'stills' = $state('poster');
	let marked = $state(false);

	let scene: HeatScene | undefined;

	const rev = $derived<[number, number, number]>([
		ramp(p, beats.reveal[0][0], beats.reveal[0][1]),
		ramp(p, beats.reveal[1][0], beats.reveal[1][1]),
		ramp(p, beats.reveal[2][0], beats.reveal[2][1])
	]);

	const list = $derived(
		spots[layout].map((s) => {
			const k = reduced ? 0 : local(rev[s.channel], s.order, s.channel);
			return {
				...s,
				value: formatTemp(s.before + (s.after - s.before) * k),
				tone: k > 0.6 ? ('cool' as const) : ('hot' as const)
			};
		})
	);

	const FADE = 0.026;
	const ledeOut = $derived(ramp(p, beats.title[1], beats.title[1] + FADE / 2));
	const railIn = $derived(ramp(p, beats.title[1] + 0.01, beats.steps[0][0]));
	const current = $derived(beats.steps.findLastIndex(([a]) => p >= a - 0.012));
	const steps = $derived(
		hero.steps.map((step, i) => {
			const [a, b] = beats.steps[i];
			// 나가는 글이 다 걷힌 뒤에 들어오는 글이 선다 — 두 글이 겹쳐 보이는 순간이 없다
			const enter = ease(ramp(p, a - FADE / 2, a));
			const leave = i === hero.steps.length - 1 ? 0 : ease(ramp(p, b, b + FADE / 2));
			return { ...step, opacity: enter * (1 - leave), shift: (1 - enter) * 14 - leave * 10 };
		})
	);

	const urls = (l: Layout) => ({
		before: media(`hero/${l}/before.webp`),
		after: media(`hero/${l}/after.webp`),
		mask: media(`hero/${l}/mask.png`),
		heat: media(`hero/${l}/heat.png`),
		order: media(`hero/${l}/order.png`)
	});

	function measure() {
		if (!root) return 0;
		const rect = root.getBoundingClientRect();
		const total = rect.height - window.innerHeight;
		return total > 0 ? clamp01(-rect.top / total) : 0;
	}

	// 캔버스의 크기를 다시 맞춘 횟수. 크기가 바뀌면 그림이 지워지므로, 그린 그림은 그 뒤로 낡은 것이다
	let fitted = 0;

	function fit() {
		if (!frame || !scene) return;
		fitted++;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		scene.resize(frame.clientWidth * dpr, frame.clientHeight * dpr);
	}

	function go(i: number) {
		if (!root) return;
		const total = root.offsetHeight - window.innerHeight;
		const top = root.getBoundingClientRect().top + window.scrollY + beats.stops[i] * total;
		window.scrollTo({ top, behavior: 'smooth' });
	}

	// 세로 화면은 세로 구도의 쌍을 쓴다
	$effect(() => {
		const query = window.matchMedia('(max-aspect-ratio: 1/1)');
		const read = () => (layout = query.matches ? 'phone' : 'desk');
		read();
		query.addEventListener('change', read);
		return () => query.removeEventListener('change', read);
	});

	// 그리는 판: 준비가 실패하거나 문맥을 잃으면 정지 그림 넉 장이 같은 일을 한다
	$effect(() => {
		if (reduced || !canvas) return;
		const el = canvas;
		const control = new AbortController();
		let made: HeatScene | undefined;
		const lost = (event: Event) => {
			event.preventDefault();
			scene = undefined;
			mode = 'stills';
		};
		el.addEventListener('webglcontextlost', lost);
		createHeatScene(el, urls(layout), control.signal)
			.then((s) => {
				if (control.signal.aborted) return s.dispose();
				made = scene = s;
				fit();
				s.draw([0, 0, 0], 0, 0);
				mode = 'webgl';
			})
			.catch(() => {
				if (!control.signal.aborted) mode = 'stills';
			});
		return () => {
			control.abort();
			el.removeEventListener('webglcontextlost', lost);
			made?.dispose();
			if (scene === made) scene = undefined;
			mode = 'poster';
		};
	});

	$effect(() => {
		if (reduced || !frame) return;
		const observer = new ResizeObserver(fit);
		observer.observe(frame);
		return () => observer.disconnect();
	});

	// 한 프레임마다: 스크롤 진행을 따라가고, 보일 때만 그린다
	$effect(() => {
		if (reduced || !root) {
			p = 0;
			develop = 1;
			marked = true;
			return;
		}
		const el = root;
		let raf = 0;
		let seen = true;
		let started = 0;
		let drawn = '';
		const origin = performance.now();

		const tick = (now: number) => {
			raf = 0;
			const target = measure();
			const d = target - p;
			if (d !== 0) p = Math.abs(d) < 0.0005 ? target : p + d * 0.24;

			if (mode !== 'poster') {
				if (!started) {
					started = now;
					// 이미 내려와 있으면 들어오는 연출 없이 선다
					if (target > 0.06) started = now - 4000;
				}
				const t = (now - started) / 1900;
				if (develop < 1) develop = ease(clamp01(t));
				if (!marked && t > 0.55) marked = true;
			}

			if (scene && mode === 'webgl') {
				const still = rev[2] >= 1 && develop >= 1;
				// 크기를 바꿨다가 되돌려도 그림은 지워져 있으므로, 크기가 아니라 맞춘 횟수를 같은 그림의 조건으로 본다
				const key = still ? `${rev[0]}|${rev[1]}|1|${fitted}` : '';
				// 붉은색이 다 걷히면 일렁일 것이 없으니 같은 그림을 다시 그리지 않는다
				if (!still || key !== drawn) {
					scene.draw(rev, develop, (now - origin) / 1000);
					drawn = key;
				}
			}
			if (seen && !document.hidden) raf = requestAnimationFrame(tick);
		};
		const wake = () => {
			if (!raf && seen && !document.hidden) raf = requestAnimationFrame(tick);
		};
		const observer = new IntersectionObserver(
			([entry]) => {
				seen = entry.isIntersecting;
				wake();
			},
			{ rootMargin: '20% 0px' }
		);
		observer.observe(el);
		document.addEventListener('visibilitychange', wake);
		wake();
		return () => {
			cancelAnimationFrame(raf);
			observer.disconnect();
			document.removeEventListener('visibilitychange', wake);
		};
	});

	const still = $derived(reduced ? 's0' : 'plain');
	const stills = ['s0', 's1', 's2', 's3'] as const;
	const stillOpacity = $derived([develop, rev[0], rev[1], rev[2]]);
	const staticSteps = [
		{ step: hero.steps[1], image: 's1', alt: '창을 새것으로 바꾼 건물. 창의 붉은색이 걷히고 슬래브 끝과 지붕 끝에만 남았다.' },
		{ step: hero.steps[2], image: 's2', alt: '외벽을 단열재로 감싼 건물. 지붕 끝에만 붉은색이 남았다.' },
		{ step: hero.steps[3], image: 's3', alt: '옥상에 태양광과 히트펌프를 올린 건물. 붉은색이 모두 걷혔다.' }
	];
</script>

<section class="hero" class:reduced bind:this={root} aria-labelledby="hero-title">
	<div class="stage">
		<div class="frame" bind:this={frame}>
			<picture>
				<source media="(max-aspect-ratio: 1/1)" srcset={media(`hero/phone/${still}.webp`)} />
				<img
					class="poster"
					src={media(`hero/desk/${still}.webp`)}
					alt="흐린 겨울 아침의 낡은 4층 건물. 창과 창틀, 층마다 내민 슬래브 끝, 지붕 끝에서 새는 열이 붉은색으로 얹힌다."
					fetchpriority="high"
					decoding="async"
				/>
			</picture>
			{#if !reduced}
				{#key layout}
					<canvas bind:this={canvas} class:on={mode === 'webgl'} aria-hidden="true"></canvas>
				{/key}
				{#if mode === 'stills'}
					{#each stills as name, i (name)}
						<img class="still" src={media(`hero/${layout}/${name}.webp`)} alt="" style:opacity={stillOpacity[i]} />
					{/each}
				{/if}
			{/if}
			<ul class="spots" aria-label={hero.spotsLabel}>
				{#each list as s, i (s.key)}
					<Spot x={s.x} y={s.y} name={s.name} value={s.value} side={s.side} tone={s.tone} shown={marked} delay={i * 110} />
				{/each}
			</ul>
		</div>

		<div class="copy">
			<div class="lede" style:opacity={1 - ledeOut} style:transform="translate3d(0, {-ledeOut * 10}px, 0)">
				<h1 id="hero-title">
					{#each hero.title as line (line)}<span>{line}</span>{/each}
				</h1>
				<p class="lead">{hero.lead}</p>
			</div>

			{#if !reduced}
				<nav class="rail" aria-label={hero.railLabel} style:opacity={railIn} style:visibility={railIn > 0.01 ? 'visible' : 'hidden'}>
					{#each hero.steps as step, i (step.key)}
						<button type="button" class:current={i === current} aria-current={i === current ? 'step' : undefined} onclick={() => go(i)}>
							<span class="rail-name">{step.name}</span>
							<span class="rail-bar" data-level={i}></span>
						</button>
					{/each}
				</nav>
				<ol class="steps">
					{#each steps as step, i (step.key)}
						<li style:opacity={step.opacity} style:transform="translate3d(0, {step.shift}px, 0)" class:live={step.opacity > 0.5}>
							<h2>{step.title}</h2>
							<p>{step.body}</p>
							{#if i === steps.length - 1}
								<a class="more" href={hero.more.href}>{hero.more.label}</a>
							{/if}
						</li>
					{/each}
				</ol>
			{/if}
		</div>

		<p class="condition" class:shown={marked}>{hero.condition}</p>
	</div>

	{#if reduced}
		<ol class="plain-steps">
			<li class="text-only">
				<h2>{hero.steps[0].title}</h2>
				<p>{hero.steps[0].body}</p>
			</li>
			{#each staticSteps as item (item.image)}
				<li>
					<div>
						<h2>{item.step.title}</h2>
						<p>{item.step.body}</p>
					</div>
					<picture>
						<source media="(max-aspect-ratio: 1/1)" srcset={media(`hero/phone/${item.image}.webp`)} />
						<img src={media(`hero/desk/${item.image}.webp`)} alt={item.alt} loading="lazy" decoding="async" />
					</picture>
				</li>
			{/each}
			<li class="text-only">
				<h2>{hero.steps[4].title}</h2>
				<p>{hero.steps[4].body}</p>
				<a class="more" href={hero.more.href}>{hero.more.label}</a>
			</li>
		</ol>
	{/if}
</section>

<style>
	.hero {
		position: relative;
		height: 540svh;
		background: var(--sky);
	}
	.hero.reduced {
		height: auto;
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		--ratio: 1.7778;
		--ax: 0;
		--ay: 0.35;
	}
	.reduced .stage {
		position: relative;
	}
	.frame {
		position: absolute;
		width: max(100%, calc(100svh * var(--ratio)));
		aspect-ratio: 16 / 9;
		left: calc((100% - max(100%, 100svh * var(--ratio))) * var(--ax));
		top: calc((100svh - max(100svh, 100vw / var(--ratio))) * var(--ay));
	}
	.poster,
	.still,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.poster {
		object-fit: cover;
	}
	canvas {
		opacity: 0;
	}
	canvas.on {
		opacity: 1;
	}
	.spots {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 0;
	}

	.copy {
		position: absolute;
		left: var(--gutter);
		top: clamp(104px, 21svh, 200px);
		width: min(30vw, 420px);
	}
	.lede {
		will-change: opacity, transform;
	}
	h1 {
		margin: 0;
		font-size: clamp(34px, 3.6vw, 54px);
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: -0.035em;
		color: var(--ink);
	}
	h1 span {
		display: block;
	}
	.lead {
		margin: 22px 0 0;
		max-width: 21em;
		font-size: clamp(15.5px, 1.22vw, 17.5px);
		line-height: 1.68;
		letter-spacing: -0.012em;
		color: var(--ink-2);
	}

	.rail {
		position: absolute;
		left: 0;
		top: 0;
		display: flex;
		gap: 4px;
	}
	.rail button {
		display: grid;
		gap: 7px;
		min-width: 62px;
		min-height: 44px;
		padding: 6px 10px 6px 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: 13.5px;
		letter-spacing: -0.01em;
		text-align: left;
		color: var(--ink-2);
		cursor: pointer;
	}
	.rail button.current {
		color: var(--ink);
		font-weight: 650;
	}
	.rail-name {
		white-space: nowrap;
	}
	.rail-bar {
		display: block;
		height: 3px;
		background: var(--heat);
	}
	.rail-bar[data-level='1'] {
		opacity: 0.68;
	}
	.rail-bar[data-level='2'] {
		opacity: 0.42;
	}
	.rail-bar[data-level='3'] {
		opacity: 0.2;
	}
	.rail-bar[data-level='4'] {
		background: var(--ink);
		opacity: 0.16;
	}
	.rail button:hover .rail-name {
		color: var(--ink);
	}

	.steps {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.steps li {
		position: absolute;
		left: 0;
		top: 76px;
		width: 100%;
		pointer-events: none;
		will-change: opacity, transform;
	}
	.steps li.live {
		pointer-events: auto;
	}
	.steps h2,
	.plain-steps h2 {
		margin: 0;
		font-size: clamp(25px, 2.3vw, 34px);
		font-weight: 700;
		line-height: 1.25;
		letter-spacing: -0.03em;
		color: var(--ink);
	}
	.steps p,
	.plain-steps p {
		margin: 14px 0 0;
		max-width: 22em;
		font-size: clamp(15px, 1.16vw, 16.5px);
		line-height: 1.7;
		letter-spacing: -0.012em;
		color: var(--ink-2);
	}
	.more {
		display: inline-block;
		margin-top: 18px;
		padding: 10px 0;
		font-size: 16px;
		font-weight: 650;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 5px;
		visibility: hidden;
	}
	.live .more,
	.plain-steps .more {
		visibility: visible;
	}
	.more:hover {
		text-decoration-color: var(--heat);
	}

	.condition {
		position: absolute;
		left: var(--gutter);
		bottom: 26px;
		margin: 0;
		padding: 6px 9px;
		border-radius: 3px;
		background: var(--ink);
		color: #fff;
		font-size: 12.5px;
		line-height: 1.2;
		letter-spacing: -0.005em;
		font-variant-numeric: tabular-nums;
		opacity: 0;
		transition: opacity 0.6s ease 0.5s;
	}
	.condition.shown {
		opacity: 1;
	}

	/* 모션 줄이기: 고정 없이 같은 내용이 차례로 선다 */
	.plain-steps {
		margin: 0;
		padding: clamp(56px, 8vw, 104px) var(--gutter);
		list-style: none;
		display: grid;
		gap: clamp(48px, 7vw, 88px);
		background: var(--paper);
	}
	.plain-steps li {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: clamp(24px, 4vw, 64px);
		align-items: center;
		max-width: var(--max);
		width: 100%;
		margin: 0 auto;
	}
	.plain-steps li.text-only {
		display: block;
	}
	.plain-steps img {
		display: block;
		width: 100%;
		height: auto;
	}

	@media (max-aspect-ratio: 1/1) {
		.stage {
			--ratio: 0.5625;
			--ax: 0.5;
		}
		.frame {
			aspect-ratio: 9 / 16;
		}
		.copy {
			top: 66px;
			right: var(--gutter);
			width: auto;
			max-width: 560px;
		}
		h1 {
			font-size: clamp(26px, 7.4vw, 44px);
			line-height: 1.22;
		}
		.lead {
			margin-top: 10px;
			font-size: clamp(14px, 3.7vw, 17px);
			line-height: 1.55;
			max-width: 26em;
		}
		.rail {
			gap: 0;
		}
		.rail button {
			min-width: 44px;
			padding-right: 12px;
			font-size: 12.5px;
			gap: 5px;
		}
		.steps li {
			top: 54px;
		}
		.steps h2 {
			font-size: clamp(20px, 5.4vw, 30px);
		}
		.steps p {
			margin-top: 6px;
			font-size: clamp(13.5px, 3.6vw, 16px);
			line-height: 1.55;
			max-width: none;
		}
		.more {
			margin-top: 2px;
			padding: 8px 0;
			font-size: 15px;
		}
		.condition {
			bottom: 14px;
			font-size: 11.5px;
		}
		.spots {
			--spot-size: 12px;
		}
		.plain-steps li {
			grid-template-columns: 1fr;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.condition {
			transition: none;
		}
	}
</style>

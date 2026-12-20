<script lang="ts">
	// Candidate A: the five steps read along one drawing. The drawing of the building stands on its
	// sheet of tracing paper and stays while the steps go by beside it; the step that crosses the
	// reading line takes the drawing to its pose — the old block with its measures, the window taken
	// apart, the wall's layers, the roof lifted off its plant, the block whole again. The row under the
	// drawing names the five and takes the page to any of them.
	import { untrack } from 'svelte';
	import { GR } from '../../content.js';
	import { calm, onframe } from '../../walk/view.svelte.js';
	import Drawing from './Drawing.svelte';
	import { KEEP, between, restOf, tagsOf, type Pose } from './section.js';

	const labels = ['진단', '창호', '단열', '설비·지붕', '재측정'];
	const SAYS = [
		'낡은 삼층 건물의 등각도. 벽돌 벽과 미서기창, 옥상의 물탱크와 치수선이 그려져 있다.',
		'창 하나가 건물 앞으로 풀려 나와 창틀과 열교 차단재, 유리 세 겹과 단열 간봉, 바깥 차양으로 나뉘어 있다.',
		'벽 바깥에 덧대는 켜가 앞으로 벌어져 있다. 기밀층, 외단열, 투습방수층, 외장 마감과 옥상 단열.',
		'지붕이 한 덩어리로 들려 있고, 맨 위층 천장 속의 열회수 환기장치와 덕트, 지붕 위의 히트펌프와 태양광 패널이 보인다.',
		'모든 켜가 제자리로 돌아와 고친 건물 한 채가 되었다.'
	];
	const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

	let step = $state(0);
	let narrow = $state(false);
	let reduced = $state(false);
	let pose = $state<Pose>(restOf(0, false));
	let rows = $state<HTMLElement[]>([]);
	let stage = $state<HTMLElement>();

	$effect(() => {
		const m = matchMedia('(max-width: 860px)');
		const q = matchMedia('(prefers-reduced-motion: reduce)');
		const set = () => {
			narrow = m.matches;
			reduced = calm();
		};
		set();
		m.addEventListener('change', set);
		q.addEventListener('change', set);
		return () => {
			m.removeEventListener('change', set);
			q.removeEventListener('change', set);
		};
	});

	/** Where a step is read: below the drawing on a phone, a little above the middle on a wide screen. */
	const line = () => {
		if (!narrow || !stage) return innerHeight * 0.55;
		const b = stage.getBoundingClientRect().bottom;
		return b + (innerHeight - b) * 0.4;
	};

	$effect(() => {
		return onframe(() => {
			const at = line();
			let current = 0;
			for (const [i, row] of rows.entries()) if (row && row.getBoundingClientRect().top <= at) current = i;
			step = current;
		});
	});

	// the drawing moves to the step's pose; less motion, it is simply there
	$effect(() => {
		const target = restOf(step, narrow);
		if (reduced) {
			pose = target;
			return;
		}
		const from = untrack(() => pose);
		const t0 = performance.now();
		let raf = 0;
		const tick = (now: number) => {
			const t = Math.min(1, (now - t0) / 820);
			pose = between(from, target, ease(t));
			if (t < 1) raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	function go(i: number) {
		const row = rows[i];
		if (!row) return;
		const top = row.getBoundingClientRect().top + scrollY - line() + 2;
		scrollTo({ top, behavior: reduced || Math.abs(top - scrollY) > innerHeight * 2 ? 'instant' : 'smooth' });
	}
</script>

<section class="read body" aria-label="한 건물의 도면을 따라 읽는 다섯 단계">
	<div class="stage" bind:this={stage}>
		<div class="sheet">
			<div class="fit">
				<Drawing {pose} keep={KEEP[step]} tags={tagsOf(step)} label={SAYS[step]} />
			</div>
			<ol class="index" aria-label="도면의 다섯 단계">
				{#each labels as l, i (l)}
					<li>
						<button type="button" aria-current={i === step ? 'step' : undefined} aria-label="{i + 1}단계 {l}, {GR.steps[i].name}" onclick={() => go(i)}>
							<span class="in"><span class="num">{i + 1}</span><span>{l}</span></span>
						</button>
					</li>
				{/each}
			</ol>
		</div>
	</div>
	<ol class="text">
		{#each GR.steps as s, i (s.name)}
			{@const named = tagsOf(i)}
			<li class="step" class:on={i === step} bind:this={rows[i]}>
				<p class="rule-head"><span class="num">{i + 1}</span>{labels[i]}</p>
				<h2>{s.name}</h2>
				<p class="says">{s.text}</p>
				{#if named.length}
					<ul class="named" aria-label="도면에 적힌 것">
						{#each named as t (t.text)}<li>{t.text}</li>{/each}
					</ul>
				{/if}
			</li>
		{/each}
	</ol>
</section>

<style>
	.read {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(32px, 4vw, 72px);
		align-items: start;
	}
	.stage {
		position: sticky;
		top: calc(var(--head-h) + 20px);
	}
	/* the sheet of tracing paper the drawing lies on */
	.sheet {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		display: flex;
		flex-direction: column;
	}
	.fit {
		width: min(100%, calc(100svh - var(--head-h) - 40px - 66px));
		margin: 0 auto;
	}
	.index {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		border-top: 1px solid var(--paper-rule);
	}
	.index li + li {
		border-left: 1px solid var(--paper-rule);
	}
	.index button {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		min-height: 52px;
		padding: 0 6px;
		border: 0;
		background: none;
		font: inherit;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		cursor: pointer;
		position: relative;
	}
	.index button:hover {
		color: var(--paper-ink);
	}
	.index button[aria-current] {
		color: var(--paper-ink);
	}
	.index button[aria-current]::after {
		content: '';
		position: absolute;
		inset: -1px 0 auto;
		height: 2px;
		background: var(--lamp-deep);
	}
	.index .in {
		display: inline-flex;
		align-items: baseline;
		gap: 8px;
	}
	.index .num {
		font-size: var(--fs-tiny);
	}

	.text {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.step {
		min-height: 74svh;
		padding-top: clamp(8px, 2vw, 24px);
	}
	/* the last step stays long enough for the finished building to hold before the drawing leaves */
	.step:last-child {
		min-height: 80svh;
	}
	.rule-head {
		display: flex;
		gap: 14px;
		margin-bottom: 22px;
		transition: color 200ms ease;
	}
	.step.on .rule-head {
		color: var(--lamp-deep);
		border-bottom-color: var(--lamp-deep);
	}
	h2 {
		font-size: var(--fs-head);
		color: var(--paper-ink);
	}
	.says {
		margin-top: 14px;
		color: var(--paper-ink-2);
		max-width: 30em;
	}
	.named {
		list-style: none;
		margin: 22px 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px 0;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.named li + li::before {
		content: '·';
		margin: 0 10px;
	}

	@media (max-width: 860px) {
		.read {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
			padding-top: 0;
		}
		.stage {
			top: var(--head-h);
			z-index: 2;
			margin: 0 calc(-1 * var(--pad));
			padding: 12px var(--pad) 0;
			background: var(--paper);
		}
		.fit {
			width: min(100%, calc(56svh - 110px));
		}
		.index .in {
			flex-direction: column;
			align-items: center;
			gap: 0;
		}
		.index button {
			min-height: 48px;
			font-size: 12px;
			line-height: 1.4;
		}
		.step {
			min-height: 58svh;
			padding-top: 28px;
		}
		.step:last-child {
			min-height: 52svh;
		}
	}
</style>

<script lang="ts">
	// Candidate B: one picture of one old building, and five sheets laid over it one at a time. The
	// first sheet reads the building: the lamp's colour where heat leaves it, and a pencil ring round
	// each place. Each next sheet mends one part — the windows, the wall, the roof — and where it lies
	// the picture is the mended building and the heat is gone; the last reads the building again. The
	// visitor lays the sheets: the stack beside the picture (under it on a phone) is the control.
	import { GR } from '../../content.js';
	import { alpha, marks, pictures, ring, type Set } from './layers.js';

	const labels = ['진단', '창호', '단열', '설비·지붕', '재측정'];
	const SAYS = [
		'흐린 겨울날의 낡은 4층 건물. 타일 외벽과 홑유리 알루미늄 창, 층마다 내민 슬래브 끝이 있고, 창과 출입문, 슬래브 끝과 지붕 끝에 열이 새는 자리가 주황으로 칠해지고 연필로 둘러져 있다.',
		'같은 건물의 창과 출입문이 짙은 틀의 새 창으로 바뀌었고, 그 자리의 주황이 걷혔다. 슬래브 끝과 지붕 끝에는 아직 주황이 남아 있다.',
		'같은 건물의 외벽이 밝은 외단열 마감으로 감싸이고 실외기가 걷혔다. 지붕 끝에만 주황이 남아 있다.',
		'같은 건물의 지붕 끝도 고쳐 주황이 모두 걷혔고, 옥상에 태양광 패널과 히트펌프가 놓였다.',
		'고친 건물 한 채. 단열 창호와 외단열, 옥상 단열, 태양광과 히트펌프가 연필로 적혀 있다.'
	];

	let step = $state(0);
	let set = $state<Set>('desk');
	let masks = $state<Record<string, string> | null>(null);

	const pic = $derived(pictures(set));
	const ms = $derived(marks(set));

	$effect(() => {
		const m = matchMedia('(max-width: 720px)');
		const on = () => (set = m.matches ? 'phone' : 'desk');
		on();
		m.addEventListener('change', on);
		return () => m.removeEventListener('change', on);
	});

	// the maps become masks once, for the picture the screen shows
	$effect(() => {
		const p = pictures(set);
		let gone = false;
		const made: string[] = [];
		Promise.all([alpha(p.mask, 0), alpha(p.mask, 1), alpha(p.mask, 2), alpha(p.heat, 0, 1.1), alpha(p.heat, 1, 1.25), alpha(p.heat, 2, 1.25)])
			.then(([win, wall, roof, hwin, hwall, hroof]) => {
				made.push(win, wall, roof, hwin, hwall, hroof);
				if (gone) return;
				masks = { win, wall, roof, hwin, hwall, hroof };
			})
			.catch(() => {});
		return () => {
			gone = true;
			masks = null;
			for (const u of made) URL.revokeObjectURL(u);
		};
	});

	/** A place still to be mended is ringed and named; a mended one says what was done there, once the
	 * building is read again or when its own sheet is the one on top. */
	const ringed = (m: { fix: number; name: string }) => m.name !== '' && step < m.fix;
	const named = (m: { fix: number; name: string; done?: string }) => (step < m.fix ? m.name !== '' : !!m.done && (step === 4 || step === m.fix));

	function key(e: KeyboardEvent) {
		if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
		const next = ({ ArrowDown: step + 1, ArrowRight: step + 1, ArrowUp: step - 1, ArrowLeft: step - 1, Home: 0, End: 4 } as Record<string, number>)[e.key];
		if (next === undefined) return;
		e.preventDefault();
		step = Math.max(0, Math.min(4, next));
		(e.currentTarget as HTMLElement).querySelector<HTMLButtonElement>(`[data-i="${step}"]`)?.focus();
	}
</script>

{#snippet sheets(short: boolean)}
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<ol class="slips" class:short aria-label="한 건물에 차례로 겹치는 다섯 장" onkeydown={key}>
		{#each GR.steps as s, i (s.name)}
			<li class:laid={i <= step} class:top={i === step}>
				<button type="button" data-i={i} aria-current={i === step ? 'step' : undefined} aria-label={short ? `${i + 1}단계 ${labels[i]}, ${s.name}` : undefined} onclick={() => (step = i)}>
					<span class="num">{i + 1}</span>
					{#if short}<span>{labels[i]}</span>{:else}<span class="name">{s.name}</span>{/if}
				</button>
				{#if !short && i === step}<p>{s.text}</p>{/if}
			</li>
		{/each}
	</ol>
{/snippet}

<section class="lay body" aria-label="한 건물에 겹쳐 보는 다섯 단계">
	<div class="frame {set}" role="img" aria-label={SAYS[step]}>
		<div class="plate">
			<img class="base" src={pic.before} alt="" decoding="async" />
			{#if masks}
				<div class="after" class:on={step >= 1} style:background-image="url({pic.after})" style:--m="url({masks.win})"></div>
				<div class="after" class:on={step >= 2} style:background-image="url({pic.after})" style:--m="url({masks.wall})"></div>
				<div class="after" class:on={step >= 3} style:background-image="url({pic.after})" style:--m="url({masks.roof})"></div>
				<div class="heat" class:on={step < 1} style:--m="url({masks.hwin})"></div>
				<div class="heat" class:on={step < 2} style:--m="url({masks.hwall})"></div>
				<div class="heat" class:on={step < 3} style:--m="url({masks.hroof})"></div>
			{/if}
			<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
				{#each ms as m, i (m.key)}
					{#if ringed(m)}
						<path d={ring(m.x, m.y, m.rx, m.ry, i + 1)} pathLength="1" />
					{/if}
				{/each}
			</svg>
			<div class="names" aria-hidden="true">
				{#each ms as m (m.key)}
					{#if named(m)}
						<span class="tag {m.side}" class:done={step >= m.fix} style:left="{m.x}%" style:top="{m.y}%" style:--rx={m.rx} style:--ry={m.ry}>{step < m.fix ? m.name : m.done}</span>
					{/if}
				{/each}
			</div>
		</div>
	</div>
	<div class="side">{@render sheets(false)}</div>
	<div class="below">
		{@render sheets(true)}
		<div class="said" aria-live="polite">
			<h2>{GR.steps[step].name}</h2>
			<p>{GR.steps[step].text}</p>
		</div>
	</div>
</section>

<style>
	.lay {
		display: grid;
		grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
		gap: clamp(24px, 3vw, 48px);
		align-items: start;
	}
	.frame {
		position: relative;
		overflow: hidden;
		aspect-ratio: 4 / 3;
		background: var(--paper-rule);
	}
	/* the picture as a whole, laid so the frame shows the building: the frame crops the wide picture to its right three quarters */
	.plate {
		position: absolute;
		top: 0;
		height: 100%;
		width: 133.333%;
		left: -33.333%;
	}
	.frame.phone {
		aspect-ratio: 4 / 5;
	}
	.frame.phone .plate {
		left: 0;
		width: 100%;
		height: 142.222%;
		top: -36%;
	}
	.base,
	.after,
	.heat,
	svg,
	.names {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.base {
		display: block;
		object-fit: fill;
	}
	.after {
		background-size: 100% 100%;
		-webkit-mask: var(--m) 0 0 / 100% 100% no-repeat;
		mask: var(--m) 0 0 / 100% 100% no-repeat;
		opacity: 0;
		transition: opacity 700ms ease;
	}
	/* where heat leaves: the lamp's colour, strongest where the map is */
	.heat {
		background: #f0761a;
		-webkit-mask: var(--m) 0 0 / 100% 100% no-repeat;
		mask: var(--m) 0 0 / 100% 100% no-repeat;
		mix-blend-mode: hard-light;
		opacity: 0;
		transition: opacity 600ms ease;
	}
	.after.on {
		opacity: 1;
	}
	.heat.on {
		opacity: 0.95;
	}
	svg {
		overflow: visible;
	}
	svg path {
		fill: none;
		stroke: #262b31;
		stroke-opacity: 0.86;
		stroke-width: 1.6px;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
		stroke-dasharray: 1 1;
		stroke-dashoffset: 1;
		animation: draw 700ms cubic-bezier(0.4, 0.1, 0.2, 1) forwards;
	}
	@keyframes draw {
		to {
			stroke-dashoffset: 0;
		}
	}
	.names {
		pointer-events: none;
		container-type: size;
	}
	.tag {
		position: absolute;
		padding: 1px 7px 2px;
		font-size: 13px;
		font-weight: var(--fw-ui);
		line-height: 1.35;
		white-space: nowrap;
		color: var(--paper-ink);
		background: rgb(246 244 239 / 0.92);
		animation: show 300ms ease both;
	}
	.tag.done {
		color: var(--lamp-deep);
	}
	/* a name stands just outside its ring */
	.tag.t {
		transform: translate(-50%, calc(-100% - var(--ry) * 1cqh - 4px));
	}
	.tag.b {
		transform: translate(-50%, calc(var(--ry) * 1cqh + 4px));
	}
	.tag.r {
		transform: translate(calc(var(--rx) * 1cqw + 6px), -50%);
	}
	.tag.l {
		transform: translate(calc(-100% - var(--rx) * 1cqw - 6px), -50%);
	}
	@keyframes show {
		from {
			opacity: 0;
		}
	}

	/* the stack of sheets beside the picture */
	.slips {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.slips:not(.short) li {
		background: rgb(255 255 255 / 0.2);
		border: 1px solid var(--paper-rule);
		transition: background-color 300ms ease;
	}
	.slips:not(.short) li + li {
		margin-top: -1px;
	}
	.slips:not(.short) li.laid {
		background: rgb(255 255 255 / 0.5);
	}
	.slips:not(.short) li.top {
		border-color: var(--paper-ink-3);
		position: relative;
	}
	.slips button {
		display: flex;
		align-items: baseline;
		gap: 14px;
		width: 100%;
		min-height: 56px;
		padding: 14px 20px;
		border: 0;
		background: none;
		font: inherit;
		text-align: left;
		color: var(--paper-ink-3);
		cursor: pointer;
	}
	.slips .name {
		font-size: 18px;
		letter-spacing: -0.01em;
	}
	.slips li.laid button {
		color: var(--paper-ink);
	}
	.slips button:hover .name {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}
	.slips li.top button {
		color: var(--lamp-deep);
	}
	.slips .num {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		min-width: 1em;
	}
	.slips:not(.short) p {
		padding: 0 20px 20px calc(20px + 1em + 14px);
		color: var(--paper-ink-2);
	}
	.below {
		display: none;
	}

	@media (max-width: 720px) {
		.lay {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
		.frame {
			margin: 0 calc(-1 * var(--pad));
		}
		.side {
			display: none;
		}
		.below {
			display: block;
		}
		.slips.short {
			display: grid;
			grid-template-columns: repeat(5, minmax(0, 1fr));
			border-bottom: 1px solid var(--paper-rule);
		}
		.slips.short button {
			flex-direction: column;
			align-items: center;
			gap: 0;
			padding: 8px 0;
			min-height: 56px;
			font-size: 13px;
			line-height: 1.4;
			position: relative;
		}
		.slips.short li.top button::after {
			content: '';
			position: absolute;
			inset: auto 0 -1px;
			height: 2px;
			background: var(--lamp-deep);
		}
		.said {
			padding-top: 18px;
			min-height: 7.5em;
		}
		.said h2 {
			font-size: 20px;
		}
		.said p {
			margin-top: 6px;
			color: var(--paper-ink-2);
		}
		.tag {
			font-size: 12px;
			padding: 0 5px 1px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.after,
		.heat,
		.slips li {
			transition: none;
		}
		svg path,
		.tag {
			animation: none;
			stroke-dashoffset: 0;
		}
	}
</style>

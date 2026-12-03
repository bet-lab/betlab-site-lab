<script lang="ts">
	// Exergy reading: the lens colours the plant by heat quality, and one clean band below states
	// it: it leaves the source deep and warm, loses a share at each step (the share peels off and
	// fades), and ends grey and wide-spread. A hairline drops from the lens to the band, so the
	// band reads where the lens is.
	import Overlay from '../Overlay.svelte';
	import LensTag from '../LensTag.svelte';
	import { smooth } from '../geom.js';
	import type { View } from '../types.js';

	let { view }: { view: View } = $props();

	// steps along the band (fraction of its length) and the useful share left after each
	const steps = [0.27, 0.5, 0.73];
	const left = [1, 0.8, 0.63, 0.5];
	const uid = `q${Math.random().toString(36).slice(2, 7)}`;

	const T = $derived(view.T);
	const m = $derived(view.mobile);
	const reveal = $derived(smooth(-0.4, 0.62, T));

	const box = $derived.by(() => {
		const g = m ? 16 : 48;
		const x0 = g;
		const x1 = m ? view.w - g : Math.round(view.w * 0.62);
		const top = Math.round(m ? view.h * 0.42 : view.h * 0.78);
		const thick = m ? 40 : 58;
		return { x0, x1, top, thick, len: x1 - x0 };
	});

	/** useful share left at band fraction f, eased at each step */
	const share = (f: number) => {
		let s = left[0];
		steps.forEach((st, i) => {
			s -= (left[i] - left[i + 1]) * smooth(st - 0.035, st + 0.035, f);
		});
		return s;
	};

	const geo = $derived.by(() => {
		const { x0, top, thick, len } = box;
		const N = 160;
		const xs = Array.from({ length: N + 1 }, (_, i) => i / N);
		const bottom = xs.map((f) => `L${x0 + f * len} ${top + thick * share(f)}`).reverse().join('');
		const band = `M${x0} ${top}H${x0 + len}${bottom}Z`;
		const branches = steps.map((st, i) => {
			const bw = thick * (left[i] - left[i + 1]);
			const yb = top + thick * left[i] - bw / 2;
			const xs0 = x0 + (st - 0.06) * len;
			const xp = x0 + (st + 0.01) * len;
			const drop = m ? 52 : 92;
			return {
				d: `M${xs0} ${yb}H${xp - 18}C${xp + 6} ${yb} ${xp + 14} ${yb + 14} ${xp + 14} ${yb + drop}`,
				bw,
				x: xp + 14,
				y: yb + drop,
				y0: yb,
				lost: Math.round((left[i] - left[i + 1]) * 100),
				at: st
			};
		});
		return { band, branches };
	});

	const lens = $derived(view.lenses[0]);
	const probe = $derived.by(() => {
		if (!lens || lens.open < 0.2) return null;
		const f = (lens.x - box.x0) / box.len;
		if (f < 0.14 || f > 0.76 || f > reveal + 0.02) return null;
		return { x: lens.x, f, s: share(f) };
	});
</script>

<Overlay {view}>
	{#snippet outside()}
		<defs>
			<linearGradient id="{uid}-q" gradientUnits="userSpaceOnUse" x1={box.x0} x2={box.x1} y1="0" y2="0">
				<stop offset="0" stop-color="#cf3a1e" />
				<stop offset="0.3" stop-color="#e5843a" />
				<stop offset="0.62" stop-color="#bba58a" />
				<stop offset="1" stop-color="#7c7b76" />
			</linearGradient>
			{#each geo.branches as b, i (i)}
				<linearGradient id="{uid}-b{i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={b.y0} y2={b.y}>
					<stop offset="0" stop-color="#a39d93" stop-opacity="1" />
					<stop offset="0.55" stop-color="#8a857c" stop-opacity="0.75" />
					<stop offset="1" stop-color="#8a857c" stop-opacity="0" />
				</linearGradient>
			{/each}
			<linearGradient id="{uid}-s" x1="0" x2="0" y1="0" y2="1">
				<stop offset="0" stop-color="#090a0b" stop-opacity="0" />
				<stop offset="0.45" stop-color="#090a0b" stop-opacity="0.72" />
				<stop offset="1" stop-color="#090a0b" stop-opacity="0.9" />
			</linearGradient>
			<clipPath id="{uid}-r">
				<rect x={box.x0 - 2} y={box.top - 40} width={box.len * reveal + 4} height={box.thick + 200} />
			</clipPath>
		</defs>
		<rect class="seat" x="0" y={box.top - 90} width={view.w} height={view.h - box.top + 90} fill="url(#{uid}-s)" />
		<g clip-path="url(#{uid}-r)">
			{#each geo.branches as b, i (i)}
				<path class="branch" d={b.d} stroke="url(#{uid}-b{i})" stroke-width={b.bw} />
			{/each}
			<path d={geo.band} fill="url(#{uid}-q)" />
			<path class="crest" d="M{box.x0} {box.top + 0.5}H{box.x1}" />
		</g>
		<g class="labels">
			<text x={box.x0} y={box.top - 12} style:opacity={smooth(-0.4, -0.2, T)}>heat at the source · 100</text>
			{#each geo.branches as b, i (i)}
				<text
					class="dim"
					x={b.x + 8}
					y={b.y - 6}
					style:opacity={smooth(b.at - 0.02, b.at + 0.08, reveal)}>−{b.lost}</text
				>
			{/each}
			<text class="dim" x={box.x0} y={box.top + box.thick + 20} style:opacity={smooth(0.1, 0.3, reveal)}
				>destroyed at each step</text
			>
			<text
				x={box.x1}
				y={box.top - 12}
				text-anchor="end"
				style:opacity={smooth(0.92, 1, reveal)}>low-grade heat · {Math.round(left[3] * 100)}</text
			>
			<text class="dim" x={box.x1} y={box.top + box.thick * left[3] + 20} text-anchor="end" style:opacity={smooth(0.92, 1, reveal)}
				>exergy, illustrative</text
			>
		</g>
		{#if probe && lens}
			{@const y0 = lens.y + lens.r * lens.open + 4}
			{@const yb = box.top - 26}
			{#if yb > y0 + 8}
				<path class="probe" d="M{probe.x} {y0}V{box.top + box.thick * probe.s}" />
				<circle class="probe-dot" cx={probe.x} cy={box.top} r="2.5" />
				{#if !m}
					<text class="probe-t" x={probe.x + 8} y={yb + 4}>{Math.round(probe.s * 100)} left</text>
				{/if}
			{/if}
		{/if}
		{#if lens}
			<LensTag
				{lens}
				w={view.w}
				prefer="left"
				lines={['HEAT QUALITY', 'warm: can still do work', 'grey: little left · illustrative']}
			/>
		{/if}
	{/snippet}
</Overlay>

<style>
	.branch {
		fill: none;
	}
	.crest {
		stroke: rgba(255, 236, 214, 0.55);
		stroke-width: 1;
	}
	.labels text,
	.probe-t {
		font: 400 11px/1 var(--mono);
		letter-spacing: 0.03em;
		fill: rgba(242, 240, 235, 0.92);
	}
	.labels text.dim {
		fill: rgba(242, 240, 235, 0.66);
	}
	.probe {
		stroke: rgba(242, 240, 235, 0.6);
		stroke-width: 1;
		stroke-dasharray: 2 3;
	}
	.probe-dot {
		fill: #f4f2ee;
	}
	.probe-t {
		paint-order: stroke;
		stroke: rgba(8, 9, 10, 0.55);
		stroke-width: 3px;
	}
</style>

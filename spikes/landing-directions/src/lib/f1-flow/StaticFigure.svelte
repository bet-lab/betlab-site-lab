<script lang="ts">
	// Reduced-motion figure: the same scene geometry drawn once as still streamlines (whole paths,
	// a subset of lines) with every annotation shown. Built at a nominal size and scaled to fit.
	import { rng } from './geom.js';
	import Marks from './Marks.svelte';
	import type { BuildCtx, Scene } from './types.js';

	let {
		build,
		label,
		mobile = false
	}: { build: (ctx: BuildCtx) => Scene; label: string; mobile?: boolean } = $props();

	const W = $derived(mobile ? 390 : 820);
	const H = $derived(mobile ? 420 : 520);
	const scene = $derived.by(() => {
		const F = mobile ? { x: 22, y: 40, w: W - 44, h: H - 100 } : { x: 60, y: 46, w: W - 110, h: H - 110 };
		return build({ L: 300, M: 40, W, H, F, mobile, rng: rng(7) });
	});

	const pal = (c: number) => {
		const cool = [120, 163, 219];
		const sil = [204, 209, 214];
		const emb = [255, 153, 92];
		const [a, b, t] = c < 0.5 ? [cool, sil, c * 2] : [sil, emb, (c - 0.5) * 2];
		return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
	};

	type Seg = { d: string; stroke: string; o: number };
	const segs = $derived.by(() => {
		const s = scene;
		const out: Seg[] = [];
		const useAlt = !!(s.alt && s.altGate);
		for (let i = 0; i < s.L; i++) {
			const g = s.gate ? s.gate(s.group[i], 1) : 1;
			const a = s.alpha[i] * g;
			if (a < 0.02) continue;
			const x = useAlt && s.altGate ? s.altGate(s.group[i], 1) : 0;
			const P = x > 0.5 && s.alt ? s.alt : s.pts;
			const C = x > 0.5 && s.altCol ? s.altCol : s.col;
			const chunks = 4;
			const per = (s.M - 1) / chunks;
			for (let c = 0; c < chunks; c++) {
				const k0 = Math.round(c * per);
				const k1 = Math.round((c + 1) * per);
				let d = '';
				for (let k = k0; k <= k1; k++) {
					const j = i * s.M + k;
					d += `${k === k0 ? 'M' : 'L'}${P[j * 2].toFixed(1)} ${P[j * 2 + 1].toFixed(1)}`;
				}
				out.push({ d, stroke: pal(C[i * s.M + Math.round((k0 + k1) / 2)]), o: Math.min(0.6, a * 0.55) });
			}
		}
		return out;
	});
</script>

<figure class="still">
	<svg viewBox="0 0 {W} {H}" role="img" aria-label={label}>
		<g class="lines">
			{#each segs as s, i (i)}
				<path d={s.d} stroke={s.stroke} stroke-opacity={s.o} />
			{/each}
		</g>
		<g class="marks"><Marks marks={scene.marks} /></g>
	</svg>
</figure>

<style>
	.still {
		margin: 0;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.lines path {
		fill: none;
		stroke-width: 0.8;
	}
</style>

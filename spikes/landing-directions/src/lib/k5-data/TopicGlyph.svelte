<script lang="ts">
	// A topic's shape from the stage, shrunk to a dot icon: distribution (probabilistic), fan (ML),
	// building + pipe (network), coloured flow (exergy). Used on paper plates and in the key.
	import type { TopicId } from '#lib/content.js';

	let { topic, tone = 'light', size = 56 }: { topic: TopicId; tone?: 'light' | 'dark'; size?: number } = $props();

	type Dot = { x: number; y: number; c: string; r?: number };
	const ink = $derived(tone === 'light' ? '#0d0f10' : '#ece8dc');

	function dots(id: TopicId, base: string): Dot[] {
		const out: Dot[] = [];
		if (id === 'probabilistic') {
			for (let b = 0; b < 15; b++) {
				const z = (b - 7) / 2.6;
				const h = Math.round(9 * Math.exp(-0.5 * z * z));
				for (let k = 0; k < h; k++)
					out.push({ x: 4 + b * 4, y: 36 - k * 3.6, c: Math.abs(b - 7) > 4 ? '#ff5a2a' : Math.abs(b - 7) > 2 ? '#e09a00' : base });
			}
		} else if (id === 'ml') {
			for (let i = 0; i < 9; i++) out.push({ x: 3 + i * 3, y: 22 + Math.sin(i * 0.9) * 3, c: base });
			for (let i = 0; i < 9; i++)
				for (let j = -2; j <= 2; j++) {
					const t = i / 8;
					out.push({ x: 30 + i * 3.6, y: 22 + Math.sin(t * 3) * 2 + j * (1 + t * 3.4), c: j === 0 ? base : '#e09a00' });
				}
		} else if (id === 'network') {
			// Three buildings as window grids on a ground line, a plant feeding them through a pipe.
			const block = (x0: number, cols: number, rows: number) => {
				for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) out.push({ x: x0 + c * 3.6, y: 26 - r * 3.6, c: base, r: 1.15 });
			};
			block(18, 3, 4);
			block(32, 2, 6);
			block(44, 4, 3);
			for (let x = 2; x <= 62; x += 2.4) out.push({ x, y: 30.5, c: base, r: 0.7 });
			for (let x = 8; x <= 52; x += 3) out.push({ x, y: 36, c: '#5d6b82', r: 1.1 });
			out.push({ x: 6, y: 36, c: '#ff5a2a', r: 2.6 });
			for (const x of [22, 34, 49]) for (let y = 31.5; y < 36; y += 2) out.push({ x, y, c: '#5d6b82', r: 0.8 });
		} else {
			for (let i = 0; i < 18; i++) {
				const t = i / 17;
				const col = t < 0.33 ? '#ff5a2a' : t < 0.66 ? '#e09a00' : '#5d6b82';
				for (let j = -1; j <= 1; j++) out.push({ x: 3 + i * 3.4, y: 20 + Math.sin(t * 5) * 6 + j * (4.5 - t * 2.5), c: col });
			}
		}
		return out;
	}
	const list = $derived(dots(topic, ink));
</script>

<svg class="glyph" width={size} height={size * 0.66} viewBox="0 0 64 42" aria-hidden="true">
	{#each list as d, i (i)}
		<circle cx={d.x} cy={d.y} r={d.r ?? 1.35} fill={d.c} />
	{/each}
</svg>

<style>
	.glyph {
		display: block;
		flex: none;
	}
</style>

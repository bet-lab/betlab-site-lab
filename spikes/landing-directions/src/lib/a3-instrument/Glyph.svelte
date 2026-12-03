<script module lang="ts">
	export type GlyphKind = 'network' | 'probabilistic' | 'ml' | 'exergy' | 'loop' | 'wave' | 'band' | 'ladder' | 'flat';
</script>

<script lang="ts">
	// Small luminous line glyphs for the lower panels, in the stage's language: crisp 1.25px
	// strokes with a faint halo, drawn on when `on` becomes true. Decorative (aria-hidden).
	let { kind, on = true, tone = 'line' }: { kind: GlyphKind; on?: boolean; tone?: 'line' | 'heat' | 'muted' } = $props();

	const W = 240,
		H = 120;
	const gauss = (x: number, m: number, s: number) => Math.exp(-0.5 * ((x - m) / s) ** 2);
	const path = (f: (u: number) => number, n = 80, x0 = 16, x1 = 224) =>
		Array.from({ length: n + 1 }, (_, i) => {
			const u = i / n;
			return `${i ? 'L' : 'M'}${(x0 + (x1 - x0) * u).toFixed(1)} ${f(u).toFixed(1)}`;
		}).join(' ');

	function shapes(k: GlyphKind): { d: string; cls?: string }[] {
		switch (k) {
			case 'network':
				return [
					{ d: 'M20 66 H220', cls: 'heat' },
					{ d: 'M20 76 H220', cls: 'cold' },
					{ d: 'M60 66 V30 M120 66 V22 M180 66 V36', cls: 'heat' },
					{ d: 'M52 30 h16 v-14 h-16 z M110 22 h20 v-12 h-20 z M172 36 h16 v-12 h-16 z' },
					{ d: 'M200 76 V104 M208 76 V104', cls: 'cold' }
				];
			case 'probabilistic':
				return [
					{ d: 'M16 100 H224' },
					{ d: path((u) => 100 - 78 * gauss(u, 0.5, 0.14)) },
					{ d: path((u) => 100 - 52 * gauss(u, 0.42, 0.2), 80), cls: 'cold' },
					{ d: 'M120 100 V22', cls: 'heat' },
					{ d: 'M83 100 v8 M157 100 v8', cls: 'heat' }
				];
			case 'ml':
				return [
					{ d: 'M24 24 Q90 10 120 60 M24 60 Q80 50 120 60 M24 96 Q90 110 120 60', cls: 'cold' },
					{ d: 'M120 60 Q170 20 214 52', cls: 'heat' },
					{ d: 'M14 20 h20 v10 h-20 z M14 55 h20 v10 h-20 z M14 91 h20 v10 h-20 z' },
					{ d: 'M112 52 h16 v16 h-16 z' },
					{ d: 'M204 52 h20 v50 h-20 z', cls: 'heat' }
				];
			case 'exergy':
				return [
					{ d: 'M16 30 C90 30 110 44 224 48', cls: 'heat' },
					{ d: 'M16 84 C60 84 70 86 84 86 C96 86 98 100 98 112' },
					{ d: 'M84 74 C120 72 140 70 224 66', cls: 'cold' },
					{ d: 'M150 70 C164 70 168 84 168 112' }
				];
			case 'loop':
				return [
					{ d: 'M40 92 L70 30 H190 L200 92 Z' },
					{ d: 'M70 30 L60 92 M190 30 L170 92', cls: 'cold' },
					{ d: 'M40 92 H200', cls: 'heat' }
				];
			case 'wave':
				return [
					{ d: 'M16 100 H224' },
					{ d: path((u) => 60 - 28 * Math.sin(u * Math.PI * 4) * (0.6 + 0.4 * Math.sin(u * 3))), cls: 'cold' },
					{ d: path((u) => 60 - 28 * Math.sin(u * Math.PI * 4 + 0.4) * (0.6 + 0.4 * Math.sin(u * 3 + 0.3)), 80, 150, 224), cls: 'heat' }
				];
			case 'band':
				return [
					{ d: 'M16 24 C100 24 140 44 224 50', cls: 'heat' },
					{ d: 'M16 96 C100 96 140 76 224 70', cls: 'cold' },
					{ d: 'M16 60 C100 60 140 60 224 60' }
				];
			case 'ladder':
				return [
					{ d: 'M40 16 V104 M200 16 V104' },
					{ d: 'M40 30 H200 M40 52 H200 M40 74 H200 M40 96 H200' },
					{ d: 'M108 38 l8 8 l16 -16 M108 60 l8 8 l16 -16 M108 82 l8 8 l16 -16', cls: 'heat' }
				];
			case 'flat':
				return [{ d: 'M16 60 H224', cls: 'dash' }];
		}
	}
	const list = $derived(shapes(kind));
	// Draw on a frame after `on` turns true, so a freshly mounted glyph animates too.
	let shown = $state(false);
	$effect(() => {
		if (!on) {
			shown = false;
			return;
		}
		let r2 = 0;
		const r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(() => (shown = true))));
		return () => {
			cancelAnimationFrame(r1);
			cancelAnimationFrame(r2);
		};
	});
</script>

<svg class="glyph tone-{tone}" class:on={shown} viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">
	{#each list as s, i (i)}
		<path class="halo {s.cls ?? ''}" d={s.d} pathLength="1" style:--i={i} />
		<path class="core {s.cls ?? ''}" d={s.d} pathLength="1" style:--i={i} />
	{/each}
</svg>

<style>
	.glyph {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	path {
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 1.1s cubic-bezier(0.22, 0.61, 0.36, 1);
		transition-delay: calc(var(--i) * 90ms);
	}
	.on path {
		stroke-dashoffset: 0;
	}
	.core {
		stroke: #a9c4ff;
		stroke-width: 1.25;
		vector-effect: non-scaling-stroke;
	}
	.halo {
		stroke: #a9c4ff;
		stroke-width: 6;
		opacity: 0.12;
		vector-effect: non-scaling-stroke;
	}
	.heat {
		stroke: #ffb547;
	}
	.cold {
		stroke: #6f9bff;
	}
	.tone-muted .core,
	.tone-muted .halo {
		stroke: #7d878e;
	}
	.dash.core {
		stroke: #7d878e;
		stroke-dasharray: 0.02 0.015;
		stroke-dashoffset: 0;
	}
	.dash.halo {
		opacity: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		path {
			transition: none;
		}
	}
</style>

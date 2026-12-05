<script lang="ts">
	// Renewable energy networks — drawn on a pumping hall the camera drifts through. The two pipe rows
	// are point-tracked, so the supply and return lines stay on the pipes as the camera moves. With
	// scroll: the supply line draws from the front of the hall to the back, then the return line, then
	// a rung at each pump joins them (a network, not two lines), small signals start running, three
	// labels type in, and the scene's readout (rendered by the page) draws itself. All values illustrative.
	import Leader from './Leader.svelte';
	import { pipeTracks, TRACK_STEP, type Track } from './track.js';
	import { along, clamp01, pts, seg, type Frame } from './motion.js';

	let { f, w, h }: { f: Frame; w: number; h: number } = $props();

	const LOOP = 10;
	const DISSOLVE = 1;

	function at(track: Track, time: number): [number, number] {
		const g = (tt: number) => {
			const x = Math.min(track.length - 1.001, Math.max(0, tt / TRACK_STEP));
			const i = Math.floor(x);
			const k = x - i;
			return [
				track[i][0] + (track[i + 1][0] - track[i][0]) * k,
				track[i][1] + (track[i + 1][1] - track[i][1]) * k
			] as const;
		};
		const a = g(time);
		// Through the closing dissolve the picture crossfades back to the head: ease the anchors home.
		const k = clamp01((time - (LOOP - DISSOLVE)) / DISSOLVE);
		if (k <= 0) return [a[0] * w, a[1] * h];
		const b = track[0];
		return [(a[0] + (b[0] - a[0]) * k) * w, (a[1] + (b[1] - a[1]) * k) * h];
	}

	const P = $derived(pipeTracks.map((tr) => at(tr, f.t)));
	/** Supply: from the second elbow to the back of the hall (the front one stays clear of the
	 *  caption), extended a little toward the far wall. */
	const supply = $derived.by(() => {
		const s = P.slice(1, 5);
		const a = s[2];
		const b = s[3];
		return [...s, [b[0] + (b[0] - a[0]) * 1.4, b[1] + (b[1] - a[1]) * 1.4] as [number, number]];
	});
	const ret = $derived.by(() => {
		const r = P.slice(6, 9);
		const a = r[1];
		const b = r[2];
		return [...r, [b[0] + (b[0] - a[0]) * 1.6, b[1] + (b[1] - a[1]) * 1.6] as [number, number]];
	});
	const rungs = $derived([
		[P[2], P[7]],
		[P[3], P[8]],
		[P[1], P[6]]
	]);

	const dSupply = $derived(seg(f.p, 0.04, 0.3));
	const dReturn = $derived(seg(f.p, 0.14, 0.38));
	const dRung = (i: number) => seg(f.p, 0.32 + i * 0.06, 0.44 + i * 0.06);
	const live = $derived(seg(f.p, 0.42, 0.52));
	const tL = (i: number) => clamp01((f.p - (0.46 + i * 0.07)) / 0.18);

	// Signals: three running out along supply, two coming back along return.
	const sigS = $derived([0, 1, 2].map((k) => along(supply, (f.clock * 0.16 + k / 3) % 1)));
	const sigR = $derived([0, 1].map((k) => along(ret, 1 - ((f.clock * 0.12 + k / 2) % 1))));

	const frac = (q: readonly [number, number]) => [q[0] / w, q[1] / h] as const;

</script>

<svg class="ov" viewBox="0 0 {w} {h}" preserveAspectRatio="none" aria-hidden="true">
	<polyline class="line supply" points={pts(supply)} pathLength="1" style:stroke-dashoffset={1 - dSupply} />
	<polyline class="line ret" points={pts(ret)} pathLength="1" style:stroke-dashoffset={1 - dReturn} />
	{#each rungs as [a, b], i (i)}
		<line
			class="rung"
			x1={a[0]}
			y1={a[1]}
			x2={a[0] + (b[0] - a[0]) * dRung(i)}
			y2={a[1] + (b[1] - a[1]) * dRung(i)}
		/>
		<circle class="node" cx={a[0]} cy={a[1]} r={3.2 * dRung(i)} />
		<circle class="node" cx={b[0]} cy={b[1]} r={3.2 * clamp01(dRung(i) * 2 - 1)} />
	{/each}
	{#each sigS as q, i (i)}
		<circle class="sig" cx={q[0]} cy={q[1]} r="2.6" style:opacity={live} />
	{/each}
	{#each sigR as q, i (i)}
		<circle class="sig ret" cx={q[0]} cy={q[1]} r="2.2" style:opacity={live * 0.85} />
	{/each}
</svg>

<div class="desk">
	<Leader
		x={frac(P[2])[0]}
		y={frac(P[2])[1]}
		dir="up-left"
		run={64}
		rise={40}
		name="Supply line"
		value="55 °C · 12.4 kg/s"
		t={tL(0)}
	/>
</div>
<Leader
	x={frac(P[7])[0]}
	y={frac(P[7])[1]}
	dir="up-right"
	run={52}
	rise={74}
	name="Return line"
	value="38 °C"
	t={tL(1)}
/>
<div class="desk">
	<Leader
		x={frac(P[6])[0]}
		y={frac(P[6])[1]}
		dir="down-right"
		run={60}
		rise={40}
		name="Pump 03 · controlled"
		value="Speed set to 41 %"
		t={tL(2)}
	/>
</div>


<style>
	.ov {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.line {
		fill: none;
		stroke: #fff;
		stroke-width: 1.25;
		stroke-linejoin: round;
		stroke-linecap: round;
		stroke-dasharray: 1;
		filter: drop-shadow(0 0 3px rgba(0, 0, 0, 0.7));
	}
	.line.ret {
		stroke: rgba(255, 255, 255, 0.82);
		stroke-width: 1;
	}
	.rung {
		stroke: rgba(255, 255, 255, 0.7);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}
	.node {
		fill: #0e0f11;
		stroke: #fff;
		stroke-width: 1;
	}
	.sig {
		fill: #fff;
		filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.8));
	}
	.sig.ret {
		fill: rgba(255, 255, 255, 0.85);
	}

	@media (max-width: 700px) {
		.desk {
			display: none;
		}
	}
</style>

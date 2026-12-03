<script lang="ts">
	// Zone 02 — probabilistic forecasting drawn as a section: a ground section with a borehole,
	// a stack of posterior curves cut like contour sections, and a forecast fan whose spread is
	// shown by section cuts A–A and B–B. All shapes illustrative.
	import { zones } from './geo.js';

	let {
		ink = false,
		on = false,
		dim = false,
		p = 'k4'
	}: { ink?: boolean; on?: boolean; dim?: boolean; p?: string } = $props();
	const z = zones.probabilistic;

	const wave = (y0: number, amp: number, ph: number) => {
		let d = `M 60 ${y0}`;
		for (let x = 60; x <= 2060; x += 40) {
			d += ` L ${x} ${(y0 + amp * Math.sin(x / 170 + ph) + amp * 0.4 * Math.sin(x / 61 + ph * 2)).toFixed(1)}`;
		}
		return d;
	};
	const layer1 = wave(830, 14, 0.4);
	const layer2 = wave(970, 18, 2.1);
	const band = (top: string, bottom: string) => {
		// close the area between two wavy lines
		const b = bottom
			.slice(2)
			.split(' L ')
			.map((s) => s.trim())
			.reverse()
			.join(' L ');
		return `${top} L ${b} Z`;
	};

	// stacked posterior curves (back to front): spread narrows towards the front
	const ridge = Array.from({ length: 7 }, (_, k) => {
		const base = 640 - (6 - k) * 52;
		const ox = 110 + (6 - k) * 36;
		const sig = 70 + (6 - k) * 26;
		const mu = 360 + Math.sin(k * 1.3) * 24;
		const hgt = 120 + k * 14;
		let d = `M ${ox} ${base}`;
		for (let x = 0; x <= 720; x += 12) {
			const g = Math.exp(-((x - mu) ** 2) / (2 * sig * sig));
			const g2 = 0.35 * Math.exp(-((x - mu - 170) ** 2) / (2 * (sig * 0.8) ** 2));
			d += ` L ${ox + x} ${(base - hgt * (g + g2 * (1 - k / 7))).toFixed(1)}`;
		}
		return { d: d + ` L ${ox + 720} ${base}`, k };
	});

	// forecast fan
	const x0 = 1420;
	const x1 = 2040;
	const hist: string[] = [];
	for (let x = 980; x <= x0; x += 10) {
		const y = 360 + 36 * Math.sin(x / 47) + 22 * Math.sin(x / 19 + 1) + 10 * Math.sin(x / 7);
		hist.push(`${x} ${y.toFixed(1)}`);
	}
	const y0 = 360 + 36 * Math.sin(x0 / 47) + 22 * Math.sin(x0 / 19 + 1) + 10 * Math.sin(x0 / 7);
	const med = (x: number) => y0 + (x - x0) * 0.05 - 34 * Math.sin((x - x0) / 160);
	const half = (x: number, k: number) => k * Math.pow((x - x0) / (x1 - x0), 0.75);
	const area = (k: number) => {
		const up: string[] = [];
		const dn: string[] = [];
		for (let x = x0; x <= x1; x += 10) {
			up.push(`${x} ${(med(x) - half(x, k)).toFixed(1)}`);
			dn.unshift(`${x} ${(med(x) + half(x, k)).toFixed(1)}`);
		}
		return `M ${up.join(' L ')} L ${dn.join(' L ')} Z`;
	};
	const medPath = (() => {
		const a: string[] = [];
		for (let x = x0; x <= x1; x += 10) a.push(`${x} ${med(x).toFixed(1)}`);
		return `M ${a.join(' L ')}`;
	})();
	const cuts = [
		{ x: 1560, l: 'A' },
		{ x: 1880, l: 'B' }
	].map((c) => {
		const sp = half(c.x, 250);
		const m = med(c.x);
		let d = `M ${c.x} ${m - sp - 20}`;
		for (let y = -sp - 20; y <= sp + 20; y += 8) {
			const g = Math.exp(-(y * y) / (2 * (sp / 2.2) ** 2));
			d += ` L ${(c.x + 8 + g * 90).toFixed(1)} ${(m + y).toFixed(1)}`;
		}
		return { ...c, m, sp, d: d + ` L ${c.x} ${m + sp + 20}` };
	});
</script>

<g class="zone" class:ink class:on class:dim transform="translate({z.x} {z.y})">
	<path class="t dr" pathLength="1" d="M -50 380 H 100" style="--i:0" />

	<!-- ground section -->
	<path class="f" d={band(wave(720, 0, 0), layer1)} fill="url(#{p}-hatch)" style="--i:2" />
	<path class="f" d={band(layer1, layer2)} fill="url(#{p}-dots)" style="--i:3" />
	<path class="f" d={band(layer2, wave(1140, 0, 0))} fill="url(#{p}-cross)" style="--i:4" />
	<path class="k dr" pathLength="1" d="M 60 720 H 2060" style="--i:1" />
	<path class="m dr" pathLength="1" d={layer1} style="--i:2" />
	<path class="m dr" pathLength="1" d={layer2} style="--i:3" />
	<path class="t dr" pathLength="1" d="M 60 1140 H 2060" style="--i:4" />
	{#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as i (i)}
		<path class="t" d="M {80 + i * 180} 720 l -24 22 M {92 + i * 180} 720 l -24 22" />
	{/each}
	<!-- borehole with U-tube -->
	<rect class="field-fill m dr" pathLength="1" x="318" y="690" width="26" height="440" style="--i:3" />
	<path class="t dr" pathLength="1" d="M 326 700 V 1110 Q 331 1122 336 1110 V 700" style="--i:5" />
	{#each [780, 860, 940, 1020, 1100] as ty, i (ty)}
		<path class="m" d="M 344 {ty} h 30" />
		<circle class="m dr" pathLength="1" cx="384" cy={ty} r="8" style="--i:{6 + i}" />
	{/each}

	<!-- posterior stack, cut like contour sections -->
	{#each ridge as r (r.k)}
		<path class="field-fill m dr" pathLength="1" d={r.d} style="--i:{2 + (6 - r.k)}" />
	{/each}
	<path class="t dr dash" pathLength="1" d="M 470 120 V 660" style="--i:9" />

	<!-- forecast fan -->
	<path class="f" d={area(250)} fill="url(#{p}-dots)" style="--i:6" />
	<path class="f" d={area(165)} fill="url(#{p}-hatch-wide)" style="--i:7" />
	<path class="f" d={area(80)} fill="url(#{p}-hatch)" style="--i:8" />
	<path class="t dr dash" pathLength="1" d={area(250)} style="--i:6" />
	<path class="m dr" pathLength="1" d={area(165)} style="--i:7" />
	<path class="m dr" pathLength="1" d={area(80)} style="--i:8" />
	<path class="k dr" pathLength="1" d="M {hist.join(' L ')}" style="--i:4" />
	<path class="k dr" pathLength="1" d={medPath} style="--i:9" />
	<circle class="pinline dr" pathLength="1" cx={x0} cy={y0} r="10" style="--i:9" />
	<path class="t dr" pathLength="1" d="M {x0} 110 V 640" style="--i:5" />

	{#each cuts as c, i (c.l)}
		{@const top = c.m - c.sp - 70}
		{@const bot = c.m + c.sp + 70}
		<path class="m dr dash-long" pathLength="1" d="M {c.x} {top} V {bot}" style="--i:{10 + i}" />
		<path class="field-fill m dr" pathLength="1" d={c.d} style="--i:{11 + i}" />
		{#each [top, bot] as yy (yy)}
			<circle class="m" cx={c.x} cy={yy} r="22" />
			<text class="lbl" x={c.x} y={yy + 8} text-anchor="middle">{c.l}</text>
			<path class="solid-line" d="M {c.x - 22} {yy} l -26 -12 v 24 Z" />
		{/each}
	{/each}

	{#if ink}
		<path class="flow slow" d="M 331 1110 V 700" />
	{/if}
</g>

<script lang="ts">
	// The bottom band of the sheet: equipment schedule (software), project parcels (placeholder),
	// drawing register (papers), and the people and join cells drawn as plan symbols.
	import { papers, software } from '#lib/content.js';
	import { band, zoneMeta } from './geo.js';

	let {
		ink = false,
		sched = false,
		reg = false,
		active = -1,
		dimSched = false,
		dimReg = false,
		p = 'k4'
	}: {
		ink?: boolean;
		sched?: boolean;
		reg?: boolean;
		active?: number;
		dimSched?: boolean;
		dimReg?: boolean;
		p?: string;
	} = $props();

	const S = band.software;
	const P = band.projects;
	const R = band.register;
	const PE = band.people;
	const J = band.join;
	const cellW = S.w / 4;
	const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
	const rowH = 31;
	const cols = { no: 20, title: 120, venue: 870, year: 1250, zone: 1350 };

	/** a different little circuit plate per software cell (decorative, not a description) */
	const plate = (k: number, cx: number, cy: number) => {
		const s = 46 + k * 6;
		let d = `M ${cx - s / 2} ${cy - s / 2} h ${s} v ${s} h ${-s} Z`;
		const n = 3 + k;
		for (let i = 0; i < n; i++) {
			const o = -s / 2 + ((i + 1) * s) / (n + 1);
			const j = 18 + ((i * 7 + k * 5) % 3) * 16;
			d += ` M ${cx + o} ${cy - s / 2} v ${-j} h ${(i % 2 ? 1 : -1) * 14} v -26`;
			d += ` M ${cx + o} ${cy + s / 2} v ${j} h ${(i % 2 ? -1 : 1) * 14} v 26`;
		}
		for (let i = 0; i < 2; i++) {
			const o = -s / 2 + ((i + 1) * s) / 3;
			d += ` M ${cx - s / 2} ${cy + o} h -60 M ${cx + s / 2} ${cy + o} h 60`;
		}
		return d;
	};
</script>

<g class="band" class:ink>
	<!-- software: equipment schedule -->
	<g class="zone" class:ink class:on={sched} class:dim={dimSched}>
		<rect class="k dr" pathLength="1" x={S.x} y={S.y} width={S.w} height={S.h} style="--i:0" />
		<path class="m dr" pathLength="1" d="M {S.x} {S.y + 56} H {S.x + S.w}" style="--i:1" />
		<text class="tag" x={S.x + 20} y={S.y + 38}>EQUIPMENT SCHEDULE · SOFTWARE</text>
		{#each software as name, k (name)}
			{@const x = S.x + k * cellW}
			{#if k > 0}
				<path class="m dr" pathLength="1" d="M {x} {S.y + 56} V {S.y + S.h}" style="--i:{2 + k}" />
			{/if}
			<circle class="m dr" pathLength="1" cx={x + 52} cy={S.y + 108} r="30" style="--i:{3 + k}" />
			<path class="t" d="M {x + 22} {S.y + 108} H {x + 82}" />
			<text class="tag sm" x={x + 52} y={S.y + 100} text-anchor="middle">SW</text>
			<text class="tag sm" x={x + 52} y={S.y + 130} text-anchor="middle">{k + 1}</text>
			<path class="t dr" pathLength="1" d={plate(k, x + cellW / 2 + 30, S.y + 220)} style="--i:{4 + k}" />
			<text class="name" x={x + 22} y={S.y + 380}>{name}</text>
		{/each}
	</g>

	<!-- projects: placeholder parcels -->
	<g class="zone" class:ink class:on={sched} class:dim={dimSched}>
		<rect class="k dr" pathLength="1" x={P.x} y={P.y} width={P.w} height={P.h} style="--i:2" />
		<path class="m dr" pathLength="1" d="M {P.x} {P.y + 56} H {P.x + P.w}" style="--i:3" />
		<text class="tag" x={P.x + 20} y={P.y + 38}>PROJECT PARCELS</text>
		{#each [0, 1, 2] as i (i)}
			{@const px = P.x + 30 + i * 232}
			<rect class="f" x={px} y={P.y + 90} width="200" height="250" fill="url(#{p}-hatch-wide)" style="--i:{4 + i}" />
			<rect class="m dr dash" pathLength="1" x={px} y={P.y + 90} width="200" height="250" style="--i:{4 + i}" />
			<text class="tag sm" x={px + 14} y={P.y + 122}>P-{'ABC'[i]}</text>
		{/each}
		<text class="tag" x={P.x + 30} y={P.y + 390}>PLACEHOLDER</text>
	</g>

	<!-- publications: drawing register -->
	<g class="zone" class:ink class:on={reg} class:dim={dimReg}>
		<rect class="k dr" pathLength="1" x={R.x} y={R.y} width={R.w} height={R.h} style="--i:0" />
		<path class="m dr" pathLength="1" d="M {R.x} {R.y + 56} H {R.x + R.w}" style="--i:1" />
		<text class="tag" x={R.x + 20} y={R.y + 38}>DRAWING REGISTER · PUBLICATIONS</text>
		{#each [cols.title, cols.venue, cols.year, cols.zone] as cx, i (cx)}
			<path class="t dr" pathLength="1" d="M {R.x + cx - 14} {R.y + 56} V {R.y + R.h}" style="--i:{2 + i}" />
		{/each}
		{#each papers as paper, i (paper.title)}
			{@const y = R.y + 90 + i * rowH}
			<g class="row" class:hot={active === i}>
				{#if active === i}
					<rect class="hot-bg" x={R.x + 4} y={y - 22} width={R.w - 8} height={rowH} />
				{/if}
				<text class="cell" x={R.x + cols.no} {y}>P-{String(i + 1).padStart(2, '0')}</text>
				<text class="cell" x={R.x + cols.title} {y}>{clip(paper.title, 52)}</text>
				<text class="cell" x={R.x + cols.venue} {y}>{clip(paper.venue, 26)}</text>
				<text class="cell" x={R.x + cols.year} {y}>{paper.year}</text>
				<text class="cell" x={R.x + cols.zone} {y}>{zoneMeta[paper.topic].no}</text>
			</g>
		{/each}
	</g>

	<!-- people: a plan stair; join: an entrance -->
	<g class="zone" class:ink class:on={reg} class:dim={dimReg}>
		<rect class="k dr" pathLength="1" x={PE.x} y={PE.y} width={PE.w} height={PE.h} style="--i:3" />
		<text class="tag" x={PE.x + 20} y={PE.y + 38}>PEOPLE</text>
		{#each Array.from({ length: 9 }, (_, i) => i) as i (i)}
			<path class="t dr" pathLength="1" d="M {PE.x + 60} {PE.y + 110 + i * 28} h 170" style="--i:{4 + (i % 4)}" />
		{/each}
		<path class="m dr" pathLength="1" d="M {PE.x + 60} {PE.y + 110} h 170 v 224 h -170 Z M {PE.x + 145} {PE.y + 360} V {PE.y + 150}" style="--i:4" />
		<path class="solid-line" d="M {PE.x + 133} {PE.y + 158} l 12 -24 l 12 24 Z" />

		<rect class="k dr" pathLength="1" x={J.x} y={J.y} width={J.w} height={J.h} style="--i:3" />
		<text class="tag" x={J.x + 20} y={J.y + 38}>JOIN</text>
		<path class="m dr" pathLength="1" d="M {J.x + 40} {J.y + 300} H {J.x + 110} M {J.x + 180} {J.y + 300} H {J.x + 250}" style="--i:5" />
		<path class="m dr" pathLength="1" d="M {J.x + 110} {J.y + 300} A 70 70 0 0 1 {J.x + 180} {J.y + 230} V {J.y + 300}" style="--i:6" />
		<path class="pinline dr" pathLength="1" d="M {J.x + 145} {J.y + 390} V {J.y + 320}" style="--i:7" />
		<path class="pin-solid" d="M {J.x + 131} {J.y + 330} l 14 -26 l 14 26 Z" />
	</g>
</g>

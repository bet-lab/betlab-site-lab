<script lang="ts">
	// The close: the sheet's title block blown up to a dark footer — Join and People as its two
	// big cells, then the lab, the sheet index and the drawing data, and the wordmark at the base.
	import { join, lab, nav } from '#lib/content.js';
</script>

<footer class="tb" aria-labelledby="k4-join-h">
	<div class="grid">
		<section class="cell join" id="join" aria-labelledby="k4-join-h">
			<p class="eb"><i></i>06 · {join.en}</p>
			<h2 id="k4-join-h">Draw the next sheet with us.</h2>
			<p class="lede">
				For students and researchers who want to bring data science, Bayesian statistics and AI to
				buildings, cities and their energy systems. Openings and how to apply will be listed on the
				join page.
			</p>
			<a class="key" href="#join">
				<span>{join.en} {lab.name}</span>
				<span class="sq" aria-hidden="true">
					<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 10 L10 2 M4 2 H10 V8" fill="none" stroke="currentColor" stroke-width="1.6" /></svg>
				</span>
			</a>
			<svg class="entry" viewBox="0 0 220 160" aria-hidden="true">
				<path d="M10 120 H80 M140 120 H210" />
				<path d="M80 120 A60 60 0 0 1 140 60 V120" class="soft" />
				<path d="M110 158 V128" class="pin" />
				<path d="M100 136 L110 118 L120 136 Z" class="pinfill" />
			</svg>
		</section>
		<section class="cell people" id="people" aria-labelledby="k4-people-h">
			<p class="eb"><i></i>05 · People</p>
			<h2 id="k4-people-h" class="h-sm">People</h2>
			<p class="lede">
				Members, alumni and collaborators will be listed here. This study shows no names.
			</p>
			<svg class="stair" viewBox="0 0 200 200" aria-hidden="true">
				{#each Array.from({ length: 10 }, (_, i) => i) as i (i)}
					<path d="M20 {20 + i * 18} H180" class="soft" />
				{/each}
				<path d="M20 20 H180 V200 H20 Z M100 196 V40" />
				<path d="M90 48 L100 28 L110 48 Z" class="pinfill" />
			</svg>
		</section>

		<div class="cell labinfo">
			<p class="k">Drawn by</p>
			<p class="big">{lab.name}</p>
			<p>{lab.fullName}<br />{lab.school}<br />{lab.university}<br />{lab.city}</p>
			<p lang="ko" class="ko">{lab.nameKo} · {lab.universityKo}</p>
		</div>
		<nav class="cell index" aria-label="Sheet index">
			<p class="k">Sheet index</p>
			<ul>
				{#each nav as item, i (item.id)}
					<li><a href="#{item.id}"><span>{String(i + 1).padStart(2, '0')}</span>{item.en}</a></li>
				{/each}
			</ul>
		</nav>
		<dl class="cell data">
			<div><dt>Drawing</dt><dd>BL-00 · Masterplan</dd></div>
			<div><dt>Scale</dt><dd>NTS</dd></div>
			<div><dt>Sheet</dt><dd>01 / 01</dd></div>
			<div><dt>Status</dt><dd>Spike · illustrative</dd></div>
		</dl>
		<div class="cell small" id="news"><p class="k">News</p><p>Not built in this spike.</p></div>
		<div class="cell small" id="blog"><p class="k">Blog</p><p>Not built in this spike.</p></div>
		<div class="cell small" id="ko"><p class="k" lang="ko">한국어</p><p>/ko — not built in this spike.</p></div>
		<p class="cell word" aria-hidden="true">betlab</p>
	</div>
</footer>

<style>
	.tb {
		background: var(--k4-night);
		color: var(--k4-text);
		padding: 0 28px 64px;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		border-top: 1px solid rgba(242, 241, 227, 0.22);
		border-left: 1px solid rgba(242, 241, 227, 0.22);
	}
	.cell {
		margin: 0;
		padding: 24px;
		border-right: 1px solid rgba(242, 241, 227, 0.22);
		border-bottom: 1px solid rgba(242, 241, 227, 0.22);
		scroll-margin-top: 80px;
	}
	.join {
		position: relative;
		grid-column: span 8;
		padding: 40px 32px 48px;
		min-height: 420px;
	}
	.people {
		position: relative;
		grid-column: span 4;
		padding: 40px 28px;
	}
	.labinfo,
	.index,
	.data {
		grid-column: span 4;
	}
	.small {
		grid-column: span 4;
		padding: 16px 24px;
	}
	.word {
		grid-column: 1 / -1;
		padding: 8px 20px 0;
		font: 300 clamp(96px, 22vw, 330px) / 0.86 var(--k4-sans);
		letter-spacing: -0.06em;
		color: var(--k4-field-2);
		overflow: hidden;
	}
	.eb {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 32px;
		font: 500 11px/1 var(--k4-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--k4-pin);
	}
	.eb i {
		width: 5px;
		height: 5px;
		background: currentColor;
	}
	h2 {
		margin: 0 0 20px;
		max-width: 12ch;
		font: 400 clamp(40px, 5.2vw, 72px) / 1 var(--k4-sans);
		letter-spacing: -0.035em;
	}
	h2.h-sm {
		font-size: 36px;
	}
	.lede {
		max-width: 46ch;
		margin: 0 0 28px;
		font: 500 16px/1.55 var(--k4-sans);
		color: var(--k4-text-2);
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: 28px;
		height: 46px;
		padding: 3px 3px 3px 16px;
		box-sizing: border-box;
		background: var(--k4-text);
		color: var(--k4-night);
		border-radius: 2px;
		text-decoration: none;
		font: 600 14px/1 var(--k4-sans);
	}
	.sq {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		background: var(--k4-pin);
		color: var(--k4-night);
		border-radius: 1px;
	}
	a:focus-visible {
		outline: 2px solid var(--k4-pin);
		outline-offset: 3px;
	}
	svg {
		fill: none;
		stroke: var(--k4-text);
		stroke-width: 1.4;
	}
	svg .soft {
		stroke-opacity: 0.4;
	}
	svg .pin {
		stroke: var(--k4-pin);
	}
	svg .pinfill {
		fill: var(--k4-pin);
		stroke: none;
	}
	.entry {
		position: absolute;
		right: 32px;
		bottom: 40px;
		width: 220px;
	}
	.stair {
		position: absolute;
		right: 28px;
		bottom: 28px;
		width: 120px;
	}
	.k {
		margin: 0 0 12px;
		font: 500 11px/1 var(--k4-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: rgba(242, 241, 227, 0.72);
	}
	.big {
		margin: 0 0 10px;
		font: 700 26px/1 var(--k4-sans);
		letter-spacing: -0.03em;
	}
	.labinfo p:not(.k):not(.big) {
		margin: 0 0 10px;
		font: 500 14px/1.5 var(--k4-sans);
		color: var(--k4-text-2);
	}
	.index ul {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 6px 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.index a {
		display: flex;
		gap: 10px;
		align-items: baseline;
		padding: 4px 0;
		color: var(--k4-text);
		text-decoration: none;
		font: 500 15px/1.3 var(--k4-sans);
	}
	.index a:hover {
		color: var(--k4-pin);
	}
	.index a span {
		font: 500 10px/1 var(--k4-mono);
		color: var(--k4-pin);
	}
	.data {
		display: grid;
		grid-template-columns: 1fr 1fr;
		padding: 0;
	}
	.data div {
		padding: 16px 20px;
		border-right: 1px solid rgba(242, 241, 227, 0.12);
		border-bottom: 1px solid rgba(242, 241, 227, 0.12);
	}
	dt {
		margin-bottom: 8px;
		font: 500 10.5px/1 var(--k4-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: rgba(242, 241, 227, 0.72);
	}
	dd {
		margin: 0;
		font: 500 15px/1.3 var(--k4-sans);
	}
	.small p:not(.k) {
		margin: 0;
		font: 500 13px/1.4 var(--k4-sans);
		color: var(--k4-text-2);
	}

	@media (max-width: 899px) {
		.tb {
			padding: 0 16px 56px;
		}
		.join,
		.people,
		.labinfo,
		.index,
		.data,
		.small {
			grid-column: 1 / -1;
		}
		.join {
			min-height: 0;
			padding: 32px 20px 200px;
		}
		.people {
			padding: 28px 20px 170px;
		}
		.entry {
			left: 20px;
			right: auto;
			bottom: 24px;
			width: 180px;
		}
	}
</style>

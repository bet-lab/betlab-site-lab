<script lang="ts">
	// The end of the page: the five research areas stand once more, each with its sculpture, as
	// the ways on into the site. The footer follows (Footer.svelte).
	import { emblems, still } from './forms.js';
	import { say, to } from './copy.js';
	import Lines from './Lines.svelte';
	import { TAIL, areaName, short } from './lines.js';
</script>

<section class="end" id="areas">
	<h2 data-under>{say.endHead}</h2>
	<ul class="rows">
		{#each emblems as e (e.key)}
			<li data-under>
				<a href={to(`research/${e.topic.slug}/`)}>
					<img src={still(e, 256)} alt="" width="256" height="256" loading="lazy" />
					<span class="nm"><Lines text={e.topic.name} keep={areaName} /></span>
					<span class="ab"><Lines text={e.topic.about.en} keep={short} tail={TAIL} /></span>
				</a>
			</li>
		{/each}
	</ul>
</section>


<style>
	.end {
		padding: 0 var(--em-gut);
	}
	h2 {
		margin: 0 0 clamp(14px, 2vw, 26px);
		font-size: clamp(24px, 2.6vw, 38px);
		font-stretch: var(--em-wide);
		font-weight: 420;
		letter-spacing: -0.018em;
		line-height: 1.08;
	}
	.rows {
		list-style: none;
		margin: 0;
		padding: 0;
		border-bottom: 1px solid var(--em-line);
	}
	.rows li {
		border-top: 1px solid var(--em-line);
	}
	.rows a {
		display: grid;
		grid-template-columns: clamp(56px, 6.4vw, 92px) minmax(0, 1fr) minmax(0, 24em);
		align-items: center;
		gap: 0 clamp(12px, 2vw, 28px);
		min-height: clamp(72px, 10.2svh, 96px);
		color: inherit;
		text-decoration: none;
	}
	.rows img {
		display: block;
		width: 100%;
		height: auto;
		-webkit-mask-image: radial-gradient(closest-side, #000 74%, transparent);
		mask-image: radial-gradient(closest-side, #000 74%, transparent);
		transition: transform 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.rows a:hover img,
	.rows a:focus-visible img {
		transform: scale(1.12);
	}
	.nm {
		font-size: clamp(19px, 2.5vw, 36px);
		font-stretch: var(--em-wide);
		font-weight: 420;
		letter-spacing: -0.018em;
		line-height: 1.1;
		background: linear-gradient(var(--em-glow), var(--em-glow)) no-repeat 0 100% / 0 2px;
		transition: background-size 0.35s ease;
		justify-self: start;
		padding-bottom: 4px;
	}
	.rows a:hover .nm,
	.rows a:focus-visible .nm {
		background-size: 100% 2px;
	}
	.ab {
		font-size: 14.5px;
		line-height: 1.4;
		color: var(--em-ink-2);
		text-align: right;
		text-wrap: balance;
	}

	a:focus-visible {
		outline: 2px solid var(--em-ink);
		outline-offset: 3px;
	}

	@media (max-width: 700px) {
		.rows a {
			grid-template-columns: 60px minmax(0, 1fr);
			min-height: clamp(64px, 10.6svh, 88px);
		}
		.ab {
			display: none;
		}
	}
	/* short and wide: the rows fold into a wrapping line of doors */
	@media (max-height: 520px) and (min-width: 701px) {
		.rows {
			display: flex;
			flex-wrap: wrap;
			gap: 0 24px;
		}
		.rows li {
			flex: 1 1 300px;
		}
		.rows a {
			grid-template-columns: 44px minmax(0, 1fr);
			min-height: 50px;
		}
		.nm {
			font-size: 17px;
		}
		.ab {
			display: none;
		}
		h2 {
			font-size: 20px;
			margin-bottom: 8px;
		}
	}
</style>

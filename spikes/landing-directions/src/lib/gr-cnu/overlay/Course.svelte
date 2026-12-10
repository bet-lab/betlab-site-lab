<script lang="ts">
	// 과정 소개: 배우는 순서는 가로 시간축 한 줄, 무엇을 배우는지는 사진의 표식 곁에 선 묶음.
	import { course } from './copy.js';
	import Shot from './Shot.svelte';

	let axis: HTMLElement | undefined = $state();
	let drawn = $state(false);
	let active = $state(0);
	let items: HTMLElement[] = $state([]);

	$effect(() => {
		if (!axis) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) drawn = true;
			},
			{ threshold: 0.6 }
		);
		observer.observe(axis);
		return () => observer.disconnect();
	});

	// 화면 가운데를 지나는 묶음이 왼쪽 사진을 정한다
	$effect(() => {
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) active = items.indexOf(entry.target as HTMLElement);
				}
			},
			{ rootMargin: '-50% 0px -50% 0px' }
		);
		items.forEach((el) => el && observer.observe(el));
		return () => observer.disconnect();
	});
</script>

<section id="course" class="course" aria-labelledby="course-title">
	<div class="head">
		<h2 id="course-title">
			{#each course.title as line (line)}<span>{line}</span>{/each}
		</h2>
		<p>{course.lead}</p>
	</div>

	<div class="axis" class:drawn bind:this={axis}>
		<ol>
			{#each course.bundles as bundle, i (bundle.key)}
				<li style:--i={i}>
					<a href="#course-{bundle.key}">
						<svg class="tick" viewBox="-12 -12 24 24" aria-hidden="true">
							<circle r="4.5" />
							<path d="M0 -11V-7M0 7V11M-11 0H-7M7 0H11" />
						</svg>
						<span class="step">{bundle.name}</span>
						<span class="phrase">{bundle.phrase}</span>
					</a>
					<span class="bar" data-level={i}></span>
				</li>
			{/each}
		</ol>
		<p class="note">{course.axisNote}</p>
	</div>

	<div class="body">
		<div class="pin">
			<div class="pin-frame">
				{#each course.bundles as bundle, i (bundle.key)}
					<div class="layer" class:on={i === active}>
						<Shot photo={bundle.photos[0]} ratio="4 / 3" active={i === active} />
					</div>
				{/each}
			</div>
		</div>

		<div class="bundles">
			{#each course.bundles as bundle, i (bundle.key)}
				<article id="course-{bundle.key}" bind:this={items[i]} class:on={i === active}>
					<div class="inline first">
						<Shot photo={bundle.photos[0]} ratio="4 / 3" />
					</div>
					<h3>
						<svg class="mark" viewBox="-12 -12 24 24" aria-hidden="true">
							<circle r="4.5" />
							<path d="M0 -11V-7M0 7V11M-11 0H-7M7 0H11" />
							<circle class="core" r="1.7" />
						</svg>
						{bundle.name}
					</h3>
					<p class="what">{bundle.body}</p>
					<ul class="terms">
						{#each bundle.terms as term (term)}<li>{term}</li>{/each}
					</ul>
					{#each bundle.photos.slice(1) as photo (photo.src)}
						<div class="inline">
							<Shot {photo} ratio="4 / 3" />
						</div>
					{/each}
				</article>
			{/each}
		</div>
	</div>
</section>

<style>
	.course {
		background: var(--paper);
		padding: clamp(88px, 11vw, 168px) var(--gutter) clamp(72px, 9vw, 136px);
		scroll-margin-top: var(--header);
	}
	.head,
	.axis,
	.body {
		max-width: var(--max);
		margin-inline: auto;
	}
	.head {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(24px, 4vw, 72px);
		align-items: end;
	}
	h2 {
		margin: 0;
		font-size: clamp(30px, 3.5vw, 52px);
		font-weight: 700;
		line-height: 1.22;
		letter-spacing: -0.035em;
	}
	h2 span {
		display: block;
	}
	.head p {
		margin: 0 0 6px;
		font-size: clamp(15.5px, 1.2vw, 17.5px);
		line-height: 1.72;
		letter-spacing: -0.012em;
		color: var(--ink-2);
	}

	/* 시간축: 다섯 단계가 한 줄에 서고, 그 아래 붉은 띠가 단계마다 옅어진다 */
	.axis {
		margin-top: clamp(56px, 7vw, 104px);
	}
	.axis ol {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
	}
	.axis li {
		position: relative;
		display: grid;
		grid-template-rows: 1fr auto;
	}
	.axis a {
		position: relative;
		display: block;
		padding: 34px 16px 22px 0;
		border-top: 1px solid var(--ink);
		color: var(--ink);
		text-decoration: none;
	}
	.tick {
		position: absolute;
		left: -12px;
		top: -12.5px;
		width: 24px;
		height: 24px;
		overflow: visible;
	}
	.axis li:first-child .tick {
		left: -1px;
	}
	.tick circle {
		fill: var(--paper);
		stroke: var(--ink);
		stroke-width: 1.4px;
	}
	.tick path {
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.4px;
		stroke-linecap: round;
	}
	.step {
		display: block;
		font-size: clamp(19px, 1.7vw, 24px);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.3;
	}
	.phrase {
		display: block;
		margin-top: 6px;
		font-size: 14.5px;
		line-height: 1.5;
		letter-spacing: -0.01em;
		color: var(--ink-2);
	}
	.axis a:hover .step {
		text-decoration: underline;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 5px;
	}
	.bar {
		display: block;
		height: 10px;
		background: var(--heat);
		transform-origin: left center;
		transform: scaleX(0);
		transition: transform 0.55s cubic-bezier(0.3, 0.7, 0.2, 1) calc(var(--i) * 0.16s);
	}
	.drawn .bar {
		transform: none;
	}
	.bar[data-level='1'] {
		opacity: 0.68;
	}
	.bar[data-level='2'] {
		opacity: 0.42;
	}
	.bar[data-level='3'] {
		opacity: 0.2;
	}
	.bar[data-level='4'] {
		opacity: 0.1;
	}
	.note {
		margin: 12px 0 0;
		font-size: 13.5px;
		letter-spacing: -0.005em;
		color: var(--ink-2);
	}

	/* 묶음: 사진은 머무르고, 지나는 묶음에 따라 그 자리의 확대로 바뀐다 */
	.body {
		margin-top: clamp(64px, 8vw, 120px);
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(32px, 5vw, 88px);
		align-items: start;
	}
	.pin {
		position: sticky;
		top: calc(var(--header) + max(24px, (100svh - var(--header) - 43.75vw * 0.75) / 2 - 24px));
	}
	.pin-frame {
		position: relative;
		aspect-ratio: 4 / 3;
	}
	.layer {
		position: absolute;
		inset: 0;
		opacity: 0;
		transition: opacity 0.5s ease;
	}
	.layer.on {
		opacity: 1;
	}
	.bundles {
		display: grid;
	}
	article {
		padding: clamp(48px, 12svh, 128px) 0;
		border-top: 1px solid var(--line);
		scroll-margin-top: calc(var(--header) + 12svh);
	}
	article:first-child {
		border-top: 0;
		padding-top: 8px;
	}
	article:last-child {
		padding-bottom: 8px;
	}
	h3 {
		margin: 0;
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: clamp(26px, 2.5vw, 36px);
		font-weight: 700;
		letter-spacing: -0.035em;
		line-height: 1.25;
	}
	.mark {
		flex: none;
		width: 24px;
		height: 24px;
		overflow: visible;
	}
	.mark circle,
	.mark path {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.4px;
		stroke-linecap: round;
	}
	.mark .core {
		fill: var(--ink);
		stroke: none;
	}
	.what {
		margin: 16px 0 0;
		font-size: clamp(15.5px, 1.2vw, 17px);
		line-height: 1.75;
		letter-spacing: -0.012em;
		color: var(--ink-2);
	}
	.terms {
		margin: 22px 0 0;
		padding: 0;
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 6px 20px;
		font-size: 14.5px;
		font-weight: 600;
		letter-spacing: -0.01em;
		color: var(--ink);
	}
	.inline {
		margin-top: 28px;
	}
	.inline.first {
		display: none;
		margin: 0 0 24px;
	}

	@media (min-width: 900px) {
		article h3,
		article .what,
		article .terms {
			transition: color 0.35s ease;
		}
		article:not(.on) h3,
		article:not(.on) .what,
		article:not(.on) .terms {
			color: var(--ink-3);
		}
		article:not(.on) .core {
			fill: none;
		}
	}
	@media (max-width: 899px) {
		.head {
			grid-template-columns: 1fr;
			gap: 18px;
		}
		.axis ol {
			grid-template-columns: 1fr;
		}
		.axis li {
			grid-template-rows: none;
			grid-template-columns: 10px 1fr;
			column-gap: 18px;
		}
		.axis a {
			grid-column: 2;
			grid-row: 1;
			display: grid;
			grid-template-columns: 6.2em 1fr;
			align-items: baseline;
			min-height: 52px;
			padding: 14px 0;
			border-top: 0;
			border-bottom: 1px solid var(--line);
		}
		.axis li:last-child a {
			border-bottom: 0;
		}
		.tick {
			display: none;
		}
		.phrase {
			margin: 0;
		}
		.bar {
			grid-column: 1;
			grid-row: 1;
			width: 10px;
			height: auto;
			transform-origin: center top;
			transform: scaleY(0);
		}
		.body {
			grid-template-columns: 1fr;
		}
		.pin {
			display: none;
		}
		.inline.first {
			display: block;
		}
		article {
			padding: 44px 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.bar,
		.layer,
		article h3,
		article .what,
		article .terms {
			transition: none;
		}
	}
	/* 움직임을 줄이면 사진이 머무르지 않는다: 묶음마다 제 사진이 왼쪽에 놓이고 모두 같은 짙기로 읽힌다 */
	@media (prefers-reduced-motion: reduce) and (min-width: 900px) {
		.body {
			display: block;
		}
		.pin {
			display: none;
		}
		article {
			display: grid;
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			column-gap: clamp(32px, 5vw, 88px);
			align-items: start;
			align-content: start;
			padding: clamp(40px, 6vw, 80px) 0;
		}
		article > * {
			grid-column: 2;
		}
		article .inline.first {
			display: block;
			grid-column: 1;
			grid-row: 1 / span 6;
			margin: 0;
		}
		article:not(.on) h3,
		article:not(.on) .terms {
			color: var(--ink);
		}
		article:not(.on) .what {
			color: var(--ink-2);
		}
		article:not(.on) .core {
			fill: var(--ink);
		}
	}
</style>

<script lang="ts">
	// The pinned stage: the drawing on one side, and beside it first the opening words and then the
	// six groups of the course. The stage is LEN screens of scroll long; `v` is how many of them
	// have gone by.
	import Drawing from './Drawing.svelte';
	import { course, lead } from './copy.js';
	import { LEN, OPEN1, STEP, STEP0, type Pose } from './pose.js';

	let { pose, v, still, screen = $bindable(0), onjump }: { pose: Pose; v: number; still: boolean; screen?: number; onjump: (screens: number) => void } = $props();

	const clamp = (x: number) => Math.min(1, Math.max(0, x));
	// the opening words leave as the block opens; the course comes in once it has opened
	const leadOut = $derived(still ? (v < 0.6 ? 0 : 1) : clamp((v - 0.5) / 0.4));
	const courseIn = $derived(still ? (v < 0.6 ? 0 : 1) : clamp((v - (OPEN1 - 0.45)) / 0.35));
	const active = $derived(Math.max(0, pose.step));
</script>

<section class="stage" style:--len={LEN} aria-label="첫 장면과 과정 소개">
	<div id="course" class="mark" style:--at={STEP0 + 0.02}></div>
	<div class="pin" bind:clientHeight={screen}>
		<div class="draw">
			<Drawing {pose} {still} />
		</div>
		<!-- once the list is up, the opened drawing must not run under it: the paper comes back over the list's column -->
		<div class="veil" style:opacity={courseIn}></div>

		<div class="lead" style:opacity={1 - leadOut} style:transform="translate3d(0, {-leadOut * 48}px, 0)" style:visibility={leadOut >= 1 ? 'hidden' : 'visible'}>
			<h1>
				{#each lead.h1 as line (line)}<span>{line}</span>{/each}
			</h1>
			<p>{lead.body}</p>
			<div class="actions">
				<a class="solid" href={lead.actions[0].href}>{lead.actions[0].text}</a>
				<a class="plain" href={lead.actions[1].href}>{lead.actions[1].text}</a>
			</div>
		</div>

		<div class="course" style:opacity={courseIn} style:visibility={courseIn <= 0 ? 'hidden' : 'visible'}>
			<h2>{course.h2}</h2>
			<p class="intro">{course.body}</p>
			<ol>
				{#each course.steps as s, i (s.name)}
					<li class:on={pose.step >= 0 && i === active}>
						<button type="button" aria-current={pose.step >= 0 && i === active ? 'step' : undefined} onclick={() => onjump(STEP0 + i * STEP + STEP * 0.5)}>
							<span class="name">{s.name}</span>
							<span class="sub">{s.sub}</span>
						</button>
						<div class="more"><p>{s.text}</p></div>
					</li>
				{/each}
			</ol>
		</div>
	</div>
</section>

<style>
	.stage {
		position: relative;
		height: calc((var(--len) + 1) * 100svh);
	}
	.mark {
		position: absolute;
		top: calc(var(--at) * 100svh);
		width: 1px;
		height: 1px;
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: clip;
	}

	.draw {
		--side: min(100svh - var(--sx-bar), 62vw);
		position: absolute;
		top: calc(var(--sx-bar) + (100svh - var(--sx-bar) - var(--side)) / 2);
		left: calc(38vw + (62vw - var(--side)) / 2 - 1vw);
		width: var(--side);
	}

	.veil {
		position: absolute;
		inset: var(--sx-bar) auto 0 0;
		width: 44vw;
		background: linear-gradient(to right, var(--sx-paper) 92%, transparent);
		pointer-events: none;
	}

	.lead,
	.course {
		position: absolute;
		left: var(--sx-edge);
		width: min(36vw, 520px);
	}
	.lead {
		top: calc(var(--sx-bar) + (100svh - var(--sx-bar)) * 0.2);
		width: min(42vw, 620px);
	}
	h1 {
		margin: 0;
		font-size: clamp(38px, 3.75vw, 64px);
		font-weight: 600;
		line-height: 1.22;
		letter-spacing: -0.02em;
		word-break: keep-all;
	}
	h1 span {
		display: block;
		white-space: nowrap;
	}
	.lead p {
		margin: 28px 0 0;
		max-width: 26em;
		font-size: 18px;
		line-height: 1.75;
		color: var(--sx-soft);
		word-break: keep-all;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 28px;
		margin-top: 36px;
	}
	.solid {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		padding: 0 24px;
		font-size: 16px;
		font-weight: 600;
		color: var(--sx-paper);
		background: var(--sx-ink);
		text-decoration: none;
		transition: background 0.15s linear;
	}
	.solid:hover {
		background: #2e3439;
	}
	.plain {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		font-size: 16px;
		font-weight: 500;
		color: var(--sx-ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}
	.plain:hover {
		text-decoration-thickness: 2px;
	}

	.course {
		top: calc(var(--sx-bar) + (100svh - var(--sx-bar)) * 0.09);
	}
	h2 {
		margin: 0;
		font-size: clamp(30px, 2.6vw, 40px);
		font-weight: 600;
		line-height: 1.25;
		letter-spacing: -0.02em;
	}
	.intro {
		margin: 14px 0 0;
		max-width: 24em;
		font-size: 16px;
		line-height: 1.7;
		color: var(--sx-soft);
		word-break: keep-all;
	}
	ol {
		margin: clamp(18px, 3.4svh, 36px) 0 0;
		padding: 0;
		list-style: none;
		border-top: 2px solid var(--sx-ink);
	}
	li {
		border-bottom: 1px solid var(--sx-line);
	}
	button {
		display: flex;
		align-items: baseline;
		gap: 14px;
		width: 100%;
		min-height: 48px;
		padding: clamp(8px, 1.3svh, 13px) 0;
		font: inherit;
		text-align: left;
		color: var(--sx-soft);
		background: none;
		border: 0;
		cursor: pointer;
	}
	.name {
		flex: none;
		width: 5.4em;
		font-size: 19px;
		font-weight: 500;
		transition: color 0.2s linear;
	}
	.sub {
		font-size: 15px;
	}
	button:hover .name,
	li.on .name {
		color: var(--sx-ink);
	}
	li.on .name {
		font-weight: 600;
	}
	.more {
		display: grid;
		grid-template-rows: 0fr;
		transition: grid-template-rows 0.3s ease;
	}
	li.on .more {
		grid-template-rows: 1fr;
	}
	.more p {
		min-height: 0;
		margin: 0;
		padding: 0 0 0 calc(5.4em * 19 / 16 + 14px);
		overflow: hidden;
		font-size: 16px;
		line-height: 1.7;
		color: var(--sx-ink);
		word-break: keep-all;
		visibility: hidden;
		transition: visibility 0.3s;
	}
	li.on .more p {
		padding-bottom: 16px;
		visibility: visible;
	}

	@media (max-width: 899px) {
		.veil {
			display: none;
		}
		.draw {
			--side: min(112vw, 54svh);
			top: var(--sx-bar);
			left: calc((100vw - var(--side)) / 2);
		}
		.lead,
		.course {
			top: calc(var(--sx-bar) + min(112vw, 54svh));
			bottom: 0;
			left: 0;
			width: auto;
			right: 0;
			padding: 0 var(--sx-edge);
			background: var(--sx-paper);
		}
		.course {
			padding-top: 14px;
		}
		h1 {
			font-size: clamp(26px, 7.4vw, 44px);
		}
		.lead p {
			margin-top: 14px;
			font-size: 15px;
			line-height: 1.65;
		}
		.actions {
			margin-top: 18px;
			gap: 8px 22px;
		}
		.solid {
			padding: 0 20px;
			font-size: 15px;
		}
		.plain {
			font-size: 15px;
		}

		h2 {
			font-size: 17px;
			letter-spacing: -0.01em;
		}
		.intro {
			display: none;
		}
		ol {
			display: grid;
			grid-template-columns: 1fr 1fr 1fr 1fr 2.1fr 1fr;
			gap: 0 6px;
			margin-top: 10px;
			border-top: 0;
		}
		li {
			display: contents;
		}
		button {
			grid-row: 1;
			display: block;
			min-height: 44px;
			padding: 0;
			border-top: 2px solid var(--sx-line);
		}
		li.on button {
			border-top-color: var(--sx-ink);
		}
		.name {
			display: block;
			width: auto;
			padding-top: 8px;
			font-size: 13px;
			white-space: nowrap;
			letter-spacing: -0.03em;
		}
		.sub {
			display: none;
		}
		.more {
			grid-row: 2;
			grid-column: 1 / -1;
			display: none;
		}
		li.on .more {
			display: block;
		}
		.more p,
		li.on .more p {
			padding: 10px 0 0;
			font-size: 15px;
			line-height: 1.65;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.more,
		.more p,
		.name {
			transition: none;
		}
	}
</style>

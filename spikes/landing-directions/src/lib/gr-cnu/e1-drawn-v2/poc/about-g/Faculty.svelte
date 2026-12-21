<script lang="ts">
	// Part 03 of the wall, the faculty: an index card for each member, pinned in two groups, one for each
	// major — white ruled cards under cool tape for architectural engineering, buff cards under masking tape
	// for architecture and urban design. The front of a card names the member; pressing it turns it over to
	// the fields of research and the courses taught in the programme. One row of field words picks out the
	// members who work on that field, and one button turns every card at once. No face is shown.
	import { ABOUT, PRIVATE, type Member } from '../../about/facts.js';
	import ZoneHead from './ZoneHead.svelte';
	import { PEOPLE, nb } from './copy.js';
	import type { Attachment } from 'svelte/attachments';

	const people = PRIVATE?.faculty ?? [];
	const majors = [...new Set(people.map((m) => m.major))];
	const director = PRIVATE?.director ?? null;
	/** the field words that name at least one member */
	const groups = PEOPLE.groups.filter((g) => people.some((m) => m.fields.some((f) => g.test.test(f))));

	let field = $state(-1);
	let turned = $state<Record<string, boolean>>({});
	let all = $state(false);

	const fits = (m: Member) => field < 0 || m.fields.some((f) => groups[field].test.test(f));
	const count = $derived(people.filter(fits).length);
	const isTurned = (m: Member) => (turned[m.name] ?? false) !== all;
	const turn = (m: Member) => (turned[m.name] = !(turned[m.name] ?? false));
	const flipAll = () => {
		all = !all;
		turned = {};
	};
	/** every card as tall as the fullest one, front and back, so the two groups stand as one even grid */
	const even: Attachment<HTMLElement> = (el) => {
		let width = 0;
		const narrow = matchMedia('(max-width: 720px)');
		const measure = () => {
			el.style.removeProperty('--card-h');
			if (narrow.matches) return;
			const tallest = Math.max(0, ...[...el.querySelectorAll<HTMLElement>('.in')].map((c) => c.offsetHeight));
			el.style.setProperty('--card-h', `${tallest}px`);
		};
		const ro = new ResizeObserver(([e]) => {
			if (Math.abs(e.contentRect.width - width) < 1) return;
			width = e.contentRect.width;
			measure();
		});
		ro.observe(el);
		document.fonts?.ready.then(measure);
		return () => ro.disconnect();
	};
	/** a slight, steady turn for each card, so the wall is pinned by hand and the same on every visit */
	const tilt = (i: number) => (((i * 37) % 11) - 5) * 0.28;
</script>

<section class="zone" id="people" aria-labelledby="people-head">
	<ZoneHead id="people" name={ABOUT.facultyHead} lead={ABOUT.facultyLead} />

	<div class="tools">
		<div class="legend" aria-hidden="true">
			{#each majors as mj, i (mj)}
				<span class="key k{i}"><i></i>{mj}</span>
			{/each}
			{#if director}<span class="key dir"><i></i>{director.role}</span>{/if}
		</div>
		<div class="filter" role="group" aria-label={PEOPLE.filter}>
			<button type="button" aria-pressed={field < 0} onclick={() => (field = -1)}>{PEOPLE.all}</button>
			{#each groups as g, i (g.label)}
				<button type="button" aria-pressed={field === i} onclick={() => (field = field === i ? -1 : i)}>{nb(g.label)}</button>
			{/each}
			<span class="count num" aria-live="polite">{PEOPLE.shown(count)}</span>
			<button type="button" class="flip-all" aria-pressed={all} onclick={flipAll}>{all ? PEOPLE.turnBack : PEOPLE.turnAll}</button>
		</div>
	</div>

	<div class="groups" {@attach even}>
		{#each majors as mj, gi (mj)}
			<section class="group g{gi}" aria-label={mj}>
				<h3>{mj}</h3>
				<ul class="cards">
					{#each people.filter((m) => m.major === mj) as m, i (m.name)}
						<li class="card" class:dim={!fits(m)} class:turned={isTurned(m)} style:--t="{tilt(i + gi * 3)}deg">
							<div class="in">
								<div class="face front" aria-hidden={isTurned(m)}>
									<span class="major">{m.major}</span>
									<span class="name">{m.name}</span>
									<span class="title">{m.title}</span>
									{#if m.director && director}<span class="dir-mark">{director.role}</span>{/if}
								</div>
								<div class="face back" aria-hidden={!isTurned(m)}>
									<span class="who">{m.name} <small>{m.title}</small></span>
									<span class="lab">{PEOPLE.fields}</span>
									<span class="list">
										{#each m.fields as f (f)}<span class="line" class:hit={field >= 0 && groups[field].test.test(f)}>{f}</span>{/each}
									</span>
									{#if m.teaches?.length}
										<span class="lab">{PEOPLE.teaches}</span>
										<span class="courses">{m.teaches.join(' · ')}</span>
									{/if}
								</div>
							</div>
							<span class="tape top" class:cool={gi === 0}></span>
							<button
								type="button"
								class="hit-area"
								aria-pressed={isTurned(m)}
								aria-label="{m.name} {m.title} — {PEOPLE.fields}"
								onclick={() => turn(m)}
							></button>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</section>

<style>
	.tools {
		display: grid;
		gap: 18px;
		margin-bottom: clamp(32px, 4vw, 56px);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 24px;
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}
	.key i {
		display: block;
		width: 22px;
		height: 14px;
	}
	.k0 i {
		background: repeating-linear-gradient(180deg, #fff 0 4px, #c6d3e2 4px 5px);
		border-top: 2px solid #d48a8a;
	}
	.k1 i {
		background: var(--buff);
	}
	.dir i {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--glow);
	}
	.filter {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		align-items: center;
	}
	.filter button {
		all: unset;
		box-sizing: border-box;
		min-height: 36px;
		padding: 6px 14px;
		border: 1px solid rgb(238 240 242 / 0.32);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
		cursor: pointer;
		transition:
			background-color 160ms ease,
			color 160ms ease,
			border-color 160ms ease;
	}
	.filter button:hover {
		color: var(--ink);
		border-color: rgb(238 240 242 / 0.6);
	}
	.filter button[aria-pressed='true'] {
		background: var(--sheet);
		border-color: var(--sheet);
		color: var(--paper-ink);
	}
	.filter button:focus-visible {
		outline: 2px solid var(--glow);
		outline-offset: 2px;
	}
	.count {
		font-size: var(--fs-small);
		color: var(--ink-3);
		margin: 0 4px 0 8px;
	}
	.filter .flip-all {
		margin-left: auto;
		border-color: transparent;
		text-decoration: underline;
		text-underline-offset: 0.3em;
		text-decoration-color: rgb(238 240 242 / 0.4);
	}
	.filter .flip-all[aria-pressed='true'] {
		background: none;
		border-color: transparent;
		color: var(--glow);
	}

	.groups {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(32px, 5vw, 88px);
	}
	.group h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
		letter-spacing: 0;
		margin-bottom: 22px;
	}
	.cards {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(22px, 2.4vw, 34px) clamp(16px, 2vw, 28px);
	}

	/* an index card: the front and the back stand in one cell and turn about the card's upright */
	.card {
		position: relative;
		rotate: var(--t);
		perspective: 1200px;
		transition:
			opacity 260ms ease,
			scale 260ms ease;
	}
	.card.dim {
		opacity: 0.28;
		scale: 0.97;
	}
	.in {
		display: grid;
		height: 100%;
		min-height: var(--card-h, 0px);
		transform-style: preserve-3d;
		transition: transform 620ms cubic-bezier(0.3, 0.7, 0.2, 1);
	}
	.card.turned .in {
		transform: rotateY(180deg);
	}
	.face {
		grid-area: 1 / 1;
		position: relative;
		box-sizing: border-box;
		min-height: 200px;
		padding: 34px 20px 18px;
		display: flex;
		flex-direction: column;
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
		box-shadow: var(--shadow);
		color: var(--paper-ink);
	}
	.back {
		transform: rotateY(180deg);
	}
	.g0 .face {
		background:
			linear-gradient(180deg, transparent 30px, #d48a8a 30px 31px, transparent 31px),
			repeating-linear-gradient(180deg, transparent 0 21px, #c6d3e2 21px 22px) 0 31px / 100% calc(100% - 31px) no-repeat,
			#fbfbf8;
	}
	.g1 .face {
		background: var(--buff);
	}
	.major {
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	.name {
		margin-top: auto;
		font-size: clamp(22px, 2vw, 28px);
		font-weight: var(--fw-item);
		letter-spacing: 0.02em;
		line-height: 1.2;
	}
	.title {
		margin-top: 4px;
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
	}
	.dir-mark {
		position: absolute;
		right: 16px;
		top: 30px;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.dir-mark::before {
		content: '';
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--glow);
	}
	/* a corner turned up, where a hand would take the card to turn it */
	.front::after {
		content: '';
		position: absolute;
		right: 0;
		bottom: 0;
		width: 18px;
		height: 18px;
		background: linear-gradient(135deg, transparent 50%, rgb(0 0 0 / 0.12) 50%, rgb(0 0 0 / 0.04));
	}
	.who {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
	}
	.who small {
		font-weight: var(--fw-body);
		color: var(--paper-ink-3);
		font-size: var(--fs-tiny);
		margin-left: 4px;
	}
	.lab {
		margin-top: 12px;
		font-size: 11px;
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.list {
		display: flex;
		flex-direction: column;
		margin-top: 2px;
	}
	.line {
		font-size: 13.5px;
		line-height: 1.55;
	}
	.line.hit {
		background: linear-gradient(transparent 55%, rgb(226 164 110 / 0.45) 55%);
	}
	.courses {
		margin-top: 2px;
		font-size: 13px;
		line-height: 1.5;
		color: var(--paper-ink-2);
	}
	.card .tape.top {
		top: -10px;
		width: 52px;
		left: calc(50% - 26px);
		rotate: 3deg;
		opacity: 0.85;
	}
	.hit-area {
		all: unset;
		position: absolute;
		inset: 0;
		cursor: pointer;
		z-index: 4;
	}
	.hit-area:focus-visible {
		outline: 2px solid var(--glow);
		outline-offset: 4px;
	}
	.card:hover:not(.dim) {
		scale: 1.02;
	}

	@media (max-width: 1100px) {
		.groups {
			grid-template-columns: minmax(0, 1fr);
		}
		.cards {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	@media (max-width: 860px) {
		.cards {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	/* on a phone the cards come off the wall as one stack: each a short strip with the name, and pressing it
	   opens the card's back below the name instead of turning it over */
	@media (max-width: 720px) {
		.filter .flip-all {
			margin-left: 0;
		}
		.groups {
			gap: 44px;
		}
		.cards {
			grid-template-columns: minmax(0, 1fr);
			gap: 10px;
		}
		.card {
			perspective: none;
		}
		.card:hover:not(.dim) {
			scale: none;
		}
		.in,
		.card.turned .in {
			display: block;
			min-height: 0;
			transform: none;
			box-shadow: var(--shadow);
		}
		.face {
			min-height: 0;
			box-shadow: none;
			backface-visibility: visible;
			-webkit-backface-visibility: visible;
		}
		.front {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			align-items: baseline;
			gap: 2px 10px;
			padding: 38px 16px 14px;
		}
		.front .major {
			grid-column: 1 / -1;
			grid-row: 1;
		}
		.name {
			margin-top: 0;
			font-size: 20px;
		}
		.title {
			margin-top: 0;
		}
		.dir-mark {
			top: 36px;
			right: 14px;
		}
		.front::after {
			display: none;
		}
		.back {
			display: none;
			transform: none;
			padding: 0 16px 16px;
		}
		.card.turned .back {
			display: flex;
		}
		.back .who {
			display: none;
		}
		.back .who + .lab {
			margin-top: 0;
		}
		.g0 .back {
			background: #fbfbf8;
		}
		.line {
			font-size: 13.5px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.in {
			transition: none;
		}
		.card {
			transition: none;
		}
	}
</style>

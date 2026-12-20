<script lang="ts">
	// 자주 묻는 질문 read as a document: every answer open, the questions under their groups, and the
	// groups as a contents list held in the left margin while the page is read, the group being read
	// marked in it.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { FAQ_HEAD, GROUPS, QUESTIONS, tie } from '#lib/gr-cnu/e1-drawn-v2/poc/apply/faq.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const groups = GROUPS.map((name, i) => ({ name, id: `group-${i + 1}`, items: QUESTIONS.filter((q) => q.group === name) }));
	let reading = $state(0);
	let doc = $state<HTMLElement>();

	/** the group being read: the last whose head has passed a third of the way down the screen */
	$effect(() => {
		if (!doc) return;
		const sections = [...doc.querySelectorAll<HTMLElement>('section')];
		let frame = 0;
		const look = () => {
			frame = 0;
			const line = window.innerHeight / 3;
			let at = 0;
			sections.forEach((s, i) => {
				if (s.getBoundingClientRect().top <= line) at = i;
			});
			reading = at;
		};
		const onScroll = () => {
			if (!frame) frame = requestAnimationFrame(look);
		};
		look();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			if (frame) cancelAnimationFrame(frame);
		};
	});
</script>

<svelte:head>
	<title>자주 묻는 질문 — {SITE.name}</title>
	<meta name="description" content={FAQ_HEAD.description} />
</svelte:head>

<PageHead title={FAQ_HEAD.title} lead={FAQ_HEAD.lead} />

<div class="body tabs"><PartTabs /></div>

<div class="body two">
	<nav class="index" aria-label="질문 갈래">
		<p class="label">갈래</p>
		<ol>
			{#each groups as g, i (g.id)}
				<li>
					<a href="#{g.id}" aria-current={reading === i ? 'location' : undefined}>
						<span>{g.name}</span><span class="count num">{g.items.length}</span>
					</a>
				</li>
			{/each}
		</ol>
		<a class="more under" href={to(FAQ_HEAD.elsewhere.path)}>{FAQ_HEAD.elsewhere.label}</a>
	</nav>

	<div class="doc" bind:this={doc}>
		{#each groups as g (g.id)}
			<section id={g.id} aria-labelledby="{g.id}-head">
				<h2 class="rule-head" id="{g.id}-head">{g.name}</h2>
				{#each g.items as q (q.q)}
					<article>
						<h3>{q.q}</h3>
						<div class="a">
							{#each q.a as a (a)}<p>{tie(a)}</p>{/each}
						</div>
						<div class="actions">
							{#each q.actions as action (action.path)}
								<a class="under" href={to(action.path)}>{action.label}</a>
							{/each}
						</div>
					</article>
				{/each}
			</section>
		{/each}
		<a class="more under end" href={to(FAQ_HEAD.elsewhere.path)}>{FAQ_HEAD.elsewhere.label}</a>
	</div>
</div>

<style>
	.two {
		display: grid;
		grid-template-columns: minmax(180px, 3fr) minmax(0, 9fr);
		gap: clamp(32px, 5vw, 96px);
		align-items: start;
	}

	/* the contents, held in the margin */
	.index {
		position: sticky;
		top: calc(var(--head-h) + 32px);
	}
	.label {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		padding-bottom: 12px;
		border-bottom: 1px solid var(--paper-ink-3);
	}
	.index ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.index li {
		border-bottom: 1px solid var(--paper-rule);
	}
	.index ol a {
		position: relative;
		display: flex;
		justify-content: space-between;
		gap: 12px;
		min-height: 48px;
		align-items: center;
		padding: 0 4px 0 16px;
		text-decoration: none;
		font-size: var(--fs-menu);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		transition: color 160ms ease;
	}
	.index ol a:hover {
		color: var(--paper-ink);
	}
	/* the group being read: a straight pencil mark in the lamp's colour at its left */
	.index ol a[aria-current] {
		color: var(--paper-ink);
	}
	.index ol a[aria-current]::before {
		content: '';
		position: absolute;
		left: 0;
		top: 12px;
		bottom: 12px;
		width: 2px;
		background: var(--lamp-deep);
	}
	.count {
		font-size: var(--fs-small);
		font-weight: var(--fw-body);
		color: var(--paper-ink-3);
	}

	/* the questions, every answer open */
	.doc {
		display: flex;
		flex-direction: column;
		gap: clamp(48px, 5vw, 80px);
	}
	article {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: 10px clamp(24px, 3vw, 48px);
		padding: clamp(22px, 2.2vw, 30px) 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	h3 {
		grid-row: 1 / span 2;
		font-size: clamp(18px, 1.4vw, 20px);
		font-weight: var(--fw-item);
		letter-spacing: -0.01em;
		color: var(--paper-ink);
	}
	.a {
		display: flex;
		flex-direction: column;
		gap: 10px;
		color: var(--paper-ink-2);
	}
	.actions {
		grid-column: 2;
		display: flex;
		flex-wrap: wrap;
		column-gap: 24px;
	}
	.actions a {
		display: inline-flex;
		align-items: center;
		min-height: 40px;
		color: var(--lamp-deep);
		font-weight: var(--fw-item);
		font-size: var(--fs-menu);
	}
	.actions a:hover {
		text-decoration-thickness: 2px;
	}

	.end {
		display: none;
	}
	@media (max-width: 960px) {
		article {
			grid-template-columns: minmax(0, 1fr);
		}
		h3 {
			grid-row: auto;
		}
		.actions {
			grid-column: 1;
		}
	}
	/* on a phone the contents is a row of the groups at the top, not held in the margin */
	@media (max-width: 720px) {
		.two {
			grid-template-columns: minmax(0, 1fr);
		}
		.index {
			position: static;
		}
		.index ol {
			display: flex;
			flex-wrap: wrap;
			column-gap: 24px;
			border-bottom: 1px solid var(--paper-rule);
		}
		.index li {
			border-bottom: 0;
		}
		.index ol a {
			padding: 0;
			gap: 8px;
			min-height: 44px;
		}
		.index ol a[aria-current]::before {
			display: none;
		}
		.index ol a[aria-current] {
			color: var(--paper-ink-3);
		}
		.index .more {
			display: none;
		}
		.doc .end {
			display: inline-block;
			align-self: flex-start;
			margin-top: 0;
		}
	}
</style>

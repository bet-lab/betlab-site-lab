<script lang="ts">
	// 과정생 포털: where the course is for this one student (the four steps, the one they are in), what
	// is due, the activities they can still join or have, their next meeting, and the latest posts of
	// the students' board. The sign-in is checked by the portal's layout, for every page under it.
	import { CURRICULUM, PORTAL, BOARD } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, iso, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	/** the board's latest posts, newest first */
	const latest = [...BOARD].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
</script>

<svelte:head>
	<title>{PORTAL.title} — {SITE.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="top">
	<div class="in">
		<p class="kicker">{SITE.name}</p>
		<h1>{PORTAL.title}</h1>
	</div>
</div>

	<div class="body board">
		<section class="where" aria-labelledby="where-head">
			<h2 class="rule-head" id="where-head">이수 흐름</h2>
			<ol>
				{#each CURRICULUM.flow as f, i (f.name)}
					<li class:past={i < PORTAL.stage} class:now={i === PORTAL.stage}>
						<span class="n num">{i + 1}</span>
						<span class="name">{f.name}</span>
						{#if i === PORTAL.stage}<span class="here">지금</span>{/if}
					</li>
				{/each}
			</ol>
			<p class="note">{PORTAL.stageNote}</p>
		</section>

		<section class="due" aria-labelledby="due-head">
			<h2 class="rule-head" id="due-head">다가오는 일</h2>
			<ul>
				{#each PORTAL.todo as t (t.what)}
					<li><time class="num" datetime={iso(t.when)}>{t.when}</time><span class="what">{t.what}</span><span class="at">{t.where}</span></li>
				{/each}
			</ul>
		</section>

		<section class="meet" aria-labelledby="meet-head">
			<h2 class="rule-head" id="meet-head">면담</h2>
			<p class="what">{PORTAL.meeting.what}</p>
			<p class="when">{PORTAL.meeting.when} · <span class="ok">{PORTAL.meeting.state}</span></p>
		</section>

		<section class="open" aria-labelledby="open-head">
			<h2 class="rule-head" id="open-head">비교과 활동</h2>
			<ul>
				{#each PORTAL.open as o (o.title)}
					<li>
						<span class="what">{o.title}</span>
						<span class="state" class:can={o.state === '신청 가능'}>{o.state}</span>
					</li>
				{/each}
			</ul>
		</section>

		<section class="posts" aria-labelledby="posts-head">
			<h2 class="rule-head" id="posts-head">과정생 게시판</h2>
			<ul>
				{#each latest as p (p.id)}
					<li>
						<a href={to(`portal/board/${p.id}/`)}>
							<span class="k">{p.kind}</span>
							<span class="t">{p.title}</span>
							<time class="num" datetime={iso(p.date)}>{p.date}</time>
						</a>
					</li>
				{/each}
			</ul>
			<a class="more under" href={to('portal/board/')}>게시판 전체 보기</a>
		</section>
	</div>

<style>
	.top {
		background: var(--ground);
		color: var(--ink);
		padding: calc(var(--head-h) + 48px) var(--pad) 40px;
	}
	.in {
		max-width: var(--max);
		margin: 0 auto;
	}
	.kicker {
		font-size: var(--fs-small);
		color: var(--ink-3);
	}
	h1 {
		margin-top: 8px;
		font-size: var(--fs-head);
	}
	.board {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		gap: clamp(40px, 4vw, 56px) clamp(24px, 3vw, 48px);
		padding-top: clamp(48px, 5vw, 72px);
	}
	.where {
		grid-column: 1 / -1;
	}
	.due {
		grid-column: span 7;
	}
	.meet {
		grid-column: span 5;
	}
	.open {
		grid-column: span 5;
	}
	.posts {
		grid-column: span 7;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.where ol {
		list-style: none;
		margin: 24px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		border-top: 2px solid var(--paper-rule);
	}
	.where li {
		position: relative;
		display: flex;
		align-items: baseline;
		gap: 10px;
		padding-top: 14px;
		color: var(--paper-ink-3);
	}
	.where li.past,
	.where li.now {
		color: var(--paper-ink);
	}
	.where li.past::before,
	.where li.now::before {
		content: '';
		position: absolute;
		top: -2px;
		left: 0;
		right: 0;
		height: 2px;
		background: var(--paper-ink);
	}
	.where li.now::before {
		background: var(--lamp-deep);
		right: 50%;
	}
	.where .n {
		font-size: var(--fs-small);
	}
	.where .name {
		font-size: 20px;
		font-weight: var(--fw-head);
	}
	.here {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.note {
		margin-top: 16px;
		color: var(--paper-ink-2);
	}
	.due li {
		display: grid;
		grid-template-columns: 110px minmax(0, 1fr) auto;
		gap: 20px;
		align-items: baseline;
		padding: 14px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.due time,
	.posts time {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.what {
		font-weight: var(--fw-item);
	}
	.at {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.meet .what {
		margin-top: 16px;
		font-size: 20px;
	}
	.meet .when {
		margin-top: 6px;
		color: var(--paper-ink-2);
	}
	.ok {
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.open li {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding: 14px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.state {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		white-space: nowrap;
	}
	.state.can {
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.posts li a {
		display: grid;
		grid-template-columns: 56px minmax(0, 1fr) auto;
		gap: 16px;
		align-items: baseline;
		padding: 14px 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
	}
	.posts .k {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.posts .t {
		font-weight: var(--fw-item);
	}
	.posts li a:hover .t {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	@media (max-width: 960px) {
		.due,
		.meet,
		.open,
		.posts {
			grid-column: 1 / -1;
		}
	}
	@media (max-width: 720px) {
		.where ol {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: 20px;
		}
		.due li {
			grid-template-columns: minmax(0, 1fr);
			gap: 2px;
		}
		.posts li a {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 2px 16px;
		}
		.posts .k {
			grid-column: 1 / -1;
		}
	}
</style>

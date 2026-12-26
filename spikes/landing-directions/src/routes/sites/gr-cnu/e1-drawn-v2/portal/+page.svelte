<script lang="ts">
	// The portal: what is coming in the term, the work outside the classes, and the board. What is under way and what is over
	// is told by the day it is opened; all of it is drawn in the browser, once the way in has been taken (+layout.svelte).
	import { STORIES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { PLAN } from '#lib/gr-cnu/e1-drawn-v2/programme.js';
	import { PORTAL, SITE, iso, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import BoardList from '#lib/gr-cnu/e1-drawn-v2/student/BoardList.svelte';
	import { CALENDAR, SOURCE, during, endOf, today, type Day } from '#lib/gr-cnu/e1-drawn-v2/student/calendar.js';
	import { KEPT, posts, type Activity } from '#lib/gr-cnu/e1-drawn-v2/student/course.js';
	import { ORDER, PAPERS } from '#lib/gr-cnu/e1-drawn-v2/student/guides.js';
	import Rows from '#lib/gr-cnu/e1-drawn-v2/student/Rows.svelte';
	import { getStudent } from '#lib/gr-cnu/e1-drawn-v2/student/session.js';
	import When from '#lib/gr-cnu/e1-drawn-v2/student/When.svelte';

	/** How many of what is over are shown before the rest is asked for. */
	const FEW = 4;

	const student = getStudent();
	const day = today();
	const coming = CALENDAR.filter((d) => endOf(d) >= day);
	const past = CALENDAR.filter((d) => endOf(d) < day).reverse();
	const open = (KEPT?.open ?? []).filter((a) => endOf(a) >= day);
	const done = KEPT?.done ?? [];
	/** The term it is: -1 before the first, and past the last once they are over. */
	const term = !KEPT ? -1 : day > KEPT.until ? KEPT.terms.length : KEPT.terms.findLastIndex((t) => t.from <= day);
	let notice = $state('');

	function toggle(id: string, title: string) {
		const applied = student.activities.includes(id);
		student.activities = applied ? student.activities.filter((key) => key !== id) : [...student.activities, id];
		notice = title + (applied ? ' 신청을 취소했습니다.' : ' 신청을 기록했습니다.');
	}
</script>

<svelte:head>
	<title>{PORTAL.label} — {SITE.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet date(d: Day)}
	<p class="what">{d.title}{#if during(d, day)}{' '}<span class="state accent">진행 중</span>{/if}</p>
	{#each d.note ?? [] as line, i (i)}<p class="muted">{line}</p>{/each}
	{#if d.lead}<a class="under small" href={to(d.lead.path)}>{d.lead.label}</a>{/if}
{/snippet}

{#snippet activity(a: Activity)}
	<p class="what">
		{#if STORIES.some((s) => s.id === a.story)}<a class="quiet-link" href={to(`news/stories/${a.story}/`)}>{a.title}</a>{:else}{a.title}{/if}
	</p>
{/snippet}

<div class="mast">
	<div class="frame overview">
		<div>
			<p class="kicker">{SITE.house}</p>
			<h1>{PORTAL.label}</h1>
		</div>
		{#if KEPT}
			<section aria-labelledby="terms-head">
				<h2 id="terms-head">{KEPT.cohort} 이수 기간</h2>
				<ol>
					{#each KEPT.terms as t, i (t.from)}
						<li class:done={i < term} aria-current={i === term ? 'step' : undefined}>
							<span class="num">{t.year}</span>
							<p>{t.term}{#if i === term}{' '}<span>현재</span>{/if}</p>
						</li>
					{/each}
				</ol>
				{#if PLAN}<p class="kicker">길게는 {PLAN.length.most}에 걸쳐 이수할 수 있습니다.</p>{/if}
			</section>
		{/if}
	</div>
</div>

<div class="body dashboard">
	<section aria-labelledby="calendar-head">
		<h2 class="rule-head" id="calendar-head">학사 일정 <time class="num" datetime={iso(day)}>오늘 {day}</time></h2>
		{#if coming.length}
			<Rows rows={coming} row={date} />
		{:else}
			<p class="none">다음 학기 일정은 학교 누리집에서 확인해 주세요.</p>
		{/if}
		<a class="more under" href={SOURCE.href} target="_blank" rel="noopener">{SOURCE.label} ↗</a>
		{#if past.length}
			<details>
				<summary>지난 일정</summary>
				<Rows rows={past} row={date} />
			</details>
		{/if}
	</section>

	<section class="activities" aria-labelledby="activity-head">
		<h2 class="rule-head" id="activity-head">비교과 활동</h2>
		{#if open.length}
			<p class="none">신청 내역은 이 브라우저 탭에만 남고 사업단에 전송되지 않습니다.</p>
			<ul>
				{#each open as a (a.id)}
					{@const applied = student.activities.includes(a.id)}
					<li>
						<div>
							<When of={a} />
							<p class="what">{a.title}{#if applied}{' '}<span class="state accent">신청함</span>{/if}</p>
						</div>
						<button type="button" class="action" class:quiet={applied} aria-label={a.title + (applied ? ' 신청 취소' : ' 신청')} onclick={() => toggle(a.id, a.title)}>{applied ? '신청 취소' : '신청'}</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="none">지금 신청을 받는 활동이 없습니다. 새 활동은 단체 대화방에 공지합니다.</p>
		{/if}
		<ul>
			<li>
				<div>
					<p class="what">활동계획서·활동보고서{#if student.papers.length}{' '}<span class="state accent">{student.papers.length}건 제출함</span>{/if}</p>
					<a class="under small" href={to(`portal/board/${ORDER}/`)}>활동을 인정받는 순서</a>
				</div>
				<a class="action" href={to(`portal/board/${PAPERS}/#papers`)}>서류 제출</a>
			</li>
		</ul>
		{#if done.length}
			<h3 class="rule-head">지난 활동</h3>
			<Rows rows={done.slice(0, FEW)} row={activity} />
			{#if done.length > FEW}
				<details>
					<summary>이전 활동 {done.length - FEW}건</summary>
					<Rows rows={done.slice(FEW)} row={activity} />
				</details>
			{/if}
		{/if}
		<p class="sr" role="status">{notice}</p>
	</section>

	<section class="posts" aria-labelledby="posts-head">
		<h2 class="rule-head" id="posts-head">과정생 게시판</h2>
		<BoardList posts={posts.slice(0, 5)} kinds />
		<a class="more under" href={to('portal/board/')}>게시판 전체 보기</a>
	</section>
</div>

<style>
	.overview, .dashboard {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(36px, 5vw, 80px);
	}
	.overview { align-items: end; grid-template-columns: 4fr 7fr; }
	.kicker, .overview h2 { font-size: var(--fs-small); color: var(--ink-2); }
	#calendar-head { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
	ol, ul { padding: 0; list-style: none; }
	ol {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		margin: 16px 0 12px;
	}
	ol li {
		padding-top: 12px;
		border-top: 1px solid var(--ink-3);
		color: var(--ink-2);
	}
	ol li.done { border-color: var(--paper); color: var(--ink); }
	ol li[aria-current] { border-color: var(--glow); color: var(--glow); }
	ol p { font-weight: var(--fw-item); }
	ol span { font-size: var(--fs-tiny); }
	ol p span { margin-left: 6px; }
	h3 { margin-top: 36px; }
	ul li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 16px 0;
		gap: 12px;
		border-bottom: 1px solid var(--paper-rule);
	}
	.activities { --when: 9em; }
	.none { padding: 16px 0; border-bottom: 1px solid var(--paper-rule); color: var(--paper-ink-2); }
	.what { font-weight: var(--fw-item); text-wrap: pretty; }
	.small { display: inline-block; font-size: var(--fs-small); padding-block: 4px; }
	.quiet-link { text-decoration: none; }
	.quiet-link:is(:hover, :focus-visible) {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	.state { display: inline-block; font-size: var(--fs-small); margin-inline-start: 6px; }
	.action { min-width: 100px; }
	details { margin-top: 8px; }
	summary { cursor: pointer; width: fit-content; padding: 12px 0; font-size: var(--fs-small); }
	summary:hover { color: var(--lamp-deep); }
	.posts { grid-column: 1 / -1; }
	@media (max-width: 960px) {
		.overview { grid-template-columns: 1fr; gap: 28px; }
	}
	@media (max-width: 760px) {
		.dashboard { grid-template-columns: minmax(0, 1fr); }
	}
	@media (max-width: 520px) {
		ol p { font-size: var(--fs-small); }
		.action { min-width: 88px; padding-inline: 12px; }
	}
</style>

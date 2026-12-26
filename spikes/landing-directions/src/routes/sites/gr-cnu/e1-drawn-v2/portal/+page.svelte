<script lang="ts">
	import { PORTAL } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, iso, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import BoardList from '#lib/gr-cnu/e1-drawn-v2/student/BoardList.svelte';
	import { STAGES, activities, courseDate as today, midterm, review, stage } from '#lib/gr-cnu/e1-drawn-v2/student/course.js';
	import { getStudent } from '#lib/gr-cnu/e1-drawn-v2/student/session.js';

	const student = getStudent();
	const reviewPage = to(`portal/board/${review.id}/`);
	const open = activities.filter(a => a.date >= today);
	const applying = $derived(open.filter(a => student.activities.includes(a.id)).length);
	let notice = $state('');

	function toggle(id: string, title: string) {
		const applied = student.activities.includes(id);
		student.activities = applied ? student.activities.filter(key => key !== id) : [...student.activities, id];
		notice = title + (applied ? ' 신청을 취소했습니다.' : ' 신청을 기록했습니다.');
	}
</script>

<svelte:head>
	<title>{PORTAL.title} — {SITE.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="mast">
	<div class="frame overview">
		<div>
			<p class="kicker">{SITE.house}</p>
			<h1>{PORTAL.title}</h1>
		</div>
		<section aria-labelledby="progress-head">
			<h2 id="progress-head">이수 단계</h2>
			<ol>
				{#each STAGES as name, index (name)}
					<li class:done={index < stage} aria-current={index === stage ? 'step' : undefined}>
						<span class="num">{index + 1}단계</span>{name}
						{#if index === stage}<span class="here">현재</span>{/if}
					</li>
				{/each}
			</ol>
		</section>
	</div>
</div>

<div class="body dashboard">
	<section aria-labelledby="review-head">
		<h2 class="rule-head" id="review-head">나의 수업 <time class="num" datetime={iso(today)}>{today} 기준</time></h2>
		<h3>기말 리뷰</h3>
		<p class="intro">맡은 건물의 진단 결과와 개선안을 발표합니다. 단면도와 입면도는 같은 축척으로 준비해 주세요.</p>
		<ul>
			<li>
				<div>
					<time class="muted num" datetime={iso(review.due)}>{review.due}</time>
					<p>발표 자료<span class="state accent">{student.submission ? '제출함' : today > review.due ? '마감' : '미제출'}</span></p>
				</div>
				<a class="action" href={reviewPage + '#submission'}>{student.submission || today > review.due ? '제출 내역' : '자료 제출'}</a>
			</li>
			<li>
				<div>
					<time class="muted num" datetime={iso(review.presentation)}>{review.presentation}</time>
					<p>조별 발표{today > review.presentation ? ' 종료' : ''}</p>
				</div>
				<a class="action quiet" href={reviewPage}>발표 순서</a>
			</li>
		</ul>
		<details>
			<summary>지난 일정</summary>
			<p class="muted"><time class="num" datetime={iso(PORTAL.todo[2].when)}>{PORTAL.todo[2].when}</time>　{PORTAL.todo[2].what}</p>
			<p class="muted"><span class="num">{PORTAL.meeting.when}</span>　{PORTAL.meeting.what}</p>
			<a class="more under" href={to(`portal/board/${midterm.id}/`)}>중간 리뷰 발표 순서</a>
		</details>
	</section>

	<section aria-labelledby="activity-head">
		<h2 class="rule-head" id="activity-head">비교과 활동</h2>
		<h3>활동 신청{#if applying}{' '}<span class="count num">{applying}건 신청함</span>{/if}</h3>
		<p class="intro">신청과 제출 내역은 이 브라우저 탭에만 남고,<br />사업단에는 전송되지 않습니다.</p>
		<ul>
			{#each open as activity (activity.id)}
				{@const applied = student.activities.includes(activity.id)}
				<li>
					<div>
						<time class="muted num" datetime={iso(activity.date)}>{activity.date}</time>
						<p>{activity.title}{#if applied}{' '}<span class="state accent">신청함</span>{/if}</p>
					</div>
					<button type="button" class="action" class:quiet={applied}
						aria-label={activity.title + (applied ? ' 신청 취소' : ' 신청')}
						onclick={() => toggle(activity.id, activity.title)}>{applied ? '신청 취소' : '신청'}</button>
				</li>
			{:else}
				<li>현재 신청할 수 있는 활동이 없습니다.</li>
			{/each}
		</ul>
		<p class="sr" role="status">{notice}</p>
	</section>

	<section class="posts" aria-labelledby="posts-head">
		<h2 class="rule-head" id="posts-head">과정생 게시판</h2>
		<BoardList limit={4} />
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
	#review-head { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
	ol, ul { padding: 0; list-style: none; }
	ol {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		margin-top: 16px;
	}
	ol li {
		display: flex;
		align-items: baseline;
		gap: 8px;
		padding-top: 12px;
		border-top: 1px solid var(--ink-3);
		color: var(--ink-2);
	}
	ol li.done { border-color: var(--paper); color: var(--ink); }
	ol li[aria-current] { border-color: var(--glow); color: var(--glow); font-weight: var(--fw-item); }
	ol span { font-size: var(--fs-tiny); }
	h3 { margin-top: 20px; font-size: var(--fs-head); }
	.count { font-size: var(--fs-small); color: var(--lamp-deep); margin-left: 8px; font-weight: var(--fw-item); }
	.intro { margin: 10px 0 12px; color: var(--paper-ink-2); max-width: 30em; min-height: 3.4em; }
	ul li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 16px 0;
		gap: 12px;
		border-bottom: 1px solid var(--paper-rule);
	}
	li p { font-weight: var(--fw-item); }
	.state { display: inline-block; font-size: var(--fs-small); margin-inline-start: 8px; }
	.action { min-width: 100px; }
	details { margin-top: 8px; font-size: var(--fs-small); }
	summary { cursor: pointer; width: fit-content; padding: 12px 0; }
	summary:hover { color: var(--lamp-deep); }
	.posts { grid-column: 1 / -1; }
	@media (max-width: 960px) {
		.overview { grid-template-columns: 1fr; gap: 28px; }
	}
	@media (max-width: 760px) {
		.dashboard { grid-template-columns: minmax(0, 1fr); }
		.intro { min-height: auto; }
	}
	@media (max-width: 640px) {
		ol { column-gap: 0; }
	}
	@media (max-width: 520px) {
		ol li { gap: 6px; padding-top: 6px; font-size: var(--fs-small); }
		.action { min-width: 88px; padding-inline: 12px; }
	}
</style>

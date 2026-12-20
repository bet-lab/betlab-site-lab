<script lang="ts">
	// 자주 묻는 질문: the questions in their groups, each opening on its answer. They open without
	// script; a group's name above narrows the list.
	import { round } from '#lib/gr-cnu/e1-drawn-v2/guide/admissions.js';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { FAQ } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, to, type Link } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const contact = { label: '사업단에 문의할 글 작성', path: 'about/#contact' };
	const start = { label: '지원서 작성', path: 'apply/#start' };
	const schedule = '모집 일정은 어디에서 확인하나요?';
	const guide = { label: '지원 자격과 제출 서류 확인', path: 'apply/#guide' };
	const semester = { label: '1학기 과목과 일정 보기', path: 'curriculum/#semester' };

	/** Use the question, never its position in a filtered list, to choose the next action. */
	const links = new Map<string, Link[]>([
		['그린리모델링은 집을 고치는 일인가요?', [{ label: '그린리모델링 대상 알아보기', path: 'gr/#who-head' }]],
		['새로 짓는 것과 무엇이 다른가요?', [{ label: '고치기 전후 비교하기', path: 'gr/#compare' }]],
		['무엇을 배우는 과정인가요?', [{ label: '전공별 탐구 주제 보기', path: 'curriculum/#fields' }]],
		['과목과 일정은 어디에서 보나요?', [semester, { label: '학사 공지 보기', path: 'news/notices/?kind=학사' }]],
		[schedule, [guide, start, { label: '모집 공지 보기', path: 'news/notices/2026-12-08-apply/' }]],
		['로그인은 누가 하나요?', [{ label: '로그인', path: 'login/' }, { label: '계정 문의하기', path: 'about/?topic=account#contact' }]],
		['활동 사진은 누가 올리나요?', [{ label: '활동 사진 보기', path: 'activity/' }]]
	]);
	const questions = [
		...FAQ.map((item) => ({
			...item,
			q: item.q === '그린리모델링은 집을 고치는 일인가요?' ? '주택만 고칠 수 있나요?' : item.q,
			a: item.q === schedule ? [
				`${round.term} 과정생 모집 · ${round.status}`,
				`접수 시작은 ${round.opens}이며 마감은 ${round.closes}입니다.`,
				`모집 대상은 ${round.audience}입니다. 모집 공지와 지원 안내에서 요강을 내려받을 수 있습니다.`
			] : item.q === '과목과 일정은 어디에서 보나요?'
				? ['교육과정에서 월별 교과 주제와 비교과 활동을 함께 확인할 수 있습니다.'] : item.a,
			actions: links.get(item.q) ?? [contact]
		})),
		{
			group: '지원',
			q: '저장하면 접수가 끝나나요?',
			a: ['아니요. 작성한 지원서는 이 탭에만 저장되며 사업단에 제출되지 않습니다. 저장을 취소하면 선택한 내용을 수정할 수 있습니다.', round.filing],
			actions: [start, guide]
		},
		{
			group: '지원',
			q: '제 전공으로 지원할 수 있나요?',
			a: [`${round.term} 모집 대상은 ${round.audience}입니다. ${round.eligibility}`],
			actions: [guide, contact]
		}
	];
	const GROUPS = [...new Set(questions.map((q) => q.group))];
	let group = $state<string | null>(null);
	const shown = $derived(group ? questions.filter((q) => q.group === group) : questions);
</script>

<svelte:head>
	<title>자주 묻는 질문 — {SITE.name}</title>
	<meta name="description" content="그린리모델링과 과정, 지원, 사이트 이용에 관해 자주 묻는 질문." />
</svelte:head>

<PageHead title={{ d: ['자주 묻는 질문'], p: ['자주 묻는 질문'] }} lead="교육과정과 지원 준비, 사이트 이용에 관한 답을 찾고 필요한 페이지로 바로 이동하세요." />

<div class="body">
	<div class="groups" role="group" aria-label="질문 분류">
		<button type="button" aria-pressed={group === null} onclick={() => (group = null)}>전체</button>
		{#each GROUPS as g (g)}
			<button type="button" aria-pressed={group === g} onclick={() => (group = g)}>{g}</button>
		{/each}
	</div>
	<p class="sr" role="status">{group ?? '전체'} 질문 {shown.length}개</p>
	<ul class="qs">
		{#each shown as q (q.q)}
			<li>
				<details>
					<summary><span class="g">{q.group}</span><span class="q">{q.q}</span><span class="mark" aria-hidden="true"></span></summary>
					<div class="a">
						{#each q.a as a (a)}<p>{a}</p>{/each}
						<div class="actions">
							{#each q.actions as action (action.path)}
								<a class="under" href={to(action.path)}>{action.label}</a>
							{/each}
						</div>
					</div>
				</details>
			</li>
		{/each}
	</ul>
	<a class="more under" href={to('about/') + '#contact'}>다른 질문은 사업단에 문의하기</a>
</div>

<style>
	.groups {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 28px;
	}
	.groups button {
		font: inherit;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
		background: none;
		border: 1px solid var(--paper-rule);
		min-height: 36px;
		padding: 0 16px;
		cursor: pointer;
	}
	.groups button:hover {
		border-color: var(--paper-ink-3);
		color: var(--paper-ink);
	}
	.groups button[aria-pressed='true'] {
		background: var(--paper-ink);
		border-color: var(--paper-ink);
		color: var(--paper);
	}
	.qs {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	li {
		border-bottom: 1px solid var(--paper-rule);
	}
	summary {
		display: grid;
		grid-template-columns: 120px minmax(0, 1fr) 20px;
		gap: clamp(20px, 3vw, 40px);
		align-items: baseline;
		padding: 20px 0;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.g {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.q {
		font-size: 17px;
		font-weight: var(--fw-item);
		text-wrap: balance;
	}
	summary:hover .q {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	/* open and shut: a pencil cross that loses its upright */
	.mark {
		position: relative;
		width: 14px;
		height: 14px;
		align-self: center;
	}
	.mark::before,
	.mark::after {
		content: '';
		position: absolute;
		left: 0;
		top: 6.5px;
		width: 14px;
		height: 1px;
		background: var(--paper-ink);
		transition: transform 200ms ease;
	}
	.mark::after {
		transform: rotate(90deg);
	}
	details[open] .mark::after {
		transform: rotate(0deg);
	}
	.a {
		padding: 0 0 24px calc(120px + clamp(20px, 3vw, 40px));
		display: flex;
		flex-direction: column;
		gap: 12px;
		color: var(--paper-ink-2);
		max-width: calc(var(--measure) + 160px);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		column-gap: 24px;
	}
	.actions a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--lamp-deep);
		font-weight: var(--fw-item);
		font-size: var(--fs-menu);
	}
	.actions a:hover {
		text-decoration-thickness: 2px;
	}
	@media (prefers-reduced-motion: reduce) {
		.mark::after {
			transition: none;
		}
	}
	@media (pointer: coarse) {
		.groups button {
			min-height: 44px;
		}
	}
	@media (max-width: 720px) {
		summary {
			grid-template-columns: minmax(0, 1fr) 20px;
			gap: 4px 16px;
		}
		.g {
			grid-column: 1 / -1;
		}
		.a {
			padding-left: 0;
		}
	}
</style>

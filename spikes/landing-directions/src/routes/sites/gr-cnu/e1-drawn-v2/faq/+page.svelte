<script lang="ts">
	// 자주 묻는 질문: the questions in their groups, each opening on its answer and the pages that answer
	// it further. They open without script; a group's name above narrows the list.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { FAQ } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { LOCATION } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, to, type Link } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	type Asked = { group: string; q: string; a: string[]; actions: Link[] };
	/** E1's answer to a question, by the question */
	const e1 = (q: string) => FAQ.find((item) => item.q === q)!.a;

	const questions: Asked[] = [
		{
			group: '그린리모델링',
			q: '주택만 고칠 수 있나요?',
			a: e1('그린리모델링은 집을 고치는 일인가요?'),
			actions: [{ label: '그린리모델링이란?', path: 'gr/' }]
		},
		{
			group: '그린리모델링',
			q: '새로 짓는 것과 무엇이 다른가요?',
			a: e1('새로 짓는 것과 무엇이 다른가요?'),
			actions: [{ label: '그린리모델링이란?', path: 'gr/' }]
		},
		{
			group: '과정',
			q: '무엇을 배우는 과정인가요?',
			a: [
				'오래된 건물 한 채를 읽고, 탄소를 덜 쓰는 건물로 다시 그리고, 고친 만큼 확인하는 일을 배웁니다. 두 전공이 기초와 심화를 거쳐 종합설계에서 만납니다.'
			],
			actions: [{ label: '이수 체계', path: 'curriculum/' }]
		},
		{
			group: '과정',
			q: '다른 전공의 과목도 듣나요?',
			a: ['네. 한 학부 안의 두 전공이라 서로의 과목을 듣습니다. 심화의 코어와 종합설계는 두 전공이 함께 합니다.'],
			actions: [{ label: '이수 체계', path: 'curriculum/' }]
		},
		{
			group: '과정',
			q: '과목과 일정은 어디에서 보나요?',
			a: ['단계마다 듣는 과목은 교과목 쪽에 있습니다. 이번 학기에 여는 과목과 시간표는 공지의 학사 분류로 알립니다.'],
			actions: [
				{ label: '교과목', path: 'curriculum/courses/' },
				{ label: '학사 공지', path: 'news/notices/?kind=학사' }
			]
		},
		{
			group: '지원',
			q: '누가 지원할 수 있나요?',
			a: ['건축학부의 두 전공, 건축공학전공과 건축 · 도시설계전공의 재학생이 지원할 수 있습니다. 학년과 이수 학점, 평점 기준은 회차마다 모집 요강에 적습니다.'],
			actions: [{ label: '모집 안내', path: 'apply/' }]
		},
		{
			group: '지원',
			q: '어떻게 뽑나요?',
			a: ['학업계획서와 지원동기서로 서류를 보고, 면접에서 진로 계획과 참여 의지를 듣습니다. 둘을 함께 보고 뽑습니다.'],
			actions: [{ label: '선발 절차', path: 'apply/' }]
		},
		{
			group: '지원',
			q: '모집 일정은 어디에서 확인하나요?',
			a: e1('모집 일정은 어디에서 확인하나요?'),
			actions: [{ label: '모집 공지', path: 'news/notices/?kind=모집' }]
		},
		{
			group: '지원',
			q: '장학은 어떻게 받나요?',
			a: ['이수한 학점이 단계에 이를 때마다 받습니다. 공모전이나 학회 발표처럼 교과 밖에서 거둔 성과에는 장려금이 따로 있습니다.'],
			actions: [{ label: '장학 제도', path: 'apply/scholarship/' }]
		},
		{
			group: '사이트',
			q: '로그인은 누가 하나요?',
			a: e1('로그인은 누가 하나요?'),
			actions: [
				{ label: '로그인', path: 'login/' },
				{ label: '계정 문의', path: 'about/location/#contact' }
			]
		},
		{
			group: '사이트',
			q: '활동 사진은 누가 올리나요?',
			a: e1('활동 사진은 누가 올리나요?'),
			actions: [{ label: '활동 사진', path: 'activity/' }]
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

<PageHead title={{ d: ['자주 묻는 질문'], p: ['자주 묻는 질문'] }} lead="그린리모델링과 과정, 지원, 사이트 이용에 관해 자주 묻는 것들입니다." />

<div class="body tabs"><PartTabs /></div>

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
	<p class="more">다른 질문은 <a class="under" href="mailto:{LOCATION.mail}">{LOCATION.mail}</a></p>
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
		width: 13px;
		height: 13px;
		align-self: center;
	}
	.mark::before,
	.mark::after {
		content: '';
		position: absolute;
		left: 0;
		top: 6px;
		width: 13px;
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

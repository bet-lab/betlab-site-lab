<script lang="ts">
	/** Build a message from public topics only. Nothing is stored or sent to the department. */
	import { page } from '$app/state';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { ABOUT_PAGE, POSTS } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { TERM } from '#lib/gr-cnu/e1-drawn-v2/guide/term.js';
	import { SITE, own, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import '#lib/gr-cnu/e1-drawn-v2/guide/guide.css';

	const scenes = [
		{ id: 'a05', title: '과정생의 설계 실험', text: '작은도서관 창가에 앉은 사람의 눈높이에서 시작합니다. 모형에 겨울 볕을 비추고, 차양의 깊이를 바꿔 가며 책상에 드리운 그림자를 비교합니다.' },
		{ id: 'a10', title: '현장에서 만나는 실무자', text: '도면에 한 줄로 그린 단열층을 벽에 어떻게 고정할까요? 현장에서 단열판을 붙이는 순서와 창 둘레를 마감하는 손길을 따라갑니다.' },
		{ id: 'a01', title: '동료와 함께하는 설계 검토', text: '기존 단면에 개선안을 겹쳐 놓습니다. 어느 틈으로 열이 새는지, 창을 옮기면 실내는 어떻게 달라질지 조원들이 한 도면을 보며 토론합니다.' }
	];
	const topics = [
		{ label: '지원 자격', line: '지원 가능한 전공과 학적 기준을 알고 싶습니다.' },
		{ label: '서류와 마감', line: '지원서 양식과 제출 서류, 접수 방법과 마감 시각을 알려 주실 수 있을까요?' },
		{ label: '교육과정', line: '설계 스튜디오와 실습 일정은 어디에서 확인할 수 있을까요?' },
		{ label: '현장 답사', line: '현장 답사 일정과 참여 방법이 궁금합니다.' },
		{ label: '방문', line: '사업단을 방문할 수 있는 시간과 건물 위치를 알려 주시면 감사하겠습니다.' },
		{ label: '로그인', line: '과정생 포털 계정 발급과 비밀번호 재설정 절차를 알고 싶습니다.' }
	];

	let selected = $state<string[]>([]);
	let preview = $state<HTMLTextAreaElement>();
	let status = $state('');
	$effect(() => {
		const topic = page.url.searchParams.get('topic') === 'account' ? '로그인' : '지원 자격';
		selected = [topics.find((item) => item.label === topic)!.line];
		status = '';
	});
	const message = $derived(selected.length
		? `안녕하세요. ${TERM} 그린리모델링 과정에 관해 문의드립니다.\n\n${selected.join('\n')}\n\n감사합니다.`
		: '');

	/** If the clipboard is unavailable, select the current message for manual copying. */
	async function copyMessage() {
		const text = message;
		try {
			await navigator.clipboard.writeText(text);
			if (message === text) status = '문의 글을 복사했습니다.';
		} catch {
			if (message !== text) return;
			preview?.focus();
			preview?.select();
			status = '선택된 글을 기기의 복사 메뉴로 복사하세요.';
		}
	}
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={ABOUT_PAGE.lead} />
</svelte:head>

<PageHead title={ABOUT_PAGE.title} lead={ABOUT_PAGE.lead}>
	<a class="more under" href="#contact">위치와 문의</a>
</PageHead>

<section class="body" aria-labelledby="work-head">
	<div class="guide-split">
		<h2 class="sec-title" id="work-head">한 건물을 함께 읽는 사람들</h2>
		<p class="opening">창 하나를 고칠 때도 방 안에 드는 볕과 벽을 통해 빠져나가는 열을 함께 봅니다. 과정생은 현장에서 잰 값을 설계에 반영하고, 고치기 전과 후의 에너지 사용량을 비교합니다.</p>
	</div>
	<div class="scenes">
		{#each scenes as scene (scene.id)}
			{@const photo = POSTS.find((post) => post.id === scene.id)}
			<figure>
				{#if photo}
					<img src={own(photo.photo)} alt={photo.alt} decoding="async" loading="lazy" />
				{/if}
				<figcaption>
					<h3>{scene.title}</h3>
					<p>{scene.text}</p>
				</figcaption>
			</figure>
		{/each}
	</div>
	<div class="guide-links">
		<a class="under" href={to('activity/')}>활동 사진 더 보기</a>
		<a class="under" href={to('curriculum/') + '#fields'}>전공별 탐구 주제</a>
	</div>
</section>

<section class="body guide-split guide-anchor" id="contact" aria-labelledby="contact-head">
	<div>
		<h2 class="sec-title" id="contact-head">위치와 문의</h2>
		<address>
			<strong>{SITE.house} 사무실</strong>
			{ABOUT_PAGE.where.address.at(-1)} · 공과대학 2호관 310호
			<div class="phones">
				<a href="tel:0625301630">062-530-1630</a>
				<a href="tel:0625301957">062-530-1957</a>
			</div>
		</address>
		<p class="guide-note">학부 사무실에 그린리모델링 과정 담당자 연결을 요청하세요. 궁금한 내용을 고르면 문의 글을 미리 정리할 수 있습니다.</p>
		<div class="guide-links">
			<a class="under" href="https://archi.jnu.ac.kr/archi/index.do">건축학부 홈페이지</a>
			<a class="under" href={to('faq/')}>자주 묻는 질문</a>
			<a class="under" href={to('apply/') + '#guide'}>모집 요강</a>
		</div>
	</div>
	<div class="guide-sheet">
		<fieldset>
			<legend>문의할 내용 <span>여러 개 선택 가능</span></legend>
			<div class="topics">
				{#each topics as topic (topic.label)}
					<label>
						<input type="checkbox" value={topic.line} bind:group={selected} onchange={() => (status = '')} />
						{topic.label}
					</label>
				{/each}
			</div>
		</fieldset>
		<label class="message" for="message">문의 글</label>
		<textarea id="message" readonly value={message} bind:this={preview} rows={7} placeholder="문의할 내용을 한 가지 이상 골라 주세요."></textarea>
		<p class="guide-note">이곳에서 작성한 글은 자동으로 전송되지 않습니다.</p>
		<div class="guide-actions">
			<button type="button" class="primary" disabled={!message} onclick={copyMessage}>문의 글 복사</button>
			<span role="status">{status}</span>
		</div>
	</div>
</section>

<style>
	.opening, figcaption p {
		color: var(--paper-ink-2);
		max-width: 36em;
	}
	.opening {
		font-size: clamp(17px, 1.4vw, 20px);
	}
	.scenes {
		display: grid;
		grid-template-columns: 1.5fr 1fr 1fr;
		gap: clamp(18px, 2.2vw, 36px);
		margin-top: clamp(32px, 4vw, 56px);
	}
	figure {
		margin: 0;
	}
	img {
		display: block;
		width: 100%;
		height: clamp(300px, 28vw, 420px);
		object-fit: cover;
	}
	h3 {
		font-size: clamp(19px, 1.6vw, 23px);
		margin: 22px 0 10px;
	}
	address {
		margin-top: 24px;
		font-style: normal;
	}
	strong {
		display: block;
		font-weight: var(--fw-item);
	}
	.phones {
		display: flex;
		flex-wrap: wrap;
		gap: 0 20px;
		margin-top: 8px;
		font-variant-numeric: tabular-nums;
	}
	.phones a {
		line-height: 44px;
		text-underline-offset: 5px;
	}
	fieldset, legend {
		margin: 0;
		padding: 0;
		min-width: 0;
		border: 0;
	}
	legend, .message {
		font-weight: var(--fw-item);
	}
	legend span, .guide-actions span {
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	legend span {
		margin-left: 8px;
	}
	.topics {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 24px;
		margin-top: 8px;
	}
	.topics label {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
	}
	.topics input {
		width: 17px;
		height: 17px;
		margin: 0;
	}
	.guide-sheet .message {
		display: block;
		margin: 24px 0 10px;
		cursor: text;
	}
	textarea {
		display: block;
		resize: vertical;
		line-height: 1.6;
		word-break: keep-all;
	}
	.guide-sheet button:disabled {
		background: var(--paper-rule);
		color: var(--paper-ink-2);
		border-color: transparent;
		cursor: default;
	}
	@media (max-width: 900px) {
		.scenes {
			grid-template-columns: 1fr 1fr;
			row-gap: 36px;
		}
		figure:first-child {
			grid-column: 1 / -1;
		}
		img {
			height: auto;
			aspect-ratio: 1;
		}
		figure:first-child img {
			aspect-ratio: 3 / 2;
		}
	}
	@media (max-width: 580px) {
		.scenes {
			grid-template-columns: 1fr;
		}
	}
</style>

<script lang="ts">
	// The learning behind the five pictures and the strip that lets a reader visit any one again.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { to } from './site.js';
	import { SCENES } from './walk/copy.js';
	import { media } from './walk/media.js';

	const lessons = [
		{
			photo: media('lesson-thermal.webp'),
			alt: '두 손에 든 열화상 카메라의 화면. 벽은 따뜻한 주황색, 낡은 창틀은 푸른색으로 비치고 오른쪽 아래 모서리의 틈이 가장 짙은 남색이다. 창밖은 해 진 뒤의 건물이다.',
			title: '창틀의 온도를 읽습니다',
			text: '열화상 사진에서 온도 차가 큰 곳을 찾습니다. 그 자리를 단면도에 표시하고 단열재를 어디까지 이어야 할지 그려 봅니다.',
			path: 'curriculum/',
			label: '교육과정 살펴보기'
		},
		{
			photo: media('lesson-model.webp'),
			alt: '하얀 판지로 만든 열람실 모형을 작은 조명이 옆에서 비춘다. 한 손이 살 간격이 넓은 루버 틀을 끼우고 있고, 촘촘한 루버 뒤 책상에는 가는 그림자가, 넓은 루버 뒤 책상에는 굵은 빛줄기가 떨어진다.',
			title: '모형으로 볕의 길을 봅니다',
			text: '열람실 모형에 겨울 볕처럼 낮게 빛을 비춥니다. 루버의 간격을 바꿔 가며 책상 위에 드리우는 그림자를 비교합니다.',
			path: 'activity/',
			label: '활동 사진 보기'
		}
	];

	let lost = $state<Record<string, boolean>>({});
	let list = $state<HTMLOListElement>();
	let origin: App.PageState['grWalk'];

	/** Open an ordinary, reversible history entry without resetting the document or its strip.
	 * Modified clicks keep the native deep link. Revisiting again replaces the pending trip. */
	async function revisit(event: MouseEvent, building: number) {
		if (!list || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
		const link = event.currentTarget;
		if (!(link instanceof HTMLAnchorElement)) return;
		event.preventDefault();
		const grWalk = { building, top: link.getBoundingClientRect().top, left: list.scrollLeft };
		await goto(link.href, { shallow: true, replace: !!page.state.grWalk, state: { grWalk } });
	}

	// Browser Back and the visible return button traverse the very same entry. Restore the
	// horizontal strip first and focus without a second scroll. Forward replays the visit.
	$effect(() => {
		if (!list) return;
		const visit = page.state.grWalk;
		if (visit) {
			const target = document.getElementById(`walk-${visit.building}`);
			target?.scrollIntoView({ behavior: 'instant' });
			target?.focus({ preventScroll: true });
		} else if (origin) {
			const thumb = list.children[origin.building - 1]?.querySelector('a');
			if (thumb) {
				list.scrollLeft = origin.left;
				scrollBy({ top: thumb.getBoundingClientRect().top - origin.top, behavior: 'instant' });
				thumb.focus({ preventScroll: true });
			}
		}
		origin = visit;
	});
</script>

<section class="about" id="about" aria-labelledby="about-title" tabindex="-1">
	<h2 id="about-title">교육과 활동</h2>
	<div class="lessons">
		{#each lessons as lesson (lesson.path)}
			<a class="lesson" href={to(lesson.path)}>
				{#if !lost[lesson.path]}
					<span class="pic"><img src={lesson.photo} alt={lesson.alt} loading="lazy"
						decoding="async" onerror={() => (lost[lesson.path] = true)} /></span>
				{/if}
				<h3>{lesson.title}</h3>
				<p>{lesson.text}</p>
				<span class="under">{lesson.label}</span>
			</a>
		{/each}
	</div>
	<nav class="strip" aria-labelledby="strip-title">
		<h2 id="strip-title">다섯 장면 다시 보기</h2>
		<ol bind:this={list}>
			{#each SCENES as s, i (s.field)}
				<li>
					<a href="#walk-{i + 1}" onclick={(e) => revisit(e, i + 1)}>
						{#if !lost[s.field]}
							<span class="pic">
								<img src={media(`p/h${i + 1}a.webp`)} alt="" loading="lazy" decoding="async"
									width="1080" height="1350" onerror={() => (lost[s.field] = true)} />
							</span>
						{/if}
						<span class="field">{s.field}</span>
						<span class="building">{s.building}</span>
					</a>
				</li>
			{/each}
		</ol>
	</nav>
</section>

<style>
	.about {
		box-sizing: border-box;
		max-width: var(--max);
		margin: 0 auto;
		scroll-margin-top: var(--head-h);
		padding: clamp(52px, 7vw, 104px) var(--pad) clamp(64px, 8vw, 112px);
	}
	h2 {
		font-size: var(--fs-head);
		font-weight: var(--fw-scene);
		margin-bottom: clamp(24px, 3vw, 40px);
	}
	.lessons {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 44px);
	}
	.lessons .lesson {
		display: flex;
		flex-direction: column;
		align-items: start;
	}
	.lesson .pic {
		width: 100%;
		aspect-ratio: 3 / 2;
	}
	.lesson h3 {
		margin: 24px 0 10px;
		font-size: clamp(20px, 1.65vw, 24px);
		font-weight: var(--fw-item);
	}
	.lesson p {
		max-width: 32em;
		padding-bottom: 16px;
		color: var(--ink-2);
	}
	.lesson .under {
		margin-top: auto;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		text-decoration-color: var(--glow);
	}
	.lesson:is(:hover, :focus-visible) .under {
		color: var(--glow);
	}
	.strip {
		margin-top: clamp(64px, 8vw, 112px);
	}
	.strip h2 {
		font-size: var(--fs-body);
		font-weight: var(--fw-ui);
		padding-bottom: 14px;
		border-bottom: 1px solid var(--rule);
		margin-bottom: 22px;
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: clamp(10px, 1.4vw, 20px);
	}
	a {
		display: block;
		text-decoration: none;
	}
	.pic {
		display: block;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background: var(--ground-2);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 600ms cubic-bezier(0.2, 0.7, 0.2, 1), filter 300ms ease;
		filter: saturate(0.85) brightness(0.9);
	}
	a:hover img {
		transform: scale(1.04);
		filter: none;
	}
	@media (prefers-reduced-motion: reduce) {
		img {
			transition: filter 300ms ease;
		}
		a:hover img {
			transform: none;
		}
	}
	.field {
		display: block;
		margin-top: 12px;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--ink);
		transition: color 160ms ease;
	}
	.building {
		display: block;
		margin-top: 2px;
		font-size: var(--fs-small);
		color: var(--ink-3);
	}
	a:hover .field {
		color: var(--glow);
	}
	@media (max-width: 680px) {
		.lessons {
			grid-template-columns: minmax(0, 1fr);
			gap: 44px;
		}
		.lesson h3 {
			margin-top: 18px;
		}
	}
	@media (max-width: 860px) {
		ol {
			grid-template-columns: repeat(5, minmax(min(42vw, 216px), 1fr));
			overflow-x: auto;
			scroll-snap-type: x mandatory;
			margin: 0 calc(-1 * var(--pad));
			padding: 6px var(--pad) 8px;
			scroll-padding: 0 var(--pad);
		}
		li {
			scroll-snap-align: start;
		}
	}
</style>

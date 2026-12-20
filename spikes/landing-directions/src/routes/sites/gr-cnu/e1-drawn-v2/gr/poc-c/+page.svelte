<script lang="ts">
	// 그린리모델링이란?, laid out as a feature in a magazine: a cover picture beside the title, a
	// headline and a standfirst, the one building's five stills side by side across the spread, the
	// five steps as the feature's sections with a photograph each and a pull quote between them, a box
	// on the buildings it is for, the works as an index, and the landing's five buildings before and
	// after as a picture essay, one large and four small. The same two ways on close it.
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { FEATURE } from '#lib/gr-cnu/e1-drawn-v2/poc/gr/feature.js';
	import { GR } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SCENES } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import { SITE, film, to, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const labels = ['진단', '창호', '단열', '설비·지붕', '재측정'];
	const STILLS = [
		'해 질 녘 하늘 아래 선 낡은 4층 건물. 갈색 타일 외벽에 알루미늄 창이 줄지어 있고, 옥상에 노란 물탱크가 서 있다.',
		'같은 건물의 창이 모두 짙은 색 틀의 새 창으로 바뀌었다.',
		'같은 건물의 외벽이 밝은 회백색 외단열 마감으로 감싸였다.',
		'같은 건물의 옥상에 태양광 패널과 히트펌프 실외기가 놓였다.',
		'해가 지고, 고쳐진 건물의 창마다 불이 켜졌다.'
	];
	const pic = (i: number, when: 'b' | 'a', dir: 'd' | 'p') => walk(`${dir}/h${i + 1}${when}.webp`);
	const o = FEATURE.opener;
</script>

<svelte:head>
	<title>그린리모델링이란? — {SITE.name}</title>
	<meta name="description" content={GR.lead} />
</svelte:head>

<div class="cover"><PageHead title={GR.title} lead={GR.lead} picture={{ src: o.src, alt: o.alt, pos: '58% 50%' }} /></div>
<div class="body tabs"><PartTabs /></div>

<article class="feature" aria-labelledby="feature-head">
	<header class="body open">
		<h2 id="feature-head" class="headline"><Lines lines={FEATURE.title} /></h2>
		<div class="deck">
			<p>{FEATURE.standfirst}</p>
		</div>
	</header>

	<section class="body strip" aria-labelledby="strip-head">
		<h3 class="rule-head" id="strip-head">{FEATURE.stripHead}</h3>
		<ol>
			{#each GR.steps as s, i (s.name)}
				<li>
					<a href="#step-{i + 1}">
						<img src={film(`p/s${i}.webp`)} alt={STILLS[i]} loading="lazy" decoding="async" width="1080" height="1920" />
						<span class="cap"><span class="num">{i + 1}</span>{s.name}</span>
					</a>
				</li>
			{/each}
		</ol>
	</section>

	<div class="body sections">
		{#each GR.steps as s, i (s.name)}
			{@const f = FEATURE.steps[i]}
			<section class="part" class:flip={i % 2 === 1} class:tall={f.photo.h > f.photo.w} id="step-{i + 1}" aria-labelledby="step-{i + 1}-head">
				<figure>
					<img src={f.photo.src} alt={f.photo.alt} loading="lazy" decoding="async" width={f.photo.w} height={f.photo.h} />
					<figcaption>{f.photo.caption}</figcaption>
				</figure>
				<div class="words">
					<p class="rule-head"><span class="num">{i + 1}</span>{labels[i]}</p>
					<h3 id="step-{i + 1}-head">{s.name}</h3>
					<p class="lead">{s.text}</p>
					{#each f.paras as p (p)}<p>{p}</p>{/each}
				</div>
			</section>
			{#if i === 1}
				<blockquote class="quote">
					<p><Lines lines={FEATURE.quote} /></p>
				</blockquote>
			{/if}
		{/each}
	</div>
</article>

<section class="body who" aria-labelledby="who-head">
	<div class="box">
		<div class="box-head">
			<h2 class="sec-title" id="who-head"><Lines lines={GR.whoTitle} /></h2>
			<p>{GR.whoLead}</p>
		</div>
		<div class="cols">
			{#each GR.who as g (g.head)}
				<div>
					<h3>{g.head}</h3>
					<p class="run">{g.items.join(' · ')}</p>
				</div>
			{/each}
		</div>
	</div>
</section>

<section class="body works" aria-labelledby="works-head">
	<h2 class="sec-title" id="works-head"><Lines lines={GR.worksTitle} /></h2>
	<div class="index">
		{#each GR.works as g (g.head)}
			<div>
				<h3>{g.head}</h3>
				<ul>
					{#each g.items as it (it)}<li>{it}</li>{/each}
				</ul>
			</div>
		{/each}
	</div>
</section>

<section class="body pairs" aria-labelledby="pairs-head">
	<div class="pairs-head">
		<h2 class="sec-title" id="pairs-head"><Lines lines={GR.pairsTitle} /></h2>
		<p>다섯 건물의 고치기 전과 고친 뒤를 같은 자리에서 나란히 놓았습니다.</p>
	</div>
	<div class="essay">
		{#each SCENES as b, i (b.building)}
			<figure class="pair" class:big={i === 0}>
				<div class="two">
					<div class="shot">
						<img class="wide" src={pic(i, 'b', 'd')} alt={b.alt} loading="lazy" decoding="async" width="2560" height="1440" />
						<img class="tall" src={pic(i, 'b', 'p')} alt={b.alt} loading="lazy" decoding="async" width="1080" height="1350" />
						<span>고치기 전</span>
					</div>
					<div class="shot">
						<img class="wide" src={pic(i, 'a', 'd')} alt={b.altAfter} loading="lazy" decoding="async" width="2560" height="1440" />
						<img class="tall" src={pic(i, 'a', 'p')} alt={b.altAfter} loading="lazy" decoding="async" width="1080" height="1350" />
						<span>고친 뒤</span>
					</div>
				</div>
				<figcaption>
					<strong>{b.building}</strong>
					<span><Lines lines={b.change} /></span>
				</figcaption>
			</figure>
		{/each}
	</div>
</section>

<nav class="body ways" aria-label="이어서 보기">
	<a class="way" href={to('curriculum/')}><span class="k">교육과정</span><span class="l">이 일을 어떻게 배우는지</span></a>
	<a class="way" href={to('activity/')}><span class="k">활동 사진</span><span class="l">한 학기 동안 건물을 들여다본 날들</span></a>
</nav>

<style>
	/* the feature's opening: the headline across seven columns, the standfirst beside it */
	.open {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(24px, 4vw, 80px);
		align-items: end;
		padding-bottom: clamp(40px, 4.4vw, 64px);
	}
	.headline {
		font-size: var(--fs-reveal);
		color: var(--paper-ink);
	}
	.deck p {
		color: var(--paper-ink-2);
		max-width: 30em;
	}

	/* the five stills, side by side across the spread */
	.strip {
		padding-top: 0;
	}
	.strip ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: clamp(8px, 1vw, 16px);
		margin-top: 20px;
	}
	.strip a {
		display: block;
		text-decoration: none;
	}
	.strip img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		object-position: 50% 66%;
		background: var(--ground-2);
	}
	.cap {
		display: flex;
		gap: 10px;
		margin-top: 12px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		line-height: 1.5;
	}
	.cap .num {
		color: var(--lamp-deep);
	}
	.strip a:hover .cap,
	.strip a:focus-visible .cap {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}

	/* the five sections of the feature: a photograph and the words, sides changing */
	.sections {
		padding-top: 0;
	}
	.part {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(24px, 4vw, 80px);
		align-items: start;
		padding-block: clamp(36px, 4vw, 56px);
		border-top: 1px solid var(--paper-ink);
		scroll-margin-top: var(--anchor-offset);
	}
	.part.flip {
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
	}
	.part.flip figure {
		order: 2;
	}
	.part.tall {
		grid-template-columns: minmax(0, 4fr) minmax(0, 6fr);
	}
	.part.tall figure {
		max-width: 420px;
	}
	figure {
		margin: 0;
	}
	.part img {
		display: block;
		width: 100%;
		height: auto;
		background: var(--paper-rule);
	}
	figcaption {
		margin-top: 10px;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		max-width: 36em;
		text-wrap: balance;
	}
	.words {
		max-width: 31em;
	}
	.words .rule-head {
		display: flex;
		gap: 12px;
		margin-bottom: 20px;
	}
	.words .rule-head .num {
		color: var(--lamp-deep);
	}
	.words h3 {
		font-size: var(--fs-head);
	}
	.words .lead {
		margin-top: 14px;
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
	}
	.words p:not(.lead, .rule-head) {
		margin-top: 12px;
		color: var(--paper-ink-2);
	}
	.quote {
		margin: 0;
		padding: clamp(40px, 5vw, 72px) 0;
		border-top: 1px solid var(--paper-rule);
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 10fr);
	}
	.quote p {
		grid-column: 2;
		font-size: var(--fs-reveal);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
		color: var(--lamp-deep);
	}

	/* the box beside the feature: a sheet of tracing paper */
	.who {
		padding-top: 0;
	}
	.box {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		padding: clamp(28px, 4vw, 56px);
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: clamp(24px, 4vw, 64px);
	}
	.box-head p {
		margin-top: 14px;
		color: var(--paper-ink-2);
	}
	.cols {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(20px, 2.4vw, 40px);
	}
	.cols h3,
	.index h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		letter-spacing: 0;
		line-height: 1.5;
		padding-bottom: 12px;
		margin-bottom: 14px;
		border-bottom: 1px solid var(--paper-ink-3);
	}
	.run {
		font-size: 17px;
		font-weight: var(--fw-ui);
		line-height: 1.8;
	}

	/* the works as an index at the back of the issue */
	.works {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: clamp(24px, 4vw, 64px);
	}
	.index {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(20px, 2.4vw, 40px);
	}
	.index ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.index li {
		padding: 8px 0;
		font-size: 17px;
		font-weight: var(--fw-ui);
	}

	/* the picture essay: one pair large, four small */
	.pairs {
		padding-top: 0;
	}
	.pairs-head {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: clamp(24px, 4vw, 64px);
		align-items: baseline;
		margin-bottom: clamp(28px, 3vw, 44px);
	}
	.pairs-head p {
		color: var(--paper-ink-2);
		max-width: 34em;
	}
	.essay {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(32px, 3.4vw, 56px) clamp(20px, 2.4vw, 40px);
	}
	.pair {
		margin: 0;
	}
	.pair.big {
		grid-column: 1 / -1;
	}
	.two {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 4px;
	}
	.shot {
		position: relative;
	}
	.shot img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 9;
		object-fit: cover;
		background: var(--paper-rule);
	}
	.shot .tall {
		display: none;
	}
	.shot span {
		position: absolute;
		left: 10px;
		top: 10px;
		padding: 2px 8px;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--ink);
		background: rgb(11 20 32 / 0.78);
	}
	.pair figcaption {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 3fr);
		gap: 16px;
		margin-top: 12px;
		max-width: none;
	}
	.pair figcaption strong {
		font-weight: var(--fw-item);
		color: var(--paper-ink);
	}
	.pair:not(.big) figcaption {
		grid-template-columns: minmax(0, 1fr);
		gap: 2px;
	}

	.ways {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
		padding-top: 0;
	}
	.way {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 28px 0 32px;
		border-top: 1px solid var(--paper-ink);
		text-decoration: none;
	}
	.way .k {
		font-size: var(--fs-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.way .l {
		color: var(--paper-ink-3);
		font-size: var(--fs-small);
	}
	.way:hover .k {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
		text-decoration-color: var(--lamp-deep);
	}

	@media (max-width: 860px) {
		/* the cover picture under the title keeps its 4:3 in Safari as well, where a stretched grid
		   item with nothing in its flow would fold to no height */
		.cover :global(.pic) {
			align-self: start;
		}
		.open,
		.part,
		.part.flip,
		.part.tall,
		.box,
		.works,
		.pairs-head,
		.ways {
			grid-template-columns: minmax(0, 1fr);
		}
		.open {
			gap: 16px;
		}
		.part.flip figure {
			order: 0;
		}
		.part.tall figure {
			max-width: 70%;
		}
		.quote {
			grid-template-columns: minmax(0, 1fr);
		}
		.quote p {
			grid-column: 1;
		}
		.cols {
			grid-template-columns: minmax(0, 1fr);
		}
		/* the stills run across the screen, to be swiped */
		.strip ol {
			display: flex;
			overflow-x: auto;
			scroll-snap-type: x mandatory;
			margin-inline: calc(-1 * var(--pad));
			padding-inline: var(--pad);
			scroll-padding-inline: var(--pad);
			scrollbar-width: none;
		}
		.strip li {
			flex: 0 0 58%;
			scroll-snap-align: start;
		}
		.essay {
			grid-template-columns: minmax(0, 1fr);
		}
		.shot .wide {
			display: none;
		}
		.shot .tall {
			display: block;
			aspect-ratio: 4 / 5;
		}
		.pair figcaption {
			grid-template-columns: minmax(0, 1fr);
			gap: 2px;
		}
	}
	@media (max-width: 560px) {
		.index {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>

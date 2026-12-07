<script lang="ts">
	import { directions } from '#lib/directions.js';
	import { shortlist, roleTitle, type Role } from '#lib/shortlist.js';

	// List only studies whose route exists, so the index never links to a page that is not built yet.
	const built = new Set(
		Object.keys(import.meta.glob('/src/routes/*/+page.svelte')).map((p) => p.split('/')[3])
	);
	const available = directions.filter((d) => built.has(d.slug));

	// Shortlist entries joined with their study, in the order landing → research → undecided.
	const roles: Role[] = ['landing', 'research', 'undecided'];
	const picks = shortlist.flatMap((s) => {
		const d = available.find((x) => x.slug === s.slug);
		return d ? [{ ...s, label: d.label, nameKo: d.nameKo }] : [];
	});

	const rounds = [
		{
			round: 9,
			title: '9차 — 불이 켜지는 단면 모형',
			note: '땅속까지 자른 긴 모형 하나. 카메라가 시험 시추공 → 실험동 → 건물로 옮겨 가고 닿은 데까지 불이 들어온다'
		},
		{
			round: 8,
			title: '8차 — 앞선 계열을 생성 이미지·영상으로 다시 짓기',
			note: '렌즈·점묘·빛나는 선 계열에서 장치만 남기고 랜딩 전체를 새로 지었다(문 하나로 닫음)'
		},
		{
			round: 7,
			title: '7차 — 그림이 주가 되는 새 컨셉',
			note: '기존 계열을 잇지 않는 컨셉 다섯. 생성 이미지·영상 또는 스톡 위의 코드 그래픽(장면 3~5개, 글 최소)'
		},
		{
			round: 6,
			title: '6차 — 랜딩 후보를 디자인 완성도와 임팩트만으로',
			note: '주제 설명·논문·소프트웨어 구성을 걷어낸 수정판(장면 3~5개, 글 최소)'
		},
		{
			round: 5,
			title: '5차 — 점이 아닌 동적 그래픽',
			note: '1차 A·C·B 계열을 랜딩 전체로 확장 + 새 장치 둘(흐름선, 판독 렌즈)'
		},
		{
			round: 4,
			title: '4차 — 실사 점묘 계열을 랜딩 전체로',
			note: '실사 점묘, 움직이는 입자, 벡터 그래픽의 와우 순간'
		},
		{
			round: 3,
			title: '3차 — 컨셉을 먼저 정하고, 랜딩 처음부터 끝까지',
			note: '첫 화면만이 아니라 스크롤 전체의 흐름과 화면 구성'
		},
		{
			round: 2,
			title: '2차 — 랜딩의 시작점: 건물·도시·설비 + 데이터·베이지안·AI',
			note: '1차와 같은 디자인 언어, 장면과 카피만 다시'
		},
		{
			round: 1,
			title: '1차 — 지중 열교환 장면(연구 주제 애셋 후보로 보관)',
			note: '시각 품질 기준선'
		}
	];
</script>

<svelte:head>
	<title>betlab · landing direction spike</title>
</svelte:head>

<main>
	<h1>betlab landing — first-screen directions</h1>
	<p>Throwaway spike. Each page is one design direction, rendered in SvelteKit.</p>
	<p><a href="../board-v6/?v=compare"><b>시안 비교</b> — 차수별 랜딩의 전체 스크롤 녹화를 한 화면에서(보드의 비교 탭)</a></p>
	<p><a href="../refs/"><b>효과 참고</b> — 다른 사이트의 스크롤 효과 녹화와 컨셉 후보</a></p>

	<section class="shortlist">
		<h2>숏리스트 — 어디에 쓸 시안인가</h2>
		<p class="note">
			랜딩은 디자인 완성도와 임팩트만 본다. 주제를 깊게 설명하는 그림과 기법은 연구소개 페이지 후보로 모은다.
		</p>
		{#each roles as role (role)}
			{@const items = picks.filter((p) => p.role === role)}
			{#if items.length > 0}
				<h3>{roleTitle[role]}</h3>
				<ul>
					{#each items as p (p.slug)}
						<li>
							<a href="../{p.slug}/"><b>{p.label}</b> {p.nameKo}</a>
							<small>{p.note}{p.by === 'owner' ? ' (사용자 판정)' : ''}</small>
						</li>
					{/each}
				</ul>
			{/if}
		{/each}
	</section>

	{#each rounds.filter((r) => available.some((d) => d.round === r.round)) as r (r.round)}
		<section>
			<h2>{r.title}</h2>
			<p class="note">{r.note}</p>
			<ol>
				{#each available.filter((d) => d.round === r.round) as d (d.slug)}
					<li>
						<a href="../{d.slug}/"><b>{d.label}</b> {d.name} — {d.nameKo}</a>
						<small>primary reference: {d.primary}</small>
					</li>
				{/each}
			</ol>
		</section>
	{/each}
</main>

<style>
	main {
		max-width: 720px;
		margin: 64px auto;
		padding: 0 16px;
		font:
			16px/1.5 system-ui,
			sans-serif;
		color: #111;
	}
	h2 {
		margin: 40px 0 4px;
		font-size: 18px;
	}
	.note {
		margin: 0;
		color: #666;
	}
	.shortlist {
		margin-top: 32px;
		padding: 4px 20px 12px;
		background: #f1f1ee;
		border: 1px solid #d8d8d3;
	}
	.shortlist h2 {
		margin-top: 16px;
	}
	h3 {
		margin: 20px 0 0;
		font-size: 15px;
	}
	ul {
		margin: 0;
		padding-left: 1.1em;
	}
	li {
		margin: 12px 0;
	}
	small {
		display: block;
		color: #666;
	}
</style>

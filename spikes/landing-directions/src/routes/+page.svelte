<script lang="ts">
	import { directions } from '#lib/directions.js';

	// List only studies whose route exists, so the index never links to a page that is not built yet.
	const built = new Set(
		Object.keys(import.meta.glob('/src/routes/*/+page.svelte')).map((p) => p.split('/')[3])
	);
	const available = directions.filter((d) => built.has(d.slug));

	const rounds = [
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
	<p><a href="./k/"><b>시안 비교</b> — 3차·4차 랜딩의 전체 스크롤 녹화를 한 화면에서(원본과 수정판을 나란히)</a></p>
	<p><a href="./refs/"><b>효과 참고</b> — 다른 사이트의 스크롤 효과 녹화와 컨셉 후보</a></p>
	{#each rounds.filter((r) => available.some((d) => d.round === r.round)) as r (r.round)}
		<section>
			<h2>{r.title}</h2>
			<p class="note">{r.note}</p>
			<ol>
				{#each available.filter((d) => d.round === r.round) as d (d.slug)}
					<li>
						<a href="./{d.slug}/"><b>{d.label}</b> {d.name} — {d.nameKo}</a>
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
	li {
		margin: 12px 0;
	}
	small {
		display: block;
		color: #666;
	}
</style>

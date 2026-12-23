<script lang="ts">
	// Board v6 keyboard shortcuts, in the board's own words and grouped by where they work
	// (the v4 dialog kept v4's names). A shadcn Dialog with Kbd keys.
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import { bucketKeys } from '#lib/board-v2/model.js';
	import { bucketNames } from './facets.js';

	type Props = { open: boolean };
	let { open = $bindable() }: Props = $props();

	const groups: { title: string; rows: [string[], string][] }[] = [
		{
			title: '시안 탭',
			rows: [
				[['←', '→', '↑', '↓'], '다른 시안으로 (J · K도 같다)'],
				[['Shift', '←', '→'], '같은 시안의 앞 판 · 다음 판'],
				[['1', '2', '3', '4'], bucketKeys.map((b) => bucketNames.study[b]).join(' · ')],
				[['+', '−'], '좋아요 · 싫어요'],
				[['0'], '평가 지우기'],
				[['N'], '메모 쓰기'],
				[['R'], '요청에 담기 · 빼기'],
				[['Enter'], '흐름 보기'],
				[['Esc'], '메모 칸에서: 저장하고 나오기 (어느 탭에서나)']
			]
		},
		{
			title: '요소 탭 (격자 · 하나씩)',
			rows: [
				[['←', '→', '↑', '↓'], '옮기기 (Shift와 함께: 여러 개 고르기)'],
				[['Enter'], '크게 보기'],
				[['1', '2', '3', '4'], bucketKeys.map((b) => bucketNames.element[b]).join(' · ')],
				[['+', '−'], '좋아요 · 싫어요'],
				[['0'], '평가 지우기'],
				[['N'], '메모 쓰기'],
				[['R'], '요청에 담기 · 빼기'],
				[['/'], '검색'],
				[['Esc'], '선택 풀기 (하나씩에서는 격자로)'],
				[['J', 'K'], '하나씩: 다음 · 이전'],
				[['?'], '이 목록']
			]
		},
		{
			title: '비교 탭',
			rows: [
				[['Space'], '함께 재생 · 멈춤'],
				[['←', '→'], '앞 장면 · 다음 장면'],
				[['Shift', '←', '→'], '조금씩'],
				[['Home', 'End'], '처음 · 끝 (띠를 누른 뒤)']
			]
		},
		{
			title: '크게 보기',
			rows: [
				[['←', '→'], '앞 요소 · 다음 요소'],
				[['R'], '요청에 담기 · 빼기'],
				[['Esc'], '닫기']
			]
		},
		{
			title: '흐름 막대 (막대를 누른 뒤)',
			rows: [
				[['←', '→'], '조금씩 옮기기 (Shift와 함께: 크게)'],
				[['Home', 'End'], '처음 · 끝']
			]
		}
	];
</script>

<Dialog.Root bind:open>
	<!-- One column would be 888 px tall (too tall for a low window): two columns, side by side. -->
	<Dialog.Content class="sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title>단축키</Dialog.Title>
			<Dialog.Description>글을 쓰는 칸 안에서는 동작하지 않는다.</Dialog.Description>
		</Dialog.Header>
		<div class="grid gap-5 sm:grid-cols-2 sm:gap-x-8">
			{#each groups as g (g.title)}
				<section class="grid gap-2 self-start">
					<h3 class="text-xs font-medium text-muted-foreground">{g.title}</h3>
					<dl class="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-[13px]">
						{#each g.rows as [keys, what] (what)}
							<dt class="flex gap-1">{#each keys as k (k)}<Kbd>{k}</Kbd>{/each}</dt>
							<dd>{what}</dd>
						{/each}
					</dl>
				</section>
			{/each}
		</div>
	</Dialog.Content>
</Dialog.Root>

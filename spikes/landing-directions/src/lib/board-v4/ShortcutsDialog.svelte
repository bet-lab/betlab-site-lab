<script lang="ts">
	// The keyboard shortcuts, as a shadcn Dialog with Kbd keys.
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';

	type Props = { open: boolean };
	let { open = $bindable() }: Props = $props();

	const rows: [string[], string][] = [
		[['←', '→', '↑', '↓'], '옮기기 (Shift와 함께: 여러 개 고르기)'],
		[['Enter'], '시안에서 크게 보기'],
		[['1', '2', '3', '4'], '랜딩 · 요소 창고 · 버림 · 미정'],
		[['+', '−'], '좋아요 · 싫어요'],
		[['0'], '평가 지우기'],
		[['N'], '메모 쓰기'],
		[['R'], 'Claude에게 요청할 것에 담기 / 빼기'],
		[['/'], '검색'],
		[['Esc'], '선택 풀기 (하나씩 보기에서는 라이브러리로)'],
		[['J', 'K'], '하나씩 보기: 다음 · 이전'],
		[['?'], '이 목록']
	];
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>단축키</Dialog.Title>
			<Dialog.Description>글을 쓰는 칸 안에서는 동작하지 않는다.</Dialog.Description>
		</Dialog.Header>
		<dl class="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-[13px]">
			{#each rows as [keys, what] (what)}
				<dt class="flex gap-1">{#each keys as k (k)}<Kbd>{k}</Kbd>{/each}</dt>
				<dd>{what}</dd>
			{/each}
		</dl>
	</Dialog.Content>
</Dialog.Root>

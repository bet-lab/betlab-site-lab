<script lang="ts">
	// 직접 나눈 제목의 줄. 칸 하나가 한 줄이고, 칸 안의 '|'는 휴대폰에서만 줄이 바뀌는 자리(데스크톱에서는 띄어쓰기).
	let { lines }: { lines: string[] } = $props();
</script>

{#each lines as line, i (i)}<span class="ln"
		>{#each line.split('|') as part, j (j)}{#if j > 0}<span class="pb">{' '}</span>{/if}{part}{/each}{#if i < lines.length - 1}{' '}{/if}</span
	>{/each}

<style>
	.ln {
		display: block;
	}
	.pb {
		display: inline;
	}
	@media (max-width: 759px) {
		.pb {
			display: block;
		}
	}
</style>
